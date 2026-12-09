"""The city editions and the slots that address them in the tiles, the roof chunks and the bake records.

Every wall, roof and surface carries the slots of its first and last edition. A new edition takes a slot between its
neighbours, as c. 1600 is to take 0.5 between 1500 and c. 1729, so the bake walks this table instead of counting slots
as integers. Each edition also has a bit of its own for edition masks, because a slot such as 0.5 is no bit position.
"""

# Edition, year, slot and mask bit, in date order.
EDITIONS = (
    ('1500', 1500, 0, 0),
    ('c1729', 1729, 1, 1),
    ('1846', 1846, 2, 2),
    ('c1863', 1863, 3, 3),
    ('c1886', 1886, 4, 4),
    ('1913', 1913, 5, 5),
    ('1997', 1997, 6, 6),
    ('today', 2026, 7, 7),
)
ERAS = tuple(era for era, _, _, _ in EDITIONS)
SLOTS = tuple(slot for _, _, slot, _ in EDITIONS)
SLOT = {era: slot for era, _, slot, _ in EDITIONS}
ERA = {slot: era for era, _, slot, _ in EDITIONS}


def between(first, last):
    """The slots of the editions from first to last, inclusive."""
    return [slot for slot in SLOTS if first <= slot <= last]


def following(slot):
    """The slot of the next edition, or past the last edition a slot after every edition."""
    return next((later for later in SLOTS if later > slot), slot + 1)


def preceding(slot):
    """The slot of the previous edition, or before the first edition a slot before every edition."""
    return next((earlier for earlier in reversed(SLOTS) if earlier < slot), slot - 1)
