<template>
  <div>
    <PageHeader title="Schools" subtitle="Partner schools used for sessions, students and caterer capability">
      <template #actions>
        <button v-if="can('api:schools:write')" class="btn-primary" @click="openNew">Add school</button>
      </template>
    </PageHeader>

    <div class="card">
      <div class="overflow-x-auto">
        <table class="table-base">
          <thead>
            <tr>
              <th>Name</th>
              <th>Code</th>
              <th>Region</th>
              <th>Building</th>
              <th>Room</th>
              <th class="text-right">Sessions</th>
              <th class="text-right">Caterers</th>
              <th v-if="can('api:schools:write')" class="w-28"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in schools" :key="s.id">
              <td class="font-medium text-slate-800">{{ s.name }}</td>
              <td><span class="badge bg-slate-100 text-slate-700">{{ s.shortCode }}</span></td>
              <td>{{ s.region }}</td>
              <td>{{ s.building || '—' }}</td>
              <td>
                {{ s.room || '—' }}
                <span v-if="!s.room" class="ml-1 text-xs text-amber-600" title="Room not in source data">(gap)</span>
              </td>
              <td class="text-right">{{ s.sessionCount }}</td>
              <td class="text-right">{{ s.catererCount }}</td>
              <td v-if="can('api:schools:write')">
                <div class="flex gap-2">
                  <button class="text-sm text-brand-700 hover:underline" @click="openEdit(s)">Edit</button>
                  <button class="text-sm text-red-600 hover:underline" @click="remove(s)">Delete</button>
                </div>
              </td>
            </tr>
            <tr v-if="!schools.length">
              <td :colspan="can('api:schools:write') ? 8 : 7" class="py-8 text-center text-slate-400">No schools yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Editor modal -->
    <div v-if="editing" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" @click.self="editing = null">
      <div class="my-8 w-full max-w-lg">
        <div class="card">
          <h2 class="card-title mb-4">{{ editing.id ? 'Edit school' : 'Add school' }}</h2>
          <div class="space-y-3">
            <div>
              <label class="label">Name</label>
              <input v-model="editing.name" class="input" required />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label">Short code</label>
                <input v-model="editing.shortCode" class="input uppercase" placeholder="e.g. MBBC" required />
              </div>
              <div>
                <label class="label">Region</label>
                <input v-model="editing.region" class="input" placeholder="e.g. Redlands" required />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label">Building</label>
                <input v-model="editing.building" class="input" placeholder="Optional" />
              </div>
              <div>
                <label class="label">Room</label>
                <input v-model="editing.room" class="input" placeholder="Optional" />
              </div>
            </div>
          </div>
          <p v-if="error" class="mt-3 text-sm text-red-600">{{ error }}</p>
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
const schools = ref<any[]>([])
const editing = ref<any>(null)
const saving = ref(false)
const error = ref('')

function emptySchool() {
  return {
    id: null as number | null,
    name: '',
    shortCode: '',
    region: '',
    building: '',
    room: '',
  }
}

function schoolBody(item: typeof editing.value) {
  return {
    name: item.name,
    shortCode: item.shortCode,
    region: item.region,
    building: item.building || null,
    room: item.room || null,
  }
}

async function load() {
  schools.value = await $fetch('/api/schools')
}

function openNew() {
  error.value = ''
  editing.value = emptySchool()
}

function openEdit(s: any) {
  error.value = ''
  editing.value = {
    id: s.id,
    name: s.name,
    shortCode: s.shortCode,
    region: s.region,
    building: s.building ?? '',
    room: s.room ?? '',
  }
}

async function save() {
  if (!editing.value) return
  saving.value = true
  error.value = ''
  try {
    const body = schoolBody(editing.value)
    if (editing.value.id) {
      await $fetch(`/api/schools/${editing.value.id}`, { method: 'PUT', body })
    } else {
      await $fetch('/api/schools', { method: 'POST', body })
    }
    editing.value = null
    await load()
  } catch (e: any) {
    error.value = e?.data?.statusMessage || 'Failed to save'
  } finally {
    saving.value = false
  }
}

async function remove(s: any) {
  if (!confirm(`Delete school "${s.name}"?`)) return
  try {
    await $fetch(`/api/schools/${s.id}`, { method: 'DELETE' })
    await load()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed to delete')
  }
}

onMounted(load)
</script>
