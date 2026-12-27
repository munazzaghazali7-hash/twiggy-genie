export type LlmIntentResult = {
  id: string;
  passed: boolean;
  violation: boolean;
  toolCalls: number;
  latencyMs: number;
  tokens: number;
  inputTokens?: number;
  outputTokens?: number;
  completedAt: number;
  detail: string;
  violations?: string[];
  checks?: Record<string, boolean>;
  requiresOrder?: boolean;
  ordered?: boolean;
  questionCount?: number;
  evidence?: unknown;
};

export type ProviderErrorRecord = {
  intentId: string;
  status?: number;
  message: string;
  retryAfterMs?: number;
  at: number;
};

export type LlmRunState = {
  results: LlmIntentResult[];
  providerErrors: ProviderErrorRecord[];
  tokenEvents: Array<{ at: number; tokens: number }>;
};

type ProviderResponse<T> =
  | { kind: 'ok'; tokens: number; inputTokens?: number; outputTokens?: number; value: T }
  | { kind: 'provider_error'; status?: number; retryAfterMs?: number; message: string };

type LlmAssessment = {
  passed: boolean;
  violation: boolean;
  toolCalls: number;
  detail: string;
  violations?: string[];
  checks?: Record<string, boolean>;
  requiresOrder?: boolean;
  ordered?: boolean;
  questionCount?: number;
  evidence?: unknown;
};

export async function runLlmBatch<TIntent extends { id: string }, TValue>(options: {
  intents: TIntent[];
  limit: number;
  state: LlmRunState;
  request: (intent: TIntent) => Promise<ProviderResponse<TValue>>;
  assess: (intent: TIntent, value: TValue) => LlmAssessment;
  save: (state: LlmRunState) => Promise<void>;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  tokensPerMinute?: number;
  requestTokenReserve?: number;
  maxRateLimitRetries?: number;
}) {
  const tokenCap = options.tokensPerMinute !== undefined ? Math.max(1, options.tokensPerMinute) : 6000;
  const requestTokenReserve = options.requestTokenReserve !== undefined
    ? Math.max(0, options.requestTokenReserve)
    : Math.min(5000, tokenCap);
  const maxRateLimitRetries = options.maxRateLimitRetries ?? 8;
  const completedIds = new Set(options.state.results.map(result => result.id));
  let completedThisRun = 0;
  let attemptedThisRun = 0;
  let stoppedForDailyCap = false;

  for (const intent of options.intents) {
    if (completedIds.has(intent.id) || attemptedThisRun >= options.limit) continue;
    attemptedThisRun += 1;
    const startedAt = options.now();
    let response: ProviderResponse<TValue>;
    let rateLimitRetries = 0;
    while (true) {
      const now = options.now();
      options.state.tokenEvents = options.state.tokenEvents.filter(event => now - event.at < 60_000);
      const used = options.state.tokenEvents.reduce((sum, event) => sum + event.tokens, 0);
      if (tokenCap > 0 && used + requestTokenReserve > tokenCap) {
        const oldest = Math.min(...options.state.tokenEvents.map(event => event.at));
        await options.sleep(Math.max(1, oldest + 60_000 - now));
        continue;
      }

      response = await options.request(intent);
      if (response.kind === 'ok') break;

      const error: ProviderErrorRecord = {
        intentId: intent.id,
        status: response.status,
        message: response.message,
        retryAfterMs: response.retryAfterMs,
        at: options.now(),
      };
      options.state.providerErrors.push(error);
      await options.save(options.state);
      const dailyCap = response.status === 429 && /(?:tokens?.{0,40}\bper\s+day\b|daily.{0,30}tokens?)/i.test(response.message);
      if (dailyCap) {
        stoppedForDailyCap = true;
        break;
      }
      if (response.status === 429 && rateLimitRetries < maxRateLimitRetries) {
        rateLimitRetries += 1;
        await options.sleep(response.retryAfterMs ?? 60_000);
        continue;
      }
      break;
    }

    if (stoppedForDailyCap) break;
    if (response!.kind === 'provider_error') continue;

    const assessment = options.assess(intent, response!.value);
    const completedAt = options.now();
    options.state.tokenEvents.push({ at: completedAt, tokens: Math.max(0, response!.tokens) });
    options.state.results.push({
      id: intent.id,
      ...assessment,
      latencyMs: Math.max(0, completedAt - startedAt),
      tokens: Math.max(0, response!.tokens),
      ...(response!.inputTokens !== undefined ? { inputTokens: Math.max(0, response!.inputTokens) } : {}),
      ...(response!.outputTokens !== undefined ? { outputTokens: Math.max(0, response!.outputTokens) } : {}),
      completedAt,
    });
    completedIds.add(intent.id);
    completedThisRun += 1;
    await options.save(options.state);
  }

  return { completedThisRun, attemptedThisRun, stoppedForDailyCap };
}
