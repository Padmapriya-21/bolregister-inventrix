import { Activity, Baby, CheckCircle2 } from 'lucide-react';
import type { VisitType } from '../types/visit';

interface VisitTypeSelectorProps {
  selectedType: VisitType;
  onSelectType: (type: VisitType) => void;
}

export function VisitTypeSelector({
  selectedType,
  onSelectType,
}: VisitTypeSelectorProps) {
  return (
    <section
      aria-label="Home visit type selection"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#0B524A] to-[#0F3D3E] p-4 sm:p-6 lg:p-7 text-white shadow-[0_14px_34px_-12px_rgba(6,78,59,0.5)]"
    >
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
        <div className="max-w-xl">
          <p className="text-xs font-bold tracking-wider text-[#6EE7B7]">
            ASHA & ANM HOME VISIT REGISTER
          </p>
          <h1 className="mt-1 font-display text-xl sm:text-3xl font-extrabold tracking-tight text-white text-balance">
            Speak visit details, verify every field, confirm before saving
          </h1>
          <p className="mt-2 text-sm text-emerald-100/90 leading-relaxed">
            Structured documentation support for field workers. Records visit measurements and spoken observations without medical advice or diagnosis.
          </p>
        </div>

        {/* Tactile 3D Visit Type Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 lg:w-[500px] shrink-0">
          <button
            type="button"
            aria-pressed={selectedType === 'adult_followup'}
            onClick={() => onSelectType('adult_followup')}
            className={`btn-tactile group relative flex flex-col items-start rounded-xl p-4 text-left transition-all cursor-pointer min-h-[104px] ${
              selectedType === 'adult_followup'
                ? 'bg-gradient-to-br from-[#10B981] to-[#059669] text-white shadow-[0_5px_0_0_#022C22] ring-2 ring-[#6EE7B7]'
                : 'bg-[#083A35]/85 text-emerald-50 border border-emerald-400/25 shadow-[0_4px_0_0_#032420] hover:bg-[#0D4A43]'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  selectedType === 'adult_followup'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-500/20 text-[#6EE7B7]'
                }`}
              >
                <Activity className="h-5 w-5" aria-hidden="true" />
              </span>
              {selectedType === 'adult_followup' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FEF08A]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Selected
                </span>
              )}
            </div>
            <span className="mt-3 font-display text-base font-bold whitespace-nowrap">
              Adult Follow-up
            </span>
            <span
              className={`mt-0.5 text-xs ${
                selectedType === 'adult_followup' ? 'text-emerald-50' : 'text-emerald-200/80'
              }`}
            >
              BP · Blood Glucose · Medicine Taken
            </span>
          </button>

          <button
            type="button"
            aria-pressed={selectedType === 'antenatal_care'}
            onClick={() => onSelectType('antenatal_care')}
            className={`btn-tactile group relative flex flex-col items-start rounded-xl p-4 text-left transition-all cursor-pointer min-h-[104px] ${
              selectedType === 'antenatal_care'
                ? 'bg-gradient-to-br from-[#0284C7] to-[#1D4ED8] text-white shadow-[0_5px_0_0_#1E3A8A] ring-2 ring-[#7DD3FC]'
                : 'bg-[#083A35]/85 text-emerald-50 border border-sky-300/25 shadow-[0_4px_0_0_#032420] hover:bg-[#0B4554]'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  selectedType === 'antenatal_care'
                    ? 'bg-white/20 text-white'
                    : 'bg-sky-400/20 text-sky-300'
                }`}
              >
                <Baby className="h-5 w-5" aria-hidden="true" />
              </span>
              {selectedType === 'antenatal_care' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FEF08A]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Selected
                </span>
              )}
            </div>
            <span className="mt-3 font-display text-base font-bold whitespace-nowrap">
              Antenatal Care
            </span>
            <span
              className={`mt-0.5 text-xs ${
                selectedType === 'antenatal_care' ? 'text-sky-50' : 'text-emerald-200/80'
              }`}
            >
              Months Pregnant · BP · Haemoglobin
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
