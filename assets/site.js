'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FACE = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
const INK = '#0B0B0C', CHALK = '#F2EFEA', ORANGE = '#FF9F0A';

// Same order every visit, so the head always looks the same.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ---- 27 thoughts, each filed the way the app's own rules file it. Where there
// is no room for all, the rest goes into the list's last line ("und 5 weitere"). ----
const LISTS = [
  ['d', 'Dringend', 3, [['Steuer abgeben', 'heute'], ['Rezept abholen', 'heute'], ['Abo kündigen', 'heute']]],
  ['a', 'Aufgaben', 9, [['Mama anrufen', 'morgen'], ['Wäsche waschen', 'abends'], ['Tom antworten', 'heute'], ['Retoure wegbringen', 'Fr'], ['Blumen gießen', 'Sa'], ['Auto waschen', 'Sa'], ['Müll rausbringen', 'morgen'], ['Keller ausmisten', ''], ['Pass verlängern', '']]],
  ['e', 'Einkauf', 8, [['Hafermilch', ''], ['Klopapier', ''], ['Batterien', ''], ['Spülmittel', ''], ['Käse', ''], ['Katzenfutter', ''], ['Kaffee', ''], ['Pizza', '']]],
  ['k', 'Termine', 7, [['Zahnarzt', 'Fr, 10:00'], ['Elternabend', 'Do, 19:00'], ['Friseur', 'Sa, 11:00'], ['Padel mit Tom', 'Mo, 10:00'], ['Konzert', 'Sa, 20:00'], ['Kino mit Lisa', 'Mi, 20:00'], ['Omas Geburtstag', 'So']]],
];
// What the app does with each of them.
const DOES = { d: 'Meldet sich öfter.', a: 'Jede an ihrem Tag.', e: 'Landet von selbst hier.', k: 'Sagst du im Kalender.' };
const THOUGHTS = [];
LISTS.forEach(([c, , shownOf, items]) => items.forEach(([t], i) => THOUGHTS.push({ t, c, more: i >= shownOf })));

/** Writes the four lists, [less] lines shorter each: a small phone shows fewer. */
function writeLists(less = 0) {
  $('#lists').innerHTML = LISTS.map(([c, name, most, items]) => {
    let n = c === 'd' ? most : Math.max(2, most - less); if (items.length - n === 1) n++;     // one more takes no more room
    items.forEach(([t], k) => { THOUGHTS.find((x) => x.t === t).more = k >= n; });
    return `<section class="${c}"><h3>${name}</h3><p>${DOES[c]}</p><ul>${items.slice(0, n).map(([t, w]) => `<li><span>${t}</span>${w ? `<small>${w}</small>` : ''}</li>`).join('')}${items.length > n ? `<li class="more"><span>und ${items.length - n} weitere</span></li>` : ''}</ul></section>`;
  }).join('');
}
writeLists();
{
  const order = THOUGHTS.map((x) => x.t).sort(() => rnd() - .5).join('  ·  ') + '  ·  ';
  $('#tape').textContent = order + order;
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
      const w8 = hot ? 800 : [600, 600, 800][(rnd() * 3) | 0], w = widthOf(th.t, w8) * fs;
      const part = [0, .25, .5, .75, 1].filter((k) => inside(x + w * k, mid)).length / 5;
      if (part) placed.push({ th, w8, fs, x, y: mid, w, part, a: hot ? 1 : [.72, .88, 1][(rnd() * 3) | 0], p: rnd() * 6.28, q: rnd() * 6.28, s: .5 + rnd() * 1.1, r: rnd() });
      x += w + fs * .34;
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
/** The top of [el] in the window; of something that sticks: while it stays in [around]. */
const topOf = (el) => placeOf(el).top - scrollY;
const stuck = (around, h) => { const p = placeOf(around); return p.top - scrollY + clamp(scrollY - p.top, 0, Math.max(0, p.h - h)); };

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

/** Turns a phone: its own pose, and towards the hand; [move] comes before the
 * turn, [top] is where what it stands in begins in the window. */
function pose(el, t, dt, { rx = 0, ry = 0, rz = 0, hold = 1, move = '', scale = 1, turn = 0, top = 0 }) {
  const p = PHONES.get(el); let wx = 0, wy = 0;
  if (!STILL) {
    wx = Math.sin(t * .7) * 1.3; wy = Math.sin(t * .53 + 1) * 2.2;
    if (hand && hand.y < innerHeight) {
      const dx = (hand.x - p.x) / (p.w / 2), dy = (hand.y - top - p.y) / (p.h / 2);
      // All of it with the hand on the phone, less the further away it is.
      // One that rests for a while lets go: the phone turns back.
      const near = handWarm / Math.max(1, Math.hypot(dx * .8, dy * .8)) ** .7;
      wy += clamp(dx, -1.2, 1.2) * 17 * near; wx -= clamp(dy, -1.2, 1.2) * 11 * near;
    }
    const n = Math.min(3, dt);
    p.vx = (p.vx + (wx - p.rx) * .022 * n) * Math.pow(.84, n); p.vy = (p.vy + (wy - p.ry) * .022 * n) * Math.pow(.84, n);
    p.rx += p.vx * n; p.ry += p.vy * n;
  }
  const X = rx + p.rx * hold, Y = ry + p.ry * hold;
  el.style.transform = `${move} perspective(1500px) scale(${scale.toFixed(4)}) rotateX(${X.toFixed(2)}deg) rotateY(${(Y + turn).toFixed(2)}deg) rotateZ(${rz}deg) translateZ(${(p.w * .057 * hold).toFixed(1)}px)`;
  // The light on the glass is painted anew each time: only when it can be seen to move.
  const sheen = 50 + Y * 1.7 - X * 1.2; if (Math.abs(sheen - p.sheen) > .6) { p.sheen = sheen; p.glass.style.setProperty('--sheen', `${sheen.toFixed(1)}%`); }
}

// ---- state ----
const hero = $('.hero'), phone = $('.hero-phone'), head = $('.head'), stage = $('.stage'), calm = $('.calm');
const mini = $('#mini'), brain = $('#brain'), numC = $('#num');
let large = [], targets = new Map(), awake = 0, P = 0, last = 0, home = { x: 0, y: 0 }, headTop = 0, stageW = 0, stageH = 0, pageW = 0, seenH = 0, lowFor = -1;
const brainP = new Painter(brain, { back: INK }), numP = new Painter(numC), PAD = 4;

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
  holdH = canHold.offsetHeight; canFree = canPhone.offsetTop + canTxt.offsetHeight - 16; placesMore();
}
function measure() {
  stageH = stage.offsetHeight; seenH = Math.min(stageH, innerHeight); lowFor = -1; lowEnd(innerHeight);
  // As many lines as fit above the legend.
  const lists = $('#lists');
  for (let less = 0; less < 7; less++) { writeLists(less); if (lists.getBoundingClientRect().bottom - stage.getBoundingClientRect().top <= seenH - (innerWidth > 860 ? 20 : innerHeight > 600 ? 104 : 56)) break; }
  // Where each thought ends up: its line in the real list below the canvas.
  const s = stage.getBoundingClientRect(); targets = new Map();
  const spot = (li) => {
    const b = $('span', li).getBoundingClientRect();
    return { x: b.left - s.left, y: b.top - s.top + b.height / 2, fs: parseFloat(getComputedStyle(li).fontSize) };
  };
  LISTS.forEach(([c, , , items]) => {
    const lines = $$(`#lists .${c} li`), last = lines[lines.length - 1];
    items.forEach(([t], i) => targets.set(t, THOUGHTS.find((x) => x.t === t).more ? { ...spot(last), away: true } : spot(lines[i])));
  });
  readPlaces(); drawWords();
}

/** Where the big brain sits on its stage. */
function brainBox(w, h) {
  const narrow = w < 860, S = narrow ? Math.min(w * .99, h * .633, (h - 325) * 1.055) : Math.min(w * .59, h * .907);
  return { S, narrow, ox: narrow ? (w - S) / 2 : Math.max((w - S) / 2, Math.min(300, w - S - 30)), oy: narrow ? Math.max(h * .57 - S / 2, 216) : (h - S) / 2 + 34 };
}
const floating = (p, t, noise) => (STILL ? [0, 0] : [Math.sin(t * p.s * 1.9 + p.p) * noise * (1 + p.r), Math.cos(t * p.s * 2.2 + p.q) * noise]);

/** Every thought, drawn once in the size it has in the brain, and once more in
 * the size of its line in the list. */
function drawWords() {
  const { S } = brainBox(stageW, seenH), d = brainP.sharp(stageW, stageH), items = [];
  const word = (p, fs, w8) => { const it = { w: widthOf(p.th.t, w8) * fs * d + PAD * 2, h: fs * d * 1.4, draw: (g) => { g.font = `${w8} ${fs * d}px ${FACE}`; g.fillText(p.th.t, PAD, fs * d * .7); } }; items.push(it); return it; };
  for (const p of large) { p.pic = word(p, p.fs * S, p.w8); const goal = p.main && targets.get(p.th.t); p.end = goal ? word(p, goal.fs, 600) : null; }
  brainP.sheet(0, sheet(items)); brainP.sheet(1, brainCover); blank = false;
  // The brain as a picture, for the flight through the glass.
  const px = Math.min(1500, Math.ceil(S * d)); headPic.width = headPic.height = px;
  const g = headPic.getContext('2d'); g.textBaseline = 'middle';
  for (const p of large) { g.globalAlpha = p.a; g.fillStyle = p.th.c === 'd' ? ORANGE : CHALK; g.font = `${p.w8} ${p.fs * px}px ${FACE}`; g.fillText(p.th.t, p.x * px, p.y * px); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(brainMask, 0, 0, px, px); miniAt = 0;
}
const headPic = document.createElement('canvas');
let miniAt = 0, blank = false;
/** The brain on the phone's screen: the whole picture, or half of it while it is small. */
function showMini(px) {
  const full = headPic.width, want = px < full * .45 ? full >> 1 : full; if (want === miniAt) return; miniAt = want;
  mini.width = mini.height = want; mini.getContext('2d').drawImage(headPic, 0, 0, want, want);
}

/** Scrolling flies through the phone's glass: the phone comes closer until its
 * edge has passed the window's, and the brain on it is the big one below. */
function dive(y, vh, t, dt) {
  const u = PHONES.get(phone).w / 300, W = pageW, H = Math.max(vh, stageH), M = 271 * u;
  const { S, ox, oy } = brainBox(stageW, seenH), bx = ox + S / 2, by = oy + S / 2;
  const from = Math.max(24, headTop - vh * .92), k = STILL ? 0 : clamp((y - from) / (headTop - from)), e = Math.pow(k, 1.55);
  const inside = !STILL && k >= 1;
  phone.style.visibility = inside ? 'hidden' : ''; brain.style.opacity = STILL || inside ? 1 : 0;
  if (inside) return true;
  // As close as it takes for the screen to be larger than the window.
  const far = 1.1 * Math.max(Math.max(bx, W - bx) / (140.5 * u), by / (209 * u), (H - by) / (400 * u), S / M);
  const s = Math.pow(far, e), a = Math.log(far) / Math.log(S / M);
  // The brain grows along at first, then stays: it is further away than the glass.
  const size = M * Math.pow(S / M, a > 1 ? 1 - Math.pow(1 - e, a) : e), way = easeIO(clamp(k * 1.08));
  const at = 95.5 * u, x0 = home.x, y0 = home.y - from - at;   // the brain's middle on the phone
  const tx = mix(x0, bx, way), ty = mix(y0, by, way), q = clamp(k / .72), still = 1 - easeOut(q);
  pose(phone, t, dt, {
    top: -y, rx: 5 * still, ry: 19 * still - Math.sin(Math.PI * q) * 15 * (1 - q), rz: 2 * still, hold: 1 - q, scale: s,
    move: k ? `translate(${(tx - home.x).toFixed(1)}px, ${(ty + at * s - (home.y - y)).toFixed(1)}px)` : '',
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
let splash = null, stirredBrain = 0, sloshed = 0;
function stir(t, dt, top, S, ox, oy, narrow) {
  let at = hand && { x: hand.x, y: hand.y - top, vx: hand.vx, vy: hand.vy };
  if (at && at.x > ox && at.x < ox + S && at.y > oy && at.y < oy + S) stirredBrain += Math.hypot(at.vx, at.vy);
  // Nobody has touched them yet: something passes through by itself.
  if (stirredBrain < 700 && (!at || Math.abs(at.vx) + Math.abs(at.vy) < .4)) {
    const n = (t % 4.6) / 1.7;
    if (n < 1) at = { x: ox + S * mix(-.1, 1.1, n), y: oy + S * (.5 + .3 * Math.sin(n * 5 + Math.floor(t / 4.6) * 2)), vx: S * .012, vy: 0 };
  }
  const n = Math.min(2, dt), R = narrow ? 92 : 170, speed = at ? Math.min(34, Math.hypot(at.vx, at.vy)) : 0, drag = Math.pow(.9, n);
  for (const p of large) {
    const x = ox + p.x * S + p.sx, y = oy + p.y * S + p.sy, w = p.w * S;
    if (at) {
      const d = Math.hypot(clamp(at.x, x, x + w) - at.x, y - at.y);
      if (d < R) {
        const dx = (x + w / 2 - at.x) * .55, dy = y - at.y || .1, e = Math.hypot(dx, dy) || 1, near = 1 - d / R, f = near * near * (1.5 + speed * .14) * (.6 + p.r * .8) * awake * n;
        p.ux += dx / e * f + at.vx * .045 * near * awake * n; p.uy += dy / e * f + at.vy * .045 * near * awake * n;
      }
    }
    if (splash) {
      const dx = x + w / 2 - splash.x, dy = y - splash.y, e = Math.hypot(dx, dy) || 1, near = 1 - e / (S * .62);
      if (near > 0) { p.ux += dx / e * near * (18 + p.r * 16); p.uy += dy / e * near * (18 + p.r * 16); }
    }
    p.uy -= sloshed * .035 * (.3 + p.r) * n;
    p.ux = (p.ux - p.sx * .016 * n) * drag; p.uy = (p.uy - p.sy * .016 * n) * drag; p.sx += p.ux * n; p.sy += p.uy * n;
  }
  splash = null;
}

const chalk = tint(CHALK), orange = tint(ORANGE), ink = tint(INK), one = { x: 1, y: 1, w: 2, h: 2 }, whole = { x: 0, y: 0, w: N, h: N };
function drawBrain(t, dt) {
  const w = stageW, h = stageH; brainP.size(w, h);
  if (P > .7) { if (!blank) { blank = true; brainP.clear(); } return; }     // the real lists have taken over
  blank = false; brainP.clear();
  const { S, ox, oy, narrow } = brainBox(w, seenH), d = brainP.d;
  const noise = STILL ? 0 : mix(2.6, .4, clamp(P / .3)) * awake, open = clamp((P - .035) / .07), out = [];
  if (!STILL) stir(t, P < .2 ? dt : dt * .5, stuck(head, stageH), S, ox, oy, narrow);
  const word = (it, k, x, y, c, a) => brainP.put(it, it.w / d * k, 0, 0, it.h / d * k, x - PAD / d * k, y - it.h / d * k / 2, c, a);
  for (const p of large) {
    let x = ox + p.x * S, y = oy + p.y * S, a = p.a, it = p.pic, zoom = 1;
    const [fx, fy] = floating(p, t, noise); x += fx + p.sx; y += fy + p.sy;
    const goal = p.main && targets.get(p.th.t);
    if (goal) {
      const k = easeIO(clamp((P - p.from) / .15)), fs = mix(p.fs * S, goal.fs, k);
      x = mix(x, goal.x, k); y = mix(y, goal.y, k) - Math.sin(k * Math.PI) * 46 * (p.r - .3); a = mix(a, 1, k) * (goal.away ? 1 - clamp((k - .72) / .28) : 1);
      if (k > .5) { it = p.end; zoom = fs / goal.fs; } else zoom = fs / (p.fs * S);
    } else {
      const k = p.part < .5 ? open : clamp((P - .06 - p.r * .2) / .1);
      if (k >= 1) continue;
      y += k * k * (40 + p.r * 120); a *= (1 - k) * (1 - .45 * open);
    }
    const c = p.th.c === 'd' && P < p.from + .1 ? orange : chalk; word(it, zoom, x, y, c, a);
    const far = Math.hypot(p.sx, p.sy); if (far > 5 && open < 1) out.push([it, zoom, x, y, c, clamp((far - 5) / 24) * (1 - open)]);
  }
  brainP.draw(0); if (open >= 1) return;
  // Seen through the brain at first: ink lies on everything around its lines.
  // Then it goes, and they fall out.
  const cover = (it, x, y, W, H) => { if (W > 0 && H > 0) brainP.put(it, W, 0, 0, H, x, y, ink, 1 - open); };
  cover(whole, ox, oy, S, S); cover(one, 0, 0, w, oy); cover(one, 0, oy + S, w, h - oy - S); cover(one, 0, oy, ox, S); cover(one, ox + S, oy, w - ox - S, S);
  brainP.draw(1);
  // Stirred ones light up, and may fly out of the head.
  for (const o of out) word(...o);
  brainP.draw(0);
}

// ---- the number made of specks: a hand sends them flying; wiped through
// (or tapped) they become a check mark before the thoughts come back ----
const EDGE = { l: 150, t: 60, b: 110 };      // room to fly into, around the box
const numBox = $('.num'), numSay = $('.num p'), numWords = numSay.innerHTML;
let specks = [], shown = 21, stirred = 0, loosened = 0, doneUntil = 0, hand = null, handWarm = 0;

/** Spots on a drawn shape, sorted so that neighbors stay neighbors. */
function spots(draw, n, seedAt = 11) {
  const w = numBox.offsetWidth, h = numBox.offsetHeight, out = []; if (!w) return out;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  const d = g.getImageData(0, 0, w, h).data, keep = seed; seed = seedAt;
  for (let i = 0; i < 90000 && out.length < n; i++) {
    const x = rnd() * w, y = rnd() * h;
    if (d[(((y | 0) * w + (x | 0)) * 4) + 3] > 120) out.push([x, y]);
  }
  seed = keep; return out.sort((a, b) => a[0] - b[0]);
}
const drawDigits = (text) => (g, w, h) => {
  g.font = `800 ${h * 1.12}px ${FACE}`; g.textBaseline = 'middle'; g.textAlign = 'right';
  g.fillText(text, w * .86, h * .54);
};
const drawCheck = (g, w, h) => {
  g.lineWidth = h * .17; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  g.moveTo(w * .86 - h * .98, h * .55); g.lineTo(w * .86 - h * .66, h * .84); g.lineTo(w * .86 - h * .1, h * .2); g.stroke();
};
const speck = { w: 16, h: 16, draw: (g) => g.fillRect(4, 4, 8, 8) };       // half its size, so its edge stays soft
function makeSpecks(text) {
  if (!numP.sheets[0]) numP.sheet(0, sheet([speck], 32));
  const n = STILL ? 3200 : numP.soft ? 1800 : 4600, digits = spots(drawDigits(text), n), check = spots(drawCheck, n, 23);
  if (!digits.length) return;
  specks = digits.map(([x, y], i) => {
    const old = specks[i], r = old ? old.r : rnd(), loose = Math.pow(rnd(), 9) * 130, c = check[i % check.length];
    const hx = x + EDGE.l - loose, hy = y + EDGE.t + (rnd() - .5) * loose * .7;
    return { hx, hy, cx: c[0] + EDGE.l, cy: c[1] + EDGE.t, x: old ? old.x : hx, y: old ? old.y : hy, vx: 0, vy: 0, r };
  });
}
function wipeAway(ms) { doneUntil = ms + 3200; stirred = 0; numSay.innerHTML = 'Und weg.<br>Gutes Gefühl, oder?'; numBox.classList.add('off'); }
function drawNum(t, ms) {
  const at = placeOf(numC), w = at.w, h = at.h; if (!w) return; numP.size(w, h); numP.clear();
  const now = ms < doneUntil, dt = Math.min(2, (ms - last) / 16.7 || 1);
  if (!now && doneUntil) { doneUntil = 0; numSay.innerHTML = numWords; numBox.classList.remove('off'); }
  let px = 0, py = 0, sx = 0, sy = 0, near = false;
  if (hand && !STILL) {
    px = hand.x - at.left; py = hand.y - topOf(numC); sx = hand.vx; sy = hand.vy;
    near = px > 90 && py > 0 && px < w + 60 && py < h + 60;
  }
  // A hand close by loosens the whole number: its thoughts start to drift.
  // Left alone they still drift a little, and now and then a breath goes through.
  loosened = clamp(loosened + (near && !now ? .06 : -.014) * dt);
  const speed = Math.min(26, Math.hypot(sx, sy)), drag = Math.pow(now ? .84 : .9, dt), L = Math.max(loosened, .3 + .08 * Math.sin(t * .6));
  const breath = (t % 6.5) / 3.2, wind = breath < 1 && !now && !STILL ? mix(EDGE.l - 90, w + 60, breath) : -1e4, blow = Math.sin(Math.PI * clamp(breath)) * .15 * dt;
  const color = now ? orange : chalk;
  for (const p of specks) {
    const gx = now ? p.cx : p.hx, gy = now ? p.cy : p.hy;
    if (!STILL) {
      const k = now ? .03 * (.6 + p.r * .8) : mix(.014, .0022, L) * (.5 + p.r);
      p.vx += (gx - p.x) * k * dt; p.vy += (gy - p.y) * k * dt;
      if (L && !now) {
        p.vx += Math.sin(p.y * .021 + t * 1.7 + p.r * 5) * L * .11 * dt; p.vy += Math.cos(p.x * .019 - t * 1.4 + p.r * 6) * L * .11 * dt;
      }
      const lee = 1 - Math.abs(p.x - wind) / 80;
      if (lee > 0) { p.vx += lee * blow * (.2 + p.r); p.vy -= lee * blow * (p.r * p.r * .8 + (p.r > .85 ? 1.6 : 0)); }
      if (near && !now) {
        const R = 46 + p.r * p.r * 130;    // no two at the same distance: no hole with an edge
        const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy) || 1;
        if (d < R) {                       // away from the hand, along with it, and a little around it
          const f = (1 - d / R) * (.7 + speed * .2) * (.4 + p.r) * dt;
          p.vx += (dx / d) * f + sx * .035 * (1 - d / R) - (dy / d) * f * .55; p.vy += (dy / d) * f + sy * .035 * (1 - d / R) + (dx / d) * f * .55;
        }
      }
      p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt;
    } else { p.x = gx; p.y = gy; }
    const v = Math.abs(p.vx) + Math.abs(p.vy), size = 1.5 + Math.min(1, v * .1);
    numP.put(speck, size * 2, 0, 0, size * 2, p.x + (STILL ? 0 : Math.sin(t * 1.4 + p.r * 40) * .7) - size * .5, p.y - size * .5, color, now ? .9 : Math.min(1, .45 + .5 * Math.abs(Math.sin(t * (.4 + p.r) + p.r * 9)) + v * .08));
  }
  numP.draw(0);
  // Really wiped through, not just passed by: how far the hand went across the
  // number, about twice its width (a slower computer needs no more than a fast one).
  if (hand) { stirred += near && !now ? hand.way : 0; hand.way = 0; }
  stirred *= Math.pow(.993, dt);
  if (stirred > w * 1.15) wipeAway(ms);
}
addEventListener('pointermove', (e) => {
  hand = { x: e.clientX, y: e.clientY, vx: hand ? clamp(e.clientX - hand.x, -40, 40) : 0, vy: hand ? clamp(e.clientY - hand.y, -40, 40) : 0, way: hand ? hand.way + Math.min(90, Math.hypot(e.clientX - hand.x, e.clientY - hand.y)) : 0, at: performance.now() };
}, { passive: true });
document.addEventListener('pointerleave', () => { hand = null; });
numBox.addEventListener('click', () => wipeAway(performance.now()));

// ---- numbers and letters that decode ----
const specs = $$('[data-s]').map((el) => ({ el, t: el.textContent, end: 0 }));
/** The first [told] lines are there; a new one spells itself out. */
function decode(now, told) {
  for (const [i, s] of specs.entries()) {
    const on = i < told; if (on !== !!s.end) { s.end = on ? now + 480 : 0; s.el.style.opacity = on ? 1 : 0; }
    if (!on) continue;
    const left = clamp((s.end - now) / 480);
    if (left > 0 && !STILL) s.el.textContent = [...s.t].map((c, n) => (c === ' ' || n / s.t.length < 1 - left ? c : 'aeimnorstu27'[(Math.random() * 12) | 0])).join('');
    else if (s.el.textContent !== s.t) s.el.textContent = s.t;
  }
}

// ---- one loop for everything that moves ----
const stirHint = $('#stir'), wheel = $$('.wheel li'), leftB = $('#left'), leftP = $('.left'), specBox = $('#spec'), wheelBox = $('.wheel');
const split = $('.split'), la = $('.split .a'), lb = $('.split .b');
let start = 0, lastSort = '', lastY = scrollY, leftN = 27;
function frame(ms) {
  if (!start) start = ms;
  const t = ms / 1000, y = scrollY, vh = innerHeight, dt60 = Math.min(3, (ms - last) / 16.7 || 1);
  lowEnd(vh); handWarm = hand ? 1 - clamp((ms - hand.at - 1100) / 900) : 0; let through = true; sloshed = clamp(y - lastY, -70, 70); lastY = y;
  if (y < headTop + 4) through = dive(y, vh, t, dt60);
  else if (!STILL) { phone.style.visibility = 'hidden'; brain.style.opacity = 1; }
  // The first phone's film runs while there is something to see of it.
  if (!STILL && heroFilm.paused === (y < headTop - vh * .5) && !heroFilm.dataset.held) { if (heroFilm.paused) heroFilm.play().catch(() => { heroFilm.dataset.held = 1; }); else heroFilm.pause(); }
  if (y < vh * 1.7) {
    if (!STILL) {
      const s = clamp((Math.min(innerWidth < 860 ? .5 : .72, placeOf(split).top / vh) - topOf(split) / vh) / .55);
      la.style.transform = `translateX(${-easeIO(s) * 105}vw)`; lb.style.transform = `translateX(${easeIO(s) * 105}vw)`;
    }
    const n = 21 + Math.min(6, Math.floor((ms - start) / 700));
    if (n !== shown) { shown = n; $('#count').textContent = n; makeSpecks(String(n)); }
    if (topOf(numC) + placeOf(numC).h > -40) drawNum(t, ms);
  }
  const hTop = headTop - y, hH = placeOf(head).h;
  if (hTop < vh && hTop + hH > 0) {
    // First the chaos is alone, to play with. Scrolling tells what kind of
    // day it is, line by line; a little more starts it, then it sorts by itself in two seconds; scrolling on makes it
    // faster, going back up brings the chaos back.
    const stay = STILL ? 0 : vh * .76;
    const raw = clamp((-hTop - stay) / (hH - stageH - stay)), dt = Math.min(.05, (ms - last) / 1000);
    if (STILL) P = raw > .04 ? 1 : 0;
    else if (raw > .03) P = Math.min(1, Math.max(P + dt * (P < .74 ? .33 : 1), raw * 1.15));
    else P = Math.max(raw, P - dt * 1.1);
    const there = STILL ? hTop < vh * .45 : through;
    awake = there ? Math.min(1, awake + dt * 2.2) : 0;
    if (there) drawBrain(t, dt60);
    stirHint.style.opacity = there && !STILL && stirredBrain < 700 ? 1 - clamp((P - .02) / .06) : 0;
    decode(ms, !there ? 0 : STILL ? specs.length : Math.floor((-hTop / vh - .01) / .1));
    const left = Math.round(27 * (1 - clamp((P - .12) / .46)));
    if (left !== leftN) leftB.textContent = leftN = left;
    const st = P < .12 ? 0 : P < .6 ? 1 : 2;
    wheel.forEach((w, i) => w.classList.toggle('on', i === st));
    specBox.style.opacity = there ? 1 - clamp((P - .08) / .08) : 0; wheelBox.style.opacity = there ? 1 : 0;
    leftP.style.opacity = clamp((P - .1) / .05) * (1 - clamp((P - .6) / .05));
    const key = [P > .16, P > .64, P > .58].join();
    if (key !== lastSort) { lastSort = key; calm.classList.toggle('sorting', P > .16); calm.classList.toggle('set', P > .64); calm.classList.toggle('on', P > .58); }
  }
  drawCan(vh, t, dt60); drawMore(t, ms, vh, dt60);
  if (hand) { const slower = Math.pow(.8, dt60); hand.vx *= slower; hand.vy *= slower; }
  last = ms;
  requestAnimationFrame(frame);
}
brain.addEventListener('click', (e) => { const b = brain.getBoundingClientRect(); splash = { x: e.clientX - b.left, y: e.clientY - b.top }; stirredBrain += 400; });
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
const film = (name, ext) => (window.FILMS && window.FILMS[`${name}.${ext}`]) || `assets/app/${name}.${ext}`;
heroFilm.poster = film('hero', 'jpg'); if (!STILL) heroFilm.src = film('hero', 'mp4');
canScreen.insertAdjacentHTML('beforeend', CAN.map(([k, name]) => `<video muted playsinline loop preload="none" aria-label="So sieht das in der App aus: ${name}" data-k="${k}"></video>`).join(''));
const films = $$('video', canScreen), canItems = $$('li', canList), canDots = $$('i', $('#canDots')), canTimes = $$('.time b', canList);
let canAt = -1;
const load = (i) => { const v = films[i]; if (!v || v.dataset.there) return; v.dataset.there = 1; v.poster = film(v.dataset.k, 'jpg'); v.src = film(v.dataset.k, 'mp4'); };
function showCan(i) {
  if (i === canAt) return; const was = films[canAt]; if (was) PHONES.get(canPhone).vy += (i > canAt ? -2.6 : 2.6) * (pageW <= 860 ? .45 : 1); canAt = i;
  load(i); load(i + 1);
  canItems.forEach((li, n) => { li.classList.toggle('on', n === i); $('button', li).setAttribute('aria-expanded', n === i); });
  canDots.forEach((d, n) => d.classList.toggle('on', n <= i)); canHold.classList.toggle('first', i === 0);
  $('#canN').textContent = `${i + 1} von ${CAN.length}`; $('#canGesture').textContent = CAN[i][3];
  canScreen.classList.toggle('night', CAN[i][0] === 'lock' || CAN[i][0] === 'rituals');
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
  const p = placeOf(can), top = p.top - scrollY, bottom = top + p.h;
  if (top > vh * 1.5 || bottom < -vh * .5) { if (canAt >= 0 && !films[canAt].paused) films[canAt].pause(); return; }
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
    pose(canPhone, t, dt, { top: at - camY, move: small ? `translateY(${-camY.toFixed(1)}px)` : '', rx: (small ? 1 : 3) + 9 * (1 - come), ry: small ? -5 : -13, rz: small ? 0 : -1, turn: -178 * (1 - come), hold: come });
  }
  if (top > vh * .8) return load(0);
  showCan(Math.min(CAN.length - 1, Math.floor(clamp(-top / (p.h - holdH)) * CAN.length)));
  const v = films[canAt];
  if (v.paused && !STILL && top < vh * .6 && bottom > vh * .4 && !v.dataset.held) v.play().catch(() => { v.dataset.held = 1; });
  if (v.duration) canTimes[canAt].style.transform = `scaleX(${v.currentTime / v.duration})`;
}

// ---- go ----
const there = new Promise((ok) => document.addEventListener('DOMContentLoaded', ok));
Promise.all([there, ...[400, 600, 800].map((w) => document.fonts.load(`${w} 20px "Atkinson Hyperlegible Next"`))]).finally(() => {
  large = fillBrain(innerWidth < 860 ? 32 : 38);
  // One of each thing the app can take becomes its line; the rest fades.
  const order = ['d', 'e', 'k', 'a']; const seen = new Set();
  [...large].sort((a, b) => b.fs - a.fs).forEach((p) => { if (p.part === 1 && !seen.has(p.th.t)) { seen.add(p.th.t); p.main = true; p.from = .12 + order.indexOf(p.th.c) * .085 + p.r * .06; } });
  // Any thought that found no room starts from the middle of the head.
  THOUGHTS.forEach((th) => { if (!seen.has(th.t)) large.push({ th, w8: 600, fs: .02, x: .45, y: .5, w: .1, part: 1, a: 0, p: 0, q: 0, s: 1, r: .5, main: true, from: .3 }); });
  large.forEach((p) => { p.sx = p.sy = p.ux = p.uy = 0; });
  measure(); makeSpecks('21'); measureMore(); requestAnimationFrame(frame);
  // A line more somewhere, and everything below it is elsewhere.
  new ResizeObserver(() => readPlaces()).observe($('main'));
});
// On a phone the browser's bar comes and goes while scrolling: nothing gets another size then.
let rs = 0, wide = innerWidth, high = innerHeight;
addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => {
  if (innerWidth === wide && Math.abs(innerHeight - high) < 160 && matchMedia('(hover:none)').matches) return readPlaces();
  wide = innerWidth; high = innerHeight; measure(); makeSpecks(String(shown)); measureMore();
}, 150); });
