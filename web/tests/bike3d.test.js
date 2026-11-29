import { describe, it, expect } from 'vitest'
import { ANCHORS, palette, SVG_FIT, POSES } from '../src/lib/bike3d.js'
import { bikeSvg } from '../src/lib/bikeArt.js'
import { gear } from './fixtures/gear.js'

describe('3D-fiets', () => {
  it('heeft een plaats voor elk onderdeel dat de tekening kan tonen', () => {
    for (const k of ['frame', 'cockpit', 'saddle', 'wheel_front', 'wheel_rear', 'tire_front', 'tire_rear', 'brake_pads', 'crankset', 'chainrings', 'pedals', 'cleats', 'chain', 'cassette', 'shifting', 'trainer_cassette', 'trainer'])
      expect(ANCHORS[k]).toHaveLength(3)
  })
  it('kleurt het frame en het stuurlint zoals je fiets', () => {
    const p = palette({ frame: '#C8102E', tape: '#FFD400' })
    expect(p.m_frame[0]).toBe('#C8102E'); expect(p.m_matte[0]).toBe('#FFD400'); expect(p.m_spoke[0]).not.toBe('#FFD400')
  })
  it('rust is van opzij, de draai brengt het voorwiel naar je toe', () => {
    expect(POSES.rest.yaw).toBe(0); expect(POSES.turn.yaw).toBeLessThan(0)
    expect(SVG_FIT.front[0]).toBeGreaterThan(SVG_FIT.rear[0])
  })
  it('de punten van de tekening dragen hun onderdeel, zodat ze kunnen meeschuiven', () => {
    const svg = bikeSvg({ key: 'x' }, null, { gear, bike: gear.bikes[2] })
    expect(svg).toMatch(/data-comp="road-chain" data-part="chain" data-n="1"/)
  })
})

describe('stippellijnen op de ritkaart', () => {
  it('tonen altijd cadans en vermogen, ook zonder meting', () => {
    const s = bikeSvg({ key: 'z' }, null, { gear, bike: gear.bikes[2] })
    expect(s).toContain('vermogen niet gemeten'); expect(s).toContain('cadans niet gemeten')
    expect(s.match(/class="call none"/g)).toHaveLength(2)
  })
  it('nemen de cadans uit Garmin als de rit geen stromen heeft', () => {
    const s = bikeSvg({ key: 'z', garmin: { cadence: 87.4, avg_power: 201 } }, null, { gear, bike: gear.bikes[2] })
    expect(s).toContain('87 rpm'); expect(s).toContain('gem. vermogen'); expect(s).not.toContain('niet gemeten')
  })
})
