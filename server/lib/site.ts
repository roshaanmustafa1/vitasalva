/** Public site URL (env SITE_URL; same source as the i18n canonical base in nuxt.config.ts). */
export const siteUrl = () => (process.env.SITE_URL || 'https://www.vitasalva.de').replace(/\/$/, '')

/** Indexable public routes (German default, English under /en). Course detail pages are demo content and excluded until real. */
export const PUBLIC_PATHS = ['', '/leistungen', '/termine', '/unternehmen', '/ueber-uns', '/kontakt', '/faq', '/bg-abrechnung', '/zertifikat', '/konto', '/impressum', '/datenschutz']
