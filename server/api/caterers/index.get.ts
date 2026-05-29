import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { catererInclude, formatCaterer } from '~~/server/utils/caterer'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const caterers = await prisma.caterer.findMany({
    include: catererInclude,
    orderBy: { name: 'asc' },
  })

  const fb = await prisma.mealFeedback.findMany({ include: { menuItem: { select: { catererId: true } } } })

  return caterers.map((c) => {
    const ratings = fb.filter((f) => f.menuItem?.catererId === c.id).map((f) => f.rating)
    const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null
    return formatCaterer(c, avg, ratings.length)
  })
})
