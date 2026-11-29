export const barbarigoFrontage = {
  edition: '1913',
  wallId: 'osm-19269730-b2739173ca103e06',
  // z16/35012/23462 merges the Rio side of the terrace wing and main front.
  // From the Grand Canal end to the inland end, the OSM main front projects
  // to fractions 0.500 and 0.998 of this wall (way 314484755).
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.329787611961365, 45.43606253188884],
    [12.329310178756714, 45.436364611152015],
  ]),
  mainStart: .50,
  // Local fractions of the main span. Leave the clipped mouthward door and
  // far party line out. The visible lower ensemble covers the wall's lowest 5 m.
  clip: [.15, .97],
  top: 4.88,
}
