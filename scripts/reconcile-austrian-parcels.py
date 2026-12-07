"""Recompute a parcel concordance and export candidates using EPFL geometry only."""

import argparse
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
EPFL_SOURCE = "epfl-1808-parcel-check"
ATTRIBUTES = {"position": "C", "footprint": "B", "height": "D", "roof": "D", "appearance": "D", "date": "C"}
PROJECT = Transformer.from_crs(4326, 32633, always_xy=True)


def projected_vertices(points, features):
    coordinates = []
    for point in points:
        ring, vertex = point["vertex"]
        lon, lat = features[point["id"]]["geometry"]["coordinates"][ring][vertex]
        coordinates.append(PROJECT.transform(lon, lat))
    return np.array(coordinates)


def pixels(points):
    return np.array([[*point["pixel"], 1] for point in points])


def measurements(points, features, matrix):
    distances = np.linalg.norm(pixels(points) @ matrix - projected_vertices(points, features), axis=1)
    return {point["feature"]: round(float(distance), 2) for point, distance in zip(points, distances)}


def fit_sheet(sheet, features):
    fit, check = sheet["fit"], sheet["check"]
    check_ids = {point["id"] for point in check}
    if {point["id"] for point in fit} & check_ids or len(check_ids) < 3:
        raise ValueError(f"Independent check anchors required for {sheet['archiveId']}")
    matrix, _, rank, _ = np.linalg.lstsq(pixels(fit), projected_vertices(fit, features), rcond=None)
    if rank != 3:
        raise ValueError(f"Collinear control points for {sheet['archiveId']}")
    held_out = measurements(check, features, matrix)
    residuals = list(held_out.values())
    return matrix, {
        "heldOutCount": len(check),
        "fitMeters": measurements(fit, features, matrix),
        "heldOutMeters": held_out,
        "medianMeters": round(float(np.median(residuals)), 2),
        "p90Meters": float(np.percentile(residuals, 90, method="inverted_cdf")),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=ROOT / "research/data/parcel-reconciliation/rialto-accademia.json")
    parser.add_argument("--epfl-file", type=Path, help="Use a local copy of the pinned release")
    parser.add_argument("--write-candidates", action="store_true")
    parser.add_argument("--check-candidates", action="store_true")
    args = parser.parse_args()

    epfl = json.loads((ROOT / "public/cadastre/source.json").read_text())
    if args.epfl_file:
        raw = args.epfl_file.read_bytes()
    else:
        with urlopen(epfl["source"], timeout=60) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != epfl["sha256"]:
        raise ValueError("Unexpected EPFL download")
    features = {f["properties"]["id"]: f for f in json.loads(raw)["features"]}
    data = json.loads(args.dataset.read_text())
    matrices, registrations = {}, {}
    for key, sheet in data["sheets"].items():
        if "fit" in sheet:
            matrices[key], registrations[key] = fit_sheet(sheet, features)

    exports = defaultdict(lambda: {
        "sources": {EPFL_SOURCE: {
            "title": f"1808 Napoleonic land register, {epfl['credit']}",
            "url": epfl["doi"],
            "rights": f"CC BY 4.0, {epfl['license']}. Original EPFL parcel geometry.",
        }},
        "features": [],
    })
    report = []
    for observation in data["observations"]:
        identifier = observation["id"]
        source = features[identifier]
        if source["properties"]["parcel_number"] != observation["parcel"] or source["properties"]["geometry_type"] != "building":
            raise ValueError(f"Incorrect EPFL building parcel reference {identifier}")
        key = observation["sheet"]
        sheet = data["sheets"][key]
        if observation["status"] not in {"match", "changed", "uncertain"}:
            raise ValueError(f"Invalid status for {identifier}")
        sampled = observation.get("privateImageMeasurements", [])
        result = {"id": identifier, "sheet": key, "parcel": observation["parcel"], "status": observation["status"]}
        if sampled:
            points = [{**point, "id": identifier} for point in sampled]
            result["correspondingPointMeters"] = measurements(points, features, matrices[key])
        report.append(result)
        if not observation.get("candidate"):
            continue
        if observation["status"] != "match":
            raise ValueError(f"Unresolved candidate {identifier}")
        area = sheet["area"]
        export = exports[area]
        export["sources"][key] = {
            "title": f"{sheet['title']} ({sheet['archiveId']})",
            "url": sheet["record"],
            "rights": "Archivio di Stato di Venezia catalogue reference. Reproduction and derivative footprint omitted.",
        }
        start, year = sheet["dateRange"]
        registration = registrations.get(key)
        if registration:
            p90 = registration["p90Meters"]
            count = registration["heldOutCount"]
            registration_en = f" The local comparison’s {count} held-out points give a P90 offset of {p90:.2f} m."
            registration_it = f" Il confronto locale su {count} punti di controllo indipendenti ha uno scarto P90 di {p90:.2f} m."
        else:
            registration_en = registration_it = ""
        note = {
            "en": f"{observation['note']['en']}{registration_en} This candidate carries the 1808 vector footprint into the {year} edition using the {start}–{year} Austrian series as evidence. The sheet’s individual survey date and the building height remain unverified.",
            "it": f"{observation['note']['it']}{registration_it} Il candidato riprende la pianta vettoriale del 1808 nell’edizione del {year} sulla base della serie austriaca del {start}–{year}. La data del singolo foglio e l’altezza dell’edificio restano da verificare.",
        }
        tracing = observation.get("tracing", {})
        context_sources = tracing.get("contextSources", {})
        export["sources"].update(context_sources)
        export["features"].append({
            "type": "Feature",
            "geometry": source["geometry"],
            "properties": {
                "id": f"{area}-1808-parcel-{observation['parcel']}-austrian-check",
                "first": 2,
                "last": 2,
                "kind": "building",
                "height": 0,
                "label": observation["label"],
                "note": tracing.get("note", note),
                "grades": {**ATTRIBUTES, **tracing.get("grades", {})},
                "sourceIds": [EPFL_SOURCE, key, *context_sources],
            },
        })

    for area, export in exports.items():
        path = ROOT / f"research/data/district-work/{args.dataset.stem}-{area}-parcel-check.json"
        candidate = json.dumps({"area": area, **export}, ensure_ascii=False, indent=2) + "\n"
        if args.write_candidates:
            path.write_text(candidate, encoding="utf-8")
        if args.check_candidates and path.read_text(encoding="utf-8") != candidate:
            raise ValueError(f"Candidate export differs from pinned inputs: {path}")
    print(json.dumps({
        "registrations": registrations,
        "counts": dict(Counter(item["status"] for item in report)),
        "observations": report,
        "candidateCount": sum(len(export["features"]) for export in exports.values()),
    }, indent=2))


if __name__ == "__main__":
    main()
