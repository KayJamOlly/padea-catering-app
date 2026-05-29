import { prisma } from './prisma'
import { unitCostIncGst } from './pricing'

export const DELIVERY_MODELS = ['NONE', 'PER_SCHOOL_PER_TRIP', 'FLAT_PER_TRIP'] as const

export type CatererMoqInput = { itemCount?: number; minQuantity?: number }
export type CatererContactInput = {
  name?: string
  email?: string
  role?: string
  isPrimary?: boolean
  wantsCc?: boolean
}

export type CatererInput = {
  name?: string
  region?: string
  pricePerMeal?: number
  gstInclusive?: boolean
  deliveryModel?: string
  deliveryFee?: number
  moqs?: CatererMoqInput[]
  contacts?: CatererContactInput[]
  servesSchoolIds?: number[]
  ableSchoolIds?: number[]
}

export function parseCatererInput(body: CatererInput) {
  const name = body.name?.trim()
  if (!name) throw createError({ statusCode: 400, statusMessage: 'name is required' })
  const region = body.region?.trim()
  if (!region) throw createError({ statusCode: 400, statusMessage: 'region is required' })

  const pricePerMeal = Number(body.pricePerMeal)
  if (!Number.isFinite(pricePerMeal) || pricePerMeal < 0) {
    throw createError({ statusCode: 400, statusMessage: 'pricePerMeal is required' })
  }

  const deliveryModel = body.deliveryModel?.trim().toUpperCase()
  if (!deliveryModel || !DELIVERY_MODELS.includes(deliveryModel as (typeof DELIVERY_MODELS)[number])) {
    throw createError({ statusCode: 400, statusMessage: 'deliveryModel is invalid' })
  }

  const deliveryFee = Number(body.deliveryFee ?? 0)
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
    throw createError({ statusCode: 400, statusMessage: 'deliveryFee is invalid' })
  }

  const moqs = (body.moqs ?? [])
    .map((m) => ({ itemCount: Number(m.itemCount), minQuantity: Number(m.minQuantity) }))
    .filter((m) => m.itemCount > 0 && m.minQuantity > 0)

  const contacts = (body.contacts ?? [])
    .map((c) => ({
      name: c.name?.trim() ?? '',
      email: c.email?.trim() ?? '',
      role: (c.role?.trim().toUpperCase() === 'CHEF' ? 'CHEF' : 'ORDER_CONTACT') as 'ORDER_CONTACT' | 'CHEF',
      isPrimary: !!c.isPrimary,
      wantsCc: !!c.wantsCc,
    }))
    .filter((c) => c.name && c.email)

  const servesSchoolIds = [...new Set((body.servesSchoolIds ?? []).map(Number).filter(Boolean))]
  const ableSchoolIds = [...new Set([...(body.ableSchoolIds ?? []).map(Number).filter(Boolean), ...servesSchoolIds])]

  return {
    name,
    region,
    pricePerMeal,
    gstInclusive: !!body.gstInclusive,
    deliveryModel: deliveryModel as (typeof DELIVERY_MODELS)[number],
    deliveryFee,
    moqs,
    contacts,
    servesSchoolIds,
    ableSchoolIds,
  }
}

type CatererRow = {
  id: number
  name: string
  region: string
  pricePerMeal: unknown
  gstInclusive: boolean
  deliveryModel: string
  deliveryFee: unknown
  moqs: { itemCount: number; minQuantity: number }[]
  contacts: { id: number; name: string; email: string; role: string; isPrimary: boolean; wantsCc: boolean }[]
  catererSchools: { schoolId: number; isCurrent: boolean; school: { name: string } }[]
  menuItems: { id: number }[]
}

export function formatCaterer(c: CatererRow, avgRating: number | null, feedbackCount: number) {
  const pricePerMeal = Number(c.pricePerMeal)
  const deliveryFee = Number(c.deliveryFee)
  return {
    id: c.id,
    name: c.name,
    region: c.region,
    pricePerMeal,
    gstInclusive: c.gstInclusive,
    unitCostIncGst: unitCostIncGst({
      pricePerMeal,
      gstInclusive: c.gstInclusive,
      deliveryModel: c.deliveryModel as any,
      deliveryFee,
    }),
    deliveryModel: c.deliveryModel,
    deliveryFee,
    menuItemCount: c.menuItems.length,
    moqs: c.moqs.map((m) => ({ itemCount: m.itemCount, minQuantity: m.minQuantity })),
    contacts: c.contacts.map((ct) => ({
      id: ct.id,
      name: ct.name,
      email: ct.email,
      role: ct.role,
      isPrimary: ct.isPrimary,
      wantsCc: ct.wantsCc,
    })),
    serves: c.catererSchools.filter((cs) => cs.isCurrent).map((cs) => cs.school.name),
    ableToServe: c.catererSchools.map((cs) => cs.school.name),
    servesSchoolIds: c.catererSchools.filter((cs) => cs.isCurrent).map((cs) => cs.schoolId),
    ableSchoolIds: c.catererSchools.map((cs) => cs.schoolId),
    avgRating,
    feedbackCount,
  }
}

export async function assertUniqueCatererName(name: string, excludeId?: number) {
  const existing = await prisma.caterer.findUnique({ where: { name } })
  if (existing && existing.id !== excludeId) {
    throw createError({ statusCode: 409, statusMessage: 'A caterer with that name already exists' })
  }
}

export async function syncCatererRelations(catererId: number, data: ReturnType<typeof parseCatererInput>) {
  await prisma.catererMoq.deleteMany({ where: { catererId } })
  await prisma.catererContact.deleteMany({ where: { catererId } })
  await prisma.catererSchool.deleteMany({ where: { catererId } })

  if (data.moqs.length) {
    await prisma.catererMoq.createMany({
      data: data.moqs.map((m) => ({ catererId, itemCount: m.itemCount, minQuantity: m.minQuantity })),
    })
  }
  if (data.contacts.length) {
    await prisma.catererContact.createMany({
      data: data.contacts.map((c) => ({ catererId, ...c })),
    })
  }
  if (data.ableSchoolIds.length) {
    await prisma.catererSchool.createMany({
      data: data.ableSchoolIds.map((schoolId) => ({
        catererId,
        schoolId,
        isCurrent: data.servesSchoolIds.includes(schoolId),
      })),
    })
  }
}

export const catererInclude = {
  moqs: { orderBy: { itemCount: 'asc' as const } },
  contacts: true,
  catererSchools: { include: { school: true } },
  menuItems: { select: { id: true } },
} as const
