import bcrypt from 'bcryptjs'
import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:users:write')
  const body = await readBody<{ email?: string; name?: string; password?: string; roleId?: number }>(event)
  const email = body.email?.trim().toLowerCase()
  if (!email || !body.name?.trim() || !body.password) {
    throw createError({ statusCode: 400, statusMessage: 'email, name and password are required' })
  }
  const exists = await prisma.user.findUnique({ where: { email } })
  if (exists) throw createError({ statusCode: 409, statusMessage: 'A user with that email already exists' })

  const passwordHash = await bcrypt.hash(body.password, 10)
  const user = await prisma.user.create({
    data: { email, name: body.name.trim(), passwordHash, roleId: body.roleId ?? null },
  })
  return { id: user.id }
})
