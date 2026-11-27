export type Gender = 'Male' | 'Female' | 'Other';
export type BloodGroup = 'O+' | 'A+' | 'B+' | 'AB+' | 'O-' | 'A-' | 'B-' | 'AB-';
export type SmokingStatus = 'Never' | 'Former' | 'Current';
export type YesNo = 'Yes' | 'No';
export type AgeGroup = '0-18' | '19-30' | '31-45' | '46-60' | '61+';
export type BmiCategory = 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
export type BpCategory = 'Normal' | 'Elevated' | 'High';

export interface PatientRecord {
  patient_id: string;
  age: number;
  gender: Gender;
  blood_group: BloodGroup;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  blood_pressure_systolic: number;
  blood_pressure_diastolic: number;
  heart_rate: number;
  temperature: number;
  glucose_level: number;
  cholesterol: number;
  smoking_status: SmokingStatus;
  diabetes: YesNo;
  hypertension: YesNo;
  medical_condition: string;
  medication: string;
  admission_type: string;
  hospital: string;
  city: string;
  admission_date: string;
  discharge_date: string;
  length_of_stay: number;
  insurance_type: string;
  // Derived PySpark-equivalent fields
  age_group: AgeGroup;
  bmi_category: BmiCategory;
  bp_category: BpCategory;
  admission_month: string;
}

export interface FilterState {
  gender: string;
  ageGroup: string;
  bloodGroup: string;
  medicalCondition: string;
  diabetes: string;
  smokingStatus: string;
  city: string;
  startDate: string;
  endDate: string;
}

export type ActiveTab = 'overview' | 'risks' | 'records' | 'manage' | 'login';

export interface AuthUser {
  username: string;
  role: 'admin';
}

