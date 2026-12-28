(() => {
'use strict';
const BL = window.BL, ui = BL.ui, { M, DAY, esc, no, n1, loc, ms } = BL, { ikon, bilde } = ui, NB = '\u00a0';
const ark = document.getElementById('sheet'), toast = document.getElementById('toast');
let S = null;
const stor = s => s.charAt(0).toUpperCase() + s.slice(1), tn = s => String(s).replace(/(\d\.?) /g, '$1' + NB), fl = (n, en, fler) => n1(n) + NB + (n === 1 ? en : fler), rens = s => String(s ?? '').replace(/\r/g, '').trim();
const diff = (n, d = 0) => (n > 0 ? '+' : n < 0 ? '−' : '') + no(Math.abs(n), d), VENT = '<span class="vent"></span>', trygt = (navn, f) => { try { return f(); } catch (e) { console.error('Kontroll, ' + navn, e); } };
const sett = (el, html) => { if (el._ko !== html) { el._ko = html; el.innerHTML = html; } }, lapp = (el, html) => BL.tegn ? BL.tegn(el, html) : sett(el, html);
const klar = () => BL.live && !/^Henter/.test(BL.status);
const dag = (t, fast) => { const d = BL.sod(t); return tn(fast ? BL.dato(t) : d === BL.dag0() ? 'i dag' : d === BL.dag0(-1) ? 'i går' : BL.dato(t, { day: 'numeric', month: 'short' }).replace(/\.$/, '')); };
const naarOrd = (t, fast) => `${dag(t, fast)} kl.${NB}${BL.hm(t)}`, navnet = () => BL.I.navn || 'Babyen vår', alderen = () => tn([BL.alderTekst(), BL.korrigert()].filter(Boolean).join(', '));
function avtalen() {
  const h = S?.avt ? BL.hendelser().find(h => h.avt?.id === S.avt) : null, x = h || BL.kontrollNaa(); if (S && x && !h) S.avt = x.avt.id; return x;
}
function avtaleTid(h, naa = Date.now()) {
  const t = BL.naarStarter(h), d = BL.sod(h.fra), n = [-1, 0, 1].find(i => BL.dag0(i) === d), dagen = n == null ? stor(BL.dato(d, { weekday: 'long', day: 'numeric', month: 'long' })) : ['I går', 'I dag', 'I morgen'][n + 1], kl = h.kl && `kl.${NB}${h.kl}`;
  return kl && t <= naa && t > naa - 4 * BL.H ? `Startet ${n ? 'i går ' : ''}${kl}` : [dagen, kl].filter(Boolean).join(' ');
}
const FARGE = { svart: 'svart', gronn: 'grønnbrun', gul: 'gul', annen: 'annen farge' }, ml = x => n1(x) + NB + 'ml';
function linjer(naa, fag) {
  const d = BL.siste24(naa), r = d.r, o = [], ME = fag ? 'morsmelkerstatning' : 'erstatning', bl = d.rader.filter(e => e.k === 'bleie'), vt = BL.vaate(), ventet = vt ? `ventet minst ${vt.min}` : '';
  o.push({ b: 'bottle', n: 'Måltider', v: r.m ? n1(r.m) : '' });
  if (r.ml) o.push({ b: 'cup', n: 'Melk', v: ml(r.ml), u: r.mm && r.me ? [['mm', ml(r.mm) + ' morsmelk'], ['er', ml(r.me) + ' ' + ME]] : [r.mm ? ['mm', 'morsmelk'] : ['er', ME]] });
  if (r.br) o.push({ b: 'milk', n: 'Ved brystet', v: fl(r.br, 'gang', 'ganger'), u: [d.bmin ? tn(BL.dur(d.bmin * M)) : '', 'mengden er ikke målt'] });
  const p = BL.planSum(BL.maltider(99, naa).filter(x => x.fra >= d.a));
  if (p) o.push({ b: 'note', n: 'Gitt av planlagt', v: p.ml > p.pl ? ml(p.ml) : `${n1(p.ml)} av ${ml(p.pl)}`, u: [p.ml > p.pl ? `planlagt ${ml(p.pl)}` : '', `gjelder ${p.n} av ${fl(Math.max(r.m, p.n), 'måltid', 'måltider')}`] });
  if (!bl.length) o.push({ b: 'diaper', n: 'Bleier', v: '', u: [ventet && ventet + ' våte'], lite: vt?.lite });
  else {
    const t = {}; for (const e of bl) if (e.a && e.farge) t[e.farge] = (t[e.farge] || 0) + BL.antall(e);
    const f = Object.entries(t).sort((a, b) => b[1] - a[1]), ord = f.length === 1 && f[0][1] === r.a ? FARGE[f[0][0]] || f[0][0] : f.map(([k, n]) => `${FARGE[k] || k} (${n})`).join(', ');
    o.push({ b: 'wet', n: 'Våte bleier', v: r.v ? n1(r.v) : 'ingen', u: [ventet], lite: vt?.lite }, { b: 'poo', n: fag ? 'Avføring' : 'Bæsj', v: r.a ? n1(r.a) : 'ingen', u: [ord] });
  }
  if (d.s) o.push({ b: 'sleep', n: 'Søvn', v: tn(BL.dur(d.s)) }); if (r.p) o.push({ b: 'pump', n: 'Pumpet', v: ml(r.p) });
  return o.map(x => ({ ...x, u: (x.u || []).filter(Boolean) }));
}
function vekten(naa, fast) {
  const w = BL.wts().filter(x => x.d <= naa + M && x.g > 0), x = w.at(-1) || null, f = +BL.I.fvekt || 0, foer = x && !x.birth ? w.slice(0, -1).findLast(y => !y.birth) : null;
  const mot = (g, ord) => { const n = x.g - g, p = no(Math.abs(n / g * 100), 1); return n ? [`${diff(n)}${NB}g`, `siden ${ord}${p === no(0, 1) ? '' : `, ${n > 0 ? '+' : '−'}${p}${NB}%`}`] : ['', `det samme som ved ${ord}`]; };
  return { w, x, f, mot: !x || x.birth ? [] : [foer && mot(foer.g, BL.sod(foer.d) === BL.sod(x.d) ? `forrige veiing kl.${NB}${BL.hm(foer.d)}` : (fast ? 'forrige veiing ' : '') + dag(foer.d, fast)), f && mot(f, 'fødselen')].filter(Boolean) };
}
const maalinger = naa => BL.L.filter(e => e.k === 'temp' && e.c != null && e.c !== '' && isFinite(+e.c) && ms(e.t) <= naa + M).slice(0, 4), grader = c => no(+c, 1) + NB + '°C';
const f1 = n => Math.round(n * 10) / 10, tekstbit = (x, y, t, a = 'start') => `<text class="ko-ak" x="${f1(x)}" y="${f1(y)}" text-anchor="${a}">${esc(t)}</text>`, lengde = t => t.length * 6.9;
function kurve(w, f, W) {
  if (!(W > 140) || w.length < 2 || BL.sod(w[0].d) === BL.sod(w.at(-1).d)) return '';
  const h = 116, topp = 16, B = topp + h, x0 = 8, x1 = W - 54, a = w[0].d, z = w.at(-1).d, F = BL.normal.vekt(a, z), g = [...w.map(x => +x.g), ...(f ? [f] : []), ...F.flatMap(q => [q[1], q[2]])], mn = Math.min(...g), mx = Math.max(...g), hoy = Math.max(200, (mx - mn) * (F.length ? 1.08 : 1.2)), lo = (mn + mx - hoy) / 2;
  const X = t => x0 + (t - a) / (z - a) * (x1 - x0), Y = v => B - (v - lo) / hoy * h, p = w.map(x => [X(x.d), Y(x.g), x]), Yf = f ? Math.round(Y(f)) + .5 : -99, steg = [50, 100, 200, 250, 500, 1000, 2000].find(s => hoy / s <= 3.6) || 5000; let o = F.length ? `<path class="uv-felt" d="${BL.normal.bane(F, X, Y)}"/>` : '';
  for (let v = Math.ceil(lo / steg) * steg; v < lo + hoy; v += steg) { const y = Math.round(Y(v)) + .5; if (Math.abs(y - Yf) >= 16) o += `<path class="ko-linje" d="M0 ${y}H${x1 + 8}"/>` + tekstbit(W, y + 4.5, no(v), 'end'); }
  if (f) {
    const t = `fødselsvekt ${no(f)}${NB}g`, l = lengde(t), ved = x => { const i = Math.min(p.length - 1, Math.max(1, p.findIndex(q => q[0] >= x))), [ax, ay] = p[i - 1], [bx, by] = p[i]; return bx > ax ? ay + (by - ay) * (x - ax) / (bx - ax) : by; }; let best = null;
    for (const hoyre of [1, 0]) for (const over of [1, 0]) { const m = over ? Yf - 11 : Yf + 13, s = hoyre ? x1 - l : 14; let fri = 40; for (let x = s; x <= s + l; x += 5) fri = Math.min(fri, Math.abs(ved(x) - m)); if (m < 8 || m > B + 4) fri = 0; if (!best || fri > best.fri + 3) best = { fri, m, x: hoyre ? x1 : 14, e: hoyre ? 'end' : 'start' }; }
    o += `<path class="ko-fodsel" d="M${x0} ${Yf}H${x1 + 6}"/>` + tekstbit(best.x, best.m + 4.5, t, best.e);
  }
  const r = Math.max(2.4, Math.min(4.5, (x1 - x0) / (w.length - 1) * .36)); o += `<path class="ko-strek" d="M${p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L')}"/>`;
  for (const [x, y, e] of p) o += `<circle class="ko-pkt${e === w.at(-1) ? ' er-sist' : e.birth ? ' er-fodt' : ''}" cx="${f1(x)}" cy="${f1(y)}" r="${e === w.at(-1) ? 6 : e.birth ? 5 : f1(r)}"/>`;
  const y = B + 26, tA = dag(a, false), tZ = dag(z, false), midt = p.slice(1, -1).filter(q => q[0] - lengde(dag(q[2].d)) / 2 > lengde(tA) + 14 && q[0] + lengde(dag(q[2].d)) / 2 < x1 - lengde(tZ) / 2 - 14).sort((q, s) => Math.abs(q[0] - (x0 + x1) / 2) - Math.abs(s[0] - (x0 + x1) / 2))[0];
  o += tekstbit(0, y, tA) + (midt ? tekstbit(midt[0], y, dag(midt[2].d), 'middle') : '') + tekstbit(x1, y, tZ, 'middle');
  return `<svg class="ko-kurve" data-k="kurve" width="${W}" height="${B + 32}" viewBox="0 0 ${W} ${B + 32}" role="img" aria-label="${esc(`Kurve over vekten fra ${dag(a, true)} til ${dag(z, true)}, fra ${no(w[0].g)} til ${no(w.at(-1).g)} gram${f ? `, med en strek for fødselsvekten på ${no(f)} gram` : ''}`)}">${o}</svg>`;
}
const overskrift = (id, t) => `<h3 id="ko-t-${id}" data-k="t">${t}</h3>`, knapp = (k, t) => `<button type="button" class="btn btn--quiet ko-btn" data-logg="${k}" data-k="knapp">${ikon('plus')}<span>${t}</span></button>`;
const raadHTML = (hode, raad, mild) => `<div class="raad${mild ? ' raad--mild' : ''}" role="note" data-k="raad">${ikon('warn')}<div class="ko-raad">${hode ? `<p><b>${esc(hode)}</b></p>` : ''}<p>${esc(raad)}</p><button type="button" class="chip" data-ring><span>Når dere skal ringe</span></button></div></div>`;
function hvemHTML() {
  if (!klar()) return `<p class="ko-navn" data-k="n">${VENT}</p><p class="ko-alder" data-k="a">${VENT}</p>`; const h = avtalen(), a = alderen(), s = h && (BL.SLAG[h.k] || BL.SLAG.an);
  return `<p class="ko-navn" data-k="n">${esc(navnet())}</p>${a ? `<p class="ko-alder" data-k="a">${esc(a)}</p>` : ''}${h ? `<div class="ko-avt" data-k="avt"><span class="ring ring--s" style="--hue:var(${s[2]})">${bilde(s[1])}</span><p><b>${esc(h.t)}</b><span>${esc([avtaleTid(h), h.avt?.sted].filter(Boolean).join(', '))}</span></p></div>` : ''}`;
}
function vektHTML(naa) {
  const slutt = knapp('vekt', 'Før vekt'); if (!klar()) return `${overskrift('vekt', 'Vekt')}<div class="ko-boks" data-k="b"><p class="ko-stor" data-k="g">${VENT}</p></div>${slutt}`;
  const { w, x, f, mot } = vekten(naa), raad = x && !x.birth ? BL.vektRad(x.g) : '', tall = g => `<p class="ko-stor" data-k="g"><b class="num">${no(g)}</b>${NB}g</p>`;
  if (!x || x.birth) return `${overskrift('vekt', 'Vekt')}<div class="ko-boks" data-k="b">${x || f ? `${tall(x ? x.g : f)}<p class="ko-naar" data-k="n">Fødselsvekt. Ingen veiing er ført ennå.</p>` : '<p class="ko-tom" data-k="n">Ikke ført</p>'}</div>${slutt}`;
  const liste = w.length > 2 ? `<details class="ko-fold" data-k="alle"${S.apne.veid ? ' open' : ''}><summary><span>Alle veiinger</span>${ikon('down')}</summary><ol>${[...w].reverse().map((e, i, l) => `<li><span>${esc(dag(e.d))}${e.birth ? ', fødselen' : ''}</span><b class="num">${no(e.g)}${NB}g</b><span>${l[i + 1] ? (e.g === l[i + 1].g ? '±0' : diff(e.g - l[i + 1].g)) + NB + 'g' : ''}</span></li>`).join('')}</ol></details>` : '';
  const graf = kurve(w, f, S.W);
  return `${overskrift('vekt', 'Vekt')}<div class="ko-boks" data-k="b">${tall(x.g)}<p class="ko-naar" data-k="n">Veid ${esc(naarOrd(x.d))}</p><ul class="ko-mot" data-k="m">${mot.map(([a, b]) => `<li>${a ? `<b class="num">${esc(a)}</b> ` : ''}${esc(a ? b : stor(b))}</li>`).join('')}</ul>${raad ? raadHTML('', raad) : ''}${graf}${graf && BL.normal.vekt(w[0].d, w.at(-1).d, 4, true).length ? BL.normal.knapp() : ''}${liste}</div>${slutt}`;
}
function dognHTML(naa) {
  if (!klar()) return `${overskrift('dogn', 'Siste 24 timer')}<ul class="ko-boks ko-tall" data-k="l">${['bottle', 'wet'].map(b => `<li class="ko-r" data-k="${b}">${bilde(b)}<span>${VENT}</span><span class="ko-v">${VENT}</span></li>`).join('')}</ul>`;
  const bit = u => Array.isArray(u) ? `<i class="${u[0]}"></i>${esc(u[1])}` : esc(u);
  return `${overskrift('dogn', 'Siste 24 timer')}<ul class="ko-boks ko-tall" data-k="l">${linjer(naa).map(x => `<li class="ko-r" data-k="${x.b}">${bilde(x.b)}<p><b>${esc(x.n)}</b>${x.u.length ? `<span>${x.u.map((u, i, l) => `<span>${bit(u)}${i < l.length - 1 && !Array.isArray(u) ? ',' : ''}</span>`).join(' ')}</span>` : ''}</p><p class="ko-v${x.v ? ' num' : ' ko-ikke'}">${esc(x.v || 'ikke ført')}</p>${x.lite ? '<p class="ko-lite">Er alle skift ført? <button type="button" class="ko-lenke" data-ring>Når dere skal ringe</button></p>' : ''}</li>`).join('')}</ul>`;
}
function tempHTML(naa) {
  const slutt = knapp('temp', 'Før temperatur'); if (!klar()) return `${overskrift('temp', 'Temperatur')}<div class="ko-boks" data-k="l">${VENT}</div>${slutt}`;
  const l = maalinger(naa), o = BL.tempOppf(naa);
  return `${overskrift('temp', 'Temperatur')}${o ? raadHTML(`${grader(o.c)}, ${naarOrd(o.t)}`, o.raad, !o.alvor) : ''}${l.length ? `<ul class="ko-boks ko-tall ko-temp" data-k="l">${l.map(e => `<li class="ko-t" data-k="${esc(e.id)}"><span>${esc(stor(naarOrd(ms(e.t))))}</span><b class="num">${esc(grader(e.c))}</b></li>`).join('')}</ul>` : '<div class="ko-boks" data-k="l"><p class="ko-tom">Ikke ført</p></div>'}${slutt}`;
}
const sisteProver = naa => BL.proveserier(naa + M), en = (s, r, fast) => [naarOrd(r.d, fast), BL.MAATE[r.maate]].filter(Boolean).join(', ');
function proveHTML(naa) {
  const slutt = knapp('prove', 'Før prøve'); if (!klar()) return `${overskrift('prove', 'Prøver')}<div class="ko-boks" data-k="l">${VENT}</div>${slutt}`;
  const l = sisteProver(naa), mer = l.filter(s => s.rader.length > 1);
  const alle = mer.length ? `<li class="ko-flere" data-k="alle"><details class="ko-fold" data-k="prover"${S.apne.prove ? ' open' : ''}><summary><span>Alle målinger</span>${ikon('down')}</summary>${mer.map(s => `<p class="ko-pnavn">${esc([s.navn, s.enhet].filter(Boolean).join(', '))}</p><ol class="ko-prover">${[...s.rader].reverse().map(r => `<li><span>${esc(stor(en(s, r)))}</span><b class="num">${esc(r.kort)}</b></li>`).join('')}</ol>`).join('')}</details></li>` : '';
  return `${overskrift('prove', 'Prøver')}${l.length ? `<ul class="ko-boks ko-tall ko-temp" data-k="l">${l.map(s => { const r = s.rader.at(-1); return `<li class="ko-t" data-k="${esc(r.id)}"><span>${esc(s.navn)}, ${esc(en(s, r))}</span><b class="num">${esc(r.tall)}</b></li>`; }).join('')}${alle}</ul>` : '<div class="ko-boks" data-k="l"><p class="ko-tom">Ikke ført</p></div>'}${slutt}`;
}
function etterHTML() {
  const rad = (gjor, b, t, u = '') => `<li data-k="${b}"><button type="button" class="ko-valg" ${gjor}>${bilde(b)}<span><b>${t}</b>${u ? `<span>${u}</span>` : ''}</span>${ikon(b === 'note' ? 'copy' : 'next')}</button></li>`;
  return `${overskrift('etter', 'Etterpå')}<ul class="ko-boks ko-etter" data-k="l">${rad('data-logg="avtale"', 'calendar', 'Ny avtale')}${rad('data-ko="mlm"', 'bottle', 'Endre avtalt mengde per måltid', !klar() ? '' : +BL.I.mlm > 0 ? `Nå ${esc(ml(+BL.I.mlm))}` : 'Ikke satt')}${rad('data-ko="rapport"', 'chart', 'Åpne rapporten')}${rad('data-ko="kopier"', 'note', 'Kopier oppsummeringen')}</ul>`;
}
const LK = 'bl-kontroll', K = { svar: {}, fort: {}, ny: '' }, sp = id => BL.finn('sporsmal/' + id);
/* barn 2 har sitt eget felt for nytt spørsmål, og svar telles bare for barnet de gjelder */
const nyN = n => n === 2 ? 'ny2' : 'ny', eget = id => { if (!BL.tvil) return true; const b = BL.barnAv(sp(id) || K.svar[id]?.g); return b === 'b' || b === BL.barn; };
const lesK = () => { let x = null; try { x = JSON.parse(localStorage.getItem(LK) || 'null'); } catch {} return x && typeof x === 'object' ? { svar: { ...x.svar }, fort: { ...x.fort }, ny: String(x.ny || ''), ...(x.ny2 ? { ny2: String(x.ny2) } : {}) } : { svar: {}, fort: {}, ny: '' }; };
function taInn(x) {
  for (const id in x?.svar || {}) { const d = x.svar[id]; if (typeof d?.txt === 'string' && !(K.svar[id]?.naar >= d.naar)) K.svar[id] = { ...d, kjent: Array.isArray(d.kjent) ? d.kjent.map(String) : [] }; }
  for (const id in x?.fort || {}) { const f = x.fort[id]; if (typeof f?.txt === 'string' && Date.now() - f.naar < DAY) K.fort[id] ??= { txt: f.txt, naar: +f.naar }; } if (x?.ny) K.ny ||= String(x.ny); if (x?.ny2) K.ny2 ||= String(x.ny2);
}
function husk(del, id) {
  try { const x = lesK(); if (del === 'ny' || del === 'ny2') x[del] = K[del]; else if (K[del][id]) x[del][id] = K[del][id]; else delete x[del][id];
    if (!x.ny2) delete x.ny2; if (x.ny || x.ny2 || Object.keys(x.svar).length || Object.keys(x.fort).length) localStorage.setItem(LK, JSON.stringify(x)); else localStorage.removeItem(LK); } catch {}
}
const glem = (del, id) => { if (K[del][id]) { delete K[del][id]; husk(del, id); } };
taInn(lesK());
const har = (a, b) => { const l = a.split('\n').map(x => x.trim()); return b.split('\n').every(x => !x.trim() || l.includes(x.trim())); };
const foran = (deres, txt) => har(txt, deres) ? txt : har(deres, txt) ? deres : deres + '\n' + txt.trimStart();
const nyttSvar = (id, q, d) => { const deres = rens(q?.svar); return deres !== rens(d.txt) && !d.kjent.includes(deres) && deres !== K.fort[id]?.txt ? deres : null; };
function skriver(id, txt) {
  const q = sp(id), d = K.svar[id] || { g: q ? BL.strip(q) : S?.rader.get(id)?.sist || null, kjent: [rens(q?.svar)] }; d.txt = txt; d.naar = Date.now(); delete d.ferdig; delete d.sendt; delete d.feil; K.svar[id] = d;
  if (q && !q.venter && !jobb.has(id) && rens(txt) === rens(q.svar)) delete K.svar[id]; husk('svar', id);
}
const jobb = new Map();
function iTur(id, f) { const p = (jobb.get(id) || Promise.resolve()).then(f).catch(e => { console.error(e); return false; }).then(u => { if (jobb.get(id) === p) jobb.delete(id); oppdater(); return u; }); jobb.set(id, p); tegn(); return p; }
const inne = (id, o) => new Promise(f => { const ok = () => BL.lik(BL.strip(sp(id) || {}), o); if (ok()) return f(); const slutt = () => { clearTimeout(t); av(); f(); }, av = BL.on('render', () => { if (ok()) slutt(); }), t = setTimeout(slutt, 3000); });
function merk() { for (const id of jobb.keys()) { const d = K.svar[id], q = sp(id), x = d && q ? nyttSvar(id, q, d) : null; if (x) { d.txt = foran(x, d.txt); d.kjent = [...d.kjent, x].slice(-12); d.to = true; delete d.sendt; husk('svar', id); } } }
let sist = null;
function lagre(id, igjen = false) { const d = K.svar[id]; if (!d) return Promise.resolve(true); d.ferdig = true; if (igjen) { delete d.feil; delete d.sendt; } husk('svar', id); return iTur(id, () => send(id)); }
async function iLoggen(id) { try { const s = await Promise.race([BL.db.doc('sporsmal/' + id).get(), new Promise(f => setTimeout(f, 2500))]); return s?.exists && !s.metadata?.fromCache ? s.data() : null; } catch { return null; } }
async function send(id, beggeSvarte = false) {
  if (K.svar[id] && !K.svar[id].feil && sp(id)?.venter) { const er = await iLoggen(id), d = K.svar[id], x = er && d ? nyttSvar(id, er, d) : null; if (x) { d.txt = foran(x, d.txt); d.kjent = [...d.kjent, x].slice(-12); d.to = true; delete d.sendt; } }
  const d = K.svar[id], q = sp(id); if (!d) return true; const mitt = rens(d.txt); if (d.feil || !klar()) return false;
  if (!q) { if (!mitt) glem('svar', id); return false; }
  const gml = BL.strip(q), deres = rens(q.svar), nytt = nyttSvar(id, q, d); if (deres === mitt || d.sendt && nytt == null) return true;
  const to = beggeSvarte || !!d.to || !!nytt && !!mitt; if (nytt && mitt) d.txt = foran(nytt, d.txt); const ny = rens(d.txt) || nytt || '';
  if (ny === deres) { glem('svar', id); ui.toast(mitt ? 'Svaret står der alt, fra den andre telefonen.' : 'Den andre telefonen har skrevet et nytt svar. Det står der fortsatt.'); return true; }
  const { svar, svt, ...rest } = gml, o = ny ? { ...rest, ok: true, svar: ny, svt: loc(Date.now()) } : rest;
  d.kjent = [...d.kjent, deres, ny].slice(-12); husk('svar', id); tegn();
  const ok = await BL.endre('sporsmal/' + id, o, to ? 'Begge har svart. Begge svarene er lagret.' : ny ? 'Svaret er lagret.' : 'Svaret er fjernet.', gml), e = K.svar[id];
  if (!ok) { if (e && rens(e.txt) === ny) { e.feil = true; husk('svar', id); } return false; }
  sist = { id, gml, tekst: toast.firstElementChild?.textContent }; synlig();
  if (e) { e.g = o; if (rens(e.txt) === ny) { e.sendt = true; delete e.to; } husk('svar', id); tegn(); }
  await inne(id, o); return true;
}
const leggInn = id => iTur(id, async () => {
  const d = K.svar[id]; if (!d || !d.g || sp(id)) return true; const mitt = rens(d.txt), { svar, svt, ...g } = d.g, o = { ...g, ...(mitt ? { ok: true, svar: mitt, svt: loc(Date.now()) } : {}) };
  const n = BL.barnAv(d.g); if (!await BL.som(n === 'b' ? BL.barn : n, () => BL.add(o, 'Spørsmålet er lagt inn igjen.', 'sporsmal', 'sporsmal/' + id))) return false; d.g = o; d.kjent = [...d.kjent, mitt]; d.ferdig = d.sendt = true; delete d.feil; husk('svar', id); return true;
});
async function forkast(id) { const d = K.svar[id]; if (d && !sp(id) && await ui.ask('Forkaste svaret?', `«${rens(d.txt).length > 120 ? rens(d.txt).slice(0, 120) + ' …' : rens(d.txt)}» blir borte fra denne telefonen.`, 'Forkast') && K.svar[id] === d && !sp(id)) { glem('svar', id); tegn(); } }
function taMed(id) { const q = sp(id), f = K.fort[id]; if (!q || !f || K.svar[id]) return; const deres = rens(q.svar); K.svar[id] = { txt: foran(deres, f.txt), g: BL.strip(q), kjent: [deres], naar: Date.now() }; glem('fort', id); K.svar[id].ferdig = true; iTur(id, () => send(id, !!deres)); }
const vil = new Map();
function kryss(id, paa) {
  vil.set(id, paa); if (K.svar[id]) lagre(id);
  iTur(id, async () => { const q = sp(id); if (!q || !!q.ok === paa) return; const gml = BL.strip(q), o = { ...gml, ok: paa }; if (await BL.endre('sporsmal/' + id, o, paa ? 'Krysset av.' : 'Haken er tatt bort.', gml)) { sist = null; await inne(id, o); } }).then(() => { if (vil.get(id) === paa) vil.delete(id); tegn(); });
}
document.addEventListener('click', e => {
  if (!sist || !e.target.closest?.('#toast button') || toast.firstElementChild?.textContent !== sist.tekst) return; const { id, gml } = sist, d = K.svar[id], mer = d && !d.sendt ? d.txt : null; sist = null; glem('fort', id);
  if (mer == null) glem('svar', id); else iTur(id, async () => { await inne(id, gml); if (!K.svar[id] && sp(id) && rens(sp(id).svar) !== rens(mer)) skriver(id, mer); });
}, true);
function rydd() {
  if (!klar()) return;
  for (const id in K.svar) { const d = K.svar[id], q = sp(id), mitt = rens(d.txt); if (!q || q.venter || jobb.has(id)) continue; const deres = rens(q.svar); if (deres !== mitt && !(d.ferdig && mitt && nyttSvar(id, q, d) != null && har(deres, mitt))) continue; if (d.ferdig && mitt) { K.fort[id] = { txt: mitt, naar: Date.now() }; husk('fort', id); } else if (d.ferdig) glem('fort', id); glem('svar', id); }
  for (const id in K.fort) if (Date.now() - K.fort[id].naar > DAY || !sp(id)) glem('fort', id);
  for (const id in K.fort) { const f = K.fort[id], q = sp(id), deres = rens(q?.svar); if (deres && !q.venter && !K.svar[id] && !jobb.has(id) && Date.now() - f.naar < 6000 && !har(deres, f.txt)) taMed(id); }
}
function proev() { if (klar()) for (const id in K.svar) { const d = K.svar[id], q = sp(id); if (d.ferdig && !d.feil && q && !jobb.has(id) && S?.skriver !== id && rens(q.svar) !== rens(d.txt) && (!d.sendt || nyttSvar(id, q, d) != null)) lagre(id); } }
function oppdater() { merk(); rydd(); proev(); tegn(); }
function tilstand(id, q, d) {
  if (!d) return q?.venter ? 'venter' : rens(q?.svar) ? 'lagret' : ''; if (!q) return !klar() || /gammelt|kontakt/i.test(BL.status) ? 'sender' : 'borte';
  return d.feil ? 'feil' : q.venter && rens(q.svar) === rens(d.txt) ? 'venter' : jobb.has(id) || d.sendt && Date.now() - d.naar < 9000 ? 'sender' : 'skriver';
}
const ORD = { lagret: 'Lagret', venter: 'Ikke lagret ennå', sender: 'Ikke lagret ennå', skriver: 'Ikke lagret ennå', feil: 'Ikke lagret', borte: 'Ikke lagret' }, KNAPP = { skriver: 'Lagre', feil: 'Prøv igjen', borte: 'Legg inn igjen' };
let teller = 0; const voks = t => { t.parentNode.dataset.v = t.value; };
function nyRad(id) {
  const li = document.createElement('li'), n = 'ko-s' + ++teller, q = s => li.querySelector(s); li.className = 'ko-sp'; li.dataset.id = id;
  li.innerHTML = `<label class="ko-hak"><input type="checkbox" data-ko="hak"><i>${ikon('check')}</i><span></span></label><div class="ko-svar"><div class="ko-hode"><label for="${n}"></label><p class="ko-st" id="${n}s"></p><button type="button" class="ko-lagre" data-ko="lagre" hidden></button></div><div class="ko-voks"><textarea id="${n}" rows="1" maxlength="4000" placeholder="Skriv svaret her" aria-describedby="${n}s"></textarea></div><div class="ko-om" hidden></div></div>`;
  return { li, hak: q('input'), txt: q('.ko-hak span'), navn: q('.ko-hode label'), st: q('.ko-st'), knapp: q('.ko-lagre'), t: q('textarea'), om: q('.ko-om'), sist: null };
}
function settFelt(t, v) { const inni = document.activeElement === t, bak = t.value.length - t.selectionEnd; t.value = v; voks(t); if (inni) { const p = Math.max(0, v.length - bak); t.setSelectionRange(p, p); } }
const iSyne = e => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top < innerHeight && b.bottom > 0; };
const sitat = t => `<q>${esc(t)}</q>`;
function tegnRad(id) {
  const r = S.rader.get(id), q = sp(id), d = K.svar[id]; if (q) r.sist = BL.strip(q); const x = r.sist || d?.g || {}, st = tilstand(id, q, d), v = d ? d.txt : String(x.svar ?? ''), txt = String(x.txt ?? '').trim();
  if (r.txt.textContent !== txt) { r.txt.textContent = txt; r.t.setAttribute('aria-label', 'Svar på: ' + txt); } const paa = vil.has(id) ? vil.get(id) : !!x.ok; if (r.hak.checked !== paa) r.hak.checked = paa; r.hak.disabled = !q;
  if (d ? r.t.value !== v : rens(r.t.value) !== rens(v)) settFelt(r.t, v);
  const svt = !d && rens(x.svar) ? ms(x.svt) : NaN, navn = svt < BL.dag0() ? `Svar, ${dag(svt)}` : 'Svar'; if (r.navn.textContent !== navn) r.navn.textContent = navn;
  sett(r.st, st ? (st === 'lagret' ? ikon('check') : '') + ORD[st] : ''); r.st.className = 'ko-st' + (st === 'lagret' ? ' er-inne' : ''); r.knapp.hidden = !KNAPP[st]; if (KNAPP[st] && r.knapp.textContent !== KNAPP[st]) r.knapp.textContent = KNAPP[st];
  const nytt = d && q ? nyttSvar(id, q, d) : null, f = !d && q && !q.venter && K.fort[id], over = f && !har(rens(q.svar), f.txt); if (over && iSyne(r.li)) f.sett = true;
  const om = st === 'borte' ? 'Spørsmålet er slettet på den andre telefonen. Teksten ligger her til dere har sagt hva dere vil.' : st === 'feil' ? 'Teksten ligger på denne telefonen til den er lagret.' : st === 'venter' ? 'Telefonen sender det av seg selv når den får kontakt med loggen.' : '';
  sett(r.om, `${nytt ? `<p>Den andre telefonen har svart: ${sitat(nytt)}</p>${rens(v) ? '<p>Begge svarene blir stående når dette lagres.</p>' : ''}` : ''}${over ? `<p>Svaret er endret etter at det ble lagret herfra. Da sto det: ${sitat(f.txt)}</p><button type="button" class="chip" data-ko="tamed"><span>Ta med dette også</span></button>` : ''}${om ? `<p>${om}</p>` : ''}${st === 'borte' ? '<button type="button" class="chip" data-ko="forkast"><span>Forkast svaret</span></button>' : ''}`); r.om.hidden = !r.om.childElementCount;
}
function tegnSpm() {
  const alt = klar(), her = new Set(alt ? BL.Q.map(q => q.id) : []), P = S.plass;
  if (alt) for (const q of BL.Q) if (!P.has(q.id)) P.set(q.id, q.ok && !K.svar[q.id] ? { bes: true, n: String(q.svt || q.t || '') } : { bes: false, n: String(q.t || '~') });
  for (const id in K.svar) if (!P.has(id) && eget(id)) P.set(id, { bes: false, n: String(K.svar[id].g?.t || '~') });
  if (alt) for (const id of [...P.keys()]) if (!her.has(id) && !K.svar[id] && S.skriver !== id) { P.delete(id); S.rader.get(id)?.li.remove(); S.rader.delete(id); }
  const liste = bes => [...P].filter(([, p]) => p.bes === bes).sort(([, a], [, b]) => (a.n < b.n ? -1 : a.n > b.n ? 1 : 0) * (bes ? -1 : 1)).map(([id]) => id), apne = liste(false), besvart = liste(true);
  for (const [ul, l] of [[S.$('.ko-apne'), apne], [S.$('.ko-besvarte'), besvart]]) { l.forEach((id, i) => { if (!S.rader.has(id)) S.rader.set(id, nyRad(id)); const li = S.rader.get(id).li; if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] || null); tegnRad(id); }); ul.hidden = !l.length; }
  const ing = S.$('.ko-ingen'); sett(ing, !alt ? (S.$('.ko-mangler').hidden ? VENT : '') : apne.length ? '' : besvart.length ? 'Ingen åpne spørsmål.' : 'Ingen spørsmål er skrevet ned ennå.'); ing.hidden = !ing.childNodes.length;
  const b = S.$('.ko-bes'); b.hidden = !besvart.length; const t = `Besvart, ${besvart.length}`, bt = b.querySelector('summary span'); if (bt.textContent !== t) bt.textContent = t;
}
let legger = false;
async function nyttSporsmal() {
  const t = S.$('.ko-ny textarea'), txt = t.value.replace(/\s+/g, ' ').trim().slice(0, 300); if (!txt) return t.focus(); if (legger) return;
  const n = S.barn, k = nyN(n);
  if (BL.som(n, () => BL.Q.some(q => String(q.txt).trim() === txt))) ui.toast('Det spørsmålet står der allerede.');
  else { legger = true; try { if (!await BL.som(n, () => BL.add({ txt, ok: false, t: loc(Date.now()) }, 'Spørsmålet er lagt til.', 'sporsmal'))) return; } finally { legger = false; } }
  if (t.value.replace(/\s+/g, ' ').trim().slice(0, 300) === txt) { K[k] = ''; husk(k); settFelt(t, ''); } tegn();
}
function tekst(naa = Date.now()) {
  const h = avtalen(), a = alderen(), o = [`${navnet()}, kontroll ${BL.dato(naa, { day: 'numeric', month: 'long', year: 'numeric' })} kl. ${BL.hm(naa)}`], { x, f, mot } = vekten(naa, true), T = maalinger(naa);
  if (a) o.push(stor(a)); if (h) o.push('Avtale: ' + [h.t, dag(h.fra, true) + (h.kl ? ' kl. ' + h.kl : ''), h.avt?.sted].filter(Boolean).join(', '));
  o.push('', 'Vekt'); if (!x || x.birth) o.push(...[x || f ? `Fødselsvekt ${no(x ? x.g : f)} g` : '', 'Ingen veiing er ført'].filter(Boolean)); else o.push(`${no(x.g)} g, veid ${naarOrd(x.d, true)}`, ...mot.map(([p, q]) => p ? `${p} ${q}` : stor(q)));
  o.push('', `Siste 24 timer, fra ${naarOrd(naa - 24 * BL.H, true)}`, ...linjer(naa, true).map(l => `${l.n}: ${[l.v || 'ikke ført', ...l.u.map(u => Array.isArray(u) ? u[1] : u)].join(', ')}`));
  o.push('', 'Temperatur', ...(T.length ? T.map(e => `${grader(e.c)}, ${naarOrd(ms(e.t), true)}`) : ['Ikke ført']));
  const P = sisteProver(naa); if (P.length) o.push('', 'Prøver', ...P.flatMap(s => s.rader.slice(-5).reverse().map(r => `${s.navn} ${r.tall}, ${en(s, r, true)}`)));
  const L = BL.Q.filter(q => !S?.plass.get(q.id)?.bes || naa - ms(q.svt) < DAY); if (L.length) o.push('', 'Spørsmål og svar', ...L.flatMap(q => { const s = rens(K.svar[q.id] ? K.svar[q.id].txt : q.svar); return [String(q.txt).trim(), s ? 'Svar: ' + s : q.ok ? 'Krysset av, uten svar' : 'Ikke besvart']; }));
  return o.join('\n');
}
async function kopier() {
  const t = BL.som(S.barn, () => tekst()); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch {} if (ok) return ui.toast('Kopiert. Lim inn i en melding.');
  const el = ui.sheet({ id: 'ko-tekst', title: 'Oppsummering', klasse: 'ko-tark', over: true, body: `<div class="sheet-body"><p class="merk">${ikon('info')}<span>Kopiering er sperret her. Hold på teksten for å kopiere den, eller les den opp.</span></p><textarea class="felt ko-tekst" readonly aria-label="Oppsummering"></textarea></div>`, foot: `<div class="fot"><button type="button" class="btn btn--main" data-ko="igjen">${ikon('copy')}<span>Prøv å kopiere</span></button></div>` });
  const a = el.querySelector('textarea'); a.value = t; el.querySelector('[data-ko]').onclick = async () => { a.focus({ preventScroll: true }); a.select(); let u = false; try { u = document.execCommand('copy'); } catch {} if (!u) try { await navigator.clipboard.writeText(t); u = true; } catch {} ui.toast(u ? 'Kopiert. Lim inn i en melding.' : 'Kopiering er sperret i denne visningen.'); };
}
function staa(gjor) {
  if (!ark.contains(S.el)) return gjor(); const f = document.activeElement, topp = S.$('.sheet-top').getBoundingClientRect().bottom, a = S.skriver && S.el.contains(f) ? f : ark.scrollTop > 0 ? [...S.el.querySelectorAll('.ko [data-k],.ko-sp,.ko-ny')].find(x => x.getBoundingClientRect().top >= topp - 2) : null, y = a?.getBoundingClientRect().top;
  gjor(); if (a?.isConnected) { const d = a.getBoundingClientRect().top - y; if (Math.abs(d) > .5) ark.scrollTop += d; }
}
const DEL = { hvem: hvemHTML, vekt: vektHTML, dogn: dognHTML, temp: tempHTML, prove: proveHTML, etter: etterHTML };
const merkApen = (d, s) => { s.apne[d.classList.contains('ko-bes') ? 'bes' : d.dataset.k === 'prover' ? 'prove' : 'veid'] = d.open; };
function tegn() { BL.som(S?.barn ?? BL.barn, tegnArket); }
function tegnArket() {
  S?.el?.querySelectorAll('details').forEach(d => merkApen(d, S));
  if (!S) return; const naa = Date.now(), alt = klar(), hvorfor = alt || /^Henter/.test(BL.mangler || BL.status) ? '' : BL.mangler || BL.status, b = ark.contains(S.el) && S.$('[data-del=vekt]').clientWidth; if (b) S.W = b - 36;
  trygt('arket', () => staa(() => {
    const m = S.$('.ko-mangler'); m.hidden = !hvorfor; if (hvorfor && m.lastElementChild.textContent !== hvorfor) m.lastElementChild.textContent = hvorfor;
    for (const k in DEL) { const el = S.$(`[data-del=${k}]`); el.hidden = !!hvorfor; if (!hvorfor) trygt(k, () => lapp(el, DEL[k](naa))); } trygt('spørsmålene', tegnSpm);
  }));
  if (alt && S.topp) { if (ark.contains(S.el)) ark.scrollTop = S.topp; S.topp = 0; }
}
function tastatur(s) {
  const v = window.visualViewport; if (!v) return; const f = () => { if (v.scale > 1.01) return; const k = Math.round(document.documentElement.clientHeight - v.height - v.offsetTop), paa = k > 100; s.el.style.setProperty('--ko-kb', (paa ? k : 0) + 'px'); if (paa) synlig(); };
  v.addEventListener('resize', f); v.addEventListener('scroll', f); s.slutt.push(() => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); });
}
function markor(t) { const m = document.createElement('div'); m.className = 'ko-kopi'; m.textContent = t.value.slice(0, t.selectionEnd) + '\u200b'; t.parentNode.append(m); const y = t.getBoundingClientRect().top + m.offsetHeight; m.remove(); return y; }
function synlig() {
  const t = document.activeElement; if (!S || !S.el.contains(t) || t.tagName !== 'TEXTAREA') return; const v = window.visualViewport, r = (t.closest('.ko-svar') || t).getBoundingClientRect(), topp = Math.max(S.$('.sheet-top').getBoundingClientRect().bottom, v?.offsetTop || 0) + 8, melding = toast.classList.contains('is-on') && ark.contains(toast) ? toast.offsetTop : 1 / 0, bunn = Math.min((v && v.scale < 1.02 ? v.offsetTop + v.height : innerHeight) - 14, melding - 8);
  let fra = r.top, til = r.bottom; if (til - fra > bunn - topp) { const y = markor(t); fra = y - 54; if (t.selectionEnd < t.value.length) til = y; }
  if (til > bunn) ark.scrollTop += til - bunn; else if (fra < topp) ark.scrollTop -= topp - fra;
}
function slipp() { const id = S?.skriver; if (id) { S.skriver = ''; lagre(id); } }
function aapne({ avtale = '', topp = 0, apne = {}, barn } = {}) {
  if (BL.tvil) { const a = avtale && BL.finn('avtaler/' + avtale), n = barn || (a && BL.barnAv(a) !== 'b' ? BL.barnAv(a) : 0); if (n) BL.velgBarn(n); }
  const s = { barn: BL.barn, avt: String(avtale || ''), plass: new Map(), rader: new Map(), skriver: '', apne: { ...apne }, topp: +topp || 0, W: 0, slutt: [] };
  const el = s.el = ui.sheet({ id: 'kontroll', title: BL.tvil ? 'Kontroll, ' + BL.barnNavn(s.barn) : 'Kontroll', klasse: 'ko-ark', onClose: () => lukket(s), body: `<div class="sheet-body ko" data-over><p class="merk ko-mangler" role="status" hidden>${ikon('info')}<span></span></p>
    <div class="ko-hvem" data-del="hvem"></div>${['vekt', 'dogn', 'temp', 'prove'].map(k => `<section class="ko-del" data-del="${k}" aria-labelledby="ko-t-${k}"></section>`).join('')}
    <section class="ko-del" aria-labelledby="ko-t-spor"><h3 id="ko-t-spor">Spørsmål</h3><p class="ko-ingen"></p><ul class="ko-apne" hidden></ul><form class="ko-ny" novalidate><div class="ko-voks"><textarea id="ko-ny" rows="1" maxlength="300" enterkeyhint="done" aria-label="Nytt spørsmål" placeholder="Nytt spørsmål"></textarea></div><button class="ko-pluss" aria-label="Legg til spørsmålet">${ikon('plus')}</button></form>
      <details class="ko-fold ko-bes" hidden><summary><span></span>${ikon('down')}</summary><ul class="ko-besvarte"></ul></details></section>
    <section class="ko-del" data-del="etter" aria-labelledby="ko-t-etter"></section></div>` });
  /* får ikke navnet plass ved siden av krysset, står det bare i arket */
  if (BL.tvil) { el.dataset.barn = s.barn; const h = el.querySelector('#sheet-t'); if (el.querySelector('[data-lukk]').getBoundingClientRect().left - h.getBoundingClientRect().right < 8) h.textContent = 'Kontroll'; }
  s.$ = q => el.querySelector(q); S = s; const idAv = t => t.closest('.ko-sp')?.dataset.id, felt = t => t.tagName === 'TEXTAREA' && idAv(t);
  s.$('.ko-bes').open = !!s.apne.bes; const ny = s.$('#ko-ny'); ny.value = K[nyN(s.barn)] || ''; voks(ny);
  el.addEventListener('input', e => { const t = e.target, id = felt(t); if (t.tagName !== 'TEXTAREA') return; voks(t); if (id) { s.skriver = id; skriver(id, t.value); tegnRad(id); } else { K[nyN(s.barn)] = t.value; husk(nyN(s.barn)); } synlig(); });
  el.addEventListener('focusin', e => { const id = felt(e.target); if (id) s.skriver = id; if (e.target.tagName === 'TEXTAREA') setTimeout(synlig, 80); });
  el.addEventListener('focusout', e => { const id = felt(e.target); if (!id) return; if (s.skriver === id) s.skriver = ''; if (K.svar[id]) lagre(id); else tegn(); });
  el.addEventListener('change', e => { if (e.target.dataset.ko === 'hak') { s.skriver = ''; kryss(idAv(e.target), e.target.checked); } });
  el.addEventListener('toggle', e => { if (e.target.matches?.('details')) merkApen(e.target, s); }, true);
  el.addEventListener('submit', e => { e.preventDefault(); nyttSporsmal(); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === ny && !e.isComposing) { e.preventDefault(); nyttSporsmal(); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const id = idAv(b), k = b.dataset.ko; slipp();
    if (k === 'lagre') { const st = tilstand(id, sp(id), K.svar[id]); if (el.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') document.activeElement.blur(); if (st === 'borte') leggInn(id); else lagre(id, st === 'feil' || st === 'skriver'); }
    else if (k === 'tamed') taMed(id); else if (k === 'forkast') forkast(id); else if (k === 'mlm') ui.loggOver('innst', { felt: 'mlm' }); else if (k === 'rapport') { ui.lukk(); ui.tab('rapport'); } else if (k === 'kopier') kopier();
  });
  tastatur(s); oppdater();
}
function lukket(s) {
  if (S !== s) return; slipp(); for (const id in K.svar) if (!K.svar[id].ferdig) lagre(id); S = null; s.slutt.forEach(f => f()); for (const id in K.fort) if (K.fort[id].sett) glem('fort', id);
  if (ligger()) setTimeout(() => BL.fire('render'));
}
ui.form('kontroll', rad => aapne({ avtale: rad?.avtale }));
const ligger = () => klar() ? Object.keys(K.svar).filter(eget).filter(id => { const t = rens(K.svar[id].txt), q = sp(id); return q ? t !== rens(q.svar) : !!t; }).length : 0;
function kort() {
  const h = BL.kontrollNaa(), n = ligger(); if (!h && !n) return ''; const s = h ? BL.SLAG[h.k] || BL.SLAG.an : BL.SLAG.sp, u = [h ? [avtaleTid(h), h.avt?.sted].filter(Boolean).join(', ') : '', n ? `${n === 1 ? 'Ett svar' : n + ' svar'} er ikke lagret ennå` : ''].filter(Boolean);
  return `<section class="card ko-kort" aria-label="Kontroll"><div class="ko-kort-i"><span class="ring" style="--hue:var(${s[2]})">${bilde(s[1])}</span><div><h3>${esc(h ? h.t : 'Kontroll')}</h3>${u.map(t => `<p>${esc(t)}</p>`).join('')}</div></div><div class="ko-kort-k"><button type="button" class="btn btn--line" data-logg="kontroll">Åpne kontroll</button>${BL.kanKrysses(h) ? `<button type="button" class="btn btn--line" ${BL.kryssAttr(h)}>${ui.ikon('check')}Ferdig</button>` : ''}</div></section>`;
}
BL.kontroll = { kort };
BL.on('render', oppdater); BL.on('tick', oppdater); BL.on('status', oppdater); addEventListener('resize', () => { tegn(); synlig(); });
document.addEventListener('visibilitychange', () => { const id = document.hidden && S?.skriver; if (id && K.svar[id]) lagre(id); });
BL.hot('kontroll', () => S || K.ny || K.ny2 || Object.keys(K.svar).length ? { aapen: !!S, barn: BL.tvil ? S?.barn : undefined, over: !!S && !ark.contains(S.el), avtale: S?.avt || '', topp: S && ark.contains(S.el) ? ark.scrollTop : 0, apne: S?.apne, kladd: K } : undefined, d => {
  taInn(d?.kladd); if (!d?.aapen) return; if (!d.over) return aapne(d);
  const igjen = () => { if (ui.ark) return; ark.removeEventListener('close', igjen); aapne(d); }; ark.addEventListener('close', igjen); setTimeout(igjen, 400);
});
})();
