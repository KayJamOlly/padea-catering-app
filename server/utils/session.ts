import { prisma } from './prisma'

export const DAYS_OF_WEEK = [
  'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY',
] as const

export type SessionInput = {
  schoolId?: number
  catererId?: number
  dayOfWeek?: string
  startTime?: string
  endTime?: string
  dinnerTime?: string
  yearLevels?: string
  building?: string | null
  room?: string | null
  defaultManagerId?: number | null
  exampleDate?: string | null
}

export function parseSessionInput(body: SessionInput) {
  if (!body.schoolId) throw createError({ statusCode: 400, statusMessage: 'schoolId is required' })
  if (!body.catererId) throw createError({ statusCode: 400, statusMessage: 'catererId is required' })

  const dayOfWeek = body.dayOfWeek?.trim().toUpperCase()
  if (!dayOfWeek || !DAYS_OF_WEEK.includes(dayOfWeek as (typeof DAYS_OF_WEEK)[number])) {
    throw createError({ statusCode: 400, statusMessage: 'dayOfWeek is required' })
  }

  const startTime = body.startTime?.trim()
  const endTime = body.endTime?.trim()
  const dinnerTime = body.dinnerTime?.trim()
  const yearLevels = body.yearLevels?.trim()
  if (!startTime || !endTime || !dinnerTime || !yearLevels) {
    throw createError({ statusCode: 400, statusMessage: 'startTime, endTime, dinnerTime and yearLevels are required' })
  }

  let exampleDate: Date | null = null
  if (body.exampleDate) {
    const d = new Date(body.exampleDate)
    if (Number.isNaN(d.getTime())) {
      throw createError({ statusCode: 400, statusMessage: 'exampleDate is invalid' })
    }
    exampleDate = d
  }

  const defaultManagerId = body.defaultManagerId ? Number(body.defaultManagerId) : null

  return {
    schoolId: body.schoolId,
    catererId: body.catererId,
    dayOfWeek: dayOfWeek as (typeof DAYS_OF_WEEK)[number],
    startTime,
    endTime,
    dinnerTime,
    yearLevels,
    building: body.building?.trim() || null,
    room: body.room?.trim() || null,
    defaultManagerId,
    exampleDate,
  }
}

type SessionRow = {
  id: number
  schoolId: number
  catererId: number
  dayOfWeek: string
  exampleDate: Date | null
  startTime: string
  endTime: string
  dinnerTime: string
  yearLevels: string
  building: string | null
  room: string | null
  defaultManagerId: number | null
  school: { name: string; shortCode: string; region: string }
  caterer: { name: string }
  defaultManager: { name: string; mobile: string } | null
  exclusions: { date: Date; allYearLevels: boolean; yearLevels: string | null; reason: string | null }[]
  _count: { students: number }
}

export function formatSession(s: SessionRow) {
  return {
    id: s.id,
    schoolId: s.schoolId,
    catererId: s.catererId,
    defaultManagerId: s.defaultManagerId,
    school: s.school.name,
    schoolCode: s.school.shortCode,
    region: s.school.region,
    day: s.dayOfWeek,
    exampleDate: s.exampleDate ? s.exampleDate.toISOString().slice(0, 10) : null,
    caterer: s.caterer.name,
    startTime: s.startTime,
    endTime: s.endTime,
    dinnerTime: s.dinnerTime,
    yearLevels: s.yearLevels,
    building: s.building,
    room: s.room,
    manager: s.defaultManager ? { name: s.defaultManager.name, mobile: s.defaultManager.mobile } : null,
    studentCount: s._count.students,
    exclusions: s.exclusions.map((e) => ({
      date: e.date,
      allYearLevels: e.allYearLevels,
      yearLevels: e.yearLevels,
      reason: e.reason,
    })),
  }
}

export async function assertUniqueSession(schoolId: number, dayOfWeek: string, excludeId?: number) {
  const existing = await prisma.session.findUnique({
    where: { schoolId_dayOfWeek: { schoolId, dayOfWeek: dayOfWeek as any } },
  })
  if (existing && existing.id !== excludeId) {
    throw createError({ statusCode: 409, statusMessage: 'A session already exists for this school on that day' })
  }
}

export async function assertSessionRefs(data: ReturnType<typeof parseSessionInput>) {
  const school = await prisma.school.findUnique({ where: { id: data.schoolId } })
  if (!school) throw createError({ statusCode: 404, statusMessage: 'School not found' })

  const caterer = await prisma.caterer.findUnique({ where: { id: data.catererId } })
  if (!caterer) throw createError({ statusCode: 404, statusMessage: 'Caterer not found' })

  if (data.defaultManagerId) {
    const manager = await prisma.manager.findUnique({ where: { id: data.defaultManagerId } })
    if (!manager) throw createError({ statusCode: 404, statusMessage: 'Manager not found' })
  }
}
