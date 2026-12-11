"""Classify why each sampled 1997 and Today wall without linked CTRN eaves has none.

Run from the repository root after `npm run build`:

    node scripts/check-sampled-eaves.mjs dist > <staging>/eaves.json
    PYTHONDONTWRITEBYTECODE=1 uv run --python 3.13 --with 'shapely==2.2.0' python -m scripts.check_unlinked_eaves <staging>/eaves.json

It prints the walls by edition, cause and published height method as JSON. A record counts as near a wall when it
intersects the wall's pipeline footprint grown by the pipeline's 1.5 m vertex tolerance.
"""

from collections import Counter
import json
from subprocess import check_output
import sys

from shapely import STRtree

from scripts.period_city import modern

CAUSES = (
    'own-record',  # a dated record or landmark model supplies the height (Pescheria 1997, San Giorgio campanile)
    'kept-own-record',  # a wall with its own card, frontage or hold keeps its massing (modernKept)
    'tall-part-rule',  # a tower or part tagged at least 20 m keeps its tag over the records centred in it
    'aerial-check',  # the 1997 aerial check finds the outline changed or inconclusive, so the carry-back is dropped
    'unattached-record-nearby',  # a record near the wall has its centroid in a lane, court, the water or on a shared wall
    'neighbour-records-only',  # every record near the wall is centred in a neighbouring component
    'no-record-nearby',  # no CTRN record lies within 1.5 m of the wall
)


def cause(*, stock, kept, tall, aerial, places):
    """The first cause that applies. `places` lists where each nearby record is centred: 'this', 'other' or 'none'."""
    if not stock:
        return 'own-record'
    if kept:
        return 'kept-own-record'
    if tall and 'this' in places:
        return 'tall-part-rule'
    if aerial in ('changed', 'inconclusive') and 'this' in places:
        return 'aerial-check'
    if 'this' in places:
        raise ValueError('A record centred in the wall should have linked it')
    if 'none' in places:
        return 'unattached-record-nearby'
    return 'neighbour-records-only' if places else 'no-record-nearby'


def record_places(key, pool, tree, keys, records, spatial):
    footprint = pool[key]
    places = []
    for index in spatial.query(footprint.buffer(modern.VERTEX_TOLERANCE), predicate='intersects'):
        hits = tree.query(records[index][0].centroid, predicate='within')
        places.append('none' if len(hits) != 1 else 'this' if keys[hits[0]] == key else 'other')
    return places


def classify(results):
    extract = json.loads(check_output(['node', str(modern.ROOT / 'scripts/city-extract.mjs')], cwd=modern.ROOT))
    buildings = modern.stock(extract)
    packet = modern.read_json(modern.OUTPUT / 'post-1997.json')
    omitted = {key for row in packet['entries'] if row['action'] in ('omit', 'handled-by-bake') for key in row['buildingIds']}
    historical = modern.historical_stock(buildings, packet, omitted)[0]
    osm = modern.read_gzip(modern.OUTPUT / 'osm-tags.json.gz')
    kept = modern.read_json(modern.OUTPUT / 'bake-overrides.json')['modernKept']
    aerial = {row['buildingId']: row['result'] for row in modern.read_json(modern.OUTPUT / '1997-aerial-checks.json')['buildings']}
    records = list(modern.bake.survey_records(modern.bake.project))
    spatial = STRtree([geometry for geometry, _ in records])
    pools = {}
    for era, pool in (('today', buildings), ('1997', historical)):
        pools[era] = (pool, STRtree(list(pool.values())), list(pool))
    rows = []
    for row in results:
        if 'sourceId' in row:
            continue
        pool, tree, keys = pools[row['edition']]
        stock = row['id'] in pool and row['method'] != 'san-giorgio-1970-local-model'
        places = record_places(row['id'], pool, tree, keys, records, spatial) if stock else []
        rows.append(dict(edition=row['edition'], id=row['id'], method=row['method'], grade=row['grade'], cause=cause(
            stock=stock, kept=row['id'] in kept[row['edition']], tall=modern.tall_part(osm.get(row['id'], {})),
            aerial=aerial.get(row['id']) if row['edition'] == '1997' else None, places=places)))
    return rows


def summary(rows):
    output = {}
    for era in ('1997', 'today'):
        selected = [row for row in rows if row['edition'] == era]
        output[era] = dict(unlinked=len(selected), grades=dict(Counter(row['grade'] for row in selected)), causes={
            name: dict(walls=sum(row['cause'] == name for row in selected),
                       methods=dict(Counter(row['method'] for row in selected if row['cause'] == name)))
            for name in CAUSES if any(row['cause'] == name for row in selected)})
    return output


if __name__ == '__main__':
    with open(sys.argv[1]) as source:
        report = json.load(source)
    rows = classify(report['results'])
    print(json.dumps(dict(run=report['run'], editions=summary(rows), walls=rows), indent=2))
