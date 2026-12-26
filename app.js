/* ====================================================================
   JUKEBOX PWA — Spotify-achtige offline muziekspeler
   - Standaardnummers geladen uit tracks/ (gecachet door de service worker)
   - Eigen nummers geïmporteerd → opgeslagen in IndexedDB (blijft op je toestel)
   - Werkt volledig offline na de eerste keer laden / installeren
==================================================================== */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* ===== Umineko no Naku Koro ni art =====
   Original stylised fan-art interpretations, not traced copies: Beatrice's
   golden-butterfly crest as the record cover, Beatrice herself as the
   mascot, Battler on the "fate" (shuffle) controls, and a stake-of-purgatory
   glyph for banishing a track from the board. */

/* every inline SVG below carries ids inside its <defs>; since several copies can be on
   the page at once (track rows, player bar, now-playing), each one is instantiated
   through svgWithUid() so its gradient ids never collide with another copy's. */
let __svgUidCounter = 0;
function svgWithUid(tpl){ const u = 'u' + (__svgUidCounter++); return tpl.replace(/\{U\}/g, u); }

/* Beatrice's sigil: a golden butterfly in a witch's wax-seal crest — used as the record cover / track icon */
const COVER_SVG_TPL = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="bgp{U}" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#3a1a5c"/><stop offset="1" stop-color="#160826"/></radialGradient><linearGradient id="wg2{U}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#8a6b1a"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="url(#bgp{U})" stroke="#d4af37" stroke-width="2.5"/><circle cx="50" cy="50" r="40" fill="none" stroke="#d4af37" stroke-width="1" stroke-dasharray="2 4" opacity=".6"/><path d="M42 20 L46 28 L50 18 L54 28 L58 20 L56 32 L44 32Z" fill="url(#wg2{U})" stroke="#5c3a10" stroke-width=".6"/><g transform="translate(0,9)"><path d="M50 50 C 28 20,6 30,22 52 C 6 70,30 84,50 58Z" fill="url(#wg2{U})" stroke="#3a1a5c" stroke-width="1.2"/><path d="M50 50 C 72 20,94 30,78 52 C 94 70,70 84,50 58Z" fill="url(#wg2{U})" stroke="#3a1a5c" stroke-width="1.2"/><ellipse cx="50" cy="52" rx="3" ry="15" fill="#1c0c30"/><path d="M50 39 Q44 29 38 26" stroke="#1c0c30" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M50 39 Q56 29 62 26" stroke="#1c0c30" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="32" cy="46" r="3" fill="#7a1f3a" opacity=".75"/><circle cx="68" cy="46" r="3" fill="#7a1f3a" opacity=".75"/></g><rect x="47" y="2" width="6" height="6" fill="#d4af37" transform="rotate(45 50 5)"/><rect x="47" y="92" width="6" height="6" fill="#d4af37" transform="rotate(45 50 95)"/><rect x="2" y="47" width="6" height="6" fill="#d4af37" transform="rotate(45 5 50)"/><rect x="92" y="47" width="6" height="6" fill="#d4af37" transform="rotate(45 95 50)"/></svg>';
function coverSvg(){ return svgWithUid(COVER_SVG_TPL); }

/* Beatrice, the Golden Witch: drill-curled blonde hair, gold-trimmed gothic gown, wine glass, a rose, golden butterflies in attendance */
const MASCOT_SVG_TPL = '<svg viewBox="0 0 100 130" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bgown{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2a82"/><stop offset="1" stop-color="#1c0c30"/></linearGradient><linearGradient id="bhair{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#d4af37"/></linearGradient></defs><g opacity=".85"><path d="M12 42 C 6 36,0 38,4 44 C 0 50,6 52,12 46Z" fill="url(#bhair{U})"/><path d="M88 32 C 94 26,100 28,96 34 C 100 40,94 42,88 36Z" fill="url(#bhair{U})"/></g><path d="M18 46 Q8 72 20 94 Q27 78 24 58Z" fill="url(#bhair{U})"/><path d="M82 46 Q92 72 80 94 Q73 78 76 58Z" fill="url(#bhair{U})"/><path d="M34 72 Q50 64 66 72 L78 124 Q50 134 22 124Z" fill="url(#bgown{U})" stroke="#d4af37" stroke-width="1.6"/><path d="M26 118 Q50 128 74 118" stroke="#d4af37" stroke-width="2" fill="none"/><path d="M40 74 L60 74 L58 94 L42 94Z" fill="#2a1240" stroke="#d4af37" stroke-width="1"/><circle cx="32" cy="74" r="8" fill="url(#bgown{U})" stroke="#d4af37" stroke-width="1.2"/><circle cx="68" cy="74" r="8" fill="url(#bgown{U})" stroke="#d4af37" stroke-width="1.2"/><circle cx="50" cy="56" r="15" fill="#ffe6cf"/><path d="M33 50 Q35 26 50 24 Q65 26 67 50 Q56 40 50 41 Q44 40 33 50Z" fill="url(#bhair{U})"/><path d="M50 22 q3 -8 7 -5 q-2 3 -3 7" fill="url(#bhair{U})"/><circle cx="44" cy="57" r="1.8" fill="#3a1a5c"/><circle cx="56" cy="57" r="1.8" fill="#3a1a5c"/><circle cx="58.5" cy="61.5" r=".9" fill="#7a1f3a"/><path d="M45 63 Q50 67 56 62" stroke="#a9654a" stroke-width="1.2" fill="none" stroke-linecap="round"/><g transform="translate(70,96)"><path d="M0 0 L8 0 L4 7Z" fill="none" stroke="#d4af37" stroke-width="1.1"/><path d="M4 7 L4 13" stroke="#d4af37" stroke-width="1.1"/><path d="M0 13 L8 13" stroke="#d4af37" stroke-width="1.1"/><path d="M0.6 1 L7.4 1 L5 5.6 L3 5.6Z" fill="#7a1f3a"/></g><g transform="translate(18,98)"><circle cx="4" cy="2" r="4" fill="#9c1f3a"/><circle cx="4" cy="2" r="2" fill="#c23b58"/><path d="M4 6 L4 16" stroke="#2f6b3a" stroke-width="1.3"/></g></svg>';
function mascotSvg(){ return svgWithUid(MASCOT_SVG_TPL); }

/* Battler Ushiromiya: tousled auburn hair, open collar, a challenger's smirk — the hand that moves against fate */
const BATTLER_SVG_TPL = '<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bthair{U}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5530"/><stop offset="1" stop-color="#5a2e18"/></linearGradient></defs><circle cx="30" cy="30" r="27" fill="#1c0f2b" stroke="#d4af37" stroke-width="1.6"/><path d="M14 56 Q30 46 46 56 L46 60 L14 60Z" fill="#e9e2cf"/><path d="M24 44 L30 50 L36 44 L34 56 L26 56Z" fill="#1c0f2b"/><circle cx="30" cy="34" r="12" fill="#ffe0bb"/><path d="M18 30 Q16 14 30 12 Q44 14 42 30 Q36 20 30 22 Q24 20 18 30Z" fill="url(#bthair{U})"/><path d="M16 28 q-4 2 -2 6" stroke="url(#bthair{U})" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M23 33 q2 -2 4 0" stroke="#2a1a12" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M33 33 q2 -2 4 0" stroke="#2a1a12" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M25 40 Q30 44 36 39" stroke="#a9654a" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>';
function battlerSvg(){ return svgWithUid(BATTLER_SVG_TPL); }

/* a stake of purgatory: the mark used to banish a piece from the board */
const STAKE_SVG = '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="5" x2="20" y2="36" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><line x1="9" y1="15" x2="31" y2="15" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M20 3 L14 11 L26 11Z" fill="currentColor"/></svg>';

/* a single golden butterfly, for the particles that drift up while a piece plays */
const BUTTERFLY_PARTICLE_SVG_TPL = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="pwg{U}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#8a6b1a"/></linearGradient></defs><path d="M32 30 C14 6,-4 14,10 32 C-2 46,16 56,32 36Z" fill="url(#pwg{U})" opacity=".9"/><path d="M32 30 C50 6,68 14,54 32 C66 46,48 56,32 36Z" fill="url(#pwg{U})" opacity=".9"/><ellipse cx="32" cy="32" rx="2.2" ry="11" fill="#2a1240"/></svg>';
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

/* ---------- IndexedDB (eigen geïmporteerde nummers) ---------- */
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
  a.addEventListener('error', () => { if (true) next(); });

  // standaardnummers (uit tracks/, door de service worker gecachet)
  try {
    const res = await fetch('tracks-meta.json');
    const meta = await res.json();
    meta.forEach((t) => JB.tracks.push({ id: t.id, name: t.name, url: 'tracks/' + t.file, def: true }));
  } catch (e) { /* offline en nog niet gecachet: sla standaardnummers over */ }

  // eigen geïmporteerde nummers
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
  const shuffleAllBtn = $('#shuffleAllBtn'); if (shuffleAllBtn) shuffleAllBtn.innerHTML = battlerSvg() + ' Laat Battler kiezen (shuffle)';
  const pShuffleBtn = $('#pShuffle'); if (pShuffleBtn) { pShuffleBtn.innerHTML = battlerSvg(); pShuffleBtn.title = 'laat Battler beslissen (shuffle)'; pShuffleBtn.classList.add('battler'); }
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

  wire('#playerTrackInfo', 'click', () => { if (window.matchMedia('(max-width:860px)').matches) { /* mobile: tap opens library instead of a modal now-playing (now-playing is the main view) */ } });
}
function wire(sel, ev, fn){ const el = $(sel); if (el) el['on' + ev] = fn; }
function syncSearchInputs(src){ ['#searchDesktop', '#searchMobile'].forEach((sel) => { const el = $(sel); if (el && el !== src) el.value = JB.search; }); }

/* ---------- afspelen ----------
   Sommige (vooral geïmporteerde) audiobestanden melden duration=Infinity/NaN
   totdat je even naar het einde "seekt" — bekende browserbeperking bij
   bestanden zonder duur-info in de header. Dit lost dat stil op. */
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

/* ---------- duur ophalen ---------- */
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
    <span class="t-play-ind">${active && JB.playing ? '♪' : (active ? '⏸' : '')}</span>
    <div class="t-ico">${coverSvg()}</div>
    <div class="t-main"><div class="t-name">${escapeHtml(tr.name)}</div><div class="t-sub">${tr.def ? "Beatrice's erfenis" : "Battler's bijdrage"}</div></div>
    <span class="t-dur">${tr.dur ? fmtT(tr.dur) : ''}</span>
    ${tr.def ? '' : `<button class="t-del" data-id="${tr.id}" title="verbannen (verwijderen)">${STAKE_SVG}</button>`}
  </div>`;
}
function escapeHtml(s){ return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function renderLibrary(){
  const list = visibleTracks();
  const idxMap = JB.tracks; // keep real indices for data-i
  const html = list.length
    ? list.map((tr) => trackRowHTML(tr, idxMap.indexOf(tr))).join('')
    : `<div class="empty-lib">${JB.search ? 'Geen stukken gevonden op het bord.' : 'Het bord is nog leeg. Voeg een stuk toe met de ＋ knop.'}</div>`;
  ['#trackListDesktop', '#trackListMobile'].forEach((sel) => { const el = $(sel); if (el) el.innerHTML = html; });
  $$('.track-row').forEach((el) => { el.onclick = (ev) => { if (ev.target.closest('.t-del')) return; play(+el.dataset.i); closeSheet(); }; });
  $$('.t-del').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); deleteTrack(b.dataset.id); }; });
  const n = JB.tracks.length, eigen = JB.tracks.filter((t) => !t.def).length;
  const label = `Het bord · ${n} stuk${n === 1 ? '' : 'ken'}${eigen ? ' · ' + eigen + ' van Battler' : ''}`;
  const h1 = $('#libCountDesktop'); if (h1) h1.textContent = label;
  const h2 = $('#libCountMobile'); if (h2) h2.textContent = label;
}

function renderNowPlaying(){
  const host = $('#nowPlaying'); if (!host) return;
  const has = JB.idx >= 0;
  const tr = has ? JB.tracks[JB.idx] : null;
  if (!has) {
    host.innerHTML = `<div class="np-empty">
      <div class="mascot">${mascotSvg()}</div>
      <h2>Beatrice verwelkomt je</h2>
      <p>Kies een stuk van het bord — of laat Battler het lot (shuffle) beslissen.</p>
      <button class="shufflebtn" id="npShuffleBtn" style="margin-top:6px">${battlerSvg()} Laat Battler kiezen</button>
    </div>`;
    wire('#npShuffleBtn', 'click', shuffleAll);
    return;
  }
  host.innerHTML = `
    <div class="np-art ${JB.playing ? 'bobbing' : ''}">${coverSvg()}</div>
    <div class="np-title ${JB.playing ? 'truth-red' : ''}">${escapeHtml(tr.name)}</div>
    <div class="np-sub truth-blue">${tr.def ? "Beatrice's erfenis" : "Battler's bijdrage"} · het Bord</div>
    <div class="np-seek-row">
      <span class="np-time" id="npCur">0:00</span>
      <input id="npSeek" type="range" min="0" max="1000" value="0">
      <span class="np-time r" id="npDur">0:00</span>
    </div>
    <div class="np-controls">
      <button class="np-c battler ${JB.shuffle ? 'on' : ''}" id="npShuffle" title="laat Battler beslissen (shuffle)">${battlerSvg()}</button>
      <button class="np-c" id="npPrev" title="vorige">⏮</button>
      <button class="np-c big" id="npToggle" title="afspelen/pauze">${JB.playing ? '⏸' : '▶'}</button>
      <button class="np-c" id="npNext" title="volgende">⏭</button>
      <button class="np-c ${JB.repeat ? 'on' : ''}" id="npRepeat" title="herhaal">🔁</button>
    </div>
    <div class="np-vol"><span>🔊</span><input id="npVol" type="range" min="0" max="100" value="${Math.round(JB.vol * 100)}"></div>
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
  nameEl.textContent = has ? tr.name : 'Nog geen stuk gekozen';
  nameEl.classList.toggle('truth-red', has && JB.playing);
  $('#playerTag').textContent = has ? (tr.def ? "Beatrice's erfenis" : "Battler's bijdrage") : 'Kies een stuk van het bord';
  $('#playerCover').innerHTML = coverSvg();
  $('#pToggle').textContent = JB.playing ? '⏸' : '▶';
  $('#pShuffle').classList.toggle('on', JB.shuffle);
  $('#pRepeat').classList.toggle('on', JB.repeat);
  $('#player').classList.toggle('playing', JB.playing);
  spawnButterflies(JB.playing);
}

function refreshPlayState(){ renderPlayerBar(); renderNowPlaying(); }
function render(){ renderLibrary(); renderNowPlaying(); renderPlayerBar(); }

/* ---------- gouden vlinders (sierlijke deeltjes terwijl een stuk speelt) ---------- */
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

/* ---------- mobiele bibliotheek-sheet ---------- */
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

/* ---------- installeer-prompt (Chrome/Edge/Android) ---------- */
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
