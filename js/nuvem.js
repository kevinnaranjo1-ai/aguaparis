'use strict';
/* =====================================================================
   Sincronização com Firebase (Authentication + Firestore)
   - Os dados ficam em coleções do Firestore, um documento por registro.
   - O app continua trabalhando com o objeto "db" em memória; a cada
     save() só os registros alterados são enviados.
   - Estoque, fiado, galões e numeração de vendas usam increment(),
     para não haver conflito entre dois aparelhos ao mesmo tempo.
   - Funciona sem internet: grava no aparelho e envia quando voltar.
   ===================================================================== */

const COLECOES = ['produtos', 'clientes', 'vendas', 'entregas', 'movimentos', 'despesas', 'recebimentos'];
const CONTADORES = { produtos: ['estoque'], clientes: ['saldoFiado', 'galoes'] };
// Coleções que crescem sempre: só os últimos N dias ficam "ao vivo".
// Períodos mais antigos são buscados sob demanda (relatórios / vendas).
const JANELA = { vendas: ['data', 120], entregas: ['criadoEm', 45], movimentos: ['data', 45], despesas: ['data', 400], recebimentos: ['data', 400] };

function stable(o) {
  if (Array.isArray(o)) return '[' + o.map(stable).join(',') + ']';
  if (o && typeof o === 'object') return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}';
  return JSON.stringify(o);
}
const limpo = o => JSON.parse(JSON.stringify(o));

const Nuvem = {
  fs: null, auth: null, usuario: null,
  synced: {}, desde: {}, prontos: new Set(), unsub: [],
  carregado: false, precisaSetup: false, pendentes: 0,

  configurado() {
    const c = window.FIREBASE_CONFIG;
    return !!(c && c.apiKey && c.apiKey !== 'COLE_AQUI' && c.projectId);
  },

  iniciar() {
    firebase.initializeApp(window.FIREBASE_CONFIG);
    this.auth = firebase.auth();
    this.fs = firebase.firestore();
    this.fs.enablePersistence({ synchronizeTabs: true })
      .catch(e => console.warn('Cache offline indisponível:', e.code));
    window.addEventListener('online', () => this.status());
    window.addEventListener('offline', () => this.status());
    this.carregando('Conectando...');
    this.auth.onAuthStateChanged(u => (u ? this.entrar(u) : this.telaLogin()));
  },

  /* ---------- Login ---------- */
  telaLogin(msg = '') {
    this.parar();
    let el = document.getElementById('login');
    if (!el) { el = document.createElement('div'); el.id = 'login'; document.body.appendChild(el); }
    el.innerHTML = `<form class="login-card" id="loginForm">
      <img class="login-logo" src="img/logo.jpg" alt="Água Paris e Cia">
      <p class="muted">Entre para acessar o sistema da loja</p>
      <label class="lbl">E-mail</label><input class="input" type="email" name="email" required autocomplete="username">
      <label class="lbl">Senha</label><input class="input" type="password" name="senha" required autocomplete="current-password">
      <div class="login-erro">${esc(msg)}</div>
      <button class="btn primary big">Entrar</button>
    </form>`;
    el.style.display = 'flex';
    el.querySelector('input').focus();
    el.querySelector('#loginForm').onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), b = e.target.querySelector('button');
      b.disabled = true; b.textContent = 'Entrando...';
      try { await this.auth.signInWithEmailAndPassword(String(f.get('email')).trim(), f.get('senha')); }
      catch (err) { this.telaLogin(this.msgErro(err)); }
    };
  },
  msgErro(e) {
    const c = e && e.code;
    if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email', 'auth/invalid-login-credentials'].includes(c)) return 'E-mail ou senha incorretos.';
    if (c === 'auth/too-many-requests') return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
    if (c === 'auth/network-request-failed') return 'Sem conexão com a internet.';
    return (e && e.message) || 'Erro ao entrar.';
  },
  sair() {
    if (this.pendentes > 0 && !confirm('Ainda há dados sendo enviados para a nuvem. Sair mesmo assim?')) return;
    this.auth.signOut();
  },

  /* ---------- Carregamento ---------- */
  entrar(u) {
    this.usuario = u;
    const el = document.getElementById('login');
    if (el) el.style.display = 'none';
    this.carregando('Carregando dados...');
    this.assinar();
  },
  carregando(msg) {
    const c = document.getElementById('content');
    if (c) c.innerHTML = `<div class="loading"><div class="spinner"></div>${esc(msg)}</div>`;
  },
  assinar() {
    this.parar();
    const total = COLECOES.length + 1;
    const pronto = n => { if (this.prontos.has(n)) return; this.prontos.add(n); if (this.prontos.size === total) this.carregou(); };

    this.unsub.push(this.fs.collection('meta').onSnapshot(s => {
      s.docChanges().forEach(ch => {
        const d = ch.doc.data();
        this.synced['meta:' + ch.doc.id] = stable(d);
        if (ch.doc.id === 'config') db.config = { ...db.config, ...d };
        if (ch.doc.id === 'seq') db.seq = { ...db.seq, ...d };
      });
      pronto('meta'); this.aposRemoto(s);
    }, e => this.erro(e)));

    for (const c of COLECOES) {
      let q = this.fs.collection(c);
      if (JANELA[c]) {
        const [campo, dias] = JANELA[c];
        this.desde[c] = dayKey(new Date(Date.now() - dias * 864e5));
        q = q.where(campo, '>=', this.desde[c]);
      }
      this.synced[c] = {};
      this.unsub.push(q.onSnapshot(s => { this.aplicar(c, s); pronto(c); this.aposRemoto(s); }, e => this.erro(e)));
    }
  },
  aplicar(c, s) {
    const arr = db[c], map = this.synced[c];
    const idx = new Map(arr.map((x, i) => [x.id, i]));
    let removeu = false;
    s.docChanges().forEach(ch => {
      const id = ch.doc.id;
      if (ch.type === 'removed') {
        // Saiu da janela ou foi apagado em outro aparelho: só tira da memória.
        const i = idx.get(id);
        if (i !== undefined) { arr[i] = null; removeu = true; }
        delete map[id];
        return;
      }
      const d = { ...ch.doc.data(), id };
      const i = idx.get(id);
      if (i !== undefined) arr[i] = d; else { idx.set(id, arr.length); arr.push(d); }
      map[id] = stable(d);
    });
    if (removeu) db[c] = arr.filter(Boolean);
  },
  carregou() {
    this.carregado = true;
    this.precisaSetup = !this.synced['meta:config'] && db.produtos.length === 0;
    this.status();
    route();
  },
  aposRemoto(s) {
    if (!this.carregado || s.metadata.hasPendingWrites) return; // eco das gravações deste aparelho
    if (typeof window.aoMudarRemoto === 'function') window.aoMudarRemoto();
  },
  parar() {
    this.unsub.forEach(f => { try { f(); } catch (e) { /* ignorado */ } });
    this.unsub = []; this.prontos.clear(); this.synced = {}; this.desde = {};
    this.carregado = false;
    db = vazio();
  },

  /* ---------- Gravação ---------- */
  sync() {
    if (!this.carregado || !this.usuario) return;
    const ops = [];
    for (const c of COLECOES) {
      const map = this.synced[c] || (this.synced[c] = {});
      const vivos = new Set();
      for (const o of db[c]) {
        if (!o.id) o.id = uid();
        vivos.add(o.id);
        const atual = limpo(o), js = stable(atual), ant = map[o.id];
        if (js === ant) continue;
        const ref = this.fs.collection(c).doc(o.id);
        if (ant && CONTADORES[c]) {
          const prev = JSON.parse(ant), dados = { ...atual };
          for (const k of CONTADORES[c]) {
            const delta = r2((Number(atual[k]) || 0) - (Number(prev[k]) || 0));
            if (delta) dados[k] = firebase.firestore.FieldValue.increment(delta); else delete dados[k];
          }
          ops.push(['set', ref, dados, true]);
        } else ops.push(['set', ref, atual, false]);
        map[o.id] = js;
      }
      for (const id of Object.keys(map)) {
        if (!vivos.has(id)) { ops.push(['del', this.fs.collection(c).doc(id)]); delete map[id]; }
      }
    }
    const cfg = limpo(db.config), jc = stable(cfg);
    if (jc !== this.synced['meta:config']) { ops.push(['set', this.fs.collection('meta').doc('config'), cfg, true]); this.synced['meta:config'] = jc; }
    const seqAnt = this.synced['meta:seq'] ? JSON.parse(this.synced['meta:seq']) : null;
    const seqNovo = limpo(db.seq);
    if (stable(seqNovo) !== this.synced['meta:seq']) {
      const ref = this.fs.collection('meta').doc('seq');
      if (seqAnt) {
        const delta = (seqNovo.venda || 1) - (seqAnt.venda || 1);
        if (delta) ops.push(['set', ref, { venda: firebase.firestore.FieldValue.increment(delta) }, true]);
      } else ops.push(['set', ref, seqNovo, false]);
      this.synced['meta:seq'] = stable(seqNovo);
    }
    this.enviar(ops);
  },
  enviar(ops) {
    for (let i = 0; i < ops.length; i += 450) {
      const b = this.fs.batch();
      ops.slice(i, i + 450).forEach(op => {
        if (op[0] === 'del') b.delete(op[1]);
        else if (op[3]) b.set(op[1], op[2], { merge: true });
        else b.set(op[1], op[2]);
      });
      this.pendentes++; this.status();
      b.commit()
        .then(() => { this.pendentes--; this.status(); })
        .catch(e => { this.pendentes--; this.status(); this.erro(e); });
    }
  },

  /* ---------- Histórico antigo / backup ---------- */
  async garantirDesde(c, desde) {
    if (!this.carregado || !JANELA[c] || !this.desde[c] || desde >= this.desde[c]) return false;
    const campo = JANELA[c][0], ate = this.desde[c];
    this.desde[c] = desde;
    try {
      const s = await this.fs.collection(c).where(campo, '>=', desde).where(campo, '<', ate).get();
      const ids = new Set(db[c].map(x => x.id));
      s.forEach(doc => {
        if (ids.has(doc.id)) return;
        const d = { ...doc.data(), id: doc.id };
        db[c].push(d); this.synced[c][doc.id] = stable(d);
      });
      return s.size > 0;
    } catch (e) { this.desde[c] = ate; this.erro(e); return false; }
  },
  async exportarTudo() {
    const out = { versao: 1, exportadoEm: new Date().toISOString(), config: limpo(db.config), seq: limpo(db.seq) };
    for (const c of COLECOES) {
      const s = await this.fs.collection(c).get();
      out[c] = s.docs.map(d => ({ ...d.data(), id: d.id }));
    }
    return out;
  },
  importarTudo(d) {
    const ops = [];
    for (const c of COLECOES) {
      for (const o of d[c] || []) {
        if (!o.id) o.id = uid();
        ops.push(['set', this.fs.collection(c).doc(o.id), limpo(o), false]);
      }
    }
    ops.push(['set', this.fs.collection('meta').doc('config'), limpo({ ...seed().config, ...d.config }), false]);
    ops.push(['set', this.fs.collection('meta').doc('seq'), { venda: Math.max(Number(d.seq && d.seq.venda) || 1, Number(db.seq.venda) || 1) }, false]);
    // Força os snapshots a substituírem o que está na memória.
    this.enviar(ops);
    return ops.length;
  },

  /* ---------- Status / erros ---------- */
  status() {
    const el = document.getElementById('syncStatus');
    if (!el) return;
    const online = navigator.onLine;
    const [cls, txt] = !online ? ['off', 'Sem internet: salvando no aparelho']
      : this.pendentes > 0 ? ['sync', 'Sincronizando...'] : ['on', 'Nuvem sincronizada'];
    el.className = 'sync-status ' + cls;
    el.innerHTML = `<i></i>${txt}${this.usuario ? `<small>${esc(this.usuario.email)}</small><button data-act="sair">Sair</button>` : ''}`;
    // Versão compacta para celular (barra superior)
    const mini = document.getElementById('syncMini');
    if (mini) {
      mini.className = 'sync-mini ' + (this.usuario ? cls : '');
      mini.innerHTML = this.usuario ? `<i title="${esc(txt)}"></i><button data-act="sair" title="${esc(this.usuario.email)}">Sair</button>` : '';
    }
  },
  erro(e) {
    console.error(e);
    if (e && e.code === 'permission-denied') toast('Sem permissão no Firestore: confira se este e-mail está nas regras de segurança.', 'err');
    else if (e && e.code !== 'unavailable') toast('Erro na nuvem: ' + (e.message || e), 'err');
  },
};
