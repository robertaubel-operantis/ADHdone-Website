'use strict';
// The head on top: 27 thoughts whirl around in it, then they come out of its mouth
// one after the other, sorted, and land in the phone where the app files them. The
// phone shows a film of the real app; both run on the film's clock.

// When each one lands, in the film's seconds: the first of its kind, then one every … ;
// "back": the lists go, "end": the film begins again. The film is made from this
// (tool/record_website_scenes.mjs, tool/website_preview.dart): record it again after a change.
const POUR = {"tasks": [6.9, 0.5], "shopping": [14.3, 0.46], "calendar": [19.1, 0.5], "back": 24, "end": 25.2};
// In the order they land, with the place of their words in the film (393 x 852).
const STORM = [
  ...['Mahnung bezahlen', 'Rezept abholen', 'Probeabo kündigen', 'Post aufmachen', 'Wäsche nochmal waschen', 'Mama zurückrufen', 'Tom antworten', 'Retoure wegbringen', 'Pfand wegbringen', 'Klamottenstuhl leeren', 'Steuer machen', 'Pass verlängern']
    .map((t, i) => ({ t, k: 'tasks', i, x: 82, y: [268, 340, 412, 484, 547, 669, 741][i] ?? 772, f: 17 })),
  ...['Klopapier', 'Zahnpasta', 'Kaffee', 'Tiefkühlpizza', 'Ohrstöpsel', 'Ladekabel', 'Spülmaschinentabs', 'Batterien'].map((t, i) => ({ t, k: 'shopping', i, x: 34, y: 205 + 64 * i, f: 17 })),
  ...[['Handwerker', 120], ['Kino mit Lisa', 120, 503], ['Therapie', 175], ['Zahnarzt', 230], ['Zug nach Hamburg', 285], ['Omas Geburtstag', 340], ['TÜV', 10, 583]].map(([t, x, y = 484], i) => ({ t, k: 'calendar', i, x, y, f: 11 })),
];
const KINDS = ['tasks', 'shopping', 'calendar'], FLY = 2.1, OUT = .62, LOOSE = 1.3;      // seconds: on its way, of it inside the head; when the number falls apart
STORM.forEach((p) => { p.at = POUR[p.k][0] + p.i * POUR[p.k][1]; p.go = p.at - FLY; p.kind = KINDS.indexOf(p.k); p.hot = THOUGHTS.find((x) => x.t === p.t).c === 'd'; });
const FIRST = STORM[0].go, GONE = STORM[STORM.length - 1].at;

const stormC = $('#storm'), stormP = new Painter(stormC), mind = $('.mind'), mindSay = $('.mind p'), mindWords = mindSay.innerHTML, countB = $('#count');
/** Its profile, 100 wide, from the throat up the face, over the top, down the neck. */
const PROFILE = document.createElementNS('http://www.w3.org/2000/svg', 'path');
PROFILE.setAttribute('d', 'M37 119C37.5 113 37 108.5 35 106C32.5 104.6 28.5 105 24.5 104.4C20.5 103.6 18.6 101 18.8 97.6C18.9 95.6 19.6 94 19.2 92.6C18.6 91.2 16.6 91 16.3 89C16.1 87.2 17.6 86.2 18.8 85.4C17.2 84.9 15.4 84 15.5 82C15.7 80 17.4 78.8 17.7 77.2C17.9 75.6 17.2 74.6 15.6 74C13 73.1 9.4 73 8.6 70.6C8 68.4 11 65.4 13 62C14.8 58.9 16.4 56 16.6 53C16.8 50 15.2 48 15.2 44.6C15.2 38 16.4 31 19.6 24.6C25.6 11.6 38.6 3 54 3C75 3 92.5 17.6 93.4 38.4C93.9 50 90 58.8 85 66C81 71.8 77.6 77 77 84C76.4 93 79.4 108 84 119');
const MIND = { x: 54, y: 38, rx: 35, ry: 30 }, MOUTH = { x: 17.5, y: 85.4 }, HINGE = { x: 56, y: 70 };

let T = 0, geo = null, rim = [], dust = [], talk = 0, rush = 0, stormOn = 1, said = '', gathered = 0;
const RIM = 5, TAU = Math.PI * 2, smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };

/** [n] points on a drawn shape of [w] x [h], from left to right. */
function spots(draw, w, h, n) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const out = [];
  const g = c.getContext('2d', { willReadFrequently: true }); g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineCap = g.lineJoin = 'round'; draw(g);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < 200000 && out.length < n; i++) { const x = rnd() * w, y = rnd() * h; if (d[((y | 0) * c.width + (x | 0)) * 4 + 3] > 120) out.push([x, y]); }
  while (out.length && out.length < n) out.push(out[out.length % 7]);
  return out.sort((a, b) => a[0] - b[0]);
}
/** Everything that is the same in every size: once. */
function makeStorm() {
  const few = innerWidth <= 860 || stormP.soft, each = stormP.soft ? 26 : few ? 60 : 104, long = PROFILE.getTotalLength(), keep = seed; seed = 23;
  // The outline: dense at the edge, thinner inwards, a few specks outside.
  for (let i = 0, n = stormP.soft ? 700 : few ? 1150 : 2000; i < n; i++) {
    const s = rnd() * long, p = PROFILE.getPointAtLength(s), a = PROFILE.getPointAtLength(Math.max(0, s - .4)), b = PROFILE.getPointAtLength(Math.min(long, s + .4)), l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    if (p.y > 108 && rnd() < (p.y - 108) / 12) continue;                 // the neck fades out
    const r = rnd(), out = rnd() < .16 ? -Math.pow(r, 4) * 5 : Math.pow(r, 3.4) * 11, x = p.x - (b.y - a.y) / l * out, y = p.y + (b.x - a.x) / l * out;
    rim.push({ ux: x, uy: y, jaw: p.y > 85.4 && p.x < 50 && s < long / 2 ? clamp((50 - p.x) / 16) : 0, lip: p.y > 73 && p.y <= 85.4 && p.x < 30 ? (p.y - 73) / 12 : 0, r: rnd(), x: 0, y: 0, vx: 0, vy: 0, a: 1 - Math.pow(r, 3.4) * .5 });
  }
  const mark = spots((g) => { g.font = `800 118px ${FACE}`; g.fillText('27', 120, 126); }, 240, 240, 27 * each);
  const tick = spots((g) => { g.lineWidth = 21; g.beginPath(); g.moveTo(72, 126); g.lineTo(107, 160); g.lineTo(172, 84); g.stroke(); }, 240, 240, 27 * each);
  const turns = STORM.map((_, i) => i).sort(() => rnd() - .5);
  STORM.forEach((p, i) => {
    p.w = widthOf(p.t, 700); if (p.k === 'calendar') p.f = Math.min(11, 50 / p.w);      // a day's box is small
    // Its way around: a circle in space, tilted some way, seen from the front.
    const up = rnd() * TAU, side = (rnd() - .5) * 2.2; p.R = .42 + .62 * Math.sqrt((turns[i] + .5) / 27); p.u = [Math.cos(up), Math.sin(up), 0]; p.v = [-Math.sin(up) * Math.sin(side), Math.cos(up) * Math.sin(side), Math.cos(side)];
    p.a = rnd() * TAU; p.speed = (.24 + rnd() * .3) * (rnd() < .5 ? -1 : 1); p.big = .84 + rnd() * .42; p.tilt = (rnd() - .5) * .62; p.r = rnd();
    p.sx = p.sy = p.ux = p.uy = p.x = p.y = p.z = 0; p.seen = 0; p.scale = 1;
    const own = spots((g) => { g.font = `700 40px ${FACE}`; g.fillText(p.t, p.w * 20 + 4, 30); }, p.w * 40 + 8, 60, each), from = turns[i] * each;
    own.forEach(([x, y], n) => { const m = mark[from + n], c = tick[from + n]; dust.push({ p, dx: (x - p.w * 20 - 4) / 40, dy: (y - 30) / 40, mx: (m[0] - 120) * .3, my: (m[1] - 120) * .3, cx: (c[0] - 120) * .3, cy: (c[1] - 120) * .3, r: rnd(), q: rnd() * TAU, x: 0, y: 0, vx: 0, vy: 0, far: 0 }); });
  });
  seed = keep;
}
/** Where everything is, and the words as pictures in this size. */
function placeStorm() {
  if (!rim.length) makeStorm();
  const at = placeOf(stormC), box = placeOf(mind), w = at.w, h = at.h, d = stormP.sharp(w, h), narrow = pageW <= 860; if (!w) return;
  const k = Math.min(box.w / 104, box.h / 118), left = box.left - at.left, top = box.top - at.top, room = box.w - 86 * k;
  const was = geo; geo = { w, h, k, ox: left + room * (narrow ? .62 : .42) - 8 * k, oy: top + box.h - 118.5 * k, px: home.x - at.left, py: home.y - at.top, fs: Math.max(narrow ? 10.5 : 12, 4.25 * k) };
  stormP.size(w, h);
  if (!was || was.d !== d || was.k !== k) {
    if (!stormP.sheets[0]) stormP.sheet(0, sheet([{ w: 16, h: 16, draw: (g) => g.fillRect(4, 4, 8, 8) }], 32));
    const fs = geo.fs * 1.25;
    // Each word, and a dark edge for it: the front ones stay readable in all that.
    const word = (p, edge) => ({ w: p.w * fs * d + RIM * d * 2, h: fs * d * 1.4 + RIM * d, draw(g) { g.font = `700 ${fs * d}px ${FACE}`; if (edge) { g.lineWidth = 6 * d; g.strokeText(p.t, RIM * d, this.h / 2); } else g.fillText(p.t, RIM * d, this.h / 2); } });
    STORM.forEach((p) => { p.pic = word(p); p.edge = word(p, true); });
    stormP.sheet(1, sheet(STORM.flatMap((p) => [p.edge, p.pic]))); geo.base = fs;
  } else geo.base = was.base;
  geo.d = d;
  // They come together from all over at first; after a change of size they are there at once.
  for (const s of rim) { const x = geo.ox + s.ux * k, y = geo.oy + s.uy * k; s.x = was || STILL ? x : x + (s.r - .5) * 340; s.y = was || STILL ? y : y + Math.sin(s.r * 99) * 190; s.vx = s.vy = 0; }
  if (!was) for (const s of dust) { s.x = geo.ox + (MIND.x + Math.cos(s.q) * 60 * s.r) * k; s.y = geo.oy + (MIND.y + Math.sin(s.q) * 60 * s.r) * k; }
}
const speckIt = { w: 16, h: 16, x: 4, y: 4 };

/** The place on the phone's screen where the film has [x], [y], however the phone is turned. */
function onPhone(x, y) {
  const p = PHONES.get(phone), u = p.w / 300, a = p.ry * Math.PI / 180, b = p.rx * Math.PI / 180, z = p.w * .057;
  const X = (x / 393 - .5) * 281 * u, Y = (y / 852 - .5) * 609 * u, x1 = X * Math.cos(a) + z * Math.sin(a), z1 = z * Math.cos(a) - X * Math.sin(a), y1 = Y * Math.cos(b) - z1 * Math.sin(b), z2 = Y * Math.sin(b) + z1 * Math.cos(b), f = 1500 / (1500 - z2);
  return [geo.px + x1 * f, geo.py + y1 * f, 281 * u / 393 * f];
}

/** The film's clock. The film may come late: until then they whirl, and it joins in
 * where they are (its first seconds are an empty list). */
function stormClock(dt) {
  const v = heroFilm, end = POUR.end; T += dt;
  if (v.dataset.held) { if (!v.dataset.full) { v.dataset.full = 1; v.poster = film('hero-full', 'jpg'); } }
  else if (v.paused || v.readyState < 3) T = v.currentTime > FIRST ? v.currentTime : T > GONE ? T : Math.min(T, FIRST - .1);
  else {
    const off = ((v.currentTime - T) % end + end * 1.5) % end - end / 2;
    if (Math.abs(off) < .3) T += off * .12; else if (off < 0 && T < FIRST && v.currentTime < FIRST) v.currentTime = T; else T += off;
  }
  T = (T + end) % end;
}
/** Goes to another moment: the film too. */
function stormTo(s) { T = s; try { heroFilm.currentTime = s; } catch {} }

const blend = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
function drawStorm(t, dt) {
  if (!geo) return; const { w, h, k, ox, oy, fs, base, d } = geo;
  if (STILL) T = FIRST - .6; else stormClock(dt / 60);
  stormP.size(w, h); stormP.clear();
  let px = 0, py = 0, sx = 0, sy = 0, near = false;
  if (hand && !STILL) {
    px = hand.x - placeOf(stormC).left; py = hand.y - topOf(stormC); sx = hand.vx; sy = hand.vy;
    near = px > ox - 30 && px < w && py > 0 && py < oy + 119 * k; if (near) rush = Math.min(1, rush + Math.hypot(sx, sy) * .0025 * dt);
  }
  rush *= Math.pow(.985, dt); const speed = Math.min(30, Math.hypot(sx, sy)), n = Math.min(2, dt);

  // Which kind has its turn, and how far the head is emptied.
  const turn = T < FIRST - .5 || T > GONE ? -1 : KINDS.findIndex((_, i) => T < STORM.filter((p) => p.kind === i).at(-1).go + .15);
  const loose = smooth((T - LOOSE) / 1.5), done = smooth((T - GONE - .25) / .7), cx = ox + MIND.x * k, cy = oy + MIND.y * k;
  let landed = 0, speaking = 0;
  // They jostle: no two in the same place for long.
  if (!STILL && T > LOOSE) for (let i = 0; i < 27; i++) for (let j = i + 1; j < 27; j++) {
    const a = STORM[i], b = STORM[j]; if (a.fly || b.fly || a.seen < .1 || b.seen < .1) continue;
    const dx = Math.abs(a.x - b.x), dy = a.y - b.y, wide = (a.w * a.size + b.w * b.size) * .5, high = (a.size + b.size) * .62; if (dx > wide || Math.abs(dy) > high) continue;
    const f = (1 - Math.abs(dy) / high) * Math.min(1, (1 - dx / wide) * 2) * .17 * n * (dy < 0 ? -1 : 1); a.uy += f; b.uy -= f;
  }
  for (const p of STORM) {
    p.a += p.speed * (1 + rush * 1.4) * (STILL ? 0 : dt / 60) * mix(1, .6, turn >= 0 && turn !== p.kind ? 1 : 0);
    const c = Math.cos(p.a) * p.R, s = Math.sin(p.a) * p.R; p.z = p.v[2] * s;
    let x = cx + (p.u[0] * c + p.v[0] * s) * MIND.rx * k, y = cy + (p.u[1] * c + p.v[1] * s) * MIND.ry * k;
    // A hand pushes them away and takes them along; springs bring them back.
    if (near) {
      const X = x + p.sx, Y = y + p.sy, half = p.w * fs * .5, e = Math.hypot(Math.max(0, Math.abs(X - px) - half), Y - py);
      if (e < 84) { const f = Math.pow(1 - e / 84, 2) * (.9 + speed * .1) * n, l = Math.hypot(X - px, Y - py) || 1; p.ux += (X - px) / l * f + sx * .035 * n * (1 - e / 84); p.uy += (Y - py) / l * f + sy * .035 * n * (1 - e / 84); }
    }
    p.ux = (p.ux - p.sx * .014 * n) * Math.pow(.92, n); p.uy = (p.uy - p.sy * .014 * n) * Math.pow(.92, n); p.sx += p.ux * n; p.sy += p.uy * n;
    const q = STILL ? 0 : (T - p.go) / FLY, out = OUT / FLY; let size = fs * p.big * (1 + .26 * p.z), rot = p.tilt + Math.sin(t * p.speed + p.r * 9) * .09, a = mix(.34, 1, (p.z + 1) / 2);
    const lit = turn === p.kind ? smooth((T - (STORM.find((o) => o.kind === p.kind).go - .5)) / .4) : 0;
    p.color = p.hot ? orange : blend(chalk, orange, q > 0 ? 1 : lit); if (turn >= 0) a *= mix(.42, 1, q > 0 ? 1 : lit);
    x += p.sx; y += p.sy; const grow = clamp((loose * 1.5 - p.r * .5)); a *= grow; size *= mix(.6, 1, grow);
    if (q > 0) {
      const mx = ox + MOUTH.x * k, my = oy + (MOUTH.y + 1.4) * k;
      if (q < out) {
        // To the mouth, faster and faster, and upright.
        const e = q / out, g = e * e; p.home = 0; x = mix(x, mx + 5 * k, g); y = mix(y, my, g); size = mix(size, fs * .62, g); rot *= 1 - e; a = mix(a, 1, e);
      } else {
        // Out, one behind the other, and into its line.
        const e = 1 - Math.pow(1 - clamp((q - out) / (1 - out)), 1.9), [tx, ty, f] = onPhone(p.x0, p.y0), end = p.f * f, gx = tx + p.w * end / 2, way = mx - gx, down = Math.abs(ty - my) > way * 1.4;
        const ax = mx - way * (down ? .5 : .42), ay = my, bx = gx + way * (down ? .16 : .34), by = mix(my, ty, down ? .4 : .82), i = 1 - e;
        x = i * i * i * mx + 3 * i * i * e * ax + 3 * i * e * e * bx + e * e * e * gx; y = i * i * i * my + 3 * i * i * e * ay + 3 * i * e * e * by + e * e * e * ty;
        size = mix(mix(fs * .62, Math.max(fs, 15), smooth(e / .3)), end, smooth((e - .45) / .55)); rot = 0; a = 1; p.home = smooth((e - .5) / .45);
        speaking = Math.max(speaking, 1 - Math.abs((q - out) / .14));
      }
      if (T >= p.at) { landed++; a = 1 - clamp((T - p.at) / .26); }
    }
    p.x = x; p.y = y; p.size = size; p.rot = rot; p.seen = a; p.fly = q > 0;
  }
  talk = mix(talk, clamp(speaking), 1 - Math.pow(.7, dt));

  // The head: every speck at home, the jaw goes along with what it says.
  const jaw = -talk * .15, cj = Math.cos(jaw), sj = Math.sin(jaw), breath = STILL ? 0 : Math.sin(t * 1.1) * .4;
  const push = (s, R, strong) => { const dx = s.x - px, dy = s.y - py, e = Math.hypot(dx, dy) || 1; if (e < R) { const f = (1 - e / R) * (.4 + speed * .11) * (.4 + s.r) * strong * dt; s.vx += dx / e * f + sx * .03 * (1 - e / R) - dy / e * f * .5; s.vy += dy / e * f + sy * .03 * (1 - e / R) + dx / e * f * .5; } };
  const drag = Math.pow(.86, dt);
  for (const s of rim) {
    let ux = s.ux, uy = s.uy;
    if (s.jaw && talk > .01) { const X = ux - HINGE.x, Y = uy - HINGE.y; ux += (X * cj - Y * sj - X) * s.jaw; uy += (X * sj + Y * cj - Y) * s.jaw; } else if (s.lip) uy -= s.lip * talk * 1.1;
    const gx = ox + ux * k, gy = oy + (uy + breath * (1 - uy / 119)) * k;
    if (STILL) { s.x = gx; s.y = gy; } else { if (near) push(s, 44 + s.r * 46, .8); const e = .03 + s.r * .035; s.vx = (s.vx + (gx - s.x) * e * dt) * drag; s.vy = (s.vy + (gy - s.y) * e * dt) * drag; s.x += s.vx * dt; s.y += s.vy * dt; }
    const size = 1.5 + s.r * .5; stormP.put(speckIt, size * 2, 0, 0, size * 2, s.x - size, s.y - size, chalk, s.a * (.5 + .4 * Math.abs(Math.sin(t * (.4 + s.r) + s.r * 20))));
  }
  const [edge] = onPhone(393, 426), [, top] = onPhone(196, 0), bandY = pageW <= 860 ? 1e9 : geo.oy + 118.5 * k - 6;
  // The dust: first the number, then every thought's own, at last a check mark.
  const tickNow = done > 0, back = tickNow ? 0 : 1 - smooth(T / .8);
  for (const s of dust) {
    const p = s.p; let gx, gy, a, c, e = .05 + s.r * .07;
    if (tickNow) {
      if (!s.free) { s.free = true; s.x = cx + Math.cos(s.q) * 46 * k * s.r; s.y = cy + Math.sin(s.q) * 40 * k * s.r; s.vx = s.vy = 0; }
      gx = cx + s.cx * k; gy = cy + s.cy * k; a = done * .9; c = orange; e *= .7;
    } else {
      s.free = false; const go = loose > 0 && clamp(loose * 1.5 - p.r * .5) > 0;
      if (!go) { gx = cx + s.mx * k; gy = cy + s.my * k; a = .9; c = blend(chalk, orange, back); }
      else {
        const wide = p.fly ? 0 : s.r * s.r * s.r * 26, cr = Math.cos(p.rot) * p.size, sr = Math.sin(p.rot) * p.size;
        gx = p.x + s.dx * cr - s.dy * sr + Math.cos(s.q + t * .6) * wide; gy = p.y + s.dx * sr + s.dy * cr + Math.sin(s.q + t * .7) * wide;
        a = p.seen * .75; c = p.fly && s.x < edge && s.y > top ? ink : p.color; if (p.fly) a *= 1 - p.home;
      }
    }
    // On its way a word pulls its dust behind it like a tail.
    if (STILL) { s.x = gx; s.y = gy; } else if (p.fly && !tickNow) { const f = 1 - Math.pow(.965 - s.r * s.r * .36, dt); s.x += (gx - s.x) * f; s.y += (gy - s.y) * f; s.vx = s.vy = 0; } else { if (near) push(s, 40 + s.r * s.r * 80, 1); s.vx = (s.vx + (gx - s.x) * e * dt) * drag; s.vy = (s.vy + (gy - s.y) * e * dt) * drag; s.x += s.vx * dt; s.y += s.vy * dt; }
    if (a < .02) continue; const size = 1.4 + s.r * .5; stormP.put(speckIt, size * 2, 0, 0, size * 2, s.x - size, s.y - size, c, a);
  }
  stormP.draw(0);
  for (const p of [...STORM].sort((a, b) => a.fly - b.fly || a.z - b.z)) {
    if (p.seen < .02) continue; const f = p.size / base / d, W = p.pic.w * f, H = p.pic.h * f, cr = Math.cos(p.rot), sr = Math.sin(p.rot);
    const X = p.x - (W * cr - H * sr) / 2, Y = p.y - (W * sr + H * cr) / 2, put = (it, c, a) => stormP.put(it, W * cr, W * sr, -H * sr, H * cr, X, Y, c, a);
    if (!p.fly) { put(p.edge, ink, p.seen * .85); put(p.pic, p.color, p.seen); continue; }
    // Over the light screen and the orange band it is ink, elsewhere orange.
    const from = Y + H / 2 < top ? X : Math.min(X + W, Math.max(X, edge)), low = Y + H / 2 > bandY, one = clamp((from - X) / W);
    if (one > 0) stormP.put({ x: p.pic.x, y: p.pic.y, w: p.pic.w * one, h: p.pic.h }, W * one, 0, 0, H, X, Y, ink, p.seen);
    if (one < 1) stormP.put({ x: p.pic.x + p.pic.w * one, y: p.pic.y, w: p.pic.w * (1 - one), h: p.pic.h }, W * (1 - one), 0, 0, H, X + W * one, Y, low ? ink : orange, p.seen);
  }
  stormP.draw(1);
  const left = T > GONE ? 0 : T < .9 && !STILL && gathered ? Math.round(27 * smooth(T / .8)) : 27 - landed; if (T > GONE) gathered = 1;
  const key = `${left} ${tickNow}`; if (key !== said) { said = key; countB.textContent = left; mindSay.innerHTML = tickNow ? 'Und weg.<br>Gutes<br>Gefühl, oder?' : mindWords; mind.classList.toggle('off', tickNow); }
}
STORM.forEach((p) => { p.x0 = p.x; p.y0 = p.y; });
// A tap: out with them now, or all over again.
mind.addEventListener('click', () => { rush = 1; stormTo(T > LOOSE && T < FIRST - .2 ? FIRST - .1 : LOOSE); });
