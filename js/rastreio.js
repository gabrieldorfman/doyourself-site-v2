/* Do Yourself — Google Tag Manager e Meta Pixel (desde 04/12/2026)
   - Só no domínio oficial (doyourself.digital): no Vercel e na cópia local nada é carregado nem contado.
   - Contagem anônima própria (/api/evento, painel › Monitoramento) sempre; Google e Meta só depois do aceite.
   - Google e Meta: só depois que a pessoa aceita os cookies (aviso em js/home.js; escolha guardada em dy_cookies = 'sim' | 'nao').
   - Eventos sem dado pessoal: nunca nome, telefone, e-mail, CPF, CNPJ ou endereço. */
(function () {
  var GTM = 'GTM-NTK9F5CT', PIXEL = '1887731419091642';
  var oficial = /(^|\.)doyourself\.digital$/.test(location.hostname);
  var ligado = false;
  window.dataLayer = window.dataLayer || [];

  function aceitou() { try { return localStorage.getItem('dy_cookies') === 'sim'; } catch (e) { return false; } }

  /* Origem da visita (05/12): de onde a pessoa chegou (UTMs do anúncio, se veio com gclid/fbclid — só "sim",
     nunca o código —, o site que mandou para cá e a página de entrada). Fica só neste navegador
     (localStorage dy_origem, 30 dias) e vai para o nosso banco apenas junto com o pedido (js/contratar.js).
     Vale a última origem que não foi "direto": quem veio do anúncio e voltou depois digitando o endereço continua do anúncio. */
  (function () {
    try {
      var q = new URLSearchParams(location.search), o = {}, agora = Date.now();
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
        var v = q.get(k); if (v) o[k] = v.slice(0, 100);
      });
      if (q.get('gclid')) o.gclid = 'sim';
      if (q.get('fbclid')) o.fbclid = 'sim';
      try { var r = new URL(document.referrer); if (r.host && r.host.replace(/^www\./, '') !== location.host.replace(/^www\./, '')) o.ref = r.host.slice(0, 80); } catch (e) { /* sem referrer */ }
      var velho = JSON.parse(localStorage.getItem('dy_origem') || 'null');
      if (velho && agora - velho.t > 30 * 864e5) velho = null;
      if (Object.keys(o).length || !velho) {
        o.entrada = location.pathname.slice(0, 80); o.t = agora; o.primeira = velho ? velho.primeira : agora;
        localStorage.setItem('dy_origem', JSON.stringify(o));
      }
    } catch (e) { /* navegador sem armazenamento */ }
  })();
  window.dyOrigem = function () { try { return JSON.parse(localStorage.getItem('dy_origem') || 'null'); } catch (e) { return null; } };

  /* Avisa o servidor que a pessoa aceitou (cookie dy_ck, 05/12). O api/pedido.php só manda o Lead para o
     Meta (API de Conversões) com esse aceite, mesmo quando um bloqueador de anúncios barra o pixel. */
  function marca() {
    document.cookie = aceitou()
      ? 'dy_ck=sim; path=/; max-age=31536000; SameSite=Lax; Secure'
      : 'dy_ck=; path=/; max-age=0; SameSite=Lax; Secure';
  }
  marca();

  function liga() {
    if (ligado || !oficial || !aceitou()) return;
    ligado = true;
    // Google Tag Manager
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM;
    document.head.appendChild(g);
    // Meta Pixel
    /* eslint-disable */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', PIXEL);
    window.fbq('track', 'PageView');
    // Página de produto ou de plano (05/12): ViewContent com o serviço, para públicos e anúncios no Meta
    var cat = (location.pathname.match(/^\/(energia|internet|celular|combo|cashback)(\/|\.html|$)/) || [])[1];
    if (cat) window.fbq('track', 'ViewContent', { content_category: cat, content_name: location.pathname });
  }

  /* Contagem anônima para o painel (Monitoramento, 05/12/2026): página aberta, primeiro clique e os mesmos
     acontecimentos do dyEvento vão para o nosso servidor (/api/evento), com ou sem aceite dos cookies.
     Sem dado pessoal e sem IP: só um código aleatório da visita (sessionStorage, some ao fechar a aba),
     se é a primeira visita neste navegador, o tipo de aparelho e de onde a pessoa chegou (dy_origem). */
  var fila = [], timer = 0, visita = '', nova = 0;
  try {
    visita = sessionStorage.getItem('dy_visita') || '';
    if (!visita) {
      visita = (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 12);
      sessionStorage.setItem('dy_visita', visita);
      if (!localStorage.getItem('dy_ja_veio')) { nova = 1; localStorage.setItem('dy_ja_veio', '1'); }
      sessionStorage.setItem('dy_visita_nova', String(nova));
    } else nova = +(sessionStorage.getItem('dy_visita_nova') || 0);
  } catch (e) { visita = ''; }
  function aparelho() { var w = window.innerWidth || 1200; return w < 620 ? 'celular' : w < 1124 ? 'tablet' : 'computador'; }
  function envia() {
    clearTimeout(timer); timer = 0;
    if (!fila.length || !visita) return;
    var o = window.dyOrigem() || {}, lote = fila.splice(0, 25);
    var corpo = JSON.stringify({ v: visita, n: nova, a: aparelho(), o: { utm_source: o.utm_source, utm_medium: o.utm_medium, utm_campaign: o.utm_campaign, utm_term: o.utm_term, utm_content: o.utm_content, gclid: o.gclid, fbclid: o.fbclid, ref: o.ref }, e: lote });
    try {
      if (!(navigator.sendBeacon && navigator.sendBeacon('/api/evento', corpo)))
        fetch('/api/evento', { method: 'POST', body: corpo, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(function () {});
    } catch (e) { /* sem rede */ }
    if (fila.length) envia();
  }
  function conta(nome, dados, id) {
    if (!oficial || !visita) return;
    var d = {}, x = dados || {};
    ['servico', 'acao', 'etapa', 'servicos', 'fibra', 'motivo', 'uf', 'cidade', 'bairro'].forEach(function (k) { if (x[k] != null && x[k] !== '') d[k] = String(x[k]); });
    fila.push({ t: nome, p: location.pathname, d: d, id: id ? String(id) : undefined });
    if (nome === 'pedido' || nome === 'whatsapp' || nome.indexOf('saida') === 0) envia();
    else if (!timer) timer = setTimeout(envia, 2000);
  }
  conta('pagina');
  var clicou = false;
  document.addEventListener('click', function (e) {
    if (clicou || !(e.target.closest && e.target.closest('a, button, [role="button"], input, select, label'))) return;
    clicou = true; conta('clique');
  }, true);
  window.addEventListener('pagehide', envia);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') envia(); });

  /* Evento do site: vai para o Google (dataLayer) e para o Meta (fbq). Nunca dado pessoal.
     id (opcional): o número do pedido, usado como eventID no Meta para casar com o mesmo evento
     mandado pelo servidor (API de Conversões, em api/pedido.php) e não contar duas vezes. */
  var META = { whatsapp: 'Contact', inicio_contratacao: 'InitiateCheckout', pedido: 'Lead', cep: 'FindLocation' };
  var META_PROPRIO = { etapa: 'EtapaContratar', saida_oferta: 'SaidaOferta', saida_whatsapp: 'SaidaWhatsApp', interesse: 'Interesse' };
  window.dyEvento = function (nome, dados, id) {
    conta(nome, dados, id);
    if (!oficial || !aceitou()) return;
    liga();
    var d = dados || {};
    window.dataLayer.push(Object.assign({ event: 'dy_' + nome }, d));
    if (!window.fbq) return;
    var op = id ? { eventID: String(id) } : undefined;
    if (META[nome]) window.fbq('track', META[nome], d, op);
    else if (META_PROPRIO[nome]) window.fbq('trackCustom', META_PROPRIO[nome], d, op);
  };

  // Clique em qualquer botão de WhatsApp
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"], a[href*="api.whatsapp.com"]');
    if (a) window.dyEvento('whatsapp', { pagina: location.pathname });
  }, true);

  /* Interesse por serviço (05/12): dy_interesse { servico, acao: 'viu' | 'clicou' }, uma vez de cada por página.
     - Na home: 'viu' quando a pessoa fica 3 s parada numa seção do serviço (não conta quem só passa rolando);
       'clicou' quando aperta qualquer botão ou link dentro dela.
     - Em todas as páginas: clique num link para a /cobertura conta como servico 'cobertura'. */
  var SECOES = [
    ['.svc--luz, .ata--luz', 'energia'],
    ['.svc--net, .net-planos, .porque--net, .ata--net', 'internet'],
    ['.svc--emp, .emp-planos, .porque--emp, .ata--emp', 'internet_empresa'],
    ['.svc--wtx, .wtx-planos, .porque--wtx', 'wttx'],
    ['.svc--cel, .cel-planos, .porque--cel, .ata--cel', 'celular'],
    ['.combo, .ata--combo', 'combo']
  ];
  var feito = {};
  function interesse(servico, acao) {
    var k = servico + ':' + acao;
    if (feito[k] || !window.dyEvento) return;
    feito[k] = 1;
    window.dyEvento('interesse', { servico: servico, acao: acao, pagina: location.pathname });
  }
  function secoes() {
    var home = location.pathname === '/' || /^\/index(\.html)?$/.test(location.pathname);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a, button');
      if (!a) return;
      if (/^\/cobertura(\/|\.html|$)/.test(a.getAttribute('href') || '')) interesse('cobertura', 'clicou');
      if (!home) return;
      for (var i = 0; i < SECOES.length; i++) if (a.closest(SECOES[i][0])) { interesse(SECOES[i][1], 'clicou'); break; }
    }, true);
    if (!home || !('IntersectionObserver' in window)) return;
    // Conta só a seção que está no meio da tela (faixa central), parada por 3 s.
    var tempo = [];
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var el = en.target, i = +el.dataset.dyN;
        clearTimeout(tempo[i]);
        if (en.isIntersecting) tempo[i] = setTimeout(function () { interesse(el.dataset.dyServ, 'viu'); }, 3000);
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    var n = 0;
    SECOES.forEach(function (p) {
      [].forEach.call(document.querySelectorAll(p[0]), function (el) {
        if (el.classList.contains('ata')) return; // cartão de atalho: só conta o clique
        el.dataset.dyServ = p[1]; el.dataset.dyN = n++; io.observe(el);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', secoes); else secoes();

  // O aviso de cookies avisa quando a pessoa aceita
  window.addEventListener('dy:cookies', function () { marca(); liga(); });
  liga();
})();
