import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { formSummary, recoverySummary, gearSummary, partsNeedingAttention, attentionItems, RATIO } from '../src/lib/today.js'

describe('vorm', () => {
  it('verhouding binnen de band is in balans', () => {
    expect(formSummary({ acute: 196, ratio: 1.18 })).toMatchObject({ value: 196, tone: '' })
  })
  it('boven de band waarschuwt, ver erboven is gevaar', () => {
    expect(formSummary({ acute: 1, ratio: RATIO.high + 0.01 }).tone).toBe('warn')
    expect(formSummary({ acute: 1, ratio: RATIO.danger + 0.01 }).tone).toBe('bad')
    expect(formSummary({ acute: 1, ratio: RATIO.low - 0.01 }).tone).toBe('warn')
  })
  it('zonder gegevens een duidelijke uitleg', () => {
    expect(formSummary(null).text).toMatch(/Personal API/)
  })
})

describe('herstel', () => {
  it('HRV onder je bereik of hogere rusthartslag waarschuwt', () => {
    expect(recoverySummary({ recovery: { hrv: 47, hrv_low: 52, hrv_high: 66, rhr: 49, rhr_avg: 49 } }).tone).toBe('warn')
    expect(recoverySummary({ recovery: { hrv: 58, hrv_low: 52, hrv_high: 66, rhr: 53, rhr_avg: 49 } }).tone).toBe('warn')
    expect(recoverySummary({ recovery: { hrv: 58, hrv_low: 52, hrv_high: 66, rhr: 50, rhr_avg: 49, sleep_score: 80 } }))
      .toMatchObject({ tone: '', text: 'HRV in je bereik · train zoals gepland · slaap 80' })
  })
  it('zegt wat je vandaag doet', () => {
    expect(recoverySummary({ recovery: { hrv: 47, hrv_low: 52, hrv_high: 66, rhr: 49, rhr_avg: 49 } }).text).toMatch(/vandaag rustiger of korter/)
    expect(recoverySummary({ recovery: { hrv: 58, hrv_low: 52, hrv_high: 66, rhr: 55, rhr_avg: 49 } }).text).toMatch(/duidelijk hoger: rustig aan/)
  })
})

describe('materiaal', () => {
  it('te vervangen gaat voor bijna op', () => {
    expect(partsNeedingAttention(gear).map(p => p.c.id)).toEqual(['road-chain', 'road-tire'])
  })
  it('samenvatting telt alleen te vervangen als er zijn', () => {
    expect(gearSummary(gear)).toMatchObject({ value: 1, tone: 'bad', text: '1 onderdeel te vervangen' })
    expect(gearSummary({ bikes: [] }).text).toMatch(/Nog geen fietsen/)
  })
})

describe('aandacht', () => {
  it('nieuwe ritten, onderdelen, notities en koppeling, in die volgorde', () => {
    const plan = { garmin_connected: false, rows: [{ state: 'new' }, { state: 'failed' }] }
    const items = attentionItems(plan, { notes: [{ level: 'warn', text: 'Hoge belasting' }] }, gear)
    expect(items.map(i => i.act)).toEqual(['Naar sync', 'Bekijken', 'Bekijken', 'Training', 'Koppelen'])
    expect(items[0].text).toBe('2 ritten nog niet in Garmin')
    expect(items[1].bike).toBe('road')
  })
})
