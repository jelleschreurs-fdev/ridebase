// Overzichtsgrafiek: verschillende cijfers op één as, als afwijking (%) van je eigen normaal over dezelfde periode.
// invert: voor cijfers waar lager beter is (rusthartslag), zodat "omhoog" overal "beter dan normaal" betekent.
export function relSeries (values, { invert = false } = {}) {
  const v = (values || []).map(x => (x == null || !isFinite(x) ? null : x)), ok = v.filter(x => x != null)
  if (ok.length < 2) return null
  const avg = ok.reduce((a, b) => a + b, 0) / ok.length
  if (!avg) return null
  return v.map(x => (x == null ? null : Math.round(((x - avg) / avg) * 100 * (invert ? -1 : 1) * 10) / 10))
}
