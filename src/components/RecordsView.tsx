import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Plus,
  Search,
} from 'lucide-react';
import type { VisitRecord, VisitType } from '../types/visit';
import { formatRegisterRow, formatVisitReport, getVisitTypeLabel } from '../lib/visitWorkflow';

interface RecordsViewProps {
  records: VisitRecord[];
  isLoading: boolean;
  error: string | null;
  highlightedId: number | null;
  onStartNewVisit: () => void;
  onRefresh: () => void;
}

export function RecordsView({
  records,
  isLoading,
  error,
  highlightedId,
  onStartNewVisit,
  onRefresh,
}: RecordsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | VisitType>('all');
  const [expandedIds, setExpandedIds] = useState<Set<number>>(() =>
    highlightedId ? new Set([highlightedId]) : new Set()
  );
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const filtered = records.filter((rec) => {
    if (typeFilter !== 'all' && rec.visitType !== typeFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        rec.patientName.toLowerCase().includes(q) ||
        rec.symptoms.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCopyReport = async (record: VisitRecord) => {
    const report = formatVisitReport(record);
    try {
      await navigator.clipboard.writeText(report);
      setCopiedId(record.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === record.id ? null : curr));
      }, 2200);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = report;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedId(record.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === record.id ? null : curr));
      }, 2200);
    }
  };

  return (
    <section aria-label="Saved visit records" className="space-y-6">
      {/* Header & Controls Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#064E3B] to-[#0F3D3E] p-5 sm:p-6 text-white shadow-[0_12px_30px_-14px_rgba(6,78,59,0.45)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white">
              Saved Home Visit Register
            </h1>
            <p className="mt-1 text-sm text-emerald-100/90 tabular-nums">
              {records.length} confirmed record{records.length === 1 ? '' : 's'} stored locally in SQLite · Newest first
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/api/export.csv"
              download="bolregister_visits.csv"
              className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#064E3B] shadow-[0_3px_0_0_#022C22] hover:bg-emerald-50 min-h-[44px] whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Register (CSV)</span>
            </a>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search saved visits by patient name or symptoms"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by patient name, symptoms, or notes..."
              className="w-full rounded-xl border border-emerald-300/25 bg-[#05352E] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-emerald-200/70 focus:border-[#6EE7B7] focus:outline-none min-h-[44px]"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by visit type"
            className="grid grid-cols-3 rounded-xl bg-[#05352E] p-1 border border-emerald-300/20 shrink-0"
          >
            {(
              [
                ['all', 'All Visits'],
                ['adult_followup', 'Adult'],
                ['antenatal_care', 'Antenatal'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors min-h-[36px] cursor-pointer whitespace-nowrap ${
                  typeFilter === key
                    ? 'bg-[#10B981] text-[#022C22]'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading / Error / Empty / List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center">
          <p className="text-sm font-semibold text-rose-900">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="mt-3 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800 cursor-pointer"
          >
            Retry Loading Records
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <FileText className="mx-auto h-10 w-10 text-emerald-700/60" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            {records.length === 0 ? 'No saved home visits yet' : 'No visits match your filter'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {records.length === 0
              ? 'Record and confirm your first visit to view it in the register.'
              : 'Try clearing the search text or switching the visit type filter.'}
          </p>
          {records.length === 0 && (
            <button
              type="button"
              onClick={onStartNewVisit}
              className="btn-tactile mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#10B981] to-[#059669] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_0_#064E3B] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Record First Visit</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((record) => {
            const isExpanded = expandedIds.has(record.id);
            const isHighlighted = highlightedId === record.id;
            const dateLabel = new Date(record.createdAt).toLocaleString([], {
              dateStyle: 'medium',
              timeStyle: 'short',
            });

            return (
              <article
                key={record.id}
                className={`rounded-2xl border bg-white transition-shadow ${
                  isHighlighted
                    ? 'border-[#10B981] ring-2 ring-emerald-500/25 shadow-md'
                    : 'border-slate-200/90 shadow-xs hover:shadow-md'
                }`}
              >
                {/* Record Summary Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-slate-500 tabular-nums">
                      <span
                        className={
                          record.visitType === 'adult_followup'
                            ? 'text-[#047857]'
                            : 'text-[#0369A1]'
                        }
                      >
                        {getVisitTypeLabel(record.visitType)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Record #{record.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateLabel}</span>
                    </div>

                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900 truncate">
                      {record.patientName},{' '}
                      <span className="font-sans text-base font-semibold text-slate-600 tabular-nums">
                        {record.age} yrs
                      </span>
                    </h2>

                    <p className="mt-1 text-sm text-slate-700 font-mono tabular-nums">
                      BP {record.systolicBp}/{record.diastolicBp} mmHg
                      {record.visitType === 'adult_followup'
                        ? ` · Glucose ${record.bloodGlucose ?? '-'} mg/dL (${record.glucoseType ?? 'random'}) · Med: ${record.medicineTaken === 'yes' ? 'Yes' : 'No'}`
                        : ` · ${record.monthsPregnant ?? '-'} mo pregnant · Hb ${record.haemoglobin ?? '-'} g/dL`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyReport(record)}
                      className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/25 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-[#065F46] hover:bg-emerald-100 min-h-[42px] cursor-pointer whitespace-nowrap"
                    >
                      {copiedId === record.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy Report</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(record.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 min-h-[42px] cursor-pointer whitespace-nowrap"
                    >
                      <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-slate-200/80 bg-[#F8FBFA] p-4 sm:p-5 space-y-4 rounded-b-2xl">
                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                      <div>
                        <dt className="text-xs font-medium text-slate-500">Symptoms</dt>
                        <dd className="mt-0.5 font-semibold text-slate-900">
                          {record.symptoms || 'None recorded'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-500">Notes</dt>
                        <dd className="mt-0.5 text-slate-800">
                          {record.notes || 'None'}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-xs font-medium text-slate-500">Register Row</dt>
                        <dd className="mt-0.5 font-mono text-xs text-slate-700 break-words">
                          {formatRegisterRow(record)}
                        </dd>
                      </div>
                    </dl>

                    {record.transcript && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500">
                          Original Spoken Transcript
                        </p>
                        <p className="mt-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700">
                          "{record.transcript}"
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
