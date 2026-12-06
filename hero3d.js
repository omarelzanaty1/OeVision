/* Hero 3D — dependency-free WebGL (no library, no network).
   A displaced icosphere with fresnel rim light + a particle shell, reacting to pointer, scroll and taps.
   mount(hero) -> dispose(). Returns null when WebGL is unavailable (the CSS orbit rings stay as the fallback).
   Pauses when off-screen or the tab is hidden; renders a single still frame under prefers-reduced-motion. */
(() => {
const VS = `
precision mediump float;
attribute vec3 aP; uniform mat4 uMVP; uniform mat3 uR; uniform float uT, uAmp; varying vec3 vN, vP; varying float vD;
float f(vec3 p){ return sin(p.x*2.3+uT*.9)+sin(p.y*2.9-uT*1.1)+sin(p.z*3.1+uT*.7)+.5*sin((p.x+p.y+p.z)*4.7-uT*1.6); }
vec3 g(vec3 p){ return vec3(2.3*cos(p.x*2.3+uT*.9)+2.35*cos((p.x+p.y+p.z)*4.7-uT*1.6), 2.9*cos(p.y*2.9-uT*1.1)+2.35*cos((p.x+p.y+p.z)*4.7-uT*1.6), 3.1*cos(p.z*3.1+uT*.7)+2.35*cos((p.x+p.y+p.z)*4.7-uT*1.6)); }
void main(){
  vec3 n0 = normalize(aP); float d = f(aP) * .055 * uAmp; vec3 gr = g(aP) * .055 * uAmp;
  vec3 pos = aP * (1.0 + d); vec3 nn = normalize(n0 - (gr - dot(gr, n0) * n0) * .9);
  vN = uR * nn; vP = pos; vD = d; gl_Position = uMVP * vec4(pos, 1.0);
}`;
const FS = `
precision mediump float; varying vec3 vN, vP; varying float vD; uniform float uT;
void main(){
  vec3 n = normalize(vN), v = vec3(0.,0.,1.);
  float ndv = max(dot(n, v), 0.); float fr = pow(1. - ndv, 2.4);
  vec3 blue = vec3(.06,.45,.73), org = vec3(.97,.58,.13), ink = vec3(.025,.035,.06);
  float k = smoothstep(-.55, .75, n.y * .7 + n.x * .45 + sin(uT * .35) * .25 + vD * 3.);
  vec3 col = mix(blue, org, k);
  vec3 L = normalize(vec3(-.5,.7,.8)); float diff = max(dot(n, L), 0.);
  vec3 H = normalize(L + v); float spec = pow(max(dot(n, H), 0.), 48.);
  float lines = smoothstep(.44, .5, abs(fract(vP.y * 7. + vD * 6. + uT * .12) - .5));
  vec3 c = ink + col * (.12 + .75 * diff) + col.zyx * fr * .9 + spec * .55;
  c = mix(c, c * .55, lines * .55 * (1. - fr));
  gl_FragColor = vec4(c, 1.);
}`;
const PVS = `precision mediump float; attribute vec3 aP; attribute float aS; uniform mat4 uMVP; uniform float uT, uPx; varying float vA;
void main(){ gl_Position = uMVP * vec4(aP, 1.); gl_PointSize = (1.0 + aS * 2.2) * uPx; vA = .35 + .65 * (.5 + .5 * sin(uT * 1.4 + aS * 40.)); }`;
const PFS = `precision mediump float; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(c)); float al = a * vA * .8; gl_FragColor = vec4(vec3(1., .78, .5) * al, al); }`;

function sh(gl, t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
function prog(gl, v, f) { const p = gl.createProgram(); gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
function ico(level) {
  const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(a => { const l = Math.hypot(...a); return a.map(x => x / l); });
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let i = 0; i < level; i++) { const c = {}, mid = (a, b) => { const k = a < b ? a + "_" + b : b + "_" + a; if (c[k] !== undefined) return c[k]; const m = [(v[a][0] + v[b][0]) / 2, (v[a][1] + v[b][1]) / 2, (v[a][2] + v[b][2]) / 2], l = Math.hypot(...m); v.push(m.map(x => x / l)); return (c[k] = v.length - 1); }; const nf = []; f.forEach(([a, b, d]) => { const ab = mid(a, b), bd = mid(b, d), da = mid(d, a); nf.push([a, ab, da], [b, bd, ab], [d, da, bd], [ab, bd, da]); }); f = nf; }
  return { p: new Float32Array(v.flat()), i: new Uint16Array(f.flat()) };
}
const persp = (fov, a, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const trans = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const scl = s => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const m3 = m => [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];

function mount(hero) {
  const canvas = hero.querySelector("canvas.gl"); if (!canvas) return null;
  const RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let gl; try { gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); } catch (e) { gl = null; }
  if (!gl) return null;
  let P1, P2; try { P1 = prog(gl, VS, FS); P2 = prog(gl, PVS, PFS); } catch (e) { console.warn("Hero3D shader:", e.message); return null; }
  const coarse = window.matchMedia && matchMedia("(pointer:coarse)").matches, g = ico(coarse ? 4 : 5);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.p, gl.STATIC_DRAW);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
  const N = coarse ? 140 : 320, pp = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.2832, r = 1.55 + Math.random() * 1.1, s = Math.sqrt(1 - u * u); pp[i * 4] = r * s * Math.cos(a); pp[i * 4 + 1] = r * u; pp[i * 4 + 2] = r * s * Math.sin(a); pp[i * 4 + 3] = Math.random(); }
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, pp, gl.STATIC_DRAW);
  const U = (p, n) => gl.getUniformLocation(p, n), A = (p, n) => gl.getAttribLocation(p, n);
  const u1 = { mvp: U(P1, "uMVP"), r: U(P1, "uR"), t: U(P1, "uT"), amp: U(P1, "uAmp") }, u2 = { mvp: U(P2, "uMVP"), t: U(P2, "uT"), px: U(P2, "uPx") };
  const a1 = A(P1, "aP"), a2 = A(P2, "aP"), a3 = A(P2, "aS");
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let W = 0, H = 0, dpr = 1, raf = 0, vis = true, tabVis = !document.hidden, dead = false;
  const st = { rx: 0, ry: 0, tx: 0, ty: 0, amp: 1, pulse: 0, last: 0, t0: performance.now() };
  const size = () => { dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2); W = Math.max(2, Math.round(canvas.clientWidth * dpr)); H = Math.max(2, Math.round(canvas.clientHeight * dpr)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.viewport(0, 0, W, H); };
  function frame(now) {
    raf = 0; if (dead) return; const t = (now - st.t0) / 1000, dt = Math.min(.05, (now - (st.last || now)) / 1000); st.last = now;
    const mx = +hero.style.getPropertyValue("--mx") || 0, my = +hero.style.getPropertyValue("--my") || 0;
    const sc = Math.min(1, Math.max(0, (window.scrollY || 0) / Math.max(1, hero.offsetHeight)));
    st.tx = mx * .55; st.ty = my * .4; const k = 1 - Math.exp(-dt * 4); st.rx += (st.ty - st.rx) * k; st.ry += (st.tx - st.ry) * k;
    st.pulse = Math.max(0, st.pulse - dt * 1.4); const prox = Math.min(1, Math.hypot(mx, my));
    const amp = RM ? 1 : 1 + prox * .6 + st.pulse * 1.4;
    const asp = W / H, spin = RM ? .6 : t * .18 + sc * 2.2;
    const proj = persp(.62, asp, .1, 40), view = mul(trans(0, sc * .35, -5.6 + sc * .8), mul(rotX(st.rx + .25 + Math.sin(t * .3) * .05), rotY(st.ry + spin)));
    const mvp = mul(proj, mul(view, scl(1.28 - sc * .2)));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P1); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.uniformMatrix4fv(u1.mvp, false, mvp); gl.uniformMatrix3fv(u1.r, false, m3(mul(rotX(st.rx + .25), rotY(st.ry + spin)))); gl.uniform1f(u1.t, RM ? 2 : t); gl.uniform1f(u1.amp, amp);
    gl.drawElements(gl.TRIANGLES, g.i.length, gl.UNSIGNED_SHORT, 0);
    gl.useProgram(P2); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(a2); gl.vertexAttribPointer(a2, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(a3); gl.vertexAttribPointer(a3, 1, gl.FLOAT, false, 16, 12);
    gl.uniformMatrix4fv(u2.mvp, false, mul(proj, mul(trans(0, sc * .35, -5.6), mul(rotX(.25), rotY(-t * .05 + st.ry * .5))))); gl.uniform1f(u2.t, t); gl.uniform1f(u2.px, dpr);
    gl.drawArrays(gl.POINTS, 0, N);
    if (!RM && vis && tabVis) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  const ro = window.ResizeObserver ? new ResizeObserver(() => { size(); kick(); }) : null; if (ro) ro.observe(canvas); size();
  const io = window.IntersectionObserver ? new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) kick(); }) : null; if (io) io.observe(hero);
  const onVis = () => { tabVis = !document.hidden; if (tabVis) kick(); }; document.addEventListener("visibilitychange", onVis);
  const onTap = () => { st.pulse = 1; kick(); }; canvas.addEventListener("pointerdown", onTap);
  const onLost = e => { e.preventDefault(); dead = true; hero.classList.remove("gl-on"); }; canvas.addEventListener("webglcontextlost", onLost);
  hero.classList.add("gl-on"); kick();
  return function dispose() { dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("pointerdown", onTap); canvas.removeEventListener("webglcontextlost", onLost); const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); };
}
window.Hero3D = { mount };
})();
