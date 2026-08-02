"""Smoke tests for the Disease Prediction pipeline (offline, synthetic)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src import config, data, model  # noqa: E402


def test_synthetic_schema():
    df = data.make_synthetic(150)
    for col in config.ALL_FEATURES + [config.TARGET]:
        assert col in df.columns
    assert set(df[config.TARGET].unique()).issubset({0, 1})


def test_pipeline_fits_predicts():
    df = data.make_synthetic(200)
    X = df[config.ALL_FEATURES]
    y = df[config.TARGET]
    pipe = model.build_pipeline(model.get_candidate_models()["logistic_regression"])
    pipe.fit(X, y)
    proba = pipe.predict_proba(X.head(5))
    assert proba.shape == (5, 2)
    assert ((proba >= 0) & (proba <= 1)).all()


def test_risk_levels():
    assert config.risk_level(0.9) == "High"
    assert config.risk_level(0.6) == "Moderate"
    assert config.risk_level(0.3) == "Low"
    assert config.risk_level(0.1) == "Very Low"
