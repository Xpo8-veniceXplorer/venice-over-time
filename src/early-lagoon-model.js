// The lagoon terrain of every early edition. research/data/early-lagoon/build.py writes c. 1050, c. 1100, c. 1120 and c. 1160 to files of
// their own, so adding them left geometry.json, which the settlement outputs of the earlier editions hash, as it was.
import model from '../research/data/early-lagoon/geometry.json' with { type: 'json' }
import model1050 from '../research/data/early-lagoon/geometry-c1050.json' with { type: 'json' }
import model1100 from '../research/data/early-lagoon/geometry-c1100.json' with { type: 'json' }
import model1120 from '../research/data/early-lagoon/geometry-c1120.json' with { type: 'json' }
import model1160 from '../research/data/early-lagoon/geometry-c1160.json' with { type: 'json' }

export const lagoonModel = { bounds: model.bounds, editions: { ...model.editions, ...model1050.editions, ...model1100.editions, ...model1120.editions, ...model1160.editions } }
