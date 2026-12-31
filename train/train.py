"""Train the taxi time model on five months of New York yellow taxi trips.

    python train/train.py          # download (320 MB, only the first time), train, test, write model/

Data: TLC Trip Record Data, New York City Taxi and Limousine Commission, open data of the city.
"""
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
import shapefile

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from backend.features import FEATURES, ZONES, matrix  # noqa: E402

RAW = ROOT / "data" / "raw"
SITE = "https://d37ci6vzurychx.cloudfront.net/"
MONTHS = [6, 7, 8, 9, 10]  # 2026; October is the test
NOT_USED = [1, 57, 103, 104, 105]  # Newark airport and islands without taxis
PARAMS = {"objective": "l1", "learning_rate": 0.1, "num_leaves": 63, "min_data_in_leaf": 200, "num_threads": 4, "verbose": -1, "seed": 0}


def raw_file(name, address):
    path = RAW / name
    if not path.exists():
        RAW.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(SITE + address, path)
    return path


def month(number, rows):
    """One month without broken records, then a random part of it."""
    d = pd.read_parquet(raw_file(f"taxi_2026-{number:02d}.parquet", f"trip-data/yellow_tripdata_2026-{number:02d}.parquet"),
                        columns=["tpep_pickup_datetime", "tpep_dropoff_datetime", "trip_distance", "PULocationID", "DOLocationID"])
    d.columns = ["begin", "finish", "miles", "start", "end"]
    minutes, km = (d.finish - d.begin).dt.total_seconds() / 60, d.miles * 1.609
    speed = km / minutes * 60
    zones = d.start.lt(ZONES) & d.end.lt(ZONES) & ~d.start.isin(NOT_USED) & ~d.end.isin(NOT_USED)
    good = minutes.between(1, 180) & km.between(0.2, 100) & speed.between(1.5, 110) & zones & (d.begin.dt.month == number)
    d = d.assign(minutes=minutes, km=km)[good]
    print(number, f"{len(d):,} good trips of {len(good):,}")
    total = len(d)
    d = d.sample(rows, random_state=0)
    return total, pd.DataFrame({"month": number, "hour": d.begin.dt.hour + d.begin.dt.minute / 60, "weekday": d.begin.dt.day_of_week,
                                "start": d.start, "end": d.end, "km": d.km, "minutes": d.minutes})


def load(rows=500_000):
    totals, parts = zip(*(month(m, rows) for m in MONTHS))
    return sum(totals), pd.concat(parts, ignore_index=True)


def zone_shapes():
    """Zone outlines for the map, turned by 29 degrees so that the avenues of Manhattan go straight up. Unit: 150 feet."""
    names = pd.read_csv(raw_file("taxi_zone_lookup.csv", "misc/taxi_zone_lookup.csv")).set_index("LocationID")
    with zipfile.ZipFile(raw_file("taxi_zones.zip", "misc/taxi_zones.zip")) as z:
        parts = {k: z.open(next(n for n in z.namelist() if n.endswith("." + k))) for k in ("shp", "shx", "dbf")}
        shapes = shapefile.Reader(**parts).shapeRecords()
    turn, zones = np.deg2rad(29), {}
    for s in shapes:
        number = s.record["LocationID"]
        if number in NOT_USED or number >= ZONES:
            continue
        points = np.array([p[:2] for p in s.shape.points]) - [985_000, 220_000]
        points = points @ np.array([[np.cos(turn), np.sin(turn)], [-np.sin(turn), np.cos(turn)]]) * [1, -1] / 150
        path, rings, whole = "", [*s.shape.parts, len(points)], np.round(points).astype(int)
        for a, b in zip(rings, rings[1:]):
            ring = whole[a:b][np.r_[True, np.any(np.diff(whole[a:b], axis=0), axis=1)]]
            if len(ring) > 3:
                path += f"M{ring[0][0]} {ring[0][1]}l" + " ".join(f"{x} {y}" for x, y in np.diff(ring, axis=0)) + "z"
        a, b = max(zip(rings, rings[1:]), key=lambda r: np.ptp(points[r[0]:r[1]], axis=0).prod())
        x, y = points[a:b].T  # centre of the largest part
        cross = x[:-1] * y[1:] - x[1:] * y[:-1]
        centre = [float(((v[:-1] + v[1:]) * cross).sum() / (3 * cross.sum())) for v in (x, y)]
        old = zones.get(number)
        zones[number] = {"id": number, "name": names.Zone[number], "borough": names.Borough[number], "path": (old["path"] if old else "") + path,
                         "x": round(centre[0], 1), "y": round(centre[1], 1)}
    return zones


def usual_trips(train, zones, enough=20):
    """Usual minutes and kilometres between every two zones. Rare pairs get an estimate from the straight line on the map."""
    known = train.groupby(["start", "end"]).agg(minutes=("minutes", "median"), km=("km", "median"), n=("km", "size"))
    known = known[known.n >= enough].reset_index()
    centre = np.full((ZONES, 2), np.nan)
    for z in zones.values():
        centre[z["id"]] = z["x"], z["y"]
    line = np.linalg.norm(centre[:, None] - centre[None], axis=2) * 150 * 0.3048 / 1000 + 0.5
    x = np.log(line[known.start, known.end])
    minutes, km = (np.exp(np.polyval(np.polyfit(x, np.log(known[c]), 2, w=np.sqrt(known.n)), np.log(line))) for c in ("minutes", "km"))
    seen = np.zeros((ZONES, ZONES), bool)
    minutes[known.start, known.end], km[known.start, known.end], seen[known.start, known.end] = known.minutes, known.km, True
    return minutes, km, seen


def table(d, km):
    return matrix(km[d.start, d.end], d.hour, d.weekday, d.start, d.end)


def fit(train, minutes, km):
    """The model learns only the correction: how much slower or faster than usual this trip is at this hour."""
    return lgb.train(PARAMS, lgb.Dataset(table(train, km), np.log(train.minutes / minutes[train.start, train.end]), feature_name=FEATURES,
                                         categorical_feature=["start", "end"]), 200)


def predict(model, d, minutes, km):
    return minutes[d.start, d.end] * np.exp(model.predict(table(d, km)))


def scores(real, guess):
    error = np.abs(guess - real)
    return {"mae": float(error.mean()), "error": float(np.median(error / real) * 100), "close": float((error <= 5).mean() * 100)}


def main():
    total, d = load()
    zones = zone_shapes()
    train, test = d[d.month < 10], d[d.month == 10]
    minutes, km, seen = usual_trips(train, zones)
    model = fit(train, minutes, km)
    guess, real = predict(model, test, minutes, km), test.minutes.to_numpy()
    usual = minutes[test.start, test.end]
    facts = scores(real, guess) | {f"base_{k}": v for k, v in scores(real, usual).items()}
    ratio, band = real / guess, np.searchsorted([10, 20, 40], guess)
    long = guess > 40
    facts |= {"trips": total, "train": len(train), "test": len(test), "pairs": int(seen.sum()), "zones": len(zones),
              "rare": float((~seen[test.start, test.end]).mean() * 100), "long_mae": float(np.abs(guess - real)[long].mean())}
    print(json.dumps(facts, indent=1))
    (ROOT / "model").mkdir(exist_ok=True)
    model.save_model(ROOT / "model" / "model.txt")
    np.savez_compressed(ROOT / "model" / "usual.npz", minutes=minutes.astype("float32"), km=km.astype("float32"), seen=seen)
    (ROOT / "static" / "zones.json").write_text(json.dumps(sorted(zones.values(), key=lambda z: z["name"]), separators=(",", ":")))
    (ROOT / "model" / "report.json").write_text(json.dumps({
        "facts": facts, "range": [np.quantile(ratio[band == b], [0.1, 0.9]).round(3).tolist() for b in range(4)]}, indent=1))


if __name__ == "__main__":
    main()
