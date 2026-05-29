<template>
  <div>
    <PageHeader title="Caterers" subtitle="Pricing (normalised inc-GST), minimums, contacts and capability">
      <template #actions>
        <button v-if="can('api:caterers:write')" class="btn-primary" @click="openNew">Add caterer</button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div v-for="c in caterers" :key="c.id" class="card">
        <div class="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 class="card-title">{{ c.name }}</h2>
            <div class="text-sm text-slate-400">{{ c.region }}</div>
          </div>
          <div class="flex items-center gap-2">
            <RatingStars :value="c.avgRating" />
            <div v-if="can('api:caterers:write')" class="flex gap-2 text-sm">
              <button class="text-brand-700 hover:underline" @click="openEdit(c)">Edit</button>
              <button class="text-red-600 hover:underline" @click="remove(c)">Delete</button>
            </div>
          </div>
        </div>

        <div class="mb-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div>
            <div class="text-slate-400">Per meal (inc GST)</div>
            <div class="font-medium text-slate-800">${{ c.unitCostIncGst.toFixed(2) }}</div>
            <div class="text-xs text-slate-400">${{ c.pricePerMeal.toFixed(2) }} {{ c.gstInclusive ? 'inc' : 'ex' }} GST</div>
          </div>
          <div>
            <div class="text-slate-400">Delivery</div>
            <div class="font-medium text-slate-800">{{ c.deliveryFee ? `$${c.deliveryFee.toFixed(2)}` : 'Free' }}</div>
            <div class="text-xs text-slate-400">{{ deliveryLabel(c.deliveryModel) }}</div>
          </div>
          <div>
            <div class="text-slate-400">Min order (per week)</div>
            <div class="text-xs text-slate-600">
              <span v-for="m in c.moqs" :key="m.itemCount" class="mr-2">{{ m.itemCount }}→{{ m.minQuantity }}</span>
              <span v-if="!c.moqs.length" class="text-slate-400">—</span>
            </div>
          </div>
        </div>

        <div class="mb-3">
          <div class="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Contacts</div>
          <div class="space-y-1">
            <div v-for="(ct, i) in c.contacts" :key="i" class="flex flex-wrap items-center gap-2 text-sm">
              <span class="font-medium text-slate-700">{{ ct.name }}</span>
              <span class="text-slate-500">{{ ct.email }}</span>
              <span v-if="ct.isPrimary" class="badge bg-brand-50 text-brand-700">order contact</span>
              <span v-if="ct.role === 'CHEF'" class="badge" :class="ct.wantsCc ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'">
                chef · {{ ct.wantsCc ? 'CC' : 'no CC' }}
              </span>
            </div>
            <div v-if="!c.contacts.length" class="text-sm text-slate-400">—</div>
          </div>
        </div>

        <div class="flex flex-wrap gap-4 text-sm">
          <div>
            <div class="text-xs font-semibold uppercase tracking-wide text-slate-400">Serves</div>
            <div class="text-slate-700">{{ c.serves.join(', ') || '—' }}</div>
          </div>
          <div>
            <div class="text-xs font-semibold uppercase tracking-wide text-slate-400">Can also serve</div>
            <div class="text-slate-500">{{ c.ableToServe.filter((s: string) => !c.serves.includes(s)).join(', ') || '—' }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Editor modal -->
    <div v-if="editing" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" @click.self="editing = null">
      <div class="my-8 w-full max-w-2xl">
        <div class="card">
          <h2 class="card-title mb-4">{{ editing.id ? 'Edit caterer' : 'Add caterer' }}</h2>
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label">Name</label>
                <input v-model="editing.name" class="input" required />
              </div>
              <div>
                <label class="label">Region</label>
                <input v-model="editing.region" class="input" required />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label class="label">Price per meal</label>
                <input v-model.number="editing.pricePerMeal" type="number" step="0.01" min="0" class="input" required />
              </div>
              <div>
                <label class="label">GST</label>
                <select v-model="editing.gstInclusive" class="input">
                  <option :value="false">Ex GST</option>
                  <option :value="true">Inc GST</option>
                </select>
              </div>
              <div>
                <label class="label">Delivery model</label>
                <select v-model="editing.deliveryModel" class="input">
                  <option v-for="m in lookups.deliveryModels" :key="m" :value="m">{{ deliveryLabel(m) }}</option>
                </select>
              </div>
              <div>
                <label class="label">Delivery fee</label>
                <input v-model.number="editing.deliveryFee" type="number" step="0.01" min="0" class="input" />
              </div>
            </div>

            <div>
              <div class="mb-2 flex items-center justify-between">
                <span class="label mb-0">MOQ tiers</span>
                <button type="button" class="text-sm text-brand-700 hover:underline" @click="addMoq">Add tier</button>
              </div>
              <div class="space-y-2">
                <div v-for="(m, i) in editing.moqs" :key="i" class="flex items-center gap-2">
                  <input v-model.number="m.itemCount" type="number" min="1" class="input w-24" placeholder="Items" />
                  <span class="text-slate-400">→</span>
                  <input v-model.number="m.minQuantity" type="number" min="1" class="input w-24" placeholder="Min meals" />
                  <button type="button" class="text-sm text-red-600 hover:underline" @click="editing.moqs.splice(i, 1)">Remove</button>
                </div>
              </div>
            </div>

            <div>
              <div class="mb-2 flex items-center justify-between">
                <span class="label mb-0">Contacts</span>
                <button type="button" class="text-sm text-brand-700 hover:underline" @click="addContact">Add contact</button>
              </div>
              <div class="space-y-3">
                <div v-for="(ct, i) in editing.contacts" :key="i" class="rounded-lg border border-slate-200 p-3">
                  <div class="mb-2 grid grid-cols-2 gap-2">
                    <input v-model="ct.name" class="input" placeholder="Name" />
                    <input v-model="ct.email" type="email" class="input" placeholder="Email" />
                  </div>
                  <div class="flex flex-wrap items-center gap-3 text-sm">
                    <select v-model="ct.role" class="input w-auto">
                      <option value="ORDER_CONTACT">Order contact</option>
                      <option value="CHEF">Chef</option>
                    </select>
                    <label class="flex items-center gap-1"><input v-model="ct.isPrimary" type="checkbox" /> Primary</label>
                    <label v-if="ct.role === 'CHEF'" class="flex items-center gap-1"><input v-model="ct.wantsCc" type="checkbox" /> CC on orders</label>
                    <button type="button" class="text-red-600 hover:underline" @click="editing.contacts.splice(i, 1)">Remove</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div class="label">Currently serves</div>
                <div class="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                  <label v-for="sc in lookups.schools" :key="'s-' + sc.id" class="flex items-center gap-2 text-sm">
                    <input type="checkbox" :value="sc.id" v-model="editing.servesSchoolIds" />
                    {{ sc.name }}
                  </label>
                </div>
              </div>
              <div>
                <div class="label">Able to serve</div>
                <div class="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                  <label v-for="sc in lookups.schools" :key="'a-' + sc.id" class="flex items-center gap-2 text-sm">
                    <input type="checkbox" :value="sc.id" v-model="editing.ableSchoolIds" />
                    {{ sc.name }}
                  </label>
                </div>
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
const caterers = ref<any[]>([])
const lookups = ref<{ schools: any[]; deliveryModels: string[] }>({ schools: [], deliveryModels: [] })
const editing = ref<any>(null)
const saving = ref(false)
const error = ref('')

function deliveryLabel(m: string) {
  return { NONE: 'No charge', PER_SCHOOL_PER_TRIP: 'per school / trip', FLAT_PER_TRIP: 'flat / trip' }[m] ?? m
}

function emptyCaterer() {
  return {
    id: null as number | null,
    name: '',
    region: '',
    pricePerMeal: 0,
    gstInclusive: false,
    deliveryModel: 'NONE',
    deliveryFee: 0,
    moqs: [] as { itemCount: number; minQuantity: number }[],
    contacts: [] as { name: string; email: string; role: string; isPrimary: boolean; wantsCc: boolean }[],
    servesSchoolIds: [] as number[],
    ableSchoolIds: [] as number[],
  }
}

function addMoq() {
  editing.value.moqs.push({ itemCount: 4, minQuantity: 10 })
}

function addContact() {
  editing.value.contacts.push({ name: '', email: '', role: 'ORDER_CONTACT', isPrimary: false, wantsCc: false })
}

async function load() {
  caterers.value = await $fetch('/api/caterers')
}

async function loadLookups() {
  if (!can('api:caterers:write')) return
  lookups.value = await $fetch('/api/caterers/lookups')
}

function openNew() {
  error.value = ''
  editing.value = emptyCaterer()
}

function openEdit(c: any) {
  error.value = ''
  editing.value = {
    id: c.id,
    name: c.name,
    region: c.region,
    pricePerMeal: c.pricePerMeal,
    gstInclusive: c.gstInclusive,
    deliveryModel: c.deliveryModel,
    deliveryFee: c.deliveryFee,
    moqs: c.moqs.map((m: any) => ({ ...m })),
    contacts: c.contacts.map((ct: any) => ({ ...ct })),
    servesSchoolIds: [...c.servesSchoolIds],
    ableSchoolIds: [...c.ableSchoolIds],
  }
}

function catererBody(item: typeof editing.value) {
  return {
    name: item.name,
    region: item.region,
    pricePerMeal: item.pricePerMeal,
    gstInclusive: item.gstInclusive,
    deliveryModel: item.deliveryModel,
    deliveryFee: item.deliveryFee,
    moqs: item.moqs,
    contacts: item.contacts,
    servesSchoolIds: item.servesSchoolIds,
    ableSchoolIds: item.ableSchoolIds,
  }
}

async function save() {
  if (!editing.value) return
  saving.value = true
  error.value = ''
  try {
    const body = catererBody(editing.value)
    if (editing.value.id) {
      await $fetch(`/api/caterers/${editing.value.id}`, { method: 'PUT', body })
    } else {
      await $fetch('/api/caterers', { method: 'POST', body })
    }
    editing.value = null
    await load()
  } catch (e: any) {
    error.value = e?.data?.statusMessage || 'Failed to save'
  } finally {
    saving.value = false
  }
}

async function remove(c: any) {
  if (!confirm(`Delete caterer "${c.name}"?`)) return
  try {
    await $fetch(`/api/caterers/${c.id}`, { method: 'DELETE' })
    await load()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed to delete')
  }
}

onMounted(async () => {
  await Promise.all([load(), loadLookups()])
})
</script>
