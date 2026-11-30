import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { VisitFormState, VisitRecord, VisitType } from '../types/visit';

const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(process.cwd(), 'bolregister.db');

let dbInstance: DatabaseSync | null = null;

interface VisitRow {
  id: number;
  visit_type: string;
  patient_name: string;
  age: number;
  systolic_bp: number;
  diastolic_bp: number;
  blood_glucose: number | null;
  glucose_type: string | null;
  months_pregnant: number | null;
  haemoglobin: number | null;
  symptoms: string;
  medicine_taken: string | null;
  notes: string;
  transcript: string;
  confirmed_by_worker: number;
  created_at: string;
}

function mapRowToVisitRecord(row: VisitRow): VisitRecord {
  return {
    id: row.id,
    visitType: row.visit_type as VisitType,
    patientName: row.patient_name,
    age: row.age,
    systolicBp: row.systolic_bp,
    diastolicBp: row.diastolic_bp,
    bloodGlucose: row.blood_glucose,
    glucoseType: row.glucose_type as 'fasting' | 'random' | null,
    monthsPregnant: row.months_pregnant,
    haemoglobin: row.haemoglobin,
    symptoms: row.symptoms,
    medicineTaken: row.medicine_taken as 'yes' | 'no' | null,
    notes: row.notes,
    transcript: row.transcript,
    confirmedByWorker: row.confirmed_by_worker === 1,
    createdAt: row.created_at,
  };
}

export function getDb(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visit_type TEXT NOT NULL CHECK (visit_type IN ('adult_followup', 'antenatal_care')),
      patient_name TEXT NOT NULL,
      age INTEGER NOT NULL,
      systolic_bp INTEGER NOT NULL,
      diastolic_bp INTEGER NOT NULL,
      blood_glucose REAL,
      glucose_type TEXT CHECK (glucose_type IN ('fasting', 'random') OR glucose_type IS NULL),
      months_pregnant INTEGER,
      haemoglobin REAL,
      symptoms TEXT NOT NULL DEFAULT '',
      medicine_taken TEXT CHECK (medicine_taken IN ('yes', 'no') OR medicine_taken IS NULL),
      notes TEXT NOT NULL DEFAULT '',
      transcript TEXT NOT NULL DEFAULT '',
      confirmed_by_worker INTEGER NOT NULL DEFAULT 1,
      client_submission_id TEXT UNIQUE,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Seed initial sample records once on first-ever database initialization
  const seededRow = db
    .prepare(`SELECT value FROM app_meta WHERE key = 'initial_seed_done'`)
    .get() as { value: string } | undefined;

  if (!seededRow) {
    const now = Date.now();
    const insertSeed = db.prepare(`
      INSERT OR IGNORE INTO visits (
        visit_type, patient_name, age, systolic_bp, diastolic_bp,
        blood_glucose, glucose_type, months_pregnant, haemoglobin,
        symptoms, medicine_taken, notes, transcript, confirmed_by_worker,
        client_submission_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    insertSeed.run(
      'adult_followup',
      'Kamala Bai',
      62,
      142,
      88,
      168,
      'random',
      null,
      null,
      'mild tiredness',
      'yes',
      'Morning tablet taken after breakfast.',
      'Kamala Bai, 62, BP 142 by 88, sugar 168 random, mild tiredness, medicine taken yes',
      'seed-adult-1',
      new Date(now - 1000 * 60 * 95).toISOString()
    );

    insertSeed.run(
      'antenatal_care',
      'Anitha Kumari',
      25,
      116,
      74,
      null,
      null,
      6,
      11.4,
      'none reported',
      null,
      'Iron and folic acid tablets reviewed.',
      'Anitha Kumari, 25, 6 months pregnant, BP 116 by 74, haemoglobin 11.4, no symptoms',
      'seed-anc-1',
      new Date(now - 1000 * 60 * 40).toISOString()
    );

    db.prepare(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('initial_seed_done', '1')`).run();
  }

  dbInstance = db;
  return db;
}

export function listVisits(filters?: { visitType?: string; q?: string }): VisitRecord[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: Array<string> = [];

  if (
    filters?.visitType &&
    (filters.visitType === 'adult_followup' || filters.visitType === 'antenatal_care')
  ) {
    clauses.push('visit_type = ?');
    params.push(filters.visitType);
  }

  if (filters?.q && filters.q.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    clauses.push('(patient_name LIKE ? OR symptoms LIKE ? OR notes LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const stmt = db.prepare(`SELECT * FROM visits ${whereSql} ORDER BY datetime(created_at) DESC, id DESC`);
  const rows = stmt.all(...params) as unknown as VisitRow[];
  return rows.map(mapRowToVisitRecord);
}

export function createVisit(input: {
  visitType: VisitType;
  form: VisitFormState;
  transcript: string;
  confirmedByWorker: boolean;
  clientSubmissionId?: string;
}): { record: VisitRecord; duplicatePrevented: boolean } {
  const db = getDb();

  if (input.clientSubmissionId) {
    const existing = db
      .prepare(`SELECT * FROM visits WHERE client_submission_id = ?`)
      .get(input.clientSubmissionId) as unknown as VisitRow | undefined;
    if (existing) {
      return {
        record: mapRowToVisitRecord(existing),
        duplicatePrevented: true,
      };
    }
  }

  const createdAt = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO visits (
      visit_type, patient_name, age, systolic_bp, diastolic_bp,
      blood_glucose, glucose_type, months_pregnant, haemoglobin,
      symptoms, medicine_taken, notes, transcript, confirmed_by_worker,
      client_submission_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const isAdult = input.visitType === 'adult_followup';
  const result = stmt.run(
    input.visitType,
    input.form.patientName.trim(),
    Number(input.form.age),
    Number(input.form.systolicBp),
    Number(input.form.diastolicBp),
    isAdult ? Number(input.form.bloodGlucose) : null,
    isAdult && input.form.glucoseType ? input.form.glucoseType : null,
    !isAdult ? Number(input.form.monthsPregnant) : null,
    !isAdult ? Number(input.form.haemoglobin) : null,
    input.form.symptoms.trim(),
    isAdult && input.form.medicineTaken ? input.form.medicineTaken : null,
    input.form.notes.trim(),
    input.transcript.trim(),
    input.confirmedByWorker ? 1 : 0,
    input.clientSubmissionId ?? null,
    createdAt
  );

  const inserted = db
    .prepare(`SELECT * FROM visits WHERE id = ?`)
    .get(Number(result.lastInsertRowid)) as unknown as VisitRow;

  return {
    record: mapRowToVisitRecord(inserted),
    duplicatePrevented: false,
  };
}

export function deleteVisitById(id: number): boolean {
  const db = getDb();
  const result = db.prepare(`DELETE FROM visits WHERE id = ?`).run(id);
  return Number(result.changes) > 0;
}
