/* Atlante anatomico del fitness: logica dell'interfaccia */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const M = {};
MUSCLES.forEach((m, i) => { M[m.id] = { ...m, num: i + 1 }; });
const E = {};
EXERCISES.forEach(e => { E[e.id] = e; });
const ROLES = [['p', 'Principali'], ['s', 'Secondari'], ['st', 'Stabilizzatori']];

let state = { sel: [], ex: null, focus: null };

/* ---------- Disegno delle tavole ---------- */
const pts = p => { const P = []; for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]); return P; };
function smooth(p) {          /* curva chiusa di Catmull-Rom attraverso i punti ricalcati */
  const P = pts(p), n = P.length, f = v => v.toFixed(1);
  let d = `M${f(P[0][0])},${f(P[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], e = P[(i + 2) % n];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`;
  }
  return d + 'Z';
}
function area(p) { const P = pts(p); let s = 0; P.forEach((q, i) => { const r = P[(i + 1) % P.length]; s += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(s / 2); }
function centroid(p) { const P = pts(p); return [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length]; }
function plate(v) {
  const F = PLATES[v];
  const shapes = [];
  F.parts.forEach(([id, p, mir]) => {
    shapes.push([id, p]);
    if (mir) shapes.push([id, p.map((c, i) => i % 2 ? c : F.axis - c)]);
  });
  shapes.sort((a, b) => area(b[1]) - area(a[1]));   /* le aree piccole sopra, così restano raggiungibili */
  const seen = new Set();
  const nums = F.parts.filter(q => !seen.has(q[0]) && seen.add(q[0])).map(([id, p]) => {
    const [x, y] = centroid(p);
    return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}">${M[id].num}</text>`;
  }).join('');
  const fig = v === 'front' ? 1 : 2;
  /* stesso riquadro per le due tavole, così figure e didascalie restano allineate */
  const VW = Math.max(PLATES.front.w, PLATES.back.w), VH = Math.max(PLATES.front.h, PLATES.back.h);
  return `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Figura ${fig}: ${F.title}">
    <g transform="translate(${(VW - F.w) / 2},${VH - F.h})">
    <image class="pic" href="${F.img}" width="${F.w}" height="${F.h}"/>
    ${shapes.map(([id, p]) => `<path class="m" data-m="${id}" d="${smooth(p)}"/>`).join('')}
    <g class="nums">${nums}</g></g></svg>
    <figcaption><b>Fig. ${fig}.</b> ${F.title}</figcaption>`;
}
$('fig-front').innerHTML = plate('front');
$('fig-back').innerHTML = plate('back');

const els = {};
document.querySelectorAll('.figs .m').forEach(p => (els[p.dataset.m] ||= []).push(p));

/* ---------- Indici ---------- */
function exGroup(e) { return e.g.split(': ')[0]; }
const groups = [...new Set(EXERCISES.map(exGroup))];
$('idx-e').innerHTML = `<div class="cols">` + groups.map(g => `<div class="exg reg"><h5>${g}</h5><ul>` +
  EXERCISES.filter(e => exGroup(e) === g).map(e =>
    `<li><button type="button" class="lk" data-e="${e.id}"><span>${esc(e.n)}</span></button></li>`).join('') +
  '</ul></div>').join('') + '</div>';

/* ---------- Ruoli ---------- */
function rolesOf(mid) {
  const r = { p: [], s: [], st: [] };
  EXERCISES.forEach(e => ROLES.forEach(([k]) => { if (e[k].includes(mid)) r[k].push(e.id); }));
  return r;
}
function roleIn(e, mid) { return ROLES.find(([k]) => e[k].includes(mid))?.[0]; }

/* ---------- Pannello ---------- */
const chipM = (id, cls = '') => `<button type="button" class="chip ${cls}" data-m="${id}"><span class="n">${M[id].num}</span>${esc(M[id].it)}</button>`;
const chipE = (id, cls = '') => `<button type="button" class="chip ${cls}" data-e="${id}">${esc(E[id].n)}</button>`;
const list = (arr, f, cls) => arr.length ? `<div class="chips">${arr.map(x => f(x, cls)).join('')}</div>` : '<p class="none">Nessuno di rilievo.</p>';
const sw = k => `<i class="sw ${k}"></i>`;

function muscleBody(id) {
  const m = M[id], r = rolesOf(id);
  return `<p>${esc(m.desc)}</p>
    <dl class="dl"><dt>Funzione principale</dt><dd>${esc(m.fn)}</dd><dt>Distretto</dt><dd>${REGIONI.find(x => x[0] === m.r)[1]}</dd></dl>
    <h4>${sw('p')}Esercizi principali</h4>${list(r.p, chipE, 'p')}
    <h4>${sw('s')}Esercizi secondari</h4>${list(r.s, chipE, 's')}
    <h4>${sw('st')}Stabilizzatore <small class="none">(fissa e controlla il movimento)</small></h4>${list(r.st, chipE, 'st')}`;
}
function panel() {
  const P = $('panel');
  if (state.ex) {
    const e = E[state.ex];
    P.innerHTML = `<p class="lbl">Scheda dell’esercizio</p><h3>${esc(e.n)}</h3>
      <dl class="dl"><dt>Gruppo principale</dt><dd>${esc(e.g)}</dd><dt>Movimento</dt><dd>${esc(e.d)}</dd></dl>
      <h4>${sw('p')}Muscoli primari</h4>${list(e.p, chipM, 'p')}
      <h4>${sw('s')}Muscoli secondari</h4>${list(e.s, chipM, 's')}
      <h4>${sw('st')}Muscoli stabilizzatori</h4>${list(e.st, chipM, 'st')}`;
  } else if (state.sel.length === 1) {
    const m = M[state.sel[0]];
    P.innerHTML = `<p class="lbl">Muscolo n. ${m.num}</p><h3>${esc(m.it)}</h3><p class="la">${esc(m.la)}</p>${muscleBody(m.id)}`;
  } else if (state.sel.length > 1) {
    const sets = state.sel.map(id => EXERCISES.filter(e => roleIn(e, id)).map(e => e.id));
    const common = sets.reduce((a, b) => a.filter(x => b.includes(x)));
    const focus = state.sel.includes(state.focus) ? state.focus : state.sel[state.sel.length - 1];
    P.innerHTML = `<p class="lbl">Selezione multipla · ${state.sel.length} muscoli</p>
      <div class="selrow">${state.sel.map(id => `<button type="button" class="chip" data-rm="${id}" aria-label="Rimuovi ${esc(M[id].it)}"><span class="n">${M[id].num}</span>${esc(M[id].it)}</button>`).join('')}</div>
      <div class="common"><b>Esercizi che coinvolgono tutti i muscoli selezionati:</b> ${common.length ? '' : '<span class="none">nessuno in archivio.</span>'}
      ${common.length ? `<div class="chips">${common.map(id => chipE(id)).join('')}</div>` : ''}</div>
      ${state.sel.map(id => `<details class="mu" ${id === focus ? 'open' : ''}><summary>${esc(M[id].it)} <i>${esc(M[id].la)}</i></summary>${muscleBody(id)}</details>`).join('')}`;
  } else {
    P.innerHTML = `<div class="empty"><p class="lbl">Nessuna selezione</p>
      <p class="key" style="justify-content:flex-start"><span>${sw('p')}Principali</span><span>${sw('s')}Secondari</span><span>${sw('st')}Stabilizzatori</span></p>
      <p>Passa il mouse su un muscolo delle tavole per leggerne il nome; <b>clicca sulla figura</b> (o tocca, da telefono) per vedere qui la sua funzione e gli esercizi che lo allenano.</p>
      <p>Scegli poi un esercizio, da qui o dall’indice in fondo alla pagina, per colorare sulle figure i muscoli che lavora: principali, secondari e stabilizzatori.</p>
      <p>Tieni premuto <kbd>Shift</kbd> mentre clicchi (da telefono, tieni il dito premuto su un muscolo) per selezionare più muscoli insieme e trovare gli esercizi che li coinvolgono tutti.</p></div>`;
  }
}

/* ---------- Aggiornamento ---------- */
function update() {
  const figs = $('figs');
  figs.classList.toggle('ex', !!state.ex);
  figs.classList.toggle('foc', !state.ex && state.sel.length > 0);
  document.querySelectorAll('.figs .m').forEach(p => p.classList.remove('sel', 'r-p', 'r-s', 'r-st'));
  if (state.ex) {
    const e = E[state.ex];
    ROLES.forEach(([k]) => e[k].forEach(id => (els[id] || []).forEach(p => p.classList.add('r-' + k))));
  } else state.sel.forEach(id => (els[id] || []).forEach(p => p.classList.add('sel')));
  $('key').hidden = !state.ex;
  document.querySelectorAll('.idx .lk').forEach(b => b.classList.toggle('on',
    b.dataset.m ? state.sel.includes(b.dataset.m) : b.dataset.e === state.ex));
  panel();
}
function selectMuscle(id, add) {
  state.ex = null;
  if (add) state.sel = state.sel.includes(id) ? state.sel.filter(x => x !== id) : [...state.sel, id];
  else state.sel = state.sel.length === 1 && state.sel[0] === id ? [] : [id];
  state.focus = id;
  update();
}
function selectExercise(id) {
  state.ex = id; state.sel = [];
  update();
}
function clearAll() { state.ex = null; state.sel = []; update(); }
const narrow = () => innerWidth <= 900;

/* ---------- Annotazione al passaggio ---------- */
const tip = $('tip');
let hovId = null, tipTimer = 0;
function setHover(id) {
  if (hovId) (els[hovId] || []).forEach(p => p.classList.remove('hov'));
  hovId = id;
  if (id) (els[id] || []).forEach(p => p.classList.add('hov'));
}
function showTip(id, x, y) {
  $('tip-it').textContent = M[id].it;
  $('tip-la').textContent = M[id].la;
  tip.hidden = false;
  moveTip(x, y);
}
function moveTip(x, y) {
  const w = tip.offsetWidth, h = tip.offsetHeight;
  let l = x + 16, t = y + 18;
  if (l + w > innerWidth - 8) l = x - w - 16;
  if (t + h > innerHeight - 8) t = y - h - 14;
  tip.style.left = Math.max(8, l) + 'px';
  tip.style.top = Math.max(8, t) + 'px';
}
const figsEl = $('figs');
figsEl.addEventListener('pointerover', e => {
  const p = e.target.closest('.m'); if (!p) return;
  clearTimeout(tipTimer);
  setHover(p.dataset.m);
  showTip(p.dataset.m, e.clientX, e.clientY);
});
figsEl.addEventListener('pointermove', e => { if (!tip.hidden && e.pointerType !== 'touch') moveTip(e.clientX, e.clientY); });
figsEl.addEventListener('pointerout', e => {
  const p = e.target.closest('.m'); if (!p) return;
  if (e.relatedTarget?.closest?.('.m')?.dataset.m === p.dataset.m) return;
  const off = () => { setHover(null); tip.hidden = true; };
  if (e.pointerType === 'touch') tipTimer = setTimeout(off, 1600); else off();
});
/* Pressione prolungata (touch): aggiunge o toglie il muscolo dalla selezione, come Shift+click */
let lp = null, lpDone = false;
const lpCancel = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
figsEl.addEventListener('pointerdown', e => {
  lpCancel(); lpDone = false;
  if (e.pointerType !== 'touch') return;
  const p = e.target.closest('.m'); if (!p) return;
  lp = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
    lp = null; lpDone = true;
    navigator.vibrate?.(30);
    selectMuscle(p.dataset.m, true);
  }, 500) };
});
figsEl.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) lpCancel(); });
['pointerup', 'pointercancel'].forEach(t => figsEl.addEventListener(t, lpCancel));
figsEl.addEventListener('contextmenu', e => { if (e.target.closest('.m')) e.preventDefault(); });
figsEl.addEventListener('click', e => {
  const p = e.target.closest('.m'); if (!p) return;
  if (lpDone) { lpDone = false; return; }
  selectMuscle(p.dataset.m, e.ctrlKey || e.metaKey || e.shiftKey);
});

/* ---------- Controlli ---------- */
$('clear').addEventListener('click', clearAll);
document.addEventListener('click', e => {
  const rm = e.target.closest('button[data-rm]');
  if (rm) { state.sel = state.sel.filter(x => x !== rm.dataset.rm); update(); return; }
  const bm = e.target.closest('button[data-m]');
  if (bm) {
    const fromIdx = !!bm.closest('.idx');
    selectMuscle(bm.dataset.m, fromIdx && (e.ctrlKey || e.metaKey || e.shiftKey));
    if (!fromIdx && narrow()) $('figs').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const be = e.target.closest('button[data-e]');
  if (be) {
    selectExercise(be.dataset.e);
    if (!be.closest('.idx') && narrow()) $('figs').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && (state.ex || state.sel.length)) clearAll();
});

/* ---------- Avvio, con ripristino dello stato dopo un aggiornamento ---------- */
const start = d => {
  if (d && Array.isArray(d.sel)) state = { ...state, ...d };
  delete state.view;
  update();
};
window.claude?.hot?.snapshot?.(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
