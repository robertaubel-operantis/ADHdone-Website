'use strict';
// The head on top: 10 thoughts drift around in it, then they come out of its mouth
// one after the other, sorted, and land in the phone where the app files them. The
// phone shows a film of the real app; both run on the film's clock.

// ---- how it speaks: every word with the sounds it is made of ----
// What the mouth does for a sound: how far the jaw goes down, how round the lips get
// (below 0: wide), how much they close although the jaw is down, and how long it takes.
const SOUNDS = [
  [/^sch/, [.18, .7, 0, .1]], [/^(ei|ai)/, [.95, -.1, 0, .11], [.4, -.35, 0, .08]], [/^au/, [.95, 0, 0, .11], [.4, .8, 0, .08]], [/^(eu|äu)/, [.6, .6, 0, .1], [.34, -.1, 0, .08]],
  [/^ieh?/, [.3, -.4, 0, .14]], [/^a[ah]?/, [1, -.05, 0, .14]], [/^äh?/, [.78, -.2, 0, .13]], [/^e[eh]/, [.45, -.35, 0, .14]], [/^e(?=[nlr]?\b)/, [.34, -.05, 0, .09]], [/^e/, [.55, -.2, 0, .1]], [/^i/, [.36, -.35, 0, .09]],
  [/^o[oh]?/, [.66, .75, 0, .13]], [/^öh?/, [.52, .8, 0, .12]], [/^uh?/, [.36, 1, 0, .12]], [/^üh?/, [.32, 1, 0, .11]],
  [/^(mm?|bb?|pp?)/, [.22, 0, 1, .085]], [/^(ff?|v|w)/, [.24, 0, .6, .08]], [/^(ch|ck|ng|[gkcqrxjh])/, [.36, 0, 0, .065]], [/^ /, [.24, 0, 0, .06]], [/^./, [.24, -.05, 0, .06]],
];
function sounds(text) {
  const out = []; let left = text.toLowerCase(), at = 0, words = 0;
  while (left) {
    const [find, ...parts] = SOUNDS.find(([r]) => r.test(left)); if (left[0] === ' ') words = 0;
    // The first vowel of a word is the loud one, as in most German words.
    for (const [open, round, shut, sec] of parts) { const vowel = open > .3 && !shut && /[aeiouäöü]/.test(left[0]), loud = vowel ? (words ? .72 : 1.05) : 1; out.push({ at, open: open * loud, round, shut, loud: vowel && !words }); at += sec * (vowel && !words ? .98 : .8); if (vowel) words = 1; }
    left = left.slice(find.exec(left)[0].length);
  }
  return { out, sec: at };
}
/** What the mouth should do now: [q] seconds since the word began. Before it, a breath. */
const CLOSED = { open: 0, round: 0, shut: 0 }, BREATH = { open: .3, round: .1, shut: 0 };
function mouthAt(say, q) { if (q < -.42 || q > say.sec) return null; if (q < 0) return q < -.1 ? BREATH : CLOSED; let i = say.out.length - 1; while (i && say.out[i].at > q) i--; return say.out[i]; }
/** Follows [to] softly, without ever overshooting: [w] is how quick it is. */
function follow(o, to, w, sec) { const x = w * sec, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = o.x - to, m = (o.v + w * d) * sec; o.v = (o.v - w * m) * e; o.x = to + (d + m) * e; return o.x; }
const jaw = { x: 0, v: 0 }, round = { x: 0, v: 0 }, shut = { x: 0, v: 0 }, voice = { x: 0, v: 0 }, stress = { x: 0, v: 0 };

// When each one lands, in the film's seconds (not at an even beat: nobody thinks like
// that); "back": the lists go, "end": the film begins again. The film is made from this
// (tool/record_website_scenes.mjs, tool/website_preview.dart): record it again after a change.
const POUR = {"tasks": [5.4, 7.0, 8.4, 10.0, 11.5], "shopping": [13.9, 15.0, 16.1], "calendar": [18.5, 20.0], "back": 22.8, "end": 24.2};
// In the order they land, with the place of their words in the film (393 x 852). Every
// one has a place that can be seen: nothing flies into a list that is full.
const STORM = [
  ...['Mahnung bezahlen', 'Rezept abholen', 'Mama zurückrufen', 'Post aufmachen', 'Wäsche aufhängen'].map((t, i) => ({ t, k: 'tasks', i, x: 82, y: [268, 340, 412, 484, 547][i], f: 17 })),
  ...['Tiefkühlpizza', 'Ladekabel', 'Kaffee'].map((t, i) => ({ t, k: 'shopping', i, x: 34, y: 205 + 64 * i, f: 17 })),
  ...[['Zahnarzt', 230], ['Omas Geburtstag', 340]].map(([t, x], i) => ({ t, k: 'calendar', i, x, y: 287, f: 11 })),
];
const KINDS = ['tasks', 'shopping', 'calendar'], LOOSE = 1.2;      // when the number falls apart
STORM.forEach((p, n) => {
  const th = THOUGHTS.find((x) => x.t === p.t); p.at = POUR[p.k][p.i]; p.x0 = p.x; p.y0 = p.y;
  p.kind = KINDS.indexOf(p.k); p.hot = th.c === 'd'; p.th = th; p.say = sounds(p.t);
  // Its way: down into the mouth, out between the lips while it is spoken, over to the
  // phone. None takes exactly as long as the other.
  p.in = .78 + (n * 3 % 10) * .012; p.out = p.in + clamp(p.say.sec * .85, .42, .85); p.long = p.out + 1.16 + (n * 7 % 10) * .02; p.go = p.at - p.long;
});
const FIRST = STORM[0].go, GONE = STORM[STORM.length - 1].at;

const stormC = $('#storm'), stormP = new Painter(stormC), mind = $('.mind'), mindSay = $('.mind p'), mindWords = mindSay.innerHTML, countB = $('#count');
/** Its profile, 100 wide, from the throat up the face, over the top, down the neck. */
const PROFILE = document.createElementNS('http://www.w3.org/2000/svg', 'path');
PROFILE.setAttribute('d', 'M37 119C37.5 113 37 108.5 35 106C32.5 104.6 28.5 105 24.5 104.4C20.5 103.6 18.6 101 18.8 97.6C18.9 95.6 19.6 94 19.2 92.6C18.6 91.2 16.6 91 16.3 89C16.1 87.2 17.6 86.2 18.8 85.4C17.2 84.9 15.4 84 15.5 82C15.7 80 17.4 78.8 17.7 77.2C17.9 75.6 17.2 74.6 15.6 74C13 73.1 9.4 73 8.6 70.6C8 68.4 11 65.4 13 62C14.8 58.9 16.4 56 16.6 53C16.8 50 15.2 48 15.2 44.6C15.2 38 16.4 31 19.6 24.6C25.6 11.6 38.6 3 54 3C75 3 92.5 17.6 93.4 38.4C93.9 50 90 58.8 85 66C81 71.8 77.6 77 77 84C76.4 93 79.4 108 84 119');
const MIND = { x: 54, y: 39, rx: 36, ry: 29 }, MOUTH = { x: 17.5, y: 86.6 }, HINGE = { x: 58, y: 66 }, NECK = { x: 62, y: 119 };

let T = 0, geo = null, rim = [], dust = [], rush = 0, stormOn = 1, said = '', gathered = 0;
const TAU = Math.PI * 2, smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };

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
  const few = innerWidth <= 860 || stormP.soft, each = stormP.soft ? 60 : few ? 120 : 200, long = PROFILE.getTotalLength(), keep = seed; seed = 23;
  // The outline: dense at the edge, thinner inwards, a few specks outside.
  // (The mouth has a few more: it is small, and everybody looks at it.)
  const many = stormP.soft ? 700 : few ? 1150 : 2000, [m0, m1] = [100, 74].map((y) => { let l = 0; while (PROFILE.getPointAtLength(l).y > y || PROFILE.getPointAtLength(l).x > 30) l += .5; return l; });
  for (let i = 0; i < many * 1.13; i++) {
    const near = i >= many, s = near ? mix(m0, m1, rnd()) : rnd() * long, p = PROFILE.getPointAtLength(s), a = PROFILE.getPointAtLength(Math.max(0, s - .4)), b = PROFILE.getPointAtLength(Math.min(long, s + .4)), l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    if (p.y > 108 && rnd() < (p.y - 108) / 12) continue;                 // the neck fades out
    const r = rnd(), out = rnd() < .16 ? -Math.pow(r, 4) * 5 : Math.pow(r, near ? 5 : 3.4) * (near ? 4 : 11), x = p.x - (b.y - a.y) / l * out, y = p.y + (b.x - a.x) / l * out;
    // Skin, not a flap: the lips part, the cheek behind them only gives way, and the
    // jaw takes less and less of the skin along towards the ear and the throat.
    const front = 1 - smooth((x - 20) / 8), low = y > 85.4;
    rim.push({
      ux: x, uy: y, r: rnd(), x: 0, y: 0, vx: 0, vy: 0, a: 1 - Math.pow(r, 3.4) * .5,
      jaw: low && x < 56 ? mix(smooth((y - 85.4) / 11), 1, front) * (1 - smooth((x - 24) / 30)) * (1 - .8 * smooth((y - 104) / 9)) : 0,
      upper: low ? 0 : front * smooth((y - 75) / 9), lower: low ? front * (1 - smooth((y - 87.5) / 7)) : 0, lips: front * Math.exp(-Math.pow((y - 85.4) / 4.6, 2)),
    });
  }
  const mark = spots((g) => { g.font = `800 118px ${FACE}`; g.fillText(String(STORM.length), 120, 126); }, 240, 240, STORM.length * each);
  const tick = spots((g) => { g.lineWidth = 21; g.beginPath(); g.moveTo(72, 126); g.lineTo(107, 160); g.lineTo(172, 84); g.stroke(); }, 240, 240, STORM.length * each);
  const turns = STORM.map((_, i) => i).sort(() => rnd() - .5), some = (a, b) => a + rnd() * (b - a);
  STORM.forEach((p, i) => {
    p.w = widthOf(p.t, 700); if (p.k === 'calendar') p.f = Math.min(11, 50 / p.w);      // a day's box is small
    // Its way around: slowly over the top and back down behind, and to and fro as it
    // likes, by waves that never fit together; so no two move alike, and none in a circle.
    p.a = turns[i] / STORM.length * TAU; p.c = rnd() * 40; p.big = some(.92, 1.12); p.r = rnd();
    p.ph = Array.from({ length: 6 }, () => rnd() * TAU); p.m = [some(.2, .34), some(.45, .7), some(.24, .4), some(.5, .8), some(.22, .36), some(.6, .9)];
    p.sx = p.sy = p.ux = p.uy = p.x = p.y = p.z = p.seen = p.size = 0;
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
  const was = geo; geo = { w, h, k, ox: left + room * (narrow ? .5 : .42) - 8 * k, oy: top + box.h - 118.5 * k, narrow, px: home.x - at.left, py: home.y - at.top, fs: Math.max(narrow ? 12.5 : 14, 4.7 * k) };
  stormP.size(w, h);
  if (!was || was.d !== d || was.k !== k) {
    if (!stormP.sheets[0]) stormP.sheet(0, sheet([{ w: 16, h: 16, draw: (g) => g.fillRect(4, 4, 8, 8) }], 32));
    // Each thought, and a dark edge for it: the front ones stay readable in all that.
    const fs = geo.fs * 1.3 * d, all = [];
    STORM.forEach((p) => {
      p.own = pictures(p.th, fs, 700); const b = p.own, pad = 4 + fs * .2;
      p.edge = { ...b, pad, text: { w: b.w * fs + pad * 2, h: b.text.h + pad, draw(g) { g.font = `700 ${fs}px ${FACE}`; g.lineWidth = fs * .36; g.strokeText(p.t, pad, (b.text.h + pad) / 2); } }, icon: { w: b.is + pad * 2, h: b.is + pad * 2, draw(g) { g.translate(pad, pad); g.scale(b.is / 24, b.is / 24); g.lineWidth = 7.5; g.stroke(p.th.path); } } };
      all.push(p.edge.text, p.edge.icon, b.text, b.icon, b.card, b.shade);
    });
    stormP.sheet(1, sheet(all));
  }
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

/** The film's clock. The film may come late: until then they drift, and it joins in
 * where they are (its first seconds are an empty list). A film tells its time in small
 * jumps, and how far it is off changes from picture to picture: so the clock only runs
 * a little faster or slower until both agree, and nothing that moves ever jerks. */
let lag = 0;
function stormClock(dt) {
  const v = heroFilm, end = POUR.end; let pace = 1;
  if (v.dataset.held) { if (!v.dataset.full) { v.dataset.full = 1; v.poster = film('hero-full', 'jpg'); } }
  else if (v.paused || v.readyState < 3) { T = v.currentTime > FIRST ? v.currentTime : T > GONE ? T : Math.min(T, FIRST - .1); lag = 0; }
  else {
    const off = ((v.currentTime - T) % end + end * 1.5) % end - end / 2;
    if (Math.abs(off) < .4) { lag = mix(lag, off, 1 - Math.exp(-dt * 5)); pace = 1 + clamp(lag * 1.6, -.15, .15); }
    else { lag = 0; if (off < 0 && T < FIRST && v.currentTime < FIRST) v.currentTime = T; else T += off; }
  }
  T = (T + dt * pace + end) % end;
}
/** Goes to another moment: the film too. */
function stormTo(s) { T = s; lag = 0; try { heroFilm.currentTime = s; } catch {} }

const blend = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** The way from [a] to [b] in the time [s], leaving with the speed [u] and arriving with [v]: at [e] of it. */
const swing = (a, b, u, v, s, e) => { const f = e * e, g = f * e; return (2 * g - 3 * f + 1) * a + (g - 2 * f + e) * s * u + (3 * f - 2 * g) * b + (g - f) * s * v; };
function drawStorm(t, dt) {
  if (!geo) return; const { w, h, k, ox, oy, fs, narrow } = geo;
  if (STILL) T = FIRST - .6; else stormClock(dt / 60);
  stormP.size(w, h); stormP.clear();
  let px = 0, py = 0, sx = 0, sy = 0, near = false;
  if (hand && !STILL) {
    px = hand.x - placeOf(stormC).left; py = hand.y - topOf(stormC); sx = hand.vx; sy = hand.vy;
    near = px > ox - 30 && px < w && py > 0 && py < oy + 119 * k; if (near) rush = Math.min(1, rush + Math.hypot(sx, sy) * .0025 * dt);
  }
  rush *= Math.pow(.985, dt); const speed = Math.min(30, Math.hypot(sx, sy)), n = Math.min(2, dt), sec = STILL ? 0 : dt / 60;

  // The head is never quite still either: it sways on its neck, and nods along with what it says.
  const lean = STILL ? 0 : Math.sin(t * .47) * .016 + Math.sin(t * 1.03 + 1) * .007 - voice.x * .016 - stress.x * .02, cl = Math.cos(lean), sl = Math.sin(lean), breath = STILL ? 0 : Math.sin(t * 1.1) * .45;
  const headX = (x, y) => ox + (NECK.x + (x - NECK.x) * cl - (y - NECK.y) * sl) * k, headY = (x, y) => oy + (NECK.y + (x - NECK.x) * sl + (y - NECK.y) * cl + breath * (1 - y / 119)) * k;

  // Which kind has its turn, and how far the head is emptied.
  const turn = T < FIRST - .5 || T > GONE ? -1 : KINDS.findIndex((_, i) => T < STORM.filter((p) => p.kind === i).at(-1).go + .15);
  const loose = smooth((T - LOOSE) / 1.5), done = smooth((T - GONE - .25) / .7), cx = headX(MIND.x, MIND.y), cy = headY(MIND.x, MIND.y), mx = headX(MOUTH.x, MOUTH.y), my = headY(MOUTH.x, MOUTH.y);
  let landed = 0, now = null;
  // Where each one would drift, and how far it moves up or down for the others: what is
  // in front never lies on something else in front.
  for (const p of STORM) {
    const { ph, m } = p; p.c += sec * (1 + rush * 1.6) * (turn >= 0 && turn !== p.kind ? .7 : 1);
    const c = p.c, a0 = p.a + c * .17 + Math.sin(c * m[4] + ph[4]) * .42, wide = (p.w + LEAD) * fs * p.big; p.z = Math.cos(a0);
    const up = clamp(.86 * Math.sin(a0) + .24 * Math.sin(c * m[2] + ph[2]), -1, 1), room = MIND.rx * k * Math.sqrt(1 - up * up * .55) - wide * .5;
    p.bx = cx + Math.max(3 * k, room) * (.7 * Math.sin(c * m[0] + ph[0]) + .3 * Math.sin(c * m[1] + ph[1])); p.by = cy + MIND.ry * k * up; p.give = 0; p.wide = wide;
  }
  if (T > LOOSE) for (let turns = 0; turns < 4; turns++) for (let i = 0; i < STORM.length; i++) for (let j = i + 1; j < STORM.length; j++) {
    const a = STORM[i], b = STORM[j]; if (a.fly || b.fly) continue;
    const beside = 1 - Math.abs(a.bx - b.bx) / ((a.wide + b.wide) * .5); if (beside <= 0) continue;
    const need = (a.size + b.size) * .68 * clamp(Math.min(a.seen, b.seen) * 3.2 - .3) * clamp(beside * 5); if (!need) continue;
    // Whoever is above stays above, until it has drifted well past the other.
    const base = a.by - b.by, way = Math.abs(base) > need ? Math.sign(base) : a.y < b.y ? -1 : 1, d = (a.by + a.give - b.by - b.give) * way; if (d >= need) continue;
    a.give += (need - d) * .5 * way; b.give -= (need - d) * .5 * way;
  }
  for (const p of STORM) {
    const { ph, m, c, wide } = p; let x = p.bx, y = p.by; const give = clamp(y + p.give, cy - MIND.ry * 1.12 * k, cy + MIND.ry * 1.12 * k) - y;
    // A hand pushes them away and takes them along; springs bring them back.
    if (near) {
      const X = x + p.sx, Y = y + p.sy, half = wide * .5, e = Math.hypot(Math.max(0, Math.abs(X - px) - half), Y - py);
      if (e < 84) { const g = Math.pow(1 - e / 84, 2) * (.9 + speed * .1) * n, l = Math.hypot(X - px, Y - py) || 1; p.ux += (X - px) / l * g + sx * .035 * n * (1 - e / 84); p.uy += (Y - py) / l * g + sy * .035 * n * (1 - e / 84); }
    }
    p.ux = (p.ux - p.sx * .01 * n) * Math.pow(.92, n); p.uy = (p.uy - (p.sy - give) * .006 * n) * Math.pow(.89, n); p.sx += p.ux * n; p.sy += p.uy * n; if (STILL) p.sy = give;
    const q = STILL ? 0 : T - p.go; let size = fs * p.big * (1 + .24 * p.z), rot = .1 * Math.sin(c * m[3] + ph[3]) + .05 * Math.sin(c * m[5] + ph[5]), a = mix(.14, 1, smooth((p.z + 1) / 2)), ia = 1, gap = LEAD, is = ICON;
    const lit = turn === p.kind ? smooth((T - (STORM.find((o) => o.kind === p.kind).go - .5)) / .5) : 0;
    p.color = p.hot ? orange : blend(chalk, orange, q > 0 ? 1 : lit); if (turn >= 0) a *= mix(.42, 1, q > 0 ? 1 : lit);
    x += p.sx; y += p.sy; const grow = clamp((loose * 1.5 - p.r * .5)); a *= grow; size *= mix(.6, 1, grow); p.home = p.card = 0;
    if (!STILL && (!now || now === BREATH || now === CLOSED)) now = mouthAt(p.say, q - p.in + .1) ?? now;
    if (q > 0) {
      // One way without a stop: it sinks into the mouth, comes out between the lips as fast
      // as it is spoken, sails over as a card and comes down softly in its line.
      const [tx, ty, f1] = onPhone(p.x0, p.y0), end = p.f * f1, tile = p.k === 'tasks', gapEnd = tile ? 44 * f1 / end : LEAD, gx = tx + (p.w - gapEnd) * end / 2;
      const small = fs * .7, half = (p.w + LEAD) * small / 2, x1 = mx + half - 2 * k, x2 = mx - half - 3 * k, v = (x1 - x2) / (p.out - p.in), [ux, uy] = narrow ? [-.45 * v, .5 * v] : [-1.25 * v, 0], y2 = narrow ? my + 3 * k : my, cruise = Math.max(fs * 1.12, 15);
      if (q < p.in) { const e = q / p.in, g = soft(e); x = swing(x, x1, 0, -v, p.in, e); y = swing(y, my, 0, 0, p.in, e); size = mix(size, small, g); rot *= 1 - g; a = mix(a, 1, g); }
      else if (q < p.out) { const s = p.out - p.in, e = (q - p.in) / s; x = swing(x1, x2, -v, ux, s, e); y = swing(my, y2, 0, uy, s, e); size = small; rot = 0; a = 1; }
      else {
        const s = p.long - p.out, e = clamp((q - p.out) / s), late = soft((e - .35) / .65); x = swing(x2, gx, ux, 0, s, e); y = swing(y2, ty, uy, 0, s, e);
        size = mix(mix(small, cruise, soft(e / .5)), end, late); rot = Math.sin(Math.PI * e) * Math.sin(Math.PI * e) * (p.r - .5) * .16; a = 1; p.home = smooth(e / .3); p.card = smooth(e / .2); gap = mix(LEAD, gapEnd, late); is = tile ? mix(ICON, 20 * f1 / end, late) : ICON; ia = tile ? 1 : 1 - smooth((e - .5) / .3);
      }
      if (T >= p.at) { landed++; a = 1 - clamp((T - p.at) / .26); ia = Math.min(ia, a); }
    }
    p.x = x; p.y = y; p.size = size; p.rot = rot; p.seen = a; p.sign = Math.min(a, ia); p.gap = gap; p.is = is; p.lit = lit; p.fly = q > 0;
    p.wx = x + gap * size / 2 * Math.cos(rot); p.wy = y + gap * size / 2 * Math.sin(rot);      // the middle of its words
  }

  // The mouth: jaw and lips each follow at their own pace, so one sound runs into the
  // next. Voice and stress move the head a little, slower than the mouth.
  const m = now ?? CLOSED, real = STILL ? 0 : Math.min(sec, .05), J = follow(jaw, m.open, 19, real), R = follow(round, m.round, 16, real), C = follow(shut, m.shut, 28, real); follow(voice, now && now !== BREATH ? 1 : 0, 5, real); follow(stress, m.loud ? 1 : 0, 9, real);
  const push = (s, R, strong) => { const dx = s.x - px, dy = s.y - py, e = Math.hypot(dx, dy) || 1; if (e < R) { const f = (1 - e / R) * (.4 + speed * .11) * (.4 + s.r) * strong * dt; s.vx += dx / e * f + sx * .03 * (1 - e / R) - dy / e * f * .5; s.vy += dy / e * f + sy * .03 * (1 - e / R) + dx / e * f * .5; } };
  const drag = Math.pow(.86, dt);
  for (const s of rim) {
    const gx = headX(s.ux, s.uy), gy = headY(s.ux, s.uy);
    if (STILL) { s.x = gx; s.y = gy; } else { if (near) push(s, 44 + s.r * 46, .8); const e = .03 + s.r * .035; s.vx = (s.vx + (gx - s.x) * e * dt) * drag; s.vy = (s.vy + (gy - s.y) * e * dt) * drag; s.x += s.vx * dt; s.y += s.vy * dt; }
    // What the mouth does comes on top, at once: springs would blur every sound.
    let mx = 0, my = 0;
    if (s.jaw) { const d = J * .132 * s.jaw * (1 - C * s.lower); mx = (s.uy - HINGE.y) * d * .5; my = (HINGE.x - s.ux) * d - C * s.lower * .35; }
    if (s.upper) my = -s.upper * (J * .7 * (1 - C) - C * .35);
    if (s.lips) { mx -= s.lips * R * (R > 0 ? 1.9 : .7); my += s.lips * Math.max(0, R) * (s.uy > 85.4 ? -.5 : .35); }
    const size = 1.5 + s.r * .5; stormP.put(speckIt, size * 2, 0, 0, size * 2, s.x + mx * k - size, s.y + my * k - size, chalk, s.a * (.5 + .4 * Math.abs(Math.sin(t * (.4 + s.r) + s.r * 20))));
  }
  const [edge] = onPhone(393, 426), [rim0] = onPhone(0, 426), [, top] = onPhone(196, 0);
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
        // Some of it lies on the words, most of it drifts around them.
        const wide = p.fly ? 0 : s.r * s.r * 34, cr = Math.cos(p.rot) * p.size, sr = Math.sin(p.rot) * p.size;
        gx = p.wx + s.dx * cr - s.dy * sr + Math.cos(s.q + t * .6) * wide; gy = p.wy + s.dx * sr + s.dy * cr + Math.sin(s.q + t * .7) * wide * .7;
        a = p.seen * mix(.75, .4, s.r); c = p.fly && s.x < edge && s.x > rim0 && s.y > top ? ink : p.color; if (p.fly) a *= 1 - p.home;
      }
    }
    // On its way a word pulls its dust behind it like a tail.
    if (STILL) { s.x = gx; s.y = gy; } else if (p.fly && !tickNow) { const f = 1 - Math.pow(.965 - s.r * s.r * .36, dt); s.x += (gx - s.x) * f; s.y += (gy - s.y) * f; s.vx = s.vy = 0; } else { if (near) push(s, 40 + s.r * s.r * 80, 1); s.vx = (s.vx + (gx - s.x) * e * dt) * drag; s.vy = (s.vy + (gy - s.y) * e * dt) * drag; s.x += s.vx * dt; s.y += s.vy * dt; }
    if (a < .02) continue; const size = 1.4 + s.r * .5; stormP.put(speckIt, size * 2, 0, 0, size * 2, s.x - size, s.y - size, c, a);
  }
  stormP.draw(0);
  for (const p of [...STORM].sort((a, b) => a.fly - b.fly || a.z + a.lit * 2 - b.z - b.lit * 2)) {
    if (p.seen < .02) continue; const X = p.x - (p.gap + p.w) * p.size / 2, how = { is: p.is * p.size, fs: p.size, gap: p.gap * p.size, rot: p.rot, a: p.seen, ia: p.sign };
    if (!p.fly) { putThought(stormP, p.edge, X, p.y, { ...how, a: p.seen * .85, ia: p.seen * .85 }, ink); putThought(stormP, p.own, X, p.y, how, p.color); continue; }
    // Once out it becomes a card, as in the app.
    const c = clamp(p.card * 2.2); putCard(stormP, p.own, X, p.y, { ...how, high: mix(.35, 1, p.card) }, white, c * p.seen, .3); putThought(stormP, p.own, X, p.y, { ...how, a: how.a * (1 - c), ia: how.ia * (1 - c) }, orange); putThought(stormP, p.own, X, p.y, { ...how, a: how.a * c, ia: how.ia * c }, ink);
  }
  stormP.draw(1);
  const all = STORM.length, left = T > GONE ? 0 : T < .9 && !STILL && gathered ? Math.round(all * smooth(T / .8)) : all - landed; if (T > GONE) gathered = 1;
  const key = `${left} ${tickNow}`; if (key !== said) { said = key; countB.textContent = left; mindSay.innerHTML = tickNow ? 'Und weg.<br>Gutes<br>Gefühl, oder?' : mindWords; mind.classList.toggle('off', tickNow); }
}
// A tap: out with them now, or all over again.
mind.addEventListener('click', () => { rush = 1; stormTo(T > LOOSE && T < FIRST - .2 ? FIRST - .1 : LOOSE); });
