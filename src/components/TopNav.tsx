import { Plus, ClipboardList, Mic, ShieldCheck } from 'lucide-react';

export type ActiveTab = 'visit' | 'records' | 'privacy';

interface TopNavProps {
  activeTab: ActiveTab;
  recordCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onNewVisit: () => void;
}

export function TopNav({
  activeTab,
  recordCount,
  onSelectTab,
  onNewVisit,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8 h-16">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('visit')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#065F46] to-[#0F3D3E] text-[#6EE7B7] shadow-[0_3px_0_0_#022C22]">
            <Mic className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#064E3B]">
            BolRegister
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-semibold"
        >
          <button
            type="button"
            onClick={() => onSelectTab('visit')}
            className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'visit'
                ? 'text-[#065F46]'
                : 'text-slate-600 hover:text-[#064E3B]'
            }`}
          >
            Visit Capture
            {activeTab === 'visit' && (
              <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#059669]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('records')}
            className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
              activeTab === 'records'
                ? 'text-[#065F46]'
                : 'text-slate-600 hover:text-[#064E3B]'
            }`}
          >
            Saved Records ({recordCount})
            {activeTab === 'records' && (
              <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#059669]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('privacy')}
            className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'privacy'
                ? 'text-[#065F46]'
                : 'text-slate-600 hover:text-[#064E3B]'
            }`}
          >
            Privacy & Boundaries
            {activeTab === 'privacy' && (
              <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#059669]" />
            )}
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNewVisit}
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#10B981] to-[#059669] px-4 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_0_#065F46] hover:from-[#059669] hover:to-[#047857] whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Visit</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Navigation Row (only below md, well within 15% sticky budget) */}
      <nav
        aria-label="Mobile navigation"
        className="grid grid-cols-3 border-t border-emerald-950/10 bg-[#F7FAF8] md:hidden"
      >
        <button
          type="button"
          onClick={() => onSelectTab('visit')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold min-h-[44px] whitespace-nowrap transition-colors ${
            activeTab === 'visit'
              ? 'bg-emerald-900/10 text-[#065F46]'
              : 'text-slate-600'
          }`}
        >
          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Capture</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('records')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold min-h-[44px] whitespace-nowrap tabular-nums transition-colors ${
            activeTab === 'records'
              ? 'bg-emerald-900/10 text-[#065F46]'
              : 'text-slate-600'
          }`}
        >
          <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Records ({recordCount})</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('privacy')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold min-h-[44px] whitespace-nowrap transition-colors ${
            activeTab === 'privacy'
              ? 'bg-emerald-900/10 text-[#065F46]'
              : 'text-slate-600'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Privacy</span>
        </button>
      </nav>
    </header>
  );
}
