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
  const body = await readBody<SchoolInput>(event)
  const data = parseSchoolInput(body)

  await assertUniqueSchoolName(data.name)
  await assertUniqueSchoolCode(data.shortCode)

  const school = await prisma.school.create({ data, include: schoolInclude })
  return formatSchool(school)
})
