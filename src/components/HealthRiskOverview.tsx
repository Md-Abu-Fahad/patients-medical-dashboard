import type { PatientRecord } from '../types/patient';

interface HealthRiskOverviewProps {
  patients: PatientRecord[];
}

export function HealthRiskOverview({ patients }: HealthRiskOverviewProps) {
  const total = patients.length;

  const indicators = [
    {
      label: 'Patients with recorded diabetes',
      criterion: 'diabetes = Yes',
      count: patients.filter((p) => p.diabetes === 'Yes').length,
      barColor: 'bg-teal-600',
    },
    {
      label: 'Patients with recorded hypertension',
      criterion: 'hypertension = Yes',
      count: patients.filter((p) => p.hypertension === 'Yes').length,
      barColor: 'bg-blue-600',
    },
    {
      label: 'Patients with recorded high BMI (Obese)',
      criterion: 'BMI ≥ 30.0 kg/m²',
      count: patients.filter((p) => p.bmi >= 30.0).length,
      barColor: 'bg-amber-600',
    },
    {
      label: 'Patients with recorded current smoking',
      criterion: 'smoking_status = Current',
      count: patients.filter((p) => p.smoking_status === 'Current').length,
      barColor: 'bg-slate-600',
    },
    {
      label: 'Patients with high blood pressure readings',
      criterion: 'Systolic ≥ 140 or Diastolic ≥ 90 mmHg',
      count: patients.filter((p) => p.bp_category === 'High').length,
      barColor: 'bg-red-600',
    },
  ];

  return (
    <section
      id="health-risk-overview"
      aria-label="Health Risk Overview"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Health Risk Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Statistical summary of recorded risk factors in the filtered cohort. Descriptive analytics only — not medical diagnosis.
          </p>
        </div>
        <p className="font-mono text-xs text-slate-500 tabular-nums">
          Cohort N = {total.toLocaleString()}
        </p>
      </div>

      <div className="mt-5 divide-y divide-slate-100">
        {indicators.map((item) => {
          const pct = total > 0 ? (item.count / total) * 100 : 0;
          return (
            <div key={item.label} className="py-3.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.criterion}</p>
                </div>
                <div className="flex items-baseline gap-3 font-mono text-sm tabular-nums">
                  <span className="font-semibold text-slate-900">
                    {item.count.toLocaleString()} patients
                  </span>
                  <span className="w-14 text-right text-xs font-medium text-slate-600">
                    {pct.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${item.barColor}`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
