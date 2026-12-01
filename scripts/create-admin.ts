/**
 * Creates or updates an admin user.
 *   npm run admin:create -- admin@example.com
 * The password is read from env ADMIN_PASSWORD or prompted (min. 12 characters).
 */
import { createInterface } from 'node:readline/promises'
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../server/lib/password'

const prisma = new PrismaClient()

async function main() {
  const email = process.argv[2]?.trim().toLowerCase()
  if (!email || !email.includes('@')) throw new Error('Usage: npm run admin:create -- <email>')
  let password = process.env.ADMIN_PASSWORD
  if (!password) {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    password = await rl.question('Password (min. 12 characters): ')
    rl.close()
  }
  if (password.length < 12) throw new Error('Password must be at least 12 characters')
  await prisma.adminUser.upsert({
    where: { email },
    update: { passwordHash: hashPassword(password) },
    create: { email, passwordHash: hashPassword(password) },
  })
  console.log(`Admin user ${email} saved.`)
}

main()
  .catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
