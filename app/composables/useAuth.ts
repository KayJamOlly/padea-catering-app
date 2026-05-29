export type SessionUser = {
  id: number
  email: string
  name: string
  roleName: string | null
  permissions: string[]
}

export function useAuth() {
  const user = useState<SessionUser | null>('auth-user', () => null)
  const ready = useState<boolean>('auth-ready', () => false)

  async function fetchMe() {
    try {
      const res = await $fetch<{ user: SessionUser | null }>('/api/auth/me')
      user.value = res.user
    } catch {
      user.value = null
    } finally {
      ready.value = true
    }
  }

  async function login(email: string, password: string) {
    const res = await $fetch<{ user: SessionUser }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    user.value = res.user
  }

  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    user.value = null
    await navigateTo('/login')
  }

  // Mirrors the server rule: Administrators bypass; others need the exact key.
  function can(key: string): boolean {
    if (!user.value) return false
    if (user.value.roleName === 'Administrator') return true
    return user.value.permissions.includes(key)
  }

  return { user, ready, fetchMe, login, logout, can }
}
