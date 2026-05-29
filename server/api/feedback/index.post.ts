import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

// Captures feedback that closes the loop: ratings feed back into meal selection
// (higher-rated items are preferred) and into caterer quality tracking.
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:feedback:write')
  const body = await readBody<{ menuItemId?: number; orderId?: number; rating?: number; comment?: string; source?: string }>(event)
  const rating = Number(body.rating)
  if (!rating || rating < 1 || rating > 5) {
    throw createError({ statusCode: 400, statusMessage: 'rating must be 1–5' })
  }
  const created = await prisma.mealFeedback.create({
    data: {
      menuItemId: body.menuItemId ?? null,
      orderId: body.orderId ?? null,
      rating,
      comment: body.comment?.trim() || null,
      source: (body.source as any) || 'MANAGER',
    },
  })
  return { id: created.id }
})
