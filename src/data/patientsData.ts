import type {
  AgeGroup,
  BloodGroup,
  BmiCategory,
  BpCategory,
  Gender,
  PatientRecord,
  SmokingStatus,
} from '../types/patient';

// Deterministic Mulberry32 PRNG so dataset matches reproducible demonstration numbers
function createRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalRandom(rng: () => number, mean: number, stdDev: number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return mean + z0 * stdDev;
}

function clip(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function weightedChoice<T>(rng: () => number, items: readonly T[], weights: readonly number[]): T {
  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function addDays(baseYear: number, offsetDays: number): string {
  const d = new Date(Date.UTC(baseYear, 0, 1 + offsetDays));
  return d.toISOString().slice(0, 10);
}

const GENDERS: readonly Gender[] = ['Male', 'Female', 'Other'];
const GENDER_WEIGHTS = [0.49, 0.49, 0.02];

const BLOOD_GROUPS: readonly BloodGroup[] = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
const BLOOD_GROUP_WEIGHTS = [0.34, 0.27, 0.21, 0.07, 0.04, 0.03, 0.03, 0.01];

const CITIES = [
  'Mumbai',
  'Delhi',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Kolkata',
  'Ahmedabad',
] as const;

const HOSPITALS_BY_CITY: Record<string, string[]> = {
  Mumbai: ['City Care Hospital', 'Westside Medical Center', 'Harbor Health Clinic'],
  Delhi: ['Capital General Hospital', 'Metro Lifeline Institute', 'Northstar Clinic'],
  Bengaluru: ['Garden City Medical', 'TechPark Health Center', 'Southview Hospital'],
  Hyderabad: ['Deccan Care Hospital', 'Pearl Valley Medical', 'Central Health Hub'],
  Chennai: ['Marina Medical Center', 'Coastal General Hospital', 'Sunrise Clinic'],
  Pune: ['Sahyadri Care Clinic', 'Western Heights Hospital', 'Civic Medical Hub'],
  Kolkata: ['Eastern General Hospital', 'Riverfront Medical', 'Heritage Care Center'],
  Ahmedabad: ['Sabarmati Health Center', 'Westgate Medical', 'Prime Care Hospital'],
};

const ADMISSION_TYPES = ['Outpatient', 'Elective', 'Urgent', 'Emergency'] as const;
const ADMISSION_WEIGHTS = [0.42, 0.25, 0.2, 0.13];

const INSURANCE_TYPES = ['Private', 'Employer', 'Government', 'Self-Pay'] as const;
const INSURANCE_WEIGHTS = [0.36, 0.28, 0.22, 0.14];

const CONDITION_TO_MEDICATION: Record<string, string> = {
  Hypertension: 'Amlodipine',
  'Type 2 Diabetes': 'Metformin',
  Asthma: 'Albuterol Inhaler',
  Arthritis: 'Naproxen',
  Migraine: 'Sumatriptan',
  'Thyroid Disorder': 'Levothyroxine',
  'Coronary Artery Disease': 'Atorvastatin',
  'Routine Checkup': 'Multivitamin',
};

export function getAgeGroup(age: number): AgeGroup {
  if (age <= 18) return '0-18';
  if (age <= 30) return '19-30';
  if (age <= 45) return '31-45';
  if (age <= 60) return '46-60';
  return '61+';
}

export function getBmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25.0) return 'Normal';
  if (bmi < 30.0) return 'Overweight';
  return 'Obese';
}

export function getBpCategory(sys: number, dia: number): BpCategory {
  if (sys >= 140 || dia >= 90) return 'High';
  if (sys >= 120 || dia >= 80) return 'Elevated';
  return 'Normal';
}

export function generateSyntheticPatients(count = 1000): PatientRecord[] {
  const rng = createRng(42);
  const records: PatientRecord[] = [];

  for (let idx = 1; idx <= count; idx++) {
    const patient_id = `PAT-${String(idx).padStart(4, '0')}`;
    const age = Math.round(clip(normalRandom(rng, 43, 18), 5, 85));
    const gender = weightedChoice(rng, GENDERS, GENDER_WEIGHTS);
    const blood_group = weightedChoice(rng, BLOOD_GROUPS, BLOOD_GROUP_WEIGHTS);

    let height_cm: number;
    if (age < 13) {
      height_cm = round1(clip(normalRandom(rng, 110 + age * 4.2, 6), 100, 165));
    } else if (age < 18) {
      const baseH = gender === 'Male' ? 165 : 158;
      height_cm = round1(clip(normalRandom(rng, baseH, 7), 145, 185));
    } else if (gender === 'Male') {
      height_cm = round1(clip(normalRandom(rng, 174, 7.5), 154, 198));
    } else if (gender === 'Female') {
      height_cm = round1(clip(normalRandom(rng, 161, 6.8), 144, 184));
    } else {
      height_cm = round1(clip(normalRandom(rng, 167, 7.5), 148, 190));
    }

    const targetBmi = clip(normalRandom(rng, 25.6, 4.6), 16.0, 41.0);
    const heightM = height_cm / 100.0;
    const weight_kg = round1(targetBmi * heightM * heightM);
    const bmi = round1(weight_kg / (heightM * heightM));

    const smoking_status: SmokingStatus =
      age < 18
        ? 'Never'
        : weightedChoice<SmokingStatus>(rng, ['Never', 'Former', 'Current'], [0.58, 0.22, 0.2]);

    const diabetesProb = 0.04 + (age >= 45 ? 0.16 : 0.03) + (bmi >= 30 ? 0.12 : 0.0);
    const hasDiabetes = rng() < diabetesProb;
    const diabetes = hasDiabetes ? 'Yes' : 'No';

    const hypertensionProb =
      0.06 +
      (age >= 45 ? 0.22 : 0.04) +
      (bmi >= 28 ? 0.1 : 0.0) +
      (smoking_status === 'Current' ? 0.08 : 0.0);
    const hasHypertension = rng() < hypertensionProb;
    const hypertension = hasHypertension ? 'Yes' : 'No';

    let blood_pressure_systolic: number;
    let blood_pressure_diastolic: number;
    if (hasHypertension) {
      blood_pressure_systolic = Math.round(clip(normalRandom(rng, 148, 12), 130, 185));
      blood_pressure_diastolic = Math.round(clip(normalRandom(rng, 93, 8), 80, 115));
    } else {
      blood_pressure_systolic = Math.round(clip(normalRandom(rng, 117, 10), 95, 138));
      blood_pressure_diastolic = Math.round(clip(normalRandom(rng, 75, 7), 60, 88));
    }
    if (blood_pressure_diastolic >= blood_pressure_systolic - 15) {
      blood_pressure_diastolic = blood_pressure_systolic - 20;
    }

    const heart_rate = Math.round(clip(normalRandom(rng, 75, 10), 54, 112));
    const temperature = round1(clip(normalRandom(rng, 36.8, 0.35), 36.1, 38.6));

    const glucose_level = hasDiabetes
      ? round1(clip(normalRandom(rng, 168, 32), 120, 290))
      : round1(clip(normalRandom(rng, 94, 11), 70, 124));

    const cholBase = 175 + (age >= 45 ? 18 : 0) + (bmi >= 30 ? 15 : 0);
    const cholesterol = round1(clip(normalRandom(rng, cholBase, 28), 125, 310));

    let medical_condition: string;
    if (hasHypertension && rng() < 0.55) {
      medical_condition = 'Hypertension';
    } else if (hasDiabetes && rng() < 0.6) {
      medical_condition = 'Type 2 Diabetes';
    } else {
      const otherConditions = [
        'Routine Checkup',
        'Asthma',
        'Arthritis',
        'Migraine',
        'Thyroid Disorder',
        'Coronary Artery Disease',
      ];
      medical_condition = weightedChoice(rng, otherConditions, [0.28, 0.18, 0.16, 0.15, 0.13, 0.1]);
    }

    const medication = CONDITION_TO_MEDICATION[medical_condition];
    const city = CITIES[Math.floor(rng() * CITIES.length)];
    const hospitals = HOSPITALS_BY_CITY[city];
    const hospital = hospitals[Math.floor(rng() * hospitals.length)];
    const admission_type = weightedChoice(rng, ADMISSION_TYPES, ADMISSION_WEIGHTS);
    const insurance_type = weightedChoice(rng, INSURANCE_TYPES, INSURANCE_WEIGHTS);

    const dayOffset = Math.floor(rng() * 365);
    const admission_date = addDays(2025, dayOffset);

    let length_of_stay: number;
    if (admission_type === 'Outpatient') {
      length_of_stay = 0;
    } else if (admission_type === 'Emergency') {
      length_of_stay = 2 + Math.floor(rng() * 11);
    } else {
      length_of_stay = 1 + Math.floor(rng() * 7);
    }

    const discharge_date = addDays(2025, dayOffset + length_of_stay);

    records.push({
      patient_id,
      age,
      gender,
      blood_group,
      height_cm,
      weight_kg,
      bmi,
      blood_pressure_systolic,
      blood_pressure_diastolic,
      heart_rate,
      temperature,
      glucose_level,
      cholesterol,
      smoking_status,
      diabetes,
      hypertension,
      medical_condition,
      medication,
      admission_type,
      hospital,
      city,
      admission_date,
      discharge_date,
      length_of_stay,
      insurance_type,
      age_group: getAgeGroup(age),
      bmi_category: getBmiCategory(bmi),
      bp_category: getBpCategory(blood_pressure_systolic, blood_pressure_diastolic),
      admission_month: admission_date.slice(0, 7),
    });
  }

  return records;
}

export const ALL_PATIENTS: PatientRecord[] = generateSyntheticPatients(1000);

export function exportPatientsToCsv(patients: PatientRecord[], filename = 'filtered_patient_records.csv') {
  const headers = [
    'Patient ID',
    'Age',
    'Gender',
    'Blood Group',
    'BMI',
    'Blood Pressure',
    'Glucose (mg/dL)',
    'Diabetes',
    'Medical Condition',
    'City',
    'Admission Date',
  ];

  const rows = patients.map((p) => [
    p.patient_id,
    String(p.age),
    p.gender,
    p.blood_group,
    p.bmi.toFixed(1),
    `${p.blood_pressure_systolic}/${p.blood_pressure_diastolic}`,
    p.glucose_level.toFixed(1),
    p.diabetes,
    `"${p.medical_condition.replace(/"/g, '""')}"`,
    p.city,
    p.admission_date,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
