// Vloeiende lijn door punten zonder over te schieten (monotone kubische interpolatie, Fritsch–Carlson).
// De curve gaat exact door elk punt; pieken worden niet hoger of lager getekend dan de data.
// pts: [{ x, y }] met stijgende x. Geeft een SVG-pad ('M … C …').
const f = v => v.toFixed(1)

export function smoothPath (pts) {
  const n = pts.length
  if (!n) return ''
  if (n < 3) return 'M' + pts.map(p => `${f(p.x)} ${f(p.y)}`).join('L')
  const dx = [], m = [], t = new Array(n)
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1].x - pts[i].x; m[i] = (pts[i + 1].y - pts[i].y) / (dx[i] || 1) }
  t[0] = m[0]; t[n - 1] = m[n - 2]
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i] }
  }
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${f(pts[i].x + h)} ${f(pts[i].y + t[i] * h)} ${f(pts[i + 1].x - h)} ${f(pts[i + 1].y - t[i + 1] * h)} ${f(pts[i + 1].x)} ${f(pts[i + 1].y)}`
  }
  return d
}

// Vlak tussen de vloeiende lijn en een horizontale basislijn (bv. het gemiddelde).
export function areaPath (pts, baseY) {
  if (pts.length < 2) return ''
  return `${smoothPath(pts)}L${f(pts[pts.length - 1].x)} ${f(baseY)}L${f(pts[0].x)} ${f(baseY)}Z`
}

// Splits een reeks met gaten (null) in aaneengesloten stukken.
export function runs (pts) {
  const out = []; let cur = []
  for (const p of pts) { if (p == null) { if (cur.length) out.push(cur); cur = [] } else cur.push(p) }
  if (cur.length) out.push(cur)
  return out
}
