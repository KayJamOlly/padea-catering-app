import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'
import {
  assertSessionExists,
  formatStudent,
  parseStudentInput,
  studentInclude,
  syncStudentTags,
  type StudentInput,
} from '~~/server/utils/student'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:students:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.student.findUnique({ where: { id } })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Student not found' })

  const body = await readBody<StudentInput>(event)
  const data = parseStudentInput(body)

  await assertSessionExists(data.sessionId)

  await prisma.student.update({
    where: { id },
    data: {
      name: data.name,
      yearLevel: data.yearLevel,
      sessionId: data.sessionId,
      subjects: data.subjects,
      studentEmail: data.studentEmail,
      parentName: data.parentName,
      parentEmail: data.parentEmail,
      parentMobile: data.parentMobile,
      rawDietary: data.rawDietary,
      optedOut: data.optedOut,
    },
  })

  await syncStudentTags(id, data.tagIds, data.optedOut)

  const full = await prisma.student.findUniqueOrThrow({ where: { id }, include: studentInclude })
  return formatStudent(full)
})
