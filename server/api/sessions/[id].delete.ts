import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:sessions:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.session.findUnique({
    where: { id },
    include: { _count: { select: { students: true, orders: true } } },
  })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Session not found' })

  if (existing._count.students > 0 || existing._count.orders > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete: this session has enrolled students or orders',
    })
  }

  await prisma.exclusion.deleteMany({ where: { sessionId: id } })
  await prisma.absence.deleteMany({ where: { sessionId: id } })
  await prisma.session.delete({ where: { id } })
  return { ok: true }
})
