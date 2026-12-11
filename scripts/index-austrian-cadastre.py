"""Refresh catalogue pointers without retrieving or republishing sheet images."""

import csv
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ARCHIVE = "https://asve.arianna4.cloud"
SERIES = "9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac"
OUTPUT = Path(__file__).resolve().parents[1] / "research/notes/city/austrian-cadastre-sheets.csv"


def query(body):
    url = f"{ARCHIVE}/apollo/?{urlencode({'query': '{' + body + '}'})}"
    with urlopen(url, timeout=30) as response:
        result = json.load(response)
    if result.get("errors"):
        raise ValueError(result["errors"])
    return result["data"]


def children(identifier, limit=200):
    return query(
        f'getNodeChildren(id:"{identifier}",limit:{limit},offset:0)'
        "{totalCount items{id label}}"
    )["getNodeChildren"]


def sheet_rows(args):
    district, sheet = args
    identifier = sheet["id"]
    item = query(
        f'getNode(id:"{identifier}",maxSimilarItems:0)'
        "{... on Item{digitalObjects{type url}}}"
    )["getNode"]
    manifests = [
        obj["url"] for obj in item.get("digitalObjects", []) if obj["type"] == "images-iiif"
    ]
    rows = [
        [district, sheet["label"], f"{ARCHIVE}/patrimonio/{identifier}", url]
        for url in manifests or [""]
    ]
    if not manifests:
        result = children(identifier)
        assert len(result["items"]) == result["totalCount"]
        for child in result["items"]:
            rows.extend(sheet_rows((district, child)))
    return rows


ISLANDS = {
    "8": "8: Burano",
    "10": "10: Malamocco",
    "11": "11: Murano",
    "12": "12: S. Erasmo con Vignole",
}


def main():
    groups = children(SERIES, limit=13)["items"]
    assert [g["label"].split(":")[0] for g in groups] == list(map(str, range(13)))
    districts = [
        g
        for g in groups
        if int(g["label"].split(":")[0]) < 8 or ISLANDS.get(g["label"].split(":")[0]) == g["label"]
    ]
    assert len(districts) == 12
    requests = []
    for district in districts:
        result = children(district["id"])
        assert len(result["items"]) == result["totalCount"]
        requests.extend((district["label"], sheet) for sheet in result["items"])

    with ThreadPoolExecutor(max_workers=4) as pool:
        sheets = list(pool.map(sheet_rows, requests))
    rows = [row for sheet in sheets for row in sheet]
    with OUTPUT.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(["archive_group", "sheet_label", "record", "iiif_manifest"])
        writer.writerows(rows)
    print(f"Indexed {len(rows)} archive records, {sum(bool(row[-1]) for row in rows)} manifest links")


if __name__ == "__main__":
    main()
