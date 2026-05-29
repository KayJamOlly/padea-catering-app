import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'
import {
  assertUniqueCatererName,
  catererInclude,
  formatCaterer,
  parseCatererInput,
  syncCatererRelations,
  type CatererInput,
} from '~~/server/utils/caterer'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:caterers:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.caterer.findUnique({ where: { id } })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Caterer not found' })

  const body = await readBody<CatererInput>(event)
  const data = parseCatererInput(body)

  await assertUniqueCatererName(data.name, id)

  await prisma.caterer.update({
    where: { id },
    data: {
      name: data.name,
      region: data.region,
      pricePerMeal: data.pricePerMeal,
      gstInclusive: data.gstInclusive,
      deliveryModel: data.deliveryModel,
      deliveryFee: data.deliveryFee,
    },
  })

  await syncCatererRelations(id, data)

  const full = await prisma.caterer.findUniqueOrThrow({ where: { id }, include: catererInclude })
  const fb = await prisma.mealFeedback.findMany({ include: { menuItem: { select: { catererId: true } } } })
  const ratings = fb.filter((f) => f.menuItem?.catererId === id).map((f) => f.rating)
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null

  return formatCaterer(full, avg, ratings.length)
})
