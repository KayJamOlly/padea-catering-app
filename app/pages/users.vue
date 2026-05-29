<template>
  <div>
    <PageHeader title="Users" subtitle="Padea staff accounts and their roles" />

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div v-if="can('api:users:write')" class="card lg:col-span-1">
        <h2 class="card-title mb-4">Add user</h2>
        <form class="space-y-3" @submit.prevent="submit">
          <div><label class="label">Name</label><input v-model="form.name" class="input" required /></div>
          <div><label class="label">Email</label><input v-model="form.email" type="email" class="input" required /></div>
          <div><label class="label">Password</label><input v-model="form.password" type="password" class="input" required /></div>
          <div>
            <label class="label">Role</label>
            <select v-model="form.roleId" class="input">
              <option value="">No role</option>
              <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.name }}</option>
            </select>
          </div>
          <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
          <button class="btn-primary w-full" :disabled="saving">{{ saving ? 'Saving…' : 'Create user' }}</button>
        </form>
      </div>

      <div class="card lg:col-span-2">
        <h2 class="card-title mb-4">All users</h2>
        <div class="overflow-x-auto">
          <table class="table-base">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="u in users" :key="u.id">
                <td class="font-medium text-slate-800">{{ u.name }}</td>
                <td>{{ u.email }}</td>
                <td><span class="badge bg-brand-50 text-brand-700">{{ u.role || '—' }}</span></td>
                <td><span class="badge" :class="u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">{{ u.isActive ? 'Active' : 'Inactive' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { can } = useAuth()
const { data: roles } = await useFetch<any[]>('/api/roles', { default: () => [] })
const users = ref<any[]>([])
const saving = ref(false)
const error = ref('')
const form = reactive({ name: '', email: '', password: '', roleId: '' as any })

async function load() { users.value = await $fetch('/api/users') }

async function submit() {
  saving.value = true
  error.value = ''
  try {
    await $fetch('/api/users', { method: 'POST', body: { name: form.name, email: form.email, password: form.password, roleId: form.roleId ? Number(form.roleId) : undefined } })
    form.name = ''; form.email = ''; form.password = ''; form.roleId = ''
    await load()
  } catch (e: any) {
    error.value = e?.data?.statusMessage || 'Failed'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
