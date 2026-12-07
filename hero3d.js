/* Hero 3D — the O.E monogram as a real WebGL scene (dependency-free, no network).
   Parts: a torus "O", a cube "." and an "E" built from four boxes. Flat banded shading (print feel), pointer-responsive tilt,
   scroll depth, tap = the letters burst apart and reassemble. mount(hero) -> dispose(), or null when WebGL is unavailable /
   the device is low-power (the CSS monogram in .mono-fb stays as the fallback). Pauses off-screen and in hidden tabs;
   one still frame under prefers-reduced-motion. */
(() => {
const VS = `precision mediump float;
attribute vec3 aP, aN; uniform mat4 uMVP; uniform mat3 uR; varying vec3 vN;
void main(){ vN = uR * aN; gl_Position = uMVP * vec4(aP, 1.0); }`;
const FS = `precision mediump float;
varying vec3 vN; uniform vec3 uC;
void main(){
  vec3 n = normalize(vN), L = normalize(vec3(-.45,.7,.75));
  float d = dot(n, L) * .5 + .5, b = floor(d * 4. + .5) / 4.;
  float rim = pow(1. - max(n.z, 0.), 3.);
  vec3 c = uC * (.5 + .5 * b) + vec3(1., .96, .88) * rim * .28;
  gl_FragColor = vec4(c, 1.);
}`;
function sh(gl, t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
function prog(gl, v, f) { const p = gl.createProgram(); gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }

/* meshes: interleaved [px,py,pz,nx,ny,nz] + Uint16 indices */
function box(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2, F = [[[0, 0, 1], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], [[0, 0, -1], [x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]], [[1, 0, 0], [x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]], [[-1, 0, 0], [-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]], [[0, 1, 0], [-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], [[0, -1, 0], [-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]]];
  const v = [], i = []; F.forEach((f, k) => { for (let j = 1; j < 5; j++) v.push(...f[j], ...f[0]); i.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  return { v: new Float32Array(v), i: new Uint16Array(i) };
}
function torus(R, r, seg, sides) {
  const v = [], i = [];
  for (let a = 0; a <= seg; a++) for (let b = 0; b <= sides; b++) {
    const u = a / seg * 6.2832, w = b / sides * 6.2832, cu = Math.cos(u), su = Math.sin(u), cw = Math.cos(w), sw = Math.sin(w);
    v.push((R + r * cw) * cu, (R + r * cw) * su, r * sw, cw * cu, cw * su, sw);
  }
  for (let a = 0; a < seg; a++) for (let b = 0; b < sides; b++) { const p = a * (sides + 1) + b, q = p + sides + 1; i.push(p, q, p + 1, q, q + 1, p + 1); }
  return { v: new Float32Array(v), i: new Uint16Array(i) };
}
const persp = (fov, a, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const m3 = m => [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];

function mount(hero, opts) {
  const story = !!(opts && opts.story);   /* story mode: fragments assemble into the monogram as data-p goes 0 -> 1 (set by app.js from scroll) */
  const canvas = hero.querySelector("canvas.gl"); if (!canvas) return null;
  const RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia && matchMedia("(pointer:coarse)").matches, nav = navigator;
  /* lightweight path: data-saver or a weak phone keeps the CSS monogram instead of a GL context */
  if ((nav.connection && nav.connection.saveData) || (coarse && ((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2)))) return null;
  let gl; try { gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); } catch (e) { gl = null; }
  if (!gl) return null;
  let P; try { P = prog(gl, VS, FS); } catch (e) { console.warn("Hero3D shader:", e.message); return null; }
  const OR = [.97, .58, .13], PA = [.94, .92, .87], IN = [.09, .08, .07];
  const spec = [
    { m: torus(1, .4, coarse ? 36 : 56, coarse ? 16 : 24), at: [-1.75, 0, 0], c: OR, dir: [-1, .6, .4], spin: [.6, 1.4] },
    { m: box(.46, .46, .46), at: [-.3, -.86, 0], c: IN, dir: [0, -1.2, .8], spin: [1.6, .8] },
    { m: box(.44, 2.4, .72), at: [.95, 0, 0], c: PA, dir: [-.6, 0, .5], spin: [0, .5] },
    { m: box(1.3, .44, .72), at: [1.62, 1.0, 0], c: PA, dir: [.8, 1, .3], spin: [.8, 0] },
    { m: box(1.0, .44, .72), at: [1.47, 0, 0], c: PA, dir: [1.2, 0, .6], spin: [0, 1.2] },
    { m: box(1.3, .44, .72), at: [1.62, -1.0, 0], c: PA, dir: [.8, -1, .3], spin: [-.8, 0] }
  ];
  const aP = gl.getAttribLocation(P, "aP"), aN = gl.getAttribLocation(P, "aN"), uM = gl.getUniformLocation(P, "uMVP"), uR = gl.getUniformLocation(P, "uR"), uC = gl.getUniformLocation(P, "uC");
  spec.forEach(s => { s.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, s.vb); gl.bufferData(gl.ARRAY_BUFFER, s.m.v, gl.STATIC_DRAW); s.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.m.i, gl.STATIC_DRAW); });
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(P);

  let W = 0, H = 0, raf = 0, vis = true, tabVis = !document.hidden, dead = false;
  const st = { rx: 0, ry: 0, pulse: 0, last: 0, p: story ? 0 : 1, t0: performance.now() };
  const SCAT = [[-3.4, 2.4, 1.6, 2.4, 1.6], [2.9, -2.6, -1, -2, 2.6], [.4, 3.2, .6, 3, -1.2], [-2.6, -2.7, 1.2, -2.6, 1], [3.6, 1.9, -1.6, 1.8, -2.4], [-.6, -.4, 3.2, -1, 2.8]];
  const size = () => { const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2); W = Math.max(2, Math.round(canvas.clientWidth * dpr)); H = Math.max(2, Math.round(canvas.clientHeight * dpr)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.viewport(0, 0, W, H); };
  function frame(now) {
    raf = 0; if (dead) return;
    const t = (now - st.t0) / 1000, dt = Math.min(.05, (now - (st.last || now)) / 1000); st.last = now;
    const mx = +hero.style.getPropertyValue("--mx") || 0, my = +hero.style.getPropertyValue("--my") || 0;
    const sc = Math.min(1, Math.max(0, (window.scrollY || 0) / Math.max(1, hero.offsetHeight)));
    const k = 1 - Math.exp(-dt * 5);
    const tp = story ? (RM ? 1 : Math.min(1, Math.max(0, +hero.dataset.p || 0))) : 1; st.p += (tp - st.p) * (RM ? 1 : k); const q = Math.min(1, st.p / .6), as = story ? q * q * (3 - 2 * q) : 1;
    st.ry += ((RM ? -.42 : (story ? Math.sin(t * .5) * .22 + (1 - as) * 1.1 : mx * .6 + Math.sin(t * .5) * .18 - sc * .9)) - st.ry) * k; st.rx += ((RM ? .16 : (story ? .1 + Math.cos(t * .4) * .05 : my * .35 + .08 + Math.cos(t * .4) * .06)) - st.rx) * k;
    st.pulse = Math.max(0, st.pulse - dt * .85);
    const burst = st.pulse > 0 ? Math.sin(Math.PI * (1 - st.pulse)) : 0, asp = W / H, dist = Math.max(10, 6.7 / (.617 * asp)) + (story ? 0 : sc * 2);
    const proj = persp(.62, asp, .1, 60), view = mul(trans(0, story ? .2 : sc * .4 + 1.1, -dist - (story ? (1 - as) * 2.5 : 0)), mul(rotX(st.rx), mul(rotY(st.ry), trans(.24, 0, 0))));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const R0 = mul(rotX(st.rx), rotY(st.ry));
    spec.forEach((s, si) => {
      const e = burst * 2.2, ps = st.pulse > 0 ? (1 - st.pulse) * 6.2832 : 0, sp = SCAT[si % 6], f = 1 - as;
      const Rp = mul(rotX(s.spin[0] * ps * .5 + sp[3] * f), mul(rotY(s.spin[1] * ps * .5 + sp[4] * f), rotZ(story ? sp[3] * f * .5 : 0)));
      const T = trans(s.at[0] + s.dir[0] * e + (sp[0] - s.at[0]) * f, s.at[1] + s.dir[1] * e + (sp[1] - s.at[1]) * f, s.at[2] + s.dir[2] * e + (sp[2] - s.at[2]) * f);
      gl.uniformMatrix4fv(uM, false, mul(proj, mul(view, mul(T, Rp)))); gl.uniformMatrix3fv(uR, false, m3(mul(R0, Rp)));
      gl.uniform3fv(uC, s.c);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.vb); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.ib); gl.drawElements(gl.TRIANGLES, s.m.i.length, gl.UNSIGNED_SHORT, 0);
    });
    if (!RM && vis && tabVis) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  const ro = window.ResizeObserver ? new ResizeObserver(() => { size(); kick(); }) : null; if (ro) ro.observe(canvas); size();
  const io = window.IntersectionObserver ? new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) kick(); }) : null; if (io) io.observe(hero);
  const onVis = () => { tabVis = !document.hidden; if (tabVis) kick(); }; document.addEventListener("visibilitychange", onVis);
  const onTap = () => { if (!RM && st.pulse <= 0) { st.pulse = 1; kick(); } }; canvas.addEventListener("pointerdown", onTap);
  const onLost = e => { e.preventDefault(); dead = true; hero.classList.remove("gl-on"); }; canvas.addEventListener("webglcontextlost", onLost);
  hero.classList.add("gl-on"); kick();
  return function dispose() { dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("pointerdown", onTap); canvas.removeEventListener("webglcontextlost", onLost); const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); hero.classList.remove("gl-on"); };
}
window.Hero3D = { mount };
})();
