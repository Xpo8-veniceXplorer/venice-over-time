// The lagoon terrain of every early edition. research/data/early-lagoon/build.py writes c. 1100 to a file of its own,
// so adding it left geometry.json, which the settlement outputs of the earlier editions hash, as it was.
import model from '../research/data/early-lagoon/geometry.json' with { type: 'json' }
import model1100 from '../research/data/early-lagoon/geometry-c1100.json' with { type: 'json' }

export const lagoonModel = { bounds: model.bounds, editions: { ...model.editions, ...model1100.editions } }
