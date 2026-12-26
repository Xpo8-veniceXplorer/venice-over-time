"""Derive the natural channel network and the salt marshes of the 2002 lagoon bathymetry.

The editions before 900 use them as proxies for the lagoon's channels and marshes. Run from
the repository root after downloading the raster (see README.md):

    uv run --python 3.12 --with 'rasterio==1.4.3' --with 'pyproj==3.7.1' --with 'scipy==1.16.3' \
        --with 'shapely==2.1.2' python -B research/data/early-lagoon/bathymetry.py
"""

import hashlib
import json
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio import features
from scipy import ndimage
from shapely import set_precision
from shapely.geometry import LineString, Polygon, box, mapping, shape
from shapely.ops import transform, unary_union

from landforms import BOUNDS

RASTER = Path(__file__).resolve().parents[3] / ".cache" / "bathymetry-2002" / "lagoonVe_2002_GBe.tif"
SHA256 = "1299f1325990a349c752acf37d46e7a87de431590d4530e69a7598e4b63e3535"
OUTPUT = Path(__file__).with_name("bathymetry-2002.json")

# Bed levels in metres on the survey's datum, IGM42, which lies 23.56 cm above the 1897 zero
# (Sarretta et al. 2010, §3.2). Wide channels are deeper than
# DEEP. A narrower channel lies at least INCISION below the bed around it, measured by
# filling every hollow narrower than about 2 × BACKGROUND_RADIUS cells.
DEEP = -4.0
INCISION = 0.6
CHANNEL_FLOOR = -1.4
BACKGROUND_RADIUS = 15
# Salt marsh stands above mean sea level, as Sarretta et al. (2010, §2) class it. Ground above
# MARSH_HIGH is made land, such as the colmate fills.
MARSH_LOW, MARSH_HIGH = 0.0, 1.0
# Drop pieces smaller than these areas, in square metres.
MIN_CHANNEL_M2, MIN_MARSH_M2 = 60_000, 50_000
SIMPLIFY_M = 18

# Exclude modern navigation works visible on the 2002 raster. These are envelopes of
# disturbed bed, not historical channels or surveyed limits of the dredging. The ground
# within them falls back to the edition's underlying terrain. See README.md.
DREDGED = [
    ("malamocco-marghera", 335, [(12.3450, 45.3335), (12.3000, 45.3412), (12.2650, 45.3478), (12.2400, 45.3515)]),
    ("malamocco-marghera-north", 225, [(12.2630, 45.3480), (12.2570, 45.3530), (12.2546, 45.3620),
                                       (12.2580, 45.3750), (12.2622, 45.3930), (12.2626, 45.4020), (12.2600, 45.4310)]),
    ("vittorio-emanuele", 175, [(12.2580, 45.4595), (12.2665, 45.4543), (12.2739, 45.4505),
                                (12.2872, 45.4425), (12.3075, 45.4307)]),
    # The strip south-west of the bridge is visible on the 2002 bed. Its early course is unknown.
    ("liberta", 95, [(12.2928, 45.4593), (12.3079, 45.4520), (12.3160, 45.4478)]),
    ("fusina-cut", 105, [(12.2390, 45.4078), (12.2502, 45.4067), (12.2600, 45.4056)]),
    ("southern-basin-cut", 60, [(12.3361, 45.3740), (12.3636, 45.4086)]),
]
# Exclude this reach after simplifying the survey. Cutting it first splits the main channel
# polygon and changes the simplification of distant branches as far as the northern lagoon.
CHANNEL_EXCLUSIONS = [
    # The Canale di Santo Spirito, between the Poveglia channel and the Canal Orfano. Zendrini (Memorie storiche, II,
    # p. 60) records the silted channel by the monastery dug deeper in 1726; Adami (L'Acqua 3/2018, p. 56) calls it
    # new. Soundings of 1603 (Zendrini, II, p. 14) show an older channel, whose early course is undetermined.
    ("santo-spirito", 80, [(12.33375, 45.3840), (12.3324, 45.3860), (12.3309, 45.3880), (12.33025, 45.3900),
                           (12.33035, 45.3920), (12.3309, 45.3950), (12.3316, 45.3980), (12.3315, 45.4010),
                           (12.3332, 45.4040), (12.33455, 45.4060), (12.3358, 45.4080), (12.33715, 45.4100),
                           (12.33765, 45.4110)]),
]
DISTURBED_BASINS = {
    # The isolated oil terminal basin off the ship canal dates to 1966.
    "san-leonardo-oil-port": box(12.2420, 45.3530, 12.2532, 45.3587),
    "porto-marghera": box(12.24, 45.425, 12.262, 45.47),
    # The flared, straight-sided eastern mouth persists beyond a constant-width mask.
    # At its junctions the footprint of a pre-dredging channel is undetermined.
    "malamocco-marghera-mouth": Polygon([(12.2810, 45.3440), (12.2870, 45.3474), (12.2985, 45.3471),
                                        (12.3090, 45.3449), (12.3190, 45.3420), (12.3470, 45.3363),
                                        (12.3470, 45.3300), (12.3200, 45.3300), (12.3075, 45.3330),
                                        (12.2990, 45.3371), (12.2860, 45.3404)]),
    # Area measured by the Rivoalto archaeology re-check, excluding the Giudecca Canal.
    "marittima-tronchetto": Polygon([(12.2985, 45.4335), (12.3030, 45.4440), (12.3110, 45.4445),
                                    (12.3185, 45.4395), (12.3150, 45.4330), (12.3100, 45.4316),
                                    (12.3040, 45.4316)]),
}


def metric():
    return Transformer.from_crs("EPSG:3004", "EPSG:4326", always_xy=True)


def cleaned(mask, radius):
    structure = ndimage.generate_binary_structure(2, 1)
    mask = ndimage.binary_opening(mask, structure, iterations=radius)
    return ndimage.binary_closing(mask, structure, iterations=radius)


def polygons(mask, raster_transform, min_area, removed=None):
    shapes = features.shapes(mask.astype(np.uint8), mask=mask, transform=raster_transform, connectivity=4)
    merged = unary_union([shape(geometry) for geometry, value in shapes if value])
    if removed is not None:
        merged = merged.difference(removed)
    merged = merged.buffer(6, quad_segs=4).buffer(-6, quad_segs=4).simplify(SIMPLIFY_M)
    return unary_union([part for part in getattr(merged, "geoms", [merged]) if part.area >= min_area])


def to_wgs84(geometry):
    project = metric()
    return transform(lambda x, y, z=None: project.transform(x, y), geometry)


def dredged(corridors, basins=()):
    """The dredged channels and the industrial port, in the raster's metric grid."""
    to_metres = Transformer.from_crs("EPSG:4326", "EPSG:3004", always_xy=True)
    project = lambda geometry: transform(lambda x, y, z=None: to_metres.transform(x, y), geometry)
    return unary_union([project(LineString(points)).buffer(half_width) for _, half_width, points in corridors]
                       + [project(basin) for basin in basins])


def rounded(geometry):
    geometry = set_precision(geometry, 0.000001)
    parts = [part for part in getattr(geometry, "geoms", [geometry]) if part.geom_type == "Polygon" and not part.is_empty]
    return {"type": "MultiPolygon", "coordinates": [mapping(part)["coordinates"] for part in sorted(parts, key=lambda p: p.bounds)]}


def main():
    digest = hashlib.sha256(RASTER.read_bytes()).hexdigest()
    if digest != SHA256:
        raise ValueError(f"Unexpected raster {digest}")
    with rasterio.open(RASTER) as raster:
        bed = raster.read(1, masked=True)
        raster_transform = raster.transform
    valid = ~np.ma.getmaskarray(bed)
    # Unsurveyed cells are dry ground, islands or fish farms.
    level = bed.filled(1.0).astype(np.float64)
    size = 2 * BACKGROUND_RADIUS + 1
    background = ndimage.grey_closing(level, size=(size, size))
    channel = valid & ((level < DEEP) | ((background - level > INCISION) & (level < CHANNEL_FLOOR)))
    marsh = valid & (level > MARSH_LOW) & (level < MARSH_HIGH)
    extent = box(*BOUNDS)
    channels = polygons(cleaned(channel, 1), raster_transform, MIN_CHANNEL_M2, dredged(DREDGED, DISTURBED_BASINS.values()))
    channels = channels.difference(dredged(CHANNEL_EXCLUSIONS))
    marshes = to_wgs84(polygons(cleaned(marsh, 1), raster_transform, MIN_MARSH_M2, channels))
    channels = to_wgs84(channels)
    OUTPUT.write_text(json.dumps({
        "source": "Sarretta et al. (2015), Bathymetry of Lagoon of Venice, 2002, figshare doi:10.6084/m9.figshare.1293558.v3",
        "licence": "CC BY 4.0",
        "sha256": SHA256,
        "method": {
            "deepM": DEEP, "incisionM": INCISION, "channelFloorM": CHANNEL_FLOOR, "backgroundRadiusCells": BACKGROUND_RADIUS,
            "marshM": [MARSH_LOW, MARSH_HIGH], "minChannelM2": MIN_CHANNEL_M2, "minMarshM2": MIN_MARSH_M2,
            "simplifyM": SIMPLIFY_M, "dredged": [name for name, _, _ in DREDGED + CHANNEL_EXCLUSIONS] + list(DISTURBED_BASINS),
        },
        "channels": rounded(channels.intersection(extent)),
        "marshes": rounded(marshes.intersection(extent)),
    }, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
