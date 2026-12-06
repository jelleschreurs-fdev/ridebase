import { esc, fmtW } from './format.js'
import { rideBike, gearType } from './gear.js'

let artSeq = 0;
/* ---------- uitzicht van een fiets: altijd getekend, nooit een foto of logo ---------- */
export const LOOK_DEFAULT = { cockpit: "auto", frame_style: "diamond", stays: "", type: "road", type_set: false, frame: "#F2F4FB", accent: "#E2621E", tape: "#1A1C21", wheel_front: "deep", wheel_rear: "disc", brakes: "rim", accent_parts: ["decal"], rim_decal: "" };
const GEO = {
  tt: { RA: [-399, 70], HT: [420, 532], HB: [456, 422], seatTop: [-100, 470], seatCtrl: [-48, 250], saddle: [-146, 700], stayJoin: [-66, 290], stayCtrl: [-240, 210], bar: "tt",
    w: { seat: [58, 44], top: [46, 34], down: [80, 58], chain: [34, 20], stay: [24, 14], fork: [52, 22], post: [40, 32], head: [64, 60] } },
  aero: { RA: [-402, 70], HT: [394, 548], HB: [432, 412], seatTop: [-138, 500], seatCtrl: [-58, 240], saddle: [-196, 694], stayJoin: [-104, 372], stayCtrl: [-260, 230], bar: "drop",
    w: { seat: [50, 38], top: [38, 30], down: [62, 50], chain: [28, 18], stay: [20, 13], fork: [44, 22], post: [34, 28], head: [56, 52] } },
  road: { RA: [-404, 70], HT: [385, 562], HB: [429, 418], seatTop: [-146, 495], seatCtrl: [-73, 248], saddle: [-204, 692], stayJoin: [-128, 440], stayCtrl: [-266, 255], bar: "drop",
    w: { seat: [34, 30], top: [30, 26], down: [46, 40], chain: [24, 16], stay: [16, 12], fork: [36, 20], post: [27, 27], head: [50, 46] } },
};
const RIM = { deep: 80, mid: 50, shallow: 26 };
const hexRgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); const n = m ? parseInt(m[1], 16) : 0xF2F4FB; return [n >> 16, n >> 8 & 255, n & 255]; };
const mixC = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// zolang je het type van een fiets niet zelf koos, is het een racefiets
export const lookOf = bk => { const L = { ...LOOK_DEFAULT, ...(bk?.look || {}) }; if (!L.type_set) L.type = "road"; return L; };

export function bikeSvg(r, st, { gear: gearData = null, bike: forceBike = null, bikeMode = false, drawn = true } = {}) {
  const pw = fmtW(r.avg_power || r.garmin?.avg_power);
  const cad = st?.cadence?.filter(Boolean);
  // cadans uit de stromen van de rit, anders uit de samenvatting van Garmin
  const cadV = cad?.length ? cad.reduce((a, b) => a + b, 0) / cad.length : (r.cadence || r.garmin?.cadence);
  const cadAvg = cadV ? Math.round(cadV) + " rpm" : null;
  const bk = forceBike || rideBike(r, gearData), L = lookOf(bk), G = GEO[L.type] || GEO.tt;
  // ritkaart: elke fiets even groot als de 3D-racefiets (20% groter, midden tussen de assen 40 naar rechts en 8 omlaag);
  // in Materiaal (bikeMode) blijft de oorspronkelijke maat
  const big = !bikeMode;
  const s = big ? 0.384 : 0.32, ox = big ? 295.85 : 262, oy = big ? 268.5 : 256, W = 640, H = 392, id = `bk${++artSeq}`;
  const X = x => +(ox + x * s).toFixed(1), Y = y => +(oy - y * s).toFixed(1);
  const pt = (x, y) => `${X(x)} ${Y(y)}`;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const edge = (p0, c, p1, w0, w1, side, n = 14) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], y = u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1];
    const dx = 2 * u * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), dy = 2 * u * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
    const l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2 * side;
    return [x - dy / l * w, y + dx / l * w];
  });
  const ctube = (p0, c, p1, w0, w1 = w0) => `M${[...edge(p0, c, p1, w0, w1, 1), ...edge(p0, c, p1, w0, w1, -1).reverse()].map(p => pt(...p)).join("L")}Z`;
  const tube = (p0, p1, w0, w1 = w0) => ctube(p0, mid(p0, p1), p1, w0, w1);
  const circ = (c, rr, cls, extra = "") => `<circle class="${cls}" cx="${X(c[0])}" cy="${Y(c[1])}" r="${(rr * s).toFixed(1)}" ${extra}/>`;
  const BB = [0, 0], FA = [586, 70], { RA, HT, HB } = G;
  const up = [HT[0] - HB[0], HT[1] - HB[1]], ul = Math.hypot(...up), u1 = [up[0] / ul, up[1] / ul];
  const spacer = add(HT, [u1[0] * 18, u1[1] * 18]);
  // frame: [p0, controle, p1, breedte begin, breedte eind]
  // opbouw volgt je fiets: klassieke ruit of balkframe zonder zitbuis; achtervork hoog, verlaagd of geen
  const beam = L.frame_style === "beam";
  const stays = L.stays || (L.type === "road" ? "high" : beam ? "none" : "dropped");
  const seatTop = beam ? [-112, 462] : G.seatTop;
  const topA = beam ? [HT[0] - 6, HT[1] - 22] : [HT[0] + 4, HT[1] - 16], topB = beam ? seatTop : [seatTop[0] + 6, seatTop[1] - 14];
  const onSeat = t => { const u = 1 - t; return [u * u * 0 + 2 * u * t * G.seatCtrl[0] + t * t * seatTop[0], u * u * 10 + 2 * u * t * G.seatCtrl[1] + t * t * seatTop[1]]; };
  const join = beam ? add(seatTop, [14, -24]) : onSeat(stays === "high" ? .9 : .58);
  const F = {
    ...(stays !== "none" ? { stay: [join, mid(join, RA), RA, ...G.w.stay] } : {}),
    chain: [beam ? [-20, 8] : BB, beam ? mid([-20, 8], RA) : mid(BB, RA), RA, ...(beam ? [54, 26] : G.w.chain)],
    post: [seatTop, mid(seatTop, G.saddle), add(G.saddle, [0, -10]), ...G.w.post],
    ...(beam ? {} : { seat: [[0, 10], G.seatCtrl, seatTop, ...G.w.seat] }),
    top: beam ? [topA, add(mid(topA, topB), [0, 10]), topB, 74, 60]
              : [topA, add(mid(topA, topB), [0, L.type === "road" ? 0 : -8]), topB, ...G.w.top],
    down: beam ? [add(HB, [-4, 30]), [250, 150], [-6, 2], 96, 120]
               : [[14, 22], add(mid([14, 22], HB), [-14, 16]), add(HB, [-6, 12]), ...G.w.down],
    fork: [HB, add(mid(HB, FA), [6, 0]), FA, ...G.w.fork],
  };
  // kleuren van het frame: licht boven, donker onder, afgeleid van de kleur die je kiest
  const fc = L.frame, stops = [mixC(fc, "#DCE2F6", .55), mixC(fc, "#FFFFFF", .45), fc, mixC(fc, "#15171F", .3), mixC(fc, "#0C0D10", .55)];
  let gi = 0, grads = "";
  const shade = (p0, c, p1, w, colors = stops) => {
    const m = [.25 * p0[0] + .5 * c[0] + .25 * p1[0], .25 * p0[1] + .5 * c[1] + .25 * p1[1]];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy); let nx = -dy / l, ny = dx / l;
    if (ny < 0) { nx = -nx; ny = -ny; }
    const g = `${id}g${gi++}`;
    grads += `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${X(m[0] + nx * w / 2)}" y1="${Y(m[1] + ny * w / 2)}" x2="${X(m[0] - nx * w / 2)}" y2="${Y(m[1] - ny * w / 2)}">
      ${[0, .18, .42, .8, 1].map((o, i) => `<stop offset="${o}" stop-color="${colors[i]}"/>`).join("")}</linearGradient>`;
    return `url(#${g})`;
  };
  // één doorlopend verloop voor het hele frame: geen naden waar buizen samenkomen
  const FRAME_FILL = (() => { const g = `${id}ff`;
    grads += `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(740)}" x2="0" y2="${Y(-90)}">
      <stop offset="0" stop-color="${mixC(fc, "#FFFFFF", .38)}"/><stop offset=".32" stop-color="${mixC(fc, "#FFFFFF", .14)}"/>
      <stop offset=".68" stop-color="${fc}"/><stop offset="1" stop-color="${mixC(fc, "#0C0D10", .45)}"/></linearGradient>`;
    return `url(#${g})`; })();
  const part = (p0, c, p1, w0, w1 = w0, colors) => { const f = !colors || colors === stops ? FRAME_FILL : shade(p0, c, p1, Math.max(w0, w1), colors); return `<path d="${ctube(p0, c, p1, w0, w1)}" fill="${f}" stroke="${f}"/>`; };
  const acc = new Set(L.accent_parts || []), ac = L.accent;
  const accStops = [mixC(ac, "#FFFFFF", .5), mixC(ac, "#FFFFFF", .3), ac, mixC(ac, "#1E2026", .3), mixC(ac, "#0C0D10", .5)];
  // balkframe als volle vlakken: balk, brede onderbuis met trapasbehuizing, mast; licht van boven
  const bez = cmds => cmds.map(([c, ...ps]) => c + ps.map(p => pt(...p)).join(" ")).join("");
  const beamParts = beam ? (() => {
    const T = HT, B = HB;
    // onderbuis volgt de ronding van het voorwiel op een vaste afstand van de band
    const R = 372, arc = (a0, a1, r = R, n = 16) => Array.from({ length: n + 1 }, (_, i) => {
      const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [FA[0] + Math.cos(a) * r, FA[1] + Math.sin(a) * r]; });
    const front = arc(112, 197);
    const spine = `M${front.map(p => pt(...p)).join("L")}` + bez([["C", [170, -54], [96, -80], [48, -80]], ["C", [-4, -80], [-46, -64], [-50, -30]],
      ["L", [-42, 18]], ["C", [30, 140], [72, 300], [96, 382]], ["C", [108, 432], [80, 456], [20, 458]], ["L", add(B, [-30, 30])], ["Z"]]);
    const beamP = bez([["M", add(T, [10, 16])], ["C", add(T, [-150, 10]), [40, 528], [-92, 520]], ["C", [-126, 516], [-134, 474], [-104, 458]],
      ["C", [60, 452], [250, 448], [352, 452]], ["C", [384, 454], add(B, [-34, 20]), add(B, [-6, 10])], ["Z"]]);
    const mast = part([-96, 470], [-116, 590], add(G.saddle, [0, -10]), 58, 36, acc.has("seatpost") ? accStops : stops)
      + `<path d="${bez([["M", [-128, 500]], ["C", [-120, 540], [-70, 528], [-40, 524]], ["L", [-60, 470]], ["Z"]])}" fill="${FRAME_FILL}"/>`;
    const box = bez([["M", add(T, [-150, 14])], ["C", add(T, [-150, 52]), add(T, [-120, 58]), add(T, [-44, 56])], ["L", add(T, [-36, 16])], ["Z"]]);
    // romp: binnenrand van de open ruimte met een zachte schaduw, zodat balk en onderbuis één stuk lijken
    const inner = `M${pt(-42, 18)}C${pt(30, 140)} ${pt(72, 300)} ${pt(96, 382)}C${pt(108, 432)} ${pt(80, 456)} ${pt(20, 458)}`;
    return { spine: `<path d="${spine}" fill="${FRAME_FILL}" stroke="${FRAME_FILL}" stroke-width="2"/>`,
      beam: `<path d="${beamP}" fill="${FRAME_FILL}" stroke="${FRAME_FILL}" stroke-width="2"/>`, mast, box: `<path class="dark" d="${box}"/>`,
      seam: `<path d="${inner}" class="frame-rim" style="stroke:${mixC(fc, "#9FB2FF", .5)}"/>` };
  })() : null;
  const frame = ["stay", "chain"].filter(k => F[k]).map(k => part(...F[k])).join("")
    + (beam ? beamParts.mast + beamParts.spine + beamParts.beam + beamParts.box + beamParts.seam
            : part(...F.post, acc.has("seatpost") ? accStops : stops) + ["seat", "top", "down"].filter(k => F[k]).map(k => part(...F[k])).join(""))
    + part(...F.fork, acc.has("fork") ? accStops : stops)
    + part(HT, mid(HT, HB), HB, ...(beam ? [80, 74] : G.w.head)) + part(HT, mid(HT, spacer), spacer, 34)
    + circ(BB, 34, "", `fill="${FRAME_FILL}"`) + circ(RA, 18, "", `fill="${FRAME_FILL}"`) + circ(FA, 16, "", `fill="${FRAME_FILL}"`)
    + (beam ? "" : circ(seatTop, G.w.seat[1] * .62, "", `fill="${FRAME_FILL}"`) + circ(add(HT, [-4, -16]), G.w.top[0] * .55, "", `fill="${FRAME_FILL}"`) + circ(add(HB, [-4, 10]), G.w.down[1] * .55, "", `fill="${FRAME_FILL}"`))
;
  // wielen
  const ring = (c, ro, ri) => { const a = ro * s, b = ri * s, x = X(c[0]), y = Y(c[1]);
    return `M${x - a} ${y}a${a} ${a} 0 1 0 ${2 * a} 0a${a} ${a} 0 1 0 ${-2 * a} 0ZM${x - b} ${y}a${b} ${b} 0 1 1 ${2 * b} 0a${b} ${b} 0 1 1 ${-2 * b} 0Z`; };
  const sheen = (c, rr, a0, a1) => `M${pt(c[0] + Math.cos(a0) * rr, c[1] + Math.sin(a0) * rr)}A${rr * s} ${rr * s} 0 0 1 ${pt(c[0] + Math.cos(a1) * rr, c[1] + Math.sin(a1) * rr)}`;
  const spokes = (c, inner, n) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2;
    return `M${pt(c[0] + Math.cos(a) * 22, c[1] + Math.sin(a) * 22)}L${pt(c[0] + Math.cos(a + .12) * inner, c[1] + Math.sin(a + .12) * inner)}`;
  }).join("");
  const rimC = acc.has("rims") ? mixC(ac, "#111215", .35) : null;
  const tire = c => `<path fill="url(#${id}t)" fill-rule="evenodd" d="${ring(c, 337, 309)}"/>
      ${circ(c, 330, "", 'fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="1 1.6"')}
      ${circ(c, 318, "", 'fill="none" stroke="#5E626B" stroke-opacity=".22" stroke-width="2.2"')}
      <path class="tire-glint" d="${sheen(c, 334, 2.25, 1.35)}"/>${circ(c, 337, "tire-hi")}`;
  const hub = (c, r0 = 24) => `${circ(c, r0 + 16, "", `fill="url(#${id}m)" stroke="#111215" stroke-width=".8"`)}${circ(c, r0 + 4, "", 'fill="none" stroke="#5C616B" stroke-width="1"')}${circ(c, r0 - 8, "", `fill="url(#${id}m)" stroke="#111215" stroke-width=".6"`)}`;
  const valve = (c, inner) => `<path class="metal" d="${tube(add(c, [Math.cos(1.9) * (inner - 2), Math.sin(1.9) * (inner - 2)]), add(c, [Math.cos(1.9) * (inner - 34), Math.sin(1.9) * (inner - 34)]), 6)}"/>`;
  const wheel = (c, kind) => {
    if (kind === "disc") return `${circ(c, 311, "", `fill="url(#${id}d)"`)}${circ(c, 311, "", `fill="url(#${id}cf)"`)}<path class="sheen" d="${sheen(c, 250, 2.3, 1.2)}"/><path class="sheen soft" d="${sheen(c, 170, 2.6, 1.6)}"/>${circ(c, 298, "", 'fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="1"')}${tire(c)}`;
    const depth = RIM[kind] || 50, inner = 311 - depth;
    return `<path class="spokes" d="${spokes(c, inner, kind === "shallow" ? 24 : 20)}"/>
      <path fill="${rimC || `url(#${id}r)`}" fill-rule="evenodd" d="${ring(c, 311, inner)}"/>
      ${rimC ? "" : `<path fill="url(#${id}cf)" fill-rule="evenodd" d="${ring(c, 311, inner)}"/>`}
      <path class="rim-glint" d="${sheen(c, 311 - depth * .45, 2.4, 1.25)}" style="stroke-width:${(depth * .22 * s).toFixed(1)}"/>
      ${circ(c, inner + 4, "", `fill="none" stroke="#9AA0AA" stroke-opacity=".5" stroke-width="1.1" stroke-dasharray="1.1 ${((2 * Math.PI * (inner + 4) * s) / (kind === "shallow" ? 24 : 20) - 1.1).toFixed(2)}"`)}
      ${circ(c, inner - 1, "", 'fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".7"')}
      ${L.rim_decal ? circ(c, 311 - depth / 2, "", `fill="none" stroke="${L.rim_decal}" stroke-opacity=".5" stroke-width="${(depth * .16 * s).toFixed(1)}" stroke-dasharray="${(180 * s).toFixed(1)} ${(80 * s).toFixed(1)}"`) : ""}
      ${circ(c, inner + 1, "", 'fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1"')}${valve(c, inner)}${tire(c)}`;
  };
  const disc = L.brakes === "disc";
  // schijven zitten aan de andere kant van de fiets: iets doorzichtig, achter de cassette
  const rotor = c => disc ? `<g opacity=".6">${circ(c, 76, "", `fill="none" stroke="url(#${id}m)" stroke-width="${(26 * s).toFixed(1)}"`)}
      ${circ(c, 76, "", 'fill="none" stroke="#1E2026" stroke-opacity=".55" stroke-width="2.4" stroke-dasharray="1.4 2.2"')}
      ${Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + .3; return `<path class="metal" d="${tube(add(c, [Math.cos(a) * 26, Math.sin(a) * 26]), add(c, [Math.cos(a + .35) * 64, Math.sin(a + .35) * 64]), 8, 6)}"/>`; }).join("")}</g>` : "";
  // remmen
  const stayPt = t => { const [p0, c, p1] = F.stay || F.chain, u = 1 - t; return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]; };
  const rearRim = stayPt(.45), frontBrake = disc ? add(FA, [-62, 70]) : add(HB, [26, -38]);
  const brakes = disc
    ? `<path class="dark" d="${tube(add(FA, [-80, 52]), add(FA, [-46, 92]), 26, 20)}${tube(add(RA, [52, 58]), add(RA, [86, 34]), 24, 18)}"/>`
    : `<path class="metal" d="${tube(add(HB, [6, -20]), add(HB, [44, -60]), 14, 9)}${tube(add(rearRim, [-10, 18]), add(rearRim, [-30, -22]), 13, 9)}"/>`;
  // stuur
  const S = add(spacer, [92, 6]);
  let cockpit, cockpitAnchor, padAnchor;
  const bar = L.cockpit && L.cockpit !== "auto" ? L.cockpit : G.bar;
  if (bar === "tt") {
    // tijdritstuur vanaf de bovenkant van het balhoofd: pen, basisbar met remgrepen, steunen, kussens, extensions
    const Q = d => add(spacer, d);
    const padStops = [mixC(L.tape, "#FFFFFF", .4), mixC(L.tape, "#FFFFFF", .2), L.tape, mixC(L.tape, "#0C0D10", .3), mixC(L.tape, "#0C0D10", .5)];
    cockpit = `<path class="dark" d="${tube(Q([-6, 0]), Q([74, 12]), 36, 32)}"/>
      <path class="dark" d="${tube(Q([64, 10]), Q([158, 6]), 28, 24)}${ctube(Q([156, 6]), Q([206, 4]), Q([212, -48]), 24, 16)}"/>
      <path class="dark" d="${ctube(Q([204, -30]), Q([220, -70]), Q([214, -112]), 9, 6)}"/>
      <path class="metal" d="${tube(Q([30, 16]), Q([30, 98]), 13)}${tube(Q([104, 12]), Q([104, 98]), 13)}"/>
      ${part(Q([-14, 106]), Q([56, 112]), Q([124, 106]), 22, 22, padStops)}
      <path class="dark" d="${ctube(Q([40, 96]), Q([210, 98]), Q([300, 140]), 22, 18)}${tube(Q([298, 138]), Q([322, 176]), 18, 13)}"/>
      <path class="dark" d="${tube(Q([320, 172]), Q([328, 198]), 12, 10)}"/>`;
    cockpitAnchor = Q([190, 4]); padAnchor = Q([56, 120]);
  } else {
    const tape = L.tape, tapeStops = [mixC(tape, "#FFFFFF", .45), mixC(tape, "#FFFFFF", .25), tape, mixC(tape, "#0C0D10", .3), mixC(tape, "#0C0D10", .5)];
    const P = d => add(S, d);
    cockpit = `<path class="dark" d="${tube(spacer, S, 30, 26)}"/>
      ${part(P([-8, 0]), P([20, 2]), P([46, 2]), 24, 24, tapeStops)}
      ${part(P([44, 2]), P([118, 0]), P([96, -72]), 24, 24, tapeStops)}
      ${part(P([96, -72]), P([84, -116]), P([28, -118]), 24, 24, tapeStops)}
      <path fill="url(#${id}wrap)" d="${ctube(P([10, 2]), P([30, 2]), P([46, 2]), 24)}${ctube(P([44, 2]), P([118, 0]), P([96, -72]), 24)}${ctube(P([96, -72]), P([84, -116]), P([28, -118]), 24)}"/>
      <path class="dark" d="M${[[40, 0], [52, 34], [74, 44], [88, 34], [80, 4]].map(d => pt(...P(d))).join("L")}Z"/>
      <path class="dark" d="${ctube(P([80, 14]), P([104, -24]), P([94, -64]), 9, 6)}"/>`;
    cockpitAnchor = P([4, 4]); padAnchor = P([104, -40]);
  }
  const sad = G.saddle, saddle = `M${[[-146, 2], [-114, 24], [-4, 22], [76, 4], [120, -4], [128, -10], [116, -16], [102, -16], [-14, -14], [-84, -16], [-134, -18]].map(d => pt(...add(sad, d))).join("L")}Z`;
  const crank = [128, -112];
  const spider = Array.from({ length: 4 }, (_, i) => tube([0, 0], [Math.cos(i * Math.PI / 2 + .5) * 86, Math.sin(i * Math.PI / 2 + .5) * 86], 26, 16)).join("");
  const ground = Y(70 - 336);
  // hotspots op de juiste plek voor dit type fiets
  const AT = {
    frame: [.25 * topA[0] + .5 * mid(topA, topB)[0] + .25 * topB[0], (topA[1] + topB[1]) / 2 - 4], cockpit: cockpitAnchor, armpads: padAnchor,
    saddle: add(sad, [20, 18]), wheel_front: add(FA, [-146, 90]), wheel_rear: add(RA, [-150, 180]),
    tire_front: add(FA, [-228, 228]), tire_rear: add(RA, [-161, 280]), brake_pads: frontBrake,
    crankset: [0, 0], chainrings: [-70, 80], pedals: add(crank, [24, 0]), cleats: add(crank, [52, -18]), chain: [-200, 113],
    cassette: RA, shifting: add(RA, [14, -88]), trainer_cassette: add(RA, [-80, 92]), trainer: [RA[0], -266],
  };
  const used = {};
  const hotspots = (bk?.components || []).filter(c => !c.retired).map(c => {
    const t = gearType(gearData, c.part); if (!t) return "";
    const n = used[c.part] = (used[c.part] || 0) + 1;
    const a = AT[c.part] || t.at, hx = X(a[0]) + (n - 1) * 18, hy = Y(a[1]);
    const cs = gearData.stats?.[c.id] || {};
    return `<g class="hs ${cs.status || "ok"}" data-comp="${c.id}" data-part="${esc(c.part)}" data-n="${n}" tabindex="0" role="button" aria-label="${esc(t.label)}: ${esc(c.name || "")} ${cs.km ?? 0} km" transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)})"><circle class="hs-hit" r="14"/><circle class="hs-ring" r="8"/><circle class="hs-dot" r="3"/></g>`;
  }).join("");
  const SX = 142;
  const LY = big ? 341 : ground;   // cadans en vermogen blijven op hun vaste hoogte onderaan
  const pedal = [X(crank[0] + 24), Y(crank[1])], bbP = [X(-80), Y(-80)];
  const label = { tt: "Tijdritfiets", aero: "Aero racefiets", road: "Racefiets" }[L.type] || "Fiets";
  return `<svg class="art${drawn ? "" : " draw"}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${label}${bk ? ` ${esc(bk.name)}` : ""} met de kerncijfers van de rit">
    <defs>
      <radialGradient id="${id}d" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#3A3D45"/><stop offset=".7" stop-color="#1E2026"/><stop offset="1" stop-color="#111215"/></radialGradient>
      <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E3036"/><stop offset="1" stop-color="#111215"/></linearGradient>
      <linearGradient id="${id}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1F2F4"/><stop offset="1" stop-color="#7F848E"/></linearGradient>
      <radialGradient id="${id}t" cx=".5" cy=".5" r=".5"><stop offset=".9" stop-color="#1D1E22"/><stop offset=".95" stop-color="#111215"/><stop offset="1" stop-color="#08090B"/></radialGradient>
      <linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3E424B"/><stop offset=".45" stop-color="#1E2026"/><stop offset="1" stop-color="#0C0D10"/></linearGradient>
      <linearGradient id="${id}sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34363C"/><stop offset=".5" stop-color="#1A1C21"/><stop offset="1" stop-color="#0C0D10"/></linearGradient>
      <pattern id="${id}wrap" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(55)"><rect width="5" height="5" fill="none"/><rect width="1.1" height="5" fill="#000" fill-opacity=".22"/></pattern>
      <filter id="${id}soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
      <!-- één belichting over het hele frame: buizen en verbindingen lopen in elkaar over -->
      <filter id="${id}bevel" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="h"/>
        <feDiffuseLighting in="h" surfaceScale="4" diffuseConstant="1.15" lighting-color="#ffffff" result="d"><feDistantLight azimuth="245" elevation="52"/></feDiffuseLighting>
        <feComponentTransfer in="d" result="d2"><feFuncR type="linear" slope=".55" intercept=".5"/><feFuncG type="linear" slope=".55" intercept=".5"/><feFuncB type="linear" slope=".55" intercept=".52"/></feComponentTransfer>
        <feBlend in="SourceGraphic" in2="d2" mode="multiply" result="shade"/>
        <feSpecularLighting in="h" surfaceScale="4" specularConstant="1" specularExponent="26" lighting-color="#ffffff" result="sp"><feDistantLight azimuth="245" elevation="40"/></feSpecularLighting>
        <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/>
        <feComposite in="shade" in2="sp2" operator="arithmetic" k1="0" k2="1" k3=".7" k4="0" result="lit"/>
        <feComposite in="lit" in2="SourceAlpha" operator="in"/>
      </filter>
      <clipPath id="${id}cc"><rect x="${SX - 24}" y="0" width="${W}" height="${H}"/></clipPath>
      <filter id="${id}sil" x="-10%" y="-50%" width="120%" height="200%"><feColorMatrix type="matrix" values="0 0 0 0 .02  0 0 0 0 .03  0 0 0 0 .14  0 0 0 .75 0"/><feGaussianBlur stdDeviation="2.2 1.2"/></filter>
      <filter id="${id}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix type="saturate" values="0"/></filter>
      <pattern id="${id}cf" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="2" fill="#fff" fill-opacity=".045"/><rect x="2" y="2" width="2" height="2" fill="#fff" fill-opacity=".045"/></pattern>
      <clipPath id="${id}fc">FRAMECLIP</clipPath>
      <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="${id}rm" maskUnits="userSpaceOnUse" x="0" y="${ground}" width="${W}" height="${H}"><rect x="${SX - 24}" y="${ground}" width="${W}" height="${(130 * s * 3).toFixed(0)}" fill="url(#${id}fade)"/></mask>
      <linearGradient id="${id}fl" gradientUnits="userSpaceOnUse" x1="90" x2="620" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".2" stop-color="#fff" stop-opacity=".4"/><stop offset=".8" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      GRADS
    </defs>
    <ellipse cx="${X(120)}" cy="${Y(260)}" rx="300" ry="190" fill="url(#${id}s)"/>
    <g mask="url(#${id}rm)"><use href="#${id}b" transform="matrix(1 0 0 -1 0 ${2 * ground})"/></g>
    <path class="floor" stroke="url(#${id}fl)" d="M90 ${ground}H620"/>
    <g class="cast" clip-path="url(#${id}cc)"><use href="#${id}b" filter="url(#${id}sil)" transform="translate(0 ${ground}) skewX(-48) scale(1 .11) translate(0 ${-ground})"/></g>
    <ellipse class="shadow" cx="${X(93)}" cy="${ground + 1}" rx="${(620 * s).toFixed(0)}" ry="5"/>
    <g class="contacts"><ellipse class="contact" cx="${X(RA[0])}" cy="${ground}" rx="${(150 * s).toFixed(0)}" ry="3"/><ellipse class="contact" cx="${X(FA[0])}" cy="${ground}" rx="${(150 * s).toFixed(0)}" ry="3"/>
    <ellipse class="contact core" cx="${X(RA[0])}" cy="${ground}" rx="${(60 * s).toFixed(0)}" ry="1.6"/><ellipse class="contact core" cx="${X(FA[0])}" cy="${ground}" rx="${(60 * s).toFixed(0)}" ry="1.6"/></g>
    <g class="bike" id="${id}b">
      <g class="far-side" opacity=".55">
        <path fill="#0C0D10" d="${ctube([0, 0], [-60, 40], [-crank[0], -crank[1]], 30, 22)}"/>
        <path fill="#0C0D10" d="${tube([-crank[0] - 28, -crank[1] + 4], [-crank[0] + 26, -crank[1] + 4], 16, 12)}"/>
      </g>
      <g class="wheel">
        ${wheel(RA, L.wheel_rear)}${rotor(RA)}
        ${[54, 47, 41, 35, 30, 25].map((r, i) => circ(RA, r, "", `fill="${i ? "none" : `url(#${id}m)`}" stroke="${i % 2 ? "#5C616B" : "#C7CBD2"}" stroke-width="${i ? 1.4 : 1}" ${i ? 'stroke-dasharray="1 1.1"' : ""}`)).join("")}
        ${circ(RA, 14, "", 'fill="#4A4E57"')}
      </g>
      <g class="wheel">${wheel(FA, L.wheel_front)}${rotor(FA)}${hub(FA)}${circ(FA, 40, "", 'fill="none" stroke="#fff" stroke-opacity=".18" stroke-width=".8"')}</g>
      <g class="frame" stroke-width="3" stroke-linejoin="round" filter="url(#${id}bevel)">${frame}
      ${acc.has("decal") ? (beam ? `<path style="fill:${ac}" d="${ctube([100, 30], [124, 62], [150, 96], 26)}"/><path style="fill:${ac}" d="${ctube([164, 116], [174, 130], [186, 146], 26)}"/>`
        : `<path style="fill:${ac}" d="${ctube([150, 140], [185, 176], [222, 210], G.w.down[0] * .38)}"/><path style="fill:${ac}" d="${ctube([238, 226], [252, 240], [268, 254], G.w.down[0] * .38)}"/>`) : ""}</g>
      <g clip-path="url(#${id}fc)"><rect x="0" y="0" width="${W}" height="${H}" filter="url(#${id}grain)" opacity=".08"/></g>
      ${brakes}
      <path class="cable" d="M${pt(...add(S, [30, -10]))}C${pt(...add(S, [60, -90]))} ${pt(...add(HT, [40, -40]))} ${pt(...add(HT, [-20, -40]))}"/>
      <g class="cockpit">${cockpit}</g>
      <path class="metal-line" d="M${pt(...add(sad, [-70, -14]))}L${pt(...add(sad, [-10, -28]))}L${pt(...add(sad, [80, -12]))}"/>
      <path d="${saddle}" fill="url(#${id}sd)" stroke="#0C0D10" stroke-width=".6"/>
      <path class="saddle-hi" d="M${pt(...add(sad, [-120, 18]))}C${pt(...add(sad, [-60, 24]))} ${pt(...add(sad, [20, 22]))} ${pt(...add(sad, [90, 6]))}"/>
      <g class="drive">
        ${(() => {
          // achterderailleur zoals hij hangt: hanger onder de as, schuin parallellogram, kooi met twee wieltjes, ketting in S
          const U = add(RA, [24, -72]), D = add(RA, [10, -146]), pr = 12;
          const around = (c, a0, a1, r = pr + 2, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
          const top = [[0, 108], add(RA, [0, 42])];
          const sPath = [add(RA, [2, -42]), ...around(U, 120, 250), ...around(D, 50, -95), [-4, -108]];
          const line = pts => "M" + pts.map(q => pt(...q)).join("L");
          const chain = line(top) + line(sPath);
          const B = add(RA, [-12, -34]), Pk = add(RA, [14, -62]);
          const cageDir = [D[0] - U[0], D[1] - U[1]], cl = Math.hypot(...cageDir), n = [-cageDir[1] / cl, cageDir[0] / cl], hw = 17;
          const cage = `M${pt(U[0] + n[0] * hw, U[1] + n[1] * hw)}A${(hw * s).toFixed(1)} ${(hw * s).toFixed(1)} 0 0 1 ${pt(U[0] - n[0] * hw, U[1] - n[1] * hw)}L${pt(D[0] - n[0] * hw, D[1] - n[1] * hw)}A${(hw * s).toFixed(1)} ${(hw * s).toFixed(1)} 0 0 1 ${pt(D[0] + n[0] * hw, D[1] + n[1] * hw)}Z`;
          const pulley = c => circ(c, pr, "", 'fill="#1A1B1F" stroke="#B4B8C0" stroke-width="1.3" stroke-dasharray=".9 1.2"') + circ(c, 6, "", `fill="url(#${id}m)"`) + circ(c, 2.2, "", 'fill="#2A2C31"');
          return `<path class="chain-base" d="${chain}"/><path class="chain-link" d="${chain}"/>
          <g class="derailleur">
            <path fill="url(#${id}k)" stroke="#0C0D10" stroke-width=".6" d="${tube(RA, add(RA, [-10, -30]), 16, 12)}"/>
            ${circ(B, 13, "", `fill="url(#${id}k)" stroke="#0C0D10" stroke-width=".6"`)}${circ(B, 4, "", `fill="url(#${id}m)"`)}
            <path fill="url(#${id}k)" stroke="#0C0D10" stroke-width=".6" d="${tube(add(B, [4, 4]), add(Pk, [2, 4]), 15, 13)}"/>
            <path fill="url(#${id}m)" opacity=".85" d="${tube(add(B, [2, -6]), add(Pk, [-2, -6]), 7, 6)}"/>
            ${circ(Pk, 11, "", `fill="url(#${id}k)" stroke="#0C0D10" stroke-width=".6"`)}
            <path d="${cage}" fill="url(#${id}k)" fill-opacity=".55" stroke="#0C0D10" stroke-width=".7"/>
            ${pulley(U)}${pulley(D)}
            <path d="${cage}" fill="none" stroke="#C7CBD2" stroke-opacity=".35" stroke-width=".6"/>
          </g>`; })()}
        <circle class="chainring" cx="${X(0)}" cy="${Y(0)}" r="${(102 * s).toFixed(1)}"/>
        <circle class="teeth" cx="${X(0)}" cy="${Y(0)}" r="${(108 * s).toFixed(1)}"/>
        ${circ(BB, 92, "", 'fill="none" stroke="#3E424B" stroke-width="1"')}
        <path class="chain-base" d="${sheen(BB, 106, 2.0, 1.0)}"/><path class="chain-link" d="${sheen(BB, 106, 2.0, 1.0)}"/>
        <path fill="url(#${id}k)" d="${spider}"/>
        ${Array.from({ length: 4 }, (_, i) => { const a = i * Math.PI / 2 + .5; return circ([Math.cos(a) * 80, Math.sin(a) * 80], 5, "", `fill="url(#${id}m)"`); }).join("")}
        <path fill="url(#${id}k)" stroke="#0C0D10" stroke-width=".6" d="${ctube([0, 0], [60, -40], crank, 32, 22)}"/>
        <path class="crank-hi" d="${edge([0, 0], [60, -40], crank, 18, 12, 1).map((p, i) => (i ? "L" : "M") + pt(...p)).join("")}"/>
        <path fill="url(#${id}k)" stroke="#0C0D10" stroke-width=".6" d="${tube([crank[0] - 26, crank[1] - 4], [crank[0] + 30, crank[1] - 4], 18, 14)}"/>
        <path class="metal" d="${tube([crank[0] - 12, crank[1] + 6], [crank[0] + 18, crank[1] + 6], 6)}"/>
        ${circ(BB, 18, "", `fill="url(#${id}m)" stroke="#111215" stroke-width=".8"`)}${circ(BB, 7, "", 'fill="#4A4E57"')}
      </g>
    </g>
    <g class="hotspots">${hotspots}</g>
    <g class="marks"><path class="mark" d="M${X(RA[0]) - 6} ${Y(RA[1])}h12M${X(FA[0]) - 6} ${Y(FA[1])}h12"/></g>
    ${!bikeMode ? `<path class="call${pw ? "" : " none"}" data-from="pedals" d="M${pedal[0] + 4} ${pedal[1] + 6} L${pedal[0] + 40} ${LY + 30} L380 ${LY + 30}"/><text x="386" y="${LY + 34}"${pw ? "" : ' class="none"'}>${pw ? `${pw}${r.np ? `  NP ${Math.round(r.np)}` : ""}` : "–"}</text><text class="lbl" x="386" y="${LY + 48}">${pw ? "gem. vermogen" : "vermogen niet gemeten"}</text>` : ""}
    ${!bikeMode ? `<path class="call${cadAvg ? "" : " none"}" data-from="crankset" d="M${bbP[0]} ${bbP[1]} L${X(-150)} ${LY + 30} L${SX + 70} ${LY + 30}"/><text x="${SX}" y="${LY + 34}"${cadAvg ? "" : ' class="none"'}>${cadAvg || "–"}</text><text class="lbl" x="${SX}" y="${LY + 48}">${cadAvg ? "cadans" : "cadans niet gemeten"}</text>` : ""}
  </svg>`.replace("GRADS", grads).replace("FRAMECLIP", frame.replace(/<circle[^>]*class="ao"[^>]*\/>/g, ""));
}
export { SHOE_COLORS, shoeColors } from './shoeColors.js'
import { shoeColors } from './shoeColors.js'

/* ---------- loopschoen, getekend ----------
   Eigen ontwerp in de geest van moderne racers: hoge, gelaagde tussenzool met een golvende overgang, rocker,
   uitlopende hiel en hielflap, gebreide bovenkant met ripstop en perforatie. Geen merknaam, logo of merkvorm.
   Lokale maten: hiel op x 0, grond op y 0, omhoog negatief; lengte ~ 475. Driekwartzicht: de neus draait naar
   de kijker, dus je ziet de rijg met beide oogjesrijen, de kraag van binnen en de rand van het zoolplatform. */
const SH = {
  mid: "M-12 -14 C-18 -36 -8 -70 6 -90 C10 -96 18 -98 28 -96 C120 -86 220 -72 300 -64 C360 -58 420 -56 452 -58 C470 -60 480 -52 478 -42 C476 -32 466 -27 452 -23 C420 -10 380 -2 330 0 L70 0 C34 0 4 -2 -12 -14 Z",
  ledge: "M150 -80 C220 -72 300 -66 360 -62 C410 -60 446 -62 462 -62 C470 -62 474 -58 472 -54 C468 -56 456 -57 452 -58 C420 -56 360 -58 300 -64 C240 -70 190 -76 150 -80 Z",
  low: "M-7 -36 C40 -34 110 -20 190 -22 C260 -24 320 -46 384 -48 C424 -49 452 -44 474 -46 C472 -34 464 -28 452 -24 C420 -10 380 -2 330 0 L70 0 C36 0 8 -4 -4 -16 C-6 -24 -7 -31 -7 -38 Z",
  sole: "M70 0 L330 0 C380 -2 420 -10 452 -24 L456 -21 C424 -6 382 3 330 4 L70 4 C36 4 2 1 -13 -10 L-12 -14 C4 -2 34 0 70 0 Z",
  upper: "M28 -96 C18 -120 14 -150 16 -172 C16 -184 10 -194 0 -204 C12 -208 30 -200 40 -188 C60 -176 90 -170 116 -172 C140 -174 156 -186 172 -192 C186 -196 198 -190 202 -178 C268 -152 332 -132 386 -114 C434 -104 462 -92 471 -76 C475 -66 469 -58 456 -58 C420 -56 360 -58 300 -64 C220 -72 120 -86 28 -96 Z",
  lining: "M24 -170 C50 -156 76 -148 104 -148 C130 -148 150 -156 168 -166 C152 -178 136 -176 116 -174 C90 -172 62 -178 40 -188 C34 -182 28 -176 24 -170 Z",
  collar: "M22 -170 C50 -155 76 -147 104 -147 C130 -147 150 -155 170 -165",
  heel: "M28 -96 C18 -120 14 -146 18 -162 C46 -152 72 -132 94 -110 C106 -99 118 -92 130 -88 C96 -90 60 -93 28 -96 Z",
  toe: "M456 -58 C468 -60 472 -66 470 -74 C460 -90 440 -100 418 -104 C424 -90 428 -74 432 -60 C442 -58 450 -58 456 -58 Z",
  tongue: "M168 -158 C170 -176 180 -190 196 -192 C206 -193 212 -186 212 -176 L218 -150 L176 -146 Z",
  tongueSide: "M160 -158 C161 -180 174 -198 194 -200 C208 -201 216 -190 216 -178 L222 -150 L218 -150 L212 -176 C212 -186 206 -193 196 -192 C180 -190 170 -176 168 -158 Z",
  bed: "M200 -160 L378 -98 L386 -110 L208 -172 Z",
  tab: "M14 -186 C10 -194 4 -200 -2 -204",
  cup: "M6 -90 C8 -104 16 -114 32 -116 C72 -114 112 -102 152 -84 C120 -86 62 -92 28 -96 C18 -98 10 -96 6 -90 Z",
  insole: "M24 -100 C120 -90 220 -76 300 -68 C360 -62 420 -60 450 -62 C458 -62 458 -54 450 -54 C420 -52 360 -54 300 -58 C220 -66 120 -80 24 -90 C17 -91 17 -99 24 -100 Z",
  wave1: "M2 -48 C60 -44 120 -32 190 -34 C262 -36 320 -58 386 -60 C424 -61 450 -58 472 -60",
  wave2: "M8 -64 C70 -60 130 -48 200 -48 C268 -48 326 -62 388 -62 C424 -62 450 -60 468 -62",
};
// zool ~14% lager, bovenkant ~18% hoger: dichter bij de verhouding van een echte loopschoen
const ry = y => y >= -100 ? y * .86 : -86 + (y + 100) * 1.18;
const R = d => d.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, (m, x, y) => `${x} ${+ry(+y).toFixed(1)}`);
// het buitensilhouet voor iconen en lege staat (zelfde schoen, zonder detail)
export const SHOE = { upper: R(SH.upper), mid: R(SH.mid), collar: R(SH.collar), sole: R(SH.sole), box: "-14 -224 500 232" };
export const fmtPace = (s, m) => s && m > 200 ? (p => `${Math.floor(p / 60)}:${String(Math.round(p % 60)).padStart(2, "0")} /km`)(s / (m / 1000)) : null;

function drawShoe(id, C, dim = 0) {
  const ink = "#1C1E2A";
  const sh = (c, t) => mixC(c, ink, t), li = (c, t) => mixC(c, "#ffffff", t);
  const accLow = sh(C.accent, .18), rimLo = sh(C.rim, .34);
  // oogjes: buitenrij (dichtbij) en binnenrij (verder, iets kleiner)
  const L = [0, 1, 2, 3, 4, 5].map(i => { const t = i / 5.4; return [202 + 176 * t, -160 + 62 * t] });
  const M = [0, 1, 2, 3, 4, 5].map(i => { const t = i / 5.4; return [208 + 174 * t, -170 + 62 * t] });
  // veters als platte, geweven linten: licht gebogen over de tong, smaller waar ze in het oogje verdwijnen,
  // met een zachte schaduw eronder, een donkere zijkant, een lichte rug en een fijne weefstreep
  const ribbon = (a, b, w) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    const bend = -3.2, pts = [], back = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, arch = Math.sin(Math.PI * t), ww = w * (.62 + .38 * arch) / 2;
      const cx = a[0] + dx * t + nx * bend * arch, cy = a[1] + dy * t + ny * bend * arch;
      pts.push([cx + nx * ww, cy + ny * ww]); back.push([cx - nx * ww, cy - ny * ww]);
    }
    const f = p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const mid = Array.from({ length: 9 }, (_, i) => { const t = i / 8, arch = Math.sin(Math.PI * t); return [a[0] + dx * t + nx * bend * arch, a[1] + dy * t + ny * bend * arch] });
    return { d: `M${pts.map(f).join("L")}L${back.reverse().map(f).join("L")}Z`, c: `M${mid.map(f).join("L")}`, hi: `M${mid.map(p => f([p[0] - nx * w * .18, p[1] - ny * w * .18])).join("L")}` };
  };
  const lace = (a, b, over) => {
    const r = ribbon(a, b, 7.2), base = over ? C.accent : accLow;
    return `<path d="${r.d}" fill="#000" fill-opacity=".38" transform="translate(1.6 2.4)" filter="url(#${id}b2)"/>
      <path d="${r.d}" fill="${sh(base, .38)}"/><path d="${r.c}" fill="none" stroke="${base}" stroke-width="4.4" stroke-linecap="butt"/>
      <path d="${r.hi}" fill="none" stroke="${li(base, .6)}" stroke-width="1.3" stroke-opacity=".9"/>
      <path d="${r.c}" fill="none" stroke="${sh(base, .3)}" stroke-width=".7" stroke-dasharray="1.2 1.8" stroke-opacity=".7"/>`;
  };
  let laces = "";
  // zonder strik: bovenaan een rechte brug tussen de eerste twee oogjes
  laces += lace(M[0], L[0], true);
  for (let i = 0; i < 5; i++) laces += lace(M[i], L[i + 1], false) + lace(L[i], M[i + 1], true);
  // oogjes: versterkt randje, donker gat, glanspuntje
  const eyes = L.map(([x, y]) => `<ellipse cx="${x.toFixed(1)}" cy="${(y + 1).toFixed(1)}" rx="4.4" ry="3.4" fill="${sh(C.panel, .35)}"/><ellipse cx="${x.toFixed(1)}" cy="${(y + 1.4).toFixed(1)}" rx="2.6" ry="1.9" fill="#0d0e16"/><path d="M${(x - 3.4).toFixed(1)} ${(y - .4).toFixed(1)} q3.4 -2.4 6.8 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".9"/>`).join("")
    + M.map(([x, y]) => `<ellipse cx="${x.toFixed(1)}" cy="${(y + 1).toFixed(1)}" rx="3.4" ry="2.4" fill="${sh(C.panel, .45)}"/><ellipse cx="${x.toFixed(1)}" cy="${(y + 1.2).toFixed(1)}" rx="2" ry="1.3" fill="#0d0e16"/>`).join("");
  const defs = `
    <linearGradient id="${id}u" x1="0" y1="-200" x2="0" y2="-60" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${li(C.panel, .32)}"/><stop offset=".5" stop-color="${C.panel}"/><stop offset="1" stop-color="${sh(C.panel, .22)}"/></linearGradient>
    <linearGradient id="${id}tg" x1="0" y1="-198" x2="0" y2="-146" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${li(C.panel, .4)}"/><stop offset="1" stop-color="${sh(C.panel, .12)}"/></linearGradient>
    <linearGradient id="${id}ts" x1="156" y1="0" x2="224" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${sh(C.panel, .45)}"/><stop offset="1" stop-color="${sh(C.panel, .25)}"/></linearGradient>
    <radialGradient id="${id}fs" cx="230" cy="-70" r="170" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${ink}" stop-opacity=".32"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}th" cx="440" cy="-96" r="60" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}ln" x1="0" y1="-186" x2="0" y2="-146" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${sh(C.panel, .6)}"/><stop offset="1" stop-color="#0b0c14"/></linearGradient>
    <linearGradient id="${id}sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="${id}ub" cx="300" cy="-112" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}m" x1="0" y1="-98" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${li(C.rim, .5)}"/><stop offset=".35" stop-color="${C.rim}"/><stop offset="1" stop-color="${rimLo}"/></linearGradient>
    <linearGradient id="${id}lo" x1="0" y1="0" x2="476" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${sh(C.accent, .1)}"/><stop offset=".45" stop-color="${li(C.accent, .18)}"/><stop offset=".8" stop-color="${C.accent}"/><stop offset="1" stop-color="${sh(C.accent, .2)}"/></linearGradient>
    <linearGradient id="${id}lv" x1="0" y1="-50" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${ink}" stop-opacity=".5"/></linearGradient>
    <linearGradient id="${id}h" x1="0" y1="-160" x2="120" y2="-90" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${li(C.accent, .2)}"/><stop offset="1" stop-color="${sh(C.accent, .2)}"/></linearGradient>
    <linearGradient id="${id}t" x1="420" y1="0" x2="470" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${sh(C.panel, .18)}"/><stop offset="1" stop-color="${sh(C.panel, .3)}"/></linearGradient>
    <pattern id="${id}rip" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><path d="M0 0H9M0 0V9" stroke="${sh(C.panel, .35)}" stroke-width=".8" stroke-opacity=".5" fill="none"/></pattern>
    <pattern id="${id}dot" width="7" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><circle cx="2" cy="2" r="1.25" fill="${sh(C.panel, .45)}" fill-opacity=".55"/><circle cx="5.5" cy="5" r="1.25" fill="${sh(C.panel, .45)}" fill-opacity=".55"/></pattern>
    <linearGradient id="${id}fa" x1="160" y1="0" x2="420" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity="1"/><stop offset=".7" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="${id}rm2" maskUnits="userSpaceOnUse" x="-20" y="-220" width="520" height="240"><rect x="-20" y="-220" width="520" height="240" fill="url(#${id}fa)"/></mask>
    <linearGradient id="${id}fb" x1="300" y1="0" x2="470" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="1"/></linearGradient>
    <mask id="${id}dm" maskUnits="userSpaceOnUse" x="-20" y="-220" width="520" height="240"><rect x="-20" y="-220" width="520" height="240" fill="url(#${id}fb)"/></mask>
    <clipPath id="${id}uc"><path d="${R(SH.upper)}"/></clipPath>
    <clipPath id="${id}mc"><path d="${R(SH.mid)}"/></clipPath>
    <filter id="${id}b2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/></filter>
    <filter id="${id}b5" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>`;
  const body = `
    <!-- loopzool -->
    <g class="pt pt-out"><path d="${SH.sole}" fill="${sh(C.rim, .72)}"/>
      <path d="M360 -1 l6 4 M384 -5 l6 4 M408 -11 l6 4 M430 -18 l5 4 M60 1 l6 3 M90 1 l6 3 M120 1 l6 3" stroke="${sh(C.rim, .45)}" stroke-width="2.2" stroke-linecap="round"/></g>
    <!-- tussenzool: basis, hielkuip, onderste laag met golvende overgang, plaat, groeven en glans -->
    <g class="pt pt-mid">
    <path d="${SH.mid}" fill="url(#${id}m)"/>
    <g clip-path="url(#${id}mc)">
      <rect class="sweep" x="-260" y="-120" width="120" height="140" fill="url(#${id}sw)"/>
      <path d="${SH.low}" fill="url(#${id}lo)"/>
      <path d="${SH.low}" fill="url(#${id}lv)"/>
      <path d="${SH.low}" fill="none" stroke="${li(C.accent, .55)}" stroke-width="4" transform="translate(0 -1)"/>
      <path d="${SH.wave1}" fill="none" stroke="${ink}" stroke-opacity=".28" stroke-width="5" filter="url(#${id}b2)"/>
      <path d="${SH.wave1}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.6" transform="translate(0 -2.6)"/>
      <path d="${SH.wave1}" fill="none" stroke="${ink}" stroke-opacity=".85" stroke-width="2"/>
      <path d="${SH.wave2}" fill="none" stroke="${ink}" stroke-opacity=".16" stroke-width="3" filter="url(#${id}b2)"/>
      <path d="${SH.wave2}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" transform="translate(0 -1.6)"/>
      <path d="M8 -86 C80 -80 160 -70 240 -64 C320 -58 400 -54 470 -52" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" filter="url(#${id}b2)"/>
      <path d="M2 -82 C-2 -60 -2 -40 4 -22" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" filter="url(#${id}b2)"/>
      <path d="M440 -26 C460 -32 470 -40 472 -48" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" filter="url(#${id}b2)"/>
      <path d="M-10 -18 C8 -4 36 -1 70 -1 L330 -1 C380 -3 420 -11 452 -25" fill="none" stroke="${ink}" stroke-opacity=".38" stroke-width="10" filter="url(#${id}b5)"/>
      <path d="M150 -78 C230 -70 310 -62 380 -58 C420 -56 450 -57 466 -58" fill="none" stroke="${ink}" stroke-opacity=".25" stroke-width="6" filter="url(#${id}b2)" transform="translate(0 4)"/>
    </g>
    <path d="${SH.ledge}" fill="${li(C.rim, .55)}"/>
    <path d="M-10 -20 C-14 -40 -6 -70 6 -88 C14 -96 22 -98 32 -97 C120 -88 220 -74 300 -66 C360 -60 420 -58 452 -60" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.6"/>
    </g>
    <!-- binnenzool: alleen zichtbaar als de schoen uit elkaar gaat -->
    <g class="pt pt-ins"><path d="${SH.insole}" fill="${li(C.accent, .25)}"/><path d="${SH.insole}" fill="url(#${id}dot)"/></g>
    <!-- bovenkant -->
    <g class="pt pt-up">
    <path d="${SH.upper}" fill="url(#${id}u)"/>
    <path d="${SH.lining}" fill="url(#${id}ln)"/>
    <path d="M40 -186 C60 -176 90 -172 116 -174" fill="none" stroke="${sh(C.panel, .5)}" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 -172 C56 -160 80 -154 104 -154 C128 -154 146 -160 162 -168" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="6" filter="url(#${id}b2)"/>
    <g clip-path="url(#${id}uc)">
      <rect x="140" y="-210" width="300" height="160" fill="url(#${id}rip)" mask="url(#${id}rm2)"/>
      <rect class="sweep" x="-260" y="-260" width="120" height="320" fill="url(#${id}sw)"/>
      <rect x="300" y="-140" width="180" height="90" fill="url(#${id}dot)" mask="url(#${id}dm)"/>
      <path d="${SH.upper}" fill="url(#${id}ub)"/>
      <path d="${SH.upper}" fill="url(#${id}fs)"/>
      <path d="${SH.upper}" fill="url(#${id}th)"/>
      <path d="M196 -154 L376 -92" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="6" filter="url(#${id}b2)"/>
      <path d="M150 -88 C156 -110 160 -140 160 -162" fill="none" stroke="${ink}" stroke-opacity=".22" stroke-width="10" filter="url(#${id}b5)"/>
      <path d="${SH.toe}" fill="url(#${id}t)"/>
      <path d="${SH.heel}" fill="url(#${id}h)"/>
      <path d="M128 -90 C160 -110 196 -132 228 -150" fill="none" stroke="${sh(C.panel, .3)}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M130 -92 C162 -112 198 -134 230 -152" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round" transform="translate(0 -2)"/>
      <path d="M260 -76 C290 -96 322 -114 350 -124" fill="none" stroke="${sh(C.panel, .3)}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M18 -162 C46 -152 72 -132 94 -110 C106 -99 118 -92 130 -88" fill="none" stroke="${li(C.accent, .5)}" stroke-width="1" stroke-dasharray="2.4 2.4"/>
      <path d="M28 -96 C120 -86 220 -72 300 -64 C360 -58 420 -56 456 -58" fill="none" stroke="${ink}" stroke-opacity=".55" stroke-width="12" filter="url(#${id}b5)"/>
      <path d="M210 -176 L384 -108 C420 -96 450 -80 462 -66" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="3" filter="url(#${id}b2)"/>
    </g>
    <path d="${SH.bed}" fill="${sh(C.panel, .32)}"/>
    <!-- tong: gevoerde dikte aan de binnenkant, bovenvlak met breisel, lusje en de schaduw waar hij onder de rijg duikt -->
    <path d="${SH.tongueSide}" fill="url(#${id}ts)"/>
    <path d="${SH.tongue}" fill="url(#${id}tg)"/>
    <path d="M172 -162 C174 -176 182 -186 194 -188 C202 -189 208 -184 209 -176" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" filter="url(#${id}b2)"/>
    <path d="M186 -194 C187 -203 199 -204 202 -196" fill="none" stroke="${sh(C.accent, .35)}" stroke-width="4" stroke-linecap="round"/>
    <path d="M186 -194 C187 -203 199 -204 202 -196" fill="none" stroke="${C.accent}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M170 -150 C186 -154 202 -156 218 -150" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="7" filter="url(#${id}b2)"/>
    <path d="${SH.collar}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="12" stroke-linecap="round" transform="translate(0 3)" filter="url(#${id}b2)"/>
    <path d="${SH.collar}" fill="none" stroke="${sh(C.panel, .45)}" stroke-width="10" stroke-linecap="round"/>
    <path d="${SH.collar}" fill="none" stroke="${sh(C.panel, .18)}" stroke-width="6" stroke-linecap="round" transform="translate(0 -1.2)"/>
    <path d="${SH.collar}" fill="none" stroke="${li(C.panel, .2)}" stroke-width="2.4" stroke-linecap="round" transform="translate(0 -2.2)"/>
    <path d="${SH.tab}" fill="none" stroke="${C.accent}" stroke-width="7" stroke-linecap="round"/>
    <path d="${SH.tab}" fill="none" stroke="${li(C.accent, .5)}" stroke-width="2" stroke-linecap="round" transform="translate(1 -1.5)"/>
    ${eyes}${laces}
    </g>
    <!-- hielkuip: de zool loopt aan de hiel op over de bovenkant -->
    <g class="pt pt-cup"><path d="${SH.cup}" fill="url(#${id}m)"/><path d="M8 -92 C12 -106 20 -113 32 -114 C72 -112 112 -100 150 -84" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.6"/></g>
    ${dim ? `<g fill="#0B1250" fill-opacity="${dim}"><path d="${SH.upper}"/><path d="${SH.mid}"/></g>` : ""}`;
  const remapped = body.replace(/ d="([^"]+)"/g, (m, d) => ` d="${R(d)}"`).replace(/ cy="(-?[\d.]+)"/g, (m, y) => ` cy="${+ry(+y).toFixed(1)}"`);
  return { defs: defs.replace(/ (y1|y2|cy)="(-?[\d.]+)"/g, (m, k, y) => ` ${k}="${+ry(+y).toFixed(1)}"`), body: remapped };
}

// onderdelen bij hover: hoe ver elk deel uit de schoen schuift (lokale eenheden, loodrecht op de zool)
export const SHOE_EXPLODE = { up: -80, ins: -42, mid: -6, out: 40 };

/** Teksten voor de onderdelen: alleen wat Ridebase echt weet over deze schoen. */
export function shoeParts(shoe, st = {}) {
  const name = shoe ? [shoe.brand, shoe.model].filter(Boolean).join(" ") || shoe.name : null;
  const km = n => `${Math.round(n || 0).toLocaleString("nl-BE")} km`;
  return {
    up: ["Bovenkant", name || "gebreid, met ripstop en perforatie"],
    ins: ["Binnenzool", shoe?.installed ? `in gebruik sinds ${new Date(shoe.installed).toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "numeric" })}` : "uitneembaar"],
    mid: ["Tussenzool", shoe && st.km != null ? `${km(st.km)}${shoe.limit_km ? ` van ${km(shoe.limit_km)}` : ""}${st.pct != null ? ` · ${Math.round(st.pct * 100)}%` : ""}` : "demping, slijt met de kilometers"],
    out: ["Loopzool", shoe && st.km != null ? `${km(st.km_outdoor)} buiten · ${km(st.km_indoor)} loopband` : "rubber onder hiel en voorvoet"],
  };
}

export function shoeSvg(r, { drawn = true, colors = null, shoeId = null, shoe = null, stats = null } = {}) {
  // hartslag en tempo staan in de kerncijfers naast de schoenen, niet nog eens in de tekening
  const [left, right] = colors || shoeColors(shoeId ?? shoe?.id, shoe);
  const id = `sh${++artSeq}`, W = 640, H = 392;
  const A = drawShoe(`${id}a`, left), B = drawShoe(`${id}b`, right);
  const parts = shoeParts(shoe, stats || {});
  // twee schoenen in een V: hielen boven aan de buitenkant, neuzen onderaan naar het midden
  const k = .64, rot = 50, rad = rot * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
  const poses = [{ tx: 104, ty: 134, m: 1 }, { tx: 536, ty: 134, m: -1 }];
  const toScreen = (P, [x, y]) => { const xx = x * k * P.m, yy = y * k; const rx = P.m > 0 ? xx * cs - yy * sn : xx * cs + yy * sn, ry2 = P.m > 0 ? xx * sn + yy * cs : -xx * sn + yy * cs; return [P.tx + rx, P.ty + ry2] };
  // labels: een stip op het onderdeel (in de uit elkaar geschoven stand) en een lijn naar een kolom aan de
  // kant van de andere schoen, die dan wegvaagt; van boven naar onder in dezelfde volgorde, zodat lijnen niet kruisen
  const anchors = { up: [330, -126], ins: [170, -88], mid: [250, -40], out: [150, 2] };
  const labels = P => {
    const pts = Object.entries(anchors).map(([key, [x, y]]) => [key, ...toScreen(P, [x, ry(y) + SHOE_EXPLODE[key]])]).sort((a, b) => a[2] - b[2]);
    const colX = P.m > 0 ? 372 : W - 372, anchor = P.m > 0 ? "start" : "end";
    return pts.map(([key, ax, ay], i) => {
      const ly = 74 + i * 62;
      return `<g class="plbl"><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="3"/><path d="M${ax.toFixed(1)} ${ay.toFixed(1)} L${(colX - P.m * 10).toFixed(1)} ${ly - 4} H${(colX - P.m * 4).toFixed(1)}"/>
      <text x="${colX}" y="${ly}" text-anchor="${anchor}" class="pn">${esc(parts[key][0])}</text><text x="${colX}" y="${ly + 15}" text-anchor="${anchor}" class="pd">${esc(parts[key][1])}</text></g>`;
    }).join("");
  };
  // twee standen: in rust naast elkaar (links plat, rechts met de hiel omhoog), bij hover op de tekening de V.
  // CSS schuift tussen beide; de waarden staan als variabelen op elke schoen.
  const rest = [{ tx: 64, ty: 318, m: 1, rot: 0, k: .9 }, { tx: 168, ty: 176, m: 1, rot: 19, k: .84 }];
  const pose = (P, i) => { const R0 = rest[i];
    return `--r-tx:${R0.tx}px;--r-ty:${R0.ty}px;--r-m:${R0.m};--r-rot:${R0.rot}deg;--r-k:${R0.k};--v-tx:${P.tx}px;--v-ty:${P.ty}px;--v-m:${P.m};--v-rot:${rot}deg;--v-k:${k}` };
  const desc = Object.values(parts).map(([n, d]) => `${n}: ${d}`).join(". ");
  return `<svg class="art pair v${drawn ? "" : " draw"}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Paar loopschoenen. ${esc(desc)}">
    <defs>${A.defs}${B.defs}
      <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="320" cy="200" rx="300" ry="190" fill="url(#${id}s)"/>
    <g class="restshadow"><ellipse cx="300" cy="320" rx="236" ry="8" fill="#050A3C" fill-opacity=".55" filter="url(#${id}ab5)"/></g>
    <g class="shoes">
      <g class="pshoe" tabindex="0" aria-label="Onderdelen van de rechterschoen tonen"><g class="sh-body" style="${pose(poses[1], 1)}"><g class="sh-3d"><g class="sh-float">${B.body}</g></g></g><g class="plbls">${labels(poses[1])}</g></g>
      <g class="pshoe" tabindex="0" aria-label="Onderdelen van de linkerschoen tonen"><g class="sh-body" style="${pose(poses[0], 0)}"><g class="sh-3d"><g class="sh-float">${A.body}</g></g></g><g class="plbls">${labels(poses[0])}</g></g>
    </g>
  </svg>`;
}
