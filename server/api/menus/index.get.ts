import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { formatMenuItem } from '~~/server/utils/menu-item'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const caterers = await prisma.caterer.findMany({
    include: { menuItems: { orderBy: { name: 'asc' } } },
    orderBy: { name: 'asc' },
  })
  return caterers.map((c) => ({
    id: c.id,
    name: c.name,
    items: c.menuItems.map(formatMenuItem),
  }))
})
