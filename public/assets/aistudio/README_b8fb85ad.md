# BolRegister

A voice-first recording tool for ASHA and ANM health workers. The health worker speaks a home
visit; the app turns it into a structured register entry, reads it back, and saves it only after
the health worker confirms. **It records visits. It does not diagnose, label readings normal or
high, or give medical advice.**

Two modules: **Adult follow-up** (hypertension and diabetes) and **Antenatal care**.
Built for the Visperflow "India Runs on Voice" hackathon.

## Run with Docker (one command)

```bash
docker compose up --build
```

Open http://localhost:8000. No `.env` file and no API keys are needed.

## Run without Docker

```bash
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

## Test

```bash
pip install -r requirements-dev.txt
python -m pytest -q
```

## How it works

One screen, three steps:

1. **Choose the visit type** (Adult follow-up or Antenatal care).
2. **Say the visit** in English, in one sentence: *"Ramaiah, 68, BP 160 by 100, sugar 240 random,
   headache, medicine not taken."* Tap the microphone, or use "Or type it instead".
3. **Check and confirm.** The app shows a summary card (missing items in red), reads it back, and asks
   "Is this correct?". Say yes to save. Say no, then "change blood pressure to 150 over 90" to fix one
   field. Yes and No buttons work too. Nothing is saved before confirmation.

The app never asks the patient anything and the patient never uses it. The health worker asks the
patient as they do today, then speaks what they learned. The app only asks the *worker* for anything it
could not catch.

Spoken numbers such as "one sixty over hundred" become digits. Phrasings like "name Priya age 20 BP 120
by 80" and "patient Ramaiah sixty eight years old" also work.

## Keeping the record

Every confirmed visit is stored in a local SQLite file and appears on the **Records** tab, newest first.
Search by patient name to see all of one patient's visits, filter by visit type, and tap a visit to see
its register row and report (with a Copy button). **Download the register (CSV)** exports every visit
as one spreadsheet file. Records cannot be edited or deleted in this prototype, and there is no login.

| Endpoint | Purpose |
|---|---|
| `POST /api/parse` | Speech text (and alternatives) to fields, missing list, read-back |
| `POST /api/fill` | Fill one missing field from a spoken answer |
| `POST /api/correct` | Apply "change X to Y" |
| `POST /api/check` | Re-validate the form after manual edits |
| `POST /api/save` | Save a confirmed visit (rejects unconfirmed or incomplete) |
| `GET /api/records` | Saved visits with register row and report |
| `GET /api/export.csv` | The whole register as CSV |

## Languages

**English only, for now.** Speech recognition is set to English (en-IN). Extraction understands English
plus a few Hindi and Tamil keywords written in Roman letters (dard, sar dard, thalai vali, bukhar,
"nahi li" and others). It does not read Hindi or Tamil script, and it does not understand sentences
spoken fully in Hindi or Tamil. Full Hindi and Tamil support is future work.

## When things go wrong

- **Silence or noise:** a 6 second timer starts when the mic opens. Silence or no recognised result gives
  "I could not hear that clearly" and "Move closer or to a quieter spot", with the reason shown in
  brackets. After two failures the typed box opens. Low recognition confidence does not block an entry;
  the spoken read-back and the review card are the safeguard.
- **Accents:** the transcript is always shown; all three speech alternatives are tried and the first
  that parses cleanly is used. The name is always read back and can be typed.
- **Mixed languages:** a small keyword dictionary maps romanised Hindi and Tamil words (dard, sar dard,
  thalai vali, bukhar, "nahi li" and others). Unknown words go to Notes.
- **Misheard numbers:** entry checks only, not clinical judgement. Systolic 70-260, diastolic
  30-150, systolic above diastolic, sugar 30-600, age 0-120, months 1-9, haemoglobin 3-20.
- **No Chrome, mic blocked or offline:** the typed box and editable form still work.

## Privacy

Patient details are health data. They stay in a local SQLite file (`DB_PATH`, default
`data/bolregister.db`). No analytics, no third-party calls from the app, no audio saved, only text.
Only name, age and visit fields are collected. Chrome's speech recognition may send audio to an
online service, which the app cannot control.

## Limitations (please read)

- Speech accuracy in noisy homes and with regional accents is untested. Speech recognition is set to
  English (en-IN); Hindi and Tamil work only as keywords inside English sentences, and the keyword
  spellings are unverified.
- Browser speech needs Chrome, internet and a secure origin (https or localhost). Opening the app over
  plain http on a phone through a LAN address will block the microphone; the typed box still works.
- Rule-based extraction handles the phrasings in `tests/`, not free-form speech. Sugar type defaults
  to "random" when not said, and the read-back states it.
- No login, encryption or offline mode. Not ready for real patient data.
- The referral or report text is prepared for the worker to share manually; nothing is sent.

## Future work

Tamil and Hindi recognition, a dedicated Android app, offline use, authentication and encryption,
and links to existing health reporting systems.

## Structure

```
app/        main.py (API), extract.py (parsing, validation, read-back), store.py, outputs.py
static/     index.html (voice flow and state machine)
tests/      extraction and API tests
Dockerfile, docker-compose.yml, .env.example, requirements*.txt
```
