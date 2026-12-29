/* Decoration: banners, drifting art, petals, butterflies and the opening.
   Nothing here is needed to play music, and the Effects button turns the motion off. */

const calmPref = matchMedia('(prefers-reduced-motion: reduce)');
const FX = { on: load('jbFx', !calmPref.matches) };
const rand = (a, b) => a + Math.random() * (b - a);

/* a new shuffle each visit, the same one while the app stays open */
const SEED = Math.floor(Math.random() * 1e9);
const mix = (s) => [...s].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, SEED);
const shuffled = (list) => [...list].sort((a, b) => mix(a.f) - mix(b.f));
const coloured = (list) => list.filter((i) => !i.bw);
const artImg = (i) => `<img class="${i.wide ? 'w' : ''}" src="${i.url}" alt="" decoding="async">`;
function bannerSet() {
  let set = [];
  if (JB.view === 'ep') set = pictures({ ep: +JB.arg || 1 });
  else if (JB.view === 'gallery' && castById(JB.arg)) set = pictures({ who: JB.arg });
  if (set.length < 4) set = pictures();
  const bright = coloured(set);
  return shuffled(bright.length >= 4 ? bright : set).slice(0, 14);
}

/* a row of pictures that slides past for ever; the delay keeps it from jumping when the page redraws */
function drift(list, seconds, back) {
  if (!list.length) return '';
  let row = list.slice();
  while (row.length < 8) row = row.concat(list);
  const imgs = row.map(artImg).join('');
  const at = (performance.now() / 1000) % seconds;
  return `<div class="drift" aria-hidden="true"><div class="drift-track ${back ? 'back' : ''}" style="animation-duration:${seconds}s;animation-delay:-${at.toFixed(2)}s">${imgs}${imgs}</div></div>`;
}

function filmStrips(set) {
  const all = shuffled(pictures());
  if (!all.length) return '';
  const start = set ? Math.floor(all.length / 2) : 0;
  /* colour leads: the top row is all colour, the row below mixes in the ink pages */
  const bright = coloured(all).length ? coloured(all) : all, half = set ? Math.floor(bright.length / 2) : 0;
  const top = Array.from({ length: Math.min(12, bright.length) }, (_, k) => bright[(half + k) % bright.length]);
  const spare = bright.filter((i) => !top.includes(i)), ink = all.filter((i) => i.bw);
  const rest = Array.from({ length: 12 }, (_, k) => (k % 2 ? ink[(start + k) % ink.length] : spare[k % spare.length])).filter(Boolean);
  const low = rest.length ? [...new Set(rest)] : all;
  const under = Array.from({ length: Math.min(12, low.length) }, (_, k) => low[k]);
  return `<section class="strips" aria-hidden="true">${drift(top, 80)}${drift(under, 95, true)}</section>`;
}

/* five slanted panels that open up as you point at them */
function panelWall() {
  const chosen = withPictures().length ? withPictures().map((c) => ({ url: portraitOf(c.id), name: c.name, id: c.id }))
    : pictures().map((i) => ({ url: i.url, name: '' }));
  const from = SEED % Math.max(1, chosen.length);
  const five = Array.from({ length: Math.min(5, chosen.length) }, (_, k) => chosen[(from + k) % chosen.length]);
  return `<section class="panels">${five.map((p) => `<figure ${p.id ? `data-act="go" data-go="who-${p.id}"` : ''} style="background-image:url('${p.url}')"><figcaption>${esc(p.name.replace('The ', '').replace(' Family', ''))}</figcaption></figure>`).join('')}</section>`;
}

/* a wide banner with one big picture slowly moving behind the words */
function feature(title, sub, n) {
  const all = shuffled(pictures());
  const wide = all.filter((i) => i.wide);
  const bright = coloured(wide);
  const pool = bright.length > 1 ? bright : wide.length > 1 ? wide : all;
  if (!pool.length) return '';
  const img = pool[n % pool.length];
  return `<section class="feature ${n % 2 ? 'right' : ''}" aria-hidden="true">
    <span class="feature-art" style="background-image:url('${img.url}')"></span>
    <div><p>${sub}</p><h2>${title}</h2></div>
    ${Array.from({ length: 6 }, (_, k) => `<i class="spark" style="left:${8 + k * 16}%;animation-delay:-${k * 1.3}s">${butterflyParticleSvg()}</i>`).join('')}
  </section>`;
}

const nameBand = (name) => `<span class="name-band" aria-hidden="true"><span>${`${esc(name)} ◆ `.repeat(6)}</span></span>`;

/* two more pictures fanned out behind the main portrait */
function fans(c) {
  const own = coloured(pictures({ who: c.id })).filter((i) => !i.wide);
  const extra = own.length >= 2 ? own : coloured(shuffled(pictures())).filter((i) => !i.wide);
  return shuffled(extra).slice(0, 2).map((i, k) => `<span class="fan f${k + 1}" aria-hidden="true"><img src="${i.url}" alt=""></span>`).join('');
}

/* the framed picture at the foot of the sidebar */
let sideAt = 0;
function sideArtSet() { return shuffled(coloured(pictures())).filter((i) => !i.wide); }
function sideArt() {
  const set = sideArtSet();
  if (!set.length) return '';
  return `<figure class="side-art" aria-hidden="true"><img src="${set[sideAt % set.length].url}" alt=""></figure>`;
}
setInterval(() => {
  const el = $('.side-art img');
  const set = sideArtSet();
  if (!el || !FX.on || document.hidden || !set.length) return;
  sideAt++;
  el.classList.add('out');
  setTimeout(() => { el.src = set[sideAt % set.length].url; el.classList.remove('out'); }, 600);
}, 9000);

/* ---------- entrances: run after every redraw, animate only when you change page ---------- */
let watcher = null;
function decorate() {
  $('#side').insertAdjacentHTML('beforeend', sideArt());
  const view = $('#view');
  if (!JB.fresh) return;
  JB.fresh = false;
  if (watcher) watcher.disconnect();
  if (!FX.on || !('IntersectionObserver' in window)) return;
  view.classList.add('fresh');
  setTimeout(() => view.classList.remove('fresh'), 1600);
  watcher = new IntersectionObserver((seen) => seen.forEach((s) => {
    if (!s.isIntersecting) return;
    s.target.classList.replace('waiting', 'rise');
    watcher.unobserve(s.target);
  }), { root: view, rootMargin: '0px 0px -30px 0px' });
  $$('#view > *').forEach((el) => { el.classList.add('waiting'); watcher.observe(el); });
}

/* ---------- petals, butterflies and fragments over everything ---------- */
function buildSky() {
  const sky = $('#sky');
  if (!FX.on) { sky.innerHTML = ''; return; }
  const few = small();
  const many = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');
  sky.innerHTML =
    many(few ? 9 : 22, (i) => `<i class="petal ${i % 3 ? '' : 'rose'}" style="left:${rand(0, 100).toFixed(1)}%;--s:${rand(7, 14).toFixed(0)}px;--drift:${rand(-90, 120).toFixed(0)}px;animation-duration:${rand(11, 22).toFixed(1)}s;animation-delay:-${rand(0, 22).toFixed(1)}s"></i>`)
    + many(few ? 3 : 6, (i) => `<i class="moth ${i % 2 ? 'left' : ''}" style="top:${rand(8, 82).toFixed(0)}%;--s:${rand(26, 44).toFixed(0)}px;--rise:${rand(-160, 120).toFixed(0)}px;animation-duration:${rand(18, 34).toFixed(1)}s;animation-delay:-${rand(0, 34).toFixed(1)}s"><b>${butterflyParticleSvg()}</b></i>`)
    + many(few ? 3 : 7, (i) => `<i class="kakera" style="${i % 2 ? 'right' : 'left'}:${rand(0, 9).toFixed(1)}%;top:${rand(6, 85).toFixed(0)}%;--s:${rand(12, 30).toFixed(0)}px;animation-duration:${rand(9, 17).toFixed(1)}s;animation-delay:-${rand(0, 17).toFixed(1)}s"></i>`);
}

/* a little flight of butterflies from wherever you press */
function burst(x, y) {
  if (!FX.on || !Element.prototype.animate) return;
  for (let i = 0; i < 9; i++) {
    const el = document.createElement('i');
    el.className = 'burst';
    el.innerHTML = butterflyParticleSvg();
    el.style.left = x + 'px'; el.style.top = y + 'px';
    document.body.appendChild(el);
    const a = (Math.PI * 2 * i) / 9 + rand(-.3, .3), d = rand(45, 110);
    el.animate([
      { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d - 9}px,${Math.sin(a) * d - 40}px) rotate(${rand(-40, 40)}deg) scale(1)`, opacity: 0 },
    ], { duration: rand(600, 950), easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => el.remove();
  }
}

/* ---------- the opening, once each time you open the app ---------- */
async function opening() {
  if (!FX.on || sessionStorage.getItem('jbOpened')) return;
  const set = withPictures().length ? withPictures().map((c) => portraitOf(c.id)) : pictures().map((i) => i.url);
  if (!set.length) return;
  sessionStorage.setItem('jbOpened', '1');
  const from = SEED % set.length;
  const five = Array.from({ length: 5 }, (_, k) => set[(from + k) % set.length]);
  /* have the pictures ready before the curtain goes up, but never wait long */
  const ready = Promise.all(five.map((u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); }));
  await Promise.race([ready, new Promise((res) => setTimeout(res, 1200))]);
  const el = document.createElement('div');
  el.id = 'intro';
  el.innerHTML = `<div class="intro-panels">${five.map((u, k) => `<span style="background-image:url('${u}');animation-delay:${k * 90}ms"></span>`).join('')}</div>
    <div class="intro-title">${butterflyParticleSvg()}<h1>Jukebox</h1><p>The Golden Board</p></div>`;
  document.body.appendChild(el);
  const leave = () => { el.classList.add('gone'); setTimeout(() => el.remove(), 700); };
  el.onclick = leave;
  setTimeout(() => { if (el.isConnected) { burst(innerWidth / 2, innerHeight / 2); leave(); } }, 2600);
}

/* ---------- on and off ---------- */
function applyFx() {
  document.documentElement.classList.toggle('calm', !FX.on);
  $('#fxBtn').textContent = FX.on ? 'Effects on' : 'Effects off';
  $('#fxBtn').setAttribute('aria-pressed', String(FX.on));
  if (!FX.on) $$('.waiting').forEach((el) => el.classList.remove('waiting'));
  buildSky();
}
ACTIONS.effects = () => { FX.on = !FX.on; save('jbFx', FX.on); applyFx(); toast(FX.on ? 'Effects on' : 'Effects off'); };

function initFx() {
  document.body.insertAdjacentHTML('beforeend', '<div id="sky" aria-hidden="true"></div>');
  applyFx();
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-act=play],[data-act=playKey],[data-act=shuffleAll],[data-act=like],[data-act=mood],[data-act=theme],#pToggle')) burst(e.clientX, e.clientY);
  });
  let wasSmall = small();
  addEventListener('resize', () => { if (small() !== wasSmall) { wasSmall = small(); buildSky(); } });
}

/* the opening waits for the pictures */
async function start() {
  initFx();
  await init();
  opening();
}
start();
