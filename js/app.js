'use strict';
/* =====================================================================
   Água Paris e Cia — Sistema de controle da loja
   Dados salvos no navegador (localStorage). Faça backup em Configurações.
   ===================================================================== */

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const int = v => Math.trunc(num(v));
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const sum = (a, f) => a.reduce((s, x) => s + (Number(f(x)) || 0), 0);
const money = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dayKey = d => {
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  d = new Date(d);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const addDays = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return dayKey(d); };
const fmtD = d => new Date(typeof d === 'string' && d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR');
const fmtDT = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const fmtH = d => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const desde = d => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h}h${pad(m % 60)}`;
  return `há ${Math.floor(h / 24)} dia(s)`;
};
const digits = s => String(s || '').replace(/\D/g, '');
const waLink = (tel, txt = '') => {
  let d = digits(tel);
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return `https://wa.me/${d}${txt ? '?text=' + encodeURIComponent(txt) : ''}`;
};
const mapsLink = end => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(end + ', ' + (db.config.cidade || ''))}`;
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

/* ---------- Ícones ---------- */
const ICON = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  truck: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  gear: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  drop: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  bottle: '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3z"/><line x1="8" y1="12" x2="16" y2="12"/>',
  msg: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
};
const svg = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n] || ''}</svg>`;
const catIcon = c => ({ 'Água': 'drop', 'Energético': 'zap', 'Acessório': 'box', 'Elétricos': 'zap', 'Bombons': 'box' }[c] || 'bottle');

/* ---------- Constantes ---------- */
const KEY = 'aguaParisECia.db.v1';
const CATS = ['Água', 'Refrigerante', 'Energético', 'Isotônico', 'Acessório', 'Elétricos', 'Bombons', 'Outros'];
const PAGTOS = ['Dinheiro', 'PIX', 'Cartão de débito', 'Cartão de crédito', 'Fiado'];
const CAT_DESP = ['Compra de mercadoria', 'Combustível', 'Aluguel', 'Energia / Água / Internet', 'Salários', 'Manutenção', 'Impostos e taxas', 'Outros'];
const TIPOS_CLI = ['Residencial', 'Empresa', 'Comércio'];
const ST_ENT = {
  pendente: ['Pendente', 'warn'],
  rota: ['Em rota', 'info'],
  entregue: ['Entregue', 'ok'],
  cancelada: ['Cancelada', 'muted'],
};

/* ---------- Banco de dados ---------- */
function seed() {
  const p = (nome, categoria, preco, custo, estoque, minimo, retornavel = false) =>
    ({ id: uid(), nome, categoria, preco, custo, estoque, minimo, retornavel, ativo: true });
  return {
    versao: 1,
    config: {
      loja: 'Água Paris e Cia',
      telefone: '',
      endereco: 'Fazenda Rio Grande - PR',
      cidade: 'Fazenda Rio Grande - PR',
      taxaEntrega: 0,
      entregadores: ['Entregador 1'],
      permitirSemEstoque: false,
      ultimoBackup: '',
    },
    // Preços e estoques de EXEMPLO: ajuste em "Produtos e estoque".
    produtos: [
      p('Galão 20L Ouro Fino (recarga)', 'Água', 14, 8, 40, 10, true),
      p('Galão 20L Font Life (recarga)', 'Água', 13, 7.5, 40, 10, true),
      p('Galão 10L Ouro Fino', 'Água', 12, 7, 20, 5),
      p('Garrafa 6L Ouro Fino', 'Água', 9, 5, 20, 5),
      p('Fardo 12un Font Life 500ml', 'Água', 18, 11, 15, 4),
      p('Vasilhame 20L vazio (casco)', 'Acessório', 35, 22, 10, 3),
      p('Bomba d\'água elétrica', 'Acessório', 45, 25, 5, 2),
      p('Cini 2L', 'Refrigerante', 7, 4.2, 24, 6),
      p('Sprite 510ml', 'Refrigerante', 5, 3, 24, 6),
      p('Coca-Cola 2,5L', 'Refrigerante', 13, 8.5, 24, 6),
      p('Antarctica 2L', 'Refrigerante', 9, 5.8, 24, 6),
      p('Fanta Uva 2L', 'Refrigerante', 9, 5.8, 12, 4),
      p('Sukita 2L', 'Refrigerante', 7, 4.3, 12, 4),
      p('Pepsi 200ml', 'Refrigerante', 2.5, 1.4, 24, 6),
      p('Insano 1000ml', 'Energético', 12, 7.5, 12, 4),
      p('Insano 473ml', 'Energético', 7, 4.2, 12, 4),
      p('Furioso 473ml', 'Energético', 6, 3.6, 12, 4),
      p('Furioso 250ml', 'Energético', 4, 2.3, 12, 4),
      p('Monster 473ml', 'Energético', 10, 6.5, 12, 4),
      p('Powerade 500ml', 'Isotônico', 6, 3.8, 12, 4),
    ],
    clientes: [],
    vendas: [],
    entregas: [],
    movimentos: [],
    despesas: [],
    recebimentos: [],
    seq: { venda: 1 },
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) { console.error(e); }
  const d = seed();
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* ignorado */ }
  return d;
}
function migrate(d) {
  const base = seed();
  for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
  d.config = { ...base.config, ...d.config };
  d.seq = { ...base.seq, ...d.seq };
  return d;
}
function vazio() { const d = seed(); d.produtos = []; return d; }
function save() {
  if (MODO_NUVEM) return Nuvem.sync();
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast('Não foi possível salvar os dados: ' + e.message, 'err'); }
}

// Modo nuvem (Firebase) quando js/firebase-config.js estiver preenchido.
const NUVEM_CONFIGURADA = typeof Nuvem !== 'undefined' && Nuvem.configurado();
const MODO_NUVEM = NUVEM_CONFIGURADA && typeof firebase !== 'undefined';
let db = MODO_NUVEM ? vazio() : load();
const prod = id => db.produtos.find(p => p.id === id);
const cliente = id => db.clientes.find(c => c.id === id);
const vendasOk = () => db.vendas.filter(v => v.status !== 'cancelada');
function mov(p, tipo, qtd, obs = '', custoUnit = p.custo) {
  db.movimentos.push({ id: uid(), data: new Date().toISOString(), produtoId: p.id, nome: p.nome, tipo, qtd, custoUnit, obs, saldo: p.estoque });
  if (!MODO_NUVEM && db.movimentos.length > 3000) db.movimentos.splice(0, db.movimentos.length - 3000);
}

/* ---------- Estado da interface ---------- */
const newDraft = () => ({
  clienteId: '', tipo: 'balcao', pagamento: 'Dinheiro', desconto: '', taxa: db.config.taxaEntrega || '',
  recebido: '', endereco: '', entregador: db.config.entregadores[0] || '', obs: '',
});
const ui = {
  page: 'painel',
  cart: [],
  draft: newDraft(),
  pdvBusca: '', pdvCat: 'Todos',
  vf: { de: addDays(dayKey(new Date()), -6), ate: dayKey(new Date()), busca: '' },
  entTab: 'abertas',
  prodBusca: '', prodCat: 'Todos',
  cliBusca: '',
  fin: { periodo: 'mes', de: dayKey(new Date()), ate: dayKey(new Date()) },
};

/* ---------- Navegação ---------- */
const PAGES = {
  painel: { t: 'Painel', icon: 'home', r: renderPainel },
  pdv: { t: 'Nova venda', icon: 'cart', r: renderPDV },
  vendas: { t: 'Vendas', icon: 'list', r: renderVendas },
  entregas: { t: 'Entregas', icon: 'truck', r: renderEntregas },
  produtos: { t: 'Produtos e estoque', icon: 'box', r: renderProdutos },
  clientes: { t: 'Clientes', icon: 'users', r: renderClientes },
  financeiro: { t: 'Financeiro', icon: 'chart', r: renderFinanceiro },
  config: { t: 'Configurações', icon: 'gear', r: renderConfig },
};
function go(p) { if (location.hash === '#' + p) route(); else location.hash = p; }
function route() {
  const p = location.hash.slice(1);
  ui.page = PAGES[p] ? p : 'painel';
  render();
  window.scrollTo(0, 0);
}
function renderNav() {
  const abertas = db.entregas.filter(e => e.status === 'pendente' || e.status === 'rota').length;
  const baixo = db.produtos.filter(p => p.ativo && p.estoque <= p.minimo).length;
  $('#nav').innerHTML = Object.entries(PAGES).map(([k, p]) => {
    const badge = k === 'entregas' && abertas ? abertas : k === 'produtos' && baixo ? baixo : 0;
    return `<a href="#${k}" class="${ui.page === k ? 'on' : ''}">${svg(p.icon)}<span>${p.t}</span>${badge ? `<span class="badge">${badge}</span>` : ''}</a>`;
  }).join('');
}
function render() {
  renderNav();
  $('#pageTitle').textContent = PAGES[ui.page].t;
  if (MODO_NUVEM && !Nuvem.carregado) return;
  $('#content').innerHTML = MODO_NUVEM && Nuvem.precisaSetup ? renderSetup() : PAGES[ui.page].r();
  if (ui.page === 'pdv') { const b = $('#pdvBusca'); if (b && !('ontouchstart' in window)) b.focus(); }
}

/* ---------- Modal / toast / impressão ---------- */
function modal(title, body, wide = false) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-card ${wide ? 'wide' : ''}">
    <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-act="closeModal" title="Fechar">×</button></div>
    <div class="modal-body">${body}</div></div>`;
  m.classList.add('open');
  const f = m.querySelector('.modal-body input:not([type=hidden]):not([type=checkbox]),.modal-body select,.modal-body textarea');
  if (f) f.focus();
}
function closeModal() { const m = $('#modal'); m.classList.remove('open'); m.innerHTML = ''; }
function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), type === 'err' ? 4200 : 2800);
}
// modo: 'cupom' (impressora térmica) ou 'a4' (folha / PDF). titulo vira o nome do PDF.
async function imprimir(html, modo = 'cupom', titulo = '') {
  const pa = $('#printArea');
  pa.innerHTML = html;
  pa.className = modo;
  // Espera as imagens (logo) carregarem para não sair em branco no PDF.
  await Promise.all([...pa.querySelectorAll('img')].map(img =>
    img.complete ? 0 : new Promise(r => { img.onload = img.onerror = r; })));
  const tituloAntes = document.title;
  if (titulo) document.title = titulo;
  document.body.classList.add('printing');
  window.print();
  setTimeout(() => {
    document.body.classList.remove('printing');
    pa.innerHTML = ''; pa.className = '';
    document.title = tituloAntes;
  }, 500);
}

/* =====================================================================
   PAINEL
   ===================================================================== */
function kpi(l, v, s, c, link) {
  return `<div class="kpi ${c} ${link ? 'link' : ''}" ${link ? `data-act="go" data-p="${link}"` : ''}>
    <span class="kpi-l">${l}</span><strong class="kpi-v">${v}</strong><span class="kpi-s">${s}</span></div>`;
}
function renderPainel() {
  const hoje = dayKey(new Date()), mes = hoje.slice(0, 7);
  const ok = vendasOk();
  const vh = ok.filter(v => dayKey(v.data) === hoje);
  const vm = ok.filter(v => dayKey(v.data).startsWith(mes));
  const galoesHoje = sum(vh, v => sum(v.itens, i => (i.retornavel ? i.qtd : 0)));
  const abertas = db.entregas.filter(e => e.status === 'pendente' || e.status === 'rota')
    .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
  const baixo = db.produtos.filter(p => p.ativo && p.estoque <= p.minimo).sort((a, b) => a.estoque - b.estoque);
  const fiado = sum(db.clientes, c => c.saldoFiado);
  const galoes = sum(db.clientes, c => c.galoes);
  const ult = [...ok].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);
  const lb = db.config.ultimoBackup;
  const dias = lb ? Math.floor((Date.now() - new Date(lb)) / 864e5) : null;
  const aviso = db.vendas.length > 0 && (dias === null || dias >= 7)
    ? `<div class="alert">${svg('alert')}<span>${dias === null ? 'Você ainda não fez nenhum backup.' : `Último backup há ${dias} dias.`} Os dados ficam só neste navegador: faça backup toda semana.</span><button class="btn sm" data-act="exportar">Fazer backup agora</button></div>`
    : '';
  const saud = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite';

  return `${aviso}
  <div class="hero">
    <div><h2>${saud}! ${esc(db.config.loja)}</h2><p>Hoje: ${vh.length} venda(s), ${money(sum(vh, v => v.total))} · ${abertas.length} entrega(s) em aberto</p></div>
    <div class="actions">
      <button class="btn accent" data-act="go" data-p="pdv">${svg('cart')} Nova venda</button>
      <button class="btn" data-act="go" data-p="entregas">${svg('truck')} Entregas</button>
    </div>
  </div>
  <div class="kpis">
    ${kpi('Vendas hoje', money(sum(vh, v => v.total)), `${vh.length} venda(s)`, 'blue', 'vendas')}
    ${kpi('Galões 20L hoje', galoesHoje, 'recargas vendidas', 'cyan')}
    ${kpi('Faturamento do mês', money(sum(vm, v => v.total)), `${vm.length} venda(s)`, 'green', 'financeiro')}
    ${kpi('Entregas em aberto', abertas.length, abertas.length ? 'clique para ver' : 'tudo entregue', 'yellow', 'entregas')}
    ${kpi('Fiado a receber', money(fiado), `${db.clientes.filter(c => c.saldoFiado > 0.009).length} cliente(s)`, 'red', 'clientes')}
    ${kpi('Galões em comodato', galoes, 'vasilhames com clientes', 'navy', 'clientes')}
  </div>
  <div class="grid3">
    <div class="card card-pad">
      <h3>${svg('truck')} Entregas em aberto <button class="btn sm right" data-act="go" data-p="entregas">Ver todas</button></h3>
      <div class="list">${abertas.slice(0, 6).map(e => `
        <div class="list-item"><div class="grow"><div class="t">#${e.numero} ${esc(e.clienteNome)}</div>
        <div class="s">${esc(e.endereco)} · ${desde(e.criadoEm)}</div></div><span class="tag ${ST_ENT[e.status][1]}">${ST_ENT[e.status][0]}</span></div>`).join('')
        || '<div class="empty">Nenhuma entrega em aberto.</div>'}</div>
    </div>
    <div class="card card-pad">
      <h3>${svg('alert')} Estoque baixo <button class="btn sm right" data-act="go" data-p="produtos">Estoque</button></h3>
      <div class="list">${baixo.slice(0, 7).map(p => `
        <div class="list-item"><div class="grow"><div class="t">${esc(p.nome)}</div><div class="s">mínimo: ${p.minimo}</div></div>
        <span class="tag ${p.estoque <= 0 ? 'err' : 'warn'}">${p.estoque} un.</span>
        <button class="btn sm" data-act="entrada" data-id="${p.id}">+ Entrada</button></div>`).join('')
        || '<div class="empty">Tudo certo com o estoque.</div>'}</div>
    </div>
    <div class="card card-pad">
      <h3>${svg('list')} Últimas vendas <button class="btn sm right" data-act="go" data-p="vendas">Ver todas</button></h3>
      <div class="list">${ult.map(v => `
        <div class="list-item"><div class="grow"><div class="t">#${v.numero} ${esc(v.clienteNome)}</div>
        <div class="s">${fmtDT(v.data)} · ${esc(v.pagamento)}${v.tipo === 'entrega' ? ' · entrega' : ''}</div></div>
        <strong>${money(v.total)}</strong></div>`).join('')
        || '<div class="empty">Nenhuma venda ainda. Comece pelo botão <b>Nova venda</b>.</div>'}</div>
    </div>
  </div>`;
}

/* =====================================================================
   PDV — NOVA VENDA
   ===================================================================== */
function renderPDV() {
  const cats = ['Todos', ...CATS.filter(c => db.produtos.some(p => p.ativo && p.categoria === c))];
  return `<div class="pdv">
    <section class="card pdv-produtos">
      <div class="pdv-top">
        <input id="pdvBusca" class="input" placeholder="Buscar produto... (Enter adiciona o primeiro)" data-in="pdvBusca" value="${esc(ui.pdvBusca)}" autocomplete="off">
        <div class="chips">${cats.map(c => `<button class="chip ${ui.pdvCat === c ? 'on' : ''}" data-act="pdvCat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      </div>
      <div class="prod-grid" id="prodGrid">${prodGridHTML()}</div>
    </section>
    <aside class="card pdv-cart" id="cartPanel">${cartHTML()}</aside>
  </div>`;
}
function pdvLista() {
  const b = slug(ui.pdvBusca);
  return db.produtos.filter(p => p.ativo && (ui.pdvCat === 'Todos' || p.categoria === ui.pdvCat) && (!b || slug(p.nome).includes(b)))
    .sort((a, z) => CATS.indexOf(a.categoria) - CATS.indexOf(z.categoria) || a.nome.localeCompare(z.nome));
}
function prodGridHTML() {
  const lista = pdvLista();
  if (!lista.length) return '<div class="empty" style="grid-column:1/-1">Nenhum produto encontrado.</div>';
  return lista.map(p => {
    const cls = p.estoque <= 0 ? 'out' : p.estoque <= p.minimo ? 'low' : '';
    return `<button class="pcard cat-${slug(p.categoria)}" data-act="addCart" data-id="${p.id}" title="${esc(p.nome)}">
      <span class="pic">${svg(catIcon(p.categoria))}</span>
      ${p.retornavel ? '<span class="ret">RETORNÁVEL</span>' : ''}
      <span class="pn">${esc(p.nome)}</span>
      <span class="pp">${money(p.preco)}</span>
      <span class="ps ${cls}">Estoque: ${p.estoque}</span>
    </button>`;
  }).join('');
}
function totais() {
  const sub = r2(ui.cart.reduce((s, l) => s + prod(l.produtoId).preco * l.qtd, 0));
  const desc = Math.max(0, num(ui.draft.desconto));
  const taxa = ui.draft.tipo === 'entrega' ? Math.max(0, num(ui.draft.taxa)) : 0;
  const total = Math.max(0, r2(sub - desc + taxa));
  const rec = num(ui.draft.recebido);
  const troco = rec > 0 ? r2(rec - total) : 0;
  return { sub, desc, taxa, total, rec, troco };
}
function cartHTML() {
  const d = ui.draft, t = totais(), cli = cliente(d.clienteId);
  const lines = ui.cart.map((l, i) => {
    const p = prod(l.produtoId);
    const com = l.qtd - l.devolvidos;
    return `<div class="cart-line">
      <div><div class="cl-name">${esc(p.nome)}</div><div class="cl-price">${money(p.preco)} un.</div></div>
      <div class="qty"><button data-act="qty" data-i="${i}" data-d="-1">−</button><input type="number" min="1" value="${l.qtd}" data-ch="qtySet" data-i="${i}"><button data-act="qty" data-i="${i}" data-d="1">+</button></div>
      <div class="cl-total">${money(p.preco * l.qtd)}</div>
      <button class="icon-btn danger" data-act="rmLine" data-i="${i}" title="Remover">×</button>
      ${p.retornavel ? `<div class="cl-cascos">Cascos vazios recebidos:
        <input type="number" min="0" max="${l.qtd}" value="${l.devolvidos}" data-ch="cascos" data-i="${i}">
        ${com > 0 ? `<span class="tag warn">${com} em comodato</span>` : '<span class="tag ok">troca completa</span>'}</div>` : ''}
    </div>`;
  }).join('');
  const clientes = [...db.clientes].sort((a, b) => a.nome.localeCompare(b.nome));

  return `<div class="cart-head"><h3>${svg('cart')} Venda #${db.seq.venda}</h3>
      ${ui.cart.length ? '<button class="btn sm danger" data-act="limparVenda">Limpar</button>' : ''}</div>
    <div class="cart-body">
      <div class="cart-lines">${lines || `<div class="cart-empty">${svg('drop')}<div>Toque nos produtos para adicionar.</div></div>`}</div>

      <label class="lbl">Cliente</label>
      <div class="row"><select class="input grow" data-ch="cliente">
        <option value="">Consumidor final</option>
        ${clientes.map(c => `<option value="${c.id}" ${c.id === d.clienteId ? 'selected' : ''}>${esc(c.nome)}${c.bairro ? ' — ' + esc(c.bairro) : ''}</option>`).join('')}
      </select><button class="btn sm" data-act="novoCliente" data-origem="pdv">+ Novo</button></div>
      ${cli ? `<div class="cli-info">${cli.telefone ? `<span>${esc(cli.telefone)}</span>` : ''}
        ${cli.saldoFiado > 0.009 ? `<span class="tag err">Fiado: ${money(cli.saldoFiado)}</span>` : ''}
        ${cli.galoes > 0 ? `<span class="tag warn">${cli.galoes} galão(ões) em comodato</span>` : ''}</div>` : ''}

      <label class="lbl">Tipo</label>
      <div class="seg"><button class="${d.tipo === 'balcao' ? 'on' : ''}" data-act="tipo" data-v="balcao">Balcão</button>
        <button class="${d.tipo === 'entrega' ? 'on' : ''}" data-act="tipo" data-v="entrega">${'Entrega'}</button></div>
      ${d.tipo === 'entrega' ? `
        <label class="lbl">Endereço de entrega</label>
        <textarea class="input" rows="2" data-in="draft" data-k="endereco" placeholder="Rua, número, bairro, referência">${esc(d.endereco)}</textarea>
        <div class="row">
          <div class="grow"><label class="lbl">Taxa de entrega</label><input class="input" type="number" min="0" step="0.5" data-in="draft" data-k="taxa" value="${esc(d.taxa)}" placeholder="0,00"></div>
          <div class="grow"><label class="lbl">Entregador</label><select class="input" data-ch="draftSel" data-k="entregador">
            ${db.config.entregadores.map(n => `<option ${n === d.entregador ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        </div>` : ''}

      <label class="lbl">Pagamento</label>
      <div class="pay-grid">${PAGTOS.map(p => `<button class="chip ${d.pagamento === p ? 'on' : ''}" data-act="pagto" data-v="${p}">${p.replace('Cartão de ', '')}</button>`).join('')}</div>
      <div class="row">
        <div class="grow"><label class="lbl">Desconto (R$)</label><input class="input" type="number" min="0" step="0.5" data-in="draft" data-k="desconto" value="${esc(d.desconto)}" placeholder="0,00"></div>
        ${d.pagamento === 'Dinheiro' ? `<div class="grow"><label class="lbl">${d.tipo === 'entrega' ? 'Troco para' : 'Valor recebido'}</label><input class="input" type="number" min="0" step="0.5" data-in="draft" data-k="recebido" value="${esc(d.recebido)}" placeholder="0,00"></div>` : ''}
      </div>
      <label class="lbl">Observação</label>
      <input class="input" data-in="draft" data-k="obs" value="${esc(d.obs)}" placeholder="Ex.: deixar na portaria, ligar antes...">
    </div>
    <div class="cart-foot">
      <div class="tot-row"><span>Subtotal</span><span id="tSub">${money(t.sub)}</span></div>
      <div class="tot-row"><span>Desconto</span><span id="tDesc">− ${money(t.desc)}</span></div>
      ${d.tipo === 'entrega' ? `<div class="tot-row"><span>Taxa de entrega</span><span id="tTaxa">${money(t.taxa)}</span></div>` : ''}
      <div class="tot-row total"><span>Total</span><span id="tTotal">${money(t.total)}</span></div>
      ${d.pagamento === 'Dinheiro' ? `<div class="tot-row troco ${t.troco < 0 ? 'neg' : ''}" id="tTrocoRow"><span>Troco</span><span id="tTroco">${t.rec > 0 ? money(t.troco) : '—'}</span></div>` : ''}
      <button class="btn accent big" data-act="finalizar" ${ui.cart.length ? '' : 'disabled'}>Finalizar venda · ${'<span id="tBtn">' + money(t.total) + '</span>'}</button>
    </div>`;
}
function renderCart() { const c = $('#cartPanel'); if (c) c.innerHTML = cartHTML(); renderNav(); }
function updateTotals() {
  const t = totais();
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('tSub', money(t.sub)); set('tDesc', '− ' + money(t.desc)); set('tTaxa', money(t.taxa));
  set('tTotal', money(t.total)); set('tBtn', money(t.total));
  set('tTroco', t.rec > 0 ? money(t.troco) : '—');
  const row = $('#tTrocoRow'); if (row) row.classList.toggle('neg', t.troco < 0);
}
function addCart(id) {
  const p = prod(id); if (!p) return;
  const l = ui.cart.find(x => x.produtoId === id);
  const novaQtd = (l ? l.qtd : 0) + 1;
  if (!db.config.permitirSemEstoque && novaQtd > p.estoque) return toast(`Estoque insuficiente de ${p.nome} (${p.estoque} un.)`, 'err');
  if (l) { if (l.devolvidos === l.qtd && p.retornavel) l.devolvidos++; l.qtd = novaQtd; }
  else ui.cart.push({ produtoId: id, qtd: 1, devolvidos: p.retornavel ? 1 : 0 });
  renderCart();
}
function setQtd(i, q) {
  const l = ui.cart[i]; if (!l) return;
  const p = prod(l.produtoId);
  q = Math.max(1, int(q));
  if (!db.config.permitirSemEstoque && q > p.estoque) { toast(`Estoque insuficiente de ${p.nome} (${p.estoque} un.)`, 'err'); q = Math.max(1, Math.min(l.qtd, p.estoque)); }
  if (p.retornavel) l.devolvidos = l.devolvidos === l.qtd ? q : Math.min(l.devolvidos, q);
  l.qtd = q;
  renderCart();
}

function finalizarVenda() {
  if (!ui.cart.length) return toast('Adicione produtos à venda', 'err');
  const d = ui.draft, t = totais(), cli = cliente(d.clienteId);
  const comodato = ui.cart.reduce((s, l) => s + (prod(l.produtoId).retornavel ? Math.max(0, l.qtd - l.devolvidos) : 0), 0);
  if (d.pagamento === 'Fiado' && !cli) return toast('Para vender fiado, selecione o cliente.', 'err');
  if (comodato > 0 && !cli) return toast('Há galões em comodato: selecione o cliente para controlar a devolução.', 'err');
  if (d.tipo === 'entrega' && !String(d.endereco).trim()) return toast('Informe o endereço de entrega.', 'err');
  if (d.pagamento === 'Dinheiro' && t.rec > 0 && t.rec < t.total) return toast('O valor recebido é menor que o total.', 'err');
  if (t.desc > t.sub + t.taxa) return toast('O desconto é maior que o valor da venda.', 'err');
  if (!db.config.permitirSemEstoque) {
    for (const l of ui.cart) { const p = prod(l.produtoId); if (l.qtd > p.estoque) return toast(`Estoque insuficiente de ${p.nome}.`, 'err'); }
  }
  const now = new Date().toISOString();
  const numero = db.seq.venda++;
  const venda = {
    id: uid(), numero, data: now,
    clienteId: cli ? cli.id : '', clienteNome: cli ? cli.nome : 'Consumidor final',
    itens: ui.cart.map(l => {
      const p = prod(l.produtoId);
      return { produtoId: p.id, nome: p.nome, qtd: l.qtd, preco: p.preco, custo: p.custo, retornavel: !!p.retornavel, devolvidos: p.retornavel ? l.devolvidos : 0 };
    }),
    subtotal: t.sub, desconto: t.desc, taxaEntrega: t.taxa, total: t.total,
    pagamento: d.pagamento,
    recebido: d.pagamento === 'Dinheiro' ? t.rec : 0,
    troco: d.pagamento === 'Dinheiro' && t.rec > 0 ? t.troco : 0,
    comodato, tipo: d.tipo, status: 'concluida', obs: String(d.obs || '').trim(), entregaId: '',
  };
  for (const i of venda.itens) { const p = prod(i.produtoId); p.estoque -= i.qtd; mov(p, 'venda', -i.qtd, `Venda #${numero}`); }
  if (cli) {
    if (d.pagamento === 'Fiado') cli.saldoFiado = r2((cli.saldoFiado || 0) + t.total);
    cli.galoes = (cli.galoes || 0) + comodato;
  }
  if (d.tipo === 'entrega') {
    const e = {
      id: uid(), vendaId: venda.id, numero, clienteId: venda.clienteId, clienteNome: venda.clienteNome,
      telefone: cli ? cli.telefone : '', endereco: String(d.endereco).trim(), entregador: d.entregador,
      status: 'pendente', criadoEm: now, atualizadoEm: now, obs: venda.obs,
    };
    db.entregas.push(e);
    venda.entregaId = e.id;
  }
  db.vendas.push(venda);
  save();
  ui.cart = []; ui.draft = newDraft(); ui.pdvBusca = '';
  render();
  toast(`Venda #${numero} registrada: ${money(venda.total)}`);
  mostrarCupom(venda.id);
}

/* ---------- Cupom ---------- */
function cupomHTML(v) {
  const c = db.config;
  const cli = cliente(v.clienteId);
  const ent = db.entregas.find(e => e.id === v.entregaId);
  return `<div class="cupom">
    <div class="c"><img class="cupom-logo" src="img/logo.jpg" alt=""></div>
    <div class="c b big">${esc(c.loja)}</div>
    <div class="c">${esc(c.endereco)}${c.telefone ? '<br>Tel/WhatsApp: ' + esc(c.telefone) : ''}</div>
    <hr><div class="c b">CUPOM NÃO FISCAL</div>
    <div class="l"><span>Venda #${v.numero}</span><span>${fmtDT(v.data)}</span></div>
    <div>Cliente: ${esc(v.clienteNome)}</div>
    ${v.status === 'cancelada' ? '<div class="c b">*** VENDA CANCELADA ***</div>' : ''}
    <hr>
    ${v.itens.map(i => `<div>${esc(i.nome)}</div><div class="l"><span>&nbsp; ${i.qtd} x ${money(i.preco)}</span><span>${money(i.qtd * i.preco)}</span></div>`).join('')}
    <hr>
    <div class="l"><span>Subtotal</span><span>${money(v.subtotal)}</span></div>
    ${v.desconto ? `<div class="l"><span>Desconto</span><span>− ${money(v.desconto)}</span></div>` : ''}
    ${v.taxaEntrega ? `<div class="l"><span>Taxa de entrega</span><span>${money(v.taxaEntrega)}</span></div>` : ''}
    <div class="l big"><span>TOTAL</span><span>${money(v.total)}</span></div>
    <div class="l"><span>Pagamento</span><span>${esc(v.pagamento)}</span></div>
    ${v.recebido ? `<div class="l"><span>Recebido</span><span>${money(v.recebido)}</span></div><div class="l"><span>Troco</span><span>${money(v.troco)}</span></div>` : ''}
    ${v.comodato ? `<hr><div>Galões em comodato nesta venda: ${v.comodato}</div>` : ''}
    ${cli && (cli.galoes || cli.saldoFiado > 0.009) ? `<div>Saldo do cliente: ${cli.galoes} galão(ões)${cli.saldoFiado > 0.009 ? ' · fiado ' + money(cli.saldoFiado) : ''}</div>` : ''}
    ${ent ? `<hr><div class="b">ENTREGA</div><div>${esc(ent.endereco)}</div>${ent.telefone ? `<div>Tel: ${esc(ent.telefone)}</div>` : ''}<div>Entregador: ${esc(ent.entregador)}</div>` : ''}
    ${v.obs ? `<div>Obs: ${esc(v.obs)}</div>` : ''}
    <hr><div class="c">Obrigado pela preferência!<br><i>Sua sede é a nossa prioridade!</i></div>
  </div>`;
}
function cupomTexto(v) {
  const L = [`*${db.config.loja}*`, `Pedido #${v.numero} - ${fmtDT(v.data)}`, ''];
  v.itens.forEach(i => L.push(`${i.qtd}x ${i.nome} - ${money(i.qtd * i.preco)}`));
  L.push('');
  if (v.desconto) L.push(`Desconto: -${money(v.desconto)}`);
  if (v.taxaEntrega) L.push(`Entrega: ${money(v.taxaEntrega)}`);
  L.push(`*Total: ${money(v.total)}* (${v.pagamento})`);
  if (v.tipo === 'entrega') L.push('', 'Seu pedido já está sendo preparado para entrega!');
  L.push('', 'Obrigado pela preferência! 💧');
  return L.join('\n');
}
function mostrarCupom(id) {
  const v = db.vendas.find(x => x.id === id); if (!v) return;
  const cli = cliente(v.clienteId);
  modal(`Venda #${v.numero}`, `${cupomHTML(v)}
    <div class="form-actions">
      ${cli && cli.telefone ? `<a class="btn" href="${waLink(cli.telefone, cupomTexto(v))}" target="_blank" rel="noopener">${svg('msg')} Enviar no WhatsApp</a>` : ''}
      <button class="btn" data-act="imprimirVenda" data-id="${v.id}">${svg('printer')} Imprimir</button>
      <button class="btn primary" data-act="closeModal">OK</button>
    </div>`);
}

function desfazerVenda(v, motivo) {
  for (const i of v.itens) { const p = prod(i.produtoId); if (p) { p.estoque += i.qtd; mov(p, 'cancelamento', i.qtd, `${motivo} venda #${v.numero}`); } }
  const cli = cliente(v.clienteId);
  if (cli) {
    if (v.pagamento === 'Fiado') cli.saldoFiado = r2(Math.max(0, cli.saldoFiado - v.total));
    cli.galoes = Math.max(0, cli.galoes - (v.comodato || 0));
  }
}
function cancelarVenda(id) {
  const v = db.vendas.find(x => x.id === id);
  if (!v || v.status === 'cancelada') return;
  if (!confirm(`Cancelar a venda #${v.numero} (${money(v.total)})?\nO estoque volta e o fiado/comodato do cliente é desfeito.`)) return;
  v.status = 'cancelada';
  v.canceladaEm = new Date().toISOString();
  desfazerVenda(v, 'Cancelamento');
  const e = db.entregas.find(x => x.id === v.entregaId);
  if (e) { e.status = 'cancelada'; e.atualizadoEm = v.canceladaEm; }
  save(); closeModal(); render();
  toast(`Venda #${v.numero} cancelada.`, 'warn');
}
function excluirVenda(id) {
  const v = db.vendas.find(x => x.id === id); if (!v) return;
  const ativa = v.status !== 'cancelada';
  if (!confirm(`EXCLUIR a venda #${v.numero} (${money(v.total)})?\n` +
    (ativa ? 'O estoque volta e o fiado/comodato do cliente é desfeito.\n' : '') +
    'Ela some do histórico e do financeiro. Não dá para desfazer.')) return;
  if (ativa) desfazerVenda(v, 'Exclusão');
  db.entregas = db.entregas.filter(e => e.id !== v.entregaId && e.vendaId !== v.id);
  db.vendas = db.vendas.filter(x => x.id !== v.id);
  save(); closeModal(); render();
  toast(`Venda #${v.numero} excluída.`, 'warn');
}
function excluirProduto(id) {
  const p = prod(id); if (!p) return;
  if (!confirm(`EXCLUIR o produto "${p.nome}"?\nAs vendas antigas continuam no histórico. Não dá para desfazer.\n\nDica: para só esconder da tela de venda, desmarque "Ativo" em Editar.`)) return;
  db.produtos = db.produtos.filter(x => x.id !== id);
  ui.cart = ui.cart.filter(l => l.produtoId !== id);
  save(); closeModal(); render();
  toast(`Produto "${p.nome}" excluído.`, 'warn');
}

/* =====================================================================
   VENDAS (histórico)
   ===================================================================== */
function vendasFiltradas() {
  const b = slug(ui.vf.busca);
  return db.vendas.filter(v => {
    const k = dayKey(v.data);
    if (ui.vf.de && k < ui.vf.de) return false;
    if (ui.vf.ate && k > ui.vf.ate) return false;
    if (b && !(slug(v.clienteNome).includes(b) || String(v.numero) === ui.vf.busca.trim() || v.itens.some(i => slug(i.nome).includes(b)))) return false;
    return true;
  }).sort((a, z) => z.data.localeCompare(a.data));
}
function vendasBodyHTML() {
  const l = vendasFiltradas();
  const ok = l.filter(v => v.status !== 'cancelada');
  const rows = l.map(v => `<tr class="${v.status === 'cancelada' ? 'cancel' : ''}">
    <td><b>#${v.numero}</b></td><td>${fmtDT(v.data)}</td><td>${esc(v.clienteNome)}</td>
    <td>${v.itens.map(i => `${i.qtd}x ${esc(i.nome)}`).join('<br>')}</td>
    <td>${v.tipo === 'entrega' ? '<span class="tag info">Entrega</span>' : '<span class="tag muted">Balcão</span>'}</td>
    <td>${esc(v.pagamento)}</td>
    <td class="num"><b>${money(v.total)}</b></td>
    <td class="act">${v.status === 'cancelada' ? '<span class="tag err">Cancelada</span> ' : ''}
      <button class="btn sm" data-act="verVenda" data-id="${v.id}">Cupom</button>
      ${v.status !== 'cancelada' ? `<button class="btn sm danger" data-act="cancelarVenda" data-id="${v.id}">Cancelar</button>` : ''}
      <button class="btn sm danger" data-act="excluirVenda" data-id="${v.id}" title="Excluir venda">Excluir</button></td>
  </tr>`).join('');
  return `<div class="card-head"><h3>${ok.length} venda(s) · ${money(sum(ok, v => v.total))}</h3></div>
    <div class="table-wrap"><table><thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th>Itens</th><th>Tipo</th><th>Pagamento</th><th class="num">Total</th><th></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="8" class="empty">Nenhuma venda no período.</td></tr>'}</tbody></table></div>`;
}
function renderVendas() {
  garantirHistorico(ui.vf.de);
  return `<div class="toolbar">
      <input class="input search" placeholder="Buscar por cliente, produto ou nº da venda" data-in="vfBusca" value="${esc(ui.vf.busca)}">
      <span class="muted">De</span><input class="input" type="date" data-ch="vf" data-k="de" value="${ui.vf.de}">
      <span class="muted">até</span><input class="input" type="date" data-ch="vf" data-k="ate" value="${ui.vf.ate}">
      <button class="btn" data-act="vfHoje">Hoje</button>
    </div>
    <div class="card" id="vendasBox">${vendasBodyHTML()}</div>`;
}

/* =====================================================================
   ENTREGAS
   ===================================================================== */
function entregaCard(e) {
  const v = db.vendas.find(x => x.id === e.vendaId);
  const st = ST_ENT[e.status];
  let cobrar = '';
  if (v) {
    if (v.pagamento === 'Fiado') cobrar = `${money(v.total)} · <span class="tag err">Fiado: não cobrar</span>`;
    else if (v.pagamento === 'Dinheiro') cobrar = `${money(v.total)} em dinheiro${v.recebido ? ` · levar troco para ${money(v.recebido)} (${money(v.troco)})` : ''}`;
    else cobrar = `${money(v.total)} · ${esc(v.pagamento)}`;
  }
  const aberta = e.status === 'pendente' || e.status === 'rota';
  return `<div class="ent-card st-${e.status}">
    <div class="ent-head"><strong>#${e.numero} · ${esc(e.clienteNome)}</strong><span class="tag ${st[1]}">${st[0]}</span></div>
    <div class="ent-meta">Pedido às ${fmtH(e.criadoEm)} (${fmtD(e.criadoEm)}) · ${desde(e.criadoEm)}</div>
    <div class="ent-line">${svg('pin')}<span>${esc(e.endereco)}<a href="${mapsLink(e.endereco)}" target="_blank" rel="noopener">Abrir mapa</a></span></div>
    ${e.telefone ? `<div class="ent-line">${svg('phone')}<span>${esc(e.telefone)}<a href="${waLink(e.telefone)}" target="_blank" rel="noopener">WhatsApp</a></span></div>` : ''}
    ${v ? `<div class="ent-itens">${v.itens.map(i => `<b>${i.qtd}x</b> ${esc(i.nome)}${i.retornavel ? ` <span class="muted">(recolher ${i.devolvidos} casco${i.devolvidos === 1 ? '' : 's'})</span>` : ''}`).join('<br>')}</div>` : ''}
    <div class="ent-cobrar">Cobrar: <b>${cobrar}</b></div>
    ${e.obs ? `<div class="ent-obs">${esc(e.obs)}</div>` : ''}
    ${e.status === 'entregue' ? `<div class="ent-meta">Entregue às ${fmtH(e.atualizadoEm)} por ${esc(e.entregador)}</div>` : ''}
    ${aberta ? `<div class="ent-actions">
      <select class="input" data-ch="entEntregador" data-id="${e.id}">${db.config.entregadores.map(n => `<option ${n === e.entregador ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      ${e.status === 'pendente' ? `<button class="btn sm primary" data-act="entStatus" data-id="${e.id}" data-v="rota">${svg('truck')} Saiu para entrega</button>` : ''}
      <button class="btn sm ok" data-act="entStatus" data-id="${e.id}" data-v="entregue">✓ Entregue</button>
      <button class="btn sm" data-act="verVenda" data-id="${e.vendaId}">${svg('printer')}</button>
      <button class="btn sm danger" data-act="cancelarVenda" data-id="${e.vendaId}">Cancelar</button>
    </div>` : ''}
  </div>`;
}
function renderEntregas() {
  const hoje = dayKey(new Date());
  const tabs = {
    abertas: ['Em aberto', e => e.status === 'pendente' || e.status === 'rota'],
    hoje: ['Entregues hoje', e => e.status === 'entregue' && dayKey(e.atualizadoEm) === hoje],
    todas: ['Todas (30 dias)', e => dayKey(e.criadoEm) >= addDays(hoje, -30)],
  };
  const [, filtro] = tabs[ui.entTab] || tabs.abertas;
  const lista = db.entregas.filter(filtro).sort((a, b) =>
    ui.entTab === 'abertas' ? a.criadoEm.localeCompare(b.criadoEm) : b.criadoEm.localeCompare(a.criadoEm));
  return `<div class="toolbar">
      <div class="chips">${Object.entries(tabs).map(([k, [t, f]]) => `<button class="chip ${ui.entTab === k ? 'on' : ''}" data-act="entTab" data-v="${k}">${t} (${db.entregas.filter(f).length})</button>`).join('')}</div>
      <button class="btn accent" data-act="novaEntrega" style="margin-left:auto">+ Nova entrega</button>
    </div>
    ${lista.length ? `<div class="ent-grid">${lista.map(entregaCard).join('')}</div>`
      : `<div class="card empty">${ui.entTab === 'abertas' ? 'Nenhuma entrega em aberto. Para criar uma, faça uma venda do tipo <b>Entrega</b>.' : 'Nada por aqui.'}</div>`}`;
}
function setEntStatus(id, st) {
  const e = db.entregas.find(x => x.id === id); if (!e) return;
  e.status = st; e.atualizadoEm = new Date().toISOString();
  save(); render();
  toast(st === 'entregue' ? `Entrega #${e.numero} concluída!` : `Entrega #${e.numero} saiu para entrega.`);
}

/* =====================================================================
   PRODUTOS E ESTOQUE
   ===================================================================== */
function prodFiltrados() {
  const b = slug(ui.prodBusca);
  return db.produtos.filter(p => (ui.prodCat === 'Todos' || p.categoria === ui.prodCat) && (!b || slug(p.nome).includes(b)))
    .sort((a, z) => CATS.indexOf(a.categoria) - CATS.indexOf(z.categoria) || a.nome.localeCompare(z.nome));
}
function prodBodyHTML() {
  return prodFiltrados().map(p => {
    const margem = p.preco > 0 ? ((p.preco - p.custo) / p.preco) * 100 : 0;
    const st = p.estoque <= 0 ? 'err' : p.estoque <= p.minimo ? 'warn' : 'ok';
    return `<tr style="${p.ativo ? '' : 'opacity:.5'}">
      <td><b>${esc(p.nome)}</b> ${p.retornavel ? '<span class="tag info">retornável</span>' : ''} ${p.ativo ? '' : '<span class="tag muted">inativo</span>'}</td>
      <td>${esc(p.categoria)}</td>
      <td class="num">${money(p.custo)}</td><td class="num"><b>${money(p.preco)}</b></td>
      <td class="num">${margem.toFixed(0)}%</td>
      <td class="num"><span class="tag ${st}">${p.estoque}</span></td><td class="num"><b>${money(Math.max(0, p.estoque) * p.custo)}</b></td><td class="num">${p.minimo}</td>
      <td class="act"><button class="btn sm primary" data-act="entrada" data-id="${p.id}">+ Entrada</button>
        <button class="btn sm" data-act="ajuste" data-id="${p.id}">Ajustar</button>
        <button class="btn sm" data-act="editProduto" data-id="${p.id}">Editar</button>
        <button class="btn sm danger" data-act="excluirProduto" data-id="${p.id}">Excluir</button></td></tr>`;
  }).join('') || '<tr><td colspan="9" class="empty">Nenhum produto encontrado.</td></tr>';
}
function renderProdutos() {
  const at = db.produtos.filter(p => p.ativo);
  const movs = [...db.movimentos].sort((a, z) => z.data.localeCompare(a.data)).slice(0, 25);
  const tipoMov = { entrada: ['Entrada', 'ok'], venda: ['Venda', 'info'], ajuste: ['Ajuste', 'warn'], cancelamento: ['Cancelamento', 'muted'] };
  return `<div class="kpis">
      ${kpi('Produtos ativos', at.length, `${db.produtos.length - at.length} inativo(s)`, 'blue')}
      ${kpi('Valor em estoque (custo)', money(sum(at, p => Math.max(0, p.estoque) * p.custo)), 'quanto você investiu', 'navy')}
      ${kpi('Valor em estoque (venda)', money(sum(at, p => Math.max(0, p.estoque) * p.preco)), 'se vender tudo', 'green')}
      ${kpi('Abaixo do mínimo', at.filter(p => p.estoque <= p.minimo).length, 'precisam de reposição', 'red')}
    </div>
    <div class="toolbar">
      <input class="input search" placeholder="Buscar produto" data-in="prodBusca" value="${esc(ui.prodBusca)}">
      <select class="input" data-ch="prodCat"><option>Todos</option>${CATS.map(c => `<option ${ui.prodCat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <button class="btn" data-act="estoquePdf">${svg('printer')} Estoque (PDF)</button>
      <button class="btn" data-act="listaPrecos">${svg('printer')} Lista de preços (PDF)</button>
      <button class="btn accent" data-act="novoProduto">+ Novo produto</button>
    </div>
    <div class="card" style="margin-bottom:16px"><div class="table-wrap"><table>
      <thead><tr><th>Produto</th><th>Categoria</th><th class="num">Custo</th><th class="num">Preço</th><th class="num">Margem</th><th class="num">Estoque</th><th class="num" title="Custo × estoque">Valor total</th><th class="num">Mín.</th><th></th></tr></thead>
      <tbody id="prodBody">${prodBodyHTML()}</tbody></table></div></div>
    <div class="card"><div class="card-head"><h3>Últimas movimentações de estoque</h3></div>
      <div class="table-wrap"><table><thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th class="num">Qtd.</th><th class="num">Saldo</th><th>Obs.</th></tr></thead>
      <tbody>${movs.map(m => `<tr><td>${fmtDT(m.data)}</td><td>${esc(m.nome)}</td><td><span class="tag ${(tipoMov[m.tipo] || ['', ''])[1]}">${(tipoMov[m.tipo] || [m.tipo])[0]}</span></td>
        <td class="num">${m.qtd > 0 ? '+' : ''}${m.qtd}</td><td class="num">${m.saldo ?? ''}</td><td class="muted">${esc(m.obs)}</td></tr>`).join('')
        || '<tr><td colspan="6" class="empty">Sem movimentações ainda.</td></tr>'}</tbody></table></div></div>`;
}
function formProduto(p) {
  const n = !p; p = p || { nome: '', categoria: 'Água', preco: '', custo: '', estoque: 0, minimo: 5, retornavel: false, ativo: true };
  modal(n ? 'Novo produto' : 'Editar produto', `<form data-form="produto" data-id="${n ? '' : p.id}">
    <div class="form-grid">
      <div class="full"><label class="lbl">Nome *</label><input class="input" name="nome" required value="${esc(p.nome)}"></div>
      <div><label class="lbl">Categoria</label><select class="input" name="categoria">${CATS.map(c => `<option ${c === p.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div><label class="lbl">Estoque mínimo (alerta)</label><input class="input" type="number" min="0" name="minimo" value="${p.minimo}"></div>
      <div><label class="lbl">Preço de custo (R$)</label><input class="input" type="number" min="0" step="0.01" name="custo" value="${p.custo}"></div>
      <div><label class="lbl">Preço de venda (R$) *</label><input class="input" type="number" min="0" step="0.01" name="preco" required value="${p.preco}"></div>
      ${n ? '<div><label class="lbl">Estoque inicial</label><input class="input" type="number" min="0" name="estoque" value="0"></div>' : ''}
      <div class="full">
        <label class="check"><input type="checkbox" name="retornavel" ${p.retornavel ? 'checked' : ''}> Galão retornável (controla cascos vazios e comodato)</label>
        <label class="check"><input type="checkbox" name="ativo" ${p.ativo ? 'checked' : ''}> Ativo (aparece na tela de venda)</label>
      </div>
    </div>
    <div class="form-actions"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Salvar</button></div>
  </form>`);
}
function formEntrada(p) {
  modal(`Entrada de estoque: ${p.nome}`, `<form data-form="entrada" data-id="${p.id}">
    <p class="hint">Estoque atual: <b>${p.estoque}</b> un.</p>
    <div class="form-grid">
      <div><label class="lbl">Quantidade recebida *</label><input class="input" type="number" min="1" name="qtd" required></div>
      <div><label class="lbl">Custo unitário (R$)</label><input class="input" type="number" min="0" step="0.01" name="custo" value="${p.custo}"></div>
      <div class="full"><label class="lbl">Fornecedor / nota (opcional)</label><input class="input" name="obs" placeholder="Ex.: Distribuidora Ouro Fino, NF 1234"></div>
      <div class="full"><label class="check"><input type="checkbox" name="despesa" checked> Lançar o valor da compra nas despesas (Financeiro)</label></div>
    </div>
    <div class="form-actions"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Registrar entrada</button></div>
  </form>`);
}
function formAjuste(p) {
  modal(`Ajustar estoque: ${p.nome}`, `<form data-form="ajuste" data-id="${p.id}">
    <p class="hint">Use para corrigir o estoque após uma contagem, quebra, vazamento ou perda.</p>
    <div class="form-grid">
      <div><label class="lbl">Estoque atual no sistema</label><input class="input" value="${p.estoque}" disabled></div>
      <div><label class="lbl">Estoque real (contado) *</label><input class="input" type="number" name="novo" required value="${p.estoque}"></div>
      <div class="full"><label class="lbl">Motivo</label><input class="input" name="obs" placeholder="Ex.: contagem, galão furado, validade..."></div>
    </div>
    <div class="form-actions"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Salvar ajuste</button></div>
  </form>`);
}

/* =====================================================================
   LISTA DE PREÇOS (PDF / WhatsApp)
   ===================================================================== */
const lp = { fora: new Set(), nota: '' }; // categorias desmarcadas e observação extra
function lpProdutos() {
  return CATS.filter(c => !lp.fora.has(c))
    .map(c => [c, db.produtos.filter(p => p.ativo && p.categoria === c).sort((a, z) => a.nome.localeCompare(z.nome))])
    .filter(([, l]) => l.length);
}
function listaPrecosHTML() {
  const c = db.config;
  const grupos = lpProdutos();
  const taxa = num(c.taxaEntrega);
  return `<div class="lista-precos">
    <div class="lp-head">
      <img src="img/logo.jpg" alt="">
      <div class="lp-titulo">
        <span class="lp-badge">TABELA DE PREÇOS</span>
        <h1>${esc(c.loja)}</h1>
        <div class="lp-sub">Água mineral e bebidas em geral · ${esc(c.endereco || c.cidade)}</div>
      </div>
      <div class="lp-data">Válida a partir de<br><b>${fmtD(new Date())}</b></div>
    </div>
    <div class="lp-cols">
      ${grupos.map(([cat, l]) => `<div class="lp-cat">
        <h3>${esc(cat)}</h3>
        ${l.map(p => `<div class="lp-item"><span class="n">${esc(p.nome)}${p.retornavel ? '<small> · na troca do vasilhame</small>' : ''}</span><span class="p">${money(p.preco)}</span></div>`).join('')}
      </div>`).join('') || '<p>Nenhum produto selecionado.</p>'}
    </div>
    ${lp.nota.trim() ? `<div class="lp-nota">${esc(lp.nota.trim())}</div>` : ''}
    <div class="lp-foot">
      <div>
        <b>🚚 Fazemos entregas</b> em ${esc(c.cidade || 'toda a região')} e região${taxa > 0 ? ` · taxa de entrega ${money(taxa)}` : ''}.<br>
        <small>Preços sujeitos a alteração sem aviso prévio.</small>
      </div>
      ${c.telefone ? `<div class="lp-zap">Peça pelo WhatsApp<br><b>${esc(c.telefone)}</b></div>` : ''}
    </div>
  </div>`;
}
function listaPrecosTexto() {
  const c = db.config;
  const L = [`💧 *${c.loja}* - Tabela de preços (${fmtD(new Date())})`];
  for (const [cat, l] of lpProdutos()) {
    L.push('', `*${cat.toUpperCase()}*`);
    l.forEach(p => L.push(`• ${p.nome}: ${money(p.preco)}`));
  }
  if (lp.nota.trim()) L.push('', lp.nota.trim());
  L.push('', `🚚 Fazemos entregas em ${c.cidade || 'toda a região'} e região!`);
  if (c.telefone) L.push(`📲 Pedidos: ${c.telefone}`);
  return L.join('\n');
}
function estoqueHTML() {
  const c = db.config, agora = new Date();
  const grupos = CATS.map(cat => [cat, db.produtos.filter(p => p.categoria === cat).sort((a, z) => a.nome.localeCompare(z.nome))]).filter(([, l]) => l.length);
  const vc = p => Math.max(0, p.estoque) * p.custo, vv = p => Math.max(0, p.estoque) * p.preco;
  const todos = grupos.flatMap(([, l]) => l);
  const sit = p => p.estoque <= 0 ? '<span class="es-err">Zerado</span>' : p.estoque <= p.minimo ? '<span class="es-warn">Repor</span>' : 'OK';
  return `<div class="lista-precos rel-estoque">
    <div class="lp-head">
      <img src="img/logo.jpg" alt="">
      <div class="lp-titulo"><span class="lp-badge">RELATÓRIO DE ESTOQUE</span><h1>${esc(c.loja)}</h1>
        <div class="lp-sub">${todos.length} produto(s) · ${sum(todos, p => Math.max(0, p.estoque))} unidade(s) em estoque</div></div>
      <div class="lp-data">Emitido em<br><b>${fmtD(agora)}</b><br>${fmtH(agora)}</div>
    </div>
    <table class="es-tab"><thead><tr><th>Produto</th><th class="num">Estoque</th><th class="num">Mín.</th><th>Situação</th><th class="num">Custo un.</th><th class="num">Valor total (custo)</th><th class="num">Preço un.</th><th class="num">Valor total (venda)</th></tr></thead>
    ${grupos.map(([cat, l]) => `<tbody><tr class="es-cat"><td colspan="8">${esc(cat)}</td></tr>
      ${l.map(p => `<tr${p.ativo ? '' : ' class="es-inat"'}><td>${esc(p.nome)}${p.ativo ? '' : ' <small>(inativo)</small>'}</td><td class="num"><b>${p.estoque}</b></td><td class="num">${p.minimo}</td><td>${sit(p)}</td>
        <td class="num">${money(p.custo)}</td><td class="num"><b>${money(vc(p))}</b></td><td class="num">${money(p.preco)}</td><td class="num">${money(vv(p))}</td></tr>`).join('')}
      <tr class="es-sub"><td>Subtotal ${esc(cat)}</td><td class="num">${sum(l, p => Math.max(0, p.estoque))}</td><td colspan="3"></td><td class="num">${money(sum(l, vc))}</td><td></td><td class="num">${money(sum(l, vv))}</td></tr></tbody>`).join('')}
    <tfoot><tr><td>TOTAL GERAL</td><td class="num">${sum(todos, p => Math.max(0, p.estoque))}</td><td colspan="3"></td><td class="num">${money(sum(todos, vc))}</td><td></td><td class="num">${money(sum(todos, vv))}</td></tr></tfoot>
    </table>
    <div class="es-resumo">
      <div>Investido em estoque (custo)<b>${money(sum(todos, vc))}</b></div>
      <div>Se vender tudo (venda)<b>${money(sum(todos, vv))}</b></div>
      <div>Lucro previsto<b>${money(sum(todos, vv) - sum(todos, vc))}</b></div>
      <div>Produtos para repor<b>${todos.filter(p => p.ativo && p.estoque <= p.minimo).length}</b></div>
    </div>
  </div>`;
}
function abrirListaPrecos() {
  const cats = CATS.filter(c => db.produtos.some(p => p.ativo && p.categoria === c));
  modal('Lista de preços', `
    <label class="lbl">Categorias</label>
    <div class="chips">${cats.map(c => `<label class="chip ${lp.fora.has(c) ? '' : 'on'}"><input type="checkbox" hidden data-ch="lpCat" data-cat="${esc(c)}" ${lp.fora.has(c) ? '' : 'checked'}>${esc(c)}</label>`).join('')}</div>
    <label class="lbl">Observação (opcional)</label>
    <input class="input" data-in="lpNota" value="${esc(lp.nota)}" placeholder="Ex.: Promoção: na compra de 3 galões, ganhe 1 refrigerante 2L">
    ${db.config.telefone ? '' : '<p class="hint">Dica: cadastre o telefone da loja em Configurações para ele aparecer na lista.</p>'}
    <label class="lbl">Prévia</label>
    <div class="lp-preview" id="lpPreview">${listaPrecosHTML()}</div>
    <div class="form-actions">
      <a class="btn" id="lpWhats" href="https://wa.me/?text=${encodeURIComponent(listaPrecosTexto())}" target="_blank" rel="noopener">${svg('msg')} Enviar no WhatsApp</a>
      <button class="btn primary" data-act="lpPdf">${svg('printer')} Baixar PDF / Imprimir</button>
    </div>
    <p class="hint">Para salvar em PDF: na janela de impressão, escolha <b>"Salvar como PDF"</b> como impressora.</p>`, true);
}
function atualizarListaPrecos() {
  const pv = $('#lpPreview'); if (pv) pv.innerHTML = listaPrecosHTML();
  const w = $('#lpWhats'); if (w) w.href = 'https://wa.me/?text=' + encodeURIComponent(listaPrecosTexto());
}

/* =====================================================================
   CLIENTES
   ===================================================================== */
function cliBodyHTML() {
  const b = slug(ui.cliBusca), bd = digits(ui.cliBusca);
  const l = db.clientes.filter(c => !b || slug(c.nome).includes(b) || slug(c.bairro).includes(b) || (bd.length >= 3 && digits(c.telefone).includes(bd)))
    .sort((a, z) => a.nome.localeCompare(z.nome));
  return l.map(c => `<tr>
    <td><b>${esc(c.nome)}</b>${c.obs ? `<div class="hint">${esc(c.obs)}</div>` : ''}</td>
    <td>${c.telefone ? `${esc(c.telefone)} <a href="${waLink(c.telefone)}" target="_blank" rel="noopener" title="WhatsApp">${svg('msg').replace('<svg', '<svg width="14" height="14"')}</a>` : '<span class="muted">—</span>'}</td>
    <td>${esc(c.endereco)}${c.bairro ? `<div class="hint">${esc(c.bairro)}</div>` : ''}</td>
    <td><span class="tag ${c.tipo === 'Residencial' ? 'muted' : 'info'}">${esc(c.tipo)}</span></td>
    <td class="num">${c.galoes ? `<span class="tag warn">${c.galoes}</span>` : '0'}</td>
    <td class="num">${c.saldoFiado > 0.009 ? `<span class="tag err">${money(c.saldoFiado)}</span>` : money(0)}</td>
    <td class="act">
      ${c.saldoFiado > 0.009 ? `<button class="btn sm ok" data-act="receber" data-id="${c.id}">Receber</button>` : ''}
      ${c.galoes > 0 ? `<button class="btn sm" data-act="devolverGaloes" data-id="${c.id}">Devolução</button>` : ''}
      <button class="btn sm" data-act="historico" data-id="${c.id}">Histórico</button>
      <button class="btn sm" data-act="editCliente" data-id="${c.id}">Editar</button></td>
  </tr>`).join('') || `<tr><td colspan="7" class="empty">${db.clientes.length ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}</td></tr>`;
}
function renderClientes() {
  return `<div class="kpis">
      ${kpi('Clientes', db.clientes.length, `${db.clientes.filter(c => c.tipo !== 'Residencial').length} empresa(s)/comércio(s)`, 'blue')}
      ${kpi('Fiado a receber', money(sum(db.clientes, c => c.saldoFiado)), `${db.clientes.filter(c => c.saldoFiado > 0.009).length} cliente(s) devendo`, 'red')}
      ${kpi('Galões em comodato', sum(db.clientes, c => c.galoes), 'vasilhames emprestados', 'yellow')}
    </div>
    <div class="toolbar">
      <input class="input search" placeholder="Buscar por nome, bairro ou telefone" data-in="cliBusca" value="${esc(ui.cliBusca)}">
      <button class="btn accent" data-act="novoCliente">+ Novo cliente</button>
    </div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Nome</th><th>Telefone</th><th>Endereço</th><th>Tipo</th><th class="num">Galões</th><th class="num">Fiado</th><th></th></tr></thead>
      <tbody id="cliBody">${cliBodyHTML()}</tbody></table></div></div>`;
}
function formCliente(c, origem = '') {
  const n = !c; c = c || { nome: '', telefone: '', endereco: '', bairro: '', tipo: 'Residencial', obs: '' };
  modal(n ? 'Novo cliente' : 'Editar cliente', `<form data-form="cliente" data-id="${n ? '' : c.id}" data-origem="${origem}">
    <div class="form-grid">
      <div class="full"><label class="lbl">Nome / Empresa *</label><input class="input" name="nome" required value="${esc(c.nome)}"></div>
      <div><label class="lbl">Telefone / WhatsApp</label><input class="input" name="telefone" value="${esc(c.telefone)}" placeholder="(41) 99999-9999"></div>
      <div><label class="lbl">Tipo</label><select class="input" name="tipo">${TIPOS_CLI.map(t => `<option ${t === c.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="full"><label class="lbl">Endereço</label><input class="input" name="endereco" value="${esc(c.endereco)}" placeholder="Rua, número, complemento"></div>
      <div><label class="lbl">Bairro</label><input class="input" name="bairro" value="${esc(c.bairro)}"></div>
      <div><label class="lbl">Observações</label><input class="input" name="obs" value="${esc(c.obs)}" placeholder="Ex.: entrega às terças"></div>
    </div>
    <div class="form-actions"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Salvar</button></div>
  </form>`);
}
function enderecoCompleto(c) { return [c.endereco, c.bairro].filter(Boolean).join(' - '); }
function formReceber(c) {
  modal(`Receber fiado: ${c.nome}`, `<form data-form="receber" data-id="${c.id}">
    <p class="hint">Saldo devedor: <b>${money(c.saldoFiado)}</b></p>
    <div class="form-grid">
      <div><label class="lbl">Valor recebido *</label><input class="input" type="number" min="0.01" step="0.01" max="${c.saldoFiado}" name="valor" required value="${c.saldoFiado.toFixed(2)}"></div>
      <div><label class="lbl">Forma</label><select class="input" name="forma">${PAGTOS.filter(p => p !== 'Fiado').map(p => `<option>${p}</option>`).join('')}</select></div>
    </div>
    <div class="form-actions"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn ok">Confirmar recebimento</button></div>
  </form>`);
}
function formDevolucao(c) {
  modal(`Devolução de galões: ${c.nome}`, `<form data-form="devolucao" data-id="${c.id}">
    <p class="hint">Galões em comodato com o cliente: <b>${c.galoes}</b></p>
    <label class="lbl">Quantidade devolvida *</label><input class="input" type="number" min="1" max="${c.galoes}" name="qtd" required value="${c.galoes}">
    <div class="form-actions"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Registrar devolução</button></div>
  </form>`);
}
function verHistorico(c) {
  const vs = db.vendas.filter(v => v.clienteId === c.id).sort((a, z) => z.data.localeCompare(a.data));
  const rs = db.recebimentos.filter(r => r.clienteId === c.id).sort((a, z) => z.data.localeCompare(a.data));
  const ok = vs.filter(v => v.status !== 'cancelada');
  modal(`Histórico: ${c.nome}`, `
    <div class="kpis" style="margin-top:12px">
      ${kpi('Compras', ok.length, 'vendas concluídas', 'blue')}
      ${kpi('Total comprado', money(sum(ok, v => v.total)), ok.length ? 'última em ' + fmtD(ok[0].data) : '—', 'green')}
      ${kpi('Fiado', money(c.saldoFiado), 'em aberto', 'red')}
      ${kpi('Galões', c.galoes, 'em comodato', 'yellow')}
    </div>
    <div class="table-wrap"><table><thead><tr><th>Nº</th><th>Data</th><th>Itens</th><th>Pagamento</th><th class="num">Total</th></tr></thead><tbody>
    ${vs.map(v => `<tr class="${v.status === 'cancelada' ? 'cancel' : ''}"><td>#${v.numero}</td><td>${fmtDT(v.data)}</td><td>${v.itens.map(i => `${i.qtd}x ${esc(i.nome)}`).join(', ')}</td><td>${esc(v.pagamento)}</td><td class="num">${money(v.total)}</td></tr>`).join('')
      || '<tr><td colspan="5" class="empty">Nenhuma compra.</td></tr>'}</tbody></table></div>
    ${rs.length ? `<h4>Pagamentos de fiado</h4><div class="table-wrap"><table><tbody>${rs.map(r => `<tr><td>${fmtDT(r.data)}</td><td>${esc(r.forma)}</td><td class="num">${money(r.valor)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  `, true);
}

/* =====================================================================
   FINANCEIRO
   ===================================================================== */
function periodo() {
  const f = ui.fin, hoje = dayKey(new Date());
  switch (f.periodo) {
    case 'hoje': return [hoje, hoje];
    case '7d': return [addDays(hoje, -6), hoje];
    case 'mes': return [hoje.slice(0, 8) + '01', hoje];
    case 'mespass': {
      const ini1 = hoje.slice(0, 8) + '01';
      const fim = addDays(ini1, -1);
      return [fim.slice(0, 8) + '01', fim];
    }
    default: return [f.de || hoje, f.ate || hoje];
  }
}
// No modo nuvem só os meses recentes ficam carregados; busca o resto se o filtro pedir.
function garantirHistorico(de) {
  if (!MODO_NUVEM || !de) return;
  Promise.all(['vendas', 'despesas', 'recebimentos', 'entregas'].map(c => Nuvem.garantirDesde(c, de)))
    .then(r => { if (r.some(Boolean)) render(); });
}
function renderFinanceiro() {
  const [de, ate] = periodo();
  garantirHistorico(de);
  const inR = d => { const k = dayKey(d); return k >= de && k <= ate; };
  const vs = vendasOk().filter(v => inR(v.data));
  const fat = sum(vs, v => v.total);
  const cmv = sum(vs, v => sum(v.itens, i => i.custo * i.qtd));
  const desp = db.despesas.filter(d => inR(d.data)).sort((a, z) => z.data.localeCompare(a.data));
  const despOp = sum(desp.filter(d => d.categoria !== 'Compra de mercadoria'), d => d.valor);
  const compras = sum(desp.filter(d => d.categoria === 'Compra de mercadoria'), d => d.valor);
  const rec = db.recebimentos.filter(r => inR(r.data));
  const bruto = fat - cmv, liquido = bruto - despOp;
  const entradasCaixa = sum(vs.filter(v => v.pagamento !== 'Fiado'), v => v.total) + sum(rec, r => r.valor);

  const porPag = PAGTOS.map(p => { const l = vs.filter(v => v.pagamento === p); return [p, l.length, sum(l, v => v.total)]; });
  const porProd = {};
  vs.forEach(v => v.itens.forEach(i => {
    const o = porProd[i.nome] || (porProd[i.nome] = { qtd: 0, fat: 0, lucro: 0 });
    o.qtd += i.qtd; o.fat += i.qtd * i.preco; o.lucro += i.qtd * (i.preco - i.custo);
  }));
  const prods = Object.entries(porProd).sort((a, z) => z[1].fat - a[1].fat);
  const P = { hoje: 'Hoje', '7d': '7 dias', mes: 'Este mês', mespass: 'Mês passado', custom: 'Personalizado' };

  return `<div class="toolbar">
      <div class="chips">${Object.entries(P).map(([k, t]) => `<button class="chip ${ui.fin.periodo === k ? 'on' : ''}" data-act="finPer" data-v="${k}">${t}</button>`).join('')}</div>
      ${ui.fin.periodo === 'custom' ? `<input class="input" type="date" data-ch="fin" data-k="de" value="${ui.fin.de}"><span class="muted">até</span><input class="input" type="date" data-ch="fin" data-k="ate" value="${ui.fin.ate}">` : ''}
      <span class="muted" style="margin-left:auto">${fmtD(de)} a ${fmtD(ate)}</span>
    </div>
    <div class="kpis">
      ${kpi('Faturamento', money(fat), `${vs.length} venda(s)`, 'blue')}
      ${kpi('Ticket médio', money(vs.length ? fat / vs.length : 0), 'por venda', 'cyan')}
      ${kpi('Custo dos produtos', money(cmv), 'CMV', 'navy')}
      ${kpi('Lucro bruto', money(bruto), fat ? `${((bruto / fat) * 100).toFixed(0)}% de margem` : '—', 'green')}
      ${kpi('Despesas operacionais', money(despOp), 'sem compras de mercadoria', 'red')}
      ${kpi('Lucro líquido', money(liquido), 'lucro bruto − despesas', liquido >= 0 ? 'green' : 'red')}
    </div>
    <div class="grid2" style="margin-bottom:16px">
      <div class="card"><div class="card-head"><h3>Por forma de pagamento</h3></div><div class="table-wrap"><table>
        <thead><tr><th>Forma</th><th class="num">Vendas</th><th class="num">Total</th></tr></thead><tbody>
        ${porPag.map(([p, n, t]) => `<tr><td>${p}</td><td class="num">${n}</td><td class="num">${money(t)}</td></tr>`).join('')}
        <tr><td>Recebimentos de fiado</td><td class="num">${rec.length}</td><td class="num">${money(sum(rec, r => r.valor))}</td></tr>
        </tbody></table></div>
        <div class="card-pad" style="border-top:1px solid var(--line)">
          <div class="tot-row"><span>Entradas no caixa (sem fiado novo)</span><b>${money(entradasCaixa)}</b></div>
          <div class="tot-row"><span>Saídas (todas as despesas e compras)</span><b>− ${money(despOp + compras)}</b></div>
          <div class="tot-row" style="font-size:16px;color:var(--ink)"><span>Saldo de caixa no período</span><b>${money(entradasCaixa - despOp - compras)}</b></div>
        </div>
      </div>
      <div class="card"><div class="card-head"><h3>Produtos mais vendidos</h3></div><div class="table-wrap"><table>
        <thead><tr><th>Produto</th><th class="num">Qtd.</th><th class="num">Faturamento</th><th class="num">Lucro</th></tr></thead><tbody>
        ${prods.slice(0, 12).map(([n, o]) => `<tr><td>${esc(n)}</td><td class="num">${o.qtd}</td><td class="num">${money(o.fat)}</td><td class="num">${money(o.lucro)}</td></tr>`).join('')
          || '<tr><td colspan="4" class="empty">Sem vendas no período.</td></tr>'}</tbody></table></div></div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Despesas do período · ${money(despOp + compras)}</h3><button class="btn accent sm" data-act="novaDespesa" style="margin-left:auto">+ Nova despesa</button></div>
      <div class="table-wrap"><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="num">Valor</th><th></th></tr></thead><tbody>
      ${desp.map(d => `<tr><td>${fmtD(d.data)}</td><td>${esc(d.descricao)}</td><td><span class="tag ${d.categoria === 'Compra de mercadoria' ? 'info' : 'muted'}">${esc(d.categoria)}</span></td>
        <td class="num">${money(d.valor)}</td><td class="act"><button class="btn sm danger" data-act="delDespesa" data-id="${d.id}">Excluir</button></td></tr>`).join('')
        || '<tr><td colspan="5" class="empty">Nenhuma despesa no período.</td></tr>'}</tbody></table></div>
    </div>`;
}
function formDespesa() {
  modal('Nova despesa', `<form data-form="despesa">
    <div class="form-grid">
      <div class="full"><label class="lbl">Descrição *</label><input class="input" name="descricao" required placeholder="Ex.: gasolina da moto"></div>
      <div><label class="lbl">Categoria</label><select class="input" name="categoria">${CAT_DESP.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div><label class="lbl">Valor (R$) *</label><input class="input" type="number" min="0.01" step="0.01" name="valor" required></div>
      <div><label class="lbl">Data</label><input class="input" type="date" name="data" value="${dayKey(new Date())}"></div>
    </div>
    <div class="form-actions"><button type="button" class="btn" data-act="closeModal">Cancelar</button><button class="btn primary">Salvar</button></div>
  </form>`);
}

/* =====================================================================
   CONFIGURAÇÕES
   ===================================================================== */
function renderConfig() {
  const c = db.config;
  const lb = c.ultimoBackup ? fmtDT(c.ultimoBackup) : 'nunca';
  return `<div class="grid2">
    <div class="card card-pad"><h3>Dados da loja</h3>
      <form data-form="config">
        <label class="lbl">Nome da loja</label><input class="input" name="loja" value="${esc(c.loja)}">
        <label class="lbl">Telefone / WhatsApp</label><input class="input" name="telefone" value="${esc(c.telefone)}" placeholder="(41) 99999-9999">
        <label class="lbl">Endereço (aparece no cupom)</label><input class="input" name="endereco" value="${esc(c.endereco)}">
        <label class="lbl">Cidade (usada para abrir o mapa das entregas)</label><input class="input" name="cidade" value="${esc(c.cidade)}">
        <label class="lbl">Taxa de entrega padrão (R$)</label><input class="input" type="number" min="0" step="0.5" name="taxaEntrega" value="${c.taxaEntrega}">
        <label class="lbl">Entregadores (um por linha)</label><textarea class="input" name="entregadores" rows="3">${esc(c.entregadores.join('\n'))}</textarea>
        <label class="check"><input type="checkbox" name="permitirSemEstoque" ${c.permitirSemEstoque ? 'checked' : ''}> Permitir vender mesmo sem estoque no sistema</label>
        <div class="form-actions"><button class="btn primary">Salvar configurações</button></div>
      </form>
    </div>
    <div class="card card-pad"><h3>Backup dos dados</h3>
      ${MODO_NUVEM
        ? `<p>Os dados estão salvos <b>na nuvem (Firebase)</b> e sincronizados entre todos os aparelhos. Mesmo assim, baixe um backup de vez em quando (uma vez por mês) e guarde num lugar seguro.</p>`
        : `<p>Todos os dados ficam salvos <b>neste navegador, neste computador</b>. Se limpar o histórico/dados do navegador ou trocar de computador, eles somem.
      Por isso, <b>faça backup toda semana</b> e guarde o arquivo num pen drive, no Google Drive ou no OneDrive.</p>`}
      <p class="hint">Último backup: <b>${lb}</b></p>
      <div class="row" style="flex-wrap:wrap">
        <button class="btn primary" data-act="exportar">Baixar backup (.json)</button>
        <label class="btn">Restaurar backup<input type="file" accept=".json,application/json" data-ch="importar" hidden></label>
      </div>
      ${MODO_NUVEM ? '' : `<hr style="border:0;border-top:1px solid var(--line);margin:22px 0">
      <h3 style="color:var(--red)">Zona de perigo</h3>
      <p class="hint">Apaga vendas, clientes, entregas e despesas e volta para os produtos de exemplo. Faça backup antes.</p>
      <button class="btn danger" data-act="resetar">Apagar todos os dados</button>`}
    </div>
  </div>`;
}
async function exportar() {
  let dados = db;
  if (MODO_NUVEM) {
    toast('Gerando backup com todos os dados da nuvem...');
    try { dados = await Nuvem.exportarTudo(); }
    catch (e) { return toast('Não foi possível gerar o backup: ' + e.message, 'err'); }
  }
  db.config.ultimoBackup = new Date().toISOString();
  save();
  const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `backup-agua-paris-${dayKey(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Backup baixado. Guarde o arquivo em local seguro.');
  if (ui.page === 'painel' || ui.page === 'config') render();
}
function importar(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.produtos) || !Array.isArray(d.vendas)) throw new Error('arquivo não é um backup deste sistema');
      enviarBackup(migrate(d));
    } catch (e) { toast('Não foi possível restaurar: ' + e.message, 'err'); }
  };
  r.readAsText(file);
}
function enviarBackup(d) {
  const resumo = `${d.produtos.length} produtos, ${d.clientes.length} clientes, ${d.vendas.length} vendas`;
  if (MODO_NUVEM) {
    if (!confirm(`Enviar este backup para a nuvem?\n${resumo}.\nRegistros com o mesmo código serão substituídos.`)) return;
    const n = Nuvem.importarTudo(d);
    Nuvem.precisaSetup = false;
    ui.cart = []; ui.draft = newDraft();
    render(); toast(`Enviando ${n} registros para a nuvem...`);
    return;
  }
  if (!confirm(`Restaurar este backup?\n${resumo}.\nOs dados atuais serão substituídos.`)) return;
  db = d; save();
  ui.cart = []; ui.draft = newDraft();
  render(); toast('Backup restaurado com sucesso!');
}

/* ---------- Primeira vez na nuvem ---------- */
function dadosLocaisAntigos() {
  try { const raw = localStorage.getItem(KEY); return raw ? migrate(JSON.parse(raw)) : null; } catch (e) { return null; }
}
function renderSetup() {
  const loc = dadosLocaisAntigos();
  const temLocal = loc && (loc.vendas.length || loc.clientes.length);
  return `<div class="card card-pad setup">
    <h2>Bem-vindo à nuvem! ☁️</h2>
    <p>A base de dados do Firebase está vazia. Como você quer começar?</p>
    <div class="setup-opts">
      ${temLocal ? `<button class="btn primary big" data-act="setupLocal">Enviar os dados deste computador<br><small>${loc.produtos.length} produtos, ${loc.clientes.length} clientes, ${loc.vendas.length} vendas</small></button>` : ''}
      <label class="btn big ${temLocal ? '' : 'primary'}">Restaurar um arquivo de backup (.json)<input type="file" accept=".json,application/json" data-ch="importar" hidden></label>
      <button class="btn big" data-act="setupExemplo">Começar com os produtos de exemplo</button>
    </div>
  </div>`;
}
window.aoMudarRemoto = () => {
  if (Nuvem.precisaSetup && (db.produtos.length || Nuvem.synced['meta:config'])) Nuvem.precisaSetup = false;
  renderNav();
  const a = document.activeElement;
  const digitando = a && $('#content').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  if (ui.page === 'pdv' && !Nuvem.precisaSetup) {
    const g = $('#prodGrid'); if (g) g.innerHTML = prodGridHTML();
    if (!digitando) renderCart();
    return;
  }
  if (digitando) { clearTimeout(window._rt); window._rt = setTimeout(window.aoMudarRemoto, 1500); return; }
  render();
};

/* =====================================================================
   AÇÕES (cliques), ENTRADAS (digitação), MUDANÇAS e FORMULÁRIOS
   ===================================================================== */
const ACTIONS = {
  go: d => go(d.p),
  sair: () => Nuvem.sair(),
  setupLocal: () => { const loc = dadosLocaisAntigos(); if (loc) enviarBackup(loc); },
  setupExemplo: () => {
    const s = seed();
    db.produtos = s.produtos; db.config = { ...s.config, ...db.config };
    Nuvem.precisaSetup = false;
    db.produtos.forEach(p => mov(p, 'entrada', p.estoque, 'Estoque inicial (exemplo)'));
    save(); render(); toast('Produtos de exemplo criados. Ajuste os preços em Produtos e estoque.');
  },
  closeModal,
  exportar,
  // PDV
  pdvCat: d => { ui.pdvCat = d.cat; render(); },
  addCart: d => addCart(d.id),
  qty: d => { const l = ui.cart[d.i]; if (l) setQtd(+d.i, l.qtd + +d.d); },
  rmLine: d => { ui.cart.splice(+d.i, 1); renderCart(); },
  limparVenda: () => { ui.cart = []; ui.draft = newDraft(); renderCart(); },
  tipo: d => {
    ui.draft.tipo = d.v;
    const c = cliente(ui.draft.clienteId);
    if (d.v === 'entrega' && !ui.draft.endereco && c) ui.draft.endereco = enderecoCompleto(c);
    renderCart();
  },
  pagto: d => { ui.draft.pagamento = d.v; if (d.v !== 'Dinheiro') ui.draft.recebido = ''; renderCart(); },
  finalizar: finalizarVenda,
  novoCliente: d => formCliente(null, d.origem || ''),
  // Vendas
  verVenda: d => mostrarCupom(d.id),
  imprimirVenda: d => { const v = db.vendas.find(x => x.id === d.id); if (v) imprimir(cupomHTML(v)); },
  cancelarVenda: d => cancelarVenda(d.id),
  excluirVenda: d => excluirVenda(d.id),
  excluirProduto: d => excluirProduto(d.id),
  vfHoje: () => { ui.vf.de = ui.vf.ate = dayKey(new Date()); render(); },
  // Entregas
  entTab: d => { ui.entTab = d.v; render(); },
  entStatus: d => setEntStatus(d.id, d.v),
  novaEntrega: () => { ui.draft.tipo = 'entrega'; go('pdv'); },
  // Produtos
  novoProduto: () => formProduto(null),
  listaPrecos: abrirListaPrecos,
  estoquePdf: () => imprimir(estoqueHTML(), 'a4', `Estoque - ${db.config.loja} - ${fmtD(new Date()).replace(/\//g, '-')}`),
  lpPdf: () => imprimir(listaPrecosHTML(), 'a4', `Tabela de preços - ${db.config.loja} - ${fmtD(new Date()).replace(/\//g, '-')}`),
  editProduto: d => formProduto(prod(d.id)),
  entrada: d => formEntrada(prod(d.id)),
  ajuste: d => formAjuste(prod(d.id)),
  // Clientes
  editCliente: d => formCliente(cliente(d.id)),
  receber: d => formReceber(cliente(d.id)),
  devolverGaloes: d => formDevolucao(cliente(d.id)),
  historico: d => verHistorico(cliente(d.id)),
  // Financeiro
  finPer: d => { ui.fin.periodo = d.v; render(); },
  novaDespesa: formDespesa,
  delDespesa: d => {
    const x = db.despesas.find(z => z.id === d.id);
    if (x && confirm(`Excluir a despesa "${x.descricao}" (${money(x.valor)})?`)) { db.despesas = db.despesas.filter(z => z.id !== d.id); save(); render(); }
  },
  // Configurações
  resetar: () => {
    if (prompt('Isso apaga TODOS os dados. Digite APAGAR para confirmar:') !== 'APAGAR') return toast('Nada foi apagado.', 'warn');
    db = seed(); save(); ui.cart = []; ui.draft = newDraft(); render(); toast('Dados apagados.', 'warn');
  },
};

const INPUTS = {
  pdvBusca: el => { ui.pdvBusca = el.value; $('#prodGrid').innerHTML = prodGridHTML(); },
  draft: el => { ui.draft[el.dataset.k] = el.value; updateTotals(); },
  vfBusca: el => { ui.vf.busca = el.value; $('#vendasBox').innerHTML = vendasBodyHTML(); },
  prodBusca: el => { ui.prodBusca = el.value; $('#prodBody').innerHTML = prodBodyHTML(); },
  cliBusca: el => { ui.cliBusca = el.value; $('#cliBody').innerHTML = cliBodyHTML(); },
  lpNota: el => { lp.nota = el.value; atualizarListaPrecos(); },
};

const CHANGES = {
  qtySet: el => setQtd(+el.dataset.i, el.value),
  cascos: el => {
    const l = ui.cart[+el.dataset.i]; if (!l) return;
    l.devolvidos = Math.max(0, Math.min(l.qtd, int(el.value)));
    renderCart();
  },
  cliente: el => {
    ui.draft.clienteId = el.value;
    const c = cliente(el.value);
    if (c && ui.draft.tipo === 'entrega') ui.draft.endereco = enderecoCompleto(c);
    renderCart();
  },
  draftSel: el => { ui.draft[el.dataset.k] = el.value; },
  vf: el => { ui.vf[el.dataset.k] = el.value; garantirHistorico(ui.vf.de); $('#vendasBox').innerHTML = vendasBodyHTML(); },
  entEntregador: el => { const e = db.entregas.find(x => x.id === el.dataset.id); if (e) { e.entregador = el.value; save(); toast(`Entregador: ${el.value}`); } },
  prodCat: el => { ui.prodCat = el.value; $('#prodBody').innerHTML = prodBodyHTML(); },
  lpCat: el => {
    if (el.checked) lp.fora.delete(el.dataset.cat); else lp.fora.add(el.dataset.cat);
    el.parentElement.classList.toggle('on', el.checked);
    atualizarListaPrecos();
  },
  fin: el => { ui.fin[el.dataset.k] = el.value; render(); },
  importar: el => { if (el.files[0]) importar(el.files[0]); el.value = ''; },
};

const FORMS = {
  produto: (f, form) => {
    const id = form.dataset.id;
    const dados = {
      nome: f.nome.trim(), categoria: f.categoria, preco: r2(num(f.preco)), custo: r2(num(f.custo)),
      minimo: Math.max(0, int(f.minimo)), retornavel: !!f.retornavel, ativo: !!f.ativo,
    };
    if (!dados.nome) return toast('Informe o nome do produto.', 'err');
    if (id) Object.assign(prod(id), dados);
    else {
      const p = { id: uid(), ...dados, estoque: Math.max(0, int(f.estoque)) };
      db.produtos.push(p);
      if (p.estoque) mov(p, 'entrada', p.estoque, 'Estoque inicial');
    }
    save(); closeModal(); render(); toast('Produto salvo.');
  },
  entrada: (f, form) => {
    const p = prod(form.dataset.id), q = int(f.qtd), custo = r2(num(f.custo));
    if (q <= 0) return toast('Informe a quantidade.', 'err');
    p.estoque += q;
    if (custo > 0) p.custo = custo;
    mov(p, 'entrada', q, f.obs || 'Compra', custo);
    if (f.despesa && custo > 0) {
      db.despesas.push({ id: uid(), data: dayKey(new Date()), descricao: `Compra: ${q}x ${p.nome}${f.obs ? ' (' + f.obs + ')' : ''}`, categoria: 'Compra de mercadoria', valor: r2(q * custo) });
    }
    save(); closeModal(); render(); toast(`+${q} ${p.nome}. Estoque: ${p.estoque}`);
  },
  ajuste: (f, form) => {
    const p = prod(form.dataset.id), novo = int(f.novo), dif = novo - p.estoque;
    if (!dif) { closeModal(); return; }
    p.estoque = novo;
    mov(p, 'ajuste', dif, f.obs || 'Ajuste manual');
    save(); closeModal(); render(); toast(`Estoque de ${p.nome} ajustado para ${novo}.`);
  },
  cliente: (f, form) => {
    const id = form.dataset.id;
    const dados = { nome: f.nome.trim(), telefone: f.telefone.trim(), endereco: f.endereco.trim(), bairro: f.bairro.trim(), tipo: f.tipo, obs: f.obs.trim() };
    if (!dados.nome) return toast('Informe o nome.', 'err');
    let c;
    if (id) { c = cliente(id); Object.assign(c, dados); }
    else { c = { id: uid(), ...dados, saldoFiado: 0, galoes: 0, criadoEm: new Date().toISOString() }; db.clientes.push(c); }
    save(); closeModal();
    if (form.dataset.origem === 'pdv') {
      ui.draft.clienteId = c.id;
      if (ui.draft.tipo === 'entrega') ui.draft.endereco = enderecoCompleto(c);
      renderCart();
    } else render();
    toast('Cliente salvo.');
  },
  receber: (f, form) => {
    const c = cliente(form.dataset.id), v = r2(num(f.valor));
    if (v <= 0) return toast('Informe o valor.', 'err');
    if (v > c.saldoFiado + 0.009) return toast('Valor maior que o saldo devedor.', 'err');
    c.saldoFiado = r2(Math.max(0, c.saldoFiado - v));
    db.recebimentos.push({ id: uid(), data: new Date().toISOString(), clienteId: c.id, clienteNome: c.nome, valor: v, forma: f.forma });
    save(); closeModal(); render(); toast(`Recebido ${money(v)} de ${c.nome}.`);
  },
  devolucao: (f, form) => {
    const c = cliente(form.dataset.id), q = int(f.qtd);
    if (q <= 0 || q > c.galoes) return toast('Quantidade inválida.', 'err');
    c.galoes -= q;
    save(); closeModal(); render(); toast(`${q} galão(ões) devolvido(s) por ${c.nome}.`);
  },
  despesa: f => {
    const v = r2(num(f.valor));
    if (!f.descricao.trim() || v <= 0) return toast('Preencha descrição e valor.', 'err');
    db.despesas.push({ id: uid(), data: f.data || dayKey(new Date()), descricao: f.descricao.trim(), categoria: f.categoria, valor: v });
    save(); closeModal(); render(); toast('Despesa registrada.');
  },
  config: f => {
    const c = db.config;
    c.loja = f.loja.trim() || 'Água Paris e Cia';
    c.telefone = f.telefone.trim(); c.endereco = f.endereco.trim(); c.cidade = f.cidade.trim();
    c.taxaEntrega = r2(Math.max(0, num(f.taxaEntrega)));
    c.entregadores = f.entregadores.split('\n').map(s => s.trim()).filter(Boolean);
    if (!c.entregadores.length) c.entregadores = ['Entregador 1'];
    c.permitirSemEstoque = !!f.permitirSemEstoque;
    ui.draft = { ...ui.draft, taxa: ui.draft.taxa === '' ? c.taxaEntrega : ui.draft.taxa };
    save(); render(); toast('Configurações salvas.');
  },
};

/* ---------- Eventos globais ---------- */
document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closeModal();
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn({ ...el.dataset }, el); }
});
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && INPUTS[el.dataset.in]) INPUTS[el.dataset.in](el); });
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && CHANGES[el.dataset.ch]) CHANGES[el.dataset.ch](el); });
document.addEventListener('submit', e => {
  const form = e.target, fn = FORMS[form.dataset.form];
  if (!fn) return;
  e.preventDefault();
  fn(Object.fromEntries(new FormData(form)), form);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#modal').classList.contains('open')) closeModal();
  else if (e.key === 'F2') { e.preventDefault(); go('pdv'); }
  else if (e.key === 'Enter' && e.target.id === 'pdvBusca') {
    const p = pdvLista()[0];
    if (p) { addCart(p.id); ui.pdvBusca = ''; e.target.value = ''; $('#prodGrid').innerHTML = prodGridHTML(); }
  }
});
window.addEventListener('hashchange', route);
window.addEventListener('storage', e => { if (!MODO_NUVEM && e.key === KEY) { db = load(); render(); } });

/* ---------- Início ---------- */
$('#today').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
setInterval(() => { if (ui.page === 'entregas' && !$('#modal').classList.contains('open')) render(); }, 60000);
if (MODO_NUVEM) Nuvem.iniciar();
else if (NUVEM_CONFIGURADA) {
  // Firebase configurado, mas as bibliotecas não carregaram (sem internet na primeira abertura).
  $('#content').innerHTML = `<div class="card card-pad empty">${svg('alert')}<h3>Sem conexão</h3>
    <p>Não foi possível carregar o sistema da nuvem. Verifique a internet e recarregue a página.</p>
    <button class="btn primary" onclick="location.reload()">Tentar de novo</button></div>`;
} else route();
