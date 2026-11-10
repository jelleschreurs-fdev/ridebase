import { describe, it, expect } from 'vitest'
import { gear } from './fixtures/gear.js'
import { periodTotals, activityRow } from '../src/lib/training.js'

describe('training', () => {
  it('totalen: Garmin-belasting of schatting', () => {
    const rows = [{ key: 'a', duration_s: 600, distance_m: 5000, garmin: { training_load: 20 } }, { key: 'b', duration_s: 600 }]
    expect(periodTotals(rows, { missing: [{ key: 'b', estimate: 10 }] })).toEqual({ n: 2, dur: 1200, km: 5000, load: 30 })
  })
  it('lopen krijgt geen fiets, een rit wel met kleur en weer', () => {
    expect(activityRow({ kind: 'local', sport: 1, key: 'r', start: '2026-10-25T08:00:00Z' }, null, gear).bike).toBeNull()
    const row = activityRow({ kind: 'garmin', key: 'x', start: '2026-10-27T08:00:00Z', garmin: { id: '12', type: 'road_biking', name: 'Ochtendrit', training_load: 18 } }, null, gear)
    expect(row).toMatchObject({ name: 'Ochtendrit', load: 18, wx: '8° nat', color: '#E9ECF2' })
    expect(row.bike.id).toBe('road')
  })
})

import { weekGroups, weekSummary } from '../src/lib/training.js'
describe('weken', () => {
  const rows = [
    { key: '2026-11-09T17:00:00Z', kind: 'local', sport: 2, start: '2026-11-09T17:00:00Z', duration_s: 3000 },
    { key: '2026-11-08T08:00:00Z', kind: 'garmin', start: '2026-11-08T08:00:00Z', garmin: { type: 'road_biking', name: 'Ochtendrit', training_load: 18, duration_s: 1600 } },
    { key: '2026-11-04T17:00:00Z', kind: 'garmin', start: '2026-11-04T17:00:00Z', garmin: { type: 'indoor_cycling', training_load: 74, duration_s: 3600 } },
  ]
  const body = { missing: [{ key: '2026-11-09T17:00:00Z', estimate: 49 }] }
  it('groepeert per week, nieuwste eerst, met dagen en schatting apart', () => {
    const w = weekGroups(rows, body, null, { from: '2026-10-26', to: '2026-11-10' })
    expect(w.map(x => x.key)).toEqual(['2026-11-09', '2026-11-02', '2026-10-26'])
    expect(w[0]).toMatchObject({ n: 1, load: 0, est: 49 })
    expect(w[0].days[0]).toMatchObject({ label: 'ma', num: 9, est: 49 })
    expect(w[1]).toMatchObject({ n: 2, load: 92 })
    expect(w[1].days[6].keys).toEqual(['2026-11-08T08:00:00Z'])
    expect(w[1].lines[0].name).toBe('Ochtendrit')
    expect(w[2].n).toBe(0)
  })
  it('lege week krijgt een zin, geen nullen', () => {
    expect(weekSummary({ n: 0 })).toBe('Geen activiteiten')
    expect(weekSummary({ n: 2, dur: 5200, km: 0 })).toBe('2 activiteiten · 1u26')
  })
})
