"""FastAPI service for Disease Prediction.

Run:
    uvicorn app.api:app --reload --port 8003
Docs: http://localhost:8003/docs
"""
from __future__ import annotations

import os
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from src import config
from src.predict import get_predictor

app = FastAPI(
    title="CodeAlpha Disease Prediction API",
    description="Predict disease risk from structured patient data. "
    "DECISION-SUPPORT ONLY - not a medical diagnosis.",
    version="1.0.0",
)

# The web frontend calls this service through its own server-side proxy, so CORS
# is not strictly required. It is enabled anyway so the API stays usable directly
# from a browser, notebook or curl. Set ALLOWED_ORIGINS to lock it down; the
# default "*" is safe here because every endpoint is stateless, read-only and
# holds no patient data.
_origins = os.getenv("ALLOWED_ORIGINS", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _origins == "*" else [o.strip() for o in _origins.split(",")],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


class Patient(BaseModel):
    age: int = Field(54, ge=1, le=120)
    sex: int = Field(1, ge=0, le=1)
    cp: int = Field(0, ge=0, le=3)
    trestbps: float = Field(130, ge=60, le=250)
    chol: float = Field(246, ge=80, le=700)
    fbs: int = Field(0, ge=0, le=1)
    restecg: int = Field(1, ge=0, le=2)
    thalach: float = Field(150, ge=60, le=250)
    exang: int = Field(0, ge=0, le=1)
    oldpeak: float = Field(1.0, ge=0, le=10)
    slope: int = Field(1, ge=0, le=2)
    ca: int = Field(0, ge=0, le=4)
    thal: int = Field(2, ge=0, le=3)


class BatchRequest(BaseModel):
    patients: list[Patient]


_predictor: Optional[object] = None


def _get():
    global _predictor
    if _predictor is None:
        try:
            _predictor = get_predictor()
        except FileNotFoundError as e:
            raise HTTPException(status_code=503, detail=str(e))
    return _predictor


@app.get("/health")
def health():
    ok = config.MODEL_PATH.exists()
    return {"status": "ok" if ok else "model_missing", "model_present": ok, "disease": config.DISEASE}


@app.get("/schema")
def schema():
    return {
        "disease": config.DISEASE,
        "numeric_features": config.NUMERIC_FEATURES,
        "categorical_features": config.CATEGORICAL_FEATURES,
        "feature_doc": config.FEATURE_DOC,
    }


@app.post("/predict")
def predict(patient: Patient):
    return _get().predict_one(patient.model_dump())


@app.post("/batch_predict")
def batch_predict(req: BatchRequest):
    return _get().predict_batch([p.model_dump() for p in req.patients])


@app.get("/")
def root():
    return {"message": "CodeAlpha Disease Prediction API. See /docs. Decision-support only."}
