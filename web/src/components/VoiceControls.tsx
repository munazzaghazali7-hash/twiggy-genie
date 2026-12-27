'use client';

import { Microphone, SpeakerHigh, SpeakerSlash, Stop, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { listenOnce, speakableText, type RecognitionLike, type VoiceState } from '@/lib/voice';

type Options = {
  input: string;
  setInput: (text: string) => void;
  busy: boolean;
  previewPending: boolean;
  /** Latest assistant message, read aloud after a voice turn. */
  reply: { id: string; text: string } | null;
};

function recognitionConstructor(): (new () => RecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => RecognitionLike) | null;
}

export function useVoice({ input, setInput, busy, previewPending, reply }: Options) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<VoiceState>('idle');
  const [error, setError] = useState('');
  const [heard, setHeard] = useState(false);
  const [muted, setMuted] = useState(false);
  const session = useRef<ReturnType<typeof listenOnce> | null>(null);
  const textBefore = useRef('');
  /** Id of the reply that existed when a voice message was sent. */
  const replyBeforeSend = useRef<string | null>(null);

  const stopSpeaking = () => window.speechSynthesis?.cancel();

  useEffect(() => {
    setSupported(recognitionConstructor() !== null);
    return () => {
      session.current?.cancel();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const before = replyBeforeSend.current;
    if (busy || !before || !reply?.text || reply.id === before) return;
    replyBeforeSend.current = null;
    if (muted || !window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(speakableText(reply.text));
    utterance.lang = 'en-IN';
    window.speechSynthesis.speak(utterance);
  }, [busy, reply?.id, reply?.text, muted]);

  const start = () => {
    const Recognition = recognitionConstructor();
    if (!Recognition || busy) return;
    stopSpeaking();
    setError('');
    setHeard(false);
    textBefore.current = input;
    session.current = listenOnce(new Recognition(), {
      onState: setState,
      onTranscript: setInput,
      onDone: () => setHeard(true),
      onError: message => {
        setInput(textBefore.current);
        setError(message);
      },
    });
  };

  return {
    supported,
    state,
    error,
    heard: heard && input.trim().length > 0,
    previewPending,
    muted,
    active: state === 'listening' || state === 'processing',
    start,
    stop: () => session.current?.stop(),
    cancel: () => {
      session.current?.cancel();
      setInput(textBefore.current);
      setHeard(false);
    },
    discard: () => {
      setInput('');
      setHeard(false);
    },
    /** Call just before sending a message. */
    onSend: () => {
      replyBeforeSend.current = heard ? reply?.id ?? null : null;
      setHeard(false);
      setError('');
      setState('idle');
      stopSpeaking();
    },
    toggleMute: () => {
      if (!muted) stopSpeaking();
      setMuted(!muted);
    },
  };
}

type Voice = ReturnType<typeof useVoice>;

export function VoiceStatus({ voice }: { voice: Voice }) {
  let message = '';
  if (voice.supported === false) message = 'Voice input isn’t supported in this browser. Type instead.';
  else if (voice.state === 'listening') message = 'Listening. Your browser may send audio to its speech service.';
  else if (voice.state === 'processing') message = 'Processing what you said.';
  else if (voice.error) message = voice.error;
  else if (voice.heard) {
    message = voice.previewPending
      ? 'Check the text, then tap Send. Nothing is sent by voice alone.'
      : 'Check the text, edit if needed, then tap Send.';
  }

  return (
    <div className="voice-status">
      <p role="status" className="muted">{message}</p>
      {(voice.active || voice.heard) && (
        <button type="button" className="voice-link" onClick={voice.active ? voice.cancel : voice.discard}>
          <X aria-hidden="true" size={14} /> Cancel
        </button>
      )}
    </div>
  );
}

export function VoiceButtons({ voice, disabled }: { voice: Voice; disabled: boolean }) {
  if (!voice.supported) return null;
  return (
    <>
      <button
        type="button"
        className="pill-outline voice-button"
        aria-label={voice.active ? 'Stop listening' : 'Speak your message'}
        aria-pressed={voice.active}
        disabled={disabled && !voice.active}
        onClick={voice.active ? voice.stop : voice.start}
      >
        {voice.active ? <Stop aria-hidden="true" size={18} weight="fill" /> : <Microphone aria-hidden="true" size={18} />}
      </button>
      <button
        type="button"
        className="pill-outline voice-button"
        aria-label="Mute spoken replies"
        aria-pressed={voice.muted}
        onClick={voice.toggleMute}
      >
        {voice.muted ? <SpeakerSlash aria-hidden="true" size={18} /> : <SpeakerHigh aria-hidden="true" size={18} />}
      </button>
    </>
  );
}
