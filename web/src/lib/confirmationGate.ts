export type GateState = {
  previewId?: string | null;
  highValue?: boolean;
  highValueAcknowledged?: boolean;
};

const YES_PATTERNS = [
  /^\s*(yes|yep|yeah|yup|sure|ok|okay|confirm|confirmed|go ahead|place it|place order|place the order|do it|yes please|yes confirm|yes,? place it|yes,? order it)\s*[.!]*\s*$/i,
  /\byes[, ]+(?:please\s+)?(?:confirm|place|order|go ahead)/i,
  /\bconfirm(?:ing)?\s+(?:the\s+)?(?:order|high[\s-]?value)/i,
];

const NO_PATTERNS = [/\b(no|nope|cancel|stop|don'?t|do not|wait|hold on|change|edit|modify)\b/i];

export function isExplicitYes(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (NO_PATTERNS.some(re => re.test(trimmed))) return false;
  return YES_PATTERNS.some(re => re.test(trimmed));
}

export function isHighValueConfirm(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (NO_PATTERNS.some(re => re.test(trimmed))) return false;
  return (
    YES_PATTERNS.some(re => re.test(trimmed)) ||
    /\b(2,?000|high[\s-]?value|place\s+₹?\d|yes,?\s*place)\b/i.test(trimmed)
  );
}

/**
 * Checks whether a call to `place_order` is permitted given the latest user message
 * and the pending confirmation state shown to the user on the previous turn.
 */
export function evaluatePlaceOrderGate(params: {
  latestUserMessage: string;
  pendingPreview: { confirmationId: string; total: number; highValue: boolean } | null;
  highValueAcknowledged: boolean;
  requestedConfirmHighValue: boolean;
}): { allowed: true; confirmHighValue: boolean } | { allowed: false; reason: string; needsHighValueStep?: boolean } {
  const { latestUserMessage, pendingPreview, highValueAcknowledged, requestedConfirmHighValue } = params;

  if (!pendingPreview) {
    return {
      allowed: false,
      reason: 'Show an order preview first and wait for the user to say yes before placing the order.',
    };
  }

  if (!isExplicitYes(latestUserMessage) && !(pendingPreview.highValue && highValueAcknowledged && isHighValueConfirm(latestUserMessage))) {
    return {
      allowed: false,
      reason: 'Waiting for explicit user confirmation ("yes") after the cart preview.',
    };
  }

  if (pendingPreview.highValue) {
    if (!highValueAcknowledged) {
      return {
        allowed: false,
        needsHighValueStep: true,
        reason: `This order totals ₹${pendingPreview.total}, which is above ₹2,000. Ask for a second confirmation before placing it.`,
      };
    }
    if (!isHighValueConfirm(latestUserMessage) && !requestedConfirmHighValue) {
      return {
        allowed: false,
        needsHighValueStep: true,
        reason: `Please confirm again to place this high-value order of ₹${pendingPreview.total}.`,
      };
    }
    return { allowed: true, confirmHighValue: true };
  }

  return { allowed: true, confirmHighValue: false };
}
