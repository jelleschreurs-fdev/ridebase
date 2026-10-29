import { describe, it, expect } from 'vitest'
import { zoomTransform, ZOOM } from '../src/lib/zoom.js'

const card = { left: 88, top: 153, width: 702, height: 634 }
const svg = { left: -30, top: 120, width: 830, height: 509 }
const at = (x, y) => ({ left: x - 7, top: y - 7, width: 14, height: 14 })
const after = r => ({ left: svg.left + r.dx, top: svg.top + r.dy, right: svg.left + r.dx + svg.width * r.z, bottom: svg.top + r.dy + svg.height * r.z })
const spotAfter = (r, x, y) => [svg.left + r.dx + (x - svg.left) * r.z, svg.top + r.dy + (y - svg.top) * r.z]

describe('inzoomen op een onderdeel', () => {
  it('matige vergroting, zodat de fiets herkenbaar blijft', () => {
    expect(ZOOM.desktop.scale).toBeLessThanOrEqual(1.8)
    expect(zoomTransform({ svg, spot: at(400, 400), card }).z).toBe(ZOOM.desktop.scale)
  })
  it('een onderdeel in het midden komt op het doelpunt', () => {
    const r = zoomTransform({ svg, spot: at(400, 400), card })
    const [x, y] = spotAfter(r, 400, 400)
    expect(Math.abs(x - (card.left + card.width * ZOOM.desktop.target[0]))).toBeLessThan(2)
    expect(Math.abs(y - (card.top + card.height * ZOOM.desktop.target[1]))).toBeLessThan(2)
  })
  it('de fiets laat nooit een leeg stuk kaart rechts of onder', () => {
    for (const [x, y] of [[20, 200], [400, 400], [780, 600], [0, 620]]) {
      const b = after(zoomTransform({ svg, spot: at(x, y), card }))
      expect(b.right).toBeGreaterThanOrEqual(card.left + card.width - 1)
      expect(b.bottom).toBeGreaterThanOrEqual(card.top + card.height - 1)
    }
  })
  it('de fiets steekt links en boven hooguit tot de uitbraak uit, niet voorbij de schermrand', () => {
    const r = zoomTransform({ svg, spot: at(790, 600), card })
    expect(r.area.left).toBe(Math.max(card.left - ZOOM.desktop.breakout.left, 0))
    expect(r.area.top).toBe(card.top - ZOOM.desktop.breakout.top)
    const b = after(r)
    expect(b.left).toBeLessThanOrEqual(r.area.left + 1)   // het gebied blijft gevuld
  })
  it('een onderdeel aan de rand kan niet op het doelpunt, maar blijft in beeld', () => {
    const r = zoomTransform({ svg, spot: at(0, 620), card })
    const [x, y] = spotAfter(r, 0, 620)
    expect(x).toBeGreaterThanOrEqual(r.area.left)
    expect(y).toBeLessThanOrEqual(card.top + card.height)
  })
  it('op gsm een eigen vergroting en doelpunt', () => {
    const m = zoomTransform({ svg, spot: at(400, 400), card: { left: 14, top: 214, width: 362, height: 640 }, mobile: true })
    expect(m.z).toBe(ZOOM.mobile.scale)
  })
})
