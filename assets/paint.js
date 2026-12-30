'use strict';
// Many small pictures, fast. Everything that moves by the hundreds (words,
// dots, the layers of the ring) is drawn a single time into a sheet; after
// that the graphics card only moves copies of it. Text, dots and thick lines
// drawn anew for every frame were what made the page stutter (8 frames a
// second on a 4K screen).

/** Packs [items] ({ w, h, draw(g) } in pixels, white) into one canvas and tells each its place. */
function sheet(items, wide = 2048) {
  const pad = 4; let x = 0, y = 0, row = 0;
  for (const it of items) { it.w = Math.ceil(it.w); it.h = Math.ceil(it.h); wide = Math.max(wide, it.w + pad * 2); }
  for (const it of [...items].sort((a, b) => b.h - a.h)) {
    if (x + it.w + pad * 2 > wide) { x = 0; y += row; row = 0; }
    it.x = x + pad; it.y = y + pad; x += it.w + pad * 2; row = Math.max(row, it.h + pad * 2);
  }
  const c = document.createElement('canvas'); c.width = wide; c.height = Math.max(1, y + row);
  const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.textBaseline = 'middle';
  for (const it of items) { g.save(); g.translate(it.x, it.y); it.draw(g); g.restore(); }
  return c;
}
/** '#RRGGBB' or [0–255, …] as the parts the painter takes. */
const tint = (c) => (typeof c === 'string' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c).map((v) => v / 255);

const VERTEX = `#version 300 es
in vec2 q; in vec4 m; in vec2 o; in vec4 r; in vec4 c; uniform vec2 size; out vec2 uv, lo; out vec4 col;
void main() { vec2 p = m.xy * q.x + m.zw * q.y + o; gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); uv = r.xy + r.zw * q; lo = q; col = c; }`;
// Besides copying: a band of light that walks over a face, and a wave (a ring).
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv, lo; in vec4 col; uniform sampler2D tex; uniform vec4 box, wave; uniform float at; uniform vec3 light; out vec4 to;
void main() {
  vec4 c = col;
  if (at >= 0.) {
    vec2 u = box.xy + lo * box.zw; float q = clamp((u.x + u.y - 300.) / 1448., 0., 1.), k = 1.;
    if (q < at - .16) k = q / (at - .16); else if (q < at) k = (at - q) / .16; else if (q < at + .16) k = (q - at) / .16;
    c.rgb = mix(light * c.a, c.rgb, k);
  }
  if (wave.z > 0.) { float d = distance(gl_FragCoord.xy, wave.xy); c *= clamp(wave.z - d + .5, 0., 1.) * clamp(d - wave.w + .5, 0., 1.); }
  to = texture(tex, uv) * c;
}`;
const EACH = 14;                               // numbers per picture: 4 turn, 2 place, 4 where on the sheet, 4 color

class Painter {
  /** [back]: a color the canvas is filled with (then nothing shines through). [most]: pixels at most. */
  constructor(canvas, { back = null, most = 6e6 } = {}) {
    Object.assign(this, { canvas, back: back && tint(back), most, d: 1, w: 0, h: 0, n: 0, clean: false, sheets: [], textures: [], data: new Float32Array(EACH * 1024) });
    // A computer without a graphics card draws simpler, but it draws.
    this.gl = canvas.getContext('webgl2', { alpha: !back, antialias: false, depth: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
    this.soft = !this.gl;
    if (this.soft) { this.g = canvas.getContext('2d'); this.tints = new Map(); this.list = []; return; }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.start(); this.sheets.forEach((s, i) => s && this.upload(i)); });
    this.start();
  }
  start() {
    const gl = this.gl, p = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
    ['q', 'm', 'o', 'r', 'c'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); gl.useProgram(p);
    this.at = Object.fromEntries(['size', 'box', 'wave', 'at', 'light'].map((n) => [n, gl.getUniformLocation(p, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); this.room = 0;
    let from = 0; for (const [i, n] of [[1, 4], [2, 2], [3, 4], [4, 4]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, EACH * 4, from * 4); gl.vertexAttribDivisor(i, 1); from += n; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.uniform1f(this.at.at, -1);
    this.textures = []; this.sized = false; this.clean = false;
  }
  /** How many pixels a CSS pixel gets on a canvas of this size. */
  sharp(w, h) { return Math.min(devicePixelRatio || 1, 2, Math.sqrt(this.most / Math.max(1, w * h))); }
  size(w, h) {
    const d = this.sharp(w, h), W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d)), c = this.canvas;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.sized = this.clean = false; }
    this.d = d; this.w = w; this.h = h;
    if (this.gl && !this.sized) { this.sized = true; this.gl.viewport(0, 0, W, H); this.gl.uniform2f(this.at.size, w, h); }
  }
  sheet(i, canvas) { this.sheets[i] = canvas; if (this.soft) this.tints.clear(); else if (!this.lost) this.upload(i); }
  upload(i) {
    const gl = this.gl, s = this.sheets[i]; gl.deleteTexture(this.textures[i]); gl.bindTexture(gl.TEXTURE_2D, this.textures[i] = gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  /** An empty canvas. */
  clear() {
    const b = this.back; this.n = 0; this.clean = false;
    if (this.soft) { const g = this.g, c = this.canvas; this.list.length = 0; g.setTransform(1, 0, 0, 1, 0, 0); if (b) { g.fillStyle = `rgb(${b.map((v) => v * 255)})`; g.fillRect(0, 0, c.width, c.height); } else g.clearRect(0, 0, c.width, c.height); return; }
    if (b) this.gl.clearColor(...b, 1); else this.gl.clearColor(0, 0, 0, 0); this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }
  /** Copies [it]: its sides become (ax, ay) and (bx, by), its corner goes to x, y. */
  put(it, ax, ay, bx, by, x, y, c, a = 1) {
    if (this.soft) { this.list.push([it, ax, ay, bx, by, x, y, c, a]); return; }
    let i = this.n++ * EACH, d = this.data;
    if (i + EACH > d.length) { this.data = new Float32Array(d.length * 2); this.data.set(d); d = this.data; }
    d[i++] = ax; d[i++] = ay; d[i++] = bx; d[i++] = by; d[i++] = x; d[i++] = y; d[i++] = it.x; d[i++] = it.y; d[i++] = it.w; d[i++] = it.h; d[i++] = c[0] * a; d[i++] = c[1] * a; d[i++] = c[2] * a; d[i] = a;
  }
  /** Draws what was put since the last time, from sheet [i]. */
  draw(i, { at = -1, light = null, box = null, wave = null } = {}) {
    if (this.soft) return this.drawSoft(i, wave);
    const gl = this.gl, s = this.sheets[i], n = this.n, d = this.data; this.n = 0; if (!n || !s || this.lost) return;
    for (let k = 0; k < n; k++) { const o = k * EACH; d[o + 6] /= s.width; d[o + 7] /= s.height; d[o + 8] /= s.width; d[o + 9] /= s.height; }
    gl.bindTexture(gl.TEXTURE_2D, this.textures[i]);
    if (d.length > this.room) { this.room = d.length; gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW); }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * EACH);
    if (at >= 0) { gl.uniform1f(this.at.at, at); gl.uniform3fv(this.at.light, light); gl.uniform4fv(this.at.box, box); }
    if (wave) gl.uniform4f(this.at.wave, wave[0] * this.d, (this.h - wave[1]) * this.d, wave[2] * this.d, wave[3] * this.d);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    if (at >= 0) gl.uniform1f(this.at.at, -1); if (wave) gl.uniform4f(this.at.wave, 0, 0, 0, 0);
  }
  drawSoft(i, wave) {
    const g = this.g, d = this.d, s = this.sheets[i], list = this.list; this.list = []; if (!s || wave) return;
    for (const [it, ax, ay, bx, by, x, y, c, a] of list) {
      const key = `${i} ${c}`; let from = this.tints.get(key);
      if (!from) { from = document.createElement('canvas'); from.width = s.width; from.height = s.height; const t = from.getContext('2d'); t.drawImage(s, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = `rgb(${c.map((v) => v * 255)})`; t.fillRect(0, 0, s.width, s.height); this.tints.set(key, from); }
      g.globalAlpha = a; g.setTransform(d * ax / it.w, d * ay / it.w, d * bx / it.h, d * by / it.h, d * x, d * y); g.drawImage(from, it.x, it.y, it.w, it.h, 0, 0, it.w, it.h);
    }
    g.globalAlpha = 1;
  }
}
