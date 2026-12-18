// ============================================================
//  busca/receber-busca.js — Abre o verbete vindo da busca do hub
//
//  O hub linka resultados assim:
//      grimorio/index.html?item=Bola%20de%20Fogo&busca=fogo
//      calculadora/index.html?item=Palha&de=Golem      (opção "Palha" da raça Golem)
//      poderes/index.html?item=Acólito&secao=origens
//
//  Cada ferramenta inclui este script no fim do <body>:
//      <script src="../busca/receber-busca.js" data-ferramenta="grimorio"></script>
//
//  e ele abre a aba certa, escreve o nome na busca da ferramenta,
//  rola até o verbete e o destaca (ou abre o detalhe, quando existe).
// ============================================================
(function () {
  var params = new URLSearchParams(location.search);
  var item = (params.get('item') || '').trim();
  var termo = (params.get('busca') || '').trim();
  var secao = params.get('secao') || '';
  // "de": raça dona da opção. (Não usa ?raca=, que a Calculadora já usa com o id da raça.)
  var raca = (params.get('de') || '').trim();
  if (!item && !termo) return;

  var script = document.currentScript;
  var ferramenta = script && script.getAttribute('data-ferramenta');

  // ── utilidades ────────────────────────────────────────────
  function norm(t) {
    return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function pausa(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // Repete fn() até devolver algo (ou estourar o tempo).
  function esperar(fn, tempo) {
    var limite = Date.now() + (tempo || 4000);
    return new Promise(function (resolve) {
      (function tentar() {
        var r = null;
        try { r = fn(); } catch (e) { }
        if (r || Date.now() > limite) return resolve(r || null);
        setTimeout(tentar, 120);
      })();
    });
  }

  function visivel(el) { return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }

  function preencher(seletor, valor) {
    var campo = typeof seletor === 'string' ? document.querySelector(seletor) : seletor;
    if (!campo) return null;
    campo.value = valor;
    ['input', 'keyup', 'change'].forEach(function (tipo) {
      campo.dispatchEvent(new Event(tipo, { bubbles: true }));
    });
    return campo;
  }

  // Elemento visível cujo texto é exatamente o nome (ou começa por ele).
  function acharPorTexto(seletor, nome, raiz) {
    var alvo = norm(nome);
    var els = Array.prototype.slice.call((raiz || document).querySelectorAll(seletor)).filter(visivel);
    return els.find(function (el) { return norm(el.textContent) === alvo; }) ||
      els.find(function (el) { return norm(el.textContent).indexOf(alvo) === 0; }) ||
      // título com ícone/emoji antes do nome (ex.: Breves Jornadas)
      els.find(function (el) { var t = norm(el.textContent); return t.length - alvo.length <= 4 && t.slice(-alvo.length) === alvo; }) || null;
  }

  // Menor elemento visível que contém o texto (para destacar opções dentro de um detalhe).
  function acharTextoSolto(nome, raiz) {
    var alvo = norm(nome), melhor = null;
    Array.prototype.forEach.call((raiz || document.body).querySelectorAll('*'), function (el) {
      if (!visivel(el) || /^(SCRIPT|STYLE|HTML|BODY)$/.test(el.tagName)) return;
      var t = norm(el.textContent);
      if (t.indexOf(alvo) === -1 || t.length > alvo.length + 400) return;
      if (!melhor || t.length < norm(melhor.textContent).length) melhor = el;
    });
    return melhor;
  }

  var estiloPronto = false;
  function destacar(el) {
    if (!el) return;
    if (!estiloPronto) {
      estiloPronto = true;
      var st = document.createElement('style');
      st.textContent =
        '@keyframes arsenalDestaque{0%,100%{box-shadow:0 0 0 2px var(--gold-primary,#cc0d0d)}50%{box-shadow:0 0 0 4px var(--gold-primary,#cc0d0d),0 0 18px var(--gold-primary,#cc0d0d)}}' +
        '.arsenal-destaque{animation:arsenalDestaque 1s ease-in-out 3;border-radius:8px;scroll-margin:120px}';
      document.head.appendChild(st);
    }
    el.classList.remove('arsenal-destaque');
    void el.offsetWidth;
    el.classList.add('arsenal-destaque');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { el.classList.remove('arsenal-destaque'); }, 3500);
  }

  function clicar(seletor) {
    var el = typeof seletor === 'string' ? document.querySelector(seletor) : seletor;
    if (el) el.click();
    return el;
  }

  // Busca padrão: escreve no campo, espera o card aparecer e destaca/abre.
  async function buscarEDestacar(opcoes) {
    var campo = await esperar(function () { var c = document.querySelector(opcoes.campo); return visivel(c) || opcoes.campoOculto ? c : null; });
    if (!campo) return null;
    preencher(campo, opcoes.texto || item || termo);
    if (!item) return null;
    var nome = await esperar(function () { return acharPorTexto(opcoes.nome, item); }, 3000);
    if (!nome) return null;
    // parentElement: o próprio título pode ter "card" na classe (ex.: .card-title)
    var card = opcoes.card ? ((nome.parentElement && nome.parentElement.closest(opcoes.card)) || nome) : nome;
    destacar(card);
    if (opcoes.abrir) { await pausa(450); opcoes.abrir(card, nome); }
    return card;
  }

  // Seleciona num <select> a opção cujo texto bate com o nome.
  function escolherOpcao(select, nome) {
    var alvo = norm(nome);
    var opts = Array.prototype.slice.call(select.options);
    var op = opts.find(function (o) { return norm(o.textContent) === alvo; }) ||
      opts.find(function (o) { return norm(o.textContent).indexOf(alvo) === 0; }) ||
      opts.find(function (o) { return norm(o.textContent).indexOf(alvo) > -1; });
    if (!op) return false;
    select.value = op.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    select.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  // ── receitas por ferramenta ───────────────────────────────
  var RECEITAS = {
    grimorio: function () {
      return buscarEDestacar({
        campo: '#search-input', nome: '.spell-card-title', card: '.spell-card',
        abrir: function (card) { card.click(); }
      });
    },

    ameacas: async function () {
      // Livros fora do básico (Bestiário, Jornadas...) só aparecem com a caixa marcada.
      var livro = secao && document.getElementById('db-check-' + secao);
      if (livro && !livro.checked) {
        livro.checked = true;
        livro.dispatchEvent(new Event('change', { bubbles: true }));
        await pausa(250);
      }
      return buscarEDestacar({
        campo: '#search-input', nome: '.card-name', card: '.threat-card',
        abrir: function (card) {
          if (typeof window.showDetail === 'function') window.showDetail(item);
        }
      });
    },

    poderes: async function () {
      var abas = {
        origens: { botao: '#viewOrigensBtn', campo: '#origensSearch' },
        distincoes: { botao: '#viewDistincoesBtn', campo: '#distincoesSearch' }
      };
      var aba = abas[secao] || { botao: '#viewPoderesBtn', campo: '#searchInput' };
      clicar(aba.botao);
      await pausa(200);
      return buscarEDestacar({
        campo: aba.campo,
        nome: '.power-name, .origin-name, .origem-name, .distincao-name, .card-title, h3, h4',
        card: '.power-card, [class*="card"]'
      });
    },

    compendio: async function () {
      // A busca do Compêndio é da raça; a opção (ex.: chassi Palha) é destacada no detalhe.
      var nomeRaca = raca || item;
      var campo = await esperar(function () { return document.querySelector('#search-input'); });
      if (!campo) return;
      preencher(campo, nomeRaca);
      var linha = await esperar(function () { return acharPorTexto('#race-table-body .name-text', nomeRaca); }, 3000);
      if (!linha) return;
      var tr = linha.closest('tr') || linha;
      tr.click();
      if (!raca) {
        // a tabela é redesenhada ao abrir a ficha: destaca a linha nova
        await pausa(250);
        var nova = acharPorTexto('#race-table-body .name-text', nomeRaca);
        destacar((nova && nova.closest('tr')) || tr);
        return;
      }
      var detalhe = document.getElementById('detail-content') || document.body;
      var opcao = await esperar(function () {
        return acharPorTexto('.power-name, h4, b, strong', item, detalhe) || acharTextoSolto(item, detalhe);
      }, 2500);
      var card = opcao && (opcao.closest('.power-card') || opcao);
      if (card) {   // abre os textos em "clique para expandir"
        Array.prototype.forEach.call(card.querySelectorAll('.power-desc, .bonus-message'), function (d) {
          if (!d.classList.contains('short') && !d.classList.contains('expanded')) d.click();
        });
      }
      destacar(card || tr);
    },

    calculadora: async function () {
      var nomeRaca = raca || item || termo;
      var seletorRaca = await esperar(function () { var s = document.getElementById('raca'); return s && s.options.length > 1 ? s : null; });
      if (!seletorRaca) return;
      // Raças de suplementos só entram no seletor com o filtro da fonte marcado.
      var dados = window.RACE_DATA || {};
      var idRaca = Object.keys(dados).find(function (k) { return dados[k] && norm(dados[k].name) === norm(nomeRaca); });
      var tipo = idRaca && dados[idRaca].type;
      var filtro = tipo && tipo !== 'base' && document.querySelector('.race-filter[data-race-type="' + tipo + '"]');
      if (filtro && !filtro.checked) {
        filtro.checked = true;
        filtro.dispatchEvent(new Event('change', { bubbles: true }));
        await pausa(150);
      }
      if (!escolherOpcao(seletorRaca, nomeRaca)) return;
      if (!raca) {
        // Se o termo buscado é uma opção da raça (ex.: "fogo" no Tipo da Herança
        // do Kallyanach), já deixa essa opção escolhida.
        var escolhido = termo && await esperar(function () {
          var selects = Array.prototype.filter.call(document.querySelectorAll('select'), function (sel) { return sel !== seletorRaca && visivel(sel); });
          for (var i = 0; i < selects.length; i++) {
            var op = Array.prototype.find.call(selects[i].options, function (o) {
              var t = norm(o.textContent);
              return o.value && (t === norm(termo) || t.indexOf(norm(termo) + ' ') === 0 || t.indexOf('(' + norm(termo) + ')') > -1);
            });
            if (op) {
              selects[i].value = op.value;
              selects[i].dispatchEvent(new Event('change', { bubbles: true }));
              return selects[i].closest('div') || selects[i];
            }
          }
          return null;
        }, 1500);
        destacar(escolhido || seletorRaca);
        return;
      }
      // Opção da raça: procura um <select> (chassi, herança...) ou checkbox com esse nome.
      var alvo = await esperar(function () {
        var selects = Array.prototype.slice.call(document.querySelectorAll('select')).filter(function (s) { return s !== seletorRaca; });
        for (var i = 0; i < selects.length; i++) {
          var tem = Array.prototype.some.call(selects[i].options, function (o) { return norm(o.textContent) === norm(item) || norm(o.textContent).indexOf(norm(item)) === 0; });
          if (tem) { escolherOpcao(selects[i], item); return selects[i].closest('div') || selects[i]; }
        }
        var label = acharPorTexto('label, .bencao-item, .checklist label', item);
        return label;
      }, 2500);
      if (alvo) {
        var detalhes = alvo.closest('details');
        if (detalhes) detalhes.open = true;
      }
      destacar(alvo || seletorRaca);
    },

    itens: async function () {
      if (secao) {
        var botao = document.querySelector('.filter-btn[data-category="' + secao + '"]');
        if (botao) { botao.click(); await pausa(250); }
      }
      return buscarEDestacar({
        campo: '#searchInput', nome: '.item-name', card: '.item-card',
        abrir: function (card) { card.click(); }
      });
    },

    STR: async function () {
      var querBj = secao === 'bj';
      var estaBj = !!document.getElementById('bjSearchInput');
      if (querBj !== estaBj) {
        clicar('#headerSwitch');
        await esperar(function () { return !!document.getElementById('bjSearchInput') === querBj; }, 2500);
        await pausa(300);
      }
      if (querBj) {
        return buscarEDestacar({
          campo: '#bjSearchInput', nome: '.bj-titulo', card: '.bj-row',
          abrir: function (linha) { if (!linha.classList.contains('open')) linha.click(); }   // mostra o resumo
        });
      }
      // Pergunta da STR: busca pelo começo da pergunta (o texto completo é longo).
      var trechoPergunta = item.split(' · ')[0].slice(0, 60);
      var campo = await esperar(function () { return document.getElementById('searchInput'); });
      if (!campo) return;
      preencher(campo, trechoPergunta);
      var artigo = await esperar(function () {
        return Array.prototype.find.call(document.querySelectorAll('.searchable'), function (a) {
          return visivel(a) && norm(a.textContent).indexOf(norm(trechoPergunta)) > -1;
        });
      }, 3000);
      destacar(artigo);
    },

    parceiros: function () {
      return buscarEDestacar({ campo: '#searchInput', nome: '.entry-name', card: '.entry-card' });
    },

    perigos: async function () {
      var diversos = secao === 'diversos';
      clicar('.modo-btn[data-modo="' + (diversos ? 'diversos' : 'complexos') + '"]');
      await pausa(200);
      return buscarEDestacar({
        campo: diversos ? '#busca-diversos' : '#busca',
        nome: diversos ? '#perigos-diversos-container h5, #perigos-diversos-container .card-title, #perigos-diversos-container strong'
          : '.perigo-card .card-title',
        card: diversos ? '.card, [class*="card"]' : '.perigo-card'
      });
    },

    libertacao: async function () {
      var botoes = { estabelecimentos: '#abrirCatalogoEstabs', npcs: '#abrirCatalogoNpcs' };
      if (!botoes[secao]) {
        destacar(document.getElementById('custom-missions-board'));
        return;
      }
      clicar(botoes[secao]);
      await pausa(250);
      var campo = await esperar(function () { var c = document.getElementById('catalogo-search'); return visivel(c) ? c : null; });
      if (!campo) return;
      preencher(campo, item);
      var lista = document.getElementById('catalogo-modal-list');
      var achado = await esperar(function () { return acharTextoSolto(item, lista); }, 2000);
      var bloco = achado && achado.parentElement;
      destacar(bloco && bloco !== lista ? bloco : achado);
    }
  };

  // Sem receita: escreve o termo no primeiro campo de busca visível.
  function receitaGenerica() {
    var campo = Array.prototype.find.call(document.querySelectorAll('input[type="text"], input[type="search"], input:not([type])'), function (c) {
      return visivel(c) && /busc|pesquis|search|filtr/i.test((c.id || '') + ' ' + (c.placeholder || ''));
    });
    if (campo) preencher(campo, item || termo);
  }

  function iniciar() {
    // Dá um tempo para a ferramenta montar a lista inicial.
    setTimeout(function () {
      var receita = RECEITAS[ferramenta] || receitaGenerica;
      Promise.resolve().then(receita).catch(function (e) { console.warn('[receber-busca]', e); });
    }, 300);
  }

  if (document.readyState === 'complete') iniciar();
  else window.addEventListener('load', iniciar);
})();
