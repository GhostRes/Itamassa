let et = 1,
  compAb = false,
  mais = false,
  visto = '',
  RAS = {};
try {
  RAS = JSON.parse(localStorage.getItem('ras-v1')) || {};
} catch (e) {}
const chave = () => D.data + '|' + D.p,
  gr = () => {
    try {
      localStorage.setItem('ras-v1', JSON.stringify(RAS));
    } catch (e) {}
  };
const a0 = abrir;
abrir = function (d, p) {
  a0(d, p);
  const r = RAS[chave()];
  if (r) D = JSON.parse(JSON.stringify(r));
};
const m0 = mudaData;
mudaData = function (v) {
  if (v && v > '2000' && RAS[v + '|' + D.p]) {
    abrir(v, D.p);
    aviso = '';
    render();
  } else m0(v);
};
const guarda = () =>
  setTimeout(() => {
    if (tab == 1 && aviso.indexOf('salva') < 0) {
      RAS[chave()] = D;
      gr();
    }
  });
document.addEventListener('input', (e) => {
  if (tab == 1 && e.target.id != 'data') {
    aviso = '';
    guarda();
  }
});
document.addEventListener(
  'click',
  (e) => {
    if (e.target.id == 'del' && apagar) {
      delete RAS[chave()];
      gr();
    }
  },
  true,
);
document.addEventListener('keydown', (e) => {
  const t = e.target;
  if (e.key != 'Enter' || t.tagName != 'INPUT') return;
  e.preventDefault();
  const l = [...app.querySelectorAll('input')].filter((x) => !x.closest('[hidden]'));
  const n = l[l.indexOf(t) + 1];
  if (n) n.focus();
});
const el = (html) => {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d.firstElementChild;
};
const ETAPAS = ['Kit', 'Sobras', 'Produção', 'Fechamento'];
const etapaDe = (t) =>
  /Data e kits|Insumos/.test(t)
    ? 1
    : /Sobras e lixo|Estoque \(/.test(t)
      ? 2
      : /Motivo|Observ/.test(t)
        ? 4
        : 3;
const cheio = (r) =>
  ['a', 'pl', 'u', 'cx', 'meta', 'av', 'ca', 'cb'].some((k) => r[k]) || (D.ver || []).includes(r.n);
const feito = (n) =>
  n == 1
    ? D.kits > 0
    : n == 2
      ? [D.sa, D.se, D.lx, D.lm, D.lib, D.ret, D.av].some(Boolean)
      : n == 3
        ? D.pr.some((r) => un(r))
        : !!(D.obs || Object.values(D.mot || {}).some(Boolean));
function lancamento() {
  const col = app.querySelector('.cols>div');
  const dicas = {
    'Sobra add': 'massa de dias anteriores usada hoje',
    'Voltou ao estoque': 'massa que sobrou e foi guardada',
    'Lixo máquina': 'descarte da masseira',
    Liberado: 'retirado do estoque para uso',
  };
  col.querySelectorAll('label').forEach((l) => {
    const k = l.firstChild.textContent.trim();
    if (dicas[k]) l.appendChild(el('<small>' + dicas[k] + '</small>'));
  });
  const c = calc(D);
  app.appendChild(
    el(
      `<div class="mbar"><span>${D.p < 3 ? 'Dif. ' + sinal('dif', c.pd) : NOMES[D.p]}</span><button class="on" id="msalvar">Salvar</button></div>`,
    ),
  );
}
function painelTopo() {
  const ref = app.querySelector('.sub'),
    pend = [...new Set(M.filter((m) => m.u && !FECH.includes(m.data)).map((m) => br(m.data)))],
    neg = ['MB', 'MM', 'MG', 'MF', 'BAG'].filter((k) => saldoSub(k) < 0).map((k) => ROT[k]),
    ras = Object.keys(RAS).length;
  const it = [
    pend.length && 'Dias sem fechar: ' + pend.join(', '),
    neg.length && 'Estoque negativo: ' + neg.join(', '),
    ras && ras + ' rascunho(s) não salvo(s)',
  ].filter(Boolean);
  let dias = '';
  for (let i = 13; i >= 0; i--) {
    const t = new Date(hoje() + 'T12:00Z');
    t.setUTCDate(t.getUTCDate() - i);
    const d = t.toISOString().slice(0, 10),
      st = FECH.includes(d)
        ? ['ok', 'Fechado']
        : M.some((m) => m.data == d)
          ? ['at', 'Aberto']
          : ['', 'Vazio'];
    dias += `<button data-dia="${d}" class="${st[0]}">${br(d).slice(0, 5)}<br><small>${st[1]}</small></button>`;
  }
  ref.after(
    el(
      `<div><div class="card"><b>Pendências</b>${it.length ? it.map((x) => `<p>${x}</p>`).join('') : '<p>Nada pendente.</p>'}</div><div class="card"><b>Últimos 14 dias</b><div class="dias">${dias}</div></div><div class="bar" style="margin-bottom:8px">${[
        ['0', 'Hoje'],
        ['6', 'Semana'],
        ['m', 'Mês'],
        ['x', 'Tudo'],
      ]
        .map(([v, t]) => `<button data-q="${v}">${t}</button>`)
        .join('')}</div></div>`,
    ),
  );
}
function datasNoTopo() {
  const t = app.querySelector('h2.pt'),
    topo = el('<div class="topo"><div class="datas"></div></div>');
  t.before(topo);
  topo.prepend(t);
  const q = app.querySelector('[data-q]'),
    atalhos = q && q.parentElement;
  app
    .querySelectorAll('input[data-f="de"],input[data-f="ate"]')
    .forEach((i) => topo.lastElementChild.appendChild(i.closest('label')));
  if (atalhos) {
    atalhos.style.margin = '0';
    topo.lastElementChild.prepend(atalhos);
  }
}
function melhorar() {
  if (tab == 1) lancamento();
  if (tab == 0) painelTopo();
  if (tab == 0 || tab == 2) datasNoTopo();
  [...tabs.children].forEach(
    (b, i) =>
      (b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[i]}"/></svg><span>${['Painel', 'Lançar', 'Estoque', 'Cadastros', 'Relatório'][i]}</span>`),
  );
  app.querySelectorAll('table').forEach((t) => {
    const h = [...t.querySelectorAll('th')].map((x) => x.textContent);
    t.querySelectorAll('tr').forEach((tr) =>
      [...tr.children].forEach((td, i) => {
        if (td.tagName == 'TD') td.dataset.l = h[i] || '';
      }),
    );
  });
  app.querySelectorAll('input[type=number]').forEach((i) => (i.inputMode = 'decimal'));
  if (aviso.indexOf('salva') >= 0 && aviso != visto) {
    visto = aviso;
    const x = el('<div class="toast" role="status"></div>');
    x.textContent = '✓ ' + aviso;
    document.body.appendChild(x);
    setTimeout(() => x.remove(), 5000);
  } else if (!aviso) visto = '';
}
const ICO = [
  'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  'M12 5v14M5 12h14',
  'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
  'M4 6h16M4 12h16M4 18h16',
  'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
];
const r0 = render;
render = function () {
  r0();
  melhorar();
};
document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (t.id == 'salvar') {
    if (aviso.indexOf('salva') >= 0) {
      delete RAS[chave()];
      gr();
    }
    return;
  }
  if (t.id == 'msalvar') {
    document.getElementById('salvar').click();
    const s = document.getElementById('salvar');
    if (alertas.length && s.scrollIntoView) s.scrollIntoView({ block: 'center' });
    return;
  }
  if (d.et) et = +d.et;
  else if (d.mais) mais = !mais;
  else if (d.dia) {
    abrir(d.dia, D.p);
    tab = 1;
    et = 1;
  } else if (d.q) {
    const h = hoje();
    if (d.q == 'x') F.de = F.ate = '';
    else {
      F.ate = h;
      if (d.q == 'm') F.de = h.slice(0, 8) + '01';
      else {
        const x = new Date(h + 'T12:00Z');
        x.setUTCDate(x.getUTCDate() - +d.q);
        F.de = x.toISOString().slice(0, 10);
      }
    }
  } else return;
  render();
});
document.addEventListener('change', (e) => {
  if (e.target.id == 'addp' && e.target.value) {
    (D.ver ??= []).push(e.target.value);
    guarda();
    render();
  }
});
