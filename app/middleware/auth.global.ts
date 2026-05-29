import { NAV } from '~/utils/nav'

// Client-side route guard (SPA). Ensures a session is loaded, redirects guests
// to /login, and enforces page-level permissions from the shared NAV config.
export default defineNuxtRouteMiddleware(async (to) => {
  const { user, ready, fetchMe, can } = useAuth()
  if (!ready.value) await fetchMe()

  if (to.path === '/login') {
    if (user.value) return navigateTo('/')
    return
  }

  if (!user.value) {
    return navigateTo('/login')
  }

  const item = NAV.find((n) => n.to === to.path)
  if (item?.permission && !can(item.permission)) {
    return navigateTo('/')
  }
})
