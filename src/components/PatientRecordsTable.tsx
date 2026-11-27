import { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import type { PatientRecord } from '../types/patient';

interface PatientRecordsTableProps {
  patients: PatientRecord[];
  onDownloadCsv: () => void;
  onResetFilters: () => void;
}

type SortKey = 'patient_id' | 'age' | 'bmi' | 'glucose_level' | 'admission_date';

const PAGE_SIZE = 12;

export function PatientRecordsTable({
  patients,
  onDownloadCsv,
  onResetFilters,
}: PatientRecordsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('patient_id');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const searchedAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? patients.filter(
          (p) =>
            p.patient_id.toLowerCase().includes(q) ||
            p.medical_condition.toLowerCase().includes(q) ||
            p.city.toLowerCase().includes(q) ||
            p.blood_group.toLowerCase().includes(q)
        )
      : patients;

    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [patients, searchQuery, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(searchedAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRows = searchedAndSorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setPage(1);
  };

  return (
    <section
      id="patient-records"
      aria-label="Patient Records Table"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Patient Records</h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {searchedAndSorted.length.toLocaleString()} records shown · Synthetic de-identified clinical data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, condition, city..."
              className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            />
          </div>

          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={patients.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Filtered Patient Data
          </button>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-900">No patient records match these filters.</p>
          <p className="mt-1 text-xs text-slate-500">
            Adjust the sidebar filters or clear your table search query to view patient records.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onResetFilters();
            }}
            className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="px-4 py-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('patient_id')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Patient ID <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('age')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Age <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Gender</th>
                  <th className="px-4 py-3 whitespace-nowrap">Blood Group</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('bmi')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      BMI <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Blood Pressure</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('glucose_level')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Glucose <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Diabetes</th>
                  <th className="px-4 py-3 whitespace-nowrap">Medical Condition</th>
                  <th className="px-4 py-3 whitespace-nowrap">City</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('admission_date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Admission Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {visibleRows.map((p) => (
                  <tr key={p.patient_id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                      {p.patient_id}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {p.age}
                    </td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap">{p.gender}</td>
                    <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-800 whitespace-nowrap">
                      {p.blood_group}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {p.bmi.toFixed(1)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={
                          p.bp_category === 'High'
                            ? 'font-medium text-red-700'
                            : p.bp_category === 'Elevated'
                            ? 'font-medium text-amber-700'
                            : 'text-slate-700'
                        }
                      >
                        {p.blood_pressure_systolic}/{p.blood_pressure_diastolic}
                      </span>{' '}
                      <span className="text-[11px] text-slate-400">mmHg</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {p.glucose_level.toFixed(1)} <span className="text-[11px] text-slate-400">mg/dL</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap">
                      <span
                        className={
                          p.diabetes === 'Yes' ? 'font-semibold text-red-700' : 'text-slate-600'
                        }
                      >
                        {p.diabetes}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {p.medical_condition}
                    </td>
                    <td className="px-4 py-2.5 text-xs whitespace-nowrap">{p.city}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {p.admission_date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
            <span className="tabular-nums">
              Page <strong className="text-slate-900">{safePage}</strong> of{' '}
              <strong className="text-slate-900">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
