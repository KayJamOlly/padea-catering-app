import { prisma } from './prisma'

export type StudentInput = {
  name?: string
  yearLevel?: number
  sessionId?: number
  subjects?: string | null
  studentEmail?: string | null
  parentName?: string | null
  parentEmail?: string | null
  parentMobile?: string | null
  rawDietary?: string | null
  optedOut?: boolean
  tagIds?: number[]
}

export function parseStudentInput(body: StudentInput) {
  const name = body.name?.trim()
  if (!name) throw createError({ statusCode: 400, statusMessage: 'name is required' })
  if (!body.sessionId) throw createError({ statusCode: 400, statusMessage: 'sessionId is required' })

  const yearLevel = Number(body.yearLevel)
  if (!Number.isFinite(yearLevel) || yearLevel < 1) {
    throw createError({ statusCode: 400, statusMessage: 'yearLevel is required' })
  }

  const optedOut = !!body.optedOut
  const tagIds = optedOut
    ? []
    : [...new Set((body.tagIds ?? []).map(Number).filter(Boolean))]

  return {
    name,
    yearLevel,
    sessionId: body.sessionId,
    subjects: body.subjects?.trim() || null,
    studentEmail: body.studentEmail?.trim() || null,
    parentName: body.parentName?.trim() || null,
    parentEmail: body.parentEmail?.trim() || null,
    parentMobile: body.parentMobile?.trim() || null,
    rawDietary: body.rawDietary?.trim() || null,
    optedOut,
    tagIds,
  }
}

type StudentRow = {
  id: number
  name: string
  yearLevel: number
  sessionId: number
  subjects: string | null
  studentEmail: string | null
  parentName: string | null
  parentEmail: string | null
  parentMobile: string | null
  rawDietary: string | null
  optedOut: boolean
  session: { dayOfWeek: string; school: { name: string } }
  dietaryTags: { tagId: number; tag: { code: string; label: string } }[]
}

export function formatStudent(s: StudentRow) {
  return {
    id: s.id,
    name: s.name,
    yearLevel: s.yearLevel,
    school: s.session.school.name,
    day: s.session.dayOfWeek,
    sessionId: s.sessionId,
    subjects: s.subjects,
    dietary: s.dietaryTags.map((dt) => dt.tag.label),
    dietaryCodes: s.dietaryTags.map((dt) => dt.tag.code),
    tagIds: s.dietaryTags.map((dt) => dt.tagId),
    rawDietary: s.rawDietary,
    optedOut: s.optedOut,
    studentEmail: s.studentEmail,
    parentName: s.parentName,
    parentEmail: s.parentEmail,
    parentMobile: s.parentMobile,
  }
}

export const studentInclude = {
  session: { include: { school: true } },
  dietaryTags: { include: { tag: true } },
} as const

export async function assertSessionExists(sessionId: number) {
  const session = await prisma.session.findUnique({ where: { id: sessionId } })
  if (!session) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
}

export async function syncStudentTags(studentId: number, tagIds: number[], optedOut: boolean) {
  await prisma.studentDietaryTag.deleteMany({ where: { studentId } })

  if (optedOut) {
    const optOut = await prisma.dietaryTag.findUnique({ where: { code: 'OPT_OUT' } })
    if (optOut) {
      await prisma.studentDietaryTag.create({ data: { studentId, tagId: optOut.id } })
    }
    return
  }

  if (tagIds.length) {
    const tags = await prisma.dietaryTag.findMany({ where: { id: { in: tagIds } } })
    await prisma.studentDietaryTag.createMany({
      data: tags.map((t) => ({ studentId, tagId: t.id })),
    })
  }
}
