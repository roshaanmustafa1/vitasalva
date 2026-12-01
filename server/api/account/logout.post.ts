import { USER_COOKIE } from '../../lib/userAuth'

export default defineEventHandler((event) => {
  deleteCookie(event, USER_COOKIE, { path: '/' })
  return { ok: true }
})
