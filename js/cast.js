// Before the page is drawn: who plays in its first two pictures (src/lib/casting.ts)? Their players are all in the page,
// the number on <html> shows one of them. 0 to 4: a honey badger in the first picture, a neighbor in the second one;
// 5 to 9: the other way round. They take turns, so that every page opens differently from the last one.
(() => {
  let last = -1;
  try { last = +(localStorage.getItem('cast') ?? -1); } catch {}
  const first = last < 0 ? Math.random() < 0.5 : last > 4;
  let n = Math.floor(Math.random() * 5) + (first ? 0 : 5);
  try { const before = +(localStorage.getItem('cast-before') ?? -1); if (n === before) n = (n % 5 + 1) % 5 + (first ? 0 : 5); localStorage.setItem('cast-before', last); localStorage.setItem('cast', n); } catch {}
  document.documentElement.dataset.cast = n;
})();
