import type { ParseResult, VisitFormState, VisitType } from '../types/visit';

const ONES: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};

const TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

/**
 * Converts spoken English number phrases like "one sixty", "sixty eight",
 * "hundred", "eleven point two", "two forty" into digit strings.
 */
export function normalizeSpokenNumbers(input: string): string {
  // Handle "eleven point two" -> "11.2" after integer conversion
  const tokens = input.split(/(\s+|[,;/]+)/);
  const out: string[] = [];

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (/^\s+$|^[,;/]+$/.test(tok)) {
      out.push(tok);
      i++;
      continue;
    }

    const clean = tok.toLowerCase().replace(/[^a-z]/g, '');
    const isNumberWord =
      clean in ONES || clean in TENS || clean === 'hundred';

    if (!isNumberWord) {
      out.push(tok);
      i++;
      continue;
    }

    // Collect contiguous number words (only advancing past whitespace if followed by another number word)
    const numWords: string[] = [];
    let j = i;
    let lastWordIndex = i;
    while (j < tokens.length) {
      const t = tokens[j];
      if (/^\s+$/.test(t)) {
        // Peek ahead to check if the next non-space token is a number word
        const nextTok = tokens[j + 1] ?? '';
        const nextClean = nextTok.toLowerCase().replace(/[^a-z]/g, '');
        if (nextClean in ONES || nextClean in TENS || nextClean === 'hundred' || nextClean === 'and') {
          j++;
          continue;
        }
        break;
      }
      const c = t.toLowerCase().replace(/[^a-z]/g, '');
      if (c in ONES || c in TENS || c === 'hundred' || c === 'and') {
        if (c !== 'and') numWords.push(c);
        lastWordIndex = j;
        j++;
      } else {
        break;
      }
    }

    if (numWords.length === 0) {
      out.push(tok);
      i++;
      continue;
    }

    // Parse Indian/English spoken shorthand like "one sixty" -> 160, "two forty" -> 240,
    // "hundred" -> 100, "one hundred twenty" -> 120, "sixty eight" -> 68
    let value = 0;
    if (
      numWords.length === 2 &&
      ONES[numWords[0]] >= 1 &&
      ONES[numWords[0]] <= 9 &&
      numWords[1] in TENS
    ) {
      value = ONES[numWords[0]] * 100 + TENS[numWords[1]];
    } else if (
      numWords.length === 3 &&
      ONES[numWords[0]] >= 1 &&
      ONES[numWords[0]] <= 9 &&
      numWords[1] in TENS &&
      ONES[numWords[2]] >= 1 &&
      ONES[numWords[2]] <= 9
    ) {
      value = ONES[numWords[0]] * 100 + TENS[numWords[1]] + ONES[numWords[2]];
    } else {
      let current = 0;
      for (const w of numWords) {
        if (w in ONES) {
          current += ONES[w];
        } else if (w in TENS) {
          current += TENS[w];
        } else if (w === 'hundred') {
          current = current === 0 ? 100 : current * 100;
        }
      }
      value = current;
    }

    // Preserve any trailing punctuation from the last consumed word token
    const lastWordTok = tokens[lastWordIndex] ?? '';
    const trailingPunct = lastWordTok.match(/[.,!?]+$/)?.[0] ?? '';
    out.push(`${value}${trailingPunct}`);
    i = lastWordIndex + 1;
  }

  return out.join('').replace(/\b(\d+)\s+point\s+(\d+)\b/gi, '$1.$2');
}

const STOP_NAME_WORDS = new Set([
  'patient',
  'name',
  'is',
  'age',
  'years',
  'year',
  'yrs',
  'yr',
  'old',
  'bp',
  'blood',
  'pressure',
  'sugar',
  'glucose',
  'fasting',
  'random',
  'ppbs',
  'rbs',
  'fbs',
  'haemoglobin',
  'hemoglobin',
  'hb',
  'months',
  'month',
  'pregnant',
  'pregnancy',
  'anc',
  'adult',
  'followup',
  'follow',
  'symptoms',
  'symptom',
  'medicine',
  'medication',
  'tablet',
  'tablets',
  'notes',
  'note',
  'no',
  'yes',
  'none',
  'nil',
]);

const ROMANISED_SYMPTOM_MAP: Array<[RegExp, string]> = [
  [/\b(?:sar\s*dard|sir\s*dard|sardard|thalai\s*vali|head\s*ache)\b/i, 'headache'],
  [/\b(?:bukhar|bukhaar|kaichal)\b/i, 'fever'],
  [/\b(?:chakkar|thalai\s*suthal|giddiness)\b/i, 'dizziness'],
  [/\b(?:kamzori|asakti|sorvu)\b/i, 'weakness'],
  [/\b(?:khansi|irumal)\b/i, 'cough'],
  [/\b(?:sujan|veekkam|pedal\s*edema)\b/i, 'swelling'],
  [/\b(?:pet\s*dard|vayiru\s*vali|stomach\s*pain)\b/i, 'abdominal pain'],
  [/(?<!sar\s)(?<!sir\s)(?<!pet\s)(?<!thalai\s)(?<!vayiru\s)\b(?:dard|vali)\b/i, 'pain'],
];

const COMMON_SYMPTOMS = [
  'headache',
  'dizziness',
  'vertigo',
  'fatigue',
  'weakness',
  'fever',
  'cough',
  'cold',
  'breathlessness',
  'shortness of breath',
  'chest pain',
  'nausea',
  'vomiting',
  'mild swelling',
  'swelling',
  'blurred vision',
  'blurry vision',
  'body ache',
  'body pain',
  'joint pain',
  'abdominal pain',
  'back pain',
  'burning micturition',
  'itching',
  'palpitations',
  'loss of appetite',
  'lethargy',
  'tiredness',
  'pain',
];

function toTitleCase(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function inspectPrivacyBoundaries(transcript: string): {
  privacyWarnings: string[];
  sanitizedTranscript: string;
} {
  const privacyWarnings: string[] = [];
  let sanitized = transcript;

  const aadhaarPattern = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
  if (aadhaarPattern.test(sanitized)) {
    privacyWarnings.push(
      'Possible 12-digit ID/Aadhaar number detected and redacted. BolRegister does not collect Aadhaar numbers.'
    );
    sanitized = sanitized.replace(aadhaarPattern, '[REDACTED-ID]');
  }

  const phonePattern = /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g;
  if (phonePattern.test(sanitized)) {
    privacyWarnings.push(
      'Possible phone number detected and redacted. BolRegister does not collect patient phone numbers.'
    );
    sanitized = sanitized.replace(phonePattern, '[REDACTED-PHONE]');
  }

  const addressPattern = /\b(?:address|house\s*no|street|pin\s*code|pincode|door\s*no|ward\s*no)\b/i;
  if (addressPattern.test(sanitized)) {
    privacyWarnings.push(
      'Address details detected. Keep notes free of residential street addresses or door numbers.'
    );
  }

  return { privacyWarnings, sanitizedTranscript: sanitized };
}

/**
 * Deterministic, rule-based parser supporting English, spoken number phrases,
 * and common Romanised Hindi/Tamil keywords.
 */
export function parseVoiceTranscript(
  rawTranscript: string,
  visitType: VisitType
): ParseResult {
  const trimmed = rawTranscript.trim();
  if (!trimmed) {
    return {
      fields: {},
      extractedKeys: [],
      privacyWarnings: [],
      sanitizedTranscript: '',
    };
  }

  const { privacyWarnings, sanitizedTranscript } = inspectPrivacyBoundaries(trimmed);
  const text = normalizeSpokenNumbers(sanitizedTranscript);
  const fields: Partial<VisitFormState> = {};

  // 1. Blood Pressure (e.g., "BP 160 by 100", "160 over 100", "130/84")
  const bpExplicit = text.match(
    /\b(?:bp|blood\s*pressure)\s*(?:is|of|:|=)?\s*(\d{2,3})\s*(?:by|over|upon|\/|-)\s*(\d{2,3})\b/i
  );
  const bpImplicit = text.match(/\b(\d{2,3})\s*(?:by|over|upon|\/)\s*(\d{2,3})\b/i);
  const bpMatch = bpExplicit ?? bpImplicit;
  if (bpMatch) {
    fields.systolicBp = bpMatch[1];
    fields.diastolicBp = bpMatch[2];
  }

  // 2. Adult Follow-up fields
  if (visitType === 'adult_followup') {
    const glucoseMatch = text.match(
      /\b(?:blood\s*)?(?:sugar|glucose|rbs|fbs|ppbs)\s*(?:is|level|value|:|=)?\s*(\d{2,3}(?:\.\d)?)\b(?:\s*(?:mg\/?dl)?)?(?:\s*(fasting|random))?/i
    );
    const reverseGlucoseMatch = text.match(
      /\b(fasting|random)\s*(?:blood\s*)?(?:sugar|glucose)\s*(?:is|of|:|=)?\s*(\d{2,3}(?:\.\d)?)\b/i
    );

    if (glucoseMatch) {
      fields.bloodGlucose = glucoseMatch[1];
      if (glucoseMatch[2]) {
        fields.glucoseType = glucoseMatch[2].toLowerCase() as 'fasting' | 'random';
      }
    } else if (reverseGlucoseMatch) {
      fields.glucoseType = reverseGlucoseMatch[1].toLowerCase() as 'fasting' | 'random';
      fields.bloodGlucose = reverseGlucoseMatch[2];
    }

    if (!fields.glucoseType) {
      if (/\bfasting\b|\bfbs\b/i.test(text)) {
        fields.glucoseType = 'fasting';
      } else if (/\brandom\b|\brbs\b/i.test(text) || fields.bloodGlucose) {
        // README rule: Sugar type defaults to "random" when not said
        fields.glucoseType = 'random';
      }
    }

    // Medicine taken (English + Romanised Hindi/Tamil keywords)
    if (
      /\b(?:medicine|medication|tablet|tablets|pill|pills|dose|dawai|marundhu)\s*(?:was|is|:|=)?\s*(?:not\s+taken|not|missed|skipped|no|nahi\s+li|nahin\s+li|nahi\s+liya|saapidalai)\b/i.test(
        text
      ) ||
      /\b(?:not\s+taken\s+medicine|didn'?t\s+take\s+(?:the\s+)?medicine|did\s+not\s+take\s+(?:the\s+)?medicine|missed\s+(?:her|his|the)?\s*medicine|no\s+medicine|nahi\s+li|nahin\s+li|saapidalai)\b/i.test(
        text
      )
    ) {
      fields.medicineTaken = 'no';
    } else if (
      /\b(?:medicine|medication|tablet|tablets|pill|pills|dose|dawai|marundhu)\s*(?:was|is|:|=)?\s*(?:taken|yes|completed|had|li|le\s+li|khai|saapitten)\b/i.test(
        text
      ) ||
      /\b(?:took\s+(?:the\s+)?medicine|taking\s+medicine\s+regularly|taken\s+medicine)\b/i.test(text)
    ) {
      fields.medicineTaken = 'yes';
    }
  }

  // 3. Antenatal Care fields
  if (visitType === 'antenatal_care') {
    const monthsMatch =
      text.match(/\b(\d{1,2})\s*(?:months?|mos?)\s*(?:pregnant|pregnancy|gestation|anc)?\b/i) ??
      text.match(/\b(?:month|months\s+pregnant|pregnancy)\s*(?:is|of|:|=)?\s*(\d{1,2})\b/i);
    if (monthsMatch) {
      fields.monthsPregnant = monthsMatch[1];
    } else {
      const weeksMatch = text.match(/\b(\d{1,2})\s*weeks?\s*(?:pregnant|pregnancy|gestation)?\b/i);
      if (weeksMatch) {
        const weeks = Number(weeksMatch[1]);
        if (weeks >= 4 && weeks <= 40) {
          fields.monthsPregnant = String(Math.max(1, Math.min(9, Math.round(weeks / 4.3))));
        }
      }
    }

    const hbMatch = text.match(
      /\b(?:haemoglobin|hemoglobin|hb)\s*(?:is|level|of|:|=)?\s*(\d{1,2}(?:\.\d{1,2})?)\b/i
    );
    if (hbMatch) {
      fields.haemoglobin = hbMatch[1];
    }
  }

  // 4. Age extraction
  const explicitAgeMatch =
    text.match(/\bage\s*(?:is|of|:|=)?\s*(\d{1,3})\b/i) ??
    text.match(/\b(\d{1,3})\s*(?:years?\s*old|yrs?\s*old|years?|yrs?)\b/i);

  if (explicitAgeMatch) {
    fields.age = explicitAgeMatch[1];
  } else {
    const segments = text.split(/[,;]+/).map((s) => s.trim());
    for (let i = 0; i < Math.min(segments.length, 3); i++) {
      const seg = segments[i];
      if (/^\d{1,3}$/.test(seg)) {
        const num = Number(seg);
        if (num >= 0 && num <= 120) {
          fields.age = seg;
          break;
        }
      }
    }
    // Also support "patient Ramaiah 68" without comma
    if (!fields.age) {
      const inlineAge = text.match(/^(?:patient\s+)?[A-Za-z.\s]{2,30}\s+(\d{1,3})\b/i);
      if (inlineAge) {
        const num = Number(inlineAge[1]);
        if (num >= 0 && num <= 120) {
          fields.age = inlineAge[1];
        }
      }
    }
  }

  // 5. Patient Name extraction
  const explicitNameMatch = text.match(
    /\b(?:patient\s*name|name|patient)\s*(?:is|:|=)?\s*([A-Za-z][A-Za-z.\s]{1,40}?)(?=,|;|\b(?:age|\d{1,3}\b|bp|blood|sugar|glucose|months?|hb|haemoglobin|hemoglobin|symptoms?|medicine|notes?)\b|$)/i
  );

  if (explicitNameMatch) {
    const candidate = explicitNameMatch[1]
      .trim()
      .split(/\s+/)
      .filter((w) => !STOP_NAME_WORDS.has(w.toLowerCase()));
    if (candidate.length > 0) {
      fields.patientName = toTitleCase(candidate.join(' '));
    }
  } else {
    const firstChunk = text.split(/[,;]+/)[0]?.trim() ?? '';
    const leadingWordsMatch = firstChunk.match(/^([A-Za-z][A-Za-z.\s]{1,35}?)(?=\s+\d|\s*$)/);
    if (leadingWordsMatch) {
      const candidateWords = leadingWordsMatch[1]
        .trim()
        .split(/\s+/)
        .filter((w) => !STOP_NAME_WORDS.has(w.toLowerCase()));
      if (candidateWords.length > 0 && candidateWords.length <= 4) {
        fields.patientName = toTitleCase(candidateWords.join(' '));
      }
    }
  }

  // 6. Notes extraction
  const notesMatch = text.match(
    /\b(?:notes?|remarks?|comment)\s*(?:is|are|:|=)?\s*([^.;]+(?:[.;]\s*[^.;]+)*)$/i
  );
  if (notesMatch) {
    const cleanedNotes = notesMatch[1].trim().replace(/\.$/, '');
    if (cleanedNotes) {
      fields.notes = cleanedNotes;
    }
  }

  // 7. Symptoms extraction (English + Romanised Hindi/Tamil keywords)
  const explicitSymptomsMatch = text.match(
    /\b(?:symptoms?|complaints?|complaining\s+of|having|reports?)\s*(?:are|is|of|:|=)?\s*([^,;]+?)(?=,|;|\b(?:medicine|medication|tablet|notes?|remarks?|bp|blood|sugar|glucose|hb|haemoglobin|hemoglobin)\b|$)/i
  );

  const symptomSet: string[] = [];
  const addSymptom = (s: string) => {
    const normalized = s.trim().toLowerCase();
    if (!normalized) return;
    if (!symptomSet.some((existing) => existing === normalized || existing.includes(normalized))) {
      symptomSet.push(normalized);
    }
  };

  if (explicitSymptomsMatch) {
    const rawSym = explicitSymptomsMatch[1].trim().replace(/\.$/, '');
    if (/^(?:none|nil|no\s+symptoms?)$/i.test(rawSym)) {
      fields.symptoms = 'None reported';
    } else if (rawSym) {
      addSymptom(rawSym);
    }
  } else if (/\bno\s+symptoms?\b/i.test(text)) {
    fields.symptoms = 'None reported';
  }

  if (fields.symptoms !== 'None reported') {
    for (const [regex, mapped] of ROMANISED_SYMPTOM_MAP) {
      if (regex.test(text)) {
        addSymptom(mapped);
      }
    }
    const lowerText = text.toLowerCase();
    for (const sym of COMMON_SYMPTOMS) {
      const pattern = new RegExp(`\\b${escapeRegExp(sym)}\\b`, 'i');
      if (pattern.test(lowerText)) {
        addSymptom(sym);
      }
    }
    if (symptomSet.length > 0) {
      fields.symptoms = symptomSet.join(', ');
    }
  }

  const extractedKeys = (Object.keys(fields) as Array<keyof VisitFormState>).filter(
    (k) => fields[k] !== undefined && fields[k] !== ''
  );

  return {
    fields,
    extractedKeys,
    privacyWarnings,
    sanitizedTranscript,
  };
}

/**
 * Evaluates up to 3 speech recognition alternatives and chooses the one
 * that extracts the highest number of valid structured fields.
 */
export function parseBestTranscriptAlternative(
  alternatives: string[],
  visitType: VisitType
): { bestTranscript: string; result: ParseResult } {
  const candidates = alternatives.map((a) => a.trim()).filter(Boolean);
  if (candidates.length === 0) {
    return {
      bestTranscript: '',
      result: parseVoiceTranscript('', visitType),
    };
  }

  let bestTranscript = candidates[0];
  let bestResult = parseVoiceTranscript(candidates[0], visitType);

  for (let i = 1; i < candidates.length; i++) {
    const res = parseVoiceTranscript(candidates[i], visitType);
    if (res.extractedKeys.length > bestResult.extractedKeys.length) {
      bestTranscript = candidates[i];
      bestResult = res;
    }
  }

  return { bestTranscript, result: bestResult };
}

/**
 * Parses a single-field spoken answer during missing-field follow-up.
 */
export function parseSingleFieldAnswer(
  spokenText: string,
  field: keyof VisitFormState,
  visitType: VisitType
): string | null {
  const normalized = normalizeSpokenNumbers(spokenText.trim().replace(/\.$/, ''));
  if (!normalized) return null;

  const parsed = parseVoiceTranscript(normalized, visitType);
  if (parsed.fields[field]) {
    return parsed.fields[field] as string;
  }

  switch (field) {
    case 'patientName': {
      const stripped = normalized
        .replace(/^(?:patient\s*name\s*(?:is)?|name\s*(?:is)?)\s*/i, '')
        .trim();
      return stripped ? toTitleCase(stripped) : null;
    }
    case 'age':
    case 'systolicBp':
    case 'diastolicBp':
    case 'monthsPregnant': {
      const numMatch = normalized.match(/\d{1,3}/);
      return numMatch ? numMatch[0] : null;
    }
    case 'bloodGlucose':
    case 'haemoglobin': {
      const floatMatch = normalized.match(/\d{1,3}(?:\.\d{1,2})?/);
      return floatMatch ? floatMatch[0] : null;
    }
    case 'glucoseType': {
      if (/\bfasting\b|\bfbs\b/i.test(normalized)) return 'fasting';
      if (/\brandom\b|\brbs\b/i.test(normalized)) return 'random';
      return null;
    }
    case 'medicineTaken': {
      if (/\b(?:no|not|missed|didn'?t|never|none|nahi|nahin|saapidalai)\b/i.test(normalized)) {
        return 'no';
      }
      if (/\b(?:yes|taken|took|yeah|done|li|khai|saapitten)\b/i.test(normalized)) {
        return 'yes';
      }
      return null;
    }
    case 'symptoms':
    case 'notes':
      return normalized;
    default:
      return normalized;
  }
}

/**
 * Parses spoken correction commands such as:
 * "change blood pressure to 150 over 90"
 * "change age to 69"
 * "change sugar to 180 fasting"
 * "change medicine to yes"
 */
export function parseCorrectionCommand(
  spokenCommand: string,
  visitType: VisitType
): {
  updatedFields: Partial<VisitFormState>;
  matchedSummary: string | null;
} {
  const normalized = normalizeSpokenNumbers(spokenCommand.trim());
  if (!normalized) {
    return { updatedFields: {}, matchedSummary: null };
  }

  // Blood pressure correction
  const bpCorr = normalized.match(
    /\b(?:change|update|fix|correct|set)?\s*(?:bp|blood\s*pressure)\s*(?:to|as|is)?\s*(\d{2,3})\s*(?:by|over|upon|\/|-)\s*(\d{2,3})\b/i
  );
  if (bpCorr) {
    return {
      updatedFields: { systolicBp: bpCorr[1], diastolicBp: bpCorr[2] },
      matchedSummary: `Blood pressure updated to ${bpCorr[1]}/${bpCorr[2]} mmHg`,
    };
  }

  const sysCorr = normalized.match(
    /\b(?:change|update|fix|correct|set)?\s*systolic(?:\s*bp)?\s*(?:to|as|is)?\s*(\d{2,3})\b/i
  );
  if (sysCorr) {
    return {
      updatedFields: { systolicBp: sysCorr[1] },
      matchedSummary: `Systolic BP updated to ${sysCorr[1]} mmHg`,
    };
  }

  const diaCorr = normalized.match(
    /\b(?:change|update|fix|correct|set)?\s*diastolic(?:\s*bp)?\s*(?:to|as|is)?\s*(\d{2,3})\b/i
  );
  if (diaCorr) {
    return {
      updatedFields: { diastolicBp: diaCorr[1] },
      matchedSummary: `Diastolic BP updated to ${diaCorr[1]} mmHg`,
    };
  }

  const nameCorr = normalized.match(
    /\b(?:change|update|fix|correct|set)\s*(?:patient\s*)?name\s*(?:to|as|is)\s+([A-Za-z][A-Za-z.\s]{1,40})$/i
  );
  if (nameCorr) {
    const val = toTitleCase(nameCorr[1]);
    return {
      updatedFields: { patientName: val },
      matchedSummary: `Patient name updated to ${val}`,
    };
  }

  const ageCorr = normalized.match(
    /\b(?:change|update|fix|correct|set)?\s*age\s*(?:to|as|is)?\s*(\d{1,3})\b/i
  );
  if (ageCorr) {
    return {
      updatedFields: { age: ageCorr[1] },
      matchedSummary: `Age updated to ${ageCorr[1]}`,
    };
  }

  if (visitType === 'adult_followup') {
    const sugarCorr = normalized.match(
      /\b(?:change|update|fix|correct|set)?\s*(?:blood\s*)?(?:sugar|glucose)\s*(?:to|as|is)?\s*(\d{2,3}(?:\.\d)?)(?:\s*(fasting|random))?\b/i
    );
    if (sugarCorr) {
      const updates: Partial<VisitFormState> = { bloodGlucose: sugarCorr[1] };
      if (sugarCorr[2]) {
        updates.glucoseType = sugarCorr[2].toLowerCase() as 'fasting' | 'random';
      }
      return {
        updatedFields: updates,
        matchedSummary: `Blood glucose updated to ${sugarCorr[1]} mg/dL`,
      };
    }

    const gTypeCorr = normalized.match(
      /\b(?:change|update|fix|correct|set)?\s*(?:sugar|glucose)\s*type\s*(?:to|as|is)?\s*(fasting|random)\b/i
    );
    if (gTypeCorr) {
      const val = gTypeCorr[1].toLowerCase() as 'fasting' | 'random';
      return {
        updatedFields: { glucoseType: val },
        matchedSummary: `Glucose type updated to ${val}`,
      };
    }

    const medCorr = normalized.match(
      /\b(?:change|update|fix|correct|set)?\s*(?:medicine|medication|tablet)(?:\s*taken)?\s*(?:to|as|is)?\s*(yes|no|taken|not\s+taken)\b/i
    );
    if (medCorr) {
      const raw = medCorr[1].toLowerCase();
      const val = raw === 'yes' || raw === 'taken' ? 'yes' : 'no';
      return {
        updatedFields: { medicineTaken: val },
        matchedSummary: `Medicine taken updated to ${val === 'yes' ? 'Yes' : 'No'}`,
      };
    }
  }

  if (visitType === 'antenatal_care') {
    const monthsCorr = normalized.match(
      /\b(?:change|update|fix|correct|set)?\s*(?:months?(?:\s*pregnant)?|pregnancy)\s*(?:to|as|is)?\s*(\d{1,2})\b/i
    );
    if (monthsCorr) {
      return {
        updatedFields: { monthsPregnant: monthsCorr[1] },
        matchedSummary: `Months pregnant updated to ${monthsCorr[1]}`,
      };
    }

    const hbCorr = normalized.match(
      /\b(?:change|update|fix|correct|set)?\s*(?:haemoglobin|hemoglobin|hb)\s*(?:to|as|is)?\s*(\d{1,2}(?:\.\d{1,2})?)\b/i
    );
    if (hbCorr) {
      return {
        updatedFields: { haemoglobin: hbCorr[1] },
        matchedSummary: `Haemoglobin updated to ${hbCorr[1]} g/dL`,
      };
    }
  }

  const symCorr = normalized.match(
    /\b(?:change|update|fix|correct|set)\s*symptoms?\s*(?:to|as|is)\s+(.+)$/i
  );
  if (symCorr) {
    return {
      updatedFields: { symptoms: symCorr[1].trim() },
      matchedSummary: `Symptoms updated to ${symCorr[1].trim()}`,
    };
  }

  const notesCorr = normalized.match(
    /\b(?:change|update|fix|correct|set)\s*notes?\s*(?:to|as|is)\s+(.+)$/i
  );
  if (notesCorr) {
    return {
      updatedFields: { notes: notesCorr[1].trim() },
      matchedSummary: `Notes updated`,
    };
  }

  return { updatedFields: {}, matchedSummary: null };
}
