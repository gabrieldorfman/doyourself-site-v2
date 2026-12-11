/* Do Yourself v2 — página inicial: menu, campo de CEP, simulador de energia, cards de planos, combo e animações (GSAP) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temGsap = !!window.gsap && !reduz;
  const c = (v) => Math.round(v * 100);
  const brl = (v) => DY.brl(c(v));
  const partes = (v) => { const [i, d] = v.toFixed(2).split('.'); return { i: i.replace(/\B(?=(\d{3})+(?!\d))/g, '.'), d }; };
  const cb = (v, pct) => DY.cashbackCentavos(c(v), pct);

  /* ---------- WhatsApp com mensagem pronta ---------- */
  $$('[data-zap]').forEach((a) => { a.href = DY.linkWhatsApp(a.dataset.zap); a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- Menu do celular: "Menu" e "Fechar" escritos ---------- */
  const nav = $('.nav'), tg = $('.nav__toggle');
  const bars = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const cross = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  /* 02/12: compara só o texto. Comparar o innerHTML nunca batia (o navegador reescreve o SVG),
     e o botão era refeito sem parar, o que deixava a rolagem pesada em todas as páginas. */
  const rotulo = () => {
    if (!tg) return; const ab = nav.classList.contains('is-open'), txt = ab ? 'Fechar' : 'Menu', al = ab ? 'Fechar o menu' : 'Abrir o menu';
    const sp = tg.querySelector(':scope > span');
    if (!sp || sp.textContent !== txt || tg.children.length !== 2) tg.innerHTML = (ab ? cross : bars) + '<span>' + txt + '</span>';
    if (tg.getAttribute('aria-label') !== al) tg.setAttribute('aria-label', al);
  };
  if (nav) { new MutationObserver(rotulo).observe(nav, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(() => setTimeout(rotulo)).observe(tg, { childList: true }); rotulo(); }

  /* ---------- Rodapé: colunas abrem no celular ---------- */
  const cols = $$('.rod__col');
  const ajustaCols = () => { const pc = matchMedia('(min-width: 768px)').matches; cols.forEach((d) => { if (pc) d.open = true; }); };
  if (!matchMedia('(min-width: 768px)').matches) cols.forEach((d) => (d.open = false));
  addEventListener('resize', ajustaCols);

  /* ---------- Campo de CEP ----------
     Modo CEP: CEP + número. Modo "Não sei meu CEP": estado, cidade, rua (com sugestões) e número;
     o CEP certo sai da faixa de numeração da rua ("até 1239/1240", "de 1241/1242 a 3519/3520", "lado par"...). */
  const mascara = (v) => v.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
  const semAcento = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const viacep = async (uf, cid, rua) => {
    const r = await fetch(`https://viacep.com.br/ws/${uf}/${encodeURIComponent(cid)}/${encodeURIComponent(rua)}/json/`);
    const l = await r.json(); return Array.isArray(l) ? l : [];
  };
  // a faixa de números de um CEP, a partir do complemento
  function faixa(comp) {
    const c = semAcento(comp || '').trim();
    const par = /lado par/.test(c) ? 0 : /lado impar/.test(c) ? 1 : null;
    const nums = (t) => (t.match(/\d+/g) || []).map(Number);
    let m;
    if (/^\d+$/.test(c)) return { exato: +c };
    if ((m = c.match(/^ate ([\d/]+)/))) return { de: 0, ate: Math.max(...nums(m[1])), par };
    if ((m = c.match(/^de ([\d/]+) a ([\d/]+)/))) return { de: Math.min(...nums(m[1])), ate: Math.max(...nums(m[2])), par };
    if ((m = c.match(/^de ([\d/]+) ao fim/))) return { de: Math.min(...nums(m[1])), ate: Infinity, par };
    return c ? null : { de: 0, ate: Infinity, par: null };
  }
  // dos CEPs da rua, os que valem para o número da casa
  function cepsDoNumero(lista, num) {
    const n = parseInt(String(num).replace(/\D/g, ''), 10);
    if (Number.isNaN(n)) { const r = lista.filter((e) => { const f = faixa(e.complemento); return f && f.exato == null && f.de === 0; }); return r.length ? r : lista.filter((e) => !(faixa(e.complemento) || {}).exato); }
    const exatos = lista.filter((e) => (faixa(e.complemento) || {}).exato === n);
    if (exatos.length) return exatos;
    return lista.filter((e) => { const f = faixa(e.complemento); return f && f.exato == null && n >= f.de && n <= f.ate && (f.par == null || n % 2 === f.par); });
  }
  const tiraTipo = (q) => q.replace(/^(rua|r\.|avenida|av\.?|travessa|tv\.|alameda|al\.|rodovia|estrada)\s+/i, '').trim() || q;
  // com CEP e número na mão, o /contratar abre a tela de endereço já preenchida (04/12). O painel leva junto o plano clicado.
  const irContratar = (f, cep, num) => {
    // /ofertas (rodada 2): o formulário da página mostra as ofertas ali mesmo (js/ofertas.js), sem ir para o /contratar
    if (f.dataset.cep === 'ofertas') { f.dispatchEvent(new CustomEvent('dy:cep', { detail: { cep, numero: num } })); return; }
    const x = f._link, base = x ? x.dados : f.dataset.cep && f.dataset.cep !== 'home' ? { origem: f.dataset.cep, para: f.dataset.para } : {};
    location.href = DY.linkContratar({ ...base, cep: cep.replace(/\D/g, '').replace(/^(\d{5})/, '$1-'), numero: num }, x ? x.lugar : f.closest('footer') ? 'cep-rodape' : 'cep-topo');
  };

  // validade das ofertas de celular e WTTx (10/12), lida do config.js
  if (window.DY && DY.validadeMovel) document.querySelectorAll('[data-val-movel]').forEach((e) => { e.textContent = DY.validadeMovel; });

  /* ---------- Painel de CEP (03/12) ----------
     Todo link para o /contratar abre este painel na própria página: no celular ele sobe de baixo; no tablet e no
     computador fica do lado direito, com a página escurecida e o menu visível. Mostra o plano ou serviço escolhido,
     pede CEP e número (ou rua, em "Não sei meu CEP") e segue para o /contratar. O formulário é uma cópia do rodapé,
     então tem as mesmas regras. Link com data-direto vai direto, sem painel. */
  const painel = (() => {
    const modelo = $('footer .cep--rod'); if (!modelo) return null;
    const f = modelo.cloneNode(true);
    f.className = 'cep cep--painel'; f.removeAttribute('data-sobe');
    f.innerHTML = f.innerHTML.replace(/cidades-rod/g, 'cidades-painel').replace(/sug-rod/g, 'sug-painel');
    const bt = $('.cep__btn', f); bt.innerHTML = 'Consultar endereço' + bt.innerHTML.slice(bt.innerHTML.indexOf('<svg'));
    const el = document.createElement('div'); el.className = 'pcep'; el.hidden = true;
    el.innerHTML = `<div class="pcep__fundo" data-pcep-fecha></div>
      <section class="pcep__caixa" role="dialog" aria-modal="true" aria-labelledby="pcep-t" tabindex="-1">
        <i class="pcep__puxa" aria-hidden="true"></i>
        <button class="pcep__x" type="button" data-pcep-fecha aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="pcep__item" data-pcep-item></div>
        <h2 class="pcep__t" id="pcep-t"></h2>
        <p class="pcep__d"></p>
      </section>`;
    $('.pcep__caixa', el).append(f);
    // 11/12: "Não sei meu CEP" vira um texto pequeno logo embaixo do CEP (no modo rua, embaixo do Estado, como "Sei meu CEP")
    const col = (campo) => { const c = document.createElement('div'); c.className = 'cep__col'; campo.before(c); c.append(campo); return c; };
    f._colCep = col($('.cep__f--cep', f)); f._colUf = col($('.cep__f--rua', f)); // no modo rua, "Sei meu CEP" fica embaixo da Rua (mesma posição do CEP)
    const nao = $('.cep__nao', f); nao.classList.add('cep__mini'); f._colCep.append(nao);
    const pe = document.createElement('div'); pe.className = 'pcep__pe'; pe.innerHTML = '<p>Nada é cobrado agora. Prefere falar com uma pessoa?</p><a class="pcep__zap" data-zap="Olá! Quero saber as ofertas do meu endereço." href="https://wa.me/' + DY.config.whatsapp + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.3-.5-.5-1-1.1-1.3-1.7-.1-.2 0-.4.1-.5l.4-.4.3-.4v-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.6.6-.9 1.4-.9 2.2.1 1 .5 1.9 1.1 2.7 1.1 1.6 2.5 2.9 4.2 3.7.5.2.9.4 1.4.5.5.2 1 .2 1.6.1.6-.1 1.4-.6 1.6-1.2.2-.4.2-.9.1-1.2-.1-.1-.3-.2-.5-.3z"/></svg>Chamar no WhatsApp</a>';
    $('.pcep__caixa', el).append(pe);
    document.body.append(el);
    return { el, f };
  })();

  $$('[data-cep]').forEach((f) => {
    const inCep = $('[name=cep]', f), inNum = $('[name=numero]', f), erro = $('.cep__erro', f);
    const modoCep = $('[data-modo=cep]', f), modoRua = $('[data-modo=rua]', f), btNao = $('.cep__nao', f);
    const selUf = $('[data-uf]', f), inCid = $('[data-cidade]', f), lista = $(`#${inCid.getAttribute('list')}`);
    const inRua = $('[data-rua]', f), sug = $('.cep__sug', f), inNumRua = $('[data-num-rua]', f), res = $('.cep__res', f);
    const msg = (t) => { erro.textContent = t; };
    // 11/12: "Sem número" deixou de ser uma caixinha dentro do campo (o Tab parava nela). Agora é um texto embaixo do
    // número, que só aparece com o campo vazio (ou "Tenho número" depois de escolher S/N) e fica fora do Tab.
    $$('.cep__f--num', f).forEach((fn) => {
      const inp = fn.querySelector('input:not([type=checkbox])'); const velho = fn.querySelector('.cep__sn'); if (velho) velho.replaceWith();
      inp.maxLength = 8;
      const c = document.createElement('div'); c.className = 'cep__col cep__col--num'; fn.before(c); c.append(fn);
      const l = document.createElement('button'); l.type = 'button'; l.className = 'cep__mini cep__mini--sn'; l.tabIndex = -1; c.append(l);
      const vis = () => { const sn = inp.value === 'S/N'; l.textContent = sn ? 'Tenho número' : 'Sem número'; l.classList.toggle('is-off', !!inp.value && !sn); };
      l.addEventListener('click', () => { const sn = inp.value !== 'S/N'; inp.value = sn ? 'S/N' : ''; inp.readOnly = sn; cheio(inp); vis(); inp.dispatchEvent(new Event('input')); if (!sn) inp.focus(); });
      inp.addEventListener('input', vis); inp._sn = vis; vis();
    });
    inCep.addEventListener('input', () => { inCep.value = mascara(inCep.value); });
    Object.entries(DY.UFS).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).forEach(([uf, n]) => selUf.add(new Option(n, uf)));
    selUf.value = DY.uf;

    // rótulo que sobe quando o campo tem foco ou valor (como um campo de app)
    const cheio = (el) => { const c = el.closest('.cep__f'); if (c) c.classList.toggle('is-cheio', !!el.value || el.tagName === 'SELECT'); };
    $$('.cep__f input:not([type=checkbox]), .cep__f select', f).forEach((el) => { cheio(el); ['input', 'change', 'blur'].forEach((ev) => el.addEventListener(ev, () => cheio(el))); });
    // "Sem número": preenche S/N e trava o campo
    $$('[data-sn]', f).forEach((cx) => cx.addEventListener('change', () => {
      const campo = cx.closest('.cep__f').querySelector('input:not([type=checkbox])');
      campo.value = cx.checked ? 'S/N' : ''; campo.readOnly = cx.checked; cheio(campo); if (!cx.checked) campo.focus();
    }));
    // CEP completo: confere e mostra a rua encontrada, com um check no campo
    const fCep = inCep.closest('.cep__f'), end = $('.cep__end', f); let ultimoCep = '', achado = null;
    // 11/12: o endereço achado leva o número digitado: "Rua Paulo Setúbal, 315 · Hauer · Curitiba/PR"
    const mostraEnd = () => { if (!achado) return; const n = inNum.value.trim(); const r = achado;
      end.textContent = [r.logradouro ? r.logradouro + (n ? ', ' + n : '') : '', r.bairro, `${r.localidade}/${r.uf}`].filter(Boolean).join(' · '); };
    inNum.addEventListener('input', () => { if (!end.hidden && !end.classList.contains('is-erro')) mostraEnd(); });
    inCep.addEventListener('input', async () => {
      const n = inCep.value.replace(/\D/g, ''); fCep.classList.remove('is-ok', 'is-erro');
      if (n.length < 8) { end.hidden = true; ultimoCep = ''; achado = null; return; }
      if (n === ultimoCep) return; ultimoCep = n;
      try {
        const r = await (await fetch(`https://viacep.com.br/ws/${n}/json/`)).json();
        if (n !== inCep.value.replace(/\D/g, '')) return;
        if (r.erro) { fCep.classList.add('is-erro'); end.hidden = false; end.className = 'cep__end is-erro'; end.textContent = 'Não encontramos esse CEP. Confira os números ou use "Não sei meu CEP".'; return; }
        fCep.classList.add('is-ok'); end.hidden = false; end.className = 'cep__end'; achado = r; mostraEnd();
        if (document.activeElement === inCep) inNum.focus();
      } catch (e) { end.hidden = true; }
    });
    // 11/12 (3): ao sair do Número com algo escrito, ele ganha o mesmo check verde do CEP
    [inNum, inNumRua].forEach((el) => {
      const c = el.closest('.cep__f'); if (!c.querySelector('.cep__ok')) c.insertAdjacentHTML('beforeend', '<i class="cep__ok" aria-hidden="true"></i>');
      const confere = () => c.classList.toggle('is-ok', !!el.value.trim());
      el.addEventListener('blur', confere); el.addEventListener('input', () => { if (!el.value.trim()) c.classList.remove('is-ok'); });
    });
    // 11/12 (3): no modo rua, com rua e número preenchidos, o endereço aparece embaixo (com o bairro quando a busca acha um só)
    const endRua = document.createElement('p'); endRua.className = 'cep__end'; endRua.setAttribute('aria-live', 'polite'); endRua.hidden = true;
    modoRua.querySelector('[data-buscar]').before(endRua);
    let pedEnd = 0;
    async function mostraEndRua() {
      const rua = inRua.value.trim(), num = inNumRua.value.trim(), cid = inCid.value.trim(), uf = selUf.value;
      if (rua.length < 3 || !num || !cid) { endRua.hidden = true; return; }
      endRua.hidden = false; endRua.className = 'cep__end'; endRua.textContent = `${rua}, ${num} · ${cid}/${uf}`;
      const meu = ++pedEnd;
      try {
        let l = await viacep(uf, cid, tiraTipo(rua)); if (meu !== pedEnd) return;
        const iguais = l.filter((e) => semAcento(e.logradouro) === semAcento(rua) || semAcento(tiraTipo(e.logradouro)) === semAcento(tiraTipo(rua))); if (iguais.length) l = iguais;
        const ceps = [...new Map(cepsDoNumero(l, num).map((e) => [e.cep, e])).values()];
        if (ceps.length === 1) { const e = ceps[0]; endRua.textContent = [`${e.logradouro}, ${num}`, e.bairro, `${e.localidade}/${e.uf}`].filter(Boolean).join(' · '); }
      } catch (er) { /* sem rede: fica o que a pessoa escreveu */ }
    }
    [inRua, inNumRua, inCid].forEach((el) => el.addEventListener('blur', () => setTimeout(mostraEndRua, 160)));
    selUf.addEventListener('change', () => { endRua.hidden = true; });
    // "Não sei meu CEP": estado e cidade aproximados pela conexão (a pessoa pode trocar)
    let jaLocalizou = false;
    async function localizar() {
      if (jaLocalizou || inCid.value) return; jaLocalizou = true;
      try {
        const g = await (await fetch('https://get.geojs.io/v1/ip/geo.json')).json();
        if (g.country_code !== 'BR' || inCid.value) return;
        const uf = Object.entries(DY.UFS).find(([, nome]) => semAcento(nome) === semAcento(g.region || ''));
        if (uf) { selUf.value = uf[0]; cidadesUf = ''; carregaCidades(); cheio(selUf); }
        if (g.city) { inCid.value = g.city; cheio(inCid); }
      } catch (e) { /* sem localização: a pessoa escolhe */ }
    }

    // troca de modo, com o número já digitado passando de um lado para o outro
    btNao.addEventListener('click', () => {
      const paraRua = modoRua.hidden; msg(''); res.innerHTML = '';
      modoCep.hidden = paraRua; modoRua.hidden = !paraRua;
      btNao.textContent = paraRua ? 'Sei meu CEP' : 'Não sei meu CEP'; btNao.setAttribute('aria-expanded', String(paraRua));
      if (paraRua) { inNumRua.value = inNum.value; localizar(); carregaCidades(); (inCid.value ? inRua : inCid).focus(); } else { inNum.value = inNumRua.value || inNum.value; inCep.focus(); }
      $$('.cep__f input, .cep__f select', f).forEach((el) => el.type !== 'checkbox' && cheio(el));
      [inNum, inNumRua].forEach((el) => { const sn = el.value === 'S/N'; el.readOnly = sn; if (el._sn) el._sn(); cheio(el); });
      if (f._colCep) (paraRua ? f._colUf : f._colCep).append(btNao);
      if (window.gsap) gsap.from(paraRua ? modoRua : modoCep, { autoAlpha: 0, y: 8, duration: .3, ease: 'power2.out' });
    });

    let cidadesUf = '';
    async function carregaCidades() {
      if (cidadesUf === selUf.value) return; cidadesUf = selUf.value; lista.innerHTML = '';
      try { const r = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${selUf.value}/municipios?orderBy=nome`); (await r.json()).forEach((m) => lista.append(new Option(m.nome))); } catch (e) { /* sem rede: digita livre */ }
    }
    selUf.addEventListener('change', () => { inCid.value = ''; fechaSug(); carregaCidades(); });
    inCid.addEventListener('change', fechaSug);

    // sugestões de rua: nomes únicos, conforme digita
    let tempo, pedido = 0, opcoes = [], ativo = -1;
    function fechaSug() { sug.hidden = true; sug.innerHTML = ''; inRua.setAttribute('aria-expanded', 'false'); ativo = -1; }
    function marca(i) { ativo = i; $$('li', sug).forEach((li, k) => li.setAttribute('aria-selected', String(k === i))); }
    function escolhe(nome) { inRua.value = nome; fechaSug(); inNumRua.focus(); }
    inRua.addEventListener('input', () => {
      clearTimeout(tempo); const q = inRua.value.trim(); const cid = inCid.value.trim();
      if (q.length < 3 || !cid) { fechaSug(); return; }
      tempo = setTimeout(async () => {
        const meu = ++pedido;
        try {
          const l = await viacep(selUf.value, cid, tiraTipo(q));
          if (meu !== pedido) return;
          opcoes = [...new Set(l.map((e) => e.logradouro))].slice(0, 8);
          if (!opcoes.length) { fechaSug(); return; }
          sug.innerHTML = opcoes.map((n, k) => `<li role="option" id="${sug.id}-${k}" aria-selected="false" data-k="${k}">${n}</li>`).join('');
          sug.hidden = false; inRua.setAttribute('aria-expanded', 'true'); ativo = -1;
        } catch (e) { fechaSug(); }
      }, 280);
    });
    inRua.addEventListener('keydown', (e) => {
      if (sug.hidden) return; const n = opcoes.length;
      if (e.key === 'ArrowDown') { e.preventDefault(); marca((ativo + 1) % n); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); marca((ativo - 1 + n) % n); }
      else if (e.key === 'Enter' && ativo >= 0) { e.preventDefault(); escolhe(opcoes[ativo]); }
      else if (e.key === 'Escape') fechaSug();
    });
    sug.addEventListener('mousedown', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); escolhe(opcoes[+li.dataset.k]); } });
    inRua.addEventListener('blur', () => setTimeout(fechaSug, 150));

    // ver ofertas pela rua: acha o CEP do número e segue para a contratação
    $('[data-buscar]', f).addEventListener('click', async () => {
      msg(''); res.innerHTML = '';
      const cid = inCid.value.trim(), rua = inRua.value.trim(), num = inNumRua.value.trim();
      if (!cid) { msg('Escreva a cidade.'); inCid.focus(); return; }
      if (rua.length < 3) { msg('Escreva pelo menos 3 letras do nome da rua.'); inRua.focus(); return; }
      if (!num) { msg('Escreva o número do imóvel (ou S/N se não tiver).'); inNumRua.focus(); return; }
      const bt = $('[data-buscar]', f); bt.disabled = true;
      try {
        let l = await viacep(selUf.value, cid, tiraTipo(rua));
        if (!l.length) { msg('Não achamos essa rua. Confira a cidade e o nome da rua.'); return; }
        const iguais = l.filter((e) => semAcento(e.logradouro) === semAcento(rua) || semAcento(tiraTipo(e.logradouro)) === semAcento(tiraTipo(rua))); if (iguais.length) l = iguais;
        const ceps = [...new Map(cepsDoNumero(l, num).map((e) => [e.cep, e])).values()];
        if (ceps.length === 1) { irContratar(f, ceps[0].cep, num); return; }
        const opc = ceps.length ? ceps : l;
        msg(ceps.length ? 'Essa rua passa por mais de um bairro. Escolha o seu:' : 'Não achamos a faixa desse número. Escolha o CEP do seu trecho:');
        opc.slice(0, 10).forEach((e) => { const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button';
          b.innerHTML = `${e.logradouro}<small>${[e.bairro, e.complemento].filter(Boolean).join(' · ')} · CEP ${e.cep}</small>`;
          b.addEventListener('click', () => irContratar(f, e.cep, num)); li.append(b); res.append(li); });
      } catch (e) { msg('Não foi possível buscar agora. Tente de novo ou fale no WhatsApp.'); } finally { bt.disabled = false; }
    });

    f.addEventListener('submit', (e) => {
      e.preventDefault(); msg('');
      if (!modoRua.hidden) { $('[data-buscar]', f).click(); return; }
      const cep = inCep.value.replace(/\D/g, ''), num = inNum.value.trim();
      if (cep.length !== 8) { msg('Escreva o CEP com 8 números, por exemplo 80000-000.'); inCep.focus(); return; }
      if (!num) { msg('Escreva o número do imóvel (ou S/N se não tiver).'); inNum.focus(); return; }
      irContratar(f, cep, num);
    });
  });

  if (painel) {
    const { el, f } = painel, caixa = $('.pcep__caixa', el), item = $('[data-pcep-item]', el);
    const T = { t: $('.pcep__t', el), d: $('.pcep__d', el) };
    const preco = (v) => DY.brl(DY.centavos(v)), nav = $('header.nav'), raiz = document.documentElement;
    const icone = (n) => `<img src="/img/v/160/3d-g/${n}.webp" alt="" width="64" height="64">`;
    const cartao = (cor, img, rot, nome, sub) => `<div class="pcep__card pcep__card--${cor}">${icone(img)}<div><small>${rot}</small><b>${nome}</b>${sub ? `<span>${sub}</span>` : ''}</div></div>`;
    // o que o cliente clicou: plano, serviço ou combo (tudo lido do config.js, nada de preço no HTML)
    function conteudo(q) {
      const o = q.get('origem') || 'home', para = q.get('para') || 'casa', id = q.get('plano') || '';
      if (o === 'internet') {
        const l = (DY.catalogo[para] || DY.catalogo.casa)[DY.blocoInternet(DY.uf)], pl = l.find((x) => x.id === id);
        let card;
        if (pl) {
          const op = pl.opcoes.find((x) => x.nome === q.get('opcao')) || pl.opcoes[0], extra = /somente/i.test(op.nome) ? '' : ' com ' + op.nome;
          card = cartao(para === 'empresa' ? 'emp' : 'net', 'wifi', 'Plano escolhido', `${Number(pl.num).toLocaleString('pt-BR')} Mega${extra}`, `${preco(op.preco)} por mês no débito em conta`);
        } else card = cartao(para === 'empresa' ? 'emp' : 'net', 'wifi', para === 'empresa' ? 'Internet para empresa' : 'Internet fibra', 'Planos de até 2.000 Mega', `A partir de ${preco(Math.min(...l.map((x) => Math.min(...x.opcoes.map((y) => y.preco)))))} por mês`);
        return { card, t: 'Onde vamos instalar sua internet?', d: 'Digite o CEP e o número. A gente confere se a nossa fibra chega aí.' };
      }
      if (o === 'energia') {
        const c = parseFloat(q.get('conta')), s = c ? DY.energia.simular(c) : null;
        return { card: cartao('luz', 'lampada', 'Desconto na conta de luz', s && s.elegivel ? `Conta de ${DY.brl(s.conta)}` : 'Até 40% menos na conta', s && s.elegivel ? `Com ${s.pctTxt}% de desconto, fica em ${DY.brl(s.comDesconto)}` : 'Sem obra e sem placa no telhado'),
          t: 'Qual é o endereço do imóvel?', d: 'Digite o CEP e o número do imóvel que recebe a conta de luz.' };
      }
      if (o === 'celular') {
        const cel = q.get('cel') || id, pl = [...DY.planosCnpj, ...DY.celularPorta].find((x) => x.id === cel);
        return { card: cartao('cel', 'celular', 'Celular para CNPJ e MEI', pl ? `Plano de ${pl.gb} GB` : 'Planos para a sua empresa', pl ? `${preco(pl.preco)} por linha, por mês` : 'Portabilidade sem custo'),
          t: 'Qual é o endereço da empresa?', d: 'Digite o CEP e o número. A gente envia os chips para todo o Brasil.' };
      }
      if (o === 'combo') {
        const n = { energia: 'Energia', internet: 'Internet', celular: 'Celular' }, sv = (q.get('servicos') || 'energia,internet').split(',').filter((x) => n[x]);
        return { card: cartao('marca', 'cashback', 'Combo', sv.map((x) => n[x]).join(' + '), 'Os Cashbacks se somam'), t: 'Qual é o seu endereço?', d: 'Digite o CEP e o número. A gente confere o que chega aí.' };
      }
      return { card: '', t: 'Veja as ofertas do seu endereço', d: 'Digite o CEP e o número. A gente mostra o que chega aí.' };
    }
    let volta = null;
    const fecha = () => {
      if (el.hidden || !el.classList.contains('is-aberto')) return;
      el.classList.remove('is-aberto'); raiz.classList.remove('pcep-aberto');
      $$('main, footer, .actionbar').forEach((x) => (x.inert = false));
      setTimeout(() => { if (!el.classList.contains('is-aberto')) el.hidden = true; }, 380);
      if (volta && volta.isConnected) volta.focus({ preventScroll: true });
    };
    const abre = (a) => {
      const q = new URLSearchParams(a.getAttribute('href').split('?')[1] || ''), lugar = q.get('botao') || '';
      const dados = Object.fromEntries([...q].filter(([k]) => !['pagina', 'botao', 'cep', 'numero', 'ir'].includes(k)));
      f._link = { dados, lugar };
      const c = conteudo(q); item.innerHTML = c.card; item.hidden = !c.card; T.t.textContent = c.t; T.d.textContent = c.d;
      volta = a; el.hidden = false; void el.offsetWidth;
      if (nav) { const tg = $('.nav__toggle', nav); if (nav.classList.contains('is-open') && tg) tg.click(); nav.classList.remove('nav--some'); } raiz.classList.remove('nav-oculto');
      raiz.classList.add('pcep-aberto'); el.classList.add('is-aberto');
      $$('main, footer, .actionbar').forEach((x) => (x.inert = true));
      const cep = $('[name=cep]', f);
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => cep.focus({ preventScroll: true }), 60); else caixa.focus({ preventScroll: true });
    };
    el.addEventListener('click', (e) => { if (e.target.closest('[data-pcep-fecha]')) fecha(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && el.classList.contains('is-aberto') && $('.cep__sug', f).hidden) fecha(); });
    // puxar o painel para baixo fecha (celular)
    let y0 = null;
    caixa.addEventListener('touchstart', (e) => { y0 = caixa.scrollTop <= 0 && e.target.closest('.pcep__puxa, .pcep__item, .pcep__t, .pcep__d') ? e.touches[0].clientY : null; }, { passive: true });
    caixa.addEventListener('touchend', (e) => { if (y0 != null && e.changedTouches[0].clientY - y0 > 70) fecha(); y0 = null; });
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href^="/contratar"]');
      if (!a || a.hasAttribute('data-direto') || el.contains(a)) return;
      e.preventDefault(); abre(a);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) fecha(); });
  }

  /* ---------- Dúvidas que abrem e fecham (03/12) ----------
     Em todas as páginas: cada pergunta vira um botão com + e −. Só a primeira de cada lista começa aberta.
     Cada pergunta ganha um id tirado do texto (p-<texto-sem-acento>), o mesmo que ferramentas/busca.py usa:
     link com #id (da busca do site, da busca da ajuda ou de outro lugar) abre a pergunta e rola até ela.
     A resposta fechada fica "hidden=until-found": o Ctrl+F do navegador acha o texto e abre a pergunta. */
  const idDuvida = (t) => 'p-' + t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 60).replace(/-+$/, '');
  const abreDuvida = (it, abrir = true, anima = true) => {
    const bt = $('.faq__q', it), r = $('.faq__r', it); if (!bt || !r) return;
    if (abrir === it.classList.contains('is-aberto')) return;
    bt.setAttribute('aria-expanded', String(abrir));
    if (abrir) {
      r.hidden = false; void r.offsetHeight; it.classList.add('is-aberto');
    } else {
      it.classList.remove('is-aberto');
      const fim = () => { if (!it.classList.contains('is-aberto')) r.hidden = 'until-found'; };
      if (anima && !reduz) setTimeout(fim, 320); else fim();
    }
  };
  $$('.faq').forEach((lista) => {
    $$(':scope > .faq__item', lista).forEach((it, k) => {
      const h = $(':scope > h3', it); if (!h || $('.faq__q', it)) return;
      if (!it.id) it.id = idDuvida(h.textContent);
      const r = document.createElement('div'), dentro = document.createElement('div');
      r.className = 'faq__r'; r.id = it.id + '-r';
      [...it.children].filter((x) => x !== h).forEach((x) => dentro.append(x));
      r.append(dentro); it.append(r);
      const bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'faq__q'; bt.setAttribute('aria-controls', r.id); bt.setAttribute('aria-expanded', 'false');
      bt.innerHTML = `<span>${h.innerHTML}</span><span class="faq__ic" aria-hidden="true"></span>`;
      h.replaceChildren(bt);
      r.hidden = 'until-found';
      r.addEventListener('beforematch', () => abreDuvida(it, true, false));
      bt.addEventListener('click', () => abreDuvida(it, !it.classList.contains('is-aberto')));
      if (k === 0) abreDuvida(it, true, false);
    });
  });
  // link para uma pergunta (#id): abre e rola até ela
  const vaiDuvida = (hash, suave) => {
    if (!hash || hash.length < 2) return false;
    let el; try { el = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return false; }
    const it = el && el.closest('.faq__item'); if (!it) return false;
    abreDuvida(it, true, false);
    requestAnimationFrame(() => it.scrollIntoView({ behavior: suave && !reduz ? 'smooth' : 'auto', block: 'start' }));
    return true;
  };
  if (location.hash) { vaiDuvida(location.hash, false); addEventListener('load', () => vaiDuvida(location.hash, false), { once: true }); }
  addEventListener('hashchange', () => vaiDuvida(location.hash, true));

  /* ---------- Busca do site (03/12) ----------
     Fica na seção de atalhos, logo abaixo do topo. O índice (js/busca.json, gerado por ferramentas/busca.py)
     só é baixado quando o cliente toca na caixa. Regras: na home, os resultados levam sempre a outras páginas;
     nas outras páginas, o que é da página aparece primeiro e depois o resto do site. Se a busca cita outro
     serviço (ex.: "como contratar energia" na página do combo), vale o serviço citado. Enter vai para o primeiro. */
  /* Busca no menu (05/12): a lupa do menu abre a mesma busca numa janela (.bsk, em _partes/menu.html). */
  const bsk = $('[data-bsk]');
  if (bsk) {
    let volta = null;
    const abreB = () => {
      volta = document.activeElement; bsk.hidden = false; document.body.classList.add('bsk-aberta');
      if (nav && nav.classList.contains('is-open') && tg) tg.click();
      requestAnimationFrame(() => { bsk.classList.add('is-on'); $('input', bsk).focus(); });
    };
    const fechaB = () => {
      bsk.classList.remove('is-on'); document.body.classList.remove('bsk-aberta');
      setTimeout(() => { bsk.hidden = true; }, reduz ? 0 : 200);
      if (volta && volta.focus) volta.focus();
    };
    $$('[data-bsk-abre]').forEach((b) => b.addEventListener('click', abreB));
    $$('[data-bsk-fecha]', bsk).forEach((b) => b.addEventListener('click', fechaB));
    bsk.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) fechaB(); });
    bsk.addEventListener('click', (e) => { const l = e.target.closest('.busca__res a'); if (l && l.getAttribute('href').startsWith('#')) fechaB(); });
    addEventListener('keydown', (e) => { // "/" abre a busca no computador
      const el = document.activeElement;
      if (e.key === '/' && bsk.hidden && !/input|textarea|select/i.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); abreB(); }
    });
  }

  $$('[data-busca]').forEach((f) => {
    const q = $('input', f), lista = document.getElementById(q.getAttribute('aria-controls')), limpa = $('.busca__x', f);
    const aqui = location.pathname.replace(/\.html$/, '').replace(/\/(index)?$/, '') || '/';
    const pg = aqui === '/' ? '' : aqui;
    // texto simplificado para comparar: sem acento, "1.000" = "1000", "wi-fi" = "wifi", "1000mb"/"1 giga" = "1000 mega"
    const sa = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/wi-?fi/g, 'wifi').replace(/(\d)(gb|giga|mb|mbps|megas?)\b/g, '$1 $2')
      .replace(/(\d)[.\s](?=\d{3}\b)/g, '$1').replace(/\b([12])\s*(giga|gb)\b/g, (m, n, u) => (u === 'gb' ? m : n + '000 mega'))
      .replace(/(\d)\s*(mb|mbps|megas?)\b/g, '$1 mega');
    const PARE = new Set('a o as os ao aos de da do das dos e em no na nos nas um uma uns umas para pra pro por com como que qual quais quanto meu minha meus minhas eu voce se sobre ter tem tenho quero queria saber fazer onde'.split(' '));
    const SV = [['luz', /^(energia|luz|solar|usina|fatura)/], ['emp', /^(empresa|empresarial|cnpj)/], ['wtx', /^(wttx|4g)/], ['net', /^(internet|fibra|wi-?fi|wifi|mega|modem)/], ['cel', /^(celular|chip|linhas?|5g|portabilidade)/], ['combo', /^combo/], ['ouro', /^cashback/]];
    const COR = { luz: 'luz', emp: 'emp', wtx: 'net', net: 'net', cel: 'cel', combo: 'combo', ouro: 'ouro', marca: 'marca' };
    let base = null, achados = [], ativo = -1;
    const pal = (t) => sa(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
    const carrega = () => base || (base = fetch('/js/busca.json').then((r) => r.json())
      .then((l) => l.filter((i) => i.u.split('#')[0] !== '/').map((i) => ({ ...i, T: sa(i.t), P: sa(i.p), K: sa(i.k + ' ' + i.d), WT: pal(i.t), WP: pal(i.p), WK: pal(i.k) })))
      .catch(() => { base = null; return []; }));
    // diferença de até 1 letra (erro de digitação)
    const perto = (a, b) => {
      if (Math.abs(a.length - b.length) > 1) return false;
      let i = 0, j = 0, d = 0;
      while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { i++; j++; continue; }
        if (++d > 1) return false;
        if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
      }
      return d + (a.length - i) + (b.length - j) <= 1;
    };
    const temPalavra = (txt, tk) => new RegExp('(^|[^a-z0-9])' + tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(txt);
    const quase = (ws, tk) => tk.length >= 5 && ws.some((w) => perto(w, tk) || perto(w.slice(0, tk.length), tk));
    const pts = (i, tk) => temPalavra(i.T, tk) ? 10 : temPalavra(i.P, tk) ? 6 : temPalavra(i.K, tk) ? 4
      : quase(i.WT, tk) ? 7 : quase(i.WP, tk) ? 5 : quase(i.WK, tk) ? 2 : 0;
    function busca(l, texto) {
      const fr = sa(texto).trim(); if (fr.length < 2) return [];
      let tks = fr.split(/[^a-z0-9]+/).filter((t) => (t.length > 1 || /\d/.test(t)) && !PARE.has(t));
      if (!tks.length) tks = fr.split(/[^a-z0-9]+/).filter(Boolean);
      const qsv = new Set(); tks.forEach((t) => SV.forEach(([s, rx]) => { if (rx.test(t)) qsv.add(s); }));
      if (qsv.has('net')) { qsv.add('emp'); qsv.add('wtx'); }
      // palavra que não aparece em lugar nenhum não atrapalha (ex.: "preciso")
      const uteis = tks.filter((tk) => l.some((i) => pts(i, tk)));
      if (!uteis.length) return [];
      const meu = l.find((i) => i.u === pg), dele = !qsv.size || (meu && qsv.has(meu.s));
      const r = [];
      for (const i of l) {
        let s = 0, ok = true;
        for (const tk of uteis) { const p = pts(i, tk); if (!p) { ok = false; break; } s += p; }
        if (!ok || (i.n === 'pg' && i.u === pg)) continue;
        if (i.T.includes(fr)) s += 8;
        s += i.n === 'pg' ? 3 : i.n === 'sec' ? 2 : 0;
        if (qsv.size) s += qsv.has(i.s) ? 8 : -6;
        const daqui = !!pg && (i.u === pg || i.u.startsWith(pg + '#'));
        if (daqui) s += 6;
        r.push({ i, s, daqui: daqui && dele });
      }
      r.sort((a, b) => (b.daqui - a.daqui) || (b.s - a.s) || (a.i.u.length - b.i.u.length));
      const fim = []; let faq = 0;
      for (const x of r) {
        if (x.i.n === 'faq' && ++faq > 2) continue;
        if (x.i.n !== 'faq' && fim.some((y) => y.i.u === x.i.u && y.i.n !== 'faq')) continue;
        fim.push(x); if (fim.length === 6) break;
      }
      return fim;
    }
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const destino = (i) => {
      const [p, a] = i.u.split('#'), mesma = p === aqui;
      if (mesma) return a ? '#' + a : '#';
      return i.u;
    };
    const fecha = () => { lista.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); };
    function mostra(texto) {
      ativo = -1; q.removeAttribute('aria-activedescendant');
      if (!texto.trim()) { fecha(); return; }
      const grupos = pg && achados.some((y) => y.daqui);
      let h = '', grupo = null;
      achados.forEach((x, n) => {
        const g = x.daqui ? 'Nesta página' : 'No site';
        if (grupos && g !== grupo) { h += `<li class="busca__g" role="presentation">${g}</li>`; grupo = g; }
        const i = x.i, sub = i.n === 'faq' ? 'Pergunta frequente' : i.d;
        h += `<li role="option" id="busca-o${n}" aria-selected="false"><a href="${esc(destino(i))}" tabindex="-1"><span class="busca__selo busca__selo--${COR[i.s] || 'marca'}">${esc(i.n === 'pg' ? 'Página' : i.p)}</span><b>${esc(i.t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</a></li>`;
      });
      if (!achados.length) h = `<li class="busca__nada" role="presentation">Não achamos “${esc(texto.trim())}”. <a href="${esc(DY.linkWhatsApp('Olá! Procurei no site e não achei: ' + texto.trim()))}" target="_blank" rel="noopener">Pergunte no WhatsApp</a></li>`;
      lista.innerHTML = h; lista.hidden = false; lista.style.maxHeight = Math.max(220, Math.min(440, innerHeight - f.getBoundingClientRect().bottom - 20)) + 'px'; q.setAttribute('aria-expanded', 'true');
    }
    const marca = (n) => {
      const o = $$('[role=option]', lista); o.forEach((x, k) => x.setAttribute('aria-selected', String(k === n))); ativo = n;
      if (o[n]) { q.setAttribute('aria-activedescendant', o[n].id); o[n].scrollIntoView({ block: 'nearest' }); }
    };
    const vai = (a) => {
      if (!a) return;
      const h = a.getAttribute('href'), x = achados[+a.closest('li').id.slice(7)];
      fecha();
      if (!h.startsWith('#')) { location.href = h; return; }
      q.blur();
      history.replaceState(null, '', h);
      if (vaiDuvida(h, true)) return;
      const alvo = h.length > 1 && document.getElementById(h.slice(1)); if (!alvo) return;
      alvo.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
    };
    let vez = 0;
    const roda = async () => { const v = ++vez, t = q.value; limpa.hidden = !t; const l = await carrega(); if (v !== vez) return; achados = busca(l, t); mostra(t); };
    q.addEventListener('focus', () => {
      carrega();
      // no celular, sobe a caixa para o alto da tela, para os resultados caberem acima do teclado
      // no computador, só sobe se faltar espaço embaixo para os resultados
      const y = f.getBoundingClientRect().top, cel = matchMedia('(max-width: 767px)').matches;
      if (!f.closest('.bsk') && (cel ? y > 110 : innerHeight - y < 420)) scrollBy({ top: y - (cel ? 84 : 110), behavior: 'smooth' });
      if (q.value.trim()) roda();
    });
    q.addEventListener('input', roda);
    q.addEventListener('keydown', (e) => {
      const n = $$('[role=option]', lista).length;
      if (e.key === 'ArrowDown' && n) { e.preventDefault(); if (lista.hidden) { mostra(q.value); } marca((ativo + 1) % n); }
      else if (e.key === 'ArrowUp' && n) { e.preventDefault(); marca((ativo - 1 + n) % n); }
      else if (e.key === 'Escape') { if (!lista.hidden) { e.stopPropagation(); fecha(); } else if (q.value) { e.preventDefault(); q.value = ''; limpa.hidden = true; } }
    });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const escolhido = ativo;
      if (lista.hidden || escolhido < 0) await roda();
      vai($$('[role=option] a', lista)[escolhido >= 0 ? escolhido : 0]);
    });
    lista.addEventListener('click', (e) => { const a = e.target.closest('[role=option] a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); vai(a); });
    limpa.addEventListener('click', () => { q.value = ''; limpa.hidden = true; fecha(); q.focus(); });
    document.addEventListener('click', (e) => { if (!f.contains(e.target) && !lista.contains(e.target)) fecha(); });
  });

  /* ---------- Simulador de energia (régua) ----------
     Peça única desde 03/12: _partes/simulador.html (home, /energia e /energia/simulador) e as réguas de
     /energia/comercio e /energia/condominio (com o campo de apartamentos). O cliente digita o valor exato,
     com centavos, ou arrasta a barra; os dois andam juntos. A faixa de desconto sai de DY.energia. */
  $$('[data-en-regua]').forEach((el) => {
    const r = $('[data-en-r]', el), v = $('[data-en-v]', el), msg = $('[data-en-msg]', el), apt = $('[data-en-apt]', el);
    const ir = $('[data-en-ir]', el), zap = $('[data-en-zap]', el), E = DY.energia, min = E.minimo;
    // 10/12: o desconto muda por estado (DY.energia.porUF); o cliente escolhe o estado aqui (começa no do CEP ou no PR)
    const ufBox = document.createElement('p'); ufBox.className = 'en-regua__uf';
    const ufId = 'en-uf-' + Math.random().toString(36).slice(2, 7);
    ufBox.innerHTML = `<label for="${ufId}">Seu estado</label><span class="en-regua__sel"><select id="${ufId}"></select></span>`;
    const ufSel = $('select', ufBox);
    Object.entries(DY.UFS).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).forEach(([u, n]) => ufSel.add(new Option(n, u)));
    ufSel.value = DY.uf; $('.en-regua__in', el).prepend(ufBox);
    // 10/12: estado sem energia ganha um aviso destacado logo abaixo da escolha (o /contratar avisa depois do CEP)
    const semBox = document.createElement('div'); semBox.className = 'en-regua__sem'; semBox.setAttribute('role', 'status'); semBox.hidden = true;
    ufBox.after(semBox);
    ufSel.addEventListener('change', () => {
      const uf = ufSel.value, outro = $('[data-uf-sel]');
      if (outro) { outro.value = uf; outro.dispatchEvent(new Event('change')); return; } // a página já troca os preços pelo estado
      try { localStorage.setItem('dy_local', JSON.stringify({ uf, cidade: '' })); } catch (e) { /* sem storage */ }
      DY.definirPlanos({ uf });
    });
    document.addEventListener('dy:planos', () => { ufSel.value = DY.uf; pinta(); });
    const dica = msg.textContent, abaixo = `O desconto vale para contas a partir de R$ ${partes(min).i}.`, vazio = 'Digite o valor da sua conta de luz.';
    const txt = (cent) => DY.brl(cent).slice(3), poe = (k, t) => $$(`[data-en="${k}"]`, el).forEach((x) => (x.textContent = t));
    zap.target = '_blank'; zap.rel = 'noopener';
    let valor = DY.lerReais(v.value), t;
    const aviso = (m) => { if (!E.temUF(DY.uf)) m = ''; msg.textContent = m || dica; el.classList.toggle('is-aviso', !!m); if (m) v.setAttribute('aria-invalid', 'true'); else v.removeAttribute('aria-invalid'); };
    const confere = () => aviso(!valor ? vazio : valor < min ? abaixo : '');
    const barra = () => {
      const x = Math.min(+r.max, Math.max(+r.min, valor || +r.min));
      r.value = x; r.style.setProperty('--p', ((x - r.min) / (r.max - r.min)) * 100 + '%');
    };
    const pinta = () => {
      const s = E.simular(valor), ok = s.elegivel, n = apt ? +apt.value || 0 : 0;
      el.classList.toggle('is-baixo', !ok); el.classList.toggle('is-sem', !!s.indisponivel);
      semBox.hidden = !s.indisponivel;
      if (s.indisponivel) { semBox.innerHTML = `<b>Ainda não atendemos ${DY.artUF(DY.uf)}</b><span>As usinas das nossas empresas parceiras ainda não atendem o seu estado. Chame a gente no WhatsApp e avisamos assim que chegar.</span>`; }
      if (s.indisponivel || el.dataset.sem) { el.dataset.sem = s.indisponivel ? '1' : ''; aviso(''); }
      poe('de', DY.brl(s.conta));
      poe('para', ok ? DY.brl(s.comDesconto) : '—'); poe('mes', ok ? DY.brl(s.economiaMes) : '—');
      poe('ano', ok ? DY.brl(s.economiaMes * 12) : '—'); poe('cb', ok ? DY.brl(s.cashback) : '—');
      if (apt) poe('apt', ok && n ? DY.brl(Math.floor((s.economiaMes * 12) / n)) : '—');
      el.style.setProperty('--h', (ok ? 100 - s.pct : 100) + '%');
      $$('[data-en-pct]', el).forEach((x) => (x.textContent = ok ? '−' + s.pctTxt + '%' : '—'));
      r.setAttribute('aria-valuetext', DY.brl(s.conta));
      ir.href = '/contratar?origem=energia' + (ok ? '&conta=' + valor : '');
      zap.href = DY.linkWhatsApp(s.indisponivel ? `Olá! Minha conta de luz é ${DY.emUF(DY.uf)}. Quero saber quando o desconto chega aqui.` : ok ? `Olá! Simulei no site: ${apt ? 'a conta das áreas comuns é' : 'minha conta de luz é'} de ${DY.brl(s.conta)}, ${DY.prepUF(DY.uf) === 'do' ? 'no' : DY.prepUF(DY.uf) === 'da' ? 'na' : 'em'} ${DY.UFS[DY.uf]}, e quero o desconto.` : 'Olá! Quero simular o desconto na minha conta de luz.');
    };
    r.addEventListener('input', () => { valor = +r.value; v.value = txt(DY.centavos(valor)); barra(); pinta(); aviso(''); });
    v.addEventListener('input', () => {
      const resto = v.value.length - v.selectionStart; // formata sem tirar o cursor do lugar
      v.value = DY.formatarReais(v.value);
      const pos = Math.max(0, v.value.length - resto); v.setSelectionRange(pos, pos);
      valor = DY.lerReais(v.value); barra(); pinta(); aviso('');
      clearTimeout(t); t = setTimeout(confere, 1200);
    });
    v.addEventListener('focus', () => setTimeout(() => v.select(), 0));
    v.addEventListener('blur', () => { clearTimeout(t); if (valor) v.value = txt(DY.centavos(valor)); confere(); });
    v.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); v.blur(); } });
    $('.en-regua__v', el).addEventListener('click', (e) => { if (e.target !== v) v.focus(); });
    if (apt) apt.addEventListener('input', () => { apt.value = apt.value.replace(/\D/g, ''); pinta(); });
    ir.addEventListener('click', (e) => { if (!el.classList.contains('is-baixo') || el.classList.contains('is-sem')) return; e.preventDefault(); v.focus(); confere(); });
    barra(); pinta();
  });

  /* ---------- Cards de plano ---------- */
  const APPS = { 'youtube-premium': '/img/apps/youtube-premium-logo.svg', paramount: '/img/apps/paramount-44.svg', 'hbo-max': '/img/apps/hbo-max.webp', globoplay: '/img/apps/globoplay.webp', whatsapp: '/img/apps/whatsapp.svg' };
  const precoHtml = (v, id) => { const { i, d } = partes(v); return `<p class="pc__preco"><small>R$</small><b data-num data-v="${v}" data-id="${id}">${i}</b><i>,${d}</i><em>/mês</em></p>`; };
  // cashback em destaque nos cards: o mesmo cifrão 3D do site, em miniatura
  // k = { plano, preco (centavos/mês), valor (centavos), linhas, tipo: net | emp | cel }
  const cbHtml = (k) => `<button type="button" class="cb" aria-haspopup="dialog" data-dica="Clique e entenda o cashback" data-cb-plano="${k.plano}" data-cb-preco="${k.preco}" data-cb-valor="${k.valor}" data-cb-linhas="${k.linhas || 0}" data-cb-tipo="${k.tipo}">
      <img src="/img/3d/cashback-p.webp" alt="" width="30" height="30"><span class="cb__t">Cashback de <b>${DY.brl(k.valor)}</b></span><span class="cb__q" aria-hidden="true">O que é?</span></button>`;
  const appNome = (p, o) => (o.nome === 'Somente Internet' ? '' : p.opcoes.length === 1 && /,/.test(o.nome) ? '4 streamings' : ((LOGO[o.nome] || [0, o.nome])[1]));
  const cbNet = (p, o, tipo = 'net') => { const app = tipo === 'net' ? appNome(p, o) : ''; return cbHtml({ plano: `${String(p.num).replace(/^(\d)(\d{3})$/, '$1.$2')} Mega${app ? ' com ' + app : ''}`, preco: c(o.preco), valor: cb(o.preco, 50), tipo }); };
  const totCel = (p) => c(p.preco) * (linhas[p.id] || 1);
  const cbCel = (p) => cbHtml({ plano: `${p.gb} GB`, preco: totCel(p), valor: DY.cashbackCentavos(totCel(p), 100), linhas: linhas[p.id] || 1, tipo: 'cel' });
  const precoCel = (p, g) => { const h = precoHtml(totCel(p) / 100, 'c' + p.id); return g ? h.replace('pc__preco', 'pc__preco pc__preco--g') : h; };
  // celular: os apps que não gastam a internet viram ícones, e cada card escolhe quantas linhas
  const APP = { whatsapp: 'WhatsApp', 'whatsapp-business': 'WhatsApp Business', instagram: 'Instagram', facebook: 'Facebook', messenger: 'Messenger', waze: 'Waze', x: 'X' };
  const APP_CURTO = { 'whatsapp-business': 'Business' };
  const linhas = {}; const MAX_L = DY.linhasMax || 5000; const ESP = DY.linhasEspecial || 15;
  const zapCel = (p, n) => DY.linkWhatsApp(`Olá! Quero ${n} linhas do plano de celular de ${p.gb} GB para a minha empresa.`);
  const linkCel = (p) => { const n = linhas[p.id] || 1; return n > ESP ? zapCel(p, n) : `/contratar?origem=celular&para=cnpj&plano=${encodeURIComponent(p.id)}&linhas=${n}`; };
  // contador de linhas: botões e número que dá para digitar
  const qtdHtml = (p, pre = '') => { const n = linhas[p.id] || 1; return `<div class="qtd"><span class="qtd__l" id="ql-${pre}${p.id}">Linhas</span><div class="qtd__ctrl" role="group" aria-labelledby="ql-${pre}${p.id}"><button type="button" data-l="-1" aria-label="Tirar uma linha"${n <= 1 ? ' disabled' : ''}>−</button><input class="qtd__n" type="text" inputmode="numeric" maxlength="4" value="${n}" aria-label="Quantidade de linhas"><button type="button" data-l="1" aria-label="Adicionar uma linha"${n >= MAX_L ? ' disabled' : ''}>+</button></div></div>
      <p class="qtd__esp"${n > ESP ? '' : ' hidden'}>Acima de ${ESP} linhas a condição é especial, com valores e franquias negociados. Clique em <b>Quero este plano</b> e fale com a gente.</p>`; };
  const appsDet = (p) => (p.apps || []).filter((k) => APP[k]).map((k) => APP[k]).join(', ').replace(/, ([^,]*)$/, ' e $1');
  const detCelLista = (p) => [...(p.detalhes || []).map((d) => [d[1], d[2]]), ['Sem gastar a internet', appsDet(p)], ['MEI', 'Até 3 linhas no CNPJ, de até R$ 100 cada']];
  function totalCel(p) {
    const n = linhas[p.id] || 1;
    return n === 1 ? 'Valor de 1 linha' : `Valor de ${n} linhas · ${brl(p.preco)} cada`;
  }
  function cardCel(p) {
    const dest = p.selo === 'OFERTA DO MÊS';
    const apps = (p.apps || []).filter((k) => APP[k]);
    const det = (p.detalhes || []).map((d) => `<li><span>${d[1]}</span><b>${d[2]}</b></li>`).join('');
    return `<article class="pc pc--cel${dest ? ' is-dest' : ''}" data-id="${p.id}">
      <span class="pc__selo${SELO_ESP.has(p.selo) ? ' pc__selo--esp' : ''}">${p.selo}</span>
      <p class="pc__vel"><b>${p.gb}</b><span>GB</span></p>
      <p class="pc__sub">${p.plano} GB do plano + ${p.bonus} GB de bônus</p>
      <div class="pc__op"><p class="pc__op-t">Sem gastar a internet</p><ul class="apps apps--${apps.length}">${apps.map((k) => `<li title="${APP[k]}"><img src="/img/apps/${k}.svg" alt="${APP[k]}"></li>`).join('')}</ul></div>
      <div class="pc__pe">${p.de ? `<p class="pc__de">De ${brl(p.de)}</p>` : ''}<div class="cel__preco">${precoCel(p)}</div>
      <p class="qtd__tot">${totalCel(p)}</p>
      <div class="cbw">${cbCel(p)}</div>${DY.validadeMovel ? `<p class="pc__val">Oferta válida até ${DY.validadeMovel}</p>` : ''}
      ${qtdHtml(p)}
      <a class="pc__btn" data-ir-cel href="${linkCel(p)}">Quero este plano</a>
      ${btDet}</div>
      ${painelDet(`${p.gb} GB por mês`, detCelLista(p), '')}</article>`;
  }
  function mudaLinhas(card, valor) {
    const p = DY.planosCnpj.find((x) => x.id === card.dataset.id); if (!p) return;
    const n = Math.max(1, Math.min(MAX_L, Math.round(+valor) || 1)); const era = linhas[p.id] || 1; linhas[p.id] = n;
    const antes = { ['c' + p.id]: +$('[data-num]', card).dataset.v };
    $('.qtd__n', card).value = n; $('.qtd__tot', card).innerHTML = totalCel(p); $('[data-ir-cel]', card).href = linkCel(p);
    const ir = $('[data-ir-cel]', card); if (n > ESP) { ir.target = '_blank'; ir.rel = 'noopener'; } else ir.removeAttribute('target');
    $('.cel__preco', card).innerHTML = precoCel(p, card.matches('[data-cel-dest]')); $('.cbw', card).innerHTML = cbCel(p);
    $('.qtd__esp', card).hidden = n <= ESP;
    if (n > ESP && era <= ESP) avisar(`Acima de ${ESP} linhas: condição especial pelo WhatsApp.`);
    contar(card, antes);
    const [menos, mais] = $$('[data-l]', card); menos.disabled = n <= 1; mais.disabled = n >= MAX_L;
  }
  document.addEventListener('change', (e) => { const i = e.target.closest('.qtd__n'); if (i) mudaLinhas(i.closest('.pc, [data-cel-dest]'), i.value); });
  document.addEventListener('input', (e) => { const i = e.target.closest('.qtd__n'); if (i) i.value = i.value.replace(/\D/g, ''); });
  document.addEventListener('keydown', (e) => { const i = e.target.closest && e.target.closest('.qtd__n'); if (i && e.key === 'Enter') { e.preventDefault(); i.blur(); } });
  document.addEventListener('focusout', (e) => { const i = e.target.closest && e.target.closest('.qtd__n'); if (i && i.value === '') mudaLinhas(i.closest('.pc, [data-cel-dest]'), 1); });
  document.addEventListener('click', (e) => {
    const bt = e.target.closest('.pc--cel [data-l]'); if (bt) {
      const card = bt.closest('.pc, [data-cel-dest]');
      mudaLinhas(card, (linhas[card.dataset.id] || 1) + +bt.dataset.l);
      if (temGsap) gsap.fromTo($('.qtd__n', card), { scale: 1.3 }, { scale: 1, duration: .4, ease: 'back.out(3)' });
      return;
    }
    const ab = e.target.closest('[data-det]'), fe = e.target.closest('[data-det-fechar]');
    if (ab || fe) {
      const card = (ab || fe).closest('.pc, .mil'); const mais = $('.pc__mais', card); const abrir = !!ab;
      mais.hidden = !abrir; card.classList.toggle('is-det', abrir); $('[data-det]', card).setAttribute('aria-expanded', String(abrir));
      if (abrir && temGsap) gsap.from(mais, { autoAlpha: 0, y: 12, duration: .3, ease: 'power2.out' });
      if (abrir) mais.scrollTop = 0; (abrir ? mais : $('[data-det]', card)).focus({ preventScroll: true });
    }
  });


  // trilho: setas no desktop quando sobra card, pontos e dica no celular
  const SEM_TRILHO = { desenhou() {} };
  function trilho(el) {
    if (!el) return SEM_TRILHO;
    const cards = $('.cards', el), pontos = $('.pontos', el), dica = $('.dica', el);
    const [ant, prox] = $$('.trilho__setas button', el);
    const passo = () => (cards.querySelector('.pc')?.offsetWidth || 280) + 20;
    ant && ant.addEventListener('click', () => cards.scrollBy({ left: -passo(), behavior: 'smooth' }));
    prox && prox.addEventListener('click', () => cards.scrollBy({ left: passo(), behavior: 'smooth' }));
    let t;
    const estado = () => {
      const max = cards.scrollWidth - cards.clientWidth - 2;
      el.classList.toggle('tem-mais', max > 4);
      if (ant) { ant.disabled = cards.scrollLeft <= 2; prox.disabled = cards.scrollLeft >= max; }
      const meio = cards.scrollLeft + cards.clientWidth / 2; let k = 0, dist = 1e9;
      $$('.pc', cards).forEach((p, i) => { const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - meio); if (d < dist) { dist = d; k = i; } });
      if (max > 4 && cards.scrollLeft >= max - 2) k = $$('.pc', cards).length - 1; // no fim do trilho, o último ponto acende
      $$('button', pontos).forEach((b, i) => b.classList.toggle('is-on', i === k));
    };
    cards.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(estado, 60); if (dica && cards.scrollLeft > 30) dica.style.visibility = 'hidden'; }, { passive: true });
    pontos.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const p = $$('.pc', cards)[+b.dataset.i]; cards.scrollTo({ left: p.offsetLeft - (cards.clientWidth - p.offsetWidth) / 2, behavior: 'smooth' }); });
    addEventListener('resize', estado);
    return {
      desenhou() {
        pontos.innerHTML = $$('.pc', cards).map((_, i) => `<button type="button" data-i="${i}" aria-label="Plano ${i + 1}"></button>`).join('');
        // no celular e no tablet, o plano em destaque começa no meio da tela
        requestAnimationFrame(() => { const d = $('.pc.is-dest', cards); if (d && matchMedia('(max-width: 1123px)').matches) cards.scrollLeft = d.offsetLeft - (cards.clientWidth - d.offsetWidth) / 2; else cards.scrollLeft = 0; estado(); });
      },
    };
  }

  // contagem do preço antigo até o novo
  function contar(raiz, antigos) {
    $$('[data-num]', raiz).forEach((el) => {
      const de = antigos[el.dataset.id], ate = +el.dataset.v; if (de == null || de === ate) return;
      (el.closest('.pc__preco') || el.parentElement).classList.add('is-mudou');
      if (!temGsap) return;
      const o = { v: de }; gsap.to(o, { v: ate, duration: .7, ease: 'power3.out', onUpdate: () => (el.textContent = (el.closest('.ep') ? 'R$ ' : '') + partes(o.v).i + (el.closest('.ep') ? ',' + partes(o.v).d : '')), onComplete: () => (el.textContent = el.closest('.ep') ? brl(ate) : partes(ate).i) });
    });
  }
  const aviso = $('.aviso'); let tAviso;
  const avisar = (m) => { aviso.textContent = m; aviso.classList.add('is-on'); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove('is-on'), 2800); };

  /* internet: cards de casa (sem o 1000 e o 2000), o 1000 Mega em destaque e a lista para empresas */
  const V1 = ''; // páginas de cada plano agora estão na própria v2
  const DET = DY.paginaPlano || {};
  const LOGO = { 'Globoplay': ['/img/apps/globoplay.webp', 'Globoplay'], 'Paramount+': ['/img/apps/paramount-44.svg', 'Paramount+'], 'HBO Max': ['/img/apps/hbo-max.webp', 'HBO Max'], 'YouTube Premium': ['/img/apps/youtube-premium-logo.svg', 'YouTube Premium'], 'Somente Internet': ['/img/3d-g/wifi.webp', 'Só internet'] };
  const escolha = {}; // plano -> índice da opção
  const net = $('[data-net]');
  const tNet = trilho(net);
  const casa = () => DY.catalogo.casa[DY.blocoInternet(DY.uf)];
  const emp = () => DY.catalogo.empresa[DY.blocoInternet(DY.uf)];
  const opIdx = (p) => {
    if (escolha[p.id] != null && p.opcoes[escolha[p.id]]) return escolha[p.id];
    if (p.id === '600') { const k = p.opcoes.findIndex((o) => o.nome === 'Paramount+'); return k < 0 ? 0 : k; }
    return 0;
  };
  // ordem dos streamings no card do 600: Globoplay primeiro
  const opsVisiveis = (p) => {
    // streamings em ordem crescente de preço; no 600, só os streamings (o 'somente internet' tem o mesmo preço do Paramount+)
    let ks = p.opcoes.map((_, k) => k);
    if (p.id === '600') ks = ks.filter((k) => p.opcoes[k].nome !== 'Somente Internet');
    return ks.sort((a, b) => p.opcoes[a].preco - p.opcoes[b].preco);
  };
  const linkContratar = (p, tipo) => `/contratar?origem=internet&para=${tipo}&plano=${encodeURIComponent(p.id)}&opcao=${encodeURIComponent(p.opcoes[opIdx(p)].nome)}`;
  const tile = (p, k, fixo) => {
    const o = p.opcoes[k]; const [src, nome] = LOGO[o.nome] || ['', o.nome]; const on = opIdx(p) === k;
    return `<button type="button" class="op${on ? ' is-on' : ''}${fixo ? ' op--fixo' : ''}" role="radio" aria-checked="${on}" data-op="${k}" data-id="${p.id}" ${fixo ? 'tabindex="-1"' : ''}>
      <span class="op__ic"><img src="${src}" alt=""></span><span class="op__n">${nome}</span>${fixo ? '' : `<small>${brl(o.preco)}</small>`}<i class="op__ok" aria-hidden="true"></i></button>`;
  };
  function areaOpcoes(p) {
    if (p.id === '800') return `<div class="pc__op"><p class="pc__op-t">Aplicativo incluso</p><div class="ops ops--1">${tile(p, 0, true)}</div></div>`;
    if (p.opcoes.length > 1) return `<div class="pc__op"><p class="pc__op-t">Selecione seu streaming</p><div class="ops" role="radiogroup" aria-label="Streaming do plano de ${milhar(p.num)} Mega">${opsVisiveis(p).map((k) => tile(p, k)).join('')}</div></div>`;
    return `<div class="pc__op"><p class="pc__op-t">Somente internet</p><p class="pc__op-vazio">Modem Wi-Fi e instalação grátis inclusos. Sem streaming.</p></div>`;
  }
  const milhar = (n) => String(n).replace(/^(\d)(\d{3})$/, '$1.$2'); // 1000 → 1.000
  // detalhes rápidos: o card vira uma lista curta do que importa, com a página completa do plano e a volta
  const val = (p, k) => ((p.detalhes || []).find((d) => d[1].startsWith(k)) || [])[2] || '';
  function painelDet(titulo, linhas, pagina, extra = '') {
    return `<div class="pc__mais" hidden tabindex="-1"><p class="pc__mais-t">${titulo}</p>
      <ul class="pc__lista">${linhas.filter((l) => l[1]).map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>${extra}
      <div class="pc__mais-bts">${pagina ? `<a class="bt-mini bt-mini--cheio" href="${pagina}">Página do plano</a>` : ''}<button type="button" class="bt-mini" data-det-fechar>Voltar</button></div></div>`;
  }
  const btDet = '<button type="button" class="bt-mini pc__det" data-det aria-expanded="false">Ver detalhes do plano</button>';
  function appsNet(p) {
    const nomes = p.opcoes.map((o) => (o.nome === 'Somente Internet' ? '' : (LOGO[o.nome] || [0, o.nome])[1])).filter(Boolean);
    if (!nomes.length) return 'Só internet, sem streaming';
    return nomes.length === 1 ? nomes[0] + ' incluso' : nomes.join(', ').replace(/, ([^,]*)$/, ' ou $1') + ', à sua escolha';
  }
  // aplicativos do plano em logos: um incluso, ou as opções para escolher
  const ICONE = { 'YouTube Premium': '/img/apps/youtube.png' };
  function appsLogos(p) {
    const it = p.opcoes.map((o) => (o.nome === 'Somente Internet' ? null : [ICONE[o.nome] || (LOGO[o.nome] || [])[0], (LOGO[o.nome] || [0, o.nome])[1]])).filter((x) => x && x[0]);
    if (!it.length) return '';
    const so = p.opcoes.find((o) => o.nome === 'Somente Internet'), opc = so && p.opcoes.every((x) => x === so || x.preco > so.preco); const t = opc ? 'Se quiser, com streaming' : it.length === 1 ? 'Aplicativo incluso' : 'Opções de aplicativo: você escolhe um';
    return `<div class="apl"><p class="apl__t">${t}</p><ul>${it.map(([src, n]) => `<li><span class="apl__ic"><img src="${src}" alt=""></span>${n}</li>`).join('')}</ul></div>`;
  }
  const detNet = (p) => painelDet(`${milhar(p.num)} Mega`, [['Download', val(p, 'Download')], ['Upload', val(p, 'Upload')], ['Modem', val(p, 'Modem')], ['Instalação', 'Grátis, em até 48 horas'], ...(DY.validadeOferta ? [['Oferta', `Válida até ${DY.validadeOferta}`]] : [])], DET[p.id] ? V1 + DET[p.id] : '', appsLogos(p));
  function cardNet(p) {
    const o = p.opcoes[opIdx(p)];
    const up = (p.detalhes.find((d) => d[1] === 'Upload') || [])[2];
    return `<article class="pc" data-id="${p.id}">
      <span class="pc__selo${SELO_ESP.has(p.selo) ? ' pc__selo--esp' : ''}">${p.selo}</span>
      <p class="pc__vel"><b>${milhar(p.num)}</b><span>Mega</span></p>
      <p class="pc__sub">Upload de ${up}</p>
      ${areaOpcoes(p)}
      <div class="pc__pe"><p class="pc__de">De ${brl(o.de || p.de)}</p>${precoHtml(o.preco, p.id)}
      <div class="cbw" data-cb-id="${p.id}">${cbNet(p, o)}</div>
      ${DY.validadeOferta ? `<p class="pc__val">Oferta válida até ${DY.validadeOferta}</p>` : ''}
      <a class="pc__btn" data-ir="${p.id}" href="${linkContratar(p, 'casa')}">Quero este plano</a>
      ${btDet}</div>${detNet(p)}</article>`;
  }
  // oferta do mês: o plano com esse selo aparece em destaque antes dos outros cards
  const DESTAQUE = {
    '1000': { obj: '/img/3d-g/controle.webp', nome: 'Só internet, com modem Wi-Fi 6',
      txt: 'A velocidade para a casa toda: jogos, chamadas de vídeo, séries em 4K e vários aparelhos ligados ao mesmo tempo.',
      info: [['1.000 Mega de download', 'Séries em 4K e jogos sem travar'], ['500 Mega de upload', 'Envie vídeos e faça lives sem fila'], ['Modem Wi-Fi 6', 'Mais alcance pela casa, sem custo'], ['Instalação em até 48 h', 'Grátis, com teste de velocidade']] },
  };
  const ofertaCasa = (todos) => todos.find((p) => p.selo === 'OFERTA DO MÊS' && p.id !== '2000') || todos.find((p) => p.id === '1000');

  function blocoMil(p) {
    const box = $('[data-mil]'); if (!box) return; if (!p) { box.hidden = true; return; }
    box.hidden = false; const d = DESTAQUE[p.id] || {};
    const info = d.info || (p.detalhes || []).slice(0, 4).map((x) => [x[2], x[1]]);
    const o = p.opcoes[opIdx(p)];
    $('[data-mil-num]', box).textContent = milhar(p.num);
    $('[data-mil-t]', box).textContent = `Escolha como quer o seu ${milhar(p.num)} Mega`;
    $('[data-mil-txt]', box).textContent = d.txt || '';
    $('[data-mil-txt]', box).hidden = !d.txt;
    $('[data-mil-info]', box).innerHTML = info.map(([b, t]) => `<li><b>${b}</b><span>${t}</span></li>`).join('');
    if (d.obj) $('[data-mil-obj]', box).src = d.obj;
    $('[data-mil-ops]', box).innerHTML = opsVisiveis(p).map((k) => tile(p, k)).join('');
    $('[data-mil-preco]', box).innerHTML = precoHtml(o.preco, p.id).replace('pc__preco', 'pc__preco pc__preco--g');
    $('[data-mil-cb]', box).innerHTML = cbNet(p, o);
    // 10/12 (rodada 2): validade da oferta também no destaque
    let mv = $('[data-mil-valid]', box); if (!mv && DY.validadeOferta) { mv = document.createElement('p'); mv.className = 'mil__valid'; mv.dataset.milValid = ''; $('[data-mil-cb]', box).after(mv); }
    if (mv) mv.textContent = `Oferta válida até ${DY.validadeOferta}`;
    $('[data-mil-de]', box).textContent = 'De ' + brl(o.de || p.de);
    $('[data-mil-ir]', box).href = linkContratar(p, 'casa');
    if (DET[p.id]) $('[data-mil-det]', box).href = V1 + DET[p.id];
    $('[data-mil-nome]', box).textContent = o.nome === 'Somente Internet' ? (d.nome || 'Somente internet') : `Com ${LOGO[o.nome][1]} incluso`;
  }
  // 10/12 (rodada 2): o 2.000 Mega como plano PREMIUM, abaixo dos planos da /internet/casa ([data-premium]).
  // Tudo sai do config.js (net2000). Sem as cores da oferta do mês; continua fora das listas, do combo e do Cashback.
  function blocoPremium(p) {
    const box = $('[data-premium]'); if (!box) return; if (!p) { box.hidden = true; return; }
    const o = p.opcoes[0], d = p.detalhes || [], up = (d.find((x) => x[1] === 'Upload') || [])[2];
    const apps = o.nome.replace(/ e /, ', ').split(', ');
    box.hidden = false;
    box.innerHTML = `<div class="obj" aria-hidden="true"><img src="/img/3d-g/modem.webp" alt="" loading="lazy" decoding="async"></div>
      <div class="mil__esq">
        <span class="mil__selo mil__selo--pre">PREMIUM</span>
        <p class="mil__vel"><b>${milhar(p.num)}</b> Mega</p>
        <p class="mil__nome">Com Wi-Fi 7 e quatro streamings</p>
        <p class="mil__txt">${o.nome} inclusos, com upload de ${up} e Wi-Fi 7 para até 200 dispositivos.</p>
        <ul class="mil__info"><li><b>${milhar(p.num)} Mega</b><span>de download</span></li><li><b>${up}</b><span>de upload</span></li><li><b>Wi-Fi 7</b><span>para até 200 dispositivos</span></li><li><b>Instalação</b><span>Gratuita, em até 48 horas</span></li></ul>
      </div>
      <div class="mil__dir">
        <p class="mil__t">${p.tituloAcao || 'Já vem incluso no seu plano'}</p>
        <ul class="pre__apps">${apps.map((n) => `<li>${LOGO[n] ? `<img src="${LOGO[n][0]}" alt="" width="28" height="28">` : ''}<span>${n}</span></li>`).join('')}</ul>
        <div class="mil__val"><p class="mil__de">De ${brl(o.de || p.de)}</p>${precoHtml(o.preco, p.id).replace('pc__preco', 'pc__preco pc__preco--g')}
        <div class="cbw">${cbNet(p, o)}</div>${DY.validadeOferta ? `<p class="mil__valid">Oferta válida até ${DY.validadeOferta}</p>` : ''}</div>
        <div class="mil__bts"><a class="bt bt--marca" href="${linkContratar(p, 'casa')}">Quero este plano</a><a class="bt-mini bt-mini--claro mil__det" href="${V1 + (DET[p.id] || '/internet/casa/2000-mega')}">Ver detalhes do plano</a></div>
      </div>`;
  }
  // empresa: o mesmo card da casa, com o que vem no plano no lugar do streaming
  const emp_ = $('[data-emp]'); const tEmp = trilho(emp_);
  const INCLUI = {
    e1000: ['Gestão de equipe externa, 4 licenças', 'Antivírus incluso', 'Audiolivros e cursos', 'Modem Wi-Fi 6'],
    e600: ['Antivírus incluso', 'Audiolivros e cursos', 'Modem Wi-Fi 5'],
    e500: ['Audiolivros e cursos', 'Instalação em até 48 horas', 'Modem Wi-Fi 5'],
    e400: ['Antivírus incluso', 'Instalação em até 48 horas', 'Modem Wi-Fi 5'],
    e300: ['Antivírus incluso', 'Instalação em até 48 horas', 'Modem Wi-Fi 5'],
  };
  // selo de oferta especial do estado (preço que só existe lá): vermelho com letra branca
  const SELO_ESP = new Set(['PREÇO ESPECIAL', 'SÓ EM SÃO PAULO', 'SÓ NO CEARÁ']);
  function cardEmp(p) {
    const o = p.opcoes[0]; const up = (p.detalhes.find((d) => d[1] === 'Upload') || [])[2];
    const dest = p.selo === 'OFERTA DO MÊS';
    return `<article class="pc pc--emp${dest ? ' is-dest' : ''}" data-id="${p.id}">
      <span class="pc__selo${SELO_ESP.has(p.selo) ? ' pc__selo--esp' : ''}">${p.selo}</span>
      <p class="pc__vel"><b>${milhar(p.num)}</b><span>Mega</span></p>
      <p class="pc__sub">Upload de ${up}</p>
      <div class="pc__op"><p class="pc__op-t">O plano inclui</p><ul class="pc__inc">${(INCLUI[p.id] || []).map((t) => `<li>${t}</li>`).join('')}</ul></div>
      <div class="pc__pe"><p class="pc__de">De ${brl(o.de || p.de)}</p>${precoHtml(o.preco, p.id)}
      <div class="cbw">${cbNet(p, o, 'emp')}</div>${DY.validadeOferta ? `<p class="pc__val">Oferta válida até ${DY.validadeOferta}</p>` : ''}
      <a class="pc__btn" href="${linkContratar(p, 'empresa')}">Quero este plano</a>
      ${btDet}</div>${painelDet(`${milhar(p.num)} Mega`, [['Download', val(p, 'Download')], ['Upload', val(p, 'Upload')], ['Modem', val(p, 'Modem')], ['O plano inclui', (INCLUI[p.id] || []).filter((t) => !t.startsWith('Modem')).join(' · ')], ['Fidelidade', '24 meses']], DET[p.id] || '')}</article>`;
  }
  // oferta do mês para empresa: o mesmo card do 1.000 Mega da casa, no azul-acinzentado da empresa
  const INCLUI_DEST = {
    e1000: [['/img/3d-g/pino.webp', 'Gestão de equipe', '4 licenças'], ['/img/3d-g/escudo.webp', 'Antivírus', 'Incluso'], ['/img/3d-g/wifi-centro.webp', 'Modem Wi-Fi 6', 'Incluso']],
  };
  function blocoEmpDest(p) {
    const box = $('[data-emp-dest]'); if (!box) return; if (!p) { box.hidden = true; return; }
    box.hidden = false; box.dataset.id = p.id; const o = p.opcoes[0]; const up = val(p, 'Upload'); const n = milhar(p.num);
    const inc = INCLUI_DEST[p.id] || [];
    box.innerHTML = `
      <div class="obj" aria-hidden="true"><img src="/img/3d-g/predio.webp" alt=""></div>
      <div class="mil__esq">
        <span class="mil__selo">${p.selo}</span>
        <p class="mil__vel"><b>${n}</b> Mega</p>
        <p class="mil__nome">Internet no CNPJ com Wi-Fi 6 e ferramentas para a equipe</p>
        <p class="mil__txt">Velocidade para o caixa, o sistema, as videochamadas e a equipe toda conectada ao mesmo tempo, com uma conexão estável no expediente.</p>
        <ul class="mil__info"><li><b>${n} Mega de download</b><span>Para a empresa toda</span></li><li><b>${up} de upload</b><span>Nuvem, backup e videochamadas</span></li><li><b>Modem Wi-Fi 6</b><span>Mais alcance, sem custo</span></li><li><b>Instalação em até 48 h</b><span>Grátis, no endereço da empresa</span></li></ul>
      </div>
      <div class="mil__dir">
        <p class="mil__t">Já vem no seu ${n} Mega</p>
        <div class="ops ops--3">${inc.map(([src, t, sub]) => `<span class="op op--fixo op--inc"><span class="op__ic"><img src="${src}" alt=""></span><span class="op__n">${t}</span><small>${sub}</small></span>`).join('')}</div>
        <div class="mil__val"><p class="mil__de">De ${brl(o.de || p.de)}</p>${precoHtml(o.preco, p.id).replace('pc__preco', 'pc__preco pc__preco--g')}
        <div class="cbw">${cbNet(p, o, 'emp')}</div>${DY.validadeOferta ? `<p class="mil__valid">Oferta válida até ${DY.validadeOferta}</p>` : ''}</div>
        <div class="mil__bts"><a class="bt bt--ouro" href="${linkContratar(p, 'empresa')}">Quero este plano</a><button type="button" class="bt-mini bt-mini--claro mil__det pc__det" data-det aria-expanded="false">Ver detalhes do plano</button></div>
      </div>
      ${painelDet(`${n} Mega para empresa`, [['Download', val(p, 'Download')], ['Upload', up], ['Modem', val(p, 'Modem')], ['Instalação', 'Grátis, em até 48 horas'], ['O plano inclui', (INCLUI[p.id] || []).filter((t) => !t.startsWith('Modem')).join(' · ')], ['Fidelidade', '24 meses'], ['No boleto ou PIX', 'R$ 10 a mais por mês']], DET[p.id] || '')}`;
  }
  function blocoEmp() {
    const todos = emp(); const dest = todos.find((p) => p.selo === 'OFERTA DO MÊS');
    if (!emp_) return;
    const lista = todos.filter((p) => p !== dest); const cards = $('.cards', emp_);
    blocoEmpDest(dest);
    cards.style.setProperty('--n', lista.length);
    cards.innerHTML = lista.map(cardEmp).join('');
    tEmp.desenhou();
  }
  const precosNet = () => Object.fromEntries([...casa(), ...emp()].map((p) => [p.id, p.opcoes[opIdx(p)].preco]));
  function desenhaNet(anim, antigos) {
    if (!net) { // página sem os planos de casa
      blocoEmp();
      $$('[data-uf-nome]').forEach((n) => (n.textContent = DY.UFS[DY.uf])); $$('[data-uf-prep]').forEach((n) => (n.textContent = DY.prepUF(DY.uf)));
      $$('[data-uf-sel]').forEach((s) => (s.value = DY.uf));
      if (anim) { contar(document, antigos || {}); if (temGsap && emp_) gsap.fromTo([...$$('.pc', emp_), $('[data-emp-dest]')].filter(Boolean), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, stagger: .05, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }); }
      return;
    }
    const todos = casa();
    const destaque = ofertaCasa(todos);
    const lista = todos.filter((p) => p !== destaque && p.id !== '2000');
    const cards = $('.cards', net);
    cards.style.setProperty('--n', lista.length);
    cards.innerHTML = lista.map(cardNet).join('');
    blocoMil(destaque); blocoPremium(todos.find((p) => p.id === '2000'));
    blocoEmp();
    $$('[data-uf-nome]').forEach((n) => (n.textContent = DY.UFS[DY.uf])); $$('[data-uf-prep]').forEach((n) => (n.textContent = DY.prepUF(DY.uf)));
    $$('[data-uf-sel]').forEach((s) => (s.value = DY.uf));
    tNet.desenhou();
    if (anim) { contar(document, antigos || {}); if (temGsap) gsap.fromTo([...(net ? $$('.pc', net) : []), $('[data-mil]'), ...(emp_ ? $$('.pc', emp_) : []), $('[data-emp-dest]')].filter(Boolean), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, stagger: .05, ease: 'power3.out', clearProps: 'transform' }); }
    const min = Math.min(...todos.map((p) => p.opcoes[0].preco));
    $$('[data-net-min]').forEach((e) => (e.textContent = brl(min)));
  }
  // escolher o streaming: muda o preço, o cashback e o link, com animação
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.op:not(.op--fixo)'); if (!b) return;
    const id = b.dataset.id, k = +b.dataset.op;
    const p = casa().find((x) => x.id === id); if (!p || opIdx(p) === k) return;
    const antes = p.opcoes[opIdx(p)].preco; escolha[id] = k; const o = p.opcoes[k];
    const grupo = b.parentElement;
    $$('.op', grupo).forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
    if (temGsap) gsap.fromTo(b, { scale: .94 }, { scale: 1, duration: .45, ease: 'back.out(3)' });
    const noDestaque = !!b.closest('[data-mil]'); const raiz = noDestaque ? $('[data-mil]') : b.closest('.pc');
    if (noDestaque) blocoMil(p);
    else {
      raiz.querySelector('.pc__de').textContent = 'De ' + brl(o.de || p.de);
      { const w = raiz.querySelector('.cbw'); if (w) w.innerHTML = cbNet(p, o); }
      raiz.querySelector('[data-ir]').href = linkContratar(p, 'casa');
      const num = raiz.querySelector('[data-num]'); num.dataset.v = o.preco;
    }
    contar(raiz, { [id]: antes });
  });
  function trocaNet(fn, msg) {
    const antes = precosNet();
    const sai = () => { fn(); desenhaNet(true, antes); avisar(msg); const ok = $('.regiao__ok'); if (ok) { ok.hidden = false; clearTimeout(ok._t); ok._t = setTimeout(() => (ok.hidden = true), 2600); } };
    if (temGsap) gsap.to([...(net ? $$('.pc', net) : []), $('[data-mil]'), ...(emp_ ? $$('.pc', emp_) : []), $('[data-emp-dest]')].filter(Boolean), { y: 14, autoAlpha: 0, duration: .2, stagger: .02, ease: 'power2.in', onComplete: sai }); else sai();
  }
  $$('[data-uf-sel]').forEach((s) => {
    Object.entries(DY.UFS).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR')).forEach(([uf, n]) => s.add(new Option(n, uf)));
    s.addEventListener('change', () => {
      const uf = s.value; try { localStorage.setItem('dy_local', JSON.stringify({ uf, cidade: '' })); } catch (e) { /* sem storage */ }
      trocaNet(() => DY.definirPlanos({ uf }), 'Preços atualizados para ' + DY.UFS[uf]);
      desenhaCel(true);
    });
  });

  /* celular (CNPJ) */
  const cel = $('[data-cel]'); const tCel = trilho(cel);
  let precosCel = {};

  // destaque do celular: o mesmo card da oferta do 1.000 Mega, em verde
  const tileApp = (k) => `<span class="op op--fixo op--app"><span class="op__ic"><img src="/img/apps/${k}.svg" alt=""></span><span class="op__n">${APP_CURTO[k] || APP[k]}</span></span>`;
  function blocoCelDest(p) {
    const box = $('[data-cel-dest]'); if (!box) return; if (!p) { box.hidden = true; return; }
    box.hidden = false; box.dataset.id = p.id;
    const apps = (p.apps || []).filter((k) => APP[k]);
    box.innerHTML = `
      <div class="obj" aria-hidden="true"><img src="/img/3d-g/celular.webp" alt=""></div>
      <div class="mil__esq">
        <span class="mil__selo">${p.selo}</span>
        <p class="mil__vel"><b>${p.gb}</b> GB</p>
        <p class="mil__nome">${p.plano} GB do plano + ${p.bonus} GB de bônus</p>
        <p class="mil__txt">Internet de sobra para trabalhar na rua, com ligações ilimitadas e os apps do dia a dia sem gastar a franquia.</p>
        <ul class="mil__info"><li><b>Ligações ilimitadas</b><span>Para qualquer operadora do Brasil</span></li><li><b>800 SMS por mês</b><span>Em cada linha</span></li><li><b>${apps.length} apps sem gastar a internet</b><span>WhatsApp, Instagram, Waze e mais</span></li><li><b>Portabilidade grátis</b><span>Traga o número do seu CNPJ</span></li></ul>
      </div>
      <div class="mil__dir">
        <p class="mil__t">Usar estes apps não gasta a sua internet</p>
        <div class="ops ops--apps">${apps.map(tileApp).join('')}</div>
        <div class="mil__val">${p.de ? `<p class="mil__de">De ${brl(p.de)}</p>` : ''}<div class="cel__preco">${precoCel(p, true)}</div>
        <p class="qtd__tot">${totalCel(p)}</p>
        <div class="cbw">${cbCel(p)}</div>${DY.validadeMovel ? `<p class="mil__valid">Oferta válida até ${DY.validadeMovel}</p>` : ''}</div>
        ${qtdHtml(p, 'd')}
        <div class="mil__bts"><a class="bt bt--ouro" data-ir-cel href="${linkCel(p)}">Quero este plano</a><button type="button" class="bt-mini bt-mini--claro mil__det pc__det" data-det aria-expanded="false">Ver detalhes do plano</button></div>
      </div>
      ${painelDet(`${p.gb} GB por mês`, detCelLista(p), '')}`;
  }
  function desenhaCel(anim) {
    if (!cel) { combo(); return; }
    const lista = DY.vitrineCelular.filter(Boolean);
    const antes = precosCel; precosCel = Object.fromEntries(lista.map((p) => ['c' + p.id, p.preco]));
    const dest = lista.find((p) => p.selo === 'OFERTA DO MÊS') || lista[0];
    blocoCelDest(dest);
    const resto = lista.filter((p) => p !== dest);
    $('.cards', cel).style.setProperty('--n', resto.length);
    $('.cards', cel).innerHTML = resto.map(cardCel).join('');
    tCel.desenhou();
    if (anim) contar(cel, antes);
    const min = Math.min(...DY.planosCnpj.map((p) => p.preco));
    $$('[data-cel-min]').forEach((e) => (e.textContent = brl(min)));
    combo();
  }

  /* combo: o cliente liga/desliga cada serviço, escolhe a conta de luz, o plano de internet e as linhas; o Cashback soma */
  const cmb = { luz: 700, net: '1000', linhas: 1 };
  const CONTAS = [500, 700, 1000, 1500, 3000];
  function combo() {
    const box = $('[data-combo]'); if (!box) return;
    const on = (k) => $(`[data-cmb="${k}"] [data-cmb-on]`, box).checked;
    const planosNet = casa().filter((p) => p.id !== '2000');
    if (!planosNet.find((p) => p.id === cmb.net)) cmb.net = (planosNet.find((p) => p.id === '1000') || planosNet[0]).id;
    const chip = (tipo, v, txt, ativo) => `<button type="button" role="radio" aria-checked="${ativo}" class="cmb__chip${ativo ? ' is-on' : ''}" data-cmb-${tipo}-v="${v}">${txt}</button>`;
    $('[data-cmb-luz]', box).innerHTML = CONTAS.map((v) => chip('luz', v, 'R$ ' + partes(v).i, v === cmb.luz)).join('');
    $('[data-cmb-net]', box).innerHTML = planosNet.map((p) => chip('net', p.id, milhar(p.num) + ' Mega', p.id === cmb.net)).join('');
    const pc = (DY.vitrineCelular || []).find((p) => p.selo === 'OFERTA DO MÊS') || DY.planosCnpj[0];
    const pn = planosNet.find((p) => p.id === cmb.net); const precoNet = pn.opcoes[0].preco;
    const s = DY.energia.simular(cmb.luz);
    const v = { luz: on('luz') && s.elegivel ? s.cashback : 0, net: on('net') ? cb(precoNet, 50) : 0, cel: on('cel') ? DY.cashbackCentavos(c(pc.preco) * cmb.linhas, 100) : 0 };
    ['luz', 'net', 'cel'].forEach((k) => { $(`[data-cmb="${k}"]`, box).classList.toggle('is-on', on(k)); $(`[data-cmb-l-${k}]`, box).classList.toggle('is-off', !on(k)); $(`[data-cb="${k}"]`, box).textContent = DY.brl(v[k]); });
    $('[data-cmb-net-nome]', box).textContent = `Internet ${milhar(pn.num)} Mega`;
    $('[data-cmb-cel-nome]', box).textContent = `Plano de ${pc.gb} GB, no CNPJ`;
    $('[data-cmb-cel-t]', box).textContent = `Celular ${pc.gb} GB, ${cmb.linhas} ${cmb.linhas > 1 ? 'linhas' : 'linha'}`;
    $('[data-cmb-linhas]', box).textContent = cmb.linhas;
    const [menos, mais] = $$('[data-cmb-l]', box); menos.disabled = cmb.linhas <= 1 || !on('cel'); mais.disabled = cmb.linhas >= ESP || !on('cel');
    const totalAntes = +($('[data-cb=total]', box).dataset.v || 0); const total = v.luz + v.net + v.cel;
    const el = $('[data-cb=total]', box); el.dataset.v = total;
    if (temGsap && totalAntes !== total) { const o = { v: totalAntes }; gsap.to(o, { v: total, duration: .6, ease: 'power3.out', onUpdate: () => (el.textContent = DY.brl(Math.round(o.v))) }); } else el.textContent = DY.brl(total);
    $('[data-eco]', box).textContent = DY.brl(s.economiaMes || 0); $('[data-cmb-eco]', box).hidden = !on('luz');
    const qtos = ['luz', 'net', 'cel'].filter(on).length;
    $('[data-cmb-ir]', box).href = `/contratar?origem=combo&servicos=${[on('luz') && 'energia', on('net') && 'internet', on('cel') && 'celular'].filter(Boolean).join(',')}${on('luz') ? '&conta=' + cmb.luz : ''}${on('net') ? '&para=casa&plano=' + cmb.net : ''}${on('cel') ? `&cel=${pc.id}&linhas=${cmb.linhas}` : ''}`;
    const nomes = [on('luz') && `energia solar (conta de R$ ${partes(cmb.luz).i})`, on('net') && `internet de ${milhar(pn.num)} Mega`, on('cel') && `${cmb.linhas} ${cmb.linhas > 1 ? 'linhas' : 'linha'} de celular de ${pc.gb} GB`].filter(Boolean);
    const zap = $('[data-cmb-zap]', box); zap.href = DY.linkWhatsApp(`Olá! Quero montar um combo com ${nomes.join(', ').replace(/, ([^,]*)$/, ' e $1') || 'os serviços da Do Yourself'}.`); zap.target = '_blank'; zap.rel = 'noopener';
    box.classList.toggle('is-vazio', qtos === 0);
  }
  { const box = $('[data-combo]'); if (box) {
    box.addEventListener('change', (e) => { if (e.target.matches('[data-cmb-on]')) combo(); });
    box.addEventListener('click', (e) => {
      const l = e.target.closest('[data-cmb-luz-v]'), n = e.target.closest('[data-cmb-net-v]'), q = e.target.closest('[data-cmb-l]');
      if (l) cmb.luz = +l.dataset.cmbLuzV; else if (n) cmb.net = n.dataset.cmbNetV; else if (q) cmb.linhas = Math.max(1, Math.min(ESP, cmb.linhas + +q.dataset.cmbL)); else return;
      combo();
    });
  } }

  /* WTTx: internet sem fio 4G para empresas. Planos pela franquia, do menor para o maior */
  const wtx_ = $('[data-wtx]'); const tWtx = wtx_ ? trilho(wtx_) : null;
  const zapWtx = (p) => DY.linkWhatsApp(`Olá! Quero o WTTx ${p.gb}GB (internet sem fio) para a minha empresa.`);
  function cardWtx(p) {
    return `<article class="pc pc--wtx" data-id="${p.id}">
      <span class="pc__selo${SELO_ESP.has(p.selo) ? ' pc__selo--esp' : ''}">${p.selo}</span>
      <p class="pc__vel"><b>${p.gb}</b><span>GB</span></p>
      <p class="pc__sub">Franquia mensal · ${p.mbps} Mbps de velocidade</p>
      <div class="pc__op"><p class="pc__op-t">O plano inclui</p><ul class="pc__inc"><li>Modem Wi-Fi com chip</li><li>Sem instalação: é só ligar na tomada</li><li>7 dias para testar a cobertura</li></ul></div>
      <div class="pc__pe">${precoHtml(p.preco, p.id)}
      <div class="cbw">${cbHtml({ plano: `WTTx ${p.gb} GB`, preco: c(p.preco), valor: cb(p.preco, 50), tipo: 'wtx' })}</div>${DY.validadeMovel ? `<p class="pc__val">Oferta válida até ${DY.validadeMovel}</p>` : ''}
      <a class="pc__btn" href="${zapWtx(p)}" target="_blank" rel="noopener">Quero este plano</a>
      ${btDet}</div>
      ${painelDet(`WTTx ${p.gb} GB`, [['Franquia', `${p.gb} GB por mês`], ['Velocidade', `${p.mbps} Mbps`], ['Modem', 'Incluso no plano. Se cancelar, você devolve'], ['Instalação', 'Não precisa: ligue na tomada e navegue'], ['Ativação do chip', 'Em média 48 horas depois de receber'], ['Teste', '7 dias. Se a cobertura não agradar, você devolve sem custo'], ['Suporte', 'Pelo WhatsApp da Do Yourself']], '')}</article>`;
  }
  function desenhaWtx() {
    if (!wtx_) return; const cards = $('.cards', wtx_);
    const lista = [...DY.wttx].sort((a, b) => a.gb - b.gb);
    cards.style.setProperty('--n', lista.length);
    cards.innerHTML = lista.map(cardWtx).join('');
    tWtx.desenhou();
    $$('[data-wtx-min]').forEach((e) => (e.textContent = brl(Math.min(...lista.map((p) => p.preco)))));
  }

  document.addEventListener('dy:planos', () => { desenhaNet(false); desenhaCel(false); });
  desenhaNet(false); desenhaCel(false); desenhaWtx();

  /* ---------- Animações (GSAP + ScrollTrigger) ---------- */
  if (temGsap) {
    document.documentElement.classList.add('gs');
    gsap.registerPlugin(ScrollTrigger);
    // os objetos 3D flutuam devagar: animação do próprio navegador (translate/rotate, em css/home.css),
    // que roda fora do processamento principal e para sozinha fora da tela (.is-fora). Desde 02/12.
    $$('.obj').forEach((o, i) => { o.classList.add('obj--flu'); o.style.setProperty('--fd', 3.2 + (i % 3) * .5 + 's'); if (i % 2) o.classList.add('obj--flu2'); });
    // entrada do topo
    if ($('.topo__cena')) {
    gsap.from('.topo__cena .obj', { y: 60, scale: .85, autoAlpha: 0, duration: 1, stagger: .14, ease: 'back.out(1.6)', delay: .15 });
    gsap.from('.topo__cena .tag', { y: 16, autoAlpha: 0, duration: .6, stagger: .12, ease: 'power3.out', delay: .7 });
    }
    if ($('.topo__cep')) gsap.from('.topo__cep', { y: 30, autoAlpha: 0, duration: .8, ease: 'power3.out', delay: .35 });
    // ao chegar em cada bloco
    // (02/12: sem GSAP. A classe liga uma transição do próprio navegador, que roda fora do processamento principal;
    //  o que já passou da tela também aparece, mesmo num pulo pelo menu. Depois de aparecer, o atributo sai.)
    const sobe = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; const el = e.target; sobe.unobserve(el); el.classList.add('is-in');
      setTimeout(() => { el.removeAttribute('data-sobe'); el.classList.remove('is-in'); }, 950);
    }), { rootMargin: '100000px 0px -14% 0px' });
    $$('[data-sobe]').forEach((el) => sobe.observe(el));
    // o objeto da abertura de cada serviço sobe um pouco com a rolagem
    // (só no computador: no celular e no tablet o efeito ligado à rolagem pesa mais do que enfeita)
    if (matchMedia('(min-width: 1124px) and (hover: hover)').matches) $$('.abre').forEach((a) => { const o = $$('.abre__obj .obj', a); if (o.length) gsap.fromTo(o, { yPercent: 12 }, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: a, start: 'top bottom', end: 'bottom top', scrub: 1 } }); });
    // cards entram em sequência
    $$('.cards').forEach((cs) => ScrollTrigger.create({ trigger: cs, start: 'top 85%', once: true, onEnter: () => gsap.from($$('.pc', cs), { y: 40, autoAlpha: 0, duration: .7, stagger: .08, ease: 'power3.out', clearProps: 'all' }) }));
    addEventListener('load', () => ScrollTrigger.refresh());
    // 03/12: as imagens de baixo carregam só quando chegam perto (loading="lazy"). Se uma delas mudar
    // a altura da página, os gatilhos são recalculados uma vez, quando a página para de crescer.
    let alt = document.documentElement.scrollHeight, esp;
    document.addEventListener('load', (e) => {
      if (e.target.tagName !== 'IMG' || e.target.loading !== 'lazy') return;
      clearTimeout(esp); esp = setTimeout(() => { const h = document.documentElement.scrollHeight; if (h !== alt) { alt = h; ScrollTrigger.refresh(); } }, 300);
    }, true);
  }
})();
/* aviso de cookies (03/12; escolha desde 04/12): canto de baixo à esquerda no computador; embaixo e no centro no tablet e no celular.
   Desde 11/12 igual ao da Nio: só "Entendi", que liga o Google e o Meta Pixel (js/rastreio.js). Antes do toque, só o necessário.
   Guarda só a escolha (dy_cookies = sim; o 'nao' antigo continua valendo para quem recusou antes). */
(() => {
  let escolha = ''; try { escolha = localStorage.getItem('dy_cookies') || ''; } catch (e) { /* navegador sem armazenamento: mostra */ }
  if (escolha === 'sim' || escolha === 'nao' || document.documentElement.classList.contains('pg-contratar')) return;
  const el = document.createElement('div'); el.className = 'ck-aviso'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Aviso de cookies');
  el.innerHTML = '<p>Usamos cookies para melhorar a sua navegação.<br>Leia a <a href="/privacidade#cookies">Política de Privacidade</a>.</p><button type="button" class="ck-aviso__ok" data-ck="sim">Entendi</button>';
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ck]'); if (!b) return;
    try { localStorage.setItem('dy_cookies', b.dataset.ck); } catch (er) { /* */ }
    if (b.dataset.ck === 'sim') window.dispatchEvent(new Event('dy:cookies'));
    el.classList.remove('is-in'); setTimeout(() => el.remove(), 400);
  });
  setTimeout(() => { document.body.append(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in'))); }, 1500);
})();
/* origem: todo link para /contratar leva o serviço, a página e o lugar do clique (menu, barra, seção) */
(() => {
  const lugar = (a) => { if (a.closest('header.nav')) return 'menu'; if (a.closest('.actionbar')) return 'barra'; if (a.closest('footer')) return 'rodape'; const s = a.closest('section'); return (s && (s.id || (s.getAttribute('aria-labelledby') || '').replace(/-h$/, '') || (s.className.split(' ')[0]))) || 'pagina'; };
  const marca = (e) => {
    const a = e.target.closest && e.target.closest('a[href^="/contratar"]'); if (!a) return;
    const q = new URLSearchParams(a.getAttribute('href').split('?')[1] || ''); if (q.get('pagina')) return;
    a.setAttribute('href', DY.linkContratar(Object.fromEntries(q), lugar(a)));
  };
  ['pointerdown', 'focusin', 'click'].forEach((ev) => document.addEventListener(ev, marca, true));
})();
/* menu: clicar num item com submenu abre as opções e nunca sai da página (celular, tablet e desktop).
   No computador, passar o mouse também abre (CSS do kit). O href fica só para quem está sem JavaScript. */
(() => {
  const nav = document.querySelector('header.nav'); if (!nav) return;
  const itens = [...nav.querySelectorAll('.nav__item')].filter((i) => i.querySelector('.nav__menu'));
  const largo = matchMedia('(min-width: 1024px)');
  const link = (i) => i.querySelector('.nav__link');
  const estado = (i, v) => { i.classList.toggle('is-open', v && largo.matches); i.classList.toggle('is-expanded', v && !largo.matches); link(i).setAttribute('aria-expanded', String(v)); };
  const aberto = (i) => i.classList.contains('is-open') || i.classList.contains('is-expanded');
  const fecha = (menos) => itens.forEach((i) => i !== menos && aberto(i) && estado(i, false));
  itens.forEach((i, n) => {
    const m = i.querySelector('.nav__menu'); m.id = m.id || 'menu-' + n;
    const l = link(i); l.setAttribute('role', 'button'); l.setAttribute('aria-expanded', 'false'); l.setAttribute('aria-controls', m.id);
    l.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); l.click(); } });
    // mouse: ao sair do item, o painel fecha, mesmo que tenha sido clicado
    i.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') fecha(i); });
    i.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && largo.matches) { estado(i, false); if (document.activeElement === l) l.blur(); } });
  });
  // captura: passa na frente do kit, que fecharia o menu do celular ao tocar num link
  nav.addEventListener('click', (e) => {
    if (e.target.closest('.nav__toggle')) { fecha(); return; }
    const alvo = e.target.closest('.nav__links .nav__link, .nav__expand'), i = alvo && alvo.closest('.nav__item');
    if (!i || !itens.includes(i) || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); e.stopPropagation();
    const v = !aberto(i); fecha(i); estado(i, v);
    if (!v && largo.matches) link(i).blur();
    if (v && !largo.matches) { const cx = nav.querySelector('.nav__links'); cx.scrollTop += i.getBoundingClientRect().top - cx.getBoundingClientRect().top - 12; }
  }, true);
  document.addEventListener('pointerdown', (e) => { if (largo.matches && !e.target.closest('.nav__item')) fecha(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecha(); });
  largo.addEventListener('change', () => fecha());
  // a setinha do kit vira só desenho: o item inteiro é o botão
  document.addEventListener('DOMContentLoaded', () => nav.querySelectorAll('.nav__expand').forEach((b) => { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }));
})();

/* carrossel de destaques no menu */
document.querySelectorAll('[data-slides]').forEach((m) => {
  const sl = [...m.querySelectorAll('.ms__sl')], pt = m.querySelector('.ms__pontos'); let k = 0, t;
  pt.innerHTML = sl.map(() => '<i></i>').join('');
  const vai = (i) => { k = (i + sl.length) % sl.length; sl.forEach((s, j) => s.classList.toggle('is-on', j === k)); [...pt.children].forEach((p, j) => p.classList.toggle('is-on', j === k)); };
  vai(0);
  const item = m.closest('.nav__item');
  const roda = () => { clearInterval(t); t = setInterval(() => vai(k + 1), 2400); };
  item.addEventListener('mouseenter', () => { vai(0); roda(); }); item.addEventListener('mouseleave', () => clearInterval(t));
  item.addEventListener('focusin', roda);
});

/* "Como funciona a contratação" (11/12, pedido do Gabriel): em zig-zag, um passo por linha, texto e cena lado a lado
   (passo 1 texto à esquerda e cena à direita, passo 2 ao contrário…). No celular, o texto e a cena embaixo.
   O HTML das páginas continua o mesmo (lista de passos + cenas); este trecho monta as linhas a partir dele. */
(() => {
  const raiz = document.querySelector('[data-jornada]'); if (!raiz) return;
  const esq = raiz.querySelector('.jo__esq'), pista = raiz.querySelector('.jo__pista'); if (!esq || !pista) return;
  const passos = [...raiz.querySelectorAll('.jo__p')], cenas = [...raiz.querySelectorAll('.jo__cena')];
  const zz = document.createElement('div'); zz.className = 'cx jz';
  const cab = document.createElement('div'); cab.className = 'jz__cab';
  cab.append(...[...esq.children].filter((c) => !c.matches('ol'))); zz.append(cab);
  passos.forEach((p, k) => {
    const lin = document.createElement('div'); lin.className = 'jz__p' + (k % 2 ? ' jz__p--inv' : '');
    const tx = document.createElement('div'); tx.className = 'jz__tx';
    tx.innerHTML = `<span class="jz__rot">Passo ${k + 1}</span><h3 class="jz__t"><span class="jz__n">${k + 1}</span>${p.querySelector('.jo__t').textContent}</h3>`;
    const d = p.querySelector('p'); if (d) tx.append(d);
    const palco = document.createElement('div'); palco.className = 'jz__palco';
    const c = cenas[k]; if (c) { c.classList.add('is-on'); palco.append(c); }
    lin.append(tx, palco); zz.append(lin);
  });
  const topo = raiz.querySelector('.jo__topo'); if (topo) topo.replaceWith();
  pista.replaceWith(zz);
  // entrada de cada linha ao chegar na tela (o objeto 3D cai no lugar e o cartão sobe)
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, gs = window.gsap && !calmo;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('is-vis');
    if (!gs) return; const c = e.target.querySelector('.jo__cena'); if (!c) return;
    gsap.fromTo(c.querySelectorAll('.jo__obj, .jo__trio'), { y: 40, rotate: -8, autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: .7, ease: 'back.out(1.6)', delay: .15 });
    gsap.fromTo(c.querySelector('.jo__ui'), { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .55, ease: 'power3.out', delay: .25 });
  }), { rootMargin: '0px 0px -12% 0px' });
  zz.querySelectorAll('.jz__p').forEach((l) => io.observe(l));
})();

/* menu: some ao rolar para baixo e volta ao rolar para cima (fica sempre visível no topo da página) */
(() => {
  const nav = document.querySelector('header.nav'); if (!nav) return;
  let ultimo = scrollY, acumulado = 0;
  const mostra = (v) => { nav.classList.toggle('nav--some', !v); document.documentElement.classList.toggle('nav-oculto', !v); };
  // no alto da página a barra fica transparente e mostra a cor do topo; ao rolar, vira vidro translúcido
  const temTopo = !!document.querySelector('main > section.topo');
  const topo = () => nav.classList.toggle('nav--topo', temTopo && scrollY < 8);
  topo();
  addEventListener('scroll', () => {
    topo();
    const y = scrollY, d = y - ultimo; ultimo = y;
    if (nav.classList.contains('is-open') || nav.matches(':focus-within') && d > 0 && nav.querySelector('.nav__item:hover')) return;
    if (y < 140) { acumulado = 0; mostra(true); return; }
    acumulado = Math.sign(d) === Math.sign(acumulado) ? acumulado + d : d;
    if (acumulado > 12) mostra(false); else if (acumulado < -8) mostra(true);
  }, { passive: true });
})();

/* cashback: o selinho abre uma janela que explica, com o valor do plano escolhido */
(() => {
  const j = document.createElement('dialog'); j.className = 'cbm'; j.setAttribute('aria-labelledby', 'cbm-t');
  j.innerHTML = `<div class="cbm__caixa">
    <button type="button" class="cbm__x" aria-label="Fechar" data-cbm-fechar>×</button>
    <img class="cbm__obj" src="/img/3d-g/cashback.webp" alt="">
    <p class="cbm__eyebrow">Cashback, o que é isso?</p>
    <h3 id="cbm-t">Parte do que você paga volta para você via PIX</h3>
    <div class="cbm__txt" data-cbm-txt></div>
    <ol class="cbm__passos" data-cbm-passos></ol>
    <p class="cbm__nota" data-cbm-nota></p>
    <button type="button" class="cbm__ok" data-cbm-fechar>Entendi</button>
  </div>`;
  document.body.append(j);
  const $j = (s) => j.querySelector(s);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.cb'); if (b) {
      const nb = (t) => String(t).replace(/ /g, '\u00a0');
      const d = b.dataset, preco = nb(DY.brl(+d.cbPreco)), valor = nb(DY.brl(+d.cbValor)), n = +d.cbLinhas;
      const cel = d.cbTipo === 'cel', wtx = d.cbTipo === 'wtx';
      const plano = cel ? (n > 1 ? `${n} linhas do plano de ${nb(d.cbPlano)}` : `1 linha do plano de ${nb(d.cbPlano)}`) : `o plano de ${d.cbPlano.replace(/^(\S+) Mega/, (m) => nb(m))}`;
      $j('[data-cbm-txt]').innerHTML = `<p>Se você contratar <b>${plano}</b>, você paga <b class="nw">${preco} por mês</b>, que é o valor da mensalidade.</p>
        <p>${cel ? 'Com o chip ativado' : wtx ? 'Com o chip do modem ativado e o contrato concluído' : 'Depois da instalação, com o contrato concluído'}, você recebe <b class="cbm__v nw">${valor}</b> em forma de <b>Cashback</b>, direto na sua conta, via PIX.</p>`;
      $j('[data-cbm-passos]').innerHTML = `<li><b>Você contrata</b><span>Pelo site, em poucos minutos</span></li>
        ${cel ? `<li><b>${n > 1 ? 'Suas linhas são ativadas' : 'Sua linha é ativada'}</b><span>Com número novo ou com o seu, pela portabilidade</span></li>` : wtx ? '<li><b>Você recebe o modem</b><span>Liga na tomada e o chip é ativado</span></li>' : '<li><b>Sua internet é instalada</b><span>Em até 48 horas, sem custo</span></li>'}
        <li><b>Você recebe ${valor} via PIX</b><span>Em até 7 dias depois ${cel ? 'do chip ativado' : wtx ? 'do chip do modem ativado' : 'da instalação'}</span></li>`;
      $j('[data-cbm-nota]').innerHTML = cel
        ? 'O <b>Cashback</b> é pago uma única vez: o valor de uma mensalidade inteira, por linha contratada.'
        : 'O <b>Cashback</b> é pago uma única vez: 50% de uma mensalidade do plano escolhido.';
      j.showModal();
      if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.fromTo($j('.cbm__caixa'), { y: 30, scale: .96, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: .45, ease: 'back.out(1.6)' });
        gsap.fromTo($j('.cbm__obj'), { y: 20, rotate: -12 }, { y: 0, rotate: 0, duration: .7, ease: 'back.out(2)', delay: .05 });
        gsap.from(j.querySelectorAll('.cbm__passos li'), { x: -14, autoAlpha: 0, duration: .35, stagger: .08, delay: .2 });
      }
      return;
    }
    if (e.target.closest('[data-cbm-fechar]') || e.target === j) j.close();
  });
})();

/* "Wi-Fi" nunca quebra no hífen: um caractere invisível (U+2060) depois dele, nos textos da página */
(() => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
  while ((t = w.nextNode())) if (/Wi-Fi/.test(t.data) && !/SCRIPT|STYLE|TEXTAREA|OPTION/.test(t.parentElement.tagName)) t.data = t.data.replace(/Wi-Fi/g, 'Wi-⁠Fi');
})();
/* rolagem leve: as animações em loop (CSS e cenas em SVG) param quando a seção sai da tela */
(() => {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-fora', !e.isIntersecting)), { rootMargin: '200px 0px' });
  document.querySelectorAll('main > section, main > div > section, footer').forEach((s) => io.observe(s));
})();
