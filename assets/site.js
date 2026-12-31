'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches, MOUSE = matchMedia('(hover:hover)').matches;
const FACE = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
const INK = '#0B0B0C', CHALK = '#F2EFEA', ORANGE = '#FF9F0A';

// Same order every visit, so the head always looks the same.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ---- 10 thoughts, each filed the way the app's own rules file it, with the symbol
// the app gives it (things to buy have none there: theirs are picked here).
// The symbols are Lucide's (ISC license), as in the app. ----
const ICONS = {
  file: 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2zM14 2v5a1 1 0 0 0 1 1h5M10 9H8M16 13H8M16 17H8',
  pill: 'M10.5 20.5l10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7',
  phone: 'M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384',
  mail: 'M22 7l-8.991 5.727a2 2 0 0 1-2.009 0L2 7M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  wash: 'M3 6h3M17 6h.01M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM7 13a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 18a2.5 2.5 0 0 0 0-5 2.5 2.5 0 0 1 0-5',
  pizza: 'M12 14l-1 1M13.75 18.25l-1.25 1.42M17.775 5.654a15.68 15.68 0 0 0-12.121 12.12M18.8 9.3a1 1 0 0 0 2.1 7.7M21.964 20.732a1 1 0 0 1-1.232 1.232l-18-5a1 1 0 0 1-.695-1.232A19.68 19.68 0 0 1 15.732 2.037a1 1 0 0 1 1.232.695z',
  plug: 'M12 22v-5M15 8V2M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1zM9 8V2',
  coffee: 'M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2',
  doctor: 'M11 2v2M5 2v2M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1M8 15a6 6 0 0 0 12 0v-3M18 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  gift: 'M12 7v14M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5M4 7h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z',
};
const LISTS = [
  ['d', 'Dringend', [['Mahnung bezahlen', 'heute', 'file'], ['Rezept abholen', 'heute', 'pill']]],
  ['a', 'Aufgaben', [['Mama zurückrufen', 'heute', 'phone'], ['Post aufmachen', 'heute', 'mail'], ['Wäsche aufhängen', 'heute Abend', 'wash']]],
  ['e', 'Einkauf', [['Tiefkühlpizza', '', 'pizza'], ['Ladekabel', '', 'plug'], ['Kaffee', '', 'coffee']]],
  ['k', 'Termine', [['Zahnarzt', 'Fr, 10:00', 'doctor'], ['Omas Geburtstag', 'Sonntag', 'gift']]],
];
// What the app does with each of them.
const DOES = { d: 'Meldet sich öfter.', a: 'Jede an ihrem Tag.', e: 'Landet von selbst hier.', k: 'Sagst du im Kalender.' };
/** c: its list's letter, l: its list's number, i: its place there, of n. */
const THOUGHTS = LISTS.flatMap(([c, , items], l) => items.map(([t, , icon], i) => ({ t, c, l, i, n: items.length, path: new Path2D(ICONS[icon]) })));
{
  // The four lists, two on each side of the head.
  const list = ([c, name, items]) => `<section class="${c}"><h3>${name} <b>${items.length}</b></h3><p>${DOES[c]}</p><ul>${items.map(([t, w, icon]) => `<li><i class="tile"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[icon]}"/></svg></i><div><span>${t}</span>${w ? `<small>${w}</small>` : ''}</div></li>`).join('')}</ul></section>`;
  $('#listsL').innerHTML = LISTS.slice(0, 2).map(list).join(''); $('#listsR').innerHTML = LISTS.slice(2).map(list).join('');
  const order = THOUGHTS.map((x) => x.t).sort(() => rnd() - .5).join('  ·  ') + '  ·  ';
  $('#tape').textContent = order.repeat(6);
}
/** Draws a thought's symbol, [size] large, its left edge at x, its middle at y. */
function drawIcon(g, path, x, y, size) { g.save(); g.translate(x, y - size / 2); g.scale(size / 24, size / 24); g.lineWidth = 2.1; g.stroke(path); g.restore(); }
// Within a line: how large the symbol is and where the words begin, for words of size 1.
const ICON = 1.16, LEAD = 1.5;
/** A thought as pictures, symbol, words, and the card it becomes on its way (with its
 * shadow), for a painter's sheet: sharp up to words of [fs] pixels. */
function pictures(th, fs, w8 = 600) {
  const pad = 4, is = fs * 1.5, w = widthOf(th.t, w8), cw = (LEAD + w + CARD[0]) * fs * .6, ch = CARD[1] * fs * .6, rim = ch * .6;      // (cards are plain: smaller will do)
  const box = (g, x, y) => { const r = ch * .3, X = x + cw, Y = y + ch; g.beginPath(); g.moveTo(x + r, y); g.arcTo(X, y, X, Y, r); g.arcTo(X, Y, x, Y, r); g.arcTo(x, Y, x, y, r); g.arcTo(x, y, X, y, r); g.fill(); };
  return {
    w, fs, is, pad, cw, ch, rim, text: { w: w * fs + pad * 2, h: fs * 1.4, draw(g) { g.font = `${w8} ${fs}px ${FACE}`; g.fillText(th.t, pad, fs * .7); } }, icon: { w: is + pad * 2, h: is + pad * 2, draw(g) { drawIcon(g, th.path, pad, pad + is / 2, is); } },
    card: { w: cw + 2, h: ch + 2, draw(g) { box(g, 1, 1); } }, shade: { w: cw + rim * 2, h: ch + rim * 2, draw(g) { g.shadowColor = '#fff'; g.shadowBlur = rim; g.shadowOffsetX = 6000; box(g, rim - 6000, rim); } },
  };
}
// How much wider than its thought a card is, and how high, for words of size 1.
const CARD = [1.5, 2.1];
/** Puts such a thought: x, y is the middle of its symbol's left edge, [is] and [fs] how
 * large symbol and words are, [gap] where the words begin, [dy] how much lower they
 * sit; turned by [rot] round its middle. */
function putThought(P, b, x, y, { is, fs, gap, dy = 0, rot = 0, a = 1, ia = a }, c) {
  const W = gap + b.w * fs, cr = Math.cos(rot), sr = Math.sin(rot);
  const one = (it, f, left, down, alpha) => { if (alpha < .01) return; const w = it.w * f, h = it.h * f, lx = left - W / 2 - b.pad * f, ly = down - h / 2; P.put(it, w * cr, w * sr, -h * sr, h * cr, x + W / 2 + lx * cr - ly * sr, y + lx * sr + ly * cr, c, alpha); };
  one(b.icon, is / b.is, 0, 0, ia); one(b.text, fs / b.fs, gap, dy, a);
}
/** The card below it: what it flies over never shows through its words. */
function putCard(P, b, x, y, { fs, gap, rot = 0, high = 1 }, c, a, shade = 0) {
  if (a < .01) return; const W = gap + b.w * fs, cr = Math.cos(rot), sr = Math.sin(rot), kx = (W + CARD[0] * fs) / b.cw, ky = CARD[1] * fs * high / b.ch;
  const one = (it, down, color, alpha) => { const w = it.w * kx, h = it.h * ky, lx = -w / 2, ly = down - h / 2; P.put(it, w * cr, w * sr, -h * sr, h * cr, x + W / 2 + lx * cr - ly * sr, y + lx * sr + ly * cr, color, alpha); };
  if (shade) one(b.shade, fs * .3, ink, a * shade); one(b.card, 0, c, a);
}

// ---- the brain of the logo, as a window the thoughts are seen through ----
const N = 720, BOX = [.6, .6, 22.8];        // a little air around it: nothing is cut off flat
const brainMask = document.createElement('canvas'), brainCover = document.createElement('canvas');
const inside = (() => {
  const c = brainMask; c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true });
  const line = new Path2D('M12 18V5M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5M17.997 5.125a4 4 0 0 1 2.526 5.77M18 18a4 4 0 0 0 2-7.464M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517M6 18a4 4 0 0 1-2-7.464M6.003 5.125a4 4 0 0 0-2.526 5.77');
  g.setTransform(N / BOX[2], 0, 0, N / BOX[2], -BOX[0] * N / BOX[2], -BOX[1] * N / BOX[2]);
  g.lineCap = g.lineJoin = 'round'; g.lineWidth = 1.75; g.stroke(line);
  // Where the two halves meet it goes in deep, above and below: no words there.
  g.globalCompositeOperation = 'destination-out';
  g.fill(new Path2D('M10.7 0V1.5Q11.75 2.2 12 4Q12.25 2.2 13.3 1.5V0ZM10 24V22.5Q11.65 21.7 12 19.3Q12.35 21.7 14 22.5V24Z'));
  g.globalCompositeOperation = 'source-over';
  const img = g.getImageData(0, 0, N, N), d = img.data, out = new Uint8Array(N * N), stack = [0, N - 1, N * N - 1, N * (N - 1)];
  while (stack.length) {
    const i = stack.pop();
    if (out[i] || d[i * 4 + 3] > 40) continue;
    out[i] = 1;
    const x = i % N, y = (i / N) | 0;
    if (x) stack.push(i - 1); if (x < N - 1) stack.push(i + 1); if (y) stack.push(i - N); if (y < N - 1) stack.push(i + N);
  }
  // Bright along the logo's lines, dim between them, nothing outside.
  for (let i = 0; i < N * N; i++) if (!out[i]) d[i * 4 + 3] = Math.max(d[i * 4 + 3], 44);
  g.putImageData(img, 0, 0);
  const cover = brainCover; cover.width = cover.height = N; const all = new ImageData(N, N);
  for (let i = 0; i < N * N; i++) { all.data.fill(255, i * 4, i * 4 + 3); all.data[i * 4 + 3] = 255 - d[i * 4 + 3]; }
  cover.getContext('2d').putImageData(all, 0, 0);
  return (x, y) => x >= 0 && y >= 0 && x < 1 && y < 1 && !out[((y * N) | 0) * N + ((x * N) | 0)];
})();

const ruler = document.createElement('canvas').getContext('2d');
const widthOf = (t, w) => { ruler.font = `${w} 100px ${FACE}`; return ruler.measureText(t).width / 100; };

/** Lines of thoughts, edge to edge; places and sizes in units of the brain's box. */
function fillBrain(rows) {
  const placed = [], bag = [];
  for (let y = -.004; y < 1;) {
    const fs = (1 / rows) * (.74 + rnd() * .6), mid = y + fs * .5;
    for (let x = -rnd() * .12; x < 1;) {
      if (!bag.length) bag.push(...THOUGHTS.map((_, i) => i).sort(() => rnd() - .5));
      const th = THOUGHTS[bag.shift()], hot = th.c === 'd';
      const w8 = hot ? 800 : [600, 600, 800][(rnd() * 3) | 0], w = (LEAD + widthOf(th.t, w8)) * fs;
      const part = [0, .25, .5, .75, 1].filter((k) => inside(x + w * k, mid)).length / 5;
      if (part) placed.push({ th, w8, fs, x, y: mid, w, part, a: hot ? 1 : [.72, .88, 1][(rnd() * 3) | 0], p: rnd() * 6.28, q: rnd() * 6.28, s: .5 + rnd() * 1.1, r: rnd() });
      x += w + fs * .5;
    }
    y += fs * 1.0;
  }
  return placed;
}

/** Where something is on the page and how big: read once, and again when the
 * page changes. (Asking the browser for it in every frame costs a lot.) */
const places = new Map();
function placeOf(el) {
  let p = places.get(el);
  if (!p) { const b = el.getBoundingClientRect(); places.set(el, p = { top: b.top + scrollY, left: b.left, w: b.width, h: b.height }); }
  return p;
}
/** How far the page is scrolled: read once a frame, or set by a finger (swipe.js). */
let Y = scrollY;
/** The top of [el] in the window; of something that sticks: while it stays in [around]. */
const topOf = (el) => placeOf(el).top - Y;
const stuck = (around, h) => { const p = placeOf(around); return p.top - Y + clamp(Y - p.top, 0, Math.max(0, p.h - h)); };

// ---- the iPhones: 300 x 628 units with an edge of 34, as the real one's
// 70.6 x 146.6 x 8.25 mm. The edge is made of narrow walls, each with the
// light of the way it faces, so the phone can turn round completely. ----
const metal = (nx, ny) => {
  const l = .5 + .42 * Math.max(0, nx * -.5 + ny * -.86) + .16 * Math.max(0, nx * .9 + ny * .3) + .1 * Math.sin((nx - ny) * 4);
  return `rgb(${[196, 189, 176].map((c) => Math.round(Math.min(255, c * l))).join()})`;
};
function buildPhone(el) {
  const W = 150, H = 314, R = 50, CUTS = innerWidth < 860 ? 9 : 14, parts = [];
  const wall = (x, y, a, l, nx, ny, more = '') => parts.push(`<i class="wall${more ? '' : l > 40 ? ' line' : ''}" style="--x:${x.toFixed(2)};--y:${y.toFixed(2)};--a:${a}deg;--l:${l};--c:${metal(nx, ny)};${more}"></i>`);
  wall(W, 0, 90, 2 * (H - R), 1, 0); wall(-W, 0, 270, 2 * (H - R), -1, 0); wall(0, -H, 0, 2 * (W - R), 0, -1); wall(0, H, 180, 2 * (W - R), 0, 1);
  for (const [cx, cy, from] of [[W - R, H - R, 0], [R - W, H - R, 90], [R - W, R - H, 180], [W - R, R - H, 270]]) {
    for (let i = 0; i < CUTS; i++) {
      const deg = from + (i + .5) * 90 / CUTS, r = deg * Math.PI / 180, nx = Math.cos(r), ny = Math.sin(r);
      wall(cx + nx * R, cy + ny * R, (deg + 90).toFixed(2), (R * Math.PI / 2 / CUTS + .8).toFixed(1), nx, ny);
    }
  }
  // The Aktionstaste and the two for the volume on the left, one on the right.
  for (const [side, y, l] of [[-1, -153, 24], [-1, -106, 46], [-1, -52, 46], [1, -92, 74]]) {
    wall(side * (W + 2.6), y, side > 0 ? 90 : 270, l, side, 0, '--d:11;border-radius:3px');
    parts.push(`<i class="key" style="--x:${side * (W + 1.2)};--y:${y};--l:${l}"></i>`);
  }
  el.insertAdjacentHTML('afterbegin', `<div class="rear"><div class="cam"><i></i><i></i><i></i><b></b></div><svg class="mark"><use href="#logo"/></svg></div>${parts.join('')}<i class="ring"></i>`);
  el.insertAdjacentHTML('beforeend', '<i class="glass"></i>');
  el.classList.add('real');
  return { el, glass: $('.glass', el), rx: 0, ry: 0, vx: 0, vy: 0, w: 0, h: 0, x: 0, y: 0, sheen: 0 };
}
const PHONES = new Map($$('.phone').map((el) => [el, buildPhone(el)]));
{
  // An edge nobody sees costs nothing.
  const eye = new IntersectionObserver((all) => all.forEach((e) => e.target.classList.toggle('away', !e.isIntersecting)), { rootMargin: '60%' });
  PHONES.forEach((_, el) => eye.observe(el));
}

/** Turns a phone: it stands straight, gives way under a hand that is on it, and
 * straightens up again once the hand has left; [move] comes before the turn, [top]
 * is where what it stands in begins in the window. Scrolling never makes it wobble
 * (see handWarm). */
function pose(el, t, dt, { rx = 0, ry = 0, rz = 0, hold = 1, move = '', scale = 1, turn = 0, top = 0 }) {
  const p = PHONES.get(el); let wx = 0, wy = 0;
  if (!STILL) {
    if (hand && handWarm) {
      const dx = (hand.x - p.x) / (p.w / 2), dy = (hand.y - top - p.y) / (p.h / 2);
      if (Math.abs(dx) < 1.04 && Math.abs(dy) < 1.02) { wy = dx * 21 * handWarm; wx = -dy * 12 * handWarm; }
    }
    const n = Math.min(3, dt);
    p.vx = (p.vx + (wx - p.rx) * .03 * n) * Math.pow(.8, n); p.vy = (p.vy + (wy - p.ry) * .03 * n) * Math.pow(.8, n);
    p.rx += p.vx * n; p.ry += p.vy * n;
  }
  const X = rx + p.rx * hold, Y = ry + p.ry * hold;
  el.style.transform = `${move} perspective(1500px) scale(${scale.toFixed(4)}) rotateX(${X.toFixed(2)}deg) rotateY(${(Y + turn).toFixed(2)}deg) rotateZ(${rz}deg) translateZ(${(p.w * .057 * hold).toFixed(1)}px)`;
  // The light on the glass is painted anew each time: only when it can be seen to move.
  const sheen = 84 + Y * 2.1 - X * 1.2; if (Math.abs(sheen - p.sheen) > .6) { p.sheen = sheen; p.glass.style.setProperty('--sheen', `${sheen.toFixed(1)}%`); }
}

// ---- state ----
const hero = $('.hero'), phone = $('.hero-phone'), head = $('.head'), stage = $('.stage'), calm = $('.calm');
const mini = $('#mini'), brain = $('#brain');
let large = [], targets = new Map(), awake = 0, Q = 0, last = 0, sortBox = { S: 0, ox: 0, oy: 0 }, home = { x: 0, y: 0 }, headTop = 0, stageW = 0, stageH = 0, pageW = 0, seenH = 0, lowFor = -1;
const brainP = new Painter(brain, { back: INK }), PAD = 4;

/** On a phone the browser's bars come and go. What stands still while you scroll
 * is taller than the window there (site.css), so nothing black ever shows below
 * it; --low is how much of it the window hides, for what sits at its lower end. */
function lowEnd(vh) { if (vh === lowFor) return; lowFor = vh; document.documentElement.style.setProperty('--low', `${Math.max(0, stageH - vh)}px`); }
/** Reads where everything is. */
function readPlaces() {
  places.clear(); pageW = document.documentElement.clientWidth; stageW = stage.offsetWidth; stageH = stage.offsetHeight; headTop = placeOf(head).top;
  const f = placeOf(phone.offsetParent);
  home = { x: f.left + phone.offsetLeft + phone.offsetWidth / 2, y: f.top + phone.offsetTop + phone.offsetHeight / 2 };
  PHONES.forEach((p, el) => {
    p.w = el.offsetWidth; p.h = el.offsetHeight; let x = p.w / 2, y = p.h / 2, e = el; const room = el.closest('.hold, .quiz, section');
    while (e && e !== room) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    p.x = x + placeOf(room.closest('section')).left; p.y = y;
  });
  holdH = canHold.offsetHeight; canFree = canPhone.offsetTop + canTxt.offsetHeight - 16; placesMore(); placeStorm(); placeScenes();
}
const pageWide = () => stage.offsetWidth, placeTop = (el) => el.getBoundingClientRect().top - stage.getBoundingClientRect().top;
// A phone's stage is that much taller than its window at its smallest (site.css).
const SLACK = 120;
function measure() {
  const narrow = pageWide() <= 860; stageH = stage.offsetHeight; lowFor = -1; lowEnd(innerHeight);
  // On a phone everything is laid out for the window at its smallest, so nothing
  // moves into something else when the browser's bars come and go.
  seenH = narrow ? stageH - SLACK : Math.min(stageH, innerHeight);
  const s = stage.getBoundingClientRect(), L = $('#listsL').getBoundingClientRect(), R = $('#listsR').getBoundingClientRect(), mid = narrow ? R.top - lowShift - L.bottom : 0;
  stage.style.setProperty('--mid', `${Math.max(0, mid)}px`);
  const big = brainBox(stage.offsetWidth, seenH); sortBox = big;
  if (narrow) { const S = Math.min(mid - 20, stage.offsetWidth * .84); sortBox = { S, ox: (stage.offsetWidth - S) / 2, oy: L.bottom - s.top + (mid - S) / 2 }; }
  stage.style.setProperty('--s', `${big.S}px`);
  // Where each thought ends up: its line in the real list below the canvas.
  targets = new Map(); const lines = $$('.side li');
  THOUGHTS.forEach((th, i) => {
    const li = lines[i], b = $('span', li).getBoundingClientRect(), g = $('svg', li).getBoundingClientRect(), y = g.top + g.height / 2;
    targets.set(th.t, { li, x: g.left - s.left, y: y - s.top - (th.l > 1 ? lowShift : 0), is: g.width, gap: b.left - g.left, dy: b.top + b.height / 2 - y, fs: parseFloat(getComputedStyle(li).fontSize) });
  });
  brainBox0 = big; readPlaces(); drawWords();
}
/** On a phone, when the browser's bars are gone: what sits at the lower end moves
 * down into the room there, all of it together. */
let lowShift = 0;
function sink(vh, dt) {
  const to = pageW <= 860 ? clamp(vh - (stageH - SLACK), 0, SLACK) : 0; if (Math.abs(to - lowShift) < .1) { if (to === lowShift) return; lowShift = to; } else lowShift = STILL ? to : mix(lowShift, to, 1 - Math.pow(.88, dt));
  const v = lowShift ? `0 ${lowShift.toFixed(1)}px` : ''; $('#listsR').style.translate = wheelBox.style.translate = v; calmH.style.translate = lowShift ? `0 ${(lowShift / 2).toFixed(1)}px` : '';
}

/** Where the big brain sits on its stage: in the middle, with room for words on
 * both sides (a phone: above and below). */
function brainBox(w, h) {
  const narrow = w <= 860; if (narrow) { const S = Math.min(w * .99, h * .633, (h - 325) * 1.055); return { S, narrow, ox: (w - S) / 2, oy: Math.max(h * .57 - S / 2, 216) }; }
  const side = $('#listsL'), S = Math.min(h * .78, h - 188, w - 2 * (side.offsetLeft + side.offsetWidth + 18));
  return { S, narrow, ox: (w - S) / 2, oy: Math.max(112, 72 + (h - 72 - 66 - S) / 2) };
}
const floating = (p, t, noise) => (STILL ? [0, 0] : [Math.sin(t * p.s * 1.9 + p.p) * noise * (1 + p.r), Math.cos(t * p.s * 2.2 + p.q) * noise]);

const headPic = document.createElement('canvas');
let miniAt = 0, blank = false;
/** Every thought, drawn once in the size it has in the brain; the ones that fly to
 * their list once more, larger, symbol and words apart. */
function drawWords() {
  const { S } = brainBox(stageW, seenH), d = brainP.sharp(stageW, stageH), items = [];
  const line = (g, p, fs, x, y) => { drawIcon(g, p.th.path, x, y, fs * ICON); g.font = `${p.w8} ${fs}px ${FACE}`; g.fillText(p.th.t, x + fs * LEAD, y); };
  for (const p of large) {
    const fs = p.fs * S * d; p.pic = { w: p.w * S * d + PAD * 2, h: fs * 1.4, draw: (g) => line(g, p, fs, PAD, fs * .7) }; items.push(p.pic);
    if (p.main) { p.own = pictures(p.th, Math.max(targets.get(p.th.t).fs, p.fs * S) * 1.2 * d); items.push(p.own.text, p.own.icon, p.own.card); }
  }
  brainP.sheet(0, sheet(items)); brainP.sheet(1, brainCover); blank = false;
  // The brain as a picture, for the flight through the glass.
  const px = Math.min(1500, Math.ceil(S * d)); headPic.width = headPic.height = px;
  const g = headPic.getContext('2d'); g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round';
  for (const p of large) { g.globalAlpha = p.a; g.fillStyle = g.strokeStyle = p.th.c === 'd' ? ORANGE : CHALK; line(g, p, p.fs * px, p.x * px, p.y * px); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(brainMask, 0, 0, px, px); miniAt = 0;
  if (pageWide() <= 860) showMini(px);           // small enough to have it ready: no hitch when it sets off
}
/** The brain on the phone's screen: the whole picture, or half of it while it is small. */
function showMini(px) {
  const full = headPic.width, want = px < full * .45 ? full >> 1 : full; if (want === miniAt) return; miniAt = want;
  mini.width = mini.height = want; mini.getContext('2d').drawImage(headPic, 0, 0, want, want);
}

/** Where the flight begins: the phone is still in its place. */
const diveFrom = (vh) => Math.max(24, headTop - vh * .92);
/** Scrolling flies through the phone's glass: the phone comes closer until its
 * edge has passed the window's, and the brain on it is the big one below. */
function dive(y, vh, t, dt) {
  const u = PHONES.get(phone).w / 300, W = pageW, H = Math.max(vh, stageH), M = 271 * u;
  const { S, ox, oy } = brainBox(stageW, seenH), bx = ox + S / 2, by = oy + S / 2;
  const from = diveFrom(vh), k = STILL ? 0 : clamp((y - from) / (headTop - from)), e = Math.pow(k, 1.55);
  const inside = !STILL && k >= 1; stormOn = 1 - clamp(k / .1);
  phone.style.visibility = inside ? 'hidden' : ''; brain.style.opacity = STILL || inside ? 1 : 0;
  if (inside) return true;
  // As close as it takes for the screen to be larger than the window.
  const far = 1.1 * Math.max(Math.max(bx, W - bx) / (140.5 * u), by / (209 * u), (H - by) / (400 * u), S / M);
  const s = Math.pow(far, e), a = Math.log(far) / Math.log(S / M);
  // The brain grows along at first, then stays: it is further away than the glass.
  const size = M * Math.pow(S / M, a > 1 ? 1 - Math.pow(1 - e, a) : e), way = easeIO(clamp(k * 1.08));
  const at = 95.5 * u, x0 = home.x, y0 = home.y - from - at;   // the brain's middle on the phone
  const tx = mix(x0, bx, way), ty = mix(y0, by, way), q = clamp(k / .72);
  pose(phone, t, dt, {
    top: -y, hold: 1 - q, scale: s,
    move: k ? `translate(${(tx - home.x).toFixed(1)}px, ${(ty + at * s - (home.y - scrollY)).toFixed(1)}px)` : '',
  });
  mini.style.transform = `scale(${(size / (M * s)).toFixed(4)})`; if (k > .02) showMini(size * brainP.sharp(stageW, stageH));
  // The app steps back, and what it is made for comes up behind it.
  const rest = 1 - clamp((k - .05) / .36); heroFilm.style.opacity = heroStatus.style.opacity = rest;
  PHONES.get(phone).glass.style.opacity = 1 - clamp((k - .5) / .35);
  return false;
}
const heroFilm = $('#heroFilm'), heroStatus = $('.status', phone);

/** The thoughts are loose: a hand goes through them like through water, a
 * scroll makes them slosh, a tap makes a splash. Springs bring them back. */
let splash = null, sloshed = 0;
function stir(t, dt, top, S, ox, oy, narrow) {
  const at = hand && { x: hand.x, y: hand.y - top, vx: hand.vx, vy: hand.vy };
  const n = Math.min(2, dt), R = narrow ? 92 : 170, speed = at ? Math.min(34, Math.hypot(at.vx, at.vy)) : 0, drag = Math.pow(.9, n);
  for (const p of large) {
    const x = ox + p.x * S + p.sx, y = oy + p.y * S + p.sy, w = p.w * S;
    if (at) {
      const d = Math.hypot(clamp(at.x, x, x + w) - at.x, y - at.y);
      if (d < R) {
        const dx = (x + w / 2 - at.x) * .55, dy = y - at.y || .1, e = Math.hypot(dx, dy) || 1, near = 1 - d / R, f = near * near * (1.1 + speed * .1) * (.6 + p.r * .8) * awake * n;
        p.ux += dx / e * f + at.vx * .045 * near * awake * n; p.uy += dy / e * f + at.vy * .045 * near * awake * n;
      }
    }
    if (splash) {
      const dx = x + w / 2 - splash.x, dy = y - splash.y, e = Math.hypot(dx, dy) || 1, near = 1 - e / (S * .62);
      if (near > 0) { p.ux += dx / e * near * (12 + p.r * 11); p.uy += dy / e * near * (12 + p.r * 11); }
    }
    p.uy -= sloshed * .022 * (.3 + p.r) * n * (1 - .8 * clamp(Q));
    p.ux = (p.ux - p.sx * .016 * n) * drag; p.uy = (p.uy - p.sy * .016 * n) * drag; p.sx += p.ux * n; p.sy += p.uy * n;
  }
  splash = null;
}

const chalk = tint(CHALK), orange = tint(ORANGE), ink = tint(INK), slate = tint('#25221E'), white = tint('#FFFFFF'), one = { x: 1, y: 1, w: 2, h: 2 }, whole = { x: 0, y: 0, w: N, h: N };
const soft = (v) => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
/** When a thought sets off, within its list's turn (0–1), and how long it is on its way. */
const setsOff = (th) => (th.n === 2 ? .12 + th.i * .36 : .06 + th.i * .23), WAY = .5;
/** The head and what comes out of it. Q is how far the sorting is, in lists: in
 * 0–1 the urgent ones light up and fly to their list, in 1–2 the tasks, … What
 * has its turn is orange, everything else steps back. One thought after the other:
 * it grows, all its copies run together into it, then it flies to its line. */
function drawBrain(t, dt) {
  const w = stageW, h = stageH; brainP.size(w, h);
  if (Q >= 4.1) { if (!blank) { blank = true; brainP.clear(); } THOUGHTS.forEach((th) => land(th, true)); count(4); return; }     // the real lists have taken over
  blank = false; brainP.clear();
  const from = brainBox0, z = easeIO(clamp(Q / .3)), S = mix(from.S, sortBox.S, z), ox = mix(from.ox, sortBox.ox, z), oy = mix(from.oy, sortBox.oy, z), all = S / from.S, d = brainP.d;
  const noise = STILL ? 0 : mix(2.6, 1.2, clamp(Q)) * awake, over = [];
  // What is being told lights up in there, the rest steps back for it.
  glow.forEach((v, i) => { glow[i] = mix(v, telling === i ? 1 : 0, 1 - Math.pow(.89, dt)); }); const hush = Math.max(...glow), dim = mix(1, .3, Math.max(clamp(Q / .14), hush * .75));
  if (!STILL) stir(t, Q < .3 ? dt : dt * .5, stuck(head, stageH), S, ox, oy, from.narrow);
  const word = (it, x, y, c, a) => brainP.put(it, it.w / d * all, 0, 0, it.h / d * all, x - PAD / d * all, y - it.h / d * all / 2, c, a);
  for (const p of large) {
    const th = p.th, q = Q - th.l, off = setsOff(th), k = STILL ? +(q > 0) : clamp((q - off) / WAY); if (p.main) land(th, k >= 1); if (k >= 1) continue;
    const lit = Math.max(clamp(q / .12), glow[th.l]), hot = th.c === 'd'; let x = ox + p.x * S, y = oy + p.y * S;
    const [fx, fy] = floating(p, t, noise); x += fx + p.sx; y += fy + p.sy;
    let a = p.a && mix(p.a * (hot ? mix(1, .45, hush) : dim), 1, lit);
    if (p.main) {
      const up = soft((q - off + .16) / .18); th.x = x + p.w * S / 2; th.y = y;
      if (up) {
        const f0 = p.fs * S, f1 = mix(f0, Math.max(f0, from.narrow ? 15 : 23), up), goal = targets.get(th.t), e = soft(k), bow = Math.sin(Math.PI * e);
        const x0 = th.x - (LEAD + p.own.w) * f1 / 2, gy = goal.y + (th.l > 1 ? lowShift : 0), left = goal.x < x0 ? -1 : 1, big = 1 + .14 * bow;
        // In a bow, turning a little, softly off and softly down.
        over.push([p.own, mix(x0, goal.x, e), mix(y, gy, e) - bow * Math.min(90, Math.abs(goal.x - x0) * .22) * (p.r < .5 ? 1 : .45), { is: mix(ICON * f1, goal.is, e) * big, fs: mix(f1, goal.fs, e) * big, gap: mix(LEAD * f1, goal.gap, e) * big, dy: goal.dy * e, rot: bow * .05 * left, a: Math.max(up, a * lit) }, up * (1 - soft((k - .62) / .3))]);
        a *= 1 - up;
      }
    } else {
      // The same thought a second and third time runs into the one that will fly.
      const e = soft((q - off + .14) / .34); if (e >= 1) continue; x = mix(x, (th.x ?? x) - p.w * S / 2, e * .55); y = mix(y, th.y ?? y, e * .55); a *= 1 - e;
    }
    if (a < .01) continue;
    if (hot || !lit) word(p.pic, x, y, hot ? orange : chalk, a); else { word(p.pic, x, y, chalk, a * (1 - lit)); word(p.pic, x, y, orange, a * lit); }
    // Stirred ones light up and may fly out of the head, but not over the words beside it.
    const far = Math.hypot(p.sx, p.sy), past = Math.max(0, ox - x, x + p.w * S - ox - S), out = clamp((far - 5) / 24) * clamp(1.4 - past / 40) * (1 - clamp(Q / .14));
    if (out) over.push([p.pic, x, y, null, lit || hot ? orange : chalk, out]);
  }
  count(Math.floor(Q));
  brainP.draw(0);
  // Seen through the brain: ink lies on everything around its lines.
  const cover = (it, x, y, W, H) => { if (W > 0 && H > 0) brainP.put(it, W, 0, 0, H, x, y, ink, 1); };
  cover(whole, ox, oy, S, S); cover(one, 0, 0, w, oy); cover(one, 0, oy + S, w, h - oy - S); cover(one, 0, oy, ox, S); cover(one, ox + S, oy, w - ox - S, S);
  brainP.draw(1);
  for (const [it, x, y, how, c, a] of over) if (how) { putCard(brainP, it, x, y, how, slate, c); putThought(brainP, it, x, y, how, orange); } else word(it, x, y, c, a);
  brainP.draw(0);
}
const glow = [0, 0, 0, 0]; let brainBox0 = sortBox, counted = '', telling = -1;
/** It has arrived: from here on its line in the list shows it. */
function land(th, there) { if (!!th.there === there) return; th.there = there; targets.get(th.t).li.classList.toggle('on', there); }
/** What the lists say: list [at] has its turn. */
function count(at) {
  const key = `${at} ${THOUGHTS.map((th) => +!!th.there).join('')} ${Q > .04}`; if (key === counted) return; counted = key;
  LISTS.forEach(([c], i) => {
    const el = $(`.calm .${c}`); $('h3 b', el).textContent = THOUGHTS.filter((th) => th.l === i && th.there).length;
    el.classList.toggle('now', i === at && Q > .04); el.classList.toggle('was', i < at);
  });
  leftB.textContent = THOUGHTS.filter((th) => !th.there).length;
}

// ---- the hand: a mouse, or a finger while it is down ----
let hand = null, handWarm = 0;
addEventListener('pointermove', (e) => {
  // After scrolling the browser reports the resting mouse once more.
  if (hand && e.clientX === hand.x && e.clientY === hand.y) return;
  hand = { x: e.clientX, y: e.clientY, vx: hand ? clamp(e.clientX - hand.x, -40, 40) : 0, vy: hand ? clamp(e.clientY - hand.y, -40, 40) : 0, way: hand ? hand.way + Math.min(90, Math.hypot(e.clientX - hand.x, e.clientY - hand.y)) : 0, at: performance.now() };
}, { passive: true });
document.addEventListener('pointerleave', () => { hand = null; });

// ---- what kind of day it is, line by line ----
const specs = $$('[data-s]').map((el) => [el, +el.dataset.s]); let toldNow = -1;
/** The first [told] lines are there. */
function tell(told) { if (told === toldNow) return; toldNow = told; specs.forEach(([el, n]) => { el.classList.toggle('on', n < told); el.classList.toggle('last', n === told - 1); }); }

// ---- one loop for everything that moves ----
const wheel = $$('.wheel li'), leftB = $('#left'), specBox = $('#spec'), wheelBox = $('.wheel'), calmH = $('.calm h2');
const split = $('.split'), la = $('.split .a'), lb = $('.split .b');
let start = 0, lastSort = '', lastY = scrollY, scrolledAt = 0, chaosFrom = 0;
/** What the scrolling through the head is for: so much of it for the chaos, so much
 * for each list that is sorted. */
const sorting = (run) => (swiping() ? [run * .08, run * .21] : [run * .21, run * .09]);
/** The sorting takes its time, however fast you scroll. So the page waits for it: the
 * head stands still while there is scrolling left for it, so putting the page back
 * to where the last list began cannot be seen. Once all is sorted and was there for
 * a moment, it goes on; coming from below nothing waits. */
let calmAt = 0;
function waitForIt(ms, vh) {
  if (STILL || swiping()) return;
  const run = placeOf(head).h - stageH, [stay, each] = sorting(run), from = Math.ceil(headTop + stay + each * 4.2), to = Math.floor(headTop + run - vh * .25);
  if (Y > headTop + run) { Q = 4.2; calmAt = calmAt || 1; }
  if (Q < 4) calmAt = 0; else calmAt = calmAt || ms;
  if (Y <= from || Y >= to) return;
  Y = calmAt && ms - calmAt > 1100 && lastY <= from ? to : from; scrollTo({ top: Y, behavior: 'instant' }); lastY = Y;
}
function frame(ms) {
  if (!start) start = ms;
  glide(Math.min(.05, (ms - last) / 1000)); lowEnd(innerHeight); waitForIt(ms, innerHeight); const t = ms / 1000, y = Y, vh = innerHeight, dt60 = Math.min(3, (ms - last) / 16.7 || 1);
  if (y !== lastY) scrolledAt = ms;
  // Whether a hand counts for the phones: it has to move itself, a page that
  // scrolls below it is no hand.
  handWarm = hand && hand.at > scrolledAt + 60 ? 1 : 0; let through = true; sloshed = clamp(y - lastY, -70, 70); lastY = y;
  if (y < headTop + 4) through = dive(y, vh, t, dt60);
  else if (!STILL) { phone.style.visibility = 'hidden'; brain.style.opacity = 1; }
  // The first phone's film runs while there is something to see of it.
  if (!STILL && heroFilm.paused === (y < headTop - vh * .5) && !heroFilm.dataset.held) { if (heroFilm.paused) heroFilm.play().catch(() => { heroFilm.dataset.held = 1; }); else heroFilm.pause(); }
  if (y < vh * 1.7) {
    if (!STILL) {
      // On a phone the headline makes way as soon as the phone sets off.
      const s = pageW <= 860 ? clamp((y - diveFrom(vh)) / (vh * .3)) : clamp((Math.min(.72, placeOf(split).top / vh) - topOf(split) / vh) / .55);
      la.style.transform = `translateX(${-easeIO(s) * 105}vw)`; lb.style.transform = `translateX(${easeIO(s) * 105}vw)`;
    }
    stormC.style.opacity = stormOn; if (stormOn && topOf(stormC) + placeOf(stormC).h > -40) drawStorm(t, dt60);
  }
  const hTop = headTop - y, hH = placeOf(head).h;
  if (hTop < vh && hTop + hH > 0) {
    // First the chaos is alone, to play with, and scrolling tells what kind of
    // day it is, line by line. Then it is sorted, one list after the other, as
    // far as you scroll; never faster than one can watch.
    const [stay, each] = sorting(hH - stageH), dt = Math.min(.05, (ms - last) / 1000);
    const to = STILL ? (-hTop > vh * .3 ? 4.2 : 0) : clamp((-hTop - stay) / each, 0, 4.2), goal = to > 3.9 ? 4.2 : to;
    Q = STILL || swiping() ? goal : Q + clamp((goal - Q) * (1 - Math.pow(.86, dt60)), -dt * 2, dt * .55);
    if (Math.abs(goal - Q) < .002) Q = goal;
    const there = STILL ? hTop < vh * .45 : through;
    awake = there ? Math.min(1, awake + dt * 2.2) : 0; sink(vh, dt60);
    if (there) drawBrain(t, dt60); else if (Q || toldNow > 0) { Q = 0; THOUGHTS.forEach((th) => land(th, false)); count(0); }      // back on the phone's screen: nothing is sorted
    const chaos = there ? 1 - clamp((Q - .02) / .08) : 0;
    // On a phone the lines come by themselves, and then so does the sorting, once.
    chaosFrom = there ? chaosFrom || ms : 0; const own = ms - chaosFrom - 250;
    const told = !there ? 0 : STILL ? 6 : pageW <= 860 ? Math.min(6, Math.floor(own / 1000) + 1) : -hTop < stay * .01 ? 0 : Math.max(toldNow, Math.floor((-hTop / stay - .01) / .145));
    tell(told); telling = pageW <= 860 && !STILL && Q < .02 ? { 3: 0, 4: 3, 5: 2 }[told] ?? -1 : -1;
    if (Q > 3) sorted = true;
    if (swiping() && there && !sorted && !finger && !going && own > 6600 && scenes[sceneAt(Y)]?.name === 'chaos') { sorted = true; play(sceneAt(Y) + 1); }
    const st = Q < .04 ? 0 : Q < 4.05 ? 1 : 2; specBox.style.opacity = chaos; wheelBox.style.opacity = there ? 1 : 0;
    const key = `${st} ${Q >= 4}`;
    if (key !== lastSort) { lastSort = key; wheel.forEach((w, i) => w.classList.toggle('on', i === st)); stage.classList.toggle('sorting', st === 1); calm.classList.toggle('on', st > 0); calm.classList.toggle('set', st === 2); }
  }
  drawCan(vh, t, dt60); drawMore(t, ms, vh, dt60);
  if (hand) { const slower = Math.pow(.8, dt60); hand.vx *= slower; hand.vy *= slower; }
  last = ms;
  requestAnimationFrame(frame);
}
brain.addEventListener('click', (e) => { const b = brain.getBoundingClientRect(); splash = { x: e.clientX - b.left, y: e.clientY - b.top }; });
addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') hand = null; });
addEventListener('pointercancel', () => { hand = null; });

// ---- everything it can do: the list on the left, the real app on the right ----
// The films are recorded from the app itself (tool/record_website.mjs), SLOW times
// as long as in the app. The last of each: where something happens (the app's
// second, y of 852), for the phone's camera.
const SLOW = 1.6;
const CAN = [
  ['tasks', 'Aufgaben', 'Nach rechts wischen heißt erledigt, nach links heißt morgen. Wichtiges ziehst du nach oben.', 'Wischen und ziehen', [[0, 0], [.5, 440]]],
  ['shopping', 'Einkaufsliste', 'Sag alles durcheinander. Brot kommt auf die Einkaufsliste, „Mama anrufen“ zu den Aufgaben.', 'Einsprechen', [[0, 0], [1.1, 640], [8, 0]]],
  ['calendar', 'Kalender', 'Halt das Plus gedrückt und sag „Freitag um 10 Augenarzt“. Schon steht der Termin drin, und die App sagt dir vorher Bescheid.', 'Einsprechen', [[0, 0], [1.2, 640], [5.1, 520], [7.5, 440]]],
  ['lock', 'Erinnerungen', 'Jede sieht ein bisschen anders aus, damit du sie nicht irgendwann übersiehst. Wie oft sie kommen, entscheidest du.', 'Kommt von selbst', [[0, 250]]],
  ['meds', 'Meds', 'Eine Erinnerung für alles, was du gleichzeitig nimmst. Einmal wischen, alles abgehakt.', 'Wischen', [[0, 300]]],
  ['water', 'Trinken', 'Tipp auf ein Glas und es tropft in deine Leiste. Die App meldet sich nur, wenn du zu wenig getrunken hast.', 'Antippen', [[0, 0], [1, 640], [4.8, 300]]],
  ['focus', 'Fokus', 'Nur eine Aufgabe und ein Timer. Los geht’s mit der leichtesten, dann kommst du besser rein.', 'Antippen', [[0, 0], [.7, 350], [4.6, 550], [7, 400]]],
  ['tidy', 'Aufräumen', 'Zu viel liegen geblieben? Die App geht es mit dir durch, eine Karte nach der anderen.', 'Antippen', [[0, 0], [2, 600], [3.2, 490]]],
  ['buddy', 'Buddy', 'Ihr feuert euch an und gebt euch gegenseitig Aufgaben. Deine Meds sieht dein Buddy nie.', 'Anfeuern', [[0, 300], [3.2, 470], [5.6, 300]]],
  ['rituals', 'Morgens und abends', 'Morgens bekommst du einen kurzen Plan. Abends sprichst du aus, was noch im Kopf ist, und dann ist Feierabend.', 'Kommt von selbst', [[0, 270]]],
];
const can = $('.can'), canList = $('#canList'), canScreen = $('#canScreen');
canList.innerHTML = CAN.map(([, name, text], i) => `<li><button aria-expanded="false" aria-controls="can${i}">${name}</button><div class="more" id="can${i}"><p>${text}</p></div><i class="time"><b></b></i></li>`).join('');
$('#canDots').innerHTML = CAN.map(() => '<i></i>').join('');
const film = (name, ext) => (window.FILMS && window.FILMS[`${name}.${ext}`]) || `assets/app/${name}.${ext}?v=9cc6f0bc`;
heroFilm.poster = film(STILL ? 'hero-full' : 'hero', 'jpg'); if (!STILL) heroFilm.src = film('hero', 'mp4');
canScreen.insertAdjacentHTML('beforeend', CAN.map(([k, name]) => `<video muted playsinline loop preload="none" aria-label="So sieht das in der App aus: ${name}" data-k="${k}"></video>`).join(''));
const films = $$('video', canScreen), canItems = $$('li', canList), canDots = $$('i', $('#canDots')), canTimes = $$('.time b', canList);
let canAt = -1;
const load = (i) => { const v = films[i]; if (!v || v.dataset.there) return; v.dataset.there = 1; v.poster = film(v.dataset.k, 'jpg'); v.src = film(v.dataset.k, 'mp4'); };
function showCan(i) {
  if (i === canAt) return; const was = films[canAt]; canAt = i;
  load(i); load(i + 1);
  canItems.forEach((li, n) => { li.classList.toggle('on', n === i); $('button', li).setAttribute('aria-expanded', n === i); });
  canDots.forEach((d, n) => d.classList.toggle('on', n <= i)); canHold.classList.toggle('first', i === 0); canHold.classList.toggle('reel', swiping());
  $('#canN').textContent = `${i + 1} von ${CAN.length}`; $('#canGesture').textContent = CAN[i][3];
  canScreen.classList.toggle('night', CAN[i][0] === 'lock' || CAN[i][0] === 'rituals');
  if (swiping()) return;                     // there they slide (swipe.js)
  if (was) setTimeout(() => { if (was !== films[canAt]) was.pause(); }, 450);
  films.forEach((v, n) => v.classList.toggle('on', n === i));
  const v = films[i]; try { v.currentTime = 0; } catch {}
  if (!STILL) v.play().catch(() => {});
}
canItems.forEach((li, i) => $('button', li).addEventListener('click', () => {
  // Its place in the scrolling, so the wheel goes on from there.
  const run = can.offsetHeight - holdH;
  scrollTo({ top: can.getBoundingClientRect().top + scrollY + ((i + .5) / CAN.length) * run, behavior: 'instant' }); showCan(i);
}));
canScreen.addEventListener('click', () => { const v = films[canAt]; if (v) (v.paused ? v.play() : v.pause()); });
const canPhone = canScreen.closest('.phone'), canHold = $('.hold'), canTxt = $('.txt', canHold);
let holdH = 0, canFree = 0, camY = 0;
/** Between header and words a phone's window shows only part of the big phone: how
 * far it is moved up to have [center] (of 852) in the middle of [free] pixels. */
const camera = (h, free, center) => (h <= free ? (h - free) / 2 : clamp(center / 852 * h - free / 2, 0, h - free + 12));
function drawCan(vh, t, dt) {
  const p = placeOf(can), top = p.top - Y, bottom = top + p.h;
  if (top > vh * 1.5 || bottom < -vh * .5) { if (canAt >= 0 && !films[canAt].paused) films[canAt].pause(); reels.forEach((n) => films[n].pause()); return; }
  // It comes in with its back to you and turns round.
  const come = STILL ? 1 : easeIO(clamp((vh * .92 - top) / (vh * .92)));
  if (top < vh * 1.05 && bottom > -40) {
    const small = pageW <= 860, at = stuck(can, holdH);
    if (small) {
      const v = films[Math.max(0, canAt)], keys = CAN[Math.max(0, canAt)][4]; let center = keys[0][1]; for (const [s, y] of keys) if (v.currentTime >= s * SLOW) center = y;
      // Under the first one the headline still needs its room.
      const to = camera(PHONES.get(canPhone).h, vh - canFree - (canAt < 1 ? 46 : 0), center) - (canAt < 1 ? 46 : 0);
      camY = STILL || top > 0 ? to : mix(camY, to, 1 - Math.pow(.955, dt));
    } else camY = 0;
    pose(canPhone, t, dt, { top: at - camY, move: small ? `translateY(${-camY.toFixed(1)}px)` : '', rx: 9 * (1 - come), turn: -178 * (1 - come), hold: come });
  }
  if (top > vh * .8) return load(0);
  const s = along(clamp(-top / (p.h - holdH)), CAN.length); showCan(stepOf(s, CAN.length)); if (swiping()) reel(s);
  const v = films[canAt];
  if (v.paused && !STILL && top < vh * .6 && bottom > vh * .4 && !v.dataset.held) v.play().catch(() => { v.dataset.held = 1; });
  if (v.duration) canTimes[canAt].style.transform = `scaleX(${v.currentTime / v.duration})`;
}

// ---- go ----
const there = new Promise((ok) => document.addEventListener('DOMContentLoaded', ok));
Promise.all([there, ...[400, 600, 800].map((w) => document.fonts.load(`${w} 20px "Atkinson Hyperlegible Next"`))]).finally(() => {
  large = fillBrain(innerWidth <= 860 ? 27 : 32);
  // One of each becomes its line, the rest runs into it.
  // A list's thoughts start apart from each other, the first ones nearest to it, so
  // none flies through the next.
  const seen = new Set(), apart = (p) => { const u = (p.th.i + .5) / p.th.n; return p.fs * 9 - Math.abs(p.y - mix(.16, .84, innerWidth <= 860 && p.th.l > 1 ? 1 - u : u)); };
  [...large].sort((a, b) => apart(b) - apart(a)).forEach((p) => { if (p.part === 1 && !seen.has(p.th.t)) { seen.add(p.th.t); p.main = true; } });
  // Any thought that found no room starts from the middle of the head.
  THOUGHTS.forEach((th) => { if (!seen.has(th.t)) large.push({ th, fs: .02, x: .45, y: .5, w: .1, part: 1, a: 0, p: 0, q: 0, s: 1, r: .5, main: true }); });
  // (First in the row: the others look where it is.)
  large.sort((a, b) => !!b.main - !!a.main).forEach((p) => { p.sx = p.sy = p.ux = p.uy = 0; if (p.main) p.w8 = 600; });
  measure(); measureMore(); requestAnimationFrame(frame);
  // A line more somewhere, and everything below it is elsewhere.
  new ResizeObserver(() => (stage.offsetHeight !== stageH || stage.offsetWidth !== stageW ? measure() : readPlaces())).observe($('main'));
});
// On a phone the browser's bar comes and goes while scrolling: nothing gets another size then.
let rs = 0, wide = innerWidth, high = innerHeight;
addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => {
  if (innerWidth === wide && Math.abs(innerHeight - high) < 160 && matchMedia('(hover:none)').matches && stage.offsetHeight === stageH) return readPlaces();
  wide = innerWidth; high = innerHeight; measure(); measureMore();
}, 150); });
