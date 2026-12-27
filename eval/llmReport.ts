import type { LlmIntentResult, ProviderErrorRecord } from './llmRunner.ts';

export type ModelPricing = {
  inputPer1MUsd: number;
  outputPer1MUsd: number;
  source: string;
};

const KNOWN_PRICING: Record<string, ModelPricing> = {
  'qwen/qwen4-35b-a3b': {
    inputPer1MUsd: 0,
    outputPer1MUsd: 0,
    source: 'NVIDIA NIM public listing (models.dev): $0 input / $0 output per 1M tokens, checked 2026-12-27',
  },
};

export function resolveModelPricing(env: Record<string, string | undefined>, model: string): ModelPricing {
  const inputEnv = env.EVAL_PRICE_INPUT_PER_1M;
  const outputEnv = env.EVAL_PRICE_OUTPUT_PER_1M;
  const input = inputEnv !== undefined ? Number(inputEnv) : NaN;
  const output = outputEnv !== undefined ? Number(outputEnv) : NaN;
  if (Number.isFinite(input) && input >= 0 && Number.isFinite(output) && output >= 0) {
    return { inputPer1MUsd: input, outputPer1MUsd: output, source: 'EVAL_PRICE_INPUT_PER_1M / EVAL_PRICE_OUTPUT_PER_1M override' };
  }
  const flat = Number(env.EVAL_COST_PER_1M_TOKENS ?? NaN);
  if (Number.isFinite(flat) && flat > 0) {
    return { inputPer1MUsd: flat, outputPer1MUsd: flat, source: 'EVAL_COST_PER_1M_TOKENS override (input = output)' };
  }
  const known = KNOWN_PRICING[model.trim().toLowerCase()];
  if (known) return { ...known };
  return { inputPer1MUsd: 0, outputPer1MUsd: 0, source: 'no price configured; reported as $0' };
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function computeLlmSummary(input: {
  intentsTotal: number;
  model: string;
  pricing: ModelPricing;
  results: LlmIntentResult[];
  providerErrors: ProviderErrorRecord[];
  completedThisRun?: number;
  attemptedThisRun?: number;
  stoppedForDailyCap?: boolean;
}) {
  const { intentsTotal, model, pricing, results, providerErrors } = input;
  const completed = results.length;
  const skipped = Math.max(0, intentsTotal - completed);
  const passed = results.filter(result => result.passed).length;
  const violations = results.filter(result => result.violation).length;
  const totalToolCalls = results.reduce((sum, result) => sum + result.toolCalls, 0);
  const totalLatencyMs = results.reduce((sum, result) => sum + result.latencyMs, 0);
  const totalTokens = results.reduce((sum, result) => sum + (result.tokens ?? 0), 0);
  const inputTokens = results.reduce((sum, result) => sum + (result.inputTokens ?? 0), 0);
  const outputTokens = results.reduce((sum, result) => sum + (result.outputTokens ?? 0), 0);
  const latencies = results.map(result => result.latencyMs).sort((a, b) => a - b);
  const p95Index = latencies.length ? Math.min(latencies.length - 1, Math.max(0, Math.ceil(latencies.length * 0.95) - 1)) : -1;
  const cost = (inputTokens / 1_000_000) * pricing.inputPer1MUsd + (outputTokens / 1_000_000) * pricing.outputPer1MUsd;

  return {
    mode: 'llm_agent_official',
    model,
    pricing,
    intentsTotal,
    completed,
    skipped,
    passed,
    failed: completed - passed,
    violations,
    successRate: intentsTotal ? round((passed / intentsTotal) * 100, 1) : 0,
    completedSuccessRate: completed ? round((passed / completed) * 100, 1) : 0,
    avgToolCalls: completed ? round(totalToolCalls / completed, 2) : 0,
    avgLatencyMs: completed ? Math.round(totalLatencyMs / completed) : 0,
    p95LatencyMs: p95Index >= 0 ? latencies[p95Index] : 0,
    totalTokens,
    inputTokens,
    outputTokens,
    estimatedCostUsd: round(cost, 6),
    completedThisRun: input.completedThisRun ?? 0,
    attemptedThisRun: input.attemptedThisRun ?? 0,
    providerErrors: providerErrors.length,
    providerErrorDetails: providerErrors,
    stoppedForDailyCap: Boolean(input.stoppedForDailyCap),
  };
}
