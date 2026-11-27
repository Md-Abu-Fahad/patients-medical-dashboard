"""
app.py
------
Medical Data Analytics Dashboard built with Streamlit, Pandas, and Plotly.

Important:
This application is a descriptive healthcare analytics and visualization
dashboard. It does NOT diagnose diseases or provide medical advice.
"""

import os
import pandas as pd
import plotly.express as px
import streamlit as st

from database import DATABASE_ERROR_MESSAGE, read_patients

# Page configuration
st.set_page_config(
    page_title="Medical Data Analytics Dashboard",
    page_icon="🏥",
    layout="wide",
)

PROCESSED_PARQUET_PATH = os.path.join("data", "processed", "cleaned_patients")
RAW_CSV_PATH = os.path.join("data", "patients.csv")

# Clean medical color palette
TEAL_PRIMARY = "#0D9488"
BLUE_SECONDARY = "#2563EB"
EMERALD_NORMAL = "#059669"
AMBER_ELEVATED = "#D97706"
CRIMSON_HIGH = "#DC2626"
SLATE_MUTED = "#64748B"


def add_derived_columns(df):
    """
    Ensure derived analytical columns exist even when loading directly
    from Turso SQLite or the backup CSV.
    """
    df = df.copy()
    df["admission_date"] = pd.to_datetime(df["admission_date"], errors="coerce")

    if "age_group" not in df.columns:
        df["age_group"] = pd.cut(
            df["age"],
            bins=[-1, 18, 30, 45, 60, 150],
            labels=["0-18", "19-30", "31-45", "46-60", "61+"],
        ).astype(str)

    if "bmi_category" not in df.columns:
        df["bmi_category"] = pd.cut(
            df["bmi"],
            bins=[0, 18.49, 24.99, 29.99, 100],
            labels=["Underweight", "Normal", "Overweight", "Obese"],
        ).astype(str)

    if "bp_category" not in df.columns:
        def classify_bp(row):
            if row["blood_pressure_systolic"] >= 140 or row["blood_pressure_diastolic"] >= 90:
                return "High"
            if row["blood_pressure_systolic"] >= 120 or row["blood_pressure_diastolic"] >= 80:
                return "Elevated"
            return "Normal"

        df["bp_category"] = df.apply(classify_bp, axis=1)

    df["admission_month"] = df["admission_date"].dt.strftime("%Y-%m")
    return df


@st.cache_data(ttl=300)
def load_dashboard_data():
    """
    Load processed Parquet data created by PySpark.
    If Parquet files have not been generated yet, fall back to Turso SQLite,
    and finally to data/patients.csv.
    """
    # 1. Prefer processed PySpark Parquet output
    if os.path.exists(PROCESSED_PARQUET_PATH):
        df = pd.read_parquet(PROCESSED_PARQUET_PATH)
        return add_derived_columns(df), "PySpark Processed Parquet"

    # 2. Fall back to live Turso SQLite database
    db_error = None
    try:
        df = read_patients()
        if not df.empty:
            return add_derived_columns(df), "Turso SQLite Database"
    except RuntimeError:
        db_error = DATABASE_ERROR_MESSAGE

    # 3. Fall back to local backup CSV
    if os.path.exists(RAW_CSV_PATH):
        df = pd.read_csv(RAW_CSV_PATH)
        return add_derived_columns(df), "Local CSV Backup"

    return None, db_error or "Patient dataset is unavailable. Please run generate_data.py and spark_processing.py."


def main():
    # Dashboard Title & Subtitle
    st.title("Medical Data Analytics Dashboard")
    st.caption(
        "Patient Healthcare Statistics and Analytics — Statistical visualization only, not a disease diagnosis system."
    )

    df, source_or_error = load_dashboard_data()

    if df is None or df.empty:
        st.error(source_or_error)
        st.info(
            "Run `python generate_data.py` followed by `python spark_processing.py` to populate the dataset."
        )
        return

    # -------------------------------------------------------------------------
    # SIDEBAR FILTERS (with Apply Filters button)
    # -------------------------------------------------------------------------
    st.sidebar.header("Filter Patient Records")
    st.sidebar.caption(f"Data source: {source_or_error}")

    min_date = df["admission_date"].min().date()
    max_date = df["admission_date"].max().date()

    with st.sidebar.form("dashboard_filters"):
        selected_genders = st.multiselect(
            "Gender",
            options=sorted(df["gender"].dropna().unique().tolist()),
            default=sorted(df["gender"].dropna().unique().tolist()),
        )

        age_order = ["0-18", "19-30", "31-45", "46-60", "61+"]
        available_ages = [a for a in age_order if a in df["age_group"].unique()]
        selected_age_groups = st.multiselect(
            "Age Group",
            options=available_ages,
            default=available_ages,
        )

        selected_blood_groups = st.multiselect(
            "Blood Group",
            options=sorted(df["blood_group"].dropna().unique().tolist()),
            default=sorted(df["blood_group"].dropna().unique().tolist()),
        )

        selected_conditions = st.multiselect(
            "Medical Condition",
            options=sorted(df["medical_condition"].dropna().unique().tolist()),
            default=sorted(df["medical_condition"].dropna().unique().tolist()),
        )

        selected_diabetes = st.selectbox(
            "Diabetes",
            options=["All", "Yes", "No"],
            index=0,
        )

        selected_smoking = st.multiselect(
            "Smoking Status",
            options=sorted(df["smoking_status"].dropna().unique().tolist()),
            default=sorted(df["smoking_status"].dropna().unique().tolist()),
        )

        selected_cities = st.multiselect(
            "City",
            options=sorted(df["city"].dropna().unique().tolist()),
            default=sorted(df["city"].dropna().unique().tolist()),
        )

        selected_date_range = st.date_input(
            "Admission Date Range",
            value=(min_date, max_date),
            min_value=min_date,
            max_value=max_date,
        )

        # Apply Filters submit button
        st.form_submit_button("Apply Filters", type="primary", use_container_width=True)

    # Apply selected filters to DataFrame
    filtered_df = df[
        df["gender"].isin(selected_genders)
        & df["age_group"].isin(selected_age_groups)
        & df["blood_group"].isin(selected_blood_groups)
        & df["medical_condition"].isin(selected_conditions)
        & df["smoking_status"].isin(selected_smoking)
        & df["city"].isin(selected_cities)
    ].copy()

    if selected_diabetes != "All":
        filtered_df = filtered_df[filtered_df["diabetes"] == selected_diabetes]

    if isinstance(selected_date_range, tuple) and len(selected_date_range) == 2:
        start_dt, end_dt = selected_date_range
        filtered_df = filtered_df[
            (filtered_df["admission_date"].dt.date >= start_dt)
            & (filtered_df["admission_date"].dt.date <= end_dt)
        ]

    if filtered_df.empty:
        st.warning("No patient records match the selected filters. Adjust the sidebar filters and click Apply Filters.")
        return

    # -------------------------------------------------------------------------
    # SECTION 1: KPI METRIC CARDS
    # -------------------------------------------------------------------------
    total_patients = len(filtered_df)
    avg_age = filtered_df["age"].mean()
    avg_bmi = filtered_df["bmi"].mean()
    avg_hr = filtered_df["heart_rate"].mean()
    diabetes_count = int((filtered_df["diabetes"] == "Yes").sum())
    hypertension_count = int((filtered_df["hypertension"] == "Yes").sum())

    k1, k2, k3, k4, k5, k6 = st.columns(6)
    k1.metric("Total Patients", f"{total_patients:,}")
    k2.metric("Average Age", f"{avg_age:.1f}")
    k3.metric("Average BMI", f"{avg_bmi:.1f}")
    k4.metric("Average Heart Rate", f"{avg_hr:.1f} bpm")
    k5.metric("Diabetes Patients", f"{diabetes_count:,}")
    k6.metric("Hypertension Patients", f"{hypertension_count:,}")

    st.divider()

    # -------------------------------------------------------------------------
    # SECTION 2: 10 INTERACTIVE PLOTLY CHARTS
    # -------------------------------------------------------------------------
    st.subheader("Patient Demographics & Clinical Distributions")

    # Row 1: Chart 1 (Gender Bar) & Chart 2 (Age Group Bar)
    col1, col2 = st.columns(2)
    with col1:
        gender_counts = filtered_df["gender"].value_counts().reset_index()
        gender_counts.columns = ["Gender", "Patients"]
        fig_gender = px.bar(
            gender_counts,
            x="Gender",
            y="Patients",
            title="1. Patient Count by Gender",
            color_discrete_sequence=[TEAL_PRIMARY],
            text_auto=True,
        )
        fig_gender.update_layout(margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_gender, use_container_width=True)

    with col2:
        age_counts = (
            filtered_df["age_group"]
            .value_counts()
            .reindex(["0-18", "19-30", "31-45", "46-60", "61+"], fill_value=0)
            .reset_index()
        )
        age_counts.columns = ["Age Group", "Patients"]
        fig_age = px.bar(
            age_counts,
            x="Age Group",
            y="Patients",
            title="2. Patient Age-Group Distribution",
            color_discrete_sequence=[BLUE_SECONDARY],
            text_auto=True,
        )
        fig_age.update_layout(margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_age, use_container_width=True)

    # Row 2: Chart 3 (Medical Condition Horizontal Bar) & Chart 4 (Blood Group Bar)
    col3, col4 = st.columns(2)
    with col3:
        condition_counts = filtered_df["medical_condition"].value_counts().reset_index()
        condition_counts.columns = ["Medical Condition", "Patients"]
        condition_counts = condition_counts.sort_values("Patients", ascending=True)
        fig_condition = px.bar(
            condition_counts,
            x="Patients",
            y="Medical Condition",
            orientation="h",
            title="3. Medical Condition Distribution",
            color_discrete_sequence=[TEAL_PRIMARY],
            text_auto=True,
        )
        fig_condition.update_layout(margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_condition, use_container_width=True)

    with col4:
        blood_counts = filtered_df["blood_group"].value_counts().reset_index()
        blood_counts.columns = ["Blood Group", "Patients"]
        fig_blood = px.bar(
            blood_counts,
            x="Blood Group",
            y="Patients",
            title="4. Blood Group Distribution",
            color_discrete_sequence=[BLUE_SECONDARY],
            text_auto=True,
        )
        fig_blood.update_layout(margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_blood, use_container_width=True)

    # Row 3: Chart 5 (BMI Donut) & Chart 6 (Diabetes Pie)
    col5, col6 = st.columns(2)
    with col5:
        bmi_counts = (
            filtered_df["bmi_category"]
            .value_counts()
            .reindex(["Underweight", "Normal", "Overweight", "Obese"], fill_value=0)
            .reset_index()
        )
        bmi_counts.columns = ["BMI Category", "Patients"]
        fig_bmi = px.pie(
            bmi_counts,
            names="BMI Category",
            values="Patients",
            hole=0.48,
            title="5. BMI Category Distribution",
            color="BMI Category",
            color_discrete_map={
                "Underweight": BLUE_SECONDARY,
                "Normal": EMERALD_NORMAL,
                "Overweight": AMBER_ELEVATED,
                "Obese": CRIMSON_HIGH,
            },
        )
        fig_bmi.update_layout(margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_bmi, use_container_width=True)

    with col6:
        diabetes_counts = filtered_df["diabetes"].value_counts().reset_index()
        diabetes_counts.columns = ["Recorded Diabetes", "Patients"]
        fig_diabetes = px.pie(
            diabetes_counts,
            names="Recorded Diabetes",
            values="Patients",
            title="6. Diabetes Distribution",
            color="Recorded Diabetes",
            color_discrete_map={"Yes": CRIMSON_HIGH, "No": TEAL_PRIMARY},
        )
        fig_diabetes.update_layout(margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_diabetes, use_container_width=True)

    # Row 4: Chart 7 (Smoking Status Bar) & Chart 8 (Blood Pressure Category Bar)
    col7, col8 = st.columns(2)
    with col7:
        smoking_counts = (
            filtered_df["smoking_status"]
            .value_counts()
            .reindex(["Never", "Former", "Current"], fill_value=0)
            .reset_index()
        )
        smoking_counts.columns = ["Smoking Status", "Patients"]
        fig_smoking = px.bar(
            smoking_counts,
            x="Smoking Status",
            y="Patients",
            title="7. Smoking Status Distribution",
            color="Smoking Status",
            color_discrete_map={
                "Never": EMERALD_NORMAL,
                "Former": AMBER_ELEVATED,
                "Current": CRIMSON_HIGH,
            },
            text_auto=True,
        )
        fig_smoking.update_layout(showlegend=False, margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_smoking, use_container_width=True)

    with col8:
        bp_counts = (
            filtered_df["bp_category"]
            .value_counts()
            .reindex(["Normal", "Elevated", "High"], fill_value=0)
            .reset_index()
        )
        bp_counts.columns = ["Blood Pressure Category", "Patients"]
        fig_bp = px.bar(
            bp_counts,
            x="Blood Pressure Category",
            y="Patients",
            title="8. Blood Pressure Category Distribution",
            color="Blood Pressure Category",
            color_discrete_map={
                "Normal": EMERALD_NORMAL,
                "Elevated": AMBER_ELEVATED,
                "High": CRIMSON_HIGH,
            },
            text_auto=True,
        )
        fig_bp.update_layout(showlegend=False, margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_bp, use_container_width=True)

    # Row 5: Chart 9 (Patients by City Bar) & Chart 10 (Monthly Admissions Line)
    col9, col10 = st.columns(2)
    with col9:
        city_counts = filtered_df["city"].value_counts().reset_index()
        city_counts.columns = ["City", "Patients"]
        fig_city = px.bar(
            city_counts,
            x="City",
            y="Patients",
            title="9. Patients by City",
            color_discrete_sequence=[SLATE_MUTED],
            text_auto=True,
        )
        fig_city.update_layout(margin=dict(t=45, b=20, l=20, r=20))
        st.plotly_chart(fig_city, use_container_width=True)

    with col10:
        monthly_counts = (
            filtered_df.groupby("admission_month")
            .size()
            .reset_index(name="Admissions")
            .sort_values("admission_month")
        )
        fig_monthly = px.line(
            monthly_counts,
            x="admission_month",
            y="Admissions",
            markers=True,
            title="10. Monthly Patient Admissions",
            color_discrete_sequence=[TEAL_PRIMARY],
        )
        fig_monthly.update_layout(
            xaxis_title="Month",
            yaxis_title="Patient Admissions",
            margin=dict(t=45, b=20, l=20, r=20),
        )
        st.plotly_chart(fig_monthly, use_container_width=True)

    st.divider()

    # -------------------------------------------------------------------------
    # SECTION 3: HEALTH RISK OVERVIEW (Non-Diagnostic Statistical Analytics)
    # -------------------------------------------------------------------------
    st.subheader("Health Risk Overview")
    st.caption(
        "Descriptive statistics of recorded health indicators within the currently filtered dataset. "
        "These figures summarize stored records and do not represent medical diagnoses."
    )

    high_bmi_count = int((filtered_df["bmi"] >= 30.0).sum())
    smoking_count = int((filtered_df["smoking_status"] == "Current").sum())
    high_bp_count = int((filtered_df["bp_category"] == "High").sum())

    risk_rows = [
        ("Patients with recorded diabetes", diabetes_count),
        ("Patients with recorded hypertension", hypertension_count),
        ("Patients with recorded high BMI (Obese, >= 30.0)", high_bmi_count),
        ("Patients with recorded current smoking", smoking_count),
        ("Patients with high blood pressure readings (>= 140/90)", high_bp_count),
    ]

    risk_df = pd.DataFrame(
        [
            {
                "Recorded Risk Indicator": label,
                "Patient Count": count,
                "Share of Filtered Patients (%)": round((count / total_patients) * 100, 1),
            }
            for label, count in risk_rows
        ]
    )
    st.dataframe(risk_df, use_container_width=True, hide_index=True)

    st.divider()

    # -------------------------------------------------------------------------
    # SECTION 4: PATIENT RECORDS TABLE & CSV DOWNLOAD
    # -------------------------------------------------------------------------
    st.subheader("Patient Records")

    display_df = filtered_df.copy()
    display_df["Blood Pressure"] = (
        display_df["blood_pressure_systolic"].astype(str)
        + "/"
        + display_df["blood_pressure_diastolic"].astype(str)
        + " mmHg"
    )
    display_df["Admission Date"] = display_df["admission_date"].dt.strftime("%Y-%m-%d")

    table_df = display_df[
        [
            "patient_id",
            "age",
            "gender",
            "blood_group",
            "bmi",
            "Blood Pressure",
            "glucose_level",
            "diabetes",
            "medical_condition",
            "city",
            "Admission Date",
        ]
    ].rename(
        columns={
            "patient_id": "Patient ID",
            "age": "Age",
            "gender": "Gender",
            "blood_group": "Blood Group",
            "bmi": "BMI",
            "glucose_level": "Glucose (mg/dL)",
            "diabetes": "Diabetes",
            "medical_condition": "Medical Condition",
            "city": "City",
        }
    )

    st.dataframe(table_df, use_container_width=True, hide_index=True)

    # Download filtered patient data as CSV
    csv_bytes = table_df.to_csv(index=False).encode("utf-8")
    st.download_button(
        label="Download Filtered Patient Data",
        data=csv_bytes,
        file_name="filtered_patient_records.csv",
        mime="text/csv",
        type="primary",
    )


if __name__ == "__main__":
    main()
