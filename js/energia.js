/* Do Yourself v2 — páginas de energia
   1. Valores do passo a passo (a régua fica em js/home.js)
   2. Caminho da energia, itens da fatura, áreas do prédio e tipos de comércio
   3. Faixas de desconto, lidas de DY.energia
   4. Soma das unidades (empresas) e perguntas do síndico */
(function () {
  if (!window.DY) return;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const brl = (c) => DY.brl(c), E = DY.energia;
  const poe = (raiz, v) => $$('[data-en]', raiz).forEach((x) => { const t = v[x.dataset.en]; if (t !== undefined) x.textContent = brl(t); });
  const grupo = (bts, aoEscolher) => {
    const marca = (b, foco) => { bts.forEach((x) => { const on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; }); if (foco) b.focus(); aoEscolher(b); };
    bts.forEach((b, i) => {
      b.addEventListener('click', () => marca(b));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); marca(bts[(i + d + bts.length) % bts.length], true); } });
    });
  };

  /* 1. régua: o código fica em js/home.js desde 03/12 (o simulador é uma peça só, também na home) */
  $$('[data-en-jo]').forEach((x) => { const s = E.simular(800); x.textContent = brl({ de: s.conta, para: s.comDesconto, mes: s.economiaMes, cb: s.cashback }[x.dataset.enJo]); });

  /* 2. escolhas */
  /* hidrelétrica ou assinatura: exemplo de conta */
  $$('[data-hs-v]').forEach((x) => { const s = E.simular(1000); x.textContent = brl(x.dataset.hsV === 'de' ? s.conta : s.comDesconto); });
  $$('[data-en-fat], [data-en-pr]').forEach((c) => {
    const k = 'enFat' in c.dataset ? 'enFat' : 'enPr';
    const acende = (v) => { c.dataset[k] = v; $$('[data-x]', c).forEach((x) => x.classList.toggle('is-on', x.dataset.x === v)); };
    const bts = $$('[data-en-f]', c); grupo(bts, (b) => acende(b.dataset.enF)); acende(c.dataset[k]);
    c.addEventListener('click', (e) => { const x = e.target.closest('[data-x]'), b = x && bts.find((y) => y.dataset.enF === x.dataset.x); if (b) b.click(); });
    c.addEventListener('iso:ok', () => acende(c.dataset[k])); // cena carregada (js/cenas.js)
  });
  $$('[data-en-abas]').forEach((c) => grupo($$('[data-en-aba]', c), (b) => $$('[data-en-painel]', c).forEach((p) => (p.hidden = p.dataset.enPainel !== b.dataset.enAba))));

  /* 3. desconto por estado (desde 10/12/2026; antes era por faixa de valor da conta). O estado do cliente fica destacado. */
  $$('[data-en-faixas]').forEach((ol) => {
    ol.classList.add('en-fx--uf');
    const pinta = () => {
      const lista = Object.entries(E.porUF).sort((a, b) => b[1] - a[1] || DY.UFS[a[0]].localeCompare(DY.UFS[b[0]], 'pt-BR'));
      ol.innerHTML = lista.map(([u, p]) => `<li${u === DY.uf ? ' class="is-voce" aria-current="true"' : ''}><span>${DY.UFS[u]}${u === DY.uf ? ' <em>seu estado</em>' : ''}</span><b>${E.pctTxt(p)}%</b></li>`).join('')
        + `<li class="en-fx__outros${E.temUF(DY.uf) ? '' : ' is-voce'}"><span>${E.temUF(DY.uf) ? 'Outros estados' : DY.UFS[DY.uf] + ' <em>seu estado</em>'}</span><b>${E.temUF(DY.uf) ? '' : E.pctTxt(E.padrao) + '%*'}</b><small>${E.temUF(DY.uf) ? 'Para os outros estados, consulte pelo WhatsApp.' : '* Estimativa. A gente confirma pelo WhatsApp.'}</small></li>`;
    };
    pinta(); document.addEventListener('dy:planos', pinta);
  });

  /* 4. unidades */
  $$('[data-en-un]').forEach((el) => {
    const ul = $('[data-en-ul]', el), zap = $('[data-en-zap]', el), add = $('[data-en-add]', el), MAX = 20, cena = $('[data-en-unc]'); let id = 0;
    zap.target = '_blank'; zap.rel = 'noopener';
    const pinta = () => {
      const t = { de: 0, para: 0, mes: 0, cb: 0 }, li = $$('li', ul); let n = 0;
      li.forEach((l, i) => {
        $('label', l).textContent = `Unidade ${i + 1}`; $('[data-x-un]', l).hidden = li.length < 2; $('[data-x-un]', l).setAttribute('aria-label', `Tirar a unidade ${i + 1}`);
        const v = DY.lerReais($('input', l).value), s = E.simular(v), ok = s.elegivel; n += !!v;
        $('small', l).textContent = ok ? `Desconto estimado de ${s.pctTxt}%` : v ? `Vale para contas a partir de R$ ${E.minimo}` : 'Digite o valor da conta';
        if (v) { const c = Math.round(v * 100); t.de += c; t.para += ok ? s.comDesconto : c; if (ok) { t.mes += s.economiaMes; t.cb += s.cashback; } }
      });
      t.ano = t.mes * 12; poe(el, t); add.hidden = li.length >= MAX;
      if (cena) $$('[data-x-u]', cena).forEach((m) => { const l = li[m.dataset.xU]; m.classList.toggle('is-on', !!l && !!DY.lerReais($('input', l).value)); });
      zap.href = DY.linkWhatsApp(t.de ? `Olá! Minha empresa tem ${n} ${n === 1 ? 'unidade' : 'unidades'} e paga ${brl(t.de)} de luz por mês. Quero uma proposta.` : 'Olá! Quero uma proposta de energia para a minha empresa.');
    };
    const nova = (v, foco) => {
      const l = document.createElement('li'), k = 'en-u' + ++id;
      l.innerHTML = `<label for="${k}"></label><span class="en-un__c"><span aria-hidden="true">R$</span><input id="${k}" type="text" inputmode="decimal" autocomplete="off" placeholder="0" aria-describedby="${k}d"></span><small id="${k}d"></small><button type="button" data-x-un>×</button>`;
      const i = $('input', l); if (v) i.value = DY.formatarReais(v);
      i.addEventListener('input', () => { const resto = i.value.length - i.selectionStart; i.value = DY.formatarReais(i.value); const p = Math.max(0, i.value.length - resto); i.setSelectionRange(p, p); pinta(); });
      $('button', l).addEventListener('click', () => { l.remove(); pinta(); add.focus(); });
      ul.append(l); pinta(); if (foco) i.focus();
    };
    nova('8000'); nova('3500');
    add.addEventListener('click', () => nova('', true));
    if (cena) { // cena de matriz, filial e galpão: o número acende quando a unidade tem conta
      cena.addEventListener('iso:ok', pinta);
      cena.addEventListener('click', (e) => { const m = e.target.closest('[data-x-u]'); if (!m) return; const l = $$('li', ul)[m.dataset.xU]; if (l) $('input', l).focus(); else nova('', true); });
    }
  });
  $$('[data-en-qa]').forEach((el) => {
    const bts = $$('button', el), largo = matchMedia('(min-width: 761px)');
    const abre = (b) => bts.forEach((x) => { const on = x === b; x.setAttribute('aria-expanded', on); $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    // no celular, tocar de novo fecha; no computador, sempre há uma resposta aberta
    bts.forEach((b) => b.addEventListener('click', () => abre(!largo.matches && b.getAttribute('aria-expanded') === 'true' ? null : b)));
    largo.addEventListener('change', () => largo.matches && !bts.some((b) => b.getAttribute('aria-expanded') === 'true') && abre(bts[0]));
  });
})();
