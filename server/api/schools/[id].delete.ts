import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:schools:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.school.findUnique({
    where: { id },
    include: { _count: { select: { sessions: true } } },
  })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'School not found' })

  if (existing._count.sessions > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete: this school has sessions (remove them first)',
    })
  }

  await prisma.school.delete({ where: { id } })
  return { ok: true }
})
