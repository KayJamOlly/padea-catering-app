import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'
import { planSession, checkMoq, type PlanMenuItem, type PlanStudent } from '~~/server/utils/ordering'
import { orderCost } from '~~/server/utils/pricing'
import { parseDate, isoDate } from '~~/server/utils/dates'

// Generates draft orders for every session for a given week. This is the
// automation that replaces the coordinator's weekly "educated guess".
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:orders:write')
  const body = await readBody<{ weekOf?: string; applyExclusions?: boolean }>(event)
  if (!body.weekOf) throw createError({ statusCode: 400, statusMessage: 'weekOf (YYYY-MM-DD) is required' })
  const weekOf = parseDate(body.weekOf)
  const applyExclusions = body.applyExclusions !== false

  const sessions = await prisma.session.findMany({
    include: {
      school: true,
      defaultManager: true,
      exclusions: true,
      caterer: { include: { menuItems: true, moqs: true } },
      students: { include: { dietaryTags: { include: { tag: true } } } },
    },
  })

  // Average feedback rating per menu item (drives meal selection toward taste).
  const ratings = await prisma.mealFeedback.groupBy({
    by: ['menuItemId'],
    _avg: { rating: true },
    where: { menuItemId: { not: null } },
  })
  const avgByItem = new Map<number, number>()
  for (const r of ratings) if (r.menuItemId != null) avgByItem.set(r.menuItemId, r._avg.rating ?? 0)

  const perSession: any[] = []
  // Aggregate per caterer for the week-level MOQ check.
  const catererAgg = new Map<number, { name: string; meals: number; items: Set<number>; moqs: any[] }>()

  for (const s of sessions) {
    const menu: PlanMenuItem[] = s.caterer.menuItems.map((m) => ({
      id: m.id, name: m.name,
      glutenFree: m.glutenFree, dairyFree: m.dairyFree, nutFree: m.nutFree,
      vegetarianOpt: m.vegetarianOpt, isVegetarian: m.isVegetarian,
      containsPork: m.containsPork, containsBeef: m.containsBeef, containsLamb: m.containsLamb,
      containsFish: m.containsFish, containsShellfish: m.containsShellfish,
      avgRating: avgByItem.get(m.id) ?? null,
    }))
    const students: PlanStudent[] = s.students.map((st) => ({
      id: st.id, name: st.name, yearLevel: st.yearLevel, optedOut: st.optedOut,
      tagCodes: st.dietaryTags.map((dt) => dt.tag.code),
    }))
    const exclusion = applyExclusions && s.exclusions.length ? s.exclusions[0] : null
    const plan = planSession(students, menu, exclusion)

    const cost = orderCost(
      {
        pricePerMeal: Number(s.caterer.pricePerMeal),
        gstInclusive: s.caterer.gstInclusive,
        deliveryModel: s.caterer.deliveryModel as any,
        deliveryFee: Number(s.caterer.deliveryFee),
      },
      plan.totalMeals,
    )

    // Persist (idempotent per session+week).
    const order = await prisma.order.upsert({
      where: { sessionId_weekOf: { sessionId: s.id, weekOf } },
      create: {
        sessionId: s.id, catererId: s.catererId, weekOf, managerId: s.defaultManagerId,
        status: plan.cancelled ? 'CANCELLED' : 'PROPOSED',
        totalMeals: plan.totalMeals, subtotal: cost.subtotal, gst: cost.gst,
        deliveryFee: cost.deliveryFee, total: cost.total,
        notes: plan.cancelled ? plan.reason : (plan.unmatched.length ? `${plan.unmatched.length} student(s) need a special meal` : null),
      },
      update: {
        catererId: s.catererId, managerId: s.defaultManagerId,
        status: plan.cancelled ? 'CANCELLED' : 'PROPOSED',
        totalMeals: plan.totalMeals, subtotal: cost.subtotal, gst: cost.gst,
        deliveryFee: cost.deliveryFee, total: cost.total,
        notes: plan.cancelled ? plan.reason : (plan.unmatched.length ? `${plan.unmatched.length} student(s) need a special meal` : null),
      },
    })
    await prisma.orderLine.deleteMany({ where: { orderId: order.id } })
    if (plan.lines.length) {
      await prisma.orderLine.createMany({
        data: plan.lines.map((l) => ({
          orderId: order.id, menuItemId: l.menuItemId, quantity: l.quantity,
          unitPrice: s.caterer.pricePerMeal,
        })),
      })
    }

    // Caterer-week aggregation for MOQ.
    if (!plan.cancelled) {
      const agg = catererAgg.get(s.catererId) ?? { name: s.caterer.name, meals: 0, items: new Set<number>(), moqs: s.caterer.moqs }
      agg.meals += plan.totalMeals
      plan.lines.forEach((l) => agg.items.add(l.menuItemId))
      catererAgg.set(s.catererId, agg)
    }

    perSession.push({
      orderId: order.id,
      sessionId: s.id,
      school: s.school.name,
      day: s.dayOfWeek,
      caterer: s.caterer.name,
      status: order.status,
      cancelled: plan.cancelled,
      reason: plan.reason,
      eligibleCount: plan.eligibleCount,
      optedOutCount: plan.optedOutCount,
      excludedByYearCount: plan.excludedByYearCount,
      totalMeals: plan.totalMeals,
      distinctItemCount: plan.distinctItemCount,
      lines: plan.lines,
      unmatched: plan.unmatched,
      cost,
    })
  }

  const catererMoq = [...catererAgg.entries()].map(([catererId, a]) => {
    const check = checkMoq(a.meals, a.items.size, a.moqs)
    return {
      catererId, caterer: a.name, totalMeals: a.meals, distinctItems: a.items.size,
      requiredMin: check.required, met: check.met, tierItemCount: check.tierItemCount,
    }
  })

  return {
    weekOf: isoDate(weekOf),
    sessionCount: perSession.length,
    totalMeals: perSession.reduce((n, p) => n + p.totalMeals, 0),
    totalUnmatched: perSession.reduce((n, p) => n + p.unmatched.length, 0),
    perSession,
    catererMoq,
  }
})
