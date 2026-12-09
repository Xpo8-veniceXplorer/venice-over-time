"""Rebuild the Giudecca wall export of a bake without the period mask from one that applies it.

The bake drops each (outline, edition) pair that research/data/period-city/giudecca-period-mask.json retires. This script adds
each pair back with the same outline's fragments from its nearest drawn run in 1500–1913, or from its Today run where
none is drawn, so scripts/giudecca-period-mask.py can be rerun on the shipped tiles (research/notes/city/period-city.md, "Giudecca
period mask"). An outline drawn in no edition, which another rule of the bake retires everywhere, stays out. Pass the
mask the tiles were baked with.

    node scripts/city-audit-tiles.mjs > "$TMPDIR/walls.ndjson"
    git show <bake commit>:data/period-city/giudecca-period-mask.json > "$TMPDIR/baked-mask.json"
    python3 scripts/giudecca-unmasked-walls.py "$TMPDIR/walls.ndjson" "$TMPDIR/baked-mask.json" "$TMPDIR/unmasked.ndjson"
"""

import json
from pathlib import Path
from runpy import run_path
import sys
from collections import defaultdict

# Loaded by path, since python3 -I leaves the script's directory off the import path.
TABLE = run_path(str(Path(__file__).with_name('period_city') / 'slots.py'))
SLOT, ERA = TABLE['SLOT'], TABLE['ERA']


def main(walls_path, mask_path, out_path):
    retired = defaultdict(set)
    for row in json.load(open(mask_path))['retirements']:
        for identifier in row['ids']:
            retired[identifier].add(SLOT[row['edition']])
    runs = defaultdict(lambda: defaultdict(list))
    with open(walls_path) as source, open(out_path, 'w') as out:
        for line in source:
            out.write(line)
            fragment = json.loads(line)
            if fragment['id'] in retired:
                runs[fragment['id']][fragment['first'], fragment['last']].append(fragment)
        for identifier, slots in retired.items():
            drawn = runs[identifier]
            if not drawn:
                # Another rule of the bake retires it in every edition, so a bake without the mask omits it too.
                print(f'{identifier} is drawn in no edition of the tiles; left out', file=sys.stderr)
                continue
            for slot in sorted(slots):
                if any(first <= slot <= last for first, last in drawn):
                    raise ValueError(f'{identifier} is still drawn in {ERA[slot]}')
                period = [run for run in drawn if run[0] <= 5]
                run = (min(period, key=lambda run: min(abs(run[0] - slot), abs(run[1] - slot))) if period
                       else next(run for run in drawn if run[0] <= 7 <= run[1]))
                for fragment in drawn[run]:
                    out.write(json.dumps({**fragment, 'first': slot, 'last': slot}) + '\n')


if __name__ == '__main__':
    main(*sys.argv[1:4])
