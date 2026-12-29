/* Jukebox core: state, artwork, storage, pictures and menus. Playback is in player.js, songs in
   library.js, the full screen player in stage.js and the pages in pages.js.
   Songs, pictures and transcripts you add stay on this device. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const small = () => matchMedia('(max-width: 820px), (max-width: 1000px) and (max-height: 480px)').matches;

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
  repeatOne: svg('<path d="M4.5 8H16a4 4 0 014 4v1M15 4.3 20 8l-5 3.700M19.500 16H8a4 4 0 01-4-4v-1M9 19.700 4 16l5-3.700M12.300 14v-4l-1.300.8"/>'),
  sliders: svg('<path d="M6 4v6M6 15v5M12 4v2M12 11v9M18 4v9M18 18v2M3.500 12.500h5M9.500 8.500h5M15.500 15.500h5"/>'),
  grip: svg('<path d="M5 9h14M5 15h14"/>'),
  share: svg('<path d="M12 15V3.500M8 7l4-4 4 4M7 10.500H5.500v10h13v-10H17"/>'),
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
  tracks: [], current: null,
  /* the play order: every entry is { id, q } where q marks a song you queued yourself */
  line: [], at: -1, context: '',
  shuffle: !!settings.shuffle, repeat: settings.repeat === true ? 'one' : settings.repeat === '' ? '' : settings.repeat || 'all', vol: settings.vol ?? 1,
  sort: settings.sort || 'added',
  liked: load('jbLiked', []), playlists: load('jbPlaylists', []), recent: load('jbRecent', []), places: load('jbPlaces', []),
  covers: load('jbCovers', {}), dealt: load('jbDealt', {}), star: load('jbStar', 'beatrice'), wall: load('jbWall', ''), info: load('jbInfo', {}),
  words: load('jbWords', {}), stats: load('jbStats', {}), days: load('jbDays', {}), feel: load('jbFeel', {}), mix: load('jbMix', {}),
  view: 'home', arg: '', search: '', sleepAt: 0, failures: 0, ready: false, lastTime: 0, heard: 0, counted: false, unsaved: 0,
};
const REPEAT = { '': 'Repeat is off (R)', all: 'Repeating the list (R)', one: 'Repeating this song (R)' };

/* all artwork: pack pictures (from the local copy or an imported zip) and your own portrait choices */
const ART = { portraits: {}, images: [], covers: [], episodes: {}, mine: {} };

const byId = (id) => JB.tracks.find((t) => t.id === id);
const known = (ids) => (ids || []).filter((id) => byId(id));
const fmtT = (s) => { s = isFinite(s) && s > 0 ? Math.floor(s) : 0; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const saveSettings = () => save('jbSettings', { shuffle: JB.shuffle, repeat: JB.repeat, vol: JB.vol, sort: JB.sort });

/* a "key" names a list of songs: all, liked, pl:<id>, album:<key>, artist:<name>, mix:<kind> */
const keyArg = (key) => key.slice(key.indexOf(':') + 1);
function songsOf(key) {
  if (key === 'liked') return known(JB.liked);
  if (key === 'recent') return known(JB.recent);
  if (key === 'made') return madeIds();
  const kind = key.split(':')[0], arg = keyArg(key);
  if (kind === 'pl') return known(JB.playlists.find((p) => p.id === arg)?.songs);
  if (kind === 'album') return inAlbumOrder(JB.tracks.filter((t) => albumKey(t) === arg)).map((t) => t.id);
  if (kind === 'artist') return JB.tracks.filter((t) => t.artist === arg).sort((a, b) => playsOf(b.id) - playsOf(a.id)).map((t) => t.id);
  if (kind === 'mix') return mixIds(arg);
  return sortedSongs().map((t) => t.id);
}
function nameOf(key) {
  if (key === 'liked') return 'Liked songs';
  if (key === 'recent') return 'Recently played';
  if (key === 'made') return 'Your mix';
  const kind = key.split(':')[0], arg = keyArg(key);
  if (kind === 'pl') return JB.playlists.find((p) => p.id === arg)?.name || 'Playlist';
  if (kind === 'album') return arg.split('|').slice(1).join('|');
  if (kind === 'artist') return arg;
  if (kind === 'mix') return MIXES[arg]?.[0] || 'Mix';
  return 'All songs';
}
const hrefOf = (key) => '#' + (key.includes(':') ? `${key.split(':')[0]}-${encodeURIComponent(keyArg(key))}` : key);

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
  const img = coverByFile(c) || imageByFile(c);
  return img ? coverFrom(img) : null;
}
const coverByFile = (f) => ART.covers.find((i) => i.f === f);
const coverFrom = (i) => ({ url: i.url, cast: castById(i.who[0]), name: i.n || (i.ep ? `Episode ${i.ep}` : ''), hue: i.h, f: i.f });
/* Every song gets a manga picture no other song has. The choice is remembered, so adding or
   removing songs never shuffles the others; pictures only repeat once all of them are used. */
function autoCover(id, other) {
  if (!ART.covers.length) return null;
  const now = coverByFile(JB.dealt[id]);
  if (now && !other) return now;
  const used = new Map();
  JB.tracks.forEach((t) => { const f = JB.covers[t.id] || JB.dealt[t.id]; if (f) used.set(f, (used.get(f) || 0) + 1); });
  const least = Math.min(...ART.covers.map((c) => used.get(c.f) || 0));
  const free = ART.covers.filter((c) => (used.get(c.f) || 0) === least && c !== now);
  const pick = (other ? free[Math.floor(Math.random() * free.length)] : free[0]) || ART.covers[0];
  JB.dealt[id] = pick.f;
  save('jbDealt', JB.dealt);
  return pick;
}
function coverInfo(id) {
  const chosen = coverChoice(id);
  if (chosen) return chosen;
  const own = byId(id)?.art;
  if (own && JB.covers[id] !== 'cast') return { url: own, cast: null };
  const dealt = autoCover(id);
  if (dealt) return coverFrom(dealt);
  const list = withPictures();
  if (!list.length) return { url: sceneFor(id), cast: null };
  const c = list[Math.max(0, JB.tracks.findIndex((t) => t.id === id)) % list.length];
  return { url: portraitOf(c.id), cast: c };
}
const artSrc = (id) => (id ? coverInfo(id).url : 'icons/icon-512.png');
const cover = (id) => `<img class="cover" src="${artSrc(id)}" alt="" loading="lazy">`;
const subOf = (t) => t.artist || coverInfo(t.id).cast?.name || coverInfo(t.id).name || (t.def ? 'Golden Board' : 'Unknown artist');

/* ---------- storage ---------- */
let dbPromise;
function db() {
  if (!dbPromise) dbPromise = new Promise((res, rej) => {
    const r = indexedDB.open('jukeboxPWA', 4);
    r.onupgradeneeded = () => {
      ['tracks', 'portraits', 'art', 'scan'].forEach((n) => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); res(r.result); };
    r.onerror = () => rej(r.error);
    r.onblocked = () => toast('Close your other Jukebox windows to finish updating');
  });
  return dbPromise;
}
const dbAll = async (store) => { const d = await db(); return new Promise((res) => { const q = d.transaction(store).objectStore(store).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); };
const dbGet = async (store, id) => { const d = await db(); return new Promise((res) => { const q = d.transaction(store).objectStore(store).get(id); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); };
const dbWrite = async (store, fn) => { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction(store, 'readwrite'); fn(tx.objectStore(store)); tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); };

function useManifest(m, urlFor) {
  ART.portraits = {};
  Object.entries(m.portraits || {}).forEach(([k, f]) => { const u = urlFor(f); if (u) ART.portraits[k] = u; });
  ART.images = (m.images || []).map((i) => ({ ...i, url: urlFor(i.f) })).filter((i) => i.url);
  ART.covers = (m.covers || []).map((i) => ({ ...i, url: urlFor(i.f) })).filter((i) => i.url);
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

/* ---------- pictures and files you add ---------- */
const KINDS = { json: 'application/json', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', mp3: 'audio/mpeg', m4a: 'audio/mp4', flac: 'audio/flac', ogg: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav' };
/* reads the list at the end of a zip and then only the parts it needs, so big files are fine */
async function unzip(file) {
  const tail = await file.slice(Math.max(0, file.size - 66000)).arrayBuffer();
  const v = new DataView(tail);
  let end = tail.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) return [];
  const count = v.getUint16(end + 10, true), size = v.getUint32(end + 12, true), from = v.getUint32(end + 16, true);
  const dir = await file.slice(from, from + size).arrayBuffer(), d = new DataView(dir);
  const out = [];
  for (let i = 0, at = 0; i < count && at + 46 <= dir.byteLength; i++) {
    const method = d.getUint16(at + 10, true), packed = d.getUint32(at + 20, true), nameLen = d.getUint16(at + 28, true), start = d.getUint32(at + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(dir, at + 46, nameLen)).split('/').pop();
    at += 46 + nameLen + d.getUint16(at + 30, true) + d.getUint16(at + 32, true);
    const type = KINDS[name.split('.').pop().toLowerCase()];
    if (!type || name.startsWith('._')) continue;
    const h = new DataView(await file.slice(start, start + 30).arrayBuffer());
    const data = start + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    let blob = file.slice(data, data + packed);
    if (method === 8) blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    out.push(new File([blob], name, { type }));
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
    const saved = list.find((f) => f.name === 'library.json');
    if (saved) {
      try { await loadLibrary(JSON.parse(await saved.text()), new Map(list.map((f) => ['songs/' + f.name, f]))); } catch (e) { toast('That library file could not be read'); }
      return;
    }
    const songs = list.filter((f) => f.type.startsWith('audio/'));
    if (songs.length) { await importAudio(songs); list = list.filter((f) => !songs.includes(f)); if (!list.some((f) => f.name === 'cast.json')) return; }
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
async function takeFiles(files) {
  const songs = files.filter((f) => /^audio/.test(f.type) || /\.(opus|ogg|mp3|m4a|wav|flac)$/i.test(f.name));
  const pics = files.filter((f) => /^image/.test(f.type) || /\.(zip|jpe?g|png|webp)$/i.test(f.name));
  const texts = files.filter((f) => /\.(txt|lrc)$/i.test(f.name));
  if (!songs.length && !pics.length && !texts.length) return toast('Drop songs, pictures or a transcript file');
  if (songs.length) await importAudio(songs);
  /* a folder of music often comes with its cover as a loose picture: leave those out of the gallery */
  if (pics.length && !songs.length) await importPictures(pics);
  for (const f of texts) await importWords(f, undefined, texts.length > 1 || songs.length > 0);
}
/* a transcript goes to the song with the same file name, or else to the one you have open */
async function importWords(file, id, quiet) {
  const twin = JB.tracks.find((t) => stemOf(t.file || '') === stemOf(file.name) || t.name.toLowerCase() === stemOf(file.name));
  const target = id || twin?.id || (quiet ? '' : (JB.view === 'words' && JB.arg) || JB.current || JB.tracks[0]?.id);
  if (!byId(target)) return quiet ? undefined : toast('Play the song this text belongs to first');
  JB.words[target] = (await file.text()).slice(0, 20000);
  save('jbWords', JB.words);
  if (quiet) return;
  toast('Transcript added to ' + byId(target).name);
  location.hash = 'words-' + target;
  render();
}
async function removeTrack(id) {
  const i = JB.tracks.findIndex((t) => t.id === id);
  if (i < 0 || JB.tracks[i].def || JB.tracks[i].id.startsWith('m-')) return;
  const [t] = JB.tracks.splice(i, 1);
  const drop = (l) => (l || []).filter((x) => x !== id);
  JB.line = JB.line.filter((x, n) => { if (x.id !== id) return true; if (n <= JB.at) JB.at--; return false; });
  JB.liked = drop(JB.liked); JB.recent = drop(JB.recent);
  JB.playlists.forEach((p) => { p.songs = drop(p.songs); });
  ['covers', 'words', 'stats', 'info', 'feel'].forEach((k) => { delete JB[k][id]; save('jb' + k[0].toUpperCase() + k.slice(1), JB[k]); });
  save('jbLiked', JB.liked); save('jbPlaylists', JB.playlists); save('jbRecent', JB.recent);
  if (JB.current === id) { JB.current = null; audio.pause(); audio.removeAttribute('src'); audio.load(); closeFull(); }
  URL.revokeObjectURL(t.url);
  await dbWrite('tracks', (s) => s.delete(id));
  await dbWrite('scan', (s) => s.delete(id));
  render();
}
function probe(t) {
  const a = new Audio(); a.preload = 'metadata';
  const done = () => { if (!isFinite(a.duration)) return; t.dur = a.duration; $$(`[data-dur="${t.id}"]`).forEach((el) => { el.textContent = fmtT(t.dur); }); clearTimeout(probe.wait); probe.wait = setTimeout(paintMaker, 300); };
  a.addEventListener('durationchange', done);
  fixDuration(a);
  a.src = t.url;
}
function like(id) {
  JB.liked = JB.liked.includes(id) ? JB.liked.filter((x) => x !== id) : [id, ...JB.liked];
  save('jbLiked', JB.liked);
  /* only lists that show liked songs need rebuilding; elsewhere the hearts change in place */
  if (JB.view === 'liked') return render();
  $$('.ctl.like').forEach((el) => { if (el.dataset.id === id) el.outerHTML = likeButton(id); });
  paintSide();
  if (JB.pick === 'liked') paintPicks();
  if (MAKER.liked) paintMaker();
  renderPlayback();
}
function setCover(id, value) {
  if (value) JB.covers[id] = value; else delete JB.covers[id];
  save('jbCovers', JB.covers);
  render();
}

/* ---------- menus ---------- */
/* The back button (or back swipe) of a phone closes what is open on top instead of leaving the page.
   Everything that opens adds a step to the history; closing it any other way leaves a spare step,
   which the next press of back skips over. */
const LAYERS = { at: 0, spare: 0, popping: false };
function layerOpened() { history.pushState({ n: ++LAYERS.at }, ''); }
function layerClosed(el) { if (el.classList.contains('on') && !LAYERS.popping) LAYERS.spare++; el.classList.remove('on'); }
function onBack() {
  const s = history.state;
  if (!s) return;
  const back = s.n < LAYERS.at;
  LAYERS.at = s.n;
  LAYERS.popping = true;
  const top = back && ['#sheet', '#box', '#full'].find((q) => $(q).classList.contains('on'));
  if (top) ({ '#sheet': closeSheet, '#box': closeBox, '#full': closeFull })[top]();
  LAYERS.popping = false;
  if (back && !top && LAYERS.spare) { LAYERS.spare--; history.back(); }
}
let sheetBody = null;
function openSheet(title, body) {
  sheetBody = body;
  $('#sheet').innerHTML = `<header><h3>${esc(title)}</h3><button class="ctl" data-act="closeSheet" title="Close">${ICONS.close}</button></header><div class="sheet-body">${body()}</div>`;
  if (!$('#sheet').classList.contains('on')) layerOpened();
  $('#sheet').classList.add('on'); $('#backdrop').classList.add('on');
}
function updateSheet() { if (sheetBody) $('#sheet .sheet-body').innerHTML = sheetBody(); }
function closeSheet() { sheetBody = null; layerClosed($('#sheet')); $('#backdrop').classList.remove('on'); }
const check = (on) => `<span class="check ${on ? 'on' : ''}"></span>`;
function songMenu(id) {
  const t = byId(id);
  if (!t) return;
  openSheet(t.name, () => `
    <button class="item" data-act="playNext" data-id="${id}">Play next</button>
    <button class="item" data-act="enqueue" data-id="${id}">Add to queue</button>
    <button class="item" data-act="like" data-id="${id}">${JB.liked.includes(id) ? 'Remove from liked songs' : 'Like'}</button>
    ${t.artist ? `<button class="item" data-act="go" data-go="${hrefOf('artist:' + t.artist).slice(1)}">Go to artist</button>` : ''}
    ${t.album ? `<button class="item" data-act="go" data-go="${hrefOf('album:' + albumKey(t)).slice(1)}">Go to album</button>` : ''}
    <button class="item" data-act="go" data-go="words-${id}">Transcript</button>
    <button class="item" data-act="details" data-id="${id}">Edit title, artist and album</button>
    <button class="item" data-act="coverMenu" data-id="${id}">Change cover</button>
    <p class="label">Playlists</p>${JB.playlists.map((p) => `<button class="item" data-act="toggleIn" data-key="${p.id}" data-id="${id}">${check(p.songs.includes(id))}${esc(p.name)}</button>`).join('')}
    <button class="item" data-act="newList" data-id="${id}">${ICONS.add}New playlist with this song</button>
    ${t.def || id.startsWith('m-') ? '' : `<button class="item danger" data-act="remove" data-id="${id}">${STAKE_SVG}<span>Remove from library</span></button>`}`);
}
function coverMenu(id) {
  const pics = withPictures();
  const tile = (value, url, name) => `<button class="${(JB.covers[id] || JB.dealt[id]) === value ? 'on' : ''}" data-act="setCover" data-id="${id}" data-cast="${esc(value)}" ${name ? '' : 'aria-label="Use this picture"'}><img src="${url}" alt="" loading="lazy">${name ? `<span>${name}</span>` : ''}</button>`;
  openSheet('Choose a cover', () => pics.length
    ? `${ART.covers.length ? `<button class="item" data-act="nextCover" data-id="${id}">${ICONS.shuffle}Surprise me with another picture</button>` : ''}
       ${byId(id)?.art ? `<button class="item" data-act="setCover" data-id="${id}" data-cast="">Use the song's own cover</button>` : ''}
       <button class="item" data-act="go" data-go="gallery">${ICONS.gallery}Pick from the gallery</button>
       ${ART.covers.length ? `<div class="faces squares">${ART.covers.map((c) => tile(c.f, c.url)).join('')}</div>` : ''}
       <div class="faces">${pics.map((c) => tile(c.id, portraitOf(c.id), c.name)).join('')}</div>`
    : `<p class="empty">There are no character pictures on this device yet.</p><button class="item" data-act="pictures">Load an art pack</button>`);
}
function songPicker(listId) {
  const p = () => JB.playlists.find((x) => x.id === listId);
  openSheet('Add songs', () => JB.tracks.map((t) =>
    `<button class="item" data-act="toggleIn" data-key="${listId}" data-id="${t.id}">${check(p()?.songs.includes(t.id))}${esc(t.name)}</button>`).join(''));
}
function newList(withSong) {
  openSheet('New playlist', () => `<form id="newForm"><input id="newName" maxlength="40" placeholder="Playlist name" autocomplete="off"><button class="btn gold">Create</button></form>`);
  $('#newForm').onsubmit = (e) => {
    e.preventDefault();
    const name = $('#newName').value.trim() || `Playlist ${JB.playlists.length + 1}`;
    const p = { id: String(Date.now()), name, songs: withSong ? [withSong] : [] };
    JB.playlists.push(p);
    save('jbPlaylists', JB.playlists);
    closeSheet();
    location.hash = 'pl-' + p.id;
  };
  $('#newName').focus();
}

/* ---------- now playing: the bar and the side panel ---------- */
function queueHTML() {
  const list = JB.line.map((x, i) => ({ ...x, i })).slice(JB.at + 1).filter((u) => byId(u.id));
  if (!list.length) return emptyNote(JB.repeat === 'all' ? 'The list starts again after this song.' : 'Nothing after this song.');
  const more = list.length - 40;
  return `<ol class="queue">${list.slice(0, 40).map((u) => `<li data-line="${u.i}">
    <button data-act="jumpTo" data-i="${u.i}">${cover(u.id)}<span class="row-text"><span class="row-name">${esc(byId(u.id).name)}</span><span class="row-sub">${u.q ? 'Queued · ' : ''}${esc(subOf(byId(u.id)))}</span></span></button>
    <button class="ctl" data-act="unqueue" data-i="${u.i}" title="Remove">${ICONS.close}</button><span class="grip" title="Drag to move">${ICONS.grip}</span>
  </li>`).join('')}</ol>${more > 0 ? `<p class="hidden-bit">and ${more} more</p>` : ''}`;
}
const wordsPeek = (id) => `<button class="peek" data-act="panel" data-name="words">${ICONS.words}<span class="lyric-now"></span><em>${JB.words[id] ? 'Transcript' : 'No transcript yet'}</em></button>`;

/* everything that follows the current song, without rebuilding the page you are scrolling */
function renderPlayback() {
  const t = byId(JB.current);
  const playing = !!t && !audio.paused;
  $('#app').classList.toggle('playing', playing);
  $('#app').classList.toggle('has-now', !!t);
  $$('[data-track]').forEach((r) => r.classList.toggle('on', r.dataset.track === JB.current));
  $('#pName').textContent = t ? t.name : 'Nothing playing';
  $('#pSub').textContent = t ? subOf(t) : 'Pick a song';
  setHTML($('#pCover'), cover(JB.current));
  setHTML($('#pLike'), t ? likeButton(t.id) : '');
  setHTML($('#pToggle'), playing ? ICONS.pause : ICONS.play);
  $('#pShuffle').classList.toggle('active', JB.shuffle);
  $('#pRepeat').classList.toggle('active', !!JB.repeat);
  $('#pRepeat').title = REPEAT[JB.repeat];
  setHTML($('#pRepeat'), JB.repeat === 'one' ? ICONS.repeatOne : ICONS.repeat);
  $('#pSound').classList.toggle('on', SOUND.preset !== 'Flat' || SOUND.mode !== 'normal' || SOUND.rate !== 1);
  setHTML($('#now'), t ? `
    <div class="now-art tilt" data-act="openFull"><div class="char-in">${cover(t.id)}<span class="shine"></span></div>${flutter()}</div>
    <div class="now-title"><div><h3>${esc(t.name)}</h3><p>${esc(subOf(t))}</p></div>${likeButton(t.id)}</div>
    ${wordsPeek(t.id)}
    <div class="box"><h4>Up next</h4>${queueHTML()}</div>` : '');
  if (t) wearColour(artSrc(t.id));
  paintBoard();
  if (navigator.mediaSession) navigator.mediaSession.playbackState = playing ? 'playing' : t ? 'paused' : 'none';
  paintStage();
  followWords(audio.currentTime);
  paintWaves();
}

/* ---------- one click handler for everything ---------- */
let installEvent = null;
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const canInstall = () => !isApp() && !!(installEvent || isApple);
const installButton = () => `<button class="btn can-install" data-act="install" ${canInstall() ? '' : 'hidden'}>${ICONS.install}<span>Install the app</span></button>`;
function paintInstall() { $$('.can-install, #installBtn').forEach((b) => { b.hidden = !canInstall(); }); }
let pendingCast = null;
const ACTIONS = {
  go: (d) => { closeSheet(); if (location.hash === '#' + d.go) route(); else location.hash = d.go; },
  play: (d) => play(d.id, d.ctx),
  playKey: (d) => playKey(d.key, d.mixed === undefined ? undefined : d.mixed === '1'),
  shuffleAll: () => playKey('all', true),
  toggle: () => toggle(), next: () => next(), prev: () => prev(), closeSheet, openFull: () => openFull(),
  newList: (d) => newList(d.id),
  shuffle: () => { setShuffle(!JB.shuffle); toast(JB.shuffle ? 'Shuffle on' : 'Shuffle off'); saveNow(); renderPlayback(); },
  repeat: () => { const l = ['all', 'one', '']; JB.repeat = l[(l.indexOf(JB.repeat) + 1) % 3]; saveSettings(); toast(REPEAT[JB.repeat].replace(' (R)', '')); renderPlayback(); },
  jumpTo: (d) => { JB.at = +d.i; begin(); },
  scene: (d) => { STAGE.scene = STAGE.scene === d.name ? 'cover' : d.name; save('jbStage', STAGE); paintStage(); },
  panel: (d) => stagePanel(d.name),
  sound: () => openSheet('Sound', soundHTML),
  preset: (d) => { SOUND.preset = d.name; SOUND.eq = PRESETS[d.name].slice(); saveSound(); refreshSound(); },
  soundMode: (d) => { SOUND.mode = d.name; saveSound(); refreshSound(); },
  soundLevel: () => { SOUND.level = !SOUND.level; saveSound(); refreshSound(); },
  details: (d) => editDetails(d.id),
  saveLibrary: () => { closeSheet(); saveLibrary(); },
  addFolder: () => { closeSheet(); $('#folderInput').click(); },
  addMenu: () => openSheet('Add music', () => `
    <button class="item" data-act="add">Choose songs</button>
    ${'webkitdirectory' in document.createElement('input') && !small() ? '<button class="item" data-act="addFolder">Choose a whole folder</button>' : ''}
    <button class="item" data-act="pictures">Load a library file or art pack (.zip)</button>
    <p class="label">Move to another device</p>
    <button class="item" data-act="saveLibrary">Save my library as one file</button>`),
  keys: () => openSheet('Keyboard shortcuts', () => `<div class="keys">${[['Space', 'Play or pause'], ['N', 'Next song'], ['P', 'Previous song'], ['← →', 'Back or forward 5 seconds'], ['↑ ↓', 'Volume'], ['M', 'Mute'], ['L', 'Like this song'], ['S', 'Shuffle'], ['R', 'Repeat'], ['F', 'Full screen player'], ['/', 'Search']].map(([k, w]) => `<kbd>${k}</kbd><span>${w}</span>`).join('')}</div>`),
  like: (d) => { like(d.id); updateSheet(); },
  menu: (d) => songMenu(d.id),
  coverMenu: (d) => coverMenu(d.id),
  setCover: (d) => { closeSheet(); setCover(d.id, d.cast); },
  nextCover: (d) => { autoCover(d.id, true); setCover(d.id, byId(d.id)?.art ? 'cast' : ''); updateSheet(); },
  add: () => { closeSheet(); $('#audioInput').click(); },
  pictures: () => { closeSheet(); $('#picInput').click(); },
  portrait: (d) => { pendingCast = d.id; $('#imgInput').click(); },
  pick: (d) => songPicker(d.key),
  dropList: (d) => openSheet('Delete this playlist?', () => `<button class="item danger" data-act="reallyDrop" data-id="${d.id}">Yes, delete it</button><button class="item" data-act="closeSheet">Keep it</button>`),
  reallyDrop: (d) => { JB.playlists = JB.playlists.filter((p) => p.id !== d.id); save('jbPlaylists', JB.playlists); closeSheet(); location.hash = 'home'; },
  playNext: (d) => { closeSheet(); addNext([d.id]); toast('Plays next'); },
  enqueue: (d) => { closeSheet(); addLast([d.id]); toast('Added to queue'); },
  enqueueKey: (d) => { addLast(songsOf(d.key)); toast('Added to queue'); },
  unqueue: (d) => { JB.line.splice(+d.i, 1); saveNow(); renderPlayback(); },
  toggleIn: (d) => {
    const p = JB.playlists.find((x) => x.id === d.key);
    if (!p) return;
    p.songs = p.songs.includes(d.id) ? p.songs.filter((x) => x !== d.id) : p.songs.concat(d.id);
    save('jbPlaylists', JB.playlists);
    updateSheet(); render();
  },
  remove: (d) => { closeSheet(); removeTrack(d.id); },
  closeFull: () => history.back(),
  sleep: () => openSheet('Sleep timer', () => `${[15, 30, 45, 60, 90].map((m) => `<button class="item" data-act="sleepIn" data-m="${m}">${m} minutes</button>`).join('')}
    <button class="item" data-act="sleepIn" data-m="song">When this song ends</button>${JB.sleepAt ? '<button class="item danger" data-act="sleepIn" data-m="0">Turn off</button>' : ''}`),
  sleepIn: (d) => {
    JB.sleepAt = d.m === 'song' ? 'song' : +d.m ? Date.now() + d.m * 60000 : 0;
    closeSheet();
    toast(d.m === 'song' ? 'Stops when this song ends' : +d.m ? `Fades out in ${d.m} minutes` : 'Sleep timer off');
    renderPlayback();
  },
  install: async () => {
    if (!installEvent) return openSheet('Put Jukebox on your home screen', () => `<ol class="steps"><li><span>Tap the <b>Share</b> button ${ICONS.share} in Safari.</span></li><li><span>Choose <b>Add to Home Screen</b>.</span></li><li><span>Open Jukebox from your home screen and add your songs and pictures there. It keeps them apart from Safari.</span></li></ol>`);
    installEvent.prompt(); await installEvent.userChoice; installEvent = null; paintInstall();
  },
};
