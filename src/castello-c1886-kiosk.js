import audit from '../public/reviews/district-audits/castello-c1886-kiosk.json' with { type: 'json' }

export const castelloC1886KioskAudit = {
  edition: audit.edition,
  record: '/reviews/district-audits/castello-c1886-kiosk.json',
  label: {
    en: 'Download the Castello draw 32 evidence',
    it: 'Scarica i riscontri sull’estrazione n. 32 di Castello',
  },
  sources: audit.sources,
}

export function castelloC1886KioskOmission(eraId, id) {
  if (eraId === audit.edition && Object.hasOwn(audit.sites, id)) return audit.sites[id]
}
