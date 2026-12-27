/* Jukebox core: state, artwork, storage, playback and menus. The pages live in pages.js.
   Songs, pictures and transcripts you add stay on this device. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

const svg = (body, fill) => `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ICONS = {
  home: svg('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>'),
  explore: svg('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'),
  library: svg('<path d="M5 4v16M10 4v16M15 5l5 14"/>'),
  search: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20.5 20.5 15.3 15.3"/>'),
  cast: svg('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.6-4 3-6 6-6s5.400 2 6 6M16 5a3.500 3.500 0 010 6.500M17.500 14.500c2 .8 3.200 2.600 3.500 5.500"/>'),
  book: svg('<path d="M4 5c3-1.500 5.500-1 8 1 2.500-2 5-2.500 8-1v14c-3-1.500-5.500-1-8 1-2.500-2-5-2.500-8-1zM12 6v14"/>'),
  gallery: svg('<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.600"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  words: svg('<path d="M4 6h16M4 10.500h11M4 15h16M4 19.500h9"/>'),
  cup: svg('<path d="M5 10h12v4a5 5 0 01-5 5h-2a5 5 0 01-5-5zM17 11h1.500a2.500 2.500 0 010 5H16M9 3v3M13 3v3"/>'),
  chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  play: svg('<path d="M7 4.500v15l13-7.500z"/>', true),
  pause: svg('<rect x="6" y="4.500" width="4.200" height="15" rx="1"/><rect x="13.800" y="4.500" width="4.200" height="15" rx="1"/>', true),
  prev: svg('<path d="M19 5.300v13.400L8.300 12z"/><rect x="4.600" y="5.300" width="2.200" height="13.400" rx="1"/>', true),
  next: svg('<path d="M5 5.300v13.400L15.700 12z"/><rect x="17.200" y="5.300" width="2.200" height="13.400" rx="1"/>', true),
  shuffle: svg('<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  repeat: svg('<path d="M4.500 8H16a4 4 0 014 4v1M15 4.300 20 8l-5 3.700M19.500 16H8a4 4 0 01-4-4v-1M9 19.700 4 16l5-3.700"/>'),
  heart: svg('<path d="M12 20s-8-4.900-8-10.800A4.400 4.400 0 0112 6.600a4.400 4.400 0 018 2.600C20 15.100 12 20 12 20z"/>'),
  heartFull: svg('<path d="M12 20s-8-4.900-8-10.800A4.400 4.400 0 0112 6.600a4.400 4.400 0 018 2.600C20 15.100 12 20 12 20z"/>', true),
  queue: svg('<path d="M4 6h16M4 11h16M4 16h9M17 14v7l5-3.500z"/>'),
  speaker: svg('<path d="M4 9v6h4l5 4V5L8 9zM16.300 9a4 4 0 010 6M18.800 6.500a7.500 7.500 0 010 11"/>'),
  add: svg('<path d="M12 5v14M5 12h14"/>'),
  close: svg('<path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>'),
  left: svg('<path d="m15 5-7 7 7 7"/>'),
  right: svg('<path d="m9 5 7 7-7 7"/>'),
  down: svg('<path d="m5 9 7 7 7-7"/>'),
  dots: svg('<circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/>', true),
  moon: svg('<path d="M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z"/>'),
  install: svg('<path d="M12 3v12.500M7 11l5 5 5-5M5 19.500h14"/>'),
};

const CAST = [
  { id: 'beatrice', name: 'Beatrice', hue: 42, title: 'The Golden Witch' },
  { id: 'battler', name: 'Battler', hue: 6, title: 'The challenger' },
  { id: 'bernkastel', name: 'Bernkastel', hue: 262, title: 'Witch of Miracles' },
  { id: 'lambdadelta', name: 'Lambdadelta', hue: 326, title: 'Witch of Certainty' },
  { id: 'featherine', name: 'Featherine', hue: 285, title: 'Witch of Theatergoing' },
  { id: 'ange', name: 'Ange', hue: 18, title: "Battler's little sister" },
  { id: 'sayo', name: 'Sayo', hue: 145, title: 'A quiet heart' },
  { id: 'family', name: 'The Ushiromiya Family', hue: 200, title: 'The household of Rokkenjima' },
];
const EPISODES = ['Legend', 'Turn', 'Banquet', 'Alliance', 'End', 'Dawn', 'Requiem', 'Twilight'].map((w, i) => ({ n: i + 1, name: `${w} of the Golden Witch`, short: w }));
const SCENE_COUNT = 8;
const castById = (id) => CAST.find((c) => c.id === id);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('This device is out of storage space'); } };

const settings = load('jbSettings', {});
const JB = {
  tracks: [], current: null, context: '', queue: [],
  shuffle: !!settings.shuffle, repeat: !!settings.repeat, vol: settings.vol ?? 1,
  liked: load('jbLiked', []), playlists: load('jbPlaylists', []), recent: load('jbRecent', []),
  covers: load('jbCovers', {}), star: load('jbStar', 'beatrice'), wall: load('jbWall', ''),
  words: load('jbWords', {}), stats: load('jbStats', {}), mix: load('jbMix', {}),
  view: 'home', arg: '', search: '', sleepAt: 0, sleepMin: 0, failures: 0, ready: false, lastTime: 0, unsaved: 0,
};

/* all artwork: pack pictures (from the local copy or an imported zip) and your own portrait choices */
const ART = { portraits: {}, images: [], episodes: {}, mine: {} };

const audio = $('#audio');
const byId = (id) => JB.tracks.find((t) => t.id === id);
const known = (ids) => (ids || []).filter((id) => byId(id));
const fmtT = (s) => { s = isFinite(s) && s > 0 ? Math.floor(s) : 0; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

/* ---------- artwork ---------- */
const sceneFor = (id) => `art/scene-${([...String(id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % SCENE_COUNT) + 1}.jpg`;
const portraitOf = (id) => ART.mine[id] || ART.portraits[id] || '';
const withPictures = () => CAST.filter((c) => portraitOf(c.id));
const imageByFile = (f) => ART.images.find((i) => i.f === f);
/* every picture in the app, optionally only one character or episode; scenes until there is a pack */
function pictures(filter = {}) {
  if (!ART.images.length) return filter.who || filter.ep ? [] : Array.from({ length: SCENE_COUNT }, (_, i) => ({ f: `scene-${i + 1}`, url: `art/scene-${i + 1}.jpg`, who: [], wide: false }));
  return ART.images.filter((i) => (!filter.who || i.who.includes(filter.who)) && (!filter.ep || i.ep === filter.ep));
}
function coverChoice(id) {
  const c = JB.covers[id];
  if (!c) return null;
  if (castById(c) && portraitOf(c)) return { url: portraitOf(c), cast: castById(c) };
  const img = imageByFile(c);
  return img ? { url: img.url, cast: castById(img.who[0]) } : null;
}
function coverInfo(id) {
  const chosen = coverChoice(id);
  if (chosen) return chosen;
  const list = withPictures();
  if (!list.length) return { url: sceneFor(id), cast: null };
  const c = list[Math.max(0, JB.tracks.findIndex((t) => t.id === id)) % list.length];
  return { url: portraitOf(c.id), cast: c };
}
const artSrc = (id) => (id ? coverInfo(id).url : 'icons/icon-512.png');
const cover = (id) => `<img class="cover" src="${artSrc(id)}" alt="" loading="lazy">`;
const subOf = (t) => coverInfo(t.id).cast?.name || (t.def ? 'Golden Board' : 'Your music');

/* ---------- storage ---------- */
let dbPromise;
function db() {
  if (!dbPromise) dbPromise = new Promise((res, rej) => {
    const r = indexedDB.open('jukeboxPWA', 3);
    r.onupgradeneeded = () => {
      ['tracks', 'portraits', 'art'].forEach((n) => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); };
    r.onerror = () => rej(r.error);
    r.onblocked = () => toast('Close your other Jukebox windows to finish updating');
  });
  return dbPromise;
}
const dbAll = async (store) => { const d = await db(); return new Promise((res) => { const q = d.transaction(store).objectStore(store).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); };
const dbWrite = async (store, fn) => { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction(store, 'readwrite'); fn(tx.objectStore(store)); tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); };

function useManifest(m, urlFor) {
  ART.portraits = {};
  Object.entries(m.portraits || {}).forEach(([k, f]) => { const u = urlFor(f); if (u) ART.portraits[k] = u; });
  ART.images = (m.images || []).map((i) => ({ ...i, url: urlFor(i.f) })).filter((i) => i.url);
  ART.episodes = {};
  Object.entries(m.episodes || {}).forEach(([k, f]) => { const u = urlFor(f); if (u) ART.episodes[k] = u; });
}
async function loadArt() {
  try {
    const res = await fetch('cast/cast.json');
    if (res.ok) useManifest(await res.json(), (f) => 'cast/' + f);
  } catch (e) {}
  try {
    if (!ART.images.length) {
      const rows = await dbAll('art');
      const m = rows.find((r) => r.id === 'cast.json');
      if (m) {
        const urls = {};
        rows.forEach((r) => { if (r.blob && !r.id.startsWith('fan:')) urls[r.id] = URL.createObjectURL(r.blob); });
        useManifest(m.json, (f) => urls[f]);
      }
    }
    await loadFanart();
    (await dbAll('portraits')).forEach((r) => { ART.mine[r.id] = URL.createObjectURL(r.blob); });
  } catch (e) {}
}

/* pictures you collected yourself: the fanart folder next to the app, plus any added inside it */
const whoIn = (name) => CAST.filter((c) => name.toLowerCase().includes(c.id)).map((c) => c.id);
const fanEntry = (name, url) => ({ f: 'fan:' + name, url, who: whoIn(name), ep: 0, wide: false, fan: true });
function addFanart(entry) {
  ART.images = ART.images.filter((i) => i.f !== entry.f).concat(entry);
}
async function loadFanart() {
  try {
    const res = await fetch('fanart/', { cache: 'no-store' });
    if (res.ok) [...(await res.text()).matchAll(/href="([^"?#/]+\.(?:jpe?g|png|webp|gif))"/gi)]
      .forEach((m) => addFanart(fanEntry(decodeURIComponent(m[1]), 'fanart/' + m[1])));
  } catch (e) {}
  try {
    (await dbAll('art')).filter((r) => r.id.startsWith('fan:')).forEach((r) => addFanart(fanEntry(r.id.slice(4), URL.createObjectURL(r.blob))));
  } catch (e) {}
}

/* ---------- small pieces ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2400);
}
const flutter = () => `<span class="flutter" aria-hidden="true">${[0, 1, 2, 3].map(() => `<i>${butterflyParticleSvg()}</i>`).join('')}</span>`;
function likeButton(id) {
  const on = JB.liked.includes(id);
  return `<button class="ctl like ${on ? 'on' : ''}" data-act="like" data-id="${id}" title="${on ? 'Remove from liked songs' : 'Like'}">${on ? ICONS.heartFull : ICONS.heart}</button>`;
}
const emptyNote = (text) => `<p class="empty">${text}</p>`;

/* ---------- transcripts: your own text, with optional [mm:ss.xx] times ---------- */
function parseWords(text) {
  return String(text || '').split(/\r?\n/).map((line) => {
    const m = line.match(/^\s*((?:\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\])+)(.*)$/);
    if (!m) return { t: null, s: line.replace(/^\[[a-z]+:.*\]$/i, '').trim() };
    const t = m[1].match(/\[(\d+):(\d{2})(?:[.:](\d+))?\]/);
    return { t: +t[1] * 60 + +t[2] + (t[3] ? +('0.' + t[3]) : 0), s: m[2].trim() };
  }).filter((l) => l.s || l.t !== null);
}
const stamp = (s) => `[${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}]`;
function lineAt(lines, time) {
  let best = -1;
  lines.forEach((l, i) => { if (l.t !== null && l.t <= time + 0.15 && (best < 0 || l.t >= lines[best].t)) best = i; });
  return best;
}

/* ---------- playback ---------- */
function play(id, ctx) {
  const t = byId(id);
  if (!t) return;
  if (ctx !== undefined) JB.context = ctx;
  JB.current = id;
  JB.lastTime = 0;
  JB.recent = [id, ...JB.recent.filter((x) => x !== id)].slice(0, 12);
  save('jbRecent', JB.recent);
  const s = JB.stats[id] || { plays: 0, secs: 0 };
  s.plays += 1; JB.stats[id] = s;
  save('jbStats', JB.stats);
  audio.src = t.url;
  fixDuration(audio);
  audio.play().catch(() => {});
  setMediaInfo(t);
  renderPlayback();
  if (JB.view === 'words' && !JB.arg) render();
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
  const delta = c - JB.lastTime;
  JB.lastTime = c;
  if (!audio.paused && delta > 0 && delta < 1.5 && JB.stats[JB.current]) {
    JB.stats[JB.current].secs += delta;
    JB.unsaved += delta;
    if (JB.unsaved > 10) { JB.unsaved = 0; save('jbStats', JB.stats); }
  }
  if (JB.sleepMin && Date.now() >= JB.sleepAt) { JB.sleepMin = 0; audio.pause(); toast('Sleep timer: paused'); }
  const pos = isFinite(d) && d ? (c / d) * 1000 : 0;
  [['#pSeek', '#pCur', '#pDur'], ['#fSeek', '#fCur', '#fDur']].forEach(([s, cur, dur]) => {
    const el = $(s); if (!el) return;
    if (document.activeElement !== el) el.value = pos;
    el.style.setProperty('--p', pos / 10 + '%');
    $(cur).textContent = fmtT(c); $(dur).textContent = fmtT(d);
  });
  $('#miniFill').style.width = pos / 10 + '%';
  followWords(c);
}

/* keep the transcript page and the player's one-line preview in step */
function followWords(time) {
  const lines = parseWords(JB.words[JB.current]);
  const i = lineAt(lines, time);
  $$('.lyric-now').forEach((el) => { const s = i >= 0 ? lines[i].s : ''; if (el.textContent !== s) el.textContent = s; });
  const sheet = $('.karaoke');
  if (!sheet || sheet.dataset.id !== JB.current) return;
  const on = $('.kline.on', sheet);
  const want = i >= 0 ? $(`.kline[data-i="${i}"]`, sheet) : null;
  if (on === want) return;
  if (on) on.classList.remove('on');
  if (want) { want.classList.add('on'); sheet.scrollTo({ top: want.offsetTop - sheet.clientHeight / 2, behavior: 'smooth' }); }
}

function setMediaInfo(t) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: t.name, artist: subOf(t), album: nameOf(JB.context || 'all'),
    artwork: [{ src: new URL(artSrc(t.id), location.href).href, sizes: '512x512' }],
  });
}

/* ---------- songs and pictures you add ---------- */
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
async function unzip(file) {
  const buf = await file.arrayBuffer();
  const view = new DataView(buf);
  const out = [];
  let at = 0;
  while (at + 30 <= buf.byteLength && view.getUint32(at, true) === 0x04034b50) {
    const method = view.getUint16(at + 8, true), size = view.getUint32(at + 18, true);
    const nameLen = view.getUint16(at + 26, true), extra = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, at + 30, nameLen)).split('/').pop();
    const start = at + 30 + nameLen + extra;
    const data = new Blob([new Uint8Array(buf, start, size)]);
    if (/\.(jpe?g|png|webp|json)$/i.test(name)) {
      const blob = method === 8 ? await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : data;
      out.push(new File([blob], name, { type: /json$/i.test(name) ? 'application/json' : 'image/jpeg' }));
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
  if (ART.mine[cast]) URL.revokeObjectURL(ART.mine[cast]);
  ART.mine[cast] = URL.createObjectURL(blob);
}
/* an art pack is a zip with cast.json. A file called exactly like a character becomes that
   character's portrait; every other picture joins the gallery as fanart. */
async function importPictures(files) {
  let done = 0;
  for (const file of files) {
    let list = [file];
    if (/\.zip$/i.test(file.name)) { try { list = await unzip(file); } catch (e) { list = []; } }
    const manifest = list.find((f) => f.name === 'cast.json');
    if (manifest) {
      try {
        const json = JSON.parse(await manifest.text());
        const old = (await dbAll('art')).map((r) => r.id).filter((id) => !id.startsWith('fan:'));
        await dbWrite('art', (s) => { old.forEach((id) => s.delete(id)); s.put({ id: 'cast.json', json }); list.forEach((f) => { if (f !== manifest) s.put({ id: f.name, blob: f }); }); });
        const urls = {};
        list.forEach((f) => { urls[f.name] = URL.createObjectURL(f); });
        const mine = ART.images.filter((i) => i.fan);
        useManifest(json, (f) => urls[f]);
        mine.forEach(addFanart);
        done += list.length - 1;
      } catch (e) { toast('That art pack could not be read'); }
      continue;
    }
    for (const f of list) {
      const stem = f.name.toLowerCase().replace(/\.[^.]+$/, '');
      try {
        if (castById(stem)) await setPortrait(stem, f);
        else {
          const blob = await shrink(f);
          await dbWrite('art', (s) => s.put({ id: 'fan:' + f.name, blob }));
          addFanart(fanEntry(f.name, URL.createObjectURL(blob)));
        }
        done++;
      } catch (e) {}
    }
  }
  toast(done ? `Added ${plural(done, 'picture')}` : 'No pictures could be read');
  render();
}
/* pasted pictures all arrive with the same name, so give each its own, tagged with the page you are on */
function addPasted(blobs) {
  const who = (JB.view === 'who' || JB.view === 'gallery') && castById(JB.arg) ? JB.arg : '';
  const at = Date.now();
  importPictures(blobs.map((b, i) => new File([b], `pasted ${who} ${at}-${i}.${(b.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`, { type: b.type })));
}
async function pastePicture() {
  const found = [];
  try {
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find((t) => t.startsWith('image/'));
      if (type) found.push(await item.getType(type));
    }
  } catch (e) { return toast('Could not read the clipboard. Press Ctrl+V, or use Add fanart'); }
  if (found.length) addPasted(found); else toast('Copy a picture first, then press Paste picture');
}
async function removeFanart() {
  const ids = (await dbAll('art')).map((r) => r.id).filter((id) => id.startsWith('fan:'));
  await dbWrite('art', (s) => ids.forEach((id) => s.delete(id)));
  ART.images = ART.images.filter((i) => !ids.includes(i.f));
  closeSheet();
  render();
}
function takeFiles(files) {
  const songs = files.filter((f) => /^audio/.test(f.type) || /\.(opus|ogg|mp3|m4a|wav|flac)$/i.test(f.name));
  const pics = files.filter((f) => /^image/.test(f.type) || /\.(zip|jpe?g|png|webp)$/i.test(f.name));
  const texts = files.filter((f) => /\.(txt|lrc)$/i.test(f.name));
  if (songs.length) importAudio(songs);
  if (pics.length) importPictures(pics);
  if (texts.length) importWords(texts[0]);
  if (!songs.length && !pics.length && !texts.length) toast('Drop songs, pictures or a transcript file');
}
async function importWords(file, id) {
  const target = id || (JB.view === 'words' && JB.arg) || JB.current || JB.tracks[0]?.id;
  if (!byId(target)) return toast('Play the song this text belongs to first');
  JB.words[target] = (await file.text()).slice(0, 20000);
  save('jbWords', JB.words);
  toast('Transcript added to ' + byId(target).name);
  location.hash = 'words-' + target;
  render();
}
async function removeTrack(id) {
  const i = JB.tracks.findIndex((t) => t.id === id);
  if (i < 0 || JB.tracks[i].def) return;
  const [t] = JB.tracks.splice(i, 1);
  const drop = (l) => (l || []).filter((x) => x !== id);
  JB.queue = drop(JB.queue); JB.liked = drop(JB.liked); JB.recent = drop(JB.recent);
  JB.playlists.forEach((p) => { p.songs = drop(p.songs); });
  delete JB.covers[id]; delete JB.words[id]; delete JB.stats[id];
  save('jbCovers', JB.covers); save('jbLiked', JB.liked); save('jbPlaylists', JB.playlists); save('jbRecent', JB.recent);
  save('jbWords', JB.words); save('jbStats', JB.stats);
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
function like(id) {
  JB.liked = JB.liked.includes(id) ? JB.liked.filter((x) => x !== id) : [id, ...JB.liked];
  save('jbLiked', JB.liked);
  render();
}
function setCover(id, value) {
  if (value) JB.covers[id] = value; else delete JB.covers[id];
  save('jbCovers', JB.covers);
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
    <button class="item" data-act="go" data-go="words-${id}">Transcript</button>
    <button class="item" data-act="coverMenu" data-id="${id}">Change cover</button>
    ${JB.playlists.length ? `<p class="label">Playlists</p>${JB.playlists.map((p) => `<button class="item" data-act="toggleIn" data-key="${p.id}" data-id="${id}">${check(p.songs.includes(id))}${esc(p.name)}</button>`).join('')}` : ''}
    ${t.def ? '' : `<button class="item danger" data-act="remove" data-id="${id}">${STAKE_SVG}<span>Remove from library</span></button>`}`);
}
function coverMenu(id) {
  const pics = withPictures();
  openSheet('Choose a cover', () => pics.length
    ? `<div class="faces">${pics.map((c) => `<button class="${JB.covers[id] === c.id ? 'on' : ''}" data-act="setCover" data-id="${id}" data-cast="${c.id}"><img src="${portraitOf(c.id)}" alt=""><span>${c.name}</span></button>`).join('')}</div>
       <button class="item" data-act="setCover" data-id="${id}" data-cast="">Choose for me</button>
       <button class="item" data-act="go" data-go="gallery">Pick from the gallery</button>`
    : `<p class="empty">There are no character pictures on this device yet.</p><button class="item" data-act="pictures">Load an art pack</button>`);
}
function songPicker(listId) {
  const p = () => JB.playlists.find((x) => x.id === listId);
  openSheet('Add songs', () => JB.tracks.map((t) =>
    `<button class="item" data-act="toggleIn" data-key="${listId}" data-id="${t.id}">${check(p()?.songs.includes(t.id))}${esc(t.name)}</button>`).join(''));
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

/* ---------- now playing ---------- */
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
const wordsPeek = (id) => `<button class="peek" data-act="go" data-go="words-${id}">${ICONS.words}<span class="lyric-now"></span><em>${JB.words[id] ? 'Open transcript' : 'Add transcript'}</em></button>`;

/* everything that follows the current song, without rebuilding the page you are scrolling */
function renderPlayback() {
  const t = byId(JB.current);
  const playing = !!t && !audio.paused;
  $('#app').classList.toggle('playing', playing);
  $('#app').classList.toggle('has-now', !!t);
  $$('[data-track]').forEach((r) => r.classList.toggle('on', r.dataset.track === JB.current));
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
    ${wordsPeek(t.id)}
    <button class="btn" data-act="coverMenu" data-id="${t.id}">${ICONS.gallery}<span>Change cover</span></button>
    <div class="box"><h4>Next up</h4>${queueHTML()}</div>` : '';
  renderFull();
  followWords(audio.currentTime);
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
      ${wordsPeek(t.id)}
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

/* ---------- one click handler for everything ---------- */
let installEvent = null;
let pendingCast = null;
const ACTIONS = {
  go: (d) => { closeSheet(); if (location.hash === '#' + d.go) route(); else location.hash = d.go; },
  play: (d) => play(d.id, d.ctx),
  playKey: (d) => playKey(d.key),
  shuffleAll: () => { JB.shuffle = true; saveSettings(); playKey('all'); render(); },
  toggle, next, prev, newList, closeSheet,
  shuffle: () => { JB.shuffle = !JB.shuffle; saveSettings(); render(); },
  repeat: () => { JB.repeat = !JB.repeat; saveSettings(); renderPlayback(); },
  like: (d) => like(d.id),
  menu: (d) => songMenu(d.id),
  coverMenu: (d) => coverMenu(d.id),
  setCover: (d) => { closeSheet(); setCover(d.id, d.cast); },
  add: () => $('#audioInput').click(),
  pictures: () => { closeSheet(); $('#picInput').click(); },
  portrait: (d) => { pendingCast = d.id; $('#imgInput').click(); },
  pick: (d) => songPicker(d.key),
  dropList: (d) => openSheet('Delete this playlist?', () => `<button class="item danger" data-act="reallyDrop" data-id="${d.id}">Yes, delete it</button><button class="item" data-act="closeSheet">Keep it</button>`),
  reallyDrop: (d) => { JB.playlists = JB.playlists.filter((p) => p.id !== d.id); save('jbPlaylists', JB.playlists); closeSheet(); location.hash = 'home'; },
  playNext: (d) => { JB.queue.unshift(d.id); closeSheet(); toast('Plays next'); renderPlayback(); },
  enqueue: (d) => { JB.queue.push(d.id); closeSheet(); toast('Added to queue'); renderPlayback(); },
  unqueue: (d) => { JB.queue.splice(+d.i, 1); renderPlayback(); },
  toggleIn: (d) => {
    const p = JB.playlists.find((x) => x.id === d.key);
    if (!p) return;
    p.songs = p.songs.includes(d.id) ? p.songs.filter((x) => x !== d.id) : p.songs.concat(d.id);
    save('jbPlaylists', JB.playlists);
    updateSheet(); render();
  },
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
