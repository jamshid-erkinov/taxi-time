# How long will the taxi take?

A map of New York: choose two places, a day and an hour, get the minutes.

| Trained on June-September 2026, tested on 500,000 trips of October | Usual time of the same trip | LightGBM |
|---|---|---|
| Average error | 5.1 min | **4.1 min** |
| Within 5 minutes | 65.7% | **73.9%** |

## Run it on your computer

You need Python 3.12. In this folder:

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.app:app --port 8000
```

Then open http://localhost:8000. To train again, run the tests or open the notebook:

```bash
pip install -r requirements-train.txt
python train/train.py            # downloads the data into data/raw
pytest
```

Training downloads 320 MB and takes about a minute and a half.

## Data

TLC Trip Record Data, New York City Taxi and Limousine Commission, open data: https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page.
Yellow taxis, June - October 2026; 17,684,482 good trips, 500,000 of each month are used. The zone map is from the same page.

## Limits

No weather, no accidents. A zone is a whole neighbourhood. On trips over 40 minutes the average error is 8.8 minutes.

Code: MIT, Jamshid Erkinov. Live: https://jamshidbek-ml.work/taxi-time
