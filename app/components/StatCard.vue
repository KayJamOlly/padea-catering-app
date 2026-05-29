<template>
  <div class="card">
    <div class="text-sm font-medium text-slate-500">{{ label }}</div>
    <div class="mt-2 font-display text-3xl font-semibold text-brand-900">{{ value }}</div>
    <div v-if="hint" class="mt-1 text-xs text-slate-400">{{ hint }}</div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string; value: string | number; hint?: string }>()
</script>
