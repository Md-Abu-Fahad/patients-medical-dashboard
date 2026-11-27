import type { PatientRecord } from '../types/patient';

interface KpiGridProps {
  patients: PatientRecord[];
}

export function KpiGrid({ patients }: KpiGridProps) {
  const total = patients.length;
  const avgAge = total > 0 ? patients.reduce((acc, p) => acc + p.age, 0) / total : 0;
  const avgBmi = total > 0 ? patients.reduce((acc, p) => acc + p.bmi, 0) / total : 0;
  const avgHr = total > 0 ? patients.reduce((acc, p) => acc + p.heart_rate, 0) / total : 0;
  const diabetesCount = patients.filter((p) => p.diabetes === 'Yes').length;
  const hypertensionCount = patients.filter((p) => p.hypertension === 'Yes').length;

  const diabetesPct = total > 0 ? ((diabetesCount / total) * 100).toFixed(1) : '0.0';
  const hypertensionPct = total > 0 ? ((hypertensionCount / total) * 100).toFixed(1) : '0.0';

  const metrics = [
    {
      label: 'Total Patients',
      value: total.toLocaleString(),
      detail: 'Filtered cohort size',
    },
    {
      label: 'Average Age',
      value: `${avgAge.toFixed(1)}`,
      detail: 'Years across records',
    },
    {
      label: 'Average BMI',
      value: `${avgBmi.toFixed(1)}`,
      detail: 'kg/m² body mass index',
    },
    {
      label: 'Average Heart Rate',
      value: `${avgHr.toFixed(1)}`,
      detail: 'Beats per minute (bpm)',
    },
    {
      label: 'Diabetes Patients',
      value: diabetesCount.toLocaleString(),
      detail: `${diabetesPct}% recorded in cohort`,
    },
    {
      label: 'Hypertension Patients',
      value: hypertensionCount.toLocaleString(),
      detail: `${hypertensionPct}% recorded in cohort`,
    },
  ];

  return (
    <section aria-label="Key Healthcare Metrics">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-4"
          >
            <p className="text-xs font-medium text-slate-500">{metric.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {metric.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">{metric.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
