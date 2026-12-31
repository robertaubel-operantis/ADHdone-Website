'use strict';
// On a phone the page runs like a film: one swipe, one scene, each at its own
// pace. The browser's own scrolling flings past several of them at once, takes
// the finger away from the page, and runs ahead of what is drawn for it (things
// shake). So here a finger moves the page itself: it follows the finger, and once
// let go it goes on to the next scene. Mouse, keyboard, VoiceOver and links scroll
// as always; this goes on from wherever they lead.
const TOUCH = !STILL && matchMedia('(pointer:coarse)').matches;
// (Held sideways a scene has no room: there it scrolls as on every page.)
const swiping = () => TOUCH && pageW <= 860 && innerHeight > 480;
/** How far something is in [n] steps, 0 … n-1: with scenes the first one is where
 * it begins and the last one where it ends, else each has its stretch of scrolling. */
const along = (part, n) => (swiping() ? part * (n - 1) : part * n - .5);
const stepOf = (s, n) => clamp(Math.round(s), 0, n - 1);

// Every scene: where the page rests for it (from … to: a part to scroll freely in),
// how fast it comes at most (pixels a second), how softly it sets off and stops, and
// how much of the finger's way it goes along (a film keeps its own pace: less).
let scenes = [], going = null, finger = null, wrote = scrollY, sorted = false;
let filmed = false;
function placeScenes() {
  if (filmed && !swiping()) {                 // turned sideways: whatever the swiping had moved goes back
    for (const el of [...films, ...canItems, qBox, pathBox]) el.style.transform = el.style.opacity = el.style.visibility = '';
    films.forEach((v, n) => { if (n !== canAt) v.pause(); }); reels.clear(); going = finger = null; canHold.classList.remove('reel');
  } else if (!filmed && swiping()) canHold.classList.add('reel');
  filmed = swiping();
  const vh = innerHeight, box = (el) => placeOf(el), end = document.documentElement.scrollHeight - vh, list = [];
  const add = (from, pace, soft, { to = from, name = '', give = 1 } = {}) => list.push({ from: Math.min(from, end), to: Math.min(Math.max(from, to), end), pace, soft, name, give });
  const steps = (el, high, n, pace, soft, first, rest = 0) => { const p = box(el); for (let i = 0; i < n; i++) add(p.top + rest + (p.h - high - rest) * i / (n - 1), i ? pace : first[0], i ? soft : first[1], { give: i ? 1 : first[2] }); };
  const [stay, each] = sorting(box(head).h - stageH), dive = diveFrom(vh);
  // The head and as much of the phone below it as fits: where the thoughts go in.
  const pour = Math.max(box(mind).top - 66, home.y - phone.offsetHeight / 2 - vh / 2);
  add(0, 900, .2); if (pour > 60 && dive - pour > 200) add(pour, 900, .2); add(dive, 900, .2);
  add(headTop + stay * .96, 430, .32, { name: 'chaos', give: .45 }); add(headTop + stay + each * 4.2, each * .55, .34, { name: 'calm', give: .5 });
  steps(can, holdH, CAN.length, 1500, .15, [760, .28]); add(box($('.after')).top, 900, .22);
  steps(own, quizH, QUESTIONS.length, 1300, .17, [800, .25]); add(box(withS).top, 900, .22, { to: box(me).top - vh });
  steps(me, faceC.offsetHeight, path.length, 900, .22, [500, .3, .5], vh * .45); add(box($('.safe')).top, 900, .22, { to: end });
  // The page has another size now (turned, the browser's bars, a question opened):
  // it stays with the scene that was on, or takes the nearest one.
  const old = scenes, back = (i) => list[list.length - old.length + i], was = sceneAt(Y); scenes = list; if (!swiping() || finger || !old.length) return;
  if (going) { const s = !going.free && back(going.to); if (s) going.goal = clamp(going.goal, s.from, s.to); return; }
  const near = back(was) || list.reduce((a, s) => (Math.abs(clamp(Y, s.from, s.to) - Y) < Math.abs(clamp(Y, a.from, a.to) - Y) ? s : a)), y = clamp(Y, near.from, near.to);
  if (Math.abs(y - Y) > 1) { Y = y; scrollTo(0, Y); wrote = scrollY; }
}
const sceneAt = (y) => scenes.findIndex((s) => y >= s.from - 3 && y <= s.to + 3);

/** Goes on to scene [i], with the speed [v] the finger left. */
function play(i, v = 0, hurry = 1) {
  const s = scenes[i], goal = clamp(Y, s.from, s.to), way = goal - Y, seg = scenes[way > 0 ? i : Math.min(i + 1, scenes.length - 1)];
  const V = v * way > 0 ? clamp(v, -2600, 2600) : 0;
  // Never so soft that a quick finger would carry it past.
  going = { to: i, was: way > 0 ? i - 1 : i + 1, goal, start: Y, V, pace: seg.pace * hurry * (way > 0 ? 1 : 1.8), soft: Math.min(seg.soft, V ? Math.max(.06, 1.8 * Math.abs(way / V)) : 1) };
}
/** Moves the page, once a frame, before anything is drawn. */
function glide(dt) {
  const real = scrollY;
  if (finger && finger.own) Y = finger.y;
  else if (going && Math.abs(real - wrote) > 220) { going = null; Y = real; }        // someone else scrolls (an iPhone may be some frames behind)
  else if (going && going.free) {
    const g = going, k = 1 - Math.exp(-dt / g.free); Y += (g.goal - Y) * k; if (Math.abs(g.goal - Y) < .4) { Y = g.goal; going = null; }
  } else if (going) {
    // A spring that never swings past, with a top speed.
    const g = going, w = 2 / g.soft, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = clamp(Y - g.goal, -g.pace * g.soft, g.pace * g.soft);
    const m = (g.V + w * d) * dt, next = Y - d + (d + m) * e; g.V = (g.V - w * m) * e;
    if ((g.goal - Y) * (g.goal - next) <= 0 || (Math.abs(g.goal - next) < .3 && Math.abs(g.V) < 9)) { Y = g.goal; going = null; } else Y = next;
  } else if (Math.abs(real - Y) > 2 || !swiping()) Y = real;
  if (swiping() && Math.abs(Y - real) > .01 && (finger || going || Math.abs(Y - real) > .6)) scrollTo(0, Y);
  wrote = scrollY;
}

if (TOUCH) {
  let held = null;
  const drop = () => { if (held) { held.removeEventListener('touchmove', move); held.removeEventListener('touchend', up); held.removeEventListener('touchcancel', up); held = null; } };
  addEventListener('touchstart', (e) => {
    const g = going; finger = null;
    if (!swiping() || !scenes.length || e.touches.length > 1 || (window.visualViewport && visualViewport.scale > 1.02) || e.target.closest('#piece')) { if (g && g.free) going = null; return; }
    // Where it is: resting in a scene, almost at the next one, or in between.
    let base = sceneAt(Y), lo, hi;
    if (g && !g.free) base = Math.abs(g.goal - Y) < Math.abs(g.goal - g.start) * .3 ? g.to : -1;
    if (base >= 0) { lo = base - 1; hi = base + 1; } else if (g) { lo = Math.min(g.was, g.to); hi = Math.max(g.was, g.to); } else { hi = scenes.findIndex((s) => s.from > Y); lo = hi - 1; }
    // What it began on hears about it to the end, even when it is taken off the page
    // on the way (the next question comes): nobody else would.
    drop(); held = e.target; held.addEventListener('touchmove', move, { passive: false }); held.addEventListener('touchend', up, { passive: false }); held.addEventListener('touchcancel', up);
    const p = e.touches[0]; finger = { x: p.clientX, at: p.clientY, start: Y, y: Y, base, lo: Math.max(0, lo), hi: hi < 0 ? scenes.length - 1 : Math.min(hi, scenes.length - 1), was: g, own: false, give: 1, stopped: !!(g && g.free), trail: [] };
    if (g && g.free) going = null;           // a finger stops what rolls out
  }, { passive: true });
  // Tells the browser beforehand that a finger may be held on to here.
  addEventListener('touchmove', () => {}, { passive: false });
  function move(e) {
    const f = finger; if (!f) return; if (e.touches.length > 1) { finger = null; if (f.own) settle(f, 0); return; }
    const p = e.touches[0]; let dy = f.at - p.clientY;
    // Pulled down at the very top the page belongs to the browser (reload).
    if (!f.own && (!e.cancelable || (dy < -2 && Y <= 0))) { finger = null; return; }
    if (e.cancelable) e.preventDefault();
    if (!f.own) {
      if (f.side || Math.abs(p.clientX - f.x) > Math.max(9, Math.abs(dy) * 1.4)) { f.side = true; return; }   // across: only the thoughts move
      if (Math.abs(dy) < 5) return;
      f.own = true; f.at -= Math.sign(dy) * 5; dy = f.at - p.clientY; going = null; f.start = Y;
    }
    // One swipe never gets further than the next scene, however long it is.
    const low = scenes[f.lo], high = scenes[f.hi], a = f.lo === f.base ? low.from : low.to, b = f.hi === f.base ? high.to : high.from;
    const own = scenes[f.base], inside = own && own.to > own.from, seg = scenes[dy > 0 ? f.hi : f.base < 0 ? f.hi : f.base], y = f.start + dy * (f.give = inside ? 1 : seg.give);
    f.y = y > b ? b + (y - b) * .1 : y < a ? a + (y - a) * .1 : y; f.y = Math.max(0, f.y);
    f.trail.push([e.timeStamp, f.y]); while (f.trail.length > 2 && e.timeStamp - f.trail[0][0] > 90) f.trail.shift();
  }
  function up(e) {
    drop(); const f = finger; if (!f) return; finger = null; if (!f.own) { if (f.stopped && e.cancelable) e.preventDefault(); return; }
    const [first, last] = [f.trail[0], f.trail[f.trail.length - 1]], ms = last[0] - first[0];
    settle(f, e.type === 'touchcancel' || ms < 4 || e.timeStamp - last[0] > 80 ? 0 : (last[1] - first[1]) / ms * 1000);
  }
}
/** The finger is gone: on to the next scene, or back to the one it came from. */
function settle(f, v) {
  Y = f.y; const net = (f.y - f.start) / f.give, dir = Math.abs(v) > 90 ? Math.sign(v) : Math.abs(net) > 60 ? Math.sign(net) : 0, s = scenes[f.base];
  if (s && s.to - s.from > 4 && Y > s.from && Y < s.to) {
    // In a part to read it rolls out the way it does everywhere on the iPhone.
    const goal = clamp(Y + v * .5, s.from, s.to), left = goal - Y; if (Math.abs(v) < 40) return;
    if (Math.abs(left) > 80 || Math.abs(v) < 500) { going = { free: clamp(left / v, .07, .5), goal }; return; }
  }
  let i = dir > 0 ? f.hi : dir < 0 ? f.lo : -1; if (f.base >= 0 && dir * net <= 0) i = f.base;
  if (i < 0) i = Math.abs(scenes[f.hi].from - Y) < Math.abs(Y - scenes[f.lo].to) ? f.hi : f.lo;
  // Swiped again while it plays: a little quicker, please.
  play(i, v, f.was && f.was.to === i ? (scenes[i].name === 'calm' ? 1.4 : 2.6) : 1);
}
/** Shows one film sliding up after the other, along with the finger; [s] as in [along]. */
const reels = new Set();
function reel(s) {
  if (Math.abs(s - Math.round(s)) < .002) s = Math.round(s); const from = Math.floor(s), to = Math.ceil(s);
  films.forEach((v, n) => {
    const near = n === from || n === to;
    if (near !== reels.has(n)) {
      if (near) { reels.add(n); load(n); try { v.currentTime = 0; } catch {} v.play().catch(() => {}); } else { reels.delete(n); v.pause(); }
      v.style.visibility = canItems[n].style.visibility = near ? 'visible' : 'hidden';
    }
    if (!near) return; const d = n - s;
    v.style.transform = `translateY(${(d * 100.6).toFixed(2)}%)`;
    canItems[n].style.opacity = clamp(1 - Math.abs(d) * 2.3); canItems[n].style.transform = `translateY(${(d * 76).toFixed(1)}px)`;
  });
}
