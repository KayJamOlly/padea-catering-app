import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:menus:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.menuItem.findUnique({
    where: { id },
    include: { _count: { select: { orderLines: true, feedback: true } } },
  })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Menu item not found' })

  if (existing._count.orderLines > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete: this item is referenced by existing orders',
    })
  }

  await prisma.mealFeedback.deleteMany({ where: { menuItemId: id } })
  await prisma.menuItem.delete({ where: { id } })
  return { ok: true }
})
