# Heart Disease Risk Prediction

A calibrated clinical risk model served as a REST API with a modern web frontend.
Turns thirteen clinical measurements into a **probability of angiographically
significant coronary disease**, at a threshold deliberately tuned for
**sensitivity** rather than accuracy.

Built for the **CodeAlpha Machine Learning Internship** (Task 4).

**[Live demo](https://seam-disease-prediction.vercel.app)** ·
**[API docs](https://seam-disease-prediction-api.onrender.com/docs)** ·
**[Health](https://seam-disease-prediction-api.onrender.com/health)**

> The API runs on Render's free tier and idles down when unused. The first
> request wakes the container and can take up to a minute; the frontend shows a
> "waking up" state while that happens.

---

## ⚠️ Read this first

**This is not a diagnostic tool and not a medical device.**

It reproduces a 1988 research benchmark on 303 patients from a single Cleveland
clinic. It has never been clinically validated, it cannot diagnose anyone, and it
must not inform a real medical decision. Anyone with an actual health concern
should speak to a qualified clinician.

The dataset is also small, old, and geographically narrow. Every metric below
carries a wide confidence interval that a single headline number hides.

---

## Results

| Metric | Value |
|---|---|
| ROC-AUC (held-out test) | **0.936** |
| PR-AUC | 0.910 |
| **Sensitivity (recall)** | **0.929** |
| F1 | 0.867 |
| Operating threshold | 0.297 |
| Selected model | Calibrated logistic regression |

5-fold cross-validated ROC-AUC across candidates:

| Model | CV ROC-AUC |
|---|---|
| **Logistic regression** | **0.902** |
| Random forest | 0.899 |
| SVM (RBF) | 0.889 |
| XGBoost | 0.875 |

A linear model beating three ensembles is the **expected** result at this sample
size, not a surprise worth celebrating. With 303 rows and 13 features the
decision boundary is close to linear, and the ensembles mostly fit noise.
Reporting the simple model honestly is more useful than tuning a gradient
booster until it edges ahead on one favourable split.

### Why the threshold is 0.30, not 0.50

The two errors are not symmetric. A false negative sends someone home with
undetected coronary disease. A false positive costs one additional test. The
operating point is therefore chosen to maximise recall subject to acceptable
precision, landing at 0.297 and lifting sensitivity to 0.929.

Leaving the threshold at the library default of 0.5 would quietly optimise for
overall accuracy — the wrong objective for screening.

---

## Architecture

```
┌───────────────────────────────┐
│  Vercel — Next.js 16          │
│  • landing page               │
│  • live patient form          │
│  • /api/predict  (proxy)      │
│  • /api/explain  (DeepSeek)   │
└───────────────┬───────────────┘
                │  server-side fetch
                ▼
┌───────────────────────────────┐
│  Render — FastAPI + uvicorn   │
│  • loads disease_pipeline.pkl │
│  • /predict  /batch_predict   │
│  • /health   /schema          │
└───────────────────────────────┘
```

The browser never calls the model host directly. Requests go through the
frontend's own `/api/*` routes, so there is no CORS negotiation, the backend URL
stays server-side, and cold starts are handled in one place.

---

## Quick start

### 1. Inference API

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # macOS / Linux

pip install -r requirements.txt
uvicorn app.api:app --reload --port 8003
```

Interactive docs at <http://localhost:8003/docs>.

```bash
curl -X POST http://localhost:8003/predict \
  -H "Content-Type: application/json" \
  -d '{"age":63,"sex":1,"cp":3,"trestbps":145,"chol":233,"fbs":1,
       "restecg":0,"thalach":150,"exang":0,"oldpeak":2.3,"slope":0,
       "ca":0,"thal":1}'
```

```json
{
  "probability": 0.1851,
  "prediction": 0,
  "prediction_label": "Disease unlikely",
  "risk_level": "Very Low",
  "threshold": 0.2974,
  "disclaimer": "Decision-support only. Not a medical diagnosis."
}
```

### 2. Web frontend

```bash
cd frontend
npm install
cp .env.example .env.local     # set MODEL_API_URL, optionally DEEPSEEK_API_KEY
npm run dev
```

### 3. Docker

```bash
docker build -t seam-disease-prediction .
docker run -p 8003:8003 seam-disease-prediction
```

---

## Dependency pinning

`requirements.txt` pins **`scikit-learn==1.6.1` exactly**, and this must not be
relaxed.

This is not a stylistic preference — it was a real, reproduced failure.
`models/disease_pipeline.pkl` was serialised by scikit-learn 1.6.1. Under a newer
minor version, loading it fails outright:

```
AttributeError: Can't get attribute '_RemainderColsList' on
                sklearn.compose._column_transformer
```

The file originally specified `scikit-learn>=1.3`, which meant any fresh deploy
resolved to whatever was newest and crashed on the first request.
`tests/test_artifact.py` now guards this.

---

## Features

| Field | Meaning |
|---|---|
| `age` | Age in years |
| `sex` | 1 = male, 0 = female |
| `cp` | Chest pain type (0 typical angina → 3 asymptomatic) |
| `trestbps` | Resting systolic blood pressure (mm Hg) |
| `chol` | Serum cholesterol (mg/dl) |
| `fbs` | Fasting blood sugar > 120 mg/dl |
| `restecg` | Resting ECG (0 normal, 1 ST-T abnormality, 2 LVH) |
| `thalach` | Max heart rate achieved during stress test |
| `exang` | Exercise-induced angina |
| `oldpeak` | Exercise-induced ST depression (mm) |
| `slope` | Peak exercise ST segment slope |
| `ca` | Major vessels coloured by fluoroscopy (0–4) |
| `thal` | Thallium perfusion scan result |

Counter-intuitively, **asymptomatic** chest pain (`cp=3`) carries the *highest*
risk in this cohort. Patients were referred for angiography, so the ones without
classic angina were referred for other reasons — a selection effect, not a
clinical truth. It is a good reminder that a coefficient describes a dataset, not
a disease.

---

## Testing

```bash
pip install -r requirements-dev.txt
pytest -q
```

- `tests/test_pipeline.py` — fits the pipeline on synthetic data, fully offline.
- `tests/test_artifact.py` — exercises the **committed artifact**: proves it
  deserialises under the pinned scikit-learn, checks the output contract, and
  asserts a concerning profile scores higher than a reassuring one.

---

## Project layout

```
├── app/
│   ├── api.py                  FastAPI service
│   └── streamlit_app.py        optional local UI
├── src/
│   ├── config.py               schema, paths, risk banding
│   ├── data.py                 loading + synthetic fallback
│   ├── model.py                candidates, pipeline, calibration
│   ├── train.py                training entry point
│   └── predict.py              cached inference singleton
├── frontend/                   Next.js 16 app (deployed to Vercel)
├── models/
│   ├── disease_pipeline.pkl    trained artifact (committed)
│   └── metadata.json           metrics + feature lists
├── notebooks/                  Kaggle training notebook
├── tests/
├── Dockerfile
├── render.yaml                 Render blueprint
└── requirements.txt            serving deps (pinned)
```

---

## Retraining

```bash
python -m src.train              # downloads UCI Cleveland
python -m src.train --synthetic  # offline, synthetic data
```

> If you retrain on a different scikit-learn version, **update the pin in
> `requirements.txt` to match**, then run `pytest tests/test_artifact.py`.

---

## Dataset

[Heart Disease (UCI)](https://archive.ics.uci.edu/dataset/45/heart+disease) —
Cleveland subset, 303 records, 13 features. Janosi, A., Steinbrunn, W., Pfisterer,
M., & Detrano, R. (1988). UCI Machine Learning Repository.

## License

MIT — see [LICENSE](./LICENSE).

## Author

**Shahriar Ahmed Seam** · [GitHub](https://github.com/shahriar-ahmed-seam)
Built for the CodeAlpha Machine Learning Internship.
