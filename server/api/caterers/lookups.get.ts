import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { DELIVERY_MODELS } from '~~/server/utils/caterer'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const schools = await prisma.school.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } })
  return { schools, deliveryModels: DELIVERY_MODELS }
})
