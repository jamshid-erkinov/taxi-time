"""New York taxi time: API and page.   uvicorn backend.app:app"""
import json
from functools import lru_cache
from pathlib import Path

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .features import ZONES, matrix

ROOT = Path(__file__).resolve().parent.parent
# "async def" everywhere: requests run one after another, so a model is never loaded twice at the same time
app = FastAPI(title="Taxi time")


class Trip(BaseModel):
    start: int = Field(ge=1, lt=ZONES)
    end: int = Field(ge=1, lt=ZONES)
    hour: float = Field(ge=0, lt=24)
    weekday: int = Field(ge=0, le=6, description="0 = Monday")


@lru_cache(maxsize=1)
def model():
    import lightgbm
    usual = np.load(ROOT / "model" / "usual.npz")
    return lightgbm.Booster(model_file=ROOT / "model" / "model.txt"), usual["minutes"], usual["km"], usual["seen"]


@lru_cache(maxsize=1)
def report_data():
    return json.loads((ROOT / "model" / "report.json").read_text())


@app.get("/api/report")
async def report():
    return report_data()


@app.post("/api/predict")
async def predict(trip: Trip):
    booster, minutes, km, seen = model()
    usual, length = float(minutes[trip.start, trip.end]), float(km[trip.start, trip.end])
    if np.isnan(usual):
        raise HTTPException(404, "unknown_zone")
    hours = np.r_[trip.hour, np.arange(24)]  # the asked time first, then the whole day for the small chart
    same = np.ones(len(hours))
    day = usual * np.exp(booster.predict(matrix(same * length, hours, same * trip.weekday, same * trip.start, same * trip.end), num_threads=1))
    low, high = report_data()["range"][int(np.searchsorted([10, 20, 40], day[0]))]  # past errors for trips of this length
    return {"minutes": float(day[0]), "low": day[0] * low, "high": day[0] * high, "km": length, "known": bool(seen[trip.start, trip.end]),
            "day": day[1:].round(1).tolist()}


app.mount("/", StaticFiles(directory=ROOT / "static", html=True))
