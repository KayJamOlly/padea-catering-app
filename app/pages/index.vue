<template>
  <div>
    <PageHeader title="Dashboard" subtitle="Catering operations at a glance" />

    <div v-if="data" class="space-y-6">
      <!-- Stat cards -->
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Meals / week" :value="data.counts.mealsPerWeek" hint="Eligible students" />
        <StatCard label="Students" :value="data.counts.totalStudents" :hint="`${data.counts.optOuts} opted out`" />
        <StatCard label="Sessions" :value="data.counts.sessions" />
        <StatCard label="Schools" :value="data.counts.schools" />
        <StatCard label="Caterers" :value="data.counts.caterers" />
        <StatCard label="Exclusions" :value="data.counts.exclusions" />
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <!-- Caterer quality -->
        <div class="card">
          <h2 class="card-title mb-4">Caterer quality</h2>
          <div class="space-y-3">
            <div v-for="c in data.quality" :key="c.id" class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="truncate font-medium text-slate-800">{{ c.name }}</div>
                <div class="truncate text-xs text-slate-400">{{ c.schools.join(', ') || 'No current schools' }}</div>
              </div>
              <div class="shrink-0 text-right">
                <RatingStars :value="c.avgRating" />
                <div class="text-xs text-slate-400">{{ c.feedbackCount }} reviews</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Dietary breakdown -->
        <div class="card">
          <h2 class="card-title mb-4">Dietary requirements</h2>
          <div class="space-y-2">
            <div v-for="d in data.dietary" :key="d.label" class="flex items-center gap-3">
              <div class="w-32 shrink-0 truncate text-sm text-slate-600">{{ d.label }}</div>
              <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div class="h-full rounded-full bg-brand-500" :style="{ width: barWidth(d.count) + '%' }" />
              </div>
              <div class="w-8 shrink-0 text-right text-sm font-medium text-slate-700">{{ d.count }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Weekly schedule -->
      <div class="card">
        <h2 class="card-title mb-4">Weekly sessions</h2>
        <div class="overflow-x-auto">
          <table class="table-base">
            <thead><tr><th>School</th><th>Day</th><th>Caterer</th><th>Dinner</th><th class="text-right">Students</th></tr></thead>
            <tbody>
              <tr v-for="s in data.sessions" :key="s.id">
                <td class="font-medium text-slate-800">{{ s.school }}</td>
                <td><DayBadge :day="s.day" /></td>
                <td>{{ s.caterer }}</td>
                <td>{{ s.dinnerTime }}</td>
                <td class="text-right">{{ s.students }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { data } = await useFetch('/api/dashboard')

const maxCount = computed(() => Math.max(1, ...(data.value?.dietary.map((d: any) => d.count) ?? [1])))
function barWidth(n: number) {
  return Math.round((n / maxCount.value) * 100)
}
</script>
