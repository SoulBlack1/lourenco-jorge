/*
 * Tema claro ou escuro antes da primeira pintura, para a tela não piscar. Fica em arquivo próprio
 * porque a proteção de conteúdo (vercel.json) não aceita script dentro da página.
 * A troca com o app aberto é em src/lib/aparencia.ts; a chave e as cores são as mesmas (aparencia.test.ts confere).
 */
(function () {
  var escolha = null;
  try {
    escolha = window.localStorage.getItem('lourenco-jorge:tema');
  } catch (e) {
    // Sem armazenamento: segue o aparelho.
  }
  var escuro = escolha === 'escuro' || (escolha !== 'claro' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-tema', escuro ? 'escuro' : 'claro');
  var barra = document.querySelector('meta[name="theme-color"]');
  if (barra) barra.setAttribute('content', escuro ? '#0a2e2b' : '#0b5f5a');
})();
