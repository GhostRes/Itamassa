const res = () => {
  const c = calc(D),
    base = card('Peso do kit (kg)', f(c.kit)) + card('Massa dos kits (kg)', f(c.req));
  if (D.p > 2) {
    const e = estoque(D);
    return (
      base +
      card('Liberado (kg)', f(e.lib)) +
      card('Voltou ao estoque (kg)', f(e.ret)) +
      card('Avaria (kg)', f(e.av)) +
      card('Usado (kg)', f(e.uso)) +
      card(
        'Ficou armazenado (kg)',
        `<span class="${e.fica < 0 ? 'bad' : 'ok'}">${f(e.fica)}</span>`,
      )
    );
  }
  const am = D.pr.reduce((s, r) => s + (amo(r).c ? un(r) * (amo(r).c - PAD(D.p, r)) : 0), 0);
  return (
    base +
    card('Massa para usar (kg)', f(c.req + D.sa)) +
    card('Voltou ao estoque (kg)', f(D.se)) +
    card('Lixo total (kg)', f(c.lixo)) +
    card('Massa utilizada (kg)', f(c.uso)) +
    card('Saldo de massa no fim (kg)', c.pd === null ? '—' : f(c.dif)) +
    (D.p
      ? card('Dif. amostral (kg)', f(am)) +
        card('Dif. final com ajuste (kg)', c.pd === null ? '—' : f(c.dif + (D.aj || 0)))
      : '') +
    card('% lixo', sinal('lixo', c.pl)) +
    card('% diferença', sinal('dif', c.pd))
  );
};
const n_ = (k, i, v) => `<input type="number" step="any" data-${k}="${i}" value="${v || ''}">`;
function compara(list) {
  const T = {};
  list.forEach((m) => {
    if (m.p < 3)
      m.pr.forEach((x) => {
        if (!x.meta) return;
        const t = (T[x.n] ??= { m: 0, r: 0, u: m.p ? 'armários' : 'cx' });
        t.m += x.meta;
        t.r += un(x) / (m.p ? x.A : x.pc);
      });
  });
  return tab_(
    ['Produto', 'Meta', 'Feito', 'Diferença', 'Atingido'],
    Object.entries(T).map(([n, t]) => {
      const d = t.r - t.m;
      return `<tr><td>${esc(n)}</td><td>${f(t.m)} ${t.u}</td><td>${f(t.r)} ${t.u}</td><td class="${d < 0 ? 'bad' : 'ok'}">${d > 0 ? '+' : ''}${f(d)}</td><td class="${d < 0 ? 'bad' : 'ok'}">${f(+((t.r / t.m) * 100).toFixed(2))}%</td></tr>`;
    }),
  );
}
let ACAB = [
  { n: 'Massa pizza brotinho 300g', s: 'Brotinho', un: 5 },
  { n: 'Massa pizza grande 500g', s: 'Grande', un: 2 },
  { n: 'Pão de alho tradicional 360g', s: 'Pão', un: 5 },
];
try {
  ACAB = JSON.parse(localStorage.getItem('acab-v1')) || ACAB;
} catch (e) {}
const acab = () =>
  D.ac || ACAB.filter((x) => SUB[D.p].some((y) => y[0] == x.s)).map((x) => ({ ...x }));
const SK = { Família: 'MF', Grande: 'MG', Média: 'MM', Brotinho: 'MB', Pão: 'BAG' };
function lanc() {
  const p = D.p,
    arm = p == 1 || p == 2,
    existe = M.some((m) => m.data == D.data && m.p == p);
  let n = 0;
  const sec = (t, c, k = '') =>
      `<section class="card ${k}"><h3 class="step"><i>${++n}</i>${t}</h3>${c}</section>`,
    campos = (l) =>
      `<div class="g">${l.map(([k, t]) => `<label>${t}${n_('k', k, D[k])}</label>`).join('')}</div>`;
  return (
    `<h2 class="pt">Lançamento diário</h2><p class="sub">${existe ? 'Editando um lançamento salvo' : 'Novo lançamento'} · ${NOMES[p]}</p><div class="bar" style="margin-bottom:12px">${NOMES.map((x, i) => `<button class="${i == p ? 'on' : ''}" data-prod="${i}">${x}</button>`).join('')}</div><div class="cols"><div>` +
    sec(
      'Data e kits',
      `<div class="g"><label>Data <input type="date" id="data" value="${D.data}"></label><label>Kits${n_('k', 'kits', D.kits)}</label></div>`,
    ) +
    '<div class="duo">' +
    sec(
      'Insumos do kit',
      tab_(
        ['Insumo', 'Por kit'],
        D.it.map(
          (x, i) =>
            `<tr><td><input data-n="${i}" value="${esc(x[0])}"></td><td>${n_('q', i, x[1])}</td></tr>`,
        ),
      ) + '<button id="ins">+ Insumo</button>',
      'mini',
    ) +
    (p < 3
      ? sec(
          'Sobras e lixo (kg)',
          campos([
            ['sa', 'Sobra add'],
            ['se', 'Voltou ao estoque'],
            ['lx', 'Lixo operacional'],
            ['lm', 'Lixo máquina'],
          ]),
        )
      : sec(
          'Estoque (kg)',
          campos([
            ['lib', 'Liberado'],
            ['ret', 'Sobra que voltou ao estoque'],
            ['av', 'Avaria'],
          ]) + '<small>Usado = liberado + produzido pelos kits − voltou − avaria.</small>',
        )) +
    '</div>' +
    (arm
      ? sec(
          'Amostragem (kg por unidade)',
          tab_(
            ['Subproduto', 'Alto', 'Baixo', 'Média', 'Peso usado'],
            D.pr.map(
              (r, i) =>
                `<tr><td>${esc(r.n)}</td><td>${n_('r', i + ':ca', r.ca)}</td><td>${n_('r', i + ':cb', r.cb)}</td><td id="am${i}">${amo(r).c ? f(amo(r).c) : '—'}</td><td>${n_('r', i + ':g', r.g)}</td></tr>`,
            ),
          ) + '<small>A média vira o peso usado. Você pode alterar.</small>',
        )
      : '') +
    (p < 3
      ? sec(
          arm ? 'Subprodutos produzidos' : 'Produção',
          tab_(
            arm
              ? [
                  'Subproduto',
                  'Meta (arm.)',
                  'Armários',
                  'Placas',
                  'Avulsas',
                  'Unidades',
                  'Massa (kg)',
                  'Avarias',
                ]
              : ['Produto', 'Meta (cx)', 'Caixas', 'Unid. soltas', 'Unidades', 'Massa (kg)'],
            D.pr.map(
              (r, i) =>
                `<tr><td>${esc(r.n)}${arm ? '' : ` <small>${r.pc}/cx</small>`}</td><td>${n_('r', i + ':meta', r.meta)}</td>${arm ? `<td>${n_('r', i + ':a', r.a)}</td><td>${n_('r', i + ':pl', r.pl)}</td>` : `<td>${n_('r', i + ':cx', r.cx)}</td>`}<td>${n_('r', i + ':u', r.u)}</td><td id="un${i}">${un(r)}</td><td id="kg${i}">${f(un(r) * r.g)}</td>${arm ? `<td>${n_('r', i + ':av', r.av)}</td>` : ''}</tr>`,
            ),
          ) + (arm ? campos([['aj', 'Ajuste (kg)']]) : ''),
        ) + sec('Meta × feito', `<div id="cmp">${compara([D])}</div>`)
      : '') +
    (arm
      ? sec(
          'Produtos acabados feitos hoje',
          tab_(
            ['Produto', 'Subproduto', 'Unid. por pacote', 'Pacotes', 'Estoque salvo'],
            acab().map(
              (x, i) =>
                `<tr><td><input data-ac="${i}:n" value="${esc(x.n)}" style="width:210px"></td><td><select data-ac="${i}:s">${opts(
                  SUB[p].map((y) => [y[0], y[0]]),
                  x.s,
                )}</select></td><td>${n_('ac', i + ':un', x.un)}</td><td>${n_('ac', i + ':q', x.q)}</td><td>${f((S[SK[x.s]] || []).reduce((t, y) => t + y.c - y.e - y.a - y.j, 0))}</td></tr>`,
            ),
          ) +
            '<button id="nac">+ Produto acabado</button><br><small>Ao salvar, pacotes × unidades saem do estoque de subprodutos.</small>',
        )
      : '') +
    sec(
      'Motivo das perdas (kg)',
      `<div class="g">${CAUSAS.map((c, i) => `<label>${c}<input type="number" step="any" min="0" data-mot="${i}" value="${D.mot?.[i] || ''}"></label>`).join('')}</div>`,
    ) +
    sec(
      'Observações',
      `<textarea id="obs" rows="2" aria-label="Observações">${esc(D.obs)}</textarea>`,
    ) +
    `</div><aside class="card"><h3 class="step">Resumo</h3><div class="g" id="res">${res()}</div>${alertas.length ? `<div role="alert" class="at"><b>Confira antes de salvar:</b>${alertas.map((a) => `<p>• ${a}</p>`).join('')}</div>` : ''}<button class="on" id="salvar" ${alertas.length ? 'data-ok="1"' : ''}>${alertas.length ? 'Salvar mesmo assim' : 'Salvar movimentação'}</button><button id="fechar">${FECH.includes(D.data) ? 'Dia fechado ✓' : 'Fechar dia'}</button>${fech ? fechamento() : ''}${existe ? `<button id="del" class="bad">${apagar ? 'Confirmar exclusão' : 'Excluir'}</button>` : ''}<p role="status"><small>${aviso}</small></p></aside></div>`
  );
}
document.addEventListener('input', (e) => {
  const d = e.target.dataset;
  if (d.ac) {
    const [i, k] = d.ac.split(':'),
      l = acab();
    l[i][k] = k == 'n' || k == 's' ? e.target.value : +e.target.value;
    D.ac = l;
    ACAB = [...ACAB.filter((x) => !l.some((y) => y.n == x.n)), ...l.map(({ q, ...x }) => x)].filter(
      (x) => x.n,
    );
    try {
      localStorage.setItem('acab-v1', JSON.stringify(ACAB));
    } catch (x) {}
    return;
  }
  if (d.r) {
    const [i, k] = d.r.split(':');
    if (k == 'ca' || k == 'cb') {
      const x = D.pr[i];
      x.g = amo(x).c || PAD(D.p, x);
      document.querySelector(`[data-r="${i}:g"]`).value = x.g;
      document.getElementById('am' + i).textContent = amo(x).c ? f(amo(x).c) : '—';
      document.getElementById('kg' + i).textContent = f(un(x) * x.g);
      document.getElementById('res').innerHTML = res();
    }
    const c = document.getElementById('cmp');
    if (c) c.innerHTML = compara([D]);
  }
});
document.addEventListener('click', (e) => {
  if (e.target.id != 'nac') return;
  D.ac = acab();
  D.ac.push({ n: '', s: SUB[D.p][0][0], un: 0 });
  render();
});

let S = JSON.parse(JSON.stringify(SUBS)),
  sa = 'MB';
try {
  const s = localStorage.getItem('sub-v1');
  if (s) S = JSON.parse(s);
} catch (e) {}
S.FILE ??= [];
const gs = () => {
  try {
    localStorage.setItem('sub-v1', JSON.stringify(S));
  } catch (e) {}
};
const armario = () => ['BAG', 'MF', 'MG', 'MM', 'MB'].includes(sa);
function saldos() {
  let ac = 0,
    aj = 0;
  return S[sa].map((r) => {
    ac = ac - aj + r.c - r.e - r.a;
    aj = r.j;
    return ac;
  });
}
const vis = (r) => (!F.de || r.d >= F.de) && (!F.ate || r.d <= F.ate) && (F.t == 'todos' || r[F.t]);
function totais() {
  const v = S[sa].filter(vis),
    t = (k) =>
      f(
        v.reduce((s, r) => s + r[k], 0),
        2,
      ),
    sl = saldos(),
    u = S[sa].length - 1;
  return (
    card('Quantidade', t('c')) +
    card('Efetivado', t('e')) +
    card('Avaria', t('a')) +
    card('Saldo disponível', u < 0 ? '0' : f(sl[u] - S[sa][u].j, 2))
  );
}
function subs() {
  const sl = saldos(),
    q = armario() ? 'Quantidade (und)' : sa == 'ANTI' ? 'Quantidade' : 'KG',
    cols = [
      ...(sa == 'ANTI' ? [] : [['b', armario() ? 'Armário + placa' : 'Produzido']]),
      ['c', q],
      ['e', 'Efetivado'],
      ['a', 'Avaria'],
    ];
  const inp = (i, k, v) => `<input type="number" step="any" data-x="${i}:${k}" value="${v || ''}">`;
  return (
    `<h2 class="pt">Subprodutos</h2><p class="sub">Saldo acumulado por tipo.</p><div class="bar" style="margin-bottom:14px">${Object.keys(
      S,
    )
      .map((k) => `<button class="${k == sa ? 'on' : ''}" data-sub="${k}">${ROT[k] || k}</button>`)
      .join(
        '',
      )}</div><div class="bar" style="margin-bottom:14px"><label>De <input type="date" data-f="de" value="${F.de}"></label><label>Até <input type="date" data-f="ate" value="${F.ate}"></label><select data-f="t">${opts(
      [
        ['todos', 'Todas as movimentações'],
        ['c', 'Com produção'],
        ['e', 'Com efetivado'],
        ['a', 'Com avaria'],
        ['j', 'Com ajuste'],
      ],
      F.t,
    )}</select></div><div class="g" id="tot">${totais()}</div>` +
    tab_(
      ['Data', ...cols.map((c) => c[1]), 'Sobrou (acumulado)', 'Ajuste', ''],
      S[sa]
        .map((r, i) =>
          vis(r)
            ? `<tr><td><input type="date" data-x="${i}:d" value="${r.d}" style="width:150px"></td>${cols.map(([k]) => `<td>${inp(i, k, r[k])}</td>`).join('')}<td id="s${i}"><b>${f(sl[i], 2)}</b></td><td>${inp(i, 'j', r.j)}</td><td><button data-rm="${i}" title="Excluir linha">×</button></td></tr>`
            : '',
        )
        .filter(Boolean),
    ) +
    '<button class="on" id="nova">+ Nova linha</button> <small>Saldo = sobra anterior − ajuste anterior + quantidade − efetivado − avaria.</small>'
  );
}
function integra(m, old) {
  const env = [],
    tinha = (n) => old && old.pr.some((y) => y.n == n && un(y));
  const nome = { Família: 'MF', Grande: 'MG', Média: 'MM', Brotinho: 'MB', Pão: 'BAG' },
    put = (k, v) => {
      let r = S[k].find((x) => x.d == m.data);
      if (!r) {
        S[k].push((r = { d: m.data, b: 0, c: 0, e: 0, a: 0, j: 0 }));
        S[k].sort((a, b) => a.d.localeCompare(b.d));
      }
      Object.assign(r, v);
    };
  if (m.p == 1 || m.p == 2)
    SUB[m.p].forEach(([n, , A, P]) => {
      const x = m.pr.find((y) => y.n == n) || {},
        q = x.n ? un(x) : 0,
        c = (m.ac || []).filter((y) => y.s == n).reduce((t, y) => t + (y.q || 0) * y.un, 0),
        k = nome[n];
      if (q) {
        env.push(ROT[k] + ': ' + f(q) + ' un');
        sa = k;
      } else if (tinha(n)) put(k, { b: 0, c: 0 });
      if (q || x.av || c || (m.ac && S[k].some((y) => y.d == m.data)))
        put(k, {
          ...(q && { b: +(x.a + (x.pl * P) / A).toFixed(5), c: q }),
          ...(x.av && { a: x.av }),
          ...(m.ac && { e: c }),
        });
    });
  const k = KS[m.p];
  if (k) {
    const e = estoque(m);
    if (m.kits || e.lib || e.ret || e.av || old)
      put(k, { b: m.kits, c: +e.prod.toFixed(5), e: +e.uso.toFixed(5), a: e.av });
    if (m.kits) {
      env.push(ROT[k] + ': ' + f(e.prod) + ' kg');
      sa = k;
    }
  }
  gs();
  return env;
}
document.addEventListener('click', (e) => {
  const d = e.target.dataset;
  if (d.sub) sa = d.sub;
  else if (d.rm) {
    if (e.target.textContent == '×') {
      e.target.textContent = 'Excluir?';
      return;
    }
    S[sa].splice(+d.rm, 1);
    gs();
  } else if (e.target.id == 'nova') {
    F.de = F.ate = '';
    F.t = 'todos';
    S[sa].push({ d: hoje(), b: 0, c: 0, e: 0, a: 0, j: 0 });
    gs();
  } else return;
  render();
});
document.addEventListener('input', (e) => {
  const d = e.target.dataset.r;
  if (!d) return;
  const [i, k] = d.split(':');
  if (k == 'pc') {
    CX[D.pr[i].n] = +e.target.value;
    try {
      localStorage.setItem('cx-v1', JSON.stringify(CX));
    } catch (x) {}
  }
});
document.addEventListener('change', (e) => {
  const x = e.target.dataset.x;
  if (!x) return;
  const [i, k] = x.split(':'),
    r = S[sa][i];
  if (k == 'd') {
    if (!e.target.value) return;
    r.d = e.target.value;
    S[sa].sort((a, b) => a.d.localeCompare(b.d));
    gs();
    render();
    return;
  }
  r[k] = +e.target.value;
  gs();
  saldos().forEach((v, n) => {
    const c = document.getElementById('s' + n);
    if (c) c.innerHTML = `<b>${f(v, 2)}</b>`;
  });
  document.getElementById('tot').innerHTML = totais();
});
