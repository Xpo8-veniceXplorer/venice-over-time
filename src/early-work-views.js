// At zoom 21 a standing figure is about 55 pixels tall. Widen the view for the longer walks.
export const earlyDetailZoom = 21

function view(action, center, bearing, en, it, { zoom = earlyDetailZoom, pitch = 55, settlement = false } = {}) {
  return { action, label: { en, it }, settlement, camera: { center, zoom, pitch, bearing } }
}

// Look across each exchange so the workers stand side by side in the view.
const views = {
  'c700/early-torcello': view('gather', [12.4177287, 45.4971123], 32, 'See the gardeners', 'Vedi gli ortolani', { settlement: true }),
  'c700/early-olivolo': view('fodder', [12.3598942, 45.433729], 0, 'See the fodder delivery', 'Vedi la consegna del foraggio', { settlement: true }),
  'c840/early-murano': view('fodder', [12.3571072, 45.4575567], 293, 'See the fodder delivery', 'Vedi la consegna del foraggio', { settlement: true }),
  'c840/palazzo-ducale': view('basket', [12.3422852, 45.435231], 125, 'See the garden at San Zaccaria', 'Vedi l’orto di San Zaccaria', { settlement: true }),
  // Look along the gap between the houses beside the landing.
  'c1000/early-torcello': view('rest', [12.4172763, 45.4976726], 291, 'See the bale carrier', 'Vedi il portatore con la balla', { pitch: 49, settlement: true }),
  'c1050/ponte-di-rialto': view('parcel', [12.3351812, 45.4392061], 7, 'See the shop delivery', 'Vedi la consegna in bottega', { settlement: true }),
  'c1100/ponte-di-rialto': view('pass', [12.33524, 45.43863], 46, 'See the porter', 'Vedi il facchino', { zoom: 20.75 }),
  'c1100/early-san-nicolo-al-lido': view('parcel', [12.3802262, 45.4277734], 0, 'See the carriers on the Lido', 'Vedi i portatori al Lido'),
  'c1120/ponte-di-rialto': view('collect', [12.33471135, 45.43857685], 84, 'See the two carriers', 'Vedi i due facchini', { zoom: 20.5 }),
  'c1160/ponte-di-rialto': view('queue', [12.33505, 45.43888], 42, 'See the short queue', 'Vedi la breve fila', { zoom: 20.75 }),
  'c1200/ponte-di-rialto': view('rest', [12.33462, 45.43755], 270, 'See the porters on the bank', 'Vedi i facchini sulla riva', { pitch: 27 }),
  // Look southwest from the open bank. The reverse view passes through the houses.
  'c1346/ponte-di-rialto': view('fish', [12.335733, 45.4388423], 227, 'See the basket of fish', 'Vedi il canestro di pesci'),
  'c1346/basilica-dei-frari': view('dress-stone', [12.3257736, 45.4366094], 130, 'See the stonecutters', 'Vedi i tagliapietra', { pitch: 30 }),
  'c1346/palazzo-ducale': view('carry-stone', [12.3403015, 45.433534], 344, 'See the stone delivery', 'Vedi la consegna della pietra'),
}

export function earlyWorkView(eraId, placeId) {
  return views[`${eraId}/${placeId}`]
}
