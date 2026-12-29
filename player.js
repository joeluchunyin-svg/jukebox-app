/* Playback: two decks (so songs can melt into each other), the play order, sound shaping
   and the listening diary. The full screen player that sits on top of this is in stage.js. */

const decks = [$('#audio'), $('#audio2')];
let audio = decks[0];

/* ---------- sound settings ---------- */
const BANDS = [60, 150, 350, 800, 1800, 4000, 8000, 14000];
const PRESETS = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0], Bass: [7, 5, 2, 0, 0, 0, 1, 2], Voice: [-3, -2, 0, 3, 4, 3, 1, 0], Piano: [1, 2, 1, 0, 2, 3, 2, 2],
  Rock: [5, 3, -1, -2, 0, 3, 4, 5], Dance: [6, 5, 1, -1, 0, 2, 4, 4], Orchestra: [3, 2, 0, 0, -1, 1, 3, 4], Soft: [2, 2, 1, 0, -2, -3, -4, -5],
};
/* speed, how much echo, whether the pitch stays put */
const MODES = {
  normal: { name: 'Normal', rate: 1, wet: 0, keep: true },
  nightcore: { name: 'Nightcore', rate: 1.25, wet: 0, keep: false },
  slowed: { name: 'Slowed + reverb', rate: 0.84, wet: 0.5, keep: false },
  hall: { name: 'Chapel', rate: 1, wet: 0.45, keep: true },
};
const SOUND = { preset: 'Flat', eq: PRESETS.Flat.slice(), mode: 'normal', fade: 0, level: false, rate: 1, ...load('jbSound', {}) };
if (!MODES[SOUND.mode]) SOUND.mode = 'normal';
/* phones made by Apple ignore volume changes from a page */
const canFade = (() => { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; })();

/* The equalizer and echo need the music to run through Web Audio. That is only switched on when
   one of them is used, because some phones pause such audio when the screen locks. */
const graph = { ctx: null };
function buildGraph() {
  if (graph.ctx) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const input = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver(), limit = ctx.createDynamicsCompressor();
  const bands = BANDS.map((f, i) => {
    const b = ctx.createBiquadFilter();
    b.type = i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking';
    b.frequency.value = f; b.Q.value = 0.9;
    return b;
  });
  const n = Math.floor(ctx.sampleRate * 3), tail = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = tail.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  hall.buffer = tail;
  limit.threshold.value = -3; limit.ratio.value = 12; limit.knee.value = 4; limit.attack.value = 0.003;
  decks.forEach((d) => ctx.createMediaElementSource(d).connect(input));
  bands.reduce((from, to) => { from.connect(to); return to; }, input).connect(dry);
  bands[bands.length - 1].connect(hall); hall.connect(wet);
  dry.connect(limit); wet.connect(limit); limit.connect(ctx.destination);
  Object.assign(graph, { ctx, input, dry, wet, bands });
}
function applySound() {
  const mode = MODES[SOUND.mode];
  if (SOUND.eq.some(Boolean) || mode.wet) buildGraph();
  if (graph.ctx) {
    const now = graph.ctx.currentTime;
    graph.bands.forEach((b, i) => b.gain.setTargetAtTime(SOUND.eq[i], now, 0.05));
    graph.input.gain.setTargetAtTime(Math.pow(10, -Math.max(0, ...SOUND.eq) / 28), now, 0.05);
    graph.dry.gain.setTargetAtTime(1 - mode.wet * 0.35, now, 0.05);
    graph.wet.gain.setTargetAtTime(mode.wet, now, 0.05);
    graph.ctx.resume();
  }
  decks.forEach((d) => {
    d.preservesPitch = d.webkitPreservesPitch = mode.keep;
    d.defaultPlaybackRate = d.playbackRate = SOUND.rate * mode.rate;
  });
}
function saveSound() { save('jbSound', SOUND); applySound(); setVolume(); }

/* ---------- volume and fades ---------- */
function setVolume() {
  decks.forEach((d) => { d.volume = Math.max(0, Math.min(1, JB.vol * (d.fadeAt ?? 1) * (SOUND.level ? d.gainFor ?? 1 : 1))); });
}
function glide(deck, to, secs, done) {
  clearInterval(deck.timer);
  const from = deck.fadeAt ?? 1, began = performance.now();
  deck.timer = setInterval(() => {
    const k = Math.min(1, (performance.now() - began) / (secs * 1000));
    deck.fadeAt = from + (to - from) * Math.sin((k * Math.PI) / 2);
    setVolume();
    if (k === 1) { clearInterval(deck.timer); if (done) done(); }
  }, 50);
}
/* put a song on a deck; with a fade the other deck keeps playing underneath until it is gone */
function cue(t, { fade = 0, at = 0, hold = false } = {}) {
  const old = audio;
  if (fade && !old.paused) {
    audio = decks.find((d) => d !== old);
    audio.fadeAt = 0;
    glide(old, 0, fade, () => old.pause());
    glide(audio, 1, fade);
  } else {
    decks.forEach((d) => { clearInterval(d.timer); d.fadeAt = 1; if (d !== audio) d.pause(); });
  }
  audio.gainFor = JB.feel[t.id]?.[0] ?? 1;
  audio.preload = 'metadata';
  audio.src = t.url;
  fixDuration(audio, at);
  applySoundIfPlaying(hold);
  setVolume();
  if (!hold) audio.play().catch(() => {});
}
/* audio contexts may only start after a press, so a song that is merely waiting leaves them alone */
function applySoundIfPlaying(hold) { if (!hold) applySound(); }
/* some files report no duration until you seek past the end once */
function fixDuration(a, at = 0) {
  a.measuring = false;
  if (a.metaWait) a.removeEventListener('loadedmetadata', a.metaWait);
  a.metaWait = () => {
    a.metaWait = null;
    if (isFinite(a.duration)) { if (at) a.currentTime = at; return; }
    /* while it measures, the jump to the end must not count as the song finishing */
    a.measuring = true;
    const back = () => {
      a.removeEventListener('timeupdate', back); a.removeEventListener('ended', back);
      a.addEventListener('seeked', () => { a.measuring = false; if (going && a.paused) a.play().catch(() => {}); }, { once: true });
      const going = !a.paused || a.ended;
      a.currentTime = at;
    };
    a.addEventListener('timeupdate', back); a.addEventListener('ended', back);
    a.currentTime = 1e10;
  };
  a.addEventListener('loadedmetadata', a.metaWait, { once: true });
}

/* ---------- play order: one list you can see and rearrange ---------- */
const mixUp = (list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const asLine = (ids) => ids.map((id) => ({ id }));
function setLine(ctx, id) {
  JB.context = ctx === 'all' ? '' : ctx;
  let ids = songsOf(JB.context || 'all');
  if (!ids.includes(id)) ids = [id, ...ids];
  if (JB.shuffle) { JB.line = asLine([id, ...mixUp(ids.filter((x) => x !== id))]); JB.at = 0; }
  else { JB.line = asLine(ids); JB.at = ids.indexOf(id); }
  const key = JB.context || 'all';
  JB.places = [key, ...JB.places.filter((k) => k !== key)].slice(0, 12);
  save('jbPlaces', JB.places);
}
/* keep the current song and what you queued, redo the rest */
function setShuffle(on) {
  JB.shuffle = on;
  saveSettings();
  const now = JB.line[JB.at];
  if (!now) return;
  const queued = JB.line.slice(JB.at + 1).filter((x) => x.q);
  const ids = songsOf(JB.context || 'all');
  if (on) { JB.line = [now, ...queued, ...asLine(mixUp(ids.filter((x) => x !== now.id)))]; JB.at = 0; }
  else {
    const i = ids.indexOf(now.id);
    JB.line = [...asLine(ids.slice(0, Math.max(0, i))), now, ...queued, ...asLine(ids.slice(i + 1))];
    JB.at = Math.max(0, i);
  }
}
function addNext(ids) { JB.line.splice(JB.at + 1, 0, ...ids.map((id) => ({ id, q: true }))); afterLine(); }
function addLast(ids) {
  let i = JB.at + 1;
  while (JB.line[i]?.q) i++;
  JB.line.splice(i, 0, ...ids.map((id) => ({ id, q: true })));
  afterLine();
}
function afterLine() {
  if (!JB.current && JB.line.length) { JB.at = 0; begin(); return; }
  saveNow(); renderPlayback();
}
function saveNow() {
  if (!JB.current) return;
  const from = Math.max(0, JB.at - 50);
  save('jbNow', { line: JB.line.slice(from, from + 400), at: JB.at - from, ctx: JB.context, time: Math.floor(audio.currentTime || 0) });
}

/* ---------- playing ---------- */
function begin(opts = {}) {
  const t = byId(JB.line[JB.at]?.id);
  if (!t) return;
  JB.current = t.id;
  JB.lastTime = opts.at || 0; JB.heard = 0; JB.counted = false;
  if (!opts.hold) {
    JB.recent = [t.id, ...JB.recent.filter((x) => x !== t.id)].slice(0, 30);
    save('jbRecent', JB.recent);
  }
  cue(t, opts);
  setMediaInfo(t);
  renderPlayback();
  paintTime(opts.at || 0, t.dur);
  wantScan(t);
  saveNow();
  if (JB.view === 'words' && !JB.arg) render();
}
function play(id, ctx) {
  if (!byId(id)) return;
  if (ctx !== undefined) setLine(ctx, id);
  else {
    const i = JB.line.findIndex((x, n) => x.id === id && n >= JB.at);
    if (i >= 0) JB.at = i; else { JB.line.splice(JB.at + 1, 0, { id, q: true }); JB.at++; }
  }
  begin();
}
function playKey(key, mixed) {
  const ids = songsOf(key);
  if (!ids.length) return toast('Add some songs first');
  if (mixed !== undefined) { JB.shuffle = mixed; saveSettings(); }
  play(ids[JB.shuffle ? Math.floor(Math.random() * ids.length) : 0], key);
}
function toggle() {
  if (!JB.current) { playKey('all'); return; }
  if (audio.paused) { applySound(); audio.play().catch(() => {}); }
  else decks.forEach((d) => { clearInterval(d.timer); d.pause(); d.fadeAt = 1; });
  setVolume();
}
/* auto: the song ran out by itself */
function step(dir, auto, fade) {
  if (!JB.line.length) return;
  if (auto && JB.repeat === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); JB.heard = 0; JB.counted = false; return; }
  let to = JB.at + dir;
  if (to >= JB.line.length) {
    if (auto && JB.repeat !== 'all') { renderPlayback(); return; }
    JB.line = JB.line.map((x) => ({ id: x.id }));
    if (JB.shuffle) JB.line = mixUp(JB.line);
    to = 0;
  }
  JB.at = to < 0 ? JB.line.length - 1 : to;
  begin({ fade });
}
const next = () => step(1);
const prev = () => { if (audio.currentTime > 3) { audio.currentTime = 0; } else step(-1); };
function seekTo(f) { if (isFinite(audio.duration)) { audio.currentTime = f * audio.duration; paintTime(audio.currentTime, audio.duration); } }

const today = (back = 0) => { const d = new Date(Date.now() - back * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function onTime(e) {
  if ((e && e.target !== audio) || audio.measuring) return;
  const c = audio.currentTime, d = audio.duration;
  const delta = c - JB.lastTime;
  JB.lastTime = c;
  if (!audio.paused && delta > 0 && delta < 1.5 && JB.current) {
    const s = JB.stats[JB.current] = JB.stats[JB.current] || { plays: 0, secs: 0 };
    s.secs += delta; JB.heard += delta; JB.unsaved += delta;
    JB.days[today()] = (JB.days[today()] || 0) + delta;
    /* a play counts once you have really listened to it */
    if (!JB.counted && JB.heard >= Math.min(30, (d || 60) / 2)) { JB.counted = true; s.plays += 1; s.last = Date.now(); save('jbStats', JB.stats); }
    if (JB.unsaved > 10) { JB.unsaved = 0; save('jbStats', JB.stats); save('jbDays', JB.days); saveNow(); }
  }
  if (JB.sleepAt && JB.sleepAt !== 'song' && Date.now() >= JB.sleepAt) goToSleep();
  const left = (d - c) / audio.playbackRate;
  if (SOUND.fade && canFade && !audio.paused && isFinite(left) && left > 0.3 && left <= SOUND.fade && d > SOUND.fade * 3
    && JB.repeat !== 'one' && JB.sleepAt !== 'song' && (JB.at < JB.line.length - 1 || JB.repeat === 'all')) { step(1, true, left); return; }
  paintTime(c, d);
}
function onEnded(e) {
  if (e.target !== audio || audio.measuring) return;
  if (JB.sleepAt === 'song') { JB.sleepAt = 0; toast('Sleep timer: paused'); renderPlayback(); return; }
  step(1, true);
}
function goToSleep() {
  JB.sleepAt = 0;
  toast('Good night');
  glide(audio, 0, canFade ? 6 : 0.1, () => { audio.pause(); audio.fadeAt = 1; setVolume(); });
}
function paintTime(c, d) {
  const pos = isFinite(d) && d ? (c / d) * 1000 : 0;
  $$('.seekbar').forEach((el) => { if (!el.matches(':active')) el.value = pos; });
  $$('.t-cur').forEach((el) => { el.textContent = fmtT(c); });
  $$('.t-dur').forEach((el) => { el.textContent = fmtT(d); });
  $('#miniFill').style.width = pos / 10 + '%';
  paintWaves(pos / 1000);
  followWords(c);
}

/* keep every visible transcript, and the player's one-line preview, in step with the song */
function followWords(time) {
  const lines = parseWords(JB.words[JB.current]);
  const i = lineAt(lines, time);
  $$('.lyric-now').forEach((el) => { const s = i >= 0 ? lines[i].s : ''; if (el.textContent !== s) el.textContent = s; });
  $$('.karaoke').forEach((sheet) => {
    if (sheet.dataset.id !== JB.current) return;
    const on = $('.kline.on', sheet);
    const want = i >= 0 ? $(`.kline[data-i="${i}"]`, sheet) : null;
    if (on === want) return;
    if (on) on.classList.remove('on');
    if (want) { want.classList.add('on'); sheet.scrollTo({ top: want.offsetTop - sheet.clientHeight * 0.4, behavior: 'smooth' }); }
  });
}
const linesHTML = (id) => parseWords(JB.words[id]).map((l, i) => `<button class="kline ${l.t === null ? 'untimed' : ''}" data-i="${i}" data-act="jump" data-id="${id}" data-t="${l.t ?? ''}">${esc(l.s) || '♪'}</button>`).join('');

/* what the phone shows on its lock screen */
function setMediaInfo(t) {
  document.title = `${t.name} · Jukebox`;
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: t.name, artist: subOf(t), album: t.album || nameOf(JB.context || 'all'),
    artwork: [{ src: new URL(artSrc(t.id), location.href).href, sizes: '512x512' }],
  });
}
function wireAudio() {
  decks.forEach((deck) => {
    const mine = (fn) => (e) => { if (e.target === audio) fn(e); };
    deck.addEventListener('timeupdate', onTime);
    deck.addEventListener('durationchange', mine(() => paintTime(audio.currentTime, audio.duration)));
    deck.addEventListener('play', mine(renderPlayback));
    deck.addEventListener('pause', mine(() => { if (audio.measuring) return; save('jbStats', JB.stats); save('jbDays', JB.days); saveNow(); renderPlayback(); }));
    deck.addEventListener('playing', mine(() => { JB.failures = 0; }));
    deck.addEventListener('ended', onEnded);
    deck.addEventListener('error', mine(() => {
      if (!audio.getAttribute('src') || !audio.error) return;
      /* on a first visit the offline copy takes over halfway through a download, which breaks the
         stream: ask for the same song once more under a fresh address and carry on from there */
      const t = byId(JB.current);
      if (t && audio.error?.code === 2 && !t.again && !t.url.startsWith('blob:')) {
        t.again = true; t.url += '?again';
        return cue(t, { at: audio.currentTime });
      }
      if (++JB.failures < Math.min(5, JB.line.length)) step(1); else toast('That song could not be played');
    }));
  });
  addEventListener('pagehide', saveNow);
  addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  if (!('mediaSession' in navigator)) return;
  const set = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) {} };
  set('play', toggle); set('pause', toggle);
  set('nexttrack', next); set('previoustrack', prev);
  set('seekto', (d) => { audio.currentTime = d.seekTime; });
  /* keeps the lock screen's play button and progress bar right */
  const tell = (e) => {
    if (e.target !== audio || audio.measuring) return;
    navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
    if (isFinite(audio.duration) && audio.duration > 0) { try { navigator.mediaSession.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: audio.playbackRate || 1 }); } catch (err) {} }
  };
  decks.forEach((d) => ['play', 'pause', 'seeked', 'durationchange', 'ratechange'].forEach((n) => d.addEventListener(n, tell)));
}
/* pick up where you left off */
function restoreNow() {
  const was = load('jbNow', null);
  if (!was || JB.current) return;
  const id = was.line[was.at]?.id;
  if (!byId(id)) return;
  JB.line = was.line.filter((x) => byId(x.id));
  JB.at = was.line.slice(0, was.at).filter((x) => byId(x.id)).length;
  JB.context = was.ctx || '';
  begin({ hold: true, at: was.time || 0 });
}

/* ---------- the sound panel (in the full player, and as a pop-up) ---------- */
function soundHTML() {
  const custom = !PRESETS[SOUND.preset];
  return `<div class="sound">
    <div class="chips">${Object.keys(PRESETS).map((p) => `<button class="chip ${SOUND.preset === p ? 'on' : ''}" data-act="preset" data-name="${p}">${p}</button>`).join('')}${custom ? '<span class="chip on">Yours</span>' : ''}</div>
    <div class="eqz">${BANDS.map((f, i) => `<label><input type="range" min="-10" max="10" step="1" value="${SOUND.eq[i]}" data-eq="${i}" aria-label="${f} hertz"><span>${f < 1000 ? f : f / 1000 + 'k'}</span></label>`).join('')}</div>
    <h4>Mood</h4>
    <div class="chips">${Object.entries(MODES).map(([k, m]) => `<button class="chip ${SOUND.mode === k ? 'on' : ''}" data-act="soundMode" data-name="${k}">${m.name}</button>`).join('')}</div>
    <label class="slide"><b>Speed</b><input type="range" min="50" max="200" step="5" value="${SOUND.rate * 100}" data-snd="rate"><output>${SOUND.rate.toFixed(2)}×</output></label>
    ${canFade ? `<label class="slide"><b>Crossfade</b><input type="range" min="0" max="12" step="1" value="${SOUND.fade}" data-snd="fade"><output>${SOUND.fade ? SOUND.fade + ' s' : 'Off'}</output></label>
    <button class="switch ${SOUND.level ? 'on' : ''}" data-act="soundLevel" role="switch" aria-checked="${SOUND.level}"><span><b>Even volume</b><small>Turns loud songs down to match quiet ones</small></span><i></i></button>`
    : '<p class="hint">On this phone the equalizer and moods can pause the music when the screen locks. Flat and Normal always keep playing.</p>'}
  </div>`;
}
function refreshSound() { updateSheet(); paintStage(); renderPlayback(); }
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.classList.contains('seekbar')) { seekTo(el.value / 1000); return; }
  if (el.dataset.eq !== undefined) {
    SOUND.eq[+el.dataset.eq] = +el.value;
    SOUND.preset = Object.keys(PRESETS).find((k) => PRESETS[k].every((v, i) => v === SOUND.eq[i])) || 'Yours';
    saveSound();
  } else if (el.dataset.snd) {
    SOUND[el.dataset.snd] = el.dataset.snd === 'rate' ? el.value / 100 : +el.value;
    el.nextElementSibling.textContent = el.dataset.snd === 'rate' ? SOUND.rate.toFixed(2) + '×' : SOUND.fade ? SOUND.fade + ' s' : 'Off';
    saveSound();
  }
});
document.addEventListener('change', (e) => { if (e.target.dataset.eq !== undefined) refreshSound(); });

/* ---------- drag to rearrange, with mouse or finger ---------- */
document.addEventListener('pointerdown', (e) => {
  const grip = e.target.closest('.grip');
  if (!grip) return;
  e.preventDefault();
  const item = grip.closest('li');
  const items = [...item.parentElement.children].filter((x) => $('.grip', x));
  const from = items.indexOf(item), high = item.offsetHeight, y0 = e.clientY;
  let to = from;
  item.classList.add('dragging');
  const move = (ev) => {
    const dy = ev.clientY - y0;
    to = Math.max(0, Math.min(items.length - 1, from + Math.round(dy / high)));
    items.forEach((x, n) => { x.style.transform = x === item ? `translateY(${dy}px)` : n > from && n <= to ? `translateY(${-high}px)` : n < from && n >= to ? `translateY(${high}px)` : ''; });
  };
  const end = (ev) => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    items.forEach((x) => { x.style.transform = ''; });
    item.classList.remove('dragging');
    if (ev.type === 'pointercancel' || to === from) return;
    const a = items[from].dataset, b = items[to].dataset;
    if (a.line !== undefined) {
      const [x] = JB.line.splice(+a.line, 1);
      JB.line.splice(+b.line, 0, { ...x, q: true });
      saveNow(); renderPlayback();
    } else {
      const p = JB.playlists.find((l) => 'pl:' + l.id === a.list);
      if (!p) return;
      const at = p.songs.indexOf(b.track);
      p.songs = p.songs.filter((x) => x !== a.track);
      p.songs.splice(at, 0, a.track);
      save('jbPlaylists', JB.playlists);
      render();
    }
  };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
