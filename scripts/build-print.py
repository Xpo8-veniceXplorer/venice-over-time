"""Rebuild the public 1500 woodcut pyramid from CMA's CC0 archival TIFF."""
from hashlib import file_digest
from math import ceil
from pathlib import Path
import sys

from PIL import Image

SOURCE_SHA256 = "f9048e86c42e7cd4e0c5b366fd23b3533c2a370fd2337ded13c51b0d51ef1660"
source = Path(sys.argv[1])
output = Path(__file__).resolve().parents[1] / "public/prints"
with source.open("rb") as master:
    if file_digest(master, "sha256").hexdigest() != SOURCE_SHA256:
        sys.exit("Master checksum differs from the documented Cleveland impression.")

# The checked master is an uncompressed, 483-megapixel RGB image.
Image.MAX_IMAGE_PIXELS = 31686 * 15253
with Image.open(source) as original:
    full = original.resize((8192, 3943), Image.Resampling.LANCZOS, reducing_gap=2)

output.mkdir(parents=True, exist_ok=True)
full.resize((384, 185), Image.Resampling.LANCZOS).save(
    output / "venice-1500-thumb.webp", quality=78, method=6
)
for level in range(9, 14):
    divisor = 2 ** (13 - level)
    size = tuple(ceil(length / divisor) for length in full.size)
    plane = full if level == 13 else full.resize(size, Image.Resampling.LANCZOS)
    directory = output / "1500-v1" / str(level)
    directory.mkdir(parents=True, exist_ok=True)
    for y in range(0, plane.height, 1024):
        for x in range(0, plane.width, 1024):
            box = (x, y, min(x + 1024, plane.width), min(y + 1024, plane.height))
            plane.crop(box).save(
                directory / f"{x // 1024}_{y // 1024}.webp", quality=78, method=6
            )
