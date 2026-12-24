const NOMES = [
  'Pastel',
  'Pizza',
  'Pão',
  'Creme tradicional',
  'Creme apimentado',
  'Creme de alho',
  'Amido',
  'Filé',
  'Antimorfo',
];
const SUB = {
  1: [
    ['Brotinho', 0.06, 768, 12],
    ['Média', 0.18, 256, 4],
    ['Grande', 0.25, 128, 2],
    ['Família', 0.36, 128, 2],
  ],
  2: [['Pão', 0.06, 1152, 36]],
};
try {
  const c = JSON.parse(localStorage.getItem('cad-v1'));
  if (c) {
    STD.splice(0, STD.length, ...c.std);
    PAST.splice(0, PAST.length, ...c.past);
    Object.assign(SUB, c.sub);
  }
} catch (e) {}
PAST.forEach((x) => (x[2] ??= BOX(x[0])));
const norm = (s) =>
  s
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const f = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 5 });
const br = (d) => d.split('-').reverse().join('/');
const linhas = (p) =>
  (p == 0
    ? PAST.map(([n, g, pc, meta]) => ({ n, g, A: 0, P: 0, pc, meta }))
    : (SUB[p] || []).map(([n, g, A, P, meta]) => ({ n, g, A, P, pc: 0, meta }))
  ).map((x) => ({ ...x, a: 0, pl: 0, u: 0, ef: null, av: 0 }));
function conv(days) {
  const out = [];
  let ult = '2026-12-01';
  days.forEach((d) => {
    const m = /(\d\d)-(\d\d)/.exec(d.d);
    let data;
    if (m) data = `2026-${m[2]}-${m[1]}`;
    else {
      const t = new Date(ult + 'T12:00Z');
      t.setUTCDate(t.getUTCDate() + 1);
      data = t.toISOString().slice(0, 10);
    }
    ult = data;
    NOMES.forEach((_, p) => {
      const l = p < 3 ? d.l[p] : d.c[p],
        pr = linhas(p);
      (l.pr || []).forEach(([n, g, q]) => {
        if (!q) return;
        let r = pr.find((x) => norm(x.n) == norm(n));
        if (!r) pr.push((r = { n: n.trim(), g, A: 0, P: 0, a: 0, pl: 0, u: 0, ef: null, av: 0 }));
        r.g = g || r.g;
        r.u += q;
      });
      const kits = l.k || 0;
      if (!kits && !pr.some((r) => r.u) && !l.se) return;
      out.push({
        data,
        p,
        kits,
        it: d.c[p].it.map((i) => [...i]),
        sa: l.sa || 0,
        se: l.se || 0,
        lx: l.lx || 0,
        lm: l.lm || 0,
        pr,
        obs: '',
      });
    });
  });
  return out;
}
let M,
  aviso = '';
try {
  const s = localStorage.getItem(KEY);
  if (s) M = JSON.parse(s);
  else {
    const o = localStorage.getItem('perda-v2');
    if (o) M = conv(JSON.parse(o).D);
  }
} catch (e) {}
M = M || conv(SEED);
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(M));
    return true;
  } catch (e) {
    return false;
  }
};
function BOX(n) {
  return /RETANGULAR 2/.test(n) ? 6 : /1 ?KG|LASANHA/.test(n) ? 12 : 24;
}
function PAD(p, x) {
  const s = (SUB[p] || []).find((y) => y[0] == x.n);
  return s ? s[1] : x.g;
}
const un = (r) => r.a * r.A + r.pl * r.P + r.u + (r.cx || 0) * (r.pc || 0);
let CX = {};
try {
  CX = JSON.parse(localStorage.getItem('cx-v1')) || {};
} catch (e) {}
const med = (a, b) => (a && b ? (a + b) / 2 : a || b || 0);
function amo(r) {
  const c = med(r.ca, r.cb),
    e = med(r.fa, r.fb),
    q = un(r);
  return {
    c,
    e,
    am: c ? c - r.g : null,
    fe: c && e ? c - e : null,
    tam: c ? (c - r.g) * q : 0,
    tfe: c && e ? (c - e) * q : 0,
  };
}
const KS = { 3: 'CREME TRAD', 4: 'CREME API', 5: 'CREME', 6: 'AMIDO', 7: 'FILE', 8: 'ANTI' };
function estoque(m) {
  const l = S[KS[m.p]] || [],
    ant = l.filter((x) => x.d < m.data).reduce((s, x) => s + x.c - x.e - x.a - x.j, 0),
    prod = calc(m).req,
    lib = m.lib || 0,
    ret = m.ret || 0,
    av = m.av || 0,
    uso = lib + prod - ret - av;
  return { ant, prod, lib, ret, av, uso, fica: ant + prod - uso - av };
}
function calc(m) {
  const kit = m.it.reduce((s, i) => s + (norm(i[0]).startsWith('BOLSA') ? 0 : i[1]), 0),
    req = kit * m.kits,
    base = req + m.sa - m.se,
    lixo = m.lx + m.lm,
    disp = base - lixo,
    uso = m.pr.reduce((s, r) => s + un(r) * r.g, 0),
    dif = disp - uso,
    tem = m.p < 3 && uso > 0 && base > 0;
  return {
    kit,
    req,
    base,
    lixo,
    disp,
    uso,
    dif,
    pl: base > 0 ? (lixo / base) * 100 : null,
    pd: tem ? (dif / base) * 100 : null,
  };
}
const cl = {
  lixo: (v) => (v === null ? '' : +v.toFixed(2) < 1 ? 'ok' : +v.toFixed(2) == 1 ? 'at' : 'bad'),
  dif: (v) => (v === null ? '' : Math.abs(v) <= 3 ? 'ok' : Math.abs(v) <= 5 ? 'at' : 'bad'),
};
const sinal = (t, v) =>
  v === null
    ? '—'
    : `<span class="${cl[t](v)}">${f(v, 2)}% · ${{ ok: 'Na meta', at: 'Atenção', bad: 'Fora' }[cl[t](v)]}</span>`;
const card = (t, v) => `<div class="card"><small>${t}</small><b class="v">${v}</b></div>`;
const opts = (a, cur) =>
  a.map(([v, t]) => `<option value="${v}" ${v == cur ? 'selected' : ''}>${t}</option>`).join('');
const tab_ = (h, rows) =>
  `<div class="card"><table><tr>${h.map((x) => `<th>${x}</th>`).join('')}</tr>${rows.join('') || '<tr><td>Sem registros.</td></tr>'}</table></div>`;
const F = { de: '', ate: '', p: '0', g: 'dia', t: 'todos' };
let tab = 0,
  D,
  apagar = false;
const hoje = () => {
  const t = new Date();
  return new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
function abrir(data, p) {
  apagar = false;
  const e = M.find((m) => m.data == data && m.p == p);
  if (e) {
    D = JSON.parse(JSON.stringify(e));
    return;
  }
  const u = M.filter((m) => m.p == p && m.data < data)
      .sort((a, b) => a.data.localeCompare(b.data))
      .pop(),
    pr = linhas(p);
  D = {
    data,
    p,
    kits: 0,
    it: STD[p].map((i) => [...i]),
    sa: u ? u.se : 0,
    se: 0,
    lx: 0,
    lm: 0,
    pr,
    obs: '',
  };
}
M.forEach((m) => {
  if (m.p == 0) m.pr.forEach((x) => (x.pc = x.pc || BOX(x.n)));
});
M.forEach((m) =>
  m.pr.forEach((x) => {
    if (x.A == 1150) x.A = 1152;
  }),
);
abrir(hoje(), 0);
const sel = () =>
  M.filter(
    (m) =>
      (!F.de || m.data >= F.de) && (!F.ate || m.data <= F.ate) && (F.p == 'todos' || m.p == F.p),
  ).sort((a, b) => a.data.localeCompare(b.data) || a.p - b.p);
const filtros = (extra) =>
  `<div class="bar" style="margin-bottom:14px"><label>De <input type="date" data-f="de" value="${F.de}"></label><label>Até <input type="date" data-f="ate" value="${F.ate}"></label><select data-f="p">${opts([['todos', 'Todos os produtos'], ...NOMES.map((n, i) => [i, n])], F.p)}</select>${extra}</div>`;
const periodo = (d) => {
  if (F.g == 'mês') return d.slice(5, 7) + '/' + d.slice(0, 4);
  if (F.g == 'semana') {
    const t = new Date(d + 'T12:00Z');
    t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
    return 'Sem. ' + br(t.toISOString().slice(0, 10));
  }
  return br(d);
};
function soma(a) {
  const s = { req: 0, base: 0, lixo: 0, uso: 0, dif: 0, bd: 0, bl: 0, av: 0, se: 0 };
  a.forEach((m) => {
    const c = calc(m);
    s.req += c.req;
    s.lixo += c.lixo;
    s.uso += c.uso;
    s.se += m.p < 3 ? m.se : 0;
    s.av += m.pr.reduce((t, r) => t + r.av, 0);
    if (c.base > 0 && m.p < 3) {
      s.bl += c.base;
      s.lb = (s.lb || 0) + c.lixo;
    }
    if (c.pd !== null) {
      s.bd += c.base;
      s.dif += c.dif;
      s.ud = (s.ud || 0) + c.uso;
    }
  });
  s.pl = s.bl ? (s.lb / s.bl) * 100 : null;
  s.pd = s.bd ? (s.dif / s.bd) * 100 : null;
  s.ef = s.bd ? (s.ud / s.bd) * 100 : null;
  return s;
}
function painel() {
  const a = sel(),
    s = soma(a),
    com = a.map(calc).filter((c) => c.pd !== null),
    ok = com.filter((c) => cl.dif(c.pd) == 'ok' && cl.lixo(c.pl) != 'bad').length,
    G = {},
    I = {};
  a.forEach((m) => {
    (G[periodo(m.data)] ??= []).push(m);
    m.it.forEach(([n, q]) => (I[n] = (I[n] || 0) + q * m.kits));
  });
  const ult = {},
    U = {};
  a.forEach((m) => {
    if (m.p < 3) ult[m.p] = m.se;
    if (m.p == 1 || m.p == 2)
      m.pr.forEach((r) => {
        const q = un(r);
        if (q) U[r.n] = (U[r.n] || 0) + q;
      });
  });
  const estq = Object.values(ult).reduce((t, v) => t + v, 0),
    totU = Object.values(U).reduce((t, v) => t + v, 0),
    az = (x, y) => x[0].localeCompare(y[0], 'pt-BR');
  const EA = ['BAG', 'MF', 'MG', 'MM', 'MB']
      .map((k) => [ROT[k], (S[k] || []).reduce((t, r) => t + r.c - r.e - r.a - r.j, 0)])
      .sort(az),
    totE = EA.reduce((t, x) => t + x[1], 0);
  return (
    `<h2 class="pt">Painel</h2><p class="sub"></p>` +
    filtros('') +
    `<div class="g hero">${card('% de diferença', sinal('dif', s.pd))}${card('% de lixo', sinal('lixo', s.pl))}${card('Dentro das metas', com.length ? f((ok / com.length) * 100) + '%' : '—')}${card('Eficiência', s.ef === null ? '—' : f(s.ef) + '%')}</div><div class="g">${card('Massa utilizada (kg)', f(s.uso))}${card('Sobra no estoque (kg)', f(estq))}${card('Subprodutos em estoque (un)', f(totE))}</div>
<div class="card"><label>Histórico de lançamentos<select id="hist" style="display:block;width:100%;margin-top:4px"><option value="">${a.length ? 'Selecione para abrir' : 'Sem lançamentos no filtro'}</option>${a
      .slice()
      .reverse()
      .map((m) => {
        const c = calc(m);
        return `<option value="${m.data}|${m.p}">${br(m.data)} · ${NOMES[m.p]} · ${f(m.kits)} kits${c.pd === null ? '' : ' · dif. ' + f(+c.pd.toFixed(2)) + '%'}${c.pl === null ? '' : ' · lixo ' + f(+c.pl.toFixed(2)) + '%'}</option>`;
      })
      .join('')}</select></label></div>
<h2>Estoque atual de subprodutos</h2>` +
    tab_(
      ['Subproduto', 'Unidades'],
      EA.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${f(v)}</td></tr>`),
    ) +
    '<h2>Motivos das perdas</h2>' +
    motivos(a) +
    '<h2>Meta × feito</h2>' +
    compara(a) +
    '<h2>Consumo de insumos</h2>' +
    tab_(
      ['Insumo', 'Total'],
      Object.entries(I)
        .filter((x) => x[1])
        .sort(az)
        .map(([n, v]) => `<tr><td>${esc(n)}</td><td>${f(v)}</td></tr>`),
    )
  );
}
