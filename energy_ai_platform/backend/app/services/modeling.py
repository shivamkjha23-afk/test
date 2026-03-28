from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from app.ml.model_registry import ModelRegistry


@dataclass
class EnsemblePrediction:
    point: float
    p10: float
    p50: float
    p90: float
    contributions: dict[str, float]


class ForecastService:
    def __init__(self) -> None:
        self.registry = ModelRegistry()

    def fit(self, training_df: pd.DataFrame, target_col: str = "target") -> None:
        features = training_df.drop(columns=[target_col])
        target = training_df[target_col]
        self.registry.train(features, target)

    def predict(self, latest_feature_row: pd.DataFrame) -> EnsemblePrediction:
        preds = self.registry.predict_all(latest_feature_row)
        values = np.array(list(preds.values()))
        weights = np.array([0.45, 0.55])[: len(values)]
        weights = weights / weights.sum()
        point = float(np.dot(values, weights))
        spread = float(np.std(values) if len(values) > 1 else max(point * 0.02, 0.01))
        return EnsemblePrediction(
            point=point,
            p10=point - 1.28 * spread,
            p50=point,
            p90=point + 1.28 * spread,
            contributions={k: float(v) for k, v in preds.items()},
        )
