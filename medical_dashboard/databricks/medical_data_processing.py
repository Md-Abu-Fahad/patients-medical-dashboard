# Databricks notebook source
# MAGIC %md
# MAGIC # Medical Data Processing Notebook (PySpark on Databricks)
# MAGIC
# MAGIC This notebook demonstrates how raw synthetic patient records are cleaned,
# MAGIC standardized, categorized, and aggregated using **PySpark** in **Databricks**.
# MAGIC
# MAGIC **Note:** This is a healthcare data analytics workflow (not a disease diagnosis system).

# COMMAND ----------

# Step 1: Create or access the Spark session
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("MedicalDataProcessing").getOrCreate()
print("Spark session ready:", spark.version)

# COMMAND ----------

# Step 2: Load patient data from uploaded CSV in Databricks FileStore or Volume
# Update this path if you uploaded patients.csv into a Unity Catalog Volume
DATA_PATH = "/FileStore/tables/patients.csv"

raw_df = spark.read.csv(DATA_PATH, header=True, inferSchema=True)
print(f"Total raw rows loaded: {raw_df.count()}")

# COMMAND ----------

# Step 3: Display the first 10 rows of the DataFrame
display(raw_df.limit(10))

# COMMAND ----------

# Step 4: Check the schema (column names and data types)
raw_df.printSchema()

# COMMAND ----------

# Step 5 & 6: Clean data and remove duplicate patient records
clean_df = raw_df.dropDuplicates(["patient_id"])
print(f"Rows after removing duplicates: {clean_df.count()}")

# COMMAND ----------

# Step 7: Handle null / missing values safely
clean_df = clean_df.dropna(subset=["patient_id", "age", "height_cm", "weight_kg"])
clean_df = clean_df.fillna(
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

# Standardize gender, blood group, and date columns
clean_df = (
    clean_df.withColumn(
        "gender",
        F.when(F.lower(F.trim(F.col("gender"))).isin("m", "male"), "Male")
        .when(F.lower(F.trim(F.col("gender"))).isin("f", "female"), "Female")
        .otherwise("Other"),
    )
    .withColumn("blood_group", F.upper(F.trim(F.col("blood_group"))))
    .withColumn("admission_date", F.to_date(F.col("admission_date"), "yyyy-MM-dd"))
    .withColumn("discharge_date", F.to_date(F.col("discharge_date"), "yyyy-MM-dd"))
)

# COMMAND ----------

# Step 8: Create calculated columns (verify/recalculate BMI and admission month)
height_m = F.col("height_cm") / F.lit(100.0)
clean_df = clean_df.withColumn(
    "bmi",
    F.when(
        F.col("bmi").isNull() | (F.col("bmi") <= 0),
        F.round(F.col("weight_kg") / (height_m * height_m), 1),
    ).otherwise(F.round(F.col("bmi"), 1)),
).withColumn("admission_month", F.date_format(F.col("admission_date"), "yyyy-MM"))

# COMMAND ----------

# Step 9: Create age groups (0-18, 19-30, 31-45, 46-60, 61+)
clean_df = clean_df.withColumn(
    "age_group",
    F.when(F.col("age") <= 18, "0-18")
    .when((F.col("age") >= 19) & (F.col("age") <= 30), "19-30")
    .when((F.col("age") >= 31) & (F.col("age") <= 45), "31-45")
    .when((F.col("age") >= 46) & (F.col("age") <= 60), "46-60")
    .otherwise("61+"),
)

# COMMAND ----------

# Step 10: Create BMI categories and Blood Pressure categories
clean_df = clean_df.withColumn(
    "bmi_category",
    F.when(F.col("bmi") < 18.5, "Underweight")
    .when((F.col("bmi") >= 18.5) & (F.col("bmi") < 25.0), "Normal")
    .when((F.col("bmi") >= 25.0) & (F.col("bmi") < 30.0), "Overweight")
    .otherwise("Obese"),
).withColumn(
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

display(clean_df.select("patient_id", "age", "age_group", "bmi", "bmi_category", "bp_category").limit(10))

# COMMAND ----------

# Step 11: Perform groupBy aggregations to calculate medical statistics

# Calculate disease / medical condition statistics
disease_distribution = (
    clean_df.groupBy("medical_condition")
    .agg(F.count("*").alias("patient_count"))
    .orderBy(F.desc("patient_count"))
)
display(disease_distribution)

# Calculate age group distribution
age_distribution = clean_df.groupBy("age_group").agg(F.count("*").alias("patient_count"))
display(age_distribution)

# Calculate gender distribution
gender_distribution = clean_df.groupBy("gender").agg(F.count("*").alias("patient_count"))

# Calculate blood group distribution
blood_group_distribution = clean_df.groupBy("blood_group").agg(F.count("*").alias("patient_count"))

# Calculate BMI category distribution
bmi_distribution = clean_df.groupBy("bmi_category").agg(F.count("*").alias("patient_count"))

# Calculate blood pressure distribution
blood_pressure_distribution = clean_df.groupBy("bp_category").agg(F.count("*").alias("patient_count"))

# Calculate diabetes and smoking summaries
diabetes_summary = clean_df.groupBy("diabetes").agg(F.count("*").alias("patient_count"))
smoking_summary = clean_df.groupBy("smoking_status").agg(F.count("*").alias("patient_count"))

# Calculate city distribution and monthly admission summary
city_distribution = (
    clean_df.groupBy("city")
    .agg(F.count("*").alias("patient_count"))
    .orderBy(F.desc("patient_count"))
)
monthly_admission_summary = (
    clean_df.groupBy("admission_month")
    .agg(F.count("*").alias("admission_count"))
    .orderBy("admission_month")
)

# Calculate overall KPI summary
patient_summary = clean_df.agg(
    F.count("patient_id").alias("total_patients"),
    F.round(F.avg("age"), 1).alias("average_age"),
    F.round(F.avg("bmi"), 1).alias("average_bmi"),
    F.round(F.avg("heart_rate"), 1).alias("average_heart_rate"),
    F.sum(F.when(F.col("diabetes") == "Yes", 1).otherwise(0)).alias("diabetes_patients"),
    F.sum(F.when(F.col("hypertension") == "Yes", 1).otherwise(0)).alias("hypertension_patients"),
)
display(patient_summary)

# COMMAND ----------

# Step 12: Save processed analytical datasets in Parquet format
OUTPUT_BASE = "/FileStore/medical_dashboard/processed"

clean_df.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/cleaned_patients")
patient_summary.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/patient_summary")
age_distribution.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/age_distribution")
gender_distribution.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/gender_distribution")
disease_distribution.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/disease_distribution")
blood_group_distribution.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/blood_group_distribution")
bmi_distribution.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/bmi_distribution")
blood_pressure_distribution.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/blood_pressure_distribution")
diabetes_summary.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/diabetes_summary")
smoking_summary.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/smoking_summary")
city_distribution.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/city_distribution")
monthly_admission_summary.write.mode("overwrite").parquet(f"{OUTPUT_BASE}/monthly_admission_summary")

print("All processed analytical tables saved successfully to:", OUTPUT_BASE)
