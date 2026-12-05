/* Do Yourself v2 — página Cobertura (05/12): escolha de Estado e Cidade (lida da lista da própria página) e abertura do estado pelo #uf-. */
(() => {
  const sel = document.querySelector('[data-cb-sel]');
  if (sel) {
    const su = sel.querySelector('[data-sel-uf]'), sc = sel.querySelector('[data-sel-cid]'), res = sel.querySelector('.cb-sel__res');
    const nome = sel.querySelector('[data-sel-nome]'), mais = sel.querySelector('[data-sel-mais]'), zap = sel.querySelector('[data-sel-zap]');
    const zapBase = zap.getAttribute('href').split('?')[0];
    const lista = {};
    document.querySelectorAll('.cb-est').forEach((d) => {
      lista[d.dataset.uf] = [...d.querySelectorAll('li')].map((li) => { const a = li.querySelector('a'); return { n: (a || li.querySelector('span')).textContent, h: a ? a.getAttribute('href') : '' }; });
    });
    const marcar = (el, v) => el.closest('.cb-f').classList.toggle('is-ok', !!v);
    su.addEventListener('change', () => {
      const l = lista[su.value] || [];
      sc.innerHTML = '<option value="">' + (l.length ? 'Escolha a cidade' : 'Escolha o estado antes') + '</option>' + l.map((c, i) => `<option value="${i}">${c.n}</option>`).join('');
      sc.disabled = !l.length; res.hidden = true; marcar(su, su.value); marcar(sc, '');
      if (l.length) sc.focus();
    });
    sc.addEventListener('change', () => {
      marcar(sc, sc.value);
      const c = (lista[su.value] || [])[sc.value];
      if (!c) { res.hidden = true; return; }
      nome.textContent = c.n;
      const txt = `Olá! Quero a internet fibra da Do Yourself em ${c.n} (${su.value}).`;
      zap.href = zapBase + '?text=' + encodeURIComponent(txt);
      // cidade com página própria: "Saiba mais"; sem página: só o WhatsApp
      mais.hidden = !c.h; if (c.h) mais.href = c.h;
      zap.classList.toggle('bt--linha', !!c.h); zap.classList.toggle('bt--marca', !c.h);
      res.hidden = false;
    });
  }
  if (location.hash.startsWith('#uf-')) { const d = document.querySelector(location.hash); if (d) d.open = true; }
})();
