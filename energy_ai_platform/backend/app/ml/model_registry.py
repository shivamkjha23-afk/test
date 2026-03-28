from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression


class ForecastModel(Protocol):
    name: str

    def fit(self, X: pd.DataFrame, y: pd.Series) -> None: ...

    def predict(self, X: pd.DataFrame) -> np.ndarray: ...


@dataclass
class SKLearnModelWrapper:
    name: str
    model: object

    def fit(self, X: pd.DataFrame, y: pd.Series) -> None:
        self.model.fit(X, y)

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        return self.model.predict(X)


class ModelRegistry:
    """Extensible model registry with lightweight defaults.

    Heavy models (Prophet, LSTM/TFT, FinBERT) are loaded lazily in service layer.
    """

    def __init__(self) -> None:
        self.models: list[ForecastModel] = [
            SKLearnModelWrapper("linear_baseline", LinearRegression()),
            SKLearnModelWrapper("random_forest", RandomForestRegressor(n_estimators=200, random_state=42)),
        ]

    def train(self, X: pd.DataFrame, y: pd.Series) -> None:
        for model in self.models:
            model.fit(X, y)

    def predict_all(self, X: pd.DataFrame) -> dict[str, float]:
        return {model.name: float(model.predict(X)[0]) for model in self.models}
