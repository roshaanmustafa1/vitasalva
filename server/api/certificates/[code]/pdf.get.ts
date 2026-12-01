import { buildCertificatePdf, loadCertificate } from '../../../lib/certificate'

/** Certificate PDF, regenerated on every request (so a lost certificate can always be re-downloaded). */
export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code') ?? ''
  const c = await loadCertificate(code)
  if (!c) throw createError({ statusCode: 404, statusMessage: 'Certificate not found' })
  const bytes = await buildCertificatePdf(c)
  setHeader(event, 'Content-Type', 'application/pdf')
  setHeader(event, 'Content-Disposition', `inline; filename="vitasalva-certificate-${code.slice(-8)}.pdf"`)
  setHeader(event, 'Cache-Control', 'private, no-store')
  return Buffer.from(bytes)
})
