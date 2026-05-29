import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'
import {
  assertUniqueSchoolCode,
  assertUniqueSchoolName,
  formatSchool,
  parseSchoolInput,
  schoolInclude,
  type SchoolInput,
} from '~~/server/utils/school'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:schools:write')
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, statusMessage: 'Invalid id' })

  const existing = await prisma.school.findUnique({ where: { id } })
  if (!existing) throw createError({ statusCode: 404, statusMessage: 'School not found' })

  const body = await readBody<SchoolInput>(event)
  const data = parseSchoolInput(body)

  await assertUniqueSchoolName(data.name, id)
  await assertUniqueSchoolCode(data.shortCode, id)

  const school = await prisma.school.update({ where: { id }, data, include: schoolInclude })
  return formatSchool(school)
})
