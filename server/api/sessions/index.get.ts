import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { formatSession } from '~~/server/utils/session'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const sessions = await prisma.session.findMany({
    include: {
      school: true,
      caterer: true,
      defaultManager: true,
      exclusions: true,
      _count: { select: { students: true } },
    },
    orderBy: [{ school: { name: 'asc' } }, { dayOfWeek: 'asc' }],
  })
  return sessions.map(formatSession)
})
