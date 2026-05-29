<template>
  <!-- Placeholder logo: cream disc with a maroon "P", echoing the brand mark. -->
  <div
    class="flex shrink-0 items-center justify-center rounded-full bg-brand-50 font-display font-bold text-brand-800 shadow-inner"
    :style="{ width: size + 'px', height: size + 'px', fontSize: size * 0.5 + 'px' }"
  >
    P
  </div>
</template>

<script setup lang="ts">
defineProps<{ size?: number }>()
</script>
