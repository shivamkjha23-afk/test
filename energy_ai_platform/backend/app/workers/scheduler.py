from apscheduler.schedulers.background import BackgroundScheduler
from loguru import logger

from app.services.trainer import TrainingPipeline


SYMBOLS = ["BRENT", "WTI", "HENRY_HUB", "LNG"]


def create_scheduler() -> BackgroundScheduler:
    scheduler = BackgroundScheduler(timezone="UTC")
    pipeline = TrainingPipeline()

    def scheduled_retrain() -> None:
        logger.info("Starting scheduled retraining")
        for symbol in SYMBOLS:
            pipeline.retrain(symbol)
        logger.info("Scheduled retraining completed")

    scheduler.add_job(scheduled_retrain, trigger="cron", hour=2, minute=0, id="model_retrain")
    return scheduler
