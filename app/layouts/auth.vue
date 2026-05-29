<template>
  <div class="flex min-h-screen items-center justify-center bg-brand-900 p-4">
    <div class="w-full max-w-md">
      <div class="mb-6 flex flex-col items-center gap-3">
        <AppLogo :size="56" />
        <h1 class="font-display text-2xl font-semibold text-brand-50">Padea Operations</h1>
      </div>
      <div class="card">
        <slot />
      </div>
    </div>
  </div>
</template>
