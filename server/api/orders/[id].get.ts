import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'
import { composeOrderEmail } from '~~/server/utils/email'
import { isoDate, deliveryDate } from '~~/server/utils/dates'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const id = Number(getRouterParam(event, 'id'))
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      session: { include: { school: true, defaultManager: true } },
      caterer: { include: { contacts: true } },
      manager: true,
      lines: { include: { menuItem: true } },
    },
  })
  if (!order) throw createError({ statusCode: 404, statusMessage: 'Order not found' })

  const manager = order.manager ?? order.session.defaultManager
  const delivery = deliveryDate(order.weekOf, order.session.dayOfWeek)

  const email = composeOrderEmail({
    catererName: order.caterer.name,
    contacts: order.caterer.contacts.map((c) => ({
      name: c.name, email: c.email, role: c.role, isPrimary: c.isPrimary, wantsCc: c.wantsCc,
    })),
    schoolName: order.session.school.name,
    dayOfWeek: order.session.dayOfWeek,
    weekOf: isoDate(order.weekOf),
    building: order.session.building,
    room: order.session.room,
    dinnerTime: order.session.dinnerTime,
    managerName: manager?.name ?? null,
    managerMobile: manager?.mobile ?? null,
    lines: order.lines.map((l) => ({ name: l.menuItem.name, quantity: l.quantity })),
    totalMeals: order.totalMeals,
  })

  return {
    id: order.id,
    weekOf: isoDate(order.weekOf),
    deliveryDate: isoDate(delivery),
    status: order.status,
    school: order.session.school.name,
    day: order.session.dayOfWeek,
    caterer: order.caterer.name,
    dinnerTime: order.session.dinnerTime,
    building: order.session.building,
    room: order.session.room,
    manager: manager ? { name: manager.name, mobile: manager.mobile } : null,
    totalMeals: order.totalMeals,
    subtotal: Number(order.subtotal),
    gst: Number(order.gst),
    deliveryFee: Number(order.deliveryFee),
    total: Number(order.total),
    notes: order.notes,
    lines: order.lines.map((l) => ({ name: l.menuItem.name, quantity: l.quantity, unitPrice: Number(l.unitPrice) })),
    email,
  }
})
