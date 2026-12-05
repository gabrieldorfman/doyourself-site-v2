/* Do Yourself v2 — página Cobertura (05/12): busca de cidade na lista da fibra e atalhos por estado. */
(() => {
  const caixa = document.querySelector('[data-cb-busca]'); if (!caixa) return;
  const inp = caixa.querySelector('input'), nada = document.querySelector('.cb-nada'), ests = [...document.querySelectorAll('.cb-est')];
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const nomes = new Map(); ests.forEach((d) => d.querySelectorAll('li').forEach((li) => nomes.set(li, norm(li.firstChild.textContent))));
  const antes = ests.map((d) => d.open);
  let t;
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(filtrar, 80); });
  function filtrar() {
    const q = norm(inp.value); let total = 0;
    ests.forEach((d, i) => {
      let n = 0;
      d.querySelectorAll('li').forEach((li) => { const ok = !q || nomes.get(li).includes(q); li.hidden = !ok; if (ok) n++; });
      d.hidden = !!q && !n; d.open = q ? n > 0 : antes[i]; total += n;
    });
    nada.hidden = !q || total > 0;
  }
  // chip do estado: abre a lista daquele estado
  document.querySelectorAll('.cb-ufs a').forEach((a) => a.addEventListener('click', () => { const d = document.querySelector(a.getAttribute('href')); if (d) d.open = true; }));
  if (location.hash.startsWith('#uf-')) { const d = document.querySelector(location.hash); if (d) d.open = true; }
})();
