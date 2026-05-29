<template>
  <div>
    <PageHeader title="Roles" subtitle="Control page and API access per role">
      <template #actions>
        <button v-if="can('api:roles:write')" class="btn-primary" @click="openNew">New role</button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <div v-for="r in roles" :key="r.id" class="card">
        <div class="mb-2 flex items-start justify-between">
          <h2 class="card-title">{{ r.name }}</h2>
          <button v-if="can('api:roles:write')" class="text-sm text-brand-700 hover:underline" @click="openEdit(r)">Edit</button>
        </div>
        <p class="mb-3 text-sm text-slate-500">{{ r.description }}</p>
        <div class="mb-3 text-xs text-slate-400">{{ r.userCount }} user(s) · {{ r.permissions.length }} permission(s)</div>
        <div class="flex flex-wrap gap-1">
          <span v-for="p in r.permissions" :key="p" class="badge" :class="p.startsWith('page:') ? 'bg-brand-50 text-brand-700' : 'bg-indigo-50 text-indigo-700'">{{ p }}</span>
        </div>
      </div>
    </div>

    <!-- Editor modal -->
    <div v-if="editing" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" @click.self="editing = null">
      <div class="my-8 w-full max-w-lg">
        <div class="card">
          <h2 class="card-title mb-4">{{ editing.id ? 'Edit role' : 'New role' }}</h2>
          <div class="space-y-3">
            <div><label class="label">Name</label><input v-model="editing.name" class="input" /></div>
            <div><label class="label">Description</label><input v-model="editing.description" class="input" /></div>
            <div>
              <div class="label">Page access</div>
              <div class="grid grid-cols-2 gap-1">
                <label v-for="p in pagePerms" :key="p.key" class="flex items-center gap-2 text-sm">
                  <input type="checkbox" :value="p.key" v-model="editing.permissionKeys" /> {{ p.label }}
                </label>
              </div>
            </div>
            <div>
              <div class="label">API access</div>
              <div class="grid grid-cols-2 gap-1">
                <label v-for="p in apiPerms" :key="p.key" class="flex items-center gap-2 text-sm">
                  <input type="checkbox" :value="p.key" v-model="editing.permissionKeys" /> {{ p.label }}
                </label>
              </div>
            </div>
          </div>
          <div class="mt-4 flex justify-end gap-2">
            <button class="btn-secondary" @click="editing = null">Cancel</button>
            <button class="btn-primary" :disabled="saving" @click="save">{{ saving ? 'Saving…' : 'Save' }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { can } = useAuth()
const roles = ref<any[]>([])
const permissions = ref<any[]>([])
const editing = ref<any>(null)
const saving = ref(false)

const pagePerms = computed(() => permissions.value.filter((p) => p.type === 'PAGE'))
const apiPerms = computed(() => permissions.value.filter((p) => p.type === 'API'))

async function load() {
  roles.value = await $fetch('/api/roles')
  permissions.value = await $fetch('/api/permissions')
}
function openNew() { editing.value = { id: null, name: '', description: '', permissionKeys: [] } }
function openEdit(r: any) { editing.value = { id: r.id, name: r.name, description: r.description, permissionKeys: [...r.permissions] } }

async function save() {
  saving.value = true
  try {
    await $fetch('/api/roles', { method: 'POST', body: editing.value })
    editing.value = null
    await load()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
