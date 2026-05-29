<template>
  <span class="badge" :class="cls">{{ label }}</span>
</template>

<script setup lang="ts">
const props = defineProps<{ status: string }>()
const label = computed(() => props.status.charAt(0) + props.status.slice(1).toLowerCase())
const cls = computed(() => ({
  DRAFT: 'bg-slate-100 text-slate-600',
  PROPOSED: 'bg-blue-50 text-blue-700',
  SENT: 'bg-indigo-50 text-indigo-700',
  CONFIRMED: 'bg-emerald-50 text-emerald-700',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-50 text-red-700',
}[props.status] ?? 'bg-slate-100 text-slate-600'))
</script>
