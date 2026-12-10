"""Parish churches, documented campanili and located palaces for the c. 1200 and c. 1346 block groups.

A parish church of the research layer is drawn when its first secure date is at or before the edition,
its parish point lies on an 1808 parcel and no detailed site already draws or locates it. The church is
Dorigo's three-aisled type fitted to that parcel. A campanile is drawn where a source dates the surviving
tower to the edition and OpenStreetMap records its footprint and height. Palaces stand on the 1808 parcel
of the surviving building. medieval_blocks.py calls build_landmarks for each edition and cuts the houses
around the footprints. See research/notes/city/period-city-medieval-blocks.md#churches-campanili-and-palaces.
"""

from math import atan2, cos, degrees, hypot, pi, radians, sin, tan

from shapely import STRtree, make_valid, prepare, union_all
from shapely.geometry import Point, Polygon

ATTRIBUTES = ('position', 'footprint', 'height', 'roof', 'appearance', 'date')
GRADE_ORDER = 'ABCD'
SOURCE_PAGE = 'https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/main'
APSE_STEPS = 16
# A part that loses more than this share to a detailed site or a channel is not drawn.
MIN_KEPT = 0.5
# The whole church must lie inside its parcel, allowing for the rounding of the parcel outline.
FIT_TOLERANCE_M = 0.3
FIT_STEP_M = 1
# Where the type does not fit anywhere in the parcel, it is scaled down in these steps.
FIT_SCALES = (1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7)
BRICK_LABELS = {
    'altinella-brick': ('small altinella brick', 'piccolo mattone altinella'),
    'gothic-brick': ('Gothic brick', 'mattone gotico'),
}


def worst(*grades):
    return max(grades, key=GRADE_ORDER.index)


def frame(polygon):
    """Centre, long axis, right-hand across axis, length and width of a polygon's minimum rotated rectangle.

    The long axis points to the more easterly end, or north when the axis runs due north–south.
    """
    corners = list(polygon.minimum_rotated_rectangle.exterior.coords)[:4]
    first = (corners[1][0] - corners[0][0], corners[1][1] - corners[0][1])
    second = (corners[2][0] - corners[1][0], corners[2][1] - corners[1][1])
    along, length, width = (first, hypot(*first), hypot(*second))
    if width > length:
        along, length, width = second, width, length
    u = (along[0] / length, along[1] / length)
    if u[0] < -1e-9 or (abs(u[0]) <= 1e-9 and u[1] < 0):
        u = (-u[0], -u[1])
    centre = polygon.minimum_rotated_rectangle.centroid
    return (centre.x, centre.y), u, (u[1], -u[0]), length, width


def placer(centre, u, v):
    def place(x, y):
        return (centre[0] + x * v[0] + y * u[0], centre[1] + x * v[1] + y * u[1])
    return place


def rectangle(place, x0, x1, y0, y1):
    return Polygon([place(x0, y0), place(x1, y0), place(x1, y1), place(x0, y1)])


def half_disc(place, centre_x, end_y, radius):
    """The apse: a half disc on the end wall, bulging outward along the axis."""
    return Polygon([place(centre_x + radius * cos(pi * step / APSE_STEPS), end_y + radius * sin(pi * step / APSE_STEPS))
                    for step in range(APSE_STEPS + 1)])


def grid_bearing(u):
    return degrees(atan2(u[0], u[1])) % 180


def fabric_brick(year, church_type):
    return 'gothic-brick' if year >= church_type['gothicBrickFrom'] else 'altinella-brick'


def church_layout(place, total_width, body, church_type, apses):
    """Nave, aisles and recorded apses of a church of the given width and body length, in metres."""
    half_nave = total_width * church_type['naveShare'] / 2
    aisle_radius = (total_width / 2 - half_nave) / 2
    pitch = church_type['pitchDeg']
    nave, aisle = church_type['naveEavesM'], church_type['aisleEavesM']
    # The across axis runs to the right of the ridge, so the left aisle rises toward positive offsets.
    parts = [
        ('nave', rectangle(place, -half_nave, half_nave, -body / 2, body / 2), dict(height=nave, roof_form='gable')),
        ('aisle-left', rectangle(place, -total_width / 2, -half_nave, -body / 2, body / 2),
         dict(height=aisle, roof_form='shed', shed=1)),
        ('aisle-right', rectangle(place, half_nave, total_width / 2, -body / 2, body / 2),
         dict(height=aisle, roof_form='shed', shed=-1)),
    ]
    if apses:
        for name, centre_x, radius, eaves in (('apse', 0, half_nave, nave),
                                              ('apse-left', -(half_nave + aisle_radius), aisle_radius, aisle),
                                              ('apse-right', half_nave + aisle_radius, aisle_radius, aisle))[:apses]:
            parts.append((name, half_disc(place, centre_x, body / 2, radius),
                          dict(height=eaves, roof_form='cone', apex=place(centre_x, body / 2), rise=round(radius * tan(radians(pitch)), 2))))
    for _, _, props in parts:
        props['pitch'] = pitch
    return parts


def church_parts(parcel, point, church_type, apses):
    """The type church placed wholly inside its parcel, as near the parish point as the parcel allows.

    The church runs along the parcel's long axis. Candidate centres lie on a 1 m grid over the
    parcel's minimum rotated rectangle, nearest the parish point first. Where no position fits, the
    church is scaled down in steps. Returns None when even the smallest step does not fit.
    """
    centre, u, v, length, width = frame(parcel)
    room = parcel.buffer(FIT_TOLERANCE_M)
    prepare(room)
    # The parish point in the rectangle's own coordinates: across (x) and along (y) from its centre.
    offset = (point.x - centre[0], point.y - centre[1])
    target = (offset[0] * v[0] + offset[1] * v[1], offset[0] * u[0] + offset[1] * u[1])
    for scale in FIT_SCALES:
        total_width = min(church_type['widthM'], width) * scale
        half_nave = total_width * church_type['naveShare'] / 2
        body = min(church_type['lengthM'], length - (half_nave if apses else 0)) * scale
        reach = length - body - (half_nave if apses else 0)
        # Centres that keep the body, and any apses beyond its end wall, inside the rectangle.
        xs = steps((width - total_width) / 2)
        ys = [y - (half_nave / 2 if apses else 0) for y in steps(reach / 2)]
        candidates = sorted(((x, y) for x in xs for y in ys),
                            key=lambda xy: (round(hypot(xy[0] - target[0], xy[1] - target[1]), 6), xy))
        for x, y in candidates:
            place = placer((centre[0] + x * v[0] + y * u[0], centre[1] + x * v[1] + y * u[1]), u, v)
            parts = church_layout(place, total_width, body, church_type, apses)
            if room.contains(union_all([polygon for _, polygon, _ in parts])):
                return parts, grid_bearing(u), (round(total_width, 1), round(body, 1))
    return None


def steps(half_range):
    """Offsets from -half_range to half_range on the fit grid, always including 0."""
    count = int(max(half_range, 0) // FIT_STEP_M)
    return [step * FIT_STEP_M for step in range(-count, count + 1)]


def palace_body(parcel, form, water):
    """The measured rectangle, front on the parcel end nearer the water, or the parcel itself."""
    if not form:
        return parcel
    centre, u, v, length, _ = frame(parcel)
    place = placer(centre, u, v)
    ends = [length / 2, -length / 2]
    front = min(ends, key=lambda y: (Point(place(0, y)).distance(water), y))
    back = front - form['depthM'] if front > 0 else front + form['depthM']
    return rectangle(place, -form['frontM'] / 2, form['frontM'] / 2, min(front, back), max(front, back))


def largest(geometry):
    parts = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'Polygon' and not part.is_empty]
    return max(parts, key=lambda part: (part.area, part.wkb)) if parts else Polygon()


def first_date(core, extra):
    override = extra.get('firstDate')
    if override:
        return dict(earliest=override['earliest'], latest=override['latest'], grade=override['grade'],
                    sourceIds=override['sourceIds'], en=override['en'], it=override['it'])
    dated = core['firstSecureDate']
    return dict(earliest=dated['earliest'], latest=dated['latest'], grade=core['grades']['date'],
                sourceIds=core['sourceIds'], en=dated['text'], it=extra.get('dateIt'))


def span(earliest, latest):
    return str(earliest) if earliest == latest else f'{earliest}–{latest}'


def italian(number):
    return f'{number:g}'.replace('.', ',')


def church_record(record_id, core, extra, dated, parcel_id, dimensions, campanile, brick, church_type, edition):
    width, length = dimensions
    apses = extra.get('apses')
    brick_en, brick_it = BRICK_LABELS[brick]
    tower_en = tower_it = ''
    if campanile:
        tower_en = f' {campanile["en"]}'
        tower_it = f' {campanile["it"]}'
    # Dated notes on what the drawn roof leaves out, and the inferred covering of a campanile cap.
    roof_notes = [note for note in extra.get('roofNotes', []) if edition in note['editions']]
    if campanile:
        roof_notes.append(church_type['campanileRoof'])
    apse_en = f' {apses["en"]}' if apses else ''
    apse_it = f' {apses["it"]}' if apses else ''
    date_en = f'The first secure date of the parish in the research layer is {span(dated["earliest"], dated["latest"])}: {dated["en"]}'
    date_it = f'La prima data sicura della parrocchia nello strato di ricerca è {span(dated["earliest"], dated["latest"])}: {dated["it"]}'
    if extra.get('firstDate'):
        date_en = f'First date {span(dated["earliest"], dated["latest"])}. {dated["en"]}'
        date_it = f'Prima data {span(dated["earliest"], dated["latest"])}. {dated["it"]}'
    if campanile:
        date_en += f' The campanile is dated {span(campanile["firstDate"]["earliest"], campanile["firstDate"]["latest"])}.'
        date_it += f' Il campanile è datato {span(campanile["firstDate"]["earliest"], campanile["firstDate"]["latest"])}.'
    position_tail_en = ' The campanile is the surviving tower as OpenStreetMap maps it.' if campanile else ''
    position_tail_it = ' Il campanile è la torre superstite come la rileva OpenStreetMap.' if campanile else ''
    reasoning = dict(
        position=dict(
            en=f'The church stands on 1808 parcel {parcel_id}, which holds the parish point of the research layer. '
               f'The medieval church stood on or beside the site of its successor.{position_tail_en}',
            it=f'La chiesa sorge sulla particella del 1808 {parcel_id}, che contiene il punto parrocchiale dello strato di ricerca. '
               f'La chiesa medievale sorgeva sul sito della chiesa successiva o accanto.{position_tail_it}'),
        footprint=dict(
            en=f'{church_type["footprint"]["en"]} This church is drawn at {width:g} × {length:g} m.{apse_en}',
            it=f'{church_type["footprint"]["it"]} Questa chiesa è disegnata a {italian(width)} × {italian(length)} m.{apse_it}'),
        height=dict(en=church_type['height']['en'] + tower_en, it=church_type['height']['it'] + tower_it),
        roof=dict(en=' '.join([church_type['roof']['en']] + [note['en'] for note in roof_notes]),
                  it=' '.join([church_type['roof']['it']] + [note['it'] for note in roof_notes])),
        appearance=dict(en=f'{church_type["appearance"]["en"]} This fabric: {brick_en}.',
                        it=f'{church_type["appearance"]["it"]} Questa fabbrica: {brick_it}.'),
        date=dict(en=date_en, it=date_it),
    )
    tower_sources = campanile['sourceIds'] if campanile else []
    fabric_sources = [source for row in extra.get('fabric', []) for source in row['sourceIds']]
    sources = dict(
        position=['medieval-edges', 'epfl-1808', 'osm-extract'] + [source for source in tower_sources if source.startswith('osm-')],
        footprint=['dorigo-1995', 'atlas-san-nicolo-lido', 'epfl-1808'] + (apses['sourceIds'] if apses else []) +
                  [source for source in tower_sources if source.startswith('osm-')],
        height=['atlas-san-nicolo-lido'] + tower_sources,
        roof=['dorigo-1995'] + [source for source in tower_sources if source.startswith('osm-')] +
             [source for note in roof_notes for source in note['sourceIds']],
        appearance=['period-appearance', 'dorigo-1995'] + fabric_sources,
        date=list(dated['sourceIds']) + tower_sources + fabric_sources,
    )
    grades = dict.fromkeys(ATTRIBUTES, 'C')
    grades['date'] = worst(dated['grade'], 'C' if campanile else 'A')
    description_en = (f'Three-aisled church of {width:g} × {length:g} m, nave eaves {church_type["naveEavesM"]:g} m, '
                      f'aisles {church_type["aisleEavesM"]:g} m' + (f', {apses["count"]} apses' if apses else '') +
                      (f', campanile {campanile["heightM"]:g} m' if campanile else '') + '.')
    description_it = (f'Chiesa a tre navate di {italian(width)} × {italian(length)} m, gronda della navata centrale a '
                      f'{italian(church_type["naveEavesM"])} m, navate laterali a {italian(church_type["aisleEavesM"])} m' +
                      (f', {apses["count"]} absidi' if apses else '') +
                      (f', campanile di {italian(campanile["heightM"])} m' if campanile else '') + '.')
    return dict(
        id=record_id, kind='church', core=core['id'], area=core['area'], name=dict(en=core['name'], it=core['name']),
        parcel=parcel_id, firstDate=dict(earliest=dated['earliest'], latest=dated['latest']), wall=brick,
        campanile=bool(campanile), apses=apses['count'] if apses else 0,
        description=dict(en=description_en, it=description_it), grades=grades, reasoning=reasoning,
        sources={key: list(dict.fromkeys(value)) for key, value in sources.items()})


def palace_record(record_id, research, extra, palace_type, parcel_id, height, brick):
    lng, lat = extra['coordinate']
    date_it = extra['dateIt']
    reasoning = dict(
        position=dict(
            en=f'The coordinate {lat:.6f}, {lng:.6f} of the surviving palace falls on 1808 parcel {parcel_id}, which the palace occupies.',
            it=f'La coordinata {format(lat, ".6f").replace(".", ",")}, {format(lng, ".6f").replace(".", ",")} del palazzo superstite cade sulla particella del 1808 '
               f'{parcel_id}, occupata dal palazzo.'),
        footprint=dict(en=extra['en'], it=extra['it']),
        height=dict(en=f'{palace_type["height"]["en"]} Here: {height:g} m.',
                    it=f'{palace_type["height"]["it"]} Qui: {italian(height)} m.'),
        roof=palace_type['roof'],
        appearance=palace_type['appearance'],
        date=dict(en=f'Dorigo’s date: {research["date"]}', it=f'Datazione di Dorigo: {date_it}'),
    )
    sources = dict(
        position=extra['coordinateSourceIds'] + ['epfl-1808'],
        footprint=['dorigo-1995', 'epfl-1808'] + extra['coordinateSourceIds'],
        height=palace_type['sourceIds'],
        roof=['dorigo-1995', 'blocks-1500'],
        appearance=['period-appearance', 'dorigo-1995'],
        date=research['sourceIds'],
    )
    description_en = f'Palace drawn as one volume of portico and loggia, eaves {height:g} m.'
    description_it = f'Palazzo disegnato come un solo volume di portico e loggia, gronda a {italian(height)} m.'
    return dict(
        id=record_id, kind='palace', palace=research['id'], area=research['area'],
        name=dict(en=research['name'], it=research['name']), parcel=parcel_id, wall=brick,
        coordinate=extra['coordinate'], description=dict(en=description_en, it=description_it),
        grades=dict(extra['grades']), reasoning=reasoning,
        sources={key: list(dict.fromkeys(value)) for key, value in sources.items()})


def build_landmarks(edition, year, data, edges, units, geo, land, blocked, water):
    """Records, part features and footprints of one edition's churches, campanili and palaces.

    `units` pairs each 1500 roof unit's properties with its metric shape. `blocked` is the union of the
    detailed-site structures, waterways and channels the parts must leave clear. `water` locates canal fronts.
    """
    church_type, palace_type = data['churchType'], data['palaceType']
    left = {row['core']: row['sites'] for row in data['leftToSites'] if 'core' in row}
    tree = STRtree([geometry for _, geometry in units])
    records, features, footprints, skipped, towers_left = {}, [], [], {}, {}

    def containing(point):
        hits = [units[int(index)] for index in tree.query(point, predicate='within')]
        return min(hits, key=lambda hit: (hit[1].area, hit[0]['id'])) if hits else None

    def add_part(record_id, name, polygon, props):
        kept = largest(make_valid(polygon.difference(blocked)))
        if kept.area < MIN_KEPT * polygon.area:
            return False
        feature = dict(id=f'{record_id}-{name}', kind='landmark-part', landmark=record_id, part=name, **props)
        features.append((feature, kept))
        return True

    for core in edges['parishCores']:
        extra = data['churches'].get(core['id'], {})
        if core['id'] in left:
            skipped[core['id']] = 'left-to-site'
            continue
        if edition not in core['editions']:
            skipped[core['id']] = 'not-listed-for-edition'
            continue
        if core['firstSecureDate']['latest'] is None and not extra.get('firstDate'):
            skipped[core['id']] = 'no-first-date'
            continue
        dated = first_date(core, extra)
        if dated['latest'] > year:
            skipped[core['id']] = 'first-date-after-edition'
            continue
        hit = containing(geo.metric(Point(core['coordinate'])))
        if not hit:
            skipped[core['id']] = 'no-1808-parcel'
            continue
        parcel_props, parcel = hit
        fitted = church_parts(parcel, geo.metric(Point(core['coordinate'])), church_type, extra.get('apses', {}).get('count', 0))
        if not fitted:
            skipped[core['id']] = 'no-fit-in-parcel'
            continue
        if not dated['it']:
            raise ValueError(f'{core["id"]}: a drawn church needs its date text in Italian (churches.{core["id"]}.dateIt)')
        record_id = f'{edition}-church-{core["id"]}'
        parts, bearing, dimensions = fitted
        body = union_all([polygon for _, polygon, _ in parts])
        if body.intersection(land).area < 0.5 * body.area:
            skipped[core['id']] = 'off-built-ground'
            continue
        # The fabric is taken as Romanesque unless a source dates a rebuilding by this edition.
        fabric = max([0] + [row['year'] for row in extra.get('fabric', []) if row['year'] <= year])
        brick = fabric_brick(fabric, church_type)
        ridge = geo.true_bearing(body.centroid, bearing)
        campanile = extra.get('campanile')
        if campanile and campanile['firstDate']['latest'] > year:
            campanile = None
        drawn = []
        for name, polygon, props in parts:
            props = dict(props, wall=brick, roof='clay-roof-tile', ridge=ridge)
            if 'apex' in props:
                props['apex'] = [round(value, 7) for value in geo.TO_GEOGRAPHIC(*props['apex'])]
            if add_part(record_id, name, polygon, props):
                drawn.append(name)
        if 'nave' not in drawn:
            features[:] = [(feature, kept) for feature, kept in features if feature['landmark'] != record_id]
            skipped[core['id']] = 'overlaps-site'
            continue
        if campanile:
            tower = geo.metric(Polygon(campanile['osm']['coordinates']))
            centre = tower.centroid
            apex = [round(value, 7) for value in geo.TO_GEOGRAPHIC(centre.x, centre.y)]
            if not add_part(record_id, 'campanile', tower, dict(
                    height=campanile['heightM'] - campanile['capM'], roof_form='cone', apex=apex, rise=campanile['capM'],
                    wall=brick, roof='clay-roof-tile', ridge=0, pitch=church_type['pitchDeg'])):
                campanile = None
        records[record_id] = church_record(record_id, core, extra, dated, parcel_props['id'].removeprefix('roof-'),
                                           dimensions, campanile, brick, church_type, edition)
        if extra.get('campanileNotDrawn'):
            towers_left[core['id']] = dict(reason='evidence-limit', sourceIds=extra['campanileNotDrawn']['sourceIds'])
        elif extra.get('campanile') and not campanile:
            towers_left[core['id']] = dict(reason='first-date-after-edition', sourceIds=extra['campanile']['sourceIds'])

    research = {palace['id']: palace for palace in edges['palaces']}
    for palace_id, extra in sorted(data['palaces'].items()):
        palace = research[palace_id]
        if edition not in palace['editions'] or extra.get('drawn') is False:
            continue
        hit = containing(geo.metric(Point(extra['coordinate'])))
        if not hit:
            skipped[palace_id] = 'no-1808-parcel'
            continue
        parcel_props, parcel = hit
        record_id = f'{edition}-palace-{palace_id}'
        height = extra['heightM'][edition]
        body = palace_body(parcel, extra.get('form'), water)
        brick = fabric_brick(extra['fabricYear'], church_type)
        props = dict(height=height, roof_form='gable', pitch=church_type['pitchDeg'], wall=brick,
                     roof='clay-roof-tile', ridge=geo.true_bearing(body.centroid, parcel_props['ridge_deg']))
        if not add_part(record_id, 'body', body, props):
            skipped[palace_id] = 'overlaps-site'
            continue
        records[record_id] = palace_record(record_id, palace, extra, palace_type, parcel_props['id'].removeprefix('roof-'),
                                           height, brick)

    exported = []
    for feature, kept in sorted(features, key=lambda pair: pair[0]['id']):
        geometry = geo.lonlat(kept)
        if geometry is None:
            continue
        exported.append(dict(type='Feature', geometry=geometry, properties=feature))
        footprints.append((feature['landmark'], kept))
    summary = dict(
        churches=sorted(record['core'] for record in records.values() if record['kind'] == 'church'),
        campanili=sorted(record['core'] for record in records.values() if record.get('campanile')),
        palaces=sorted(record['palace'] for record in records.values() if record['kind'] == 'palace'),
        notDrawn=dict(sorted(skipped.items())),
        campaniliNotDrawn=dict(sorted(towers_left.items())),
    )
    return dict(records=dict(sorted(records.items())), features=exported), footprints, summary


def landmark_sources(data, edges, records):
    """The catalogue entries the landmark records cite."""
    cited = {source for record in records.values() for ids in record['sources'].values() for source in ids}
    catalogue = {key: dict(title=value['title'], url=value['url']) for key, value in edges['sources'].items() if key in cited}
    catalogue.update({key: value for key, value in data['sources'].items() if key in cited})
    if 'period-appearance' in cited:
        catalogue['period-appearance'] = dict(title='Atlas period material library',
                                              url=f'{SOURCE_PAGE}/research/data/period-appearance.json')
    return catalogue


def palace_status(data, palace):
    """Coordinates and drawing status of a research palace for the summary."""
    extra = data['palaces'].get(palace['id'])
    if not extra:
        return None
    row = dict(coordinate=extra['coordinate'])
    row['status'] = 'drawn' if extra.get('drawn') is not False else ('located, not drawn' if extra['coordinate'] else 'not located')
    row['sourceIds'] = extra.get('coordinateSourceIds', []) + extra.get('sourceIds', [])
    if extra.get('drawn') is False:
        row['reason'] = extra['en']
    return row
