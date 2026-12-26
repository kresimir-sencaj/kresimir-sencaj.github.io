// Live hero for the rotary exchange: one GLB, three drawing styles.
//   hollow - white faces, B-rep edges in ink, hidden edges thin and light (as lines.py)
//   shape  - hollow plus flat tone on faces turned from the key light (as fills.py B3)
//   full   - shaded materials, camera-relative three-light rig, ambient occlusion (as slots.py)
// The cycle is the machine's own: release, lift 20 mm, turn 180, lower, clamp.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const INK = 0x1a1a1a; let RED = 0x1740D8;
const VTK = {   // render.py MAT: colour, ambient, diffuse, specular, specular power
  alu: ['#c3c7cd', .30, .75, .45, 30], dark: ['#2e3035', .25, .80, .35, 25], steel: ['#a3a8ae', .30, .70, .80, 60],
  accent: ['#1740D8', .30, .75, .30, 20], holder: ['#ebeae6', .35, .70, .20, 15], fastener: ['#232428', .25, .80, .60, 40],
  belt: ['#18191b', .25, .80, .05, 5], thread: ['#a3a8ae', .30, .70, .80, 60],
};

import { pose, CYCLE, NODES, ANCHOR, accent, flex } from './pose.js';
export { pose };

// ---------------------------------------------------------------- silhouettes of smooth surfaces
// Edges shared by two triangles that meet at under 40 deg; drawn where one faces the viewer and one does not.
function smoothEdges(meshes) {
  const A = [], N = [];
  const cos40 = Math.cos(40 * Math.PI / 180);
  for (const m of meshes) {
    const g = m.geometry, p = g.attributes.position.array, idx = g.index ? g.index.array : null;
    const nTri = (idx ? idx.length : p.length / 3) / 3;
    const id = new Int32Array(p.length / 3), keys = new Map(); let nv = 0;
    for (let i = 0; i < p.length / 3; i++) {
      const k = Math.round(p[i * 3] * 50) + ',' + Math.round(p[i * 3 + 1] * 50) + ',' + Math.round(p[i * 3 + 2] * 50);
      let v = keys.get(k); if (v === undefined) { v = nv++; keys.set(k, v) } id[i] = v;
    }
    const fn = new Float32Array(nTri * 3), map = new Map(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
    for (let t = 0; t < nTri; t++) {
      const i0 = idx ? idx[t * 3] : t * 3, i1 = idx ? idx[t * 3 + 1] : t * 3 + 1, i2 = idx ? idx[t * 3 + 2] : t * 3 + 2;
      va.fromArray(p, i0 * 3); vb.fromArray(p, i1 * 3); vc.fromArray(p, i2 * 3);
      vb.sub(va); vc.sub(va); vb.cross(vc).normalize(); vb.toArray(fn, t * 3);
      for (const [a, b] of [[i0, i1], [i1, i2], [i2, i0]]) {
        const x = id[a], y = id[b]; const k = x < y ? x * 4194304 + y : y * 4194304 + x;
        const e = map.get(k); if (e) e.push(t); else map.set(k, [t, a, b]);
      }
    }
    for (const e of map.values()) {
      if (e.length !== 4) continue;
      const t1 = e[0], t2 = e[3];
      const d = fn[t1 * 3] * fn[t2 * 3] + fn[t1 * 3 + 1] * fn[t2 * 3 + 1] + fn[t1 * 3 + 2] * fn[t2 * 3 + 2];
      if (d > .99995 || d < cos40) continue;
      A.push(p[e[1] * 3], p[e[1] * 3 + 1], p[e[1] * 3 + 2], p[e[2] * 3], p[e[2] * 3 + 1], p[e[2] * 3 + 2]);
      N.push(fn[t1 * 3], fn[t1 * 3 + 1], fn[t1 * 3 + 2], fn[t2 * 3], fn[t2 * 3 + 1], fn[t2 * 3 + 2]);
    }
  }
  return { A: new Float32Array(A), N: new Float32Array(N), n: A.length / 6 };
}

// Keep only outline chains at least `min` mm long. Segments that share an end (to 0.01 mm) form one chain.
function dropShort(buf, k, min) {
  const parent = new Int32Array(k).map((_, i) => i), find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i };
  const ends = new Map(), key = j => Math.round(buf[j] * 100) + ',' + Math.round(buf[j + 1] * 100) + ',' + Math.round(buf[j + 2] * 100);
  for (let i = 0; i < k; i++) for (const j of [i * 6, i * 6 + 3]) { const e = key(j), o = ends.get(e); if (o === undefined) ends.set(e, i); else parent[find(i)] = find(o) }
  const len = new Float32Array(k);
  for (let i = 0; i < k; i++) { const b = i * 6; len[find(i)] += Math.hypot(buf[b + 3] - buf[b], buf[b + 4] - buf[b + 1], buf[b + 5] - buf[b + 2]) }
  let n = 0;
  for (let i = 0; i < k; i++) if (len[find(i)] >= min) { if (n !== i) buf.copyWithin(n * 6, i * 6, i * 6 + 6); n++ }
  return n;
}

function lineSet(positions, mat) {
  const g = new LineSegmentsGeometry(); g.setPositions(positions);
  const l = new LineSegments2(g, mat); l.frustumCulled = false; return l;
}

// ---------------------------------------------------------------- hero
const zoomed = (e, b, Z, W, H) => { const z = Z?.z || 1; for (let i = 0; i < 16; i++) e[i] = b[i]; if (z === 1 || !W || !H) return e;   // the zoom of hero.js: a scale about the page, after the projection (Z.ox, Z.oy in px)
  const tx = z - 1 + 2 * Z.ox / W, ty = 1 - z - 2 * Z.oy / H; for (let c = 0; c < 4; c++) { const w = b[c * 4 + 3]; e[c * 4] = z * b[c * 4] + tx * w; e[c * 4 + 1] = z * b[c * 4 + 1] + ty * w } return e };
export async function mountHero(el, { style = 'hollow', model = 'rotary.glb', cams, ctl, onProgress } = {}) {
  // the brand red follows the site theme: #1740D8 in North star (Figma Theme mode 278:0)
  const star = document.documentElement.dataset.theme === 'star'; VTK.accent[0] = '#6A4C9C';   // coloured: the client's colour, as in the pictures (Case 04)
  RED = star ? 0x1740d8 : 0x1740D8;
  ctl.len = CYCLE;
  const canvas = document.createElement('canvas'); el.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: location.search.includes('capture') });   // ?capture: the line-drawing still is read from this canvas
  renderer.setClearColor(0xffffff, style === 'full' ? 1 : 0);
  const scene = new THREE.Scene();
  const C = cams[style === 'full' ? 'full' : 'hollow'];
  let camera;
  if (style === 'full') {
    camera = new THREE.PerspectiveCamera(C.fov, cams.frame[0] / cams.frame[1], 200, 6000);
  } else {
    camera = new THREE.OrthographicCamera(C.left, C.right, C.top, C.bottom, 800, 5200);
  }
  camera.up.set(...C.up); camera.position.set(...C.position); camera.lookAt(...C.look);
  const shiftProj = () => { camera.updateProjectionMatrix(); if (style === 'full') { camera.projectionMatrix.elements[8] = C.wx; camera.projectionMatrix.elements[9] = C.wy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert() } };
  shiftProj(); scene.add(camera);

  const gltf = await new Promise((res, rej) => fetch(model).then(r => { if (!r.ok) throw new Error('model ' + r.status); onProgress && onProgress(+r.headers.get('content-length') || 0); return unpack(r) }).then(b => new GLTFLoader().parse(b, '', res, rej)).catch(rej));
  const root = gltf.scene; scene.add(root);
  const node = n => root.getObjectByName(n);
  const nodes = { static: node('static'), clamp_l: node('clamp_l'), clamp_r: node('clamp_r'), lift: node('lift'), rotor: node('rotor'), flex: node('flex') };

  // sort primitives
  const groups = [];   // {obj, meshes, lines:[{kind, pos}]}
  for (const [name, obj] of Object.entries(nodes)) {
    const g = { name, obj, meshes: [], lines: [] };
    obj.traverse(o => {
      if (o.parent !== obj && o !== obj && o.parent?.parent !== obj && o.isMesh) {}
    });
    const own = []; obj.children.forEach(c => { if (!Object.values(nodes).includes(c)) own.push(c) });
    if (obj.isMesh || obj.isLineSegments) own.push(obj);
    const flat = []; own.forEach(o => o.traverse(x => { if ((x.isMesh || x.isLineSegments) && !Object.values(nodes).includes(x)) flat.push(x) }));
    for (const o of flat) {
      if (o.isLineSegments) { g.lines.push({ kind: o.material.name, pos: o.geometry.attributes.position.array, src: o }); o.visible = false }
      else g.meshes.push(o);
    }
    groups.push(g);
  }

  const px = () => renderer.getPixelRatio();
  const HOT = { value: 0 }, HL = { value: new THREE.Vector3(...accent()) };
  const lineMats = [];
  const LM = (o) => { const m = new LineMaterial({ ...o, worldUnits: false }); m.userData.w = o.linewidth; lineMats.push(m); return m };
  const unit = cams.hollow.px_per_mm;   // design px per drawing unit

  if (style === 'full') {
    // The renders' own lighting (render.py, VTK): three camera lights, Phong with ambient, diffuse and
    // specular per material, two-sided. VTK lights the stored sRGB values directly, so the shader does
    // the same and hands OutputPass linear values, which it turns back into exactly those sRGB values.
    renderer.toneMapping = THREE.NoToneMapping;
    const V = p => new THREE.Vector3(...p).normalize();
    const lights = [V([-0.8, 1.6, 1.0]), V([1.5, 0.4, 1.0]), V([0.2, 1.0, -1.0])], I = new THREE.Vector3(.80, .35, .25);
    const phong = ([c, ka, kd, ks, pw], node) => new THREE.ShaderMaterial({
      uniforms: { col0: { value: new THREE.Color(c).convertLinearToSRGB() }, k: { value: new THREE.Vector4(ka, kd, ks, pw) }, node: { value: node }, hot: HOT, hl: HL,
        L0: { value: lights[0] }, L1: { value: lights[1] }, L2: { value: lights[2] }, I: { value: I } },
      vertexShader: 'attribute float _group; varying float vG; varying vec3 vN; varying vec3 vV; varying vec3 vL; void main(){ vG = _group; vL = position; vec4 mv = modelViewMatrix * vec4(position,1.); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform vec3 col0, L0, L1, L2, I, hl; uniform vec4 k; uniform int node, hot; varying float vG; varying vec3 vN; varying vec3 vV; varying vec3 vL;
        float sp(vec3 n, vec3 l, vec3 v){ return pow(max(dot(reflect(-l, n), v), 0.), k.w); }
        void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(vV); bool me = hot > 0 && int(vG + .5) == hot; /* the part's own group, written by cad/web3d.py */ vec3 col = me ? hl : col0; if (hot > 0 && !me) col = mix(col, vec3(.5 + .4 * dot(col, vec3(.3, .59, .11))), .78);
          vec3 c = k.x * col
            + k.y * col * (I.x * max(dot(n, L0), 0.) + I.y * max(dot(n, L1), 0.) + I.z * max(dot(n, L2), 0.))
            + k.z * vec3(I.x * sp(n, L0, v) + I.y * sp(n, L1, v) + I.z * sp(n, L2, v));
          c = clamp(c, 0., 1.);
          gl_FragColor = vec4(mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), 1.); }`,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    });
    const mats = {};
    for (const g of groups) for (const m of g.meshes) {      // one set per node: the shader needs to know which node it draws
      const kName = m.material.name; m.material = mats[g.name + kName] ||= phong(VTK[kName] || VTK.alu, NODES.indexOf(g.name));
    }
    // ink: B-rep edges at the renders' opacities, plus silhouettes of curved faces (the renders' depth outlines)
    const edge = { edge: LM({ color: INK, linewidth: .8, transparent: true, opacity: .5, depthWrite: false }),
      'edge-accent': LM({ color: INK, linewidth: .8, transparent: true, opacity: .45, depthWrite: false }) };
    for (const g of groups) for (const l of g.lines) if (edge[l.kind]) l.src.parent.add(lineSet(l.pos, edge[l.kind]));
    const sil = LM({ color: INK, linewidth: .8, transparent: true, opacity: .55, depthWrite: false });
    for (const g of groups) {
      g.sil = [];
      const byParent = new Map(); for (const m of g.meshes) { if (!byParent.has(m.parent)) byParent.set(m.parent, []); byParent.get(m.parent).push(m) }
      for (const [parent, ms] of byParent) {
        const s = smoothEdges(ms); if (!s.n) continue;
        const buf = new Float32Array(s.n * 6), geo = new LineSegmentsGeometry(); geo.setPositions(buf);
        const v = new LineSegments2(geo, sil); v.frustumCulled = false; v.renderOrder = 2; parent.add(v);
        g.sil.push({ s, buf, geo, parent, last: null });
      }
    }
  } else {
    const Lw = new THREE.Vector3(...cams.hollow.light).normalize();
    const tone = (base, shade) => new THREE.ShaderMaterial({
      uniforms: { L: { value: Lw }, base: { value: new THREE.Color(base) }, shade: { value: new THREE.Color(shade) } },
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 L, base, shade; varying vec3 vN; void main(){ gl_FragColor = vec4(dot(normalize(vN), L) < 0. ? shade : base, 1.); }',
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    });
    const plain = tone('#ffffff', style === 'shape' ? '#e6e7e9' : '#ffffff');
    const accent = tone('#ffffff', style === 'shape' ? '#f7d6d1' : '#ffffff');
    plain.toneMapped = accent.toneMapped = false;
    // Draw order follows lines.py (ISO 128): hidden lines are computed against the body only, never behind a fastener.
    // Body faces (opaque) -> hidden lines (1) -> fastener faces (1.5, depth only: they hide visible lines, not hidden ones) -> visible lines (2).
    const plainFast = plain.clone(); plainFast.transparent = true; plainFast.toneMapped = false; plainFast.colorWrite = style === 'shape' ? true : false;
    for (const g of groups) for (const m of g.meshes) {
      m.userData.kind = m.material.name;
      if (m.material.name === 'fastener') { m.material = plainFast; m.renderOrder = 1.5 } else m.material = m.material.name === 'accent' ? accent : plain;
    }
    const vis = { edge: LM({ color: INK, linewidth: 1 }), 'edge-accent': LM({ color: RED, linewidth: 1 }), 'edge-fastener': LM({ color: INK, linewidth: 1 }) };
    const hid = { edge: LM({ color: INK, linewidth: .5, transparent: true, opacity: .22, depthWrite: false, depthFunc: THREE.GreaterDepth }),
      'edge-accent': LM({ color: RED, linewidth: .5, transparent: true, opacity: .35, depthWrite: false, depthFunc: THREE.GreaterDepth }) };
    for (const m of Object.values(vis)) { m.transparent = true; m.depthWrite = false }
    for (const g of groups) {
      for (const l of g.lines) {
        const parent = l.src.parent;
        if (hid[l.kind]) { const h = lineSet(l.pos, hid[l.kind]); h.renderOrder = 1; parent.add(h) }
        const v = lineSet(l.pos, vis[l.kind]); v.renderOrder = 2; parent.add(v);
      }
      // silhouettes
      // Outlines of round faces. Hidden ones are drawn for parts (a bore in a block, as lines.py's HLR does) but never
      // for fasteners: a screw shank or stud hidden in its plate is not an edge, and read as stray stubs (Hari, 2026-12-21).
      const fast = m => m.userData.kind === 'fastener';
      const accentMeshes = g.meshes.filter(m => m.material === accent),
        partMeshes = g.meshes.filter(m => m.material !== accent && !fast(m)), fastMeshes = g.meshes.filter(m => m.material !== accent && fast(m));
      g.sil = [];
      for (const [ms, red, hidden] of [[partMeshes, false, true], [fastMeshes, false, false], [accentMeshes, true, true]]) {
        if (!ms.length) continue;
        const s = smoothEdges(ms); if (!s.n) continue;
        const buf = new Float32Array(s.n * 6);
        const geo = new LineSegmentsGeometry(); geo.setPositions(buf);
        const v = new LineSegments2(geo, red ? vis['edge-accent'] : vis.edge); v.frustumCulled = false; v.renderOrder = 2;
        ms[0].parent.add(v);
        if (hidden) { const h = new LineSegments2(geo, red ? hid['edge-accent'] : hid.edge); h.frustumCulled = false; h.renderOrder = 1; ms[0].parent.add(h) }
        g.sil.push({ s, buf, geo, parent: ms[0].parent, last: null });
      }
    }
  }

  // silhouette update: view direction in each group's local frame
  const viewW = new THREE.Vector3(), q = new THREE.Quaternion(), vl = new THREE.Vector3();
  function updateSil() {
    camera.getWorldDirection(viewW);
    for (const g of groups) for (const S of g.sil || []) {
      S.parent.getWorldQuaternion(q); vl.copy(viewW).applyQuaternion(q.invert());
      const key = vl.x.toFixed(5) + vl.y.toFixed(5) + vl.z.toFixed(5); if (key === S.last) continue; S.last = key;
      const { A, N, n } = S.s; let k = 0;
      for (let i = 0; i < n; i++) {
        const a = N[i * 6] * vl.x + N[i * 6 + 1] * vl.y + N[i * 6 + 2] * vl.z;
        const b = N[i * 6 + 3] * vl.x + N[i * 6 + 4] * vl.y + N[i * 6 + 5] * vl.z;
        if (a * b <= 0) { for (let j = 0; j < 6; j++) S.buf[k * 6 + j] = A[i * 6 + j]; k++ }
      }
      k = dropShort(S.buf, k, 2.0);   // a real outline runs the length of a rod or bore; under 2 mm it is a facet tick on a chamfer
      const ib = S.geo.attributes.instanceStart.data; ib.array.set(S.buf.subarray(0, k * 6)); ib.needsUpdate = true;
      S.geo.instanceCount = k;
    }
  }

  // sizing: canvas fills el; pixel ratio follows the visual size
  let composer = null;
  function resize() {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = el.clientWidth || r.width, cssH = el.clientHeight || r.height;
    renderer.setPixelRatio(dpr * r.width / cssW);
    renderer.setSize(cssW, cssH, false);
    const k = r.width / cams.frame[0];           // visual px per design px
    const bw = renderer.domElement.width, bh = renderer.domElement.height;
    for (const m of lineMats) { m.resolution.set(bw, bh); m.linewidth = dpr * (bw / dpr < 520 ? .55 : 1); if (m.userData.w === .5) m.opacity = (m.userData.o ??= m.opacity) * (bw / dpr < 520 ? .5 : 1) }   // ink is one screen pixel at any size: wider half-clear lines smear and the model looks soft
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(cssW, cssH) }
    shiftProj(); draw();
  }

  if (style === 'full') {
    // no ambient-occlusion pass: it smudged soft shadows the stills do not have, and it cost the most per frame
    const [{ EffectComposer }, { RenderPass }, { OutputPass }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/OutputPass.js')]);
    const rt = new THREE.WebGLRenderTarget(1048, 672, { samples: 4, type: THREE.HalfFloatType });   // MSAA: smooth ink
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new OutputPass());
    resize();
  }

  function apply(p) {
    nodes.lift.position.z = p.lift; [nodes.flex.scale.z, nodes.flex.position.z] = flex(p.lift);
    nodes.rotor.rotation.z = THREE.MathUtils.degToRad(p.angle);
    nodes.clamp_l.position.y = nodes.clamp_r.position.y = p.clamp;
  }
  function draw() { updateSil(); composer ? composer.render() : renderer.render(scene, camera) }

  // the loop, the pause button and the drag live in hero.js; the machine turns about its own column
  const pivot = new THREE.Group(); scene.add(pivot); pivot.add(root);
  // tilt (ctl.pitch, a vertical drag), as the other models do: the camera swings up or down about the point it looks at
  const orbit = (P, U, L, a) => { const d = P.map((v, i) => v - L[i]), r = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]], n = Math.hypot(...r), k = r.map(v => v / n);
    const rot = v => { const c = Math.cos(a), s = Math.sin(a), kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
      return v.map((w, i) => w * c + x[i] * s + k[i] * kv * (1 - c)) };
    return [rot(d).map((v, i) => v + L[i]), rot(U)] };
  let tilt = 0;
  const frame = () => {
    if ((ctl.pitch || 0) !== tilt) { tilt = ctl.pitch || 0; const [P, U] = orbit(C.position, C.up, C.look, tilt); camera.up.set(...U); camera.position.set(...P); camera.lookAt(...C.look); camera.updateMatrixWorld() }
    shiftProj(); const pm = camera.projectionMatrix.elements; zoomed(pm, pm.slice(), ctl.zoom, el.clientWidth, el.clientHeight); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    pivot.rotation.z = ctl.yaw; apply(pose(ctl.t)); draw() };
  const watch = new ResizeObserver(() => { resize(); frame() }); watch.observe(el);
  resize(); frame();
  // hover: the point under the pointer, in its node's own mm, and the group it belongs to
  const ray = new THREE.Raycaster(), solid = groups.flatMap(g => g.meshes.map(m => (m.userData.n = NODES.indexOf(g.name), m))), v3 = new THREE.Vector3();
  const pick = (x, y) => { ray.setFromCamera({ x: x / el.clientWidth * 2 - 1, y: 1 - y / el.clientHeight * 2 }, camera); const h = ray.intersectObjects(solid, false)[0]; if (!h) return null;
    const g = h.object.geometry.attributes._group?.getX(h.face.a) | 0; if (!g) return null;
    const [an, ap] = ANCHOR[g]; return { g, node: NODES.indexOf(an), p: ap } };   // the callout points at the part's own place, not at the pointer
  const project = (n, p) => { v3.set(...p); nodes[NODES[n]].localToWorld(v3); v3.project(camera); return [(v3.x + 1) / 2 * el.clientWidth, (1 - v3.y) / 2 * el.clientHeight] };
  const gl = renderer.getContext();
  // which cells of the picture the model covers (el px, 12 px cells), read from the frame just drawn: callouts.js keeps its words off them
  const cover = (cell = 12) => { frame();
    const cw = renderer.domElement.width, ch = renderer.domElement.height, px = new Uint8Array(cw * ch * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const Wd = renderer.domElement.clientWidth || cw, Hd = renderer.domElement.clientHeight || ch, k = cw / Wd, gw = Math.ceil(Wd / cell), gh = Math.ceil(Hd / cell), g = new Uint8Array(gw * gh);
    for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) { const i = (y * cw + x) * 4;
      if (px[i] + px[i + 1] + px[i + 2] < 735) g[Math.min(gh - 1, ((ch - 1 - y) / k / cell) | 0) * gw + Math.min(gw - 1, (x / k / cell) | 0)] = 1 }
    return { cell, gw, gh, g } };
  return { draw: frame, pick, project, cover, hot(g) { HOT.value = g; HL.value.set(...accent()) }, stop() { watch.disconnect(); renderer.dispose(); renderer.forceContextLoss() } };
}

const unpack=async r=>{const b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);return h[0]===31&&h[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b};
