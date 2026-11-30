import type {
  FieldErrors,
  MissingFieldPrompt,
  VisitFormState,
  VisitRecord,
  VisitType,
} from '../types/visit';

export function createEmptyFormState(): VisitFormState {
  return {
    patientName: '',
    age: '',
    systolicBp: '',
    diastolicBp: '',
    bloodGlucose: '',
    glucoseType: '',
    monthsPregnant: '',
    haemoglobin: '',
    symptoms: '',
    medicineTaken: '',
    notes: '',
  };
}

export function getVisitTypeLabel(visitType: VisitType): string {
  return visitType === 'adult_followup' ? 'Adult Follow-up' : 'Antenatal Care';
}

export function getMissingRequiredFields(
  visitType: VisitType,
  form: VisitFormState
): MissingFieldPrompt[] {
  const missing: MissingFieldPrompt[] = [];

  if (!form.patientName.trim()) {
    missing.push({
      field: 'patientName',
      label: 'Patient Name',
      prompt: 'Please state or enter the patient name.',
      inputType: 'text',
    });
  }

  if (!form.age.trim()) {
    missing.push({
      field: 'age',
      label: 'Age',
      prompt: 'Please state or enter the patient age in years.',
      inputType: 'number',
      unit: 'years',
    });
  }

  if (visitType === 'antenatal_care' && !form.monthsPregnant.trim()) {
    missing.push({
      field: 'monthsPregnant',
      label: 'Months Pregnant',
      prompt: 'Please state or enter the number of months pregnant (1–9).',
      inputType: 'number',
      unit: 'months',
    });
  }

  if (!form.systolicBp.trim()) {
    missing.push({
      field: 'systolicBp',
      label: 'Systolic Blood Pressure',
      prompt: 'Please state or enter the systolic blood pressure (upper number).',
      inputType: 'number',
      unit: 'mmHg',
    });
  }

  if (!form.diastolicBp.trim()) {
    missing.push({
      field: 'diastolicBp',
      label: 'Diastolic Blood Pressure',
      prompt: 'Please state or enter the diastolic blood pressure (lower number).',
      inputType: 'number',
      unit: 'mmHg',
    });
  }

  if (visitType === 'adult_followup') {
    if (!form.bloodGlucose.trim()) {
      missing.push({
        field: 'bloodGlucose',
        label: 'Blood Glucose',
        prompt: 'Please state or enter the blood glucose reading.',
        inputType: 'number',
        unit: 'mg/dL',
      });
    }
    if (!form.glucoseType) {
      missing.push({
        field: 'glucoseType',
        label: 'Glucose Type',
        prompt: 'Please specify whether the glucose reading is Fasting or Random.',
        inputType: 'select_glucose',
      });
    }
    if (!form.medicineTaken) {
      missing.push({
        field: 'medicineTaken',
        label: 'Medicine Taken',
        prompt: 'Please confirm whether prescribed medicine was taken: Yes or No.',
        inputType: 'select_medicine',
      });
    }
  }

  if (visitType === 'antenatal_care' && !form.haemoglobin.trim()) {
    missing.push({
      field: 'haemoglobin',
      label: 'Haemoglobin',
      prompt: 'Please state or enter the haemoglobin value.',
      inputType: 'number',
      unit: 'g/dL',
    });
  }

  return missing;
}

/**
 * Entry validation checks only (never clinical judgment).
 * Matches README ranges: age 0-120, systolic 70-260, diastolic 30-150,
 * systolic > diastolic, sugar 30-600, months 1-9, haemoglobin 3-20.
 */
export function validateVisitForm(
  visitType: VisitType,
  form: VisitFormState
): FieldErrors {
  const errors: FieldErrors = {};

  if (!form.patientName.trim()) {
    errors.patientName = 'Patient name is required.';
  } else if (form.patientName.trim().length < 2) {
    errors.patientName = 'Enter at least 2 characters for the patient name.';
  } else if (/\d{6,}/.test(form.patientName)) {
    errors.patientName = 'Do not enter phone or ID numbers in the patient name field.';
  }

  const ageNum = Number(form.age);
  if (!form.age.trim()) {
    errors.age = 'Age is required.';
  } else if (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 120) {
    errors.age = 'Enter a whole number between 0 and 120.';
  }

  const sysNum = Number(form.systolicBp);
  if (!form.systolicBp.trim()) {
    errors.systolicBp = 'Systolic BP is required.';
  } else if (!Number.isFinite(sysNum) || sysNum < 70 || sysNum > 260) {
    errors.systolicBp = 'Enter a systolic value between 70 and 260 mmHg.';
  }

  const diaNum = Number(form.diastolicBp);
  if (!form.diastolicBp.trim()) {
    errors.diastolicBp = 'Diastolic BP is required.';
  } else if (!Number.isFinite(diaNum) || diaNum < 30 || diaNum > 150) {
    errors.diastolicBp = 'Enter a diastolic value between 30 and 150 mmHg.';
  }

  if (
    !errors.systolicBp &&
    !errors.diastolicBp &&
    Number.isFinite(sysNum) &&
    Number.isFinite(diaNum) &&
    sysNum <= diaNum
  ) {
    errors.systolicBp = 'Systolic BP must be greater than Diastolic BP.';
  }

  if (visitType === 'adult_followup') {
    const glucoseNum = Number(form.bloodGlucose);
    if (!form.bloodGlucose.trim()) {
      errors.bloodGlucose = 'Blood glucose is required.';
    } else if (!Number.isFinite(glucoseNum) || glucoseNum < 30 || glucoseNum > 600) {
      errors.bloodGlucose = 'Enter a glucose reading between 30 and 600 mg/dL.';
    }

    if (form.glucoseType !== 'fasting' && form.glucoseType !== 'random') {
      errors.glucoseType = 'Select Fasting or Random.';
    }

    if (form.medicineTaken !== 'yes' && form.medicineTaken !== 'no') {
      errors.medicineTaken = 'Select Yes or No.';
    }
  }

  if (visitType === 'antenatal_care') {
    const monthsNum = Number(form.monthsPregnant);
    if (!form.monthsPregnant.trim()) {
      errors.monthsPregnant = 'Months pregnant is required.';
    } else if (!Number.isInteger(monthsNum) || monthsNum < 1 || monthsNum > 9) {
      errors.monthsPregnant = 'Enter whole months between 1 and 9.';
    }

    const hbNum = Number(form.haemoglobin);
    if (!form.haemoglobin.trim()) {
      errors.haemoglobin = 'Haemoglobin is required.';
    } else if (!Number.isFinite(hbNum) || hbNum < 3 || hbNum > 20) {
      errors.haemoglobin = 'Enter a haemoglobin value between 3 and 20 g/dL.';
    }
  }

  return errors;
}

/**
 * Generates a strictly neutral, documentation-only readback script.
 * Never diagnoses and never labels readings as normal, high, or low.
 */
export function buildReadbackScript(visitType: VisitType, form: VisitFormState): string {
  const name = form.patientName.trim() || 'Unnamed patient';
  const age = form.age.trim() || 'not recorded';
  const bp = `${form.systolicBp.trim() || 'not recorded'} over ${form.diastolicBp.trim() || 'not recorded'} millimeters of mercury`;
  const symptoms = form.symptoms.trim() || 'none recorded';
  const notes = form.notes.trim();

  if (visitType === 'adult_followup') {
    const glucoseTypeLabel = form.glucoseType ? form.glucoseType : 'random';
    const medicineLabel =
      form.medicineTaken === 'yes' ? 'Yes' : form.medicineTaken === 'no' ? 'No' : 'not recorded';

    return [
      `Adult Follow-up visit for ${name}, age ${age} years.`,
      `Blood pressure recorded as ${bp}.`,
      `Blood glucose recorded as ${form.bloodGlucose.trim() || 'not recorded'} milligrams per deciliter, ${glucoseTypeLabel}.`,
      `Symptoms: ${symptoms}.`,
      `Medicine taken: ${medicineLabel}.`,
      notes ? `Notes: ${notes}.` : '',
      'Is this correct?',
    ]
      .filter(Boolean)
      .join(' ');
  }

  return [
    `Antenatal Care visit for ${name}, age ${age} years, ${form.monthsPregnant.trim() || 'not recorded'} months pregnant.`,
    `Blood pressure recorded as ${bp}.`,
    `Haemoglobin recorded as ${form.haemoglobin.trim() || 'not recorded'} grams per deciliter.`,
    `Symptoms: ${symptoms}.`,
    notes ? `Notes: ${notes}.` : '',
    'Is this correct?',
  ]
    .filter(Boolean)
    .join(' ');
}

export function formatRegisterRow(record: VisitRecord): string {
  const dateStr = new Date(record.createdAt).toLocaleDateString();
  if (record.visitType === 'adult_followup') {
    return `${dateStr} | Adult Follow-up | ${record.patientName} (${record.age}y) | BP ${record.systolicBp}/${record.diastolicBp} | Sugar ${record.bloodGlucose ?? '-'} (${record.glucoseType ?? 'random'}) | Med: ${record.medicineTaken === 'yes' ? 'Yes' : 'No'} | ${record.symptoms || 'No symptoms'}`;
  }
  return `${dateStr} | Antenatal Care | ${record.patientName} (${record.age}y) | ${record.monthsPregnant ?? '-'} mo | BP ${record.systolicBp}/${record.diastolicBp} | Hb ${record.haemoglobin ?? '-'} g/dL | ${record.symptoms || 'No symptoms'}`;
}

export function formatVisitReport(record: VisitRecord): string {
  const header = `BOLREGISTER HOME VISIT DOCUMENTATION (#${record.id})`;
  const typeLabel = getVisitTypeLabel(record.visitType);
  const dateStr = new Date(record.createdAt).toLocaleString();

  const lines = [
    header,
    `Visit Type: ${typeLabel}`,
    `Recorded At: ${dateStr}`,
    `Patient Name: ${record.patientName}`,
    `Age: ${record.age} years`,
  ];

  if (record.visitType === 'antenatal_care') {
    lines.push(`Months Pregnant: ${record.monthsPregnant ?? 'N/A'}`);
  }

  lines.push(`Blood Pressure: ${record.systolicBp}/${record.diastolicBp} mmHg`);

  if (record.visitType === 'adult_followup') {
    const gType = record.glucoseType ? ` (${record.glucoseType})` : '';
    lines.push(`Blood Glucose: ${record.bloodGlucose ?? 'N/A'} mg/dL${gType}`);
    lines.push(
      `Medicine Taken: ${record.medicineTaken === 'yes' ? 'Yes' : record.medicineTaken === 'no' ? 'No' : 'N/A'}`
    );
  } else {
    lines.push(`Haemoglobin: ${record.haemoglobin ?? 'N/A'} g/dL`);
  }

  lines.push(`Symptoms: ${record.symptoms || 'None recorded'}`);
  if (record.notes) {
    lines.push(`Notes: ${record.notes}`);
  }
  if (record.transcript) {
    lines.push(`Original Transcript: "${record.transcript}"`);
  }
  lines.push('Note: Documentation record only. Does not contain medical advice or diagnosis.');

  return lines.join('\n');
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportVisitsToCsv(records: VisitRecord[]): string {
  const headers = [
    'id',
    'created_at',
    'visit_type',
    'patient_name',
    'age',
    'months_pregnant',
    'systolic_bp',
    'diastolic_bp',
    'blood_glucose',
    'glucose_type',
    'haemoglobin',
    'symptoms',
    'medicine_taken',
    'notes',
    'transcript',
  ];

  const rows = records.map((r) =>
    [
      r.id,
      r.createdAt,
      r.visitType,
      r.patientName,
      r.age,
      r.monthsPregnant,
      r.systolicBp,
      r.diastolicBp,
      r.bloodGlucose,
      r.glucoseType,
      r.haemoglobin,
      r.symptoms,
      r.medicineTaken,
      r.notes,
      r.transcript,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function isFormDirty(form: VisitFormState, transcript: string): boolean {
  if (transcript.trim().length > 0) return true;
  return Object.values(form).some((value) => value.trim().length > 0);
}
