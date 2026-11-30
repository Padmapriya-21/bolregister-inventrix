import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inspectPrivacyBoundaries,
  normalizeSpokenNumbers,
  parseBestTranscriptAlternative,
  parseCorrectionCommand,
  parseSingleFieldAnswer,
  parseVoiceTranscript,
} from './voiceParser';
import {
  buildReadbackScript,
  createEmptyFormState,
  exportVisitsToCsv,
  formatVisitReport,
  getMissingRequiredFields,
  validateVisitForm,
} from './visitWorkflow';
import type { VisitRecord } from '../types/visit';

test('parses benchmark Adult Follow-up sentence into individual fields', () => {
  const input = 'Ramaiah, 68, BP 160 by 100, sugar 240 random, headache, medicine not taken.';
  const result = parseVoiceTranscript(input, 'adult_followup');

  assert.equal(result.fields.patientName, 'Ramaiah');
  assert.equal(result.fields.age, '68');
  assert.equal(result.fields.systolicBp, '160');
  assert.equal(result.fields.diastolicBp, '100');
  assert.equal(result.fields.bloodGlucose, '240');
  assert.equal(result.fields.glucoseType, 'random');
  assert.equal(result.fields.symptoms, 'headache');
  assert.equal(result.fields.medicineTaken, 'no');
  assert.equal(result.privacyWarnings.length, 0);
});

test('converts spoken numbers like "one sixty over hundred" and "sixty eight years old"', () => {
  assert.equal(
    normalizeSpokenNumbers('patient Ramaiah sixty eight years old BP one sixty over hundred'),
    'patient Ramaiah 68 years old BP 160 over 100'
  );

  const result = parseVoiceTranscript(
    'patient Ramaiah sixty eight years old, BP one sixty over hundred, sugar two forty, sar dard, nahi li',
    'adult_followup'
  );
  assert.equal(result.fields.patientName, 'Ramaiah');
  assert.equal(result.fields.age, '68');
  assert.equal(result.fields.systolicBp, '160');
  assert.equal(result.fields.diastolicBp, '100');
  assert.equal(result.fields.bloodGlucose, '240');
  assert.equal(result.fields.glucoseType, 'random'); // defaults to random when not stated
  assert.equal(result.fields.symptoms, 'headache');
  assert.equal(result.fields.medicineTaken, 'no');
});

test('parses Antenatal Care sentence with months pregnant and haemoglobin', () => {
  const input = 'Lakshmi, 26, 7 months pregnant, BP 118 by 76, haemoglobin 11.2, mild swelling';
  const result = parseVoiceTranscript(input, 'antenatal_care');

  assert.equal(result.fields.patientName, 'Lakshmi');
  assert.equal(result.fields.age, '26');
  assert.equal(result.fields.monthsPregnant, '7');
  assert.equal(result.fields.systolicBp, '118');
  assert.equal(result.fields.diastolicBp, '76');
  assert.equal(result.fields.haemoglobin, '11.2');
  assert.equal(result.fields.symptoms, 'mild swelling');
});

test('parses Romanised Tamil and Hindi keywords and alternative name phrasings', () => {
  const input = 'name Priya age 20 BP 120 by 80 sugar 110 fasting thalai vali medicine taken';
  const result = parseVoiceTranscript(input, 'adult_followup');

  assert.equal(result.fields.patientName, 'Priya');
  assert.equal(result.fields.age, '20');
  assert.equal(result.fields.systolicBp, '120');
  assert.equal(result.fields.diastolicBp, '80');
  assert.equal(result.fields.bloodGlucose, '110');
  assert.equal(result.fields.glucoseType, 'fasting');
  assert.equal(result.fields.symptoms, 'headache');
  assert.equal(result.fields.medicineTaken, 'yes');
});

test('picks the speech alternative that extracts the most structured fields', () => {
  const { bestTranscript, result } = parseBestTranscriptAlternative(
    ['Ramaiah sixty BP', 'Ramaiah, 68, BP 160 by 100, sugar 240'],
    'adult_followup'
  );
  assert.equal(bestTranscript, 'Ramaiah, 68, BP 160 by 100, sugar 240');
  assert.equal(result.fields.systolicBp, '160');
  assert.equal(result.fields.bloodGlucose, '240');
});

test('parses spoken correction commands like "change blood pressure to 150 over 90"', () => {
  const corr = parseCorrectionCommand('change blood pressure to 150 over 90', 'adult_followup');
  assert.equal(corr.updatedFields.systolicBp, '150');
  assert.equal(corr.updatedFields.diastolicBp, '90');
  assert.ok(corr.matchedSummary);
});

test('redacts phone and Aadhaar numbers and flags privacy warnings', () => {
  const input = 'Ramesh, 45, phone 9876543210, Aadhaar 1234 5678 9012, BP 130 by 80';
  const check = inspectPrivacyBoundaries(input);

  assert.equal(check.privacyWarnings.length, 2);
  assert.ok(!check.sanitizedTranscript.includes('9876543210'));
  assert.ok(!check.sanitizedTranscript.includes('1234 5678 9012'));
});

test('identifies missing required fields individually in logical order', () => {
  const partial = {
    ...createEmptyFormState(),
    patientName: 'Ramaiah',
    systolicBp: '160',
    diastolicBp: '100',
  };
  const missing = getMissingRequiredFields('adult_followup', partial);
  const missingKeys = missing.map((m) => m.field);

  assert.deepEqual(missingKeys, ['age', 'bloodGlucose', 'glucoseType', 'medicineTaken']);
});

test('parses single-field answers for missing field requests', () => {
  assert.equal(parseSingleFieldAnswer('68 years old', 'age', 'adult_followup'), '68');
  assert.equal(parseSingleFieldAnswer('fasting', 'glucoseType', 'adult_followup'), 'fasting');
  assert.equal(parseSingleFieldAnswer('nahi li', 'medicineTaken', 'adult_followup'), 'no');
  assert.equal(parseSingleFieldAnswer('10.8', 'haemoglobin', 'antenatal_care'), '10.8');
});

test('validates systolic > diastolic and README entry check ranges', () => {
  const badForm = {
    ...createEmptyFormState(),
    patientName: 'Meena',
    age: '30',
    systolicBp: '90',
    diastolicBp: '100',
    bloodGlucose: '120',
    glucoseType: 'fasting' as const,
    medicineTaken: 'yes' as const,
  };
  const errors = validateVisitForm('adult_followup', badForm);
  assert.ok(errors.systolicBp);
});

test('readback script stays strictly neutral without diagnosis or normal/high classification', () => {
  const form = {
    ...createEmptyFormState(),
    patientName: 'Ramaiah',
    age: '68',
    systolicBp: '160',
    diastolicBp: '100',
    bloodGlucose: '240',
    glucoseType: 'random' as const,
    symptoms: 'headache',
    medicineTaken: 'no' as const,
  };
  const script = buildReadbackScript('adult_followup', form);

  assert.match(script, /Ramaiah/);
  assert.match(script, /160 over 100/);
  assert.match(script, /240 milligrams per deciliter, random/);
  assert.doesNotMatch(script, /\b(high|low|normal|abnormal|hypertension|diabetes|diagnos)/i);
});

test('formats neutral copyable plain-text report and CSV register export', () => {
  const record: VisitRecord = {
    id: 12,
    visitType: 'antenatal_care',
    patientName: 'Lakshmi',
    age: 26,
    systolicBp: 118,
    diastolicBp: 76,
    bloodGlucose: null,
    glucoseType: null,
    monthsPregnant: 7,
    haemoglobin: 11.2,
    symptoms: 'mild swelling',
    medicineTaken: null,
    notes: 'Follow-up scheduled',
    transcript: 'Lakshmi, 26, 7 months pregnant, BP 118 by 76, haemoglobin 11.2, mild swelling',
    confirmedByWorker: true,
    createdAt: '2026-11-30T10:00:00.000Z',
  };
  const report = formatVisitReport(record);
  assert.match(report, /BOLREGISTER HOME VISIT DOCUMENTATION \(#12\)/);
  assert.match(report, /Haemoglobin: 11.2 g\/dL/);
  assert.match(report, /Documentation record only/);

  const csv = exportVisitsToCsv([record]);
  assert.match(csv, /id,created_at,visit_type,patient_name/);
  assert.match(csv, /12,2026-11-30T10:00:00.000Z,antenatal_care,Lakshmi,26,7,118,76/);
});
