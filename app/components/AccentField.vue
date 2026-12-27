<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { FieldPoint } from '~/utils/color'
import { hexToPoint, pointToHex } from '~/utils/color'

const COLUMNS = 24
const ROWS = 7
const HUE_STEP = 5
const HUE_JUMP = 30
const INTENSITY_STEP = 0.05
const INTENSITY_JUMP = 0.25
const AWAY = -100

const model = defineModel<string>({ required: true })
const emit = defineEmits<{ preview: [value: string | null] }>()
const { t } = useI18n()

const field = useTemplateRef('field')
const handle = useTemplateRef('handle')
const draft = ref<FieldPoint | null>(null)
const dragging = ref(false)

const dots = Array.from({ length: COLUMNS * ROWS }, (_, index) => {
  const x = index % COLUMNS
  const y = Math.floor(index / COLUMNS)
  return { color: pointToHex({ hue: ((x + 0.5) / COLUMNS) * 360, intensity: 1 - y / (ROWS - 1) }), x, y }
})

const point = computed(() => draft.value ?? hexToPoint(model.value) ?? { hue: 0, intensity: 1 })
const color = computed(() => (draft.value ? pointToHex(draft.value) : model.value))
const position = computed(() => ({
  '--hx': point.value.hue / 360,
  '--hy': (0.5 + (1 - point.value.intensity) * (ROWS - 1)) / ROWS,
}))
const valueText = computed(() =>
  t('settings.accentValue', {
    hue: Math.round(point.value.hue),
    intensity: Math.round(point.value.intensity * 100),
  }),
)

const commitSoon = useDebounceFn(commit, 400)

function pointAt(event: PointerEvent): FieldPoint {
  const rect = field.value!.getBoundingClientRect()
  const x = clamp((event.clientX - rect.left) / rect.width, 0, 0.9999)
  const y = (event.clientY - rect.top) / rect.height
  return { hue: x * 360, intensity: 1 - clamp((y * ROWS - 0.5) / (ROWS - 1), 0, 1) }
}

function show(next: FieldPoint) {
  draft.value = next
  emit('preview', pointToHex(next))
}

function commit() {
  if (!draft.value) return
  model.value = pointToHex(draft.value)
  draft.value = null
}

function startDrag(event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  field.value!.setPointerCapture(event.pointerId)
  handle.value!.focus({ preventScroll: true })
  dragging.value = true
  show(pointAt(event))
}

function moveDrag(event: PointerEvent) {
  trackHover(event)
  if (dragging.value) show(pointAt(event))
}

function endDrag() {
  if (!dragging.value) return
  dragging.value = false
  commit()
}

function trackHover(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  const rect = field.value!.getBoundingClientRect()
  field.value!.style.setProperty('--px', String(((event.clientX - rect.left) / rect.width) * COLUMNS - 0.5))
  field.value!.style.setProperty('--py', String(((event.clientY - rect.top) / rect.height) * ROWS - 0.5))
}

function clearHover() {
  field.value?.style.setProperty('--px', String(AWAY))
  field.value?.style.setProperty('--py', String(AWAY))
}

function nudge(event: KeyboardEvent) {
  const hueStep = event.shiftKey ? HUE_JUMP : HUE_STEP
  const intensityStep = event.shiftKey ? INTENSITY_JUMP : INTENSITY_STEP
  const { hue, intensity } = point.value
  const moves: Record<string, FieldPoint> = {
    ArrowDown: { hue, intensity: clamp(intensity - intensityStep, 0, 1) },
    ArrowLeft: { hue: (hue - hueStep + 360) % 360, intensity },
    ArrowRight: { hue: (hue + hueStep) % 360, intensity },
    ArrowUp: { hue, intensity: clamp(intensity + intensityStep, 0, 1) },
    End: { hue, intensity: 0 },
    Home: { hue, intensity: 1 },
  }
  const next = moves[event.key]
  if (!next) return
  event.preventDefault()
  show(next)
  void commitSoon()
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
</script>

<template>
  <div
    ref="field"
    dir="ltr"
    class="accent-field"
    :class="{ 'accent-field-dragging': dragging }"
    :style="{ '--columns': COLUMNS, '--rows': ROWS }"
    @pointerdown="startDrag"
    @pointermove="moveDrag"
    @pointerup="endDrag"
    @pointercancel="endDrag"
    @pointerleave="clearHover"
    @lostpointercapture="endDrag"
  >
    <i
      v-for="dot in dots"
      :key="`${dot.x}-${dot.y}`"
      class="accent-dot"
      :style="{ '--x': dot.x, '--y': dot.y, backgroundColor: dot.color }"
      aria-hidden="true"
    />
    <span class="accent-track" :style="position">
      <span
        ref="handle"
        class="accent-handle"
        role="slider"
        tabindex="0"
        :aria-label="$t('settings.accentField')"
        aria-valuemin="0"
        aria-valuemax="360"
        :aria-valuenow="Math.round(point.hue)"
        :aria-valuetext="valueText"
        :style="{ backgroundColor: color }"
        @keydown="nudge"
        @blur="commit"
      />
    </span>
  </div>
</template>
