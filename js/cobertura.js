/* Do Yourself v2 — Cobertura e páginas de cidade (05/12): escolha de Estado e Cidade.
   As cidades vêm do JSON dentro do seletor ([data-cb-dados]: {UF: [[nome, página], ...]}).
   Páginas de cidade: abas Casa/Empresa das ofertas ([data-cb-tab]) e busca de bairro ([data-cb-bai]). */
(() => {
  const zapBase = 'https://wa.me/' + ((window.DY && DY.config && DY.config.whatsapp) || '5541995022321');
  document.querySelectorAll('[data-cb-sel]').forEach((sel) => {
    const lista = JSON.parse(sel.querySelector('[data-cb-dados]').textContent);
    const su = sel.querySelector('[data-sel-uf]'), sc = sel.querySelector('[data-sel-cid]'), res = sel.querySelector('.cb-sel__res'), cep = sel.querySelector('.cb-sel__cep');
    const nome = sel.querySelector('[data-sel-nome]'), nome2 = sel.querySelector('[data-sel-nome2]'), sub = sel.querySelector('[data-sel-sub]');
    const mais = sel.querySelector('[data-sel-mais]'), zap = sel.querySelector('[data-sel-zap]');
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
      nome.textContent = `${c[0]} – ${su.value}`; nome2.textContent = c[0];
      // com página: "Ver ofertas em X" + CEP; sem página: CEP + WhatsApp
      const pag = c[1];
      mais.hidden = !pag; zap.hidden = !!pag;
      const cepBt = sel.querySelector('[data-sel-cep]'); cepBt.classList.toggle('bt--marca', !pag); cepBt.classList.toggle('bt--linha', !!pag); // sem página, o CEP é o botão principal
      if (pag) mais.href = pag === location.pathname ? '#ofertas' : pag + '#ofertas';
      sub.textContent = pag ? `Veja os planos e os preços de ${c[0]}, ou confira o seu endereço pelo CEP.` : 'Confira o seu endereço pelo CEP. Leva menos de um minuto.';
      zap.dataset.zap = `Olá! Quero a internet fibra da Do Yourself em ${c[0]} – ${su.value}.`;
      zap.href = zapBase + '?text=' + encodeURIComponent(zap.dataset.zap);
      mostra(true);
    });
    if (su.value) encher(); // página de cidade: o estado já vem escolhido
  });
  if (location.hash.startsWith('#uf-')) { const d = document.querySelector(location.hash); if (d) d.open = true; }

  // ofertas: abas Para a sua casa / Para a sua empresa
  const tabs = [...document.querySelectorAll('[data-cb-tab]')];
  const abre = (t, foco) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
    if (foco) t.focus();
    dispatchEvent(new Event('resize')); // o trilho mede os cards de novo
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => abre(t));
    t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); abre(tabs[(i + d + tabs.length) % tabs.length], true); } });
  });

  // bairros: busca (abre a lista completa enquanto procura)
  document.querySelectorAll('[data-cb-bai]').forEach((box) => {
    const inp = box.querySelector('[data-bai-busca]'); if (!inp) return;
    const todos = box.querySelector('[data-bai-todos]'), nada = box.querySelector('[data-bai-nada]'), lis = [...box.querySelectorAll('li')];
    const k = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    lis.forEach((li) => (li._k = k(li.textContent)));
    let aberto = false;
    inp.addEventListener('input', () => {
      const q = k(inp.value.trim()); let n = 0;
      lis.forEach((li) => { const ok = !q || li._k.includes(q); li.hidden = !ok; if (ok) n++; });
      box.classList.toggle('is-busca', !!q);
      if (todos) { if (q && !todos.open) { todos.open = true; aberto = true; } else if (!q && aberto) { todos.open = false; aberto = false; } }
      nada.hidden = !q || n > 0;
    });
  });
})();
