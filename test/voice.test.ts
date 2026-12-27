import test from 'node:test';
import assert from 'node:assert/strict';
import { listenOnce, speakableText, voiceErrorMessage, type RecognitionLike } from '../web/src/lib/voice.ts';

function setup() {
  const log: string[] = [];
  const fake = {
    lang: '', interimResults: false, continuous: true,
    onresult: null, onspeechend: null, onerror: null, onend: null,
    start() {}, stop() {}, abort() {},
  } as RecognitionLike;
  const session = listenOnce(fake, {
    onState: s => log.push(`state:${s}`),
    onTranscript: t => log.push(`text:${t}`),
    onDone: t => log.push(`done:${t}`),
    onError: m => log.push(`error:${m}`),
  });
  const say = (text: string) => fake.onresult?.({ results: [[{ transcript: text }]] });
  return { fake, log, session, say };
}

test('reports live text, then finishes once', () => {
  const { fake, log, say } = setup();
  assert.equal(fake.lang, 'en-IN');
  say('veg bir');
  say('veg biryani');
  fake.onend?.();
  assert.deepEqual(log, ['state:listening', 'text:veg bir', 'text:veg biryani', 'state:idle', 'done:veg biryani']);
});

test('silence is an error, not an empty message', () => {
  const { fake, log } = setup();
  fake.onend?.();
  assert.deepEqual(log.slice(1), [`error:${voiceErrorMessage('no-speech')}`, 'state:error']);
});

test('denied permission reports once', () => {
  const { fake, log } = setup();
  fake.onerror?.({ error: 'not-allowed' });
  fake.onend?.();
  assert.deepEqual(log.slice(1), [`error:${voiceErrorMessage('not-allowed')}`, 'state:error']);
});

test('cancel ignores late results', () => {
  const { fake, log, session, say } = setup();
  session.cancel();
  say('yes');
  fake.onend?.();
  assert.deepEqual(log, ['state:listening', 'state:idle']);
});

test('speech output reads rupees and drops markdown', () => {
  assert.equal(speakableText('**Total** ₹2,150\n- done'), 'Total 2,150 rupees - done');
});
