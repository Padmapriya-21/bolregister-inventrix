import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useSpeechTools() {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [failureCount, setFailureCount] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gotResultRef = useRef(false);

  const isRecognitionSupported = getSpeechRecognitionConstructor() !== null;
  const isSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  }, [clearSilenceTimer]);

  const startListening = useCallback(
    (onFinalAlternatives: (alternatives: string[]) => void) => {
      setSpeechError(null);
      clearSilenceTimer();
      const RecognitionCtor = getSpeechRecognitionConstructor();
      if (!RecognitionCtor) {
        setFailureCount((c) => c + 1);
        setSpeechError(
          'Browser speech recognition is unavailable here. Use "Or type it instead" below to enter the visit details.'
        );
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors
        }
      }

      const recognition = new RecognitionCtor();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      gotResultRef.current = false;

      // 6-second silence/no-result timer as documented in README
      silenceTimerRef.current = setTimeout(() => {
        if (!gotResultRef.current) {
          try {
            recognition.stop();
          } catch {
            // Ignore
          }
          setIsListening(false);
          setInterimTranscript('');
          setFailureCount((c) => c + 1);
          setSpeechError(
            'I could not hear that clearly. Move closer or to a quieter spot (6s silence timeout).'
          );
        }
      }, 6000);

      recognition.onresult = (event) => {
        clearSilenceTimer();
        let interim = '';
        const finalAlternatives: string[] = [];

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            gotResultRef.current = true;
            const altCount = Math.min(3, result.length || 1);
            for (let k = 0; k < altCount; k++) {
              const txt = result[k]?.transcript?.trim();
              if (txt && !finalAlternatives.includes(txt)) {
                finalAlternatives.push(txt);
              }
            }
          } else {
            const txt = result[0]?.transcript ?? '';
            interim += (interim ? ' ' : '') + txt.trim();
          }
        }

        if (finalAlternatives.length > 0) {
          setFailureCount(0);
          onFinalAlternatives(finalAlternatives);
        }
        setInterimTranscript(interim);
      };

      recognition.onerror = (event) => {
        clearSilenceTimer();
        setIsListening(false);
        setInterimTranscript('');
        if (event.error === 'aborted') return;

        setFailureCount((c) => c + 1);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setSpeechError(
            'Microphone access was blocked (permission denied). Allow microphone access or use "Or type it instead".'
          );
        } else {
          setSpeechError(
            `I could not hear that clearly. Move closer or to a quieter spot (${event.error}).`
          );
        }
      };

      recognition.onend = () => {
        clearSilenceTimer();
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        setIsListening(true);
      } catch {
        clearSilenceTimer();
        setFailureCount((c) => c + 1);
        setSpeechError(
          'Could not start microphone capture. Check browser permissions or use "Or type it instead".'
        );
        setIsListening(false);
      }
    },
    [clearSilenceTimer]
  );

  const stopSpeaking = useCallback(() => {
    if (isSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [isSynthesisSupported]);

  const speak = useCallback(
    (text: string) => {
      if (!isSynthesisSupported || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 0.96;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    },
    [isSynthesisSupported]
  );

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
      if (isSynthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearSilenceTimer, isSynthesisSupported]);

  return {
    isRecognitionSupported,
    isSynthesisSupported,
    isListening,
    interimTranscript,
    speechError,
    failureCount,
    clearSpeechError: () => setSpeechError(null),
    startListening,
    stopListening,
    isSpeaking,
    speak,
    stopSpeaking,
  };
}
