import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:caterers:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.caterer.findUnique({
    where: { id },
    include: { _count: { select: { sessions: true, orders: true } } },
  })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Caterer not found' })

  if (existing._count.sessions > 0 || existing._count.orders > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete: this caterer has sessions or orders',
    })
  }

  await prisma.caterer.delete({ where: { id } })
  return { ok: true }
})
