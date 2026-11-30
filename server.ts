import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createVisit, getDb, listVisits } from './src/db/database';
import {
  inspectPrivacyBoundaries,
  parseBestTranscriptAlternative,
  parseCorrectionCommand,
  parseSingleFieldAnswer,
  parseVoiceTranscript,
} from './src/lib/voiceParser';
import {
  buildReadbackScript,
  exportVisitsToCsv,
  formatRegisterRow,
  formatVisitReport,
  getMissingRequiredFields,
  validateVisitForm,
} from './src/lib/visitWorkflow';
import type { VisitFormState, VisitType } from './src/types/visit';

const PORT = 3000;

function normalizeFormPayload(raw: Partial<VisitFormState> | undefined): VisitFormState {
  const f = raw ?? {};
  return {
    patientName: String(f.patientName ?? ''),
    age: String(f.age ?? ''),
    systolicBp: String(f.systolicBp ?? ''),
    diastolicBp: String(f.diastolicBp ?? ''),
    bloodGlucose: String(f.bloodGlucose ?? ''),
    glucoseType:
      f.glucoseType === 'fasting' || f.glucoseType === 'random' ? f.glucoseType : '',
    monthsPregnant: String(f.monthsPregnant ?? ''),
    haemoglobin: String(f.haemoglobin ?? ''),
    symptoms: String(f.symptoms ?? ''),
    medicineTaken: f.medicineTaken === 'yes' || f.medicineTaken === 'no' ? f.medicineTaken : '',
    notes: String(f.notes ?? ''),
  };
}

async function startServer() {
  getDb();

  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'bolregister' });
  });

  app.post('/api/parse', (req, res) => {
    const body = req.body as {
      transcript?: unknown;
      alternatives?: unknown;
      visitType?: unknown;
    };
    const visitType: VisitType =
      body.visitType === 'antenatal_care' ? 'antenatal_care' : 'adult_followup';

    const alternatives = Array.isArray(body.alternatives)
      ? body.alternatives.filter((a): a is string => typeof a === 'string')
      : [];
    const transcript = typeof body.transcript === 'string' ? body.transcript : '';

    const { bestTranscript, result } =
      alternatives.length > 0
        ? parseBestTranscriptAlternative(alternatives, visitType)
        : { bestTranscript: transcript, result: parseVoiceTranscript(transcript, visitType) };

    const mergedForm = normalizeFormPayload(result.fields);
    const missingFields = getMissingRequiredFields(visitType, mergedForm);
    const readback = buildReadbackScript(visitType, mergedForm);

    res.json({
      ...result,
      bestTranscript,
      missingFields,
      readback,
    });
  });

  app.post('/api/fill', (req, res) => {
    const body = req.body as {
      visitType?: unknown;
      field?: unknown;
      spokenText?: unknown;
      form?: Partial<VisitFormState>;
    };
    const visitType: VisitType =
      body.visitType === 'antenatal_care' ? 'antenatal_care' : 'adult_followup';
    const field = typeof body.field === 'string' ? (body.field as keyof VisitFormState) : null;
    const spokenText = typeof body.spokenText === 'string' ? body.spokenText : '';

    if (!field) {
      res.status(400).json({ error: 'Target field is required.' });
      return;
    }

    const value = parseSingleFieldAnswer(spokenText, field, visitType);
    const updatedForm = normalizeFormPayload(body.form);
    if (value !== null) {
      (updatedForm[field] as string) = value;
    }

    res.json({
      filled: value !== null,
      value,
      form: updatedForm,
      missingFields: getMissingRequiredFields(visitType, updatedForm),
      fieldErrors: validateVisitForm(visitType, updatedForm),
      readback: buildReadbackScript(visitType, updatedForm),
    });
  });

  app.post('/api/correct', (req, res) => {
    const body = req.body as {
      visitType?: unknown;
      command?: unknown;
      form?: Partial<VisitFormState>;
    };
    const visitType: VisitType =
      body.visitType === 'antenatal_care' ? 'antenatal_care' : 'adult_followup';
    const command = typeof body.command === 'string' ? body.command : '';

    const currentForm = normalizeFormPayload(body.form);
    const { updatedFields, matchedSummary } = parseCorrectionCommand(command, visitType);
    const updatedForm: VisitFormState = { ...currentForm, ...updatedFields };

    res.json({
      applied: Object.keys(updatedFields).length > 0,
      matchedSummary,
      updatedFields,
      form: updatedForm,
      missingFields: getMissingRequiredFields(visitType, updatedForm),
      fieldErrors: validateVisitForm(visitType, updatedForm),
      readback: buildReadbackScript(visitType, updatedForm),
    });
  });

  app.post('/api/check', (req, res) => {
    const body = req.body as { visitType?: unknown; form?: Partial<VisitFormState> };
    const visitType: VisitType =
      body.visitType === 'antenatal_care' ? 'antenatal_care' : 'adult_followup';
    const form = normalizeFormPayload(body.form);
    const missingFields = getMissingRequiredFields(visitType, form);
    const fieldErrors = validateVisitForm(visitType, form);

    res.json({
      valid: Object.keys(fieldErrors).length === 0 && missingFields.length === 0,
      missingFields,
      fieldErrors,
      readback: buildReadbackScript(visitType, form),
    });
  });

  const handleSave = (req: express.Request, res: express.Response) => {
    const body = req.body as {
      visitType?: unknown;
      form?: Partial<VisitFormState>;
      transcript?: unknown;
      confirmedByWorker?: unknown;
      clientSubmissionId?: unknown;
    };

    if (body.visitType !== 'adult_followup' && body.visitType !== 'antenatal_care') {
      res.status(400).json({ error: 'Invalid visitType.' });
      return;
    }

    if (body.confirmedByWorker !== true) {
      res.status(400).json({
        error: 'Explicit worker confirmation after readback is required before saving.',
      });
      return;
    }

    const form = normalizeFormPayload(body.form);
    const errors = validateVisitForm(body.visitType, form);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({
        error: 'Please correct the highlighted required fields before saving.',
        fieldErrors: errors,
      });
      return;
    }

    const rawTranscript = typeof body.transcript === 'string' ? body.transcript : '';
    const { sanitizedTranscript } = inspectPrivacyBoundaries(rawTranscript);

    const clientSubmissionId =
      typeof body.clientSubmissionId === 'string' && body.clientSubmissionId.trim()
        ? body.clientSubmissionId.trim().slice(0, 120)
        : undefined;

    const result = createVisit({
      visitType: body.visitType,
      form,
      transcript: sanitizedTranscript,
      confirmedByWorker: true,
      clientSubmissionId,
    });

    res.status(result.duplicatePrevented ? 200 : 201).json(result);
  };

  app.post('/api/save', handleSave);
  app.post('/api/visits', handleSave);

  const handleList = (req: express.Request, res: express.Response) => {
    const visitType = typeof req.query.visitType === 'string' ? req.query.visitType : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const visits = listVisits({ visitType, q }).map((v) => ({
      ...v,
      registerRow: formatRegisterRow(v),
      report: formatVisitReport(v),
    }));
    res.json({ visits });
  };

  app.get('/api/records', handleList);
  app.get('/api/visits', handleList);

  app.get('/api/export.csv', (_req, res) => {
    const visits = listVisits();
    const csv = exportVisitsToCsv(visits);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bolregister_visits.csv"');
    res.send(csv);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BolRegister server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BolRegister server:', err);
  process.exit(1);
});
