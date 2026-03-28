from __future__ import annotations

from datetime import UTC, datetime, timedelta

import pandas as pd
from fastapi import APIRouter

from app.api.schemas import (
    LiveDataResponse,
    PredictionRequest,
    PredictionResponse,
    ScenarioResponse,
)
from app.services.feature_store import FeatureEngineeringService
from app.services.modeling import ForecastService
from app.services.scenario_engine import ScenarioEngine

router = APIRouter()
forecast_service = ForecastService()
scenario_engine = ScenarioEngine()


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.post("/predict", response_model=PredictionResponse)
def predict(payload: PredictionRequest) -> PredictionResponse:
    timestamps = [datetime.now(UTC) - timedelta(days=i) for i in range(40)][::-1]
    seed_price = 80 if payload.symbol in {"BRENT", "WTI"} else 3
    price_series = [seed_price + i * 0.02 for i in range(40)]
    df = pd.DataFrame({"timestamp": timestamps, "close": price_series})
    feat = FeatureEngineeringService.create_time_series_features(df)
    feat["news_sentiment"] = 0.1
    feat["event_impact"] = 0.2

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
    train = feat.iloc[:-1][feature_cols].copy()
    train["target"] = feat.iloc[1:]["close"].values
    forecast_service.fit(train)
    prediction = forecast_service.predict(feat.iloc[[-1]][feature_cols])

    return PredictionResponse(
        symbol=payload.symbol,
        horizon=payload.horizon,
        generated_at=datetime.now(UTC),
        point_forecast=prediction.point,
        confidence_interval={"p10": prediction.p10, "p50": prediction.p50, "p90": prediction.p90},
        model_contributions=prediction.contributions,
        key_drivers=[
            {"feature": "news_sentiment", "impact": 0.32},
            {"feature": "volatility_proxy", "impact": 0.24},
            {"feature": "rolling_mean_20", "impact": 0.16},
        ],
    )


@router.get("/scenarios", response_model=list[ScenarioResponse])
def scenarios(symbol: str = "BRENT") -> list[ScenarioResponse]:
    base_price = 80 if symbol in {"BRENT", "WTI"} else 3
    generated = scenario_engine.generate(base_price=base_price, symbol=symbol)
    return [ScenarioResponse(**item) for item in generated]


@router.get("/data/live", response_model=list[LiveDataResponse])
def data_live() -> list[LiveDataResponse]:
    now = datetime.now(UTC)
    return [
        LiveDataResponse(symbol="BRENT", last_price=82.13, timestamp=now, volume=111230, open_interest=902344),
        LiveDataResponse(symbol="WTI", last_price=78.82, timestamp=now, volume=125874, open_interest=1152300),
        LiveDataResponse(symbol="HENRY_HUB", last_price=2.42, timestamp=now, volume=200123, open_interest=782394),
        LiveDataResponse(symbol="LNG", last_price=11.31, timestamp=now, volume=38123, open_interest=120312),
    ]
