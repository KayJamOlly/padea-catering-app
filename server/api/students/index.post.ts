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
  const body = await readBody<StudentInput>(event)
  const data = parseStudentInput(body)

  await assertSessionExists(data.sessionId)

  const student = await prisma.student.create({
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
    include: studentInclude,
  })

  await syncStudentTags(student.id, data.tagIds, data.optedOut)

  const full = await prisma.student.findUniqueOrThrow({ where: { id: student.id }, include: studentInclude })
  return formatStudent(full)
})
