import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { bikeSvg, shoeSvg, lookOf, LOOK_DEFAULT } from '../src/lib/bikeArt.js'

const ride = { key: 'x', avg_power: 215, np: 220 }

describe('getekende fiets', () => {
  it('is altijd een tekening: geen foto, geen extern beeld', () => {
    for (const b of gear.bikes) {
      const svg = bikeSvg(ride, null, { gear, bike: b })
      expect(svg).not.toMatch(/<image|href="http|data:image/)
    }
  })
  it('gebruikt de kleuren van de fiets', () => {
    expect(bikeSvg(ride, null, { gear, bike: gear.bikes[0] })).toContain('#E8402F')
  })
  it('één hotspot per actief onderdeel, vervangen onderdelen niet', () => {
    const svg = bikeSvg(ride, null, { gear, bike: gear.bikes[2] })
    const ids = [...svg.matchAll(/data-comp="([^"]+)"/g)].map(m => m[1])
    expect(ids.sort()).toEqual(['road-chain', 'road-tire'])
    expect(svg).toMatch(/class="hs due" data-comp="road-chain"/)
  })
  it('twee tekeningen op één pagina botsen niet op id', () => {
    const id = s => s.match(/id="(bk\d+)/)[1]
    expect(id(bikeSvg(ride, null, { gear, bike: gear.bikes[0] }))).not.toBe(id(bikeSvg(ride, null, { gear, bike: gear.bikes[0] })))
  })
  it('in statusmodus geen ritcijfers', () => {
    expect(bikeSvg(ride, null, { gear, bike: gear.bikes[0] })).toContain('215 W')
    expect(bikeSvg(ride, null, { gear, bike: gear.bikes[0], bikeMode: true })).not.toContain('215 W')
  })
  it('ontbrekende uitzichtvelden vallen terug op de standaard', () => {
    expect(lookOf({ look: { frame: '#000000' } })).toMatchObject({ ...LOOK_DEFAULT, frame: '#000000' })
  })
})

describe('getekende schoen', () => {
  it('toont hartslag en duur', () => {
    const s = shoeSvg({ garmin: { avg_hr: 151, duration_s: 1800, distance_m: 5600 } })
    expect(s).toContain('151 bpm')
    expect(s).toContain('30 min')
  })
})

describe('toegankelijkheid van de tekening', () => {
  it('de fiets met aanklikbare onderdelen is een groep, geen afbeelding', () => {
    const svg = bikeSvg(ride, null, { gear, bike: gear.bikes[2] })
    expect(svg).toMatch(/^<svg[^>]*role="group"/)
    expect(svg).toMatch(/role="button"[^>]*aria-label="Ketting: 12-speed/)
  })
})
