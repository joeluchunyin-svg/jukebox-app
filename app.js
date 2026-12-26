/* ====================================================================
   JUKEBOX PWA — Spotify-achtige offline muziekspeler
   - Standaardnummers geladen uit tracks/ (gecachet door de service worker)
   - Eigen nummers geïmporteerd → opgeslagen in IndexedDB (blijft op je toestel)
   - Werkt volledig offline na de eerste keer laden / installeren
==================================================================== */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const COVER_SVG = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="jbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4fd0"/><stop offset="1" stop-color="#4f278f"/></linearGradient></defs><rect width="100" height="100" fill="#241238"/><path d="M22 90 L22 40 Q22 13 50 13 Q78 13 78 40 L78 90 Z" fill="url(#jbg)" stroke="#c79bf0" stroke-width="2"/><path d="M28 40 Q28 20 50 20 Q72 20 72 40 L72 47 Q50 40 28 47 Z" fill="#ffd45e"/><rect x="31" y="53" width="38" height="17" rx="3" fill="#160a26"/><circle cx="42" cy="62" r="3.6" fill="#ff7ac0"/><rect x="45" y="49" width="2.4" height="13" fill="#ff7ac0"/><circle cx="58" cy="62" r="3.6" fill="#5ec5ff"/><rect x="61" y="51" width="2.4" height="11" fill="#5ec5ff"/><rect x="31" y="74" width="38" height="8" rx="3" fill="#3a1e55"/><circle cx="37" cy="78" r="1.5" fill="#c79bf0"/><circle cx="45" cy="78" r="1.5" fill="#c79bf0"/><circle cx="55" cy="78" r="1.5" fill="#c79bf0"/><circle cx="63" cy="78" r="1.5" fill="#c79bf0"/></svg>';
const MASCOT_SVG = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><ellipse cx="50" cy="42" rx="25" ry="27" fill="#f4d174"/><circle cx="50" cy="44" r="18" fill="#ffe6cf"/><path d="M31 40 Q33 22 50 22 Q67 22 69 40 Q60 31 50 32 Q40 31 31 40Z" fill="#ffd45e"/><path d="M50 20 q4 -9 8 -6 q-3 4 -4 8" fill="#ffd45e"/><circle cx="43" cy="45" r="2.6" fill="#2a5a8a"/><circle cx="57" cy="45" r="2.6" fill="#2a5a8a"/><path d="M46 52 q4 4 8 0" stroke="#c07a56" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M38 64 Q50 60 62 64 L67 90 L33 90 Z" fill="#2f5aa8"/><path d="M45 64 L55 64 L53 78 L47 78 Z" fill="#eef2ff"/><path d="M40 66 L29 55" stroke="#ffe6cf" stroke-width="5" stroke-linecap="round"/><path d="M60 66 L71 55" stroke="#ffe6cf" stroke-width="5" stroke-linecap="round"/></svg>';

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
    <div class="t-ico">${COVER_SVG}</div>
    <div class="t-main"><div class="t-name">${escapeHtml(tr.name)}</div><div class="t-sub">${tr.def ? 'Standaard nummer' : 'Eigen nummer'}</div></div>
    <span class="t-dur">${tr.dur ? fmtT(tr.dur) : ''}</span>
    ${tr.def ? '' : `<button class="t-del" data-id="${tr.id}" title="verwijderen">✕</button>`}
  </div>`;
}
function escapeHtml(s){ return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function renderLibrary(){
  const list = visibleTracks();
  const idxMap = JB.tracks; // keep real indices for data-i
  const html = list.length
    ? list.map((tr) => trackRowHTML(tr, idxMap.indexOf(tr))).join('')
    : `<div class="empty-lib">${JB.search ? 'Niets gevonden.' : 'Nog geen nummers. Voeg je eigen muziek toe met de ＋ knop.'}</div>`;
  ['#trackListDesktop', '#trackListMobile'].forEach((sel) => { const el = $(sel); if (el) el.innerHTML = html; });
  $$('.track-row').forEach((el) => { el.onclick = (ev) => { if (ev.target.classList.contains('t-del')) return; play(+el.dataset.i); closeSheet(); }; });
  $$('.t-del').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); deleteTrack(b.dataset.id); }; });
  const n = JB.tracks.length, eigen = JB.tracks.filter((t) => !t.def).length;
  const label = `Je bibliotheek · ${n} nummer${n === 1 ? '' : 's'}${eigen ? ' · ' + eigen + ' eigen' : ''}`;
  const h1 = $('#libCountDesktop'); if (h1) h1.textContent = label;
  const h2 = $('#libCountMobile'); if (h2) h2.textContent = label;
}

function renderNowPlaying(){
  const host = $('#nowPlaying'); if (!host) return;
  const has = JB.idx >= 0;
  const tr = has ? JB.tracks[JB.idx] : null;
  if (!has) {
    host.innerHTML = `<div class="np-empty">
      <div class="mascot">${MASCOT_SVG}</div>
      <h2>Klaar om te luisteren?</h2>
      <p>Kies een nummer uit je bibliotheek, of laat alles shuffelen.</p>
      <button class="shufflebtn" id="npShuffleBtn" style="margin-top:6px">🔀 Shuffle alles</button>
    </div>`;
    wire('#npShuffleBtn', 'click', shuffleAll);
    return;
  }
  host.innerHTML = `
    <div class="np-art ${JB.playing ? 'bobbing' : ''}">${COVER_SVG}</div>
    <div class="np-title">${escapeHtml(tr.name)}</div>
    <div class="np-sub">${tr.def ? 'Standaard nummer' : 'Eigen nummer'} · Jukebox</div>
    <div class="np-seek-row">
      <span class="np-time" id="npCur">0:00</span>
      <input id="npSeek" type="range" min="0" max="1000" value="0">
      <span class="np-time r" id="npDur">0:00</span>
    </div>
    <div class="np-controls">
      <button class="np-c ${JB.shuffle ? 'on' : ''}" id="npShuffle" title="shuffle">🔀</button>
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
  $('#playerName').textContent = has ? tr.name : 'Geen nummer geselecteerd';
  $('#playerTag').textContent = has ? (tr.def ? 'Standaard nummer' : 'Eigen nummer') : 'Kies iets uit je bibliotheek';
  $('#playerCover').innerHTML = COVER_SVG;
  $('#pToggle').textContent = JB.playing ? '⏸' : '▶';
  $('#pShuffle').classList.toggle('on', JB.shuffle);
  $('#pRepeat').classList.toggle('on', JB.repeat);
  $('#player').classList.toggle('playing', JB.playing);
}

function refreshPlayState(){ renderPlayerBar(); renderNowPlaying(); }
function render(){ renderLibrary(); renderNowPlaying(); renderPlayerBar(); }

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
