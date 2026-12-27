/* Jukebox: offline player with character playlists, fragments, queue and sleep timer.
   Songs and pictures you add are kept in IndexedDB on this device only. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

const svg = (body, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  home: svg('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  library: svg('<path d="M5 4v16M10 4v16M15 5l5 14"/>'),
  shard: svg('<path d="M12 2l6 7-3 12-8-5-1-9zM12 2l-1 9 4 10M6 7l5 4 7-2"/>'),
  disc: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>'),
  search: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20.5 20.5 15.3 15.3"/>'),
  play: svg('<path d="M6.5 4.2v15.6l14-7.8z"/>', true),
  pause: svg('<rect x="5.5" y="4" width="4.6" height="16" rx="1.2"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.2"/>', true),
  prev: svg('<path d="M19.5 5.3v13.4L8.8 12z"/><rect x="4.3" y="5.3" width="2.2" height="13.4" rx="1"/>', true),
  next: svg('<path d="M4.5 5.3v13.4L15.2 12z"/><rect x="17.5" y="5.3" width="2.2" height="13.4" rx="1"/>', true),
  shuffle: svg('<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  repeat: svg('<path d="M4.5 8H16a4 4 0 014 4v1M15 4.3 20 8l-5 3.7M19.5 16H8a4 4 0 01-4-4v-1M9 19.7 4 16l5-3.7"/>'),
  speaker: svg('<path d="M4 9v6h4l5 4V5L8 9zM16.3 9a4 4 0 010 6M18.8 6.5a7.5 7.5 0 010 11"/>'),
  add: svg('<path d="M12 5v14M5 12h14"/>'),
  close: svg('<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>'),
  dots: svg('<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>', true),
  moon: svg('<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>'),
  image: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  install: svg('<path d="M12 3v12.5M7 11l5 5 5-5M5 19.5h14"/>'),
};

const battlerSvg = () => '<img src="art/battler-face.jpg" alt="" class="battler-ico">';

/* one playlist per seat; the colours are only there to tell them apart */
const SEATS = [
  { id: 'beatrice', name: 'Beatrice', hue: 42 },
  { id: 'battler', name: 'Battler', hue: 6 },
  { id: 'bernkastel', name: 'Bernkastel', hue: 262 },
  { id: 'lambdadelta', name: 'Lambdadelta', hue: 326 },
  { id: 'featherine', name: 'Featherine', hue: 190 },
  { id: 'ange', name: 'Ange', hue: 18 },
  { id: 'sayo', name: 'Sayo', hue: 145 },
  { id: 'family', name: 'The Ushiromiya Family', hue: 214 },
];
const SCENES = ['Rose Garden', 'Grey Sea', 'The Last Game', 'Endless Library', 'The Night Hall', 'Rain Window', 'Golden Road', 'Crystal Sea'];
const seatById = (id) => SEATS.find((s) => s.id === id);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const settings = load('jbSettings', {});
const JB = {
  tracks: [], current: null, context: null, contextSeat: null, queue: [],
  shuffle: !!settings.shuffle, repeat: !!settings.repeat, vol: settings.vol ?? 1,
  lists: load('jbLists', {}), fragments: load('jbFragments', []), portraits: {},
  view: 'home', seat: null, search: '', sleepAt: 0, sleepMin: 0,
  heard: 0, lastTime: 0, gathered: false, failures: 0,
};

const audio = $('#audio');
const byId = (id) => JB.tracks.find((t) => t.id === id);
const listOf = (seat) => (JB.lists[seat] || []).filter((id) => byId(id));
const fmtT = (s) => { s = isFinite(s) && s > 0 ? Math.floor(s) : 0; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const subOf = (t) => (t.def ? "Beatrice's Legacy" : "Battler's Contribution");
const saveSettings = () => save('jbSettings', { shuffle: JB.shuffle, repeat: JB.repeat, vol: JB.vol });

/* ---------- storage ---------- */
let dbPromise;
function db() {
  if (!dbPromise) dbPromise = new Promise((res, rej) => {
    const r = indexedDB.open('jukeboxPWA', 2);
    r.onupgradeneeded = () => {
      ['tracks', 'portraits'].forEach((n) => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); };
    r.onerror = () => rej(r.error);
  });
  return dbPromise;
}
const dbAll = async (store) => { const d = await db(); return new Promise((res) => { const q = d.transaction(store).objectStore(store).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); };
const dbWrite = async (store, fn) => { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction(store, 'readwrite'); fn(tx.objectStore(store)); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); };

/* ---------- small pieces ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}
function seatArt(seat) {
  return `<span class="art" style="--h:${seat.hue}"><img src="${JB.portraits[seat.id] || `art/emblem-${seat.id}.jpg`}" alt=""></span>`;
}
/* the picture shown for a song: the emblem (or your picture) of a playlist it is in, else the record crest */
function seatOfTrack(id) {
  if (JB.contextSeat && listOf(JB.contextSeat).includes(id)) return seatById(JB.contextSeat);
  return SEATS.find((s) => listOf(s.id).includes(id)) || null;
}
function trackArt(id) {
  const s = id && seatOfTrack(id);
  return s ? seatArt(s) : `<span class="art crest">${coverSvg()}</span>`;
}
function rowHTML(t, context) {
  const on = t.id === JB.current;
  return `<li class="row ${on ? 'on' : ''}" data-track="${t.id}">
    <button class="row-main" data-act="play" data-id="${t.id}" data-ctx="${context}">
      <span class="row-art">${trackArt(t.id)}</span>
      <span class="row-text"><span class="row-name">${esc(t.name)}</span><span class="row-sub">${subOf(t)}</span></span>
      <span class="row-dur" data-dur="${t.id}">${t.dur ? fmtT(t.dur) : ''}</span>
    </button>
    <button class="ctl" data-act="menu" data-id="${t.id}" title="More options">${ICONS.dots}</button>
  </li>`;
}
const emptyNote = (text) => `<p class="empty">${text}</p>`;

/* ---------- views ---------- */
const VIEWS = {
  home() {
    const recent = JB.fragments.slice(-4).reverse();
    return `
    <section class="hero">
      <img class="hero-art" src="art/beatrice.jpg" alt="Beatrice, the Golden Witch">
      <div class="hero-text">
        <p class="eyebrow">without love, it cannot be heard</p>
        <h1>The Golden Board</h1>
        <p class="hero-sub">${JB.tracks.length} songs, ${JB.fragments.length} fragments gathered.</p>
        <div class="actions">
          <button class="btn gold" data-act="battler">${battlerSvg()}<span>Let Battler choose</span></button>
          <button class="btn" data-act="add">${ICONS.add}<span>Add music</span></button>
          <button class="btn install" data-act="install" ${installEvent ? '' : 'hidden'}>${ICONS.install}<span>Install app</span></button>
        </div>
      </div>
    </section>
    <h2>The table</h2>
    <div class="cards">${SEATS.map((s) => `
      <button class="card" data-act="seat" data-id="${s.id}" style="--h:${s.hue}">
        ${seatArt(s)}
        <span class="card-name">${s.name}</span>
        <span class="card-sub">${listOf(s.id).length} songs</span>
      </button>`).join('')}
    </div>
    <h2>Latest fragments</h2>
    ${recent.length ? `<div class="shards small">${recent.map(shardHTML).join('')}</div>` : emptyNote('Listen to a song for half a minute and a fragment of it appears here.')}`;
  },

  library() {
    return `
    <header class="page-head"><h1>Library</h1><button class="btn" data-act="add">${ICONS.add}<span>Add music</span></button></header>
    <label class="search">${ICONS.search}<input id="search" type="search" placeholder="Search your songs" value="${esc(JB.search)}"></label>
    <ul class="rows" id="libRows">${libraryRows()}</ul>`;
  },

  seat() {
    const s = seatById(JB.seat) || SEATS[0];
    const ids = listOf(s.id);
    return `
    <header class="seat-head" style="--h:${s.hue}">
      ${seatArt(s)}
      <div>
        <p class="eyebrow">Playlist</p>
        <h1>${s.name}</h1>
        <p class="hero-sub">${ids.length} songs</p>
        <div class="actions">
          <button class="btn gold" data-act="playSeat" ${ids.length ? '' : 'disabled'}>${ICONS.play}<span>Play</span></button>
          <button class="btn" data-act="pick">${ICONS.add}<span>Choose songs</span></button>
          <button class="btn" data-act="portrait">${ICONS.image}<span>${JB.portraits[s.id] ? 'Change picture' : 'Use your own picture'}</span></button>
          ${JB.portraits[s.id] ? '<button class="btn quiet" data-act="unportrait">Back to the emblem</button>' : ''}
        </div>
      </div>
    </header>
    ${ids.length ? `<ul class="rows">${ids.map((id) => rowHTML(byId(id), s.id)).join('')}</ul>` : emptyNote('No songs yet. Use “Choose songs” to fill this playlist.')}`;
  },

  fragments() {
    const all = JB.fragments.slice().reverse();
    return `
    <header class="page-head"><h1>Fragments</h1>${all.length ? '<button class="btn quiet" data-act="clearFragments">Clear all</button>' : ''}</header>
    <p class="hero-sub">Each shard holds a scene from a moment you listened. Tap one to open it.</p>
    ${sceneStrip()}
    ${all.length ? `<div class="shards">${all.map(shardHTML).join('')}</div>` : emptyNote('No fragments yet. Listen to a song for half a minute to gather the first one.')}`;
  },

  now() {
    const t = byId(JB.current);
    if (!t) return `<div class="now">${trackArt(null)}<h1>Nothing playing</h1><p class="hero-sub">Pick a song, or let Battler choose.</p><button class="btn gold" data-act="battler">${battlerSvg()}<span>Let Battler choose</span></button></div>`;
    const upcoming = upNext();
    return `
    <div class="now">
      <div class="now-art ${audio.paused ? '' : 'live'}">${trackArt(t.id)}</div>
      <h1 class="now-title">${esc(t.name)}</h1>
      <p class="truth-blue">${subOf(t)}</p>
      <div class="p-seek wide"><span id="nCur">${fmtT(audio.currentTime)}</span><input id="nSeek" type="range" min="0" max="1000" value="0" aria-label="Seek"><span id="nDur">${fmtT(audio.duration)}</span></div>
      <div class="p-btns wide">
        <button class="ctl ${JB.shuffle ? 'active' : ''}" data-act="shuffle" title="Shuffle">${ICONS.shuffle}</button>
        <button class="ctl" data-act="prev" title="Previous">${ICONS.prev}</button>
        <button class="ctl big" data-act="toggle" id="nToggle" title="Play or pause">${audio.paused ? ICONS.play : ICONS.pause}</button>
        <button class="ctl" data-act="next" title="Next">${ICONS.next}</button>
        <button class="ctl ${JB.repeat ? 'active' : ''}" data-act="repeat" title="Repeat this song">${ICONS.repeat}</button>
      </div>
      <div class="actions center">
        <button class="btn ${JB.sleepMin ? 'gold' : ''}" data-act="sleep">${ICONS.moon}<span>${JB.sleepMin ? 'Sleep in ' + Math.max(1, Math.ceil((JB.sleepAt - Date.now()) / 60000)) + ' min' : 'Sleep timer'}</span></button>
        <button class="btn" data-act="menu" data-id="${t.id}">${ICONS.add}<span>Add to playlist</span></button>
      </div>
      <h2>Up next</h2>
      <ol class="upnext">${upcoming.length ? upcoming.map((u) => `<li><span>${esc(u.t.name)}</span>${u.queued ? `<button class="ctl" data-act="unqueue" data-i="${u.i}" title="Remove from queue">${ICONS.close}</button>` : ''}</li>`).join('') : `<li><span>${JB.shuffle ? 'Battler decides' : 'Nothing queued'}</span></li>`}</ol>
    </div>`;
  },
};

const sceneOf = (f) => (Number.isInteger(f.scene) ? f.scene : f.at % SCENES.length);
const dayOf = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function shardHTML(f) {
  const n = f.at % 1000;
  return `<button class="shard" data-act="shard" data-at="${f.at}" style="--r:${(n % 9) - 4}deg;--d:${-(n % 50) / 10}s">
    <span class="shard-glass"><img src="art/scene-${sceneOf(f) + 1}.jpg" alt="${SCENES[sceneOf(f)]}"></span>
    <span class="shard-name">${esc(f.name)}</span><span class="shard-when">${dayOf(f.at)}</span>
  </button>`;
}
function sceneStrip() {
  const found = new Set(JB.fragments.map(sceneOf));
  return `<p class="hero-sub">${found.size} of ${SCENES.length} scenes found</p>
    <div class="scenes">${SCENES.map((name, i) => found.has(i)
      ? `<button class="scene" data-act="scene" data-i="${i}" title="${name}"><img src="art/scene-${i + 1}.jpg" alt="${name}"></button>`
      : '<span class="scene locked" title="Not found yet">?</span>').join('')}</div>`;
}
function openFragment(f) {
  const seat = f.seat && seatById(f.seat);
  openSheet(SCENES[sceneOf(f)], () => `
    <img class="scene-big" src="art/scene-${sceneOf(f) + 1}.jpg" alt="">
    <p class="scene-song">${esc(f.name)}</p>
    <p class="scene-info">Heard on ${dayOf(f.at)}${seat ? ' · ' + seat.name : ''}</p>
    <button class="btn gold scene-play" data-act="replay" data-id="${f.id}">${ICONS.play}<span>Play again</span></button>`);
}
function libraryRows() {
  const q = JB.search.toLowerCase();
  const list = JB.tracks.filter((t) => t.name.toLowerCase().includes(q));
  return list.length ? list.map((t) => rowHTML(t, '')).join('') : emptyNote(q ? 'No song matches that.' : 'Your library is empty.');
}

function render() {
  const view = $('#view');
  view.innerHTML = VIEWS[JB.view]();
  const s = $('#search');
  if (s) s.oninput = () => { JB.search = s.value; $('#libRows').innerHTML = libraryRows(); };
  const n = $('#nSeek');
  if (n) { n.oninput = () => seekTo(n.value / 1000); if (audio.duration) n.value = (audio.currentTime / audio.duration) * 1000; }
  renderNav();
  renderPlayer();
}

function renderNav() {
  const items = [['home', 'Home', 'home'], ['library', 'Library', 'library'], ['fragments', 'Fragments', 'shard'], ['now', 'Playing', 'disc']];
  const nav = items.map(([v, label, icon]) => `<a class="nav ${JB.view === v ? 'on' : ''}" href="#${v}">${ICONS[icon]}<span>${label}</span></a>`).join('');
  $('#tabs').innerHTML = nav;
  $('#side').innerHTML = `
    <div class="brand">${butterflyParticleSvg()}<span>Jukebox</span><small id="net">${navigator.onLine ? 'online' : 'offline'}</small></div>
    ${nav}
    <p class="side-label">Playlists</p>
    ${SEATS.map((s) => `<a class="nav seat ${JB.view === 'seat' && JB.seat === s.id ? 'on' : ''}" href="#seat-${s.id}">${seatArt(s)}<span>${s.name}</span></a>`).join('')}`;
}

function renderPlayer() {
  const t = byId(JB.current);
  $('#pName').textContent = t ? t.name : 'No piece chosen yet';
  $('#pName').classList.toggle('truth-red', !!t && !audio.paused);
  $('#pSub').textContent = t ? subOf(t) : 'Choose a song';
  $('#pCover').innerHTML = trackArt(JB.current);
  $('#pToggle').innerHTML = audio.paused ? ICONS.play : ICONS.pause;
  $('#pShuffle').classList.toggle('active', JB.shuffle);
  $('#pRepeat').classList.toggle('active', JB.repeat);
}

function route() {
  const h = location.hash.slice(1);
  if (h.startsWith('seat-') && seatById(h.slice(5))) { JB.view = 'seat'; JB.seat = h.slice(5); }
  else JB.view = VIEWS[h] && h !== 'seat' ? h : 'home';
  closeSheet();
  render();
  $('#view').scrollTop = 0;
}

/* ---------- playback ---------- */
function play(id, seat) {
  const t = byId(id);
  if (!t) return;
  if (seat !== undefined) { JB.contextSeat = seat || null; JB.context = seat ? listOf(seat) : null; }
  JB.current = id;
  JB.heard = 0; JB.lastTime = 0; JB.gathered = false;
  audio.src = t.url;
  fixDuration(audio);
  audio.play().catch(() => {});
  setMediaInfo(t);
  refresh();
}
/* some files report no duration until you seek past the end once */
function fixDuration(a) {
  a.addEventListener('loadedmetadata', () => {
    if (isFinite(a.duration)) return;
    a.addEventListener('timeupdate', () => { a.currentTime = 0; }, { once: true });
    a.currentTime = 1e10;
  }, { once: true });
}
function contextIds() {
  const ids = JB.contextSeat ? listOf(JB.contextSeat) : JB.tracks.map((t) => t.id);
  return ids.length ? ids : JB.tracks.map((t) => t.id);
}
function toggle() {
  if (!JB.current) { if (JB.tracks.length) play(JB.tracks[0].id, ''); return; }
  if (audio.paused) audio.play().catch(() => {}); else audio.pause();
}
function step(dir) {
  if (dir > 0 && JB.queue.length) return play(JB.queue.shift());
  const ids = contextIds();
  if (!ids.length) return;
  let i = ids.indexOf(JB.current);
  if (JB.shuffle && ids.length > 1) { let r; do { r = Math.floor(Math.random() * ids.length); } while (r === i); i = r; }
  else i = (i + dir + ids.length) % ids.length;
  play(ids[i]);
}
const next = () => step(1);
const prev = () => { if (audio.currentTime > 3) audio.currentTime = 0; else step(-1); };
function upNext() {
  const queued = JB.queue.map((id, i) => ({ t: byId(id), i, queued: true })).filter((u) => u.t);
  if (JB.shuffle) return queued;
  const ids = contextIds();
  const from = ids.indexOf(JB.current);
  const rest = [];
  for (let k = 1; k < Math.min(ids.length, 4); k++) rest.push({ t: byId(ids[(from + k) % ids.length]) });
  return queued.concat(rest);
}
function seekTo(f) { if (isFinite(audio.duration)) audio.currentTime = f * audio.duration; }
function battler() { if (!JB.tracks.length) return; JB.shuffle = true; saveSettings(); JB.contextSeat = null; JB.queue = []; next(); }

/* update what changes with playback, without rebuilding the page you are scrolling */
function refresh() {
  if (JB.view === 'now') { render(); return; }
  $$('.row[data-track]').forEach((r) => r.classList.toggle('on', r.dataset.track === JB.current));
  renderPlayer();
}

function onTime() {
  const c = audio.currentTime, d = audio.duration;
  const delta = c - JB.lastTime;
  if (delta > 0 && delta < 1.5) JB.heard += delta;
  JB.lastTime = c;
  if (!JB.gathered && JB.current && isFinite(d) && JB.heard >= Math.min(30, d * 0.8)) gather();
  if (JB.sleepMin && Date.now() >= JB.sleepAt) { JB.sleepMin = 0; audio.pause(); toast('Sleep timer: paused'); }

  const pos = isFinite(d) && d ? (c / d) * 1000 : 0;
  [['#pSeek', '#pCur', '#pDur'], ['#nSeek', '#nCur', '#nDur']].forEach(([s, cur, dur]) => {
    const el = $(s); if (!el) return;
    if (document.activeElement !== el) el.value = pos;
    $(cur).textContent = fmtT(c); $(dur).textContent = fmtT(d);
  });
  $('#miniFill').style.width = pos / 10 + '%';
}

function gather() {
  const t = byId(JB.current);
  if (!t) return;
  JB.gathered = true;
  const seat = JB.contextSeat || (SEATS.find((s) => listOf(s.id).includes(t.id)) || {}).id || null;
  const counts = SCENES.map((_, i) => JB.fragments.filter((f) => sceneOf(f) === i).length);
  const rare = counts.map((c, i) => (c === Math.min(...counts) ? i : -1)).filter((i) => i >= 0);
  const scene = rare[Math.floor(Math.random() * rare.length)];
  JB.fragments.push({ id: t.id, name: t.name, seat, scene, at: Date.now() });
  JB.fragments = JB.fragments.slice(-120);
  save('jbFragments', JB.fragments);
  toast('Fragment gathered: ' + SCENES[scene]);
}

function setMediaInfo(t) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: t.name, artist: 'Jukebox', album: JB.contextSeat ? seatById(JB.contextSeat).name : 'The Golden Board',
    artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
  });
}

/* ---------- songs and pictures you add ---------- */
async function importAudio(files) {
  const list = [...files].filter((f) => /^audio|\.(opus|ogg|mp3|m4a|wav|flac)$/i.test(f.type) || /\.(opus|ogg|mp3|m4a|wav|flac)$/i.test(f.name));
  if (!list.length) return toast('Those files are not audio');
  for (const [k, f] of list.entries()) {
    const rec = { id: 'u-' + Date.now() + '-' + k, name: f.name.replace(/\.[^.]+$/, ''), blob: f };
    try { await dbWrite('tracks', (s) => s.put(rec)); } catch (e) { toast('Not enough space to keep that song'); }
    const t = { id: rec.id, name: rec.name, url: URL.createObjectURL(f) };
    JB.tracks.push(t);
    probe(t);
  }
  toast(list.length === 1 ? 'Added 1 song' : `Added ${list.length} songs`);
  render();
}
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k); canvas.height = Math.round(bmp.height * k);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('no image'))), 'image/jpeg', 0.88));
}
async function setPortrait(seat, file) {
  try {
    const blob = await shrink(file);
    await dbWrite('portraits', (s) => s.put({ id: seat, blob }));
    if (JB.portraits[seat]) URL.revokeObjectURL(JB.portraits[seat]);
    JB.portraits[seat] = URL.createObjectURL(blob);
    render();
  } catch (e) { toast('That picture could not be opened'); }
}
async function removePortrait(seat) {
  await dbWrite('portraits', (s) => s.delete(seat));
  URL.revokeObjectURL(JB.portraits[seat]);
  delete JB.portraits[seat];
  render();
}
async function removeTrack(id) {
  const i = JB.tracks.findIndex((t) => t.id === id);
  if (i < 0 || JB.tracks[i].def) return;
  const [t] = JB.tracks.splice(i, 1);
  JB.queue = JB.queue.filter((q) => q !== id);
  SEATS.forEach((s) => { if (JB.lists[s.id]) JB.lists[s.id] = JB.lists[s.id].filter((x) => x !== id); });
  save('jbLists', JB.lists);
  if (JB.current === id) { JB.current = null; audio.pause(); audio.removeAttribute('src'); audio.load(); }
  URL.revokeObjectURL(t.url);
  await dbWrite('tracks', (s) => s.delete(id));
  render();
}
function probe(t) {
  const a = new Audio(); a.preload = 'metadata';
  const done = () => { if (!isFinite(a.duration)) return; t.dur = a.duration; $$(`[data-dur="${t.id}"]`).forEach((el) => { el.textContent = fmtT(t.dur); }); };
  a.addEventListener('durationchange', done);
  fixDuration(a);
  a.src = t.url;
}
function toggleInList(seat, id) {
  const l = JB.lists[seat] || [];
  JB.lists[seat] = l.includes(id) ? l.filter((x) => x !== id) : l.concat(id);
  save('jbLists', JB.lists);
}

/* ---------- sheet (menus) ---------- */
let sheetBody = null;
function openSheet(title, body) {
  sheetBody = body;
  $('#sheet').innerHTML = `<header><h2>${esc(title)}</h2><button class="ctl" data-act="closeSheet" title="Close">${ICONS.close}</button></header><div class="sheet-body">${body()}</div>`;
  $('#sheet').classList.add('on'); $('#backdrop').classList.add('on');
}
function updateSheet() { if (sheetBody) $('#sheet .sheet-body').innerHTML = sheetBody(); }
function closeSheet() { sheetBody = null; $('#sheet').classList.remove('on'); $('#backdrop').classList.remove('on'); }
const check = (on) => `<span class="check ${on ? 'on' : ''}"></span>`;
function songMenu(id) {
  const t = byId(id);
  if (!t) return;
  openSheet(t.name, () => `
    <button class="item" data-act="playNext" data-id="${id}">Play next</button>
    <button class="item" data-act="enqueue" data-id="${id}">Add to queue</button>
    <p class="side-label">Playlists</p>
    ${SEATS.map((s) => `<button class="item" data-act="toggleList" data-seat="${s.id}" data-id="${id}">${check(listOf(s.id).includes(id))}${s.name}</button>`).join('')}
    ${t.def ? '' : `<button class="item danger" data-act="remove" data-id="${id}">${STAKE_SVG}<span>Banish from library</span></button>`}`);
}
function songPicker(seat) {
  openSheet('Songs for ' + seatById(seat).name, () => JB.tracks.map((t) =>
    `<button class="item" data-act="toggleList" data-seat="${seat}" data-id="${t.id}">${check(listOf(seat).includes(t.id))}${esc(t.name)}</button>`).join(''));
}

/* ---------- one click handler for everything ---------- */
let installEvent = null;
let pendingSeat = null;
const ACTIONS = {
  play: (d) => play(d.id, d.ctx),
  menu: (d) => songMenu(d.id),
  seat: (d) => { location.hash = 'seat-' + d.id; },
  battler, next, prev, toggle,
  shuffle: () => { JB.shuffle = !JB.shuffle; saveSettings(); refresh(); },
  repeat: () => { JB.repeat = !JB.repeat; saveSettings(); refresh(); },
  add: () => $('#audioInput').click(),
  playSeat: () => { const ids = listOf(JB.seat); if (ids.length) { JB.queue = []; play(ids[JB.shuffle ? Math.floor(Math.random() * ids.length) : 0], JB.seat); } },
  pick: () => songPicker(JB.seat),
  portrait: () => { pendingSeat = JB.seat; $('#imgInput').click(); },
  unportrait: () => removePortrait(JB.seat),
  shard: (d) => { const f = JB.fragments.find((x) => x.at === +d.at); if (f) openFragment(f); },
  scene: (d) => { const f = JB.fragments.filter((x) => sceneOf(x) === +d.i).pop(); if (f) openFragment(f); },
  replay: (d) => { closeSheet(); if (byId(d.id)) play(d.id, ''); else toast('That song is no longer in your library'); },
  clearFragments: () => openSheet('Clear all fragments?', () => '<button class="item danger" data-act="reallyClear">Yes, clear them</button><button class="item" data-act="closeSheet">Keep them</button>'),
  reallyClear: () => { JB.fragments = []; save('jbFragments', []); closeSheet(); render(); },
  sleep: () => {
    const steps = [0, 15, 30, 60];
    JB.sleepMin = steps[(steps.indexOf(JB.sleepMin) + 1) % steps.length];
    JB.sleepAt = Date.now() + JB.sleepMin * 60000;
    toast(JB.sleepMin ? `Music pauses in ${JB.sleepMin} minutes` : 'Sleep timer off');
    render();
  },
  playNext: (d) => { JB.queue.unshift(d.id); closeSheet(); toast('Plays next'); refresh(); },
  enqueue: (d) => { JB.queue.push(d.id); closeSheet(); toast('Added to queue'); refresh(); },
  unqueue: (d) => { JB.queue.splice(+d.i, 1); render(); },
  toggleList: (d) => { toggleInList(d.seat, d.id); updateSheet(); render(); },
  remove: (d) => { closeSheet(); removeTrack(d.id); },
  closeSheet,
  install: async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice; installEvent = null; render(); },
};

async function init() {
  $('#pPrev').innerHTML = ICONS.prev;
  $('#pNext').innerHTML = ICONS.next;
  $('#pRepeat').innerHTML = ICONS.repeat;
  $('#pShuffle').innerHTML = battlerSvg();
  $('#volIco').innerHTML = ICONS.speaker;

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) ACTIONS[el.dataset.act](el.dataset);
  });
  $('#pToggle').onclick = toggle;
  $('#pNext').onclick = next;
  $('#pPrev').onclick = prev;
  $('#pShuffle').onclick = ACTIONS.shuffle;
  $('#pRepeat').onclick = ACTIONS.repeat;
  $('#pTrack').onclick = () => { location.hash = 'now'; };
  $('#backdrop').onclick = closeSheet;
  $('#pSeek').oninput = (e) => seekTo(e.target.value / 1000);
  $('#pVol').value = JB.vol * 100;
  $('#pVol').oninput = (e) => { JB.vol = e.target.value / 100; audio.volume = JB.vol; saveSettings(); };
  $('#audioInput').onchange = (e) => { importAudio(e.target.files); e.target.value = ''; };
  $('#imgInput').onchange = (e) => { const f = e.target.files[0]; if (f && pendingSeat) setPortrait(pendingSeat, f); e.target.value = ''; };

  audio.volume = JB.vol;
  audio.addEventListener('timeupdate', onTime);
  audio.addEventListener('play', refresh);
  audio.addEventListener('pause', refresh);
  audio.addEventListener('playing', () => { JB.failures = 0; });
  audio.addEventListener('ended', () => {
    if (JB.repeat) { JB.heard = 0; JB.gathered = false; audio.currentTime = 0; audio.play().catch(() => {}); }
    else next();
  });
  audio.addEventListener('error', () => {
    if (!audio.getAttribute('src')) return;
    if (++JB.failures < JB.tracks.length) next(); else toast('That song could not be played');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return closeSheet();
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|BUTTON|A|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowRight') audio.currentTime += 5;
    else if (e.key === 'ArrowLeft') audio.currentTime -= 5;
    else if (e.key === 'n') next();
    else if (e.key === 'p') prev();
  });

  if ('mediaSession' in navigator) {
    const set = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) {} };
    set('play', toggle); set('pause', () => audio.pause());
    set('nexttrack', next); set('previoustrack', prev);
    set('seekto', (d) => { audio.currentTime = d.seekTime; });
  }

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (JB.view === 'home') render(); });
  window.addEventListener('appinstalled', () => { installEvent = null; if (JB.view === 'home') render(); });
  window.addEventListener('hashchange', route);
  ['online', 'offline'].forEach((n) => window.addEventListener(n, renderNav));
  if (navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {});

  try {
    const meta = await (await fetch('tracks-meta.json')).json();
    meta.forEach((t) => JB.tracks.push({ id: t.id, name: t.name, url: 'tracks/' + t.file, def: true }));
  } catch (e) {}
  try {
    (await dbAll('tracks')).forEach((r) => JB.tracks.push({ id: r.id, name: r.name, url: URL.createObjectURL(r.blob) }));
    (await dbAll('portraits')).forEach((r) => { JB.portraits[r.id] = URL.createObjectURL(r.blob); });
  } catch (e) {}
  JB.tracks.forEach(probe);
  route();
}

init();
