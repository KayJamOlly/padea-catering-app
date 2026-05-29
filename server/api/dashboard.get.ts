import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requireUser(event)

  const [schools, sessions, caterers, totalStudents, optOuts, exclusions] = await Promise.all([
    prisma.school.count(),
    prisma.session.count(),
    prisma.caterer.count(),
    prisma.student.count(),
    prisma.student.count({ where: { optedOut: true } }),
    prisma.exclusion.count(),
  ])

  // Meals needed per week = eligible (non-opted-out) students across sessions.
  const mealsPerWeek = totalStudents - optOuts

  // Caterer quality from feedback (avg rating + count).
  const caterersList = await prisma.caterer.findMany({
    include: { menuItems: { select: { id: true } }, catererSchools: { where: { isCurrent: true }, include: { school: true } } },
  })
  const fb = await prisma.mealFeedback.findMany({ include: { menuItem: { select: { catererId: true } } } })
  const quality = caterersList.map((c) => {
    const ratings = fb.filter((f) => f.menuItem?.catererId === c.id).map((f) => f.rating)
    const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null
    return {
      id: c.id, name: c.name,
      schools: c.catererSchools.map((cs) => cs.school.name),
      avgRating: avg, feedbackCount: ratings.length,
    }
  })

  // Dietary breakdown (top tags).
  const tagCounts = await prisma.studentDietaryTag.groupBy({ by: ['tagId'], _count: { tagId: true } })
  const tags = await prisma.dietaryTag.findMany()
  const dietary = tagCounts
    .map((t) => ({ label: tags.find((x) => x.id === t.tagId)?.label ?? '?', count: t._count.tagId }))
    .sort((a, b) => b.count - a.count)

  // Sessions grouped by day for an at-a-glance schedule.
  const sessionRows = await prisma.session.findMany({
    include: { school: true, caterer: true, _count: { select: { students: true } } },
    orderBy: [{ dayOfWeek: 'asc' }],
  })

  return {
    counts: { schools, sessions, caterers, totalStudents, optOuts, exclusions, mealsPerWeek },
    quality,
    dietary,
    sessions: sessionRows.map((s) => ({
      id: s.id, school: s.school.name, day: s.dayOfWeek, caterer: s.caterer.name,
      students: s._count.students, dinnerTime: s.dinnerTime,
    })),
  }
})
