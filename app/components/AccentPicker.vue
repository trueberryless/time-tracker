<script setup lang="ts">
import { normalizeHex } from '~/utils/color'

const model = defineModel<string>({ required: true })
const { previewAccent } = useAccent()

const preview = ref<string | null>(null)
const shown = computed(() => preview.value ?? model.value)
const hex = ref(model.value)
const hexFocused = ref(false)
const hexInvalid = ref(false)

watch(shown, (value) => {
  if (!hexFocused.value) hex.value = value
})

function showPreview(value: string | null) {
  preview.value = value
  previewAccent(value)
}

function choose(value: string) {
  preview.value = null
  model.value = value
}

function commitHex() {
  hexFocused.value = false
  const value = normalizeHex(hex.value)
  hexInvalid.value = value === null
  if (value) choose(value)
  else hex.value = model.value
}

function pick(event: Event) {
  const value = normalizeHex((event.target as HTMLInputElement).value)
  if (value) choose(value)
}

onBeforeUnmount(() => {
  if (preview.value) previewAccent(null)
})
</script>

<template>
  <div class="accent-picker">
    <AccentField :model-value="model" @update:model-value="choose" @preview="showPreview" />
    <div class="accent-controls">
      <div class="accent-presets">
        <button
          v-for="preset in ACCENT_PRESETS"
          :key="preset.value"
          type="button"
          class="accent-swatch"
          :style="{ backgroundColor: preset.value }"
          :aria-label="$t(`settings.accents.${preset.name}`)"
          :aria-pressed="shown === preset.value"
          @click="choose(preset.value)"
        >
          <UIcon name="i-lucide-check" class="accent-swatch-check" aria-hidden="true" />
        </button>
      </div>
      <div class="accent-hex" dir="ltr">
        <label class="accent-hex-swatch" :style="{ backgroundColor: shown }">
          <input type="color" class="sr-only" :value="shown" :aria-label="$t('settings.customColor')" @change="pick" />
          <UIcon name="i-lucide-pipette" class="size-3.5" aria-hidden="true" />
        </label>
        <UInput
          v-model="hex"
          class="w-28"
          :aria-label="$t('settings.hexColor')"
          :aria-invalid="hexInvalid || undefined"
          :ui="{ base: 'ps-10 font-mono text-sm uppercase tabular-nums' }"
          maxlength="7"
          spellcheck="false"
          autocomplete="off"
          @focus="hexFocused = true"
          @blur="commitHex"
          @keydown.enter.prevent="commitHex"
        />
      </div>
    </div>
    <AccentPreview :color="shown" />
  </div>
</template>
