"""Attach edition-specific ordinary evidence to the baked wall and roof tiers."""
from collections import defaultdict
import json

PACKETS = ((5, 'castello-1913'), (6, 'dorsoduro-1997'), (6, 'santa-croce-1997'))


def apply_ordinary_reviews(root, buildings):
    packets = []
    actions = defaultdict(dict)
    for edition, key in PACKETS:
        path = root / 'data' / 'district-work' / f'{key}-ordinary-review.json'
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

    seen_omissions = defaultdict(set)
    for item in buildings:
        props = item['properties']
        identifier = props['building_id']
        reviews = actions.get(identifier)
        if not reviews:
            continue
        variants = []
        start = props['first']
        for edition, (profile, attributes, record, key) in sorted(reviews.items()):
            if not props['first'] <= edition <= props['last']:
                continue
            if start < edition:
                variants.append(dict(first=start, last=edition - 1))
            start = edition + 1
            if profile is None:
                seen_omissions[key].add(identifier)
                continue
            if props['height_grade'] != attributes['height']['grade']:
                raise ValueError(f'Unexpected ordinary height grade: {identifier} / {edition}')
            if props['tier'] not in record['tiers']:
                record['tiers'].append(props['tier'])
            if props['tier'] == 'wall':
                model = {key: props[key] for key in ('height', 'base', 'height_source', 'building_lon', 'building_lat')}
                if model not in record['wallModels']:
                    record['wallModels'].append(model)
            wall_height = props['height'] if props['tier'] == 'wall' else props['base']
            if props['tier'] == 'ridge':
                wall_height = round(wall_height - 0.95, 2)
            variants.append(dict(first=edition, last=edition, ordinary_review=profile, wall_height=wall_height,
                                 **{f'{attribute}_grade': row['grade'] for attribute, row in attributes.items()}))
        if start == props['first']:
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
