import { FileCheck2, Lock, MicOff, ShieldCheck } from 'lucide-react';

export function PrivacyView() {
  return (
    <section aria-label="Privacy and functional boundaries" className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-[#064E3B] to-[#0F3D3E] p-6 sm:p-7 text-white shadow-[0_12px_30px_-14px_rgba(6,78,59,0.45)]">
        <p className="text-xs font-bold tracking-wider text-[#6EE7B7]">
          DOCUMENTATION BOUNDARIES & DATA MINIMIZATION
        </p>
        <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-white">
          Privacy & Clinical Scope Safeguards
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-emerald-100/90 leading-relaxed">
          BolRegister is built strictly as a home-visit documentation tool for ASHA and ANM health workers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#065F46]">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Documentation Only — No Diagnosis
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            BolRegister records measurements and observations spoken by the health worker. It never diagnoses conditions, never labels readings as "normal" or "high", and never offers medical advice.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#0369A1]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Minimal Patient Data Only
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Only patient name, age, and visit measurements are stored. Phone numbers, Aadhaar IDs, and residential street addresses are never requested and are automatically flagged/redacted if spoken.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <MicOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-slate-900">
              No Saved Audio & Online Speech Notice
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            BolRegister never records or stores audio clips—only the text transcript and confirmed form values are saved in SQLite. Note that your browser's built-in Web Speech API may send audio to an online speech recognition service to convert speech to text.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-[#0F3D3E]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Deterministic Rule-Based Extraction
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Field extraction uses a transparent, deterministic rule-based parser (supporting English, spoken number phrases, and common Romanised Hindi/Tamil keywords) with zero third-party analytics or external LLM calls.
          </p>
        </div>
      </div>
    </section>
  );
}
