from __future__ import annotations

import numpy as np
import pandas as pd


class FeatureEngineeringService:
    @staticmethod
    def create_time_series_features(df: pd.DataFrame, price_col: str = "close") -> pd.DataFrame:
        out = df.copy().sort_values("timestamp")
        out["return_1"] = out[price_col].pct_change(1)
        out["return_5"] = out[price_col].pct_change(5)
        out["lag_1"] = out[price_col].shift(1)
        out["lag_3"] = out[price_col].shift(3)
        out["rolling_mean_5"] = out[price_col].rolling(5).mean()
        out["rolling_std_5"] = out[price_col].rolling(5).std()
        out["rolling_mean_20"] = out[price_col].rolling(20).mean()
        out["rolling_std_20"] = out[price_col].rolling(20).std()
        out["volatility_proxy"] = np.log1p(out["rolling_std_20"].fillna(0))
        return out.replace([np.inf, -np.inf], np.nan).ffill().bfill()

    @staticmethod
    def add_news_features(df: pd.DataFrame, sentiment: float, impact_score: float) -> pd.DataFrame:
        out = df.copy()
        out["news_sentiment"] = sentiment
        out["event_impact"] = impact_score
        return out
