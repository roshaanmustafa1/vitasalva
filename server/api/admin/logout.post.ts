import { ADMIN_COOKIE } from '../../lib/admin'

export default defineEventHandler((event) => {
  deleteCookie(event, ADMIN_COOKIE, { path: '/' })
  return { ok: true }
})
