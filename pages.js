/* The pages: home, explore, cast, episodes, gallery, transcripts, tea room, records and lists. */

/* ---------- cards and shelves ---------- */
let railId = 0;
/* a sideways shelf with arrows, and optionally a link to the full page */
function rail(title, inner, cls, more) {
  const id = 'rail' + (railId++);
  return `<section class="shelf"><header class="shelf-head"><h2>${title}</h2>
    <div class="shelf-tools">${more || ''}<button class="ctl round" data-act="scroll" data-rail="${id}" data-dir="-1" title="Scroll left">${ICONS.left}</button><button class="ctl round" data-act="scroll" data-rail="${id}" data-dir="1" title="Scroll right">${ICONS.right}</button></div>
    </header><div class="rail ${cls || ''}" id="${id}">${inner}</div></section>`;
}
const more = (go, text = 'Show all') => `<a class="link" href="#${go}">${text}</a>`;
const head = (title, sub, extra) => `<header class="page-title banner">${drift(bannerSet(), 70)}<i class="trim" aria-hidden="true"></i><div class="banner-text"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${hostCut()}${extra || ''}</header>`;

function songCard(id) {
  const t = byId(id);
  return `<div class="song tilt" role="button" tabindex="0" data-act="playOr" data-id="${id}" data-ctx="" data-track="${id}" style="--h:${coverInfo(id).hue ?? coverInfo(id).cast?.hue ?? 42}">
    <div class="song-art"><div class="char-in">${cover(id)}<span class="shine"></span><span class="fab">${ICONS.play}</span></div>${flutter()}</div>
    <b>${esc(t.name)}</b><small>${esc(subOf(t))}</small>
  </div>`;
}
function castCard(c) {
  const src = portraitOf(c.id);
  return `<a class="cast tilt" href="#who-${c.id}" style="--h:${c.hue}">
    <div class="cast-art"><div class="char-in">${src ? `<img class="char-img" src="${src}" alt="${esc(c.name)}" loading="lazy">` : `<span class="nopic"><b>${esc(c.name.replace('The ', '')[0])}</b></span>`}<span class="shine"></span></div>${flutter()}</div>
    <strong>${esc(c.name)}</strong><small>${esc(c.title)}</small>
  </a>`;
}
function episodeCard(e) {
  const src = ART.episodes[e.n];
  return `<a class="episode tilt" href="#ep-${e.n}" style="--h:${(e.n * 47) % 360}">
    <div class="cast-art"><div class="char-in">${src ? `<img class="char-img" src="${src}" alt="" loading="lazy">` : `<span class="nopic"><b>${e.n}</b></span>`}<span class="shine"></span></div></div>
    <strong>Episode ${e.n}</strong><small>${e.name}</small>
  </a>`;
}
/* opens an image search in the browser; what you like, you copy and paste back in here */
const findFanart = (who) => `<a class="btn quiet" target="_blank" rel="noopener noreferrer" href="https://www.google.com/search?tbm=isch&safe=active&q=${encodeURIComponent(`umineko ${who && who !== 'family' ? castById(who).name : 'ushiromiya'} fanart color`)}">Find fanart</a>`;
let shown = [];
/* a picture you can open full screen; "shown" is the set you can flip through */
function picTile(img) {
  shown.push(img);
  return `<button class="pic tilt ${img.wide ? 'wide' : ''}" data-act="open" data-i="${shown.length - 1}" style="--h:${castById(img.who[0])?.hue ?? 42}">
    <div class="char-in"><img src="${img.url}" alt="${esc(img.who.map((w) => castById(w).name).join(', ') || 'Artwork')}" loading="lazy"><span class="shine"></span></div></button>`;
}
/* a mix has no cover of its own, so it borrows a picture and writes its name across it */
function mixArt(k) {
  const list = shuffled(coloured(pictures()).filter((i) => !i.wide));
  const n = Object.keys(MIXES).indexOf(k);
  return `<span class="mix-art" style="--h:${[42, 160, 215, 350, 275][n % 5]};background-image:url('${(list[n % Math.max(1, list.length)] || pictures()[0]).url}')"><b>${MIXES[k][0]}</b></span>`;
}
function listCover(key) {
  if (key === 'liked') return `<span class="cover liked">${ICONS.heartFull}</span>`;
  if (key.startsWith('mix:')) return mixArt(keyArg(key));
  const first = songsOf(key)[0];
  return first ? cover(first) : `<span class="cover blank">${ICONS.library}</span>`;
}
const songCount = (key) => plural(songsOf(key).length, 'song');
function listCard(key, sub) {
  return `<a class="song tilt ${key.startsWith('artist:') ? 'round' : ''}" href="${hrefOf(key)}">
    <div class="song-art"><div class="char-in">${listCover(key)}<span class="shine"></span></div><button class="fab" data-act="playKey" data-key="${esc(key)}" title="Play">${ICONS.play}</button></div>
    <b>${esc(nameOf(key))}</b><small>${esc(sub || songCount(key))}</small>
  </a>`;
}
const playlistKeys = () => ['liked', ...JB.playlists.map((p) => 'pl:' + p.id)];
const albumBy = (list) => list[0].albumArtist || (list.every((t) => t.artist === list[0].artist) ? list[0].artist : 'Various artists') || '';

function rowHTML(id, i, key) {
  const t = byId(id), mine = key.startsWith('pl:'), on = id === JB.current;
  return `<li class="row ${on ? 'on' : ''}" data-track="${id}" ${mine ? `data-list="${esc(key)}"` : ''}>
    <button class="row-main" data-act="play" data-id="${id}" data-ctx="${esc(key)}">
      <span class="row-num"><em>${i + 1}</em><span class="eq"><i></i><i></i><i></i></span>${ICONS.play}</span>
      ${cover(id)}
      <span class="row-text"><span class="row-name">${esc(t.name)}</span><span class="row-sub">${esc(subOf(t))}</span></span>
      ${t.album && !key.startsWith('album:') ? `<span class="row-album">${esc(t.album)}</span>` : ''}
      <span class="row-dur" data-dur="${id}">${t.dur ? fmtT(t.dur) : ''}</span>
    </button>
    ${likeButton(id)}
    <button class="ctl" data-act="menu" data-id="${id}" title="More options">${ICONS.dots}</button>
    ${mine ? `<span class="grip" title="Drag to move">${ICONS.grip}</span>` : ''}
  </li>`;
}
const rows = (ids, key) => `<ol class="rows">${ids.map((id, i) => rowHTML(id, i, key)).join('')}</ol>`;
function lengthOf(ids) {
  const secs = ids.reduce((n, id) => n + (byId(id).dur || 0), 0);
  return secs < 60 ? '' : secs < 3600 ? ` · ${Math.round(secs / 60)} min` : ` · ${Math.floor(secs / 3600)} h ${Math.round((secs % 3600) / 60)} min`;
}
function listPage(key, extra, sub, none) {
  const ids = songsOf(key);
  return `
  <header class="page-head banner">${drift(bannerSet(), 70)}<i class="trim" aria-hidden="true"></i><span class="page-cover">${listCover(key)}</span><div><h1>${esc(nameOf(key))}</h1><p>${sub ? sub + ' · ' : ''}${plural(ids.length, 'song')}${lengthOf(ids)}</p></div></header>
  <div class="page-actions">
    <button class="btn gold" data-act="playKey" data-key="${esc(key)}" data-mixed="0" ${ids.length ? '' : 'disabled'}>${ICONS.play}<span>Play</span></button>
    <button class="btn" data-act="playKey" data-key="${esc(key)}" data-mixed="1" ${ids.length ? '' : 'disabled'}>${ICONS.shuffle}<span>Shuffle</span></button>
    ${ids.length && key !== 'all' ? `<button class="btn quiet" data-act="enqueueKey" data-key="${esc(key)}">Add to queue</button>` : ''}
    ${extra || ''}
  </div>
  ${ids.length ? rows(ids, key) : emptyNote(none || 'No songs here yet.')}`;
}
const LIB = [['library', 'Playlists'], ['all', 'Songs'], ['albums', 'Albums'], ['artists', 'Artists']];
const libTabs = () => `<div class="chips lib-tabs">${LIB.map(([v, n]) => `<a class="chip ${JB.view === v ? 'on' : ''}" href="#${v}">${n}</a>`).join('')}</div>`;

/* ---------- home: the lists you play most ---------- */
function tiles() {
  const keys = [...new Set([...JB.places.filter((k) => !/^(recent|made)$/.test(k) && songsOf(k).length), 'all', 'liked', ...liveMixes().map((k) => 'mix:' + k), ...playlistKeys()])].slice(0, 6);
  return `<div class="tiles">${keys.map((k) => `<div class="tile"><a href="${hrefOf(k)}">${listCover(k)}<span class="t">${esc(nameOf(k))}</span></a><button class="go" data-act="playKey" data-key="${esc(k)}" title="Play ${esc(nameOf(k))}">${ICONS.play}</button></div>`).join('')}</div>`;
}
/* ---------- home banner ---------- */
function heroCast() {
  const list = withPictures();
  return list.find((c) => c.id === JB.star) || list[0] || castById(JB.star) || CAST[0];
}
function heroInner(c) {
  const src = portraitOf(c.id);
  const list = withPictures();
  return `
    <span class="hero-bg" style="background-image:url('${src || 'art/scene-1.jpg'}')"></span>
    ${nameBand(c.name)}
    <div class="hero-text">
      <p class="hero-kicker">${esc(c.title)}</p>
      <h1>${esc(c.name)}</h1>
      <div class="actions">
        <button class="btn gold" data-act="shuffleAll">${ICONS.shuffle}<span>Shuffle play</span></button>
        <a class="btn" href="#who-${c.id}">${ICONS.cast}<span>Open page</span></a>
      </div>
      ${list.length > 1 ? `<div class="dots">${list.map((x) => `<button class="${x.id === c.id ? 'on' : ''}" data-act="heroDot" data-id="${x.id}" title="${esc(x.name)}"></button>`).join('')}</div>` : ''}
    </div>
    ${src ? `<div class="hero-stage">${fans(c)}<a class="hero-art tilt" href="#who-${c.id}"><div class="char-in"><img class="char-img" src="${src}" alt="${esc(c.name)}"><span class="shine"></span></div>${flutter()}</a></div>` : fans(c)}`;
}
let heroShown = null;
function paintHero(c) {
  const el = $('.hero');
  if (!el) return;
  heroShown = c.id;
  el.style.setProperty('--h', c.hue);
  el.innerHTML = heroInner(c);
  el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
}
/* the banner walks through the cast on its own, and waits while you are pointing at it */
setInterval(() => {
  const el = $('.hero');
  const list = withPictures();
  if (!el || list.length < 2 || document.hidden || el.matches(':hover, :focus-within') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  paintHero(list[(list.findIndex((c) => c.id === heroShown) + 1) % list.length]);
}, 8000);

/* ---------- tea room: room sound made by the app itself ---------- */
const SOUNDS = [['rain', 'Rain'], ['sea', 'Sea'], ['wind', 'Wind'], ['hearth', 'Fireplace'], ['clock', 'Clock']];
const MOODS = [
  { name: 'Typhoon night', scene: 2, mix: { rain: 0.8, sea: 0.5, wind: 0.7 } },
  { name: 'Tea by the fire', scene: 3, mix: { hearth: 0.8, clock: 0.35, rain: 0.2 } },
  { name: 'Sea wall', scene: 8, mix: { sea: 0.85, wind: 0.3 } },
  { name: 'Quiet hallway', scene: 5, mix: { clock: 0.7, wind: 0.2 } },
];
const room = { ctx: null, live: {}, on: false };
function noiseBuffer(ctx, brown) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * white) / 1.02; d[i] = last * 3.5; } else d[i] = white * 0.5;
  }
  return buf;
}
function buildSound(kind) {
  const ctx = room.ctx;
  const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  const parts = [], timers = [];
  const noise = (brown) => { const s = ctx.createBufferSource(); s.buffer = noiseBuffer(ctx, brown); s.loop = true; s.start(); parts.push(s); return s; };
  const filter = (type, freq, q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; };
  const wobble = (param, rate, depth) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); parts.push(o); };
  const blip = (freq, length, level, type) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + length);
  };
  if (kind === 'rain') { const hi = filter('highpass', 500), lo = filter('lowpass', 6500); noise(false).connect(hi); hi.connect(lo); lo.connect(out); }
  if (kind === 'sea') { const lo = filter('lowpass', 700), swell = ctx.createGain(); swell.gain.value = 0.6; noise(true).connect(lo); lo.connect(swell); swell.connect(out); wobble(swell.gain, 0.11, 0.45); }
  if (kind === 'wind') { const band = filter('bandpass', 480, 2.5); noise(false).connect(band); band.connect(out); wobble(band.frequency, 0.08, 230); }
  if (kind === 'hearth') {
    const lo = filter('lowpass', 260); noise(true).connect(lo); lo.connect(out);
    timers.push(setInterval(() => { if (Math.random() < 0.55) blip(900 + Math.random() * 2600, 0.02 + Math.random() * 0.03, 0.12 + Math.random() * 0.2, 'square'); }, 130));
  }
  if (kind === 'clock') { let tick = 0; timers.push(setInterval(() => blip((tick++ % 2) ? 1500 : 2100, 0.05, 0.3, 'triangle'), 1000)); }
  return { out, stop: () => { timers.forEach(clearInterval); parts.forEach((p) => p.stop()); out.disconnect(); } };
}
/* make what you hear match the sliders */
function applyMix() {
  SOUNDS.forEach(([kind]) => {
    const level = room.on ? (JB.mix[kind] || 0) : 0;
    if (level > 0) {
      if (!room.ctx) room.ctx = new (window.AudioContext || window.webkitAudioContext)();
      room.ctx.resume();
      if (!room.live[kind]) room.live[kind] = buildSound(kind);
      room.live[kind].out.gain.setTargetAtTime(level * 0.55, room.ctx.currentTime, 0.2);
    } else if (room.live[kind]) { room.live[kind].stop(); delete room.live[kind]; }
  });
  $('#app').classList.toggle('ambient', room.on && Object.keys(room.live).length > 0);
}

/* ---------- pages ---------- */
const VIEWS = {
  home() {
    const c = heroCast();
    heroShown = c.id;
    const art = shuffled(pictures().filter((i) => !i.wide)).slice(0, 14);
    const mixes = liveMixes(), discs = albums();
    return `
    <section class="hero" style="--h:${c.hue}">${heroInner(c)}</section>
    ${small() ? installButton() : ''}
    ${artLoader()}
    ${quickPicks()}
    ${filmStrips()}
    ${rail('The cast', CAST.map(castCard).join(''), '', more('cast'))}
    <div class="workshop">${board()}${maker()}</div>
    <section class="shelf"><header class="shelf-head"><h2>Your lists</h2><div class="shelf-tools"><button class="btn small" data-act="newList">${ICONS.add}<span>New playlist</span></button>${more('library', 'Open library')}</div></header>${tiles()}</section>
    ${mixes.length ? rail('Made for you', mixes.map((k) => listCard('mix:' + k, MIXES[k][1])).join(''), '') : ''}
    ${panelWall()}
    ${discs.length ? rail('Albums', discs.slice(0, 16).map(([k, l]) => listCard('album:' + k, albumBy(l))).join(''), '', more('albums')) : ''}
    ${artists().length > 1 ? rail('Artists', artists().slice(0, 16).map(([k]) => listCard('artist:' + k)).join(''), '', more('artists')) : ''}
    ${rail('Episodes', EPISODES.map(episodeCard).join(''), '', more('episodes'))}
    ${feature('One board', 'Eight games', 0)}
    ${rail('Tea room', MOODS.map((m, i) => `<button class="mood" data-act="mood" data-i="${i}" style="background-image:url(art/scene-${m.scene}.jpg)"><span>${m.name}</span></button>`).join(''), '', more('tea', 'Open'))}
    ${rail('From the gallery', art.map(picTile).join(''), 'picrail', more('gallery'))}
    ${filmStrips(1)}`;
  },

  explore() {
    const doors = [['cast', 'The cast', ICONS.cast, 6], ['episodes', 'Episodes', ICONS.book, 4], ['gallery', 'Gallery', ICONS.gallery, 1],
      ['words', 'Transcripts', ICONS.words, 7], ['tea', 'Tea room', ICONS.cup, 3], ['records', 'Records', ICONS.chart, 8]];
    const faces = shuffled(pictures().filter((i) => !i.wide));
    return `${head('Explore')}<div class="doors">${doors.map(([go, label, icon, scene], n) => `<a class="door tilt" href="#${go}"><div class="char-in" style="background-image:url('${ART.images.length ? faces[n % faces.length].url : `art/scene-${scene}.jpg`}')">${icon}<span>${label}</span></div></a>`).join('')}</div>`;
  },

  cast() {
    return `${head('The cast', 'Open a page to see their art and make them your theme.')}<div class="grid tall">${CAST.map(castCard).join('')}</div>`;
  },

  who() {
    const c = castById(JB.arg) || CAST[0];
    const src = portraitOf(c.id);
    const art = pictures({ who: c.id });
    return `
    <section class="who" style="--h:${c.hue}">
      <span class="hero-bg" style="background-image:url('${src || 'art/scene-1.jpg'}')"></span>
      <div class="who-art tilt"><div class="char-in">${src ? `<img class="char-img" src="${src}" alt="${esc(c.name)}"><span class="shine"></span>` : `<span class="nopic"><b>${esc(c.name.replace('The ', '')[0])}</b></span>`}</div>${flutter()}</div>
      <div class="hero-text">
        <p class="hero-kicker">${esc(c.title)}</p>
        <h1>${esc(c.name)}</h1>
        <div class="actions">
          <button class="btn gold" data-act="theme" data-id="${c.id}">${JB.star === c.id ? 'Your theme' : 'Make my theme'}</button>
          ${src && JB.current ? `<button class="btn" data-act="setCover" data-id="${JB.current}" data-cast="${c.id}">Use as song cover</button>` : ''}
          <button class="btn quiet" data-act="portrait" data-id="${c.id}">Change picture</button>
          <button class="btn quiet" data-act="pastePicture">Paste picture</button>
          ${findFanart(c.id)}
        </div>
      </div>
    </section>
    <h2 class="sub">Art <span>${art.length}</span></h2>
    ${art.length ? `<div class="masonry">${art.map(picTile).join('')}</div>` : emptyNote('No art for this character on this device yet. <button class="link" data-act="pictures">Load an art pack</button>')}`;
  },

  episodes() {
    return `${head('Episodes', 'Eight games on one board.')}<div class="grid tall">${EPISODES.map(episodeCard).join('')}</div>`;
  },

  ep() {
    const e = EPISODES[(+JB.arg || 1) - 1] || EPISODES[0];
    const art = pictures({ ep: e.n });
    const step = (n, text) => (EPISODES[n - 1] ? `<a class="btn" href="#ep-${n}">${text}</a>` : '');
    return `${head(e.name, `Episode ${e.n}`, `<div class="actions flush">${step(e.n - 1, 'Previous')}${step(e.n + 1, 'Next')}</div>`)}
    ${art.length ? `<div class="masonry">${art.map(picTile).join('')}</div>` : emptyNote('No art for this episode on this device yet. <button class="link" data-act="pictures">Load an art pack</button>')}`;
  },

  gallery() {
    const who = castById(JB.arg)?.id;
    const fanOnly = JB.arg === 'fanart';
    const art = fanOnly ? ART.images.filter((i) => i.fan) : pictures(who ? { who } : {});
    const added = ART.images.some((i) => i.fan && i.url.startsWith('blob:'));
    return `${head('Gallery', plural(art.length, 'picture'), `<div class="actions flush"><button class="btn" data-act="pictures">${ICONS.add}<span>Add fanart</span></button><button class="btn" data-act="pastePicture">Paste picture</button>${findFanart(who)}${JB.wall ? '<button class="btn quiet" data-act="noWall">Clear wallpaper</button>' : ''}${added ? '<button class="btn quiet" data-act="dropFanart">Remove added</button>' : ''}</div>`)}${artLoader()}
    <div class="chips"><a class="chip ${who || fanOnly ? '' : 'on'}" href="#gallery">All</a><a class="chip ${fanOnly ? 'on' : ''}" href="#gallery-fanart">Fanart</a>${CAST.map((c) => `<a class="chip ${who === c.id ? 'on' : ''}" href="#gallery-${c.id}">${esc(c.name)}</a>`).join('')}</div>
    ${art.length ? `<div class="masonry">${art.map(picTile).join('')}</div>` : emptyNote(fanOnly ? 'No fanart yet. Press Add fanart, or save pictures into the fanart folder and reload.' : 'Nothing for this character yet.')}`;
  },

  words() {
    const id = byId(JB.arg) ? JB.arg : JB.current || JB.tracks[0]?.id;
    const t = byId(id);
    if (!t) return `${head('Transcripts')}${emptyNote('Add a song first.')}`;
    const text = JB.words[id] || '';
    const lines = parseWords(text);
    const timed = lines.filter((l) => l.t !== null).length;
    return `${head('Transcripts', 'Type or paste the words yourself, or load a .txt or .lrc file.')}
    <div class="words">
      <nav class="words-songs">${JB.tracks.map((x) => `<a class="lib-item ${x.id === id ? 'on' : ''}" href="#words-${x.id}">${cover(x.id)}<span class="row-text"><span class="row-name">${esc(x.name)}</span><span class="row-sub">${JB.words[x.id] ? plural(parseWords(JB.words[x.id]).length, 'line') : 'No transcript'}</span></span></a>`).join('')}</nav>
      <div class="words-main">
        <div class="page-actions">
          <button class="btn gold" data-act="play" data-id="${id}">${ICONS.play}<span>Play this song</span></button>
          <button class="btn" data-act="loadWords" data-id="${id}">Load file</button>
          <button class="btn" data-act="editWords">${text ? 'Edit' : 'Write'}</button>
          <button class="btn" data-act="stampLine" data-id="${id}" ${lines.length ? '' : 'disabled'}>Time next line</button>
          ${timed ? `<button class="btn quiet" data-act="clearTimes" data-id="${id}">Clear timing</button>` : ''}
        </div>
        <p class="hint">${lines.length ? (timed ? `${timed} of ${lines.length} lines timed. ` : '') + 'To sync: play the song and press “Time next line” as each line starts. Tap a timed line to jump there.' : 'This song has no transcript yet.'}</p>
        <div class="karaoke" data-id="${id}">${lines.map((l, i) => `<button class="kline ${l.t === null ? 'untimed' : ''}" data-i="${i}" data-act="jump" data-id="${id}" data-t="${l.t ?? ''}">${esc(l.s) || '♪'}</button>`).join('')}</div>
        <form class="editor" hidden data-id="${id}"><textarea rows="14" placeholder="One line per line of the song" spellcheck="false">${esc(text)}</textarea><div class="actions flush"><button class="btn gold">Save</button><button class="btn quiet" type="button" data-act="editWords">Cancel</button></div></form>
      </div>
    </div>`;
  },

  tea() {
    return `${head('Tea room', 'Sound for the room, made by the app. It plays along with your music.', `<button class="btn ${room.on ? '' : 'gold'}" data-act="roomPower">${room.on ? 'Silence the room' : 'Open the room'}</button>`)}
    <div class="moods">${MOODS.map((m, i) => `<button class="mood" data-act="mood" data-i="${i}" style="background-image:url(art/scene-${m.scene}.jpg)"><span>${m.name}</span></button>`).join('')}</div>
    <div class="mixer">${SOUNDS.map(([kind, label]) => `<label><b>${label}</b><input type="range" min="0" max="100" value="${Math.round((JB.mix[kind] || 0) * 100)}" data-sound="${kind}" style="--p:${Math.round((JB.mix[kind] || 0) * 100)}%"></label>`).join('')}</div>`;
  },

  records() {
    const list = JB.tracks.map((t) => ({ t, ...(JB.stats[t.id] || { plays: 0, secs: 0 }) })).filter((r) => r.plays).sort((a, b) => b.secs - a.secs || b.plays - a.plays);
    const plays = list.reduce((n, r) => n + r.plays, 0);
    const mins = Math.round(list.reduce((n, r) => n + r.secs, 0) / 60);
    const faces = {};
    list.forEach((r) => { const c = coverInfo(r.t.id).cast; if (c) faces[c.id] = (faces[c.id] || 0) + r.secs + 1; });
    const fav = castById(Object.keys(faces).sort((a, b) => faces[b] - faces[a])[0]);
    const days = Array.from({ length: 14 }, (_, i) => 13 - i).map((back) => ({ mins: (JB.days[today(back)] || 0) / 60, name: new Date(Date.now() - back * 864e5).toLocaleDateString('en', { weekday: 'short' }) }));
    const most = Math.max(...days.map((d) => d.mins), 1);
    let streak = 0;
    while ((JB.days[today(streak)] || 0) > 60 || (streak === 0 && (JB.days[today(1)] || 0) > 60 && ++streak)) streak++;
    const stat = (n, label) => `<div class="stat"><b>${n}</b><span>${label}</span></div>`;
    return `${head('Records', 'What you have played on this device.', list.length ? '<button class="btn quiet" data-act="clearStats">Reset</button>' : '')}
    <div class="stats">${stat(plays, 'plays')}${stat(mins, 'minutes')}${stat(list.length, 'different songs')}${stat(streak, streak === 1 ? 'day in a row' : 'days in a row')}${fav ? stat(esc(fav.name), 'most seen cover') : ''}</div>
    <h2 class="sub">Last two weeks</h2><div class="week">${days.map((d) => `<div title="${Math.round(d.mins)} minutes"><b>${d.mins >= 1 ? Math.round(d.mins) : ''}</b><i style="height:${(d.mins / most) * 72}%"></i><span>${d.name}</span></div>`).join('')}</div>
    ${list.length ? `<h2 class="sub">Most played</h2><ol class="rows">${list.slice(0, 20).map((r, i) => `<li class="row" data-track="${r.t.id}"><button class="row-main" data-act="play" data-id="${r.t.id}" data-ctx=""><span class="row-num"><em>${i + 1}</em>${ICONS.play}</span>${cover(r.t.id)}<span class="row-text"><span class="row-name">${esc(r.t.name)}</span><span class="row-sub">${plural(r.plays, 'play')}</span></span><span class="row-dur">${fmtT(r.secs)}</span></button></li>`).join('')}</ol>` : emptyNote('Play something and it shows up here.')}`;
  },

  search() {
    return `<label class="search phone-only">${ICONS.search}<input id="phoneSearch" type="search" placeholder="Search songs and cast" value="${esc(JB.search)}" autocomplete="off"></label>
    <div id="results">${searchResults()}</div>`;
  },

  library() {
    return `${head('Your library', '', `<button class="btn" data-act="newList">${ICONS.add}<span>New playlist</span></button>`)}${libTabs()}
    <div class="grid">${[...playlistKeys(), ...liveMixes().map((k) => 'mix:' + k)].map((k) => listCard(k)).join('')}</div>
    <div class="page-actions"><button class="btn" data-act="addMenu">${ICONS.add}<span>Add music</span></button><button class="btn" data-act="saveLibrary">Save library to a file</button><button class="btn" data-act="pictures">${ICONS.gallery}<span>Load art</span></button><button class="btn quiet" data-act="keys">Keyboard shortcuts</button><button class="btn quiet" data-act="effects">Effects on or off</button>${installButton()}</div>`;
  },
  liked() { return listPage('liked', '', '', 'Press the heart on a song and it lands here.'); },
  all() {
    return listPage('all', `<button class="btn" data-act="addMenu">${ICONS.add}<span>Add music</span></button>
      <label class="sorts">Sort by <select id="sortBy">${Object.entries(SORTS).map(([k, [n]]) => `<option value="${k}" ${JB.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).replace('<div class="page-actions">', libTabs() + '<div class="page-actions">');
  },
  albums() {
    const list = albums();
    return `${head('Albums', plural(list.length, 'album'))}${libTabs()}${list.length ? `<div class="grid">${list.map(([k, l]) => listCard('album:' + k, albumBy(l))).join('')}</div>` : emptyNote('Albums appear here on their own when your music files name one. You can also type it under a song’s menu, in “Edit title, artist and album”.')}`;
  },
  artists() {
    const list = artists();
    return `${head('Artists', plural(list.length, 'artist'))}${libTabs()}${list.length ? `<div class="grid">${list.map(([k]) => listCard('artist:' + k)).join('')}</div>` : emptyNote('Artists appear here on their own when your music files name one. You can also type it under a song’s menu, in “Edit title, artist and album”.')}`;
  },
  album() {
    const key = 'album:' + JB.arg, list = JB.tracks.filter((t) => albumKey(t) === JB.arg);
    if (!list.length) return emptyNote('That album is no longer in your library.');
    return listPage(key, '', [albumBy(list), list.find((t) => t.year)?.year.slice(0, 4)].filter(Boolean).map(esc).join(' · '));
  },
  artist() {
    const own = albums().filter(([, l]) => l.some((t) => t.artist === JB.arg));
    if (!songsOf('artist:' + JB.arg).length) return emptyNote('That artist is no longer in your library.');
    return listPage('artist:' + JB.arg, '', 'Artist') + (own.length ? rail('Albums', own.map(([k, l]) => listCard('album:' + k, albumBy(l))).join(''), '') : '');
  },
  mix() { return MIXES[JB.arg] ? listPage('mix:' + JB.arg, '', MIXES[JB.arg][1]) : emptyNote('That mix does not exist.'); },
  pl() {
    const p = JB.playlists.find((x) => x.id === JB.arg);
    if (!p) return emptyNote('That playlist no longer exists.');
    return listPage('pl:' + p.id, `<button class="btn" data-act="pick" data-key="${p.id}">${ICONS.add}<span>Add songs</span></button>
      <button class="btn quiet" data-act="dropList" data-id="${p.id}">Delete playlist</button>`);
  },
};

function searchResults() {
  const q = JB.search.trim().toLowerCase();
  const ids = JB.tracks.filter((t) => !q || (t.name + ' ' + t.artist + ' ' + t.album + ' ' + (JB.words[t.id] || '')).toLowerCase().includes(q)).map((t) => t.id);
  const people = q ? CAST.filter((c) => (c.name + ' ' + c.title).toLowerCase().includes(q)) : CAST;
  const eps = q ? EPISODES.filter((e) => e.name.toLowerCase().includes(q)) : [];
  const lists = q ? [...albums().map(([k]) => 'album:' + k), ...artists().map(([k]) => 'artist:' + k), ...playlistKeys()].filter((k) => nameOf(k).toLowerCase().includes(q)) : [];
  if (!ids.length && !people.length && !eps.length && !lists.length) return emptyNote(`Nothing matches “${esc(JB.search)}”.`);
  return (ids.length ? `<h2 class="sub">${q ? 'Songs' : 'All songs'}</h2>${rows(ids, 'all')}` : '')
    + (lists.length ? rail('Albums, artists and playlists', lists.slice(0, 20).map((k) => listCard(k)).join(''), '') : '')
    + (people.length ? rail('Cast', people.map(castCard).join(''), '') : '')
    + (eps.length ? rail('Episodes', eps.map(episodeCard).join(''), '') : '');
}

/* ---------- painting and routing ---------- */
const PAGES = [['home', 'Home', 'home'], ['library', 'Library', 'library'], ['cast', 'Cast', 'cast'], ['episodes', 'Episodes', 'book'], ['gallery', 'Gallery', 'gallery'],
  ['words', 'Transcripts', 'words'], ['tea', 'Tea room', 'cup'], ['records', 'Records', 'chart']];
const PARENT = { who: 'cast', ep: 'episodes', all: 'library', albums: 'library', album: 'library', artists: 'library', artist: 'library', mix: 'library' };
/* which room of themes.css each page lives in */
const LOOKS = { home: 'home', explore: 'sea', search: 'stars', cast: 'velvet', who: 'velvet', episodes: 'chess', ep: 'chess',
  gallery: 'museum', words: 'letter', tea: 'garden', records: 'truth', library: 'books', liked: 'books', all: 'books', pl: 'books', albums: 'books', album: 'books', artists: 'books', artist: 'books', mix: 'stars' };
function paintLook() {
  document.documentElement.dataset.look = LOOKS[JB.view] || 'home';
  /* a character page takes that character's colour */
  if (JB.view === 'who') $('#app').style.setProperty('--theme', (castById(JB.arg) || CAST[0]).hue);
  else $('#app').style.removeProperty('--theme');
}

function paintSide() {
  const listHere = JB.view === 'pl' ? 'pl:' + JB.arg : JB.view;
  $('#side').innerHTML = `${navLinks(PAGES)}
    <header class="side-head"><h3>Playlists</h3><button class="ctl" data-act="newList" title="New playlist">${ICONS.add}</button></header>
    ${[...playlistKeys(), 'all'].map((k) => `<a class="lib-item ${k === listHere ? 'on' : ''}" href="#${k.replace(':', '-')}">${listCover(k)}<span class="row-text"><span class="row-name">${esc(nameOf(k))}</span><span class="row-sub">${plural(songsOf(k).length, 'song')}</span></span></a>`).join('')}`;
}
function render() {
  const view = $('#view');
  const scroll = view.scrollTop;
  shown = []; railId = 0;
  paintLook();
  $('#artBtn').hidden = !artMissing();
  view.innerHTML = VIEWS[JB.view]();
  view.scrollTop = scroll;
  const wall = imageByFile(JB.wall) || (JB.wall.startsWith('scene-') ? { url: `art/${JB.wall}.jpg` } : null);
  $('#wall').style.backgroundImage = wall ? `url("${wall.url}")` : '';
  const s = $('#phoneSearch');
  if (s) s.oninput = () => { JB.search = s.value; $('#topSearch').value = s.value; $('#results').innerHTML = searchResults(); };
  const editor = $('.editor');
  if (editor) editor.onsubmit = (e) => {
    e.preventDefault();
    const id = editor.dataset.id, text = $('textarea', editor).value.slice(0, 20000);
    if (text.trim()) JB.words[id] = text; else delete JB.words[id];
    save('jbWords', JB.words);
    render(); renderPlayback();
  };
  $$('[data-sound]').forEach((el) => {
    el.oninput = () => {
      JB.mix[el.dataset.sound] = el.value / 100;
      el.style.setProperty('--p', el.value + '%');
      save('jbMix', JB.mix);
      room.on = true;
      applyMix();
      const power = $('[data-act=roomPower]');
      power.textContent = 'Silence the room'; power.classList.remove('gold');
    };
  });

  $('#tabs').innerHTML = navLinks([['home', 'Home', 'home'], ['explore', 'Explore', 'explore'], ['search', 'Search', 'search'], ['library', 'Library', 'library']], true);
  const sort = $('#sortBy');
  if (sort) sort.onchange = () => { JB.sort = sort.value; saveSettings(); render(); };
  paintSide();
  renderPlayback();
  decorate();
}

function route() {
  if (!history.state) history.replaceState({ n: ++LAYERS.at }, '');
  const [view, ...rest] = location.hash.slice(1).split('-');
  JB.view = VIEWS[view] ? view : 'home';
  JB.arg = rest.join('-');
  try { JB.arg = decodeURIComponent(JB.arg); } catch (e) {}
  closeSheet(); closeFull(); closeBox();
  if (JB.ready) { $('#view').innerHTML = ''; JB.fresh = true; render(); $('#view').scrollTop = 0; }
}

/* ---------- full screen picture viewer ---------- */
let boxList = [], boxAt = 0;
function paintBox() {
  const img = boxList[boxAt];
  const names = img.who.map((w) => castById(w).name).join(', ');
  $('#box').innerHTML = `
    <button class="ctl box-close" data-act="closeBox" title="Close">${ICONS.close}</button>
    <button class="ctl box-prev" data-act="boxStep" data-dir="-1" title="Previous">${ICONS.left}</button>
    <figure><img src="${img.url}" alt=""><figcaption>${esc(names || 'Artwork')}${img.ep ? ' · Episode ' + img.ep : ''} · ${boxAt + 1} of ${boxList.length}</figcaption></figure>
    <button class="ctl box-next" data-act="boxStep" data-dir="1" title="Next">${ICONS.right}</button>
    <div class="box-actions">
      ${JB.current ? `<button class="btn gold" data-act="boxCover">Use as song cover</button>` : ''}
      <button class="btn" data-act="boxWall">${JB.wall === img.f ? 'Remove wallpaper' : 'Set as wallpaper'}</button>
    </div>`;
}
function openBox(i) { boxList = shown.slice(); boxAt = i; if (!$('#box').classList.contains('on')) layerOpened(); $('#box').classList.add('on'); paintBox(); }
function closeBox() { layerClosed($('#box')); }
function boxStep(dir) { boxAt = (boxAt + dir + boxList.length) % boxList.length; paintBox(); }

Object.assign(ACTIONS, {
  pastePicture,
  dropFanart: () => openSheet('Remove the fanart you added?', () => '<button class="item danger" data-act="reallyDropFanart">Yes, remove it</button><button class="item" data-act="closeSheet">Keep it</button>'),
  reallyDropFanart: removeFanart,
  mute: () => { JB.vol = JB.vol ? (JB.was = JB.vol, 0) : JB.was || 1; showVolume(); },
  scroll: (d) => { const el = $('#' + d.rail); el.scrollBy({ left: +d.dir * el.clientWidth * 0.85, behavior: 'smooth' }); },
  heroDot: (d) => paintHero(castById(d.id)),
  theme: (d) => { JB.star = d.id; save('jbStar', d.id); document.documentElement.style.setProperty('--theme', castById(d.id).hue); render(); toast(castById(d.id).name + ' is your theme'); },
  open: (d) => openBox(+d.i),
  closeBox,
  boxStep: (d) => boxStep(+d.dir),
  boxCover: () => {
    const img = boxList[boxAt];
    if (img.f.startsWith('scene-')) return toast('Scenes are already used as covers until you load art');
    setCover(JB.current, img.f); toast('Cover changed');
  },
  boxWall: () => { const img = boxList[boxAt]; JB.wall = JB.wall === img.f ? '' : img.f; save('jbWall', JB.wall); render(); paintBox(); },
  noWall: () => { JB.wall = ''; save('jbWall', ''); render(); },
  mood: (d) => { JB.mix = { ...MOODS[+d.i].mix }; save('jbMix', JB.mix); room.on = true; applyMix(); if (JB.view === 'tea') render(); else renderPlayback(); toast(MOODS[+d.i].name); },
  roomPower: () => {
    room.on = !room.on;
    if (room.on && !SOUNDS.some(([k]) => JB.mix[k] > 0)) JB.mix = { ...MOODS[0].mix };
    applyMix(); render();
  },
  editWords: () => { const f = $('.editor'); f.hidden = !f.hidden; $('.karaoke').hidden = !f.hidden; if (!f.hidden) $('textarea', f).focus(); },
  loadWords: (d) => { const input = $('#wordsInput'); input.dataset.id = d.id; input.click(); },
  stampLine: (d) => {
    if (JB.current !== d.id) { play(d.id); return toast('Now press “Time next line” as each line starts'); }
    const raw = JB.words[d.id].split(/\r?\n/);
    const i = raw.findIndex((line) => line.trim() && !/^\s*\[/.test(line));
    if (i < 0) return toast('Every line has a time');
    raw[i] = stamp(audio.currentTime) + raw[i].trim();
    JB.words[d.id] = raw.join('\n');
    save('jbWords', JB.words);
    render();
  },
  clearTimes: (d) => {
    JB.words[d.id] = JB.words[d.id].replace(/^\s*(\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\])+/gm, '');
    save('jbWords', JB.words); render();
  },
  jump: (d) => {
    if (d.t === '') return;
    if (JB.current !== d.id) play(d.id);
    const go = () => { audio.currentTime = +d.t; };
    if (audio.readyState) go(); else audio.addEventListener('loadedmetadata', go, { once: true });
  },
  clearStats: () => openSheet('Reset your records?', () => '<button class="item danger" data-act="reallyClearStats">Yes, start again</button><button class="item" data-act="closeSheet">Keep them</button>'),
  reallyClearStats: () => { JB.stats = {}; save('jbStats', {}); closeSheet(); render(); },
});

function showVolume() {
  const v = $('#pVol');
  v.value = JB.vol * 100; v.style.setProperty('--p', JB.vol * 100 + '%');
  $('#volIco').style.opacity = JB.vol ? 1 : 0.4;
  setVolume(); saveSettings();
}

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

/* ---------- start ---------- */
async function init() {
  $('#searchIco').innerHTML = ICONS.search;
  $('#artBtn').innerHTML = ICONS.gallery + '<span>Load my pictures</span>';
  $('#installBtn').innerHTML = ICONS.install + '<span>Install</span>';
  $('#pPrev').innerHTML = ICONS.prev;
  $('#pNext').innerHTML = ICONS.next;
  $('#pRepeat').innerHTML = ICONS.repeat;
  $('#pShuffle').innerHTML = ICONS.shuffle;
  $('#volIco').innerHTML = ICONS.speaker;
  $('#pExpand').innerHTML = ICONS.queue;
  $('#pWords').innerHTML = ICONS.words;
  $('#pSound').innerHTML = ICONS.sliders;
  $('#brand').innerHTML = butterflyParticleSvg() + '<span>Jukebox</span>';
  document.documentElement.style.setProperty('--theme', (castById(JB.star) || CAST[0]).hue);

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    /* a play button that sits on top of a link should only play */
    if (el.matches('button') && el.closest('a')) e.preventDefault();
    ACTIONS[el.dataset.act](el.dataset);
  });
  $('#pToggle').onclick = toggle;
  $('#pNext').onclick = next;
  $('#pPrev').onclick = prev;
  $('#pShuffle').onclick = ACTIONS.shuffle;
  $('#pRepeat').onclick = ACTIONS.repeat;
  $('#pTrack').onclick = openFull;
  $('#backdrop').onclick = closeSheet;
  showVolume();
  $('#pVol').oninput = (e) => { JB.vol = e.target.value / 100; showVolume(); };
  const top = $('#topSearch');
  top.onfocus = () => { if (JB.view !== 'search') location.hash = 'search'; };
  top.oninput = () => {
    JB.search = top.value;
    if (JB.view !== 'search') { location.hash = 'search'; return; }
    $('#results').innerHTML = searchResults();
  };
  $('#audioInput').onchange = (e) => { takeFiles([...e.target.files]); e.target.value = ''; };
  $('#folderInput').onchange = (e) => { takeFiles([...e.target.files].filter((f) => !/\.(jpe?g|png|webp|zip)$/i.test(f.name))); e.target.value = ''; };
  $('#picInput').onchange = (e) => { importPictures([...e.target.files]); e.target.value = ''; };
  $('#wordsInput').onchange = (e) => { const f = e.target.files[0]; if (f) importWords(f, e.target.dataset.id); e.target.value = ''; };
  $('#imgInput').onchange = (e) => {
    const f = e.target.files[0];
    if (f && pendingCast) setPortrait(pendingCast, f).then(render).catch(() => toast('That picture could not be opened'));
    e.target.value = '';
  };
  document.addEventListener('paste', (e) => {
    const pics = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
    if (pics.length) { e.preventDefault(); addPasted(pics); }
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) takeFiles([...e.dataTransfer.files]); });

  wireTilt();
  wireAudio();

  document.addEventListener('keydown', (e) => {
    const boxOpen = $('#box').classList.contains('on');
    if (e.key === 'Escape') { if (boxOpen) closeBox(); else if ($('#sheet').classList.contains('on')) closeSheet(); else if ($('#full').classList.contains('on')) history.back(); return; }
    if (boxOpen && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { boxStep(e.key === 'ArrowLeft' ? -1 : 1); return; }
    if ((e.key === 'Enter' || e.code === 'Space') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const jump = (d) => { audio.currentTime = Math.max(0, audio.currentTime + d); };
    const keys = {
      ' ': toggle, ArrowRight: () => jump(5), ArrowLeft: () => jump(-5), n: next, p: prev, m: ACTIONS.mute, s: ACTIONS.shuffle, r: ACTIONS.repeat,
      ArrowUp: () => { JB.vol = Math.min(1, JB.vol + 0.05); showVolume(); }, ArrowDown: () => { JB.vol = Math.max(0, JB.vol - 0.05); showVolume(); },
      l: () => JB.current && like(JB.current), f: () => ($('#full').classList.contains('on') ? history.back() : openFull()),
      '/': () => $('#topSearch').focus(), '?': ACTIONS.keys,
    };
    const run = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    /* space and arrows on a focused button or link belong to that button */
    if (!run || (e.key === ' ' && /BUTTON|A/.test(e.target.tagName))) return;
    if (/^Arrow(Up|Down)$/.test(e.key) && !$('#full').classList.contains('on')) return;
    e.preventDefault();
    run();
  });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; paintInstall(); });
  window.addEventListener('appinstalled', () => { installEvent = null; paintInstall(); });
  paintInstall();
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', onBack);
  if (navigator.serviceWorker) {
    /* a newer version took over: show it at once, unless that would cut off your music or typing */
    let had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had) { had = true; return; }
      if (audio.paused && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) location.reload();
      else toast('A new version is ready. Refresh the page to see it.');
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  try {
    const meta = await (await fetch('tracks-meta.json')).json();
    /* older iPhones cannot play .ogg, so they get the same songs as .m4a and keep those offline */
    const noOgg = !audio.canPlayType('audio/ogg; codecs=opus');
    meta.forEach((t) => JB.tracks.push(makeTrack({ ...t, def: true, added: 1 }, 'tracks/' + (noOgg ? t.file.replace('.ogg', '.m4a') : t.file))));
    if (noOgg && navigator.serviceWorker) navigator.serviceWorker.ready.then(() => setTimeout(() => JB.tracks.filter((t) => t.def).forEach((t) => fetch(t.url).catch(() => {})), 4000));
  } catch (e) {}
  /* show the app straight away; saved songs and pictures follow */
  JB.ready = true;
  route();
  try { await loadSavedSongs(); } catch (e) {}
  await loadMusicFolder();
  await loadArt();
  JB.artReady = true;
  restoreNow();
  JB.tracks.forEach(probe);
  render();
  renderPlayback();
  /* get to know the songs quietly in the background; a phone only does this for what you play */
  if (!small()) JB.tracks.filter((t) => !JB.feel[t.id]).forEach(wantScan);
}
