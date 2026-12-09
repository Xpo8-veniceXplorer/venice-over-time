"""Attach edition-specific ordinary evidence to the baked wall and roof tiers."""
from collections import defaultdict
import json

from period_city.slots import following, preceding

PACKETS = ((5, 'castello-1913'), (6, 'dorsoduro-1997'), (6, 'santa-croce-1997'))
# District-wide profiles of placeholder massing. Named profiles describe individual walls.
BULK_PROFILES = {'unlocated', 'block', 'group', 'unverified'}
# The 1997 height pipeline supersedes the signed placeholder height grade. The packets keep
# their other attribute grades (research/notes/city/period-city.md).
PIPELINE_HEIGHTS = {'period-city-1997', 'period-city-today'}
# Bulk profiles that give way to the pipeline on its walls, which keep the pipeline's six grades and type façades
# (public/reviews/district-audits/dorsoduro-1997-editor.json). The download lists each wall with its pipeline model.
RETIRED_BULK = {'dorsoduro-1997'}
PIPELINE_MODEL = ('height_grade', 'height_method', 'evidence_id')


def named_reviews(root):
    """(edition, wall ID) pairs reviewed individually rather than as district massing."""
    named = set()
    for edition, key in PACKETS:
        packet = json.loads((root / 'research' / 'data' / 'district-work' / f'{key}-ordinary-review.json').read_text())
        named.update((edition, identifier) for profile, group in packet['profiles'].items()
                     if profile not in BULK_PROFILES for identifier in group['ids'])
        # Walls with a signed disposition, such as a later photograph, are individual too.
        named.update((edition, identifier) for identifier in packet.get('wallDispositions', {}))
    return named


def apply_ordinary_reviews(root, buildings):
    packets = []
    actions = defaultdict(dict)
    for edition, key in PACKETS:
        path = root / 'research' / 'data' / 'district-work' / f'{key}-ordinary-review.json'
        packet = json.loads(path.read_text())
        records = {}
        for profile, group in packet['profiles'].items():
            for identifier in group['ids']:
                if edition in actions[identifier]:
                    raise ValueError(f'Duplicate ordinary review membership: {identifier} / {edition}')
                record = records[identifier] = dict(profile=profile, wallModels=[], tiers=[])
                actions[identifier][edition] = profile, group['attributes'], record, key
        for identifier in packet.get('omissions', {}):
            if edition in actions[identifier]:
                raise ValueError(f'Duplicate ordinary review membership: {identifier} / {edition}')
            actions[identifier][edition] = None, None, None, key
        packets.append((key, packet, records))
    # Walls with a signed disposition keep their review, with the pipeline height.
    signed = {key: set(packet.get('wallDispositions', {})) for key, packet, _ in packets}

    # Roof and ridge tiers follow their wall's height source.
    pipeline_walls = {(item['properties']['building_id'], item['properties']['first'], item['properties']['last'])
                      for item in buildings if item['properties']['tier'] == 'wall'
                      and item['properties'].get('height_source') in PIPELINE_HEIGHTS}
    seen_omissions = defaultdict(set)
    for item in buildings:
        props = item['properties']
        identifier = props['building_id']
        reviews = actions.get(identifier)
        if not reviews:
            continue
        variants = []
        start = props['first']
        retired = applied = 0
        for edition, (profile, attributes, record, key) in sorted(reviews.items()):
            if not props['first'] <= edition <= props['last']:
                continue
            if start < edition:
                variants.append(dict(first=start, last=preceding(edition)))
            start = following(edition)
            applied += 1
            if profile is None:
                seen_omissions[key].add(identifier)
                continue
            pipeline = (identifier, props['first'], props['last']) in pipeline_walls
            if props['height_grade'] != attributes['height']['grade'] and not pipeline:
                raise ValueError(f'Unexpected ordinary height grade: {identifier} / {edition}')
            if props['tier'] not in record['tiers']:
                record['tiers'].append(props['tier'])
            if props['tier'] == 'wall':
                model = {name: props[name] for name in ('height', 'base', 'height_source', 'building_lon', 'building_lat',
                                                         *(PIPELINE_MODEL if pipeline else ())) if name in props}
                # A signed wall of a retired bulk packet lists the pipeline grade of each attribute its profile grades D,
                # as the tiles and the reader give it (dorsoduro-1997-independent-final-recheck.json).
                if pipeline and key in RETIRED_BULK and (profile not in BULK_PROFILES or identifier in signed[key]):
                    model.update({f'{attribute}_grade': props[f'{attribute}_grade'] for attribute, row in attributes.items()
                                  if row['grade'] == 'D' and f'{attribute}_grade' in props})
                if model not in record['wallModels']:
                    record['wallModels'].append(model)
            if pipeline and key in RETIRED_BULK and profile in BULK_PROFILES and identifier not in signed[key]:
                record['retiredInBake'] = True
                variants.append(dict(first=edition, last=edition))
                retired += 1
                continue
            wall_height = props['height'] if props['tier'] == 'wall' else props['base']
            if props['tier'] == 'ridge':
                wall_height = round(wall_height - 0.95, 2)
            grades = {f'{attribute}_grade': row['grade'] for attribute, row in attributes.items()}
            if pipeline:
                grades['height_grade'] = props['height_grade']
            # In the retired bulk packets a signed disposition or named profile keeps its review, but the pipeline's
            # grade replaces each attribute the review grades D (dorsoduro-1997-independent-final.json). The reader
            # shows the pipeline's reasoning with the review's note and sources alongside (src/pipeline-evidence.js).
            if pipeline and key in RETIRED_BULK:
                grades.update({f'{attribute}_grade': props[f'{attribute}_grade'] for attribute, row in attributes.items()
                               if row['grade'] == 'D' and f'{attribute}_grade' in props})
            variants.append(dict(first=edition, last=edition, ordinary_review=profile, wall_height=wall_height, **grades))
        # A wall whose reviews all gave way to the pipeline keeps its single run.
        if start == props['first'] or retired == applied:
            continue
        if start <= props['last']:
            variants.append(dict(first=start, last=props['last']))
        props['ordinary_variants'] = variants

    directory = root / 'public' / 'reviews' / 'ordinary'
    directory.mkdir(parents=True, exist_ok=True)
    for key, packet, records in packets:
        if any(not record['wallModels'] for record in records.values()) or seen_omissions[key] != set(packet.get('omissions', {})):
            raise ValueError(f'Ordinary review membership does not match the city bake: {key}')
        export = {**packet, 'profiles': {name: group['attributes'] for name, group in packet['profiles'].items()},
                  'records': records}
        (directory / f'{key}.json').write_text(json.dumps(export, ensure_ascii=False, separators=(',', ':')) + '\n')


def mark_superseded(root, restyled, omitted_1997):
    """Record in each review download the walls whose reviewed placeholder the pipelines replaced or removed.
    The removals of the post-1997 inventory, which retire 1500–1997, name their entry in research/data/period-city/post-1997.json."""
    directory = root / 'public' / 'reviews' / 'ordinary'
    for edition, key in PACKETS:
        path = directory / f'{key}.json'
        export = json.loads(path.read_text())
        superseded = {identifier: dict(height_source=source, height=height)
                      for identifier, runs in sorted(restyled.items()) for editions, source, height in runs
                      if edition in editions and identifier in export['records']}
        omitted = {identifier: dict(post1997=entry) for identifier, entry in sorted(omitted_1997.items())
                   if edition <= 6 and identifier in export['records']}
        for name, rows in (('supersededInBake', superseded), ('omittedInBake', omitted)):
            export.pop(name, None)
            if rows:
                export[name] = rows
        path.write_text(json.dumps(export, ensure_ascii=False, separators=(',', ':')) + '\n')
