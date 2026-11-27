import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  generateSyntheticPatients,
  getAgeGroup,
  getBmiCategory,
  getBpCategory,
} from './src/data/patientsData.ts';
import type {
  BloodGroup,
  Gender,
  PatientRecord,
  SmokingStatus,
  YesNo,
} from './src/types/patient.ts';

interface AdminCredentialStore {
  username: string;
  salt: string;
  passwordHash: string;
}

interface ActiveSession {
  username: string;
  role: 'admin';
  expiresAt: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

const VALID_GENDERS = new Set<Gender>(['Male', 'Female', 'Other']);
const VALID_BLOOD_GROUPS = new Set<BloodGroup>(['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-']);
const VALID_SMOKING = new Set<SmokingStatus>(['Never', 'Former', 'Current']);
const VALID_YES_NO = new Set<YesNo>(['Yes', 'No']);
const VALID_ADMISSION_TYPES = new Set(['Outpatient', 'Elective', 'Urgent', 'Emergency']);
const VALID_INSURANCE_TYPES = new Set(['Private', 'Employer', 'Government', 'Self-Pay']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PATIENT_ID_REGEX = /^[A-Za-z0-9_-]{3,24}$/;

// In-memory authoritative patient store initialized with 1,000 synthetic records
let patientStore: PatientRecord[] = generateSyntheticPatients(1000);
let nextPatientSeq = 1001;

// One-time claimed fallback credential hash when ADMIN_PASSWORD env var is not yet set
let claimedAdminCredential: AdminCredentialStore | null = null;
const sessionsByToken = new Map<string, ActiveSession>();

function getEnvAdminUsername(): string {
  const configured = process.env.ADMIN_USERNAME?.trim();
  return configured && configured.length > 0 ? configured : 'admin';
}

function getEnvAdminPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD;
  return configured && configured.length > 0 ? configured : null;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyScryptPassword(password: string, salt: string, storedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function createSession(username: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessionsByToken.set(token, {
    username,
    role: 'admin',
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token || token.length < 32) {
    return null;
  }
  return token;
}

function getAuthenticatedSession(req: express.Request): ActiveSession | null {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return null;
  }
  const session = sessionsByToken.get(token);
  if (!session) {
    return null;
  }
  if (Date.now() > session.expiresAt) {
    sessionsByToken.delete(token);
    return null;
  }
  return session;
}

function isAdminConfigured(): boolean {
  return getEnvAdminPassword() !== null || claimedAdminCredential !== null;
}

function generateNextPatientId(): string {
  while (true) {
    const candidate = `PAT-${String(nextPatientSeq).padStart(4, '0')}`;
    nextPatientSeq += 1;
    if (!patientStore.some((p) => p.patient_id.toUpperCase() === candidate.toUpperCase())) {
      return candidate;
    }
  }
}

function parseFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  // ---------------------------------------------------------------------------
  // AUTHENTICATION ENDPOINTS (ADMIN ONLY)
  // ---------------------------------------------------------------------------
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      configured: isAdminConfigured(),
      username:
        getEnvAdminPassword() !== null
          ? getEnvAdminUsername()
          : claimedAdminCredential?.username ?? getEnvAdminUsername(),
    });
  });

  app.post('/api/auth/setup-admin', (req, res) => {
    if (isAdminConfigured()) {
      res.status(403).json({ error: 'Admin password is already configured. Please use Admin Login.' });
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawUsername.length < 2 || rawUsername.length > 64) {
      res.status(400).json({ error: 'Username must be between 2 and 64 characters.' });
      return;
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(rawPassword, salt);

    claimedAdminCredential = {
      username: rawUsername,
      salt,
      passwordHash,
    };

    const token = createSession(rawUsername);
    res.status(201).json({
      token,
      user: {
        username: rawUsername,
        role: 'admin',
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (
      rawUsername.length === 0 ||
      rawUsername.length > 64 ||
      rawPassword.length === 0 ||
      rawPassword.length > 128
    ) {
      res.status(400).json({ error: 'Please enter both username and password.' });
      return;
    }

    const envPassword = getEnvAdminPassword();
    if (envPassword !== null) {
      const expectedUsername = getEnvAdminUsername();
      const usernameMatches = timingSafeTextEqual(rawUsername, expectedUsername);
      const passwordMatches = timingSafeTextEqual(rawPassword, envPassword);

      if (!usernameMatches || !passwordMatches) {
        res.status(401).json({ error: 'Invalid admin username or password.' });
        return;
      }

      const token = createSession(expectedUsername);
      res.json({
        token,
        user: {
          username: expectedUsername,
          role: 'admin',
        },
      });
      return;
    }

    if (!claimedAdminCredential) {
      res.status(403).json({ error: 'Admin password has not been configured yet.' });
      return;
    }

    const usernameMatches = timingSafeTextEqual(rawUsername, claimedAdminCredential.username);
    const passwordMatches = verifyScryptPassword(
      rawPassword,
      claimedAdminCredential.salt,
      claimedAdminCredential.passwordHash
    );

    if (!usernameMatches || !passwordMatches) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    const token = createSession(claimedAdminCredential.username);
    res.json({
      token,
      user: {
        username: claimedAdminCredential.username,
        role: 'admin',
      },
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({
      user: {
        username: session.username,
        role: session.role,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    if (token) {
      sessionsByToken.delete(token);
    }
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // PATIENT DATA ENDPOINTS (AUTHENTICATED ADMIN ACCESS ONLY)
  // ---------------------------------------------------------------------------
  app.get('/api/patients', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session || session.role !== 'admin') {
      res.status(401).json({ error: 'Administrator login required to access patient records.' });
      return;
    }
    res.json({ patients: patientStore });
  });

  app.post('/api/patients', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session || session.role !== 'admin') {
      res.status(401).json({ error: 'Administrator login required to add patient records.' });
      return;
    }

    const body = req.body ?? {};
    const rawId = typeof body.patient_id === 'string' ? body.patient_id.trim().toUpperCase() : '';
    const patient_id = rawId ? rawId : generateNextPatientId();

    if (!PATIENT_ID_REGEX.test(patient_id)) {
      res.status(400).json({
        error: 'Patient ID must be 3–24 characters using letters, numbers, hyphens, or underscores.',
      });
      return;
    }
    if (patientStore.some((p) => p.patient_id.toUpperCase() === patient_id)) {
      res.status(409).json({ error: `Patient ID "${patient_id}" already exists.` });
      return;
    }

    const age = parseFiniteNumber(body.age);
    const height_cm = parseFiniteNumber(body.height_cm);
    const weight_kg = parseFiniteNumber(body.weight_kg);
    const bp_sys = parseFiniteNumber(body.blood_pressure_systolic);
    const bp_dia = parseFiniteNumber(body.blood_pressure_diastolic);
    const heart_rate = parseFiniteNumber(body.heart_rate);
    const temperature = parseFiniteNumber(body.temperature);
    const glucose_level = parseFiniteNumber(body.glucose_level);
    const cholesterol = parseFiniteNumber(body.cholesterol);

    if (age === null || !Number.isInteger(age) || age < 0 || age > 120) {
      res.status(400).json({ error: 'Age must be a whole number between 0 and 120.' });
      return;
    }
    if (height_cm === null || height_cm < 50 || height_cm > 250) {
      res.status(400).json({ error: 'Height must be between 50 and 250 cm.' });
      return;
    }
    if (weight_kg === null || weight_kg < 10 || weight_kg > 300) {
      res.status(400).json({ error: 'Weight must be between 10 and 300 kg.' });
      return;
    }
    if (bp_sys === null || bp_sys < 70 || bp_sys > 250 || bp_dia === null || bp_dia < 40 || bp_dia > 150) {
      res.status(400).json({ error: 'Blood pressure values must be within realistic clinical bounds.' });
      return;
    }
    if (bp_sys <= bp_dia) {
      res.status(400).json({ error: 'Systolic blood pressure must be higher than diastolic pressure.' });
      return;
    }
    if (heart_rate === null || heart_rate < 30 || heart_rate > 220) {
      res.status(400).json({ error: 'Heart rate must be between 30 and 220 bpm.' });
      return;
    }
    if (temperature === null || temperature < 34 || temperature > 42) {
      res.status(400).json({ error: 'Body temperature must be between 34.0 and 42.0 °C.' });
      return;
    }
    if (glucose_level === null || glucose_level < 40 || glucose_level > 600) {
      res.status(400).json({ error: 'Glucose level must be between 40 and 600 mg/dL.' });
      return;
    }
    if (cholesterol === null || cholesterol < 80 || cholesterol > 500) {
      res.status(400).json({ error: 'Cholesterol must be between 80 and 500 mg/dL.' });
      return;
    }

    const gender = body.gender as Gender;
    const blood_group = body.blood_group as BloodGroup;
    const smoking_status = body.smoking_status as SmokingStatus;
    const diabetes = body.diabetes as YesNo;
    const hypertension = body.hypertension as YesNo;
    const admission_type = typeof body.admission_type === 'string' ? body.admission_type.trim() : '';
    const insurance_type = typeof body.insurance_type === 'string' ? body.insurance_type.trim() : '';

    if (!VALID_GENDERS.has(gender)) {
      res.status(400).json({ error: 'Please select a valid gender.' });
      return;
    }
    if (!VALID_BLOOD_GROUPS.has(blood_group)) {
      res.status(400).json({ error: 'Please select a valid blood group.' });
      return;
    }
    if (!VALID_SMOKING.has(smoking_status)) {
      res.status(400).json({ error: 'Please select a valid smoking status.' });
      return;
    }
    if (!VALID_YES_NO.has(diabetes) || !VALID_YES_NO.has(hypertension)) {
      res.status(400).json({ error: 'Diabetes and hypertension must be Yes or No.' });
      return;
    }
    if (!VALID_ADMISSION_TYPES.has(admission_type)) {
      res.status(400).json({ error: 'Please select a valid admission type.' });
      return;
    }
    if (!VALID_INSURANCE_TYPES.has(insurance_type)) {
      res.status(400).json({ error: 'Please select a valid insurance type.' });
      return;
    }

    const medical_condition =
      typeof body.medical_condition === 'string' ? body.medical_condition.trim() : '';
    const medication = typeof body.medication === 'string' ? body.medication.trim() : '';
    const hospital = typeof body.hospital === 'string' ? body.hospital.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const admission_date =
      typeof body.admission_date === 'string' ? body.admission_date.trim() : '';
    const discharge_date =
      typeof body.discharge_date === 'string' ? body.discharge_date.trim() : '';

    if (medical_condition.length < 2 || medical_condition.length > 80) {
      res.status(400).json({ error: 'Medical condition must be between 2 and 80 characters.' });
      return;
    }
    if (medication.length < 2 || medication.length > 80) {
      res.status(400).json({ error: 'Medication must be between 2 and 80 characters.' });
      return;
    }
    if (hospital.length < 2 || hospital.length > 100) {
      res.status(400).json({ error: 'Hospital name must be between 2 and 100 characters.' });
      return;
    }
    if (city.length < 2 || city.length > 60) {
      res.status(400).json({ error: 'City must be between 2 and 60 characters.' });
      return;
    }
    if (!DATE_REGEX.test(admission_date) || !DATE_REGEX.test(discharge_date)) {
      res.status(400).json({ error: 'Admission and discharge dates must use YYYY-MM-DD format.' });
      return;
    }

    const admissionMs = Date.parse(`${admission_date}T00:00:00Z`);
    const dischargeMs = Date.parse(`${discharge_date}T00:00:00Z`);
    if (Number.isNaN(admissionMs) || Number.isNaN(dischargeMs) || dischargeMs < admissionMs) {
      res.status(400).json({ error: 'Discharge date cannot be earlier than admission date.' });
      return;
    }

    const length_of_stay = Math.round((dischargeMs - admissionMs) / (1000 * 60 * 60 * 24));
    const heightM = height_cm / 100;
    const bmi = Math.round((weight_kg / (heightM * heightM)) * 10) / 10;

    if (bmi < 10 || bmi > 70) {
      res.status(400).json({ error: 'Calculated BMI is outside realistic human bounds (10–70).' });
      return;
    }

    const roundedSys = Math.round(bp_sys);
    const roundedDia = Math.round(bp_dia);

    const newRecord: PatientRecord = {
      patient_id,
      age,
      gender,
      blood_group,
      height_cm: Math.round(height_cm * 10) / 10,
      weight_kg: Math.round(weight_kg * 10) / 10,
      bmi,
      blood_pressure_systolic: roundedSys,
      blood_pressure_diastolic: roundedDia,
      heart_rate: Math.round(heart_rate),
      temperature: Math.round(temperature * 10) / 10,
      glucose_level: Math.round(glucose_level * 10) / 10,
      cholesterol: Math.round(cholesterol * 10) / 10,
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
      bp_category: getBpCategory(roundedSys, roundedDia),
      admission_month: admission_date.slice(0, 7),
    };

    patientStore = [newRecord, ...patientStore];
    res.status(201).json({ patient: newRecord });
  });

  app.delete('/api/patients/:patientId', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session || session.role !== 'admin') {
      res.status(401).json({ error: 'Administrator login required to delete patient records.' });
      return;
    }

    const targetId = typeof req.params.patientId === 'string' ? req.params.patientId.trim().toUpperCase() : '';
    if (!PATIENT_ID_REGEX.test(targetId)) {
      res.status(400).json({ error: 'Invalid Patient ID format.' });
      return;
    }

    const index = patientStore.findIndex((p) => p.patient_id.toUpperCase() === targetId);
    if (index === -1) {
      res.status(404).json({ error: `Patient record "${targetId}" was not found.` });
      return;
    }

    const [removed] = patientStore.splice(index, 1);
    res.json({
      deletedId: removed.patient_id,
      remainingCount: patientStore.length,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Medical Data Analytics server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
