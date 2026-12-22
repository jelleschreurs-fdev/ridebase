import { describe, it, expect } from 'vitest'
import { relSeries } from '../src/lib/overview.js'

describe('relSeries', () => {
  it('rekent afwijking van het gemiddelde in procent', () => {
    expect(relSeries([90, 100, 110])).toEqual([-10, 0, 10])
  })
  it('keert om als lager beter is', () => {
    expect(relSeries([90, 100, 110], { invert: true })).toEqual([10, -0, -10])
  })
  it('laat gaten staan en weigert te weinig data', () => {
    expect(relSeries([100, null, 100])).toEqual([0, null, 0])
    expect(relSeries([5])).toBeNull()
    expect(relSeries([0, 0])).toBeNull()
  })
})
