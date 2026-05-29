// Meal-selection engine: turns a session roster + caterer menu into a concrete
// order (which items, what quantities) — the job the coordinator did by hand.
//
// Strategy (documented in README):
//  1. Eligible = roster minus opt-outs minus any year levels cancelled by an
//     exclusion. A full-session exclusion yields zero meals.
//  2. For each student, compute the menu items that satisfy ALL their dietary
//     requirements. A student with no safe item is surfaced as "unmatched".
//  3. Greedy set-cover picks the smallest set of items that feeds everyone,
//     preferring items that are (a) better rated in feedback, then (b) able to
//     feed more students. Fewer distinct items keeps the weekly MOQ tier low.
//  4. Each student is assigned their most broadly-popular safe chosen item;
//     quantities are the assignment counts (one boxed meal per student).

import { itemSafeForTags, type DietFlags } from './dietary'

export type PlanMenuItem = DietFlags & {
  id: number
  name: string
  avgRating?: number | null // historical feedback, if any
}

export type PlanStudent = {
  id: number
  name: string
  yearLevel: number
  optedOut: boolean
  tagCodes: string[]
}

export type PlanExclusion = {
  allYearLevels: boolean
  yearLevels?: string | null // e.g. "12, 10"
}

export type OrderPlanLine = {
  menuItemId: number
  name: string
  quantity: number
  studentNames: string[]
}

export type OrderPlan = {
  cancelled: boolean
  reason?: string
  eligibleCount: number
  optedOutCount: number
  excludedByYearCount: number
  lines: OrderPlanLine[]
  distinctItemCount: number
  totalMeals: number
  unmatched: { id: number; name: string; tagCodes: string[] }[]
}

function parseYearLevels(s?: string | null): number[] {
  if (!s) return []
  return s.split(',').map((x) => parseInt(x.trim(), 10)).filter((n) => !Number.isNaN(n))
}

export function planSession(
  students: PlanStudent[],
  menu: PlanMenuItem[],
  exclusion?: PlanExclusion | null,
  varietyTarget = 4, // aim to offer this many distinct meals when the roster allows
): OrderPlan {
  const optedOutCount = students.filter((s) => s.optedOut).length

  // Full cancellation → no order.
  if (exclusion?.allYearLevels) {
    return {
      cancelled: true,
      reason: 'Session cancelled for all year levels',
      eligibleCount: 0, optedOutCount, excludedByYearCount: 0,
      lines: [], distinctItemCount: 0, totalMeals: 0, unmatched: [],
    }
  }

  const cancelledYears = parseYearLevels(exclusion?.yearLevels)
  let excludedByYearCount = 0
  const eligible = students.filter((s) => {
    if (s.optedOut) return false
    if (cancelledYears.includes(s.yearLevel)) { excludedByYearCount++; return false }
    return true
  })

  // Safe items per student.
  const safeByStudent = new Map<number, PlanMenuItem[]>()
  const unmatched: OrderPlan['unmatched'] = []
  for (const s of eligible) {
    const safe = menu.filter((m) => itemSafeForTags(m, s.tagCodes))
    safeByStudent.set(s.id, safe)
    if (safe.length === 0) unmatched.push({ id: s.id, name: s.name, tagCodes: s.tagCodes })
  }

  const feedable = eligible.filter((s) => (safeByStudent.get(s.id)?.length ?? 0) > 0)

  // Popularity: how many feedable students each item can serve.
  const popularity = new Map<number, number>()
  for (const m of menu) popularity.set(m.id, 0)
  for (const s of feedable) for (const m of safeByStudent.get(s.id)!) {
    popularity.set(m.id, (popularity.get(m.id) ?? 0) + 1)
  }

  // Greedy set cover, tie-broken by avgRating then popularity.
  const uncovered = new Set(feedable.map((s) => s.id))
  const chosen: PlanMenuItem[] = []
  const studentSafeChosenIds = new Map<number, Set<number>>()
  while (uncovered.size > 0) {
    let best: PlanMenuItem | null = null
    let bestNewCover = -1
    let bestScore = -Infinity
    for (const m of menu) {
      if (chosen.find((c) => c.id === m.id)) continue
      let newCover = 0
      for (const sid of uncovered) {
        if (safeByStudent.get(sid)!.some((x) => x.id === m.id)) newCover++
      }
      if (newCover === 0) continue
      const score = (m.avgRating ?? 0) * 1000 + (popularity.get(m.id) ?? 0)
      if (newCover > bestNewCover || (newCover === bestNewCover && score > bestScore)) {
        best = m; bestNewCover = newCover; bestScore = score
      }
    }
    if (!best) break // remaining students have no safe item (already in unmatched)
    chosen.push(best)
    for (const sid of [...uncovered]) {
      if (safeByStudent.get(sid)!.some((x) => x.id === best!.id)) uncovered.delete(sid)
    }
  }

  // Expand for variety: a single safe item for everyone means the same meal
  // every week (the taste complaint). Add the next best-rated/popular items up
  // to varietyTarget, capped so each offered item can realistically be filled.
  const maxItems = Math.min(varietyTarget, Math.max(1, Math.floor(feedable.length / 2)))
  if (chosen.length < maxItems) {
    const extra = menu
      .filter((m) => !chosen.find((c) => c.id === m.id) && (popularity.get(m.id) ?? 0) > 0)
      .sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || (popularity.get(b.id) ?? 0) - (popularity.get(a.id) ?? 0))
    for (const m of extra) {
      if (chosen.length >= maxItems) break
      chosen.push(m)
    }
  }

  // Assign students across the chosen set: prefer higher-rated items, then
  // balance load so meals are spread (variety) rather than identical for all.
  const counts = new Map<number, string[]>()
  chosen.forEach((c) => counts.set(c.id, []))
  for (const s of feedable) {
    const safeChosen = chosen.filter((c) => safeByStudent.get(s.id)!.some((x) => x.id === c.id))
    safeChosen.sort((a, b) =>
      (b.avgRating ?? 0) - (a.avgRating ?? 0) ||
      (counts.get(a.id)!.length - counts.get(b.id)!.length)) // balance ties
    const pick = safeChosen[0]
    if (!pick) continue
    counts.get(pick.id)!.push(s.name)
  }

  const lines: OrderPlanLine[] = chosen
    .filter((c) => (counts.get(c.id)?.length ?? 0) > 0)
    .map((c) => ({
      menuItemId: c.id,
      name: c.name,
      quantity: counts.get(c.id)!.length,
      studentNames: counts.get(c.id)!,
    }))
    .sort((a, b) => b.quantity - a.quantity)

  const totalMeals = lines.reduce((n, l) => n + l.quantity, 0)
  return {
    cancelled: false,
    eligibleCount: eligible.length,
    optedOutCount,
    excludedByYearCount,
    lines,
    distinctItemCount: lines.length,
    totalMeals,
    unmatched,
  }
}

// MOQ is per caterer, per week, across all that caterer's schools, scaling with
// the number of distinct menu items in the weekly order. This checks a
// caterer's aggregated week against its MOQ tiers.
export function checkMoq(
  totalMealsThisWeek: number,
  distinctItemsThisWeek: number,
  moqs: { itemCount: number; minQuantity: number }[],
): { required: number | null; met: boolean; tierItemCount: number | null } {
  if (!moqs.length) return { required: null, met: true, tierItemCount: null }
  const sorted = [...moqs].sort((a, b) => a.itemCount - b.itemCount)
  // Use the tier matching the distinct item count, clamped to available tiers.
  let tier = sorted.find((m) => m.itemCount === distinctItemsThisWeek)
  if (!tier) {
    if (distinctItemsThisWeek <= sorted[0].itemCount) tier = sorted[0]
    else tier = sorted[sorted.length - 1]
  }
  return { required: tier.minQuantity, met: totalMealsThisWeek >= tier.minQuantity, tierItemCount: tier.itemCount }
}
