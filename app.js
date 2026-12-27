/* Jukebox: offline music player with character pages, playlists, liked songs, queue and sleep timer.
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
  heart: svg('<path d="M12 20s-8-4.9-8-10.8A4.4 4.4 0 0112 6.6a4.4 4.4 0 018 2.6C20 15.100 12 20 12 20z"/>'),
  heartFull: svg('<path d="M12 20s-8-4.9-8-10.8A4.4 4.4 0 0112 6.600a4.4 4.4 0 018 2.6C20 15.1 12 20 12 20z"/>', true),
  queue: svg('<path d="M4 6h16M4 11h16M4 16h9M17 14v7l5-3.500z"/>'),
  speaker: svg('<path d="M4 9v6h4l5 4V5L8 9zM16.3 9a4 4 0 010 6M18.800 6.500a7.500 7.500 0 010 11"/>'),
  add: svg('<path d="M12 5v14M5 12h14"/>'),
  close: svg('<path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>'),
  down: svg('<path d="m5 9 7 7 7-7"/>'),
  dots: svg('<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>', true),
  moon: svg('<path d="M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z"/>'),
  image: svg('<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.600"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  install: svg('<path d="M12 3v12.500M7 11l5 5 5-5M5 19.500h14"/>'),
};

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
const SCENE_COUNT = 8;
const seatById = (id) => SEATS.find((s) => s.id === id);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const settings = load('jbSettings', {});
const JB = {
  tracks: [], current: null, context: '', queue: [],
  shuffle: !!settings.shuffle, repeat: !!settings.repeat, vol: settings.vol ?? 1,
  lists: load('jbLists', {}), liked: load('jbLiked', []), playlists: load('jbPlaylists', []), recent: load('jbRecent', []),
  portraits: {}, view: 'home', arg: '', search: '', filter: 'all', sleepAt: 0, sleepMin: 0, failures: 0, ready: false,
};

const audio = $('#audio');
const byId = (id) => JB.tracks.find((t) => t.id === id);
const known = (ids) => (ids || []).filter((id) => byId(id));
const fmtT = (s) => { s = isFinite(s) && s > 0 ? Math.floor(s) : 0; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const saveSettings = () => save('jbSettings', { shuffle: JB.shuffle, repeat: JB.repeat, vol: JB.vol });

/* a "key" names any list of songs: all, liked, char:<id>, pl:<id> */
function songsOf(key) {
  if (key === 'liked') return known(JB.liked);
  if (key.startsWith('char:')) return known(JB.lists[key.slice(5)]);
  if (key.startsWith('pl:')) return known(JB.playlists.find((p) => p.id === key.slice(3))?.songs);
  return JB.tracks.map((t) => t.id);
}
function nameOf(key) {
  if (key === 'liked') return 'Liked songs';
  if (key.startsWith('char:')) return seatById(key.slice(5)).name;
  if (key.startsWith('pl:')) return JB.playlists.find((p) => p.id === key.slice(3))?.name || 'Playlist';
  return 'All songs';
}
const charsOf = (id) => SEATS.filter((s) => (JB.lists[s.id] || []).includes(id));
const subOf = (t) => charsOf(t.id).map((s) => s.name).join(', ') || (t.def ? 'Golden Board' : 'Your music');
const sceneFor = (id) => `art/scene-${([...String(id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % SCENE_COUNT) + 1}.jpg`;

/* a character's picture is the one you added; until then, their emblem */
const faceOf = (seat) => JB.portraits[seat.id] || `art/emblem-${seat.id}.jpg`;
function artSrc(id) {
  if (!id) return 'icons/icon-512.png';
  const chars = charsOf(id);
  const from = JB.context.startsWith('char:') && chars.find((s) => 'char:' + s.id === JB.context);
  const s = from || chars[0];
  return s ? faceOf(s) : sceneFor(id);
}
const cover = (id) => `<img class="cover" src="${artSrc(id)}" alt="">`;
function listCover(key) {
  if (key === 'liked') return `<span class="cover liked">${ICONS.heartFull}</span>`;
  if (key.startsWith('char:')) return `<img class="cover round" src="${faceOf(seatById(key.slice(5)))}" alt="">`;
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
const fab = (key) => `<button class="fab" data-act="playKey" data-key="${key}" title="Play ${esc(nameOf(key))}">${ICONS.play}</button>`;
const flutter = () => `<span class="flutter" aria-hidden="true">${[0, 1, 2, 3].map(() => `<i>${butterflyParticleSvg()}</i>`).join('')}</span>`;

function charCard(s) {
  const n = songsOf('char:' + s.id).length;
  return `<div class="char tilt ${JB.portraits[s.id] ? '' : 'nopic'}" role="button" tabindex="0" data-act="go" data-go="char-${s.id}" style="--h:${s.hue}">
    <div class="char-in">
      <img class="char-img" src="${faceOf(s)}" alt="${s.name}" loading="lazy">
      <span class="shine"></span>
      <span class="char-text"><b>${s.name}</b><small>${plural(n, 'song')}</small></span>
      ${n ? fab('char:' + s.id) : ''}
    </div>
    ${flutter()}
  </div>`;
}
function songCard(id) {
  const t = byId(id);
  return `<div class="song tilt" role="button" tabindex="0" data-act="play" data-id="${id}" data-ctx="">
    <div class="song-art">${cover(id)}<span class="shine"></span><span class="fab">${ICONS.play}</span></div>
    <b>${esc(t.name)}</b><small>${esc(subOf(t))}</small>
  </div>`;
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
const hasAllPictures = () => SEATS.every((s) => JB.portraits[s.id]);

function listPage(key, tint, art, kind, extra) {
  const ids = songsOf(key);
  return `
  <header class="page-hero" style="--tint:${tint}">
    ${art}
    <div><p class="kind">${kind}</p><h1>${esc(nameOf(key))}</h1><p class="meta">${plural(ids.length, 'song')}</p></div>
  </header>
  <div class="page-actions">
    <button class="fab static" data-act="playKey" data-key="${key}" title="Play" ${ids.length ? '' : 'disabled'}>${ICONS.play}</button>
    <button class="ctl ${JB.shuffle ? 'active' : ''}" data-act="shuffle" title="Shuffle">${ICONS.shuffle}</button>
    ${extra}
  </div>
  ${ids.length ? rows(ids, key) : emptyNote('Nothing here yet.')}`;
}

/* ---------- views ---------- */
const VIEWS = {
  home() {
    const hour = new Date().getHours();
    const hello = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const quick = ['liked', ...JB.playlists.map((p) => 'pl:' + p.id), ...SEATS.filter((s) => songsOf('char:' + s.id).length).map((s) => 'char:' + s.id), 'all'].slice(0, 6);
    const recent = known(JB.recent).slice(0, 6);
    return `
    <h1 class="hello">${hello}</h1>
    <div class="quick">${quick.map((k) => `
      <div class="tile" role="button" tabindex="0" data-act="go" data-go="${k === 'all' ? 'all' : k.replace(':', '-')}">
        ${k === 'all' ? `<span class="cover blank">${ICONS.library}</span>` : listCover(k)}
        <span>${esc(nameOf(k))}</span>${songsOf(k).length ? fab(k) : ''}
      </div>`).join('')}
    </div>
    ${hasAllPictures() ? '' : `<div class="notice">
      <span><b>See the characters.</b> Select all the files in your character-pictures folder; they stay on this device.</span>
      <button class="btn gold" data-act="pictures">${ICONS.image}<span>Add character pictures</span></button>
    </div>`}
    ${shelf('Characters', SEATS.map(charCard).join(''), 'chars')}
    ${recent.length ? shelf('Recently played', recent.map(songCard).join(''), 'songs') : ''}
    ${shelf('All songs', JB.tracks.map((t) => songCard(t.id)).join(''), 'songs', `<button class="link" data-act="add">Add music</button>`)}`;
  },

  search() {
    return `
    <label class="search phone-only">${ICONS.search}<input id="phoneSearch" type="search" placeholder="Search your music" value="${esc(JB.search)}" autocomplete="off"></label>
    <div id="results">${searchResults()}</div>`;
  },

  library() {
    return `
    <header class="shelf-head"><h1 class="hello">Your library</h1><button class="btn" data-act="newList">${ICONS.add}<span>New playlist</span></button></header>
    ${libraryList()}
    <div class="page-actions"><button class="btn" data-act="add">${ICONS.add}<span>Add music</span></button><button class="btn" data-act="pictures">${ICONS.image}<span>Add character pictures</span></button></div>`;
  },

  char() {
    const s = seatById(JB.arg) || SEATS[0];
    return listPage('char:' + s.id, `hsl(${s.hue} 55% 28%)`,
      `<div class="hero-card tilt ${JB.portraits[s.id] ? '' : 'nopic'}" style="--h:${s.hue}"><div class="char-in"><img class="char-img" src="${faceOf(s)}" alt="${s.name}"><span class="shine"></span></div>${flutter()}</div>`,
      'Character',
      `<button class="btn" data-act="pick" data-key="char:${s.id}">${ICONS.add}<span>Add songs</span></button>
       <button class="btn" data-act="portrait" data-id="${s.id}">${ICONS.image}<span>${JB.portraits[s.id] ? 'Change picture' : 'Add picture'}</span></button>
       ${JB.portraits[s.id] ? `<button class="btn quiet" data-act="unportrait" data-id="${s.id}">Remove picture</button>` : ''}`);
  },

  liked() {
    return listPage('liked', '#6b4aa8', `<span class="hero-cover">${listCover('liked')}</span>`, 'Playlist', '');
  },

  pl() {
    const p = JB.playlists.find((x) => x.id === JB.arg);
    if (!p) return emptyNote('That playlist no longer exists.');
    return listPage('pl:' + p.id, '#2f6a63', `<span class="hero-cover">${listCover('pl:' + p.id)}</span>`, 'Playlist',
      `<button class="btn" data-act="pick" data-key="pl:${p.id}">${ICONS.add}<span>Add songs</span></button>
       <button class="btn quiet" data-act="dropList" data-id="${p.id}">Delete playlist</button>`);
  },

  all() {
    return listPage('all', '#6d5521', `<span class="hero-cover"><span class="cover blank">${ICONS.library}</span></span>`, 'Library',
      `<button class="btn" data-act="add">${ICONS.add}<span>Add music</span></button>`);
  },
};

function searchResults() {
  const q = JB.search.trim().toLowerCase();
  if (!q) return shelf('Browse characters', SEATS.map(charCard).join(''), 'chars');
  const chars = SEATS.filter((s) => s.name.toLowerCase().includes(q));
  const ids = JB.tracks.filter((t) => (t.name + ' ' + subOf(t)).toLowerCase().includes(q)).map((t) => t.id);
  if (!chars.length && !ids.length) return emptyNote(`Nothing matches “${esc(JB.search)}”.`);
  return (ids.length ? shelf('Songs', rows(ids, ''), '') : '') + (chars.length ? shelf('Characters', chars.map(charCard).join(''), 'chars') : '');
}

function libraryList() {
  const lists = ['liked', ...JB.playlists.map((p) => 'pl:' + p.id)];
  const keys = [
    ...(JB.filter !== 'characters' ? lists : []),
    ...(JB.filter !== 'playlists' ? SEATS.map((s) => 'char:' + s.id) : []),
  ];
  return `
  <div class="chips">${[['all', 'All'], ['playlists', 'Playlists'], ['characters', 'Characters']].map(([v, label]) => `<button class="chip ${JB.filter === v ? 'on' : ''}" data-act="filter" data-v="${v}">${label}</button>`).join('')}</div>
  <div class="lib">${keys.map((k) => `
    <a class="lib-item ${k === JB.view + (JB.arg ? ':' + JB.arg : '') ? 'on' : ''}" href="#${k.replace(':', '-')}">
      ${listCover(k)}
      <span class="lib-text"><b>${esc(nameOf(k))}</b><small>${k.startsWith('char:') ? 'Character' : 'Playlist'} · ${plural(songsOf(k).length, 'song')}</small></span>
    </a>`).join('')}
  </div>`;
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
  $('#view').innerHTML = VIEWS[JB.view]();
  const s = $('#phoneSearch');
  if (s) s.oninput = () => { JB.search = s.value; $('#topSearch').value = s.value; $('#results').innerHTML = searchResults(); };
  $('#side').innerHTML = `<header class="shelf-head"><h2>${ICONS.library}<span>Your library</span></h2><button class="ctl" data-act="newList" title="New playlist">${ICONS.add}</button></header>${libraryList()}`;
  $('#tabs').innerHTML = [['home', 'Home', 'home'], ['search', 'Search', 'search'], ['library', 'Library', 'library']]
    .map(([v, label, icon]) => `<a class="tab ${JB.view === v ? 'on' : ''}" href="#${v}">${ICONS[icon]}<span>${label}</span></a>`).join('');
  $('#homeBtn').classList.toggle('on', JB.view === 'home');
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
  $('#pSub').textContent = t ? subOf(t) : 'Pick a song or a character';
  $('#pCover').innerHTML = cover(JB.current);
  $('#pLike').innerHTML = t ? likeButton(t.id) : '';
  $('#pToggle').innerHTML = playing ? ICONS.pause : ICONS.play;
  $('#pShuffle').classList.toggle('active', JB.shuffle);
  $('#pRepeat').classList.toggle('active', JB.repeat);
  $('#now').innerHTML = t ? `
    <p class="kind">${esc(nameOf(JB.context || 'all'))}</p>
    <div class="now-art tilt"><div class="char-in">${cover(t.id)}<span class="shine"></span></div>${flutter()}</div>
    <div class="now-title"><div><h3>${esc(t.name)}</h3><p>${esc(subOf(t))}</p></div>${likeButton(t.id)}</div>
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
      <header><button class="ctl" data-act="closeFull" title="Close">${ICONS.down}</button><p class="kind">${esc(nameOf(JB.context || 'all'))}</p><button class="ctl" data-act="menu" data-id="${t.id}" title="More options">${ICONS.dots}</button></header>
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
async function importAudio(files) {
  const list = [...files].filter((f) => /^audio/.test(f.type) || /\.(opus|ogg|mp3|m4a|wav|flac)$/i.test(f.name));
  if (!list.length) return toast('Those files are not audio');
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
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k); canvas.height = Math.round(bmp.height * k);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('no image'))), 'image/jpeg', 0.9));
}
async function setPortrait(seat, file) {
  const blob = await shrink(file);
  await dbWrite('portraits', (s) => s.put({ id: seat, blob }));
  if (JB.portraits[seat]) URL.revokeObjectURL(JB.portraits[seat]);
  JB.portraits[seat] = URL.createObjectURL(blob);
}
/* many pictures at once, matched by file name: beatrice.jpg, bernkastel.png ... */
async function importPictures(files) {
  let done = 0;
  for (const f of files) {
    const stem = f.name.toLowerCase().replace(/\.[^.]+$/, '');
    const seat = SEATS.find((s) => stem.includes(s.id));
    if (!seat) continue;
    try { await setPortrait(seat.id, f); done++; } catch (e) {}
  }
  toast(done ? `Added ${plural(done, 'picture')}` : 'Name the files after the characters, like beatrice.jpg');
  render();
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
  const drop = (l) => (l || []).filter((x) => x !== id);
  JB.queue = drop(JB.queue); JB.liked = drop(JB.liked); JB.recent = drop(JB.recent);
  SEATS.forEach((s) => { if (JB.lists[s.id]) JB.lists[s.id] = drop(JB.lists[s.id]); });
  JB.playlists.forEach((p) => { p.songs = drop(p.songs); });
  save('jbLists', JB.lists); save('jbLiked', JB.liked); save('jbPlaylists', JB.playlists); save('jbRecent', JB.recent);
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
  const flip = (l = []) => (l.includes(id) ? l.filter((x) => x !== id) : l.concat(id));
  if (key.startsWith('char:')) { const s = key.slice(5); JB.lists[s] = flip(JB.lists[s]); save('jbLists', JB.lists); }
  else { const p = JB.playlists.find((x) => x.id === key.slice(3)); if (p) { p.songs = flip(p.songs); save('jbPlaylists', JB.playlists); } }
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
  const item = (key) => `<button class="item" data-act="toggleIn" data-key="${key}" data-id="${id}">${check(songsOf(key).includes(id))}${esc(nameOf(key))}</button>`;
  openSheet(t.name, () => `
    <button class="item" data-act="playNext" data-id="${id}">Play next</button>
    <button class="item" data-act="enqueue" data-id="${id}">Add to queue</button>
    ${JB.playlists.length ? `<p class="label">Playlists</p>${JB.playlists.map((p) => item('pl:' + p.id)).join('')}` : ''}
    <p class="label">Characters</p>${SEATS.map((s) => item('char:' + s.id)).join('')}
    ${t.def ? '' : `<button class="item danger" data-act="remove" data-id="${id}">${STAKE_SVG}<span>Remove from library</span></button>`}`);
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
let pendingSeat = null;
const ACTIONS = {
  go: (d) => { location.hash = d.go; },
  play: (d) => play(d.id, d.ctx),
  playKey: (d) => playKey(d.key),
  toggle, next, prev, newList, closeSheet,
  shuffle: () => { JB.shuffle = !JB.shuffle; saveSettings(); render(); },
  repeat: () => { JB.repeat = !JB.repeat; saveSettings(); renderPlayback(); },
  like: (d) => like(d.id),
  menu: (d) => songMenu(d.id),
  add: () => $('#audioInput').click(),
  pictures: () => $('#picInput').click(),
  portrait: (d) => { pendingSeat = d.id; $('#imgInput').click(); },
  unportrait: (d) => removePortrait(d.id),
  pick: (d) => songPicker(d.key),
  filter: (d) => { JB.filter = d.v; render(); },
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

/* cards lean towards the pointer */
function wireTilt() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest('.tilt');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
    el.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest('.tilt');
    if (el && !el.contains(e.relatedTarget)) ['--rx', '--ry', '--mx', '--my'].forEach((p) => el.style.removeProperty(p));
  });
}

/* floating fragments: decoration only */
function decorate() {
  const spots = [[95, 12, 46, 14, 8], [3, 58, 34, -18, 4], [90, 70, 62, -9, 2], [64, 3, 22, 24, 7]];
  $('#decor').innerHTML = spots.map(([x, y, w, r, scene], i) =>
    `<span class="shard" style="left:${x}%;top:${y}%;--w:${w}px;--r:${r}deg;--t:${10 + i * 2}s;--d:${-i * 2}s"><i style="background-image:url(art/scene-${(scene % SCENE_COUNT) + 1}.jpg)"></i></span>`).join('');
}

async function init() {
  $('#homeBtn').innerHTML = ICONS.home;
  $('#searchIco').innerHTML = ICONS.search;
  $('#installBtn').innerHTML = ICONS.install + '<span>Install</span>';
  $('#pPrev').innerHTML = ICONS.prev;
  $('#pNext').innerHTML = ICONS.next;
  $('#pRepeat').innerHTML = ICONS.repeat;
  $('#pShuffle').innerHTML = ICONS.shuffle;
  $('#volIco').innerHTML = ICONS.speaker;
  $('#brand').innerHTML = butterflyParticleSvg() + '<span>Jukebox</span>';

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) ACTIONS[el.dataset.act](el.dataset);
  });
  $('#homeBtn').onclick = () => { location.hash = 'home'; };
  $('#pToggle').onclick = toggle;
  $('#pNext').onclick = next;
  $('#pPrev').onclick = prev;
  $('#pShuffle').onclick = ACTIONS.shuffle;
  $('#pRepeat').onclick = ACTIONS.repeat;
  $('#pTrack').onclick = openFull;
  $('#pExpand').onclick = openFull;
  $('#pExpand').innerHTML = ICONS.queue;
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
    const s = $('#phoneSearch'); if (s) s.value = top.value;
  };
  $('#audioInput').onchange = (e) => { importAudio(e.target.files); e.target.value = ''; };
  $('#picInput').onchange = (e) => { importPictures([...e.target.files]); e.target.value = ''; };
  $('#imgInput').onchange = (e) => {
    const f = e.target.files[0];
    if (f && pendingSeat) setPortrait(pendingSeat, f).then(render).catch(() => toast('That picture could not be opened'));
    e.target.value = '';
  };

  decorate();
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
