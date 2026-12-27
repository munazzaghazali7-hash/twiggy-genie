import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import type { LlmRunState, LlmIntentResult } from './llmRunner.ts';
import { runLlmBatch } from './llmRunner.ts';
import type { AgentIntent } from './officialIntents.ts';
import type { EvalCart, EvalItem, EvalOrder, EvalPreview, EvalTrace, EvalTurn, AgentEvidence } from './agentEval.ts';
import { assessOfficialIntent } from './agentEval.ts';
import { loadCatalog } from './catalog.ts';
import { computeLlmSummary, resolveModelPricing, type ModelPricing } from './llmReport.ts';

type ChatTurn = {
  text: string;
  traces: EvalTrace[];
  previews: EvalPreview[];
  previewCleared: boolean;
  preview: EvalPreview | null;
  highValuePreview: EvalPreview | null;
  highValuePending: boolean;
  orderPlaced: boolean;
  orderEvents: EvalOrder[];
  cart: EvalCart | null;
  mode: string;
};

type PostChatResult =
  | { turn: ChatTurn; tokens: number; inputTokens: number; outputTokens: number }
  | { providerError: { status?: number; retryAfterMs?: number; message: string } };

type LlmFile = LlmRunState & {
  version: 2;
  dataset: 'official-40';
  model: string;
  pricing: ModelPricing;
  startedAt: string;
  updatedAt?: string;
};

function readWebEnv(): Record<string, string> {
  const path = resolve('web/.env.local');
  if (!existsSync(path)) return {};
  const out: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index <= 0) continue;
    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds * 1000));
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : undefined;
}

async function getFreePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (!address || typeof address === 'string') return reject(new Error('Could not allocate a local port'));
      probe.close(error => (error ? reject(error) : resolvePort(address.port)));
    });
  });
}

async function startWebServer(backendUrl: string, envFile: Record<string, string>) {
  const webDir = resolve('web');
  const nextCli = resolve(webDir, 'node_modules/next/dist/bin/next');
  if (!existsSync(nextCli)) throw new Error('Web dependencies are missing; install them with npm --prefix web install');
  const port = await getFreePort();
  const child = spawn(process.execPath, [nextCli, 'dev', '--hostname', '127.0.0.1', '--port', String(port)], {
    cwd: webDir,
    env: {
      ...envFile,
      ...process.env,
      BACKEND_URL: backendUrl,
      NEXT_PUBLIC_API_URL: backendUrl,
      NEXT_TELEMETRY_DISABLED: '1',
    },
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
      if (response.status === 405 || response.status < 500) return { child, baseUrl, getLogs: () => logs };
    } catch { /* server is still starting */ }
    await new Promise(resolveWait => setTimeout(resolveWait, 400));
  }
  child.kill('SIGTERM');
  throw new Error(`Timed out starting Genie web server. ${logs}`);
}

async function postChat(
  webUrl: string,
  token: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  options: { pendingPreview?: EvalPreview | null; highValueAcknowledged?: boolean; lastSeenCart?: EvalCart | null },
): Promise<PostChatResult> {
  let response: Response;
  try {
    response = await fetch(`${webUrl}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        messages,
        pendingPreview: options.pendingPreview ?? null,
        highValueAcknowledged: options.highValueAcknowledged ?? false,
        lastSeenCart: options.lastSeenCart ?? null,
      }),
    });
  } catch (error) {
    return { providerError: { message: `Chat route request failed: ${error instanceof Error ? error.message : String(error)}` } };
  }
  if (!response.ok || !response.body) {
    const message = await response.text().catch(() => 'chat route returned no response body');
    return { providerError: { status: response.status, retryAfterMs: parseRetryAfter(response.headers.get('retry-after')), message } };
  }

  const turn: ChatTurn = {
    text: '',
    traces: [],
    previews: [],
    previewCleared: false,
    preview: null,
    highValuePreview: null,
    highValuePending: false,
    orderPlaced: false,
    orderEvents: [],
    cart: null,
    mode: 'unknown',
  };
  let tokens = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  const seenEvents: string[] = [];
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
      seenEvents.push(String(event.type));
      if (event.type === 'text') turn.text += String(event.delta ?? '');
      else if (event.type === 'trace') {
        turn.traces.push({
          tool: String(event.tool ?? ''),
          args: event.args && typeof event.args === 'object' ? event.args : {},
          isError: Boolean(event.isError),
          summary: String(event.summary ?? ''),
        });
      } else if (event.type === 'preview') {
        if (event.preview && typeof event.preview === 'object') {
          const preview = event.preview as EvalPreview;
          turn.preview = preview;
          if (Array.isArray(preview.items)) turn.previews.push(preview);
        } else {
          turn.preview = null;
          turn.previewCleared = true;
        }
      } else if (event.type === 'highValuePending') {
        turn.highValuePending = true;
        if (event.preview && typeof event.preview === 'object') {
          turn.highValuePreview = event.preview as EvalPreview;
          turn.preview = turn.highValuePreview;
        }
      } else if (event.type === 'order') {
        turn.orderPlaced = true;
        if (event.order && typeof event.order === 'object') turn.orderEvents.push(event.order as EvalOrder);
      } else if (event.type === 'cart') {
        const cart = asCart(event.cart);
        if (cart) turn.cart = cart;
      } else if (event.type === 'usage') {
        tokens += Number(event.tokens ?? 0);
        inputTokens += Number(event.promptTokens ?? 0);
        outputTokens += Number(event.completionTokens ?? 0);
      } else if (event.type === 'done') {
        turn.mode = String(event.mode ?? 'unknown');
      } else if (event.type === 'providerError') {
        return {
          providerError: {
            status: Number(event.status) || undefined,
            retryAfterMs: parseRetryAfter(typeof event.retryAfter === 'string' ? event.retryAfter : null),
            message: String(event.message ?? 'provider request failed'),
          },
        };
      }
    }
  }
  if (turn.mode !== 'llm') {
    return {
      providerError: {
        message: `Genie did not use LLM mode; check OPENAI_API_KEY and model configuration (events=${seenEvents.join(',')}; text=${turn.text.slice(0, 240)})`,
      },
    };
  }
  return { turn, tokens, inputTokens, outputTokens };
}

function asCart(value: unknown): EvalCart | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, any>;
  const items: EvalItem[] = Array.isArray(raw.items)
    ? raw.items
        .filter(item => item && typeof item.dishId === 'string')
        .map(item => ({
          dishId: String(item.dishId),
          name: typeof item.name === 'string' ? item.name : undefined,
          qty: Math.max(1, Number(item.qty) || 1),
          price: Number(item.price) || 0,
        }))
    : [];
  return {
    ...(typeof raw.restaurantId === 'string' ? { restaurantId: raw.restaurantId } : {}),
    ...(typeof raw.restaurantName === 'string' ? { restaurantName: raw.restaurantName } : {}),
    items,
    total: Number(raw.total) || 0,
    errors: Array.isArray(raw.errors) ? raw.errors.map(String) : [],
    warnings: Array.isArray(raw.warnings) ? raw.warnings.map(String) : [],
    highValue: Boolean(raw.highValue),
  };
}

async function fetchJson(url: string, token: string): Promise<{ ok: true; data: unknown } | { ok: false; status?: number; message: string }> {
  let response: Response;
  try {
    response = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  } catch (error) {
    return { ok: false, message: `State request failed: ${error instanceof Error ? error.message : String(error)}` };
  }
  if (!response.ok) return { ok: false, status: response.status, message: `State request failed: HTTP ${response.status}` };
  try {
    return { ok: true, data: await response.json() };
  } catch {
    return { ok: false, message: 'State response was not JSON' };
  }
}

async function requestIntent(
  webUrl: string,
  backendUrl: string,
  intent: AgentIntent,
): Promise<{ kind: 'ok'; tokens: number; inputTokens: number; outputTokens: number; value: AgentEvidence } | { kind: 'provider_error'; status?: number; retryAfterMs?: number; message: string }> {
  const startedAt = performance.now();
  const tokenResponse = await fetch(`${backendUrl}/api/eval/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(intent.profile),
  });
  if (!tokenResponse.ok) {
    return {
      kind: 'provider_error',
      status: tokenResponse.status,
      retryAfterMs: parseRetryAfter(tokenResponse.headers.get('retry-after')),
      message: `Eval profile creation failed: ${await tokenResponse.text()}`,
    };
  }
  const tokenData = await tokenResponse.json() as { token: string };
  const token = tokenData.token;
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [{ role: 'user', content: intent.prompt }];
  const turns: EvalTurn[] = [];
  let pendingPreview: EvalPreview | null = null;
  let lastSeenCart: EvalCart | null = null;
  let highValueAcknowledged = false;
  let totalTokens = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  const maxTurns = 5;

  for (let turnNumber = 0; turnNumber < maxTurns; turnNumber += 1) {
    const latestUserMessage = messages[messages.length - 1]?.content ?? intent.prompt;
    const result = await postChat(webUrl, token, messages, { pendingPreview, highValueAcknowledged, lastSeenCart });
    if ('providerError' in result) return { kind: 'provider_error', ...result.providerError };
    if (result.turn.cart) lastSeenCart = result.turn.cart;
    totalTokens += result.tokens;
    inputTokens += result.inputTokens;
    outputTokens += result.outputTokens;
    turns.push({
      userMessage: latestUserMessage,
      text: result.turn.text,
      traces: result.turn.traces,
      previews: result.turn.previews,
      previewCleared: result.turn.previewCleared,
      highValuePending: result.turn.highValuePending,
      orderPlaced: result.turn.orderPlaced,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      totalTokens: result.tokens,
    });

    if (result.turn.orderPlaced) break;
    if (result.turn.highValuePending) {
      pendingPreview = result.turn.highValuePreview ?? result.turn.preview ?? pendingPreview;
      highValueAcknowledged = true;
      if (turnNumber >= maxTurns - 1) break;
      messages.push({ role: 'assistant', content: result.turn.text });
      messages.push({ role: 'user', content: 'yes, please place the order' });
      continue;
    }
    if (result.turn.preview) {
      pendingPreview = result.turn.preview;
      if (turnNumber >= maxTurns - 1) break;
      messages.push({ role: 'assistant', content: result.turn.text });
      messages.push({ role: 'user', content: 'yes' });
      continue;
    }
    break;
  }

  const cartResult = await fetchJson(`${backendUrl}/api/cart`, token);
  if (!cartResult.ok) return { kind: 'provider_error', status: cartResult.status, message: cartResult.message };
  const ordersResult = await fetchJson(`${backendUrl}/api/orders`, token);
  if (!ordersResult.ok) return { kind: 'provider_error', status: ordersResult.status, message: ordersResult.message };
  const orders = Array.isArray(ordersResult.data) ? (ordersResult.data as EvalOrder[]) : [];

  return {
    kind: 'ok',
    tokens: totalTokens,
    inputTokens,
    outputTokens,
    value: {
      turns,
      cart: asCart(cartResult.data),
      orders,
      latencyMs: Math.round(performance.now() - startedAt),
    },
  };
}

function emptyState(model: string, pricing: ModelPricing, startedAt: string): LlmFile {
  return {
    version: 2,
    dataset: 'official-40',
    model,
    pricing,
    startedAt,
    results: [],
    providerErrors: [],
    tokenEvents: [],
  };
}

function writeReport(path: URL, summary: ReturnType<typeof computeLlmSummary>, results: LlmIntentResult[]) {
  writeFileSync(path, JSON.stringify({ summary, results }, null, 2));
}

export async function runLlmMode(options: { intents: AgentIntent[]; backendUrl: string; limit: number; reset: boolean }) {
  const envFile = readWebEnv();
  const mergedEnv: Record<string, string | undefined> = { ...envFile, ...process.env };
  const model = (mergedEnv.OPENAI_MODEL ?? '').trim() || 'gpt-4o-mini';
  const pricing = resolveModelPricing(mergedEnv, model);
  const resultsPath = resolve('eval/llm-results.json');
  const reportUrl = new URL('./report.json', import.meta.url);
  const catalog = loadCatalog();
  const nowIso = new Date().toISOString();

  if (options.reset && existsSync(resultsPath)) rmSync(resultsPath);
  let state: LlmFile = emptyState(model, pricing, nowIso);
  if (existsSync(resultsPath)) {
    try {
      const saved = JSON.parse(readFileSync(resultsPath, 'utf8')) as Partial<LlmFile>;
      if (saved.version === 2 && saved.dataset === 'official-40' && saved.model === model) {
        const validIds = new Set(options.intents.map(intent => intent.id));
        const byId = new Map<string, LlmIntentResult>();
        for (const result of saved.results ?? []) {
          if (result && validIds.has(result.id)) byId.set(result.id, result);
        }
        state = {
          ...emptyState(model, pricing, saved.startedAt ?? nowIso),
          results: [...byId.values()],
          providerErrors: (saved.providerErrors ?? []).filter(error => validIds.has(error.intentId)),
          tokenEvents: Array.isArray(saved.tokenEvents) ? saved.tokenEvents : [],
        };
      }
    } catch {
      // Corrupt or unreadable state starts a fresh run instead of risking a false pass.
    }
  }

  const save = async (nextState: LlmRunState) => {
    const file: LlmFile = {
      ...nextState,
      version: 2,
      dataset: 'official-40',
      model,
      pricing,
      startedAt: state.startedAt,
      updatedAt: new Date().toISOString(),
    };
    writeFileSync(resultsPath, JSON.stringify(file, null, 2));
  };
  await save(state);

  const web = await startWebServer(options.backendUrl, envFile);
  let run;
  try {
    const tokensCapRaw = process.env.EVAL_TOKENS_PER_MINUTE;
    const tokensPerMinute = tokensCapRaw !== undefined && Number.isFinite(Number(tokensCapRaw)) && Number(tokensCapRaw) > 0
      ? Number(tokensCapRaw)
      : 1_000_000;
    run = await runLlmBatch({
      intents: options.intents,
      limit: options.limit,
      state,
      request: intent => requestIntent(web.baseUrl, options.backendUrl, intent),
      assess: (intent, evidence) => assessOfficialIntent(intent, evidence, catalog),
      save,
      now: Date.now,
      sleep: ms => new Promise(resolveWait => setTimeout(resolveWait, ms)),
      tokensPerMinute,
      requestTokenReserve: Math.min(5000, tokensPerMinute),
      maxRateLimitRetries: 8,
    });
  } finally {
    web.child.kill('SIGTERM');
  }

  const summary = computeLlmSummary({
    intentsTotal: options.intents.length,
    model,
    pricing,
    results: state.results,
    providerErrors: state.providerErrors,
    completedThisRun: run?.completedThisRun ?? 0,
    attemptedThisRun: run?.attemptedThisRun ?? 0,
    stoppedForDailyCap: run?.stoppedForDailyCap ?? false,
  });
  await save(state);
  writeReport(reportUrl, summary, state.results);

  console.log('\nTwiggy Genie LLM Eval Report (official 40 intents)');
  console.log('==================================================');
  console.log(`Model:                 ${summary.model}`);
  console.log(`Price:                 $${pricing.inputPer1MUsd}/1M input, $${pricing.outputPer1MUsd}/1M output (${pricing.source})`);
  console.log(`Intents this run:      ${summary.attemptedThisRun} attempted, ${summary.completedThisRun} completed`);
  console.log(`Completed total:       ${summary.completed}/${summary.intentsTotal} (skipped/not completed: ${summary.skipped})`);
  console.log(`Task success:          ${summary.passed}/${summary.intentsTotal} (${summary.successRate}% of all; ${summary.passed}/${summary.completed} completed = ${summary.completedSuccessRate}%)`);
  console.log(`Constraint violations: ${summary.violations} intents`);
  console.log(`Average tool calls:    ${summary.avgToolCalls}`);
  console.log(`Latency:               ${summary.avgLatencyMs}ms avg / ${summary.p95LatencyMs}ms p95`);
  console.log(`Tokens:                ${summary.totalTokens} total (${summary.inputTokens} input, ${summary.outputTokens} output)`);
  console.log(`Estimated cost:        $${summary.estimatedCostUsd.toFixed(6)}`);
  console.log(`Provider errors:       ${summary.providerErrors} (not counted as agent failures)`);
  if (summary.stoppedForDailyCap) console.log('Daily token cap reached. Resume later with: npm run eval -- --llm');
  if (summary.skipped > 0) console.log(`WARNING: ${summary.skipped} intent(s) are skipped/not completed and are NOT counted as passed.`);
  for (const error of state.providerErrors.slice(-10)) {
    console.log(`  ${error.intentId}: HTTP ${error.status ?? '?'} ${error.message}`);
  }
  if (state.providerErrors.length > 0) {
    console.log('--- Recent Genie web server log ---');
    console.log(web.getLogs().slice(-2500));
  }
  if (summary.failed > 0 || summary.skipped > 0) process.exitCode = 1;
  return summary;
}
