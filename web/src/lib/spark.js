// Mini-lijntje onder een cijfer: SVG-pad in een vak van W×H, optioneel met een band (bereik).
// keepGaps: lege waarden houden hun plaats op de x-as (true) of vallen weg (false).
export function spark (vals, { band = null, min = 2, keepGaps = true, W = 100, H = 26 } = {}) {
  const raw = (vals || []).map(x => x ?? null)
  const v = keepGaps ? raw : raw.filter(x => x != null)
  const ok = v.filter(x => x != null)
  if (ok.length < min || v.length < 2) return null
  const lo = Math.min(...ok, band?.[0] ?? Infinity), hi = Math.max(...ok, band?.[1] ?? -Infinity)
  const y = x => H - 3 - (x - lo) / ((hi - lo) || 1) * (H - 6)
  const pts = v.map((x, i) => x == null ? null : [(i / (v.length - 1) * W).toFixed(1), y(x).toFixed(1)]).filter(Boolean)
  return {
    W, H, d: 'M' + pts.map(p => p.join(' ')).join('L'),
    band: band ? { y: y(band[1]).toFixed(1), h: (y(band[0]) - y(band[1])).toFixed(1) } : null,
  }
}
