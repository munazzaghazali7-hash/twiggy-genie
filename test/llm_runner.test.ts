import test from 'node:test';
import assert from 'node:assert/strict';
import { runLlmBatch } from '../eval/llmRunner.ts';

const intent = (id: string) => ({ id, category: 'test', prompt: id, profile: { diet: 'veg', allergens: [], city: 'Bengaluru', budget: 500 }, expected: {} });
const success = () => ({ passed: true, violation: false, toolCalls: 1, detail: 'ok' });

test('waits for response tokens to leave the rolling minute before another call', async () => {
  let clock = 0;
  const sleeps: number[] = [];
  let calls = 0;
  await runLlmBatch({
    intents: [intent('A'), intent('B')], limit: 2, state: { results: [], providerErrors: [], tokenEvents: [] },
    now: () => clock,
    sleep: async ms => { sleeps.push(ms); clock += ms; },
    request: async () => { calls += 1; return { kind: 'ok', tokens: 6000, value: {} }; },
    assess: () => success(), save: async () => {},
  });
  assert.deepEqual(sleeps, [60000]);
  assert.equal(calls, 2);
});

test('skips saved intents and limits newly attempted intents', async () => {
  const state = { results: [{ id: 'A', passed: true, violation: false, toolCalls: 1, latencyMs: 5, tokens: 3, completedAt: 0, detail: 'saved' }], providerErrors: [], tokenEvents: [] };
  const requested: string[] = [];
  const run = await runLlmBatch({
    intents: [intent('A'), intent('B'), intent('C')], limit: 1, state,
    request: async current => { requested.push(current.id); return { kind: 'ok', tokens: 8, value: {} }; },
    assess: () => success(), save: async () => {}, now: () => 1, sleep: async () => {},
  });
  assert.deepEqual(requested, ['B']);
  assert.equal(run.completedThisRun, 1);
});

test('stops on a daily token cap without recording an agent failure', async () => {
  const state = { results: [], providerErrors: [], tokenEvents: [] };
  let requested = 0;
  const run = await runLlmBatch({
    intents: [intent('A'), intent('B')], limit: 2, state,
    request: async () => { requested += 1; return { kind: 'provider_error', status: 429, retryAfterMs: 1000, message: 'tokens per day quota exceeded' }; },
    assess: () => success(), save: async () => {}, now: () => 1, sleep: async () => {},
  });
  assert.equal(requested, 1);
  assert.equal(run.stoppedForDailyCap, true);
  assert.equal(state.results.length, 0);
  assert.equal(state.providerErrors.length, 1);
});

test('waits for retry-after and retries a transient 429', async () => {
  let calls = 0;
  const sleeps: number[] = [];
  const state = { results: [], providerErrors: [], tokenEvents: [] };
  await runLlmBatch({
    intents: [intent('A')], limit: 1, state,
    request: async () => {
      calls += 1;
      return calls === 1
        ? { kind: 'provider_error', status: 429, retryAfterMs: 2500, message: 'rate limit' }
        : { kind: 'ok', tokens: 10, value: {} };
    },
    assess: () => success(), save: async () => {}, now: () => 1,
    sleep: async ms => { sleeps.push(ms); },
  });
  assert.equal(calls, 2);
  assert.deepEqual(sleeps, [2500]);
});
