from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import httpx
from loguru import logger

from app.core.config import get_settings


class NewsIntelligenceService:
    def __init__(self) -> None:
        self.settings = get_settings()

    async def fetch_news(self, query: str = "oil OR natural gas") -> list[dict[str, Any]]:
        if not self.settings.news_api_key:
            return []
        url = "https://newsapi.org/v2/everything"
        params = {
            "q": query,
            "language": "en",
            "sortBy": "publishedAt",
            "apiKey": self.settings.news_api_key,
            "pageSize": 25,
        }
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            payload = response.json()
        return payload.get("articles", [])

    def score_sentiment(self, text: str) -> float:
        # Stub for FinBERT inference service: return normalized score [-1, 1]
        negative_words = ["war", "sanctions", "disruption", "shortage", "outage"]
        positive_words = ["stabilize", "surplus", "ceasefire", "deal", "recovery"]
        score = sum(word in text.lower() for word in positive_words) - sum(
            word in text.lower() for word in negative_words
        )
        return max(-1.0, min(1.0, score / 3))

    def classify_topic(self, text: str) -> str:
        topics = {
            "supply_disruption": ["pipeline", "outage", "attack", "disruption"],
            "opec_policy": ["opec", "quota", "production cut"],
            "demand_slowdown": ["recession", "slowdown", "factory activity"],
            "weather_shock": ["hurricane", "cold snap", "heat wave"],
        }
        lowered = text.lower()
        for topic, patterns in topics.items():
            if any(pattern in lowered for pattern in patterns):
                return topic
        return "market_noise"

    def to_signal(self, article: dict[str, Any]) -> dict[str, Any]:
        text = f"{article.get('title', '')} {article.get('description', '')}".strip()
        sentiment = self.score_sentiment(text)
        topic = self.classify_topic(text)
        impact = abs(sentiment) * (1.5 if topic != "market_noise" else 0.5)
        signal = {
            "source": article.get("source", {}).get("name", "unknown"),
            "title": article.get("title", "untitled"),
            "published_at": datetime.now(UTC),
            "sentiment": sentiment,
            "topic": topic,
            "entities": {"regions": [], "commodities": ["oil", "gas"]},
            "impact_score": impact,
            "raw_text": text,
        }
        logger.info("Generated signal topic={} sentiment={}", topic, sentiment)
        return signal
