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
