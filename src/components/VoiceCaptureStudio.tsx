import { AlertCircle, Keyboard, Mic, ShieldAlert, Sparkles, Square, Volume2 } from 'lucide-react';
import type { VisitType } from '../types/visit';

interface VoiceCaptureStudioProps {
  visitType: VisitType;
  transcript: string;
  interimTranscript: string;
  isListening: boolean;
  isRecognitionSupported: boolean;
  speechError: string | null;
  privacyWarnings: string[];
  extractedCount: number;
  showTypedBox: boolean;
  onToggleTypedBox: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onTranscriptChange: (value: string) => void;
  onExtractFromTranscript: (overrideText?: string) => void;
}

const SAMPLE_ADULT =
  'Ramaiah, 68, BP 160 by 100, sugar 240 random, headache, medicine not taken.';
const SAMPLE_ANC =
  'Lakshmi, 26, 7 months pregnant, BP 118 by 76, haemoglobin 11.2, mild swelling.';

export function VoiceCaptureStudio({
  visitType,
  transcript,
  interimTranscript,
  isListening,
  isRecognitionSupported,
  speechError,
  privacyWarnings,
  extractedCount,
  showTypedBox,
  onToggleTypedBox,
  onStartListening,
  onStopListening,
  onTranscriptChange,
  onExtractFromTranscript,
}: VoiceCaptureStudioProps) {
  const samplePhrase = visitType === 'adult_followup' ? SAMPLE_ADULT : SAMPLE_ANC;

  return (
    <section
      aria-label="Voice capture and transcript"
      className="flex flex-col gap-5 rounded-2xl border border-emerald-950/10 bg-white p-5 sm:p-6 shadow-[0_10px_30px_-14px_rgba(6,78,59,0.2)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#064E3B]">
            1. Speak Visit Details
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Speak in English (en-IN) in one sentence. Extracted details fill individual form fields on the right.
          </p>
        </div>
      </div>

      {/* 3D Tactile Microphone Console */}
      <div
        className={`relative overflow-hidden rounded-xl p-5 transition-colors ${
          isListening
            ? 'bg-gradient-to-br from-[#881337] via-[#BE123C] to-[#E11D48] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
            : 'bg-gradient-to-br from-[#064E3B] to-[#0F3D3E] text-white shadow-[inset_0_1px_0_rgba(110,231,183,0.2)]'
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <button
            type="button"
            onClick={isListening ? onStopListening : onStartListening}
            aria-label={isListening ? 'Stop listening' : 'Tap microphone to speak'}
            className={`btn-tactile relative flex h-20 w-20 items-center justify-center rounded-2xl cursor-pointer transition-all ${
              isListening
                ? 'bg-white text-[#BE123C] shadow-[0_5px_0_0_#4C0519] ring-4 ring-rose-300/60'
                : 'bg-gradient-to-b from-[#34D399] to-[#10B981] text-[#022C22] shadow-[0_6px_0_0_#022C22] hover:from-[#6EE7B7] hover:to-[#34D399]'
            }`}
          >
            {isListening ? (
              <Square className="h-7 w-7 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-8 w-8 stroke-[2.25]" aria-hidden="true" />
            )}
          </button>

          <p className="mt-4 font-display text-base font-bold text-white">
            {isListening ? 'Listening now... Speak clearly' : 'Tap Microphone to Speak'}
          </p>

          {isListening ? (
            <div className="mt-2 flex flex-col items-center gap-2">
              <div className="flex items-end gap-1.5 h-5" aria-hidden="true">
                <span className="w-1.5 h-3 bg-rose-200 rounded-sm animate-bounce" />
                <span className="w-1.5 h-5 bg-white rounded-sm animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-3.5 bg-rose-200 rounded-sm animate-bounce [animation-delay:240ms]" />
                <span className="w-1.5 h-4.5 bg-white rounded-sm animate-bounce [animation-delay:360ms]" />
              </div>
              <button
                type="button"
                onClick={onStopListening}
                className="btn-tactile mt-1 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25 min-h-[40px] cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Stop Listening</span>
              </button>
            </div>
          ) : (
            <p className="mt-1 text-xs text-emerald-100/85">
              {isRecognitionSupported
                ? 'Supports spoken numbers ("one sixty over hundred") & Hindi/Tamil keywords'
                : 'Microphone speech API not supported in this browser — type below instead'}
            </p>
          )}
        </div>
      </div>

      {/* Live Interim Speech Indicator */}
      {interimTranscript && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-950">
          <span className="font-semibold">Hearing: </span>
          <span>{interimTranscript}</span>
        </div>
      )}

      {/* Speech Error Banner */}
      {speechError && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-700" aria-hidden="true" />
          <p>{speechError}</p>
        </div>
      )}

      {/* Privacy Redaction Warning Banner */}
      {privacyWarnings.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950"
        >
          <ShieldAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-700" aria-hidden="true" />
          <div className="space-y-1">
            {privacyWarnings.map((w, idx) => (
              <p key={idx}>{w}</p>
            ))}
          </div>
        </div>
      )}

      {/* Original Transcript Display + "Or type it instead" Fallback */}
      <div className="space-y-3 border-t border-slate-200/80 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-800">
            Original Transcript
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTypedBox}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 min-h-[36px] cursor-pointer"
            >
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showTypedBox ? 'Hide Typed Box' : 'Or type it instead'}</span>
            </button>
          </div>
        </div>

        {/* Always show captured original transcript for reference */}
        {!showTypedBox ? (
          <div className="min-h-[72px] rounded-xl border border-slate-200 bg-[#F8FBFA] px-3.5 py-3 text-sm text-slate-800">
            {transcript ? (
              <p className="leading-relaxed">"{transcript}"</p>
            ) : (
              <p className="text-slate-500">
                No spoken transcript yet. Tap the microphone above or click "Or type it instead".
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            <label htmlFor="visit-transcript-input" className="sr-only">
              Visit transcript text
            </label>
            <textarea
              id="visit-transcript-input"
              rows={3}
              value={transcript}
              onChange={(e) => onTranscriptChange(e.target.value)}
              placeholder={`Example: ${samplePhrase}`}
              className="w-full rounded-xl border border-emerald-900/20 bg-[#F8FBFA] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#059669] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onTranscriptChange(samplePhrase);
                  onExtractFromTranscript(samplePhrase);
                }}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-lg border border-teal-700/25 bg-teal-50 px-3 py-2 text-xs font-bold text-[#0F3D3E] hover:bg-teal-100 min-h-[40px] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                <span>
                  Load {visitType === 'adult_followup' ? 'Adult' : 'Antenatal'} Sample
                </span>
              </button>

              <button
                type="button"
                onClick={() => onExtractFromTranscript()}
                disabled={!transcript.trim()}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#065F46] to-[#064E3B] px-4 py-2 text-xs font-bold text-white shadow-[0_3px_0_0_#022C22] hover:from-[#047857] hover:to-[#065F46] disabled:opacity-45 disabled:cursor-not-allowed min-h-[40px] cursor-pointer"
              >
                <span>Extract Fields</span>
              </button>
            </div>
          </div>
        )}

        {extractedCount > 0 && (
          <p className="text-xs font-semibold text-[#047857] tabular-nums">
            Rule-based parser extracted {extractedCount} field{extractedCount === 1 ? '' : 's'} into the form.
          </p>
        )}
      </div>

      {/* Speech Service Privacy Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/90 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
        <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D3E]" aria-hidden="true" />
        <p>
          Browser speech recognition may send audio to an online speech service. BolRegister does not record or save audio files—only your confirmed text fields and transcript are saved locally.
        </p>
      </div>
    </section>
  );
}
