/* Jukebox: offline music player. Characters are the artwork: a banner, a cast row and song covers.
   Songs and pictures you add are kept in IndexedDB on this device only. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

const svg = (body, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  home: svg('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  library: svg('<path d="M5 4v16M10 4v16M15 5l5 14"/>'),
  search: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20.5 20.5 15.3 15.3"/>'),
  play: svg('<path d="M7 4.5v15l13-7.5z"/>', true),
  pause: svg('<rect x="6" y="4.5" width="4.2" height="15" rx="1"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1"/>', true),
  prev: svg('<path d="M19 5.3v13.4L8.3 12z"/><rect x="4.6" y="5.3" width="2.2" height="13.4" rx="1"/>', true),
  next: svg('<path d="M5 5.3v13.4L15.7 12z"/><rect x="17.2" y="5.3" width="2.2" height="13.4" rx="1"/>', true),
  shuffle: svg('<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  repeat: svg('<path d="M4.5 8H16a4 4 0 014 4v1M15 4.3 20 8l-5 3.7M19.5 16H8a4 4 0 01-4-4v-1M9 19.7 4 16l5-3.7"/>'),
  heart: svg('<path d="M12 20s-8-4.9-8-10.8A4.4 4.4 0 0112 6.6a4.4 4.4 0 018 2.6C20 15.1 12 20 12 20z"/>'),
  heartFull: svg('<path d="M12 20s-8-4.9-8-10.8A4.4 4.4 0 0112 6.6a4.4 4.4 0 018 2.6C20 15.1 12 20 12 20z"/>', true),
  queue: svg('<path d="M4 6h16M4 11h16M4 16h9M17 14v7l5-3.5z"/>'),
  speaker: svg('<path d="M4 9v6h4l5 4V5L8 9zM16.3 9a4 4 0 010 6M18.8 6.5a7.5 7.5 0 010 11"/>'),
  add: svg('<path d="M12 5v14M5 12h14"/>'),
  close: svg('<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>'),
  down: svg('<path d="m5 9 7 7 7-7"/>'),
  dots: svg('<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>', true),
  moon: svg('<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>'),
  image: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  install: svg('<path d="M12 3v12.5M7 11l5 5 5-5M5 19.5h14"/>'),
};

const CAST = [
  { id: 'beatrice', name: 'Beatrice', hue: 42 },
  { id: 'battler', name: 'Battler', hue: 6 },
  { id: 'bernkastel', name: 'Bernkastel', hue: 262 },
  { id: 'lambdadelta', name: 'Lambdadelta', hue: 326 },
  { id: 'featherine', name: 'Featherine', hue: 285 },
  { id: 'ange', name: 'Ange', hue: 18 },
  { id: 'sayo', name: 'Sayo', hue: 145 },
  { id: 'family', name: 'The Ushiromiya Family', hue: 200 },
];
const SCENE_COUNT = 8;
const castById = (id) => CAST.find((c) => c.id === id);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* songs that were put on a character earlier keep that character as their cover */
function oldChoices() {
  const out = {};
  Object.entries(load('jbLists', {})).forEach(([cast, ids]) => ids.forEach((id) => { out[id] = cast; }));
  return out;
}

const settings = load('jbSettings', {});
const JB = {
  tracks: [], current: null, context: '', queue: [],
  shuffle: !!settings.shuffle, repeat: !!settings.repeat, vol: settings.vol ?? 1,
  liked: load('jbLiked', []), playlists: load('jbPlaylists', []), recent: load('jbRecent', []),
  covers: load('jbCovers', null) || oldChoices(), star: load('jbStar', 'beatrice'),
  portraits: {}, view: 'home', arg: '', search: '', sleepAt: 0, sleepMin: 0, failures: 0, ready: false,
};

const audio = $('#audio');
const byId = (id) => JB.tracks.find((t) => t.id === id);
const known = (ids) => (ids || []).filter((id) => byId(id));
const fmtT = (s) => { s = isFinite(s) && s > 0 ? Math.floor(s) : 0; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const saveSettings = () => save('jbSettings', { shuffle: JB.shuffle, repeat: JB.repeat, vol: JB.vol });

/* a "key" names a list of songs: all, liked, pl:<id> */
function songsOf(key) {
  if (key === 'liked') return known(JB.liked);
  if (key.startsWith('pl:')) return known(JB.playlists.find((p) => p.id === key.slice(3))?.songs);
  return JB.tracks.map((t) => t.id);
}
function nameOf(key) {
  if (key === 'liked') return 'Liked songs';
  if (key.startsWith('pl:')) return JB.playlists.find((p) => p.id === key.slice(3))?.name || 'Playlist';
  return 'All songs';
}

/* ---------- artwork: your character pictures, with painted scenes until you add them ---------- */
const sceneFor = (id) => `art/scene-${([...String(id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % SCENE_COUNT) + 1}.jpg`;
const withPictures = () => CAST.filter((c) => JB.portraits[c.id]);
function castOf(id) {
  if (JB.portraits[JB.covers[id]]) return castById(JB.covers[id]);
  const list = withPictures();
  return list.length ? list[Math.max(0, JB.tracks.findIndex((t) => t.id === id)) % list.length] : null;
}
function artSrc(id) {
  if (!id) return 'icons/icon-512.png';
  const c = castOf(id);
  return c ? JB.portraits[c.id] : sceneFor(id);
}
const cover = (id) => `<img class="cover" src="${artSrc(id)}" alt="">`;
const subOf = (t) => castOf(t.id)?.name || (t.def ? 'Golden Board' : 'Your music');
function listCover(key) {
  if (key === 'liked') return `<span class="cover liked">${ICONS.heartFull}</span>`;
  const first = songsOf(key)[0];
  return first ? cover(first) : `<span class="cover blank">${ICONS.library}</span>`;
}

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

/* ---------- building blocks ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2400);
}
const flutter = () => `<span class="flutter" aria-hidden="true">${[0, 1, 2, 3].map(() => `<i>${butterflyParticleSvg()}</i>`).join('')}</span>`;
const shard = (cls, scene) => `<span class="shard ${cls}" aria-hidden="true"><i style="background-image:url(art/scene-${scene}.jpg)"></i></span>`;

function songCard(id) {
  const t = byId(id);
  return `<div class="song tilt" role="button" tabindex="0" data-act="play" data-id="${id}" data-ctx="" style="--h:${castOf(id)?.hue ?? 42}">
    <div class="song-art"><div class="char-in">${cover(id)}<span class="shine"></span><span class="fab">${ICONS.play}</span></div>${flutter()}</div>
    <b>${esc(t.name)}</b><small>${esc(subOf(t))}</small>
  </div>`;
}
function listCard(key) {
  return `<div class="song tilt" role="button" tabindex="0" data-act="go" data-go="${key.replace(':', '-')}">
    <div class="song-art"><div class="char-in">${listCover(key)}<span class="shine"></span></div></div>
    <b>${esc(nameOf(key))}</b><small>${plural(songsOf(key).length, 'song')}</small>
  </div>`;
}
function castCard(c) {
  const src = JB.portraits[c.id];
  return `<div class="cast tilt ${src && c.id === JB.star ? 'star' : ''}" role="button" tabindex="0" data-act="${src ? 'star' : 'portrait'}" data-id="${c.id}" style="--h:${c.hue}">
    <div class="cast-art"><div class="char-in">${src ? `<img class="char-img" src="${src}" alt="${c.name}">` : `<span class="nopic">${ICONS.add}<small>Add picture</small></span>`}<span class="shine"></span></div>${flutter()}</div>
    <b>${c.name}</b>
  </div>`;
}

/* the big banner: whoever you picked from the cast */
function hero() {
  const pics = withPictures();
  if (!pics.length) return `
    <section class="hero empty-hero" style="--h:42">
      <span class="hero-bg" style="background-image:url(art/scene-1.jpg)"></span>
      <div class="hero-text">
        <h1>Bring in the cast</h1>
        <p>Choose <strong>character-pictures.zip</strong>, or drag your pictures onto this window. They stay on this device.</p>
        <div class="actions"><button class="btn gold" data-act="pictures">${ICONS.image}<span>Add character pictures</span></button></div>
      </div>
      ${shard('s1', 3)}${shard('s2', 8)}
    </section>`;
  const c = pics.find((p) => p.id === JB.star) || pics[0];
  const src = JB.portraits[c.id];
  return `
    <section class="hero" style="--h:${c.hue}">
      <span class="hero-bg" style="background-image:url('${src}')"></span>
      <div class="hero-text">
        <h1>${c.name}</h1>
        <p>${plural(JB.tracks.length, 'song')} on the board</p>
        <div class="actions">
          <button class="btn gold" data-act="shuffleAll">${ICONS.shuffle}<span>Shuffle play</span></button>
          <button class="btn" data-act="portrait" data-id="${c.id}">${ICONS.image}<span>Change picture</span></button>
        </div>
      </div>
      ${shard('s1', 3)}${shard('s2', 8)}
      <div class="hero-art tilt"><div class="char-in"><img class="char-img" src="${src}" alt="${c.name}"><span class="shine"></span></div>${flutter()}</div>
    </section>`;
}

function likeButton(id) {
  const on = JB.liked.includes(id);
  return `<button class="ctl like ${on ? 'on' : ''}" data-act="like" data-id="${id}" title="${on ? 'Remove from liked songs' : 'Like'}">${on ? ICONS.heartFull : ICONS.heart}</button>`;
}
function rowHTML(id, i, key) {
  const t = byId(id);
  return `<li class="row ${id === JB.current ? 'on' : ''}" data-track="${id}">
    <button class="row-main" data-act="play" data-id="${id}" data-ctx="${key}">
      <span class="row-num"><em>${i + 1}</em><span class="eq"><i></i><i></i><i></i></span>${ICONS.play}</span>
      ${cover(id)}
      <span class="row-text"><span class="row-name">${esc(t.name)}</span><span class="row-sub">${esc(subOf(t))}</span></span>
      <span class="row-dur" data-dur="${id}">${t.dur ? fmtT(t.dur) : ''}</span>
    </button>
    ${likeButton(id)}
    <button class="ctl" data-act="menu" data-id="${id}" title="More options">${ICONS.dots}</button>
  </li>`;
}
const rows = (ids, key) => `<ol class="rows">${ids.map((id, i) => rowHTML(id, i, key)).join('')}</ol>`;
const emptyNote = (text) => `<p class="empty">${text}</p>`;
const shelf = (title, inner, cls, more) => `<section><header class="shelf-head"><h2>${title}</h2>${more || ''}</header><div class="${cls}">${inner}</div></section>`;

function listPage(key, extra) {
  const ids = songsOf(key);
  return `
  <header class="page-head">
    <span class="page-cover">${listCover(key)}</span>
    <div><h1>${esc(nameOf(key))}</h1><p>${plural(ids.length, 'song')}</p></div>
  </header>
  <div class="page-actions">
    <button class="btn gold" data-act="playKey" data-key="${key}" ${ids.length ? '' : 'disabled'}>${ICONS.play}<span>Play</span></button>
    <button class="ctl ${JB.shuffle ? 'active' : ''}" data-act="shuffle" title="Shuffle">${ICONS.shuffle}</button>
    ${extra}
  </div>
  ${ids.length ? rows(ids, key) : emptyNote('No songs here yet.')}`;
}

const playlistKeys = () => ['liked', ...JB.playlists.map((p) => 'pl:' + p.id)];

/* ---------- views ---------- */
const VIEWS = {
  home() {
    const recent = known(JB.recent).slice(0, 8);
    return `
    ${hero()}
    ${shelf('The cast', CAST.map(castCard).join(''), 'castrow', `<button class="link" data-act="pictures">Add pictures</button>`)}
    ${shelf('Your songs', JB.tracks.map((t) => songCard(t.id)).join(''), 'songs', `<button class="link" data-act="add">Add music</button>`)}
    ${recent.length ? shelf('Recently played', recent.map(songCard).join(''), 'songs') : ''}
    ${shelf('Playlists', playlistKeys().map(listCard).join(''), 'songs', `<button class="link" data-act="newList">New playlist</button>`)}`;
  },
  search() {
    return `
    <label class="search phone-only">${ICONS.search}<input id="phoneSearch" type="search" placeholder="Search your music" value="${esc(JB.search)}" autocomplete="off"></label>
    <div id="results">${searchResults()}</div>`;
  },
  library() {
    return `
    <header class="shelf-head"><h2>Your library</h2><button class="btn" data-act="newList">${ICONS.add}<span>New playlist</span></button></header>
    <div class="songs">${[...playlistKeys(), 'all'].map(listCard).join('')}</div>
    <div class="page-actions"><button class="btn" data-act="add">${ICONS.add}<span>Add music</span></button><button class="btn" data-act="pictures">${ICONS.image}<span>Add character pictures</span></button></div>`;
  },
  liked() { return listPage('liked', ''); },
  all() { return listPage('all', `<button class="btn" data-act="add">${ICONS.add}<span>Add music</span></button>`); },
  pl() {
    const p = JB.playlists.find((x) => x.id === JB.arg);
    if (!p) return emptyNote('That playlist no longer exists.');
    return listPage('pl:' + p.id, `<button class="btn" data-act="pick" data-key="pl:${p.id}">${ICONS.add}<span>Add songs</span></button>
      <button class="btn quiet" data-act="dropList" data-id="${p.id}">Delete playlist</button>`);
  },
};

function searchResults() {
  const q = JB.search.trim().toLowerCase();
  const ids = JB.tracks.filter((t) => !q || (t.name + ' ' + subOf(t)).toLowerCase().includes(q)).map((t) => t.id);
  return ids.length ? shelf(q ? 'Songs' : 'All songs', rows(ids, ''), '') : emptyNote(`Nothing matches “${esc(JB.search)}”.`);
}

function upNext() {
  const queued = JB.queue.map((id, i) => ({ id, i })).filter((u) => byId(u.id));
  if (JB.shuffle) return queued;
  const ids = songsOf(JB.context).length ? songsOf(JB.context) : songsOf('all');
  const from = ids.indexOf(JB.current);
  const rest = [];
  for (let k = 1; k <= Math.min(ids.length - (from >= 0 ? 1 : 0), 5); k++) rest.push({ id: ids[(from + k) % ids.length] });
  return queued.concat(rest);
}
function queueHTML() {
  const list = upNext();
  if (!list.length) return emptyNote(JB.shuffle ? 'Shuffle is on.' : 'Nothing queued.');
  return `<ol class="queue">${list.map((u) => `<li>
    <button data-act="play" data-id="${u.id}">${cover(u.id)}<span class="row-text"><span class="row-name">${esc(byId(u.id).name)}</span><span class="row-sub">${esc(subOf(byId(u.id)))}</span></span></button>
    ${u.i !== undefined ? `<button class="ctl" data-act="unqueue" data-i="${u.i}" title="Remove from queue">${ICONS.close}</button>` : ''}
  </li>`).join('')}</ol>`;
}

/* ---------- painting the page ---------- */
function render() {
  const view = $('#view');
  const scroll = view.scrollTop;
  view.innerHTML = VIEWS[JB.view]();
  view.scrollTop = scroll;
  const s = $('#phoneSearch');
  if (s) s.oninput = () => { JB.search = s.value; $('#topSearch').value = s.value; $('#results').innerHTML = searchResults(); };
  const nav = [['home', 'Home', 'home'], ['search', 'Search', 'search'], ['library', 'Library', 'library']]
    .map(([v, label, icon]) => `<a class="nav ${JB.view === v ? 'on' : ''}" href="#${v}">${ICONS[icon]}<span>${label}</span></a>`).join('');
  $('#tabs').innerHTML = nav;
  const here = JB.view === 'pl' ? 'pl:' + JB.arg : JB.view;
  $('#side').innerHTML = `${nav}
    <header class="side-head"><h3>Playlists</h3><button class="ctl" data-act="newList" title="New playlist">${ICONS.add}</button></header>
    ${[...playlistKeys(), 'all'].map((k) => `<a class="lib-item ${k === here ? 'on' : ''}" href="#${k.replace(':', '-')}">${listCover(k)}<span class="row-text"><span class="row-name">${esc(nameOf(k))}</span><span class="row-sub">${plural(songsOf(k).length, 'song')}</span></span></a>`).join('')}`;
  renderPlayback();
}

/* everything that follows the current song, without rebuilding the page you are scrolling */
function renderPlayback() {
  const t = byId(JB.current);
  const playing = !!t && !audio.paused;
  $('#app').classList.toggle('playing', playing);
  $('#app').classList.toggle('has-now', !!t);
  $$('.row[data-track]').forEach((r) => r.classList.toggle('on', r.dataset.track === JB.current));
  $('#pName').textContent = t ? t.name : 'Nothing playing';
  $('#pSub').textContent = t ? subOf(t) : 'Pick a song';
  $('#pCover').innerHTML = cover(JB.current);
  $('#pLike').innerHTML = t ? likeButton(t.id) : '';
  $('#pToggle').innerHTML = playing ? ICONS.pause : ICONS.play;
  $('#pShuffle').classList.toggle('active', JB.shuffle);
  $('#pRepeat').classList.toggle('active', JB.repeat);
  $('#now').innerHTML = t ? `
    <div class="now-art tilt"><div class="char-in">${cover(t.id)}<span class="shine"></span></div>${flutter()}</div>
    <div class="now-title"><div><h3>${esc(t.name)}</h3><p>${esc(subOf(t))}</p></div>${likeButton(t.id)}</div>
    <button class="btn" data-act="coverMenu" data-id="${t.id}">${ICONS.image}<span>Change cover</span></button>
    <div class="box"><h4>Next up</h4>${queueHTML()}</div>` : '';
  renderFull();
}

function renderFull() {
  const full = $('#full');
  const t = byId(JB.current);
  if (!full.classList.contains('on') || !t) return;
  const scroll = full.scrollTop;
  full.style.setProperty('--art', `url("${artSrc(t.id)}")`);
  full.innerHTML = `
    <div class="full-in">
      <header><button class="ctl" data-act="closeFull" title="Close">${ICONS.down}</button><p>${esc(nameOf(JB.context || 'all'))}</p><button class="ctl" data-act="menu" data-id="${t.id}" title="More options">${ICONS.dots}</button></header>
      <div class="full-art">${cover(t.id)}</div>
      <div class="now-title"><div><h3>${esc(t.name)}</h3><p>${esc(subOf(t))}</p></div>${likeButton(t.id)}</div>
      <div class="seek"><span id="fCur">${fmtT(audio.currentTime)}</span><input id="fSeek" type="range" min="0" max="1000" value="${audio.duration ? (audio.currentTime / audio.duration) * 1000 : 0}" aria-label="Seek"><span id="fDur">${fmtT(audio.duration)}</span></div>
      <div class="full-btns">
        <button class="ctl ${JB.shuffle ? 'active' : ''}" data-act="shuffle" title="Shuffle">${ICONS.shuffle}</button>
        <button class="ctl" data-act="prev" title="Previous">${ICONS.prev}</button>
        <button class="play-main" data-act="toggle" title="Play or pause">${audio.paused ? ICONS.play : ICONS.pause}</button>
        <button class="ctl" data-act="next" title="Next">${ICONS.next}</button>
        <button class="ctl ${JB.repeat ? 'active' : ''}" data-act="repeat" title="Repeat this song">${ICONS.repeat}</button>
      </div>
      <button class="btn ${JB.sleepMin ? 'gold' : ''}" data-act="sleep">${ICONS.moon}<span>${JB.sleepMin ? 'Sleep in ' + Math.max(1, Math.ceil((JB.sleepAt - Date.now()) / 60000)) + ' min' : 'Sleep timer'}</span></button>
      <div class="box"><h4>Next up</h4>${queueHTML()}</div>
    </div>`;
  $('#fSeek').oninput = (e) => seekTo(e.target.value / 1000);
  full.scrollTop = scroll;
}
function openFull() {
  if (!JB.current) return;
  $('#full').classList.add('on');
  history.pushState({ full: true }, '');
  renderFull();
}
function closeFull() { $('#full').classList.remove('on'); }

function route() {
  const [view, ...rest] = location.hash.slice(1).split('-');
  JB.view = VIEWS[view] ? view : 'home';
  JB.arg = rest.join('-');
  closeSheet(); closeFull();
  if (JB.ready) { render(); $('#view').scrollTop = 0; }
}

/* ---------- playback ---------- */
function play(id, ctx) {
  const t = byId(id);
  if (!t) return;
  if (ctx !== undefined) JB.context = ctx;
  JB.current = id;
  JB.recent = [id, ...JB.recent.filter((x) => x !== id)].slice(0, 12);
  save('jbRecent', JB.recent);
  audio.src = t.url;
  fixDuration(audio);
  audio.play().catch(() => {});
  setMediaInfo(t);
  renderPlayback();
}
function playKey(key) {
  const ids = songsOf(key);
  if (!ids.length) return toast('Add some songs first');
  JB.queue = [];
  play(ids[JB.shuffle ? Math.floor(Math.random() * ids.length) : 0], key === 'all' ? '' : key);
}
/* some files report no duration until you seek past the end once */
function fixDuration(a) {
  a.addEventListener('loadedmetadata', () => {
    if (isFinite(a.duration)) return;
    a.addEventListener('timeupdate', () => { a.currentTime = 0; }, { once: true });
    a.currentTime = 1e10;
  }, { once: true });
}
function toggle() {
  if (!JB.current) { playKey('all'); return; }
  if (audio.paused) audio.play().catch(() => {}); else audio.pause();
}
function step(dir) {
  if (dir > 0 && JB.queue.length) return play(JB.queue.shift());
  const ids = songsOf(JB.context).length ? songsOf(JB.context) : songsOf('all');
  if (!ids.length) return;
  let i = ids.indexOf(JB.current);
  if (JB.shuffle && ids.length > 1) { let r; do { r = Math.floor(Math.random() * ids.length); } while (r === i); i = r; }
  else i = (i + dir + ids.length) % ids.length;
  play(ids[i]);
}
const next = () => step(1);
const prev = () => { if (audio.currentTime > 3) audio.currentTime = 0; else step(-1); };
function seekTo(f) { if (isFinite(audio.duration)) audio.currentTime = f * audio.duration; }

function onTime() {
  const c = audio.currentTime, d = audio.duration;
  if (JB.sleepMin && Date.now() >= JB.sleepAt) { JB.sleepMin = 0; audio.pause(); toast('Sleep timer: paused'); }
  const pos = isFinite(d) && d ? (c / d) * 1000 : 0;
  [['#pSeek', '#pCur', '#pDur'], ['#fSeek', '#fCur', '#fDur']].forEach(([s, cur, dur]) => {
    const el = $(s); if (!el) return;
    if (document.activeElement !== el) el.value = pos;
    el.style.setProperty('--p', pos / 10 + '%');
    $(cur).textContent = fmtT(c); $(dur).textContent = fmtT(d);
  });
  $('#miniFill').style.width = pos / 10 + '%';
}

function setMediaInfo(t) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: t.name, artist: subOf(t), album: nameOf(JB.context || 'all'),
    artwork: [{ src: artSrc(t.id), sizes: '512x512' }],
  });
}

/* ---------- songs, pictures, playlists ---------- */
async function importAudio(list) {
  for (const [k, f] of list.entries()) {
    const rec = { id: 'u-' + Date.now() + '-' + k, name: f.name.replace(/\.[^.]+$/, ''), blob: f };
    try { await dbWrite('tracks', (s) => s.put(rec)); } catch (e) { toast('Not enough space to keep that song'); }
    const t = { id: rec.id, name: rec.name, url: URL.createObjectURL(f) };
    JB.tracks.push(t);
    probe(t);
  }
  toast(`Added ${plural(list.length, 'song')}`);
  render();
}
/* read the pictures out of a .zip, so you don't have to unpack it first */
async function unzip(file) {
  const buf = await file.arrayBuffer();
  const view = new DataView(buf);
  const out = [];
  let at = 0;
  while (at + 30 <= buf.byteLength && view.getUint32(at, true) === 0x04034b50) {
    const method = view.getUint16(at + 8, true), size = view.getUint32(at + 18, true);
    const nameLen = view.getUint16(at + 26, true), extra = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, at + 30, nameLen));
    const start = at + 30 + nameLen + extra;
    const data = new Blob([new Uint8Array(buf, start, size)]);
    if (/\.(jpe?g|png|webp)$/i.test(name)) {
      const blob = method === 8 ? await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : data;
      out.push(new File([blob], name.split('/').pop(), { type: 'image/jpeg' }));
    }
    at = start + size;
  }
  return out;
}
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k); canvas.height = Math.round(bmp.height * k);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('no image'))), 'image/jpeg', 0.9));
}
async function setPortrait(cast, file) {
  const blob = await shrink(file);
  await dbWrite('portraits', (s) => s.put({ id: cast, blob }));
  if (JB.portraits[cast]) URL.revokeObjectURL(JB.portraits[cast]);
  JB.portraits[cast] = URL.createObjectURL(blob);
}
/* many pictures at once, matched by file name: beatrice.jpg, bernkastel.png ... */
async function importPictures(files) {
  let done = 0;
  for (const file of files) {
    let list = [file];
    if (/\.zip$/i.test(file.name)) { try { list = await unzip(file); } catch (e) { list = []; } }
    for (const f of list) {
      const stem = f.name.toLowerCase().replace(/\.[^.]+$/, '');
      const c = CAST.find((x) => stem.includes(x.id));
      if (!c) continue;
      try { await setPortrait(c.id, f); done++; } catch (e) {}
    }
  }
  toast(done ? `Added ${plural(done, 'picture')}` : 'Name the pictures after the characters, like beatrice.jpg');
  render();
}
/* files picked or dropped: audio becomes songs, pictures and zips become the cast */
function takeFiles(files) {
  const songs = files.filter((f) => /^audio/.test(f.type) || /\.(opus|ogg|mp3|m4a|wav|flac)$/i.test(f.name));
  const pics = files.filter((f) => /^image/.test(f.type) || /\.(zip|jpe?g|png|webp)$/i.test(f.name));
  if (songs.length) importAudio(songs);
  if (pics.length) importPictures(pics);
  if (!songs.length && !pics.length) toast('Drop songs, pictures or the pictures zip');
}
async function removeTrack(id) {
  const i = JB.tracks.findIndex((t) => t.id === id);
  if (i < 0 || JB.tracks[i].def) return;
  const [t] = JB.tracks.splice(i, 1);
  const drop = (l) => (l || []).filter((x) => x !== id);
  JB.queue = drop(JB.queue); JB.liked = drop(JB.liked); JB.recent = drop(JB.recent);
  JB.playlists.forEach((p) => { p.songs = drop(p.songs); });
  delete JB.covers[id];
  save('jbCovers', JB.covers); save('jbLiked', JB.liked); save('jbPlaylists', JB.playlists); save('jbRecent', JB.recent);
  if (JB.current === id) { JB.current = null; audio.pause(); audio.removeAttribute('src'); audio.load(); closeFull(); }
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
function toggleIn(key, id) {
  const p = JB.playlists.find((x) => x.id === key.slice(3));
  if (!p) return;
  p.songs = p.songs.includes(id) ? p.songs.filter((x) => x !== id) : p.songs.concat(id);
  save('jbPlaylists', JB.playlists);
}
function like(id) {
  JB.liked = JB.liked.includes(id) ? JB.liked.filter((x) => x !== id) : [id, ...JB.liked];
  save('jbLiked', JB.liked);
  render();
}

/* ---------- menus ---------- */
let sheetBody = null;
function openSheet(title, body) {
  sheetBody = body;
  $('#sheet').innerHTML = `<header><h3>${esc(title)}</h3><button class="ctl" data-act="closeSheet" title="Close">${ICONS.close}</button></header><div class="sheet-body">${body()}</div>`;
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
    <button class="item" data-act="coverMenu" data-id="${id}">Change cover</button>
    ${JB.playlists.length ? `<p class="label">Playlists</p>${JB.playlists.map((p) => `<button class="item" data-act="toggleIn" data-key="pl:${p.id}" data-id="${id}">${check(p.songs.includes(id))}${esc(p.name)}</button>`).join('')}` : ''}
    ${t.def ? '' : `<button class="item danger" data-act="remove" data-id="${id}">${STAKE_SVG}<span>Remove from library</span></button>`}`);
}
function coverMenu(id) {
  const pics = withPictures();
  openSheet('Choose a cover', () => pics.length
    ? `<div class="faces">${pics.map((c) => `<button class="${JB.covers[id] === c.id ? 'on' : ''}" data-act="setCover" data-id="${id}" data-cast="${c.id}"><img src="${JB.portraits[c.id]}" alt=""><span>${c.name}</span></button>`).join('')}</div>
       <button class="item" data-act="setCover" data-id="${id}" data-cast="">Choose for me</button>`
    : `<p class="empty">Add your character pictures first.</p><button class="item" data-act="pictures">Add character pictures</button>`);
}
function songPicker(key) {
  openSheet('Songs for ' + nameOf(key), () => JB.tracks.map((t) =>
    `<button class="item" data-act="toggleIn" data-key="${key}" data-id="${t.id}">${check(songsOf(key).includes(t.id))}${esc(t.name)}</button>`).join(''));
}
function newList() {
  openSheet('New playlist', () => `<form id="newForm"><input id="newName" maxlength="40" placeholder="Playlist name" autocomplete="off"><button class="btn gold">Create</button></form>`);
  $('#newForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('#newName').value.trim() || `Playlist ${JB.playlists.length + 1}`;
    const p = { id: String(Date.now()), name, songs: [] };
    JB.playlists.push(p);
    save('jbPlaylists', JB.playlists);
    closeSheet();
    location.hash = 'pl-' + p.id;
  };
  $('#newName').focus();
}

/* ---------- one click handler for everything ---------- */
let installEvent = null;
let pendingCast = null;
const ACTIONS = {
  go: (d) => { location.hash = d.go; },
  play: (d) => play(d.id, d.ctx),
  playKey: (d) => playKey(d.key),
  shuffleAll: () => { JB.shuffle = true; saveSettings(); playKey('all'); render(); },
  star: (d) => { JB.star = d.id; save('jbStar', d.id); render(); $('#view').scrollTo({ top: 0, behavior: 'smooth' }); },
  toggle, next, prev, newList, closeSheet,
  shuffle: () => { JB.shuffle = !JB.shuffle; saveSettings(); render(); },
  repeat: () => { JB.repeat = !JB.repeat; saveSettings(); renderPlayback(); },
  like: (d) => like(d.id),
  menu: (d) => songMenu(d.id),
  coverMenu: (d) => coverMenu(d.id),
  setCover: (d) => { if (d.cast) JB.covers[d.id] = d.cast; else delete JB.covers[d.id]; save('jbCovers', JB.covers); closeSheet(); render(); },
  add: () => $('#audioInput').click(),
  pictures: () => { closeSheet(); $('#picInput').click(); },
  portrait: (d) => { pendingCast = d.id; $('#imgInput').click(); },
  pick: (d) => songPicker(d.key),
  dropList: (d) => openSheet('Delete this playlist?', () => `<button class="item danger" data-act="reallyDrop" data-id="${d.id}">Yes, delete it</button><button class="item" data-act="closeSheet">Keep it</button>`),
  reallyDrop: (d) => { JB.playlists = JB.playlists.filter((p) => p.id !== d.id); save('jbPlaylists', JB.playlists); closeSheet(); location.hash = 'home'; },
  playNext: (d) => { JB.queue.unshift(d.id); closeSheet(); toast('Plays next'); renderPlayback(); },
  enqueue: (d) => { JB.queue.push(d.id); closeSheet(); toast('Added to queue'); renderPlayback(); },
  unqueue: (d) => { JB.queue.splice(+d.i, 1); renderPlayback(); },
  toggleIn: (d) => { toggleIn(d.key, d.id); updateSheet(); render(); },
  remove: (d) => { closeSheet(); removeTrack(d.id); },
  closeFull: () => history.back(),
  sleep: () => {
    const steps = [0, 15, 30, 60];
    JB.sleepMin = steps[(steps.indexOf(JB.sleepMin) + 1) % steps.length];
    JB.sleepAt = Date.now() + JB.sleepMin * 60000;
    toast(JB.sleepMin ? `Music pauses in ${JB.sleepMin} minutes` : 'Sleep timer off');
    renderPlayback();
  },
  install: async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice; installEvent = null; $('#installBtn').hidden = true; },
};

/* covers lean towards the pointer */
function wireTilt() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest('.tilt');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(2) + 'deg');
    el.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest('.tilt');
    if (el && !el.contains(e.relatedTarget)) ['--rx', '--ry', '--mx', '--my'].forEach((p) => el.style.removeProperty(p));
  });
}

async function init() {
  $('#searchIco').innerHTML = ICONS.search;
  $('#installBtn').innerHTML = ICONS.install + '<span>Install</span>';
  $('#pPrev').innerHTML = ICONS.prev;
  $('#pNext').innerHTML = ICONS.next;
  $('#pRepeat').innerHTML = ICONS.repeat;
  $('#pShuffle').innerHTML = ICONS.shuffle;
  $('#volIco').innerHTML = ICONS.speaker;
  $('#pExpand').innerHTML = ICONS.queue;
  $('#brand').innerHTML = butterflyParticleSvg() + '<span>Jukebox</span>';

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) ACTIONS[el.dataset.act](el.dataset);
  });
  $('#pToggle').onclick = toggle;
  $('#pNext').onclick = next;
  $('#pPrev').onclick = prev;
  $('#pShuffle').onclick = ACTIONS.shuffle;
  $('#pRepeat').onclick = ACTIONS.repeat;
  $('#pTrack').onclick = openFull;
  $('#pExpand').onclick = openFull;
  $('#backdrop').onclick = closeSheet;
  $('#pSeek').oninput = (e) => seekTo(e.target.value / 1000);
  $('#pVol').value = JB.vol * 100;
  $('#pVol').style.setProperty('--p', JB.vol * 100 + '%');
  $('#pVol').oninput = (e) => { JB.vol = e.target.value / 100; audio.volume = JB.vol; e.target.style.setProperty('--p', e.target.value + '%'); saveSettings(); };
  const top = $('#topSearch');
  top.onfocus = () => { if (JB.view !== 'search') location.hash = 'search'; };
  top.oninput = () => {
    JB.search = top.value;
    if (JB.view !== 'search') { location.hash = 'search'; return; }
    $('#results').innerHTML = searchResults();
  };
  $('#audioInput').onchange = (e) => { takeFiles([...e.target.files]); e.target.value = ''; };
  $('#picInput').onchange = (e) => { importPictures([...e.target.files]); e.target.value = ''; };
  $('#imgInput').onchange = (e) => {
    const f = e.target.files[0];
    if (f && pendingCast) setPortrait(pendingCast, f).then(() => { JB.star = pendingCast; save('jbStar', JB.star); render(); }).catch(() => toast('That picture could not be opened'));
    e.target.value = '';
  };
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) takeFiles([...e.dataTransfer.files]); });

  wireTilt();
  audio.volume = JB.vol;
  audio.addEventListener('timeupdate', onTime);
  audio.addEventListener('play', renderPlayback);
  audio.addEventListener('pause', renderPlayback);
  audio.addEventListener('playing', () => { JB.failures = 0; });
  audio.addEventListener('ended', () => {
    if (JB.repeat) { audio.currentTime = 0; audio.play().catch(() => {}); }
    else next();
  });
  audio.addEventListener('error', () => {
    if (!audio.getAttribute('src')) return;
    if (++JB.failures < JB.tracks.length) next(); else toast('That song could not be played');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('#sheet').classList.contains('on')) closeSheet(); else if ($('#full').classList.contains('on')) history.back(); return; }
    if ((e.key === 'Enter' || e.code === 'Space') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); return; }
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

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; $('#installBtn').hidden = false; });
  window.addEventListener('appinstalled', () => { installEvent = null; $('#installBtn').hidden = true; });
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', () => closeFull());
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
  JB.ready = true;
  route();
}

init();
