const CAUSAS = ['Máquina', 'Fermentação', 'Queda', 'Erro de pesagem', 'Outro'];
let VAL = {},
  rd = '';
try {
  VAL = JSON.parse(localStorage.getItem('val-v1')) || {};
} catch (e) {}
function motivos(a) {
  const t = CAUSAS.map((c, i) => [c, a.reduce((s, m) => s + (m.mot?.[i] || 0), 0)])
      .filter((x) => x[1])
      .sort((x, y) => y[1] - x[1]),
    tot = t.reduce((s, x) => s + x[1], 0);
  return tab_(
    ['Causa', 'kg', 'Participação'],
    t.map(
      ([c, v]) =>
        `<tr><td>${c}</td><td>${f(v)}</td><td>${f(+((v / tot) * 100).toFixed(1))}%</td></tr>`,
    ),
  );
}
function relat() {
  const ds = [...new Set(M.map((m) => m.data))].sort().reverse();
  if (!ds.includes(rd)) rd = ds[0];
  const a = M.filter((m) => m.data == rd).sort((x, y) => x.p - y.p),
    s = soma(a);
  return (
    `<div class="bar noprint" style="margin-bottom:12px"><label>Dia do relatório<select data-rd="1" style="display:block">${opts(
      ds.map((d) => [d, br(d)]),
      rd,
    )}</select></label>${!/claude/.test(location.hostname) ? '<button class="on" id="pdf">Salvar em PDF</button>' : '<small>Para gerar o PDF, use Exportar → PDF no menu desta página.</small>'}</div>
<h2 class="pt">Relatório de produção · ${rd ? br(rd) : ''}</h2><p class="sub">${FECH.includes(rd) ? 'Dia fechado' : 'Dia em aberto'}</p><div class="g">${card('% de diferença', sinal('dif', s.pd))}${card('% de lixo', sinal('lixo', s.pl))}${card('Massa utilizada (kg)', f(s.uso))}${card('Lixo total (kg)', f(s.lixo))}</div>` +
    tab_(
      ['Produto', 'Kits', 'Utilizada (kg)', 'Diferença (kg)', '% dif.', '% lixo'],
      a.map((m) => {
        const c = calc(m);
        return `<tr><td>${NOMES[m.p]}</td><td>${f(m.kits)}</td><td>${m.p < 3 ? f(c.uso) : '—'}</td><td>${c.pd === null ? '—' : f(c.dif)}</td><td>${sinal('dif', c.pd)}</td><td>${m.p < 3 ? sinal('lixo', c.pl) : '—'}</td></tr>`;
      }),
    ) +
    '<h2>Motivos das perdas</h2>' +
    motivos(a) +
    '<h2>Meta × feito</h2>' +
    compara(a) +
    '<h2>Estoque atual de subprodutos</h2>' +
    tab_(
      ['Subproduto', 'Unidades'],
      ['MB', 'MM', 'MG', 'MF', 'BAG'].map(
        (k) => `<tr><td>${ROT[k]}</td><td>${f(saldoSub(k))}</td></tr>`,
      ),
    ) +
    '<h2>Observações</h2><div class="card">' +
    (a
      .filter((m) => m.obs)
      .map((m) => `<p><b>${NOMES[m.p]}:</b> ${esc(m.obs)}</p>`)
      .join('') || 'Sem observações.') +
    '</div>'
  );
}
document.addEventListener('input', (e) => {
  const i = e.target.dataset.mot;
  if (i !== undefined) (D.mot ??= {})[i] = +e.target.value;
});
document.addEventListener('change', (e) => {
  const d = e.target.dataset;
  if (d.val) {
    VAL[d.val] = +e.target.value;
    try {
      localStorage.setItem('val-v1', JSON.stringify(VAL));
    } catch (x) {}
    render();
  } else if (d.rd) {
    rd = e.target.value;
    render();
  }
});
document.addEventListener('click', (e) => {
  if (e.target.id == 'pdf') window.print();
});
function render() {
  tabs.innerHTML = ['Painel', 'Lançamento', 'Subprodutos', 'Cadastros', 'Relatório']
    .map((n, i) => `<button class="${i == tab ? 'on' : ''}" data-t="${i}">${n}</button>`)
    .join('');
  app.innerHTML = [painel, lanc, subs, cad, relat][tab]();
}
document.addEventListener('click', (e) => {
  const t = e.target,
    h = t.closest('[data-e]');
  if (t.dataset.t) {
    tab = +t.dataset.t;
    aviso = '';
  } else if (h) {
    const [d, p] = h.dataset.e.split('|');
    abrir(d, +p);
    tab = 1;
    aviso = '';
  } else if (t.id == 'ins') D.it.push(['', 0]);
  else if (t.id == 'salvar' && !t.dataset.ok && (alertas = avisos(D)).length) {
  } else if (t.id == 'salvar') {
    alertas = [];
    D.u = 1;
    FECH = FECH.filter((x) => x != D.data);
    gf();
    const old = M.find((m) => m.data == D.data && m.p == D.p);
    M = M.filter((m) => m !== old);
    const env = integra(D, old);
    M.push(JSON.parse(JSON.stringify(D)));
    F.de = F.ate = '';
    F.t = 'todos';
    aviso = save()
      ? 'Movimentação salva.' +
        (env.length ? ' Enviado para Subprodutos: ' + env.join(', ') + '.' : '')
      : 'Não foi possível salvar neste navegador.';
  } else if (t.id == 'del') {
    if (!apagar) apagar = true;
    else {
      const old = M.find((m) => m.data == D.data && m.p == D.p);
      if (old)
        integra(
          {
            ...old,
            kits: 0,
            lib: 0,
            ret: 0,
            av: 0,
            ac: [],
            pr: old.pr.map((x) => ({ ...x, a: 0, pl: 0, u: 0, cx: 0, av: 0 })),
          },
          old,
        );
      M = M.filter((m) => !(m.data == D.data && m.p == D.p));
      save();
      abrir(D.data, D.p);
      aviso = 'Lançamento excluído.';
    }
  } else return;
  render();
});
document.addEventListener('input', (e) => {
  const t = e.target,
    d = t.dataset,
    v = +t.value;
  if (d.k) D[d.k] = v;
  else if (d.r) {
    const [i, k] = d.r.split(':');
    D.pr[i][k] = k == 'ef' && t.value === '' ? null : v;
  } else if (d.q) D.it[d.q][1] = v;
  else if (d.n) D.it[d.n][0] = t.value;
  else if (t.id == 'obs') D.obs = t.value;
  else return;
  document.getElementById('res').innerHTML = res();
  D.pr.forEach((r, i) => {
    const c = document.getElementById('un' + i);
    if (c) {
      c.textContent = un(r);
      document.getElementById('kg' + i).textContent = f(un(r) * r.g);
      const x = amo(r),
        y = document.getElementById('am' + i);
      if (y) y.textContent = x.c ? f(x.c) : '—';
    }
  });
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.f) F[t.dataset.f] = t.value;
  else if (t.id == 'data') {
    clearTimeout(tm);
    if (t.value > '2000') tm = setTimeout(mudaData, 1200, t.value);
    return;
  } else if (t.id == 'prod') abrir(D.data, +t.value);
  else return;
  aviso = '';
  render();
});
document.addEventListener('click', (e) => {
  const p = e.target.dataset.prod;
  if (p === undefined) return;
  abrir(D.data, +p);
  aviso = '';
  render();
});
document.addEventListener('change', (e) => {
  if (e.target.id != 'hist' || !e.target.value) return;
  const [d, p] = e.target.value.split('|');
  abrir(d, +p);
  tab = 1;
  aviso = '';
  render();
});
