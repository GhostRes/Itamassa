let FECH = [],
  alertas = [],
  fech = false,
  cp = 0;
try {
  FECH = JSON.parse(localStorage.getItem('fech-v1')) || [];
} catch (e) {}
const gf = () => {
  try {
    localStorage.setItem('fech-v1', JSON.stringify(FECH));
  } catch (e) {}
};
const saldoSub = (k) => (S[k] || []).reduce((t, y) => t + y.c - y.e - y.a - y.j, 0);
function avisos(m) {
  const a = [],
    c = calc(m),
    q = m.pr.reduce((s, x) => s + un(x), 0),
    old = M.find((x) => x.data == m.data && x.p == m.p);
  if (old && old.u) a.push('Já existe lançamento salvo nesta data. Ele será substituído.');
  const pend = [
    ...new Set(
      M.filter((x) => x.u && x.data < m.data && !FECH.includes(x.data)).map((x) => x.data),
    ),
  ];
  if (pend.length) a.push('Dia ainda não fechado: ' + pend.map(br).join(', '));
  if (m.p < 3) {
    if (!m.kits) a.push('Kits não informados.');
    if (!q) a.push('Produção não informada.');
    if (c.pd !== null && Math.abs(c.pd) > 5)
      a.push('Diferença de ' + f(+c.pd.toFixed(2)) + '%, acima de 5%.');
    if (c.pl !== null && c.pl > 1) a.push('Lixo de ' + f(+c.pl.toFixed(2)) + '%, acima de 1%.');
    (m.ac || []).forEach((x) => {
      const k = SK[x.s],
        n = (m.ac || []).filter((y) => y.s == x.s).reduce((s, y) => s + (y.q || 0) * y.un, 0),
        o = (S[k] || []).find((y) => y.d == m.data);
      if (
        x.q &&
        saldoSub(k) +
          (o ? o.e : 0) +
          m.pr.filter((y) => y.n == x.s).reduce((s, y) => s + un(y), 0) -
          (o ? o.c : 0) -
          n <
          0
      ) {
        const t = 'Estoque de ' + x.s + ' vai ficar negativo.';
        if (!a.includes(t)) a.push(t);
      }
    });
  } else {
    if (!m.kits && !m.lib) a.push('Informe os kits ou o liberado.');
    const e = estoque(m);
    if (e.fica < 0) a.push('O estoque vai ficar negativo.');
    if (e.uso < 0) a.push('O uso ficou negativo: confira o que voltou ao estoque.');
  }
  return a;
}
function fechamento() {
  const l = M.filter((m) => m.data == D.data);
  if (!l.length) return '<p class="at">Salve ao menos um lançamento deste dia.</p>';
  return `<p><b>Conferência de ${br(D.data)}</b></p>${l
    .map((m) => {
      const c = calc(m);
      return `<p>${NOMES[m.p]}: dif. ${sinal('dif', c.pd)} · lixo ${m.p < 3 ? sinal('lixo', c.pl) : '—'}</p>`;
    })
    .join('')}<button class="on" id="okdia">Tudo certo, ir para o próximo dia</button>`;
}
const ci = (k, v, t = 'number') =>
  `<input type="${t}" step="any" data-c="${k}" value="${t == 'text' ? esc(v || '') : v || ''}">`;
function cad() {
  const linhaS =
    cp == 0
      ? PAST.map(
          (x, i) =>
            `<tr><td>${ci('past:' + i + ':0', x[0], 'text')}</td><td>${ci('past:' + i + ':1', x[1])}</td><td>${ci('past:' + i + ':2', x[2])}</td><td>${ci('past:' + i + ':3', x[3])}</td></tr>`,
        )
      : (SUB[cp] || []).map(
          (x, i) =>
            `<tr><td>${esc(x[0])}</td>${[1, 2, 3, 4].map((k) => `<td>${ci('sub:' + i + ':' + k, x[k])}</td>`).join('')}</tr>`,
        );
  return (
    `<h2 class="pt">Cadastros</h2><p class="sub">Vale para os próximos lançamentos. Os já salvos não mudam.</p><div class="bar" style="margin-bottom:12px">${NOMES.map((n, i) => `<button class="${i == cp ? 'on' : ''}" data-cp="${i}">${n}</button>`).join('')}</div>` +
    (cp < 3
      ? '<h2>Produtos, pesos e metas</h2>' +
        tab_(
          cp
            ? ['Subproduto', 'Peso (kg)', 'Unid./armário', 'Unid./placa', 'Meta (arm.)']
            : ['Produto', 'Peso (kg)', 'Unid./caixa', 'Meta (cx)'],
          linhaS,
        ) +
        (cp ? '' : '<button data-add="past">+ Produto</button>')
      : '') +
    '<h2>Composição do kit</h2>' +
    tab_(
      ['Insumo', 'Por kit'],
      STD[cp].map(
        (x, i) =>
          `<tr><td>${ci('std:' + i + ':0', x[0], 'text')}</td><td>${ci('std:' + i + ':1', x[1])}</td></tr>`,
      ),
    ) +
    '<button data-add="std">+ Insumo</button>' +
    (cp == 1 || cp == 2
      ? '<h2>Produtos acabados</h2>' +
        tab_(
          ['Produto', 'Subproduto', 'Unid./pacote'],
          ACAB.map((x, i) =>
            SUB[cp].some((y) => y[0] == x.s)
              ? `<tr><td>${ci('acab:' + i + ':n', x.n, 'text')}</td><td><select data-c="acab:${i}:s">${opts(
                  SUB[cp].map((y) => [y[0], y[0]]),
                  x.s,
                )}</select></td><td>${ci('acab:' + i + ':un', x.un)}</td></tr>`
              : '',
          ).filter(Boolean),
        ) +
        '<button data-add="acab">+ Produto acabado</button>'
      : '')
  );
}
const gc = () => {
  try {
    localStorage.setItem('cad-v1', JSON.stringify({ std: STD, past: PAST, sub: SUB }));
    localStorage.setItem('acab-v1', JSON.stringify(ACAB));
  } catch (e) {}
};
document.addEventListener('input', (e) => {
  const c = e.target.dataset.c;
  if (c) {
    const [t, i, k] = c.split(':'),
      v =
        e.target.type == 'text' || e.target.type == 'select-one' ? e.target.value : +e.target.value;
    ({ past: PAST, sub: SUB[cp], std: STD[cp], acab: ACAB })[t][i][k] = v;
    gc();
  } else if (alertas.length) {
    alertas = [];
    const b = document.getElementById('salvar');
    b.textContent = 'Salvar movimentação';
    delete b.dataset.ok;
  }
});
document.addEventListener('click', (e) => {
  const t = e.target,
    d = t.dataset;
  if (d.cp !== undefined) cp = +d.cp;
  else if (d.add) {
    if (d.add == 'past') PAST.push(['', 0, 24]);
    else if (d.add == 'std') STD[cp].push(['', 0]);
    else ACAB.push({ n: '', s: SUB[cp][0][0], un: 0 });
    gc();
  } else if (t.id == 'fechar') fech = !fech;
  else if (t.id == 'okdia') {
    FECH.push(D.data);
    gf();
    const x = new Date(D.data + 'T12:00Z');
    x.setUTCDate(x.getUTCDate() + 1);
    abrir(x.toISOString().slice(0, 10), 0);
    fech = false;
    aviso = 'Dia fechado. Agora lançando o dia seguinte.';
  } else {
    if (d.t || d.prod !== undefined) {
      alertas = [];
      fech = false;
    }
    return;
  }
  render();
});
let tm;
function mudaData(v) {
  clearTimeout(tm);
  if (!v || v < '2000' || v == D.data) return;
  const salvo = (x) => M.some((m) => m.data == x && m.p == D.p);
  if (!salvo(D.data) && !salvo(v)) D.data = v;
  else abrir(v, D.p);
  alertas = [];
  fech = false;
  aviso = '';
  render();
}
document.addEventListener('focusout', (e) => {
  if (e.target.id == 'data') {
    const v = e.target.value;
    setTimeout(mudaData, 150, v);
  }
});
