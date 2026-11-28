import packet from '../data/district-work/san-polo-market-1997.json' with { type: 'json' }
import history from '../data/district-work/san-polo-market-1886-1913.json' with { type: 'json' }

export const sanPoloMarket1997 = packet

export function marketRoof1997(edition, id) {
  if (edition === packet.edition && Object.hasOwn(packet.markets, id)) return packet.markets[id]
}

const beltrami = history.sources['pescaria-beltrami-1901']
/** The 1901 plan, which still shows the canopy, opens the date range on the date row. */
export const marketPlan1901 = {
  title: { en: beltrami.title, it: beltrami.title }, url: beltrami.url,
  rights: { en: beltrami.rights, it: 'Pubblico dominio.' },
}

/** The report that dates the rebuilt market, cited on the date row. */
export const marketReport1908 = {
  title: { en: 'Breda, La nuova Pescheria di Venezia · February 1908', it: 'Breda, La nuova Pescheria di Venezia · febbraio 1908' },
  url: 'https://archive.org/details/lediliziamoderna17unse/page/n14/mode/1up',
  rights: { en: 'L’Edilizia Moderna XVII', it: 'L’Edilizia Moderna XVII' },
}

/**
 * Per-attribute grades of the two drawn 1997 market volumes. They describe the
 * baked 5 m walls and roof envelopes; footprint, height and appearance change
 * only when the volumes are re-baked from the 1913 records.
 * @param {{form: {en: string, it: string}}} market
 */
export function marketGrades1997(market) {
  return {
    position: { grade: 'C', note: packet.position },
    footprint: { grade: 'D', note: {
      en: 'The roof envelopes follow the 1913 outlines checked against both aerials. The ground-wall lines beneath them remain unverified, so the drawn walls are D.',
      it: 'Le sagome delle coperture seguono i perimetri del 1913 verificati sulle due ortofoto. Il tracciato dei muri a terra resta da verificare, perciò i muri disegnati sono D.',
    } },
    height: { grade: 'D', note: {
      en: 'The 5 m wall height is a schematic display height. The 1913 records of the same buildings give about 12 m from the 1908 report, and carrying that height forward needs a re-bake.',
      it: 'L’altezza dei muri di 5 m è un valore schematico di visualizzazione. Le schede del 1913 degli stessi edifici indicano circa 12 m dalla relazione del 1908, e riportare quell’altezza richiede un nuovo bake.',
    } },
    roof: { grade: 'C', note: {
      en: `${market.form.en} Exact edges, ridge levels, pitch, eaves, covering and colours remain unresolved.`,
      it: `${market.form.it} Restano da verificare bordi esatti, quote del colmo, pendenze, gronde, manto e colori.`,
    } },
    appearance: { grade: 'D', note: {
      en: 'The 1997 volumes draw no façade materials, finishes, openings or trim. The 1908 photographs and the 1915 view show the buildings, which their 1913 records grade B.',
      it: 'I volumi del 1997 non disegnano materiali, finiture, aperture né decorazioni dei prospetti. Le fotografie del 1908 e la veduta del 1915 mostrano gli edifici, che le schede del 1913 classificano B.',
    } },
    date: { grade: 'A', note: {
      en: 'The 1901 plan still shows the iron canopy, and Breda’s report of February 1908, a primary record, describes the new buildings, so the rebuilding falls between 1901 and 1908. Separately, the August 1996 and 9 July 1998 aerials show both roofs either side of 17 September 1997.',
      it: 'La pianta del 1901 mostra ancora la tettoia in ferro e la relazione di Breda del febbraio 1908, fonte primaria, descrive i nuovi edifici, perciò la ricostruzione cade tra il 1901 e il 1908. Le ortofoto dell’agosto 1996 e del 9 luglio 1998 mostrano inoltre entrambe le coperture prima e dopo il 17 settembre 1997.',
    } },
  }
}
