<script setup lang="ts">
import type { DateValue } from '@internationalized/date'
import { subMonths, subWeeks } from 'date-fns'
import { useI18n } from 'vue-i18n'

const model = defineModel<DateRange | undefined>({ required: true })
const { t } = useI18n()
const { range } = useFormat()
const isWide = useMediaQuery('(min-width: 640px)')
const open = ref(false)

const presets = computed(() => [
  { from: subWeeks(new Date(), 1), label: t('dashboard.presets.week') },
  { from: subWeeks(new Date(), 6), label: t('dashboard.presets.sixWeeks') },
  { from: subMonths(new Date(), 12), label: t('dashboard.presets.year') },
  { from: undefined, label: t('dashboard.allTime') },
])
const calendarRange = computed({
  get: () => ({
    end: model.value?.to ? dateToCalendarDate(model.value.to) : undefined,
    start: model.value?.from ? dateToCalendarDate(model.value.from) : undefined,
  }),
  set: (value: { end?: DateValue; start?: DateValue } | null) => {
    if (!value?.start) return
    model.value = {
      from: calendarDateToDate(value.start),
      to: value.end ? calendarDateToDate(value.end) : undefined,
    }
  },
})

function choose(from: Date | undefined) {
  model.value = from ? { from, to: new Date() } : undefined
  open.value = false
}
</script>

<template>
  <UPopover v-model:open="open" :content="{ align: 'end' }">
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-calendar"
      :label="range(model)"
      :aria-label="`${$t('dashboard.range')}: ${range(model)}`"
    />
    <template #content>
      <div class="flex flex-col gap-2 p-2 sm:flex-row">
        <div class="flex flex-wrap gap-1 sm:flex-col">
          <UButton
            v-for="preset in presets"
            :key="preset.label"
            color="neutral"
            variant="ghost"
            size="sm"
            :label="preset.label"
            @click="choose(preset.from)"
          />
        </div>
        <UCalendar v-model="calendarRange" range :number-of-months="isWide ? 2 : 1" :week-starts-on="1" />
      </div>
    </template>
  </UPopover>
</template>
