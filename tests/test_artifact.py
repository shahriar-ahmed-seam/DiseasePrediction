"""Tests against the committed model artifact.

These exist because of a real failure: requirements originally said
`scikit-learn>=1.3`, but models/disease_pipeline.pkl was serialised by 1.6.1 and
fails outright under newer versions with

    AttributeError: Can't get attribute '_RemainderColsList' on
                    sklearn.compose._column_transformer

Pinning fixed it; these tests make sure it stays fixed.
"""
from __future__ import annotations

import json
import sys
import warnings
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src import config  # noqa: E402

pytestmark = pytest.mark.skipif(
    not config.MODEL_PATH.exists(),
    reason="trained artifact not present; run `python -m src.train` first",
)

REASSURING = {
    "age": 41, "sex": 0, "cp": 1, "trestbps": 118, "chol": 190, "fbs": 0,
    "restecg": 0, "thalach": 178, "exang": 0, "oldpeak": 0.0, "slope": 0,
    "ca": 0, "thal": 1,
}

CONCERNING = {
    "age": 65, "sex": 1, "cp": 3, "trestbps": 160, "chol": 300, "fbs": 1,
    "restecg": 2, "thalach": 108, "exang": 1, "oldpeak": 3.2, "slope": 2,
    "ca": 3, "thal": 3,
}


def test_artifact_loads_without_version_warning():
    """A scikit-learn version mismatch surfaces as InconsistentVersionWarning."""
    from sklearn.exceptions import InconsistentVersionWarning

    from src.predict import DiseasePredictor

    with warnings.catch_warnings():
        warnings.simplefilter("error", InconsistentVersionWarning)
        DiseasePredictor()  # must not raise


def test_metadata_matches_feature_lists():
    meta = json.loads(config.METADATA_PATH.read_text())
    assert meta["numeric_features"] == config.NUMERIC_FEATURES
    assert meta["categorical_features"] == config.CATEGORICAL_FEATURES
    assert meta["target"] == config.TARGET


def test_prediction_output_contract():
    from src.predict import get_predictor

    out = get_predictor().predict_one(REASSURING)
    assert set(out) == {
        "probability", "prediction", "prediction_label", "risk_level",
        "threshold", "disclaimer",
    }
    assert 0.0 <= out["probability"] <= 1.0
    assert out["prediction"] in (0, 1)
    assert out["risk_level"] in {"Very Low", "Low", "Moderate", "High"}


def test_risk_ordering_is_sensible():
    """The core behavioural guarantee."""
    from src.predict import get_predictor

    p = get_predictor()
    low = p.predict_one(REASSURING)
    high = p.predict_one(CONCERNING)
    assert low["probability"] < high["probability"]


def test_threshold_is_tuned_for_sensitivity():
    """A screening model must not silently fall back to 0.5."""
    from src.predict import get_predictor

    assert get_predictor().threshold < 0.5


def test_disclaimer_is_always_present():
    """The API must never return a risk score without its caveat."""
    from src.predict import get_predictor

    for record in (REASSURING, CONCERNING):
        assert "not a medical diagnosis" in (
            get_predictor().predict_one(record)["disclaimer"].lower()
        )


def test_batch_matches_single():
    from src.predict import get_predictor

    p = get_predictor()
    batch = p.predict_batch([REASSURING, CONCERNING])
    assert batch[0] == p.predict_one(REASSURING)
    assert batch[1] == p.predict_one(CONCERNING)
