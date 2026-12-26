// Live hero, light build: OGL core (renderer, camera, mesh) and a small GLB reader.
// Shading is the same Phong rig render.py uses for the v5 stills: three camera-relative
// lights (key top-left, fill right, rim behind), per-material ambient / diffuse / specular.
import { Renderer } from 'ogl/core/Renderer.js';
import { Camera } from 'ogl/core/Camera.js';
import { Transform } from 'ogl/core/Transform.js';
import { Geometry } from 'ogl/core/Geometry.js';
import { Program } from 'ogl/core/Program.js';
import { Mesh } from 'ogl/core/Mesh.js';
import { Raycast } from 'ogl/extras/Raycast.js';
import { Vec3 } from 'ogl/math/Vec3.js';
import { pose, CYCLE, NODES, ANCHOR, accent, flex } from './pose.js';

// colour, ambient, diffuse, specular, specular power, edge opacity (render.py MAT)
const MAT = {
  alu: ['#c3c7cd', .30, .75, .45, 30, .55], dark: ['#2e3035', .25, .80, .35, 25, .35], steel: ['#a3a8ae', .30, .70, .80, 60, .50],
  accent: ['#1740D8', .30, .75, .30, 20, .45], holder: ['#ebeae6', .35, .70, .20, 15, .45], fastener: ['#232428', .25, .80, .60, 40, 0], belt: ['#18191b', .25, .80, .05, 5, 0], thread: ['#a3a8ae', .30, .70, .80, 60, 0],
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

const VS = `#version 300 es
in vec3 position; in vec3 normal; in float _group;
uniform mat4 modelViewMatrix, projectionMatrix; uniform mat3 normalMatrix;
out vec3 vN; out vec3 vP; out vec3 vL; out float vG;
void main(){ vG = _group; vL = position; vec4 p = modelViewMatrix * vec4(position,1.); vP = p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }`;
const FS = () => `#version 300 es
precision highp float;
uniform vec3 uColor, uHL; uniform vec4 uK; uniform int uNode, uHot; in vec3 vN; in vec3 vP; in vec3 vL; in float vG; out vec4 o;
void main(){ bool me = uHot > 0 && int(vG + .5) == uHot; /* the part's own group, cad/web3d.py */ vec3 col = me ? uHL : uColor; if (uHot > 0 && !me) col = mix(col, vec3(.5 + .4 * dot(col, vec3(.3, .59, .11))), .78);
  vec3 n = normalize(vN); vec3 v = normalize(-vP); if (dot(n, v) < 0.) n = -n;
  vec3 L[3] = vec3[3](normalize(vec3(-.8,1.6,1.)), normalize(vec3(1.5,.4,1.)), normalize(vec3(.2,1.,-1.)));
  float I[3] = float[3](.8,.35,.25);
  float d = 0., s = 0.;
  for (int i = 0; i < 3; i++) { d += I[i] * max(dot(n, L[i]), 0.); s += I[i] * pow(max(dot(reflect(-L[i], n), v), 0.), uK.w); }
  o = vec4(col * (uK.x + uK.y * d) + vec3(uK.z * s), 1.);
}`;
const LVS = `#version 300 es
in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const LFS = `#version 300 es
precision highp float; uniform vec4 uC; out vec4 o; void main(){ o = uC; }`;

async function fetchGLB(url, onProgress) {
  const r = await fetch(url); const total = +r.headers.get('content-length') || 0;
  const rd = r.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress && onProgress(got, total) }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length }
  if (buf[0] === 31 && buf[1] === 139) return glb(new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
  return glb(buf);
}
function glb(buf) {
  const dv = new DataView(buf.buffer), jl = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jl)));
  const bin = buf.buffer.slice(28 + jl);
  return { json, bin };
}

const zoomed = (e, b, Z, W, H) => { const z = Z?.z || 1; for (let i = 0; i < 16; i++) e[i] = b[i]; if (z === 1 || !W || !H) return e;   // the zoom of hero.js: a scale about the page, after the projection (Z.ox, Z.oy in px)
  const tx = z - 1 + 2 * Z.ox / W, ty = 1 - z - 2 * Z.oy / H; for (let c = 0; c < 4; c++) { const w = b[c * 4 + 3]; e[c * 4] = z * b[c * 4] + tx * w; e[c * 4 + 1] = z * b[c * 4 + 1] + ty * w } return e };
export async function mountHero(el, { model = 'rotary-lite.glb', cams, ctl, onProgress } = {}) {
  // the brand red follows the site theme: #1740D8 in North star (Figma Theme mode 278:0)
  const star = document.documentElement.dataset.theme === 'star'; MAT.accent[0] = '#6A4C9C';   // coloured: the client's colour, as in the pictures (Case 04)
  ctl.len = CYCLE;
  const C = cams.full;
  const renderer = new Renderer({ dpr: Math.min(2, devicePixelRatio || 1), antialias: true, alpha: false });
  const gl = renderer.gl; gl.clearColor(1, 1, 1, 1);
  const camera = new Camera(gl, { fov: C.fov, aspect: cams.frame[0] / cams.frame[1], near: 200, far: 6000 });
  camera.up.set(...C.up); camera.position.set(...C.position); camera.lookAt(C.look);
  camera.perspective({ fov: C.fov, aspect: cams.frame[0] / cams.frame[1] });
  camera.projectionMatrix[8] = C.wx; camera.projectionMatrix[9] = C.wy;
  const base = [...camera.projectionMatrix];
  const scene = new Transform();

  const { json, bin } = await fetchGLB(model, onProgress);
  const acc = i => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    const T = a.componentType === 5126 ? Float32Array : a.componentType === 5125 ? Uint32Array : Uint16Array;
    const n = a.count * (a.type === 'VEC3' ? 3 : 1);
    return new T(bin, v.byteOffset || 0, n);
  };
  const progs = {}, HOT = { value: 0 }, HL = { value: accent() };
  const prog = (name, node) => progs[name + (name.startsWith('edge') ? '' : node)] ||= (() => {
    if (name.startsWith('edge')) {
      const k = name === 'edge-accent' ? .45 : .4;
      return new Program(gl, { vertex: LVS, fragment: LFS, transparent: true, depthWrite: false, uniforms: { uC: { value: [.102, .102, .102, name === 'edge-fastener' ? 0 : k] } } });
    }
    const [c, a, d, s, p] = MAT[name] || MAT.alu;
    return new Program(gl, { vertex: VS, fragment: FS(), cullFace: false, uniforms: { uColor: { value: rgb(c) }, uK: { value: [a, d, s, p] }, uNode: { value: node }, uHot: HOT, uHL: HL } });
  })();
  const solid = [];
  const nodes = json.nodes.map(n => { const t = new Transform(); t.name = n.name; return t });
  json.nodes.forEach((n, i) => {
    (n.children || []).forEach(c => nodes[c].setParent(nodes[i]));
    if (n.mesh === undefined) return;
    for (const p of json.meshes[n.mesh].primitives) {
      const mname = json.materials[p.material].name;
      if (mname === 'edge-fastener') continue;
      const attrs = { position: { size: 3, data: acc(p.attributes.POSITION) } };
      if (p.attributes.NORMAL !== undefined) attrs.normal = { size: 3, data: acc(p.attributes.NORMAL) };
      if (p.indices !== undefined) attrs.index = { data: acc(p.indices) };
      if (p.attributes._GROUP !== undefined) attrs._group = { size: 1, data: acc(p.attributes._GROUP) };
      const m = new Mesh(gl, { geometry: new Geometry(gl, attrs), program: prog(mname, NODES.indexOf(n.name)), mode: p.mode === 1 ? gl.LINES : gl.TRIANGLES, frustumCulled: false });
      m.renderOrder = p.mode === 1 ? 1 : 0;
      m.setParent(nodes[i]); if (p.mode !== 1) { m.n = NODES.indexOf(n.name); m.P = attrs.position.data; m.I = attrs.index?.data; m.G = attrs._group?.data; solid.push(m) }
    }
  });
  nodes[0].setParent(scene);
  el.appendChild(gl.canvas);   // only once there is something to draw: an empty WebGL canvas shows black
  const N = Object.fromEntries(nodes.map(n => [n.name, n]));

  function resize() {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const cssW = el.clientWidth || r.width, cssH = el.clientHeight || r.height;
    renderer.dpr = Math.min(2, devicePixelRatio || 1) * r.width / cssW;
    renderer.setSize(cssW, cssH);
    gl.canvas.style.width = ''; gl.canvas.style.height = '';
    draw();
  }
  function apply(p) {
    N.lift.position.z = p.lift; [N.flex.scale.z, N.flex.position.z] = flex(p.lift); N.rotor.rotation.z = p.angle * Math.PI / 180;
    N.clamp_l.position.y = N.clamp_r.position.y = p.clamp;
  }
  function draw() {
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    renderer.render({ scene, camera, sort: true });
  }
  // tilt (ctl.pitch, a vertical drag), as the other models do: the camera swings up or down about the point it looks at
  const orbit = (P, U, L, a) => { const d = P.map((v, i) => v - L[i]), r = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]], n = Math.hypot(...r), k = r.map(v => v / n);
    const rot = v => { const c = Math.cos(a), s = Math.sin(a), kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
      return v.map((w, i) => w * c + x[i] * s + k[i] * kv * (1 - c)) };
    return [rot(d).map((v, i) => v + L[i]), rot(U)] };
  let tilt = 0;
  const frame = () => {
    if ((ctl.pitch || 0) !== tilt) { tilt = ctl.pitch || 0; const [P, U] = orbit(C.position, C.up, C.look, tilt); camera.up.set(...U); camera.position.set(...P); camera.lookAt(C.look) }
    zoomed(camera.projectionMatrix, base, ctl.zoom, el.clientWidth, el.clientHeight);
    nodes[0].rotation.z = ctl.yaw; apply(pose(ctl.t)); draw() };
  new ResizeObserver(() => { resize(); frame() }).observe(el);
  resize(); frame();
  // hover: the point under the pointer, in its node's own mm, and the group it belongs to
  const ray = new Raycast(), v = new Vec3();
  const pick = (x, y) => { ray.castMouse(camera, [x / el.clientWidth * 2 - 1, 1 - y / el.clientHeight * 2]); const h = ray.intersectMeshes(solid)[0]; if (!h) return null;
    const g = groupAt(h, h.hit.localPoint); if (!g) return null; const [an, ap] = ANCHOR[g]; return { g, node: NODES.indexOf(an), p: ap } };
  // the group of the triangle the point lies on (every triangle belongs to one part, so to one group)
  function groupAt(m, q) {
    const P = m.P, I = m.I, G = m.G; if (!G || !I) return 0; let best = 0, bd = 1e9;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const wx = q.x - P[a], wy = q.y - P[a + 1], wz = q.z - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nn = nx * nx + ny * ny + nz * nz; if (!nn) continue;
      const d = Math.abs(wx * nx + wy * ny + wz * nz) / Math.sqrt(nn); if (d > .5 || d >= bd) continue;
      const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, wu = wx * ux + wy * uy + wz * uz, wv = wx * vx + wy * vy + wz * vz, D = uv * uv - uu * vv;
      const s = (uv * wv - vv * wu) / D, r = (uv * wu - uu * wv) / D; if (s < -1e-3 || r < -1e-3 || s + r > 1.001) continue;
      bd = d; best = G[I[t]];
    }
    return best | 0;
  }
  const project = (n, p) => { camera.project(v.set(...p).applyMatrix4(N[NODES[n]].worldMatrix)); /* OGL: the camera projects, not the vector */ return [(v.x + 1) / 2 * el.clientWidth, (1 - v.y) / 2 * el.clientHeight] };
  // which cells of the picture the model covers (el px, 12 px cells), read from the frame just drawn: callouts.js keeps its words off them
  const cover = (cell = 12) => { frame();
    const cw = gl.canvas.width, ch = gl.canvas.height, px = new Uint8Array(cw * ch * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const Wd = gl.canvas.clientWidth || cw, Hd = gl.canvas.clientHeight || ch, k = cw / Wd, gw = Math.ceil(Wd / cell), gh = Math.ceil(Hd / cell), g = new Uint8Array(gw * gh);
    for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) { const i = (y * cw + x) * 4;
      if (px[i] + px[i + 1] + px[i + 2] < 735) g[Math.min(gh - 1, ((ch - 1 - y) / k / cell) | 0) * gw + Math.min(gw - 1, (x / k / cell) | 0)] = 1 }
    return { cell, gw, gh, g } };
  return { draw: frame, pick, project, cover, hot(g) { HOT.value = g; HL.value = accent() }, stop() { gl.getExtension('WEBGL_lose_context')?.loseContext() } };
}
