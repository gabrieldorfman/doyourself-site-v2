/* /links (rodada 2, 10/12/2026): a página funciona sem JavaScript; aqui só o que é a mais.
   1) WhatsApp com a mensagem pronta (data-zap, como no resto do site).
   2) Preços e validade lidos do config.js (o HTML já traz os do Paraná).
   3) Na bio do Facebook (doyourself.digital/links?utm_source=facebook), os botões passam a levar utm_source=facebook.
   4) Um evento por clique: dy_link_clique { botao }, também no WhatsApp (enviado antes de sair da página). */
(() => {
  if (!window.DY) return;
  const $$ = (s) => [...document.querySelectorAll(s)];
  $$('a[data-zap]').forEach((a) => { a.href = DY.linkWhatsApp(a.dataset.zap); a.target = '_blank'; a.rel = 'noopener'; });
  try {
    const casa = DY.catalogo.casa[DY.blocoInternet(DY.uf)].filter((p) => p.id !== '2000');
    const net = Math.min(...casa.map((p) => p.opcoes[0].preco));
    const cel = Math.min(...DY.planosCnpj.map((p) => p.preco));
    const mil = casa.find((p) => p.id === '1000');
    const real = (v) => DY.brl(Math.round(v * 100));
    $$('[data-lk-net]').forEach((e) => (e.textContent = real(net)));
    if (isFinite(cel)) $$('[data-lk-cel]').forEach((e) => (e.textContent = real(cel)));
    if (mil) $$('[data-lk-mil]').forEach((e) => (e.textContent = real(mil.opcoes[0].preco)));
    $$('[data-lk-val]').forEach((e) => (e.textContent = DY.validadeOferta));
  } catch (e) { /* fica o texto do HTML */ }
  if (new URLSearchParams(location.search).get('utm_source') === 'facebook') {
    $$('a.lk-bt').forEach((a) => { const u = new URL(a.href); u.searchParams.set('utm_source', 'facebook'); a.href = u.pathname + u.search; });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[data-lk]');
    if (a && window.dyEvento) window.dyEvento('link_clique', { botao: a.dataset.lk, pagina: 'links' });
  });
})();
