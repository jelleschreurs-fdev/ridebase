import { rideSpec } from '../src/lib/ride.js'
import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { bikeSvg, shoeSvg, shoeParts, lookOf, LOOK_DEFAULT } from '../src/lib/bikeArt.js'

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
  it('zonder merknaam of logo; hartslag en tempo staan in de kerncijfers, niet in de tekening', () => {
    const s = shoeSvg({ garmin: { avg_hr: 151, duration_s: 1800, distance_m: 5600 } })
    expect(s).not.toContain('151 bpm')
    expect(rideSpec({ garmin: { avg_hr: 151, duration_s: 1800, distance_m: 5600 } }, null, null, true).map(x => x[0])).toContain('5:21 /km')
    expect(s).not.toMatch(/nike|hoka|swoosh/i)
  })
  it('toont bij de onderdelen alleen wat gekend is', () => {
    const shoe = { id: 'a', name: 'Dagelijks', brand: 'Merk', model: 'Racer 3', installed: '2026-09-01', limit_km: 700 }
    const p = shoeParts(shoe, { km: 404, km_outdoor: 312, km_indoor: 92, pct: .577 })
    expect(p.up[1]).toBe('Merk Racer 3')
    expect(p.mid[1]).toMatch(/404 km van 700 km · 58%/)
    expect(p.out[1]).toMatch(/312 km buiten · 92 km loopband/)
    expect(shoeParts(null).mid[1]).not.toMatch(/km van/)
    expect(shoeSvg({ garmin: {} }, { shoe, stats: { km: 404 } })).toContain('Merk Racer 3')
  })
  it('laat het tempo weg zonder afstand', () => {
    expect(shoeSvg({ garmin: { avg_hr: 140, duration_s: 900, distance_m: 0 } })).not.toContain('/km')
  })
})

describe('toegankelijkheid van de tekening', () => {
  it('de fiets met aanklikbare onderdelen is een groep, geen afbeelding', () => {
    const svg = bikeSvg(ride, null, { gear, bike: gear.bikes[2] })
    expect(svg).toMatch(/^<svg[^>]*role="group"/)
    expect(svg).toMatch(/role="button"[^>]*aria-label="Ketting: 12-speed/)
  })
})
