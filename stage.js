/* The full screen player. Three ways to look at a song (cover, record, wall of art), a panel with
   the transcript, the queue or the sound settings, and drawings that move with the real music. */

const SCENES = [['cover', 'Cover'], ['record', 'Record'], ['wall', 'Art wall']];
const STAGE = { scene: 'cover', panel: small() ? '' : 'queue', ...load('jbStage', {}) };
const setHTML = (el, html) => { if (el && el.lastHTML !== html) { el.lastHTML = html; el.innerHTML = html; } };

/* ---------- the colour of a picture ---------- */
const tints = new Map();
async function tintOf(url) {
  if (tints.has(url)) return tints.get(url);
  let tint = [42, 60];
  try {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 36;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 36, 36);
    const px = g.getImageData(0, 0, 36, 36).data, bins = new Float32Array(24), sat = new Float32Array(24);
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i] / 255, gr = px[i + 1] / 255, b = px[i + 2] / 255, hi = Math.max(r, gr, b), lo = Math.min(r, gr, b), d = hi - lo;
      if (d < 0.12) continue;
      const h = ((hi === r ? (gr - b) / d + 6 : hi === gr ? (b - r) / d + 2 : (r - gr) / d + 4) % 6) * 60;
      const k = Math.floor(h / 15) % 24, w = (d / hi) * hi;
      bins[k] += w; sat[k] += (d / hi) * w;
    }
    const best = bins.indexOf(Math.max(...bins));
    tint = bins[best] > 6 ? [best * 15 + 7, Math.round(Math.min(90, 45 + (sat[best] / bins[best]) * 50))] : [40, 12];
  } catch (e) {}
  tints.set(url, tint);
  return tint;
}
let tinted = '';
async function wearColour(url) {
  tinted = url;
  const [h, s] = await tintOf(url);
  if (tinted !== url) return;
  document.documentElement.style.setProperty('--art-h', h);
  document.documentElement.style.setProperty('--art-s', s + '%');
  paintWaves();
}

/* ---------- the song's waveform, which is also the seek bar ---------- */
let wavePos = 0;
const waveBar = () => '<span class="wave"><canvas></canvas><input class="seekbar" type="range" min="0" max="1000" value="0" aria-label="Seek"></span>';
function paintWaves(pos = wavePos) {
  wavePos = pos;
  $$('.wave canvas').forEach((c) => {
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    const k = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    const g = c.getContext('2d'), look = getComputedStyle(c), s = scanOf(JB.current);
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    const step = h > 40 ? 5 : 4, bar = step - 2, n = Math.floor(w / step);
    for (let i = 0; i < n; i++) {
      const p = s ? s.peaks[Math.floor((i / n) * s.peaks.length)] / 255 : 0;
      const high = Math.max(3, p * (h - 2));
      const at = (i + 1) / n;
      g.globalAlpha = at <= pos ? 1 : 0.28;
      g.fillStyle = at <= pos ? look.caretColor : look.color;
      g.beginPath(); g.roundRect(i * step, (h - high) / 2, bar, high, bar / 2); g.fill();
    }
  });
}
addEventListener('resize', () => paintWaves());

/* ---------- building and refreshing the screen ---------- */
function openFull() {
  if (!JB.current) return;
  const full = $('#full');
  if (full.classList.contains('on')) return;
  full.classList.add('on');
  history.pushState({ full: true }, '');
  paintStage();
  requestAnimationFrame(paintFrame);
}
function closeFull() { $('#full').classList.remove('on'); }
function stagePanel(name) {
  STAGE.panel = STAGE.panel === name && $('#full').classList.contains('on') ? '' : name;
  save('jbStage', STAGE);
  if ($('#full').classList.contains('on')) paintStage(); else openFull();
}
function artWall() {
  const list = shuffled(coloured(pictures()));
  if (!list.length) return '';
  const cols = small() ? 3 : 6;
  return Array.from({ length: cols }, (_, c) => {
    const own = Array.from({ length: Math.min(7, list.length) }, (_, i) => list[(c * 7 + i) % list.length]);
    const imgs = own.map((i) => `<img src="${i.url}" alt="" loading="lazy" decoding="async">`).join('');
    return `<div class="wall-col" style="animation-duration:${70 + c * 9}s;${c % 2 ? 'animation-direction:reverse' : ''}">${imgs}${imgs}</div>`;
  }).join('');
}
function panelHTML(t) {
  if (STAGE.panel === 'words') {
    return JB.words[t.id] ? `<div class="karaoke big" data-id="${t.id}">${linesHTML(t.id)}</div>
      <button class="pill" data-act="go" data-go="words-${t.id}">Edit or time the lines</button>`
      : `<div class="st-empty">${ICONS.words}<h3>No transcript yet</h3><p>Type it, paste it or load a .lrc file, and the lines light up as they are sung.</p><button class="pill" data-act="go" data-go="words-${t.id}">Add transcript</button></div>`;
  }
  if (STAGE.panel === 'sound') return soundHTML();
  if (STAGE.panel === 'queue') return queueHTML();
  return '';
}
function paintStage() {
  const full = $('#full'), t = byId(JB.current);
  if (!full.classList.contains('on')) return;
  if (!t) return closeFull();
  if (!$('.st-foot', full)) {
    full.innerHTML = `
      <div class="st-back" aria-hidden="true"></div><div class="st-wall" aria-hidden="true"></div><div class="st-shade" aria-hidden="true"></div><canvas id="viz" aria-hidden="true"></canvas>
      <header class="st-top"><button class="ctl" data-act="closeFull" title="Close">${ICONS.down}</button><p class="st-from"></p><div class="st-scenes"></div><button class="ctl st-more" data-act="menu" title="More options">${ICONS.dots}</button></header>
      <div class="st-main"><div class="st-art"></div><section class="st-panel"><nav class="st-tabs"></nav><div class="st-body"></div></section></div>
      <footer class="st-foot"><div class="st-title"></div><div class="st-seek"><span class="t-cur"></span>${waveBar()}<span class="t-dur"></span></div><div class="st-btns"></div><div class="st-extra"></div></footer>`;
  }
  const url = artSrc(t.id), playing = !audio.paused;
  full.dataset.scene = STAGE.scene; full.dataset.panel = STAGE.panel;
  full.classList.toggle('playing', playing);
  setHTML($('.st-from'), `<small>Playing from</small>${esc(nameOf(JB.context || 'all'))}`);
  setHTML($('.st-scenes'), SCENES.map(([k, n]) => `<button class="${STAGE.scene === k ? 'on' : ''}" data-act="scene" data-name="${k}">${n}</button>`).join(''));
  $('.st-more').dataset.id = t.id;
  $('.st-back').style.backgroundImage = `url("${url}")`;
  if (STAGE.scene === 'wall' && !$('.st-wall').children.length) $('.st-wall').innerHTML = artWall();
  const art = $('.st-art'), was = art.lastHTML;
  setHTML(art, STAGE.scene === 'record'
    ? `<div class="st-disc"><i style="background-image:url('${url}')"></i></div>`
    : `<img class="st-cover" src="${url}" alt="" data-act="scene" data-name="record" onload="this.style.setProperty('--ar',this.naturalWidth/this.naturalHeight)">`);
  if (was !== art.lastHTML) { art.classList.remove('in'); void art.offsetWidth; art.classList.add('in'); }
  setHTML($('.st-tabs'), [['words', 'Transcript'], ['queue', 'Up next'], ['sound', 'Sound']].map(([k, n]) => `<button class="${STAGE.panel === k ? 'on' : ''}" data-act="panel" data-name="${k}">${n}</button>`).join(''));
  const body = $('.st-body');
  /* leave a slider alone while it is being dragged */
  if (!body.contains(document.activeElement) || !document.activeElement.matches('input:active')) setHTML(body, panelHTML(t));
  setHTML($('.st-title'), `<div><h2>${esc(t.name)}</h2><p>${t.artist ? `<a href="${hrefOf('artist:' + t.artist)}">${esc(t.artist)}</a>` : esc(subOf(t))}${t.album ? ` · <a href="${hrefOf('album:' + albumKey(t))}">${esc(t.album)}</a>` : ''}</p></div>${likeButton(t.id)}`);
  setHTML($('.st-btns'), `
    <button class="ctl ${JB.shuffle ? 'active' : ''}" data-act="shuffle" title="Shuffle (S)">${ICONS.shuffle}</button>
    <button class="ctl" data-act="prev" title="Previous (P)">${ICONS.prev}</button>
    <button class="play-main" data-act="toggle" title="Play or pause (space)">${playing ? ICONS.pause : ICONS.play}</button>
    <button class="ctl" data-act="next" title="Next (N)">${ICONS.next}</button>
    <button class="ctl ${JB.repeat ? 'active' : ''}" data-act="repeat" title="${REPEAT[JB.repeat]}">${JB.repeat === 'one' ? ICONS.repeatOne : ICONS.repeat}</button>`);
  const sleeping = JB.sleepAt === 'song' ? 'After this song' : JB.sleepAt ? Math.max(1, Math.ceil((JB.sleepAt - Date.now()) / 60000)) + ' min' : 'Sleep';
  setHTML($('.st-extra'), `
    <button class="${STAGE.panel === 'words' ? 'on' : ''}" data-act="panel" data-name="words">${ICONS.words}<span>Transcript</span></button>
    <button class="${STAGE.panel === 'queue' ? 'on' : ''}" data-act="panel" data-name="queue">${ICONS.queue}<span>Up next</span></button>
    <button class="${STAGE.panel === 'sound' ? 'on' : ''}" data-act="panel" data-name="sound">${ICONS.sliders}<span>Sound</span></button>
    <button class="${JB.sleepAt ? 'on' : ''}" data-act="sleep">${ICONS.moon}<span>${sleeping}</span></button>`);
  const d = audio.duration || t.dur;
  $$('.t-cur', full).forEach((el) => { el.textContent = fmtT(audio.currentTime); });
  $$('.t-dur', full).forEach((el) => { el.textContent = fmtT(d); });
  paintWaves(d ? audio.currentTime / d : 0);
  followWords(audio.currentTime);
}

/* ---------- drawings that follow the music ---------- */
const level = new Float32Array(SCAN.bands);
let beat = 0, drawn = 0;
function listen(dt) {
  const s = scanOf(JB.current), frame = Math.floor(audio.currentTime * SCAN.fps) * SCAN.bands;
  for (let i = 0; i < SCAN.bands; i++) {
    const want = s && !audio.paused ? (s.bands[frame + i] || 0) / 255 : 0;
    level[i] += (want - level[i]) * Math.min(1, dt * (want > level[i] ? 22 : 6));
  }
  const low = (level[1] + level[2] + level[3]) / 3;
  beat += (low - beat) * Math.min(1, dt * 14);
}
function paintFrame(now) {
  const full = $('#full');
  if (!full.classList.contains('on')) return;
  requestAnimationFrame(paintFrame);
  const dt = Math.min(0.1, (now - drawn) / 1000); drawn = now;
  const c = $('#viz');
  if (!c || document.hidden) return;
  const g = c.getContext('2d'), w = innerWidth, h = innerHeight, k = Math.min(small() ? 1.5 : 1.25, devicePixelRatio || 1);
  if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
  if (!FX.on) return;
  listen(dt);
  full.style.setProperty('--beat', beat.toFixed(3));
  const css = document.documentElement.style, hue = +css.getPropertyValue('--art-h') || 42, sat = css.getPropertyValue('--art-s') || '60%';
  g.globalCompositeOperation = 'lighter';
  const disc = STAGE.scene === 'record' && $('.st-disc');
  if (disc && disc.offsetWidth) {
    /* a crown of light around the record */
    const r = disc.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, base = disc.offsetWidth / 2 + 9, n = SCAN.bands * 4;
    g.lineCap = 'round'; g.lineWidth = Math.max(2, base / 62);
    for (let i = 0; i < n; i++) {
      const half = n / 2, a = (i / n) * Math.PI * 2 - Math.PI / 2, band = ((i < half ? i : n - 1 - i) / half) * (SCAN.bands - 1);
      const lo = Math.floor(band), v = level[lo] + ((level[lo + 1] ?? level[lo]) - level[lo]) * (band - lo);
      const far = base + 3 + v * v * base * 0.42;
      g.strokeStyle = `hsl(${hue + band * 2} ${sat} ${58 + v * 22}% / ${0.3 + v * 0.6})`;
      g.beginPath(); g.moveTo(x + Math.cos(a) * base, y + Math.sin(a) * base); g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); g.stroke();
    }
    return;
  }
  /* silk ribbons across the lower half, each following its own part of the sound */
  const floor = h * 0.76, wide = Math.min(1, 0.35 + w / 1500);
  for (let r = 0; r < 4; r++) {
    const from = r * 5, amp = h * (0.1 + r * 0.015) * wide, t = now / 1000;
    g.beginPath();
    for (let x = 0; x <= w + 10; x += 10) {
      const u = x / w, pos = from + u * 7 * wide, lo = Math.floor(pos), f = pos - lo, v = level[lo] + ((level[lo + 1] ?? 0) - level[lo]) * f * f * (3 - 2 * f);
      const y = floor + Math.sin(u * (5 + r * 1.7) * wide + t * (0.35 + r * 0.12) + r * 1.9) * amp * (0.35 + v * 1.15) - v * h * 0.09 * wide;
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    const loud = level[from + 3];
    g.strokeStyle = `hsl(${hue + r * 16 - 20} ${sat} 68% / ${0.22 + loud * 0.5})`; g.lineWidth = 1.5 + loud * 2; g.stroke();
    g.lineTo(w + 10, h); g.lineTo(0, h); g.closePath();
    const fill = g.createLinearGradient(0, floor - amp, 0, h);
    fill.addColorStop(0, `hsl(${hue + r * 16 - 20} ${sat} 55% / ${0.05 + loud * 0.13})`); fill.addColorStop(1, 'transparent');
    g.fillStyle = fill; g.fill();
  }
}
