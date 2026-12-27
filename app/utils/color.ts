const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i
const GAMUT_STEPS = 24
const GAMUT_EPSILON = 0.0005
const MUTED = 0.04
const BASE_LIGHTNESS = 0.65
const YELLOW_HUE = 100
const YELLOW_LIFT = 0.13
const YELLOW_WIDTH = 32

export interface FieldPoint {
  hue: number
  intensity: number
}

export function normalizeHex(input: string): string | null {
  const match = HEX_RE.exec(input.trim())
  if (!match) return null
  const digits = match[1]!.length === 3 ? [...match[1]!].map((d) => d + d).join('') : match[1]!
  return `#${digits.toLowerCase()}`
}

export function hexToOklch(hex: string): Oklch | null {
  const normalized = normalizeHex(hex)
  if (!normalized) return null
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(normalized.slice(i, i + 2), 16) / 255)) as Rgb
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const hue = (Math.atan2(bb, a) * 180) / Math.PI
  return { c: Math.hypot(a, bb), h: (hue + 360) % 360, l: lightness }
}

export function oklchToHex(color: Oklch): string {
  return `#${clampToGamut(color)
    .map((v) =>
      Math.round(fromLinear(v) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

export function lightnessForHue(hue: number): number {
  const distance = Math.min(Math.abs(hue - YELLOW_HUE), 360 - Math.abs(hue - YELLOW_HUE))
  return BASE_LIGHTNESS + YELLOW_LIFT * Math.exp(-((distance / YELLOW_WIDTH) ** 2))
}

export function maxChroma(lightness: number, hue: number): number {
  let low = 0
  let high = 0.4
  for (let i = 0; i < GAMUT_STEPS; i++) {
    const mid = (low + high) / 2
    if (isInGamut(oklabToLinear({ c: mid, h: hue, l: lightness }))) low = mid
    else high = mid
  }
  return low
}

export function pointToHex({ hue, intensity }: FieldPoint): string {
  const l = lightnessForHue(hue)
  const c = maxChroma(l, hue) * (MUTED + (1 - MUTED) * clamp(intensity, 0, 1))
  return oklchToHex({ c, h: hue, l })
}

export function hexToPoint(hex: string): FieldPoint | null {
  const color = hexToOklch(hex)
  if (!color) return null
  const limit = maxChroma(color.l, color.h)
  const share = limit > 0 ? color.c / limit : 0
  return { hue: Math.round(color.h * 10) / 10, intensity: clamp((share - MUTED) / (1 - MUTED), 0, 1) }
}

function toLinear(v: number) {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

function fromLinear(v: number) {
  const clamped = clamp(v, 0, 1)
  return clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055
}

function clampToGamut(color: Oklch): Rgb {
  const rgb = oklabToLinear(color)
  if (isInGamut(rgb)) return rgb
  return oklabToLinear({ ...color, c: maxChroma(color.l, color.h) })
}

function oklabToLinear({ c, h, l }: Oklch): Rgb {
  const radians = (h * Math.PI) / 180
  const a = c * Math.cos(radians)
  const b = c * Math.sin(radians)
  const lp = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const mp = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const sp = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * lp - 3.3077115913 * mp + 0.2309699292 * sp,
    -1.2684380046 * lp + 2.6097574011 * mp - 0.3413193965 * sp,
    -0.0041960863 * lp - 0.7034186147 * mp + 1.707614701 * sp,
  ]
}

function isInGamut(rgb: Rgb) {
  return rgb.every((v) => v >= -GAMUT_EPSILON && v <= 1 + GAMUT_EPSILON)
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

interface Oklch {
  c: number
  h: number
  l: number
}

type Rgb = [number, number, number]
