// Volta do Google. Fica fora do app de propósito: o Supabase leria o "access_token" do endereço como se fosse a sessão dele.
(function () {
  var dados = {};
  [location.search.slice(1), location.hash.slice(1)].forEach(function (parte) {
    new URLSearchParams(parte).forEach(function (valor, chave) {
      dados[chave] = valor;
    });
  });
  history.replaceState(null, '', location.pathname);
  var canal = new BroadcastChannel('utifast-google-drive');
  canal.postMessage(dados);
  canal.close();
  document.getElementById('aviso').textContent = 'Pronto. Volte para a janela do UTIfast; esta pode ser fechada.';
  setTimeout(function () {
    window.close();
  }, 300);
})();
