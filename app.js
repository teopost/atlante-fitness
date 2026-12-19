/* Atlante anatomico del fitness: logica dell'interfaccia */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const M = {};
MUSCLES.forEach((m, i) => { M[m.id] = { ...m, num: i + 1 }; });
const E = {};
EXERCISES.forEach(e => { E[e.id] = e; });
const ROLES = [['p', 'Principali'], ['s', 'Secondari'], ['st', 'Stabilizzatori']];

let state = { sel: [], ex: null, focus: null, view: 'both' };
const VIEWS = {
  both: ['Tavole I–II', 'Facies anterior et posterior'],
  front: ['Tavola I', 'Facies anterior'],
  back: ['Tavola II', 'Facies posterior'],
};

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
  const ox = (VW - F.w) / 2, oy = VH - F.h;
  const pct = (n, d) => (n / d * 100).toFixed(4) + '%';
  const pos = `left:${pct(ox, VW)};top:${pct(oy, VH)};width:${pct(F.w, VW)};height:${pct(F.h, VH)}`;
  /* litografia come <img> (texture della GPU), muscoli e numeri in un SVG trasparente sopra, stesse proporzioni */
  return `<div class="zw" style="--ar:${VW}/${VH};--arn:${(VW / VH).toFixed(5)}"><div class="zc">
    <img class="pic" src="${F.img}" alt="" draggable="false" decoding="async" style="${pos}">
    <img class="pic pic-s" src="${F.img.replace('.webp', '-seppia.webp')}" alt="" draggable="false" decoding="async" style="${pos}">
    <svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Figura ${fig}: ${F.title}">
    <g transform="translate(${ox},${oy})">
    ${shapes.map(([id, p]) => `<path class="m" data-m="${id}" d="${smooth(p)}"/>`).join('')}
    <g class="nums">${nums}</g></g></svg></div></div>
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
    <h4>${sw('st')}Stabilizzatore</h4>${list(r.st, chipE, 'st')}`;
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
  const v = VIEWS[state.view] ? state.view : 'both';
  $('fig-front').hidden = v === 'back';
  $('fig-back').hidden = v === 'front';
  figs.classList.toggle('one', v !== 'both');
  document.querySelectorAll('.views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  [$('tavola').textContent, $('sezione').textContent] = VIEWS[v];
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

/* ---------- Zoom nelle viste singole (rotella, pinch, trascinamento) ----------
   Litografia (<img>) e strato SVG dei muscoli stanno insieme in .zc, a grandezza intera e mai ritagliati:
   lo zoom è solo una trasformazione CSS di .zc dentro il riquadro .zw. Così trascinando non compaiono
   parti vuote. Durante il gesto .zc è un livello della GPU; a gesto finito il livello si scioglie
   e il browser ridisegna nitido. Posizione in frazioni del riquadro: regge anche ai ridimensionamenti. */
const z0 = () => ({ s: 1, x: 0, y: 0 });  /* s = scala; x, y = spostamento in frazioni della tavola (.zc) */
const L = { front: z0(), back: z0() };   /* vista mostrata */
const T = { front: z0(), back: z0() };   /* vista d'arrivo: la rotella anima L verso T */
const A = {};                            /* punto d'ancoraggio dell'animazione (frazioni della tavola) */
const G = {};                            /* viste con un gesto in corso (livello GPU attivo) */
let raf = 0, commitT = 0, animating = false;
const boxOf = v => $('fig-' + v).querySelector('.zw');
const contOf = v => $('fig-' + v).querySelector('.zc');
const single = () => $('figs').classList.contains('one');
/* misure senza trasformazione: riquadro .zw (W×H) e tavola .zc (cw×ch) con il suo scostamento dentro il riquadro */
function dims(v) {
  const b = boxOf(v), c = contOf(v);
  return { W: b.clientWidth, H: b.clientHeight, cw: c.offsetWidth, ch: c.offsetHeight, ol: c.offsetLeft, ot: c.offsetTop };
}
/* la tavola ingrandita copre il riquadro senza lasciare vuoti; se è più piccola del riquadro resta centrata */
function clampAxis(x, s, size, view, off) {
  const w = s * size;
  if (w <= view) return ((view - w) / 2 - off) / size;
  return Math.min(-off / size, Math.max((view - off) / size - s, x));
}
function clampZ(v, z) {
  const d = dims(v);
  z.s = Math.min(8, Math.max(1, z.s));
  z.x = clampAxis(z.x, z.s, d.cw, d.W, d.ol);
  z.y = clampAxis(z.y, z.s, d.ch, d.H, d.ot);
}
/* punto dello schermo in unità della tavola non trasformata */
const frac = (v, cx, cy) => { const r = boxOf(v).getBoundingClientRect(), d = dims(v); return [(cx - r.left - d.ol) / d.cw, (cy - r.top - d.ot) / d.ch]; };
function live(v) { if (!G[v]) { G[v] = true; contOf(v).style.willChange = 'transform'; } }
function paint(v) {
  const l = L[v], c = contOf(v);
  c.style.transform = l.s > 1.0001 || Math.abs(l.x) > 1e-4 || Math.abs(l.y) > 1e-4 ? `translate(${(l.x * 100).toFixed(3)}%,${(l.y * 100).toFixed(3)}%) scale(${l.s.toFixed(4)})` : '';
  boxOf(v).classList.toggle('zoomed', T[v].s > 1.001);
}
function step(v) {                       /* avvicina L a T; vero se c'è ancora strada da fare */
  const l = L[v], t = T[v];
  if (Math.abs(Math.log(t.s / l.s)) < 0.002 && Math.abs(t.x - l.x) < 2e-4 && Math.abs(t.y - l.y) < 2e-4) { L[v] = { ...t }; return false; }
  l.s *= Math.pow(t.s / l.s, 0.3);
  const a = A[v];
  if (a) {                               /* il punto sotto il cursore resta fermo anche durante l'animazione */
    l.x = a.x - (a.x - t.x) / t.s * l.s;
    l.y = a.y - (a.y - t.y) / t.s * l.s;
  } else { l.x += (t.x - l.x) * 0.3; l.y += (t.y - l.y) * 0.3; }
  return true;
}
function draw() {
  raf = 0; animating = false;
  ['front', 'back'].forEach(v => { if (!G[v]) return; if (step(v)) animating = true; paint(v); });
  $('zoomreset').hidden = !(T.front.s > 1.001 || T.back.s > 1.001);
  if (animating) raf = requestAnimationFrame(draw);
  else { clearTimeout(commitT); commitT = setTimeout(commit, zp.size ? 400 : 250); }
}
function schedule() { clearTimeout(commitT); if (!raf) raf = requestAnimationFrame(draw); }
function commit() {                      /* fine gesto: si scioglie il livello GPU e il browser ridisegna nitido */
  clearTimeout(commitT);
  if (zp.size || animating) { commitT = setTimeout(commit, 250); return; }
  Object.keys(G).forEach(v => { contOf(v).style.willChange = ''; delete G[v]; });
}
function resetZoom() {
  clearTimeout(commitT); if (raf) { cancelAnimationFrame(raf); raf = 0; } animating = false;
  ['front', 'back'].forEach(v => {
    L[v] = z0(); T[v] = z0(); delete A[v]; delete G[v];
    contOf(v).style.willChange = ''; paint(v);
  });
  $('zoomreset').hidden = true;
}
function zoomAt(v, cx, cy, f, now) {     /* il punto sotto il cursore (o tra le dita) resta fermo */
  live(v);
  const t = T[v], [px, py] = frac(v, cx, cy);
  const ux = (px - t.x) / t.s, uy = (py - t.y) / t.s;
  t.s = Math.min(8, Math.max(1, t.s * f));
  t.x = px - ux * t.s; t.y = py - uy * t.s;
  clampZ(v, t);
  if (now) { L[v] = { ...t }; delete A[v]; } else A[v] = { x: px, y: py };
  schedule();
}
function panBy(v, dx, dy) {              /* il trascinamento segue il dito senza ritardo */
  live(v);
  const t = T[v], d = dims(v);
  t.x += dx / d.cw; t.y += dy / d.ch;
  clampZ(v, t); L[v] = { ...t }; delete A[v];
  schedule();
}
function zoomTo1(v) { live(v); T[v] = z0(); delete A[v]; schedule(); }
/* Trackpad o rotella? Su Mac (Chrome, Safari, Firefox) lo scorrimento del trackpad ha wheelDeltaY = -3 × deltaY,
   la rotella del mouse no (scatti da 120, oppure righe). Il verdetto "trackpad" vale per tutta la raffica di eventi. */
let tpUntil = 0;
function fromTrackpad(e) {
  const now = performance.now();
  const tp = e.deltaMode === 0 && (e.wheelDeltaY ? Math.abs(e.wheelDeltaY + 3 * e.deltaY) < 1.5 : e.deltaX !== 0 || e.wheelDeltaY === 0);
  if (tp) tpUntil = now + 400;
  return now < tpUntil;
}
const zp = new Map();                    /* puntatori attivi sulla figura */
let zStart = null, zMoved = false, zDragged = false, zMulti = false, lastTap = null;
const mid = () => { const a = [...zp.values()]; return [(a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y)]; };
['front', 'back'].forEach(v => {
  const box = boxOf(v);
  box.addEventListener('wheel', e => {
    if (!single()) return;
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (e.ctrlKey) {                     /* pinch del trackpad (Chrome, Firefox, Edge): segue le dita, mai zoom della pagina */
      e.preventDefault();
      zoomAt(v, e.clientX, e.clientY, Math.exp(-d * 0.01), true);
      return;
    }
    if (fromTrackpad(e)) return;         /* scorrimento a due dita del trackpad: scorre la pagina, lo zoom è solo col pinch */
    if (d > 0 && T[v].s <= 1.001) return;                           /* a zoom minimo la rotella in giù scorre la pagina */
    e.preventDefault();
    zoomAt(v, e.clientX, e.clientY, Math.exp(-d * 0.002));
  }, { passive: false });
  /* pinch del trackpad in Safari su Mac: eventi gesture con scala cumulativa.
     Su iPhone/iPad le dita sono già gestite come puntatori, quindi qui si blocca solo lo zoom della pagina. */
  let gScale = 1;
  box.addEventListener('gesturestart', e => { if (!single()) return; e.preventDefault(); gScale = 1; });
  box.addEventListener('gesturechange', e => {
    if (!single()) return;
    e.preventDefault();
    if (zp.size) return;
    zoomAt(v, e.clientX, e.clientY, e.scale / gScale, true);
    gScale = e.scale;
  });
  box.addEventListener('gestureend', e => { if (single()) e.preventDefault(); });
  box.addEventListener('pointerdown', e => {
    if (!single() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!zp.size) { zMoved = false; zDragged = false; zMulti = false; }
    zp.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zp.size > 1) zMulti = true;
    zStart = { x: e.clientX, y: e.clientY };
  });
  box.addEventListener('pointermove', e => {
    const prev = zp.get(e.pointerId); if (!prev) return;
    if (zp.size >= 2) {
      const [mx, my, d] = mid();
      zp.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [nx, ny, nd] = mid();
      if (d > 0) zoomAt(v, nx, ny, nd / d, true);
      panBy(v, nx - mx, ny - my);
      if (!zMoved) { setHover(null); tip.hidden = true; }
      zMoved = zDragged = true;
      return;
    }
    zp.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!zMoved && Math.hypot(e.clientX - zStart.x, e.clientY - zStart.y) > 6) {
      zMoved = zDragged = true;
      setHover(null); tip.hidden = true;
      if (T[v].s > 1.001 || e.pointerType === 'touch') box.setPointerCapture(e.pointerId);
    }
    if (!zMoved) return;
    if (T[v].s > 1.001) panBy(v, e.clientX - prev.x, e.clientY - prev.y);
    else if (e.pointerType === 'touch') window.scrollBy(0, prev.y - e.clientY);   /* senza zoom il dito scorre la pagina */
  });
  const up = e => {
    const wasTap = e.type === 'pointerup' && e.pointerType === 'touch' && zp.size === 1 && !zMoved && !zMulti;
    zp.delete(e.pointerId);
    if (!zp.size) zMoved = false;
    if (wasTap) {                        /* doppio tap: ingrandisce lì, oppure torna alla figura intera */
      const now = performance.now();
      if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
        lastTap = null; zDragged = true;   /* il secondo tocco non cambia la selezione */
        lpCancel();
        if (T[v].s > 1.001) zoomTo1(v);
        else zoomAt(v, e.clientX, e.clientY, 2.5);
        return;
      }
      lastTap = { t: now, x: e.clientX, y: e.clientY };
    }
    if (zp.size === 1) { const [p] = zp.values(); zStart = { ...p }; }
    if (!zp.size && Object.keys(G).length && !animating) { clearTimeout(commitT); commitT = setTimeout(commit, 120); }
  };
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
});
/* dopo un trascinamento o un pinch il rilascio non seleziona il muscolo */
$('figs').addEventListener('click', e => { if (zDragged) { zDragged = false; e.stopImmediatePropagation(); } }, true);
$('zoomreset').addEventListener('click', resetZoom);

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
  const p = e.target.closest('.m'); if (!p || zMoved || Object.keys(G).length) return;   /* niente ridisegni durante zoom e trascinamento */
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
  if (e.pointerType !== 'touch' || zp.size > 1) return;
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
  const bv = e.target.closest('button[data-v]');
  if (bv) { if (state.view !== bv.dataset.v) resetZoom(); state.view = bv.dataset.v; update(); return; }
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
  state.view = 'both';   /* all'avvio sempre la doppia vista */
  update();
};
window.claude?.hot?.snapshot?.(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
