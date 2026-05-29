import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { isoDate, parseDate } from '~~/server/utils/dates'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const q = getQuery(event)
  const where = q.weekOf ? { weekOf: parseDate(String(q.weekOf)) } : undefined

  const orders = await prisma.order.findMany({
    where,
    include: {
      session: { include: { school: true } },
      caterer: true,
      manager: true,
      _count: { select: { lines: true } },
    },
    orderBy: [{ weekOf: 'desc' }, { session: { school: { name: 'asc' } } }],
  })

  // Distinct weeks for the selector.
  const weeks = await prisma.order.findMany({ distinct: ['weekOf'], select: { weekOf: true }, orderBy: { weekOf: 'desc' } })

  return {
    weeks: weeks.map((w) => isoDate(w.weekOf)),
    orders: orders.map((o) => ({
      id: o.id,
      weekOf: isoDate(o.weekOf),
      school: o.session.school.name,
      day: o.session.dayOfWeek,
      caterer: o.caterer.name,
      status: o.status,
      totalMeals: o.totalMeals,
      lineCount: o._count.lines,
      total: Number(o.total),
      manager: o.manager?.name ?? null,
      notes: o.notes,
    })),
  }
})
