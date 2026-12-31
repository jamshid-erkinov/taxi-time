import json
import sys
from pathlib import Path

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from backend.app import app  # noqa: E402

client = TestClient(app)
TIMES_SQUARE, WALL_STREET, JFK, UPPER_EAST = 230, 87, 132, 236


def ask(start=TIMES_SQUARE, end=WALL_STREET, hour=17, weekday=2):
    reply = client.post("/api/predict", json={"start": start, "end": end, "hour": hour, "weekday": weekday})
    assert reply.status_code == 200, reply.text
    return reply.json()


def test_pages():
    assert client.get("/").status_code == 200
    f = client.get("/api/report").json()["facts"]
    assert f["mae"] < 0.9 * f["base_mae"]


def test_direction():
    assert ask(hour=17)["minutes"] > 1.3 * ask(hour=4)["minutes"]  # rush hour
    assert ask(hour=9, weekday=2)["minutes"] > ask(hour=9, weekday=6)["minutes"]  # working day
    assert ask(end=JFK)["minutes"] > 2 * ask(end=UPPER_EAST)["minutes"]


def test_every_zone_has_an_answer():
    zones = json.loads((ROOT / "static" / "zones.json").read_text())
    for z in zones:
        a = ask(end=z["id"])
        assert 1 < a["low"] < a["minutes"] < a["high"] < 240 and len(a["day"]) == 24, z["name"]


def test_bad_input():
    assert client.post("/api/predict", json={"start": 103, "end": 87, "hour": 5, "weekday": 1}).status_code == 404
    for wrong in ({"hour": 25}, {"weekday": 9}, {"start": 0}, {"end": 9999}):
        assert client.post("/api/predict", json={"start": 230, "end": 87, "hour": 5, "weekday": 1} | wrong).status_code == 422
