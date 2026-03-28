from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta


@dataclass
class ScenarioDefinition:
    name: str
    feature_shocks: dict[str, float]
    description: str


class ScenarioEngine:
    DEFAULT_SCENARIOS = [
        ScenarioDefinition(
            name="Supply Disruption",
            feature_shocks={"event_impact": +0.35, "volatility_proxy": +0.2, "news_sentiment": -0.25},
            description="Escalation risk, sanctions, outages, or transport disruption.",
        ),
        ScenarioDefinition(
            name="Demand Slowdown",
            feature_shocks={"event_impact": +0.1, "volatility_proxy": +0.15, "news_sentiment": -0.4},
            description="Macro contraction and weak industrial demand.",
        ),
        ScenarioDefinition(
            name="Stable Market",
            feature_shocks={"event_impact": -0.1, "volatility_proxy": -0.1, "news_sentiment": +0.2},
            description="Balanced inventories and neutral geopolitical climate.",
        ),
    ]

    def generate(self, base_price: float, symbol: str) -> list[dict]:
        scenarios = []
        for definition in self.DEFAULT_SCENARIOS:
            drift = 1 + definition.feature_shocks.get("news_sentiment", 0) * 0.03
            vol = 1 + definition.feature_shocks.get("volatility_proxy", 0) * 0.08
            path = []
            for step in [1, 7, 30]:
                projected = round(base_price * (drift ** (step / 7)) * vol, 4)
                path.append(
                    {
                        "timestamp": (datetime.now(UTC) + timedelta(days=step)).isoformat(),
                        "horizon": f"{step}d",
                        "price": projected,
                    }
                )
            scenarios.append(
                {
                    "scenario_name": definition.name,
                    "symbol": symbol,
                    "assumptions": {
                        "description": definition.description,
                        "feature_shocks": definition.feature_shocks,
                    },
                    "forecast_path": path,
                    "risk_score": abs(definition.feature_shocks.get("news_sentiment", 0)) * 100,
                }
            )
        return scenarios
