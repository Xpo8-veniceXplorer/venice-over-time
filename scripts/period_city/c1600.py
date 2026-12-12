"""Build c. 1600 back from c. 1729 once the bake has drawn the other editions.

The packet (research/data/period-city/c1600.json) dates the changes between 1500 and 1600 and lists the events after
1600 to revert. research/data/period-city/c1600-build.json records the build decisions, and
research/notes/city/period-city-1600.md#how-the-bake-builds-it describes the rule:

- A run that stands in both 1500 and c. 1729 already covers slot 0.5.
- A run that first stands in c. 1729 is extended to slot 0.5, unless it lies mostly inside the site of an event that
  c. 1600 reverts, or of a work under way in 1600.
- Inside a reverted site c. 1600 shows the 1500 state: a run that stands only in 1500 is extended to slot 0.5.
- Inside a work under way nothing of either edition stands in c. 1600, and a site locator marks the works. The
  Procuratie Nuove keep their first ten arcades.

The island areas are built by the same rule from their dated inputs (scripts/period_city/islands.py). The build's
`islands` table decides each dated island event that reaches past 1600: a `revert` gives c. 1600 the 1500 state of the
block groups, kept outlines, surfaces and landmark models it names.
"""

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from shapely import STRtree, make_valid, union_all
from shapely.geometry import LineString, Point, Polygon, shape

from .bake import ATTRIBUTES, event_record
from .slots import SLOT

DATA = Path(__file__).resolve().parents[2] / 'research' / 'data' / 'period-city'
ISLANDS = DATA.parent / 'islands'
PACKET = DATA / 'c1600.json'
BUILD = DATA / 'c1600-build.json'
C1600, EARLY, LATE = SLOT['c1600'], SLOT['1500'], SLOT['c1729']
MIN_AREA = 18
TREATMENTS = {'after', 'revert', 'site', 'partial'}
ISLAND_TREATMENTS = {'after', 'revert', 'partial', 'undrawn'}
# Island events that record a depiction or a presence change nothing that an edition draws.
UNCHANGING = {'depiction', 'presence'}


def load():
    return json.loads(PACKET.read_text(encoding='utf-8')), json.loads(BUILD.read_text(encoding='utf-8'))


def changing(events):
    """The events whose state differs between 1500 and c. 1729, which c. 1600 must decide."""
    return {event_id: event for event_id, event in events.items()
            if EARLY in event['effect']['before'] and LATE in event['effect']['after']}


def treatments(events, packet, build):
    """How c. 1600 treats each event that changes between 1500 and c. 1729: `revert` to the 1500 state at its site,
    mark it as a `site` under way, cut it back (`partial`) or keep the c. 1729 state (`after`)."""
    plan = {}
    reverted = set(packet['revertFromC1729EventIds'])
    for event_id, event in changing(events).items():
        chosen = build['treatments'].get(event_id, {}).get('treatment')
        plan[event_id] = chosen or ('revert' if event_id in reverted else 'after')
        if plan[event_id] not in TREATMENTS:
            raise ValueError(f'{event_id}: unknown c. 1600 treatment {plan[event_id]}')
        # A change that the packet reverts may only be kept with a recorded reason, as for the Ghetto Novissimo.
        if event_id in reverted and plan[event_id] != 'revert' and 'reason' not in build['treatments'][event_id]:
            raise ValueError(f'{event_id}: the packet reverts it, so keeping it needs a reason')
        # A change still under way in 1600 needs a site or a recorded reason.
        if plan[event_id] == 'after' and event['earliest'] <= 1600 < event['latest'] and \
                event_id not in {*packet['otherCompleteEventIds'], *complete(packet)} and \
                'reason' not in build['treatments'].get(event_id, {}):
            raise ValueError(f'{event_id}: under way in 1600 ({event["earliest"]}–{event["latest"]}) without a treatment')
    missing = (reverted | set(build['treatments'])) - set(plan)
    if missing:
        raise ValueError(f'c. 1600 names events that do not change between 1500 and c. 1729: {sorted(missing)}')
    return plan


def complete(packet):
    """The events of the packet's changes that it counts complete in 1600."""
    return {event_id for change in packet['changes'] if change['stateAt1600'] == 'complete'
            for event_id in change.get('eventIds', [])}


def runs(props):
    """A feature's runs. A feature retired from every edition keeps an empty list of variants."""
    if 'ordinary_variants' in props:
        return props['ordinary_variants']
    return [{'first': props['first'], 'last': props['last']}]


def cites(props, event_id):
    return event_id in str(props.get('event_ids') or '').split(',')


def touches(run):
    """Whether a run stands in 1500 or c. 1729."""
    return run['first'] <= LATE and run['last'] >= EARLY


def runs_for_c1600(feature_runs, zone):
    """The runs of a feature once c. 1600 is decided. `zone` is None outside every site, `revert` inside a reverted
    site and `site` inside a work under way or a partial state."""
    revised = []
    for run in feature_runs:
        first, last = run['first'], run['last']
        if first <= EARLY and last >= LATE:
            if zone == 'site':
                revised.extend([dict(run, last=EARLY), dict(run, first=LATE)])
                continue
        elif last == EARLY and first <= EARLY and zone == 'revert':
            run = dict(run, last=C1600)
        elif first == LATE and zone is None:
            run = dict(run, first=C1600)
        revised.append(run)
    return revised


def apply_runs(props, revised):
    if 'ordinary_variants' in props or len(revised) != 1:
        props['ordinary_variants'] = revised
    else:
        props.update(first=revised[0]['first'], last=revised[0]['last'])


def polygonal(geometry):
    geometry = make_valid(geometry)
    if geometry.geom_type in ('Polygon', 'MultiPolygon'):
        return geometry
    parts = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type in ('Polygon', 'MultiPolygon')]
    return union_all(parts) if parts else Polygon()


def share(geometry, site):
    """The share of a feature inside a site: by area for a polygon, by its representative point otherwise."""
    if geometry.geom_type in ('Polygon', 'MultiPolygon') and geometry.area > 0:
        return geometry.intersection(site).area / geometry.area
    return float(site.covers(geometry.representative_point()))


def sites(buildings, periods, context, events, plan, build):
    """The footprint of each reverted, under-way and partial change, in the metric frame: the walls and surfaces that
    cite it in 1500 or c. 1729, the surfaces named after it, its own geometry and the extras that the build lists."""
    project = context.project
    cited = defaultdict(list)
    named = {event_id: event_id for event_id, treatment in plan.items() if treatment != 'after'}
    for item in buildings:
        props = item['properties']
        if props['tier'] != 'wall' or 'island_area' in props or not props.get('event_ids'):
            continue
        if not any(touches(run) for run in runs(props)):
            continue
        for event_id in str(props['event_ids']).split(','):
            if event_id in named:
                cited[event_id].append(polygonal(project(shape(item['geometry']))))
    for item in periods:
        props = item['properties']
        if props['first'] > LATE:
            continue
        for event_id in named:
            if props['id'] == f'{event_id}-before' or props['id'].startswith(f'{event_id}-site'):
                cited[event_id].append(polygonal(project(shape(item['geometry']))))
    footprints = {}
    for event_id in named:
        treatment = build['treatments'].get(event_id, {})
        parts = list(cited[event_id])
        if 'surfaces' in treatment:
            # A band drawn from its own surfaces, such as the sacche behind the Fondamente Nove.
            parts = [polygonal(project(shape(item['geometry']))) for item in periods
                     if item['properties']['id'] in treatment['surfaces']]
        else:
            for ref in events[event_id]['geometryRef']:
                for way in ref.get('ways', []) if ref['type'] == 'osm' else []:
                    course = context.course(way)
                    if course is not None:
                        parts.append(polygonal(course))
                if ref['type'] == 'epfl-1808':
                    parts.extend(context.epfl[item['id']][1] for item in ref['features'] if item['id'] in context.epfl)
                if ref['type'] == 'polygon':
                    parts.append(project(Polygon(ref['coordinates'])))
        if treatment.get('walls'):
            parts.extend(polygonal(project(shape(item['geometry']))) for item in buildings
                         if item['properties']['tier'] == 'wall' and item['properties']['building_id'] in treatment['walls'])
        footprint = union_all([part.buffer(0) for part in parts if not part.is_empty])
        if treatment.get('kind') == 'reclaimed':
            # The reclaimed ground ends at the quay c. 1729 draws, and the rii that reach that quay stay open: the band is
            # the ground c. 1729 draws behind its quay, not the 1500 water polygon, which runs on into the lagoon.
            water = union_all([context.modern_water, *[polygonal(project(shape(item['geometry']))) for item in periods
                               if item['properties']['kind'] == 'water' and any(run['first'] <= LATE <= run['last']
                                                                               for run in runs(item['properties']))]])
            footprint = polygonal(footprint.difference(water))
        if footprint.is_empty:
            continue
        footprints[event_id] = footprint
    return footprints


def year(value):
    """The year of an island event's date, which the event files give as a number, a year or an ISO date."""
    match = re.match(r'\d{4}', str(value)) if value is not None else None
    return int(match.group()) if match else None


def island_decisions(build, inputs, events_of=None):
    """The c. 1600 decision for each island event, by area. Every event of an area with a 1500 or c. 1729 input whose
    dates reach past 1600 and begin by 1729 must be decided, other than a depiction or a record of presence. The build's
    `unlisted` rows decide the changes between 1500 and c. 1729 that the area's input dates but no event row records,
    such as a bell tower dated in a height note; they join the decisions under their own ids."""
    events_of = events_of or (lambda area: json.loads((ISLANDS / f'{area}-events.json').read_text())['events'])
    listed = build['islands']['events']
    unlisted = build['islands'].get('unlisted', {})
    decided = {area: {**listed.get(area, {}), **unlisted.get(area, {})} for area in sorted({*listed, *unlisted})}
    for area, rows in decided.items():
        for event_id, row in rows.items():
            if row['treatment'] not in ISLAND_TREATMENTS:
                raise ValueError(f'{area} {event_id}: unknown c. 1600 treatment {row["treatment"]}')
            needed = 'note' if row['treatment'] in ('revert', 'partial') else 'reason'
            if needed not in row:
                raise ValueError(f'{area} {event_id}: a {row["treatment"]} decision needs a {needed}')
            if event_id in unlisted.get(area, {}) and row['treatment'] not in ('revert', 'partial'):
                raise ValueError(f'{area} {event_id}: an unlisted change is recorded only to revert it or draw it in part')
    for area, data in inputs.items():
        editions = data['editions']
        if '1500' not in editions and 'c1729' not in editions:
            continue
        known = set()
        for event in events_of(area):
            known.add(event['id'])
            if event['kind'] in UNCHANGING:
                continue
            earliest, latest = year(event.get('earliest')), year(event.get('latest'))
            start = earliest if earliest is not None else latest
            end = latest if latest is not None else earliest
            if start is not None and start <= 1729 and end > 1600 and event['id'] not in decided.get(area, {}):
                raise ValueError(f'{area} {event["id"]}: dated {earliest}–{latest} without a c. 1600 decision')
        unknown = set(listed.get(area, {})) - known
        if unknown:
            raise ValueError(f'{area}: c. 1600 decides events the area does not record: {sorted(unknown)}')
        twice = set(unlisted.get(area, {})) & known
        if twice:
            raise ValueError(f'{area}: unlisted changes that an event row records: {sorted(twice)}')
        for event_id, row in decided.get(area, {}).items():
            late = editions.get('c1729', {})
            named = {'blockGroups': {item['id'] for item in late.get('blockGroups', [])}, 'keep': set(late.get('keep', [])),
                     'surfaces': {item['id'] for item in late.get('surfaces', [])},
                     'landmarks': set(late.get('landmarks', {})) | set(editions.get('1500', {}).get('landmarks', {}))}
            for key, names in named.items():
                missing = set(row.get(key, [])) - names
                if missing:
                    raise ValueError(f'{area} {event_id}: c. 1729 has no {key} {sorted(missing)}')
    return decided


def island_landmarks(decided, inputs):
    """The landmark states of each island area in c. 1600: those of c. 1729, with the 1500 state, or none, where c. 1600
    reverts a later change, and the state a partial decision names."""
    states = {}
    for area, data in inputs.items():
        editions = data['editions']
        if 'c1729' not in editions:
            continue
        reverted = {name for row in decided.get(area, {}).values() if row['treatment'] == 'revert'
                    for name in row.get('landmarks', [])}
        early = editions.get('1500', {}).get('landmarks', {})
        late = editions['c1729'].get('landmarks', {})
        chosen = {name: early.get(name) if name in reverted else state for name, state in late.items()}
        # A partial decision names the state c. 1600 draws, which neither neighbour draws.
        for row in decided.get(area, {}).values():
            if row['treatment'] == 'partial':
                chosen.update(row['landmarks'])
        states[area] = {name: state for name, state in sorted(chosen.items()) if state is not None}
    return states


def island_sites(decided, inputs, buildings, project):
    """The footprint of each reverted island change in the metric frame: the c. 1729 block groups, kept outlines and
    surfaces it names."""
    footprints = {}
    for area, rows in decided.items():
        late = inputs[area]['editions'].get('c1729', {})
        for event_id, row in rows.items():
            if row['treatment'] != 'revert':
                continue
            parts = [polygonal(project(shape(item['geometry']))) for item in late.get('blockGroups', [])
                     if item['id'] in row.get('blockGroups', [])]
            parts += [polygonal(project(shape(item['geometry']))) for item in late.get('surfaces', [])
                      if item['id'] in row.get('surfaces', [])]
            parts += [polygonal(project(shape(item['geometry']))) for item in buildings
                      if item['properties'].get('island_area') == area and item['properties']['building_id'] in row.get('keep', [])]
            footprint = union_all([part.buffer(0) for part in parts if not part.is_empty])
            if not footprint.is_empty:
                footprints[f'{area}/{event_id}'] = footprint
    return footprints


def landmark_sites(context, build, cutouts):
    project = context.project
    return {site_id: union_all([project(shape(cutouts[name]['polygon'])) for name in row['cutouts']])
            for site_id, row in build['landmarkReverts'].items()}


def arcade_band(main_range, arcades, bay):
    """The ground within `arcades` bays of the east end of a range, measured along its long axis and reaching far
    enough across it to take in the rear ranges."""
    corners = list(main_range.minimum_rotated_rectangle.exterior.coords)[:4]
    _, index = max((LineString([corners[i], corners[(i + 1) % 4]]).length, i) for i in range(4))
    (ax, ay), (bx, by) = corners[index], corners[(index + 1) % 4]
    length = ((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5
    ux, uy = (bx - ax) / length, (by - ay) / length
    if ux < 0:
        ux, uy = -ux, -uy
    nx, ny = -uy, ux
    end = max(x * ux + y * uy for x, y in main_range.exterior.coords)
    start, stop, reach = end - arcades * bay, end + 50, 200

    def at(along, across):
        return along * ux + across * nx, along * uy + across * ny
    return Polygon([at(start, reach), at(stop, reach), at(stop, -reach), at(start, -reach)])


def outcome(before, after):
    """How a feature's runs changed for c. 1600."""
    if any(run['first'] <= C1600 <= run['last'] for run in after):
        if any(run['first'] <= EARLY and run['last'] >= LATE for run in before):
            return 'spans'
        return 'from-c1729' if any(run['first'] == C1600 for run in after) else 'from-1500'
    return 'left-out'


def without_c1600(run):
    """The parts of a run outside slot 0.5."""
    if not run['first'] <= C1600 <= run['last']:
        return [run]
    return [dict(run, last=EARLY)] * (run['first'] <= EARLY) + [dict(run, first=LATE)] * (run['last'] >= LATE)


def early_only(props):
    """Whether a piece has a run that stands in 1500 and ends there."""
    return any(run['first'] <= EARLY and run['last'] == EARLY for run in runs(props))


def keep_early(pieces):
    """Extend to slot 0.5 the 1500 runs of a unit's pieces: its wall and the roof and ridge pieces drawn with it."""
    for piece in pieces:
        before = runs(piece['properties'])
        revised = [dict(run, last=C1600) if run['first'] <= EARLY and run['last'] == EARLY else run for run in before]
        if revised != before:
            apply_runs(piece['properties'], revised)


def standing_index(buildings, project):
    """The city walls standing in c. 1600, as (tree, building IDs, geometries) in the metric frame."""
    ids, shapes = [], []
    for item in buildings:
        props = item['properties']
        if props['tier'] == 'wall' and 'island_area' not in props and any(run['first'] <= C1600 <= run['last'] for run in runs(props)):
            ids.append(props['building_id'])
            shapes.append(make_valid(project(shape(item['geometry']))))
    return STRtree(shapes), ids, shapes


def clear_of_others(pieces, index, project):
    """Whether a unit's 1500 wall pieces stand clear of every other unit's wall standing in c. 1600, so that keeping
    them adds no overlap that c. 1729 does not draw."""
    tree, ids, shapes = index
    unit = pieces[0]['properties']['building_id']
    mine = union_all([make_valid(project(shape(piece['geometry']))) for piece in pieces if piece['properties']['tier'] == 'wall'])
    return not any(ids[i] != unit and shapes[i].intersection(mine).area > 2 for i in tree.query(mine, predicate='intersects'))


def nested(buildings, project, threshold):
    """Take slot 0.5 from a unit's c. 1729 piece lying at least `threshold` inside the unit's 1500 state, which c. 1600
    already draws, with its roof and ridge pieces. Returns the building IDs."""
    units = defaultdict(list)
    for item in buildings:
        if 'island_area' not in item['properties']:
            units[item['properties']['building_id']].append(item)
    found = []
    for unit, pieces in units.items():
        standing = [(piece, run) for piece in pieces for run in runs(piece['properties']) if run['first'] <= C1600 <= run['last']]
        early = [piece for piece, run in standing if piece['properties']['tier'] == 'wall' and run['first'] <= EARLY]
        late = [(piece, run) for piece, run in standing if piece['properties']['tier'] == 'wall' and run['first'] == C1600
                and run['last'] >= LATE]
        if not early or not late:
            continue
        old = union_all([make_valid(project(shape(piece['geometry']))) for piece in early])
        for piece, run in late:
            geometry = make_valid(project(shape(piece['geometry'])))
            if geometry.area and geometry.intersection(old).area / geometry.area >= threshold:
                span = (run['first'], run['last'])
                for other in pieces:
                    if any((r['first'], r['last']) == span for r in runs(other['properties'])):
                        apply_runs(other['properties'], [part for r in runs(other['properties']) for part in without_c1600(r)])
                found.append(unit)
    return sorted(set(found))


def origin(pieces, run, geometry, project):
    """Where a wall standing in c. 1600 comes from, for its card (src/c1600-cards.js): `both` editions in one form, `1500`
    kept inside a later change's site, `twin` carried back from c. 1729 on the outline 1500 draws too, or `c1729` alone."""
    if run['first'] <= EARLY and run['last'] >= LATE:
        return 'both'
    if run['last'] == C1600:
        return '1500'
    for piece in pieces:
        if piece['properties']['tier'] == 'wall' and early_only(piece['properties']):
            old = make_valid(project(shape(piece['geometry'])))
            if old.symmetric_difference(geometry).area <= 0.05 * geometry.area:
                return 'twin'
    return 'c1729'


KEEP = ('height_source', 'facade_type', 'ridge_deg', 'parcel_id', 'height_method', 'roof_form', 'roof_rise', 'event_ids',
        'island_area')


def draw_alone(building, polygon, variant, grades, **marks):
    """Draw a piece of a wall in c. 1600 alone, with its grades and the marks its card reads."""
    building(C1600, C1600, polygon, variant['height'], variant['tone'], variant['building_id'],
             polygon.representative_point(), base=variant.get('base', 0), wall_decimals=7,
             **({'evidence_id': variant['evidence_id']} if 'evidence_id' in variant else {}),
             **{f'{attribute}_grade': grades[attribute] for attribute in ATTRIBUTES},
             **{name: variant[name] for name in KEEP if variant.get(name) is not None}, **marks)


def regrade(buildings, project, building, overrides):
    """Draw in c. 1600 alone, with c. 1600's grades, each wall that its c. 1600 card grades otherwise, so that the grade
    view reads what the card says: a date of A or B, which the card caps at C, and the grades the build sets for c. 1600,
    such as Ca' Vendramin's footprint. Returns the building IDs."""
    pieces = defaultdict(list)
    for item in buildings:
        pieces[item['properties']['building_id']].append(item)
    found = []
    for item in list(buildings):
        props = item['properties']
        if props['tier'] != 'wall':
            continue
        here = [run for run in runs(props) if run['first'] <= C1600 <= run['last']]
        if not here or (here[0]['first'] == C1600 and here[0]['last'] == C1600):
            continue
        variant = {**props, **{name: value for name, value in here[0].items() if name not in ('first', 'last')}}
        grades = {attribute: variant.get(f'{attribute}_grade', 'C') for attribute in ATTRIBUTES}
        regraded = dict(grades, date='C' if grades['date'] in ('A', 'B') else grades['date'])
        for prefix, row in overrides.items():
            if str(props['building_id']).startswith(prefix):
                regraded.update(row['grades'])
        if regraded == grades:
            continue
        geometry = make_valid(project(shape(item['geometry'])))
        source = origin(pieces[props['building_id']], here[0], geometry, project)
        span = (here[0]['first'], here[0]['last'])
        for piece in pieces[props['building_id']]:
            if any((run['first'], run['last']) == span for run in runs(piece['properties'])):
                apply_runs(piece['properties'], [part for run in runs(piece['properties']) for part in without_c1600(run)])
        for polygon in getattr(geometry, 'geoms', [geometry]):
            if polygon.geom_type == 'Polygon' and polygon.area >= MIN_AREA:
                draw_alone(building, polygon, variant, regraded, c1600_from=source, c1600_reason='graded')
        found.append(props['building_id'])
    return sorted(set(found))


def card_index(buildings, surfaces, project, kept, reasons):
    """What c. 1600's cards need beyond a wall's own run (src/c1600-cards.js): the walls carried back from c. 1729 that
    1500 does not draw on the same outline, why each wall kept from 1500 keeps that state, and the kind and run of each
    surface standing in c. 1600."""
    pieces = defaultdict(list)
    for item in buildings:
        pieces[item['properties']['building_id']].append(item)
    not_twins = set()
    for item in buildings:
        props = item['properties']
        if props['tier'] != 'wall':
            continue
        for run in runs(props):
            if run['first'] == C1600 and run['last'] >= LATE:
                geometry = make_valid(project(shape(item['geometry'])))
                if origin(pieces[props['building_id']], run, geometry, project) != 'twin':
                    not_twins.add(props['building_id'])
    standing = {}
    for item in surfaces:
        props = item['properties']
        for run in runs(props):
            if run['first'] <= C1600 <= run['last']:
                standing[props['id']] = [props['kind'], run['first'], run['last']]
    return dict(
        note={'en': 'Written by the bake for c. 1600’s cards (scripts/period_city/c1600.py): the walls carried back from c. 1729 that 1500 does not draw on the same outline, why each wall kept from 1500 keeps that state, and the kind and run of each surface standing in c. 1600.',
              'it': 'Scritto dalla cottura per le schede del 1600 circa (scripts/period_city/c1600.py): i muri riportati dal 1729 circa che il 1500 non disegna sulla stessa sagoma, perché ogni muro mantenuto dal 1500 conserva quello stato, e il tipo e l’intervallo di ogni superficie presente nel 1600 circa.'},
        notTwins=sorted(not_twins), kept=dict(sorted(kept.items())), reasons=dict(sorted(reasons.items())),
        surfaces=dict(sorted(standing.items())))


def give_way(buildings, project, building, water, cuts, threshold, reclaimed=None, index=None):
    """Take slot 0.5 from each city wall that stands then and also in another edition, with its roof and ridge pieces,
    where it lies at least `threshold` in `water`, and draw in c. 1600 alone the part of it outside `cuts` where it
    reaches into them. A wall that reaches into the `reclaimed` band gives way to its unit's 1500 state instead, where
    that lies outside the band. Returns the building IDs left out, cut back and kept in their 1500 state."""
    pieces = defaultdict(list)
    for item in buildings:
        pieces[item['properties']['building_id']].append(item)
    reclaimed = reclaimed if reclaimed is not None else Polygon()
    result = {'water': [], 'cut': [], 'early': []}
    for item in list(buildings):
        props = item['properties']
        if props['tier'] != 'wall' or 'island_area' in props:
            continue
        here = [run for run in runs(props) if run['first'] <= C1600 <= run['last']]
        if not here or (here[0]['first'] == C1600 and here[0]['last'] == C1600):
            continue
        geometry = make_valid(project(shape(item['geometry'])))
        if geometry.is_empty or geometry.area == 0:
            continue
        wet = geometry.intersects(water) and geometry.intersection(water).area / geometry.area >= threshold
        reached = not wet and geometry.intersects(cuts) and geometry.intersection(cuts).area > 1
        if not (wet or reached):
            continue
        span = (here[0]['first'], here[0]['last'])
        for piece in pieces[props['building_id']]:
            if any((run['first'], run['last']) == span for run in runs(piece['properties'])):
                apply_runs(piece['properties'], [part for run in runs(piece['properties']) for part in without_c1600(run)])
        if wet:
            result['water'].append(props['building_id'])
            continue
        early = [piece for piece in pieces[props['building_id']] if early_only(piece['properties'])]
        outside = [piece for piece in early if piece['properties']['tier'] == 'wall'
                   and make_valid(project(shape(piece['geometry']))).intersection(reclaimed).area <= 1]
        if not reclaimed.is_empty and geometry.intersection(reclaimed).area > 1 and outside \
                and (index is None or clear_of_others(early, index, project)):
            keep_early(early)
            result['early'].append(props['building_id'])
            continue
        result['cut'].append(props['building_id'])
        variant = {**props, **{name: value for name, value in here[0].items() if name not in ('first', 'last')}}
        grades = {attribute: variant.get(f'{attribute}_grade', 'C') for attribute in ATTRIBUTES}
        # Its card caps the date at C, as for every wall carried into c. 1600 (src/c1600-cards.js).
        grades['date'] = 'C' if grades['date'] in ('A', 'B') else grades['date']
        source = origin(pieces[props['building_id']], here[0], geometry, project)
        reason = 'band' if not reclaimed.is_empty and geometry.intersection(reclaimed).area > 1 else 'facade'
        rest = geometry.difference(cuts)
        for polygon in getattr(rest, 'geoms', [rest]):
            if polygon.geom_type == 'Polygon' and polygon.area >= MIN_AREA:
                draw_alone(building, polygon, variant, grades, c1600_from=source, c1600_reason=reason)
    return {key: sorted(set(value)) for key, value in result.items()}


def derive(buildings, periods, context, evidence, building, feature, cutouts, surface_rows, island_periods=(), island_inputs=None):
    """Give slot 0.5 to the runs that stand in c. 1600, draw the partial states and mark the sites. `building` and
    `feature` are the bake's wall and GeoJSON writers. `island_periods` are the island areas' dated surfaces and
    `island_inputs` their dated inputs (scripts/period_city/islands.py). Returns the bake record, and adds the site rows
    to `surface_rows` (research/data/period-city/event-surfaces.json)."""
    packet, build = load()
    events = context.events
    plan = treatments(events, packet, build)
    footprints = sites(buildings, periods, context, events, plan, build)
    reverted = {event_id: footprint for event_id, footprint in footprints.items() if plan[event_id] == 'revert'}
    reverted.update(landmark_sites(context, build, cutouts))
    island_inputs = island_inputs or {}
    decided = island_decisions(build, island_inputs)
    reverted.update(island_sites(decided, island_inputs, buildings, context.project))
    marked = {event_id: footprint for event_id, footprint in footprints.items() if plan[event_id] in ('site', 'partial')}
    zones = [(event_id, 'revert', footprint) for event_id, footprint in sorted(reverted.items())] + \
            [(event_id, 'site', footprint) for event_id, footprint in sorted(marked.items())]
    tree = STRtree([footprint for _, _, footprint in zones])
    threshold = build['siteShare']
    counts = defaultdict(Counter)

    def zone_of(geometry):
        best, chosen = 0, (None, None)
        for index in tree.query(geometry, predicate='intersects'):
            event_id, kind, footprint = zones[index]
            value = share(geometry, footprint)
            if value > best:
                best, chosen = value, (event_id, kind)
        return chosen if best >= threshold else (None, None)

    project = context.project
    partial_walls = []
    island_walls = defaultdict(Counter)
    zoned = {}
    kept = {}
    for item in buildings:
        props = item['properties']
        before = runs(props)
        if not any(touches(run) for run in before):
            continue
        geometry = make_valid(project(shape(item['geometry'])))
        event_id, kind = zone_of(geometry)
        zoned[id(item)] = (event_id, before)
        revised = runs_for_c1600(before, kind)
        if props['tier'] == 'wall' and kind == 'revert' and any(run['last'] == C1600 for run in revised):
            kept[props['building_id']] = event_id
        if revised != before:
            apply_runs(props, revised)
        if props['tier'] == 'wall' and 'island_area' in props:
            island_walls[props['island_area']][outcome(before, revised)] += 1
        elif props['tier'] == 'wall':
            counts[event_id or 'outside-sites'][outcome(before, revised)] += 1
            if kind == 'site' and plan.get(event_id) == 'partial' and any(run['first'] <= LATE <= run['last'] for run in before):
                partial_walls.append((item, geometry))
    # Water and ground that stand in both editions persist through a work under way, so a site changes no surface.
    surfaces_extended = {}
    for item in [*periods, *island_periods]:
        props = item['properties']
        before = runs(props)
        if not any(touches(run) for run in before):
            continue
        event_id, kind = zone_of(make_valid(project(shape(item['geometry']))))
        if kind == 'site':
            continue
        revised, = runs_for_c1600(before, kind)
        if revised != before[0]:
            surfaces_extended[(props['id'], props['first'], props['last'])] = revised
            props.update(first=revised['first'], last=revised['last'])
    for row in surface_rows:
        revised = surfaces_extended.get((row['id'], row['first'], row['last']))
        if revised:
            row.update(first=revised['first'], last=revised['last'])

    # The Procuratie Nuove: the first ten arcades of the c. 1729 range stand; the rest of the works is a site.
    procuratie = build['treatments']['procuratie-nuove-built']
    main, = (make_valid(project(shape(item['geometry']))) for item in buildings
             if item['properties']['tier'] == 'wall' and item['properties']['building_id'] == procuratie['mainRange']
             and item['properties']['first'] <= LATE <= item['properties']['last'])
    band = arcade_band(main, procuratie['arcades'], procuratie['bayMetres'])
    record = evidence.event(events['procuratie-nuove-built'])
    for source in procuratie['sourceIds']:
        evidence.source(source)
    standing = []
    for item, geometry in partial_walls:
        props = item['properties']
        if props['tier'] != 'wall':
            continue
        part = geometry.intersection(band)
        if part.area < MIN_AREA:
            continue
        standing.append(part)
        base_record = evidence.records.get(props.get('evidence_id'), {'sources': {}})
        sources = {attribute: sorted(set(base_record['sources'].get(attribute, []))) for attribute in ATTRIBUTES}
        for attribute in ('footprint', 'date'):
            sources[attribute] = sorted({*sources[attribute], *procuratie['sourceIds'], f'period-city-event-{record}'})
        key = evidence.registered('n', 'event', procuratie['note'], sources)
        keep = {name: value for name, value in props.items() if name in (
            'height_source', 'facade_type', 'ridge_deg', 'parcel_id', 'height_method', 'roof_form', 'roof_rise')}
        for polygon in getattr(part, 'geoms', [part]):
            if polygon.geom_type == 'Polygon' and polygon.area >= MIN_AREA:
                building(C1600, C1600, polygon, props['height'], props['tone'], props['building_id'],
                         polygon.representative_point(), base=props.get('base', 0), wall_decimals=7,
                         evidence_id=key, event_ids='procuratie-nuove-built',
                         **{f'{attribute}_grade': 'C' for attribute in ATTRIBUTES}, **keep)
        counts['procuratie-nuove-built']['ten-arcades'] += 1

    def mark(site_id, event_id, kind, geometry, note, grades, sources=()):
        periods.append(feature(geometry, id=site_id, kind=kind, first=C1600, last=C1600))
        row = dict(event_record(context, event_id, site_id, kind, C1600, C1600, note), grades=grades)
        if sources:
            row['footprintSourceIds'] = [*row.get('footprintSourceIds', []), *sources]
        surface_rows.append(row)
        evidence.event(events[event_id])

    site_grades = dict(position='C', footprint='C', height='N', roof='N', appearance='N')
    for event_id, footprint in sorted(marked.items()):
        treatment = build['treatments'][event_id]
        grades = treatment.get('grades', dict(site_grades, date=events[event_id]['dateGrade']))
        if plan[event_id] == 'partial':
            works = footprint.difference(union_all(standing).buffer(0.5)) if standing else footprint
            mark(f'{event_id}-site-c1600', event_id, 'site-locator', works, treatment['siteNote'], grades)
        else:
            mark(f'{event_id}-site-c1600', event_id, treatment.get('kind', 'site-locator'), footprint, treatment['note'], grades,
                 treatment.get('sourceIds', ()))
    # The dated changes that c. 1600's cards show on the walls of the parcels their rows name (src/c1600-cards.js).
    for event_id in sorted(build.get('cardEvents', {}).get('events', {})):
        evidence.event(events[event_id])

    strips = []
    for event_id, treatment in sorted(build['treatments'].items()):
        locator = treatment.get('locator')
        if not locator:
            continue
        # A strip across the whole front of the event's outline, on the side of its rectangle facing the named place, such
        # as San Giorgio's front towards the basin, as deep as the build gives.
        outline = union_all([context.course(way) for ref in events[event_id]['geometryRef'] for way in ref.get('ways', [])])
        corners = list(outline.minimum_rotated_rectangle.exterior.coords)[:4]
        towards = project(Point(*locator['towards']))
        side = min((LineString([corners[i], corners[(i + 1) % 4]]) for i in range(4)), key=towards.distance)
        strip = polygonal(outline.intersection(side.buffer(locator['depthMetres'], cap_style='flat')))
        strips.append(strip)
        mark(locator['id'], event_id, 'site-locator', strip, locator['note'], locator['grades'])

    # c. 1600 alone: a wall that also stands in 1500 or c. 1729 is left out where it stands at least half in open water
    # that c. 1600 draws, and cut back where it reaches into the bare reclaimed band or a façade's works strip.
    water = union_all([polygonal(project(shape(item['geometry']))) for item in [*periods, *island_periods]
                       if item['properties']['kind'] == 'water' and item['properties']['first'] <= C1600 <= item['properties']['last']])
    reclaimed_ids = {event_id for event_id in marked if build['treatments'][event_id].get('kind') == 'reclaimed'}
    reclaimed = union_all([marked[event_id] for event_id in reclaimed_ids])
    # A unit whose c. 1729 state lies mostly in the reclaimed band, while its 1500 outline lies outside every site, keeps
    # its 1500 state: the old house stood behind the new ground.
    units = defaultdict(list)
    for item in buildings:
        if 'island_area' not in item['properties']:
            units[item['properties']['building_id']].append(item)
    kept_early = []
    index = standing_index(buildings, project)
    for unit, pieces in units.items():
        walls = [piece for piece in pieces if piece['properties']['tier'] == 'wall']
        if any(run['first'] <= C1600 <= run['last'] for piece in walls for run in runs(piece['properties'])):
            continue
        banded = any(zoned.get(id(piece), (None, []))[0] in reclaimed_ids
                     and any(run['first'] <= LATE <= run['last'] for run in zoned[id(piece)][1]) for piece in walls)
        early = [piece for piece in pieces if id(piece) in zoned and zoned[id(piece)][0] is None and early_only(piece['properties'])]
        if banded and any(piece['properties']['tier'] == 'wall' for piece in early) and clear_of_others(early, index, project):
            keep_early(early)
            kept_early.append(unit)
    trimmed = give_way(buildings, project, building, water, union_all([reclaimed, *strips]), threshold, reclaimed, index)
    trimmed['early'] = sorted({*trimmed['early'], *kept_early})
    trimmed['nested'] = nested(buildings, project, threshold)
    trimmed['graded'] = regrade(buildings, project, building, build.get('c1600Grades', {}))
    for unit in trimmed['early']:
        kept[unit] = 'band'

    def island_event(key):
        area, _, event_id = key.partition('/')
        if not event_id or area not in island_inputs:
            return None
        found = [event for event in json.loads((ISLANDS / f'{area}-events.json').read_text())['events'] if event['id'] == event_id]
        return found and {'title': found[0]['label'], 'earliest': year(found[0].get('earliest')), 'latest': year(found[0].get('latest'))}

    def reason(key):
        if key == 'band':
            return {'en': 'its c. 1729 successor reaches into the Fondamente Nove band, ground filled only from 1588 and still bare in 1600 (fondamente-nove-sacche-filled), while this house stands behind the band on the old land',
                    'it': 'il suo successore del 1729 circa entra nella fascia delle Fondamente Nove, terreno interrato solo dal 1588 e ancora nudo nel 1600 (fondamente-nove-sacche-filled), mentre questa casa sta dietro la fascia, sul terreno antico'}
        event = events.get(key) or build['landmarkReverts'].get(key) or island_event(key) or {}
        years = '–'.join(str(value) for value in dict.fromkeys([event.get('earliest'), event.get('latest')]) if value is not None)
        title = event.get('title') or {'en': key, 'it': key}
        return {'en': f"the site belongs to a change dated after 1600, {title['en']} ({years}, {key})" if years
                else f'the site belongs to a change dated after 1600 ({key})',
                'it': f"il sito appartiene a un cambiamento datato dopo il 1600, {title['it']} ({years}, {key})" if years
                else f'il sito appartiene a un cambiamento datato dopo il 1600 ({key})'}
    cards = card_index(buildings, [*periods, *island_periods], project, kept, {key: reason(key) for key in set(kept.values())})
    (DATA / 'c1600-cards.json').write_text(json.dumps(cards, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')

    return dict(
        rule=build['rule'],
        treatments=dict(sorted(plan.items())),
        sites={event_id: round(footprint.area) for event_id, footprint in sorted(footprints.items())},
        landmarkReverts=sorted(build['landmarkReverts']),
        walls={key: dict(sorted(value.items())) for key, value in sorted(counts.items())},
        surfacesBuiltBack=sorted({key[0] for key in surfaces_extended}),
        gaveWay=trimmed,
        islands={area: dict(
            events={event_id: row['treatment'] for event_id, row in sorted(decided.get(area, {}).items())},
            landmarks=landmarks,
            walls=dict(sorted(island_walls[area].items())),
        ) for area, landmarks in sorted(island_landmarks(decided, island_inputs).items())},
    )
