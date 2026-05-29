<template>
  <div>
    <PageHeader title="Feedback" subtitle="Meal ratings feed back into selection and caterer quality" />

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- Add feedback -->
      <div v-if="can('api:feedback:write')" class="card lg:col-span-1">
        <h2 class="card-title mb-4">Log feedback</h2>
        <form class="space-y-3" @submit.prevent="submit">
          <div>
            <label class="label">Caterer</label>
            <select v-model="form.catererId" class="input" @change="form.menuItemId = ''">
              <option value="">Select…</option>
              <option v-for="c in menus" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div>
            <label class="label">Meal</label>
            <select v-model="form.menuItemId" class="input" :disabled="!form.catererId">
              <option value="">Select…</option>
              <option v-for="m in itemsForCaterer" :key="m.id" :value="m.id">{{ m.name }}</option>
            </select>
          </div>
          <div>
            <label class="label">Rating</label>
            <select v-model.number="form.rating" class="input">
              <option v-for="r in 5" :key="r" :value="r">{{ r }} star{{ r > 1 ? 's' : '' }}</option>
            </select>
          </div>
          <div>
            <label class="label">Comment</label>
            <textarea v-model="form.comment" class="input" rows="2" placeholder="Optional"></textarea>
          </div>
          <div>
            <label class="label">Source</label>
            <select v-model="form.source" class="input">
              <option value="MANAGER">On-site manager</option>
              <option value="STUDENT">Student</option>
              <option value="COORDINATOR">Coordinator</option>
            </select>
          </div>
          <button class="btn-primary w-full" :disabled="saving || !form.menuItemId">{{ saving ? 'Saving…' : 'Add feedback' }}</button>
        </form>
      </div>

      <!-- List -->
      <div class="card lg:col-span-2">
        <h2 class="card-title mb-4">Recent feedback</h2>
        <div class="overflow-x-auto">
          <table class="table-base">
            <thead><tr><th>Meal</th><th>Caterer</th><th>Rating</th><th>Comment</th><th>Source</th></tr></thead>
            <tbody>
              <tr v-for="f in feedback" :key="f.id">
                <td class="font-medium text-slate-800">{{ f.menuItem || '—' }}</td>
                <td>{{ f.caterer || '—' }}</td>
                <td><RatingStars :value="f.rating" /></td>
                <td class="max-w-xs truncate">{{ f.comment || '—' }}</td>
                <td><span class="badge bg-slate-100 text-slate-600">{{ f.source }}</span></td>
              </tr>
              <tr v-if="!feedback.length"><td colspan="5" class="py-8 text-center text-slate-400">No feedback yet.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { can } = useAuth()
const { data: menus } = await useFetch<any[]>('/api/menus', { default: () => [] })
const feedback = ref<any[]>([])
const saving = ref(false)
const form = reactive({ catererId: '' as any, menuItemId: '' as any, rating: 5, comment: '', source: 'MANAGER' })

const itemsForCaterer = computed(() => menus.value?.find((c) => c.id === Number(form.catererId))?.items ?? [])

async function load() { feedback.value = await $fetch('/api/feedback') }

async function submit() {
  saving.value = true
  try {
    await $fetch('/api/feedback', { method: 'POST', body: { menuItemId: Number(form.menuItemId), rating: form.rating, comment: form.comment, source: form.source } })
    form.comment = ''
    await load()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
