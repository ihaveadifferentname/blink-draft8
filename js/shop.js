// The bag of the shop. It stays in the browser of the visitor (localStorage) and is sent nowhere.
// There is no payment yet: the last button says so. When the shop opens, a Lightning invoice belongs there.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const bag = $('.bag'), open = $('.bag-open'), KEY = 'blink-shop-bag';
  if (!bag?.showModal) return;
  document.documentElement.classList.add('js-shop');
  const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x.filter((i) => thing(i.id) && i.n > 0) : []; } catch { return []; } };
  const thing = (id) => $$('.thing').find((t) => t.dataset.id === id);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} };
  let items = read();
  const same = (a, b) => a.id === b.id && a.color === b.color && a.size === b.size;

  function draw() {
    const count = items.reduce((n, i) => n + i.n, 0), sum = items.reduce((n, i) => n + i.n * thing(i.id).dataset.price, 0);
    open.hidden = !count;
    open.classList.toggle('is-full', count > 0);
    const old = $('b', open), badge = old.cloneNode();
    badge.textContent = count;
    old.replaceWith(badge);
    $('.bag-empty').hidden = count > 0;
    $('.bag-end').hidden = !count;
    $('.bag-last').hidden = true;
    $('.bag-total b').textContent = `$${sum}`;
    $('.bag-list').replaceChildren(...items.map((i) => {
      const row = $('template', bag).content.firstElementChild.cloneNode(true), t = thing(i.id), pic = $('.thing-pic, .turntable', t)?.cloneNode(true) ?? $('.peel-wall .cut')?.cloneNode(true);
      const [less, more] = $$('button', row), change = (n) => { i.n += n; items = items.filter((x) => x.n > 0); save(); draw(); };
      if (pic) { pic.removeAttribute('tabindex'); pic.removeAttribute('style'); $('.bag-pic', row).append(pic); }
      if (i.color) $('.bag-pic', row).classList.add(`cloth-${i.color}`);
      $('strong', row).textContent = t.dataset.name;
      $('.bag-words > span', row).textContent = [t.dataset.group, $(`[name="color"][value="${i.color}"]`, t)?.dataset.words, i.size].filter(Boolean).join(', ');
      $('.bag-count b', row).textContent = i.n;
      $('.bag-price', row).textContent = `$${i.n * t.dataset.price}`;
      less.addEventListener('click', () => change(-1));
      more.addEventListener('click', () => change(1));
      return row;
    }));
  }

  $$('.thing').forEach((t) => {
    t.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = new FormData(t), one = { id: t.dataset.id, color: form.get('color') ?? undefined, size: form.get('size') ?? undefined, n: 1 }, there = items.find((i) => same(i, one));
      if (there) there.n++; else items.push(one);
      save();
      draw();
      const b = $('.into', t), words = (b.dataset.words ??= b.textContent);
      b.textContent = b.dataset.added;
      b.classList.add('is-in');
      clearTimeout(b.wait);
      b.wait = setTimeout(() => { b.textContent = words; b.classList.remove('is-in'); }, 1300);
    });
  });
  open.addEventListener('click', () => { draw(); bag.showModal(); });
  $('.bag-close').addEventListener('click', () => bag.close());
  bag.addEventListener('click', (e) => { if (e.target === bag) bag.close(); });
  $('.bag-pay').addEventListener('click', () => { const last = $('.bag-last'); last.hidden = false; last.scrollIntoView({ block: 'end' }); });
  draw();
})();
