import bcrypt from 'bcryptjs'
import { prisma } from '~~/server/utils/prisma'
import { setUserSession, getCurrentUser } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event)
  const email = body.email?.trim().toLowerCase()
  const password = body.password ?? ''
  if (!email || !password) {
    throw createError({ statusCode: 400, statusMessage: 'Email and password are required' })
  }

  const user = await prisma.user.findUnique({ where: { email } })
  // Constant-ish message regardless of which part failed.
  const ok = user && user.isActive && (await bcrypt.compare(password, user.passwordHash))
  if (!ok) throw createError({ statusCode: 401, statusMessage: 'Invalid email or password' })

  await setUserSession(event, user!.id)
  return { user: await getCurrentUser(event) }
})
