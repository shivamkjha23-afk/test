from __future__ import annotations

from datetime import UTC, datetime, timedelta

import numpy as np
import pandas as pd

from app.services.feature_store import FeatureEngineeringService
from app.services.modeling import ForecastService


class TrainingPipeline:
    def __init__(self) -> None:
        self.forecast_service = ForecastService()

    def build_training_frame(self, symbol: str) -> pd.DataFrame:
        # Replace this synthetic generator with actual historical joins from DB.
        n = 180
        start = datetime.now(UTC) - timedelta(days=n)
        ts = [start + timedelta(days=i) for i in range(n)]
        base = 80 if symbol in {"BRENT", "WTI"} else 3
        close = [base + np.sin(i / 11) * 2 + np.random.normal(0, 0.3) for i in range(n)]
        frame = pd.DataFrame({"timestamp": ts, "close": close})
        frame = FeatureEngineeringService.create_time_series_features(frame)
        frame["news_sentiment"] = np.random.normal(0, 0.2, n)
        frame["event_impact"] = np.abs(np.random.normal(0.1, 0.05, n))
        frame["target"] = frame["close"].shift(-1)
        frame = frame.dropna()
        return frame

    def retrain(self, symbol: str) -> None:
        frame = self.build_training_frame(symbol)
        feature_cols = [
            "return_1",
            "return_5",
            "lag_1",
            "lag_3",
            "rolling_mean_5",
            "rolling_std_5",
            "rolling_mean_20",
            "rolling_std_20",
            "volatility_proxy",
            "news_sentiment",
            "event_impact",
        ]
        model_frame = frame[feature_cols + ["target"]]
        self.forecast_service.fit(model_frame)
