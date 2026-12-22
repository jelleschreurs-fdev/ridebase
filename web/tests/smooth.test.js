import { describe, it, expect } from 'vitest'
import { smoothPath, areaPath, runs } from '../src/lib/smooth.js'

const pts = [{ x: 0, y: 10 }, { x: 10, y: 0 }, { x: 20, y: 10 }, { x: 30, y: 5 }]

describe('smoothPath', () => {
  it('begint en eindigt op de eerste en laatste punt', () => {
    const d = smoothPath(pts)
    expect(d.startsWith('M0.0 10.0')).toBe(true)
    expect(d.endsWith('30.0 5.0')).toBe(true)
  })
  it('gaat door elk punt (één C per tussenstuk)', () => {
    expect(smoothPath(pts).match(/C/g)).toHaveLength(3)
    for (const p of pts.slice(1)) expect(smoothPath(pts)).toContain(`${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
  })
  it('schiet niet over: controlepunten blijven binnen het bereik van de data', () => {
    const ys = [...smoothPath(pts).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m => Number(m[2]))
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...ys)).toBeLessThanOrEqual(10)
  })
  it('valt terug op rechte lijnen bij minder dan 3 punten', () => {
    expect(smoothPath(pts.slice(0, 2))).toBe('M0.0 10.0L10.0 0.0')
    expect(smoothPath([])).toBe('')
  })
})

describe('areaPath en runs', () => {
  it('sluit het vlak op de basislijn', () => {
    expect(areaPath(pts, 20)).toMatch(/L30\.0 20\.0L0\.0 20\.0Z$/)
  })
  it('splitst op gaten', () => {
    expect(runs([1, 2, null, 3, null, null, 4]).map(r => r.length)).toEqual([2, 1, 1])
  })
})
