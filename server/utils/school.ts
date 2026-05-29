import { prisma } from './prisma'

export type SchoolInput = {
  name?: string
  shortCode?: string
  region?: string
  building?: string | null
  room?: string | null
}

export function parseSchoolInput(body: SchoolInput) {
  const name = body.name?.trim()
  if (!name) throw createError({ statusCode: 400, statusMessage: 'name is required' })

  const shortCode = body.shortCode?.trim().toUpperCase()
  if (!shortCode) throw createError({ statusCode: 400, statusMessage: 'shortCode is required' })

  const region = body.region?.trim()
  if (!region) throw createError({ statusCode: 400, statusMessage: 'region is required' })

  return {
    name,
    shortCode,
    region,
    building: body.building?.trim() || null,
    room: body.room?.trim() || null,
  }
}

type SchoolRow = {
  id: number
  name: string
  shortCode: string
  region: string
  building: string | null
  room: string | null
  _count: { sessions: number; catererSchools: number }
}

export function formatSchool(s: SchoolRow) {
  return {
    id: s.id,
    name: s.name,
    shortCode: s.shortCode,
    region: s.region,
    building: s.building,
    room: s.room,
    sessionCount: s._count.sessions,
    catererCount: s._count.catererSchools,
  }
}

export const schoolInclude = {
  _count: { select: { sessions: true, catererSchools: true } },
} as const

export async function assertUniqueSchoolName(name: string, excludeId?: number) {
  const existing = await prisma.school.findUnique({ where: { name } })
  if (existing && existing.id !== excludeId) {
    throw createError({ statusCode: 409, statusMessage: 'A school with that name already exists' })
  }
}

export async function assertUniqueSchoolCode(shortCode: string, excludeId?: number) {
  const existing = await prisma.school.findUnique({ where: { shortCode } })
  if (existing && existing.id !== excludeId) {
    throw createError({ statusCode: 409, statusMessage: 'A school with that short code already exists' })
  }
}
