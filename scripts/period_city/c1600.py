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

Only city features are derived. The island areas have no c. 1600 input, so they are left as the slot arithmetic gives.
"""

import json
from collections import Counter, defaultdict
from pathlib import Path

from shapely import STRtree, make_valid, union_all
from shapely.geometry import LineString, Point, Polygon, shape

from .bake import ATTRIBUTES, event_record
from .slots import SLOT

DATA = Path(__file__).resolve().parents[2] / 'research' / 'data' / 'period-city'
PACKET = DATA / 'c1600.json'
BUILD = DATA / 'c1600-build.json'
C1600, EARLY, LATE = SLOT['c1600'], SLOT['1500'], SLOT['c1729']
MIN_AREA = 18
TREATMENTS = {'after', 'revert', 'site', 'partial'}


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
        if footprint.is_empty:
            continue
        footprints[event_id] = footprint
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


def derive(buildings, periods, context, evidence, building, feature, cutouts, surface_rows):
    """Give slot 0.5 to the runs that stand in c. 1600, draw the partial states and mark the sites. `building` and
    `feature` are the bake's wall and GeoJSON writers. Returns the bake record, and adds the site rows to
    `surface_rows` (research/data/period-city/event-surfaces.json)."""
    packet, build = load()
    events = context.events
    plan = treatments(events, packet, build)
    footprints = sites(buildings, periods, context, events, plan, build)
    reverted = {event_id: footprint for event_id, footprint in footprints.items() if plan[event_id] == 'revert'}
    reverted.update(landmark_sites(context, build, cutouts))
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
    for item in buildings:
        props = item['properties']
        if 'island_area' in props:
            continue
        before = runs(props)
        if not any(touches(run) for run in before):
            continue
        geometry = make_valid(project(shape(item['geometry'])))
        event_id, kind = zone_of(geometry)
        revised = runs_for_c1600(before, kind)
        if revised != before:
            apply_runs(props, revised)
        if props['tier'] == 'wall':
            counts[event_id or 'outside-sites'][outcome(before, revised)] += 1
            if kind == 'site' and plan.get(event_id) == 'partial' and any(run['first'] <= LATE <= run['last'] for run in before):
                partial_walls.append((item, geometry))
    # Water and ground that stand in both editions persist through a work under way, so a site changes no surface.
    surfaces_extended = {}
    for item in periods:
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

    def mark(site_id, event_id, kind, geometry, note, grades):
        periods.append(feature(geometry, id=site_id, kind=kind, first=C1600, last=C1600))
        surface_rows.append(dict(event_record(context, event_id, site_id, kind, C1600, C1600, note), grades=grades))
        evidence.event(events[event_id])

    site_grades = dict(position='C', footprint='C', height='N', roof='N', appearance='N')
    for event_id, footprint in sorted(marked.items()):
        treatment = build['treatments'][event_id]
        grades = treatment.get('grades', dict(site_grades, date=events[event_id]['dateGrade']))
        if plan[event_id] == 'partial':
            works = footprint.difference(union_all(standing).buffer(0.5)) if standing else footprint
            mark(f'{event_id}-site-c1600', event_id, 'site-locator', works, treatment['siteNote'], grades)
        else:
            mark(f'{event_id}-site-c1600', event_id, treatment.get('kind', 'site-locator'), footprint, treatment['note'], grades)
    for event_id, treatment in sorted(build['treatments'].items()):
        locator = treatment.get('locator')
        if not locator:
            continue
        # A strip of the event's outline along its side towards the named place, such as San Giorgio's front towards the
        # basin, as deep as the build gives.
        outline = union_all([context.course(way) for ref in events[event_id]['geometryRef'] for way in ref.get('ways', [])])
        ring = list((outline.exterior if outline.geom_type == 'Polygon' else outline).coords)
        towards = project(Point(*locator['towards']))
        side = min((LineString(pair) for pair in zip(ring, ring[1:])), key=towards.distance)
        strip = outline.intersection(side.buffer(locator['depthMetres'], cap_style='flat'))
        mark(locator['id'], event_id, 'site-locator', strip, locator['note'], locator['grades'])

    return dict(
        rule=build['rule'],
        treatments=dict(sorted(plan.items())),
        sites={event_id: round(footprint.area) for event_id, footprint in sorted(footprints.items())},
        landmarkReverts=sorted(build['landmarkReverts']),
        walls={key: dict(sorted(value.items())) for key, value in sorted(counts.items())},
        surfacesBuiltBack=sorted({key[0] for key in surfaces_extended}),
    )
