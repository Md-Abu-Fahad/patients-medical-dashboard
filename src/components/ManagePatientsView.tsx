import { useMemo, useState } from 'react';
import { Lock, PlusCircle, Search, Trash2 } from 'lucide-react';
import type {
  AuthUser,
  BloodGroup,
  Gender,
  PatientRecord,
  SmokingStatus,
  YesNo,
} from '../types/patient';

interface ManagePatientsViewProps {
  currentUser: AuthUser | null;
  authToken: string | null;
  patients: PatientRecord[];
  onPatientAdded: (patient: PatientRecord) => void;
  onPatientDeleted: (patientId: string) => void;
  onGoToLogin: () => void;
}

const BLOOD_GROUPS: BloodGroup[] = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
const CONDITIONS = [
  'Hypertension',
  'Type 2 Diabetes',
  'Asthma',
  'Arthritis',
  'Migraine',
  'Thyroid Disorder',
  'Coronary Artery Disease',
  'Routine Checkup',
];
const CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad'];
const ADMISSION_TYPES = ['Outpatient', 'Elective', 'Urgent', 'Emergency'];
const INSURANCE_TYPES = ['Private', 'Employer', 'Government', 'Self-Pay'];

const DEFAULT_FORM = {
  patient_id: '',
  age: '42',
  gender: 'Male' as Gender,
  blood_group: 'O+' as BloodGroup,
  height_cm: '172',
  weight_kg: '74',
  blood_pressure_systolic: '124',
  blood_pressure_diastolic: '80',
  heart_rate: '74',
  temperature: '36.8',
  glucose_level: '98',
  cholesterol: '185',
  smoking_status: 'Never' as SmokingStatus,
  diabetes: 'No' as YesNo,
  hypertension: 'No' as YesNo,
  medical_condition: 'Routine Checkup',
  medication: 'Multivitamin',
  admission_type: 'Outpatient',
  hospital: 'City Care Hospital',
  city: 'Mumbai',
  admission_date: '2025-11-15',
  discharge_date: '2025-11-16',
  insurance_type: 'Private',
};

export function ManagePatientsView({
  currentUser,
  authToken,
  patients,
  onPatientAdded,
  onPatientDeleted,
  onGoToLogin,
}: ManagePatientsViewProps) {
  // Add Patient Form state
  const [form, setForm] = useState(DEFAULT_FORM);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);

  // Delete Patient Form state
  const [deleteIdInput, setDeleteIdInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);
  const [lookupQuery, setLookupQuery] = useState('');
  const [pendingConfirmId, setPendingConfirmId] = useState<string | null>(null);

  const previewBmi = useMemo(() => {
    const h = Number(form.height_cm);
    const w = Number(form.weight_kg);
    if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) return '—';
    const bmi = w / ((h / 100) * (h / 100));
    return Number.isFinite(bmi) ? bmi.toFixed(1) : '—';
  }, [form.height_cm, form.weight_kg]);

  const matchedDeleteRecord = useMemo(() => {
    const target = deleteIdInput.trim().toUpperCase();
    if (!target) return null;
    return patients.find((p) => p.patient_id.toUpperCase() === target) ?? null;
  }, [deleteIdInput, patients]);

  const recentMatches = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    const list = q
      ? patients.filter(
          (p) =>
            p.patient_id.toLowerCase().includes(q) ||
            p.medical_condition.toLowerCase().includes(q) ||
            p.city.toLowerCase().includes(q)
        )
      : patients;
    return list.slice(0, 8);
  }, [patients, lookupQuery]);

  if (!currentUser || !authToken) {
    return (
      <div className="mx-auto max-w-lg py-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-lg font-bold tracking-tight text-slate-900">
            Administrator Access Required
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in with your admin account to manually add new patient records or delete existing records.
          </p>
          <button
            type="button"
            onClick={onGoToLogin}
            className="mt-5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 whitespace-nowrap"
          >
            Go to Admin Login
          </button>
        </div>
      </div>
    );
  }

  const updateField = <K extends keyof typeof DEFAULT_FORM>(
    key: K,
    value: (typeof DEFAULT_FORM)[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAddSuccess(null);
    setAdding(true);

    try {
      const response = await fetch('/api/patients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          ...form,
          age: Number(form.age),
          height_cm: Number(form.height_cm),
          weight_kg: Number(form.weight_kg),
          blood_pressure_systolic: Number(form.blood_pressure_systolic),
          blood_pressure_diastolic: Number(form.blood_pressure_diastolic),
          heart_rate: Number(form.heart_rate),
          temperature: Number(form.temperature),
          glucose_level: Number(form.glucose_level),
          cholesterol: Number(form.cholesterol),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setAddError(data?.error || 'Could not add patient record.');
        return;
      }

      onPatientAdded(data.patient);
      setAddSuccess(`Added patient record ${data.patient.patient_id} (${data.patient.city}).`);
      setForm((prev) => ({ ...prev, patient_id: '' }));
    } catch {
      setAddError('Network error while adding patient record.');
    } finally {
      setAdding(false);
    }
  };

  const executeDelete = async (patientId: string) => {
    const cleanId = patientId.trim().toUpperCase();
    if (!cleanId) {
      setDeleteError('Please enter a Patient ID to delete.');
      return;
    }

    setDeleteError(null);
    setDeleteSuccess(null);
    setDeleting(true);

    try {
      const response = await fetch(`/api/patients/${encodeURIComponent(cleanId)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      const data = await response.json();
      if (!response.ok) {
        setDeleteError(data?.error || 'Could not delete patient record.');
        return;
      }

      onPatientDeleted(data.deletedId);
      setDeleteSuccess(`Deleted patient record ${data.deletedId}.`);
      setDeleteIdInput('');
      setPendingConfirmId(null);
    } catch {
      setDeleteError('Network error while deleting patient record.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Manage Patient Records
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Signed in as <strong className="text-slate-900">{currentUser.username}</strong> · Manually add or remove patient records. Changes update all charts, KPIs, and tables immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* SECTION 1: ADD PATIENT RECORD */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Add Patient Record</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Enter patient measurements and clinical metadata. BMI and analytical categories are computed automatically.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-600 tabular-nums">
              Calculated BMI: <strong className="text-slate-900">{previewBmi}</strong>
            </span>
          </div>

          {addError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {addError}
            </div>
          )}
          {addSuccess && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
            >
              {addSuccess}
            </div>
          )}

          <form onSubmit={handleAddSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="add-patient-id" className="mb-1 block text-xs font-medium text-slate-700">
                  Patient ID (optional)
                </label>
                <input
                  id="add-patient-id"
                  type="text"
                  maxLength={24}
                  value={form.patient_id}
                  onChange={(e) => updateField('patient_id', e.target.value)}
                  placeholder="Auto (e.g. PAT-1001)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-age" className="mb-1 block text-xs font-medium text-slate-700">
                  Age (years)
                </label>
                <input
                  id="add-age"
                  type="number"
                  required
                  min={0}
                  max={120}
                  value={form.age}
                  onChange={(e) => updateField('age', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-gender" className="mb-1 block text-xs font-medium text-slate-700">
                  Gender
                </label>
                <select
                  id="add-gender"
                  value={form.gender}
                  onChange={(e) => updateField('gender', e.target.value as Gender)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="add-blood-group" className="mb-1 block text-xs font-medium text-slate-700">
                  Blood Group
                </label>
                <select
                  id="add-blood-group"
                  value={form.blood_group}
                  onChange={(e) => updateField('blood_group', e.target.value as BloodGroup)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="add-height" className="mb-1 block text-xs font-medium text-slate-700">
                  Height (cm)
                </label>
                <input
                  id="add-height"
                  type="number"
                  step="0.1"
                  required
                  min={50}
                  max={250}
                  value={form.height_cm}
                  onChange={(e) => updateField('height_cm', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-weight" className="mb-1 block text-xs font-medium text-slate-700">
                  Weight (kg)
                </label>
                <input
                  id="add-weight"
                  type="number"
                  step="0.1"
                  required
                  min={10}
                  max={300}
                  value={form.weight_kg}
                  onChange={(e) => updateField('weight_kg', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="add-bp-sys" className="mb-1 block text-xs font-medium text-slate-700">
                  BP Systolic (mmHg)
                </label>
                <input
                  id="add-bp-sys"
                  type="number"
                  required
                  min={70}
                  max={250}
                  value={form.blood_pressure_systolic}
                  onChange={(e) => updateField('blood_pressure_systolic', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-bp-dia" className="mb-1 block text-xs font-medium text-slate-700">
                  BP Diastolic (mmHg)
                </label>
                <input
                  id="add-bp-dia"
                  type="number"
                  required
                  min={40}
                  max={150}
                  value={form.blood_pressure_diastolic}
                  onChange={(e) => updateField('blood_pressure_diastolic', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-hr" className="mb-1 block text-xs font-medium text-slate-700">
                  Heart Rate (bpm)
                </label>
                <input
                  id="add-hr"
                  type="number"
                  required
                  min={30}
                  max={220}
                  value={form.heart_rate}
                  onChange={(e) => updateField('heart_rate', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-glucose" className="mb-1 block text-xs font-medium text-slate-700">
                  Glucose (mg/dL)
                </label>
                <input
                  id="add-glucose"
                  type="number"
                  step="0.1"
                  required
                  min={40}
                  max={600}
                  value={form.glucose_level}
                  onChange={(e) => updateField('glucose_level', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-chol" className="mb-1 block text-xs font-medium text-slate-700">
                  Cholesterol (mg/dL)
                </label>
                <input
                  id="add-chol"
                  type="number"
                  step="0.1"
                  required
                  min={80}
                  max={500}
                  value={form.cholesterol}
                  onChange={(e) => updateField('cholesterol', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-temp" className="mb-1 block text-xs font-medium text-slate-700">
                  Temperature (°C)
                </label>
                <input
                  id="add-temp"
                  type="number"
                  step="0.1"
                  required
                  min={34}
                  max={42}
                  value={form.temperature}
                  onChange={(e) => updateField('temperature', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="add-smoking" className="mb-1 block text-xs font-medium text-slate-700">
                  Smoking Status
                </label>
                <select
                  id="add-smoking"
                  value={form.smoking_status}
                  onChange={(e) => updateField('smoking_status', e.target.value as SmokingStatus)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                >
                  <option value="Never">Never</option>
                  <option value="Former">Former</option>
                  <option value="Current">Current</option>
                </select>
              </div>

              <div>
                <label htmlFor="add-diabetes" className="mb-1 block text-xs font-medium text-slate-700">
                  Recorded Diabetes
                </label>
                <select
                  id="add-diabetes"
                  value={form.diabetes}
                  onChange={(e) => updateField('diabetes', e.target.value as YesNo)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>

              <div>
                <label htmlFor="add-hypertension" className="mb-1 block text-xs font-medium text-slate-700">
                  Recorded Hypertension
                </label>
                <select
                  id="add-hypertension"
                  value={form.hypertension}
                  onChange={(e) => updateField('hypertension', e.target.value as YesNo)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-condition" className="mb-1 block text-xs font-medium text-slate-700">
                  Medical Condition
                </label>
                <input
                  id="add-condition"
                  list="condition-suggestions"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.medical_condition}
                  onChange={(e) => updateField('medical_condition', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
                <datalist id="condition-suggestions">
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="add-medication" className="mb-1 block text-xs font-medium text-slate-700">
                  Medication
                </label>
                <input
                  id="add-medication"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.medication}
                  onChange={(e) => updateField('medication', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="add-city" className="mb-1 block text-xs font-medium text-slate-700">
                  City
                </label>
                <input
                  id="add-city"
                  list="city-suggestions"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
                <datalist id="city-suggestions">
                  {CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="add-hospital" className="mb-1 block text-xs font-medium text-slate-700">
                  Hospital
                </label>
                <input
                  id="add-hospital"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.hospital}
                  onChange={(e) => updateField('hospital', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="add-admission-type" className="mb-1 block text-xs font-medium text-slate-700">
                  Admission Type
                </label>
                <select
                  id="add-admission-type"
                  value={form.admission_type}
                  onChange={(e) => updateField('admission_type', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                >
                  {ADMISSION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="add-insurance" className="mb-1 block text-xs font-medium text-slate-700">
                  Insurance
                </label>
                <select
                  id="add-insurance"
                  value={form.insurance_type}
                  onChange={(e) => updateField('insurance_type', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                >
                  {INSURANCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="add-admission-date" className="mb-1 block text-xs font-medium text-slate-700">
                  Admission Date
                </label>
                <input
                  id="add-admission-date"
                  type="date"
                  required
                  value={form.admission_date}
                  onChange={(e) => updateField('admission_date', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label htmlFor="add-discharge-date" className="mb-1 block text-xs font-medium text-slate-700">
                  Discharge Date
                </label>
                <input
                  id="add-discharge-date"
                  type="date"
                  required
                  value={form.discharge_date}
                  onChange={(e) => updateField('discharge_date', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={adding}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                {adding ? 'Adding Record...' : 'Add Patient Record'}
              </button>
            </div>
          </form>
        </section>

        {/* SECTION 2: DELETE PATIENT RECORD */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">Delete Patient Record</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Enter a Patient ID directly or select a matching record below to remove it from the dataset.
            </p>
          </div>

          {deleteError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {deleteError}
            </div>
          )}
          {deleteSuccess && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
            >
              {deleteSuccess}
            </div>
          )}

          {/* Direct Patient ID Delete Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void executeDelete(deleteIdInput);
            }}
            className="mt-5 space-y-3"
          >
            <div>
              <label htmlFor="delete-patient-id" className="mb-1.5 block text-xs font-medium text-slate-700">
                Patient ID to Delete
              </label>
              <div className="flex gap-2">
                <input
                  id="delete-patient-id"
                  type="text"
                  value={deleteIdInput}
                  onChange={(e) => {
                    setDeleteIdInput(e.target.value);
                    setDeleteError(null);
                  }}
                  placeholder="e.g. PAT-0001"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/15"
                />
                <button
                  type="submit"
                  disabled={deleting || deleteIdInput.trim().length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {deleting ? 'Deleting...' : 'Delete Record'}
                </button>
              </div>
            </div>

            {deleteIdInput.trim().length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                {matchedDeleteRecord ? (
                  <p className="text-slate-700">
                    Found <strong className="font-mono text-slate-900">{matchedDeleteRecord.patient_id}</strong> ·{' '}
                    {matchedDeleteRecord.age} yrs · {matchedDeleteRecord.gender} ·{' '}
                    {matchedDeleteRecord.medical_condition} · {matchedDeleteRecord.city}
                  </p>
                ) : (
                  <p className="text-slate-500">No record matches that Patient ID yet.</p>
                )}
              </div>
            )}
          </form>

          {/* Quick Lookup & Inline Delete List */}
          <div className="mt-6 flex-1 border-t border-slate-200 pt-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-700">Quick Record Lookup</h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {patients.length.toLocaleString()} total
              </span>
            </div>

            <div className="relative mb-3">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Find by Patient ID, condition, or city..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {recentMatches.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">
                  No matching records found.
                </p>
              ) : (
                recentMatches.map((p) => {
                  const isConfirming = pendingConfirmId === p.patient_id;
                  return (
                    <div
                      key={p.patient_id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-slate-900">{p.patient_id}</p>
                        <p className="truncate text-slate-500">
                          {p.age} yrs · {p.gender} · {p.medical_condition} · {p.city}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={() => void executeDelete(p.patient_id)}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 whitespace-nowrap"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingConfirmId(null)}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingConfirmId(p.patient_id)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:border-red-200 hover:bg-red-50 whitespace-nowrap"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
