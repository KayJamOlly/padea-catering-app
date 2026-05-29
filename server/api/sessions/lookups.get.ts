import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { DAYS_OF_WEEK } from '~~/server/utils/session'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const [schools, caterers, managers] = await Promise.all([
    prisma.school.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, region: true } }),
    prisma.caterer.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    prisma.manager.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, mobile: true } }),
  ])
  return { schools, caterers, managers, days: DAYS_OF_WEEK }
})
