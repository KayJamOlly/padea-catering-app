import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const items = await prisma.mealFeedback.findMany({
    include: { menuItem: { include: { caterer: true } }, order: { include: { session: { include: { school: true } } } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  return items.map((f) => ({
    id: f.id,
    rating: f.rating,
    comment: f.comment,
    source: f.source,
    menuItem: f.menuItem?.name ?? null,
    caterer: f.menuItem?.caterer.name ?? null,
    school: f.order?.session.school.name ?? null,
    createdAt: f.createdAt,
  }))
})
