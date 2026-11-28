// The two photographs also support the Rialto Today evidence card.
export const rialtoTodayPhotos = [
  {
    title: { en: 'Rialto from the north · 5 April 2024', it: 'Rialto da nord · 5 aprile 2024' },
    url: 'https://commons.wikimedia.org/wiki/File:Pont_du_Rialto_vu_depuis_le_grand_canal.jpg',
    rights: { en: 'Alex Sirac · CC BY 4.0', it: 'Alex Sirac · CC BY 4.0' },
  },
  {
    title: { en: 'Rialto from the southwest · 11 December 2024', it: 'Rialto da sud-ovest · 11 dicembre 2024' },
    url: 'https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto_Venice_1.jpg',
    rights: { en: 'kallerna · CC BY-SA 4.0', it: 'kallerna · CC BY-SA 4.0' },
  },
]

const carpaccio = {
  approach: 'rialto-carpaccio',
  label: { en: 'Rialto · Carpaccio’s view', it: 'Rialto · Veduta di Carpaccio' },
  // The timber span recedes from the San Polo landing at left toward San Marco
  // at right. The earlier Fondaco is beyond the far landing, and the channel
  // beyond the crossing bends left. Together these put the view southwest of
  // the bridge, near the San Polo bank, looking northeast. The centre is the
  // map target. Bearing, zoom and pitch are an estimated fit (C) to those cues.
  camera: { center: [12.33584, 45.43808], zoom: 18, pitch: 60, bearing: 48 },
  note: {
    en: 'The raised view looks past the San Polo frontage toward the timber bridge, the earlier Fondaco dei Tedeschi and the bend in the canal. The reconstruction shows the drawbridge leaves raised and simplifies the buildings and rooflines.',
    it: 'La veduta rialzata inquadra il fronte di San Polo, il ponte ligneo, il precedente Fondaco dei Tedeschi e la curva del canale. Nella ricostruzione le due parti mobili del ponte sono sollevate e gli edifici e le linee dei tetti sono semplificati.',
  },
  sources: [{
    title: {
      en: 'Vittore Carpaccio · Miracle of the Relic of the Cross at the Ponte di Rialto',
      it: 'Vittore Carpaccio · Miracolo della reliquia della Santa Croce al ponte di Rialto',
    },
    credit: {
      en: 'Gallerie dell’Accademia · cat. 566 · 1496',
      it: 'Gallerie dell’Accademia · cat. 566 · 1496',
    },
    url: 'https://www.gallerieaccademia.it/opera/miracolo-della-reliquia-della-croce-al-ponte-di-rialto/',
  }],
}

const today = {
  approach: 'rialto-today',
  label: { en: 'Rialto · View from the north', it: 'Rialto · Veduta da nord' },
  // Sirac’s recorded position (12.336042, 45.438778) and the bridge centre give
  // a nearly southward sightline. Aim slightly west of the bridge centre to
  // keep the Camerlenghi palace at right and the Fondaco at left, as in the
  // photo. The map target, zoom and pitch are an elevated fit (C) to that view.
  camera: { center: [12.33584, 45.43790], zoom: 18, pitch: 60, bearing: 194 },
  note: {
    en: 'The raised view follows Sirac’s photo from the north, with the Fondaco at left and the Camerlenghi palace at right. The second photo shows the full stone arch and shop rows from the southwest.',
    it: 'La veduta rialzata riprende la foto di Sirac da nord, con il Fondaco a sinistra e il Palazzo dei Camerlenghi a destra. La seconda foto mostra l’intera arcata in pietra e le file di botteghe da sud-ovest.',
  },
  sources: rialtoTodayPhotos.map(({ title, url, rights }) => ({ title, url, credit: rights })),
}

export function rialtoComparisonView(eraId, placeId) {
  if (placeId !== 'ponte-di-rialto') return
  if (eraId === '1500') return carpaccio
  if (eraId === 'today') return today
}
