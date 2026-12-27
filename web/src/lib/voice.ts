export type VoiceState = 'idle' | 'listening' | 'processing' | 'error';

type ResultList = ArrayLike<ArrayLike<{ transcript: string }>>;

export type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ResultList }) => void) | null;
  onspeechend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export type VoiceHandlers = {
  onState(state: VoiceState): void;
  onTranscript(text: string): void;
  onDone(text: string): void;
  onError(message: string): void;
};

export function voiceErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked. Allow it in your browser settings, or type instead.';
    case 'audio-capture':
      return 'No microphone found. Connect one, or type instead.';
    case 'no-speech':
      return 'Nothing was heard. Tap the mic and try again.';
    case 'network':
      return 'Speech recognition could not connect. Check your network, or type instead.';
    default:
      return 'Voice input failed. Try again, or type instead.';
  }
}

/** Runs one utterance. It only reports text; it never sends anything. */
export function listenOnce(recognition: RecognitionLike, handlers: VoiceHandlers) {
  let transcript = '';
  let finished = false;

  const fail = (code: string) => {
    if (finished) return;
    finished = true;
    handlers.onError(voiceErrorMessage(code));
    handlers.onState('error');
  };

  recognition.lang = 'en-IN';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.onresult = event => {
    if (finished) return;
    transcript = Array.from(event.results, result => result[0]?.transcript ?? '').join('').trim();
    handlers.onTranscript(transcript);
  };
  recognition.onspeechend = () => {
    if (!finished) handlers.onState('processing');
  };
  recognition.onerror = event => fail(event.error);
  recognition.onend = () => {
    if (finished) return;
    if (!transcript) return fail('no-speech');
    finished = true;
    handlers.onState('idle');
    handlers.onDone(transcript);
  };

  try {
    recognition.start();
    handlers.onState('listening');
  } catch {
    fail('start-failed');
  }

  return {
    stop() {
      if (finished) return;
      handlers.onState('processing');
      recognition.stop();
    },
    cancel() {
      if (finished) return;
      finished = true;
      recognition.abort();
      handlers.onState('idle');
    },
  };
}

export function speakableText(text: string): string {
  return text
    .replace(/[*_#`>]/g, '')
    .replace(/₹\s?([\d,]+(?:\.\d+)?)/g, '$1 rupees')
    .replace(/\s+/g, ' ')
    .trim();
}
