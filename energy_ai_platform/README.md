# Energy AI/ML Price Intelligence Platform

Production-oriented full-stack scaffold for forecasting Brent, WTI, Henry Hub, and LNG prices with live ingestion, news intelligence, and scenario simulation.

## Architecture

- **Backend:** FastAPI + SQLAlchemy + APScheduler
- **Data:** PostgreSQL (time-series friendly schema)
- **Models:** Baseline and ML ensemble wrapper, extensible to Prophet/LSTM/TFT
- **NLP:** News ingestion hooks with sentiment/topic extraction stubs for FinBERT integration
- **Frontend:** React + Recharts dashboard
- **Infra:** Docker Compose for local deployment

## Key Backend Endpoints

- `POST /predict` – probabilistic forecast (point + confidence intervals)
- `GET /scenarios` – auto-generated supply/demand stability scenarios
- `GET /data/live` – live market snapshot feed
- `GET /health` – health check

## Project Layout

```text
energy_ai_platform/
  backend/
    app/
      api/            # REST routes and schemas
      db/             # models and DB session
      ml/             # model registry
      services/       # ingestion, NLP, feature engineering, forecasting, scenarios
      workers/        # retraining scheduler
  frontend/
    src/components/   # charts and live panels
  infra/
    docker-compose.yml
```

## Run Locally

```bash
cd energy_ai_platform/infra
cp ../.env.example ../.env
docker compose up --build
```

- Backend: `http://localhost:8000/docs`
- Frontend: `http://localhost:5173`

## Production Hardening Checklist

1. Replace synthetic fallback data with vendor connectors (EIA, FRED, NOAA, OPEC, AIS).
2. Add managed queue/orchestrator (Airflow, Prefect, or Celery beat) for ETL and retraining.
3. Persist model artifacts to object storage and add model versioning.
4. Add drift detection, data quality checks, and feature store contracts.
5. Secure services (JWT/OAuth2, secrets manager, private network, WAF).
6. Add observability (OpenTelemetry metrics/traces + alerting).

## Notes on Leakage & Missing Data

- Feature generation uses lagged/rolling windows and avoids future target leakage.
- Missing values are forward/backward-filled after rolling windows; replace with stricter policy in prod.
- Retraining pipeline should run on finalized market bars and sealed macro releases only.
