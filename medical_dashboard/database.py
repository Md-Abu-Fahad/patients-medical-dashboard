"""
database.py
-----------
Simple, beginner-friendly database layer for connecting Python to a
SQLite-compatible Turso database using the official `libsql` driver.

Security Note:
- Credentials are loaded ONLY from environment variables (.env file).
- Never hard-code the Turso auth token in source code or print it in logs.
"""

import os
import pandas as pd
import libsql
from dotenv import load_dotenv

# Load environment variables from the .env file in the project folder
load_dotenv()

DATABASE_ERROR_MESSAGE = (
    "Database connection failed. Please check the Turso URL and authentication token."
)


def get_connection():
    """
    Connect to the Turso SQLite-compatible database using environment variables.

    Returns:
        libsql.Connection: An active database connection.

    Raises:
        RuntimeError: If credentials are missing or connection fails.
    """
    turso_url = os.getenv("TURSO_DATABASE_URL")
    turso_token = os.getenv("TURSO_AUTH_TOKEN")

    # Check that both variables exist (without printing the token)
    if not turso_url or not turso_token:
        raise RuntimeError(DATABASE_ERROR_MESSAGE)

    try:
        # Connect directly to the remote Turso SQLite database
        conn = libsql.connect(turso_url, auth_token=turso_token)
        return conn
    except Exception as exc:
        raise RuntimeError(DATABASE_ERROR_MESSAGE) from exc


def close_connection(conn):
    """
    Safely close a database connection if it is open.
    """
    if conn is not None:
        try:
            conn.close()
        except Exception:
            pass


def create_patients_table(conn):
    """
    Create the `patients` table in Turso if it does not already exist.
    All 25 synthetic patient attributes are stored with SQLite-compatible types.
    """
    create_table_sql = """
    CREATE TABLE IF NOT EXISTS patients (
        patient_id TEXT PRIMARY KEY,
        age INTEGER NOT NULL,
        gender TEXT NOT NULL,
        blood_group TEXT NOT NULL,
        height_cm REAL NOT NULL,
        weight_kg REAL NOT NULL,
        bmi REAL NOT NULL,
        blood_pressure_systolic INTEGER NOT NULL,
        blood_pressure_diastolic INTEGER NOT NULL,
        heart_rate INTEGER NOT NULL,
        temperature REAL NOT NULL,
        glucose_level REAL NOT NULL,
        cholesterol REAL NOT NULL,
        smoking_status TEXT NOT NULL,
        diabetes TEXT NOT NULL,
        hypertension TEXT NOT NULL,
        medical_condition TEXT NOT NULL,
        medication TEXT NOT NULL,
        admission_type TEXT NOT NULL,
        hospital TEXT NOT NULL,
        city TEXT NOT NULL,
        admission_date TEXT NOT NULL,
        discharge_date TEXT NOT NULL,
        length_of_stay INTEGER NOT NULL,
        insurance_type TEXT NOT NULL
    );
    """
    cursor = conn.cursor()
    cursor.execute(create_table_sql)
    conn.commit()


def insert_patients(conn, df):
    """
    Insert patient records from a Pandas DataFrame into the Turso `patients` table.
    Uses parameterized SQL placeholders (?) to stay safe and clean.
    Uses INSERT OR REPLACE so re-running generate_data.py safely updates rows.
    """
    insert_sql = """
    INSERT OR REPLACE INTO patients (
        patient_id, age, gender, blood_group, height_cm, weight_kg, bmi,
        blood_pressure_systolic, blood_pressure_diastolic, heart_rate,
        temperature, glucose_level, cholesterol, smoking_status, diabetes,
        hypertension, medical_condition, medication, admission_type,
        hospital, city, admission_date, discharge_date, length_of_stay,
        insurance_type
    ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    );
    """

    columns = [
        "patient_id",
        "age",
        "gender",
        "blood_group",
        "height_cm",
        "weight_kg",
        "bmi",
        "blood_pressure_systolic",
        "blood_pressure_diastolic",
        "heart_rate",
        "temperature",
        "glucose_level",
        "cholesterol",
        "smoking_status",
        "diabetes",
        "hypertension",
        "medical_condition",
        "medication",
        "admission_type",
        "hospital",
        "city",
        "admission_date",
        "discharge_date",
        "length_of_stay",
        "insurance_type",
    ]

    # Convert DataFrame rows into standard Python tuples
    rows = [
        tuple(
            row[col].item() if hasattr(row[col], "item") else row[col]
            for col in columns
        )
        for _, row in df.iterrows()
    ]

    cursor = conn.cursor()
    # Insert in small batches for reliable cloud database performance
    batch_size = 100
    for start in range(0, len(rows), batch_size):
        batch = rows[start : start + batch_size]
        cursor.executemany(insert_sql, batch)
        conn.commit()


def read_patients():
    """
    Read all patient records from the Turso database and return them as a Pandas DataFrame.
    Always closes the database connection safely.
    """
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM patients ORDER BY patient_id;")
        rows = cursor.fetchall()
        column_names = [desc[0] for desc in cursor.description]
        return pd.DataFrame(rows, columns=column_names)
    except RuntimeError:
        raise
    except Exception as exc:
        raise RuntimeError(DATABASE_ERROR_MESSAGE) from exc
    finally:
        close_connection(conn)
