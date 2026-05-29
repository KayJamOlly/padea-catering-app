<template>
  <div class="min-h-screen bg-slate-100">
    <!-- Mobile top bar -->
    <header class="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
      <button class="rounded-lg p-2 text-slate-600 hover:bg-slate-100" @click="mobileOpen = true" aria-label="Open menu">
        <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <AppLogo :size="32" />
      <span class="font-display font-semibold text-brand-900">Padea Operations</span>
    </header>

    <!-- Mobile drawer backdrop -->
    <div v-if="mobileOpen" class="fixed inset-0 z-40 bg-black/40 md:hidden" @click="mobileOpen = false" />

    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-50 flex flex-col bg-brand-800 text-brand-50 transition-all duration-200 ease-in-out md:translate-x-0"
      :class="[
        collapsed ? 'w-20' : 'w-64',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
      ]"
    >
      <!-- Logo / brand -->
      <div class="flex items-center gap-3 px-4 py-5" :class="collapsed ? 'justify-center' : ''">
        <AppLogo :size="40" />
        <span v-if="!collapsed" class="font-display text-lg font-semibold leading-tight">Padea<br /><span class="text-sm font-normal text-brand-200">Operations</span></span>
      </div>

      <!-- Nav -->
      <nav class="mt-2 flex-1 space-y-1 overflow-y-auto px-3">
        <NuxtLink
          v-for="item in visibleNav"
          :key="item.to"
          :to="item.to"
          class="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition"
          :class="route.path === item.to ? 'bg-brand-900/60 text-white' : 'text-brand-100 hover:bg-brand-700/60 hover:text-white'"
          :title="collapsed ? item.label : undefined"
          @click="mobileOpen = false"
        >
          <svg class="h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.icon" />
          </svg>
          <span v-if="!collapsed">{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <!-- User + collapse -->
      <div class="border-t border-brand-700/60 px-3 py-3">
        <div class="flex items-center gap-3 rounded-lg px-2 py-2" :class="collapsed ? 'justify-center' : ''">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-800">
            {{ initials }}
          </div>
          <div v-if="!collapsed" class="min-w-0">
            <div class="truncate text-sm font-medium text-white">{{ user?.name }}</div>
            <div class="truncate text-xs text-brand-200">{{ user?.roleName }}</div>
          </div>
        </div>
        <div class="mt-1 flex" :class="collapsed ? 'flex-col items-center gap-1' : 'items-center justify-between'">
          <button class="rounded-lg px-2 py-1.5 text-xs text-brand-100 hover:bg-brand-700/60 hover:text-white" @click="logout">
            Sign out
          </button>
          <button
            class="hidden items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-brand-100 hover:bg-brand-700/60 hover:text-white md:flex"
            @click="toggleCollapsed"
          >
            <svg class="h-4 w-4 transition-transform" :class="collapsed ? 'rotate-180' : ''" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
            <span v-if="!collapsed">Collapse</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- Content -->
    <main class="transition-all duration-200" :class="collapsed ? 'md:pl-20' : 'md:pl-64'">
      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <slot />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { NAV } from '~/utils/nav'

const route = useRoute()
const { user, can, logout } = useAuth()

const collapsed = useState<boolean>('sidebar-collapsed', () => false)
const mobileOpen = ref(false)

onMounted(() => {
  const saved = localStorage.getItem('sidebar-collapsed')
  if (saved !== null) collapsed.value = saved === '1'
})
function toggleCollapsed() {
  collapsed.value = !collapsed.value
  localStorage.setItem('sidebar-collapsed', collapsed.value ? '1' : '0')
}

const visibleNav = computed(() => NAV.filter((n) => !n.permission || can(n.permission)))
const initials = computed(() => (user.value?.name ?? '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase())
</script>
