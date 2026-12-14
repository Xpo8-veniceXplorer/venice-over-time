"""Whether the de' Barbari woodcut can be fitted to Murano (research/notes/city/islands-murano.md#the-woodcut-fit).

Nine points that stand on the woodcut and on today's map, read on the Cleveland Museum of Art's full-resolution scan of
its impression (CC0, 31,686 × 15,253 pixels), are fitted to the bake's metric frame by a projective, an affine and a
thin-plate-spline transform, each point held out in turn. The held-out errors decide whether the woodcut's built blocks
can be traced through a fit.

uv run --python 3.13 --with numpy --with scipy python scripts/murano-woodcut-fit.py
"""

import json

import numpy as np
from scipy.interpolate import RBFInterpolator

# Woodcut pixels of the full scan against the bake's metric frame (scripts/island-murano.py): canal mouths and
# junctions read on the OpenStreetMap water, and standing buildings at their 2010 outlines or OpenStreetMap features.
CONTROLS = {
    'rio-dei-vetrai-mouth': ((17043, 3879), (1545, 2395)),
    'rio-dei-vetrai-junction': ((17350, 3240), (1790, 2875)),
    'three-canal-junction': ((18370, 3490), (2050, 2890)),
    'central-lobe-south-east-corner': ((18700, 3956), (1980, 2550)),
    'san-iacopo-tip': ((19378, 4033), (2100, 2615)),
    'santa-chiara': ((17467, 3844), (1633, 2447)),
    'santi-maria-e-donato-bell-tower': ((18045, 3165), (2104, 3025)),
    'santa-maria-degli-angeli': ((15988, 3181), (1468, 3183)),
    'san-michele-in-isola': ((16033, 4056), (1184, 1961)),
}


def projective(source, target, points):
    def normalise(p):
        centre = p.mean(0)
        scale = np.sqrt(2) / np.mean(np.linalg.norm(p - centre, axis=1))
        return np.array([[scale, 0, -scale * centre[0]], [0, scale, -scale * centre[1]], [0, 0, 1]])
    ts, tt = normalise(source), normalise(target)
    a = (ts @ np.c_[source, np.ones(len(source))].T).T
    b = (tt @ np.c_[target, np.ones(len(target))].T).T
    rows = []
    for (x, y, _), (u, v, _) in zip(a, b):
        rows += [[-x, -y, -1, 0, 0, 0, u * x, u * y, u], [0, 0, 0, -x, -y, -1, v * x, v * y, v]]
    matrix = np.linalg.inv(tt) @ np.linalg.svd(np.array(rows))[2][-1].reshape(3, 3) @ ts
    mapped = (matrix @ np.c_[points, np.ones(len(points))].T).T
    return mapped[:, :2] / mapped[:, 2:]


def affine(source, target, points):
    coefficients, *_ = np.linalg.lstsq(np.c_[source, np.ones(len(source))], target, rcond=None)
    return np.c_[points, np.ones(len(points))] @ coefficients


def spline(source, target, points):
    return RBFInterpolator(source, target, kernel='thin_plate_spline')(points)


def main():
    names = list(CONTROLS)
    woodcut = np.array([pixel for pixel, _ in CONTROLS.values()], float)
    frame = np.array([metric for _, metric in CONTROLS.values()], float)
    record = {}
    for label, model in (('projective', projective), ('affine', affine), ('thin-plate-spline', spline)):
        held = [float(np.linalg.norm(model(np.delete(woodcut, i, 0), np.delete(frame, i, 0), woodcut[i:i + 1])[0] - frame[i]))
                for i in range(len(names))]
        record[label] = dict(heldOutMedian=round(float(np.median(held)), 1), heldOutP90=round(float(np.percentile(held, 90)), 1),
                             heldOutMax=round(max(held), 1), points={name: round(value, 1) for name, value in zip(names, held)})
    print(json.dumps(record, indent=1))


if __name__ == '__main__':
    main()
