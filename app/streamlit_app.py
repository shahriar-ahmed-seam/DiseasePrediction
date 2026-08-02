"""Streamlit UI for Disease Prediction.

Run:
    streamlit run app/streamlit_app.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import streamlit as st

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src import config  # noqa: E402
from src.predict import get_predictor  # noqa: E402

st.set_page_config(page_title="CodeAlpha Disease Prediction", page_icon="🩺", layout="centered")
st.title("🩺 Disease Prediction (Heart)")
st.caption("CodeAlpha ML Internship · Task 4 — predict disease risk from patient data")
st.info("⚠️ Decision-support only. This is **not** a medical diagnosis.", icon="⚠️")

if not config.MODEL_PATH.exists():
    st.error("Model not found. Train it first: `python -m src.train`")
    st.stop()

predictor = get_predictor()

with st.form("patient"):
    c1, c2 = st.columns(2)
    with c1:
        age = st.slider("Age", 18, 100, 54)
        sex = st.selectbox("Sex", [("Male", 1), ("Female", 0)], format_func=lambda x: x[0])[1]
        cp = st.selectbox("Chest pain type", [0, 1, 2, 3])
        trestbps = st.slider("Resting BP (mm Hg)", 80, 220, 130)
        chol = st.slider("Cholesterol (mg/dl)", 100, 600, 246)
        fbs = st.selectbox("Fasting blood sugar >120", [("No", 0), ("Yes", 1)], format_func=lambda x: x[0])[1]
        restecg = st.selectbox("Resting ECG", [0, 1, 2])
    with c2:
        thalach = st.slider("Max heart rate", 60, 220, 150)
        exang = st.selectbox("Exercise-induced angina", [("No", 0), ("Yes", 1)], format_func=lambda x: x[0])[1]
        oldpeak = st.slider("ST depression (oldpeak)", 0.0, 6.0, 1.0, 0.1)
        slope = st.selectbox("ST slope", [0, 1, 2])
        ca = st.selectbox("Major vessels (ca)", [0, 1, 2, 3, 4])
        thal = st.selectbox("Thalassemia (thal)", [0, 1, 2, 3])
    submitted = st.form_submit_button("Assess risk", use_container_width=True)

if submitted:
    record = {
        "age": age, "sex": sex, "cp": cp, "trestbps": trestbps, "chol": chol,
        "fbs": fbs, "restecg": restecg, "thalach": thalach, "exang": exang,
        "oldpeak": oldpeak, "slope": slope, "ca": ca, "thal": thal,
    }
    res = predictor.predict_one(record)
    prob = res["probability"]
    c1, c2 = st.columns(2)
    c1.metric("Disease probability", f"{prob*100:.1f}%", res["risk_level"])
    c2.metric("Assessment", res["prediction_label"])
    if res["prediction"] == 1:
        st.error(f"⚠️ {res['prediction_label']} — {res['risk_level']} risk ({prob*100:.1f}%)")
    else:
        st.success(f"✅ {res['prediction_label']} — {res['risk_level']} risk ({prob*100:.1f}%)")
    st.progress(min(prob, 1.0))
    st.json(res)
