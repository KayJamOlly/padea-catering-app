import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { formatSchool, schoolInclude } from '~~/server/utils/school'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const schools = await prisma.school.findMany({
    include: schoolInclude,
    orderBy: { name: 'asc' },
  })
  return schools.map(formatSchool)
})
