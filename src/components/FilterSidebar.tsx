import { SlidersHorizontal, RotateCcw, X } from 'lucide-react';
import type { FilterState } from '../types/patient';

interface FilterSidebarProps {
  draftFilters: FilterState;
  onDraftChange: (next: FilterState) => void;
  onApply: () => void;
  onReset: () => void;
  hasPendingChanges: boolean;
  totalMatching: number;
  totalRecords: number;
  options: {
    genders: string[];
    ageGroups: string[];
    bloodGroups: string[];
    conditions: string[];
    smokingStatuses: string[];
    cities: string[];
    minDate: string;
    maxDate: string;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function FilterSidebar({
  draftFilters,
  onDraftChange,
  onApply,
  onReset,
  hasPendingChanges,
  totalMatching,
  totalRecords,
  options,
  mobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const updateField = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    onDraftChange({ ...draftFilters, [key]: value });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2 text-slate-900">
          <SlidersHorizontal className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-tight">Filter Records</h2>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
          aria-label="Close filters"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-slate-100 px-5 py-3 text-xs text-slate-500 tabular-nums">
        Showing <span className="font-semibold text-slate-900">{totalMatching.toLocaleString()}</span> of{' '}
        <span>{totalRecords.toLocaleString()}</span> synthetic records
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onApply();
          onCloseMobile();
        }}
        className="flex flex-1 flex-col overflow-y-auto px-5 py-4"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="filter-gender" className="mb-1.5 block text-xs font-medium text-slate-700">
              Gender
            </label>
            <select
              id="filter-gender"
              value={draftFilters.gender}
              onChange={(e) => updateField('gender', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              <option value="All">All Genders</option>
              {options.genders.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-age-group" className="mb-1.5 block text-xs font-medium text-slate-700">
              Age Group
            </label>
            <select
              id="filter-age-group"
              value={draftFilters.ageGroup}
              onChange={(e) => updateField('ageGroup', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              <option value="All">All Age Groups</option>
              {options.ageGroups.map((ag) => (
                <option key={ag} value={ag}>
                  {ag} years
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-blood-group" className="mb-1.5 block text-xs font-medium text-slate-700">
              Blood Group
            </label>
            <select
              id="filter-blood-group"
              value={draftFilters.bloodGroup}
              onChange={(e) => updateField('bloodGroup', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              <option value="All">All Blood Groups</option>
              {options.bloodGroups.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-condition" className="mb-1.5 block text-xs font-medium text-slate-700">
              Medical Condition
            </label>
            <select
              id="filter-condition"
              value={draftFilters.medicalCondition}
              onChange={(e) => updateField('medicalCondition', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              <option value="All">All Conditions</option>
              {options.conditions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-diabetes" className="mb-1.5 block text-xs font-medium text-slate-700">
              Diabetes
            </label>
            <select
              id="filter-diabetes"
              value={draftFilters.diabetes}
              onChange={(e) => updateField('diabetes', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              <option value="All">All Patients</option>
              <option value="Yes">Recorded Diabetes (Yes)</option>
              <option value="No">No Recorded Diabetes (No)</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-smoking" className="mb-1.5 block text-xs font-medium text-slate-700">
              Smoking Status
            </label>
            <select
              id="filter-smoking"
              value={draftFilters.smokingStatus}
              onChange={(e) => updateField('smokingStatus', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              <option value="All">All Statuses</option>
              {options.smokingStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-city" className="mb-1.5 block text-xs font-medium text-slate-700">
              City
            </label>
            <select
              id="filter-city"
              value={draftFilters.city}
              onChange={(e) => updateField('city', e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              <option value="All">All Cities</option>
              {options.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <span className="block text-xs font-medium text-slate-700">Admission Date Range</span>
            <div className="grid grid-cols-1 gap-2">
              <div>
                <label htmlFor="filter-start-date" className="mb-1 block text-[11px] text-slate-500">
                  From
                </label>
                <input
                  id="filter-start-date"
                  type="date"
                  min={options.minDate}
                  max={options.maxDate}
                  value={draftFilters.startDate}
                  onChange={(e) => updateField('startDate', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
              <div>
                <label htmlFor="filter-end-date" className="mb-1 block text-[11px] text-slate-500">
                  To
                </label>
                <input
                  id="filter-end-date"
                  type="date"
                  min={options.minDate}
                  max={options.maxDate}
                  value={draftFilters.endDate}
                  onChange={(e) => updateField('endDate', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
          <button
            type="submit"
            className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 whitespace-nowrap"
          >
            Apply Filters
          </button>
          <button
            type="button"
            onClick={() => {
              onReset();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Filters
          </button>
          {hasPendingChanges && (
            <p className="text-center text-xs text-amber-700">
              Click Apply Filters to update charts and tables.
            </p>
          )}
        </div>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-[272px] shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-[57px] h-[calc(100vh-57px)]">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[290px] max-w-[85vw] shadow-xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
