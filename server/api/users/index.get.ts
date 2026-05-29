import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'page:users')
  const users = await prisma.user.findMany({
    include: { role: true },
    orderBy: { name: 'asc' },
  })
  return users.map((u) => ({
    id: u.id, email: u.email, name: u.name, isActive: u.isActive,
    role: u.role?.name ?? null, roleId: u.roleId,
  }))
})
