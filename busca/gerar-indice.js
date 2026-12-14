#!/usr/bin/env node
// ============================================================
//  busca/gerar-indice.js — Gera o índice da busca global do hub
//
//  Uso (na raiz do projeto):
//      node busca/gerar-indice.js
//
//  Lê os bancos de dados das ferramentas (spells_db.js, ameacas_db.js,
//  data.js dos poderes, itens etc.), extrai cada registro (nome + texto)
//  e grava busca/indice-busca.js, que o index.html do hub carrega
//  sob demanda quando o usuário digita na busca.
//
//  Rode de novo sempre que atualizar algum banco de dados.
//  Para incluir uma ferramenta nova, adicione-a em FERRAMENTAS abaixo.
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.resolve(__dirname, '..');
const SAIDA = path.join(__dirname, 'indice-busca.js');

// ── Raças e suas tabelas de variantes (usadas pelo Compêndio e pela Calculadora)
const ARQUIVOS_RACAS = ['calculadora/racas.js', 'calculadora/racas_dragaobrasil.js'];
const GLOBAIS_RACAS = [
  { nome: 'RACE_DATA', rotulo: 'Raça' },
  { nome: 'GOLEM_CHASSI', rotulo: 'Golem › Chassi', raca: 'Golem' },
  { nome: 'GOLEM_FONTES', rotulo: 'Golem › Fonte de Energia', chaveComoTitulo: true, raca: 'Golem' },
  { nome: 'GOLEM_MARAVILHAS', rotulo: 'Golem › Maravilha Mecânica', raca: 'Golem' },
  { nome: 'SURAGEL_HERANCAS', rotulo: 'Suraggel › Herança', chaveComoTitulo: true, raca: 'Suraggel - Aggelus' },
  { nome: 'KALLYANACH_BENCAOS', rotulo: 'Kallyanach › Bênção', raca: 'Kallyanach (Ameaças)' },
  { nome: 'VAMPIRO_BENCAOS', rotulo: 'Vampiro › Bênção', raca: 'Vampiro' },
  { nome: 'ABERRANT_MUTATIONS', rotulo: 'Aberrante › Mutação', raca: 'Aberrante (Ghanor)' },
  { nome: 'KOBOLD_TALENTS', rotulo: 'Kobolds › Talento de Bando', raca: 'Kobolds (Ameaças)' },
  { nome: 'MOREAU_HERANCAS', rotulo: 'Moreau › Herança', chaveComoTitulo: true, raca: 'Moreau (Ameaças)' },
  { nome: 'DUENDE_PRESENTES', rotulo: 'Duende › Presente', raca: 'Duende (Herois de Arton)' },
  { nome: 'QAREEN_ELEMENTOS', rotulo: 'Qareen › Elemento', raca: 'Qareen' },
  { nome: 'FEERICO_BENCAOS', rotulo: 'Feérico › Bênção', raca: 'Feérico' },
  { nome: 'QAREEN_UBANERI_LINHAGENS', rotulo: 'Qareen Ubaneri › Linhagem', raca: 'Qareen Ubaneri' },
  { nome: 'LICANTROPO_TIPOS', rotulo: 'Licantropo › Tipo', raca: 'Licantropo' }
];

// ── Ferramentas indexadas ──────────────────────────────────────
// arquivos: carregados juntos, na ordem, no mesmo contexto.
// globais:  variáveis globais que contêm os dados. "rotulo" aparece
//           como categoria no resultado. Opcionais:
//             titulo: campo com o nome do registro (padrão: name/nome/titulo...)
//             secao: aba da ferramenta onde o registro aparece (vai no link)
//             raca:  raça dona da opção (Golem, Kallyanach...), para o link
//                    abrir a raça e destacar a opção
//             nome pode ser um caminho: 'CANDEHSSA_DB.npcs'
//             chaveComoTitulo: num mapa { 'Nome': {...} }, usa a chave como nome
//                     quando o objeto não tem campo de nome
//             filhos: campo de uma lista que deve virar registros próprios
//                     (ex.: cada edição da STR guarda vários "artigos").
const FERRAMENTAS = [
  {
    id: 'grimorio', nome: 'Grimório', href: 'grimorio/index.html',
    arquivos: ['grimorio/spells_db.js'],
    globais: [{ nome: 'SPELLS_DB', rotulo: 'Magia', titulo: 'n' }]
  },
  {
    id: 'ameacas', nome: 'Ameaças', href: 'ameacas/index.html',
    arquivos: ['ameacas/db/ameacas_db.js', 'ameacas/db/bestiario.js', 'ameacas/db/dragaobrasil.js',
      'ameacas/db/duelo_dragoes.js', 'ameacas/db/guerra.js', 'ameacas/db/jornadas.js'],
    globais: [
      // secao = livro: o link marca a caixa db-check-<secao> no Ameaças
      { nome: 'AMEACAS_DB', rotulo: 'Ameaças de Arton', secao: 'geral' },
      { nome: 'BESTIARIO_DB', rotulo: 'Bestiário de Arton', secao: 'bestiario' },
      { nome: 'dragaobrasil_db', rotulo: 'Dragão Brasil', secao: 'dragao-brasil' },
      { nome: 'DUELO_DRAGOES_DB', rotulo: 'Duelo de Dragões', secao: 'duelo-dragoes' },
      { nome: 'GUERRA_DB', rotulo: 'Guerra', secao: 'guerra' },
      { nome: 'JORNADAS_DB', rotulo: 'Jornadas', secao: 'jornadas' }
    ]
  },
  {
    id: 'poderes', nome: 'Origens, Poderes e Distinções', href: 'poderes/index.html',
    arquivos: ['poderes/js/data.js', 'poderes/js/origens.js', 'poderes/js/distincoes-data.js',
      'poderes/js/classes-data.js', 'poderes/js/classes-db-data.js', 'poderes/js/classes-db-base-data.js'],
    globais: [
      { nome: 'powersData', rotulo: 'Poder' },
      { nome: 'origensData', rotulo: 'Origem', secao: 'origens' },
      { nome: 'distincoesData', rotulo: 'Distinção', secao: 'distincoes' },
      { nome: 'classesData', rotulo: 'Classe' },
      { nome: 'classesDbPowers', rotulo: 'Poder de classe (DB)' },
      { nome: 'classesDbBasePowers', rotulo: 'Poder de classe' }
    ]
  },
  {
    id: 'compendio', nome: 'Compêndio de Arton', href: 'compendio/index.html',
    arquivos: ARQUIVOS_RACAS,
    globais: GLOBAIS_RACAS
  },
  {
    id: 'calculadora', nome: 'Calc. Atributos', href: 'calculadora/index.html',
    arquivos: ARQUIVOS_RACAS,
    globais: GLOBAIS_RACAS
  },
  {
    id: 'itens', nome: 'Inventário', href: 'itens/index.html',
    arquivos: ['itens/data/itens.js', 'itens/data/armas.js', 'itens/data/armaduras.js',
      'itens/data/itensmagicos.js', 'itens/data/encantamentos.js', 'itens/data/modificacoes.js',
      'itens/data/maldicao.js', 'itens/data/culinaria.js'],
    globais: [
      { nome: 'itensData', rotulo: 'Item' },
      { nome: 'armasData', rotulo: 'Arma' },
      { nome: 'armadurasData', rotulo: 'Armadura' },
      { nome: 'itensMagicosData', rotulo: 'Item mágico' },
      { nome: 'enchantmentosData', rotulo: 'Encanto', secao: 'encantamento' },
      { nome: 'modificacoesData', rotulo: 'Melhoria', secao: 'Item Superior' },
      { nome: 'maldicaoData', rotulo: 'Maldição', secao: 'Maldição' },
      { nome: 'culinariaData', rotulo: 'Culinária', secao: 'Culinária' }
    ]
  },
  {
    id: 'str', nome: 'STR | Breves Jornadas', href: 'STR/index.html',
    arquivos: ['STR/database.js', 'STR/breves_jornadas.js'],
    globais: [
      { nome: 'DATABASE', rotulo: 'Seção de Regras', filhos: 'artigos', secao: 'str' },
      { nome: 'BJ_DATABASE', rotulo: 'Breves Jornadas', secao: 'bj' }
    ]
  },
  {
    id: 'parceiros', nome: 'Montarias e Parceiros', href: 'parceiros/index.html',
    arquivos: ['parceiros/parceiros.js'],
    globais: [{ nome: 'parceirosData', rotulo: 'Parceiro' }]
  },
  {
    id: 'perigos', nome: 'Perigos Complexos & Diversos', href: 'perigos/index.html',
    arquivos: ['perigos/script.js', 'perigos/perigos-diversos.js'],
    globais: [
      { nome: 'perigos', rotulo: 'Perigo complexo', secao: 'complexos' },
      { nome: 'perigosDiversos', rotulo: 'Perigo diverso', secao: 'diversos' }
    ]
  },
  {
    id: 'libertacao', nome: 'Ajuda Libertação', href: 'libertacao/index.html',
    arquivos: ['libertacao/data-candehssa.js'],
    globais: [
      { nome: 'CANDEHSSA_DB.estabelecimentos', rotulo: "Candeh'ssa › Estabelecimento", secao: 'estabelecimentos' },
      { nome: 'CANDEHSSA_DB.npcs', rotulo: "Candeh'ssa › NPC", secao: 'npcs' },
      { nome: 'CANDEHSSA_DB.missoesAleatorias', rotulo: "Candeh'ssa › Missão aleatória", secao: 'missoes' }
    ]
  }
];

// Campos usados como título de um registro (em ordem de preferência)
const CAMPOS_TITULO = ['name', 'nome', 'titulo', 'title', 'pergunta', 'label'];
// Campos ignorados no texto (imagens, ids, cores, links...)
const CAMPOS_IGNORADOS = /^(id|_?key|slug|img|imagem|imagens|image|imageurl|imagemurl|icon|icone|url|link|href|cor|color|css|class|classe_css|type)$/i;

// ── Elemento falso: guarda o HTML que as interfaces das raças montam ──
// Opções de <select> (ex.: tipo da Herança Dracônica do Kallyanach) só
// existem dentro de createCustomUi(); rodando a função com este elemento,
// o texto gerado entra no índice.
function criarElementoFalso() {
  const el = {
    _html: '', _filhos: [],
    get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = String(v); this._filhos = []; },
    get textContent() { return this._html; },
    set textContent(v) { this._html = String(v); },
    get value() { return ''; }, set value(v) {},
    appendChild(f) { this._filhos.push(f); return f; },
    append(...fs) { fs.forEach(f => this._filhos.push(f)); },
    prepend(...fs) { fs.forEach(f => this._filhos.push(f)); },
    insertBefore(f) { this._filhos.push(f); return f; },
    insertAdjacentHTML(pos, html) { this._html += String(html); },
    querySelector() { return criarElementoFalso(); },
    querySelectorAll() { return []; },
    getElementById() { return criarElementoFalso(); },
    getElementsByClassName() { return []; },
    closest() { return null; },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    setAttribute() {}, getAttribute() { return null; }, removeAttribute() {},
    remove() {}, focus() {}, click() {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    style: {}, dataset: {}, children: [], options: [], checked: false, disabled: false,
    serializar() {
      return this._html + ' ' + this._filhos.map(f =>
        (f && typeof f.serializar === 'function') ? f.serializar() : (typeof f === 'string' ? f : '')).join(' ');
    }
  };
  return el;
}

// ── Contexto falso de navegador para rodar os scripts ──────────
function criarContexto() {
  const noop = function () { return elementoFalso; };
  const elementoFalso = new Proxy(noop, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : elementoFalso),
    set: () => true,
    apply: () => elementoFalso
  });
  const ctx = {
    console: { log() {}, warn() {}, error() {}, info() {} },
    setTimeout() {}, setInterval() {}, clearTimeout() {}, requestAnimationFrame() {},
    addEventListener() {}, removeEventListener() {},
    document: {
      createElement: criarElementoFalso, createTextNode: t => String(t),
      createDocumentFragment: criarElementoFalso,
      getElementById: criarElementoFalso, querySelector: criarElementoFalso,
      querySelectorAll: () => [], getElementsByClassName: () => [], getElementsByName: () => [],
      addEventListener() {}, removeEventListener() {},
      body: criarElementoFalso(), head: criarElementoFalso(), documentElement: criarElementoFalso(),
      readyState: 'loading'
    },
    navigator: { userAgent: 'node' }, location: { search: '', hash: '', href: '' },
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    fetch: () => new Promise(() => {}),
    alert() {}, confirm() { return false; }
  };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  return vm.createContext(ctx);
}

// const/let no topo do arquivo não viram globais em vm; troca por var.
function prepararFonte(src) {
  return src.replace(/^(\s*)(const|let)(\s+[A-Za-z_$][\w$]*\s*=)/gm, '$1var$3');
}

function limparTexto(s) {
  return String(s)
    .replace(/<(br|\/p|\/li|\/h\d|hr|\/tr|\/div|\/option|\/label|\/summary|\/select)\b[^>]*>/gi, ' · ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/(\s*·\s*)+/g, ' · ')
    .replace(/\s+/g, ' ')
    .replace(/^\s*·\s*|\s*·\s*$/g, '')
    .trim();
}

function tituloDe(obj, campo) {
  const campos = campo ? [campo] : CAMPOS_TITULO;
  for (const c of campos) {
    if (typeof obj[c] === 'string' && obj[c].trim()) return { campo: c, texto: limparTexto(obj[c]) };
  }
  return null;
}

function ehObjeto(v) { return v && typeof v === 'object' && !Array.isArray(v); }

// Valores como "power", "arcanista-base", "t20" são chaves internas, não texto.
const PARECE_CHAVE = /^[a-z0-9_-]+$/;

function coletarTexto(v, partes, profundidade) {
  if (profundidade > 8 || v == null) return;
  if (typeof v === 'string') {
    if (PARECE_CHAVE.test(v.trim())) return;
    const t = limparTexto(v); if (t) partes.push(t); return;
  }
  if (typeof v === 'number') return; // números soltos só poluem o texto
  if (Array.isArray(v)) { v.forEach(x => coletarTexto(x, partes, profundidade + 1)); return; }
  if (ehObjeto(v)) {
    Object.keys(v).forEach(k => {
      if (CAMPOS_IGNORADOS.test(k) || typeof v[k] === 'function') return;
      coletarTexto(v[k], partes, profundidade + 1);
    });
  }
}

// Roda createCustomUi() (se houver) e devolve o texto da interface montada.
function textoDaInterface(obj) {
  if (typeof obj.createCustomUi !== 'function') return '';
  const container = criarElementoFalso();
  try { obj.createCustomUi(container); } catch (e) { /* interface incompleta: usa o que foi montado */ }
  const texto = limparTexto(container.serializar())
    .replace(/(^|· )Selecione[^·]*(?= ·|$)/g, '$1')   // "Selecione", "Selecione a Maravilha"...
    .replace(/(\s*·\s*)+/g, ' · ').replace(/^\s*·\s*|\s*·\s*$/g, '').trim();
  return texto;
}

// Percorre a estrutura e devolve registros { titulo, trilha, texto }.
// O primeiro objeto com título encontrado vira um registro inteiro
// (ataques, poderes etc. dentro dele entram no texto do registro).
function extrairRegistros(raiz, opcoes) {
  const registros = [];
  function visitar(v, trilha, chave, profundidade) {
    if (profundidade > 6 || v == null || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(x => visitar(x, trilha, null, profundidade + 1)); return; }
    const titulo = tituloDe(v, opcoes.titulo);
    if (titulo && opcoes.filhos && Array.isArray(v[opcoes.filhos])) {
      const trilhaFilhos = trilha.concat(titulo.texto);
      v[opcoes.filhos].forEach(f => visitar(f, trilhaFilhos, null, profundidade + 1));
      return;
    }
    if (titulo) {
      const partes = [];
      const semTitulo = Object.assign({}, v); delete semTitulo[titulo.campo];
      coletarTexto(semTitulo, partes, 0);
      const ui = textoDaInterface(v);
      if (ui) partes.push(ui);
      registros.push({ titulo: titulo.texto, trilha: trilha.join(' › '), texto: partes.join(' · ') });
      return;
    }
    const novaTrilha = (chave && !/^\d+$/.test(chave) && trilha.length < 2) ? trilha.concat(chave) : trilha;
    Object.keys(v).forEach(k => {
      if (typeof v[k] === 'object') visitar(v[k], novaTrilha, k, profundidade + 1);
    });
  }
  if (opcoes.chaveComoTitulo && ehObjeto(raiz)) {
    Object.keys(raiz).forEach(k => {
      const v = raiz[k];
      if (!ehObjeto(v)) return;
      if (tituloDe(v, opcoes.titulo)) { visitar(v, [opcoes.rotulo], k, 1); return; }
      const partes = [];
      coletarTexto(v, partes, 0);
      registros.push({ titulo: k, trilha: opcoes.rotulo, texto: partes.join(' · ') });
    });
    return registros;
  }
  visitar(raiz, [opcoes.rotulo], null, 0);
  return registros;
}

// ── Execução ──────────────────────────────────────────────────
const ferramentasSaida = [];
const entradas = [];
let avisos = 0;

FERRAMENTAS.forEach((f, idx) => {
  const ctx = criarContexto();
  f.arquivos.forEach(arq => {
    const caminho = path.join(RAIZ, arq);
    if (!fs.existsSync(caminho)) { console.warn('  ! arquivo não encontrado:', arq); avisos++; return; }
    try {
      vm.runInContext(prepararFonte(fs.readFileSync(caminho, 'utf8')), ctx, { filename: arq, timeout: 5000 });
    } catch (e) {
      // Scripts de interface podem falhar depois de declarar os dados; tudo bem.
      console.warn('  ~ ' + arq + ': ' + e.message.split('\n')[0]);
    }
  });

  let total = 0;
  const vistos = new Set();
  f.globais.forEach(g => {
    const dados = g.nome.split('.').reduce((o, k) => (o == null ? o : o[k]), ctx);
    if (dados == null) { console.warn('  ! variável não encontrada:', g.nome, '(' + f.id + ')'); avisos++; return; }
    extrairRegistros(dados, g).forEach(r => {
      const chave = r.titulo + '|' + r.texto.slice(0, 200);
      if (vistos.has(chave)) return; // duplicatas entre bancos
      vistos.add(chave);
      const extra = {};
      if (g.secao) extra.s = g.secao;
      if (g.raca) extra.r = g.raca;
      entradas.push(Object.keys(extra).length ? [idx, r.titulo, r.trilha, r.texto, extra] : [idx, r.titulo, r.trilha, r.texto]);
      total++;
    });
  });
  ferramentasSaida.push({ id: f.id, nome: f.nome, href: f.href });
  console.log(('  ' + f.nome).padEnd(36) + total + ' registros');
});

const conteudo =
  '// Gerado automaticamente por busca/gerar-indice.js em ' + new Date().toISOString().slice(0, 10) + '.\n' +
  '// Não edite à mão: rode `node busca/gerar-indice.js` na raiz do projeto.\n' +
  'window.ARSENAL_INDICE_BUSCA = {\n' +
  '  ferramentas: ' + JSON.stringify(ferramentasSaida) + ',\n' +
  '  // [ferramenta, título, categoria, texto, { s: aba, r: raça }?]\n' +
  '  entradas: [\n' + entradas.map(e => '    ' + JSON.stringify(e)).join(',\n') + '\n  ]\n};\n';

fs.writeFileSync(SAIDA, conteudo, 'utf8');
console.log('\n' + entradas.length + ' registros → ' + path.relative(RAIZ, SAIDA) +
  ' (' + (Buffer.byteLength(conteudo) / 1024 / 1024).toFixed(2) + ' MB)' + (avisos ? ', ' + avisos + ' aviso(s)' : ''));
