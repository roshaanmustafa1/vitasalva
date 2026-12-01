import { requireUser } from '../../lib/userAuth'

export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  return { email: u.email, firstName: u.firstName, lastName: u.lastName }
})
