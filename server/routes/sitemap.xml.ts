import { PUBLIC_PATHS, siteUrl } from '../lib/site'

/** XML sitemap with DE/EN alternates (hreflang) for every public route. */
export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  const base = siteUrl()
  const url = (lang: 'de' | 'en', p: string) => `${base}${lang === 'en' ? '/en' : ''}${p}` || base
  const entries = PUBLIC_PATHS.flatMap((p) =>
    (['de', 'en'] as const).map((lang) => {
      const alt = (['de', 'en'] as const)
        .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${url(l, p)}"/>`)
        .join('\n')
      return `  <url>\n    <loc>${url(lang, p)}</loc>\n${alt}\n  </url>`
    }),
  )
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`
})
