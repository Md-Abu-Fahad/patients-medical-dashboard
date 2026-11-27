import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PatientRecord } from '../types/patient';

interface AnalyticsChartsProps {
  patients: PatientRecord[];
}

const TEAL = '#0D9488';
const BLUE = '#2563EB';
const EMERALD = '#059669';
const AMBER = '#D97706';
const CRIMSON = '#DC2626';
const SLATE = '#475569';

const AGE_ORDER = ['0-18', '19-30', '31-45', '46-60', '61+'] as const;
const BMI_ORDER = ['Underweight', 'Normal', 'Overweight', 'Obese'] as const;
const SMOKING_ORDER = ['Never', 'Former', 'Current'] as const;
const BP_ORDER = ['Normal', 'Elevated', 'High'] as const;
const BLOOD_ORDER = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'] as const;

const BMI_COLORS: Record<string, string> = {
  Underweight: BLUE,
  Normal: EMERALD,
  Overweight: AMBER,
  Obese: CRIMSON,
};

const SMOKING_COLORS: Record<string, string> = {
  Never: EMERALD,
  Former: AMBER,
  Current: CRIMSON,
};

const BP_COLORS: Record<string, string> = {
  Normal: EMERALD,
  Elevated: AMBER,
  High: CRIMSON,
};

interface ChartCardProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

function ChartCard({ title, subtitle, children }: ChartCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="h-[260px] w-full">{children}</div>
    </div>
  );
}

const TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  borderColor: '#E2E8F0',
  borderRadius: '8px',
  fontSize: '12px',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
};

export function AnalyticsCharts({ patients }: AnalyticsChartsProps) {
  const chartData = useMemo(() => {
    const countBy = (getter: (p: PatientRecord) => string) => {
      const map = new Map<string, number>();
      for (const p of patients) {
        const key = getter(p);
        map.set(key, (map.get(key) ?? 0) + 1);
      }
      return map;
    };

    const genderMap = countBy((p) => p.gender);
    const genderData = ['Male', 'Female', 'Other'].map((name) => ({
      name,
      patients: genderMap.get(name) ?? 0,
    }));

    const ageMap = countBy((p) => p.age_group);
    const ageData = AGE_ORDER.map((name) => ({
      name,
      patients: ageMap.get(name) ?? 0,
    }));

    const conditionMap = countBy((p) => p.medical_condition);
    const conditionData = Array.from(conditionMap.entries())
      .map(([name, count]) => ({ name, patients: count }))
      .sort((a, b) => b.patients - a.patients);

    const bloodMap = countBy((p) => p.blood_group);
    const bloodData = BLOOD_ORDER.map((name) => ({
      name,
      patients: bloodMap.get(name) ?? 0,
    }));

    const bmiMap = countBy((p) => p.bmi_category);
    const bmiData = BMI_ORDER.map((name) => ({
      name,
      patients: bmiMap.get(name) ?? 0,
      color: BMI_COLORS[name],
    })).filter((item) => item.patients > 0);

    const diabetesMap = countBy((p) => p.diabetes);
    const diabetesData = [
      { name: 'Recorded Diabetes (Yes)', patients: diabetesMap.get('Yes') ?? 0, color: CRIMSON },
      { name: 'No Recorded Diabetes (No)', patients: diabetesMap.get('No') ?? 0, color: TEAL },
    ].filter((item) => item.patients > 0);

    const smokingMap = countBy((p) => p.smoking_status);
    const smokingData = SMOKING_ORDER.map((name) => ({
      name,
      patients: smokingMap.get(name) ?? 0,
      color: SMOKING_COLORS[name],
    }));

    const bpMap = countBy((p) => p.bp_category);
    const bpData = BP_ORDER.map((name) => ({
      name,
      patients: bpMap.get(name) ?? 0,
      color: BP_COLORS[name],
    }));

    const cityMap = countBy((p) => p.city);
    const cityData = Array.from(cityMap.entries())
      .map(([name, count]) => ({ name, patients: count }))
      .sort((a, b) => b.patients - a.patients);

    const monthMap = countBy((p) => p.admission_month);
    const monthData = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, admissions]) => ({
        month: month.slice(2),
        fullMonth: month,
        admissions,
      }));

    return {
      genderData,
      ageData,
      conditionData,
      bloodData,
      bmiData,
      diabetesData,
      smokingData,
      bpData,
      cityData,
      monthData,
    };
  }, [patients]);

  return (
    <section aria-label="Healthcare Statistical Charts" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Clinical Distributions &amp; Admission Trends
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Interactive summaries computed from the filtered patient cohort across demographics, vitals, and locations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Chart 1: Patient count by gender (Bar) */}
        <ChartCard
          title="01. Patient Count by Gender"
          subtitle="Total registered patients grouped by recorded gender"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.genderData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="patients" name="Patients" fill={TEAL} radius={[5, 5, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 2: Patient age-group distribution (Bar) */}
        <ChartCard
          title="02. Patient Age-Group Distribution"
          subtitle="Age brackets derived from PySpark classification rules"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.ageData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="patients" name="Patients" fill={BLUE} radius={[5, 5, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 3: Medical condition distribution (Horizontal Bar) */}
        <ChartCard
          title="03. Medical Condition Distribution"
          subtitle="Most frequent recorded primary conditions in the filtered cohort"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData.conditionData}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={132}
                tick={{ fontSize: 11, fill: '#334155' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="patients" name="Patients" fill={TEAL} radius={[0, 5, 5, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 4: Blood group distribution (Bar) */}
        <ChartCard
          title="04. Blood Group Distribution"
          subtitle="Patient counts across standardized ABO and Rh blood groups"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.bloodData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="patients" name="Patients" fill={BLUE} radius={[5, 5, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 5: BMI category distribution (Donut) */}
        <ChartCard
          title="05. BMI Category Distribution"
          subtitle="Underweight (<18.5), Normal (18.5–24.9), Overweight (25–29.9), Obese (≥30)"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData.bmiData}
                dataKey="patients"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={56}
                outerRadius={88}
                paddingAngle={2}
              >
                {chartData.bmiData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#475569' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 6: Diabetes distribution (Pie) */}
        <ChartCard
          title="06. Diabetes Distribution"
          subtitle="Proportion of patients with and without recorded diabetes"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData.diabetesData}
                dataKey="patients"
                nameKey="name"
                cx="50%"
                cy="48%"
                outerRadius={88}
                paddingAngle={2}
              >
                {chartData.diabetesData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', color: '#475569' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 7: Smoking status (Bar) */}
        <ChartCard
          title="07. Smoking Status Distribution"
          subtitle="Patients categorized by Never, Former, and Current smoking history"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.smokingData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="patients" name="Patients" radius={[5, 5, 0, 0]} maxBarSize={56}>
                {chartData.smokingData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 8: Blood pressure category (Bar) */}
        <ChartCard
          title="08. Blood Pressure Category Distribution"
          subtitle="Normal (<120/80), Elevated (120–139 / 80–89), High (≥140/90 mmHg)"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.bpData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="patients" name="Patients" radius={[5, 5, 0, 0]} maxBarSize={56}>
                {chartData.bpData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 9: Patients by city (Bar) */}
        <ChartCard
          title="09. Patients by City"
          subtitle="Geographic distribution of patient records across participating cities"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData.cityData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="patients" name="Patients" fill={SLATE} radius={[5, 5, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 10: Monthly patient admissions (Line) */}
        <ChartCard
          title="10. Monthly Patient Admissions"
          subtitle="Admission volume trend over the 12-month reporting period"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData.monthData} margin={{ top: 8, right: 18, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullMonth ? `Month: ${payload[0].payload.fullMonth}` : ''
                }
              />
              <Line
                type="monotone"
                dataKey="admissions"
                name="Admissions"
                stroke={TEAL}
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: TEAL, strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: TEAL }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </section>
  );
}
