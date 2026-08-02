"""Inference service for Disease Prediction."""
from __future__ import annotations

import json
from functools import lru_cache

import joblib
import pandas as pd

from . import config


class DiseasePredictor:
    def __init__(self):
        if not config.MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Model not found at {config.MODEL_PATH}. Run `python -m src.train` first."
            )
        self.model = joblib.load(config.MODEL_PATH)
        self.metadata = (
            json.loads(config.METADATA_PATH.read_text())
            if config.METADATA_PATH.exists()
            else {}
        )
        self.threshold = self.metadata.get("metrics", {}).get("threshold", 0.5)

    def predict_one(self, record: dict) -> dict:
        return self.predict_batch([record])[0]

    def predict_batch(self, records: list[dict]) -> list[dict]:
        df = pd.DataFrame(records)
        for col in config.ALL_FEATURES:
            if col not in df.columns:
                df[col] = None
        df = df[config.ALL_FEATURES]

        probs = self.model.predict_proba(df)[:, 1]
        out = []
        for p in probs:
            out.append(
                {
                    "probability": round(float(p), 4),
                    "prediction": int(p >= self.threshold),
                    "prediction_label": "Disease likely" if p >= self.threshold else "Disease unlikely",
                    "risk_level": config.risk_level(float(p)),
                    "threshold": round(float(self.threshold), 4),
                    "disclaimer": "Decision-support only. Not a medical diagnosis.",
                }
            )
        return out


@lru_cache(maxsize=1)
def get_predictor() -> DiseasePredictor:
    return DiseasePredictor()


if __name__ == "__main__":
    p = get_predictor()
    sample = {
        "age": 63, "sex": 1, "cp": 3, "trestbps": 145, "chol": 233, "fbs": 1,
        "restecg": 0, "thalach": 150, "exang": 0, "oldpeak": 2.3, "slope": 0,
        "ca": 0, "thal": 1,
    }
    print(json.dumps(p.predict_one(sample), indent=2))
