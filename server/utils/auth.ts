import type { H3Event } from 'h3'
import { prisma } from './prisma'

export type SessionUser = {
  id: number
  email: string
  name: string
  roleName: string | null
  permissions: string[] // permission keys
}

function sessionConfig() {
  const password = useRuntimeConfig().sessionPassword
  return { password, name: 'padea_session' }
}

export async function setUserSession(event: H3Event, userId: number) {
  const session = await useSession(event, sessionConfig())
  await session.update({ userId })
}

export async function clearUserSession(event: H3Event) {
  const session = await useSession(event, sessionConfig())
  await session.clear()
}

// Loads the logged-in user with role + permission keys (null if not logged in).
export async function getCurrentUser(event: H3Event): Promise<SessionUser | null> {
  const session = await useSession<{ userId?: number }>(event, sessionConfig())
  const userId = session.data?.userId
  if (!userId) return null

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  })
  if (!user || !user.isActive) return null

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    roleName: user.role?.name ?? null,
    permissions: user.role?.permissions.map((rp) => rp.permission.key) ?? [],
  }
}

export function hasPermission(user: SessionUser | null, key: string): boolean {
  if (!user) return false
  if (user.roleName === 'Administrator') return true
  return user.permissions.includes(key)
}

export async function requireUser(event: H3Event): Promise<SessionUser> {
  const user = await getCurrentUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
  return user
}

// Guards an API action. Administrators bypass; others need the exact key.
export async function requirePermission(event: H3Event, key: string): Promise<SessionUser> {
  const user = await requireUser(event)
  if (!hasPermission(user, key)) {
    throw createError({ statusCode: 403, statusMessage: `Missing permission: ${key}` })
  }
  return user
}
