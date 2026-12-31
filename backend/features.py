"""The model's input table, the same for training and for the page."""
import numpy as np

FEATURES = ["km", "hour", "weekday", "start", "end"]  # usual length of this trip, 0-24, 0 = Monday, zone numbers
ZONES = 264


def matrix(km, hour, weekday, start, end):
    return np.column_stack([km, hour, weekday, start, end]).astype("float32")
