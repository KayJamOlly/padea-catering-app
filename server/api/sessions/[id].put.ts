import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'
import { assertSessionRefs, assertUniqueSession, formatSession, parseSessionInput, type SessionInput } from '~~/server/utils/session'

const include = {
  school: true,
  caterer: true,
  defaultManager: true,
  exclusions: true,
  _count: { select: { students: true } },
} as const

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:sessions:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.session.findUnique({ where: { id } })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Session not found' })

  const body = await readBody<SessionInput>(event)
  const data = parseSessionInput(body)

  await assertSessionRefs(data)
  await assertUniqueSession(data.schoolId, data.dayOfWeek, id)

  const session = await prisma.session.update({ where: { id }, data, include })
  return formatSession(session)
})
