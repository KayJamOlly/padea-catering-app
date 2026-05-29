import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'
import { assertUniqueMenuName, formatMenuItem, parseMenuItemInput, type MenuItemInput } from '~~/server/utils/menu-item'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:menus:write')
  const body = await readBody<MenuItemInput>(event)
  const data = parseMenuItemInput(body, { requireCatererId: true })

  const caterer = await prisma.caterer.findUnique({ where: { id: data.catererId } })
  if (!caterer) throw createError({ statusCode: 404, statusMessage: 'Caterer not found' })

  await assertUniqueMenuName(data.catererId, data.name)

  const item = await prisma.menuItem.create({ data })
  return formatMenuItem(item)
})
