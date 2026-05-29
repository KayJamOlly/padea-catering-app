<template>
  <div>
    <h2 class="card-title mb-1">Sign in</h2>
    <p class="mb-5 text-sm text-slate-500">Use your Padea Operations account.</p>

    <form class="space-y-4" @submit.prevent="onSubmit">
      <div>
        <label class="label" for="email">Email</label>
        <input id="email" v-model="email" type="email" class="input" autocomplete="username" required />
      </div>
      <div>
        <label class="label" for="password">Password</label>
        <input id="password" v-model="password" type="password" class="input" autocomplete="current-password" required />
      </div>
      <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
      <button type="submit" class="btn-primary w-full" :disabled="loading">
        {{ loading ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>

    <div class="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
      <p class="font-medium text-slate-600">Demo accounts (password <code>padea1234</code>):</p>
      <ul class="mt-1 space-y-0.5">
        <li>admin@padea.com.au — full access</li>
        <li>coordinator@padea.com.au — runs ordering</li>
        <li>viewer@padea.com.au — read only</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const { login } = useAuth()
const email = ref('admin@padea.com.au')
const password = ref('padea1234')
const loading = ref(false)
const error = ref('')

async function onSubmit() {
  loading.value = true
  error.value = ''
  try {
    await login(email.value, password.value)
    await navigateTo('/')
  } catch (e: any) {
    error.value = e?.data?.statusMessage || 'Sign in failed'
  } finally {
    loading.value = false
  }
}
</script>
