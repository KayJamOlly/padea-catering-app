import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'page:roles')
  const perms = await prisma.permission.findMany({ orderBy: [{ type: 'asc' }, { key: 'asc' }] })
  return perms.map((p) => ({ id: p.id, key: p.key, label: p.label, type: p.type }))
})
