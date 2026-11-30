export type VisitType = 'adult_followup' | 'antenatal_care';

export type GlucoseType = '' | 'fasting' | 'random';
export type MedicineTaken = '' | 'yes' | 'no';

export interface VisitFormState {
  patientName: string;
  age: string;
  systolicBp: string;
  diastolicBp: string;
  bloodGlucose: string;
  glucoseType: GlucoseType;
  monthsPregnant: string;
  haemoglobin: string;
  symptoms: string;
  medicineTaken: MedicineTaken;
  notes: string;
}

export interface VisitRecord {
  id: number;
  visitType: VisitType;
  patientName: string;
  age: number;
  systolicBp: number;
  diastolicBp: number;
  bloodGlucose: number | null;
  glucoseType: 'fasting' | 'random' | null;
  monthsPregnant: number | null;
  haemoglobin: number | null;
  symptoms: string;
  medicineTaken: 'yes' | 'no' | null;
  notes: string;
  transcript: string;
  confirmedByWorker: boolean;
  createdAt: string;
}

export type WorkflowStage = 'editing' | 'readback_pending' | 'correcting' | 'saved';

export interface MissingFieldPrompt {
  field: keyof VisitFormState;
  label: string;
  prompt: string;
  inputType: 'text' | 'number' | 'select_glucose' | 'select_medicine';
  unit?: string;
}

export type FieldErrors = Partial<Record<keyof VisitFormState, string>>;

export interface ParseResult {
  fields: Partial<VisitFormState>;
  extractedKeys: Array<keyof VisitFormState>;
  privacyWarnings: string[];
  sanitizedTranscript: string;
}
