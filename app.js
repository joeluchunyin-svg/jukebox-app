/* ====================================================================
   JUKEBOX PWA — an offline music player
   - Default tracks load from tracks/ (cached by the service worker)
   - Imported tracks are saved in IndexedDB (stay on this device)
   - Works fully offline after the first load / once installed
==================================================================== */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* ===== clean line icons (Feather-style), coloured via currentColor ===== */
const ICONS = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><line x1="20.5" y1="20.5" x2="15.3" y2="15.3"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" stroke="none"/><path d="M16.3 9a4 4 0 010 6"/><path d="M18.8 6.5a7.5 7.5 0 010 11"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M6.5 4.2v15.6l14-7.8-14-7.8Z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="5.5" y="4" width="4.6" height="16" rx="1.2" fill="currentColor"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.2" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M19.5 5.3v13.4l-10.7-6.7 10.7-6.7Z" fill="currentColor"/><rect x="4.3" y="5.3" width="2.2" height="13.4" rx="1" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M4.5 5.3v13.4l10.7-6.7L4.5 5.3Z" fill="currentColor"/><rect x="17.5" y="5.3" width="2.2" height="13.4" rx="1" fill="currentColor"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 8h11.5a4 4 0 014 4v1"/><polyline points="15 4.3 20 8 15 11.7"/><path d="M19.5 16H8a4 4 0 01-4-4v-1"/><polyline points="9 19.7 4 16 9 12.3"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="5.5" y1="5.5" x2="18.5" y2="18.5"/><line x1="18.5" y1="5.5" x2="5.5" y2="18.5"/></svg>',
  add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12.5"/><polyline points="7 11 12 16 17 11"/><path d="M5 19.5h14"/></svg>',
};

/* ===== Umineko no Naku Koro ni art =====
   Original stylised fan-art, not traced copies, drawn after the official
   Umineko no Naku Koro ni manga covers (Ryukishi07 / Kei Natsumi, Souichirou,
   Jiro Suzuki) as reference: a deep night-gold palette, Beatrice's flame-hem
   gown and swirling gold butterflies, Battler's challenge, and the stake of
   purgatory that marks a piece banished from the board.
   Every instance goes through svgWithUid() so repeated copies on one page
   never collide on a shared gradient id. */
let __svgUidCounter = 0;
function svgWithUid(tpl){ const u = 'u' + (__svgUidCounter++); return tpl.replace(/\{U\}/g, u); }

/* Beatrice's sigil: a monarch-winged golden butterfly in a witch's seal — the record cover / track icon */
const COVER_SVG_TPL = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="bgp{U}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#1c1a2e"/><stop offset="1" stop-color="#07060c"/></radialGradient><linearGradient id="wg2{U}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".45" stop-color="#f0ab3d"/><stop offset="1" stop-color="#b5680f"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="url(#bgp{U})" stroke="#d4af37" stroke-width="2.2"/><circle cx="50" cy="50" r="40" fill="none" stroke="#d4af37" stroke-width=".8" stroke-dasharray="1.5 3.5" opacity=".65"/><g transform="translate(0,6)"><path d="M50 50 C30 24,10 22,14 42 C4 48,10 64,26 58 C20 70,34 80,44 66 C46 70,54 70,56 66 C66 80,80 70,74 58 C90 64,96 48,86 42 C90 22,70 24,50 50Z" fill="url(#wg2{U})" stroke="#2a1608" stroke-width="1"/><path d="M50 50 C44 34,30 30,30 42 C22 44,26 56,36 52" fill="none" stroke="#2a1608" stroke-width=".8" opacity=".55"/><path d="M50 50 C56 34,70 30,70 42 C78 44,74 56,64 52" fill="none" stroke="#2a1608" stroke-width=".8" opacity=".55"/><ellipse cx="50" cy="51" rx="2.6" ry="15" fill="#140b22"/><path d="M50 38 Q45 29 39 26" stroke="#140b22" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M50 38 Q55 29 61 26" stroke="#140b22" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="23" cy="47" r="2.6" fill="#fff6e0" opacity=".85"/><circle cx="77" cy="47" r="2.6" fill="#fff6e0" opacity=".85"/><circle cx="36" cy="63" r="1.8" fill="#fff6e0" opacity=".7"/><circle cx="64" cy="63" r="1.8" fill="#fff6e0" opacity=".7"/></g><rect x="47" y="3" width="5" height="5" fill="#d4af37" transform="rotate(45 49.5 5.5)"/><rect x="47" y="92" width="5" height="5" fill="#d4af37" transform="rotate(45 49.5 94.5)"/><rect x="3" y="47" width="5" height="5" fill="#d4af37" transform="rotate(45 5.5 49.5)"/><rect x="92" y="47" width="5" height="5" fill="#d4af37" transform="rotate(45 94.5 49.5)"/></svg>';
function coverSvg(){ return svgWithUid(COVER_SVG_TPL); }

/* Beatrice, the Golden Witch: wild gold hair, a black gothic gown flaring into a flame-gold hem, gold butterflies in attendance */
const MASCOT_SVG_TPL = '<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="fhem{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1608"/><stop offset=".35" stop-color="#b5680f"/><stop offset=".7" stop-color="#f0ab3d"/><stop offset="1" stop-color="#ffe3a0"/></linearGradient><linearGradient id="bodice{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#201c30"/><stop offset="1" stop-color="#07060c"/></linearGradient><linearGradient id="hair{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset="1" stop-color="#d4af37"/></linearGradient></defs><g opacity=".9"><path d="M14 56 C6 50,-2 53,2 59 C-2 65,6 68,14 61Z" fill="url(#hair{U})"/><path d="M106 44 C114 38,122 41,118 47 C122 53,114 56,106 49Z" fill="url(#hair{U})"/><path d="M8 78 C0 76,-4 82,2 86 C-2 92,6 94,12 88Z" fill="url(#hair{U})" opacity=".8"/></g><path d="M30 98 Q60 86 90 98 L104 142 Q60 150 16 142Z" fill="url(#fhem{U})" stroke="#d4af37" stroke-width="1.4"/><path d="M38 90 Q60 82 82 90 L86 108 Q60 100 34 108Z" fill="url(#bodice{U})" stroke="#d4af37" stroke-width="1.6"/><path d="M42 66 L78 66 L75 92 L45 92Z" fill="url(#bodice{U})" stroke="#d4af37" stroke-width="1.6"/><circle cx="38" cy="70" r="9" fill="url(#bodice{U})" stroke="#d4af37" stroke-width="1.3"/><circle cx="82" cy="70" r="9" fill="url(#bodice{U})" stroke="#d4af37" stroke-width="1.3"/><path d="M52 66 L60 78 L68 66" fill="none" stroke="#d4af37" stroke-width="1.1"/><circle cx="60" cy="48" r="17" fill="#ffe3bd"/><path d="M36 42 Q33 14 60 10 Q87 14 84 42 Q78 24 60 26 Q42 24 36 42Z" fill="url(#hair{U})"/><path d="M34 40 Q24 54 30 70 Q36 56 40 46Z" fill="url(#hair{U})"/><path d="M86 40 Q96 54 90 70 Q84 56 80 46Z" fill="url(#hair{U})"/><path d="M60 9 q5 -10 10 -6 q-3 4 -4 9" fill="url(#hair{U})"/><path d="M50 46 q2.5 -2.5 5 0" stroke="#1a1026" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M65 46 q2.5 -2.5 5 0" stroke="#1a1026" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="71" cy="54" r="1" fill="#7a1f3a"/><path d="M53 57 Q60 61 67 56" stroke="#a9654a" stroke-width="1.3" fill="none" stroke-linecap="round"/><g transform="translate(90,108)"><path d="M0 0 L9 0 L4.5 8Z" fill="none" stroke="#d4af37" stroke-width="1.1"/><path d="M4.5 8 L4.5 15" stroke="#d4af37" stroke-width="1.1"/><path d="M0 15 L9 15" stroke="#d4af37" stroke-width="1.1"/><path d="M0.7 1.1 L8.3 1.1 L5.6 6.4 L3.4 6.4Z" fill="#7a1f3a"/></g><g transform="translate(16,110)"><circle cx="5" cy="3" r="5" fill="#8c1530"/><circle cx="5" cy="3" r="2.4" fill="#c23b58"/><path d="M5 8 L5 19" stroke="#1d4d28" stroke-width="1.5"/></g></svg>';
function mascotSvg(){ return svgWithUid(MASCOT_SVG_TPL); }

/* Battler Ushiromiya: tousled auburn hair, cream jacket, red shirt and dark tie, a challenger's smirk */
const BATTLER_SVG_TPL = '<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bthair{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5452c"/><stop offset="1" stop-color="#6b2415"/></linearGradient><linearGradient id="bjacket{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e6b8"/><stop offset="1" stop-color="#d8c489"/></linearGradient></defs><circle cx="30" cy="30" r="27" fill="#07060c" stroke="#d4af37" stroke-width="1.5"/><path d="M11 58 Q30 44 49 58 L49 60 L11 60Z" fill="url(#bjacket{U})"/><path d="M22 46 L30 52 L38 46 L36 58 L24 58Z" fill="#8c1f26"/><path d="M27 47 L30 51 L33 47" fill="none" stroke="#1a1310" stroke-width="1.1"/><circle cx="30" cy="34" r="12" fill="#f2cfa0"/><path d="M17 31 Q14 13 30 11 Q46 13 43 31 Q36 20 30 22 Q24 20 17 31Z" fill="url(#bthair{U})"/><path d="M15 29 q-4 2 -2 7" stroke="url(#bthair{U})" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M41 29 q4 1 3 6" stroke="url(#bthair{U})" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M23 33.5 q2 -2.2 4 0" stroke="#1a1310" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M33 33.5 q2 -2.2 4 0" stroke="#1a1310" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M24.5 40 Q30 44.5 36.5 39" stroke="#8a4a32" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>';
function battlerSvg(){ return svgWithUid(BATTLER_SVG_TPL); }

/* a stake of purgatory: the mark used to banish a piece from the board */
const STAKE_SVG = '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="5" x2="20" y2="36" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><line x1="9" y1="15" x2="31" y2="15" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M20 3 L14 11 L26 11Z" fill="currentColor"/></svg>';

/* a single golden butterfly, for the particles that drift up while a piece plays, and the brand mark */
const BUTTERFLY_PARTICLE_SVG_TPL = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="pwg{U}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".5" stop-color="#f0ab3d"/><stop offset="1" stop-color="#b5680f"/></linearGradient></defs><path d="M32 30 C20 16,2 18,8 30 C0 38,10 48,24 40" fill="url(#pwg{U})" opacity=".92" stroke="#2a1608" stroke-width=".6"/><path d="M32 30 C44 16,62 18,56 30 C64 38,54 48,40 40" fill="url(#pwg{U})" opacity=".92" stroke="#2a1608" stroke-width=".6"/><ellipse cx="32" cy="32" rx="2" ry="10" fill="#140b22"/></svg>';
function butterflyParticleSvg(){ return svgWithUid(BUTTERFLY_PARTICLE_SVG_TPL); }

const JB = { tracks: [], idx: -1, playing: false, shuffle: false, repeat: false, vol: 1, search: '' };

function audioEl(){ return $('#audio'); }
function fmtT(s){ s = Math.floor(s || 0); if (s < 0 || !isFinite(s)) s = 0; const m = Math.floor(s / 60), ss = s % 60; return m + ':' + (ss < 10 ? '0' : '') + ss; }

/* ---------- settings persistence ---------- */
function saveSettings(){
  try { localStorage.setItem('jbSettings', JSON.stringify({ shuffle: JB.shuffle, repeat: JB.repeat, vol: JB.vol })); } catch (e) {}
}
function loadSettings(){
  try { const s = JSON.parse(localStorage.getItem('jbSettings') || '{}'); JB.shuffle = !!s.shuffle; JB.repeat = !!s.repeat; JB.vol = (s.vol == null ? 1 : s.vol); } catch (e) {}
}

/* ---------- IndexedDB (your imported tracks) ---------- */
function dbOpen(){
  return new Promise((res, rej) => {
    const r = indexedDB.open('jukeboxPWA', 1);
    r.onupgradeneeded = (e) => { const db = e.target.result; if (!db.objectStoreNames.contains('tracks')) db.createObjectStore('tracks', { keyPath: 'id' }); };
    r.onsuccess = (e) => res(e.target.result);
    r.onerror = () => rej(r.error);
  });
}
function dbAll(){ return dbOpen().then((db) => new Promise((res) => { const t = db.transaction('tracks').objectStore('tracks').getAll(); t.onsuccess = () => res(t.result || []); t.onerror = () => res([]); })); }
function dbPut(rec){ return dbOpen().then((db) => new Promise((res, rej) => { const tx = db.transaction('tracks', 'readwrite'); tx.objectStore('tracks').put(rec); tx.oncomplete = res; tx.onerror = () => rej(tx.error); })); }
function dbDel(id){ return dbOpen().then((db) => new Promise((res) => { const tx = db.transaction('tracks', 'readwrite'); tx.objectStore('tracks').delete(id); tx.oncomplete = res; tx.onerror = res; })); }

/* ---------- init ---------- */
async function init(){
  loadSettings();
  wireUI();
  const a = audioEl();
  a.volume = JB.vol;
  a.addEventListener('ended', onEnd);
  a.addEventListener('timeupdate', onTick);
  a.addEventListener('play', () => { JB.playing = true; refreshPlayState(); });
  a.addEventListener('pause', () => { JB.playing = false; refreshPlayState(); });
  a.addEventListener('error', () => { next(); });

  // default tracks (from tracks/, cached by the service worker)
  try {
    const res = await fetch('tracks-meta.json');
    const meta = await res.json();
    meta.forEach((t) => JB.tracks.push({ id: t.id, name: t.name, url: 'tracks/' + t.file, def: true }));
  } catch (e) { /* offline and not yet cached: skip the default tracks */ }

  // your imported tracks
  try {
    const list = await dbAll();
    list.forEach((rec) => { try { JB.tracks.push({ id: rec.id, name: rec.name, url: URL.createObjectURL(rec.blob), blob: rec.blob }); } catch (e) {} });
  } catch (e) {}

  probeAll();
  render();
  updateNet();
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);
  registerSW();
  wireInstallPrompt();
}

function wireUI(){
  const setIcon = (sel, name) => { const el = $(sel); if (el) el.innerHTML = ICONS[name]; };
  $('#brandDotMobile').innerHTML = butterflyParticleSvg();
  $('#brandDotDesktop').innerHTML = butterflyParticleSvg();
  setIcon('#searchIcoMobile', 'search');
  setIcon('#searchIcoDesktop', 'search');
  setIcon('#openLibBtn', 'menu');
  setIcon('#addBtnDesktop', 'add');
  setIcon('#addBtnMobile', 'add');
  setIcon('#closeSheetBtn', 'close');
  setIcon('#pPrev', 'prev');
  setIcon('#pNext', 'next');
  setIcon('#pToggle', 'play');
  setIcon('#pRepeat', 'repeat');
  setIcon('#volIco', 'speaker');
  const installBtn = $('#installBtn'); if (installBtn) installBtn.innerHTML = ICONS.install + ' <span>Install app</span>';

  const shuffleAllBtn = $('#shuffleAllBtn'); if (shuffleAllBtn) shuffleAllBtn.innerHTML = battlerSvg() + ' <span>Let Battler choose (shuffle)</span>';
  const pShuffleBtn = $('#pShuffle'); if (pShuffleBtn) { pShuffleBtn.innerHTML = battlerSvg(); pShuffleBtn.title = 'Let Battler decide (shuffle)'; pShuffleBtn.classList.add('battler'); }

  wire('#shuffleAllBtn', 'click', shuffleAll);
  wire('#pToggle', 'click', toggle);
  wire('#pPrev', 'click', prev);
  wire('#pNext', 'click', next);
  wire('#pShuffle', 'click', () => { JB.shuffle = !JB.shuffle; saveSettings(); refreshPlayState(); });
  wire('#pRepeat', 'click', () => { JB.repeat = !JB.repeat; saveSettings(); refreshPlayState(); });
  const seek = $('#pSeek'); if (seek) seek.oninput = () => seekTo(seek.value / 1000);
  const vol = $('#pVol'); if (vol) { vol.value = Math.round(JB.vol * 100); vol.oninput = () => { JB.vol = vol.value / 100; audioEl().volume = JB.vol; saveSettings(); }; }

  ['#searchDesktop', '#searchMobile'].forEach((sel) => { const el = $(sel); if (el) el.oninput = () => { JB.search = el.value.trim().toLowerCase(); syncSearchInputs(el); renderLibrary(); }; });

  ['#fileInputDesktop', '#fileInputMobile'].forEach((sel) => { const el = $(sel); if (el) el.onchange = (e) => { importFiles(e.target.files); e.target.value = ''; }; });
  wire('#addBtnDesktop', 'click', () => $('#fileInputDesktop').click());
  wire('#addBtnMobile', 'click', () => $('#fileInputMobile').click());

  wire('#openLibBtn', 'click', openSheet);
  wire('#closeSheetBtn', 'click', closeSheet);
  wire('#sheetBackdrop', 'click', closeSheet);
}
function wire(sel, ev, fn){ const el = $(sel); if (el) el['on' + ev] = fn; }
function syncSearchInputs(src){ ['#searchDesktop', '#searchMobile'].forEach((sel) => { const el = $(sel); if (el && el !== src) el.value = JB.search; }); }

/* ---------- playback ----------
   Some (mostly imported) audio files report duration=Infinity/NaN until you
   seek near the end once — a known browser quirk for files with no duration
   in their header. This resolves it silently. */
function fixDurationQuirk(a){
  if (a.__durFixed) return;
  a.__durFixed = true;
  const onDC = () => {
    if (isFinite(a.duration)) { a.removeEventListener('durationchange', onDC); return; }
    const resume = a.currentTime;
    const onTU = () => { a.removeEventListener('timeupdate', onTU); a.currentTime = resume; };
    a.addEventListener('timeupdate', onTU);
    a.currentTime = 1e10;
  };
  a.addEventListener('durationchange', onDC);
}
function play(i){
  if (i < 0 || i >= JB.tracks.length) return;
  JB.idx = i;
  const a = audioEl();
  a.__durFixed = false;
  a.src = JB.tracks[i].url;
  fixDurationQuirk(a);
  a.play().catch(() => {});
  render();
}
function toggle(){
  const a = audioEl();
  if (JB.idx < 0) { if (JB.tracks.length) play(0); return; }
  if (a.paused) a.play().catch(() => {}); else a.pause();
}
function next(){
  if (!JB.tracks.length) return;
  const n = JB.shuffle ? Math.floor(Math.random() * JB.tracks.length) : (JB.idx + 1) % JB.tracks.length;
  play(n);
}
function prev(){
  if (!JB.tracks.length) return;
  const a = audioEl();
  if (a.currentTime > 3) { a.currentTime = 0; return; }
  const n = JB.shuffle ? Math.floor(Math.random() * JB.tracks.length) : (JB.idx - 1 + JB.tracks.length) % JB.tracks.length;
  play(n);
}
function onEnd(){
  if (JB.repeat) { const a = audioEl(); a.currentTime = 0; a.play().catch(() => {}); return; }
  next();
}
function seekTo(frac){ const a = audioEl(); if (a && a.duration) a.currentTime = frac * a.duration; }
function onTick(){
  const a = audioEl(); if (!a) return;
  const seek = $('#pSeek');
  if (seek && a.duration && document.activeElement !== seek) seek.value = Math.floor((a.currentTime / a.duration) * 1000);
  $('#pCur').textContent = fmtT(a.currentTime);
  $('#pDur').textContent = fmtT(a.duration);
  const fill = $('#mobileSeekBar'); if (fill && a.duration) fill.style.width = ((a.currentTime / a.duration) * 100) + '%';
  if (window.__npSeek) window.__npSeek(a);
}
function shuffleAll(){ if (!JB.tracks.length) return; JB.shuffle = true; saveSettings(); play(Math.floor(Math.random() * JB.tracks.length)); }

/* ---------- import / delete ---------- */
function importFiles(files){
  const arr = [...files].filter((f) => /audio|\.opus|\.ogg|\.mp3|\.m4a|\.wav|\.flac/i.test(f.type + ' ' + f.name));
  arr.forEach((f, k) => {
    const id = 'u-' + Date.now() + '-' + k;
    const rec = { id, name: f.name.replace(/\.[^.]+$/, ''), blob: f };
    dbPut(rec).catch(() => {});
    const tr = { id, name: rec.name, url: URL.createObjectURL(f), blob: f };
    JB.tracks.push(tr);
    probeDur(tr);
  });
  render();
}
function deleteTrack(id){
  const i = JB.tracks.findIndex((t) => t.id === id); if (i < 0) return;
  try { URL.revokeObjectURL(JB.tracks[i].url); } catch (e) {}
  const wasCur = (i === JB.idx);
  JB.tracks.splice(i, 1);
  if (JB.idx > i) JB.idx--; else if (wasCur) { JB.idx = -1; const a = audioEl(); a.pause(); a.removeAttribute('src'); a.load(); }
  dbDel(id);
  render();
}

/* ---------- duration lookup ---------- */
function probeDur(tr){
  if (tr.dur != null || !tr.url) return;
  const a = new Audio(); a.preload = 'metadata';
  const finish = () => { tr.dur = a.duration; renderLibrary(); };
  a.onloadedmetadata = () => {
    if (isFinite(a.duration)) { finish(); return; }
    const onTU = () => { a.removeEventListener('timeupdate', onTU); finish(); };
    a.addEventListener('timeupdate', onTU);
    a.currentTime = 1e10;
  };
  a.src = tr.url;
}
function probeAll(){ JB.tracks.forEach(probeDur); }

/* ---------- rendering ---------- */
function visibleTracks(){ if (!JB.search) return JB.tracks; return JB.tracks.filter((t) => t.name.toLowerCase().includes(JB.search)); }

function trackRowHTML(tr, i){
  const active = i === JB.idx;
  return `<div class="track-row ${active ? 'active' : ''}" data-i="${i}">
    <span class="t-play-ind">${active ? (JB.playing ? ICONS.speaker : ICONS.pause) : ''}</span>
    <div class="t-ico">${coverSvg()}</div>
    <div class="t-main"><div class="t-name">${escapeHtml(tr.name)}</div><div class="t-sub">${tr.def ? "Beatrice's Legacy" : "Battler's Contribution"}</div></div>
    <span class="t-dur">${tr.dur ? fmtT(tr.dur) : ''}</span>
    ${tr.def ? '' : `<button class="t-del" data-id="${tr.id}" title="Banish (remove)">${STAKE_SVG}</button>`}
  </div>`;
}
function escapeHtml(s){ return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function renderLibrary(){
  const list = visibleTracks();
  const idxMap = JB.tracks; // keep real indices for data-i
  const html = list.length
    ? list.map((tr) => trackRowHTML(tr, idxMap.indexOf(tr))).join('')
    : `<div class="empty-lib">${JB.search ? 'No pieces found on the board.' : 'The board is still empty. Add a piece with the + button.'}</div>`;
  ['#trackListDesktop', '#trackListMobile'].forEach((sel) => { const el = $(sel); if (el) el.innerHTML = html; });
  $$('.track-row').forEach((el) => { el.onclick = (ev) => { if (ev.target.closest('.t-del')) return; play(+el.dataset.i); closeSheet(); }; });
  $$('.t-del').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); deleteTrack(b.dataset.id); }; });
  const n = JB.tracks.length, own = JB.tracks.filter((t) => !t.def).length;
  const label = `The Board · ${n} piece${n === 1 ? '' : 's'}${own ? ' · ' + own + " from Battler" : ''}`;
  const h1 = $('#libCountDesktop'); if (h1) h1.textContent = label;
  const h2 = $('#libCountMobile'); if (h2) h2.textContent = label;
}

function renderNowPlaying(){
  const host = $('#nowPlaying'); if (!host) return;
  const has = JB.idx >= 0;
  const tr = has ? JB.tracks[JB.idx] : null;
  if (!has) {
    host.innerHTML = `<div class="np-empty">
      <img class="mascot hero-portrait" src="art/beatrice.jpg" alt="Beatrice, the Golden Witch">
      <h2>Beatrice Welcomes You</h2>
      <p>Choose a piece from the board — or let Battler decide the fate (shuffle).</p>
      <button class="shufflebtn" id="npShuffleBtn" style="margin-top:6px">${battlerSvg()} <span>Let Battler choose</span></button>
    </div>`;
    wire('#npShuffleBtn', 'click', shuffleAll);
    return;
  }
  host.innerHTML = `
    <div class="np-art ${JB.playing ? 'bobbing' : ''}">${coverSvg()}</div>
    <div class="np-title ${JB.playing ? 'truth-red' : ''}">${escapeHtml(tr.name)}</div>
    <div class="np-sub truth-blue">${tr.def ? "Beatrice's Legacy" : "Battler's Contribution"} · The Board</div>
    <div class="np-seek-row">
      <span class="np-time" id="npCur">0:00</span>
      <input id="npSeek" type="range" min="0" max="1000" value="0">
      <span class="np-time r" id="npDur">0:00</span>
    </div>
    <div class="np-controls">
      <button class="np-c battler ${JB.shuffle ? 'on' : ''}" id="npShuffle" title="Let Battler decide (shuffle)">${battlerSvg()}</button>
      <button class="np-c" id="npPrev" title="previous">${ICONS.prev}</button>
      <button class="np-c big" id="npToggle" title="play/pause">${JB.playing ? ICONS.pause : ICONS.play}</button>
      <button class="np-c" id="npNext" title="next">${ICONS.next}</button>
      <button class="np-c ${JB.repeat ? 'on' : ''}" id="npRepeat" title="repeat">${ICONS.repeat}</button>
    </div>
    <div class="np-vol"><span>${ICONS.speaker}</span><input id="npVol" type="range" min="0" max="100" value="${Math.round(JB.vol * 100)}"></div>
  `;
  wire('#npToggle', 'click', toggle);
  wire('#npPrev', 'click', prev);
  wire('#npNext', 'click', next);
  wire('#npShuffle', 'click', () => { JB.shuffle = !JB.shuffle; saveSettings(); render(); });
  wire('#npRepeat', 'click', () => { JB.repeat = !JB.repeat; saveSettings(); render(); });
  const npSeek = $('#npSeek'); if (npSeek) npSeek.oninput = () => seekTo(npSeek.value / 1000);
  const npVol = $('#npVol'); if (npVol) npVol.oninput = () => { JB.vol = npVol.value / 100; audioEl().volume = JB.vol; saveSettings(); };
  window.__npSeek = (a) => {
    const s = $('#npSeek'); if (s && a.duration && document.activeElement !== s) s.value = Math.floor((a.currentTime / a.duration) * 1000);
    const c = $('#npCur'); if (c) c.textContent = fmtT(a.currentTime);
    const d = $('#npDur'); if (d) d.textContent = fmtT(a.duration);
  };
}

function renderPlayerBar(){
  const has = JB.idx >= 0;
  const tr = has ? JB.tracks[JB.idx] : null;
  const nameEl = $('#playerName');
  nameEl.textContent = has ? tr.name : 'No piece chosen yet';
  nameEl.classList.toggle('truth-red', has && JB.playing);
  $('#playerTag').textContent = has ? (tr.def ? "Beatrice's Legacy" : "Battler's Contribution") : 'Choose a piece from the board';
  $('#playerCover').innerHTML = coverSvg();
  $('#pToggle').innerHTML = JB.playing ? ICONS.pause : ICONS.play;
  $('#pShuffle').classList.toggle('on', JB.shuffle);
  $('#pRepeat').classList.toggle('on', JB.repeat);
  $('#player').classList.toggle('playing', JB.playing);
  spawnButterflies(JB.playing);
}

function refreshPlayState(){ renderPlayerBar(); renderNowPlaying(); }
function render(){ renderLibrary(); renderNowPlaying(); renderPlayerBar(); }

/* ---------- golden butterflies (drift up while a piece plays) ---------- */
let butterflyTimer = null;
function spawnButterflies(active){
  if (active && !butterflyTimer) { spawnOneButterfly(); butterflyTimer = setInterval(spawnOneButterfly, 1900); }
  else if (!active && butterflyTimer) { clearInterval(butterflyTimer); butterflyTimer = null; }
}
function spawnOneButterfly(){
  const host = $('#nowPlaying'); if (!host) return;
  const el = document.createElement('div');
  el.className = 'bfly-particle';
  el.innerHTML = butterflyParticleSvg();
  const startX = 10 + Math.random() * 80;
  el.style.left = startX + '%';
  el.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
  el.style.setProperty('--dx2', (Math.random() * 80 - 40) + 'px');
  el.style.animationDuration = (5 + Math.random() * 2.5) + 's';
  host.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

/* ---------- mobile library sheet ---------- */
function openSheet(){ $('#sheetBackdrop').classList.add('open'); $('#mobileSheet').classList.add('open'); }
function closeSheet(){ $('#sheetBackdrop').classList.remove('open'); $('#mobileSheet').classList.remove('open'); }

/* ---------- online/offline indicator ---------- */
function updateNet(){
  const ind = $('#netIndicator'), label = $('#netLabel');
  if (!ind) return;
  const online = navigator.onLine;
  ind.classList.toggle('online', online);
  if (label) label.textContent = online ? 'online' : 'offline';
}

/* ---------- service worker (offline cache) ---------- */
function registerSW(){
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

/* ---------- install prompt (Chrome/Edge/Android) ---------- */
function wireInstallPrompt(){
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    const btn = $('#installBtn'); if (btn) btn.classList.remove('hide');
  });
  wire('#installBtn', 'click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    $('#installBtn').classList.add('hide');
  });
  window.addEventListener('appinstalled', () => { const btn = $('#installBtn'); if (btn) btn.classList.add('hide'); });
}

document.addEventListener('DOMContentLoaded', init);
