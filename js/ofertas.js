/* /ofertas (rodada 2, 10/12/2026)
   O visitante digita CEP e número no formulário de sempre (form[data-cep="ofertas"]; o home.js valida e manda o
   evento dy:cep em vez de ir para o /contratar). Aqui: ViaCEP dá o estado, /api/cobertura dá a fibra
   (sim / nao / talvez) e a página mostra as seções de planos do estado (desenhadas pelo home.js, com os preços do
   config.js). Os botões "Quero" seguem direto para o /contratar com o CEP e o número (sem reabrir o painel de CEP)
   e levam junto as UTMs da chegada. Também abre sozinha com ?cep=00000-000&numero=120 (anúncios). */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const res = $('[data-of-res]'), form = $('form[data-cep="ofertas"]');
  if (!res || !form || !window.DY) return;
  const q = new URLSearchParams(location.search);
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const so = (s) => String(s || '').replace(/\D/g, '');
  const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  let atual = null; // { cep, numero }

  const cobertura = async (cep, numero) => { // a mesma regra do /contratar (js/pedido.js): sem resposta, fica "a confirmar"
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch('/api/cobertura?cep=' + so(cep) + '&numero=' + encodeURIComponent(numero), { cache: 'no-store', signal: ctl.signal });
      clearTimeout(t);
      const j = await r.json();
      return j && (j.r === 'sim' || j.r === 'nao') ? j.r : 'talvez';
    } catch (e) { return 'talvez'; }
  };
  const endereco = async (cep) => {
    try { const r = await (await fetch(`https://viacep.com.br/ws/${so(cep)}/json/`)).json(); return r && !r.erro ? r : null; } catch (e) { return null; }
  };
  const mostra = (tipo, on) => $$(`[data-of="${tipo}"]`).forEach((s) => { s.hidden = !on; });
  const MSG = {
    sim: 'A internet fibra chega no seu endereço. Veja abaixo os planos e os preços do seu estado.',
    nao: 'Ainda não temos fibra no seu endereço. Veja a internet sem fio (WTTx), o desconto na conta de luz e o celular.',
    talvez: 'A fibra no seu número é confirmada no WhatsApp, antes de qualquer contrato.',
  };

  async function consulta(cep, numero) {
    const bt = $('.cep__btn', form); if (bt) bt.disabled = true;
    const tEnd = $('[data-of-end]', res), tMsg = $('[data-of-msg]', res), tLuz = $('[data-of-luz]', res);
    res.hidden = false; tEnd.textContent = 'Consultando o seu endereço…'; tMsg.textContent = ''; tLuz.hidden = true;
    ['fibra', 'wttx', 'energia', 'celular'].forEach((t) => mostra(t, false));
    res.scrollIntoView({ behavior: suave, block: 'start' });
    const [e, fibra] = await Promise.all([endereco(cep), cobertura(cep, numero)]);
    if (bt) bt.disabled = false;
    if (!e) {
      atual = null; tEnd.textContent = 'Não encontramos esse CEP';
      tMsg.textContent = 'Confira os números ou use "Não sei meu CEP". Se preferir, fale com a gente no WhatsApp.';
      return;
    }
    const uf = e.uf;
    atual = { cep: so(cep).replace(/^(\d{5})/, '$1-'), numero };
    tEnd.textContent = [e.logradouro && `${e.logradouro}, ${numero}`, e.bairro, `${e.localidade} – ${uf}`].filter(Boolean).join(' · ');
    const luz = DY.energia.temUF(uf);
    tMsg.textContent = fibra === 'nao' && !luz ? 'Ainda não temos fibra no seu endereço. Veja a internet sem fio (WTTx) e o celular.' : MSG[fibra];
    tLuz.hidden = luz; if (!luz) tLuz.textContent = DY.semEnergia(uf);
    mostra('fibra', fibra !== 'nao'); mostra('wttx', fibra === 'nao'); mostra('energia', luz); mostra('celular', true);
    $('[data-of-zap]', res).href = DY.linkWhatsApp(`Olá! Vi as ofertas do meu CEP (${e.localidade} – ${uf}) no site e quero saber mais.`);
    // os preços passam a ser os do estado do CEP (o home.js redesenha os cards no evento dy:planos)
    DY.localDoCep = true; DY.cidade = e.localidade; DY.salvarLocal(uf, e.localidade); DY.definirPlanos({ uf });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    $$('main [data-sobe]').forEach((x) => x.classList.add('is-in'));
    if (window.dyEvento) window.dyEvento('cep', { fibra, uf, cidade: e.localidade, bairro: e.bairro || '', pagina: 'ofertas' });
    $('.of-res__caixa', res).focus({ preventScroll: true });
  }

  form.addEventListener('dy:cep', (ev) => consulta(ev.detail.cep, ev.detail.numero));

  // "Quero este plano" e afins: direto para o /contratar com CEP, número e as UTMs da chegada (o home.js já pôs pagina e botao)
  const completa = (ev) => {
    const a = ev.target.closest && ev.target.closest('main a[href^="/contratar"]');
    if (!a || !atual) return;
    const [rota, busca] = a.getAttribute('href').split('?'), u = new URLSearchParams(busca || '');
    u.set('cep', atual.cep); u.set('numero', atual.numero);
    UTM.forEach((k) => { const v = q.get(k); if (v && !u.get(k)) u.set(k, v); });
    a.setAttribute('href', rota + '?' + u.toString().replace(/%2F/g, '/').replace(/%2C/g, ','));
    a.setAttribute('data-direto', '');
  };
  ['pointerdown', 'focusin', 'click'].forEach((t) => document.addEventListener(t, completa, true));

  // nesta página, "Ver ofertas do meu CEP" (menu) e "Trocar o endereço" só levam ao formulário
  const aoForm = (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href="/ofertas"], [data-of-trocar]'); if (!a) return;
    ev.preventDefault();
    $('#cep').scrollIntoView({ behavior: suave, block: 'center' });
    const inp = $('input[name="cep"]', form); if (inp) setTimeout(() => inp.focus({ preventScroll: true }), 300);
  };
  document.addEventListener('click', aoForm);

  // link de anúncio com o endereço: ?cep=00000-000&numero=120
  const c0 = so(q.get('cep')), n0 = (q.get('numero') || '').trim().slice(0, 6);
  if (c0.length === 8 && n0) {
    const ic = $('input[name="cep"]', form), inum = $('input[name="numero"]', form);
    if (ic) ic.value = c0.replace(/^(\d{5})/, '$1-'); if (inum) inum.value = n0;
    [ic, inum].forEach((x) => x && x.dispatchEvent(new Event('input', { bubbles: true }))); // o rótulo sobe, como ao digitar
    consulta(c0, n0).then(() => setTimeout(() => res.scrollIntoView({ behavior: suave, block: 'start' }), 200));
  }
})();
