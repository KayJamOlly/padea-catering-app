// Normalises caterer pricing so true cost is comparable.
//
// Caterers quote prices on different bases (GST inclusive vs exclusive) and
// charge delivery in incompatible ways. Within the provided data each session
// is a separate delivery (one school per trip), so per-order delivery equals
// the caterer's delivery fee — but the model is recorded so the distinction is
// explicit if a caterer ever batches multiple schools into one trip.

const GST_RATE = 0.1

export type CatererPricing = {
  pricePerMeal: number
  gstInclusive: boolean
  deliveryModel: 'NONE' | 'PER_SCHOOL_PER_TRIP' | 'FLAT_PER_TRIP'
  deliveryFee: number
}

// Per-meal cost including GST — the apples-to-apples figure for comparison.
export function unitCostIncGst(p: CatererPricing): number {
  return round2(p.gstInclusive ? p.pricePerMeal : p.pricePerMeal * (1 + GST_RATE))
}

export type OrderCost = {
  meals: number
  subtotal: number // goods at the caterer's quoted basis
  gst: number // GST component
  deliveryFee: number
  total: number // GST-inclusive goods + delivery
}

// Cost of a single session's order (one delivery trip).
export function orderCost(p: CatererPricing, meals: number): OrderCost {
  // No meals (e.g. a cancelled session) means no delivery and no cost.
  if (meals <= 0) return { meals: 0, subtotal: 0, gst: 0, deliveryFee: 0, total: 0 }
  const subtotal = round2(p.pricePerMeal * meals)
  const goodsIncGst = p.gstInclusive ? subtotal : round2(subtotal * (1 + GST_RATE))
  const gst = p.gstInclusive
    ? round2(subtotal - subtotal / (1 + GST_RATE)) // GST already inside the quote
    : round2(subtotal * GST_RATE) // GST added on top
  const deliveryFee = p.deliveryModel === 'NONE' ? 0 : round2(p.deliveryFee)
  const total = round2(goodsIncGst + deliveryFee)
  return { meals, subtotal, gst, deliveryFee, total }
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}
