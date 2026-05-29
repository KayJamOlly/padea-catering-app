import { prisma } from './prisma'

export type MenuItemInput = {
  catererId?: number
  name?: string
  glutenFree?: boolean
  dairyFree?: boolean
  nutFree?: boolean
  vegetarianOpt?: boolean
  isVegetarian?: boolean
  containsPork?: boolean
  containsBeef?: boolean
  containsLamb?: boolean
  containsFish?: boolean
  containsShellfish?: boolean
}

export function parseMenuItemInput(body: MenuItemInput, opts: { requireCatererId: boolean }) {
  const name = body.name?.trim()
  if (!name) throw createError({ statusCode: 400, statusMessage: 'name is required' })
  if (opts.requireCatererId && !body.catererId) {
    throw createError({ statusCode: 400, statusMessage: 'catererId is required' })
  }

  return {
    name,
    catererId: body.catererId!,
    glutenFree: !!body.glutenFree,
    dairyFree: !!body.dairyFree,
    nutFree: !!body.nutFree,
    vegetarianOpt: !!body.vegetarianOpt,
    isVegetarian: !!body.isVegetarian,
    containsPork: !!body.containsPork,
    containsBeef: !!body.containsBeef,
    containsLamb: !!body.containsLamb,
    containsFish: !!body.containsFish,
    containsShellfish: !!body.containsShellfish,
  }
}

export function formatMenuItem(m: {
  id: number
  catererId: number
  name: string
  glutenFree: boolean
  dairyFree: boolean
  nutFree: boolean
  vegetarianOpt: boolean
  isVegetarian: boolean
  containsPork: boolean
  containsBeef: boolean
  containsLamb: boolean
  containsFish: boolean
  containsShellfish: boolean
}) {
  return {
    id: m.id,
    catererId: m.catererId,
    name: m.name,
    glutenFree: m.glutenFree,
    dairyFree: m.dairyFree,
    nutFree: m.nutFree,
    vegetarianOpt: m.vegetarianOpt,
    isVegetarian: m.isVegetarian,
    containsPork: m.containsPork,
    containsBeef: m.containsBeef,
    containsLamb: m.containsLamb,
    containsFish: m.containsFish,
    containsShellfish: m.containsShellfish,
    halal: !m.containsPork,
  }
}

export async function assertUniqueMenuName(catererId: number, name: string, excludeId?: number) {
  const existing = await prisma.menuItem.findUnique({
    where: { catererId_name: { catererId, name } },
  })
  if (existing && existing.id !== excludeId) {
    throw createError({ statusCode: 409, statusMessage: 'A menu item with that name already exists for this caterer' })
  }
}
