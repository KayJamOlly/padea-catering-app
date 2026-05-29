<template>
  <span class="badge" :class="cls">{{ label }}</span>
</template>

<script setup lang="ts">
const props = defineProps<{ day: string }>()
const label = computed(() => props.day.charAt(0) + props.day.slice(1).toLowerCase())
const cls = computed(() => {
  const map: Record<string, string> = {
    MONDAY: 'bg-blue-50 text-blue-700',
    TUESDAY: 'bg-emerald-50 text-emerald-700',
    WEDNESDAY: 'bg-amber-50 text-amber-700',
    THURSDAY: 'bg-purple-50 text-purple-700',
    FRIDAY: 'bg-pink-50 text-pink-700',
    SATURDAY: 'bg-slate-100 text-slate-600',
    SUNDAY: 'bg-slate-100 text-slate-600',
  }
  return map[props.day] ?? 'bg-slate-100 text-slate-600'
})
</script>
