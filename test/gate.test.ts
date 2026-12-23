import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePlaceOrderGate } from '../web/src/lib/confirmationGate.ts';

test('human confirmation gate blocks without preview or yes', () => {
  const noPreview = evaluatePlaceOrderGate({
    latestUserMessage: 'yes',
    pendingPreview: null,
    highValueAcknowledged: false,
    requestedConfirmHighValue: false,
  });
  assert.equal(noPreview.allowed, false);

  const notYes = evaluatePlaceOrderGate({
    latestUserMessage: 'make it two',
    pendingPreview: { confirmationId: 'id-1', total: 300, highValue: false },
    highValueAcknowledged: false,
    requestedConfirmHighValue: false,
  });
  assert.equal(notYes.allowed, false);

  const refused = evaluatePlaceOrderGate({
    latestUserMessage: 'no, wait, change it',
    pendingPreview: { confirmationId: 'id-1', total: 300, highValue: false },
    highValueAcknowledged: false,
    requestedConfirmHighValue: false,
  });
  assert.equal(refused.allowed, false);

  const okNormal = evaluatePlaceOrderGate({
    latestUserMessage: 'Yes, confirm order',
    pendingPreview: { confirmationId: 'id-1', total: 300, highValue: false },
    highValueAcknowledged: false,
    requestedConfirmHighValue: false,
  });
  assert.deepEqual(okNormal, { allowed: true, confirmHighValue: false });
});

test('human confirmation gate requires two confirmations above INR 2,000', () => {
  const firstStep = evaluatePlaceOrderGate({
    latestUserMessage: 'yes',
    pendingPreview: { confirmationId: 'id-2', total: 2400, highValue: true },
    highValueAcknowledged: false,
    requestedConfirmHighValue: true,
  });
  assert.equal(firstStep.allowed, false);
  assert.equal(firstStep.needsHighValueStep, true);

  const secondStep = evaluatePlaceOrderGate({
    latestUserMessage: 'Yes, place ₹2400 order',
    pendingPreview: { confirmationId: 'id-2', total: 2400, highValue: true },
    highValueAcknowledged: true,
    requestedConfirmHighValue: true,
  });
  assert.deepEqual(secondStep, { allowed: true, confirmHighValue: true });
});
