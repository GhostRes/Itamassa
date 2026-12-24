/* Firebase: login + dados compartilhados. Sem configuração, o sistema salva só no navegador. */
(function () {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg) return;
  const tela = document.createElement('div');
  tela.id = 'login';
  tela.innerHTML =
    '<div class="card"><h2>Controle de Perda de Massas</h2><p id="lmsg">Carregando…</p><div id="lcampos" hidden><label>E-mail<input type="email" id="lemail" autocomplete="username"></label><label>Senha<input type="password" id="lsenha" autocomplete="current-password"></label><button class="on" id="lentrar">Entrar</button></div></div>';
  document.body.appendChild(tela);
  const q = (s) => tela.querySelector(s),
    msg = (t) => (q('#lmsg').textContent = t),
    local = Storage.prototype.setItem,
    base = { mov: {}, dados: {} };
  let db,
    pronto = false,
    parar = [];
  const erro = (e) => {
    console.error('Firebase:', e);
    const m =
      e && e.code == 'permission-denied'
        ? 'Usuário sem permissão. Cadastre o UID na coleção usuarios.'
        : 'Falha no Firebase: ' + (e && (e.code || e.message));
    msg(m);
    tela.hidden = false;
  };
  function envia(col, id, v) {
    if (base[col][id] === v) return;
    base[col][id] = v;
    db.collection(col).doc(id).set({ v }).catch(erro);
  }
  const mapa = (a) => Object.fromEntries(a.map((m) => [m.data + '_' + m.p, JSON.stringify(m)]));
  const CHAVES = ['sub-v1', 'cad-v1', 'acab-v1', 'fech-v1'];
  Storage.prototype.setItem = function (k, v) {
    local.call(this, k, v);
    if (!pronto || this !== window.localStorage) return;
    if (k == 'perda-v3') {
      const n = mapa(JSON.parse(v));
      for (const id in n) envia('mov', id, n[id]);
      for (const id in base.mov)
        if (!(id in n)) {
          delete base.mov[id];
          db.collection('mov').doc(id).delete().catch(erro);
        }
    } else if (CHAVES.includes(k)) envia('dados', k, v);
  };
  function redesenha() {
    const a = document.activeElement;
    if (!a || !/INPUT|SELECT|TEXTAREA/.test(a.tagName)) render();
  }
  function aplica(k, v) {
    local.call(localStorage, k, v);
    const o = JSON.parse(v);
    if (k == 'sub-v1') S = o;
    else if (k == 'acab-v1') ACAB = o;
    else if (k == 'fech-v1') FECH = o;
    else if (k == 'cad-v1') {
      STD.splice(0, STD.length, ...o.std);
      PAST.splice(0, PAST.length, ...o.past);
      Object.assign(SUB, o.sub);
    }
  }
  function ouvir() {
    let a = false,
      b = false;
    const ok = () => {
      if (a && b) {
        pronto = true;
        tela.hidden = true;
        abrir(D.data, D.p);
        render();
      }
    };
    parar = [
      db.collection('mov').onSnapshot((s) => {
        base.mov = {};
        s.forEach((d) => (base.mov[d.id] = d.data().v));
        M = Object.values(base.mov).map((v) => JSON.parse(v));
        local.call(localStorage, 'perda-v3', JSON.stringify(M));
        a = true;
        pronto ? redesenha() : ok();
      }, erro),
      db.collection('dados').onSnapshot((s) => {
        s.forEach((d) => {
          if (!CHAVES.includes(d.id)) return;
          const v = d.data().v;
          base.dados[d.id] = v;
          aplica(d.id, v);
        });
        b = true;
        pronto ? redesenha() : ok();
      }, erro),
    ];
  }
  const AJUDA =
    'O banco não respondeu. Confira no console do Firebase se o Firestore Database foi criado ' +
    'com o ID (default), e desative bloqueadores de anúncio. Depois recarregue a página.';
  function comLimite(promessa, ms) {
    return new Promise((ok, falha) => {
      const relogio = setTimeout(() => falha(new Error(AJUDA)), ms);
      promessa.then(ok, falha).finally(() => clearTimeout(relogio));
    });
  }
  async function inicia() {
    msg('Sincronizando…');
    const meta = await comLimite(db.collection('dados').doc('meta').get(), 15000);
    if (!meta.exists) {
      msg('Primeiro acesso: enviando os dados deste aparelho…');
      const lote = [
        ['sub-v1', S],
        ['cad-v1', { std: STD, past: PAST, sub: SUB }],
        ['acab-v1', ACAB],
        ['fech-v1', FECH],
      ].map(([k, o]) =>
        db
          .collection('dados')
          .doc(k)
          .set({ v: JSON.stringify(o) }),
      );
      for (const [id, v] of Object.entries(mapa(M)))
        lote.push(db.collection('mov').doc(id).set({ v }));
      await Promise.all(lote);
      await db.collection('dados').doc('meta').set({ v: '1' });
    }
    ouvir();
  }
  function liga() {
    firebase.initializeApp(cfg);
    const auth = firebase.auth();
    db = firebase.firestore();
    if (db.enablePersistence) db.enablePersistence().catch(() => {});
    const entrar = () =>
      auth
        .signInWithEmailAndPassword(q('#lemail').value.trim(), q('#lsenha').value)
        .catch(() => msg('E-mail ou senha inválidos.'));
    q('#lentrar').onclick = entrar;
    q('#lsenha').onkeydown = (e) => {
      if (e.key == 'Enter') {
        e.stopPropagation();
        entrar();
      }
    };
    auth.onAuthStateChanged((u) => {
      if (u) {
        q('#lcampos').hidden = true;
        if (!document.getElementById('sair')) {
          const s = document.createElement('button');
          s.id = 'sair';
          s.textContent = 'Sair';
          s.onclick = () => auth.signOut().then(() => location.reload());
          document.querySelector('header>div').appendChild(s);
        }
        inicia().catch(erro);
      } else {
        pronto = false;
        parar.forEach((f) => f());
        msg('Entre com seu e-mail e senha.');
        q('#lcampos').hidden = false;
        tela.hidden = false;
      }
    });
  }
  if (window.firebase) liga();
  else {
    const carrega = (n) =>
      new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-' + n + '-compat.js';
        s.onload = ok;
        s.onerror = no;
        document.head.appendChild(s);
      });
    carrega('app')
      .then(() => Promise.all([carrega('auth'), carrega('firestore')]))
      .then(liga)
      .catch(() => msg('Sem conexão com o Firebase. Verifique a internet e recarregue.'));
  }
})();