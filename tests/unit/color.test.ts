import { describe, expect, it } from 'vitest'
import { ACCENT_PRESETS } from '~/composables/useAccent'
import { hexToOklch, hexToPoint, lightnessForHue, maxChroma, normalizeHex, oklchToHex, pointToHex } from '~/utils/color'

describe('normalizeHex', () => {
  it('accepts short and long codes with or without a hash', () => {
    expect(normalizeHex('#3B82F6')).toBe('#3b82f6')
    expect(normalizeHex(' abc ')).toBe('#aabbcc')
    expect(normalizeHex('3b82f6')).toBe('#3b82f6')
  })

  it('rejects anything else', () => {
    expect(normalizeHex('#12')).toBeNull()
    expect(normalizeHex('blue')).toBeNull()
    expect(normalizeHex('#3b82f6ff')).toBeNull()
  })
})

describe('hexToOklch', () => {
  it('round-trips every preset exactly', () => {
    for (const { value } of ACCENT_PRESETS) expect(oklchToHex(hexToOklch(value)!)).toBe(value)
  })

  it('places white and black at the ends of the lightness scale', () => {
    expect(hexToOklch('#ffffff')!.l).toBeCloseTo(1, 3)
    expect(hexToOklch('#000000')!.l).toBeCloseTo(0, 3)
    expect(hexToOklch('nope')).toBeNull()
  })
})

describe('oklchToHex', () => {
  it('pulls colors outside sRGB back into the gamut at the same hue', () => {
    const hex = oklchToHex({ c: 0.4, h: 145, l: 0.7 })
    expect(normalizeHex(hex)).toBe(hex)
    expect(hexToOklch(hex)!.h).toBeCloseTo(145, 0)
    expect(hexToOklch(hex)!.c).toBeLessThan(0.4)
  })
})

describe('maxChroma', () => {
  it('finds the most intense color that still fits in sRGB', () => {
    const limit = maxChroma(0.65, 260)
    expect(hexToOklch(oklchToHex({ c: limit, h: 260, l: 0.65 }))!.c).toBeCloseTo(limit, 2)
    expect(maxChroma(1, 260)).toBeLessThan(0.01)
  })
})

describe('lightnessForHue', () => {
  it('lifts yellows so they do not turn brown', () => {
    expect(lightnessForHue(100)).toBeGreaterThan(lightnessForHue(260) + 0.1)
    expect(lightnessForHue(0)).toBeCloseTo(lightnessForHue(360), 5)
  })
})

describe('pointToHex and hexToPoint', () => {
  it('finds a preset near its own place in the field', () => {
    const blue = hexToPoint('#3b82f6')!
    expect(blue.hue).toBeCloseTo(259.8, 0)
    expect(blue.intensity).toBeGreaterThan(0.85)
    expect(hexToPoint('#64748b')!.intensity).toBeLessThan(0.3)
  })

  it('makes the top row vivid and the bottom row nearly grey', () => {
    const vivid = hexToOklch(pointToHex({ hue: 200, intensity: 1 }))!
    const muted = hexToOklch(pointToHex({ hue: 200, intensity: 0 }))!
    expect(vivid.c).toBeGreaterThan(0.1)
    expect(muted.c).toBeLessThan(0.02)
  })

  it('keeps the hue when it moves back and forth', () => {
    for (const hue of [10, 95, 150, 230, 300]) {
      expect(hexToPoint(pointToHex({ hue, intensity: 0.8 }))!.hue).toBeCloseTo(hue, -1)
    }
  })

  it('ignores invalid colors and clamps the intensity', () => {
    expect(hexToPoint('nope')).toBeNull()
    expect(pointToHex({ hue: 200, intensity: 2 })).toBe(pointToHex({ hue: 200, intensity: 1 }))
  })
})
