'use strict';
// The lower half: set it up yourself, the community's ring, who is behind it.
// Uses what site.js has set up; site.js calls drawMore once a frame.

// ---- set it up yourself: one question at a time, the next one comes with
// scrolling. The phone shows each answer at once. The reminders are a day the app itself has planned (day.js), the
// pictures are the app with that setting. ----
const my = { tone: 0, often: 1, plan: 1, evening: 4, work: 0, look: 0, needs: [1, 1, 1] };
const TONES = [['Sanft', 'gentle', 'Verständnisvoll, ohne Druck.'], ['Locker', 'casual', 'Wie ein Kumpel, der dich anstupst.'], ['Kurz & neutral', 'plain', 'Sagt nur, was ansteht.']];
const OFTEN = [['Ruhig', 'gentle', 3], ['Normal', 'normal', 6], ['Hartnäckig', 'persistent', 10]];
const PLANS = [['7', 7], ['8', 8], ['9 Uhr', 9], ['Gar nicht', 0]];
const COLORS = [['Lila', 'purple', '#AF52DE'], ['Türkis', 'teal', '#5AC8FA'], ['Rot', 'red', '#FF3B30'], ['Grün', 'green', '#34C759'], ['Orange', 'orange', '#FF9500'], ['Blau', 'blue', '#007AFF'], ['Indigo', 'indigo', '#5856D6'], ['Rosa', 'pink', '#FF2D55'], ['Mint', 'mint', '#00C7BE'], ['Gelb', 'yellow', '#FFCC00'], ['Braun', 'brown', '#A2845E'], ['Grau', 'gray', '#8E8E93']];
const LOOKS2 = [['Hell', 'light'], ['Dunkel', 'dark']], NEEDS = ['Meds', 'Trinken', 'Einkaufen'];
const own = $('.own'), ownPhone = $('#ownPhone'), ownScreen = $('#ownScreen'), ownShow = $('#ownShow'), lock = $('#lock'), pile = $('#pile'), clock = $('#lockClock');
const picks = $('#picks'), qBox = $('#q'), qHint = $('#qHint'), quiz = $('.quiz');
const half = (i) => { const m = 16 * 60 + i * 30; return `${(m / 60) | 0}${m % 60 ? ':30' : ''}`; };
const evening = () => [EVENINGS[my.evening], 'Wäsche waschen', EVENING_SAYS[TONES[my.tone][1]], 'laundry-3'];
const looks = () => LOOKS2[my.look][1], calendarPic = () => `own-${looks()}-${COLORS[my.work][1]}`, tasksPic = () => `own-${looks()}-${my.needs.join('')}`;

let ringing = [], picture = null, ownCenter = 0, ownY = 0, ownTop = 0, ownSlide = 0, quizH = 0, step = 0, shownOnce = false;
/** Notifications coming in, one after the other; [tight]: many, a line each. */
function ringUp(rows, tight = false, at = rows[0]?.[0] ?? '8:00') {
  ringing.forEach(clearTimeout); ringing = []; picture = null; ownCenter = 0;
  lock.classList.add('on'); ownScreen.classList.add('dim'); pile.innerHTML = ''; pile.classList.toggle('tight', tight); clock.textContent = at;
  rows.forEach((row, i) => {
    const come = () => {
      const [time, title, text, art] = row, n = document.createElement('div'); n.className = 'nt';
      n.innerHTML = '<svg class="mark" aria-hidden="true"><use href="#logo"/></svg><p><b></b><time></time><span></span></p>';
      $('b', n).textContent = title; $('time', n).textContent = time; $('span', n).textContent = text;
      if (art) { const a = ARTS.indexOf(art), i = document.createElement('i'); i.style.backgroundPosition = `${(a % 7) / 6 * 100}% ${((a / 7) | 0) / (Math.ceil(ARTS.length / 7) - 1) * 100}%`; n.append(i); }
      pile.append(n); clock.textContent = time;
      if (tight || i) ownCenter = tight ? 150 + i * 62 : 275;    // on a phone the camera goes along
    };
    if (STILL) come(); else ringing.push(setTimeout(come, 450 + i * (tight ? 560 : 1250)));
  });
}
function showPicture(name, center) {
  const img = picture = new Image(); img.alt = ''; img.src = film(name, 'webp');
  img.decode().catch(() => {}).then(() => {
    if (img !== picture) return;             // already on to the next one
    ringing.forEach(clearTimeout); ownCenter = center; $('.status', ownScreen).before(img); void img.offsetWidth; img.classList.add('on');
    lock.classList.remove('on'); ownScreen.classList.toggle('dim', name.includes('dark'));
    setTimeout(() => $$('img', ownScreen).forEach((x) => { if (x !== img && picture === img) x.remove(); }), 450);
  });
}
const warm = (names) => names.forEach((n) => { new Image().src = film(n, 'webp'); });

const word = ([name], i, on, more = '') => `<button class="pick" data-i="${i}" aria-pressed="${!!on}"${more}>${name}</button>`;
const QUESTIONS = [
  { q: 'Wie soll sie mit dir reden?', html: () => TONES.map((x, i) => word(x, i, i === my.tone)).join(''), pick: (i) => { my.tone = i; }, hint: () => TONES[my.tone][2],
    show: () => { const day = DAY[TONES[my.tone][1]].normal; ringUp(day.slice(0, 3)); } },
  { q: 'Wie hartnäckig darf sie sein?', html: () => OFTEN.map((x, i) => word(x, i, i === my.often)).join(''), pick: (i) => { my.often = i; }, hint: () => `Höchstens ${OFTEN[my.often][2]} am Tag. Nur Dringendes darf öfter.`,
    show: () => ringUp(DAY[TONES[my.tone][1]][OFTEN[my.often][1]], true) },
  { q: 'Morgens ein Plan für den Tag?', row: true, html: () => PLANS.map((x, i) => word(x, i, i === my.plan, i < 2 ? ` aria-label="${x[0]} Uhr"` : '')).join(''), pick: (i) => { my.plan = i; }, hint: () => (PLANS[my.plan][1] ? 'Alles für heute auf einen Blick.' : 'Dann hast du morgens deine Ruhe.'),
    show: () => { const h = PLANS[my.plan][1]; ringUp(h ? [[`${h}:00`, BRIEFING[1], BRIEFING[2]]] : []); } },
  { q: 'Wann fängt dein Abend an?', html: () => `<div class="dial"><button data-i="-1" aria-label="Früher"${my.evening ? '' : ' disabled'}></button><b>${half(my.evening)} Uhr</b><button data-i="1" aria-label="Später"${my.evening < 10 ? '' : ' disabled'}></button></div>`, pick: (i) => { my.evening = clamp(my.evening + i, 0, 10); }, hint: () => 'Damit „heute Abend“ auch zu deinem Abend passt. Morgens und mittags geht das genauso.',
    show: () => ringUp([evening()], false, `${half(my.evening)}${half(my.evening).includes(':') ? '' : ':00'}`), warm: () => [calendarPic()] },
  { q: 'Welche Farbe kriegt die Arbeit?', html: () => `<div class="paints">${COLORS.map(([name, , c], i) => `<button data-i="${i}" aria-pressed="${i === my.work}" aria-label="${name}" style="--c:${c}"></button>`).join('')}</div><b class="paint" style="color:${COLORS[my.work][2]}">${COLORS[my.work][0]}</b>`, pick: (i) => { my.work = i; }, hint: () => 'Urlaub, Arzt und Familie bekommen auch eine.',
    show: () => showPicture(calendarPic(), 440), warm: () => COLORS.map((c) => `own-${looks()}-${c[1]}`) },
  { q: 'Hell oder dunkel?', html: () => LOOKS2.map((x, i) => word(x, i, i === my.look)).join(''), pick: (i) => { my.look = i; }, hint: () => 'Oder automatisch, wie dein iPhone.',
    show: () => showPicture(calendarPic(), 0), warm: () => LOOKS2.map((l) => `own-${l[1]}-${COLORS[my.work][1]}`) },
  { q: 'Was brauchst du davon?', html: () => NEEDS.map((x, i) => word([x], i, my.needs[i])).join(''), pick: (i) => { my.needs[i] = 1 - my.needs[i]; }, hint: () => 'Was du nicht brauchst, siehst du auch nicht.',
    show: () => showPicture(tasksPic(), 0), warm: () => [0, 1, 2, 3, 4, 5, 6, 7].map((n) => `own-${looks()}-${n >> 2 & 1}${n >> 1 & 1}${n & 1}`) },
  { q: 'So tickst du.', html: () => {
      const plan = PLANS[my.plan][1], n = OFTEN[my.often][2];
      return `<p class="sum">Sie redet <b>${['sanft', 'locker', 'kurz und neutral'][my.tone]}</b> mit dir, meldet sich höchstens <b>${n}-mal</b> am Tag und ${plan ? `schickt dir um <b>${plan} Uhr</b> deinen Plan` : 'lässt dich <b>morgens in Ruhe</b>'}. Dein Abend fängt um <b>${half(my.evening)} Uhr</b> an, und Arbeit ist <b>${COLORS[my.work][0].toLowerCase()}</b>.</p><a class="btn" href="https://testflight.apple.com/join/teUfGQr9">Beta testen</a>`;
    }, hint: () => 'In der App geht noch mehr, zum Beispiel deine Nachtruhe, dein Trinkziel und was dein Buddy sieht.', show: () => showPicture(tasksPic(), 0) },
];
$('#qBar').innerHTML = QUESTIONS.slice(0, -1).map((s, i) => `<button aria-label="Frage ${i + 1}: ${s.q}"><i><b></b></i></button>`).join('');
const qFill = $$('#qBar b'), qAt = [];
function writeStep() {
  const s = QUESTIONS[step]; picks.classList.toggle('row', !!s.row); picks.innerHTML = s.html(); qHint.textContent = s.hint();
  // Answers of another height move the phone below them: it glides there.
  const was = ownTop; ownTop = ownShow.offsetTop; if (shownOnce && swiping()) ownSlide += was - ownTop;
}
function ask(to) {
  const down = Math.sign(to - step), s = QUESTIONS[step = to];
  qBox.classList.toggle('done', step === QUESTIONS.length - 1); $('#qText').textContent = s.q; writeStep(); s.show(); s.warm && warm(s.warm());
  // It comes in from where you are scrolling to.
  if (!STILL && down && !swiping()) qBox.animate([{ transform: `translateY(${down * 52}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
}
picks.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const s = QUESTIONS[step], i = +b.dataset.i, place = [...$$('button', picks)].indexOf(b); s.pick(i); writeStep(); s.show();
  const again = $$('button', picks)[place]; again.focus({ preventScroll: true });
  if (!STILL) (again.closest('.dial') ? $('b', picks) : again).animate([{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' });
});
// A piece of the bar leads to its question, for whoever doesn't want to scroll.
$$('#qBar button').forEach((b, i) => b.addEventListener('click', () => { const p = placeOf(own); scrollTo({ top: p.top + (swiping() ? i / (QUESTIONS.length - 1) : (i + .3) / QUESTIONS.length) * (p.h - quizH), behavior: 'instant' }); }));
document.documentElement.style.setProperty('--arts', `url(${new URL(film('arts', 'webp'), location.href)})`);
writeStep();                                    // rings once it is in sight

// ---- the logo's ring as a solid thing: one piece lies beside it. Put it in
// by hand, or vote, then it goes in by itself with your word on it ----
const DISCORD_URL = '';                       // comes from Robert
const withS = $('.with'), ringC = $('#ring'), pieceB = $('#piece'), votes = $$('.vote button');
// Each piece: its line, its look, how wide it is, how wide its lighter face, how
// thick it is, and the box it needs (x, y, side) of the logo's 1024.
const ringP = new Painter(ringC);
const shape = (path, look, width, face, thick, x, y, w, h = w) => ({ path, look, thick, box: [x, y, w, h], outer: { line: width }, face: { line: face } });
const YOURS = shape(new Path2D('M572.7 199.8A318 318 0 0 1 824.2 451.3'), 'orange', 72, 62, 62, 530, 157, 337);
const RING = [
  shape(new Path2D('M824.2 572.7A318 318 0 0 1 572.7 824.2M451.3 824.2A318 318 0 0 1 199.8 572.7'), 'chalk', 72, 62, 62, 157, 530, 710, 337),
  shape(new Path2D('M199.8 451.3A318 318 0 0 1 451.3 199.8'), 'stone', 72, 62, 62, 157, 157, 337),
];
{
  const lines = new Path2D();
  lines.addPath(new Path2D('M12 18V5M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5M17.997 5.125a4 4 0 0 1 2.526 5.77M18 18a4 4 0 0 0 2-7.464M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517M6 18a4 4 0 0 1-2-7.464M6.003 5.125a4 4 0 0 0-2.526 5.77'), new DOMMatrix().translate(512, 512).scale(17).translate(-12, -11.6));
  RING.push(shape(lines, 'chalk', 41, 30, 34, 300, 300, 424));
}
/** Face light and dark, the rim, and the edge from back to front. */
const LOOKS = Object.fromEntries(Object.entries({ chalk: ['#FFFDF7', '#D3CCBF', '#FFFFFF', [58, 54, 47], [150, 143, 131]], stone: ['#7F786E', '#57524A', '#9B9489', [31, 29, 25], [66, 62, 55]], orange: ['#FFB848', '#FF9F0A', '#FFD48A', [96, 54, 0], [196, 112, 0]] }).map(([k, v]) => [k, v.map(tint)]));
// The edge gets lighter towards the front: one color for each layer.
const LAYERS = ringP.soft ? 7 : 22;
for (const v of Object.values(LOOKS)) v.edge = Array.from({ length: LAYERS }, (_, i) => v[3].map((c, j) => mix(c, v[4][j], (i / LAYERS) ** 2)));
const gapDashed = {}, gapFull = {}, wordPic = {}, dot1 = { w: 4, h: 4, draw: (g) => g.fillRect(-2, -2, 8, 8) }, grey = tint('#8A847A');
let ringSharp = 1;
/** Every piece once, as large as it gets. */
function drawPieces() {
  const r = ringSharp = Math.min(2, Math.max(.25, mark.L / 1024 * ringP.sharp(ringC.offsetWidth, ringC.offsetHeight))), items = [dot1];
  const pic = (it, box, draw) => { items.push(Object.assign(it, { box, w: box[2] * r, h: box[3] * r, draw: (g) => { g.scale(r, r); g.translate(-box[0], -box[1]); draw(g); } })); };
  for (const p of [...RING, YOURS]) for (const it of [p.outer, p.face]) pic(it, p.box, (g) => { g.lineWidth = it.line; g.stroke(p.path); });
  for (const it of [gapDashed, gapFull]) pic(it, YOURS.box, (g) => {
    const k = mark.L / 1024; g.lineWidth = 2.4 / k; g.lineCap = 'butt'; g.setLineDash(it === gapFull ? [] : [9 / k, 8 / k]);
    g.beginPath(); g.arc(512, 512, 354 - 1.2 / k, -1.38, -.19); g.arc(512, 512, 282, -.19, -1.38, true); g.closePath(); g.stroke();
  });
  ringP.sheet(0, sheet(items)); drawWord();
}
/** Your word along the piece. */
function drawWord() {
  const r = ringSharp, b = YOURS.box; Object.assign(wordPic, { box: b, w: b[2] * r, h: b[3] * r, draw: (g) => { g.scale(r, r); g.translate(-b[0], -b[1]); onArc(g, mine.word); } });
  ringP.sheet(1, sheet([wordPic], 64));
}
const GAP = [736.9, 287.1], rad = Math.PI / 180;      // the middle of the missing piece
/** Where the axes of a thing turned by [rx, ry, rz] point on the screen, and its front. */
function turned(rx, ry, rz) {
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(rx * rad), Math.cos(rx * rad), Math.sin(ry * rad), Math.cos(ry * rad), Math.sin(rz * rad), Math.cos(rz * rad)];
  return { x: [cz * cy, sz * cx + cz * sy * sx], y: [-sz * cy, cz * cx - sz * sy * sx], n: [sy, -cy * sx, cy * cx] };
}
/** Puts a picture of the logo's plane where [pose] turns it, [depth] in front of its middle. */
function lay(it, pose, x, y, k, cx, cy, depth, color) {
  const { x: ex, y: ey, n } = pose, [bx, by, bw, bh] = it.box, u = (bx - cx) * k, v = (by - cy) * k;
  ringP.put(it, ex[0] * k * bw, ex[1] * k * bw, ey[0] * k * bh, ey[1] * k * bh, x + ex[0] * u + ey[0] * v + k * depth * n[0], y + ex[1] * u + ey[1] * v + k * depth * n[1], color);
}
/** Draws [shapes] as solid pieces: layer on layer from the back to the front. */
function solid(shapes, pose, x, y, k, cx, cy) {
  const n = pose.n, front = n[2] >= 0 ? 1 : -1;
  for (let i = 0; i < LAYERS; i++) for (const p of shapes) lay(p.outer, pose, x, y, k, cx, cy, ((i / LAYERS) * 2 - 1) * p.thick * front, LOOKS[p.look].edge[i]);
  // The light walks over the face as it turns.
  const at = clamp(.5 + (n[0] - n[1]) * .7, .06, .94);
  for (const p of shapes) {
    const [light, dark, rim] = LOOKS[p.look], z = p.thick * front;
    lay(p.outer, pose, x, y, k, cx, cy, z, rim); ringP.draw(0);
    lay(p.face, pose, x, y, k, cx, cy, z, dark); ringP.draw(0, { at, light, box: p.box });
    if (p === YOURS && front > 0) { lay(wordPic, pose, x, y, k, cx, cy, z, ink); ringP.draw(1); }
  }
}
function onArc(g, word) {
  const px = word.length > 9 ? 40 : 46, w = [...word].map((c) => widthOf(c, 800) * px), full = w.reduce((a, b) => a + b, 0);
  g.font = `800 ${px}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  let a = -Math.PI / 4 - full / 318 / 2;
  [...word].forEach((c, i) => { a += w[i] / 318 / 2; g.save(); g.translate(512 + Math.cos(a) * 316, 512 + Math.sin(a) * 316); g.rotate(a + Math.PI / 2); g.fillText(c, 0, 0); g.restore(); a += w[i] / 318 / 2; });
  g.textAlign = 'start';
}
const mark = { L: 0, x: 0, y: 0, lx: 0, ly: 0 }, mine = { x: 0, y: 0, vx: 0, vy: 0, held: null, inside: false, home: 0, word: 'Deins', closed: 0, lean: 0, leanV: 0 };
function placeRing() {
  const w = ringC.offsetWidth, h = ringC.offsetHeight, narrow = w < 860; if (!w) return;
  if (narrow) { const gap = $('.gap'); mark.L = Math.min(w * .9, 420); mark.x = w * .46; mark.y = gap.offsetTop + gap.offsetHeight * .54; } else { mark.L = Math.min(w * .5, h * .96); mark.x = w * .262; mark.y = h * .56; }
  mark.lx = mark.x + mark.L * .345; mark.ly = mark.y - mark.L * .34;
  mine.x = mark.lx; mine.y = mark.ly; const s = mark.half = Math.max(76, mark.L * .27); pieceB.style.width = pieceB.style.height = `${s}px`; mark.half /= 2; mark.w = w; mark.h = h;
  drawPieces();
}
function putIn(ms) { mine.inside = true; mine.held = null; if (STILL) { mine.home = 1; mine.closed = -1; } else mine.closed = 0; pieceB.setAttribute('aria-label', 'Dein Stück wieder herausnehmen'); }
function takeOut() { mine.inside = false; mine.closed = 0; pieceB.setAttribute('aria-label', 'Dein Stück einsetzen'); }
function drawRing(t, ms, vh, dt) {
  const place = placeOf(withS), b = { top: place.top - Y, left: place.left }; if (b.top > vh * .98 || b.top + place.h < 0 || !mark.L) return;
  const { w, h } = mark; ringP.size(w, h); ringP.clear();
  const L = mark.L, k = L / 1024, n = Math.min(2, dt), come = STILL ? 1 : easeOut(clamp((vh * .98 - b.top) / (vh * .9)));
  let hx = 0, hy = 0; if (hand && !STILL && hand.y < innerHeight) { hx = clamp((hand.x - b.left - mark.x) / w, -1, 1); hy = clamp((hand.y - b.top - mark.y) / vh, -1, 1); }
  // Closed, it turns round once like a coin.
  const spin = mine.closed > 0 ? easeIO(clamp((ms - mine.closed - 60) / 1500)) : 0;
  mine.lean += (hx * 34 - mine.lean) * .06 * n; mine.leanV += (hy * -22 - mine.leanV) * .06 * n;
  const sway = STILL ? 0 : 1, ry = -26 + sway * Math.sin(t * .5) * 9 + mine.lean + 360 * spin - 150 * (1 - come), rx = 16 + sway * Math.sin(t * .37) * 4 + mine.leanV, rz = sway * Math.sin(t * .43 + 1) * 2.4;
  const pose = turned(rx, ry, rz), at = [mark.x + k * ((GAP[0] - 512) * pose.x[0] + (GAP[1] - 512) * pose.y[0]), mark.y + k * ((GAP[0] - 512) * pose.x[1] + (GAP[1] - 512) * pose.y[1])];
  // The wave when it closes: once over the whole part.
  if (mine.closed > 0) {
    const q = (ms - mine.closed) / 1150, far = Math.hypot(w, h), out = (v) => far * (1 - (1 - clamp(v)) ** 1.7);
    if (q < 1) { ringP.put(dot1, w, 0, 0, h, 0, 0, orange); ringP.draw(0, { wave: [at[0], at[1], out(q * 1.16), out(q * 1.16 - .16)] }); }
  }
  // Your piece: in your hand, on its way home, or floating beside the ring.
  let tx = mark.lx + (STILL ? 0 : Math.sin(t * .8) * 5), ty = mark.ly + (STILL ? 0 : Math.cos(t * 1.1) * 8), pull = .03, drag = .8;
  if (mine.held) { tx = mine.held.x; ty = mine.held.y; pull = .3; drag = .5; } else if (mine.inside) { tx = at[0]; ty = at[1]; pull = .07; drag = .74; }
  if (STILL || mine.home === 1) { mine.x = tx; mine.y = ty; } else { mine.vx = (mine.vx + (tx - mine.x) * pull * n) * Math.pow(drag, n); mine.vy = (mine.vy + (ty - mine.y) * pull * n) * Math.pow(drag, n); mine.x += mine.vx * n; mine.y += mine.vy * n; }
  const dist = Math.hypot(mine.x - at[0], mine.y - at[1]), close = clamp(1 - dist / (L * .3));
  if (mine.inside && !STILL) { if (mine.home < 1 && dist < 2.5 && Math.hypot(mine.vx, mine.vy) < 1.5) { mine.home = 1; mine.closed = ms; } } else if (!mine.inside) mine.home = 0;
  const e = mine.home === 1 ? 1 : easeIO(mine.inside || mine.held ? close : close * .3);
  // The empty place, brighter the nearer your piece is.
  if (mine.home < 1) lay(e > .6 ? gapFull : gapDashed, pose, mark.x, mark.y, k, 512, 512, 0, e > .25 ? orange : grey);
  solid(mine.home === 1 ? [...RING, YOURS] : RING, pose, mark.x, mark.y, k, 512, 512);
  if (mine.home < 1) {
    const free = [22 + Math.sin(t * .7) * 7 * sway, 30 + Math.sin(t * .9 + 1) * 12 * sway, 9 + Math.sin(t * .6) * 5 * sway];
    solid([YOURS], turned(mix(free[0], rx, e), mix(free[1], ry, e), mix(free[2], rz, e)), mine.x, mine.y, k * (1.06 - .06 * e), GAP[0], GAP[1]);
  }
  pieceB.style.transform = `translate(${(mine.x - mark.half).toFixed(1)}px, ${(mine.y - mark.half).toFixed(1)}px)`;
}
{
  const spot = (e) => { const b = withS.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  let from = null;
  pieceB.addEventListener('pointerdown', (e) => { pieceB.setPointerCapture(e.pointerId); from = { ...spot(e), dx: mine.x - spot(e).x, dy: mine.y - spot(e).y, far: 0 }; });
  pieceB.addEventListener('pointermove', (e) => {
    if (!from) return; const p = spot(e); from.far = Math.max(from.far, Math.hypot(p.x - from.x, p.y - from.y));
    if (from.far > 6) { if (mine.inside) takeOut(); mine.held = { x: p.x + from.dx, y: p.y + from.dy }; }
  });
  // Near enough when let go: the ring takes it.
  const drop = () => {
    if (!from) return; const was = from; from = null; if (was.far <= 6) return; const m = mine.held; mine.held = null; if (!m) return;
    const p = turned(16, -26, 0), k = mark.L / 1024, gx = mark.x + k * ((GAP[0] - 512) * p.x[0] + (GAP[1] - 512) * p.y[0]), gy = mark.y + k * ((GAP[0] - 512) * p.x[1] + (GAP[1] - 512) * p.y[1]);
    if (Math.hypot(m.x - gx, m.y - gy) < mark.L * .24) { putIn(); if (mine.word === 'Deins') $('#voteNote').textContent = 'Passt genau. Und was soll draufstehen?'; }
  };
  pieceB.addEventListener('pointerup', drop); pieceB.addEventListener('pointercancel', drop);
  let dragged = false; pieceB.addEventListener('pointermove', () => { if (from && from.far > 6) dragged = true; });
  pieceB.addEventListener('click', () => { if (dragged) { dragged = false; return; } if (mine.inside) takeOut(); else putIn(); });
}
let voteTimer = 0;
votes.forEach((v, i) => v.addEventListener('click', () => {
  const first = !votes.some((x) => x.getAttribute('aria-pressed') === 'true'); votes.forEach((x, n) => x.setAttribute('aria-pressed', n === i));
  $('#voteNote').textContent = first ? 'Hier ist das nur zum Ausprobieren. Richtig abgestimmt wird dann im Discord.' : 'Auch gut. Richtig abgestimmt wird dann im Discord.';
  // Out again, your word on it, and back in.
  const wait = mine.inside && !STILL ? 420 : STILL ? 0 : 160; if (mine.inside && !STILL) takeOut();
  clearTimeout(voteTimer); voteTimer = setTimeout(() => { mine.word = v.dataset.on; drawWord(); putIn(); }, wait);
}));
{
  const link = $('#discord');
  if (DISCORD_URL) { link.href = DISCORD_URL; link.rel = 'noopener'; link.target = '_blank'; } else {
    link.textContent = 'Discord macht bald auf'; link.setAttribute('aria-disabled', 'true'); link.addEventListener('click', (e) => { e.preventDefault(); $('#voteNote').textContent = 'Noch ist er zu. Sobald er aufmacht, steht der Link genau hier.'; });
  }
}

// ---- who is behind it: dots come out of the line between the sections and fly
// together into his portrait while you scroll, then it stands still. What he did comes out from behind his head and stays readable ----
const me = $('.me'), faceC = $('#face'), path = $$('#path li'), pathBox = $('#path'), pathBar = $$('#pathBar i');
let DOTS = [];
/** The portrait in N x N dots: fewer where he is small, so they stay dots. Each
 * also has a place on the line above (l), one around him that it flies past (as an
 * angle and how far) and its turn: the face first, the light behind him last. */
function makeDots(N) {
  if (DOTS.N === N) return; DOTS = Object.assign([], { N });
  const raw = atob(PORTRAIT), M = Math.sqrt(raw.length * 2);
  const at = (x, y) => { const i = clamp(y, 0, M - 1) * M + clamp(x, 0, M - 1); return (raw.charCodeAt(i >> 1) >> (i & 1 ? 0 : 4)) & 15; };
  // How light he is there, out of the four values around; 0 = beside him.
  const light = (x, y) => {
    const a = x * M - .5, b = y * M - .5, i = Math.floor(a), j = Math.floor(b), fx = a - i, fy = b - j; let sum = 0, his = 0;
    for (const [u, v, w] of [[i, j, (1 - fx) * (1 - fy)], [i + 1, j, fx * (1 - fy)], [i, j + 1, (1 - fx) * fy], [i + 1, j + 1, fx * fy]]) { const l = at(u, v); if (l) { sum += l * w; his += w; } }
    return his > .5 ? sum / his : 0;
  };
  for (let i = 0; i < N * N; i++) {
    const x = (i % N + .5) / N, y = ((i / N | 0) + .5) / N, v = light(x, y), r = rnd(), d = Math.hypot(x - .5, y - .5);
    // The photo ends at the shoulders: the dots run out instead of a straight cut.
    const out = clamp((.985 - y) / .07 - r * .5) * clamp((.5 - Math.abs(x - .5)) / .05 + .2);
    const size = (v ? .57 * (v / 15) ** .74 * out : .36 * clamp((.51 - d) / .13)) / N;
    if (v || size * N > .04) DOTS.push({ v, x: x - .5, y: y - .5, size, r, l: clamp(x + (rnd() - .5) * .7, .004, .996), a: Math.atan2(y - .5, x - .5) + 1.1 + r * .9, far: .42 + .42 * rnd(), late: (v ? .02 + .24 * d / .7 : .24 + .12 * d / .7) + rnd() * .38 });
  }
}
const faceP = new Painter(faceC), dotPic = { w: 24, h: 24, draw: (g) => { g.beginPath(); g.arc(12, 12, 10, 0, 6.2832); g.fill(); } }, shade = {};
const cover = { S: 0, w: 0, h: 0, cx: 0, cy: 0, drawn: -1, lx: 0, ly: 0 };
/** Where he stands, his head as a solid shape (the words pass behind it), and
 * how far each word has to come. */
function placeFace() {
  const w = faceC.offsetWidth, h = faceC.offsetHeight, narrow = pageW <= 860, d = faceP.sharp(w, h), list = $('#path'); if (!w) return;
  const S = Math.round(narrow ? Math.min(w * .96, seenH - 364) : Math.min(w * .5, h * .86)), px = Math.min(1100, S * d);
  Object.assign(cover, { w, h, S, cx: narrow ? w / 2 : w * .7, cy: narrow ? 126 + S / 2 : h * .55, drawn: -1 });
  makeDots(S < 460 ? 128 : 160);
  Object.assign(shade, { w: px, h: px, draw: (g) => { const c = px / 100; g.beginPath(); for (const p of DOTS) if (p.v && p.y < .47) { const x = (p.x + .5) * px, y = (p.y + .5) * px; g.moveTo(x + c, y); g.arc(x, y, c * .98, 0, 6.2832); } g.fill(); } });
  faceP.sheet(0, sheet([dotPic, shade], 4000));
  path.forEach((li, i) => {
    li.style.setProperty('--fx', `${narrow ? 0 : Math.round(cover.cx - list.offsetLeft - $('h3', li).offsetWidth / 2)}px`);
    li.style.setProperty('--fy', `${Math.round(cover.cy - list.offsetTop - (narrow ? 30 : li.offsetTop + 30))}px`);
  });
}
let meAt = -1, together = 0, flow = 0;
function drawMe(vh, dt, ms) {
  const place = placeOf(me), top = place.top - Y, gather = vh * .45;      // so much of the scrolling belongs to him (.me in site.css)
  if (top > vh || top + place.h < 0) { cover.drawn = -1; flow = 0; together = STILL || top < 0 ? 1 : 0; return; }
  const { w, h, S, cx, cy } = cover, n = path.length; if (!w) return;
  // From the moment the line comes in; once he stands before you he finishes by himself.
  const raw = STILL ? 1 : clamp((vh * .98 - top) / (vh * .98 + gather)); flow = mix(flow, raw > .64 ? 1 / 125 : 0, 1 - Math.pow(.95, dt));
  const next = mix(together, raw, 1 - Math.pow(.91, dt)); together = STILL ? 1 : raw > .64 ? Math.min(1, Math.max(together + flow * dt, next)) : Math.abs(raw - next) < .0005 ? raw : next;
  const T = together, s = along(clamp((-top - gather) / (place.h - h - gather)), n), i = T < .97 ? -1 : stepOf(s, n);
  if (swiping()) pathBox.style.transform = `translateY(${(-(s - stepOf(s, n)) * 44).toFixed(1)}px)`;      // they give a little with the finger
  if (i !== meAt) { meAt = i; path.forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('was', k < i); }); pathBar.forEach((x, k) => x.classList.toggle('on', k <= i)); }
  // He only turns after you a little, once he is there.
  if (!STILL) {
    const at = stuck(me, h), on = hand ? clamp(T * 4 - 3) : 0, hx = on && clamp((hand.x - place.left - cx) / w, -1, 1) * on, hy = on && clamp((hand.y - at - cy) / vh, -1, 1) * on, k = 1 - Math.pow(.94, dt);
    const x = mix(cover.lx, hx * 16, k), y = mix(cover.ly, hy * 10, k);
    if (Math.abs(x - cover.lx) + Math.abs(y - cover.ly) > .02) { cover.lx = x; cover.ly = y; faceC.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; }
  }
  const fly = T < 1 && !faceP.soft;
  if (T === cover.drawn && (!fly || !T)) return; cover.drawn = T;      // nothing new: the picture stays
  faceP.size(w, h); faceP.clear();
  const line = Math.min(0, top), t = ms / 1000;                        // where the line is, seen from the picture
  const dots = (color, his) => {
    for (const p of DOTS) if (!!p.v === his) {
      const go = T >= 1 ? 1 : clamp(T * 1.75 - p.late); if (!go) continue;
      let x = cx + p.x * S, y = cy + p.y * S, r = p.size * S, a = 1;
      if (fly && go < 1) {
        // Off the line, past its place around him, to the one it has in him; a
        // little adrift on the way, so nothing ever hangs still in the air.
        const k = go * go * (3 - 2 * go), u = 1 - k, sway = u * k * S * .05, X = cx + Math.cos(p.a) * p.far * S, Y = Math.max(line + 24, cy + Math.sin(p.a) * p.far * S);
        x = u * u * p.l * w + 2 * u * k * X + k * k * x + Math.sin(t * (.7 + p.r) + p.a * 5) * sway; y = u * u * line + 2 * u * k * Y + k * k * y + Math.cos(t * (.6 + p.r) + p.a * 7) * sway;
        r = mix(Math.min(r, .7 + S * .0011), r, k * k); a = clamp(go * 7) * mix(.6, 1, k);
      } else if (go < 1) r *= easeIO(go);
      if (r < .2) continue;
      const b = r * 1.2; faceP.put(dotPic, b * 2, 0, 0, b * 2, x - b, y - b, color, a);
    }
  };
  dots(orange, false); faceP.put(shade, S, 0, 0, S, cx - S / 2, cy - S / 2, ink, clamp(T * 3 - 2)); dots(chalk, true);
  faceP.draw(0);
}
document.addEventListener('visibilitychange', () => { cover.drawn = -1; });

// ---- your data: the paper blacks itself out, depending on who looks ----
{
  const SEES = {
    du: 'Du siehst alles. Sind ja deine Gedanken.',
    buddy: 'Dein Buddy sieht, wie viel du schaffst, und die Aufgaben, die du ihm zeigst. Am Anfang sind das gar keine. Deine Meds sieht er nie.',
    ads: 'Gar nichts. In der App ist keine Werbung und kein Tracking, und deine Daten verkaufen wir nicht.',
  };
  const slip = $('#slip'), words = $$('.x', slip), who = $$('#who button');
  words.forEach((x, i) => { x.style.setProperty('--i', i); x.classList.add('cover'); });
  const look = (name) => {
    who.forEach((b) => b.setAttribute('aria-pressed', b.dataset.who === name)); $('#sees').textContent = SEES[name];
    words.forEach((x) => { const hide = name === 'ads' || (name === 'buddy' && !x.closest('.seen')); x.classList.toggle('cover', hide); x.setAttribute('aria-hidden', hide); });
  };
  who.forEach((b) => b.addEventListener('click', () => look(b.dataset.who)));
  // All black when it comes in, then it opens up for you.
  new IntersectionObserver((all, eye) => { if (all.some((e) => e.isIntersecting)) { eye.disconnect(); look('du'); } }, { threshold: .45 }).observe(slip);
}

// ---- into the beta: at a computer the button leads to the code to scan ----
for (const link of [$('#betaTop'), picks]) link.addEventListener('click', (e) => {
  if (link === picks && !e.target.closest('a')) return;
  if (!matchMedia('(hover:hover) and (min-width:861px)').matches) return;
  e.preventDefault(); $('#mitmachen').scrollIntoView({ behavior: 'instant' });
});
if (!STILL) {
  // From all of them down to 0, once.
  const zero = $('#zero'); zero.textContent = THOUGHTS.length;
  new IntersectionObserver((all, eye) => {
    if (!all.some((e) => e.isIntersecting)) return; eye.disconnect(); const from = performance.now();
    const step = (now) => { const k = clamp((now - from) / 1500), n = String(Math.round(THOUGHTS.length * (1 - easeOut(k)))); if (zero.textContent !== n) zero.textContent = n; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: 1, rootMargin: '0px 0px -20% 0px' }).observe(zero);
}

// ---- called from site.js ----
function measureMore() {
  placeRing(); placeFace(); placeScenes();
}
function placesMore() { quizH = quiz.offsetHeight; ownTop = ownShow.offsetTop; }
function drawMore(t, ms, vh, dt) {
  const p = placeOf(own), top = p.top - Y, small = pageW <= 860;
  if (top < vh && top + p.h > 0) {
    const f = PHONES.get(ownPhone), at = top + f.y - f.h / 2, come = STILL ? 1 : easeOut(clamp((vh - at) / (vh * .7)));
    const n = QUESTIONS.length, s = along(clamp(-top / (p.h - quizH)), n), i = stepOf(s, n), q = s + (swiping() ? 1 : .5);
    if (i !== step || (!shownOnce && at < vh * .72)) { shownOnce = true; ask(i); }
    // On a phone the question goes with the finger, and the next one comes after it.
    if (swiping()) { const u = s - i; qBox.style.opacity = clamp(1 - Math.pow(Math.abs(u) * 2.1, 1.5)); qBox.style.transform = u ? `translateY(${(-u * 130).toFixed(1)}px)` : ''; }
    qFill.forEach((b, k) => { const v = clamp(q - k).toFixed(3); if (v !== qAt[k]) { qAt[k] = v; b.style.transform = `scaleX(${v})`; } });
    const to = small ? camera(f.h, vh - ownTop - 18, ownCenter) : 0; ownY = STILL ? to : mix(ownY, to, 1 - Math.pow(.94, dt)); ownSlide *= Math.pow(.86, dt); if (Math.abs(ownSlide) < .1) ownSlide = 0;
    pose(ownPhone, t, dt, { top: stuck(own, quizH) - ownY, move: small ? `translateY(${(ownSlide - ownY).toFixed(1)}px)` : '', rx: 14 * (1 - come), ry: small ? 0 : 26 * (1 - come), rz: small ? 0 : -6 * (1 - come), hold: 1 });
  }
  drawRing(t, ms, vh, dt); drawMe(vh, dt, ms);
}
