/* Do Yourself — Google Tag Manager e Meta Pixel (desde 04/12/2026)
   - Só no domínio oficial (doyourself.digital): no Vercel e na cópia local nada é carregado.
   - Só depois que a pessoa aceita os cookies (aviso em js/home.js; escolha guardada em dy_cookies = 'sim' | 'nao').
   - Eventos sem dado pessoal: nunca nome, telefone, e-mail, CPF, CNPJ ou endereço. */
(function () {
  var GTM = 'GTM-NTK9F5CT', PIXEL = '1887731419091642';
  var oficial = /(^|\.)doyourself\.digital$/.test(location.hostname);
  var ligado = false;
  window.dataLayer = window.dataLayer || [];

  function aceitou() { try { return localStorage.getItem('dy_cookies') === 'sim'; } catch (e) { return false; } }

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

  /* Evento do site: vai para o Google (dataLayer) e para o Meta (fbq). Nunca dado pessoal.
     id (opcional): o número do pedido, usado como eventID no Meta para casar com o mesmo evento
     mandado pelo servidor (API de Conversões, em api/pedido.php) e não contar duas vezes. */
  var META = { whatsapp: 'Contact', inicio_contratacao: 'InitiateCheckout', pedido: 'Lead', cep: 'FindLocation' };
  var META_PROPRIO = { etapa: 'EtapaContratar', saida_oferta: 'SaidaOferta', saida_whatsapp: 'SaidaWhatsApp' };
  window.dyEvento = function (nome, dados, id) {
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

  // O aviso de cookies avisa quando a pessoa aceita
  window.addEventListener('dy:cookies', function () { marca(); liga(); });
  liga();
})();
