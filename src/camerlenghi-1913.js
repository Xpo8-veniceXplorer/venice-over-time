export const camerlenghiId = 'osm-19269990-0f41ec2fda59daaa'
export const camerlenghiEaves = 16.43
export const camerlenghiRise = camerlenghiEaves - 11
export const camerlenghiSource = {
  title: 'Auguste Léon · Grand Canal et palais des Camerlenghi',
  inventory: 'A 4 012 (IF56339)',
  url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/grand-canal-et-palais-des-camerlenghi/617a7a43cf8b8968b337e65a',
  rights: 'CC0',
}

export const camerlenghiView = {
  camera: {
    center: /** @type {[number, number]} */ ([12.33611, 45.43868]),
    zoom: 18,
    pitch: 60,
    bearing: 343.5,
  },
  title: { en: 'Palazzo dei Camerlenghi in the 1912 autochrome', it: 'Palazzo dei Camerlenghi nell’autocromia del 1912' },
  label: { en: 'Show the palace in 3D', it: 'Mostra il palazzo in 3D' },
  taken: { en: 'October 1912', it: 'Ottobre 1912' },
  note: {
    en: 'The autochrome shows the pale warm-grey stone, light bands and darker shutters and grilles on the canal front and its return. The visible colour family and openings are depicted evidence (B). The rendered shades are illustrative and the exact hues are uncertain because of lighting, weathering and the scan’s colour cast. The model uses a modern survey height as a scale reference. The saved map view is elevated above the estimated canal-level camera.',
    it: 'L’autocromia mostra pietra grigio chiaro caldo, fasce chiare e imposte e grate più scure sul fronte sul canale e sul risvolto. La gamma cromatica visibile e le aperture sono raffigurate (B). Le tinte del modello sono indicative. I colori esatti sono incerti per la luce, il degrado superficiale e la dominante cromatica della scansione. Il modello usa come riferimento dimensionale una quota di rilievo moderna. La veduta salvata è più alta del punto di ripresa stimato sul canale.',
  },
}

export function hasCamerlenghiView(eraId, placeId) {
  return eraId === '1913' && placeId === 'ponte-di-rialto'
}

// Earlier releases stored this palace inside an unkeyed 0_0 roof batch.
// The two guarded runs are the palace's existing 22 faces and three ridges.
const roofFaces = /** @type {const} */ ([8829, 9027, '968,6011,248,1054,5811,178,1207,6111,178', '1134,6400,176,1134,6400,184,1014,6473,178'])
const roofRidges = /** @type {const} */ ([672, 690, '968,6011,251,1100,6272,251', '1100,6272,251,1142,6354,205'])

/** @param {import('./roofscape.js').RoofBatch[]} batches */
export function liftCamerlenghiRoof(batches, quantization) {
  if (quantization !== 16) return batches
  /** @param {number[]} values */
  function lift(values, start, end) {
    const raised = values.slice()
    for (let i = start + 2; i < end; i += 3) raised[i] += camerlenghiRise * quantization
    return raised
  }
  /** @param {number[]} values */
  function matches(values, stride, start, end, head, tail) {
    return values.slice(start, start + stride).join(',') === head &&
      values.slice(end - stride, end).join(',') === tail
  }
  return batches.map(batch => {
    const [first, last, tone, faces, ridges] = batch
    if (batch[5] === camerlenghiId) {
      /** @type {typeof batch} */
      const raised = [...batch]
      raised[3] = lift(faces, 0, faces.length)
      raised[4] = lift(ridges, 0, ridges.length)
      return raised
    }
    if (first !== 0 || last !== 6 || tone !== 3 ||
        !matches(faces, 9, ...roofFaces) || !matches(ridges, 6, ...roofRidges)) return batch
    /** @type {typeof batch} */
    const raised = [...batch]
    raised[3] = lift(faces, roofFaces[0], roofFaces[1])
    raised[4] = lift(ridges, roofRidges[0], roofRidges[1])
    return raised
  })
}
