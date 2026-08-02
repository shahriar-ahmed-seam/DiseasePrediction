"""Train, evaluate, calibrate & persist the Disease Prediction model.

Run:
    python -m src.train
    python -m src.train --synthetic
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone

import joblib
import numpy as np
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import (
    average_precision_score,
    classification_report,
    f1_score,
    precision_recall_curve,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split

from . import config, data, model


def _cv_select(X, y):
    skf = StratifiedKFold(n_splits=config.CV_FOLDS, shuffle=True, random_state=config.SEED)
    best_name, best_score, results = None, -np.inf, {}
    for name, est in model.get_candidate_models().items():
        pipe = model.build_pipeline(est)
        scores = cross_val_score(pipe, X, y, scoring=config.SCORING, cv=skf, n_jobs=-1)
        results[name] = float(scores.mean())
        print(f"  {name:22s} CV {config.SCORING}: {scores.mean():.4f} +/- {scores.std():.4f}")
        if scores.mean() > best_score:
            best_name, best_score = name, scores.mean()
    return best_name, best_score, results


def _best_threshold(y_true, y_prob) -> float:
    prec, rec, thr = precision_recall_curve(y_true, y_prob)
    f1 = 2 * prec * rec / (prec + rec + 1e-9)
    return float(thr[max(0, np.nanargmax(f1[:-1]))]) if len(thr) else 0.5


def train(use_synthetic: bool = False) -> dict:
    print(f"Loading data (disease={config.DISEASE})...")
    df = data.make_synthetic() if use_synthetic else data.load_data()
    X = df[config.ALL_FEATURES]
    y = df[config.TARGET].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=config.TEST_SIZE, stratify=y, random_state=config.SEED
    )

    print("\nCross-validating candidate models...")
    best_name, cv_auc, cv_results = _cv_select(X_train, y_train)
    print(f"\nBest model: {best_name} (CV AUC={cv_auc:.4f})")

    calibrated = CalibratedClassifierCV(
        model.build_pipeline(model.get_candidate_models()[best_name]),
        method="isotonic",
        cv=3,
    )
    calibrated.fit(X_train, y_train)

    y_prob = calibrated.predict_proba(X_test)[:, 1]
    threshold = _best_threshold(y_test, y_prob)
    y_pred = (y_prob >= threshold).astype(int)

    metrics = {
        "roc_auc": float(roc_auc_score(y_test, y_prob)),
        "pr_auc": float(average_precision_score(y_test, y_prob)),
        "f1": float(f1_score(y_test, y_pred)),
        "sensitivity_recall": float(recall_score(y_test, y_pred)),
        "threshold": threshold,
        "cv_results": cv_results,
        "best_model": best_name,
    }
    print("\nHold-out metrics:")
    for k in ("roc_auc", "pr_auc", "f1", "sensitivity_recall"):
        print(f"  {k:20s}: {metrics[k]:.4f}")
    print(f"  threshold           : {threshold:.3f}")
    print("\n" + classification_report(y_test, y_pred, digits=3))

    print("Refitting calibrated model on full dataset...")
    final = CalibratedClassifierCV(
        model.build_pipeline(model.get_candidate_models()[best_name]),
        method="isotonic",
        cv=3,
    )
    final.fit(X, y)

    joblib.dump(final, config.MODEL_PATH)
    metadata = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "disease": config.DISEASE,
        "target": config.TARGET,
        "numeric_features": config.NUMERIC_FEATURES,
        "categorical_features": config.CATEGORICAL_FEATURES,
        "metrics": metrics,
        "version": "1.0.0",
        "disclaimer": "Decision-support only. Not a medical diagnosis.",
    }
    config.METADATA_PATH.write_text(json.dumps(metadata, indent=2))
    print(f"\nSaved model -> {config.MODEL_PATH}")
    print(f"Saved metadata -> {config.METADATA_PATH}")
    return metadata


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--synthetic", action="store_true")
    args = ap.parse_args()
    train(use_synthetic=args.synthetic)
