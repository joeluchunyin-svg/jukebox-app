/* Every part of the app has its own character: in the menu, in the page banner and on the phone
   tabs. Without the art pack a painted scene takes the place of the character. */
const HOSTS = {
  /* page: [character, how far down the face sits in the portrait (0-100), menu zoom, menu shift in %] */
  home: ['beatrice', 38], library: ['featherine', 15, 1.7, 8], cast: ['family', 21], episodes: ['battler', 40],
  gallery: ['lambdadelta', 32], words: ['ange', 31], tea: ['bernkastel', 26], records: ['sayo', 34],
  explore: ['lambdadelta', 32], search: ['ange', 31],
};
const SCENE_OF = { home: 3, library: 4, cast: 5, episodes: 3, gallery: 1, words: 2, tea: 6, records: 7, explore: 7, search: 4 };
function hostOf(view) {
  const [who, face, zoom = 1, shift = 0] = HOSTS[view] || [];
  if (!who) return null;
  const own = portraitOf(who), c = castById(who);
  /* a portrait you chose yourself: assume the face is near the top */
  return { who, name: c.name, hue: c.hue, url: own || `art/scene-${SCENE_OF[view]}.jpg`, face: own ? (ART.mine[who] ? 25 : face) : 50, real: !!own, zoom: own && !ART.mine[who] ? zoom : 1, shift: own && !ART.mine[who] ? shift : 0 };
}
function navLinks(list, tabs) {
  const here = PARENT[JB.view] || JB.view;
  return list.map(([v, label, icon]) => {
    const h = hostOf(v);
    return `<a class="nav ${here === v ? 'on' : ''} ${h?.real ? 'cast-in' : ''}" href="#${v}" style="--h:${h?.hue ?? 42}">${h && (h.real || !tabs) ? `<span class="nav-art" aria-hidden="true"><img src="${h.url}" alt="" style="--face:${h.face / 100};--zoom:${h.zoom};--shift:${h.shift}%"></span>` : ''}${ICONS[icon]}<span class="nav-name">${label}</span></a>`;
  }).join('');
}
/* the character of this page, stepping into its banner */
function hostCut() {
  const h = hostOf(PARENT[JB.view] || JB.view);
  return h?.real ? `<a class="host-cut ${JB.fresh ? 'enter' : ''}" href="#who-${h.who}" title="${esc(h.name)}" style="--h:${h.hue}"><img src="${h.url}" alt="${esc(h.name)}" style="object-position:50% ${Math.max(0, Math.min(100, (h.face - 28) * 2.2))}%"></a>` : '';
}

/* the website is public, so it comes without the manga pages: loading them is one click */
const artMissing = () => JB.artReady && !ART.images.length;
const artLoader = () => (artMissing() ? `<section class="art-loader"><div class="art-stack" aria-hidden="true">${[7, 1, 3].map((n) => `<i style="background-image:url(art/scene-${n}.jpg)"></i>`).join('')}</div>
    <div><h2>Your manga pictures are not loaded here yet</h2><p>Anyone can open this website, so your pictures stay on your own devices. On your computer the Jukebox icon opens the full version. Here, choose <b>golden-board-art.zip</b> once and the characters show up in the menu, the banners and the covers.</p>
    <div class="actions"><button class="btn gold" data-act="pictures">${ICONS.gallery}<span>Load my pictures</span></button><span class="hidden-bit">or drop the file anywhere on this page</span></div></div></section>` : '');
