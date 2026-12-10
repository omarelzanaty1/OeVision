/* O.E Vision — cinematic logo (engine + intro + interactive hero logo).
   The WebGL engine below is the approved oe-logo-fx.html implementation, carried over unchanged:
   same logo outlines, geometry, shaders, timeline, sparks, dust, light sweep and synthesized sound.
   The only additions are hooks: a time override (tau), a placement transform, a view transform
   and resource tracking so the one WebGL context can be reused by the intro and by the hero. */
(function () {
  'use strict';

  function build(canvas, tagEl, opts) {
    var E = { canvas: canvas, dprMax: (opts && opts.dprMax) || 2 };
    var bufs = [], progs = [], texs = [];
    function track(b) { bufs.push(b); return b; }
    function trackT(t) { texs.push(t); return t; }
    function trackP(p) { progs.push(p); return p; }
    var gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || canvas.getContext('experimental-webgl');
    if (!gl) return null;
    tagEl = tagEl || { style: {} };

  // Outline of the blue and orange halves, traced from the logo (flat x,y list, 850 x 850 logo space)
  var BLUE = [614.2,275.8,607.5,266.2,599.8,256.8,587.8,244.0,572.0,230.0,564.5,224.2,554.2,217.2,542.2,210.0,531.0,204.2,517.5,198.8,517.0,198.2,499.0,192.0,475.0,186.0,465.0,184.0,462.8,184.0,458.8,183.0,451.2,182.0,429.0,180.2,405.0,180.5,394.8,181.2,380.0,183.0,358.8,187.0,350.8,189.0,349.2,189.8,347.0,190.0,335.8,193.5,320.8,200.0,300.2,211.2,282.2,223.2,263.5,238.5,247.0,254.8,233.0,271.5,220.0,290.5,210.0,308.8,201.0,330.0,196.0,345.2,191.0,366.5,188.0,389.2,187.2,403.8,187.2,414.0,188.2,432.0,192.2,459.8,193.0,461.8,193.2,464.5,194.0,466.5,194.0,468.0,195.0,470.8,196.2,477.0,200.0,490.0,203.0,498.0,203.0,499.0,204.0,500.8,204.0,501.8,205.0,503.5,205.2,505.0,205.8,505.5,208.0,512.0,212.8,522.5,213.8,523.0,216.5,521.8,217.5,521.8,221.5,520.0,229.2,517.8,231.0,516.8,232.0,516.8,251.5,509.8,252.5,509.8,259.5,507.0,267.2,504.8,267.8,504.2,258.8,484.8,253.8,470.8,249.8,456.0,246.8,439.0,245.2,419.8,245.5,403.8,246.8,390.2,249.8,373.8,254.0,358.5,259.8,343.5,268.8,325.8,277.2,312.8,288.5,298.8,298.8,288.2,309.8,278.8,323.8,268.8,333.8,262.8,341.5,258.8,354.5,253.0,365.5,249.0,380.8,244.8,390.8,242.8,412.8,240.2,434.5,240.2,450.0,241.8,462.0,243.8,475.2,247.0,486.2,250.8,487.2,250.8,500.0,255.8,502.2,257.2,501.8,258.0,493.0,261.0,488.8,263.0,484.8,264.2,484.2,264.8,479.5,266.2,479.0,266.8,464.0,272.2,457.8,275.0,453.8,276.2,453.2,276.8,448.5,278.2,448.0,278.8,440.8,281.2,440.2,281.8,430.5,285.2,430.0,285.8,428.5,286.0,426.8,287.0,422.8,288.2,422.2,288.8,417.5,290.2,417.0,290.8,409.8,293.2,409.2,293.8,401.0,297.0,397.5,298.0,393.2,300.0,326.2,325.8,326.0,328.2,329.0,381.0,330.0,381.0,340.8,376.8,341.8,376.8,343.5,375.8,356.5,371.0,360.8,369.8,362.5,368.8,366.2,367.8,389.8,358.8,390.8,358.8,394.5,357.0,415.2,349.8,438.8,340.8,439.8,340.8,443.5,339.0,464.2,331.8,487.8,322.8,488.8,322.8,492.5,321.0,513.2,313.8,515.0,312.8,516.0,312.8,552.5,299.0,562.2,295.8,564.0,294.8,565.0,294.8,571.5,292.0,585.8,286.8,586.8,286.8,588.5,285.8,613.0,276.8,614.0,276.8];
  var ORANGE = [638.8,309.5,637.8,309.5,590.2,325.5,584.5,327.0,584.0,327.5,592.0,344.8,597.8,361.2,598.0,363.2,598.8,364.8,599.0,366.8,600.8,372.5,602.0,379.8,602.8,381.8,604.8,396.0,605.5,406.0,605.5,425.0,605.0,432.2,603.0,447.8,599.8,462.2,594.8,478.0,594.2,478.5,592.0,485.0,588.0,493.8,579.8,508.5,570.0,522.5,559.0,535.2,552.8,541.5,545.5,548.0,532.5,558.0,520.0,566.0,507.0,572.8,499.8,576.0,490.0,579.8,477.2,583.8,459.0,587.8,445.0,589.5,432.5,590.2,412.5,589.8,395.8,587.8,377.5,583.8,376.0,583.0,374.0,582.8,373.2,582.2,364.5,579.8,364.0,579.2,361.8,578.8,347.0,572.5,347.5,571.8,352.2,569.8,353.2,569.8,354.2,569.0,361.2,566.8,362.2,566.0,369.2,563.8,370.2,563.0,371.8,562.8,375.5,561.0,377.0,560.8,396.8,553.0,438.2,537.8,445.2,534.8,446.2,534.8,447.2,534.0,454.2,531.8,455.2,531.0,462.2,528.8,463.2,528.0,468.5,526.0,470.0,525.8,489.8,518.0,523.2,505.8,524.0,504.5,521.5,450.0,484.5,463.0,483.2,463.8,481.5,464.0,480.5,464.8,470.5,468.0,469.2,468.8,467.5,469.0,466.5,469.8,455.8,473.2,455.2,473.8,453.5,474.0,451.8,475.0,441.8,478.2,441.2,478.8,439.5,479.0,438.2,479.8,430.5,482.2,430.0,482.8,427.8,483.2,426.5,484.0,425.5,484.0,422.2,485.5,416.5,487.2,416.0,487.8,411.5,489.0,401.2,493.0,383.5,499.0,382.2,499.8,380.5,500.0,379.5,500.8,367.5,505.0,366.5,505.0,365.5,505.8,358.2,508.0,353.5,510.0,352.5,510.0,350.8,511.0,344.2,513.0,339.5,515.0,338.5,515.0,336.8,516.0,315.5,523.2,315.0,523.8,312.8,524.2,311.5,525.0,310.5,525.0,286.2,534.0,279.5,536.0,278.5,536.8,266.5,541.0,265.5,541.0,264.5,541.8,257.2,544.0,252.5,546.0,251.5,546.0,249.8,547.0,239.8,550.2,239.2,550.8,237.5,551.0,235.5,552.0,235.2,552.8,249.2,571.2,257.2,580.2,265.8,588.8,281.2,602.0,296.0,612.5,312.8,622.2,319.8,625.8,332.5,631.0,333.5,631.8,335.0,632.0,341.5,634.8,349.2,637.0,350.5,637.8,351.8,637.8,357.5,639.8,369.5,642.8,372.0,643.0,373.8,643.8,395.8,647.8,421.5,650.0,447.0,649.8,467.8,647.8,490.0,643.8,506.0,639.8,507.5,639.0,513.2,637.5,524.5,632.8,525.5,632.0,526.8,631.8,538.8,625.8,539.5,625.0,549.8,619.5,566.5,608.5,584.0,594.8,602.5,577.0,616.8,560.2,627.5,545.0,637.5,528.0,643.8,515.2,647.8,505.8,654.8,485.2,656.2,478.8,656.8,478.0,657.2,474.8,657.8,474.0,659.5,465.5,662.5,444.8,663.5,429.8,663.5,412.8,662.8,400.0,661.8,390.0,661.0,387.0,660.8,382.8,658.8,373.0,658.8,371.0,658.0,369.0,656.8,361.8,653.8,349.8,648.8,333.5,647.2,330.2,643.8,320.2];

  var NAME = 'Omar ELzanaty';
  var TH = 20 * Math.PI / 180, TAN = Math.tan(TH);
  var C = { x: 423.7, y: 414.5 };      // centre of the middle bar in logo space
  var ORX = 425.5, ORY = 415;          // logo-space point that becomes the world origin
  var L0 = 209.6, T0 = 55.4;           // middle bar: length / thickness in the finished logo
  var LD = 54, TD = 10;                // writing dash: a thin upright bar
  var FS = 52, SP = 2;                 // name: font size and letter spacing
  var TXT_X = -(TD + 6) / 2;           // name sits left of centre so name + dash are centred together
  var DEPTH = 44, DEPTH_D = 20;        // thickness of the 3D pieces / of the writing dash
  var FOV = 28 * Math.PI / 180;
  var START = 1.0;                     // the empty lead-in is cut
  var DUR = 7.6 - START;

  // Timeline, in seconds (before START is removed)
  var SLIDE  = [0.3, 1.0];
  var TYPE   = [1.3, 2.9];   // the dash writes the name, one letter at a time
  var GROW   = [3.5, 4.5];   // it tilts, grows and travels to the middle
  var COLOR  = [3.8, 4.5];   // white turns into the blue-orange gradient
  var R_TXT  = [3.6, 4.4];   // the name recedes backwards
  var PIECES = [4.5, 5.6];   // blue from above, orange from below
  var IMPACT = 5.3;          // the halves lock in: shock ring, flash, shake, sparks
  var SWEEP  = [5.8, 6.8];   // a light streak crosses the finished logo
  var TAGIN  = [6.3, 7.4];   // the tagline fades in

  var clamp = function (x) { return Math.min(1, Math.max(0, x)); };
  var seg = function (t, r) { return clamp((t - r[0]) / (r[1] - r[0])); };
  var eOut3 = function (p) { return 1 - Math.pow(1 - p, 3); };
  var eIO3 = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  var hsh = function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- small matrix helpers (column-major) ---------- */
  function m4() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }
  function trans(x, y, z) { var m = m4(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function scaleM(x, y) { var m = m4(); m[0] = x; m[5] = y; return m; }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a), m = m4(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a), m = m4(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
  function persp(f, asp, n, far) {
    var t = 1 / Math.tan(f / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (far + n) / (n - far); m[11] = -1; m[14] = 2 * far * n / (n - far);
    return m;
  }
  function nmat(m) { return new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]); }

  /* ---------- polygon -> 3D prism ---------- */
  function area(p) { var a = 0; for (var i = 0; i < p.length; i++) { var q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
  function ccw(p) { return area(p) > 0 ? p : p.slice().reverse(); }
  function sgn(p, a, b) { return (p[0] - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (p[1] - b[1]); }
  function inTri(p, a, b, c) {
    var d1 = sgn(p, a, b), d2 = sgn(p, b, c), d3 = sgn(p, c, a);
    var neg = d1 < -1e-9 || d2 < -1e-9 || d3 < -1e-9, pos = d1 > 1e-9 || d2 > 1e-9 || d3 > 1e-9;
    return !(neg && pos);
  }
  function triangulate(pts) {            // ear clipping, polygon must be counter-clockwise
    var idx = [], tris = [], i, guard = 0;
    for (i = 0; i < pts.length; i++) idx.push(i);
    while (idx.length > 3 && guard++ < 20000) {
      var found = false, n = idx.length;
      for (i = 0; i < n; i++) {
        var a = idx[(i + n - 1) % n], b = idx[i], c = idx[(i + 1) % n];
        var A = pts[a], B = pts[b], Cc = pts[c];
        if ((B[0] - A[0]) * (Cc[1] - A[1]) - (B[1] - A[1]) * (Cc[0] - A[0]) <= 1e-9) continue;
        var ok = true;
        for (var j = 0; j < n; j++) {
          var q = idx[j];
          if (q === a || q === b || q === c) continue;
          if (inTri(pts[q], A, B, Cc)) { ok = false; break; }
        }
        if (ok) { tris.push([a, b, c]); idx.splice(i, 1); found = true; break; }
      }
      if (!found) { tris.push([idx[idx.length - 1], idx[0], idx[1]]); idx.splice(0, 1); }
    }
    if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
    return tris;
  }
  function buildPrism(poly, D, smooth) {  // interleaved: x y z nx ny nz
    var n = poly.length, h = D / 2, out = [], i;
    var tris = n === 4 ? [[0, 1, 2], [0, 2, 3]] : triangulate(poly);
    tris.forEach(function (t) {
      out.push(poly[t[0]][0], poly[t[0]][1], h, 0, 0, 1, poly[t[1]][0], poly[t[1]][1], h, 0, 0, 1, poly[t[2]][0], poly[t[2]][1], h, 0, 0, 1);
      out.push(poly[t[2]][0], poly[t[2]][1], -h, 0, 0, -1, poly[t[1]][0], poly[t[1]][1], -h, 0, 0, -1, poly[t[0]][0], poly[t[0]][1], -h, 0, 0, -1);
    });
    var en = [];
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, dx = poly[j][0] - poly[i][0], dy = poly[j][1] - poly[i][1], len = Math.sqrt(dx * dx + dy * dy) || 1;
      en.push([dy / len, -dx / len]);
    }
    var cs = smooth ? Math.cos(35 * Math.PI / 180) : 2;
    function blend(a, b) {
      if (a[0] * b[0] + a[1] * b[1] > cs) { var x = a[0] + b[0], y = a[1] + b[1], l = Math.sqrt(x * x + y * y) || 1; return [x / l, y / l]; }
      return a;
    }
    for (i = 0; i < n; i++) {
      var k = (i + 1) % n, e = en[i], ni = blend(e, en[(i + n - 1) % n]), nk = blend(e, en[k]);
      var pi = poly[i], pk = poly[k];
      out.push(pi[0], pi[1], -h, ni[0], ni[1], 0, pk[0], pk[1], -h, nk[0], nk[1], 0, pk[0], pk[1], h, nk[0], nk[1], 0);
      out.push(pi[0], pi[1], -h, ni[0], ni[1], 0, pk[0], pk[1], h, nk[0], nk[1], 0, pi[0], pi[1], h, ni[0], ni[1], 0);
    }
    return new Float32Array(out);
  }
  function toWorld(flat) {
    var p = [];
    for (var i = 0; i < flat.length; i += 2) p.push([flat[i] - ORX, ORY - flat[i + 1]]);
    return ccw(p);
  }

  // Axis angle b (90 degrees = upright, 20 degrees = logo bar); k blends square ends into the logo's vertical ends.
  function barPoints(cx, cy, L, T, b, k) {
    var s = T * TAN * k, c = Math.cos(b), sn = Math.sin(b);
    var loc = [[-L / 2 + s / 2, -T / 2], [L / 2 + s / 2, -T / 2], [L / 2 - s / 2, T / 2], [-L / 2 - s / 2, T / 2]];
    return loc.map(function (q) { return [cx + q[0] * c + q[1] * sn, cy - q[0] * sn + q[1] * c]; });
  }

  /* ---------- shaders ---------- */
  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs, attribs) {
    var p = trackP(gl.createProgram());
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    attribs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  function uniforms(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
  function useAttribs(n) { for (var i = 0; i < 4; i++) { if (i < n) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i); } }
  var PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';

  // The logo pieces: lit, with a rim, a soft highlight and a travelling light streak
  var progMesh = program(
    'attribute vec3 a_pos; attribute vec3 a_nrm; uniform mat4 u_vp; uniform mat4 u_model; uniform mat3 u_nm;' +
    'varying vec3 v_n; varying vec3 v_w; varying float v_x;' +
    'void main(){ vec4 w = u_model * vec4(a_pos, 1.0); v_w = w.xyz; v_n = u_nm * a_nrm; v_x = a_pos.x; gl_Position = u_vp * w; }',
    PREC +
    'varying vec3 v_n; varying vec3 v_w; varying float v_x;' +
    'uniform vec3 u_col; uniform float u_grad; uniform vec2 u_gx; uniform float u_c; uniform vec3 u_light; uniform vec3 u_eye;' +
    'uniform float u_sw; uniform float u_swa; uniform float u_pulse;' +
    'void main(){' +
    '  vec3 base = u_col;' +
    '  if (u_grad > 0.5) {' +
    '    float f = clamp((v_x - u_gx.x) / max(u_gx.y - u_gx.x, 0.001), 0.0, 1.0);' +
    '    vec3 b = vec3(0.1608, 0.4510, 0.7020); vec3 m = vec3(0.5882, 0.5020, 0.5059); vec3 o = vec3(0.9686, 0.5804, 0.1294);' +
    '    vec3 g = f < 0.35 ? b : (f < 0.5 ? mix(b, m, (f - 0.35) / 0.15) : (f < 0.65 ? mix(m, o, (f - 0.5) / 0.15) : o));' +
    '    base = mix(vec3(0.9176, 0.9412, 0.9569), g, u_c);' +
    '  }' +
    '  vec3 n = normalize(v_n); vec3 L = normalize(u_light); vec3 V = normalize(u_eye - v_w); vec3 H = normalize(L + V);' +
    '  float d = max(dot(n, L), 0.0);' +
    '  float s = pow(max(dot(n, H), 0.0), 48.0) * 0.22;' +
    '  float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0) * 0.20;' +
    '  vec3 col = base * (0.66 + 0.42 * d) + vec3(s) + base * rim;' +
        '  float sd = dot(v_w.xy, vec2(0.94, 0.34));' +
    '  float band = exp(-pow((sd - u_sw) / 30.0, 2.0)) + 0.35 * exp(-pow((sd - u_sw + 70.0) / 60.0, 2.0));' +
    '  col += band * u_swa * vec3(1.0, 0.93, 0.82) * (0.45 + 0.35 * d);' +
    '  gl_FragColor = vec4(col, 1.0);' +
    '}',
    ['a_pos', 'a_nrm']);
  var UM = uniforms(progMesh, ['u_vp', 'u_model', 'u_nm', 'u_col', 'u_grad', 'u_gx', 'u_c', 'u_light', 'u_eye', 'u_sw', 'u_swa', 'u_pulse']);

  // The name, as a flat textured quad
  var progTex = program(
    'attribute vec2 a_pos; uniform mat4 u_vp; uniform mat4 u_model; varying vec2 v_uv;' +
    'void main(){ v_uv = a_pos + 0.5; gl_Position = u_vp * u_model * vec4(a_pos, 0.0, 1.0); }',
    PREC +
    'varying vec2 v_uv; uniform sampler2D u_tex; uniform float u_alpha;' +
    'void main(){ vec4 c = texture2D(u_tex, v_uv); gl_FragColor = vec4(c.rgb, c.a * u_alpha); }',
    ['a_pos']);
  var UT = uniforms(progTex, ['u_vp', 'u_model', 'u_tex', 'u_alpha']);

  // Background: two soft colour glows, a faint dot grid, vignette and film grain
  var progBg = program(
    'attribute vec2 a_pos; void main(){ gl_Position = vec4(a_pos * 2.0, 0.0, 1.0); }',
    PREC +
    'uniform vec2 u_res; uniform float u_t; uniform float u_glow; uniform float u_pulse;' +
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }' +
    'void main(){' +
    '  vec2 uv = gl_FragCoord.xy / u_res; float asp = u_res.x / u_res.y; vec2 p = (uv - 0.5) * vec2(asp, 1.0);' +
    '  vec3 col = vec3(0.0157, 0.0275, 0.0275);' +
    '  float gb = exp(-length(p - vec2(-0.42, 0.34)) * 2.4); float go = exp(-length(p - vec2(0.42, -0.34)) * 2.4);' +
        '  float c = exp(-length(p) * 3.2);' +
        '  vec2 f = fract(p * 26.0) - 0.5; float dd = length(f);' +
    '  col += vec3(0.55, 0.70, 0.80) * smoothstep(0.09, 0.03, dd) * exp(-length(p) * 1.6) * 0.16 * (0.35 + 0.65 * u_glow);' +
    '  col *= 1.0 - 0.55 * smoothstep(0.30, 0.95, length(p));' +
    '  col += (hash(gl_FragCoord.xy + u_t * 37.0) - 0.5) * 0.025;' +
    '  gl_FragColor = vec4(col, 1.0);' +
    '}',
    ['a_pos']);
  var UB = uniforms(progBg, ['u_res', 'u_t', 'u_glow', 'u_pulse']);

  // Shock ring: blue on top, orange below, like the two halves
  var progRing = program(
    'attribute vec2 a_pos; uniform mat4 u_vp; uniform mat4 u_model; varying vec2 v_p;' +
    'void main(){ v_p = a_pos * 2.0; gl_Position = u_vp * u_model * vec4(a_pos, 0.0, 1.0); }',
    PREC +
    'varying vec2 v_p; uniform float u_r; uniform float u_w; uniform float u_a;' +
    'void main(){' +
    '  float r = length(v_p); float ring = exp(-pow((r - u_r) / u_w, 2.0));' +
    '  vec3 col = mix(vec3(0.97, 0.58, 0.13), vec3(0.10, 0.50, 0.90), smoothstep(-0.2, 0.2, v_p.y));' +
    '  gl_FragColor = vec4((col * 1.5 + vec3(0.25)) * ring * u_a, 1.0);' +
    '}',
    ['a_pos']);
  var UR = uniforms(progRing, ['u_vp', 'u_model', 'u_r', 'u_w', 'u_a']);

  // Sparks and dust: soft additive points
  var MAXPS = Math.min(256, (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) || [1, 64])[1]);
  var progPt = program(
    'attribute vec3 a_pos; attribute float a_size; attribute vec4 a_col; uniform mat4 u_vp; uniform mat4 u_model;' +
    'uniform float u_ps; uniform float u_dist; uniform float u_max; varying vec4 v_c;' +
    'void main(){ v_c = a_col; gl_Position = u_vp * u_model * vec4(a_pos, 1.0);' +
    '  gl_PointSize = clamp(a_size * u_ps * u_dist / max(gl_Position.w, 1.0), 1.0, u_max); }',
    PREC +
    'varying vec4 v_c;' +
    'void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(clamp(1.0 - r, 0.0, 1.0), 1.6) + 0.7 * smoothstep(0.32, 0.0, r);' +
    '  gl_FragColor = vec4(v_c.rgb * v_c.a * a, 1.0); }',
    ['a_pos', 'a_size', 'a_col']);
  var UP = uniforms(progPt, ['u_vp', 'u_model', 'u_ps', 'u_dist', 'u_max']);

  /* ---------- buffers ---------- */
  function staticBuf(data) {
    var b = track(gl.createBuffer()); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buf: b, count: data.length / 6 };
  }
  var blueMesh = staticBuf(buildPrism(toWorld(BLUE), DEPTH, true));
  var orangeMesh = staticBuf(buildPrism(toWorld(ORANGE), DEPTH, true));
  var dashBuf = track(gl.createBuffer());
  var ptBuf = track(gl.createBuffer());
  var quadBuf = track(gl.createBuffer());
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), gl.STATIC_DRAW);

  /* ---------- the name, drawn onto a texture one letter at a time ---------- */
  var FONT = '600 ' + FS + 'px Montserrat, "Segoe UI", system-ui, sans-serif';
  var N = NAME.length, widths = [0], textW = 380, xs = [], PAD = 30, QH = 90, TS = 3;
  var tcan = document.createElement('canvas'), tctx = tcan.getContext('2d');
  var tex = trackT(gl.createTexture()), lastRevealed = -2, QW = 440;

  function measure() {
    tctx.font = FONT;
    widths = [0]; xs = [];
    for (var i = 1; i <= N; i++) widths.push(tctx.measureText(NAME.slice(0, i)).width + i * SP);
    for (i = 0; i < N; i++) xs.push(tctx.measureText(NAME.slice(0, i + 1)).width - tctx.measureText(NAME[i]).width + i * SP);
    textW = widths[N];
    QW = textW + PAD * 2;
    tcan.width = Math.ceil(QW * TS); tcan.height = QH * TS;
    lastRevealed = -2;
  }
  function drawText(n) {
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, tcan.width, tcan.height);
    tctx.setTransform(TS, 0, 0, TS, 0, 0);
    tctx.font = FONT; tctx.fillStyle = '#eaf0f4'; tctx.textBaseline = 'alphabetic';
    for (var i = 0; i < n; i++) tctx.fillText(NAME[i], PAD + xs[i], QH / 2 + FS * 0.35);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tcan);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /* ---------- the writing dash / middle bar: one shape that morphs ---------- */
  function dashState(tau) {
    var sp = eOut3(seg(tau, SLIDE));
    var tp = seg(tau, TYPE), s = tp * N;
    var k = Math.min(N - 1, Math.floor(s + 1e-9));
    var fr = tp >= 1 ? 1 : s - k;
    var revealed = tp > 0 ? k + (fr >= 0.3 ? 1 : 0) : 0;
    var front = tp > 0 ? widths[k] + (widths[k + 1] - widths[k]) * eOut3(Math.min(1, fr / 0.6)) : 0;
    var g = eIO3(seg(tau, GROW));
    var cxT = C.x + TXT_X + (-textW / 2 + front + 6) + TD / 2 - (1 - sp) * 900, cyT = C.y;
    return {
      sp: sp, g: g, revealed: revealed,
      L: LD + (L0 - LD) * g, T: TD + (T0 - TD) * g,
      cx: cxT * (1 - g) + C.x * g, cy: cyT * (1 - g) + C.y * g
    };
  }

  /* ---------- sparks: every burst is a pure function of time, so scrubbing and replay stay exact ---------- */
  var EVENTS = [];
  var WHITE = [1.0, 0.96, 0.90], ICE = [0.55, 0.82, 1.0], BLU = [0.25, 0.62, 1.0], ORG = [1.0, 0.60, 0.18], GOLD = [1.0, 0.82, 0.45];
  function colOf(mode, r) {
    if (mode === 'cool') return r < 0.5 ? WHITE : ICE;
    if (mode === 'blue') return r < 0.3 ? WHITE : (r < 0.65 ? ICE : BLU);
    if (mode === 'orange') return r < 0.3 ? WHITE : (r < 0.65 ? GOLD : ORG);
    if (mode === 'gold') return r < 0.5 ? WHITE : GOLD;
    return r < 0.33 ? BLU : (r < 0.66 ? ORG : WHITE);
  }
  function ev(o) {
    o.ang = o.ang || 0; o.spread = o.spread === undefined ? 6.283 : o.spread; o.speed = o.speed || 0;
    o.drag = o.drag || 1.8; o.grav = o.grav || 0; o.size = o.size || 6; o.bright = o.bright || 1;
    o.col = o.col || 'mix'; o.seed = o.seed || EVENTS.length * 17.3 + 1;
    EVENTS.push(o);
  }
  function buildEvents() {
    EVENTS.length = 0;
    var i, ds;
    // a small flick of sparks for every letter the dash writes
    for (i = 0; i < N; i++) {
      if (NAME[i] === ' ') continue;
      var te = TYPE[0] + (i + 0.3) / N * (TYPE[1] - TYPE[0]);
      ds = dashState(te);
      var wx = ds.cx - ORX, wy = ORY - ds.cy;
      ev({ te: te, n: 7, line: [wx, wy - 20, wx, wy + 20], ang: 1.05, spread: 1.7, speed: 120, grav: -160, life: 0.6, size: 4.2, col: 'cool', seed: i * 9.7 + 3 });
    }
    // the dash turns into the bar
    ds = dashState(4.0);
    ev({ te: 3.9, n: 30, line: [ds.cx - ORX - 70, ORY - ds.cy - 20, ds.cx - ORX + 70, ORY - ds.cy + 20], ang: 1.57, spread: 6.283, speed: 150, life: 1.0, size: 5.5, col: 'mix', seed: 101 });
    // the halves lock in
    var cs = Math.cos(TH), sn = Math.sin(TH), nx = -sn, ny = cs;
    function ln(s) { return [-105 * cs + s * nx, -105 * sn + s * ny, 105 * cs + s * nx, 105 * sn + s * ny]; }
    ev({ te: IMPACT, n: 64, line: ln(50), ang: 1.57 + TH, spread: 2.1, speed: 520, drag: 1.7, grav: -230, life: 1.5, size: 7, col: 'blue', seed: 211 });
    ev({ te: IMPACT, n: 64, line: ln(-50), ang: -1.57 + TH, spread: 2.1, speed: 520, drag: 1.7, grav: -230, life: 1.5, size: 7, col: 'orange', seed: 307 });
    ev({ te: IMPACT, n: 40, line: ln(0), ang: 0, spread: 6.283, speed: 330, drag: 2.2, life: 1.1, size: 5, col: 'mix', seed: 401 });
    // twinkles around the finished ring
    for (i = 0; i < 12; i++) {
      var a = i / 12 * 6.283 + 0.4, rr = 232 + (i % 3) * 8;
      ev({ te: SWEEP[0] + 0.1 + i * 0.075, n: 1, line: [Math.cos(a) * rr, Math.sin(a) * rr, Math.cos(a) * rr, Math.sin(a) * rr], speed: 0, life: 0.9, size: 22, col: 'gold', twinkle: true, seed: 500 + i * 3.1 });
    }
  }
  function sparksAt(tau, out) {
    for (var e = 0; e < EVENTS.length; e++) {
      var v = EVENTS[e], dt = tau - v.te;
      if (dt <= 0 || dt >= v.life) continue;
      var u = dt / v.life;
      for (var i = 0; i < v.n; i++) {
        var s = v.seed + i * 7.13, r1 = hsh(s), r2 = hsh(s + 1.7), r3 = hsh(s + 3.1), r4 = hsh(s + 5.9);
        var a = v.ang + (r1 - 0.5) * v.spread, sp = v.speed * (0.35 + 0.65 * r2);
        var x0 = v.line[0] + (v.line[2] - v.line[0]) * r3, y0 = v.line[1] + (v.line[3] - v.line[1]) * r3;
        var dist = (1 - Math.exp(-v.drag * dt)) / v.drag;
        var x = x0 + Math.cos(a) * sp * dist, y = y0 + Math.sin(a) * sp * dist + 0.5 * v.grav * dt * dt;
        var alpha, size;
        if (v.twinkle) { alpha = Math.pow(Math.sin(Math.PI * u), 2); size = v.size * (0.75 + 0.35 * Math.sin(dt * 28)); }
        else { alpha = Math.pow(1 - u, 1.4); size = v.size * (0.5 + r4) * (1 - 0.55 * u); }
        var c = colOf(v.col, r4);
        out.push(x, y, (r2 - 0.3) * 130, size, c[0], c[1], c[2], alpha * v.bright);
      }
    }
  }
  function dustAt(clock, tau, out, w, h) {
    var fade = clamp((tau - 1.0) / 1.2);
    if (fade <= 0) return;
    for (var i = 0; i < 70; i++) {
      var s = i * 13.37;
      var x = (hsh(s) - 0.5) * w * 1.1 + 22 * Math.sin(clock * 0.25 + hsh(s + 3) * 6.28);
      var y = (hsh(s + 1) - 0.5) * h * 1.1 + 28 * Math.sin(clock * 0.2 + hsh(s + 4) * 6.28);
      var z = -250 + hsh(s + 2) * 350;
      var al = (0.10 + 0.35 * hsh(s + 5)) * (0.6 + 0.4 * Math.sin(clock * 1.3 + hsh(s + 6) * 6.28)) * fade;
      var cc = hsh(s + 7) < 0.4 ? BLU : (hsh(s + 7) < 0.8 ? ORG : WHITE);
      out.push(x, y, z, 2.5 + 4 * hsh(s + 8), cc[0], cc[1], cc[2], al);
    }
  }

  /* ---------- camera ---------- */
  var asp = 1, dist = 1500, PM = m4(), HVIS = 780, PS = 1, VIEW = m4(), VIEWS = 1;
  function resize() {
    var dpr = Math.min(E.dprMax, window.devicePixelRatio || 1);
    var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    asp = w / h;
    HVIS = asp >= 1 ? 780 : 780 / asp;           // keep the whole logo and name in view on any screen
    dist = (HVIS / 2) / Math.tan(FOV / 2);
    PM = persp(FOV, asp, 10, 6000);
    PS = canvas.height / HVIS;
  }

  /* ---------- one frame ---------- */
  var px = 0, py = 0, tpx = 0, tpy = 0;
  var LETTER_T = [];
  function render(t, o) {
    o = o || {};
    t = Math.max(0, Math.min(DUR, t));
    var tau = o.tau !== undefined ? o.tau : t + START, clock = o.clock !== undefined ? o.clock : t;

    var ds = dashState(tau);
    var pts = barPoints(ds.cx, ds.cy, ds.L, ds.T, Math.PI / 2 + (TH - Math.PI / 2) * ds.g, ds.g);
    var poly = ccw(pts.map(function (p) { return [p[0] - ORX, ORY - p[1]]; }));
    var minX = 1e9, maxX = -1e9;
    poly.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); });
    var cc = eIO3(seg(tau, COLOR));
    var dashData = buildPrism(poly, DEPTH_D + (DEPTH - DEPTH_D) * ds.g, false);

    var e = eIO3(seg(tau, R_TXT));                 // the name recedes backwards
    var kk = o.hero ? 1 : eOut3(seg(tau, PIECES));              // blue from above, orange from below
    var off = Math.max(800, HVIS * 0.5 + 350);

    // impact: flash, shake and a small push toward the camera
    var di = tau - IMPACT;
    var pulse = di > 0 ? Math.exp(-di * 4.2) : 0;
    var shk = di > 0 ? 15 * Math.exp(-di * 4.5) : 0;
    var shx = shk * Math.sin(di * 71), shy = shk * 0.8 * Math.cos(di * 83);
    for (var li = 0; li < LETTER_T.length; li++) {  // each letter taps the camera very slightly
      var dl = tau - LETTER_T[li];
      if (dl > 0 && dl < 0.25) { var am = 2.2 * Math.exp(-dl * 22); shx += am * Math.sin(dl * 190); shy += am * Math.cos(dl * 170); }
    }
    var VP = mul(VIEW, mul(PM, trans(shx, shy, -dist * (1 - 0.025 * pulse))));

    // whole-logo rotation: settles during the intro, then follows the pointer and sways a little
    var intro = 1 - eOut3(seg(tau, [1.0, 6.4]));
    var idle = o.idle || 0;
    var ry = o.ry !== undefined ? o.ry : (-0.30 * intro + 0.35 * px + idle * 0.10 * Math.sin(clock * 0.9));
    var rx = o.rx !== undefined ? o.rx : (0.08 * intro - 0.20 * py + idle * 0.04 * Math.sin(clock * 0.7 + 1));
    var root = mul(trans(o.ox || 0, o.oy || 0, o.oz || 0), mul(rotX(rx), rotY(ry)));
    var lx = -0.35 + (o.rx !== undefined ? 0 : 0.22 * Math.sin(clock * 0.6));
    var swp = seg(tau, SWEEP);
    var swPos = -420 + 840 * eIO3(swp), swAmp = swp > 0 && swp < 1 ? Math.sin(Math.PI * swp) : 0;

    if (o.hero) gl.clearColor(0, 0, 0, 0); else gl.clearColor(0.0157, 0.0275, 0.0275, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);

    // 1. background
    if (!o.hero) {
    gl.useProgram(progBg);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    useAttribs(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.uniform2f(UB.u_res, canvas.width, canvas.height);
    gl.uniform1f(UB.u_t, clock);
    gl.uniform1f(UB.u_glow, 0.35 + 0.35 * seg(tau, [3.4, 5.3]) + 0.1 * Math.sin(clock * 0.8));
    gl.uniform1f(UB.u_pulse, pulse);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // 2. shock rings, additive
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false);
    var RMAX = 760;
    for (var ri = 0; ri < 0; ri++) {   /* shock-ring halos removed: no light cloud around the logo */
      var ru = (tau - IMPACT - ri * 0.12) / 1.5;
      if (ru <= 0 || ru >= 1) continue;
      gl.useProgram(progRing);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      useAttribs(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      gl.uniformMatrix4fv(UR.u_vp, false, VP);
      gl.uniformMatrix4fv(UR.u_model, false, mul(root, mul(trans(0, 0, -20), scaleM(RMAX * 2, RMAX * 2))));
      gl.uniform1f(UR.u_r, 0.06 + 0.94 * eOut3(ru));
      gl.uniform1f(UR.u_w, 0.025 + 0.05 * ru);
      gl.uniform1f(UR.u_a, 0.7 * Math.pow(1 - ru, 1.6) * (ri ? 0.5 : 1));
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // 3. drifting dust behind the logo
    function drawPoints(arr, model) {
      if (!arr.length) return;
      var data = new Float32Array(arr);
      gl.useProgram(progPt);
      gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      useAttribs(3);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 32, 12);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
      gl.uniformMatrix4fv(UP.u_vp, false, VP);
      gl.uniformMatrix4fv(UP.u_model, false, model);
      gl.uniform1f(UP.u_ps, PS * VIEWS);
      gl.uniform1f(UP.u_dist, dist);
      gl.uniform1f(UP.u_max, MAXPS);
      gl.drawArrays(gl.POINTS, 0, arr.length / 8);
    }
    var dust = [];
    dustAt(clock, tau, dust, HVIS * asp, HVIS);
    drawPoints(dust, m4());
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);

    // 4. the logo pieces
    gl.useProgram(progMesh);
    gl.uniformMatrix4fv(UM.u_vp, false, VP);
    gl.uniform3f(UM.u_light, lx, 0.55, 0.85);
    gl.uniform3f(UM.u_eye, shx, shy, dist);
    gl.uniform2f(UM.u_gx, minX, maxX);
    gl.uniform1f(UM.u_sw, swPos);
    gl.uniform1f(UM.u_swa, swAmp);
    gl.uniform1f(UM.u_pulse, pulse);
    function drawMesh(buf, count, model, col, grad) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      useAttribs(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.uniformMatrix4fv(UM.u_model, false, model);
      gl.uniformMatrix3fv(UM.u_nm, false, nmat(model));
      gl.uniform3fv(UM.u_col, col);
      gl.uniform1f(UM.u_grad, grad);
      gl.uniform1f(UM.u_c, cc);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    if (kk > 0) {
      var back = 1 - kk;
      drawMesh(blueMesh.buf, blueMesh.count, mul(root, mul(trans(0, back * off, back * 220), rotX(-back * 0.5))), [0.0353, 0.4510, 0.7294], 0);
      drawMesh(orangeMesh.buf, orangeMesh.count, mul(root, mul(trans(0, -back * off, back * 220), rotX(back * 0.5))), [0.9686, 0.5804, 0.1294], 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, dashBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dashData, gl.DYNAMIC_DRAW);
    drawMesh(dashBuf, dashData.length / 6, root, [1, 1, 1], 1);

    // 5. the name, on top of the opaque pieces
    if (ds.revealed > 0 && e < 1) {
      if (ds.revealed !== lastRevealed) { drawText(ds.revealed); lastRevealed = ds.revealed; }
      gl.useProgram(progTex);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      useAttribs(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      var model = mul(root, mul(trans(C.x + TXT_X - ORX, ORY - C.y, -620 * e), scaleM(QW, QH)));
      gl.uniformMatrix4fv(UT.u_vp, false, VP);
      gl.uniformMatrix4fv(UT.u_model, false, model);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(UT.u_tex, 0);
      gl.uniform1f(UT.u_alpha, 1 - e);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true);
    }

    // 6. sparks and the glow that rides on the dash, additive and always on top
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false);
    var sp = [];
    var glowA = 0;   /* no glow sprite riding on the dash */
    if (glowA > 0.001) {
      var gc = cc > 0.5 ? ORG : ICE;
      sp.push(ds.cx - ORX, ORY - ds.cy, 10, 70 + 40 * ds.g, gc[0], gc[1], gc[2], glowA);
    }
    sparksAt(tau, sp);
    drawPoints(sp, root);
    gl.depthMask(true); gl.disable(gl.BLEND);

    // 7. tagline under the finished logo
    var tg = eOut3(seg(tau, TAGIN));
    tagEl.style.opacity = tg.toFixed(3);
    var ls = 0.2 + 0.32 * tg;
    tagEl.style.letterSpacing = ls.toFixed(3) + 'em';
    tagEl.style.paddingLeft = ls.toFixed(3) + 'em';
  }

  /* ---------- sound: everything is synthesised here, no audio files ---------- */
  function schedule(ctx, dest, T0) {
    var rate = ctx.sampleRate, i, j;
    var noise = ctx.createBuffer(1, rate * 2, rate), nd = noise.getChannelData(0);
    for (i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    var imp = ctx.createBuffer(2, Math.floor(rate * 1.9), rate);
    for (j = 0; j < 2; j++) { var idat = imp.getChannelData(j); for (i = 0; i < idat.length; i++) idat[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / idat.length, 2.6); }
    var rev = ctx.createConvolver(); rev.buffer = imp;
    var revG = ctx.createGain(); revG.gain.value = 0.55; rev.connect(revG); revG.connect(dest);
    var dry = ctx.createGain(); dry.gain.value = 1; dry.connect(dest);
    function at(tau) { return T0 + tau - START; }
    function env(g, t, a, peak, dec) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    }
    function out(node, pan, send) {
      var last = node;
      if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); last = p; }
      last.connect(dry);
      if (send) { var sg = ctx.createGain(); sg.gain.value = send; last.connect(sg); sg.connect(rev); }
    }
    function burst(t, dur, type, f0, f1, q, peak, att, pan, send) {
      var s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
      var f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      var g = ctx.createGain(); env(g, t, att, peak, dur - att);
      s.connect(f); f.connect(g); out(g, pan, send);
      s.start(t, Math.random()); s.stop(t + dur + 0.05);
    }
    function tone(t, f0, f1, dur, type, peak, att, send, pan) {
      var o = ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      var g = ctx.createGain(); env(g, t, att, peak, dur - att);
      o.connect(g); out(g, pan, send);
      o.start(t); o.stop(t + dur + 0.05);
    }
    var tImp = at(IMPACT);

    // low drone that builds up and is cut by the impact
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(160, T0); lp.frequency.exponentialRampToValueAtTime(1100, tImp);
    var dg = ctx.createGain(); dg.gain.setValueAtTime(0.0001, T0);
    dg.gain.exponentialRampToValueAtTime(0.2, tImp - 0.05); dg.gain.linearRampToValueAtTime(0.0001, tImp + 0.35);
    [[55, 'sine', 1], [82.4, 'sawtooth', 0.35], [110.5, 'triangle', 0.5]].forEach(function (d) {
      var o = ctx.createOscillator(); o.type = d[1]; o.frequency.value = d[0];
      var og = ctx.createGain(); og.gain.value = d[2]; o.connect(og); og.connect(lp);
      o.start(T0); o.stop(tImp + 0.45);
    });
    lp.connect(dg); out(dg, 0, 0.25);

    // a key click for every letter
    for (i = 0; i < N; i++) {
      if (NAME[i] === ' ') continue;
      var tc = at(TYPE[0] + (i + 0.3) / N * (TYPE[1] - TYPE[0]));
      if (tc < T0) continue;
      var fz = 1 + i * 0.018;
      burst(tc, 0.05, 'bandpass', (2400 + Math.random() * 900) * fz, 1700, 3, 0.3, 0.002, 0, 0.08);
      tone(tc, 1500 * fz, 700, 0.04, 'triangle', 0.06, 0.001, 0, 0);
      tone(tc, 190, 90, 0.07, 'sine', 0.14, 0.002, 0, 0);
    }

    // the dash tilts and grows: riser and whoosh, then a colour shimmer
    burst(at(GROW[0]), 1.1, 'bandpass', 200, 3200, 1.2, 0.5, 0.5, 0, 0.25);
    tone(at(GROW[0]), 180, 1100, 1.1, 'sine', 0.09, 0.8, 0.2, 0);
    [1568, 2093, 2637].forEach(function (f, k) { tone(at(COLOR[0]) + k * 0.07, f, f, 0.8, 'sine', 0.04, 0.01, 0.6, k - 1 ? 0.3 : -0.3); });

    // blue and orange sweep in from opposite sides
    burst(at(PIECES[0]), 0.9, 'bandpass', 3200, 500, 1.4, 0.45, 0.25, -0.4, 0.3);
    burst(at(PIECES[0]) + 0.05, 0.9, 'bandpass', 3000, 450, 1.4, 0.45, 0.25, 0.4, 0.3);

    // impact: thud, crack and a metallic ping
    tone(tImp, 150, 36, 0.8, 'sine', 0.8, 0.003, 0.15, 0);
    burst(tImp, 0.4, 'lowpass', 2400, 120, 0.7, 0.5, 0.003, 0, 0.4);
    burst(tImp, 0.14, 'highpass', 3000, 6000, 0.8, 0.35, 0.001, 0, 0.2);
    tone(tImp, 880, 880, 1.5, 'sine', 0.12, 0.002, 0.7, 0);
    tone(tImp, 2428, 2428, 1.0, 'sine', 0.06, 0.002, 0.7, 0);

    // finishing chime, then glints around the ring
    [659.25, 987.77, 1318.5, 1661.2, 1975.5].forEach(function (f, k) {
      var tt = at(SWEEP[0] + 0.1) + k * 0.1;
      tone(tt, f, f, 1.9, 'sine', 0.11, 0.01, 0.8, k % 2 ? 0.3 : -0.3);
      tone(tt, f * 2, f * 2, 1.2, 'triangle', 0.03, 0.01, 0.8, 0);
    });
    for (i = 0; i < 12; i++) {
      tone(at(SWEEP[0] + 0.1 + i * 0.075), 3000 + (i % 4) * 700, 3000 + (i % 4) * 700, 0.5, 'sine', 0.025, 0.004, 0.9, (i % 5 - 2) * 0.3);
    }
  }
  window.__sched = function (ctx, dest) { schedule(ctx, dest, 0.05); };

    E.init = function () {
      measure(); resize(); buildEvents();
      LETTER_T = [];
      for (var i = 0; i < N; i++) if (NAME[i] !== ' ') LETTER_T.push(TYPE[0] + (i + 0.3) / N * (TYPE[1] - TYPE[0]));
    };
    E.render = render; E.resize = resize; E.schedule = schedule; E.FONT = FONT;
    E.setView = function (cx, cy, s) { VIEW = m4(); VIEW[0] = s; VIEW[5] = s; VIEW[12] = cx; VIEW[13] = cy; VIEWS = s; };
    E.hvis = function () { return HVIS; };
    E.setTilt = function (x, y) { tpx = x; tpy = y; };
    E.stepTilt = function () { px += (tpx - px) * 0.06; py += (tpy - py) * 0.06; };
    E.K = { DUR: DUR, START: START, IMPACT: IMPACT, LOGO: 470 };
    E.lost = false;
    canvas.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); E.lost = true; if (E.onlost) E.onlost(); });
    E.dispose = function () {
      try {
        bufs.forEach(function (b) { gl.deleteBuffer(b); }); texs.forEach(function (t) { gl.deleteTexture(t); }); progs.forEach(function (p) { gl.deleteProgram(p); });
        var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
      } catch (err) {}
    };
    return E;
  }
  function createEngine(canvas, tagEl, opts) { try { return build(canvas, tagEl, opts); } catch (err) { return null; } }

  /* ------------------------------------------------------------------ controllers */
  var clamp01 = function (x) { return Math.min(1, Math.max(0, x)); };
  var seg = function (t, a, b) { return clamp01((t - a) / (b - a)); };
  var eOut3 = function (p) { return 1 - Math.pow(1 - p, 3); };
  var eOut4 = function (p) { return 1 - Math.pow(1 - p, 4); };
  var eIO = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  var TAU = Math.PI * 2, HOLD = 1.2, KEY = 'oe_intro_seen';

  function mq(q) { try { return window.matchMedia(q); } catch (e) { return { matches: false, addEventListener: function () {} }; } }
  function lowPower() {
    var c = navigator.connection || {};
    return !!(c.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2 && mq('(pointer:coarse)').matches));
  }
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }

  /* cfg: { hero, bg (canvas host), canvas, stage, replayBtn, autoIntro } -> { dispose, replay, state } */
  function mountHome(cfg) {
    var hero = cfg.hero, stage = cfg.stage, canvas = cfg.canvas, host = canvas.parentNode;
    var ar = (document.documentElement.lang || 'ar') === 'ar';
    var reduced = mq('(prefers-reduced-motion: reduce)').matches, low = lowPower(), coarse = mq('(pointer:coarse)').matches;
    var dead = false, E = null, raf = 0, visible = true, inIntro = false;
    var S = { yaw: 0, pitch: 0, vy: 0, vp: 0, drag: false, auto: 0, lastInt: -9, mode: 'static', t0: 0, last: 0, now: 0, frames: 0, glide: null, ent: 0, started: false, introPlays: 0, skipped: false, completed: false };
    var cleanups = [], ph = null;
    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cleanups.push(function () { t.removeEventListener(ev, fn, o); }); }

    /* intro overlay (built once, hidden between plays) */
    var ov = el('div', 'oe-intro'); ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', ar ? 'مقدمة O.E Vision' : 'O.E Vision intro');
    var tagEl = el('p', 'oe-tag'); tagEl.appendChild(document.createTextNode('O.E VISION')); tagEl.appendChild(el('span', '', 'Creativity Meets Technology.'));
    var skipBtn = el('button', 'oe-skip', ar ? 'تخطي المقدمة' : 'Skip intro'); skipBtn.type = 'button'; skipBtn.setAttribute('data-oe', 'skip');
    var sndBtn = el('button', 'oe-snd'); sndBtn.type = 'button'; sndBtn.setAttribute('data-oe', 'sound'); sndBtn.setAttribute('aria-pressed', 'false'); sndBtn.setAttribute('aria-label', ar ? 'تشغيل الصوت' : 'Sound'); sndBtn.title = ar ? 'الصوت' : 'Sound';
    sndBtn.innerHTML = '<svg class="on" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg><svg class="off" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>';
    var bd = el('div', 'oe-bd'); ov.appendChild(bd); ov.appendChild(tagEl); ov.appendChild(skipBtn); ov.appendChild(sndBtn);
    document.body.appendChild(ov);

    E = createEngine(canvas, tagEl, { dprMax: low ? 1 : (coarse ? 1.5 : 2) });
    if (!E) { hero.classList.add('no-gl'); hero.classList.remove('hold'); ov.remove(); return { dispose: function () {}, replay: function () {}, rebind: function () {}, skip: function () {}, alive: function () { return false; }, state: function () { return { mode: 'fallback' }; } }; }
    E.onlost = function () { hero.classList.remove('gl-on'); hero.classList.add('no-gl'); stopLoop(); if (inIntro) finish(true); };

    /* ---------------- sound: off by default; the audio engine is not even created until the visitor turns it on */
    var A = { ctx: null, out: null, run: null, on: false };
    function aEnsure() {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      if (!A.ctx) { try { A.ctx = new AC(); var comp = A.ctx.createDynamicsCompressor(); A.out = A.ctx.createGain(); A.out.gain.value = 0.9; comp.connect(A.out); A.out.connect(A.ctx.destination); A.ctx._comp = comp; } catch (e) { A.ctx = null; return false; } }
      return true;
    }
    function aStop() { if (!A.run) return; var g = A.run, c = A.ctx; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch (e) {} setTimeout(function () { try { g.disconnect(); } catch (e) {} }, 400); A.run = null; }
    function aStart() { aStop(); if (!A.ctx || A.ctx.state !== 'running') return false; A.run = A.ctx.createGain(); A.run.connect(A.ctx._comp); E.schedule(A.ctx, A.run, A.ctx.currentTime + 0.04); return true; }
    function setSound(v) {
      if (v) { if (!aEnsure()) { sndBtn.hidden = true; return; } }
      A.on = v; sndBtn.setAttribute('aria-pressed', v ? 'true' : 'false');
      if (v) { var go = function () { if (inIntro) restartIntro(); }; try { A.ctx.resume().then(go, go); } catch (e) { go(); } }
      else { aStop(); }
    }
    on(sndBtn, 'click', function () { setSound(!A.on); });

    /* ---------------- placement: where the hero stage sits inside the canvas */
    function targetView() {
      var cr = canvas.getBoundingClientRect(), r = stage.getBoundingClientRect();
      if (!cr.width || !cr.height || !r.width) return null;
      return { cx: ((r.left + r.width / 2 - cr.left) / cr.width) * 2 - 1, cy: 1 - ((r.top + r.height / 2 - cr.top) / cr.height) * 2, s: Math.min(r.width, r.height) * 0.9 / (E.K.LOGO * cr.height / E.hvis()) };
    }

    /* ---------------- hero loop (interactive logo) */
    var AUTO = 0.32, K = 0.0125, PMAX = 1.0;
    function heroFrame(now) {
      var dt = Math.min(0.05, Math.max(0.001, now - S.last || 0.016)); S.last = now; S.now = now;
      var t = now - S.t0, K0 = E.K, oy = 0, ent = 0, tau = K0.IMPACT + 3, sway = 0, flo = 0;
      var tv = targetView(); if (!tv) return;
      if (S.mode === 'drop') {
        var Tl = 1.5;
        oy = (1 - eOut3(seg(t, 0, Tl))) * E.hvis() * 0.8;
        ent = -TAU * (1 - eOut4(seg(t, 0, 2.2)));
        if (t < Tl) tau = K0.IMPACT - 0.001; else { var d = t - Tl; tau = Math.min(K0.IMPACT + d, 7.7); oy += -14 * Math.exp(-d * 6) * Math.sin(d * 18); }
        S.ent = seg(t, 0, 2.4);
      } else if (S.mode === 'glide') {
        ent = -TAU * (1 - eOut4(seg(t, 0, 1.8))); tau = 7.7; S.ent = seg(t, 0, 1.8);
      } else { S.ent = 1; }
      S.entYaw = ent; var entDone = S.ent >= 1;
      if (!reduced) { flo = 9 * Math.sin(now * 1.1); sway = 0.025 * Math.sin(now * 0.8); }
      if (!S.drag) {
        S.yaw += S.vy * dt; S.vy *= Math.exp(-2.6 * dt); if (Math.abs(S.vy) < 0.01) S.vy = 0;
        S.pitch += S.vp * dt; S.vp *= Math.exp(-4 * dt); if (Math.abs(S.vp) < 0.01) S.vp = 0;
        var idleFor = now - S.lastInt;
        if (idleFor > 1.2) S.pitch += (0 - S.pitch) * (1 - Math.exp(-1.6 * dt));
        var want = (!reduced && entDone && idleFor > 1.4 && Math.abs(S.vy) < 0.15) ? 1 : 0;
        S.auto += (want - S.auto) * (1 - Math.exp(-1.2 * dt));
        /* idle: a gentle sway around the front view (never edge-on); a turned logo eases back to face front */
        var home = Math.round(S.yaw / TAU) * TAU; S.yaw += (home - S.yaw) * (1 - Math.exp(-1.1 * dt)) * S.auto;
      } else { S.auto = 0; }
      S.sw = 0.5 * Math.sin(now * 0.85) * S.auto;
      S.pitch = Math.max(-PMAX, Math.min(PMAX, S.pitch));
      /* view: glide from the full-screen intro placement into the hero stage */
      var cx = tv.cx, cy = tv.cy, s = tv.s;
      if (S.view0) {
        var g = eIO(seg(now - S.view0.t, 0, 1.1));
        cx = S.view0.cx + (tv.cx - S.view0.cx) * g; cy = S.view0.cy + (tv.cy - S.view0.cy) * g; s = S.view0.s + (tv.s - S.view0.s) * g;
        if (g >= 1) S.view0 = null;
      }
      E.setView(cx, cy, s);
      E.render(Math.min(7.6, Math.max(0, t)), { hero: true, tau: tau, clock: now, ry: ent + S.yaw + S.sw, rx: S.pitch + sway, oy: oy + flo });
      S.frames++; S.hf = (S.hf || 0) + 1; if (revealing && S.ent >= 1 && !S.view0) tryHandoff();
      if (S.hf === 1) { hero.classList.add('gl-on'); }
    }
    function running() { return !dead && !inIntro && visible && !document.hidden; }
    function needsLoop() { return !reduced || S.drag || S.vy || S.vp || S.view0 || S.ent < 1 || S.frames < 2 || Math.abs(S.pitch) > 0.002; }
    function tick(ts) { raf = 0; if (!running()) return; heroFrame(ts / 1000); if (needsLoop()) raf = requestAnimationFrame(tick); }
    function wake() { if (!raf && running()) raf = requestAnimationFrame(tick); }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function startHero(mode, view0) {
      S.mode = reduced ? 'static' : mode; S.t0 = performance.now() / 1000; S.last = S.t0; S.started = true; S.ent = reduced ? 1 : 0;
      S.view0 = view0 ? { cx: view0.cx, cy: view0.cy, s: view0.s, t: S.t0 } : null;
      hero.classList.remove('hold'); hero.classList.add('go'); wake();
    }

    /* pointer / touch / keyboard: horizontal = free 360° yaw, vertical = pitch; inertia + damping on release.
       These are bound to the current hero DOM; the home page re-renders (data loads, sign-in), so they can be rebound. */
    var bcl = [];
    function onB(t, ev, fn, o) { t.addEventListener(ev, fn, o); bcl.push(function () { t.removeEventListener(ev, fn, o); }); }
    function unbind() { bcl.forEach(function (f) { try { f(); } catch (e) {} }); bcl = []; }
    function up(e) {
      if (!S.drag || (e && e.pointerId !== S.pid)) return;
      S.drag = false; stage.classList.remove('drag'); try { stage.releasePointerCapture(S.pid); } catch (er) {}
      if (performance.now() - S.lt > 90 || reduced) { S.vy = 0; S.vp = 0; }
      S.vy = Math.max(-12, Math.min(12, S.vy)); S.vp = Math.max(-6, Math.min(6, S.vp)); S.lastInt = S.now; wake();
    }
    function onResize() { if (!E || E.lost) return; E.resize(); if (inIntro) E.setView(0, 0, 1); S.frames = Math.min(S.frames, 1); wake(); }
    function bind(replayBtn) {
      onB(stage, 'pointerdown', function (e) {
        if (e.button > 0 || inIntro) return;
        S.moved = false; S.sx = e.clientX; S.sy = e.clientY; S.drag = true; S.pid = e.pointerId; S.lx = e.clientX; S.ly = e.clientY; S.lt = performance.now(); S.vy = 0; S.vp = 0; S.lastInt = S.now;
        try { stage.setPointerCapture(e.pointerId); } catch (er) {}
        stage.classList.add('drag'); wake();
      });
      onB(stage, 'pointermove', function (e) {
        if (!S.drag || e.pointerId !== S.pid) return;
        var tn = performance.now(), dtm = Math.max(8, tn - S.lt) / 1000, dx = e.clientX - S.lx, dy = e.clientY - S.ly;
        S.lx = e.clientX; S.ly = e.clientY; S.lt = tn; if (Math.abs(e.clientX - S.sx) + Math.abs(e.clientY - S.sy) > 6) S.moved = true;
        S.yaw += dx * K; S.pitch = Math.max(-PMAX, Math.min(PMAX, S.pitch + dy * K));
        S.vy = S.vy * 0.55 + (dx * K / dtm) * 0.45; S.vp = S.vp * 0.55 + (dy * K / dtm) * 0.45; S.lastInt = S.now; wake();
      });
      onB(stage, 'pointerup', up); onB(stage, 'pointercancel', up);
      onB(stage.closest ? (stage.closest('a') || stage) : stage, 'dragstart', function (e) { e.preventDefault(); });
      onB(stage, 'click', function (e) { if (S.moved) { S.moved = false; e.preventDefault(); e.stopPropagation(); } }, true);
      onB(stage.closest ? (stage.closest('a') || stage) : stage, 'keydown', function (e) {
        var k = e.key; if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown') return;
        e.preventDefault(); S.lastInt = S.now;
        if (reduced) { S.yaw += (k === 'ArrowRight' ? 0.3 : k === 'ArrowLeft' ? -0.3 : 0); S.pitch = Math.max(-PMAX, Math.min(PMAX, S.pitch + (k === 'ArrowDown' ? 0.2 : k === 'ArrowUp' ? -0.2 : 0))); }
        else { if (k === 'ArrowRight') S.vy += 3; else if (k === 'ArrowLeft') S.vy -= 3; else if (k === 'ArrowDown') S.vp += 1.8; else S.vp -= 1.8; }
        wake();
      });
      if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) wake(); else stopLoop(); }); io.observe(hero); bcl.push(function () { io.disconnect(); }); }
      if ('ResizeObserver' in window) { var ro = new ResizeObserver(onResize); ro.observe(host); ro.observe(stage); bcl.push(function () { ro.disconnect(); }); } else onB(window, 'resize', onResize);
      if (replayBtn) onB(replayBtn, 'click', function () { if (!reduced && !E.lost) playIntro(); });
    }
    on(document, 'visibilitychange', function () { if (document.hidden) stopLoop(); else wake(); });

    /* ---------------- intro */
    var iraf = 0, it0 = 0, idone = false;
    function lockOn() { document.documentElement.classList.add('oe-intro-on'); }
    function lockOff() { document.documentElement.classList.remove('oe-intro-on'); }
    function introLoop() {
      iraf = 0; if (!inIntro || dead) return;
      var now = Math.max(0, (performance.now() - it0) / 1000), D = E.K.DUR;
      E.stepTilt();
      E.render(Math.min(now, D), { clock: now, idle: reduced ? 0 : clamp01((now - D) / 1.5) });
      if (S.frames < 1) { S.frames = 1; }
      if (now >= D + (window.__oeHold != null ? +window.__oeHold : HOLD)) { finish(false); return; }   /* __oeHold: test hook to freeze the finished frame */
      iraf = requestAnimationFrame(introLoop);
    }
    function beginIntroClock() {
      it0 = performance.now(); idone = false;
      if (A.on) aStart();
      if (!iraf) iraf = requestAnimationFrame(introLoop);
    }
    function restartIntro() { if (!inIntro) return; if (iraf) { cancelAnimationFrame(iraf); iraf = 0; } beginIntroClock(); }
    function playIntro() {
      if (inIntro || dead) return;
      inIntro = true; S.introPlays++; S.completed = false; S.skipped = false; stopLoop();
      window.scrollTo(0, 0); lockOn(); hero.classList.add('hold'); hero.classList.remove('go');
      ov.hidden = false; ov.classList.remove('rev'); bd.style.webkitMaskImage = bd.style.maskImage = ''; revealing = false;
      if (canvas.parentNode !== ov) { ph = canvas.cloneNode(false); if (canvas.parentNode) canvas.parentNode.replaceChild(ph, canvas); }
      ov.appendChild(canvas); canvas.classList.add('in-intro');
      E.resize(); E.setView(0, 0, 1); E.setTilt(0, 0);
      tagEl.style.opacity = '0';
      try { skipBtn.focus({ preventScroll: true }); } catch (e) {}
      var fonts = (document.fonts && document.fonts.load) ? Promise.race([document.fonts.load(E.FONT), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
      fonts.then(function () { if (!inIntro || dead) return; if (!E.inited) { E.init(); E.inited = true; } beginIntroClock(); }, function () { if (!inIntro || dead) return; if (!E.inited) { E.init(); E.inited = true; } beginIntroClock(); });
    }
    /* the intro ends with a circular reveal: the dark layer opens from the navbar logo outwards while the same 3D logo flies there */
    var revealing = false, revDone = true;
    function centerOfStage() { var r = stage.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function reveal(dur) {
      var c = centerOfStage(), W = innerWidth, H = innerHeight, t0 = performance.now(), maxR = Math.max(Math.hypot(c.x, c.y), Math.hypot(W - c.x, c.y), Math.hypot(c.x, H - c.y), Math.hypot(W - c.x, H - c.y)) + 24;
      revealing = true; revDone = false;
      function setR(R) { var m = 'radial-gradient(circle at ' + c.x + 'px ' + c.y + 'px, transparent ' + R + 'px, #000 ' + (R + 22) + 'px)'; bd.style.webkitMaskImage = m; bd.style.maskImage = m; }
      (function step() {
        if (dead || !revealing) return;
        var p = clamp01((performance.now() - t0) / dur), R = eIO(p) * maxR; setR(R);
        if (p < 1) { requestAnimationFrame(step); return; }
        bd.style.webkitMaskImage = bd.style.maskImage = 'linear-gradient(transparent,transparent)'; revDone = true; lockOff(); wake(); tryHandoff();
      })();
    }
    function tryHandoff() {
      if (dead || inIntro || !revealing || !revDone || S.ent < 1 || S.view0) return;
      revealing = false;
      if (ph && ph.parentNode) { ph.parentNode.replaceChild(canvas, ph); host = canvas.parentNode; } else { host.appendChild(canvas); } ph = null;
      canvas.classList.remove('in-intro'); E.resize(); try { heroFrame(performance.now() / 1000); } catch (e) {}
      ov.hidden = true; ov.classList.remove('rev'); wake();
      try { window.dispatchEvent(new CustomEvent('oe-intro-done', { detail: { skipped: !!S.skipped } })); } catch (e) {}
    }
    function finish(skipped) {
      if (!inIntro) return; if (iraf) { cancelAnimationFrame(iraf); iraf = 0; }
      S.skipped = !!skipped; S.completed = !skipped; aStop();
      inIntro = false;
      if (!E.inited) { E.init(); E.inited = true; }
      ov.classList.add('rev');
      try { if (document.activeElement === skipBtn || document.activeElement === sndBtn) document.activeElement.blur(); } catch (e) {}
      /* the logo starts exactly where the intro left it (screen centre, same size) and keeps flying inside the overlay layer until it lands */
      startHero(skipped ? 'drop' : 'glide', skipped ? null : { cx: 0, cy: 0, s: 1 });
      reveal(reduced ? 1 : (skipped ? 700 : 1250));
    }
    on(skipBtn, 'click', function () { finish(true); });
    on(document, 'keydown', function (e) { if (inIntro && e.key === 'Escape') finish(true); });
    on(ov, 'pointermove', function (e) { if (inIntro) E.setTilt((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); });

    /* ---------------- start */
    bind(cfg.replayBtn);
    E.init(); E.inited = true;   /* geometry is font independent; the intro re-measures once the font is ready */
    var wantIntro = !!cfg.autoIntro && !reduced && !low;
    if (wantIntro) { E.inited = false; playIntro(); }
    else { startHero('drop'); }

    return {
      dispose: function () {
        if (dead) return; dead = true; stopLoop(); if (iraf) cancelAnimationFrame(iraf); inIntro = false; lockOff();
        unbind(); cleanups.forEach(function (f) { try { f(); } catch (e) {} }); aStop(); try { if (A.ctx) A.ctx.close(); } catch (e) {}
        try { ov.remove(); } catch (e) {} if (E) E.dispose();
      },
      /* the home page was re-rendered: keep the engine, the canvas and the running state, and attach them to the new DOM */
      rebind: function (c) {
        if (dead) return; unbind(); hero = c.hero; stage = c.stage;
        if (inIntro) { ph = c.canvas || null; if (ph && ph.parentNode) host = ph.parentNode; hero.classList.add('hold'); }
        else if (c.canvas && c.canvas.parentNode) { c.canvas.parentNode.replaceChild(canvas, c.canvas); host = canvas.parentNode; if (S.started) hero.classList.add('go'); if (S.hf) hero.classList.add('gl-on'); }
        if (E.lost) hero.classList.add('no-gl');
        S.view0 = null; bind(c.replayBtn); wake();
      },
      alive: function () { return !dead; },
      replay: function () { if (!reduced && !E.lost) playIntro(); },
      skip: function () { finish(true); },
      state: function () { return { mode: inIntro ? 'intro' : S.mode, inIntro: inIntro, yaw: S.yaw, pitch: S.pitch, vy: S.vy, vp: S.vp, auto: S.auto, ent: S.ent, entYaw: S.entYaw || 0, sw: S.sw || 0, drag: S.drag, frames: S.frames, sound: A.on, audio: !!A.ctx, plays: S.introPlays, completed: S.completed, skipped: S.skipped, reduced: reduced, low: low, lost: E.lost, view0: !!S.view0 }; }
    };
  }

  window.OEFX = { mountHome: mountHome, seenKey: KEY };
})();
