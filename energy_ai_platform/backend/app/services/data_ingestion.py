from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import httpx
from loguru import logger
from tenacity import retry, stop_after_attempt, wait_fixed

from app.core.config import get_settings


class DataIngestionService:
    def __init__(self) -> None:
        self.settings = get_settings()

    @retry(stop=stop_after_attempt(3), wait=wait_fixed(2))
    async def fetch_eia_series(self, series_id: str) -> list[dict[str, Any]]:
        url = (
            "https://api.eia.gov/v2/seriesid/"
            f"{series_id}?api_key={self.settings.eia_api_key}"
        )
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(url)
            response.raise_for_status()
            payload = response.json()
        return payload.get("response", {}).get("data", [])

    async def fetch_market_snapshots(self) -> list[dict[str, Any]]:
        # Placeholder hooks for vendor APIs (OilPriceAPI, ICE, CME, etc.)
        now = datetime.now(UTC)
        snapshots = [
            {"symbol": "BRENT", "close": 82.13, "volume": 111230, "open_interest": 902344, "timestamp": now},
            {"symbol": "WTI", "close": 78.82, "volume": 125874, "open_interest": 1152300, "timestamp": now},
            {"symbol": "HENRY_HUB", "close": 2.42, "volume": 200123, "open_interest": 782394, "timestamp": now},
            {"symbol": "LNG", "close": 11.31, "volume": 38123, "open_interest": 120312, "timestamp": now},
        ]
        logger.info("Fetched {} market snapshots", len(snapshots))
        return snapshots

    async def fetch_macro_weather(self) -> dict[str, float]:
        # Wire these providers in prod: FRED, IMF, NOAA/Open-Meteo
        return {
            "dxy": 103.4,
            "fed_funds_rate": 5.25,
            "hdd_index": 0.63,
            "cdd_index": 0.21,
        }
