/* Your music collection: reading what is written inside song files, adding songs, albums, artists
   and mixes, listening to each song once to learn its shape, and moving a library between devices. */

/* ---------- song details stored in the file (mp3, m4a, flac, ogg, opus) ---------- */
const bytesOf = async (blob, from, to) => new Uint8Array(await blob.slice(from, to).arrayBuffer());
const asText = (b, enc = 'utf-8') => new TextDecoder(enc).decode(b).replace(/\0+$/, '').trim();
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const synch = (b, i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3];

async function readTags(blob) {
  const tags = {};
  try {
    const h = await bytesOf(blob, 0, 12);
    const magic = String.fromCharCode(...h);
    if (magic.startsWith('ID3')) id3(await bytesOf(blob, 0, 10 + synch(h, 6)), tags);
    else if (magic.startsWith('fLaC')) await flac(blob, tags);
    else if (magic.startsWith('OggS')) ogg(await bytesOf(blob, 0, 3e6), tags);
    else if (magic.slice(4, 8) === 'ftyp') await mp4(blob, tags);
  } catch (e) {}
  return tags;
}
function id3(b, tags) {
  const ver = b[3];
  if (b[5] & 0x80 && ver < 4) { const out = []; for (let i = 10; i < b.length; i++) { out.push(b[i]); if (b[i] === 0xff && b[i + 1] === 0) i++; } b = Uint8Array.from([...b.slice(0, 10), ...out]); }
  const ENC = ['windows-1252', 'utf-16', 'utf-16be', 'utf-8'];
  const wide = (e) => e === 1 || e === 2;
  const endOf = (d, i, e) => { if (!wide(e)) { while (i < d.length && d[i]) i++; return [i, i + 1]; } while (i + 1 < d.length && (d[i] || d[i + 1])) i += 2; return [i, i + 2]; };
  const NAMES = { TIT2: 'name', TT2: 'name', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album', TPE2: 'albumArtist', TP2: 'albumArtist', TRCK: 'no', TRK: 'no', TDRC: 'year', TYER: 'year', TYE: 'year' };
  let i = 10;
  if (b[5] & 0x40) i += ver === 4 ? synch(b, 10) : u32(b, 10) + 4;
  const head = ver === 2 ? 6 : 10;
  while (i + head < b.length && b[i]) {
    const id = String.fromCharCode(...b.slice(i, i + (ver === 2 ? 3 : 4)));
    const size = ver === 2 ? (b[i + 3] << 16) | (b[i + 4] << 8) | b[i + 5] : ver === 4 ? synch(b, i + 4) : u32(b, i + 4);
    const d = b.slice(i + head, i + head + size);
    i += head + size;
    if (!size) continue;
    if (NAMES[id]) tags[NAMES[id]] = asText(d.slice(1), ENC[d[0]] || 'utf-8').split('\0')[0];
    else if (id === 'USLT' || id === 'ULT') { const [, at] = endOf(d, 4, d[0]); tags.words = asText(d.slice(at), ENC[d[0]] || 'utf-8'); }
    else if (id === 'APIC' || id === 'PIC') {
      let [end, at] = id === 'PIC' ? [4, 5] : endOf(d, 1, 0);
      const mime = id === 'PIC' ? 'image/' + String.fromCharCode(...d.slice(1, 4)).toLowerCase().replace('jpg', 'jpeg') : asText(d.slice(1, end)) || 'image/jpeg';
      if (id !== 'PIC') at += 1;
      [, at] = endOf(d, at, d[0]);
      if (!tags.cover) tags.cover = new Blob([d.slice(at)], { type: mime });
    }
  }
}
function vorbis(b, i, tags) {
  const le = (n) => b[n] | (b[n + 1] << 8) | (b[n + 2] << 16) | (b[n + 3] << 24);
  i += 4 + le(i);
  let n = le(i); i += 4;
  const NAMES = { TITLE: 'name', ARTIST: 'artist', ALBUM: 'album', ALBUMARTIST: 'albumArtist', TRACKNUMBER: 'no', DATE: 'year', LYRICS: 'words', UNSYNCEDLYRICS: 'words' };
  while (n-- > 0 && i + 4 <= b.length) {
    const size = le(i); i += 4;
    const line = b.slice(i, i + size); i += size;
    const eq = line.indexOf(61);
    const key = asText(line.slice(0, eq)).toUpperCase();
    if (NAMES[key] && !tags[NAMES[key]]) tags[NAMES[key]] = asText(line.slice(eq + 1));
    else if (key === 'METADATA_BLOCK_PICTURE' && !tags.cover) flacPicture(Uint8Array.from(atob(asText(line.slice(eq + 1))), (c) => c.charCodeAt(0)), tags);
  }
}
function flacPicture(b, tags) {
  const m = u32(b, 4), mime = asText(b.slice(8, 8 + m)), at = 8 + m, desc = u32(b, at), data = at + 4 + desc + 16;
  tags.cover = new Blob([b.slice(data + 4, data + 4 + u32(b, data))], { type: mime || 'image/jpeg' });
}
async function flac(blob, tags) {
  let at = 4, last = false;
  while (!last && at < blob.size) {
    const h = await bytesOf(blob, at, at + 4);
    last = !!(h[0] & 0x80);
    const type = h[0] & 0x7f, size = (h[1] << 16) | (h[2] << 8) | h[3];
    if (type === 4) vorbis(await bytesOf(blob, at + 4, at + 4 + size), 0, tags);
    if (type === 6 && !tags.cover) flacPicture(await bytesOf(blob, at + 4, at + 4 + size), tags);
    at += 4 + size;
  }
}
function ogg(b, tags) {
  /* glue the pages together until the second packet, the one with the comments, is complete */
  const packets = [[]];
  let i = 0;
  while (i + 27 < b.length && b[i] === 0x4f && packets.length < 3) {
    const segs = b[i + 26];
    let at = i + 27 + segs;
    for (let s = 0; s < segs; s++) {
      const size = b[i + 27 + s];
      packets[packets.length - 1].push(b.subarray(at, at + size));
      at += size;
      if (size < 255) packets.push([]);
    }
    i = at;
  }
  const parts = packets[1] || [];
  const p = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  parts.reduce((n, x) => { p.set(x, n); return n + x.length; }, 0);
  const start = String.fromCharCode(...p.slice(0, 8));
  if (start === 'OpusTags') vorbis(p, 8, tags); else if (start.slice(1, 7) === 'vorbis') vorbis(p, 7, tags);
}
async function mp4(blob, tags) {
  const NAMES = { '\u00a9nam': 'name', '\u00a9ART': 'artist', '\u00a9alb': 'album', aART: 'albumArtist', '\u00a9day': 'year', '\u00a9lyr': 'words' };
  const walk = async (from, to, path) => {
    while (from + 8 <= to) {
      const h = await bytesOf(blob, from, from + 16);
      const name = String.fromCharCode(...h.slice(4, 8));
      let size = u32(h, 0), head = 8;
      if (size === 1) { size = u32(h, 8) * 4294967296 + u32(h, 12); head = 16; }
      if (!size) size = to - from;
      if (size < head) return;
      if (['moov', 'udta', 'ilst'].includes(name)) await walk(from + head, from + size, name);
      else if (name === 'meta') await walk(from + head + 4, from + size, name);
      else if (path === 'ilst' && (NAMES[name] || name === 'covr' || name === 'trkn')) {
        const d = await bytesOf(blob, from + 8, from + size);
        const body = d.slice(16, u32(d, 0));
        if (name === 'covr') tags.cover = new Blob([body], { type: body[0] === 0x89 ? 'image/png' : 'image/jpeg' });
        else if (name === 'trkn') tags.no = String(body[3]);
        else tags[NAMES[name]] = asText(body);
      }
      from += size;
    }
  };
  await walk(0, blob.size, '');
}
/* no details inside? "03 - Artist - Title [abc].mp3" says a lot too */
function fromFileName(file) {
  const s = file.replace(/\.[^.]+$/, '').replace(/\s*\[[\w-]{11}\]\s*$/, '').replace(/_/g, ' ').trim();
  const bits = s.replace(/^\d{1,3}\s*[.)-]\s+/, '').split(/\s+[-–—]\s+/);
  return bits.length > 1 ? { artist: bits[0], name: bits.slice(1).join(' - ') } : { name: bits[0] || s };
}

/* ---------- songs ---------- */
const DETAILS = ['name', 'artist', 'album', 'albumArtist', 'no', 'year'];
/* one song as the app sees it; anything you typed yourself wins over what the file says */
function makeTrack(rec, url) {
  const t = { id: rec.id, url, def: !!rec.def, file: rec.file || '', size: rec.size || rec.blob?.size || 0, added: rec.added || +String(rec.id).split('-')[1] || 0 };
  DETAILS.forEach((k) => { t[k] = rec[k] || ''; });
  if (rec.cover) t.art = URL.createObjectURL(rec.cover);
  t.own = { name: t.name, artist: t.artist, album: t.album };
  return Object.assign(t, JB.info[t.id]);
}
const stemOf = (name) => name.toLowerCase().replace(/\.[^.]+$/, '');
async function importAudio(list, quiet) {
  let added = 0, twice = 0;
  for (const [k, f] of list.entries()) {
    if (JB.tracks.some((t) => t.file === f.name && t.size === f.size)) { twice++; continue; }
    if (list.length > 8 && k % 5 === 0) toast(`Adding song ${k + 1} of ${list.length}`);
    const { words, ...tags } = await readTags(f);
    const rec = { id: `u-${Date.now()}-${k}`, ...fromFileName(f.name), ...Object.fromEntries(Object.entries(tags).filter(([, v]) => v)), file: f.name, tagged: 1, blob: f };
    try { await dbWrite('tracks', (s) => s.put(rec)); } catch (e) { toast('Not enough space to keep that song'); }
    if (words) { JB.words[rec.id] = words.slice(0, 20000); save('jbWords', JB.words); }
    const t = makeTrack(rec, URL.createObjectURL(f));
    JB.tracks.push(t);
    probe(t); wantScan(t);
    added++;
  }
  if (added && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  if (!quiet) toast(added ? `Added ${plural(added, 'song')}` : twice ? 'You already have that music' : 'No songs found');
  render();
}
/* songs saved before the app could read details */
async function loadSavedSongs() {
  for (const r of await dbAll('tracks')) {
    if (byId(r.id)) continue;
    if (!r.tagged && r.blob) {
      const { words, ...tags } = await readTags(r.blob);
      Object.entries(tags).forEach(([k, v]) => { if (v) r[k] = v; });
      r.tagged = 1;
      if (words && !JB.words[r.id]) { JB.words[r.id] = words.slice(0, 20000); save('jbWords', JB.words); }
      dbWrite('tracks', (s) => s.put(r)).catch(() => {});
    }
    JB.tracks.push(makeTrack(r, URL.createObjectURL(r.blob)));
  }
}
/* the copy on your computer also plays whatever is in its "music" folder */
async function loadMusicFolder() {
  let names = [];
  try {
    const res = await fetch('music/', { cache: 'no-store' });
    if (res.ok) names = [...(await res.text()).matchAll(/href="([^"?#/]+\.(?:opus|ogg|mp3|m4a|wav|flac))"/gi)].map((m) => m[1]);
  } catch (e) {}
  if (!names.length) return;
  const seen = new Map((await dbAll('scan')).filter((r) => r.id.startsWith('tag:')).map((r) => [r.id.slice(4), r]));
  const fresh = [];
  names.forEach((n) => {
    const file = decodeURIComponent(n), id = 'm-' + [...file].reduce((h, c) => (Math.imul(h, 16777619) ^ c.codePointAt(0)) >>> 0, 2166136261).toString(36) + file.length;
    if (byId(id)) return;
    const known = seen.get(file);
    const t = makeTrack({ id, file, ...fromFileName(file), ...(known?.tags || {}), cover: known?.cover, added: known?.added || Date.now() }, 'music/' + n);
    JB.tracks.push(t);
    if (!known) fresh.push(t);
  });
  (async () => {
    for (const t of fresh) {
      try {
        const { words, cover, ...tags } = await readTags(await (await fetch(t.url)).blob());
        Object.keys(tags).forEach((k) => { if (!tags[k]) delete tags[k]; });
        await dbWrite('scan', (s) => s.put({ id: 'tag:' + t.file, tags, cover, added: t.added }));
        Object.assign(t, tags); t.own = { name: t.name, artist: t.artist, album: t.album };
        Object.assign(t, JB.info[t.id]);
        if (cover) t.art = URL.createObjectURL(cover);
        if (words && !JB.words[t.id]) { JB.words[t.id] = words.slice(0, 20000); save('jbWords', JB.words); }
      } catch (e) {}
    }
    if (fresh.length) render();
  })();
}

/* ---------- albums, artists, mixes, sorting ---------- */
const byText = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
const SORTS = {
  added: ['Newest', (a, b) => b.added - a.added], name: ['Title', (a, b) => byText(a.name, b.name)],
  artist: ['Artist', (a, b) => byText(a.artist || '~', b.artist || '~') || byText(a.name, b.name)],
  plays: ['Most played', (a, b) => playsOf(b.id) - playsOf(a.id)], length: ['Length', (a, b) => (a.dur || 0) - (b.dur || 0)],
};
const playsOf = (id) => JB.stats[id]?.plays || 0;
function sortedSongs() { const s = SORTS[JB.sort]; return s ? JB.tracks.slice().sort(s[1]) : JB.tracks; }
const albumKey = (t) => (t.album ? `${t.albumArtist || ''}|${t.album}` : '');
function groups(keyFor) {
  const map = new Map();
  JB.tracks.forEach((t) => { const k = keyFor(t); if (k) map.set(k, (map.get(k) || []).concat(t)); });
  return [...map].sort((a, b) => byText(a[0].split('|').pop(), b[0].split('|').pop()));
}
const albums = () => groups(albumKey);
const artists = () => groups((t) => t.artist);
const inAlbumOrder = (list) => list.slice().sort((a, b) => (parseInt(a.no) || 999) - (parseInt(b.no) || 999) || byText(a.name, b.name));

const MIXES = {
  repeat: ['On repeat', 'What you keep coming back to', () => JB.tracks.filter((t) => playsOf(t.id)).sort((a, b) => playsOf(b.id) - playsOf(a.id)).slice(0, 30)],
  fresh: ['Just added', 'The newest in your library', () => JB.tracks.filter((t) => !t.def && t.added > Date.now() - 30 * 864e5).sort((a, b) => b.added - a.added).slice(0, 40)],
  calm: ['Quiet hours', 'Your softest songs', () => byEnergy().slice(0, Math.ceil(byEnergy().length / 2)).slice(0, 30)],
  lively: ['Full speed', 'Your loudest and fastest', () => byEnergy().reverse().slice(0, Math.floor(byEnergy().length / 2)).slice(0, 30)],
  lost: ['Forgotten', 'Not played for a while', () => JB.tracks.filter((t) => (playsOf(t.id) || !t.def) && Math.max(JB.stats[t.id]?.last || 0, t.added) < Date.now() - 14 * 864e5).slice(0, 40)],
};
const byEnergy = () => { const l = JB.tracks.filter((t) => JB.feel[t.id]); return l.length < 4 ? [] : l.sort((a, b) => JB.feel[a.id][1] - JB.feel[b.id][1]); };
const mixIds = (k) => (MIXES[k] ? MIXES[k][2]().map((t) => t.id) : []);
const liveMixes = () => Object.keys(MIXES).filter((k) => mixIds(k).length > 1);

/* ---------- listening once to every song: its waveform, its beat and how loud it is ---------- */
const SCAN = { bands: 24, fps: 20, peaks: 480, rate: 22050, cache: new Map(), line: [], busy: false };
const scanOf = (id) => SCAN.cache.get(id);
function wantScan(t) {
  SCAN.line = SCAN.line.filter((id) => id !== t.id);
  if (t.id === JB.current) SCAN.line.unshift(t.id); else SCAN.line.push(t.id);
  if (!SCAN.busy) runScans();
}
async function runScans() {
  SCAN.busy = true;
  while (SCAN.line.length) {
    const t = byId(SCAN.line.shift());
    if (!t) continue;
    /* only the song you hear needs its picture kept in memory */
    const now = () => t.id === JB.current;
    if (JB.feel[t.id] && (!now() || SCAN.cache.has(t.id))) continue;
    try {
      let s = await dbGet('scan', t.id);
      if (!s) { s = await scan(t); if (s) await dbWrite('scan', (st) => st.put({ id: t.id, ...s })); }
      if (!s) continue;
      JB.feel[t.id] = [s.gain, s.energy]; save('jbFeel', JB.feel);
      if (now()) {
        SCAN.cache.clear(); SCAN.cache.set(t.id, s);
        audio.gainFor = s.gain; setVolume();
        paintWaves(audio.duration ? audio.currentTime / audio.duration : 0);
      }
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 60));
  }
  SCAN.busy = false;
}
async function scan(t) {
  const file = await (await fetch(t.url)).arrayBuffer();
  if (file.byteLength > 40e6) return null;
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const buf = await new Offline(1, 1, SCAN.rate).decodeAudioData(file);
  if (buf.duration > 1500) return null;
  const a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a;
  const N = 1024, hop = SCAN.rate / SCAN.fps, frames = Math.floor(a.length / hop);
  const out = new Uint8Array(frames * SCAN.bands), power = new Float32Array(frames);
  const win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const edges = Array.from({ length: SCAN.bands + 1 }, (_, i) => Math.max(1 + i * 0.6, (45 * Math.pow(9500 / 45, i / SCAN.bands) * N) / SCAN.rate));
  const re = new Float32Array(N), im = new Float32Array(N);
  let flux = 0, before = new Float32Array(SCAN.bands);
  for (let f = 0; f < frames; f++) {
    const at = Math.floor(f * hop);
    let sum = 0;
    for (let i = 0; i < N; i++) { const v = ((a[at + i] || 0) + (b[at + i] || 0)) / 2; sum += v * v; re[i] = v * win[i]; im[i] = 0; }
    power[f] = Math.sqrt(sum / N);
    fft(re, im);
    for (let k = 0; k < SCAN.bands; k++) {
      const lo = Math.floor(edges[k]), hi = Math.max(lo + 1, Math.floor(edges[k + 1]));
      let m = 0;
      for (let i = lo; i < hi; i++) m = Math.max(m, Math.hypot(re[i], im[i]));
      /* high notes carry less energy, so lift them to look as lively as they sound */
      const v = Math.max(0, Math.min(1, (20 * Math.log10(m / 90 + 1e-6) + k * 0.9 + 52) / 52));
      out[f * SCAN.bands + k] = v * 255;
      flux += Math.max(0, v - before[k]); before[k] = v;
    }
    if (f % 400 === 399) await new Promise((r) => setTimeout(r));
  }
  const peaks = new Uint8Array(SCAN.peaks), top = power.reduce((m, v) => Math.max(m, v), 1e-4);
  for (let i = 0; i < SCAN.peaks; i++) {
    const from = Math.floor((i * frames) / SCAN.peaks), to = Math.max(from + 1, Math.floor(((i + 1) * frames) / SCAN.peaks));
    let m = 0;
    for (let f = from; f < to; f++) m += power[f] || 0;
    peaks[i] = Math.pow(m / (to - from) / top, 0.8) * 255;
  }
  const loud = Array.from(power).filter((v) => v > top * 0.05);
  const rms = Math.sqrt(loud.reduce((s, v) => s + v * v, 0) / Math.max(1, loud.length));
  return { bands: out, peaks, gain: +Math.max(0.35, Math.min(1, 0.11 / (rms || 0.11))).toFixed(3), energy: +(flux / Math.max(1, frames) + rms * 2).toFixed(4) };
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = i; k < i + half; k++) {
        const xr = re[k + half] * cr - im[k + half] * ci, xi = re[k + half] * ci + im[k + half] * cr;
        re[k + half] = re[k] - xr; im[k + half] = im[k] - xi; re[k] += xr; im[k] += xi;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

/* ---------- moving everything to another device: one zip with your songs and your lists ---------- */
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
async function crcOf(blob) {
  let c = 0xffffffff;
  for (let at = 0; at < blob.size; at += 4e6) { const b = await bytesOf(blob, at, at + 4e6); for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); }
  return (c ^ 0xffffffff) >>> 0;
}
async function makeZip(files) {
  const parts = [], index = [];
  let at = 0;
  for (const [name, blob] of files) {
    const n = new TextEncoder().encode(name), crc = await crcOf(blob);
    const common = [20, 0, 0, 8, 0, 0, 0, 0, 0, 0];
    const nums = new DataView(new ArrayBuffer(16));
    nums.setUint32(0, crc, true); nums.setUint32(4, blob.size, true); nums.setUint32(8, blob.size, true); nums.setUint16(12, n.length, true);
    const tail = new Uint8Array(nums.buffer);
    const local = new Uint8Array([0x50, 0x4b, 3, 4, ...common, ...tail]);
    const where = new DataView(new ArrayBuffer(4)); where.setUint32(0, at, true);
    index.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, ...common, ...tail, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...new Uint8Array(where.buffer)]), n);
    parts.push(local, n, blob);
    at += local.length + n.length + blob.size;
  }
  const size = index.reduce((s, x) => s + x.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...index, end.buffer], { type: 'application/zip' });
}
async function saveLibrary() {
  toast('Packing your library…');
  const mine = JB.tracks.filter((t) => !t.def), files = [], songs = [];
  for (const [i, t] of mine.entries()) {
    try {
      const blob = await (await fetch(t.url)).blob();
      const name = `songs/${i}${(t.file.match(/\.[a-z0-9]+$/i) || ['.mp3'])[0]}`;
      files.push([name, blob]);
      songs.push({ id: t.id, at: name, file: t.file, added: t.added, ...Object.fromEntries(DETAILS.map((k) => [k, t[k]])) });
    } catch (e) {}
  }
  const data = { app: 'jukebox', songs, liked: JB.liked, playlists: JB.playlists, words: JB.words, stats: JB.stats, days: JB.days, covers: JB.covers, info: JB.info };
  files.push(['library.json', new Blob([JSON.stringify(data)], { type: 'application/json' })]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await makeZip(files));
  a.download = `jukebox-library-${today()}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast(`Saved ${plural(songs.length, 'song')} and your playlists`);
}
/* adds to what is already here, never replaces it */
async function loadLibrary(data, files) {
  let added = 0;
  for (const s of data.songs || []) {
    if (byId(s.id)) continue;
    const f = files.get(s.at);
    if (!f) continue;
    const { at, ...rest } = s;
    const rec = { ...rest, cover: (await readTags(f)).cover, tagged: 1, blob: f };
    try { await dbWrite('tracks', (st) => st.put(rec)); } catch (e) { toast('Not enough space for every song'); break; }
    const t = makeTrack(rec, URL.createObjectURL(f));
    JB.tracks.push(t); probe(t); wantScan(t);
    added++;
  }
  JB.liked = [...new Set([...JB.liked, ...(data.liked || [])])];
  (data.playlists || []).forEach((p) => { if (!JB.playlists.some((x) => x.id === p.id)) JB.playlists.push(p); });
  ['words', 'stats', 'days', 'covers', 'info'].forEach((k) => { JB[k] = { ...data[k], ...JB[k] }; });
  JB.tracks.forEach((t) => Object.assign(t, JB.info[t.id]));
  save('jbLiked', JB.liked); save('jbPlaylists', JB.playlists); save('jbWords', JB.words); save('jbStats', JB.stats);
  save('jbDays', JB.days); save('jbCovers', JB.covers); save('jbInfo', JB.info);
  toast(`Library loaded: ${plural(added, 'new song')}`);
  render();
}

/* ---------- editing a song's details ---------- */
function editDetails(id) {
  const t = byId(id);
  const field = (k, label) => `<label>${label}<input name="${k}" value="${esc(t[k] || '')}" maxlength="120" autocomplete="off"></label>`;
  openSheet('Song details', () => `<form id="infoForm" class="stack">${field('name', 'Title')}${field('artist', 'Artist')}${field('album', 'Album')}<button class="btn gold">Save</button></form>`);
  $('#infoForm').onsubmit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    d.name = d.name.trim() || t.own.name;
    JB.info[id] = { name: d.name, artist: d.artist.trim(), album: d.album.trim() };
    save('jbInfo', JB.info);
    Object.assign(t, JB.info[id]);
    closeSheet();
    if (JB.current === id) setMediaInfo(t);
    render();
  };
}
