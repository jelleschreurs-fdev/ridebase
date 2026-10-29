// Inzoomen op een onderdeel: de fiets draait licht in 3D zodat de kant met het onderdeel naar voren komt
// en uit de kaart steekt, terwijl de andere kant wegdraait en door de kaart wordt afgesneden. Puur, getest.

/**
 * `scale`: vergroting. `angle`: hoeveel graden de fiets draait. `perspective`: diepte in px (kleiner = sterker effect).
 * `target`: waar het onderdeel in de kaart komt, als fractie [x, y], voor een onderdeel achteraan (rear) of vooraan (front).
 * `breakout`: hoeveel px de naar voren gedraaide kant buiten de kaart mag; de andere kant knipt de kaart.
 *   Achteraan (links) is de paginamarge leeg; vooraan (rechts) ligt meestal een andere kaart, dus daar minder.
 */
export const ZOOM = {
  desktop: { scale: 1.5, angle: 14, perspective: 1600, target: { rear: [0.32, 0.52], front: [0.68, 0.52] }, breakout: { rear: 200, front: 90, top: 40 } },
  mobile: { scale: 1.4, angle: 9, perspective: 1200, target: { rear: [0.4, 0.27], front: [0.6, 0.27] }, breakout: { rear: 14, front: 14, top: 30 } },
}

const rad = d => d * Math.PI / 180
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)

/** Waar het ankerpunt mag liggen zodat een vlak met randen [anker + lo, anker + hi] het gebied [from, to] zo goed mogelijk vult. */
function fillRange (from, to, lo, hi) {
  return hi - lo >= to - from ? [to - hi, from - lo] : [from - lo, to - hi]
}

/**
 * Projectie van een punt dat na vergroting (dx, dy) px van de draaias ligt, bij rotateY(a) en perspectief p.
 * Positieve a duwt de rechterkant weg; negatieve a brengt de rechterkant naar voren.
 */
export function project (dx, dy, a, p) {
  const s = p / (p + dx * Math.sin(rad(a)))
  return [dx * Math.cos(rad(a)) * s, dy * s]
}

/**
 * svg, spot en card: rechthoeken ({ left, top, width, height }) zoals getBoundingClientRect ze geeft, zonder transform.
 * view: wat van het scherm zichtbaar is ({ left, right, top }).
 *
 * Geeft alles voor `transform-origin: ox oy; transform: translate(tx, ty) perspective(p) rotateY(angle) scale(z)`,
 * het gebied waarop geknipt wordt (`area`) en aan welke kant het onderdeel zit (`side`; het paneel komt aan de andere kant).
 */
export function zoomTransform ({ svg, spot, card, mobile = false, view = { left: 0, right: Infinity, top: 0 } }) {
  const cfg = mobile ? ZOOM.mobile : ZOOM.desktop, z = cfg.scale, p = cfg.perspective
  const ox = spot.left + spot.width / 2 - svg.left, oy = spot.top + spot.height / 2 - svg.top
  // de fiets rijdt naar rechts: rechts van het midden is vooraan
  const side = ox > svg.width / 2 ? 'front' : 'rear'
  const angle = side === 'front' ? -cfg.angle : cfg.angle
  const cardRight = card.left + card.width, cardBottom = card.top + card.height
  const top = Math.max(card.top - cfg.breakout.top, view.top)
  const area = side === 'front'
    ? { left: card.left, right: Math.min(cardRight + cfg.breakout.front, view.right), top, bottom: cardBottom }
    : { left: Math.max(card.left - cfg.breakout.rear, view.left), right: cardRight, top, bottom: cardBottom }

  // geprojecteerde randen van de fiets ten opzichte van het onderdeel
  const L = -ox * z, R = (svg.width - ox) * z, T = -oy * z, B = (svg.height - oy) * z
  const [xl] = project(L, 0, angle, p), [xr] = project(R, 0, angle, p)
  const near = side === 'front' ? R : L   // de kant die naar voren komt, is het hoogst
  const [, yt] = project(near, T, angle, p), [, yb] = project(near, B, angle, p)

  const tgt = cfg.target[side]
  const x = clamp(card.left + card.width * tgt[0], ...fillRange(area.left, area.right, xl, xr))
  const y = clamp(card.top + card.height * tgt[1], ...fillRange(area.top, area.bottom, yt, yb))
  return {
    z, angle, perspective: p, side, area,
    origin: [Math.round(ox), Math.round(oy)],
    tx: Math.round(x - (svg.left + ox)), ty: Math.round(y - (svg.top + oy)),
    spotAt: [Math.round(x), Math.round(y)],
  }
}
