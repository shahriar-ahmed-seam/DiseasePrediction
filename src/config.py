"""Configuration for Disease Prediction (default: Heart Disease)."""
from __future__ import annotations

import os
from pathlib import Path

SEED = 42

PACKAGE_ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = PACKAGE_ROOT.parent
MODELS_DIR = Path(os.getenv("MODELS_DIR", PROJECT_ROOT / "models"))
DATA_DIR = Path(os.getenv("DATA_DIR", PROJECT_ROOT / "data"))
MODELS_DIR.mkdir(parents=True, exist_ok=True)
DATA_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = MODELS_DIR / "disease_pipeline.pkl"
METADATA_PATH = MODELS_DIR / "metadata.json"

DISEASE = os.getenv("DISEASE", "heart")  # heart | diabetes | breast_cancer

# --- Heart Disease schema (UCI Cleveland, 13 features) ----------------------
TARGET = "target"  # 1 = disease present, 0 = absent

NUMERIC_FEATURES = ["age", "trestbps", "chol", "thalach", "oldpeak"]
CATEGORICAL_FEATURES = ["sex", "cp", "fbs", "restecg", "exang", "slope", "ca", "thal"]
ALL_FEATURES = NUMERIC_FEATURES + CATEGORICAL_FEATURES

FEATURE_DOC = {
    "age": "Age in years",
    "sex": "1=male, 0=female",
    "cp": "Chest pain type (0-3)",
    "trestbps": "Resting blood pressure (mm Hg)",
    "chol": "Serum cholesterol (mg/dl)",
    "fbs": "Fasting blood sugar >120 mg/dl (1/0)",
    "restecg": "Resting ECG results (0-2)",
    "thalach": "Max heart rate achieved",
    "exang": "Exercise-induced angina (1/0)",
    "oldpeak": "ST depression induced by exercise",
    "slope": "Slope of peak exercise ST (0-2)",
    "ca": "Number of major vessels (0-4)",
    "thal": "Thalassemia (0-3)",
}

# --- Training ---------------------------------------------------------------
TEST_SIZE = 0.2
CV_FOLDS = 5
SCORING = "roc_auc"


def risk_level(prob: float) -> str:
    if prob >= 0.75:
        return "High"
    if prob >= 0.5:
        return "Moderate"
    if prob >= 0.25:
        return "Low"
    return "Very Low"
