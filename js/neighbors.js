// Blink World: Anybee and the neighbors appear and disappear. Every time a page opens, chance decides again who is where.
//   1. somebody small in a drawing (class "maybe"): the surfer far out, the cat on the roof
//   2. somebody on the edge between two sections, or nobody; sometimes Anybee says something about them
//   3. another drawing further down on the page
//   4. somebody crosses the window. Only Anybee stops and talks. Not for people who switched off motion.
// Drawings: src/art/neighbor-scenes.ts, words: src/data/anybee.json. Without JavaScript the page shows the drawings it has.
// To try it: ?neighbors at the end of the address (everybody comes out), ?neighbors=cat (who crosses), ?anybee.
(() => {
  const asked = new URLSearchParams(location.search), all = asked.has('neighbors') || asked.has('anybee');
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const chance = (p) => Math.random() < p;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const lang = location.pathname.match(/^\/(pt-br|es|fr|de|tr|sheng)(\/|$)/)?.[1] ?? 'en';
  let news; // the drawings are loaded once, and only when somebody comes
  const load = () => (news ??= fetch('/neighbors.json').then((r) => (r.ok ? r.json() : Promise.reject(r.status))));
  const below = (el) => el.getBoundingClientRect().top > innerHeight; // nothing changes before people's eyes

  // ---- 1. Small ones in the drawings
  $$('.maybe').forEach((g) => { if (all || chance(0.45)) g.classList.add('is-here'); });

  // ---- 2. On the edges
  // Who was here a moment ago has something else to do now.
  const seen = (store.get('neighbors') ?? '').split(',');
  const met = (name) => { seen.push(name); store.set('neighbors', seen.slice(-5).join(',')); };
  const deck = (names) => { const fresh = names.filter((n) => !seen.includes(n)); return mix(fresh.length ? fresh : names); };
  const bubble = (words) => { const p = document.createElement('p'), b = document.createElement('b'); p.className = 'ab-says'; b.className = 'ab-name'; b.textContent = 'Anybee'; p.append(b, ` ${words}`); return p; };
  function stand(edge, d) {
    const names = Object.keys(d.cast).filter((n) => !d.rare.includes(n) || chance(0.25));
    const talk = chance(0.3), name = talk ? deck(Object.keys(d.pairs))[0] : deck(names)[0];
    const box = document.createElement('div');
    box.className = `ab ab-edge ab-${edge.side}`;
    box.innerHTML = `<svg class="ab-she" viewBox="0 0 260 200" width="260" height="200" aria-hidden="true"><g class="ab-up">${talk ? (edge.side === 'left' ? `<g transform="matrix(-1 0 0 1 260 0)">${d.pairs[name]}</g>` : d.pairs[name]) : d.cast[name]}</g></svg>`; // Anybee stands next to her words
    if (talk) box.append(bubble(d.with[lang][name]));
    edge.band.prepend(box);
    met(name);
  }
  // An edge is free if both sections are ordinary ones. The words of the section above say on which side there is room.
  const edges = $$('main > .feature.band').filter((band) => band.previousElementSibling?.matches('.feature.band')).map((band) => {
    const above = band.previousElementSibling, whole = above.matches('.whole-answer');
    return { band, own: band.querySelector(':scope > .ab-edge'), side: whole ? (above.querySelector('.pic-left') ? 'right' : 'left') : above.matches('.flip') ? 'left' : 'right' };
  });
  if (edges.length) {
    let room = all ? 99 : edges.length < 3 ? (chance(0.7) ? 1 : 0) : edges.length < 7 ? 1 + chance(0.4) : 2 + chance(0.5);
    const taken = new Set();
    const free = (i) => all || (!taken.has(i - 1) && !taken.has(i + 1));
    // Anybee's own place on the page: often she is there, often she is not
    edges.forEach((e, i) => { if (!e.own) return; if (!below(e.band) || chance(0.38)) { taken.add(i); room--; } else e.own.remove(); });
    const places = mix(edges.map((e, i) => i)).filter((i) => !taken.has(i) && below(edges[i].band)).filter((i) => room > 0 && free(i) && taken.add(i) && room--);
    if (places.length) load().then((d) => places.forEach((i) => stand(edges[i], d))).catch(() => {});
  }

  // ---- On the edges of the blog lists
  const guests = () => $$('.posts-list > .guest:not([data-met])').forEach((g) => {
    g.dataset.met = '1';
    if (!all && !chance(0.5)) return;
    load().then((d) => { const name = deck(Object.keys(d.cast).filter((n) => !d.rare.includes(n) || chance(0.25)))[0]; g.setAttribute('viewBox', '-70 -42 400 240'); g.innerHTML = d.cast[name]; met(name); }).catch(() => {});
  });
  guests();
  document.addEventListener('blink:more', guests);

  // ---- 3. Another drawing, further down
  const INSTEAD = { read: ['mentor'], family: ['soup', 'mentor'], friends: ['mentor', 'soup'], crowd: ['showman'], shout: ['showman'], party: ['showman'], counter: ['pupusas'], stall: ['pupusas'], guard: ['samurai'], surf: ['wave'], beach: ['wave'], honey: ['soup'], wonder: ['mentor', 'samurai'], hands: ['soup'], pupusas: ['soup', 'showman'], soup: ['pupusas', 'mentor'], mentor: ['soup', 'showman'], showman: ['mentor', 'pupusas'] };
  const swaps = mix($$('.feature-pic .scene, .tile-pic .scene').filter((s) => below(s) && !s.closest('.feature-pic, .tile-pic').querySelector('.ab'))).map((s) => [s, INSTEAD[s.getAttribute('class').match(/scene-([\w-]+)/)?.[1]]]).filter(([, to]) => to).slice(0, 2).filter(() => all || chance(0.5));
  if (swaps.length) fetch('/neighbors-at-work.json').then((r) => r.json()).then((d) => swaps.forEach(([s, to]) => { const name = pick(to); if (d[name]) { s.innerHTML = d[name]; $$('.maybe', s).forEach((g) => { if (chance(0.45)) g.classList.add('is-here'); }); } })).catch(() => {});

  // ---- 4. Across the window
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  if (!all && (Date.now() - (store.get('crossed') || 0) < 150e3 || !chance(0.5))) return;
  const busy = () => document.hidden || document.querySelector('dialog[open], .is-menu-open, .drop.is-open, .ab-walk') || document.activeElement?.matches('input, textarea') || $$('.cookies').some((b) => getComputedStyle(b).display !== 'none');
  const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
  const go = (box, from, to, ms, easing = 'linear') => box.animate([{ translate: from }, { translate: to }], { duration: ms, easing, fill: 'forwards' }).finished;

  async function silent(d, name) {
    const [drawing, w] = d.crossings[name], box = document.createElement('div');
    box.className = 'ab-walk ab-silent';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<svg class="ab-she" viewBox="0 0 ${w} 200">${drawing}</svg>`;
    box.firstChild.style.setProperty('width', `calc(var(--she) * ${w / 260})`);
    document.body.append(box);
    const own = box.getBoundingClientRect().width;
    await go(box, `${-own - 30}px 0`, `${innerWidth + 30}px 0`, (innerWidth + own + 60) / (name === 'chase' ? 0.23 : name === 'surfer' ? 0.17 : 0.13));
    box.remove();
  }
  async function anybee(d) {
    const way = pick(Object.keys(d.walks)), up = !/bag|broom/.test(way), last = store.get('anybee-line'), line = pick(d.lines[lang].filter((x) => x !== last));
    store.set('anybee-line', line);
    const box = document.createElement('aside'), says = document.createElement('a'), off = document.createElement('button');
    box.className = 'ab ab-edge ab-left ab-walk';
    box.setAttribute('aria-label', 'Anybee');
    box.innerHTML = `<svg class="ab-she" viewBox="0 0 260 200" aria-hidden="true">${d.walks[way]}</svg>`;
    says.className = 'ab-says';
    says.href = $$('.foot a').find((a) => /\/faq$/.test(a.pathname))?.href ?? `${lang === 'en' ? '' : `/${lang}`}/faq`;
    says.append(...bubble(line).childNodes);
    off.type = 'button'; off.className = 'ab-off'; off.textContent = '×'; off.setAttribute('aria-label', '× Anybee');
    box.append(says, off);
    document.body.append(box);
    const she = box.firstChild.getBoundingClientRect().width, stop = Math.max(8, (innerWidth - box.getBoundingClientRect().width - 16) * (0.25 + Math.random() * 0.5)), speed = 0.14;
    let going = false;
    const leave = async () => {
      if (going) return;
      going = true;
      box.classList.remove('is-talking');
      await (up ? go(box, `${stop}px 0`, `${stop}px 110%`, 420) : go(box, `${stop}px 0`, `${innerWidth + 40}px 0`, (innerWidth + 40 - stop) / speed));
      box.remove();
    };
    off.addEventListener('click', leave);
    box.firstChild.addEventListener('click', leave);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(); });
    await (up ? go(box, `${stop}px 110%`, `${stop}px 0`, 560, 'cubic-bezier(0.3, 1.3, 0.5, 1)') : go(box, `${-she - 40}px 0`, `${stop}px 0`, (stop + she + 40) / speed));
    box.classList.add('is-talking');
    await wait(9000);
    while (box.matches(':hover, :focus-within')) await wait(1500);
    leave();
  }
  async function come() {
    if (busy()) { setTimeout(come, 12e3); return; }
    const d = await load().catch(() => null);
    if (!d) return;
    store.set('crossed', Date.now());
    const want = asked.get('neighbors'), name = d.crossings[want] ? want : deck(Object.keys(d.crossings).filter((n) => n !== 'surfer' || chance(0.4)))[0];
    if (asked.has('anybee') || (!d.crossings[want] && chance(0.35))) return anybee(d);
    met(name);
    return silent(d, name);
  }
  setTimeout(come, all ? 1200 : 18e3 + Math.random() * 45e3);
})();
