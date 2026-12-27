<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { VisitGroup } from '~/utils/dashboard-charts'

const GROUPS: VisitGroup[] = ['week', 'month', 'year']

const { user } = defineProps<{ user: User }>()
const { t } = useI18n()
const { locale, percent } = useFormat()
const group = ref<VisitGroup>('week')
const items = computed(() => GROUPS.map((value) => ({ label: t(`charts.${value}`), value })))
const chart = computed(() => getVisitsChart(user, group.value, locale.value))
</script>

<template>
  <section class="panel space-y-4">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="text-highlighted font-semibold">{{ $t('charts.visits') }}</h2>
        <p class="text-muted text-sm">{{ $t('charts.visitsHint') }}</p>
      </div>
      <UTabs
        v-model="group"
        :items="items"
        :content="false"
        size="sm"
        color="neutral"
        :aria-label="$t('charts.visitsBy')"
      />
    </div>
    <ChartBar
      :data="chart.data"
      color="var(--chart-1)"
      :series-label="$t('charts.visits')"
      :label-threshold="chart.average / 3"
      :aspect="3"
      :title="$t('charts.visits')"
    />
    <p v-if="chart.trend !== null" class="text-muted flex items-center gap-1.5 text-sm">
      <UIcon
        :name="chart.trend >= 0 ? 'i-lucide-trending-up' : 'i-lucide-trending-down'"
        class="size-4"
        aria-hidden="true"
      />
      {{
        $t('charts.visitTrend', { percent: percent(chart.trend, { signDisplay: 'exceptZero' }), period: chart.period })
      }}
    </p>
  </section>
</template>
