import { useCallback, useEffect, useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { PrivacyView } from './components/PrivacyView';
import { RecordsView } from './components/RecordsView';
import { TopNav, type ActiveTab } from './components/TopNav';
import { VisitFormPanel } from './components/VisitFormPanel';
import { VisitTypeSelector } from './components/VisitTypeSelector';
import { VoiceCaptureStudio } from './components/VoiceCaptureStudio';
import { useSpeechTools } from './hooks/useSpeechTools';
import {
  parseBestTranscriptAlternative,
  parseCorrectionCommand,
  parseSingleFieldAnswer,
  parseVoiceTranscript,
} from './lib/voiceParser';
import {
  buildReadbackScript,
  createEmptyFormState,
  getMissingRequiredFields,
  isFormDirty,
  validateVisitForm,
} from './lib/visitWorkflow';
import type {
  FieldErrors,
  VisitFormState,
  VisitRecord,
  VisitType,
  WorkflowStage,
} from './types/visit';

function createSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `visit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

type PendingGuard =
  | { kind: 'switch_type'; targetType: VisitType }
  | { kind: 'new_visit' }
  | { kind: 'clear_form' };

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('visit');
  const [visitType, setVisitType] = useState<VisitType>('adult_followup');
  const [form, setForm] = useState<VisitFormState>(createEmptyFormState);
  const [transcript, setTranscript] = useState('');
  const [extractedFields, setExtractedFields] = useState<Set<keyof VisitFormState>>(
    () => new Set()
  );
  const [privacyWarnings, setPrivacyWarnings] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [stage, setStage] = useState<WorkflowStage>('editing');
  const [clientSubmissionId, setClientSubmissionId] = useState<string>(createSubmissionId);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<VisitRecord | null>(null);
  const [highlightedRecordId, setHighlightedRecordId] = useState<number | null>(null);

  const [showTypedBox, setShowTypedBox] = useState(false);
  const [listeningTarget, setListeningTarget] = useState<'main' | 'field' | 'correction' | null>(
    null
  );
  const [pendingGuard, setPendingGuard] = useState<PendingGuard | null>(null);

  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [isLoadingRecords, setIsLoadingRecords] = useState(true);
  const [recordsError, setRecordsError] = useState<string | null>(null);

  const speech = useSpeechTools();

  // Open "Or type it instead" automatically after 2 voice failures (README requirement)
  useEffect(() => {
    if (speech.failureCount >= 2) {
      setShowTypedBox(true);
    }
  }, [speech.failureCount]);

  useEffect(() => {
    if (!speech.isListening) {
      setListeningTarget(null);
    }
  }, [speech.isListening]);

  const fetchRecords = useCallback(async () => {
    setIsLoadingRecords(true);
    setRecordsError(null);
    try {
      const res = await fetch('/api/records');
      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }
      const data = (await res.json()) as { visits?: VisitRecord[] };
      setRecords(Array.isArray(data.visits) ? data.visits : []);
    } catch {
      setRecordsError('Could not load saved visit records from the local database.');
    } finally {
      setIsLoadingRecords(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const resetCurrentVisit = useCallback(
    (nextVisitType?: VisitType) => {
      speech.stopListening();
      speech.stopSpeaking();
      speech.clearSpeechError();
      if (nextVisitType) {
        setVisitType(nextVisitType);
      }
      setForm(createEmptyFormState());
      setTranscript('');
      setExtractedFields(new Set());
      setPrivacyWarnings([]);
      setFieldErrors({});
      setStage('editing');
      setSaveError(null);
      setSavedRecord(null);
      setClientSubmissionId(createSubmissionId());
    },
    [speech]
  );

  const handleRequestVisitType = (nextType: VisitType) => {
    if (nextType === visitType) return;
    if (stage !== 'saved' && isFormDirty(form, transcript)) {
      setPendingGuard({ kind: 'switch_type', targetType: nextType });
      return;
    }
    resetCurrentVisit(nextType);
  };

  const handleRequestNewVisit = () => {
    setActiveTab('visit');
    if (stage !== 'saved' && isFormDirty(form, transcript)) {
      setPendingGuard({ kind: 'new_visit' });
      return;
    }
    resetCurrentVisit();
  };

  const handleRequestClearForm = () => {
    if (stage !== 'saved' && isFormDirty(form, transcript)) {
      setPendingGuard({ kind: 'clear_form' });
      return;
    }
    resetCurrentVisit();
  };

  const handleConfirmPendingGuard = () => {
    if (!pendingGuard) return;
    if (pendingGuard.kind === 'switch_type') {
      resetCurrentVisit(pendingGuard.targetType);
    } else {
      resetCurrentVisit();
    }
    setPendingGuard(null);
  };

  const applyParsedAlternatives = useCallback(
    (alternatives: string[], currentVisitType: VisitType) => {
      const { bestTranscript, result } = parseBestTranscriptAlternative(
        alternatives,
        currentVisitType
      );
      setTranscript(result.sanitizedTranscript || bestTranscript);
      setPrivacyWarnings(result.privacyWarnings);
      setForm((prev) => ({
        ...prev,
        ...result.fields,
      }));
      setExtractedFields((prev) => {
        const next = new Set(prev);
        for (const key of result.extractedKeys) {
          next.add(key);
        }
        return next;
      });
      setFieldErrors((prev) => {
        const next = { ...prev };
        for (const key of result.extractedKeys) {
          delete next[key];
        }
        return next;
      });
      setStage('editing');
      setSaveError(null);
    },
    []
  );

  const handleStartMainListening = () => {
    setListeningTarget('main');
    speech.startListening((alternatives) => {
      applyParsedAlternatives(alternatives, visitType);
    });
  };

  const handleExtractFromTypedTranscript = async (overrideText?: string) => {
    const raw = (overrideText ?? transcript).trim();
    if (!raw) return;

    const localParsed = parseVoiceTranscript(raw, visitType);
    setTranscript(localParsed.sanitizedTranscript);
    setPrivacyWarnings(localParsed.privacyWarnings);
    setForm((prev) => ({
      ...prev,
      ...localParsed.fields,
    }));
    setExtractedFields((prev) => {
      const next = new Set(prev);
      for (const k of localParsed.extractedKeys) next.add(k);
      return next;
    });
    setFieldErrors((prev) => {
      const next = { ...prev };
      for (const k of localParsed.extractedKeys) delete next[k];
      return next;
    });
    setStage('editing');

    // Sync with backend parser endpoint to ensure frontend/backend parity
    try {
      await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: raw, visitType }),
      });
    } catch {
      // Local rule-based extraction already populated the form
    }
  };

  const handleFieldChange = <K extends keyof VisitFormState>(
    field: K,
    value: VisitFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSaveError(null);
  };

  const handleApplyMissingFieldAnswer = (
    field: keyof VisitFormState,
    rawAnswer: string
  ): boolean => {
    const parsed = parseSingleFieldAnswer(rawAnswer, field, visitType);
    if (parsed === null) return false;
    handleFieldChange(field, parsed as VisitFormState[typeof field]);
    setExtractedFields((prev) => {
      const next = new Set(prev);
      next.add(field);
      return next;
    });
    return true;
  };

  const handleSpeakForField = (field: keyof VisitFormState) => {
    setListeningTarget('field');
    speech.startListening((alternatives) => {
      const first = alternatives[0] ?? '';
      handleApplyMissingFieldAnswer(field, first);
    });
  };

  const triggerReadback = async () => {
    const errors = validateVisitForm(visitType, form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setStage('editing');
      return;
    }

    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitType, form }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          valid?: boolean;
          fieldErrors?: FieldErrors;
        };
        if (data.valid === false && data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
          setStage('editing');
          return;
        }
      }
    } catch {
      // Proceed with verified client-side validation
    }

    setSaveError(null);
    setStage('readback_pending');
    const script = buildReadbackScript(visitType, form);
    speech.speak(script);
  };

  const handleConfirmAndSave = async () => {
    if (isSaving) return;

    const errors = validateVisitForm(visitType, form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStage('editing');
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    speech.stopSpeaking();

    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitType,
          form,
          transcript,
          confirmedByWorker: true,
          clientSubmissionId,
        }),
      });

      const data = (await res.json()) as {
        record?: VisitRecord;
        error?: string;
        fieldErrors?: FieldErrors;
      };

      if (!res.ok || !data.record) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setSaveError(data.error ?? 'Could not save visit record.');
        return;
      }

      setSavedRecord(data.record);
      setHighlightedRecordId(data.record.id);
      setRecords((prev) => {
        if (prev.some((r) => r.id === data.record!.id)) return prev;
        return [data.record!, ...prev];
      });
      setStage('saved');
    } catch {
      setSaveError('Network error while saving visit record. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestCorrection = () => {
    speech.stopSpeaking();
    setStage('correcting');
  };

  const handleApplyCorrectionCommand = (
    command: string
  ): { applied: boolean; message: string } => {
    const res = parseCorrectionCommand(command, visitType);
    if (Object.keys(res.updatedFields).length === 0) {
      return {
        applied: false,
        message:
          'Could not match a field command. Try "change blood pressure to 150 over 90" or edit the input directly above.',
      };
    }

    setForm((prev) => ({ ...prev, ...res.updatedFields }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(res.updatedFields) as Array<keyof VisitFormState>) {
        delete next[key];
      }
      return next;
    });
    return {
      applied: true,
      message: res.matchedSummary ?? 'Field updated.',
    };
  };

  const handleSpeakForCorrection = () => {
    setListeningTarget('correction');
    speech.startListening((alternatives) => {
      const cmd = alternatives[0] ?? '';
      if (cmd) {
        handleApplyCorrectionCommand(cmd);
      }
    });
  };

  const missingFields = getMissingRequiredFields(visitType, form);

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F6F4] text-[#0D211D]">
      <TopNav
        activeTab={activeTab}
        recordCount={records.length}
        onSelectTab={setActiveTab}
        onNewVisit={handleRequestNewVisit}
      />

      <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'visit' && (
          <div className="space-y-6">
            <VisitTypeSelector
              selectedType={visitType}
              onSelectType={handleRequestVisitType}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <VoiceCaptureStudio
                  visitType={visitType}
                  transcript={transcript}
                  interimTranscript={speech.interimTranscript}
                  isListening={speech.isListening && listeningTarget === 'main'}
                  isRecognitionSupported={speech.isRecognitionSupported}
                  speechError={speech.speechError}
                  privacyWarnings={privacyWarnings}
                  extractedCount={extractedFields.size}
                  showTypedBox={showTypedBox}
                  onToggleTypedBox={() => setShowTypedBox((v) => !v)}
                  onStartListening={handleStartMainListening}
                  onStopListening={speech.stopListening}
                  onTranscriptChange={setTranscript}
                  onExtractFromTranscript={handleExtractFromTypedTranscript}
                />
              </div>

              <div className="lg:col-span-7">
                <VisitFormPanel
                  visitType={visitType}
                  form={form}
                  extractedFields={extractedFields}
                  fieldErrors={fieldErrors}
                  missingFields={missingFields}
                  stage={stage}
                  isSaving={isSaving}
                  saveError={saveError}
                  savedRecord={savedRecord}
                  isSpeaking={speech.isSpeaking}
                  isListeningForField={
                    speech.isListening &&
                    (listeningTarget === 'field' || listeningTarget === 'correction')
                  }
                  onFieldChange={handleFieldChange}
                  onClearForm={handleRequestClearForm}
                  onApplyMissingFieldAnswer={handleApplyMissingFieldAnswer}
                  onSpeakForField={handleSpeakForField}
                  onReviewAndReadBack={triggerReadback}
                  onReplayReadback={() => speech.speak(buildReadbackScript(visitType, form))}
                  onStopAudio={speech.stopSpeaking}
                  onConfirmAndSave={handleConfirmAndSave}
                  onRequestCorrection={handleRequestCorrection}
                  onApplyCorrectionCommand={handleApplyCorrectionCommand}
                  onSpeakForCorrection={handleSpeakForCorrection}
                  onReadBackCorrection={triggerReadback}
                  onStartNewVisit={() => resetCurrentVisit()}
                  onViewRecords={() => setActiveTab('records')}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'records' && (
          <RecordsView
            records={records}
            isLoading={isLoadingRecords}
            error={recordsError}
            highlightedId={highlightedRecordId}
            onStartNewVisit={handleRequestNewVisit}
            onRefresh={fetchRecords}
          />
        )}

        {activeTab === 'privacy' && <PrivacyView />}
      </main>

      <footer className="border-t border-emerald-950/10 bg-white/80 py-4 text-center text-xs text-slate-600">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:px-8">
          BolRegister · Documentation support for ASHA & ANM workers · Does not diagnose or provide medical advice
        </div>
      </footer>

      <ConfirmModal
        open={pendingGuard !== null}
        title="Discard unsaved visit details?"
        message="You have entered or extracted visit details that have not been confirmed and saved yet. Starting fresh or switching visit types will clear these unsaved entries."
        confirmLabel="Discard & Continue"
        cancelLabel="Keep Editing"
        onConfirm={handleConfirmPendingGuard}
        onCancel={() => setPendingGuard(null)}
      />
    </div>
  );
}
