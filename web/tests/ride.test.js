import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { rideHeadline, rideSpec, stateTag, zoneShares, stripBars, bikeSource } from '../src/lib/ride.js'

describe('groot getal op de ritkaart', () => {
  it('Garmin-belasting gaat voor de schatting', () => {
    expect(rideHeadline({ key: 'a', garmin: { training_load: 63.4 } }, { missing: [{ key: 'a', estimate: 49 }] }).value).toBe(63)
  })
  it('schatting als Garmin niets heeft', () => {
    expect(rideHeadline({ key: 'a' }, { missing: [{ key: 'a', estimate: 49 }] })).toEqual({ value: '±49', label: 'geschatte belasting, nog niet in Garmin' })
  })
  it('anders de duur', () => {
    expect(rideHeadline({ key: 'a', duration_s: 3120 }, null).value).toBe('52 min')
  })
})

describe('kerncijfers', () => {
  it('natte rit krijgt het weer erbij', () => {
    const spec = rideSpec({ key: 'x', duration_s: 1650, distance_m: 10700, garmin: { id: '12' } }, gear)
    expect(spec.at(-1)).toEqual(['8 °C · nat', 'natte rit, telt zwaarder'])
  })
  it('zonder weer geen weervak', () => {
    expect(rideSpec({ key: 'y', duration_s: 60 }, gear)).toHaveLength(1)
  })
})

describe('uploadstatus', () => {
  it('nieuw, geselecteerd of niet', () => {
    expect(stateTag({ state: 'new' }, true)[1]).toBe('Wordt toegevoegd aan Garmin')
    expect(stateTag({ state: 'new' }, false)[1]).toBe('Nog niet in Garmin')
  })
  it('geüpload zonder trainingsbelasting is een waarschuwing', () => {
    expect(stateTag({ state: 'done', verify: 'no_load' })).toEqual(['warn', 'In Garmin, telt niet mee'])
  })
})

describe('hartslagzones', () => {
  it('eigen stalen met zonegrenzen', () => {
    const z = zoneShares({}, { hr_samples: [90, 105, 125, 125, 160, 175] }, [100, 120, 138, 155, 170])
    expect(z.map(x => x.pct)).toEqual([20, 40, 0, 20, 20])   // 90 bpm valt onder zone 1 en telt niet
    expect(z.reduce((a, x) => a + x.dots, 0)).toBeLessThanOrEqual(30)
  })
  it('anders de zones uit Garmin', () => {
    expect(zoneShares({ garmin: { hr_zones_s: [60, 60, 0, 0, null] } }, null, null)[0].pct).toBe(50)
  })
  it('niets bekend: geen zones', () => {
    expect(zoneShares({}, null, null)).toBeNull()
  })
})

describe('verloop', () => {
  it('vermogen als dat er is, met de zwaarste 5% als piek', () => {
    const power = Array.from({ length: 100 }, (_, i) => i < 95 ? 200 : 400)
    const s = stripBars({ power, hr: [], t: [0, 3000] })
    expect(s.what).toBe('vermogen')
    expect(s.bars.filter(b => b.cls === 'peak')).toHaveLength(5)
    expect(s.end).toBe('50:00')
  })
  it('hartslag als er geen vermogen is', () => {
    expect(stripBars({ power: [0, 0], hr: [120, 130], t: [0, 60] }).what).toBe('hartslag')
  })
})

describe('herkomst van de fiets', () => {
  it('Garmin, zelf, of de regel', () => {
    expect(bikeSource({ key: 'x', garmin: { id: '12' } }, gear)).toBe('uit Garmin')
    expect(bikeSource({ kind: 'local', key: 'z', source: 'mywhoosh' }, gear)).toBe('binnenfiets')
  })
})
