/* Do Yourself v2 — Cobertura e páginas de cidade (05/12): escolha de Estado e Cidade.
   As cidades vêm do JSON dentro do seletor ([data-cb-dados]: {UF: [[nome, página], ...]}). */
(() => {
  document.querySelectorAll('[data-cb-sel]').forEach((sel) => {
    const lista = JSON.parse(sel.querySelector('[data-cb-dados]').textContent);
    const su = sel.querySelector('[data-sel-uf]'), sc = sel.querySelector('[data-sel-cid]'), res = sel.querySelector('.cb-sel__res'), cep = sel.querySelector('.cb-sel__cep');
    const nome = sel.querySelector('[data-sel-nome]'), nome2 = sel.querySelector('[data-sel-nome2]'), mais = sel.querySelector('[data-sel-mais]'), zap = sel.querySelector('[data-sel-zap]');
    const zapBase = 'https://wa.me/' + ((window.DY && DY.config && DY.config.whatsapp) || '5541995022321');
    const marcar = (el, v) => el.closest('.cb-f').classList.toggle('is-ok', !!v);
    const mostra = (v) => { res.hidden = !v; if (cep) cep.hidden = v; };
    const encher = () => {
      const l = lista[su.value] || [];
      sc.innerHTML = '<option value="">' + (l.length ? 'Escolha a cidade' : 'Escolha o estado antes') + '</option>' + l.map((c, i) => `<option value="${i}">${c[0]}</option>`).join('');
      sc.disabled = !l.length; mostra(false); marcar(su, su.value); marcar(sc, '');
    };
    su.addEventListener('change', () => { encher(); if (su.value) sc.focus(); });
    sc.addEventListener('change', () => {
      marcar(sc, sc.value);
      const c = (lista[su.value] || [])[sc.value];
      if (!c) { mostra(false); return; }
      nome.textContent = nome2.textContent = c[0];
      zap.href = zapBase + '?text=' + encodeURIComponent(`Olá! Quero a internet fibra da Do Yourself em ${c[0]} (${su.value}).`);
      mais.hidden = !c[1] || c[1] === location.pathname; if (!mais.hidden) mais.href = c[1];
      mostra(true);
    });
    if (su.value) encher(); // página de cidade: o estado já vem escolhido
  });
  if (location.hash.startsWith('#uf-')) { const d = document.querySelector(location.hash); if (d) d.open = true; }
})();
