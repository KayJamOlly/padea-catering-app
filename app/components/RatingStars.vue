<template>
  <div class="inline-flex items-center gap-1">
    <template v-if="value != null">
      <div class="flex">
        <svg v-for="i in 5" :key="i" class="h-4 w-4" :class="i <= Math.round(value) ? 'text-amber-400' : 'text-slate-200'" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 00.95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.446a1 1 0 00-.364 1.118l1.287 3.957c.3.922-.755 1.688-1.54 1.118l-3.366-2.446a1 1 0 00-1.176 0l-3.366 2.446c-.784.57-1.838-.196-1.539-1.118l1.286-3.957a1 1 0 00-.363-1.118L2.98 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 00.95-.69l1.286-3.957z" />
        </svg>
      </div>
      <span class="text-xs font-medium text-slate-500">{{ value.toFixed(1) }}</span>
    </template>
    <span v-else class="text-xs text-slate-400">No data</span>
  </div>
</template>

<script setup lang="ts">
defineProps<{ value: number | null }>()
</script>
