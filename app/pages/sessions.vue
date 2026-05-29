<template>
  <div>
    <PageHeader title="Sessions" subtitle="Recurring weekly tutoring sessions (scheduled by day of week)">
      <template #actions>
        <button v-if="can('api:sessions:write')" class="btn-primary" @click="openNew">Add session</button>
      </template>
    </PageHeader>

    <div class="card">
      <div class="overflow-x-auto">
        <table class="table-base">
          <thead>
            <tr>
              <th>School</th>
              <th>Day</th>
              <th>Caterer</th>
              <th>Manager</th>
              <th>Times</th>
              <th>Dinner</th>
              <th>Location</th>
              <th class="text-right">Students</th>
              <th>Year levels</th>
              <th v-if="can('api:sessions:write')" class="w-28"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in sessions" :key="s.id">
              <td>
                <div class="font-medium text-slate-800">{{ s.school }}</div>
                <div class="text-xs text-slate-400">{{ s.region }}</div>
              </td>
              <td><DayBadge :day="s.day" /></td>
              <td>{{ s.caterer }}</td>
              <td>
                <template v-if="s.manager">
                  <div>{{ s.manager.name }}</div>
                  <div class="text-xs text-slate-400">{{ s.manager.mobile }}</div>
                </template>
                <span v-else class="text-slate-400">—</span>
              </td>
              <td class="whitespace-nowrap text-sm">{{ s.startTime }} – {{ s.endTime }}</td>
              <td>{{ s.dinnerTime }}</td>
              <td>
                <span>{{ s.building || '—' }}</span>
                <span v-if="s.room" class="text-slate-600"> · {{ s.room }}</span>
                <span v-else-if="!s.room && s.building" class="ml-1 text-xs text-amber-600" title="Room not in source data">(no room)</span>
              </td>
              <td class="text-right">{{ s.studentCount }}</td>
              <td>
                <span class="text-sm">{{ s.yearLevels }}</span>
                <div v-if="s.exclusions.length" class="mt-1">
                  <span v-for="(e, i) in s.exclusions" :key="i" class="badge bg-red-50 text-red-700" :title="e.reason">
                    {{ e.allYearLevels ? 'Cancelled' : `No Yr ${e.yearLevels}` }}
                  </span>
                </div>
              </td>
              <td v-if="can('api:sessions:write')">
                <div class="flex gap-2">
                  <button class="text-sm text-brand-700 hover:underline" @click="openEdit(s)">Edit</button>
                  <button class="text-sm text-red-600 hover:underline" @click="remove(s)">Delete</button>
                </div>
              </td>
            </tr>
            <tr v-if="!sessions.length">
              <td :colspan="can('api:sessions:write') ? 10 : 9" class="py-8 text-center text-slate-400">No sessions yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Editor modal -->
    <div v-if="editing" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" @click.self="editing = null">
      <div class="my-8 w-full max-w-lg">
        <div class="card">
          <h2 class="card-title mb-4">{{ editing.id ? 'Edit session' : 'Add session' }}</h2>
          <div class="space-y-3">
            <div>
              <label class="label">School</label>
              <select v-model="editing.schoolId" class="input" required>
                <option value="">Select…</option>
                <option v-for="sc in lookups.schools" :key="sc.id" :value="sc.id">{{ sc.name }}</option>
              </select>
            </div>
            <div>
              <label class="label">Day of week</label>
              <select v-model="editing.dayOfWeek" class="input" required>
                <option value="">Select…</option>
                <option v-for="d in lookups.days" :key="d" :value="d">{{ dayLabel(d) }}</option>
              </select>
            </div>
            <div>
              <label class="label">Caterer</label>
              <select v-model="editing.catererId" class="input" required>
                <option value="">Select…</option>
                <option v-for="c in lookups.caterers" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div>
              <label class="label">Default manager</label>
              <select v-model="editing.defaultManagerId" class="input">
                <option value="">None</option>
                <option v-for="m in lookups.managers" :key="m.id" :value="m.id">{{ m.name }} ({{ m.mobile }})</option>
              </select>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="label">Start</label>
                <input v-model="editing.startTime" class="input" placeholder="4:00pm" required />
              </div>
              <div>
                <label class="label">End</label>
                <input v-model="editing.endTime" class="input" placeholder="6:00pm" required />
              </div>
              <div>
                <label class="label">Dinner</label>
                <input v-model="editing.dinnerTime" class="input" placeholder="5:00pm" required />
              </div>
            </div>
            <div>
              <label class="label">Year levels</label>
              <input v-model="editing.yearLevels" class="input" placeholder="12, 11, 10, 9" required />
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
            <div>
              <label class="label">Example date</label>
              <input v-model="editing.exampleDate" type="date" class="input" />
              <p class="mt-1 text-xs text-slate-400">Sample occurrence date used to link exclusions and absences.</p>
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
const sessions = ref<any[]>([])
const lookups = ref<{ schools: any[]; caterers: any[]; managers: any[]; days: string[] }>({
  schools: [], caterers: [], managers: [], days: [],
})
const editing = ref<any>(null)
const saving = ref(false)
const error = ref('')

function dayLabel(d: string) {
  return d.charAt(0) + d.slice(1).toLowerCase()
}

function emptySession() {
  return {
    id: null as number | null,
    schoolId: '',
    catererId: '',
    dayOfWeek: '',
    defaultManagerId: '',
    startTime: '',
    endTime: '',
    dinnerTime: '',
    yearLevels: '',
    building: '',
    room: '',
    exampleDate: '',
  }
}

function sessionBody(item: typeof editing.value) {
  return {
    schoolId: Number(item.schoolId),
    catererId: Number(item.catererId),
    dayOfWeek: item.dayOfWeek,
    defaultManagerId: item.defaultManagerId ? Number(item.defaultManagerId) : null,
    startTime: item.startTime,
    endTime: item.endTime,
    dinnerTime: item.dinnerTime,
    yearLevels: item.yearLevels,
    building: item.building || null,
    room: item.room || null,
    exampleDate: item.exampleDate || null,
  }
}

async function load() {
  sessions.value = await $fetch('/api/sessions')
}

async function loadLookups() {
  if (!can('api:sessions:write')) return
  lookups.value = await $fetch('/api/sessions/lookups')
}

function openNew() {
  error.value = ''
  editing.value = emptySession()
}

function openEdit(s: any) {
  error.value = ''
  editing.value = {
    id: s.id,
    schoolId: s.schoolId,
    catererId: s.catererId,
    dayOfWeek: s.day,
    defaultManagerId: s.defaultManagerId ?? '',
    startTime: s.startTime,
    endTime: s.endTime,
    dinnerTime: s.dinnerTime,
    yearLevels: s.yearLevels,
    building: s.building ?? '',
    room: s.room ?? '',
    exampleDate: s.exampleDate ?? '',
  }
}

async function save() {
  if (!editing.value) return
  saving.value = true
  error.value = ''
  try {
    const body = sessionBody(editing.value)
    if (!body.schoolId || !body.catererId || !body.dayOfWeek) {
      error.value = 'School, day and caterer are required'
      return
    }
    if (editing.value.id) {
      await $fetch(`/api/sessions/${editing.value.id}`, { method: 'PUT', body })
    } else {
      await $fetch('/api/sessions', { method: 'POST', body })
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
  if (!confirm(`Delete session at ${s.school} on ${dayLabel(s.day)}?`)) return
  try {
    await $fetch(`/api/sessions/${s.id}`, { method: 'DELETE' })
    await load()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed to delete')
  }
}

onMounted(async () => {
  await Promise.all([load(), loadLookups()])
})
</script>
