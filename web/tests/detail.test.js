import { describe, it, expect } from 'vitest'
import { detailStats, similar, compare, splitBars, fmtPace } from '../src/lib/detail.js'

const run = (key, day, km, min, hr, extra = {}) => ({ key, kind: 'garmin', start: `2026-11-${String(day).padStart(2, '0')}T07:00:00Z`,
  garmin: { id: key, type: 'running', distance_m: km * 1000, duration_s: min * 60, avg_hr: hr, ...extra } })

describe('details van een sessie', () => {
  it('toont tempo en wat het toestel meet, niets verzonnen', () => {
    const s = detailStats(run('a', 10, 5, 27.5, 150, { cadence: 168, elev_gain: 22, max_hr: 171 }))
    expect(s[0]).toEqual(['5:30 /km', 'gem. tempo'])
    expect(s.map(x => x[1])).toEqual(['gem. tempo', 'gem. snelheid', 'hoogtemeters', 'max. hartslag', 'pasfrequentie'])
    const ride = { key: 'r', kind: 'garmin', start: '2026-11-10', garmin: { type: 'road_biking', distance_m: 30000, duration_s: 3600 } }
    expect(detailStats(ride)[0]).toEqual(['30,0 km/u', 'gem. snelheid'])
    expect(detailStats(ride)[1]).toEqual(['2:00', 'tijd per km'])
  })
  it('vergelijkt alleen met eerdere sessies van dezelfde soort en afstand', () => {
    const rows = [run('a', 1, 5, 30, 155), run('b', 3, 5.2, 30, 152), run('c', 5, 12, 70, 150), run('d', 6, 5, 28, 150),
      { ...run('e', 7, 5, 25, 160), garmin: { ...run('e', 7, 5, 25, 160).garmin, type: 'treadmill_running' } }]
    const now = run('n', 10, 5, 27, 148)
    expect(similar(now, [...rows, now]).map(([x]) => x.key)).toEqual(['d', 'b', 'a'])
    const c = compare(now, [...rows, now])
    expect(c.n).toBe(3)
    expect(c.lines[0]).toMatchObject({ tone: 'up', text: expect.stringMatching(/s\/km sneller/) })
    expect(c.lines[1].text).toMatch(/slagen lagere hartslag/)
    expect(c.series.at(-1).now).toBe(true)
    expect(compare(run('x', 2, 5, 30, 150), rows).n).toBeLessThan(2)
  })
  it('rondes: snelste en traagste, korte laatste ronde telt niet voor de schaal', () => {
    const b = splitBars([{ distance_m: 1000, duration_s: 330 }, { distance_m: 1000, duration_s: 300 }, { distance_m: 1000, duration_s: 345 }, { distance_m: 400, duration_s: 100 }], true)
    expect(b.map(x => x.tag)).toEqual(['', 'best', 'slow', ''])
    expect(b[3].partial).toBe(true)
    expect(b[1].value).toBe('5:00 /km')
    expect(b[1].w).toBe(100); expect(b[2].w).toBe(35)
    expect(splitBars([], true)).toBe(null)
    expect(fmtPace(null)).toBe(null)
  })
})

describe('materiaal van de sessie', () => {
  it('toont de schoen met vervangadvies, of de meest versleten onderdelen van de fiets', async () => {
    const { sessionGear } = await import('../src/lib/detail.js')
    const gear = { shoes: [{ id: 's', name: 'Dagelijks', brand: 'Merk', model: 'X', limit_km: 600 }], shoe_stats: { s: { km: 560, pct: .93, status: 'soon', eta: '2026-12-01' } },
      runs: { 'g:9': { shoe: 's' } }, bikes: [{ id: 'b', name: 'Racefiets', indoor: false, outdoor: true, components: [
        { id: 'c1', name: 'Ketting', part: 'chain', limit_km: 3000 }, { id: 'c2', name: 'Band', part: 'tyre', limit_km: 4000 }, { id: 'c3', name: 'Oud', part: 'chain', retired: '2026-01-01' }] }],
      stats: { c1: { km: 3100, pct: 1.03, status: 'due' }, c2: { km: 800, pct: .2, status: 'ok' } }, rides: {} }
    const s = sessionGear({ key: 'x', kind: 'garmin', garmin: { id: 9, type: 'running' } }, gear)
    expect(s.name).toBe('Merk X'); expect(s.items[0].advice[0]).toBe('soon'); expect(s.items[0].pct).toBe(93)
    const b = sessionGear({ key: 'y', kind: 'garmin', garmin: { id: 10, type: 'road_biking' } }, gear)
    expect(b.items.map(i => i.id)).toEqual(['c1', 'c2']); expect(b.items[0].advice).toEqual(['due', 'nu vervangen']); expect(b.items[0].pct).toBe(100)
    expect(sessionGear({ key: 'z', kind: 'garmin', garmin: { id: 11, type: 'running' } }, { shoes: [] }).items).toEqual([])
  })
})

describe('verloop', () => {
  const mk = (n = 200) => {
    const t = [], dist = [], hr = [], speed = [], alt = []
    let d = 0
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), hill = Math.exp(-(((f - 0.5) / 0.06) ** 2))
      const v = 3 * (1 - 0.15 * hill); d += v * 10
      t.push(i * 10); dist.push(d); speed.push(v); alt.push(20 + 30 * hill); hr.push(140 + 10 * f + 12 * hill)
    }
    return { t, dist, hr, speed, alt }
  }
  it('vindt het zwaarste stuk op de heuvel en ziet de drift', async () => {
    const { story, detailChart, sliceSeries } = await import('../src/lib/detail.js')
    const det = mk()
    expect(sliceSeries(det, 50).rows).toHaveLength(50)
    const s = story(det, true)
    const hard = s.points.find(p => p.kind === 'hard')
    expect(hard.range[0]).toBeGreaterThan(0.3); expect(hard.range[1]).toBeLessThan(0.7)
    expect(hard.text).toMatch(/klim|bergop/)
    expect(s.points.find(p => p.kind === 'easy').range[0]).not.toBe(hard.range[0])
    expect(s.points.some(p => p.title.startsWith('Hartslag'))).toBe(true)
    expect(s.km).toBe(true)
    const c = detailChart(det, true)
    expect(c.what).toBe('tempo'); expect(c.bars).toHaveLength(60); expect(c.profile).toBeTruthy(); expect(c.hr).toHaveLength(60)
    expect(c.bars[0].tip).toMatch(/km · \d:\d\d \/km · \d+ bpm/)
  })
  it('zonder genoeg data: niets', async () => {
    const { story, detailChart } = await import('../src/lib/detail.js')
    expect(story(null, true)).toBeNull(); expect(detailChart({ t: [1, 2] }, true)).toBeNull()
  })
})
