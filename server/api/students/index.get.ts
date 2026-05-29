import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { formatStudent, studentInclude } from '~~/server/utils/student'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const q = getQuery(event)
  const sessionId = q.sessionId ? Number(q.sessionId) : undefined

  const students = await prisma.student.findMany({
    where: sessionId ? { sessionId } : undefined,
    include: studentInclude,
    orderBy: [{ session: { school: { name: 'asc' } } }, { name: 'asc' }],
  })

  return students.map(formatStudent)
})
