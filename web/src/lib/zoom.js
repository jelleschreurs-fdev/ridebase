// Inzoomen op een onderdeel: hoeveel en waarheen de getekende fiets verschuift. Puur, getest.

/**
 * `scale`: hoeveel groter. `target`: waar het onderdeel in de kaart komt (fractie van breedte en hoogte).
 * `breakout`: hoeveel px de fiets links en boven buiten de kaart mag; rechts en onder knipt de kaart,
 * want daar staan het detailpaneel en de rest van de pagina.
 */
export const ZOOM = {
  desktop: { scale: 1.5, target: [0.38, 0.52], breakout: { left: 200, top: 40 } },
  mobile: { scale: 1.45, target: [0.5, 0.27], breakout: { left: 14, top: 30 } },
}

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)

/** Waar de linker- (of boven)rand van een vlak van grootte `size` mag liggen om het gebied [a, b] zo goed mogelijk te vullen. */
function edgeRange (a, b, size) {
  return size >= b - a ? [b - size, a] : [a, b - size]
}

/**
 * svg, spot en card zijn rechthoeken ({ left, top, width, height }) zoals getBoundingClientRect ze geeft,
 * gemeten zonder transform. Geeft schaal en verschuiving voor `translate(dx, dy) scale(z)`, oorsprong linksboven.
 *
 * Het onderdeel gaat zo dicht mogelijk naar het doelpunt, maar de fiets blijft het zichtbare gebied vullen:
 * de kaart plus de toegelaten uitbraak links en boven, nooit voorbij de rand van het scherm (`view`).
 */
export function zoomTransform ({ svg, spot, card, mobile = false, view = { left: 0, top: 0 } }) {
  const cfg = mobile ? ZOOM.mobile : ZOOM.desktop, z = cfg.scale
  const px = spot.left + spot.width / 2 - svg.left, py = spot.top + spot.height / 2 - svg.top
  const area = {
    left: Math.max(card.left - cfg.breakout.left, view.left), right: card.left + card.width,
    top: Math.max(card.top - cfg.breakout.top, view.top), bottom: card.top + card.height,
  }
  const wantLeft = card.left + card.width * cfg.target[0] - px * z
  const wantTop = card.top + card.height * cfg.target[1] - py * z
  const left = clamp(wantLeft, ...edgeRange(area.left, area.right, svg.width * z))
  const top = clamp(wantTop, ...edgeRange(area.top, area.bottom, svg.height * z))
  return { z, dx: Math.round(left - svg.left), dy: Math.round(top - svg.top), area }
}
