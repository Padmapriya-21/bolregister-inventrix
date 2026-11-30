import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Edit3,
  Mic,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  FieldErrors,
  MissingFieldPrompt,
  VisitFormState,
  VisitRecord,
  VisitType,
  WorkflowStage,
} from '../types/visit';
import { buildReadbackScript, getVisitTypeLabel } from '../lib/visitWorkflow';

interface VisitFormPanelProps {
  visitType: VisitType;
  form: VisitFormState;
  extractedFields: Set<keyof VisitFormState>;
  fieldErrors: FieldErrors;
  missingFields: MissingFieldPrompt[];
  stage: WorkflowStage;
  isSaving: boolean;
  saveError: string | null;
  savedRecord: VisitRecord | null;
  isSpeaking: boolean;
  isListeningForField: boolean;
  onFieldChange: <K extends keyof VisitFormState>(field: K, value: VisitFormState[K]) => void;
  onClearForm: () => void;
  onApplyMissingFieldAnswer: (field: keyof VisitFormState, rawAnswer: string) => boolean;
  onSpeakForField: (field: keyof VisitFormState) => void;
  onReviewAndReadBack: () => void;
  onReplayReadback: () => void;
  onStopAudio: () => void;
  onConfirmAndSave: () => void;
  onRequestCorrection: () => void;
  onApplyCorrectionCommand: (command: string) => { applied: boolean; message: string };
  onSpeakForCorrection: () => void;
  onReadBackCorrection: () => void;
  onStartNewVisit: () => void;
  onViewRecords: () => void;
}

export function VisitFormPanel({
  visitType,
  form,
  extractedFields,
  fieldErrors,
  missingFields,
  stage,
  isSaving,
  saveError,
  savedRecord,
  isSpeaking,
  isListeningForField,
  onFieldChange,
  onClearForm,
  onApplyMissingFieldAnswer,
  onSpeakForField,
  onReviewAndReadBack,
  onReplayReadback,
  onStopAudio,
  onConfirmAndSave,
  onRequestCorrection,
  onApplyCorrectionCommand,
  onSpeakForCorrection,
  onReadBackCorrection,
  onStartNewVisit,
  onViewRecords,
}: VisitFormPanelProps) {
  const [missingQuickInput, setMissingQuickInput] = useState('');
  const [missingAnswerError, setMissingAnswerError] = useState<string | null>(null);
  const [showMissingPrompt, setShowMissingPrompt] = useState(false);
  const [correctionCommandInput, setCorrectionCommandInput] = useState('');
  const [correctionFeedback, setCorrectionFeedback] = useState<string | null>(null);

  const fieldRefs = useRef<Partial<Record<keyof VisitFormState, HTMLElement | null>>>({});

  const currentMissing = missingFields[0] ?? null;
  const hasAnyInput = Object.values(form).some((v) => v.trim().length > 0);

  useEffect(() => {
    setMissingQuickInput('');
    setMissingAnswerError(null);
  }, [currentMissing?.field]);

  useEffect(() => {
    if (extractedFields.size > 0 && missingFields.length > 0) {
      setShowMissingPrompt(true);
    } else if (missingFields.length === 0) {
      setShowMissingPrompt(false);
    } else if (!hasAnyInput && extractedFields.size === 0 && Object.keys(fieldErrors).length === 0) {
      setShowMissingPrompt(false);
    }
  }, [extractedFields.size, missingFields.length, hasAnyInput, fieldErrors]);

  const focusField = (field: keyof VisitFormState) => {
    const el = fieldRefs.current[field];
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleReviewClick = () => {
    if (missingFields.length > 0) {
      setShowMissingPrompt(true);
      focusField(missingFields[0].field);
    } else {
      setShowMissingPrompt(false);
    }
    onReviewAndReadBack();
  };

  const handleSubmitMissingAnswer = () => {
    if (!currentMissing) return;
    if (!missingQuickInput.trim()) {
      setMissingAnswerError(`Please enter a value for ${currentMissing.label}.`);
      return;
    }
    const ok = onApplyMissingFieldAnswer(currentMissing.field, missingQuickInput);
    if (!ok) {
      setMissingAnswerError(`Could not understand "${missingQuickInput}" for ${currentMissing.label}.`);
      return;
    }
    setMissingAnswerError(null);
    setMissingQuickInput('');
  };

  const handleApplyCorrection = () => {
    if (!correctionCommandInput.trim()) return;
    const res = onApplyCorrectionCommand(correctionCommandInput);
    setCorrectionFeedback(res.message);
    if (res.applied) {
      setCorrectionCommandInput('');
    }
  };

  const readbackText = buildReadbackScript(visitType, form);

  const inputBaseClass = (field: keyof VisitFormState) => {
    const hasErr = Boolean(fieldErrors[field]);
    const wasAuto = extractedFields.has(field);
    if (hasErr) {
      return 'w-full rounded-xl border-2 border-rose-500 bg-rose-50/40 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/30 min-h-[44px]';
    }
    if (wasAuto) {
      return 'w-full rounded-xl border border-emerald-500/70 bg-emerald-50/40 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-[#059669] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 min-h-[44px]';
    }
    return 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-emerald-500/25 min-h-[44px]';
  };

  // SAVE SUCCESS SCREEN
  if (stage === 'saved' && savedRecord) {
    return (
      <section
        aria-label="Visit saved confirmation"
        className="flex flex-col justify-between gap-6 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-white via-[#F4FBF8] to-[#ECFDF5] p-6 sm:p-8 shadow-[0_14px_34px_-14px_rgba(5,150,105,0.28)]"
      >
        <div>
          <div className="flex items-center gap-3.5">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white shadow-[0_4px_0_0_#064E3B]">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-[#047857]">
                CONFIRMED & SAVED TO REGISTER
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#064E3B]">
                Visit #{savedRecord.id} Saved Successfully
              </h2>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-700 leading-relaxed">
            {getVisitTypeLabel(savedRecord.visitType)} documentation for{' '}
            <strong className="text-slate-900">{savedRecord.patientName}</strong> has been stored in the local SQLite register. Starting a new visit will open a clean form without modifying this saved record.
          </p>

          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 rounded-xl border border-emerald-900/10 bg-white p-4 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">Patient</dt>
              <dd className="mt-0.5 font-bold text-slate-900">{savedRecord.patientName}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Age</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                {savedRecord.age} yrs
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Blood Pressure</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                {savedRecord.systolicBp}/{savedRecord.diastolicBp} mmHg
              </dd>
            </div>
            {savedRecord.visitType === 'adult_followup' ? (
              <>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Blood Glucose</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {savedRecord.bloodGlucose} mg/dL ({savedRecord.glucoseType})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Medicine Taken</dt>
                  <dd className="mt-0.5 font-bold text-slate-900">
                    {savedRecord.medicineTaken === 'yes' ? 'Yes' : 'No'}
                  </dd>
                </div>
              </>
            ) : (
              <>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Months Pregnant</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {savedRecord.monthsPregnant} months
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Haemoglobin</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {savedRecord.haemoglobin} g/dL
                  </dd>
                </div>
              </>
            )}
            <div>
              <dt className="text-xs font-medium text-slate-500">Symptoms</dt>
              <dd className="mt-0.5 font-medium text-slate-800">
                {savedRecord.symptoms || 'None recorded'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onStartNewVisit}
            className="btn-tactile flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#10B981] to-[#059669] px-5 py-3 text-sm font-bold text-white shadow-[0_4px_0_0_#064E3B] hover:from-[#059669] hover:to-[#047857] min-h-[48px] cursor-pointer"
          >
            <span>Start New Visit</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onViewRecords}
            className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl border border-[#064E3B]/25 bg-white px-5 py-3 text-sm font-bold text-[#064E3B] shadow-[0_3px_0_0_rgba(6,78,59,0.15)] hover:bg-emerald-50 min-h-[48px] cursor-pointer"
          >
            <span>View Saved Records</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Structured visit fields and confirmation"
      className="flex flex-col gap-5 rounded-2xl border border-emerald-950/10 bg-white p-5 sm:p-6 shadow-[0_10px_30px_-14px_rgba(6,78,59,0.2)]"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#064E3B]">
            2. Review & Edit {getVisitTypeLabel(visitType)} Fields
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            All extracted values appear in individual editable fields below.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearForm}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[38px] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear Form</span>
        </button>
      </div>

      {/* Individual Missing-Field Request Prompt */}
      {(showMissingPrompt || (hasAnyInput && Object.keys(fieldErrors).length > 0)) &&
        currentMissing &&
        stage === 'editing' && (
        <div
          role="region"
          aria-label="Missing required field prompt"
          className="rounded-xl border border-amber-400/80 bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/60 p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-amber-900 tabular-nums">
                  Missing Required Field (1 of {missingFields.length}): {currentMissing.label}
                </p>
                <p className="mt-0.5 text-sm font-medium text-amber-950">
                  {currentMissing.prompt}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => focusField(currentMissing.field)}
              className="text-xs font-bold text-amber-900 underline underline-offset-2 hover:text-amber-700 cursor-pointer"
            >
              Jump to field
            </button>
          </div>

          <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {currentMissing.inputType === 'select_glucose' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onFieldChange('glucoseType', 'fasting')}
                  className="btn-tactile rounded-lg bg-white border border-amber-400 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 min-h-[40px] cursor-pointer"
                >
                  Set Fasting
                </button>
                <button
                  type="button"
                  onClick={() => onFieldChange('glucoseType', 'random')}
                  className="btn-tactile rounded-lg bg-white border border-amber-400 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 min-h-[40px] cursor-pointer"
                >
                  Set Random
                </button>
              </div>
            ) : currentMissing.inputType === 'select_medicine' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onFieldChange('medicineTaken', 'yes')}
                  className="btn-tactile rounded-lg bg-white border border-amber-400 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 min-h-[40px] cursor-pointer"
                >
                  Medicine Taken: Yes
                </button>
                <button
                  type="button"
                  onClick={() => onFieldChange('medicineTaken', 'no')}
                  className="btn-tactile rounded-lg bg-white border border-amber-400 px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 min-h-[40px] cursor-pointer"
                >
                  Medicine Taken: No
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  aria-label={`Enter ${currentMissing.label}`}
                  value={missingQuickInput}
                  onChange={(e) => {
                    setMissingQuickInput(e.target.value);
                    setMissingAnswerError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSubmitMissingAnswer();
                    }
                  }}
                  placeholder={`Enter ${currentMissing.label}${currentMissing.unit ? ` (${currentMissing.unit})` : ''}`}
                  className="flex-1 rounded-lg border border-amber-400 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-600 focus:outline-none min-h-[40px]"
                />
                <button
                  type="button"
                  onClick={() => onSpeakForField(currentMissing.field)}
                  className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-500 bg-white px-3 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100 min-h-[40px] cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isListeningForField ? 'Listening...' : 'Speak Field'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSubmitMissingAnswer}
                  className="btn-tactile rounded-lg bg-[#D97706] px-4 py-2 text-xs font-bold text-white shadow-[0_2px_0_0_#92400E] hover:bg-[#B45309] min-h-[40px] cursor-pointer"
                >
                  Apply & Next
                </button>
              </>
            )}
          </div>
          {missingAnswerError && (
            <p className="mt-2 text-xs font-semibold text-rose-700">{missingAnswerError}</p>
          )}
        </div>
      )}

      {/* Individual Editable Form Fields Grid */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleReviewClick();
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        noValidate
      >
        {/* Patient Name */}
        <div className="sm:col-span-1">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="field-patientName" className="text-sm font-bold text-slate-800">
              Patient Name <span className="text-rose-600">*</span>
            </label>
            {extractedFields.has('patientName') && (
              <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
            )}
          </div>
          <input
            id="field-patientName"
            ref={(el) => {
              fieldRefs.current.patientName = el;
            }}
            type="text"
            value={form.patientName}
            onChange={(e) => onFieldChange('patientName', e.target.value)}
            placeholder="e.g. Ramaiah"
            className={inputBaseClass('patientName')}
          />
          {fieldErrors.patientName && (
            <p className="mt-1 text-xs font-semibold text-rose-600">{fieldErrors.patientName}</p>
          )}
        </div>

        {/* Age */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="field-age" className="text-sm font-bold text-slate-800">
              Age (years) <span className="text-rose-600">*</span>
            </label>
            {extractedFields.has('age') && (
              <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
            )}
          </div>
          <input
            id="field-age"
            ref={(el) => {
              fieldRefs.current.age = el;
            }}
            type="number"
            inputMode="numeric"
            min={0}
            max={120}
            value={form.age}
            onChange={(e) => onFieldChange('age', e.target.value)}
            placeholder="e.g. 68"
            className={`${inputBaseClass('age')} font-mono tabular-nums`}
          />
          {fieldErrors.age && (
            <p className="mt-1 text-xs font-semibold text-rose-600">{fieldErrors.age}</p>
          )}
        </div>

        {/* Antenatal Care: Months Pregnant */}
        {visitType === 'antenatal_care' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="field-monthsPregnant" className="text-sm font-bold text-slate-800">
                Months Pregnant <span className="text-rose-600">*</span>
              </label>
              {extractedFields.has('monthsPregnant') && (
                <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
              )}
            </div>
            <input
              id="field-monthsPregnant"
              ref={(el) => {
                fieldRefs.current.monthsPregnant = el;
              }}
              type="number"
              inputMode="numeric"
              min={1}
              max={9}
              value={form.monthsPregnant}
              onChange={(e) => onFieldChange('monthsPregnant', e.target.value)}
              placeholder="1–9"
              className={`${inputBaseClass('monthsPregnant')} font-mono tabular-nums`}
            />
            {fieldErrors.monthsPregnant && (
              <p className="mt-1 text-xs font-semibold text-rose-600">
                {fieldErrors.monthsPregnant}
              </p>
            )}
          </div>
        )}

        {/* Systolic BP */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="field-systolicBp" className="text-sm font-bold text-slate-800">
              Systolic BP (mmHg) <span className="text-rose-600">*</span>
            </label>
            {extractedFields.has('systolicBp') && (
              <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
            )}
          </div>
          <input
            id="field-systolicBp"
            ref={(el) => {
              fieldRefs.current.systolicBp = el;
            }}
            type="number"
            inputMode="numeric"
            min={70}
            max={260}
            value={form.systolicBp}
            onChange={(e) => onFieldChange('systolicBp', e.target.value)}
            placeholder="e.g. 160"
            className={`${inputBaseClass('systolicBp')} font-mono tabular-nums`}
          />
          {fieldErrors.systolicBp && (
            <p className="mt-1 text-xs font-semibold text-rose-600">{fieldErrors.systolicBp}</p>
          )}
        </div>

        {/* Diastolic BP */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="field-diastolicBp" className="text-sm font-bold text-slate-800">
              Diastolic BP (mmHg) <span className="text-rose-600">*</span>
            </label>
            {extractedFields.has('diastolicBp') && (
              <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
            )}
          </div>
          <input
            id="field-diastolicBp"
            ref={(el) => {
              fieldRefs.current.diastolicBp = el;
            }}
            type="number"
            inputMode="numeric"
            min={30}
            max={150}
            value={form.diastolicBp}
            onChange={(e) => onFieldChange('diastolicBp', e.target.value)}
            placeholder="e.g. 100"
            className={`${inputBaseClass('diastolicBp')} font-mono tabular-nums`}
          />
          {fieldErrors.diastolicBp && (
            <p className="mt-1 text-xs font-semibold text-rose-600">{fieldErrors.diastolicBp}</p>
          )}
        </div>

        {/* Adult Follow-up: Blood Glucose + Type + Medicine Taken */}
        {visitType === 'adult_followup' && (
          <>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="field-bloodGlucose" className="text-sm font-bold text-slate-800">
                  Blood Glucose (mg/dL) <span className="text-rose-600">*</span>
                </label>
                {extractedFields.has('bloodGlucose') && (
                  <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
                )}
              </div>
              <input
                id="field-bloodGlucose"
                ref={(el) => {
                  fieldRefs.current.bloodGlucose = el;
                }}
                type="number"
                inputMode="decimal"
                min={30}
                max={600}
                step="0.1"
                value={form.bloodGlucose}
                onChange={(e) => onFieldChange('bloodGlucose', e.target.value)}
                placeholder="e.g. 240"
                className={`${inputBaseClass('bloodGlucose')} font-mono tabular-nums`}
              />
              {fieldErrors.bloodGlucose && (
                <p className="mt-1 text-xs font-semibold text-rose-600">
                  {fieldErrors.bloodGlucose}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-bold text-slate-800">
                  Glucose Type <span className="text-rose-600">*</span>
                </span>
                {extractedFields.has('glucoseType') && (
                  <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
                )}
              </div>
              <div
                ref={(el) => {
                  fieldRefs.current.glucoseType = el;
                }}
                tabIndex={-1}
                role="group"
                aria-label="Glucose type"
                className="grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  aria-pressed={form.glucoseType === 'fasting'}
                  onClick={() => onFieldChange('glucoseType', 'fasting')}
                  className={`btn-tactile rounded-xl px-3 py-2.5 text-sm font-bold min-h-[44px] cursor-pointer transition-all ${
                    form.glucoseType === 'fasting'
                      ? 'bg-[#065F46] text-white shadow-[0_3px_0_0_#022C22]'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Fasting
                </button>
                <button
                  type="button"
                  aria-pressed={form.glucoseType === 'random'}
                  onClick={() => onFieldChange('glucoseType', 'random')}
                  className={`btn-tactile rounded-xl px-3 py-2.5 text-sm font-bold min-h-[44px] cursor-pointer transition-all ${
                    form.glucoseType === 'random'
                      ? 'bg-[#065F46] text-white shadow-[0_3px_0_0_#022C22]'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Random
                </button>
              </div>
              {fieldErrors.glucoseType && (
                <p className="mt-1 text-xs font-semibold text-rose-600">
                  {fieldErrors.glucoseType}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-bold text-slate-800">
                  Medicine Taken <span className="text-rose-600">*</span>
                </span>
                {extractedFields.has('medicineTaken') && (
                  <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
                )}
              </div>
              <div
                ref={(el) => {
                  fieldRefs.current.medicineTaken = el;
                }}
                tabIndex={-1}
                role="group"
                aria-label="Medicine taken"
                className="grid grid-cols-2 gap-3 max-w-md"
              >
                <button
                  type="button"
                  aria-pressed={form.medicineTaken === 'yes'}
                  onClick={() => onFieldChange('medicineTaken', 'yes')}
                  className={`btn-tactile rounded-xl px-4 py-2.5 text-sm font-bold min-h-[44px] cursor-pointer ${
                    form.medicineTaken === 'yes'
                      ? 'bg-[#059669] text-white shadow-[0_3px_0_0_#064E3B]'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Yes (Taken)
                </button>
                <button
                  type="button"
                  aria-pressed={form.medicineTaken === 'no'}
                  onClick={() => onFieldChange('medicineTaken', 'no')}
                  className={`btn-tactile rounded-xl px-4 py-2.5 text-sm font-bold min-h-[44px] cursor-pointer ${
                    form.medicineTaken === 'no'
                      ? 'bg-[#E11D48] text-white shadow-[0_3px_0_0_#881337]'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  No (Not Taken)
                </button>
              </div>
              {fieldErrors.medicineTaken && (
                <p className="mt-1 text-xs font-semibold text-rose-600">
                  {fieldErrors.medicineTaken}
                </p>
              )}
            </div>
          </>
        )}

        {/* Antenatal Care: Haemoglobin */}
        {visitType === 'antenatal_care' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="field-haemoglobin" className="text-sm font-bold text-slate-800">
                Haemoglobin (g/dL) <span className="text-rose-600">*</span>
              </label>
              {extractedFields.has('haemoglobin') && (
                <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
              )}
            </div>
            <input
              id="field-haemoglobin"
              ref={(el) => {
                fieldRefs.current.haemoglobin = el;
              }}
              type="number"
              inputMode="decimal"
              min={3}
              max={20}
              step="0.1"
              value={form.haemoglobin}
              onChange={(e) => onFieldChange('haemoglobin', e.target.value)}
              placeholder="e.g. 11.2"
              className={`${inputBaseClass('haemoglobin')} font-mono tabular-nums`}
            />
            {fieldErrors.haemoglobin && (
              <p className="mt-1 text-xs font-semibold text-rose-600">
                {fieldErrors.haemoglobin}
              </p>
            )}
          </div>
        )}

        {/* Symptoms */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="field-symptoms" className="text-sm font-bold text-slate-800">
              Symptoms
            </label>
            {extractedFields.has('symptoms') && (
              <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
            )}
          </div>
          <input
            id="field-symptoms"
            ref={(el) => {
              fieldRefs.current.symptoms = el;
            }}
            type="text"
            value={form.symptoms}
            onChange={(e) => onFieldChange('symptoms', e.target.value)}
            placeholder="e.g. headache, mild swelling, or None reported"
            className={inputBaseClass('symptoms')}
          />
        </div>

        {/* Notes */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="field-notes" className="text-sm font-bold text-slate-800">
              Notes (Optional)
            </label>
            {extractedFields.has('notes') && (
              <span className="text-[11px] font-semibold text-[#047857]">Auto-filled</span>
            )}
          </div>
          <textarea
            id="field-notes"
            ref={(el) => {
              fieldRefs.current.notes = el;
            }}
            rows={2}
            value={form.notes}
            onChange={(e) => onFieldChange('notes', e.target.value)}
            placeholder="Additional observations (no phone numbers, Aadhaar, or addresses)"
            className={inputBaseClass('notes')}
          />
        </div>

        {/* Primary Action: Trigger Readback */}
        {stage === 'editing' && (
          <div className="sm:col-span-2 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-200/80">
            <p className="text-xs text-slate-500">
              Records save only after readback and explicit confirmation.
            </p>
            <button
              type="submit"
              className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#10B981] to-[#059669] px-6 py-3 text-sm font-bold text-white shadow-[0_4px_0_0_#064E3B] hover:from-[#059669] hover:to-[#047857] min-h-[48px] cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="h-4.5 w-4.5" aria-hidden="true" />
              <span>Review & Read Back</span>
            </button>
          </div>
        )}
      </form>

      {/* READBACK & EXPLICIT CONFIRMATION STAGE */}
      {stage === 'readback_pending' && (
        <div
          role="region"
          aria-label="Readback and explicit confirmation"
          className="rounded-xl border-2 border-[#059669] bg-gradient-to-br from-[#ECFDF5] to-white p-5 shadow-md space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#064E3B]">
              3. Read-Back Verification — Is This Correct?
            </h3>
            <button
              type="button"
              onClick={isSpeaking ? onStopAudio : onReplayReadback}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/25 bg-white px-3 py-1.5 text-xs font-bold text-[#065F46] hover:bg-emerald-50 min-h-[36px] cursor-pointer"
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Stop Audio</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay Audio</span>
                </>
              )}
            </button>
          </div>

          <p className="rounded-lg border border-emerald-900/10 bg-white p-3.5 text-sm leading-relaxed text-slate-800">
            {readbackText}
          </p>

          {saveError && (
            <p role="alert" className="text-xs font-bold text-rose-700">
              {saveError}
            </p>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={onConfirmAndSave}
              disabled={isSaving}
              className="btn-tactile flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#10B981] to-[#059669] px-5 py-3 text-sm font-bold text-white shadow-[0_4px_0_0_#064E3B] hover:from-[#059669] hover:to-[#047857] disabled:opacity-50 min-h-[48px] cursor-pointer"
            >
              <Check className="h-4.5 w-4.5" aria-hidden="true" />
              <span>{isSaving ? 'Saving Visit...' : 'Yes, Confirm & Save'}</span>
            </button>

            <button
              type="button"
              onClick={onRequestCorrection}
              disabled={isSaving}
              className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] px-5 py-3 text-sm font-bold text-white shadow-[0_4px_0_0_#92400E] hover:from-[#D97706] hover:to-[#B45309] min-h-[48px] cursor-pointer"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span>No, Needs Correction</span>
            </button>
          </div>
        </div>
      )}

      {/* CORRECTION FLOW STAGE */}
      {stage === 'correcting' && (
        <div
          role="region"
          aria-label="Field correction mode"
          className="rounded-xl border-2 border-[#D97706] bg-gradient-to-br from-[#FFFBEB] to-white p-5 shadow-md space-y-4"
        >
          <div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-amber-950">
              Correct a Field, Then Read Back Again
            </h3>
            <p className="mt-1 text-xs text-amber-900">
              Edit any input above directly, tap a field chip to jump there, or speak/type a command like "change blood pressure to 150 over 90".
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['patientName', 'Name'],
                ['age', 'Age'],
                ['systolicBp', 'Systolic BP'],
                ['diastolicBp', 'Diastolic BP'],
                ...(visitType === 'adult_followup'
                  ? ([
                      ['bloodGlucose', 'Glucose'],
                      ['glucoseType', 'Glucose Type'],
                      ['medicineTaken', 'Medicine'],
                    ] as const)
                  : ([
                      ['monthsPregnant', 'Months'],
                      ['haemoglobin', 'Haemoglobin'],
                    ] as const)),
                ['symptoms', 'Symptoms'],
                ['notes', 'Notes'],
              ] as Array<[keyof VisitFormState, string]>
            ).map(([fieldKey, label]) => (
              <button
                key={fieldKey}
                type="button"
                onClick={() => focusField(fieldKey)}
                className="rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-100 min-h-[36px] cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              aria-label="Spoken or typed correction command"
              value={correctionCommandInput}
              onChange={(e) => setCorrectionCommandInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyCorrection();
                }
              }}
              placeholder='e.g. "change blood pressure to 150 over 90"'
              className="flex-1 rounded-xl border border-amber-400 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none min-h-[44px]"
            />
            <button
              type="button"
              onClick={onSpeakForCorrection}
              className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500 bg-white px-3.5 py-2.5 text-xs font-bold text-amber-950 hover:bg-amber-100 min-h-[44px] cursor-pointer"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>{isListeningForField ? 'Listening...' : 'Speak Correction'}</span>
            </button>
            <button
              type="button"
              onClick={handleApplyCorrection}
              className="btn-tactile rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-800 min-h-[44px] cursor-pointer"
            >
              Apply Command
            </button>
          </div>

          {correctionFeedback && (
            <p className="text-xs font-semibold text-amber-950">{correctionFeedback}</p>
          )}

          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onReadBackCorrection}
              className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#10B981] to-[#059669] px-5 py-3 text-sm font-bold text-white shadow-[0_4px_0_0_#064E3B] hover:from-[#059669] hover:to-[#047857] min-h-[48px] cursor-pointer"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Read Back Correction</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
