"""
generate_data.py
----------------
Generates 1,000 realistic synthetic patient records (NO real personal data),
validates medical bounds, saves a backup CSV to data/patients.csv, and
inserts the records into the Turso SQLite database.
"""

import os
import random
from datetime import date, timedelta
import numpy as np
import pandas as pd

from database import (
    close_connection,
    create_patients_table,
    get_connection,
    insert_patients,
)

# Fixed seeds ensure reproducible results for college demonstrations
random.seed(42)
np.random.seed(42)

TOTAL_PATIENTS = 1000

GENDERS = ["Male", "Female", "Other"]
GENDER_WEIGHTS = [0.49, 0.49, 0.02]

BLOOD_GROUPS = ["O+", "A+", "B+", "AB+", "O-", "A-", "B-", "AB-"]
BLOOD_GROUP_WEIGHTS = [0.34, 0.27, 0.21, 0.07, 0.04, 0.03, 0.03, 0.01]

CITIES = [
    "Mumbai",
    "Delhi",
    "Bengaluru",
    "Hyderabad",
    "Chennai",
    "Pune",
    "Kolkata",
    "Ahmedabad",
]

HOSPITALS_BY_CITY = {
    "Mumbai": ["City Care Hospital", "Westside Medical Center", "Harbor Health Clinic"],
    "Delhi": ["Capital General Hospital", "Metro Lifeline Institute", "Northstar Clinic"],
    "Bengaluru": ["Garden City Medical", "TechPark Health Center", "Southview Hospital"],
    "Hyderabad": ["Deccan Care Hospital", "Pearl Valley Medical", "Central Health Hub"],
    "Chennai": ["Marina Medical Center", "Coastal General Hospital", "Sunrise Clinic"],
    "Pune": ["Sahyadri Care Clinic", "Western Heights Hospital", "Civic Medical Hub"],
    "Kolkata": ["Eastern General Hospital", "Riverfront Medical", "Heritage Care Center"],
    "Ahmedabad": ["Sabarmati Health Center", "Westgate Medical", "Prime Care Hospital"],
}

ADMISSION_TYPES = ["Outpatient", "Elective", "Urgent", "Emergency"]
ADMISSION_WEIGHTS = [0.42, 0.25, 0.20, 0.13]

INSURANCE_TYPES = ["Private", "Employer", "Government", "Self-Pay"]
INSURANCE_WEIGHTS = [0.36, 0.28, 0.22, 0.14]

CONDITION_TO_MEDICATION = {
    "Hypertension": "Amlodipine",
    "Type 2 Diabetes": "Metformin",
    "Asthma": "Albuterol Inhaler",
    "Arthritis": "Naproxen",
    "Migraine": "Sumatriptan",
    "Thyroid Disorder": "Levothyroxine",
    "Coronary Artery Disease": "Atorvastatin",
    "Routine Checkup": "Multivitamin",
}


def generate_patient_records(num_records=TOTAL_PATIENTS):
    """
    Create a Pandas DataFrame of realistic synthetic medical records.
    """
    records = []
    start_date = date(2025, 1, 1)

    for idx in range(1, num_records + 1):
        patient_id = f"PAT-{idx:04d}"

        # Realistic age distribution skewed toward adults (5 to 85 years)
        age = int(np.clip(np.random.normal(loc=43, scale=18), 5, 85))
        gender = random.choices(GENDERS, weights=GENDER_WEIGHTS, k=1)[0]
        blood_group = random.choices(BLOOD_GROUPS, weights=BLOOD_GROUP_WEIGHTS, k=1)[0]

        # Realistic height (cm) based on age and gender
        if age < 13:
            height_cm = round(float(np.clip(np.random.normal(110 + age * 4.2, 6), 100, 165)), 1)
        elif age < 18:
            base_h = 165 if gender == "Male" else 158
            height_cm = round(float(np.clip(np.random.normal(base_h, 7), 145, 185)), 1)
        else:
            if gender == "Male":
                height_cm = round(float(np.clip(np.random.normal(174, 7.5), 154, 198)), 1)
            elif gender == "Female":
                height_cm = round(float(np.clip(np.random.normal(161, 6.8), 144, 184)), 1)
            else:
                height_cm = round(float(np.clip(np.random.normal(167, 7.5), 148, 190)), 1)

        # Target realistic BMI and derive weight_kg, then compute exact BMI
        target_bmi = float(np.clip(np.random.normal(loc=25.6, scale=4.6), 16.0, 41.0))
        height_m = height_cm / 100.0
        weight_kg = round(target_bmi * (height_m * height_m), 1)
        bmi = round(weight_kg / (height_m * height_m), 1)

        # Smoking status (children/minors always Never)
        if age < 18:
            smoking_status = "Never"
        else:
            smoking_status = random.choices(
                ["Never", "Former", "Current"],
                weights=[0.58, 0.22, 0.20],
                k=1,
            )[0]

        # Risk factors correlated with age and BMI (statistical synthesis only)
        diabetes_prob = 0.04 + (0.16 if age >= 45 else 0.03) + (0.12 if bmi >= 30 else 0.0)
        has_diabetes = random.random() < diabetes_prob
        diabetes = "Yes" if has_diabetes else "No"

        hypertension_prob = (
            0.06
            + (0.22 if age >= 45 else 0.04)
            + (0.10 if bmi >= 28 else 0.0)
            + (0.08 if smoking_status == "Current" else 0.0)
        )
        has_hypertension = random.random() < hypertension_prob
        hypertension = "Yes" if has_hypertension else "No"

        # Blood pressure values (systolic is always strictly higher than diastolic)
        if has_hypertension:
            bp_sys = int(np.clip(np.random.normal(148, 12), 130, 185))
            bp_dia = int(np.clip(np.random.normal(93, 8), 80, 115))
        else:
            bp_sys = int(np.clip(np.random.normal(117, 10), 95, 138))
            bp_dia = int(np.clip(np.random.normal(75, 7), 60, 88))

        if bp_dia >= bp_sys - 15:
            bp_dia = bp_sys - 20

        # Heart rate (bpm) and body temperature (°C)
        heart_rate = int(np.clip(np.random.normal(75, 10), 54, 112))
        temperature = round(float(np.clip(np.random.normal(36.8, 0.35), 36.1, 38.6)), 1)

        # Fasting glucose (mg/dL) correlated with recorded diabetes
        if has_diabetes:
            glucose_level = round(float(np.clip(np.random.normal(168, 32), 120, 290)), 1)
        else:
            glucose_level = round(float(np.clip(np.random.normal(94, 11), 70, 124)), 1)

        # Total cholesterol (mg/dL)
        chol_base = 175 + (18 if age >= 45 else 0) + (15 if bmi >= 30 else 0)
        cholesterol = round(float(np.clip(np.random.normal(chol_base, 28), 125, 310)), 1)

        # Choose primary recorded medical condition consistently
        if has_hypertension and random.random() < 0.55:
            medical_condition = "Hypertension"
        elif has_diabetes and random.random() < 0.60:
            medical_condition = "Type 2 Diabetes"
        else:
            other_conditions = [
                "Routine Checkup",
                "Asthma",
                "Arthritis",
                "Migraine",
                "Thyroid Disorder",
                "Coronary Artery Disease",
            ]
            other_weights = [0.28, 0.18, 0.16, 0.15, 0.13, 0.10]
            medical_condition = random.choices(other_conditions, weights=other_weights, k=1)[0]

        medication = CONDITION_TO_MEDICATION[medical_condition]

        # Hospital, city, admission & discharge dates
        city = random.choice(CITIES)
        hospital = random.choice(HOSPITALS_BY_CITY[city])
        admission_type = random.choices(ADMISSION_TYPES, weights=ADMISSION_WEIGHTS, k=1)[0]
        insurance_type = random.choices(INSURANCE_TYPES, weights=INSURANCE_WEIGHTS, k=1)[0]

        day_offset = random.randint(0, 364)
        admission_dt = start_date + timedelta(days=day_offset)

        if admission_type == "Outpatient":
            length_of_stay = 0
        elif admission_type == "Emergency":
            length_of_stay = random.randint(2, 12)
        else:
            length_of_stay = random.randint(1, 7)

        discharge_dt = admission_dt + timedelta(days=length_of_stay)

        records.append(
            {
                "patient_id": patient_id,
                "age": age,
                "gender": gender,
                "blood_group": blood_group,
                "height_cm": height_cm,
                "weight_kg": weight_kg,
                "bmi": bmi,
                "blood_pressure_systolic": bp_sys,
                "blood_pressure_diastolic": bp_dia,
                "heart_rate": heart_rate,
                "temperature": temperature,
                "glucose_level": glucose_level,
                "cholesterol": cholesterol,
                "smoking_status": smoking_status,
                "diabetes": diabetes,
                "hypertension": hypertension,
                "medical_condition": medical_condition,
                "medication": medication,
                "admission_type": admission_type,
                "hospital": hospital,
                "city": city,
                "admission_date": admission_dt.isoformat(),
                "discharge_date": discharge_dt.isoformat(),
                "length_of_stay": length_of_stay,
                "insurance_type": insurance_type,
            }
        )

    return pd.DataFrame(records)


def validate_dataset(df):
    """
    Ensure generated medical records contain no missing IDs or impossible values.
    """
    assert df["patient_id"].is_unique, "Duplicate patient_id detected"
    assert (df["age"] >= 0).all() and (df["age"] <= 120).all(), "Invalid age detected"
    assert (df["bmi"] >= 12).all() and (df["bmi"] <= 60).all(), "Impossible BMI detected"
    assert (
        df["blood_pressure_systolic"] > df["blood_pressure_diastolic"]
    ).all(), "Systolic BP must be greater than Diastolic BP"
    assert (df["length_of_stay"] >= 0).all(), "Negative length of stay detected"


def main():
    # Step 1: Generate synthetic patient records
    df = generate_patient_records(TOTAL_PATIENTS)

    # Step 2: Validate generated data
    validate_dataset(df)
    print("Patient dataset generated successfully")

    # Step 3: Save backup CSV inside data/patients.csv
    os.makedirs("data", exist_ok=True)
    csv_path = os.path.join("data", "patients.csv")
    df.to_csv(csv_path, index=False)

    # Step 4: Insert records into Turso SQLite database
    conn = None
    try:
        conn = get_connection()
        create_patients_table(conn)
        insert_patients(conn, df)
        print("Records inserted successfully")
        print(f"Total patients: {len(df)}")
    except RuntimeError as err:
        print(str(err))
        print(f"Backup CSV was still saved locally to: {csv_path}")
    finally:
        close_connection(conn)


if __name__ == "__main__":
    main()
