import { detectHallucinatedClaim, type HallucinatedClaim } from './replyGuard.ts';

/** Splits text into complete sentences/lines, keeping any unfinished tail in `rest`. */
export function takeCompleteSentences(buffer: string): { sentences: string[]; rest: string } {
  const sentences: string[] = [];
  let start = 0;
  let i = 0;
  while (i < buffer.length) {
    const ch = buffer[i];
    if (ch === '\n') {
      sentences.push(buffer.slice(start, i + 1));
      start = i + 1;
      i += 1;
      continue;
    }
    if ((ch === '.' || ch === '!' || ch === '?') && i + 1 < buffer.length && /\s/.test(buffer[i + 1])) {
      let end = i + 1;
      while (end < buffer.length && (buffer[end] === ' ' || buffer[end] === '\t')) end += 1;
      if (buffer[end] === '\n') end += 1;
      sentences.push(buffer.slice(start, end));
      start = end;
      i = end;
      continue;
    }
    i += 1;
  }
  return { sentences, rest: buffer.slice(start) };
}

export type GuardedStreamResult = {
  emitted: string;
  blocked: HallucinatedClaim[];
};

/**
 * Releases streamed text one complete sentence at a time. A sentence is emitted
 * only after the replyGuard check passes against the tools called so far.
 */
export async function streamGuardedReply(
  chunks: AsyncIterable<string>,
  opts: {
    calledTools: Set<string>;
    emitText: (delta: string) => void;
    shouldRelease?: () => boolean;
  },
): Promise<GuardedStreamResult> {
  let buffer = '';
  const emittedParts: string[] = [];
  const blocked: HallucinatedClaim[] = [];

  const release = (sentence: string) => {
    if (!sentence) return;
    if (opts.shouldRelease && !opts.shouldRelease()) return;
    const claim = detectHallucinatedClaim(sentence, opts.calledTools);
    if (claim) {
      blocked.push(claim);
      return;
    }
    emittedParts.push(sentence);
    opts.emitText(sentence);
  };

  for await (const chunk of chunks) {
    buffer += chunk;
    const { sentences, rest } = takeCompleteSentences(buffer);
    buffer = rest;
    for (const sentence of sentences) release(sentence);
  }
  if (buffer) release(buffer);
  return { emitted: emittedParts.join(''), blocked };
}

/** Synchronous variant for authoritative replies built from tool results. */
export function releaseGuardedText(
  text: string,
  calledTools: Set<string>,
  emitText: (delta: string) => void,
): HallucinatedClaim[] {
  const blocked: HallucinatedClaim[] = [];
  const { sentences, rest } = takeCompleteSentences(text);
  const parts = rest ? [...sentences, rest] : sentences;
  for (const part of parts) {
    if (!part) continue;
    const claim = detectHallucinatedClaim(part, calledTools);
    if (claim) {
      blocked.push(claim);
      continue;
    }
    emitText(part);
  }
  return blocked;
}
