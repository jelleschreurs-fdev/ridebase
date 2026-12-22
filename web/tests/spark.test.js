import { describe, it, expect } from 'vitest'
import { spark } from '../src/lib/spark.js'

describe('spark', () => {
  it('geeft null bij te weinig waarden', () => {
    expect(spark([5])).toBeNull()
    expect(spark([1, 2], { min: 3 })).toBeNull()
    expect(spark(null)).toBeNull()
  })
  it('tekent van links naar rechts over de hele breedte', () => {
    const s = spark([1, 2, 3])
    expect(s.d.startsWith('M0.0 ')).toBe(true)
    expect(s.d).toContain('L100.0 ')
    expect(s.band).toBeNull()
  })
  it('houdt gaten op hun plaats, of laat ze weg', () => {
    expect(spark([1, null, 3]).d).toMatch(/^M0\.0 [\d.]+L100\.0/)
    expect(spark([1, null, 3], { keepGaps: false }).d.split('L')).toHaveLength(2)
  })
  it('band valt binnen het vak', () => {
    const s = spark([50, 60, 70], { band: [55, 65] })
    expect(Number(s.band.y)).toBeGreaterThan(0)
    expect(Number(s.band.h)).toBeGreaterThan(0)
    expect(Number(s.band.y) + Number(s.band.h)).toBeLessThan(26)
  })
  it('vlakke reeks geeft geen deling door nul', () => {
    expect(spark([4, 4, 4]).d).not.toContain('NaN')
  })
})
