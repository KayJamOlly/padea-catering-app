<template>
  <div>
    <PageHeader title="Orders" subtitle="Generate, review and send weekly catering orders">
      <template #actions>
        <div class="flex flex-wrap items-end gap-2">
          <div>
            <label class="label">Week of (Mon)</label>
            <input v-model="weekOf" type="date" class="input" />
          </div>
          <button v-if="can('api:orders:write')" class="btn-primary" :disabled="generating" @click="generate">
            {{ generating ? 'Generating…' : 'Generate orders' }}
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Generation result -->
    <div v-if="result" class="card mb-6">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 class="card-title">Generated for week of {{ result.weekOf }}</h2>
        <div class="flex gap-4 text-sm text-slate-500">
          <span><strong class="text-slate-800">{{ result.totalMeals }}</strong> meals</span>
          <span><strong class="text-slate-800">{{ result.sessionCount }}</strong> sessions</span>
          <span :class="result.totalUnmatched ? 'text-amber-600' : ''"><strong>{{ result.totalUnmatched }}</strong> need special meals</span>
        </div>
      </div>

      <!-- MOQ per caterer (week-level) -->
      <div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="m in result.catererMoq" :key="m.catererId" class="rounded-lg border p-3" :class="m.met ? 'border-emerald-200 bg-emerald-50' : 'border-amber-300 bg-amber-50'">
          <div class="font-medium text-slate-800">{{ m.caterer }}</div>
          <div class="text-sm text-slate-600">{{ m.totalMeals }} meals · {{ m.distinctItems }} items</div>
          <div class="mt-1 text-xs" :class="m.met ? 'text-emerald-700' : 'text-amber-700'">
            {{ m.met ? 'Meets' : 'Below' }} minimum ({{ m.requiredMin ?? '—' }})
          </div>
        </div>
      </div>
    </div>

    <!-- Orders table -->
    <div class="card">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="card-title">Orders</h2>
        <select v-model="filterWeek" class="input max-w-xs" @change="loadOrders">
          <option value="">All weeks</option>
          <option v-for="w in weeks" :key="w" :value="w">{{ w }}</option>
        </select>
      </div>
      <div class="overflow-x-auto">
        <table class="table-base">
          <thead><tr><th>School</th><th>Day</th><th>Caterer</th><th>Status</th><th class="text-right">Meals</th><th class="text-right">Total</th><th></th></tr></thead>
          <tbody>
            <tr v-for="o in orders" :key="o.id">
              <td class="font-medium text-slate-800">{{ o.school }}</td>
              <td><DayBadge :day="o.day" /></td>
              <td>{{ o.caterer }}</td>
              <td><OrderStatusBadge :status="o.status" /></td>
              <td class="text-right">{{ o.totalMeals }}</td>
              <td class="text-right">${{ o.total.toFixed(2) }}</td>
              <td class="text-right"><button class="text-sm font-medium text-brand-700 hover:underline" @click="openOrder(o.id)">View</button></td>
            </tr>
            <tr v-if="!orders.length"><td colspan="7" class="py-8 text-center text-slate-400">No orders yet — generate a week above.</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Order detail modal -->
    <div v-if="detail" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" @click.self="detail = null">
      <div class="my-8 w-full max-w-2xl">
        <div class="card">
          <div class="mb-4 flex items-start justify-between">
            <div>
              <h2 class="card-title">{{ detail.school }} · {{ detail.day }}</h2>
              <p class="text-sm text-slate-500">{{ detail.caterer }} · deliver {{ detail.deliveryDate }} · dinner {{ detail.dinnerTime }}</p>
            </div>
            <button class="text-slate-400 hover:text-slate-600" @click="detail = null">✕</button>
          </div>

          <div class="mb-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div><div class="text-slate-400">Status</div><OrderStatusBadge :status="detail.status" /></div>
            <div><div class="text-slate-400">Meals</div><div class="font-medium">{{ detail.totalMeals }}</div></div>
            <div><div class="text-slate-400">Manager</div><div class="font-medium">{{ detail.manager?.name ?? '—' }}</div></div>
            <div><div class="text-slate-400">Total (inc GST)</div><div class="font-medium">${{ detail.total.toFixed(2) }}</div></div>
          </div>

          <table class="table-base mb-4">
            <thead><tr><th>Meal</th><th class="text-right">Qty</th><th class="text-right">Unit</th></tr></thead>
            <tbody>
              <tr v-for="(l, i) in detail.lines" :key="i"><td>{{ l.name }}</td><td class="text-right">{{ l.quantity }}</td><td class="text-right">${{ l.unitPrice.toFixed(2) }}</td></tr>
              <tr v-if="!detail.lines.length"><td colspan="3" class="py-4 text-center text-slate-400">{{ detail.notes || 'No meals (cancelled).' }}</td></tr>
            </tbody>
          </table>

          <!-- Email draft -->
          <div class="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div class="mb-2 text-sm font-semibold text-slate-700">Order email (draft)</div>
            <div class="space-y-1 text-xs text-slate-600">
              <div><span class="font-medium">To:</span> {{ detail.email.to.join(', ') }}</div>
              <div><span class="font-medium">Cc:</span> {{ detail.email.cc.join(', ') || '—' }}</div>
              <div><span class="font-medium">Subject:</span> {{ detail.email.subject }}</div>
            </div>
            <pre class="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded bg-white p-3 text-xs text-slate-700">{{ detail.email.body }}</pre>
          </div>

          <div class="mt-4 flex justify-end gap-2">
            <button class="btn-secondary" @click="detail = null">Close</button>
            <button v-if="can('api:orders:write') && detail.status !== 'CANCELLED'" class="btn-primary" :disabled="sending" @click="send(detail.id)">
              {{ detail.status === 'SENT' ? 'Re-send' : 'Mark as sent' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { can } = useAuth()

function nextMonday(): string {
  const d = new Date()
  const day = d.getUTCDay()
  const diff = ((8 - day) % 7) || 7
  d.setUTCDate(d.getUTCDate() + diff)
  return d.toISOString().slice(0, 10)
}

const weekOf = ref(nextMonday())
const filterWeek = ref('')
const generating = ref(false)
const sending = ref(false)
const result = ref<any>(null)
const orders = ref<any[]>([])
const weeks = ref<string[]>([])
const detail = ref<any>(null)

async function loadOrders() {
  const res = await $fetch<any>('/api/orders', { query: filterWeek.value ? { weekOf: filterWeek.value } : {} })
  orders.value = res.orders
  weeks.value = res.weeks
}

async function generate() {
  generating.value = true
  try {
    result.value = await $fetch('/api/orders/generate', { method: 'POST', body: { weekOf: weekOf.value } })
    filterWeek.value = weekOf.value
    await loadOrders()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Generation failed')
  } finally {
    generating.value = false
  }
}

async function openOrder(id: number) {
  detail.value = await $fetch(`/api/orders/${id}`)
}

async function send(id: number) {
  sending.value = true
  try {
    await $fetch(`/api/orders/${id}/send`, { method: 'POST' })
    await openOrder(id)
    await loadOrders()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Send failed')
  } finally {
    sending.value = false
  }
}

onMounted(loadOrders)
</script>
