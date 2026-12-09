"""Trace the Giudecca's built ground on each registered plan of 1500–1913 and list the stock outlines on open ground.

The Giudecca lies outside the 1808 cadastre, so the bake carries its modern outlines back. This script reads the
registered plan tiles (public/maps/v1), refits each plan locally where the measured residuals require it, traces the
built ground and lists, per edition, the stock walls that stand on gardens, courts, open shore or water. It writes
research/data/period-city/giudecca-period-mask.json, a bake input (research/notes/city/period-city.md, "Giudecca period mask"), and
research/data/period-city/giudecca-ughi-east-registration.json.

It reads the walls of a bake without the mask. From the repository root, rebuild them from the shipped tiles with the
mask those tiles were baked with:

    node scripts/city-audit-tiles.mjs > "$TMPDIR/walls.ndjson"
    git show <bake commit>:data/period-city/giudecca-period-mask.json > "$TMPDIR/baked-mask.json"
    python3 -I scripts/giudecca-unmasked-walls.py "$TMPDIR/walls.ndjson" "$TMPDIR/baked-mask.json" "$TMPDIR/unmasked.ndjson"
    uv run --with 'shapely==2.2.0' --with 'pillow==12.0.0' --with 'numpy==2.3.5' --with 'scipy==1.16.3' \
        python scripts/giudecca-period-mask.py "$TMPDIR/unmasked.ndjson"
"""

import csv
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely import make_valid, transform, union_all
from shapely.geometry import MultiPolygon, Polygon, box, mapping, shape

from period_city.slots import SLOT, between

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'research/data/period-city/giudecca-period-mask.json'
Z = 16
TILE_X, TILE_Y, TILES_W, TILES_H = 35007, 23463, 9, 4      # z16 tiles over 12.3045–12.3475 E, 45.420–45.432 N
LAT0, LON0 = 45.426, 12.32                                 # origin of the local metre frame
MPP = 156543.03392804097 * math.cos(math.radians(LAT0)) / 2 ** Z  # ground metres per z16 pixel
EDITIONS = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']
PLANS = {
    'c1729': ('ughi-c1729', 'https://www.loc.gov/item/2006629148/'),
    '1846': ('bpl-1846', 'https://ark.digitalcommonwealth.org/ark:/50959/ht2509636'),
    'c1863': ('ettling-c1863', 'https://ark.digitalcommonwealth.org/ark:/50959/k643h212m'),
    'c1886': ('wagner-debes-c1886', 'https://www.loc.gov/item/2001620482/'),
    '1913': ('baedeker-1913', 'https://maps.lib.utexas.edu/maps/historical/venezia_italy_1913.jpg'),
}
# The documented Giudecca translations (research/notes/districts/giudecca.md): true ground = atlas placement + shift (E, N m).
SHIFT = {'c1729': (-15.6, -1.8), '1846': (0.0, 0.0), 'c1863': (0.0, 0.0), 'c1886': (-31.7, 11.6), '1913': (-37.2, 12.0)}
# The local refit each plan needs: 'none' keeps the documented placement. 1846 and c. 1863 fit worse than the others
# with it (leave-one-out median 29 and 45 m), so they take a similarity and an affine fit to the picks below.
MODEL = {'c1729': 'none', '1846': 'similarity', 'c1863': 'affine', 'c1886': 'none', '1913': 'none'}
# Plan positions of the control features, as global z16 pixels of the registered tiles: rio mouths on the north
# fondamenta (SB San Biagio, SE Sant'Eufemia, PP Ponte Picolo, PL Ponte Longo, CR Croce), rio junctions (CV
# Convertite, PA Pallada) and the Redentore church. Picked on the plan tiles at 3x to 6x; features the plan does not
# show clearly are left out.
PICKS = {
    'c1729': {'SB': (8962793, 6006863), 'SE': (8962933.7, 6006931.3), 'CV-SB': (8962762, 6006958),
              'PP': (8963093.7, 6006998), 'PL': (8963195.3, 6007019.7), 'RED': (8963353.7, 6007061.3),
              'CR': (8963409.3, 6007048), 'PA-PL': (8963175.3, 6007079.7), 'PA-PP': (8963082, 6007073)},
    '1846': {'SB': (8962790.3, 6006890.7), 'SE': (8962907, 6006946.3), 'PP': (8963082, 6007003),
             'PL': (8963188.7, 6007029.7), 'CR': (8963392.7, 6007052), 'RED': (8963338.7, 6007061.3)},
    'c1863': {'SB': (8962808, 6006839), 'SE': (8962948, 6006920.5), 'PP': (8963103, 6006971.5),
              'PL': (8963199.5, 6006998), 'CR': (8963412, 6007029), 'CV-SE': (8962925, 6006975.5),
              'CV-SB': (8962787, 6006941.5), 'PA-PP': (8963064.5, 6007069), 'PA-PL': (8963162, 6007086.5),
              'RED': (8963349.5, 6007068)},
    'c1886': {'SB': (8962807.3, 6006860.2), 'SE': (8962944.2, 6006939.7), 'PP': (8963099.5, 6006989.2),
              'PL': (8963198.8, 6007024.8), 'CR': (8963408.7, 6007051.2), 'RED': (8963346.5, 6007079.8),
              'CV-SE': (8962926.3, 6007013.3), 'CV-SB': (8962777, 6006957.2), 'PA-PL': (8963174, 6007091.2),
              'PA-PP': (8963075, 6007079.3)},
    '1913': {'SB': (8962809.5, 6006862.8), 'SE': (8962945.5, 6006939.2), 'PP': (8963102, 6006991.7),
             'PL': (8963201.8, 6007024.8), 'CR': (8963411.2, 6007050), 'RED': (8963353, 6007082.5),
             'CV-SE': (8962928.3, 6007012.8), 'CV-SB': (8962778.5, 6006957.2), 'PA-PL': (8963175.3, 6007092.2),
             'PA-PP': (8963079.8, 6007080.2)},
}
# On the Ughi and 1846 engravings gardens and built ground are both hatched, so their open ground (gardens, courts and
# the eastern spianada) was traced by hand on the registered tiles at 2x, in global z16 pixels. Built ground is the rest
# of the plan's land at district scale. Where Ughi's gardens reach the engraved south and east shores, their polygons
# run on into the water, so no strip is left between garden and shore (U1, U4–U6, U8, U9, U11–U14).
OPEN = {
    'c1729': {
        'U1': [(8962702, 6006878), (8962772, 6006878), (8962769.5, 6006945.5), (8962747, 6006948), (8962739.5, 6007043),
               (8962687, 6007038), (8962660, 6007004), (8962672, 6006990), (8962682, 6006970), (8962690, 6006945),
               (8962699.5, 6006908)],
        'U2': [(8962774.5, 6006878), (8962832, 6006883), (8962837, 6006973), (8962767, 6006963)],
        'U3': [(8962837, 6006903), (8962907, 6006928), (8962904.5, 6006973), (8962837, 6006968)],
        'U4': [(8962747, 6006988), (8962832, 6006993), (8962837, 6007078), (8962822, 6007118), (8962737, 6007068)],
        'U5': [(8962822, 6007050.5), (8962899.5, 6007050.5), (8962899.5, 6007145), (8962817, 6007118)],
        'U6': [(8962907, 6007053), (8962977, 6007048), (8963022, 6007043), (8963022, 6007168), (8962907, 6007152)],
        'U7': [(8962932, 6006965.5), (8962972, 6006965.5), (8962972, 6007020.5), (8962932, 6007020.5)],
        'U8': [(8963067, 6007090.5), (8963132, 6007090.5), (8963132, 6007172), (8963037, 6007168), (8963047, 6007118)],
        'U9': [(8962992, 6007110.5), (8963042, 6007108), (8963039.5, 6007128), (8963022, 6007153), (8963022, 6007168),
               (8962992, 6007168)],
        'U10': [(8963212, 6007040.5), (8963272, 6007040.5), (8963274.5, 6007083), (8963352, 6007083), (8963352, 6007178),
                (8963172, 6007178), (8963177, 6007093), (8963202, 6007085.5)],
        'U11': [(8963352, 6007108), (8963397, 6007105.5), (8963397, 6007188), (8963352, 6007188)],
        'U12': [(8963402, 6007073), (8963432, 6007073), (8963432, 6007098), (8963497, 6007098), (8963497, 6007188),
                (8963402, 6007188)],
        'U13': [(8963497, 6007043), (8963572, 6007018), (8963614, 6007022), (8963627, 6006990), (8963692, 6006948),
                (8963692, 6007163), (8963582, 6007180), (8963497, 6007188)],
        'U14': [(8963692, 6006945.5), (8963737, 6006913), (8963762, 6006888), (8963784.5, 6006873), (8963792, 6006848),
                (8963798, 6006870), (8963798, 6006925), (8963790, 6006960), (8963782, 6006990), (8963772, 6007015),
                (8963760, 6007050), (8963740, 6007085), (8963715, 6007120), (8963692, 6007140)],
    },
    '1846': {
        'G1': [(8962687, 6006898), (8962783, 6006898), (8962764.5, 6006945.5), (8962736, 6007023), (8962724.5, 6007053),
               (8962682, 6007045.5), (8962674.5, 6006953)],
        'G2': [(8962774.5, 6006908), (8962882, 6006940.5), (8962869.5, 6006980.5), (8962767, 6006955.5)],
        'G3': [(8962747, 6006990.5), (8962822, 6007005.5), (8962819.5, 6007078), (8962724.5, 6007065.5), (8962731, 6007033)],
        'G4': [(8962797, 6007063), (8962864.5, 6007068), (8962867, 6007118), (8962792, 6007108)],
        'G5': [(8962897, 6007083), (8962954.5, 6007078), (8962972, 6007113), (8962997, 6007118), (8962997, 6007158),
               (8962897, 6007153)],
        'G6': [(8962907, 6006974), (8962946, 6006974), (8962946, 6007023), (8962907, 6007023)],
        'G7': [(8963052, 6007090.5), (8963074.5, 6007093), (8963084.5, 6007125.5), (8963082, 6007163), (8963019.5, 6007163),
               (8963034.5, 6007128)],
        'G8': [(8963157, 6007103), (8963212, 6007098), (8963227, 6007095.5), (8963292, 6007070.5), (8963312, 6007070.5),
               (8963314.5, 6007095.5), (8963352, 6007095.5), (8963352, 6007188), (8963147, 6007180.5), (8963149.5, 6007148)],
        'G9': [(8963197, 6007058), (8963237, 6007059), (8963237, 6007093), (8963197, 6007093)],
        'G10': [(8963389.5, 6007073), (8963434.5, 6007078), (8963434.5, 6007115.5), (8963479.5, 6007115.5),
                (8963479.5, 6007190.5), (8963387, 6007190.5)],
        'G11': [(8963479.5, 6007068), (8963527, 6007068), (8963527, 6007188), (8963479.5, 6007188)],
        'G12': [(8963519.5, 6007073), (8963567, 6007053), (8963612, 6007023), (8963692, 6006958), (8963692, 6007178),
                (8963632, 6007188), (8963527, 6007188)],
        'G13': [(8963482, 6007048), (8963562, 6007025.5), (8963567, 6007053), (8963519.5, 6007073), (8963482, 6007070.5)],
        'G15': [(8963692, 6006948), (8963742, 6006903), (8963762, 6006895.5), (8963767, 6006963), (8963754.5, 6007018),
                (8963727, 6007078), (8963692, 6007078)],
        'G16': [(8962997, 6007113), (8963014, 6007113), (8963014, 6007153), (8962997, 6007153)],
    },
}
SAN_BIAGIO = ['osm-6180992802-b899c5e9d7b436e1', 'osm-7914047330-35bd0b5c95612dd8']
# 1913 outlines that the Baedeker reading would retire but that the 1911 photoplan keeps, with the photoplan fit used
# (W, M or E of public/reviews/district-audits/giudecca-1913.json) and the reading: 'roof' where a roof lies under the
# outline, 'unclear' where the photoplan shows yard edges, sheds or shore structures rather than open ground. Read by eye;
# where the 1913 audit records its own photoplan reading for a wall, that reading decides (it puts
# osm-1388413220-d1b4dc2e316ea2c8 on cultivated ground and osm-1388413220-c15482248d960440 on a bright yard or shore,
# so both retire).
PHOTOPLAN_KEEP = {
    'osm-1388412270-30b64390af0d8406': ('W', 'roof'),
    'osm-1388412270-30f905a2585d3210': ('W', 'roof'),
    'osm-1388412270-3c346c280d2529fd': ('W', 'roof'),
    'osm-1388412270-63a0eb1ea5517341': ('W', 'unclear'),
    'osm-1388412270-c76c29473d2d096d': ('W', 'roof'),
    'osm-1388412270-f17c4cb851aa0d92': ('W', 'roof'),
    'osm-1388413220-5fd35c2671ce3662': ('W', 'unclear'),
    'osm-1388413220-692a8797698a2e8d': ('W', 'unclear'),
    'osm-1388413220-71d78dbf96915327': ('W', 'roof'),
    'osm-1388413220-7d7108d672826519': ('W', 'roof'),
    'osm-1388413220-93b376de776ee1d6': ('W', 'unclear'),
    'osm-1388413220-abcc979252f7b05f': ('W', 'roof'),
    'osm-1388413220-b2a83901e6bdf77c': ('W', 'unclear'),
    'osm-1388413220-cb417b5021caaaf5': ('W', 'roof'),
    'osm-1388413220-e2b75646a18598f3': ('W', 'unclear'),
    'osm-1388416750-89cb638b182e603e': ('M', 'roof'),
    'osm-19269850-0b909c3caf7c3271': ('M', 'roof'),
    'osm-19269850-37a7d2e90b3810e1': ('M', 'unclear'),
    'osm-19269850-607583fab4a3b469': ('M', 'roof'),
    'osm-19269850-6659736242c043f3': ('M', 'roof'),
    'osm-19269850-a206ae60ff3cfe4c': ('M', 'roof'),
    'osm-19269850-ed89735425a0c7cb': ('M', 'roof'),
    'osm-20804210-27bf2365db779e06': ('E', 'roof'),
    'osm-20804210-3444c699aec921ab': ('W', 'roof'),
    'osm-20804210-a4319efc23f5c70b': ('M', 'roof'),
    'osm-20804210-a687bdcaea51c0fb': ('W', 'roof'),
    'osm-20804210-dacbc2007e793662': ('M', 'roof'),
    'osm-20804210-e32f3dad487757cb': ('E', 'roof'),
    'osm-20804210-fe266e30517704e8': ('W', 'roof'),
    'osm-23758100-535fa3d713d19b41': ('M', 'unclear'),
    'osm-23758100-c2c6c6d48c67ea87': ('M', 'unclear'),
    'osm-23827960-1d371c82b24e7afa': ('W', 'roof'),
    'osm-23827960-26e0e838faae7372': ('W', 'roof'),
    'osm-23827960-32ea7c4e179a6845': ('W', 'roof'),
    'osm-23827960-3614c1d4831d3017': ('W', 'roof'),
    'osm-23827960-3e7c8a03ed4a64de': ('W', 'roof'),
    'osm-23827960-541edba62f46c18a': ('W', 'roof'),
    'osm-23827960-56cc9d62ddeb1072': ('W', 'roof'),
    'osm-23827960-62b3f8429dc64cd2': ('W', 'roof'),
    'osm-23827960-7d638c6ffebe9e12': ('W', 'roof'),
    'osm-23827960-855e5ef537ef8dad': ('W', 'roof'),
    'osm-23827960-984b547e5b898844': ('W', 'roof'),
    'osm-23827960-9feab509adc14a04': ('W', 'unclear'),
    'osm-23827960-cd7be36c876aad43': ('W', 'unclear'),
    'osm-23827960-d572674bbb33d2ce': ('W', 'unclear'),
    'osm-23827960-f0fc5ced9590433e': ('W', 'unclear'),
    'osm-23827960-f611ef19bdcce220': ('W', 'roof'),
    'osm-23828290-9d7b20317fcd2a18': ('M', 'roof'),
    'osm-23828290-c7629c456f7e4290': ('M', 'roof'),
    'osm-23828290-d8fcfcd2ca270128': ('M', 'roof'),
    'osm-490573610-5d1c90bb0d3eeb81': ('W', 'roof'),
    'osm-490573610-98579d1ecc948aeb': ('W', 'roof'),
    'osm-490573610-e701a15846611982': ('W', 'roof'),
    'osm-490573610-fea7bc36539bd441': ('M', 'unclear'),
}
# Retirements whose outline fit E places in the water off the eastern tip: they rest on the Baedeker plan alone.
BAEDEKER_ONLY = {
    'osm-1388010420-e652e61422b84974', 'osm-1388010670-100db40e904ea287', 'osm-1388022540-c132b2663d314ff8',
    'osm-19269850-75fe6c3eaea17b88', 'osm-19269850-788e9051811ac815', 'osm-19269850-7c4408690f7a775f',
    'osm-19269850-c6bab60fb20ae955', 'osm-23828290-2c9e97bc488021a8', 'osm-23828290-654d594f66b9a90f',
    'osm-23828290-ca0bbf2a4793c935', 'osm-23828290-dee668d13746eabe', 'osm-23828290-f1ab7d4688e7e429'
}
# The island's land on the Ughi and 1846 engravings, traced by hand along the inner edge of the engraved water. Water
# inside the sheet and off this land counts as open ground. On Ughi the whole shore lies on the sheet: the north shore
# runs along the inner edge of the eastern quay band, which Ughi leaves empty, and takes in the Zitelle dome and the
# S. Giovanni block that stand on it; the west, south and east shores follow the engraved shore, picked at 5x to 6x
# against a 182 grey-level contour of the tiles (giudecca-1500- and giudecca-c1729-independent-final-recheck-i5.json,
# bakeCorrections[0]).
LAND = {
    'c1729': [
        (8962718.2, 6006839.5), (8962825.8, 6006862.6), (8962902.8, 6006908.8), (8962937.4, 6006928),
        (8962995.1, 6006958.8), (8963091.2, 6006993.4), (8963195.1, 6007016.5), (8963292, 6007039.5),
        (8963407.4, 6007043.4), (8963476.6, 6007024.2), (8963545.8, 6007001.1), (8963583.5, 6006980.5),
        (8963599.7, 6006978), (8963661.2, 6006951.1), (8963722.8, 6006920.3), (8963745, 6006891), (8963749, 6006869),
        (8963771, 6006851), (8963782.5, 6006840.5),
        # East shore, from the tip.
        (8963790, 6006852), (8963791, 6006870), (8963791, 6006900), (8963790, 6006924), (8963788, 6006940),
        (8963784, 6006956), (8963778, 6006980), (8963775, 6006996), (8963766, 6007010), (8963766, 6007024),
        (8963756, 6007044), (8963744, 6007060), (8963734, 6007076), (8963717, 6007093), (8963708, 6007105),
        (8963700, 6007113), (8963690, 6007123), (8963670, 6007133), (8963650, 6007141.7), (8963630, 6007150),
        (8963610, 6007158), (8963590, 6007166.7), (8963567, 6007170),
        # South shore, westward; it crosses the rio mouths, which WATER takes out.
        (8963513, 6007176), (8963480, 6007177.5), (8963430, 6007178.3), (8963390, 6007177), (8963310, 6007176.5),
        (8963260, 6007176), (8963220, 6007174), (8963190, 6007169), (8963168, 6007165), (8963147, 6007163),
        (8963133, 6007163), (8963118, 6007158), (8963095, 6007156), (8963073, 6007154), (8963057, 6007153),
        (8963040, 6007151), (8963017, 6007155), (8962998, 6007153), (8962973, 6007149), (8962953, 6007146),
        (8962937, 6007142), (8962912, 6007135), (8962892, 6007132), (8962887, 6007127), (8962873, 6007122),
        (8962857, 6007115), (8962837, 6007108), (8962813, 6007093), (8962800, 6007085), (8962780, 6007075),
        (8962760, 6007060), (8962737, 6007042.5), (8962666, 6007004),
        # West shore, northward.
        (8962676, 6006995), (8962682, 6006980), (8962688, 6006960), (8962693, 6006940), (8962698, 6006920),
        (8962704, 6006900), (8962711, 6006880), (8962716, 6006855)],
    '1846': [
        (8962702.8, 6006862.6), (8962795.1, 6006893.4), (8962902.8, 6006943.4), (8962995.1, 6006970.3),
        (8963102.8, 6006997.2), (8963172, 6007012.6), (8963210.5, 6007031.8), (8963292, 6007043.4),
        (8963407.4, 6007047.2), (8963461.2, 6007043.4), (8963522.8, 6007008.8), (8963599.7, 6006970.3),
        (8963676.6, 6006916.5), (8963738.2, 6006870.3), (8963761.2, 6006854.9), (8963765.1, 6006878),
        (8963753.5, 6006970.3), (8963730.5, 6007047.2), (8963692, 6007124.2), (8963653.5, 6007178),
        (8963522.8, 6007185.7), (8963368.9, 6007189.5), (8963292, 6007185.7), (8963210.5, 6007174.2),
        (8963133.5, 6007170.3), (8962979.7, 6007166.5), (8962872, 6007151.1), (8962748.9, 6007085.7),
        (8962702.8, 6007074.2), (8962672, 6007028), (8962687.4, 6006904.9)],
}
# On the hand-traced Ughi plan built ground is the land less the open ground, so the strips between the land line and the
# garden polygons (quays, shore margins, corridors between gardens) would count as built. Built strips narrower than
# twice this width are dropped, an opening of builtGround (giudecca-c1729-independent-final-recheck-i4.json,
# bakeCorrections[1]).
STRIP_HALF_WIDTH = {'c1729': 4}
# The rios Ughi engraves between gardens on their way to the south lagoon, traced by hand on the registered tiles at 5x
# to 6x along the banks and the facing garden edges (global z16 pixels). They count as water, not built ground: the
# land line crosses their mouths, so without them the tolerance rule read the rio as built
# (giudecca-c1729-independent-final-recheck-i5.json, bakeCorrections[0]). Their other reaches run beside built blocks.
WATER = {
    'c1729': {
        'sant-eufemia': [(8962899.5, 6007050.5), (8962907, 6007053), (8962907, 6007152), (8962899.5, 6007145)],
        'ponte-picolo': [(8963042, 6007108), (8963067, 6007090.5), (8963047, 6007118), (8963037, 6007168),
                         (8963022, 6007168), (8963022, 6007153), (8963039.5, 6007128)],
        'ponte-longo': [(8963163, 6007088), (8963177, 6007093), (8963172, 6007180), (8963145, 6007180),
                        (8963147, 6007163), (8963150, 6007150), (8963160, 6007100)],
        'croce': [(8963405, 6007046), (8963411, 6007046), (8963406, 6007100), (8963402, 6007150), (8963402, 6007195),
                  (8963396, 6007195), (8963398, 6007150), (8963402.5, 6007100)],
    },
}
# Check points east of the Rio della Croce for the Ughi placement, which keeps the atlas fit and the documented shift
# (giudecca-c1729-independent-final-recheck-i5.json, bakeCorrections[1]). Plan pixels picked on the registered tiles at
# 8x to 20x; modern positions from ARPAV's CTRN Edifici and OpenStreetMap, read on 30 November 2026. None of them is a
# fit point of the atlas affine (scripts/surveys/control-points.csv) or of the shift (Ponte Longo and Redentore).
CTRN_WMS = 'https://gaia.arpa.veneto.it/geoserver/wms?service=WMS&version=1.1.1&request=GetFeatureInfo&layers=geonode%3Av_edifici&query_layers=geonode%3Av_edifici&srs=EPSG%3A4326&width=256&height=256&x=128&y=128&format=image%2Fpng&info_format=application%2Fjson&feature_count=200'
EAST_CHECKS = {
    'CR': dict(pixel=PICKS['c1729']['CR'],
               feature=dict(en='north mouth of the Rio della Croce', it='bocca settentrionale del rio della Croce'),
               source='research/data/giudecca-1997.json, giudecca-rio-croce (as the CR control)'),
    'SCR': dict(pixel=(8963479.5, 6007075), modern=(12.3352538, 45.4248751),
                feature=dict(en='Santa Croce church, the block Ughi labels S. Croce',
                             it='chiesa di Santa Croce, il blocco che Ughi indica come S. Croce'),
                source=f'CTRN records 2812009 and 2812010, centroid of their union ({CTRN_WMS}&bbox=12.33469,45.42446,12.33589,45.42526&buffer=25); OpenStreetMap way 138804279'),
    'CIT': dict(pixel=(8963583.5, 6006987.5), modern=(12.3391187, 45.4269263),
                feature=dict(en='Zitelle dome, the octagon Ughi labels le Citelle',
                             it='cupola delle Zitelle, l’ottagono che Ughi indica come le Citelle'),
                source=f'CTRN record 2813380, the round drum, centroid ({CTRN_WMS}&bbox=12.33855,45.42660,12.33975,45.42740&buffer=40)'),
    'TIP': dict(pixel=(8963782.5, 6006840.5), modern=(12.3416591, 45.4283511),
                feature=dict(en='north-east tip, where the north quay meets the east shore',
                             it='punta nord-orientale, dove la riva settentrionale incontra quella orientale'),
                source='OpenStreetMap node 1713498751, the tip of the Giudecca island outline (relation 2683672)'),
}
# The placement's own fit points: the c. 1729 fit rows of the atlas affine and the two references of the documented shift.
PLACEMENT_FIT = [f'atlas-{row["reference_id"]}' for row in csv.DictReader((ROOT / 'scripts/surveys/control-points.csv').open())
                 if row['edition'] == 'c1729' and row['role'] == 'fit'] + ['shift-ponte-longo', 'shift-redentore']
EAST_REGISTRATION = ROOT / 'research/data/period-city/giudecca-ughi-east-registration.json'
# Ughi's Zitelle as drawn: the domed octagon on the quay, the long range behind it and the court block labelled le Cit.,
# traced at 12x. CIT shows that Ughi draws the church about 153 m from its site while the placement holds within 10 m
# at the Rio della Croce, Santa Croce and the tip, so the plan cannot say whether an outline near either position stood
# by the church. Such an outline is decided only where the plan reads the same with the complex where Ughi draws it and
# with it moved onto the church's site; otherwise it keeps position and footprint D (keep-graded-d).
ZITELLE_UGHI = [(8963576, 6006988), (8963583, 6006980), (8963587, 6006977.5), (8963614.5, 6007017), (8963612, 6007020),
                (8963595, 6007019.5), (8963586, 6007008), (8963579, 6006995)]
# Outlines that the tolerance keeps on Ughi but that the plan check of the re-check after I4 reads on ground Ughi draws
# open (giudecca-1500- and giudecca-c1729-independent-final-recheck-i4.json, checked): they keep position and footprint D
# (gradeRecords). The re-traced shore settles the other two it named by the rule: osm-23828290-23a27da61126f8fd in the
# water off the south shore and osm-1388413220-7d7108d672826519 across the west shore both retire.
UGHI_READINGS = {
    'osm-20804210-adb0b681dc0b386f': ('on the pale quay band of the north shore, where Ughi draws no building, within 20 m of built ground',
                                      'sulla fascia chiara della fondamenta settentrionale, dove Ughi non disegna edifici, entro 20 m dal costruito'),
}
# Outlines that the tolerance keeps on Ughi although all of them lies in a rio he engraves as water (WATER), because built
# ground lies within 20 m across the rio. They keep position and footprint D, with Ughi's reading of the rio
# (giudecca-1500- and giudecca-c1729-independent-final-recheck-i7.json, bakeCorrections[0]).
RIO_READINGS = {
    'ponte-longo': ('in the Rio del Ponte Longo near its mouth. Ughi engraves the rio there 15 to 20 m east of the modern rio, so on the modern rio’s line the outline stands on the garden of the east bank, where the 1846 plan shows garden',
                    'nel rio del Ponte Longo vicino alla sua bocca. Ughi vi incide il rio da 15 a 20 m a est del rio moderno, perciò sulla linea del rio moderno la sagoma cade sull’orto della riva orientale, dove la pianta del 1846 mostra un orto'),
}
# The share of an outline that must lie in the engraved rio for it to count as lying in it.
IN_RIO = 0.99
# c. 1886 outlines with less than half on the Wagner & Debes sheet, read on the part that lies on it
# (giudecca-c1886-independent-final-recheck-i5.json, outsideScope; giudecca-1913-independent-final-recheck-i5.json,
# bakeCorrections[0]). Where that part lies in the plan's water beyond the 15 m tolerance, and the rest lies farther from
# the shore, the outline retires ('open', cause off-sheet-plan); a part too small to read leaves it with position and
# footprint D ('unsettled').
OFF_SHEET_C1886 = {
    'osm-19269850-4d14962c3b073fa0': ('open', 'the 45% of it on the sheet lies in the plan’s water off the south-east shore, 18 m from built ground',
                                      'il 45% che cade sul foglio è nell’acqua della pianta al largo della riva sud-orientale, a 18 m dal costruito'),
    'osm-23828290-23a27da61126f8fd': ('open', 'the 43% of it on the sheet lies on the south shore line and in the plan’s water beyond it, 97 m from built ground',
                                      'il 43% che cade sul foglio è sulla linea della riva meridionale e nell’acqua della pianta oltre di essa, a 97 m dal costruito'),
    'osm-23828290-4add6fd73e1cf4b4': ('unsettled', 'only 4% of it lies on the sheet, at its edge in the water off the mouth of the Rio della Croce',
                                      'solo il 4% cade sul foglio, al suo margine nell’acqua davanti alla bocca del rio della Croce'),
}
# What the registered 1846 plan shows under the same three outlines (giudecca-1913-independent-final-recheck-i5.json,
# bakeCorrections[0]), with the distance from its traced built ground.
PLAN_1846 = {
    'osm-19269850-4d14962c3b073fa0': ('orchard ground, 116 m from built ground', 'un frutteto, a 116 m dal costruito'),
    'osm-23828290-23a27da61126f8fd': ('garden plots at the south shore, 99 m from built ground', 'orti sulla riva meridionale, a 99 m dal costruito'),
    'osm-23828290-4add6fd73e1cf4b4': ('a garden beside the Rio della Croce at the south shore, 16 m from built ground and so within the plan’s 30 m tolerance',
                                      'un orto accanto al rio della Croce sulla riva meridionale, a 16 m dal costruito e quindi entro la tolleranza di 30 m della pianta'),
}
# 1913 outlines off Baedeker's sheet that the registered c. 1886 plan shows on open ground or does not read, with the
# 1911 photoplan reading through the fit the mask uses (giudecca-1913-independent-final-recheck-i4.json, checked[7], and
# -i5.json, bakeCorrections[0]). An outline the photoplan shows on open ground retires, one it shows under a roof stays,
# and the others stay with position and footprint D (gradeRecords).
WATER_E = ('water, which settles nothing, since fit E misses by up to 44.3 m here',
           'acqua, che non decide nulla, perché qui la registrazione E sbaglia fino a 44,3 m')
WATER_E_SHORE = ('water 25 to 45 m off the south shore, as are the modern outlines beside it, which settles nothing, since fit E misses by up to 44.3 m',
                 'acqua a 25–45 m dalla riva meridionale, come le sagome moderne accanto, che non decide nulla, perché la registrazione E sbaglia fino a 44,3 m')
OFF_SHEET_1913 = {
    'osm-19269850-bb13dc98dd7c6867': ('M', 'open', 'a long orchard strip beside a path', 'una lunga striscia di frutteto accanto a un sentiero'),
    'osm-19269850-4d14962c3b073fa0': ('E', 'unsettled', 'water about 60 m off the south-east shore, as are the modern outlines along that shore, which settles nothing, since fit E misses by up to 44.3 m',
                                      'acqua a circa 60 m dalla riva sud-orientale, come le sagome moderne lungo quella riva, che non decide nulla, perché la registrazione E sbaglia fino a 44,3 m'),
    'osm-20804210-07db60df9c12c60f': ('E', 'unsettled', *WATER_E),
    'osm-20804210-40386016652afce8': ('E', 'unsettled', *WATER_E),
    'osm-20804210-7cdfa40832c32b5c': ('E', 'unsettled', *WATER_E),
    'osm-20804210-ddfaea6127537a65': ('E', 'unsettled', *WATER_E),
    'osm-23827960-361bab1d445f5edb': ('W', 'roof', 'a pale roof under its north half', 'una copertura chiara sotto la sua metà settentrionale'),
    'osm-23828290-23a27da61126f8fd': ('E', 'unsettled', *WATER_E_SHORE),
    'osm-23828290-4add6fd73e1cf4b4': ('E', 'unsettled', *WATER_E_SHORE),
    'osm-23828290-f59a5d9f2c0374c6': ('M', 'unsettled', 'a path at a garden edge, with a building about 15 m away, within the fit’s error',
                                      'un sentiero al margine di un giardino, con un edificio a circa 15 m, entro l’errore della registrazione'),
}
# De' Barbari's 1500 view has no geographic fit for the Giudecca (research/notes/city/woodcut-1500-alignment.md). It shows the west
# stretch and the east stretch, from the Redentore strip to the S. Zuane Battista campanile, with walled gardens and
# open marsh behind the north frontage; the Auster wind head hides the middle. The stretches are matched to the
# island by the rios on either side of the clouds, so an outline whose centroid lies between these longitudes is
# unresolved in 1500.
WOODCUT_HIDDEN = (12.3233, 12.3280)
# An outline retires when at least this share of it lies inside the plan and beyond the tolerance from built ground.
SHARE = 0.5
RECHECK = 'public/reviews/district-audits/giudecca-{}-independent-final-recheck.json'
# Modern non-housing outlines that the re-checks list as needing no plan check (OSM tags from osm-tags.json.gz).
NON_PLAN = [
    dict(id='osm-23827960-070a460089f3ab14', editions=EDITIONS, osm='https://www.openstreetmap.org/way/1278448411',
         reason=dict(en='OpenStreetMap tags this outline building=bunker, a modern structure.',
                     it='OpenStreetMap descrive questa sagoma come building=bunker, una struttura moderna.')),
    dict(id='osm-23827960-c52645f0e9d6d07d', editions=EDITIONS[1:], osm='https://www.openstreetmap.org/way/138843073',
         reason=dict(en='OpenStreetMap tags this outline amenity=boat_storage: a modern boat store, not a house.',
                     it='OpenStreetMap descrive questa sagoma come amenity=boat_storage: un deposito di barche moderno, non una casa.')),
    dict(id='osm-7917867142-19c04422da87f907', editions=['1913'], osm='https://www.openstreetmap.org/way/791786714',
         reason=dict(en='OpenStreetMap tags this outline building=greenhouse, 2 m high: a modern greenhouse, held at 11.6 m.',
                     it='OpenStreetMap descrive questa sagoma come building=greenhouse, alta 2 m: una serra moderna, mantenuta a 11,6 m.')),
]
# Held outlines that the re-checks ask to pass through the same plan check (their decisions are in "checks").
HELD = {'osm-20804210-9012c7bd7c0d2a73': EDITIONS, 'osm-20804210-f6726d0537930a01': EDITIONS,
        'osm-1388412270-223da441a639b4ab': ['1913'], 'osm-1388412270-f17c4cb851aa0d92': ['1913'],
        'osm-1388413220-c15482248d960440': ['1913'], 'osm-1388413220-d1b4dc2e316ea2c8': ['1913']}
PHOTOPLAN = dict(title='Tardivo balloon photoplan, 1911', url='https://www.conoscerevenezia.it/?p=123301',
                 image='https://www.conoscerevenezia.it/wp-content/uploads/2026/01/Fotopiano-1911.jpg',
                 sha256='ce2bc2cd9fceba7d8384bdc843ffb37e59f0f557a586a7b532785c8f483b77ff',
                 fit='W of public/reviews/district-audits/giudecca-1913.json (held-out 11.3 and 13.1 m)')
FAI = 'https://fondoambiente.it/luoghi/chiesa-di-santa-maria-della-presentazione-detta-delle-zitelle'
CISA = 'https://mediateca.palladiomuseum.org/palladio/opera.php?id=10'
CTRN = 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici'
# Sources the grade records cite. The re-baker registers each with Evidence.cite, except arpav-ctrn-edifici, which the
# bake's REGISTRY already holds, and the event reference, which the bake registers with the event.
GRADE_SOURCES = {
    'tardivo-1911': dict(title=dict(en='Tardivo balloon photoplan, 1911', it='Fotopiano da pallone di Tardivo, 1911'),
                         url='https://www.conoscerevenezia.it/?p=123301'),
    'fai-zitelle': dict(title=dict(en='FAI, Chiesa di Santa Maria della Presentazione detta delle Zitelle',
                                   it='FAI, Chiesa di Santa Maria della Presentazione detta delle Zitelle'), url=FAI),
    'cisa-zitelle': dict(title=dict(en='Palladio Museum, Chiesa delle Zitelle, Venezia', it='Palladio Museum, Chiesa delle Zitelle, Venezia'),
                         url=CISA),
    'osm-way-618099280': dict(title=dict(en='© OpenStreetMap contributors · way 618099280', it='© OpenStreetMap contributors · elemento 618099280'),
                              url='https://www.openstreetmap.org/way/618099280'),
    'ughi-c1729': dict(title=dict(en='Lodovico Ughi, Iconografica rappresentatione della inclita città di Venezia, c. 1729',
                                  it='Lodovico Ughi, Iconografica rappresentatione della inclita città di Venezia, c. 1729'),
                       url=PLANS['c1729'][1]),
    'ettling-c1863': dict(title=dict(en='Ettling, Venice, c. 1863', it='Ettling, Venezia, 1863 circa'), url=PLANS['c1863'][1]),
    'wagner-debes-c1886': dict(title=dict(en='Wagner & Debes, Venezia, c. 1886', it='Wagner & Debes, Venezia, 1886 circa'),
                               url=PLANS['c1886'][1]),
    'baedeker-1913': dict(title=dict(en='Baedeker, Venezia, 1913', it='Baedeker, Venezia, 1913'), url=PLANS['1913'][1]),
    'bpl-1846': dict(title=dict(en='Pianta di Venezia, revised through 1846', it='Pianta di Venezia, aggiornata al 1846'),
                     url=PLANS['1846'][1]),
}
# Stock outlines whose nearby built ground does not identify the footprint on the 1846 engraving.
# Each was checked on the registered sheet, in the named polygon of OPEN['1846'].
OPEN_BANK_1846 = {
    'osm-19269850-89fd4452a691287d': 'G8', 'osm-23828290-108befcf8539f3ab': 'G8',
    'osm-23828290-8b72f994b5325b2b': 'G8', 'osm-23828290-abeec0aff2a0f53b': 'G8',
    'osm-23828290-d58e8f23f1657a79': 'G8',
    'osm-1388412270-63a0eb1ea5517341': 'G3', 'osm-1388412270-84f558935e9f0597': 'G3',
    'osm-23827960-92ffcb506aab043c': 'G1',
    'osm-19269850-86b0cafc196305d0': 'G10', 'osm-23828290-4add6fd73e1cf4b4': 'G10',
    'osm-23828290-8ad1535eabcbd33f': 'G10', 'osm-23828290-f59a5d9f2c0374c6': 'G10',
}
BANK_READINGS_1846 = {
    'G1': ('a canal bank and path beside cultivated ground', 'una sponda e un sentiero accanto al terreno coltivato'),
    'G3': ('beds and paths between the canal and the lagoon shore', 'aiuole e sentieri fra il rio e il margine lagunare'),
    'G8': ('the edge of the garden on the east bank at the mouth of the Rio del Ponte Longo',
           'il margine dell’orto sulla sponda orientale alla foce del rio del Ponte Longo'),
    'G10': ('beds and paths in the garden east of the Rio della Croce', 'aiuole e sentieri nell’orto a est del rio della Croce'),
}

# Grade records the re-baker writes onto walls the mask keeps (research/notes/city/period-city.md, "Giudecca period mask").
GRADES = [
    dict(id='osm-7914047330-35bd0b5c95612dd8', editions=['1913'], attributes=dict(
        footprint=dict(grade='C', sources=['tardivo-1911'], note=dict(
            en='On the 1911 photoplan (fit W) a roof of about the same extent lies under this outline, its sides within about 6 m of the modern ones.',
            it='Nel fotopiano del 1911 (registrazione W) sotto questa sagoma c’è una copertura di estensione simile, con i lati entro circa 6 m da quelli moderni.')),
        height=dict(grade='C', sources=['tardivo-1911', 'arpav-ctrn-edifici'], note=dict(
            en='The CTRN eaves of 23.06 m are carried back, assuming the building persisted. The photoplan’s long shadows show a tall range here but do not measure it, and no dated source gives its 1913 height.',
            it='La gronda CTRN di 23,06 m è riportata a ritroso, nell’ipotesi che l’edificio sia rimasto. Le lunghe ombre del fotopiano mostrano qui un corpo alto ma non ne danno la misura, e nessuna fonte datata ne riporta l’altezza nel 1913.')))),
    dict(id='osm-6180992802-b899c5e9d7b436e1', editions=['1913'], attributes=dict(
        footprint=dict(grade='D', sources=['tardivo-1911'], note=dict(
            en='The 1911 photoplan shows built ground of the Stucky group at this point but no separate structure matching the 19 m² modern outline.',
            it='Il fotopiano del 1911 mostra qui terreno edificato del complesso Stucky, ma nessuna struttura distinta corrispondente alla sagoma moderna di 19 m².')),
        height=dict(grade='D', sources=['tardivo-1911', 'osm-way-618099280'], note=dict(
            en='The 33 m height is a modern OpenStreetMap tag. No dated source gives the height of a structure here in 1913.',
            it='L’altezza di 33 m è un attributo moderno di OpenStreetMap. Nessuna fonte datata indica l’altezza di una struttura in questo punto nel 1913.')))),
    dict(id='osm-19269850-175f98d4d669b13d', editions=EDITIONS[1:] + ['1997', 'today'], height=16.01, attributes=dict(
        height=dict(grade='C', sources=['arpav-ctrn-edifici'], surveyIds=['2813309', '2812329', '2813310'], note=dict(
            en='One outline covers the Zitelle church and its hospice wings (OpenStreetMap relation 2382773). CTRN records 2813309, 2812329 and 2813310, which span the wings, give eaves of 15.95–16.67 m, and the outline is drawn at their median, 16.01 m, not at the lower median of all the records centred in it (7.63 m), most of which are lower ranges of 4.74–9.10 m. The church body and the drum of its dome stand above it as their own volumes, from CTRN records 2813552 (eaves 19.52 m) and 2813380 (eaves 22.36 m). The CTRN mapping dates from 2007 or earlier; persistence since the church’s construction is assumed.',
            it='Un’unica sagoma comprende la chiesa delle Zitelle e le ali dell’ospizio (relazione OpenStreetMap 2382773). I record CTRN 2813309, 2812329 e 2813310, che si estendono sulle ali, danno gronde di 15,95–16,67 m, e la sagoma è disegnata alla loro mediana, 16,01 m, anziché alla mediana inferiore di tutti i record centrati in essa (7,63 m), per lo più corpi bassi di 4,74–9,10 m. Il corpo della chiesa e il tamburo della cupola sorgono sopra di essa come volumi propri, dai record CTRN 2813552 (gronda 19,52 m) e 2813380 (gronda 22,36 m). La CTRN risale al 2007 o prima; si presume la permanenza dalla costruzione della chiesa.')),
        roof=dict(grade='D', sources=['fai-zitelle', 'tardivo-1911', 'cisa-zitelle', 'arpav-ctrn-edifici'], note=dict(
            en='The roof is the bake’s generated roof over the whole outline, so it does not show the church’s roof. FAI describes a large central dome, which the 1911 photoplan shows. ARPAV’s CTRN service, which refused connections on 29 November 2026, returned the church body (record 2813552) and the drum of the dome (record 2813380) on 30 November; they stand above this outline with flat caps at their eaves, and no source gives the dome’s profile, so the dome is not drawn.',
            it='La copertura è quella generata dall’elaborazione sull’intera sagoma, e non mostra quindi quella della chiesa. Il FAI descrive una grande cupola centrale, che il fotopiano del 1911 mostra. Il servizio CTRN di ARPAV, che ha rifiutato le connessioni il 29 novembre 2026, ha restituito il 30 novembre il corpo della chiesa (record 2813552) e il tamburo della cupola (record 2813380); sorgono sopra questa sagoma con coperture piane alla gronda, e nessuna fonte dà il profilo della cupola, perciò la cupola non è disegnata.')),
        appearance=dict(grade='C', sources=['fai-zitelle', 'tardivo-1911'], note=dict(
            en='Inferred from type: the walls take the bake’s period palette for masonry. FAI and the 1911 photoplan record the church’s form, a façade between the hospice wings under a central dome, but not its colours.',
            it='Dedotto dal tipo: i muri prendono la tavolozza d’epoca dell’elaborazione per la muratura. Il FAI e il fotopiano del 1911 documentano la forma della chiesa, una facciata fra le ali dell’ospizio sotto una cupola centrale, ma non i suoi colori.')),
        date=dict(grade='C', sources=['period-city-event-zitelle-church-built', 'fai-zitelle', 'cisa-zitelle'], note=dict(
            en='The church stands from its construction: the Palladio Museum dates the first stone to 1581 and the consecration to 1588, and FAI records the inauguration in 1586 (event zitelle-church-built). These are secondary accounts, and the event grades the date C, so the date is C.',
            it='La chiesa esiste dalla sua costruzione: il Palladio Museum data la prima pietra al 1581 e la consacrazione al 1588, e il FAI ne registra l’inaugurazione nel 1586 (evento zitelle-church-built). Sono resoconti secondari e l’evento ha grado C, perciò la data ha grado C.')))),
]


def d_grades(sources, en, it):
    return {attribute: dict(grade='D', sources=sources, note=dict(en=en, it=it)) for attribute in ('position', 'footprint')}


def grade_records(record):
    """GRADES and the position and footprint D records of the outlines the mask keeps without settling them."""
    records = list(GRADES)
    decided = {edition: {row[0]: row[-1] for row in rows} for edition, rows in record['checks'].items()}
    east = {item['id']: item for item in record['registration']['c1729']['east']['checkPoints']}
    cit = math.hypot(east['CIT']['eastMeters'], east['CIT']['northMeters'])
    frame = max(math.hypot(east[name]['eastMeters'], east[name]['northMeters']) for name in ('CR', 'SCR', 'TIP'))
    readings = {'retire': ('on open ground, more than 20 m from built ground', 'su terreno aperto, a oltre 20 m dal costruito'),
                'keep': ('within 20 m of built ground', 'entro 20 m dal costruito')}
    for identifier in sorted(decided['c1729']):
        if decided['c1729'][identifier] != 'keep-graded-d':
            continue
        editions = [edition for edition in ('1500', 'c1729') if decided[edition].get(identifier) == 'keep-graded-d']
        if identifier in record['inRio']:
            reading, reading_it = RIO_READINGS[record['inRio'][identifier]]
            records.append(dict(id=identifier, editions=editions, attributes=d_grades(['ughi-c1729', 'bpl-1846'],
                f'On the registered Ughi plan all of this outline lies {reading}. The 20 m tolerance keeps it only because built ground lies across the rio, and no reading of Ughi shows a building here; in 1500 the atlas follows Ughi, as de’ Barbari’s view gives no fit. Its position and footprint are graded D.',
                f'Nella pianta registrata di Ughi tutta questa sagoma cade {reading_it}. La tolleranza di 20 m la mantiene solo perché oltre il rio c’è terreno costruito, e nessuna lettura di Ughi vi mostra un edificio; nel 1500 l’atlante segue Ughi, perché la veduta di de’ Barbari non ha registrazione. Posizione e sagoma hanno grado D.')))
            continue
        if identifier in UGHI_READINGS:
            reading, reading_it = UGHI_READINGS[identifier]
            records.append(dict(id=identifier, editions=editions, attributes=d_grades(['ughi-c1729'],
                f'On the registered Ughi plan this outline stands {reading}. The plan’s registration misses by a held-out median of 17 m, so the 20 m tolerance keeps the outline, but Ughi draws no building here; in 1500 the atlas follows Ughi, as de’ Barbari’s view gives no fit. Its position and footprint are graded D.',
                f'Nella pianta registrata di Ughi questa sagoma cade {reading_it}. La registrazione della pianta sbaglia con una mediana di 17 m sui punti di controllo esclusi, per cui la tolleranza di 20 m mantiene la sagoma, ma Ughi qui non disegna edifici; nel 1500 l’atlante segue Ughi, perché la veduta di de’ Barbari non ha registrazione. Posizione e sagoma hanno grado D.')))
            continue
        item = record['zitelleUnsettled'][identifier]
        drawn, site = readings[item['asDrawn']], readings[item['atSite']]
        records.append(dict(id=identifier, editions=editions, attributes=d_grades(['ughi-c1729', 'arpav-ctrn-edifici'],
            f'Ughi draws the Zitelle church {cit:.0f} m from its site (CTRN record 2813380), although his plan’s placement holds within {math.ceil(frame)} m at the Rio della Croce, Santa Croce and the island’s tip. With the church where Ughi draws it this outline stands {drawn[0]}; with the church on its site it stands {site[0]}. The plan cannot settle which, so the modern outline is kept but its position and footprint are graded D. In 1500, before the church was built (1581–1588), the atlas follows Ughi, as de’ Barbari’s view gives no fit.',
            f'Ughi disegna la chiesa delle Zitelle a {cit:.0f} m dal suo sito (record CTRN 2813380), benché la collocazione della sua pianta regga entro {math.ceil(frame)} m al rio della Croce, a Santa Croce e alla punta dell’isola. Con la chiesa dove la disegna Ughi questa sagoma cade {drawn[1]}; con la chiesa al suo posto cade {site[1]}. La pianta non permette di scegliere, perciò la sagoma moderna resta ma posizione e sagoma hanno grado D. Nel 1500, prima che la chiesa fosse costruita (1581–1588), l’atlante segue Ughi, perché la veduta di de’ Barbari non ha registrazione.')))
    for identifier, (verdict, reading, reading_it) in OFF_SHEET_C1886.items():
        if verdict == 'unsettled' and decided['c1886'].get(identifier) == 'keep-graded-d':
            plan_1846, plan_1846_it = PLAN_1846[identifier]
            records.append(dict(id=identifier, editions=['c1886'], attributes=d_grades(['wagner-debes-c1886', 'bpl-1846', 'ughi-c1729'],
                f'This outline lies off the Wagner & Debes sheet: {reading}. Under it the 1846 plan shows {plan_1846}, and Ughi draws water there. No c. 1886-era source shows a building here, so the modern outline is kept but its position and footprint are graded D.',
                f'Questa sagoma cade fuori dal foglio di Wagner & Debes: {reading_it}. La pianta del 1846 vi mostra {plan_1846_it}, e Ughi vi disegna acqua. Nessuna fonte dell’epoca del 1886 circa vi mostra un edificio, perciò la sagoma moderna resta ma posizione e sagoma hanno grado D.')))
    for identifier, (fit_, verdict, reading, reading_it) in OFF_SHEET_1913.items():
        if verdict != 'unsettled' or decided['1913'].get(identifier) != 'keep-graded-d':
            continue
        partial = OFF_SHEET_C1886.get(identifier)
        c1886 = (('The registered c. 1886 plan shows open ground under it', 'La pianta registrata del 1886 circa vi mostra terreno aperto') if partial is None else
                 (f'On the registered c. 1886 plan {partial[1]}', f'Nella pianta registrata del 1886 circa {partial[2]}'))
        plan_1846 = PLAN_1846.get(identifier)
        older = (('', '') if plan_1846 is None else
                 (f'; under it the 1846 plan shows {plan_1846[0]}', f'; la pianta del 1846 vi mostra {plan_1846[1]}'))
        records.append(dict(id=identifier, editions=['1913'], attributes=d_grades(
            ['wagner-debes-c1886'] + (['bpl-1846'] if plan_1846 else []) + ['tardivo-1911'],
            f'This outline lies off Baedeker’s 1913 sheet. {c1886[0]}{older[0]}, and the 1911 photoplan, through fit {fit_}, shows {reading}. No 1913-era source shows a building here, so the modern outline is kept but its position and footprint are graded D.',
            f'Questa sagoma cade fuori dal foglio Baedeker del 1913. {c1886[1]}{older[1]}, e il fotopiano del 1911, con la registrazione {fit_}, mostra {reading_it}. Nessuna fonte dell’epoca del 1913 vi mostra un edificio, perciò la sagoma moderna resta ma posizione e sagoma hanno grado D.')))
    records = merged(records)
    for identifier, zone in OPEN_BANK_1846.items():
        if decided['1846'].get(identifier) != 'keep-graded-d':
            continue
        en, it = BANK_READINGS_1846[zone]
        records.append(dict(id=identifier, editions=['1846'], attributes=d_grades(['bpl-1846'],
            f'The 1846 plan shows {en} here. The registered outline lies within traced open ground. Nearby built ground lies within the 30 m tolerance, but the plan does not identify this building. The modern outline is retained with position and footprint D.',
            f'La pianta del 1846 mostra qui {it}. La sagoma registrata ricade nel terreno aperto tracciato. Il costruito vicino rientra nella tolleranza di 30 m, ma la pianta non individua questo edificio. La sagoma moderna è mantenuta con posizione e perimetro di grado D.')))
        if decided['c1863'].get(identifier) == 'keep-graded-d':
            later = ('the shore beside a built range', 'la riva accanto a un corpo edificato') if zone == 'G8' else (
                'only the sheet margin at this outline', 'solo il margine del foglio in corrispondenza della sagoma')
            records.append(dict(id=identifier, editions=['c1863'], attributes=d_grades(['ettling-c1863', 'bpl-1846', 'wagner-debes-c1886'],
                f'Ettling’s sheet omits this site. The 1846 plan shows {en}, and the c. 1886 plan shows {later[0]}. Neither brackets an identifiable building here in c. 1863. Position and footprint remain D.',
                f'Il sito è fuori dal foglio di Ettling. La pianta del 1846 mostra {it}, e quella del 1886 circa mostra {later[1]}. Le due piante non individuano qui un edificio nel 1863 circa. Posizione e perimetro restano di grado D.')))
    return records


def merged(records):
    """Combine the historical notes that document paired readings across the off-sheet editions."""
    labels = dict(en={'c1886': 'c. 1886', '1913': '1913'}, it={'c1886': '1886 circa', '1913': '1913'})
    by_id = defaultdict(list)
    for record in records:
        by_id[record['id']].append(record)
    out = []
    for identifier, rows in by_id.items():
        if len(rows) == 1:
            out.append(rows[0])
            continue
        attributes = {}
        for attribute in rows[0]['attributes']:
            entries = [row['attributes'][attribute] for row in rows]
            if len({entry['grade'] for entry in entries}) != 1 or any(len(row['editions']) != 1 or set(row['attributes']) != set(rows[0]['attributes'])
                                                                      for row in rows):
                raise ValueError(f'Cannot merge the grade records of {identifier}')
            attributes[attribute] = dict(grade=entries[0]['grade'],
                                         sources=list(dict.fromkeys(source for entry in entries for source in entry['sources'])),
                                         note={language: ' '.join(f'{labels[language][row["editions"][0]]}: {entry["note"][language]}'
                                                                  for row, entry in zip(rows, entries)) for language in ('en', 'it')})
        out.append(dict(id=identifier, editions=[row['editions'][0] for row in rows], attributes=attributes))
    return out


ZITELLE_CTRN_REQUEST = ('https://gaia.arpa.veneto.it/geoserver/wms?service=WMS&version=1.1.1&request=GetFeatureInfo'
                        '&layers=geonode%3Av_edifici&query_layers=geonode%3Av_edifici&srs=EPSG%3A4326'
                        '&bbox=12.33830%2C45.42620%2C12.34000%2C45.42740&width=256&height=256&x=128&y=128&buffer=60'
                        '&format=image%2Fpng&info_format=application%2Fjson&feature_count=60')


def apply(geometry, function):
    """A geometry with function(x, y) -> (x, y) applied to every vertex."""
    return transform(geometry, lambda coords: np.array([function(x, y) for x, y in coords], dtype=float).reshape(-1, 2))


def local(lon, lat):
    """Ground metres east and north of the local origin (Web Mercator scaled to the ground at 45.426° N)."""
    return ((lon - LON0) / 360 * 2 ** Z * 256 * MPP,
            (math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat)))
             - math.log(math.tan(math.radians(LAT0)) + 1 / math.cos(math.radians(LAT0)))) / (2 * math.pi) * 2 ** Z * 256 * MPP)


def lonlat(e, n):
    lon = LON0 + e / MPP / (2 ** Z * 256) * 360
    y0 = math.log(math.tan(math.radians(LAT0)) + 1 / math.cos(math.radians(LAT0)))
    return lon, math.degrees(math.atan(math.sinh(y0 + n / MPP / (2 ** Z * 256) * 2 * math.pi)))


def placed(edition, px, py):
    """Local metres of a global z16 pixel as the atlas placement and the documented shift put it."""
    world = 2 ** Z * 256
    lon = px / world * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * py / world))))
    e, n = local(lon, lat)
    return e + SHIFT[edition][0], n + SHIFT[edition][1]


def controls():
    """Modern positions of the control features, from the published 1997 rio polygons and the Redentore outline."""
    rios = {item['id']: shape(item['geometry']) for item in json.loads((ROOT / 'research/data/giudecca-1997.json').read_text())['features']
            if item['properties']['kind'] == 'water'}
    out = {}
    for name, key in [('SB', 'san-biagio'), ('SE', 'sant-eufemia'), ('PP', 'ponte-picolo'), ('PL', 'ponte-longo'), ('CR', 'croce')]:
        rio = rios['giudecca-rio-' + key]
        x0, _, x1, y1 = rio.bounds
        mouth = rio.intersection(box(x0, y1 - 0.00012, x1, y1)).centroid
        out[name] = (round(mouth.x, 6), round(mouth.y, 6))
    for name, a, b in [('CV-SE', 'convertite', 'sant-eufemia'), ('CV-SB', 'convertite', 'san-biagio'),
                       ('PA-PL', 'pallada', 'ponte-longo'), ('PA-PP', 'pallada', 'ponte-picolo')]:
        junction = rios['giudecca-rio-' + a].intersection(rios['giudecca-rio-' + b]).centroid
        out[name] = (round(junction.x, 6), round(junction.y, 6))
    out['RED'] = (12.332389, 45.424969)  # OSM way 154856677 v12 footprint centroid (research/notes/districts/giudecca.md)
    return out


def fit(model, plan, ground):
    """Least-squares fit from plan-placed metres to ground metres, returned as a 3x2 matrix [[a, b], [c, d], [tx, ty]]."""
    plan, ground = np.asarray(plan, float), np.asarray(ground, float)
    if model == 'none':
        return np.array([[1.0, 0.0], [0.0, 1.0], [0.0, 0.0]])
    if model == 'similarity':
        rows, values = [], []
        for (x, y), (u, v) in zip(plan, ground):
            rows += [[x, -y, 1, 0], [y, x, 0, 1]]
            values += [u, v]
        a, b, tx, ty = np.linalg.lstsq(np.array(rows), np.array(values), rcond=None)[0]
        return np.array([[a, b], [-b, a], [tx, ty]])
    return np.linalg.lstsq(np.c_[plan, np.ones(len(plan))], ground, rcond=None)[0]


def registration(edition, modern):
    names = list(PICKS[edition])
    plan = [placed(edition, *PICKS[edition][name]) for name in names]
    ground = [local(*modern[name]) for name in names]
    matrix = fit(MODEL[edition], plan, ground)
    residuals, held_out = [], []
    for index, name in enumerate(names):
        residuals.append(float(np.hypot(*(np.r_[plan[index], 1] @ matrix - ground[index]))))
        keep = [j for j in range(len(names)) if j != index]
        held = fit(MODEL[edition], [plan[j] for j in keep], [ground[j] for j in keep])
        held_out.append(float(np.hypot(*(np.r_[plan[index], 1] @ held - ground[index]))))
    record = dict(model=MODEL[edition], documentedShiftM=list(SHIFT[edition]),
                  controls=[dict(id=name, modern=list(modern[name]), planPixelZ16=list(PICKS[edition][name]),
                                 documentedResidualM=round(float(np.hypot(*(np.asarray(plan[i]) - ground[i]))), 1),
                                 fittedResidualM=round(residuals[i], 1), heldOutResidualM=round(held_out[i], 1))
                            for i, name in enumerate(names)],
                  heldOutMedianM=round(float(np.median(held_out)), 1), heldOutMaxM=round(max(held_out), 1))
    # Tolerance: the held-out median rounded up to 5 m, at least 10 m.
    record['toleranceM'] = max(10, 5 * math.ceil(record['heldOutMedianM'] / 5))
    if MODEL[edition] != 'none':
        record['matrix'] = [[round(float(v), 6) for v in row] for row in matrix]
    return matrix, record


def east_registration(modern):
    """Residuals of the eastern check points under the documented Ughi placement, as research/data/period-city/
    giudecca-ughi-east-registration.json stores them (scripts/evidence-audit.mjs sheetResiduals recomputes the P90)."""
    points, checks = [], []
    for name, item in EAST_CHECKS.items():
        ground = item.get('modern') or modern[name]
        plan, true = placed('c1729', *item['pixel']), local(*ground)
        east, north = round(plan[0] - true[0], 2), round(plan[1] - true[1], 2)
        points.append(dict(id=name, role='check', feature=item['feature'], pixel=list(item['pixel']),
                           placedM=[round(plan[0], 2), round(plan[1], 2)], ground=list(ground),
                           groundM=[round(true[0], 2), round(true[1], 2)], source=item['source']))
        checks.append(dict(id=name, eastMeters=east, northMeters=north))
    ranked = sorted(math.hypot(c['eastMeters'], c['northMeters']) for c in checks)
    p90 = ranked[math.ceil(len(ranked) * 0.9) - 1]
    record = dict(sheetId='ughi-c1729/giudecca-east', placement=dict(
        en='The atlas affine of the c. 1729 sheet (the fit rows of scripts/surveys/control-points.csv) and the documented Giudecca shift of −15.6 m east and −1.8 m north (research/notes/districts/giudecca.md), with no local refit. Points are global z16 pixels of public/maps/v1/c1729; metres are east and north of 12.32° E, 45.426° N in the frame of scripts/giudecca-period-mask.py.',
        it='La trasformazione affine dell’atlante per il foglio del 1729 circa (le righe fit di scripts/surveys/control-points.csv) e lo spostamento documentato per la Giudecca di −15,6 m a est e −1,8 m a nord (research/notes/districts/giudecca.md), senza nuova registrazione locale. I punti sono pixel globali z16 di public/maps/v1/c1729; i metri sono verso est e nord da 12,32° E, 45,426° N nel sistema di scripts/giudecca-period-mask.py.'),
        shiftM=list(SHIFT['c1729']), fitIds=PLACEMENT_FIT, points=points, checkPoints=checks, p90Meters=round(p90, 2),
        status='within-target' if p90 <= 3 else 'outside-target')
    offset = tuple(-v for v in (checks[list(EAST_CHECKS).index('CIT')][k] for k in ('eastMeters', 'northMeters')))
    return record, offset


def mosaic(edition):
    image = Image.new('RGBA', (TILES_W * 256, TILES_H * 256))
    for dx in range(TILES_W):
        for dy in range(TILES_H):
            path = ROOT / f'public/maps/v1/{edition}/{Z}/{TILE_X + dx}/{TILE_Y + dy}.webp'
            if path.exists():
                image.paste(Image.open(path).convert('RGBA'), (dx * 256, dy * 256))
    pixels = np.asarray(image).astype(np.float32)
    return pixels[..., :3], pixels[..., 3] > 0


def disk(radius):
    y, x = np.ogrid[-radius:radius + 1, -radius:radius + 1]
    return x * x + y * y <= radius * radius


def mean_filter(values, radius):
    return ndimage.uniform_filter(values, 2 * radius + 1, mode='nearest')


def drop_small(mask, pixels):
    labels, count = ndimage.label(mask)
    sizes = ndimage.sum(mask, labels, range(1, count + 1))
    return np.isin(labels, 1 + np.flatnonzero(sizes >= pixels))


def to_pixels(edition, matrix, geometry):
    """A ground geometry (lon/lat) in the plan's mosaic pixels, through the inverse of its registration."""
    linear, offset = matrix[:2], matrix[2]
    inverse = np.linalg.inv(linear)
    world = 2 ** Z * 256

    def point(lon, lat):
        e, n = (np.asarray(local(lon, lat)) - offset) @ inverse
        e, n = e - SHIFT[edition][0], n - SHIFT[edition][1]
        plon, plat = lonlat(e, n)
        x = (plon + 180) / 360 * world - TILE_X * 256
        r = math.radians(plat)
        y = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * world - TILE_Y * 256
        return x, y
    return apply(geometry, point)


def to_ground(edition, matrix, geometry):
    """A mosaic-pixel geometry in local ground metres."""
    return apply(geometry, lambda x, y: tuple(np.r_[placed(edition, x + TILE_X * 256, y + TILE_Y * 256), 1] @ matrix))


def vectorize(mask):
    """Union of the pixel runs of a boolean mask, in mosaic pixels."""
    boxes = []
    for row in range(mask.shape[0]):
        line = np.r_[False, mask[row], False].astype(np.int8)
        edges = np.flatnonzero(np.diff(line))
        boxes += [box(start, row, end, row + 1) for start, end in zip(edges[::2], edges[1::2])]
    return union_all(boxes) if boxes else Polygon()


def island(edition, matrix, shape_px):
    """The modern Giudecca and Sacca Fisola land in the plan's pixels, as a raster mask."""
    canvas = Image.new('1', (shape_px[1], shape_px[0]), 0)
    draw = ImageDraw.Draw(canvas)
    for item in json.loads((ROOT / 'research/data/production-areas.geojson').read_text())['features']:
        if item['properties']['areaId'] != 'giudecca':
            continue
        polygon = to_pixels(edition, matrix, shape(item['geometry']))
        for part in getattr(polygon, 'geoms', [polygon]):
            draw.polygon(list(part.exterior.coords), fill=1)
            for hole in part.interiors:
                draw.polygon(list(hole.coords), fill=0)
    return np.asarray(canvas, dtype=bool)


def built_mask(edition, matrix):
    rgb, valid = mosaic(edition)
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    if edition in ('c1886', '1913'):
        # Built ground is printed in salmon. Closing bridges the black lettering over the blocks.
        built = (red - green > 22) & (red - blue > 30) & (red > 120)
        built = ndimage.binary_opening(ndimage.binary_closing(built, disk(2)), disk(1))
    elif edition == 'c1863':
        # Ettling hatches built ground and leaves open ground plain. The engraved shore band next to open water and
        # anything off the island are excluded.
        gray = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
        water = ndimage.binary_opening(mean_filter(gray, 4) > 178, disk(6))
        water = drop_small(water, 20000)
        land = ndimage.binary_erosion(island(edition, matrix, gray.shape), disk(3))
        built = (mean_filter(gray, 2) < 150) & land & ~ndimage.binary_dilation(water, disk(12))
        built = ndimage.binary_opening(built, disk(2))
    else:
        return None, valid
    return drop_small(built & valid, 30), valid


def walls(path):
    """Giudecca stock walls per edition slot 0–5, as local-metre footprints."""
    areas = [shape(item['geometry']) for item in json.loads((ROOT / 'research/data/production-areas.geojson').read_text())['features']]
    owners = [item['properties']['areaId'] for item in json.loads((ROOT / 'research/data/production-areas.geojson').read_text())['features']]
    giudecca = union_all([area for area, owner in zip(areas, owners) if owner == 'giudecca'])
    others = [area for area, owner in zip(areas, owners) if owner != 'giudecca']
    near = giudecca.buffer(0.002).envelope
    parts = defaultdict(list)
    with open(path) as stream:
        for line in stream:
            fragment = json.loads(line)
            # The Zitelle church body and drum are survey volumes of a dated landmark, drawn from c. 1729 above the
            # outline the mask decides; like the modern structures, they are not part of the population
            # (giudecca-c1729-independent-final-recheck-i7.json, followUps[0]).
            if fragment['first'] > 5 or fragment['id'].startswith('giudecca-zitelle-'):
                continue
            geometry = shape(fragment['geometry'])
            if not geometry.intersects(near):
                continue
            footprint = make_valid(geometry).intersection(box(*fragment['bounds']))
            if footprint.area <= 0:
                continue
            for slot in between(fragment['first'], min(fragment['last'], 5)):
                parts[fragment['id'], slot].append(footprint)
    output = defaultdict(dict)
    for (identifier, slot), pieces in parts.items():
        footprint = union_all(pieces)
        share = footprint.intersection(giudecca).area
        if share <= 0 or share < max([footprint.intersection(other).area for other in others if other.intersects(footprint)] or [0]):
            continue
        output[slot][identifier] = apply(footprint, local)
    return output


def geographic(geometry, digits=7):
    return mapping(apply(geometry, lambda x, y: tuple(round(v, digits) for v in lonlat(x, y))))


def polygons(geometry):
    parts = [part for part in getattr(geometry, 'geoms', [geometry]) if isinstance(part, Polygon) and not part.is_empty]
    return MultiPolygon(parts) if parts else MultiPolygon()


def main(walls_path):
    modern = controls()
    stock = walls(walls_path)
    # The published traces keep the island and 60 m around it.
    extent = apply(union_all([shape(item['geometry']) for item in json.loads((ROOT / 'research/data/production-areas.geojson').read_text())['features']
                              if item['properties']['areaId'] == 'giudecca']), local).buffer(60)
    record = dict(registration={}, editions={}, checks={}, zitelleUnsettled={}, inRio={})
    east, zitelle_offset = east_registration(modern)
    retired = {}
    for edition in EDITIONS[1:]:
        matrix, record['registration'][edition] = registration(edition, modern)
        tolerance = record['registration'][edition]['toleranceM']
        built, valid = built_mask(edition, matrix)
        coverage = to_ground(edition, matrix, vectorize(ndimage.binary_erosion(valid, disk(2))).simplify(1)).buffer(0)
        pixels = lambda ring: to_ground(edition, matrix, Polygon([(x - TILE_X * 256, y - TILE_Y * 256) for x, y in ring]))
        water = None
        if built is None:
            open_ground = union_all([pixels(ring) for ring in OPEN[edition].values()])
            land = pixels(LAND[edition])
            ground = coverage.intersection(land).difference(open_ground)
            if edition in WATER:
                water = union_all([pixels(ring) for ring in WATER[edition].values()])
                ground = ground.difference(water)
            if edition in STRIP_HALF_WIDTH:
                width = STRIP_HALF_WIDTH[edition]
                ground = ground.buffer(-width).buffer(width)
        else:
            ground = to_ground(edition, matrix, vectorize(built).simplify(0.6)).buffer(0)
            open_ground = None
        near = ground.buffer(tolerance)
        # Ughi's Zitelle moved onto the church's site (ZITELLE_UGHI): the plan's other reading.
        near_site = None
        if edition == 'c1729':
            complex_ = pixels(ZITELLE_UGHI)
            moved = transform(ground.intersection(complex_), lambda coords: coords + np.asarray(zitelle_offset))
            near_site = ground.difference(complex_).union(moved).buffer(tolerance)
        slot = SLOT[edition]
        checks, ids = [], []
        for identifier, footprint in sorted(stock[slot].items()):
            area = footprint.area
            covered = footprint.intersection(coverage).area / area
            beyond = footprint.intersection(coverage).difference(near).area / area
            retire = covered >= SHARE and beyond >= SHARE
            decision = 'retire' if retire else 'keep'
            if retire and edition == '1913' and (identifier in SAN_BIAGIO or identifier in PHOTOPLAN_KEEP):
                retire, decision = False, 'keep-photoplan'
            if near_site is not None:
                beyond_site = footprint.intersection(coverage).difference(near_site).area / area
                if retire != (covered >= SHARE and beyond_site >= SHARE):
                    record['zitelleUnsettled'][identifier] = dict(
                        asDrawn='retire' if retire else 'keep', atSite='keep' if retire else 'retire',
                        beyondAsDrawn=round(beyond, 2), beyondAtSite=round(beyond_site, 2))
                    retire, decision = False, 'keep-graded-d'
            if edition == 'c1729' and not retire and identifier in UGHI_READINGS:
                decision = 'keep-graded-d'
            if edition == 'c1729' and not retire and decision == 'keep' and water is not None:
                rio = next((name for name, ring in sorted(WATER[edition].items())
                            if footprint.intersection(pixels(ring)).area >= IN_RIO * area), None)
                if rio:
                    record['inRio'][identifier] = rio
                    decision = 'keep-graded-d'
            if edition == '1846' and decision == 'keep' and identifier in OPEN_BANK_1846:
                if footprint.intersection(pixels(OPEN[edition][OPEN_BANK_1846[identifier]])).area >= IN_RIO * area:
                    decision = 'keep-graded-d'
            checks.append([identifier, round(covered, 2), round(beyond, 2), decision])
            if retire:
                ids.append(identifier)
        retired[edition] = ids
        record['checks'][edition] = checks
        entry = dict(plan=PLANS[edition][0], url=PLANS[edition][1], toleranceM=tolerance,
                     coverage=geographic(polygons(coverage.intersection(extent).simplify(4)), 6),
                     builtGround=geographic(polygons(ground.intersection(extent).simplify(1.5)), 6))
        if open_ground is not None:
            entry['openGround'] = geographic(polygons(open_ground.intersection(extent)), 6)
        if water is not None:
            entry['water'] = geographic(polygons(water.intersection(extent)), 6)
        record['editions'][edition] = entry
        print(edition, 'outlines', len(checks), 'retire', len(ids), 'tolerance', tolerance,
              'held-out median', record['registration'][edition]['heldOutMedianM'], file=sys.stderr)
    # Off the sheets (giudecca-c1863- and giudecca-1913-independent-final-recheck-i4.json and -i5.json,
    # bakeCorrections). A plan reads an outline only where at least half of it lies on its sheet.
    # - c. 1863: an outline off Ettling's sheet retires where every bracketing plan that reads it (1846, c. 1886)
    #   retires it, and at least one does.
    # - c. 1886: an outline off the Wagner & Debes sheet takes the reading of the part on the sheet (OFF_SHEET_C1886).
    # - 1913: an outline off Baedeker's sheet that the c. 1886 plan retires or does not read takes the 1911 photoplan
    #   reading (OFF_SHEET_1913).
    # The final reviews' plan readings (giudecca-plan-retirements.json) retire outlines before the mask sees them, and
    # the modern structures retire in every edition by their own rows (NON_PLAN).
    final_reviews = defaultdict(set)
    for row in json.loads((ROOT / 'research/data/period-city/giudecca-plan-retirements.json').read_text())['retirements']:
        final_reviews[row['edition']].update(row['ids'])
    structures = {item['id'] for item in NON_PLAN}
    covered_on = {edition: {row[0]: row[1] for row in record['checks'][edition]} for edition in EDITIONS[1:]}
    for edition in ('c1886', 'c1863', '1913'):
        decided = {edition_: {row[0]: row[-1] for row in record['checks'][edition_]} for edition_ in EDITIONS[1:]}

        def reads(plan, identifier):
            if identifier in final_reviews[plan]:
                return 'retire'
            if covered_on[plan].get(identifier, 0) < SHARE:
                return None
            return 'retire' if decided[plan][identifier].startswith('retire') else 'keep'
        for row in record['checks'][edition]:
            identifier, covered = row[0], row[1]
            if covered >= SHARE or identifier in structures:
                continue
            if edition == 'c1886':
                reading = OFF_SHEET_C1886.get(identifier)
                if reading is None:
                    raise ValueError(f'No Wagner & Debes reading for off-sheet {identifier}')
                row[-1] = {'open': 'retire-partial', 'unsettled': 'keep-graded-d'}[reading[0]]
                if reading[0] == 'open':
                    retired[edition].append(identifier)
            elif edition == 'c1863':
                readings = [reads(plan, identifier) for plan in ('1846', 'c1886')]
                readings = [reading for reading in readings if reading]
                if readings and all(reading == 'retire' for reading in readings):
                    row[-1] = 'retire-bracketed'
                    retired[edition].append(identifier)
                elif identifier in OPEN_BANK_1846 and decided['1846'].get(identifier) == 'keep-graded-d':
                    # Ettling omits this part of the island. The later plan's coverage or nearby
                    # built ground does not establish that this individual building stood here.
                    row[-1] = 'keep-graded-d'
            elif reads('c1886', identifier) in ('retire', None):
                reading = OFF_SHEET_1913.get(identifier)
                if reading is None:
                    raise ValueError(f'No 1911 photoplan reading for off-sheet {identifier}')
                row[-1] = {'open': 'retire-photoplan', 'roof': 'keep-photoplan', 'unsettled': 'keep-graded-d'}[reading[1]]
                if reading[1] == 'open':
                    retired[edition].append(identifier)
    # 1500: an outline on Ughi's open ground retires. Where the woodcut shows that stretch it shows walled gardens and
    # marsh behind the north frontage; under the Auster clouds, which hide the middle of the island, the woodcut shows
    # walled gardens on both sides, so Ughi's reading decides there too (giudecca-1500-independent-final-recheck-i4.json,
    # bakeCorrections[1]).
    # Every c. 1729 retirement counts, the final review's too (giudecca-1500-independent-final-recheck-i5.json,
    # bakeCorrections[2]), and an outline Ughi cannot settle keeps position and footprint D in 1500 as in c. 1729.
    ughi = {row[0]: row[-1] for row in record['checks']['c1729']}
    ughi.update(dict.fromkeys(final_reviews['c1729'], 'retire'))
    checks = []
    for identifier, footprint in sorted(stock[0].items()):
        hidden = WOODCUT_HIDDEN[0] <= lonlat(*footprint.centroid.coords[0])[0] <= WOODCUT_HIDDEN[1]
        decision = ughi.get(identifier, 'keep')
        if decision.startswith('retire'):
            decision = 'retire-hidden' if hidden else 'retire'
        elif decision != 'keep-graded-d':
            decision = 'keep'
        checks.append([identifier, decision])
    record['checks']['1500'] = checks
    retired['1500'] = [identifier for identifier, decision in checks if decision.startswith('retire')]
    record['registration']['c1729']['east'] = east
    return record, retired


REASONS = {
    '1500': ('These outlines stand on gardens, courts, open shore or water of the registered Ughi plan, in the west and east stretches where de’ Barbari’s 1500 view shows walled gardens and open marsh behind the north frontage (read qualitatively).',
             'Queste sagome cadono su giardini, corti, rive aperte o acqua della pianta registrata di Ughi, nei tratti occidentale e orientale dove la veduta di de’ Barbari del 1500 mostra orti recintati e barene dietro il fronte settentrionale (lettura qualitativa).'),
    '1500-hidden': ('These outlines stand on gardens, courts, open shore or water of the registered Ughi plan, in the middle of the island, which the Auster wind head hides in de’ Barbari’s 1500 view. The view shows walled gardens behind the north frontage on both sides of the clouds, so Ughi’s reading decides here too.',
                    'Queste sagome cadono su giardini, corti, rive aperte o acqua della pianta registrata di Ughi, al centro dell’isola, che la testa del vento Auster copre nella veduta di de’ Barbari del 1500. La veduta mostra orti recintati dietro il fronte settentrionale ai due lati delle nuvole, perciò anche qui decide la lettura di Ughi.'),
    'c1729': ('These outlines stand on gardens, courts, open shore or water of the registered Ughi plan.',
              'Queste sagome cadono su giardini, corti, rive aperte o acqua della pianta registrata di Ughi.'),
    '1846': ('These outlines stand on gardens, courts, the spianada or water of the registered 1846 plan.',
             'Queste sagome cadono su giardini, corti, sulla spianada o sull’acqua della pianta registrata del 1846.'),
    'c1863': ('These outlines stand on ground that the registered Ettling plan leaves unhatched, or on water.',
              'Queste sagome cadono su terreno che la pianta registrata di Ettling lascia senza tratteggio, o sull’acqua.'),
    'c1863-bracketed': ('These outlines lie off Ettling’s sheet. Each registered plan that brackets it and has at least half of the outline on its sheet (1846, c. 1886) shows open ground under it.',
                        'Queste sagome cadono fuori dal foglio di Ettling. Ogni pianta registrata che lo comprende fra le sue date e ha sul foglio almeno metà della sagoma (1846, 1886 circa) vi mostra terreno aperto.'),
    'c1886': ('These outlines stand off the built ground that the registered Wagner & Debes plan prints in red, on gardens, courts or water.',
              'Queste sagome cadono fuori dal costruito che la pianta registrata di Wagner & Debes stampa in rosso, su giardini, corti o acqua.'),
    'c1886-partial': ('These outlines lie mostly off the Wagner & Debes sheet. The part of each on the sheet lies in the plan’s water off the south shore, beyond the 15 m tolerance from built ground, and the rest lies farther out.',
                      'Queste sagome cadono per lo più fuori dal foglio di Wagner & Debes. La parte di ciascuna che cade sul foglio è nell’acqua della pianta al largo della riva meridionale, oltre la tolleranza di 15 m dal costruito, e il resto è più al largo.'),
    '1913': ('These outlines stand off the built ground that the registered Baedeker plan prints in red, on gardens, courts or water, and the 1911 photoplan shows open ground under them.',
             'Queste sagome cadono fuori dal costruito che la pianta registrata di Baedeker stampa in rosso, su giardini, corti o acqua, e il fotopiano del 1911 vi mostra terreno aperto.'),
    '1913-off-sheet': ('This outline lies off Baedeker’s sheet. The registered c. 1886 plan shows open ground under it, and the 1911 photoplan (fit M) shows a long orchard strip beside a path.',
                       'Questa sagoma cade fuori dal foglio Baedeker. La pianta registrata del 1886 circa vi mostra terreno aperto, e il fotopiano del 1911 (registrazione M) una lunga striscia di frutteto accanto a un sentiero.'),
    '1913-baedeker': ('These outlines stand off the built ground that the registered Baedeker plan prints in red, at the eastern tip. The 1911 photoplan cannot confirm it: its local fit E places them in the water, so they rest on the Baedeker plan alone.',
                      'Queste sagome cadono fuori dal costruito che la pianta registrata di Baedeker stampa in rosso, all’estremità orientale. Il fotopiano del 1911 non può confermarlo: la sua registrazione locale E le colloca nell’acqua, per cui si basano sulla sola pianta Baedeker.'),
}


def write(record, retired):
    rows = []
    # Each kind of retirement has its own reason and cause (the checks decision in brackets).
    kinds = {'retire': (None, 'plan'), 'retire-hidden': ('1500-hidden', 'plan-woodcut-hidden'),
             'retire-bracketed': ('c1863-bracketed', 'plans-bracketing'), 'retire-partial': ('c1886-partial', 'off-sheet-plan'),
             'retire-photoplan': ('1913-off-sheet', 'off-sheet-photoplan')}
    for edition in EDITIONS:
        decided = {row[0]: row[-1] for row in record['checks'][edition]}
        groups = []
        for decision, (key, cause) in kinds.items():
            ids = [i for i in retired[edition] if decided[i] == decision]
            if decision == 'retire' and edition == '1913':
                groups += [(edition, 'plan', [i for i in ids if i not in BAEDEKER_ONLY]),
                           ('1913-baedeker', 'plan-baedeker', [i for i in ids if i in BAEDEKER_ONLY])]
            else:
                groups.append((key or edition, cause, ids))
        rows += [dict(edition=edition, ids=ids, record=RECHECK.format(edition), cause=cause,
                      reason=REASONS[key][0], reasonIt=REASONS[key][1]) for key, cause, ids in groups if ids]
    rows += [dict(edition=edition, ids=[item['id']], record=RECHECK.format(edition), cause='modern-structure',
                  reason=item['reason']['en'], reasonIt=item['reason']['it'], osm=item['osm'])
             for item in NON_PLAN for edition in item['editions']]
    decisions = {edition: {row[0]: row[-1] for row in record['checks'][edition]} for edition in EDITIONS}
    held = {identifier: {edition: decisions[edition].get(identifier, 'not drawn') for edition in editions}
            for identifier, editions in HELD.items()}
    output = dict(
        note=dict(
            en='Giudecca lies outside the 1808 cadastre, so the bake carries its modern outlines back. This record traces each edition’s built ground on its registered plan and lists the stock outlines that stand on gardens, courts, open shore or water there. The re-baker retires the listed IDs in the edition named, as for giudecca-plan-retirements.json, and writes the grade records onto the walls named. Written by scripts/giudecca-period-mask.py.',
            it='La Giudecca è fuori dal catasto del 1808, per cui l’elaborazione vi riporta a ritroso le sagome moderne. Questo documento traccia il costruito di ogni edizione sulla sua pianta registrata ed elenca le sagome che vi cadono su giardini, corti, rive aperte o acqua. Chi rielabora ritira gli ID elencati nell’edizione indicata, come per giudecca-plan-retirements.json, e applica le schede dei gradi ai muri indicati. Prodotto da scripts/giudecca-period-mask.py.'),
        method=dict(
            en=f'Plans are the registered tiles in public/maps/v1 at zoom 16. Ughi, c. 1886 and 1913 keep the atlas fit and the documented Giudecca shift; 1846 and c. 1863 are refitted (similarity and affine) to the control picks, because the documented placement misses them by a median of 29 and 45 m. Built ground is the red print of c. 1886 and 1913 and Ettling’s hatching (c. 1863), excluding the engraved shore band; on the Ughi and 1846 engravings, where gardens are hatched too, the island’s land and its open ground were traced by hand and built ground is the land outside the open ground, so water counts as open; on Ughi the rios engraved between gardens count as water (WATER) and built strips narrower than 8 m, such as quays and shore margins, are dropped. An outline retires in an edition when at least {int(SHARE * 100)}% of it lies on the sheet and farther than the tolerance (the held-out median residual rounded up to 5 m, at least 10 m) from built ground. In 1913 an outline the 1911 photoplan shows under a roof, or on ground it does not show as open, is kept (checks: keep-photoplan; photoplanKept1913 gives the fit and reading), and the outlines retired at the eastern tip, where the photoplan fit fails, are listed apart (cause plan-baedeker). East of the Rio della Croce the Ughi placement holds within 10 m at three check points, and at a fourth, the Zitelle, Ughi draws the church about 153 m from its site (registration.c1729.east); an outline whose reading changes when Ughi’s Zitelle is moved onto the church’s site keeps position and footprint D (zitelleUnsettled; keep-graded-d), and so does one that the tolerance keeps although at least {int(IN_RIO * 100)}% of it lies in a rio Ughi engraves as water (inRio). In 1846 twelve retained outlines fall inside traced gardens or shore paths and within the registration tolerance of built ground. Their positions and footprints are graded D. Two also lie off Ettling’s sheet and retain those grades in c. 1863 because the bracketing sheets do not identify either building. In 1500 an outline that Ughi’s plan or the c. 1729 final review retires retires; under the Auster clouds, which hide the middle of the island in de’ Barbari’s view, the view’s walled gardens on both sides let Ughi decide (checks: retire-hidden). A plan reads an outline off a sheet only where at least half of it lies on that plan’s sheet. In c. 1863 an outline off Ettling’s sheet retires where every bracketing plan that reads it (1846, c. 1886) retires it (retire-bracketed); in c. 1886 one off the Wagner & Debes sheet takes the reading of the part on the sheet (retire-partial, or keep-graded-d where that part is too small to read); and in 1913 one that the c. 1886 plan retires or does not read takes the 1911 photoplan reading: open ground retires it (retire-photoplan), and an unsettled reading keeps it with position and footprint D (keep-graded-d; gradeRecords).',
            it=f'Le piante sono i tasselli registrati di public/maps/v1 allo zoom 16. Ughi, c. 1886 e 1913 mantengono la registrazione dell’atlante e lo spostamento documentato per la Giudecca; 1846 e c. 1863 sono registrate di nuovo (similitudine e affinità) sui punti di controllo, perché la collocazione documentata li manca con mediane di 29 e 45 m. Il costruito è la stampa rossa del c. 1886 e del 1913 e il tratteggio di Ettling (c. 1863), esclusa la fascia incisa della riva; nelle incisioni di Ughi e del 1846, dove anche i giardini sono tratteggiati, la terraferma dell’isola e il terreno aperto sono tracciati a mano e il costruito è la terraferma fuori dal terreno aperto, per cui l’acqua conta come aperta; in Ughi i rii incisi fra gli orti contano come acqua (WATER) e si escludono le strisce costruite più strette di 8 m, come rive e margini della costa. Una sagoma è ritirata in un’edizione quando almeno il {int(SHARE * 100)}% cade sul foglio e oltre la tolleranza (la mediana degli scarti indipendenti arrotondata per eccesso a 5 m, almeno 10 m) dal costruito. Nel 1913 resta una sagoma che il fotopiano del 1911 mostra sotto una copertura, o su terreno che non vi appare aperto (checks: keep-photoplan; photoplanKept1913 indica registrazione e lettura), e le sagome ritirate all’estremità orientale, dove la registrazione del fotopiano non regge, sono elencate a parte (cause plan-baedeker). A est del rio della Croce la collocazione di Ughi regge entro 10 m su tre punti di controllo, e al quarto, le Zitelle, Ughi disegna la chiesa a circa 153 m dal suo sito (registration.c1729.east); una sagoma la cui lettura cambia spostando le Zitelle di Ughi sul sito della chiesa mantiene posizione e sagoma D (zitelleUnsettled; keep-graded-d), e così una che la tolleranza mantiene benché almeno il {int(IN_RIO * 100)}% cada in un rio che Ughi incide come acqua (inRio). Nel 1846 dodici sagome mantenute ricadono negli orti o nei sentieri di riva tracciati e sono abbastanza vicine al costruito da rientrare nella tolleranza di registrazione. Posizione e perimetro hanno grado D. Due di queste sagome cadono anche fuori dal foglio di Ettling e mantengono gli stessi gradi nel 1863 circa perché le piante precedente e successiva non individuano nessuno dei due edifici. Nel 1500 è ritirata una sagoma che la pianta di Ughi o la revisione finale del 1729 circa ritirano; sotto le nuvole dell’Auster, che nella veduta di de’ Barbari coprono il centro dell’isola, gli orti recintati della veduta ai due lati fanno decidere Ughi (checks: retire-hidden). Una pianta legge una sagoma fuori dal foglio solo se almeno metà cade sul proprio foglio. Nel c. 1863 una sagoma fuori dal foglio di Ettling è ritirata se ogni pianta che lo comprende fra le sue date e la legge (1846, 1886 circa) la ritira (retire-bracketed); nel c. 1886 una sagoma fuori dal foglio di Wagner & Debes prende la lettura della parte sul foglio (retire-partial, o keep-graded-d se quella parte è troppo piccola per leggerla); nel 1913 una sagoma che la pianta del 1886 circa ritira o non legge prende la lettura del fotopiano del 1911: il terreno aperto la ritira (retire-photoplan), una lettura incerta la mantiene con posizione e sagoma D (keep-graded-d; gradeRecords).'),
        sources=dict(**{plan: dict(edition=edition, url=url) for edition, (plan, url) in PLANS.items()},
                     **{'de-barbari-1500': dict(edition='1500', url='https://www.clevelandart.org/art/1949.565'),
                        'tardivo-1911': PHOTOPLAN, 'fai-zitelle': dict(url=FAI), 'cisa-zitelle': dict(url=CISA),
                        'arpav-ctrn-edifici': dict(url=CTRN, zitelleRequest=ZITELLE_CTRN_REQUEST)}),
        exceptions=dict(sanBiagio1913=dict(ids=SAN_BIAGIO, note=dict(
            en='Not retired in 1913: the 1911 photoplan places both inside the built Stucky group. Their grades are in gradeRecords.',
            it='Non ritirate nel 1913: il fotopiano del 1911 le colloca entrambe nel complesso Stucky costruito. I loro gradi sono in gradeRecords.'))),
        retirements=rows, gradeSources=GRADE_SOURCES, gradeRecords=grade_records(record), photoplanKept1913=PHOTOPLAN_KEEP,
        heldOutlines=held, **record)
    OUT.write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')) + '\n')
    EAST_REGISTRATION.write_text(json.dumps(record['registration']['c1729']['east'], ensure_ascii=False, indent=2) + '\n')
    print(OUT.relative_to(ROOT), sum(len(row['ids']) for row in rows), 'retirements', file=sys.stderr)


if __name__ == '__main__':
    write(*main(sys.argv[1]))
