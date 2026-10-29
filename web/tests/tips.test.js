import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { tipsFor, HOWTO } from '../src/lib/tips.js'
import { compInfo } from '../src/lib/gear.js'

const tips = id => { const { b, c, t, st } = compInfo(gear, id); return tipsFor(gear, b, c, t, st) }

describe('tips per onderdeel', () => {
  it('ketting aan vervanging toe: eerst de waarschuwing, met uitleg over meten', () => {
    const t = tips('road-chain')
    expect(t[0]).toMatchObject({ kind: 'alert', title: 'Aan vervanging toe' })
    expect(t.find(x => x.title === 'Meet in plaats van te tellen').more).toBe(HOWTO.chainMeasure)
  })
  it('advies bij vervangen gebruikt wat je eerder had', () => {
    expect(tips('road-chain').find(x => x.title === 'Bij vervangen').text).toMatch(/oude ketting.*2\.900 km/)
  })
  it('veel natte km: advies om na te drogen en te smeren', () => {
    expect(tips('road-chain').some(x => x.title === 'Na natte ritten')).toBe(true)
  })
  it('gewaxte ketting krijgt waxadvies', () => {
    expect(tips('tt-chain').some(x => x.title === 'Opnieuw waxen')).toBe(true)
  })
  it('band: spanning volgens breedte, en een vierseizoenenband bij veel regen blijft het juiste type', () => {
    const t = tips('road-tire')
    expect(t.find(x => x.title === 'Bandenspanning').text).toMatch(/28 mm.*4,5 à 5,5 bar/)
    expect(t.find(x => x.title === 'Bij vervangen').text).toMatch(/past bij hoe je deze fiets gebruikt/)
  })
  it('nooit meer dan vijf tips', () => {
    for (const id of ['road-chain', 'road-tire', 'tt-chain']) expect(tips(id).length).toBeLessThanOrEqual(5)
  })
})
