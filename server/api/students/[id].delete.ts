import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:students:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.student.findUnique({ where: { id } })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'Student not found' })

  await prisma.absence.deleteMany({ where: { studentId: id } })
  await prisma.student.delete({ where: { id } })
  return { ok: true }
})
