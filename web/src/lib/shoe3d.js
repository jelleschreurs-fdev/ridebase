/* Echte 3D-schoenen (three.js, pas geladen als er een loopsessie getoond wordt). Eén model zonder merktekens
   (public/models/shoe.glb), twee keer gebruikt: links zoals het is, rechts gespiegeld. De kleuren komen uit
   shoeColors en worden in de shader over de textuur gelegd: wit wordt de kleur van het deel, felle vlakjes
   worden accent, de schaduw en het weefsel van de textuur blijven. Zuivere hulpfuncties staan bovenaan
   zodat ze zonder WebGL te testen zijn. */

// model: lengte langs z (hiel -0.95, neus +0.95), hoogte 0 tot 0.872
export const MODEL = { h: 0.872, zMin: -0.95, zMax: 0.95 }

/** Welk onderdeel een punt van het model is: loopzool, tussenzool (hoger aan de hiel) of bovenkant. */
export function partOf (y, z) {
  const yn = y / MODEL.h, zf = (z - MODEL.zMin) / (MODEL.zMax - MODEL.zMin)
  if (yn < 0.045) return 'out'
  if (yn < 0.33 - 0.08 * zf) return 'mid'
  return 'up'
}

// standen per schoen: plaats (x, y, z), draai om de verticale as (yaw), kanteling in het beeld (roll) en
// neus omhoog of omlaag (tilt), in graden. Rust: links plat met de neus wat naar je toe, rechts erachter
// met de hiel omhoog. V: hielen boven aan de buitenkant, neuzen onderaan naar het midden, zoals de tekening.
export const POSES = {
  rest: [
    { x: -0.5, y: -0.58, z: 0.35, yaw: 68, roll: 0, tilt: 0 },
    { x: 0.5, y: -0.16, z: -0.55, yaw: 64, roll: -24, tilt: 0 },
  ],
  v: [
    { x: -0.74, y: 0.1, z: -0.35, yaw: 62, roll: -46, tilt: 8 },
    { x: 0.96, y: 0.1, z: -0.35, yaw: -62, roll: 46, tilt: 8 },
  ],
}
// uit elkaar: elk deel schuift langs de hoogte van de schoen; de schoen zelf draait wat open naar je toe
export const EXPLODE = { up: 0.36, mid: 0, out: -0.26 }
export const OPEN = { yaw: -22, tilt: 18 }

/** Doelwaarden voor de animatie: stand van elke schoen, uitschuiven per deel en zichtbaarheid. */
export function target (state, focus) {
  const v = state !== 'rest'
  return [0, 1].map(i => {
    const P = { ...POSES[v ? 'v' : 'rest'][i] }
    const open = v && focus === i
    if (open) { P.yaw += OPEN.yaw * (i ? -1 : 1); P.tilt += OPEN.tilt; P.x = i ? 0.6 : -0.5; P.y += 0.02; P.z = -0.2 }   // naar het midden: plaats om open te gaan
    return { ...P, ex: open ? 1 : 0, fade: v && focus != null && focus !== i ? 0.08 : 1 }
  })
}

const KEYS = ['x', 'y', 'z', 'yaw', 'roll', 'tilt', 'ex', 'fade']
/** Eén stap richting het doel (gedempt); geeft terug of alles al op zijn plaats staat. */
export function step (cur, tgt, dt, speed = 4.2) {
  const f = 1 - Math.exp(-dt * speed)
  let done = true
  cur.forEach((c, i) => KEYS.forEach(k => {
    const d = tgt[i][k] - c[k]
    if (Math.abs(d) > 1e-3) { c[k] += d * f; done = false } else c[k] = tgt[i][k]
  }))
  return done
}

// ankers voor de labels, in modelcoördinaten (neus is +z), per onderdeel
export const ANCHORS = { up: [0.2, 0.6, 0.15], ins: [0, 0.66, -0.5], mid: [0.33, 0.2, -0.35], out: [0.28, 0.02, 0.45] }

/* ---------- alles hieronder heeft WebGL nodig ---------- */

const RECOLOR = `
{
  vec3 t = diffuseColor.rgb;
  float mx = max(max(t.r, t.g), t.b), mn = min(min(t.r, t.g), t.b);
  float sat = (mx - mn) / max(mx, 1e-3);
  float w = 1.0 - smoothstep(0.3, 0.62, sat);
  float yn = vObj.y / ${MODEL.h.toFixed(3)};
  float zf = (vObj.z - (${MODEL.zMin.toFixed(2)})) / ${(MODEL.zMax - MODEL.zMin).toFixed(2)};
  float shade = clamp(pow(mx / 0.82, 0.9), 0.0, 1.12);
  vec3 col;
  if (yn < 0.045 || mx < 0.05) col = uRubber * (0.55 + 0.9 * mx);
  else if (yn < 0.33 - 0.08 * zf) col = mix(uAccent, uRim, w) * shade;
  else col = mix(uAccent, uPanel, w) * shade;
  diffuseColor.rgb = col;
  diffuseColor.a *= uFade;
}`

function material (THREE, base, C) {
  const m = base.clone()
  m.transparent = true
  m.roughness = 0.58; m.metalness = 0
  const u = {
    uRim: { value: new THREE.Color(C.rim) }, uPanel: { value: new THREE.Color(C.panel) },
    uAccent: { value: new THREE.Color(C.accent) }, uRubber: { value: new THREE.Color('#2a2440') }, uFade: { value: 1 },
  }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;\nuniform vec3 uRim, uPanel, uAccent, uRubber;\nuniform float uFade;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + RECOLOR)
  }
  m.userData.u = u
  return m
}

/** Splitst de geometrie in drie stukken (bovenkant, tussenzool, loopzool) op het midden van elke driehoek. */
function split (THREE, geo) {
  const pos = geo.attributes.position, idx = geo.index.array, buckets = { up: [], mid: [], out: [] }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2]
    const y = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3
    buckets[partOf(y, z)].push(a, b, c)
  }
  return Object.fromEntries(Object.entries(buckets).map(([k, list]) => {
    const g = geo.clone(); g.setIndex(list); return [k, g]
  }))
}

const RAD = Math.PI / 180

/** Bouwt de scène in `canvas`. Geeft een object terug met set(state, focus), resize(), labels() en dispose(). */
export async function createPair (canvas, { url, colors, onFrame }) {
  const [THREE, { GLTFLoader }] = await Promise.all([import('three'), import('three/examples/jsm/loaders/GLTFLoader.js')])
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  R.outputColorSpace = THREE.SRGBColorSpace
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap
  R.setClearColor(0x000000, 0)

  const S = new THREE.Scene()
  const C = new THREE.PerspectiveCamera(26, 640 / 392, 0.1, 40)
  C.position.set(0, 0.3, 4.75); C.lookAt(0, -0.2, 0)   // dichtbij: in de loopkaart mogen de schoenen groot
  S.add(new THREE.HemisphereLight('#ffffff', '#2a3bd0', 1.25))
  const key = new THREE.DirectionalLight('#ffffff', 2.4); key.position.set(2.5, 5, 4)
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 3, bottom: -3, near: 1, far: 14 })
  S.add(key)
  const rim = new THREE.DirectionalLight('#cfe0ff', 1.6); rim.position.set(-4, 2.5, -3); S.add(rim)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.ShadowMaterial({ color: '#050A3C', opacity: 0.38 }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.18; ground.receiveShadow = true; S.add(ground)

  const gltf = await new GLTFLoader().loadAsync(url)
  let src = null; gltf.scene.traverse(o => { if (o.isMesh && !src) src = o })
  src.geometry.computeBoundingBox()
  const pieces = split(THREE, src.geometry)
  const cy = MODEL.h / 2

  const shoes = [0, 1].map(i => {
    const mat = material(THREE, src.material, colors[i])
    const pivot = new THREE.Group(), body = new THREE.Group()
    body.position.y = -cy
    if (i === 1) body.scale.x = -1      // rechtervoet: het model gespiegeld
    const parts = {}
    for (const [k, g] of Object.entries(pieces)) {
      const m = new THREE.Mesh(g, mat); m.castShadow = true; parts[k] = m; body.add(m)
    }
    pivot.add(body); S.add(pivot)
    return { pivot, body, parts, mat }
  })

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const cur = target('rest', null).map(p => ({ ...p }))
  let tgt = target('rest', null), raf = 0, last = 0, sway = 0, state = 'rest'
  const q = new THREE.Quaternion(), qa = new THREE.Quaternion(), ax = { y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1), x: new THREE.Vector3(1, 0, 0) }

  function apply () {
    shoes.forEach((s, i) => {
      const c = cur[i], sw = state !== 'rest' && !still ? Math.sin(sway + i * 1.7) : 0
      s.pivot.position.set(c.x, c.y + sw * 0.03, c.z)
      q.setFromAxisAngle(ax.z, c.roll * RAD)
      q.multiply(qa.setFromAxisAngle(ax.y, (c.yaw + sw * 5) * RAD))
      q.multiply(qa.setFromAxisAngle(ax.x, -c.tilt * RAD))
      s.pivot.quaternion.copy(q)
      for (const [k, m] of Object.entries(s.parts)) m.position.y = EXPLODE[k] * c.ex
      s.mat.userData.u.uFade.value = c.fade
      // vervaagd: alleen de buitenkant, anders schemert de binnenkant door
      const side = c.fade > 0.95 ? 2 : 0
      if (s.mat.side !== side) { s.mat.side = side; s.mat.needsUpdate = true }
      s.parts.up.castShadow = s.parts.mid.castShadow = s.parts.out.castShadow = c.fade > 0.5
    })
    R.render(S, C)
    onFrame?.()
  }
  function loop (t) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t
    sway += dt * 0.9
    const done = step(cur, tgt, dt, state === 'rest' ? 3.2 : 3.8)
    apply()
    // in rust en op zijn plaats: niets meer tekenen tot er iets verandert
    raf = done && (state === 'rest' || still) ? 0 : requestAnimationFrame(loop)
    if (!raf) last = 0
  }
  function kick () { if (!raf) raf = requestAnimationFrame(loop) }

  const v3 = new THREE.Vector3()
  const api = {
    set (s, f = null) {
      state = s; tgt = target(s, f)
      if (still) { cur.forEach((c, i) => Object.assign(c, tgt[i])); apply() } else kick()
    },
    resize (w, h) {
      R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false)
      C.aspect = w / h; C.updateProjectionMatrix(); apply()
    },
    /** De schoen onder de muis (0, 1 of null); x en y in pixels binnen het canvas. */
    pick (x, y, w, h) {
      const ray = new THREE.Raycaster(); ray.setFromCamera({ x: x / w * 2 - 1, y: -(y / h) * 2 + 1 }, C)
      const hit = ray.intersectObjects(shoes.map(s => s.pivot), true)[0]
      return hit ? shoes.findIndex(s => s.pivot === hit.object.parent.parent) : null
    },
    /** Waar de labelankers van schoen i nu op het scherm staan, in pixels. */
    anchors (i, w, h) {
      const s = shoes[i], c = cur[i], out = {}
      for (const [k, [x, y, z]] of Object.entries(ANCHORS)) {
        const lift = (k === 'ins' ? EXPLODE.up : EXPLODE[k]) * c.ex
        v3.set(x * (i ? 1 : -1), y + lift - cy, z)   // de kant die naar de camera kijkt
        s.pivot.localToWorld(v3).project(C)
        out[k] = [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h]
      }
      return { pts: out, ex: c.ex }
    },
    recolor (cols) {
      shoes.forEach((s, i) => { const u = s.mat.userData.u; u.uRim.value.set(cols[i].rim); u.uPanel.value.set(cols[i].panel); u.uAccent.value.set(cols[i].accent) })
      apply()
    },
    dispose () {
      cancelAnimationFrame(raf)
      Object.values(pieces).forEach(g => g.dispose())
      shoes.forEach(s => s.mat.dispose())
      src.material.map?.dispose(); src.material.normalMap?.dispose()
      R.dispose()
    },
  }
  return api
}
