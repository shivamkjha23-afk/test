from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class PredictionRequest(BaseModel):
    symbol: Literal["BRENT", "WTI", "HENRY_HUB", "LNG"]
    horizon: Literal["1d", "1w", "1m"] = "1d"


class PredictionResponse(BaseModel):
    symbol: str
    horizon: str
    generated_at: datetime
    point_forecast: float
    confidence_interval: dict[str, float]
    model_contributions: dict[str, float]
    key_drivers: list[dict[str, float | str]]


class ScenarioResponse(BaseModel):
    scenario_name: str
    symbol: str
    assumptions: dict
    forecast_path: list[dict[str, float | str]]
    risk_score: float


class LiveDataResponse(BaseModel):
    symbol: str
    last_price: float
    timestamp: datetime
    volume: float
    open_interest: float
    metadata: dict = Field(default_factory=dict)
