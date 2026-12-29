/* The working parts of the home page: quick picks, the controls, the mix maker and clickable art. */

/* ---------- quick picks: play, like and queue without leaving the page ---------- */
const PICKS = [['all', 'All'], ['recent', 'Recent'], ['mix:repeat', 'Most played'], ['liked', 'Liked'], ['mix:fresh', 'New']];
const PICK_EMPTY = { recent: 'Songs you play show up here.', 'mix:repeat': 'Play a few songs and your favourites show up here.', liked: 'Press the heart on a song to keep it here.', 'mix:fresh': 'Songs you add show up here for a month.', all: 'Add some music to get started.' };
JB.pick = PICKS.some(([k]) => k === load('jbPick', 'all')) ? load('jbPick', 'all') : 'all';
function quickRow(id) {
  const t = byId(id);
  return `<div class="quick-row ${id === JB.current ? 'on' : ''}" data-track="${id}"><button class="quick-main" data-act="playOr" data-id="${id}" data-ctx="${esc(JB.pick)}">
      <span class="quick-art">${cover(id)}<span class="quick-play">${ICONS.play}${ICONS.pause}</span></span>
      <span class="row-text"><span class="row-name">${esc(t.name)}</span><span class="row-sub">${esc(subOf(t))}</span></span>
    </button>${likeButton(id)}<button class="ctl q-add" data-act="enqueue" data-id="${id}" title="Add to queue">${ICONS.queue}</button><button class="ctl" data-act="menu" data-id="${id}" title="More options">${ICONS.dots}</button></div>`;
}
function picksHTML() {
  const ids = songsOf(JB.pick).slice(0, 24);
  return ids.length ? `<div class="rail quickgrid ${ids.length > 9 ? '' : 'few'}" id="picks">${ids.map(quickRow).join('')}</div>` : `<p class="picks-none">${PICK_EMPTY[JB.pick]}</p>`;
}
const quickPicks = () => `<section class="shelf quick"><header class="shelf-head"><h2>Quick picks</h2>
    <div class="shelf-tools"><button class="btn small gold" data-act="playPick" data-mixed="0">${ICONS.play}<span>Play all</span></button><button class="btn small" data-act="playPick" data-mixed="1">${ICONS.shuffle}<span>Shuffle</span></button><button class="btn small" data-act="addMenu">${ICONS.add}<span>Add music</span></button>
    <button class="ctl round" data-act="scroll" data-rail="picks" data-dir="-1" title="Scroll left">${ICONS.left}</button><button class="ctl round" data-act="scroll" data-rail="picks" data-dir="1" title="Scroll right">${ICONS.right}</button></div></header>
    <div class="chips pick-tabs">${PICKS.map(([k, n]) => `<button class="chip ${JB.pick === k ? 'on' : ''}" data-act="pickTab" data-key="${k}">${n}</button>`).join('')}<a class="link" href="#all">See the whole list</a></div>
    <div id="pickList">${picksHTML()}</div></section>`;
function paintPicks() {
  if (!$('#pickList')) return;
  $('#pickList').innerHTML = picksHTML();
  $$('.pick-tabs .chip').forEach((c) => c.classList.toggle('on', c.dataset.key === JB.pick));
}

/* ---------- the controls: every tile shows its state and changes it ---------- */
function boardTiles() {
  const mins = Math.round(Array.from({ length: 7 }, (_, i) => JB.days[today(i)] || 0).reduce((a, b) => a + b, 0) / 60);
  const sleep = JB.sleepAt === 'song' ? 'After this song' : JB.sleepAt ? Math.max(1, Math.ceil((JB.sleepAt - Date.now()) / 60000)) + ' min left' : 'Off';
  const sounds = SOUNDS.filter(([k]) => JB.mix[k] > 0).map(([, n]) => n).join(', ');
  const tile = (act, icon, name, state, on) => `<button class="knob ${on ? 'on' : ''}" data-act="${act}">${ICONS[icon]}<b>${name}</b><small>${esc(state)}</small></button>`;
  return tile('surprise', 'shuffle', 'Surprise me', 'Any song, right now')
    + tile('sound', 'sliders', 'Equalizer', SOUND.preset, SOUND.preset !== 'Flat')
    + tile('nextMode', 'speaker', 'Mood', MODES[SOUND.mode].name, SOUND.mode !== 'normal')
    + tile('nextFade', 'next', 'Crossfade', SOUND.fade ? SOUND.fade + ' seconds' : 'Off', !!SOUND.fade)
    + tile('sleep', 'moon', 'Sleep timer', sleep, !!JB.sleepAt)
    + tile('roomTile', 'cup', 'Room sounds', room.on && sounds ? sounds : 'Off', room.on && !!sounds)
    + tile('artWall', 'gallery', 'Art wall', 'Full screen')
    + tile('toRecords', 'chart', 'This week', mins ? plural(mins, 'minute') : 'Nothing yet');
}
function board() {
  const wide = coloured(shuffled(pictures()).filter((i) => i.wide)), img = wide[0] || shuffled(pictures())[0];
  return `<section class="board"><span class="board-art" aria-hidden="true" style="background-image:url('${img.url}')"></span><h2>Controls</h2><div class="knobs">${boardTiles()}</div></section>`;
}
function paintBoard() { setHTML($('.knobs'), boardTiles()); }

/* ---------- mix maker: a list by mood and length ---------- */
const MAKER = { mood: 50, mins: 30, liked: false, turn: 0, ...load('jbMaker', {}) };
const LENGTHS = [15, 30, 60, 120];
function madeIds() {
  let list = JB.tracks.filter((t) => !MAKER.liked || JB.liked.includes(t.id));
  const beat = (t) => JB.feel[t.id]?.[1] ?? 1;
  list.sort((a, b) => beat(a) - beat(b));
  const n = Math.max(1, list.length - 1);
  /* nearest to the chosen mood first, with a little chance so "Other songs" gives another list */
  list = list.map((t, i) => ({ t, far: Math.abs(i / n - MAKER.mood / 100) + (mix(MAKER.turn + t.id) / 2 ** 32) * 0.3 })).sort((a, b) => a.far - b.far).map((x) => x.t);
  const out = [];
  let secs = 0;
  for (const t of list) { if (secs >= MAKER.mins * 60) break; out.push(t.id); secs += t.dur || 200; }
  return out;
}
const moodName = () => (MAKER.mood < 20 ? 'Very calm' : MAKER.mood < 42 ? 'Calm' : MAKER.mood < 59 ? 'In between' : MAKER.mood < 81 ? 'Lively' : 'Full speed');
function madeHTML() {
  const ids = madeIds();
  if (!ids.length) return `<p class="picks-none">${MAKER.liked ? 'You have no liked songs yet.' : 'Add some music first.'}</p>`;
  return `<div class="made"><div class="made-pile">${ids.slice(0, 5).map((id) => cover(id)).join('')}</div><p><b>${plural(ids.length, 'song')}${lengthOf(ids)}</b><span>${ids.slice(0, 3).map((id) => esc(byId(id).name)).join(', ')}${ids.length > 3 ? ' and more' : ''}</span></p></div>`;
}
const maker = () => `<section class="maker"><h2>Build a mix</h2>
    <label class="maker-mood"><span>Calm</span><input type="range" id="makerMood" min="0" max="100" value="${MAKER.mood}" aria-label="Mood, from calm to lively"><span>Lively</span></label>
    <div class="chips">${LENGTHS.map((m) => `<button class="chip ${MAKER.mins === m ? 'on' : ''}" data-act="makerLength" data-m="${m}">${m < 60 ? m + ' min' : plural(m / 60, 'hour')}</button>`).join('')}<button class="chip ${MAKER.liked ? 'on' : ''}" data-act="makerLiked">Liked only</button></div>
    <div id="made">${madeHTML()}</div>
    <div class="actions"><button class="btn gold" data-act="makerPlay">${ICONS.play}<span>Play mix</span></button><button class="btn" data-act="makerTurn">Other songs</button><button class="btn" data-act="makerSave">Save as playlist</button></div></section>`;
function paintMaker() {
  save('jbMaker', MAKER);
  if (!$('#made')) return;
  $('#made').innerHTML = madeHTML();
  $$('[data-act=makerLength]').forEach((b) => b.classList.toggle('on', +b.dataset.m === MAKER.mins));
  $('[data-act=makerLiked]').classList.toggle('on', MAKER.liked);
}
document.addEventListener('input', (e) => { if (e.target.id === 'makerMood') { MAKER.mood = +e.target.value; paintMaker(); } });

/* ---------- the moving art opens when you click it ---------- */
document.addEventListener('click', (e) => {
  const img = e.target.closest('.strips img');
  if (!img) return;
  boxList = shuffled(pictures());
  boxAt = Math.max(0, boxList.findIndex((p) => img.getAttribute('src') === p.url));
  $('#box').classList.add('on');
  paintBox();
});

Object.assign(ACTIONS, {
  /* a song that is already on: pause or go on, instead of starting over */
  playOr: (d) => (d.id === JB.current ? toggle() : play(d.id, d.ctx)),
  pickTab: (d) => { JB.pick = d.key; save('jbPick', d.key); paintPicks(); },
  playPick: (d) => (songsOf(JB.pick).length ? playKey(JB.pick, d.mixed === '1') : toast(PICK_EMPTY[JB.pick])),
  surprise: () => {
    const rest = JB.tracks.filter((t) => t.id !== JB.current);
    if (!rest.length) return toast('Add some songs first');
    JB.shuffle = true; saveSettings();
    play(rest[Math.floor(Math.random() * rest.length)].id, 'all');
    toast(byId(JB.current).name);
  },
  nextMode: () => { const l = Object.keys(MODES); ACTIONS.soundMode({ name: l[(l.indexOf(SOUND.mode) + 1) % l.length] }); },
  nextFade: () => { const l = [0, 3, 6, 10]; SOUND.fade = l[(l.findIndex((x) => x >= SOUND.fade) + 1) % l.length]; saveSound(); refreshSound(); },
  roomTile: () => {
    room.on = !room.on;
    if (room.on && !SOUNDS.some(([k]) => JB.mix[k] > 0)) { JB.mix = { ...MOODS[0].mix }; save('jbMix', JB.mix); }
    applyMix(); paintBoard();
  },
  artWall: () => {
    if (!JB.current) return toast('Play a song first');
    STAGE.scene = 'wall'; STAGE.panel = ''; save('jbStage', STAGE); openFull();
  },
  toRecords: () => { location.hash = 'records'; },
  makerLength: (d) => { MAKER.mins = +d.m; paintMaker(); },
  makerLiked: () => { MAKER.liked = !MAKER.liked; paintMaker(); },
  makerTurn: () => { MAKER.turn++; paintMaker(); },
  makerPlay: () => playKey('made', false),
  makerSave: () => {
    const songs = madeIds();
    if (!songs.length) return toast('There is nothing to save yet');
    const p = { id: String(Date.now()), name: `${moodName()} mix`, songs };
    JB.playlists.push(p); save('jbPlaylists', JB.playlists);
    toast(`Saved as “${p.name}”`);
    paintSide(); renderPlayback();
  },
});
