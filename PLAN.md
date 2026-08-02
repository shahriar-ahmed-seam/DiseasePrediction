# Task 4 — Disease Prediction from Medical Data · Implementation Plan

## 1. Objective
Predict the **likelihood of a disease** from structured patient data (symptoms,
demographics, blood-test results) and serve it as an API + clinician-friendly UI.

## 2. Problem Framing
- **Type:** Supervised binary classification (per disease).
- **Default disease:** **Heart Disease** (UCI). Pipeline also supports **Diabetes**
  (Pima) and **Breast Cancer** (sklearn) by config.
- **Business/clinical metric:** high **Recall** (don't miss sick patients) balanced
  with Precision → optimise **ROC-AUC**, report full metric suite, tune threshold.
- **Output:** `{ probability, prediction, risk_level, top_factors }`.

## 3. Datasets
| Disease | Dataset | Source | Notes |
|---------|---------|--------|-------|
| **Heart** | UCI Heart Disease (Cleveland) | Kaggle `johnsmith88/heart-disease-dataset` / auto CSV | 13 features (default) |
| **Diabetes** | Pima Indians | Kaggle `uciml/pima-indians-diabetes-database` | 8 features |
| **Breast Cancer** | WDBC | `sklearn.datasets.load_breast_cancer` (auto) | 30 features |

Schema-driven: choose disease via `src/config.py` (`DISEASE`).

## 4. Feature Engineering
- Median impute numerics, most-frequent impute categoricals.
- Scale numerics (`StandardScaler`) for SVM/LogReg.
- One-Hot encode categoricals (heart dataset has a few).
- Optional interaction/ratio features (e.g., chol/age).
- Single `ColumnTransformer` + `Pipeline` → train/serve parity.

## 5. Models & Selection
Benchmark with Stratified K-Fold CV on ROC-AUC:
1. **Logistic Regression** (interpretable baseline).
2. **Random Forest**.
3. **SVM (RBF, probability=True)**.
4. **XGBoost** (primary).
Best model **probability-calibrated** (isotonic).

## 6. Evaluation
- Accuracy, Precision, Recall, F1, **ROC-AUC**, **PR-AUC**, specificity/sensitivity.
- ROC & PR curves, confusion matrix, calibration curve.
- Feature importance / SHAP for clinical interpretability.
- Threshold tuned for high sensitivity (configurable).

## 7. Artifacts (`models/`)
- `disease_pipeline.pkl` — preprocessing + calibrated model.
- `metadata.json` — disease, schema, threshold, metrics.

## 8. Deployment
- **FastAPI** (`app/api.py`): `POST /predict`, `POST /batch_predict`, `GET /schema`, `GET /health`.
- **Streamlit** (`app/streamlit_app.py`): patient-data form → risk gauge + factors.
- Pydantic validation with clinical bounds.

## 9. Responsible-AI Notes
- **Not a diagnostic device** — decision-support only; disclaimer in UI & API.
- Avoid leakage; audit subgroup performance; log inputs for monitoring.

## 10. Testing
- `tests/test_pipeline.py`: synthetic-fit smoke test, artifact round-trip, schema.

## 11. Risks & Mitigations
- **Small clinical datasets** → CV, calibration, regularisation.
- **Class imbalance** → class weights, PR-AUC, threshold tuning.
- **Distribution shift across hospitals** → monitoring, recalibration.
- **Over-trust** → surface probability + top factors + disclaimer.

## 12. Definition of Done
- [x] Kaggle/auto notebook trains, evaluates, calibrates & exports artifacts.
- [x] Full metric suite + plots (ROC/PR/confusion/calibration).
- [x] FastAPI + Streamlit serving with clinical disclaimer.
- [x] Tests pass; Dockerfile builds.
