import { esc, fmtW, fmtHr, fmtDur, fmtKm } from './format.js'
import { rideBike, gearType } from './gear.js'

let artSeq = 0;
/* ---------- uitzicht van een fiets: altijd getekend, nooit een foto of logo ---------- */
export const LOOK_DEFAULT = { cockpit: "auto", frame_style: "diamond", stays: "", type: "tt", frame: "#F2F4FB", accent: "#E2621E", tape: "#1A1C21", wheel_front: "deep", wheel_rear: "disc", brakes: "rim", accent_parts: ["decal"], rim_decal: "" };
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
export const lookOf = bk => ({ ...LOOK_DEFAULT, ...(bk?.look || {}) });

export function bikeSvg(r, st, { gear: gearData = null, bike: forceBike = null, bikeMode = false, drawn = true } = {}) {
  const pw = fmtW(r.avg_power || r.garmin?.avg_power);
  const cad = st?.cadence?.filter(Boolean);
  const cadAvg = cad?.length ? Math.round(cad.reduce((a, b) => a + b, 0) / cad.length) + " rpm" : null;
  const bk = forceBike || rideBike(r, gearData), L = lookOf(bk), G = GEO[L.type] || GEO.tt;
  const s = 0.32, ox = 262, oy = 256, W = 640, H = 392, id = `bk${++artSeq}`;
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
  const hl = (p0, c, p1, w0, w1 = w0) => `M${edge(p0, c, p1, w0 * .55, w1 * .55, 1).map(p => pt(...p)).join("L")}`;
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
  const vgrad = (y0, y1, colors = stops) => { const g = `${id}g${gi++}`;
    grads += `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(y0)}" x2="0" y2="${Y(y1)}">${[0, .18, .42, .8, 1].map((o, i) => `<stop offset="${o}" stop-color="${colors[i]}"/>`).join("")}</linearGradient>`;
    return `url(#${g})`; };
  const dgrad = (a, b, colors = stops) => { const g = `${id}g${gi++}`;
    grads += `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}">${[0, .18, .42, .8, 1].map((o, i) => `<stop offset="${o}" stop-color="${colors[i]}"/>`).join("")}</linearGradient>`;
    return `url(#${g})`; };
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
    const hiBeam = `M${pt(...add(T, [-6, 12]))}C${pt(...add(T, [-160, 8]))} ${pt(60, 526)} ${pt(-84, 516)}`;
    const hiSpine = `M${arc(116, 192, R - 12).map(p => pt(...p)).join("L")}`;
    // romp: binnenrand van de open ruimte met een zachte schaduw, zodat balk en onderbuis één stuk lijken
    const inner = `M${pt(-42, 18)}C${pt(30, 140)} ${pt(72, 300)} ${pt(96, 382)}C${pt(108, 432)} ${pt(80, 456)} ${pt(20, 458)}`;
    return { spine: `<path d="${spine}" fill="${FRAME_FILL}" stroke="${FRAME_FILL}" stroke-width="2"/>`,
      beam: `<path d="${beamP}" fill="${FRAME_FILL}" stroke="${FRAME_FILL}" stroke-width="2"/>`, mast, box: `<path class="dark" d="${box}"/>`,
      hi: hiBeam + hiSpine, seam: `<path d="${inner}" class="frame-rim" style="stroke:${mixC(fc, "#9FB2FF", .5)}"/>` };
  })() : null;
  const frame = ["stay", "chain"].filter(k => F[k]).map(k => part(...F[k])).join("")
    + (beam ? beamParts.mast + beamParts.spine + beamParts.beam + beamParts.box + beamParts.seam
            : part(...F.post, acc.has("seatpost") ? accStops : stops) + ["seat", "top", "down"].filter(k => F[k]).map(k => part(...F[k])).join(""))
    + part(...F.fork, acc.has("fork") ? accStops : stops)
    + part(HT, mid(HT, HB), HB, ...(beam ? [80, 74] : G.w.head)) + part(HT, mid(HT, spacer), spacer, 34)
    + circ(BB, 34, "", `fill="${FRAME_FILL}"`) + circ(RA, 18, "", `fill="${FRAME_FILL}"`) + circ(FA, 16, "", `fill="${FRAME_FILL}"`)
    + (beam ? "" : circ(seatTop, G.w.seat[1] * .62, "", `fill="${FRAME_FILL}"`) + circ(add(HT, [-4, -16]), G.w.top[0] * .55, "", `fill="${FRAME_FILL}"`) + circ(add(HB, [-4, 10]), G.w.down[1] * .55, "", `fill="${FRAME_FILL}"`))
;
  const highlights = (beam ? ["fork", "chain"] : ["seat", "top", "down", "fork", "post", "chain"]).filter(k => F[k]).map(k => hl(...F[k])).join("") + (beam ? beamParts.hi : "");
  const hiColor = mixC(fc, "#FFFFFF", .75);
  const tubesK = (beam ? ["fork", "chain"] : ["seat", "top", "down", "fork", "post", "chain"]).filter(k => F[k]);
  const offs = (k, f, side = 1) => { const [p0, c, p1, w0, w1 = w0] = F[k]; return `M${edge(p0, c, p1, w0 * f, w1 * f, side).map(p => pt(...p)).join("L")}`; };
  const reflBand = tubesK.map(k => offs(k, .12)).join(""), spec = tubesK.map(k => offs(k, .62)).join("");
  const lo = (p0, c, p1, w0, w1 = w0) => `M${edge(p0, c, p1, w0 * .44, w1 * .44, -1).map(p => pt(...p)).join("L")}`;
  const rimLight = (beam ? ["fork", "chain"] : ["top", "down", "fork", "chain"]).filter(k => F[k]).map(k => lo(...F[k])).join("");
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
    return `<g class="hs ${cs.status || "ok"}" data-comp="${c.id}" tabindex="0" role="button" aria-label="${esc(t.label)}: ${esc(c.name || "")} ${cs.km ?? 0} km" transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)})"><circle class="hs-hit" r="14"/><circle class="hs-ring" r="8"/><circle class="hs-dot" r="3"/></g>`;
  }).join("");
  const SX = 142;
  const pedal = [X(crank[0] + 24), Y(crank[1])], bbP = [X(-80), Y(-80)];
  const label = { tt: "Tijdritfiets", aero: "Aero racefiets", road: "Racefiets" }[L.type] || "Fiets";
  return `<svg class="art${drawn ? "" : " draw"}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}${bk ? ` ${esc(bk.name)}` : ""} met de kerncijfers van de rit">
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
    ${pw && !bikeMode ? `<path class="call" d="M${pedal[0] + 4} ${pedal[1] + 6} L${pedal[0] + 40} ${ground + 30} L380 ${ground + 30}"/><text x="386" y="${ground + 34}">${pw}${r.np ? `  NP ${Math.round(r.np)}` : ""}</text><text class="lbl" x="386" y="${ground + 48}">gem. vermogen</text>` : ""}
    ${cadAvg && !bikeMode ? `<path class="call" d="M${bbP[0]} ${bbP[1]} L${X(-150)} ${ground + 30} L${SX + 70} ${ground + 30}"/><text x="${SX}" y="${ground + 34}">${cadAvg}</text><text class="lbl" x="${SX}" y="${ground + 48}">cadans</text>` : ""}
  </svg>`.replace("GRADS", grads).replace("FRAMECLIP", frame.replace(/<circle[^>]*class="ao"[^>]*\/>/g, ""));
}
export function shoeSvg(r, { drawn = true } = {}) {
  const g = r.garmin || r;
  const hr = fmtHr(g.avg_hr), dur = fmtDur(g.duration_s), km = fmtKm(g.distance_m);
  const d = "M120 250 C130 200 170 170 230 160 L300 120 C330 105 360 112 372 140 L392 170 C430 186 500 196 540 214 C566 226 570 252 548 262 L140 270 C122 270 116 262 120 250 Z";
  return `<svg class="art${drawn ? "" : " draw"}" viewBox="0 0 640 330" role="img" aria-label="Loopschoen met de kerncijfers van de sessie">
    <path class="fill" d="${d}"/><path class="main" d="${d}"/>
    <path class="main" d="M116 262 C150 284 520 288 556 262"/>
    <path class="thin" d="M300 120 L338 182 M318 140 L360 136 M326 154 L370 150 M334 168 L380 164"/>
    <path class="thin" d="M150 236 C240 230 420 236 548 240"/>
    ${hr ? `<path class="call" d="M520 214 L556 160 L580 160"/><text x="586" y="164">${hr}</text><text class="lbl" x="586" y="178">hartslag</text>` : ""}
    ${dur || km ? `<path class="thin" d="M120 60 V78 M560 60 V78 M120 69 H560"/><text x="340" y="54" text-anchor="middle">${[dur, km].filter(Boolean).join("   ")}</text>` : ""}
  </svg>`;
}
