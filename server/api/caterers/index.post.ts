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
  const body = await readBody<CatererInput>(event)
  const data = parseCatererInput(body)

  await assertUniqueCatererName(data.name)

  const caterer = await prisma.caterer.create({
    data: {
      name: data.name,
      region: data.region,
      pricePerMeal: data.pricePerMeal,
      gstInclusive: data.gstInclusive,
      deliveryModel: data.deliveryModel,
      deliveryFee: data.deliveryFee,
    },
    include: catererInclude,
  })

  await syncCatererRelations(caterer.id, data)

  const full = await prisma.caterer.findUniqueOrThrow({ where: { id: caterer.id }, include: catererInclude })
  return formatCaterer(full, null, 0)
})
