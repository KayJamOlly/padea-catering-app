import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

// Marks an order as sent. In production this is where the email integration
// fires; here we record the state transition (the draft is on the detail view).
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:orders:write')
  const id = Number(getRouterParam(event, 'id'))
  const order = await prisma.order.findUnique({ where: { id } })
  if (!order) throw createError({ statusCode: 404, statusMessage: 'Order not found' })
  if (order.status === 'CANCELLED') throw createError({ statusCode: 400, statusMessage: 'Cannot send a cancelled order' })

  const updated = await prisma.order.update({
    where: { id },
    data: { status: 'SENT', sentAt: new Date() },
  })
  return { id: updated.id, status: updated.status, sentAt: updated.sentAt }
})
