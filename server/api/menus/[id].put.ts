import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'
import { assertUniqueMenuName, formatMenuItem, parseMenuItemInput, type MenuItemInput } from '~~/server/utils/menu-item'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:menus:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.menuItem.findUnique({ where: { id } })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Menu item not found' })

  const body = await readBody<MenuItemInput>(event)
  const data = parseMenuItemInput(body, { requireCatererId: false })

  await assertUniqueMenuName(existing.catererId, data.name, id)

  const item = await prisma.menuItem.update({
    where: { id },
    data: {
      name: data.name,
      glutenFree: data.glutenFree,
      dairyFree: data.dairyFree,
      nutFree: data.nutFree,
      vegetarianOpt: data.vegetarianOpt,
      isVegetarian: data.isVegetarian,
      containsPork: data.containsPork,
      containsBeef: data.containsBeef,
      containsLamb: data.containsLamb,
      containsFish: data.containsFish,
      containsShellfish: data.containsShellfish,
    },
  })
  return formatMenuItem(item)
})
