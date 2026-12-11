// The boat record of each edition that shows boats: research/data/boats/<edition>.json.
import r1200 from '../research/data/boats/c1200.json' with { type: 'json' }
import r1346 from '../research/data/boats/c1346.json' with { type: 'json' }
import r1500 from '../research/data/boats/1500.json' with { type: 'json' }
import r1729 from '../research/data/boats/c1729.json' with { type: 'json' }
import r1846 from '../research/data/boats/1846.json' with { type: 'json' }
import r1863 from '../research/data/boats/c1863.json' with { type: 'json' }
import r1886 from '../research/data/boats/c1886.json' with { type: 'json' }
import r1913 from '../research/data/boats/1913.json' with { type: 'json' }
import r1997 from '../research/data/boats/1997.json' with { type: 'json' }
import rToday from '../research/data/boats/today.json' with { type: 'json' }

/** @type {Record<string, any>} */
export const boatRecords = {
  c1200: r1200, c1346: r1346, '1500': r1500, c1729: r1729, '1846': r1846, c1863: r1863, c1886: r1886,
  '1913': r1913, '1997': r1997, today: rToday,
}
