<template>
  <div>
    <PageHeader title="Students" subtitle="Enrolled roster across all sessions">
      <template #actions>
        <input v-model="q" type="search" placeholder="Search name…" class="input max-w-xs" />
        <button v-if="can('api:students:write')" class="btn-primary" @click="openNew">Add student</button>
      </template>
    </PageHeader>

    <div class="card">
      <div class="mb-3 text-sm text-slate-500">
        {{ filtered.length }} students · <span class="text-amber-600">{{ optOutCount }} opted out</span>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base">
          <thead>
            <tr>
              <th>Name</th>
              <th>School</th>
              <th>Day</th>
              <th>Year</th>
              <th>Dietary</th>
              <th>Parent contact</th>
              <th v-if="can('api:students:write')" class="w-28"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in filtered" :key="s.id" :class="s.optedOut ? 'bg-amber-50/50' : ''">
              <td class="font-medium text-slate-800">{{ s.name }}</td>
              <td>{{ s.school }}</td>
              <td><DayBadge :day="s.day" /></td>
              <td>{{ s.yearLevel }}</td>
              <td>
                <div class="flex flex-wrap gap-1">
                  <span v-if="s.optedOut" class="badge bg-amber-100 text-amber-800">Opted out</span>
                  <span v-for="d in s.dietary.filter((x: string) => x !== 'Opted out of catering')" :key="d" class="badge bg-brand-50 text-brand-700">{{ d }}</span>
                  <span v-if="!s.optedOut && !s.dietary.length" class="text-xs text-slate-400">—</span>
                </div>
              </td>
              <td>
                <div class="text-sm">{{ s.parentName || '—' }}</div>
                <div class="text-xs text-slate-400">{{ s.parentMobile }}</div>
              </td>
              <td v-if="can('api:students:write')">
                <div class="flex gap-2">
                  <button class="text-sm text-brand-700 hover:underline" @click="openEdit(s)">Edit</button>
                  <button class="text-sm text-red-600 hover:underline" @click="remove(s)">Delete</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filtered.length">
              <td :colspan="can('api:students:write') ? 7 : 6" class="py-8 text-center text-slate-400">No students found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Editor modal -->
    <div v-if="editing" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" @click.self="editing = null">
      <div class="my-8 w-full max-w-lg">
        <div class="card">
          <h2 class="card-title mb-4">{{ editing.id ? 'Edit student' : 'Add student' }}</h2>
          <div class="space-y-3">
            <div>
              <label class="label">Session</label>
              <select v-model="editing.sessionId" class="input" required>
                <option value="">Select…</option>
                <option v-for="s in lookups.sessions" :key="s.id" :value="s.id">{{ s.label }}</option>
              </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label">Name</label>
                <input v-model="editing.name" class="input" required />
              </div>
              <div>
                <label class="label">Year level</label>
                <input v-model.number="editing.yearLevel" type="number" min="1" max="12" class="input" required />
              </div>
            </div>
            <div>
              <label class="label">Subjects</label>
              <input v-model="editing.subjects" class="input" placeholder="Optional" />
            </div>
            <div>
              <label class="label">Raw dietary (from roster)</label>
              <input v-model="editing.rawDietary" class="input" placeholder="Optional free text" />
            </div>
            <div>
              <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input v-model="editing.optedOut" type="checkbox" @change="onOptOutChange" />
                Opted out of catering
              </label>
            </div>
            <div v-if="!editing.optedOut">
              <div class="label">Dietary requirements</div>
              <div class="grid grid-cols-2 gap-1">
                <label v-for="t in lookups.dietaryTags" :key="t.id" class="flex items-center gap-2 text-sm">
                  <input type="checkbox" :value="t.id" v-model="editing.tagIds" />
                  {{ t.label }}
                </label>
              </div>
            </div>
            <div class="border-t border-slate-200 pt-3">
              <div class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Contact</div>
              <div class="space-y-2">
                <input v-model="editing.studentEmail" type="email" class="input" placeholder="Student email" />
                <input v-model="editing.parentName" class="input" placeholder="Parent name" />
                <input v-model="editing.parentEmail" type="email" class="input" placeholder="Parent email" />
                <input v-model="editing.parentMobile" class="input" placeholder="Parent mobile" />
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
const students = ref<any[]>([])
const lookups = ref<{ sessions: any[]; dietaryTags: any[] }>({ sessions: [], dietaryTags: [] })
const editing = ref<any>(null)
const saving = ref(false)
const error = ref('')
const q = ref('')

const filtered = computed(() => {
  const term = q.value.trim().toLowerCase()
  return students.value.filter((s) => !term || s.name.toLowerCase().includes(term) || s.school.toLowerCase().includes(term))
})
const optOutCount = computed(() => filtered.value.filter((s) => s.optedOut).length)

function emptyStudent() {
  return {
    id: null as number | null,
    sessionId: '',
    name: '',
    yearLevel: 7,
    subjects: '',
    rawDietary: '',
    optedOut: false,
    tagIds: [] as number[],
    studentEmail: '',
    parentName: '',
    parentEmail: '',
    parentMobile: '',
  }
}

function onOptOutChange() {
  if (editing.value?.optedOut) editing.value.tagIds = []
}

async function load() {
  students.value = await $fetch('/api/students')
}

async function loadLookups() {
  if (!can('api:students:write')) return
  lookups.value = await $fetch('/api/students/lookups')
}

function openNew() {
  error.value = ''
  editing.value = emptyStudent()
}

function openEdit(s: any) {
  error.value = ''
  editing.value = {
    id: s.id,
    sessionId: s.sessionId,
    name: s.name,
    yearLevel: s.yearLevel,
    subjects: s.subjects ?? '',
    rawDietary: s.rawDietary ?? '',
    optedOut: s.optedOut,
    tagIds: s.optedOut ? [] : [...(s.tagIds ?? [])],
    studentEmail: s.studentEmail ?? '',
    parentName: s.parentName ?? '',
    parentEmail: s.parentEmail ?? '',
    parentMobile: s.parentMobile ?? '',
  }
}

function studentBody(item: typeof editing.value) {
  return {
    sessionId: Number(item.sessionId),
    name: item.name,
    yearLevel: item.yearLevel,
    subjects: item.subjects || null,
    rawDietary: item.rawDietary || null,
    optedOut: item.optedOut,
    tagIds: item.tagIds,
    studentEmail: item.studentEmail || null,
    parentName: item.parentName || null,
    parentEmail: item.parentEmail || null,
    parentMobile: item.parentMobile || null,
  }
}

async function save() {
  if (!editing.value) return
  saving.value = true
  error.value = ''
  try {
    const body = studentBody(editing.value)
    if (!body.sessionId) {
      error.value = 'Please select a session'
      return
    }
    if (editing.value.id) {
      await $fetch(`/api/students/${editing.value.id}`, { method: 'PUT', body })
    } else {
      await $fetch('/api/students', { method: 'POST', body })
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
  if (!confirm(`Delete student "${s.name}"?`)) return
  try {
    await $fetch(`/api/students/${s.id}`, { method: 'DELETE' })
    await load()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed to delete')
  }
}

onMounted(async () => {
  await Promise.all([load(), loadLookups()])
})
</script>
