import { prisma } from '~~/server/utils/prisma'
import { requirePermission } from '~~/server/utils/auth'

// Create or update a role's permission set (page + API access control).
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'api:roles:write')
  const body = await readBody<{ id?: number; name?: string; description?: string; permissionKeys?: string[] }>(event)
  if (!body.name?.trim()) throw createError({ statusCode: 400, statusMessage: 'name is required' })

  const keys = body.permissionKeys ?? []
  const perms = await prisma.permission.findMany({ where: { key: { in: keys } } })

  if (body.id) {
    await prisma.rolePermission.deleteMany({ where: { roleId: body.id } })
    const role = await prisma.role.update({
      where: { id: body.id },
      data: {
        name: body.name.trim(),
        description: body.description?.trim() || null,
        permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
      },
    })
    return { id: role.id }
  }

  const role = await prisma.role.create({
    data: {
      name: body.name.trim(),
      description: body.description?.trim() || null,
      permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
    },
  })
  return { id: role.id }
})
