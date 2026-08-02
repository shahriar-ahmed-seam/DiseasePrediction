"""Data loading for Disease Prediction (Heart Disease default)."""
from __future__ import annotations

import pandas as pd

from . import config

# UCI Cleveland processed heart dataset (raw, with '?' missing markers)
UCI_HEART_URL = (
    "https://archive.ics.uci.edu/ml/machine-learning-databases/"
    "heart-disease/processed.cleveland.data"
)
HEART_COLUMNS = [
    "age", "sex", "cp", "trestbps", "chol", "fbs", "restecg",
    "thalach", "exang", "oldpeak", "slope", "ca", "thal", "num",
]
CACHE_PATH = config.DATA_DIR / "heart.csv"


def load_data(use_cache: bool = True) -> pd.DataFrame:
    """Return cleaned heart-disease dataframe with config schema + target."""
    if use_cache and CACHE_PATH.exists():
        return pd.read_csv(CACHE_PATH)

    df = pd.read_csv(UCI_HEART_URL, header=None, names=HEART_COLUMNS, na_values="?")
    df = df.dropna().reset_index(drop=True)
    # target: num>0 -> disease present
    df[config.TARGET] = (df["num"] > 0).astype(int)
    df = df.drop(columns=["num"])
    # coerce categorical-coded columns to int
    for col in config.CATEGORICAL_FEATURES:
        df[col] = df[col].astype(float).astype(int)
    df = df[config.ALL_FEATURES + [config.TARGET]]
    df.to_csv(CACHE_PATH, index=False)
    return df


def make_synthetic(n: int = 400) -> pd.DataFrame:
    """Synthetic heart-schema data for offline tests."""
    import numpy as np

    rng = np.random.default_rng(config.SEED)
    df = pd.DataFrame(
        {
            "age": rng.integers(29, 77, n),
            "trestbps": rng.integers(94, 200, n),
            "chol": rng.integers(126, 564, n),
            "thalach": rng.integers(71, 202, n),
            "oldpeak": rng.uniform(0, 6, n).round(1),
            "sex": rng.integers(0, 2, n),
            "cp": rng.integers(0, 4, n),
            "fbs": rng.integers(0, 2, n),
            "restecg": rng.integers(0, 3, n),
            "exang": rng.integers(0, 2, n),
            "slope": rng.integers(0, 3, n),
            "ca": rng.integers(0, 5, n),
            "thal": rng.integers(0, 4, n),
        }
    )
    logit = (
        0.03 * df["age"] + 0.02 * df["chol"] / 10 - 0.03 * df["thalach"]
        + 0.8 * df["exang"] + 0.5 * df["oldpeak"] + rng.normal(0, 1, n)
    )
    prob = 1 / (1 + np.exp(-(logit - logit.mean())))
    df[config.TARGET] = (prob > 0.5).astype(int)
    return df


if __name__ == "__main__":
    d = load_data()
    print(d.shape)
    print(d[config.TARGET].value_counts(normalize=True))
