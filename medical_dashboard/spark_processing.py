"""
spark_processing.py
-------------------
Beginner-friendly PySpark data processing pipeline for the Medical Data
Analytics Dashboard.

Steps performed:
1. Create a local SparkSession.
2. Load patient records (from Turso database or data/patients.csv).
3. Clean missing values and remove duplicate patient_id records.
4. Standardize gender and blood_group values.
5. Parse admission_date and discharge_date as DateType.
6. Calculate BMI where missing.
7. Derive age_group, bmi_category, and bp_category columns.
8. Compute and save 11 analytical tables + cleaned dataset as Parquet files
   in data/processed/.
"""

import os
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

from database import read_patients

RAW_CSV_PATH = os.path.join("data", "patients.csv")
PROCESSED_DIR = os.path.join("data", "processed")


def create_spark_session():
    """
    Initialize a simple local PySpark session.
    """
    return (
        SparkSession.builder.appName("MedicalDataAnalyticsProcessing")
        .master("local[*]")
        .config("spark.sql.session.timeZone", "UTC")
        .getOrCreate()
    )


def load_patient_dataframe(spark):
    """
    Try loading data from Turso SQLite first; if offline or unavailable,
    fall back to the local backup CSV at data/patients.csv.
    """
    try:
        pandas_df = read_patients()
        if not pandas_df.empty:
            print("Loaded patient records from Turso SQLite database.")
            return spark.createDataFrame(pandas_df)
    except RuntimeError as err:
        print(f"Note: {err}")
        print(f"Falling back to local CSV: {RAW_CSV_PATH}")

    if not os.path.exists(RAW_CSV_PATH):
        raise FileNotFoundError(
            f"Dataset not found at {RAW_CSV_PATH}. Run `python generate_data.py` first."
        )

    return spark.read.csv(RAW_CSV_PATH, header=True, inferSchema=True)


def clean_and_transform(df):
    """
    Clean raw patient records and add analytical categories.
    """
    # 1. Remove duplicate patients by patient_id
    df = df.dropDuplicates(["patient_id"])

    # 2. Drop rows missing critical identifiers
    df = df.dropna(subset=["patient_id", "age", "height_cm", "weight_kg"])

    # 3. Fill optional missing text fields with sensible defaults
    df = df.fillna(
        {
            "gender": "Other",
            "blood_group": "Unknown",
            "smoking_status": "Never",
            "diabetes": "No",
            "hypertension": "No",
            "medical_condition": "Routine Checkup",
            "city": "Unknown",
        }
    )

    # 4. Standardize gender values (trim whitespace and normalize casing)
    df = df.withColumn(
        "gender",
        F.when(F.lower(F.trim(F.col("gender"))).isin("m", "male"), "Male")
        .when(F.lower(F.trim(F.col("gender"))).isin("f", "female"), "Female")
        .otherwise("Other"),
    )

    # 5. Standardize blood group values (uppercase & trimmed)
    df = df.withColumn("blood_group", F.upper(F.trim(F.col("blood_group"))))

    # 6. Convert admission_date and discharge_date to proper DateType
    df = df.withColumn("admission_date", F.to_date(F.col("admission_date"), "yyyy-MM-dd"))
    df = df.withColumn("discharge_date", F.to_date(F.col("discharge_date"), "yyyy-MM-dd"))

    # 7. Calculate BMI if missing or zero: weight_kg / (height_m * height_m)
    height_m = F.col("height_cm") / F.lit(100.0)
    calculated_bmi = F.round(F.col("weight_kg") / (height_m * height_m), 1)
    df = df.withColumn(
        "bmi",
        F.when(F.col("bmi").isNull() | (F.col("bmi") <= 0), calculated_bmi).otherwise(
            F.round(F.col("bmi"), 1)
        ),
    )

    # 8. Create age_group categories
    df = df.withColumn(
        "age_group",
        F.when(F.col("age") <= 18, "0-18")
        .when((F.col("age") >= 19) & (F.col("age") <= 30), "19-30")
        .when((F.col("age") >= 31) & (F.col("age") <= 45), "31-45")
        .when((F.col("age") >= 46) & (F.col("age") <= 60), "46-60")
        .otherwise("61+"),
    )

    # 9. Create bmi_category
    df = df.withColumn(
        "bmi_category",
        F.when(F.col("bmi") < 18.5, "Underweight")
        .when((F.col("bmi") >= 18.5) & (F.col("bmi") < 25.0), "Normal")
        .when((F.col("bmi") >= 25.0) & (F.col("bmi") < 30.0), "Overweight")
        .otherwise("Obese"),
    )

    # 10. Create blood pressure category (bp_category)
    df = df.withColumn(
        "bp_category",
        F.when(
            (F.col("blood_pressure_systolic") >= 140)
            | (F.col("blood_pressure_diastolic") >= 90),
            "High",
        )
        .when(
            (F.col("blood_pressure_systolic") >= 120)
            | (F.col("blood_pressure_diastolic") >= 80),
            "Elevated",
        )
        .otherwise("Normal"),
    )

    # 11. Add admission_month for monthly trend analysis
    df = df.withColumn("admission_month", F.date_format(F.col("admission_date"), "yyyy-MM"))

    return df


def save_analytical_tables(df):
    """
    Compute all 11 analytical aggregation tables and save them as Parquet.
    """
    os.makedirs(PROCESSED_DIR, exist_ok=True)

    # Save cleaned full patient table for interactive dashboard filtering
    df.write.mode("overwrite").parquet(os.path.join(PROCESSED_DIR, "cleaned_patients"))

    # 1. Overall patient summary KPIs
    patient_summary = df.agg(
        F.count("patient_id").alias("total_patients"),
        F.round(F.avg("age"), 1).alias("average_age"),
        F.round(F.avg("bmi"), 1).alias("average_bmi"),
        F.round(F.avg("heart_rate"), 1).alias("average_heart_rate"),
        F.sum(F.when(F.col("diabetes") == "Yes", 1).otherwise(0)).alias("diabetes_patients"),
        F.sum(F.when(F.col("hypertension") == "Yes", 1).otherwise(0)).alias(
            "hypertension_patients"
        ),
    )

    # 2. Age group distribution
    age_distribution = df.groupBy("age_group").agg(F.count("*").alias("patient_count"))

    # 3. Gender distribution
    gender_distribution = df.groupBy("gender").agg(F.count("*").alias("patient_count"))

    # 4. Medical condition distribution
    disease_distribution = (
        df.groupBy("medical_condition")
        .agg(F.count("*").alias("patient_count"))
        .orderBy(F.desc("patient_count"))
    )

    # 5. Blood group distribution
    blood_group_distribution = df.groupBy("blood_group").agg(
        F.count("*").alias("patient_count")
    )

    # 6. BMI category distribution
    bmi_distribution = df.groupBy("bmi_category").agg(F.count("*").alias("patient_count"))

    # 7. Blood pressure category distribution
    blood_pressure_distribution = df.groupBy("bp_category").agg(
        F.count("*").alias("patient_count")
    )

    # 8. Diabetes summary
    diabetes_summary = df.groupBy("diabetes").agg(F.count("*").alias("patient_count"))

    # 9. Smoking summary
    smoking_summary = df.groupBy("smoking_status").agg(F.count("*").alias("patient_count"))

    # 10. City distribution
    city_distribution = (
        df.groupBy("city")
        .agg(F.count("*").alias("patient_count"))
        .orderBy(F.desc("patient_count"))
    )

    # 11. Monthly admission summary
    monthly_admission_summary = (
        df.groupBy("admission_month")
        .agg(F.count("*").alias("admission_count"))
        .orderBy("admission_month")
    )

    tables = {
        "patient_summary": patient_summary,
        "age_distribution": age_distribution,
        "gender_distribution": gender_distribution,
        "disease_distribution": disease_distribution,
        "blood_group_distribution": blood_group_distribution,
        "bmi_distribution": bmi_distribution,
        "blood_pressure_distribution": blood_pressure_distribution,
        "diabetes_summary": diabetes_summary,
        "smoking_summary": smoking_summary,
        "city_distribution": city_distribution,
        "monthly_admission_summary": monthly_admission_summary,
    }

    for table_name, table_df in tables.items():
        output_path = os.path.join(PROCESSED_DIR, table_name)
        table_df.write.mode("overwrite").parquet(output_path)
        print(f"Saved Parquet table: {output_path}")


def main():
    spark = create_spark_session()
    try:
        raw_df = load_patient_dataframe(spark)
        cleaned_df = clean_and_transform(raw_df)

        print("Cleaned Patient Schema:")
        cleaned_df.printSchema()

        save_analytical_tables(cleaned_df)
        print("PySpark processing completed successfully.")
    finally:
        spark.stop()


if __name__ == "__main__":
    main()
