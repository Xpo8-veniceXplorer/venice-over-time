"""Recalculate the San Marco IV pilot from its fixed fit and check points."""

import csv
from pathlib import Path

import numpy as np

points = Path(__file__).resolve().parents[1] / "research/notes/city/austrian-san-marco-iv-pilot.csv"
with points.open(encoding="utf-8") as source:
    rows = list(csv.DictReader(source))
pixels = np.array([[float(r["x_pixel"]), float(r["y_pixel"]), 1] for r in rows])
meters = np.array([[float(r["easting_32633"]), float(r["northing_32633"])] for r in rows])
fit = np.array([r["role"] == "fit" for r in rows])
matrix = np.linalg.lstsq(pixels[fit], meters[fit], rcond=None)[0]
held_out = np.linalg.norm(pixels[~fit] @ matrix - meters[~fit], axis=1)

for i, residual in zip(np.flatnonzero(~fit), held_out):
    print(f'{rows[i]["feature"]}: {residual:.2f} m')
print(
    f"{len(held_out)} check points, median {np.median(held_out):.2f} m, "
    f"P90 {np.percentile(held_out, 90, method='inverted_cdf'):.2f} m"
)
