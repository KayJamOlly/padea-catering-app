<template>
  <div>
    <PageHeader title="Menus" subtitle="Menu items with normalised dietary attributes used for matching">
      <template #actions>
        <button v-if="can('api:menus:write')" class="btn-primary" @click="openNew">Add item</button>
      </template>
    </PageHeader>

    <div class="space-y-6">
      <div v-for="c in menus" :key="c.id" class="card">
        <h2 class="card-title mb-4">{{ c.name }}</h2>
        <div class="overflow-x-auto">
          <table class="table-base">
            <thead>
              <tr>
                <th>Item</th>
                <th>Dietary</th>
                <th>Contains</th>
                <th v-if="can('api:menus:write')" class="w-28"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in c.items" :key="m.id">
                <td class="font-medium text-slate-800">{{ m.name }}</td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    <span v-if="m.glutenFree" class="badge bg-emerald-50 text-emerald-700">GF</span>
                    <span v-if="m.dairyFree" class="badge bg-emerald-50 text-emerald-700">DF</span>
                    <span v-if="m.nutFree" class="badge bg-emerald-50 text-emerald-700">NF</span>
                    <span v-if="m.vegetarianOpt" class="badge bg-lime-50 text-lime-700">Veg option</span>
                    <span v-if="m.isVegetarian" class="badge bg-lime-100 text-lime-800">Vegetarian</span>
                    <span v-if="m.halal" class="badge bg-teal-50 text-teal-700">Halal</span>
                  </div>
                </td>
                <td>
                  <div class="flex flex-wrap gap-1">
                    <span v-if="m.containsPork" class="badge bg-red-50 text-red-700">Pork</span>
                    <span v-if="m.containsBeef" class="badge bg-red-50 text-red-700">Beef</span>
                    <span v-if="m.containsLamb" class="badge bg-red-50 text-red-700">Lamb</span>
                    <span v-if="m.containsFish" class="badge bg-blue-50 text-blue-700">Fish</span>
                    <span v-if="m.containsShellfish" class="badge bg-blue-50 text-blue-700">Shellfish</span>
                  </div>
                </td>
                <td v-if="can('api:menus:write')">
                  <div class="flex gap-2">
                    <button class="text-sm text-brand-700 hover:underline" @click="openEdit(c.id, m)">Edit</button>
                    <button class="text-sm text-red-600 hover:underline" @click="remove(m)">Delete</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!c.items.length">
                <td :colspan="can('api:menus:write') ? 4 : 3" class="py-6 text-center text-slate-400">No items yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Editor modal -->
    <div v-if="editing" class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" @click.self="editing = null">
      <div class="my-8 w-full max-w-lg">
        <div class="card">
          <h2 class="card-title mb-4">{{ editing.id ? 'Edit menu item' : 'Add menu item' }}</h2>
          <div class="space-y-3">
            <div v-if="!editing.id">
              <label class="label">Caterer</label>
              <select v-model="editing.catererId" class="input" required>
                <option value="">Select…</option>
                <option v-for="c in menus" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div>
              <label class="label">Name</label>
              <input v-model="editing.name" class="input" required />
            </div>
            <div>
              <div class="label">Dietary tags</div>
              <div class="grid grid-cols-2 gap-1">
                <label v-for="f in dietaryFields" :key="f.key" class="flex items-center gap-2 text-sm">
                  <input v-model="editing[f.key]" type="checkbox" /> {{ f.label }}
                </label>
              </div>
            </div>
            <div>
              <div class="label">Contains</div>
              <div class="grid grid-cols-2 gap-1">
                <label v-for="f in containsFields" :key="f.key" class="flex items-center gap-2 text-sm">
                  <input v-model="editing[f.key]" type="checkbox" /> {{ f.label }}
                </label>
              </div>
              <p class="mt-1 text-xs text-slate-400">Halal is derived automatically when pork is not checked.</p>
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
const menus = ref<any[]>([])
const editing = ref<any>(null)
const saving = ref(false)
const error = ref('')

const dietaryFields = [
  { key: 'glutenFree', label: 'Gluten free (GF)' },
  { key: 'dairyFree', label: 'Dairy free (DF)' },
  { key: 'nutFree', label: 'Nut free (NF)' },
  { key: 'vegetarianOpt', label: 'Vegetarian option (VO)' },
  { key: 'isVegetarian', label: 'Vegetarian' },
] as const

const containsFields = [
  { key: 'containsPork', label: 'Pork' },
  { key: 'containsBeef', label: 'Beef' },
  { key: 'containsLamb', label: 'Lamb' },
  { key: 'containsFish', label: 'Fish' },
  { key: 'containsShellfish', label: 'Shellfish' },
] as const

function emptyItem(catererId = '') {
  return {
    id: null as number | null,
    catererId,
    name: '',
    glutenFree: false,
    dairyFree: false,
    nutFree: false,
    vegetarianOpt: false,
    isVegetarian: false,
    containsPork: false,
    containsBeef: false,
    containsLamb: false,
    containsFish: false,
    containsShellfish: false,
  }
}

async function load() {
  menus.value = await $fetch('/api/menus')
}

function openNew() {
  error.value = ''
  editing.value = emptyItem()
}

function openEdit(catererId: number, m: any) {
  error.value = ''
  editing.value = {
    id: m.id,
    catererId,
    name: m.name,
    glutenFree: m.glutenFree,
    dairyFree: m.dairyFree,
    nutFree: m.nutFree,
    vegetarianOpt: m.vegetarianOpt,
    isVegetarian: m.isVegetarian,
    containsPork: m.containsPork,
    containsBeef: m.containsBeef,
    containsLamb: m.containsLamb,
    containsFish: m.containsFish,
    containsShellfish: m.containsShellfish,
  }
}

function itemBody(item: typeof editing.value) {
  return {
    catererId: Number(item.catererId),
    name: item.name,
    glutenFree: item.glutenFree,
    dairyFree: item.dairyFree,
    nutFree: item.nutFree,
    vegetarianOpt: item.vegetarianOpt,
    isVegetarian: item.isVegetarian,
    containsPork: item.containsPork,
    containsBeef: item.containsBeef,
    containsLamb: item.containsLamb,
    containsFish: item.containsFish,
    containsShellfish: item.containsShellfish,
  }
}

async function save() {
  if (!editing.value) return
  saving.value = true
  error.value = ''
  try {
    const body = itemBody(editing.value)
    if (editing.value.id) {
      await $fetch(`/api/menus/${editing.value.id}`, { method: 'PUT', body })
    } else {
      if (!body.catererId) {
        error.value = 'Please select a caterer'
        return
      }
      await $fetch('/api/menus', { method: 'POST', body })
    }
    editing.value = null
    await load()
  } catch (e: any) {
    error.value = e?.data?.statusMessage || 'Failed to save'
  } finally {
    saving.value = false
  }
}

async function remove(m: any) {
  if (!confirm(`Delete "${m.name}"?`)) return
  try {
    await $fetch(`/api/menus/${m.id}`, { method: 'DELETE' })
    await load()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed to delete')
  }
}

onMounted(load)
</script>
