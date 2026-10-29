import { describe, it, expect } from 'vitest'
import { zoomTransform, project, ZOOM } from '../src/lib/zoom.js'

const card = { left: 88, top: 153, width: 702, height: 634 }
const svg = { left: -30, top: 120, width: 830, height: 509 }
const view = { left: 0, right: 1400, top: 0 }
const at = (x, y) => ({ left: x - 7, top: y - 7, width: 14, height: 14 })
const zoom = (x, y, extra = {}) => zoomTransform({ svg, spot: at(x, y), card, view, ...extra })

// randen van de fiets na de transform, zoals de browser ze tekent
function edges (r) {
  const [ox, oy] = r.origin, ax = svg.left + ox + r.tx, ay = svg.top + oy + r.ty
  const L = -ox * r.z, R = (svg.width - ox) * r.z, T = -oy * r.z, B = (svg.height - oy) * r.z
  const near = r.side === 'front' ? R : L
  return { left: ax + project(L, 0, r.angle, r.perspective)[0], right: ax + project(R, 0, r.angle, r.perspective)[0],
    top: ay + project(near, T, r.angle, r.perspective)[1], bottom: ay + project(near, B, r.angle, r.perspective)[1] }
}

describe('projectie', () => {
  it('zonder draaiing verandert niets', () => {
    expect(project(100, 50, 0, 1600)).toEqual([100, 50])
  })
  it('wat naar voren draait, wordt groter; wat wegdraait, kleiner', () => {
    expect(project(300, 100, -14, 1600)[1]).toBeGreaterThan(100)
    expect(project(300, 100, 14, 1600)[1]).toBeLessThan(100)
  })
})

describe('inzoomen op een onderdeel', () => {
  it('achteraan: de achterkant komt naar voren, het paneel blijft rechts', () => {
    const r = zoom(150, 400)
    expect(r.side).toBe('rear')
    expect(r.angle).toBeGreaterThan(0)                      // rechterkant (voorkant) draait weg
    expect(r.area.left).toBeLessThan(card.left)             // links mag uit de kaart
    expect(r.area.right).toBe(card.left + card.width)       // rechts knipt de kaart
  })
  it('vooraan: de voorkant komt naar voren en steekt rechts uit de kaart', () => {
    const r = zoom(650, 400)
    expect(r.side).toBe('front')
    expect(r.angle).toBeLessThan(0)
    expect(r.area.left).toBe(card.left)
    expect(r.area.right).toBe(card.left + card.width + ZOOM.desktop.breakout.front)
  })
  it('vooraan steekt minder uit dan achteraan, want rechts ligt meestal andere inhoud', () => {
    expect(ZOOM.desktop.breakout.front).toBeLessThan(ZOOM.desktop.breakout.rear)
  })
  it('het onderdeel komt op het doelpunt als er plaats is', () => {
    const r = zoom(400, 380)
    const want = ZOOM.desktop.target[r.side]
    expect(Math.abs(r.spotAt[0] - (card.left + card.width * want[0]))).toBeLessThan(2)
    expect(Math.abs(r.spotAt[1] - (card.top + card.height * want[1]))).toBeLessThan(2)
  })
  it('de fiets vult altijd het zichtbare gebied, zonder leeg stuk kaart', () => {
    for (const [x, y] of [[10, 200], [150, 400], [400, 380], [650, 400], [800, 600]]) {
      const r = zoom(x, y), e = edges(r)
      expect(e.left).toBeLessThanOrEqual(r.area.left + 1)
      expect(e.right).toBeGreaterThanOrEqual(r.area.right - 1)
      expect(e.bottom).toBeGreaterThanOrEqual(r.area.bottom - 1)
    }
  })
  it('nooit voorbij de schermrand', () => {
    expect(zoom(150, 400, { view: { left: 0, right: 800, top: 0 } }).area.left).toBeGreaterThanOrEqual(0)
    expect(zoom(650, 400, { view: { left: 0, right: 800, top: 0 } }).area.right).toBeLessThanOrEqual(800)
  })
  it('op gsm minder vergroting en een kleinere draaiing', () => {
    const m = zoomTransform({ svg, spot: at(400, 400), card: { left: 14, top: 214, width: 362, height: 640 }, mobile: true, view: { left: 0, right: 390, top: 0 } })
    expect(m.z).toBe(ZOOM.mobile.scale)
    expect(Math.abs(m.angle)).toBe(ZOOM.mobile.angle)
  })
})
