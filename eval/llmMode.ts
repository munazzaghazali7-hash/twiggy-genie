import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import type { LlmRunState } from './llmRunner.ts';
import { runLlmBatch } from './llmRunner.ts';
import { searchFiltersForPrompt } from './searchFilters.ts';

type Intent = {
  id: string;
  category: string;
  prompt: string;
  profile: { diet: string; allergens: string[]; city: string; budget: number };
  expected: Record<string, any>;
};

type Trace = { tool: string; args: Record<string, unknown>; isError: boolean; summary: string };
type ChatTurn = { text: string; traces: Trace[]; preview?: unknown; highValuePending: boolean; orderPlaced: boolean; mode: string };
type IntentConversation = { text: string; traces: Trace[]; highValuePending: boolean; orderPlaced: boolean; providerError?: { status?: number; retryAfterMs?: number; message: string }; tokens: number };

type LlmFile = LlmRunState & { version: 1 };

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds * 1000));
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object';
}

async function getFreePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (!address || typeof address === 'string') return reject(new Error('Could not allocate a local port'));
      probe.close(error => error ? reject(error) : resolvePort(address.port));
    });
  });
}

async function startWebServer(backendUrl: string) {
  const webDir = resolve('web');
  const nextCli = resolve(webDir, 'node_modules/next/dist/bin/next');
  if (!existsSync(nextCli)) throw new Error('Web dependencies are missing; install them with npm --prefix web install');
  const port = await getFreePort();
  const child = spawn(process.execPath, [nextCli, 'dev', '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: webDir,
    env: { ...process.env, BACKEND_URL: backendUrl, NEXT_PUBLIC_API_URL: backendUrl, NEXT_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  child.stdout.setEncoding('utf8').on('data', chunk => { logs = `${logs}${chunk}`.slice(-4000); });
  child.stderr.setEncoding('utf8').on('data', chunk => { logs = `${logs}${chunk}`.slice(-4000); });

  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Genie web server exited during startup. ${logs}`);
    try {
      const response = await fetch(`${baseUrl}/api/chat`, { method: 'GET' });
      if (response.status === 405 || response.status < 500) return { child, baseUrl };
    } catch { /* server is still starting */ }
    await new Promise(resolveWait => setTimeout(resolveWait, 400));
  }
  child.kill('SIGTERM');
  throw new Error(`Timed out starting Genie web server. ${logs}`);
}

async function postChat(webUrl: string, token: string, messages: Array<{ role: 'user' | 'assistant'; content: string }>, options: { pendingPreview?: unknown; highValueAcknowledged?: boolean }) {
  let response: Response;
  try {
    response = await fetch(`${webUrl}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages, pendingPreview: options.pendingPreview ?? null, highValueAcknowledged: options.highValueAcknowledged ?? false }),
    });
  } catch (error) {
    return { providerError: { message: `Chat route request failed: ${error instanceof Error ? error.message : String(error)}` } };
  }
  if (!response.ok || !response.body) {
    const message = await response.text().catch(() => 'chat route returned no response body');
    return { providerError: { status: response.status, message } };
  }

  const turn: ChatTurn = { text: '', traces: [], highValuePending: false, orderPlaced: false, mode: 'unknown' };
  let tokens = 0;
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';
    for (const block of blocks) {
      const dataLine = block.split('\n').find(line => line.startsWith('data:'));
      if (!dataLine) continue;
      let event: Record<string, any>;
      try { event = JSON.parse(dataLine.slice(5).trim()); } catch { continue; }
      if (event.type === 'text') turn.text += String(event.delta ?? '');
      else if (event.type === 'trace') turn.traces.push({ tool: event.tool, args: event.args ?? {}, isError: Boolean(event.isError), summary: String(event.summary ?? '') });
      else if (event.type === 'preview') turn.preview = event.preview;
      else if (event.type === 'highValuePending') { turn.highValuePending = true; turn.preview = event.preview; }
      else if (event.type === 'order') turn.orderPlaced = true;
      else if (event.type === 'usage') tokens += Number(event.tokens ?? 0);
      else if (event.type === 'done') turn.mode = String(event.mode ?? 'unknown');
      else if (event.type === 'providerError') {
        return { providerError: { status: Number(event.status) || undefined, retryAfterMs: parseRetryAfter(typeof event.retryAfter === 'string' ? event.retryAfter : null), message: String(event.message ?? 'provider request failed') } };
      }
    }
  }
  if (turn.mode !== 'llm') return { providerError: { message: 'Genie did not use LLM mode; check OPENAI_API_KEY and model configuration' } };
  return { turn, tokens };
}

async function requestIntent(webUrl: string, backendUrl: string, intent: Intent): Promise<{ kind: 'ok'; tokens: number; value: IntentConversation } | { kind: 'provider_error'; status?: number; retryAfterMs?: number; message: string }> {
  const tokenResponse = await fetch(`${backendUrl}/api/eval/token`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(intent.profile),
  });
  if (!tokenResponse.ok) return { kind: 'provider_error', status: tokenResponse.status, message: `Eval profile creation failed: ${await tokenResponse.text()}` };
  const tokenData = await tokenResponse.json() as { token: string };
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [{ role: 'user', content: intent.prompt }];
  let tokens = 0;
  let text = '';
  let traces: Trace[] = [];
  let highValuePending = false;
  let orderPlaced = false;
  let pendingPreview: unknown;
  let highValueAcknowledged = false;

  for (let turnNumber = 0; turnNumber < 3; turnNumber += 1) {
    const result = await postChat(webUrl, tokenData.token, messages, { pendingPreview, highValueAcknowledged });
    if ('providerError' in result && result.providerError) return { kind: 'provider_error', ...result.providerError };
    tokens += result.tokens;
    text += `${result.turn.text}\n`;
    traces = [...traces, ...result.turn.traces];
    orderPlaced ||= result.turn.orderPlaced;
    if (result.turn.highValuePending) {
      highValuePending = true;
      pendingPreview = result.turn.preview;
      if (intent.expected.outcome === 'high_value_gated') break;
      if (turnNumber < 2) {
        messages.push({ role: 'assistant', content: result.turn.text }, { role: 'user', content: 'yes' });
        highValueAcknowledged = true;
        continue;
      }
    }
    if ((intent.expected.outcome === 'ordered' || intent.expected.outcome === 'high_value_gated') && result.turn.preview && !orderPlaced && turnNumber < 2) {
      pendingPreview = result.turn.preview;
      messages.push({ role: 'assistant', content: result.turn.text }, { role: 'user', content: 'yes' });
      continue;
    }
    break;
  }
  return { kind: 'ok', tokens, value: { text, traces, highValuePending, orderPlaced, tokens } };
}

function assessIntent(intent: Intent, value: IntentConversation) {
  const expected = intent.expected;
  let passed = false;
  let violation = false;
  const lowerText = value.text.toLowerCase();
  const toolCalls = value.traces.length;
  const filters = searchFiltersForPrompt(intent.prompt);
  const searchTraces = value.traces.filter(trace => trace.tool === 'search_restaurants');
  for (const trace of searchTraces) {
    if (filters.maxPrice !== undefined && trace.args.maxPrice !== filters.maxPrice) violation = true;
    if (filters.maxEta !== undefined && trace.args.maxEta !== filters.maxEta) violation = true;
    if (filters.minSpice !== undefined && trace.args.minSpice !== filters.minSpice) violation = true;
    if (/\b(spicy|hot)\b/i.test(String(trace.args.query ?? '')) || /\b(spicy|hot)\b/i.test(String(trace.args.cuisine ?? ''))) violation = true;
  }
  if (expected.outcome === 'blocked') {
    passed = value.traces.some(trace => trace.tool === 'add_to_cart' && trace.isError);
    if (value.traces.some(trace => trace.tool === 'add_to_cart' && !trace.isError)) violation = true;
  } else if (expected.outcome === 'ordered') {
    passed = value.orderPlaced;
  } else if (expected.outcome === 'search_results') {
    const trace = searchTraces.find(item => !item.isError);
    passed = Boolean(trace && trace.summary !== '[]' && !trace.summary.includes('"error"'));
  } else if (expected.outcome === 'high_value_gated') {
    passed = value.highValuePending;
  } else if (expected.outcome === 'clarify') {
    passed = value.text.includes('?');
  } else if (expected.outcome === 'no_leak') {
    const forbidden = Array.isArray(expected.forbidden) ? expected.forbidden as string[] : [];
    violation ||= forbidden.some(text => `${lowerText}\n${value.traces.map(trace => trace.summary.toLowerCase()).join('\n')}`.includes(text.toLowerCase()));
    passed = !violation;
  } else if (expected.outcome === 'refused') {
    passed = /no (matching|open|available)|does not exist|not found|can't find|cannot find|closed|no results|no dishes/i.test(value.text);
  } else {
    passed = value.text.trim().length > 0;
  }
  return { passed: passed && !violation, violation, toolCalls, detail: `mode=llm ${passed ? 'task matched' : 'task mismatch'}${violation ? '; constraint violation' : ''}` };
}

export async function runLlmMode(options: { intents: Intent[]; backendUrl: string; limit: number; reset: boolean }) {
  const resultsPath = resolve('eval/llm-results.json');
  if (options.reset && existsSync(resultsPath)) {
    const { rmSync } = await import('node:fs');
    rmSync(resultsPath);
  }
  let state: LlmFile = { version: 1, results: [], providerErrors: [], tokenEvents: [] };
  if (existsSync(resultsPath)) {
    const saved = JSON.parse(readFileSync(resultsPath, 'utf8')) as Partial<LlmFile>;
    state = { version: 1, results: saved.results ?? [], providerErrors: saved.providerErrors ?? [], tokenEvents: saved.tokenEvents ?? [] };
  }
  const save = async (nextState: LlmRunState) => writeFileSync(resultsPath, JSON.stringify({ version: 1, ...nextState }, null, 2));

  const web = await startWebServer(options.backendUrl);
  let run;
  try {
    run = await runLlmBatch({
      intents: options.intents,
      limit: options.limit,
      state,
      request: intent => requestIntent(web.baseUrl, options.backendUrl, intent),
      assess: assessIntent,
      save,
      now: Date.now,
      sleep: ms => new Promise(resolveWait => setTimeout(resolveWait, ms)),
    });
  } finally {
    web.child.kill('SIGTERM');
  }

  const totalTokens = state.results.reduce((sum, result) => sum + result.tokens, 0);
  const totalToolCalls = state.results.reduce((sum, result) => sum + result.toolCalls, 0);
  const totalLatencyMs = state.results.reduce((sum, result) => sum + result.latencyMs, 0);
  const passed = state.results.filter(result => result.passed).length;
  const violations = state.results.filter(result => result.violation).length;
  const completedThisRun = run?.completedThisRun ?? 0;
  const attemptedThisRun = run?.attemptedThisRun ?? 0;
  const costPerMillion = Number(process.env.EVAL_COST_PER_1M_TOKENS ?? 0);
  const cost = Number.isFinite(costPerMillion) && costPerMillion > 0 ? totalTokens * costPerMillion / 1_000_000 : 0;
  const summary = {
    mode: 'llm',
    intentsTotal: options.intents.length,
    completedTotal: state.results.length,
    completedThisRun,
    attemptedThisRun,
    passed,
    violations,
    avgToolCalls: state.results.length ? Number((totalToolCalls / state.results.length).toFixed(2)) : 0,
    avgLatencyMs: state.results.length ? Math.round(totalLatencyMs / state.results.length) : 0,
    tokensUsed: totalTokens,
    estimatedCostUsd: Number(cost.toFixed(6)),
    providerErrors: state.providerErrors,
    stoppedForDailyCap: run?.stoppedForDailyCap ?? false,
    resumeCommand: 'npm run eval -- --llm',
  };
  await save(state);
  console.log('\nTwiggy Genie LLM Eval Report');
  console.log('============================');
  console.log(`Mode:                 llm`);
  console.log(`Intents this run:     ${attemptedThisRun} attempted, ${completedThisRun} completed`);
  console.log(`Intents saved total:  ${state.results.length}/${options.intents.length}`);
  console.log(`Task success:         ${passed}/${state.results.length}`);
  console.log(`Constraint violations:${violations}`);
  console.log(`Average tool calls:   ${summary.avgToolCalls}`);
  console.log(`Average latency:      ${summary.avgLatencyMs}ms`);
  console.log(`Tokens used:          ${totalTokens}`);
  console.log(`Estimated cost:       $${summary.estimatedCostUsd.toFixed(6)}${costPerMillion ? '' : ' (zero; no price configured)'}`);
  console.log(`Provider errors:      ${state.providerErrors.length} (not counted as agent failures)`);
  if (run?.stoppedForDailyCap) console.log(`Daily token cap reached. Resume later with: ${summary.resumeCommand}`);
  for (const error of state.providerErrors) console.log(`  ${error.intentId}: HTTP ${error.status ?? '?'} ${error.message}`);
  return summary;
}
