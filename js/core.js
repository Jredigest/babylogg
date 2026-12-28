(() => {
const H = 36e5, M = 6e4, DAY = 864e5, VERSJON = '0.5.5';
const p2 = n => String(n).padStart(2, '0');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const loc = d => { d = new Date(d); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const D = s => new Date(String(s).length === 10 ? s + 'T00:00' : s);
const ms = s => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s) ? +D(s.slice(0, 16)) : NaN;
const hm = d => { d = new Date(d); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const num = s => { const n = parseFloat(String(s ?? '').replace(',', '.').replace(/\s/g, '')); return isFinite(n) ? n : null; };
const FORMAT = new Map(), format = (K, o) => { const n = K.name + JSON.stringify(o); let f = FORMAT.get(n); if (!f) FORMAT.set(n, f = new K('nb-NO', o)); return f; };
const n1 = n => format(Intl.NumberFormat, { maximumFractionDigits: 1 }).format(Number(n));
const no = (n, d = 0) => format(Intl.NumberFormat, { maximumFractionDigits: d, minimumFractionDigits: d }).format(Number(n));
const dur = t => { const m = Math.max(0, Math.round(t / M)), h = Math.floor(m / 60); return h ? (m % 60 ? `${h} t ${m % 60} min` : `${h} t`) : `${m} min`; };
const siden = t => { const d = Date.now() - t; if (d < 60e3) return 'nå nettopp'; if (d >= DAY) { const n = Math.floor(d / DAY); return n === 1 ? '1 dag siden' : n + ' dager siden'; } return (d >= 6 * H ? Math.floor(d / H) + ' t' : dur(d)) + ' siden'; };
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; };
const dag0 = (n = 0, t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return +d; };
const dato = (t, o = { day: 'numeric', month: 'long' }) => { const d = new Date(t); return isNaN(d) ? 'Invalid Date' : format(Intl.DateTimeFormat, o).format(d); };
const dagnavn = t => { const s = sod(t); return s === dag0() ? 'I dag' : s === dag0(-1) ? 'I går' : dato(t, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase()); };
const nar = t => { const s = sod(t); return s === dag0() ? 'kl. ' + hm(t) : s === dag0(-1) ? 'i går kl. ' + hm(t) : dato(t, { day: 'numeric', month: 'short' }) + ' kl. ' + hm(t); };
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const strip = ({ id, key, venter, ...r }) => r;
const HK = {}, on = (e, f) => { (HK[e] ??= []).push(f); return () => { HK[e] = HK[e].filter(x => x !== f); }; };
const fire = (e, ...a) => { const g = iBruk, h = tvil() ? barnNr : 1; if (g !== h) bruk(h); try { for (const f of HK[e] || []) { try { f(...a); } catch (x) { console.error(x); } } } finally { if (g !== h && SETT[g]) bruk(g); } };
const OPT = {
  mate: [['bryst', 'Bryst'], ['flaske', 'Flaske'], ['kopp', 'Kopp'], ['sonde', 'Sonde']],
  inn: [['mm', 'Morsmelk'], ['mme', 'Erstatning'], ['mix', 'Blanding']],
  bl: [['v', 'Våt'], ['a', 'Bæsj'], ['va', 'Begge'], ['t', 'Tørr']],
  farge: [['svart', 'Svart'], ['gronn', 'Grønnbrun'], ['gul', 'Gul'], ['annen', 'Annen']],
  sted: [['seng', 'Egen seng'], ['vogn', 'Vogn'], ['arm', 'I armene'], ['hud', 'Hud mot hud'], ['bilstol', 'Bilstol']],
};
const nm = (k, v) => OPT[k]?.find(x => x[0] === v)?.[1] || '';
const TYPE = {
  mat: { navn: 'Mat', bilde: 'bottle', farge: '--feed' }, bleie: { navn: 'Bleie', bilde: 'diaper', farge: '--wet' }, sovn: { navn: 'Søvn', bilde: 'sleep', farge: '--slp' }, pump: { navn: 'Pumping', bilde: 'pump', farge: '--pump' },
  vekt: { navn: 'Vekt', bilde: 'scale', farge: '--health' }, temp: { navn: 'Temperatur', bilde: 'thermo', farge: '--health' }, hud: { navn: 'Hud mot hud', bilde: 'heart', farge: '--pump' }, dr: { navn: 'Dråper', bilde: 'dropper', farge: '--health' }, prove: { navn: 'Prøve', bilde: 'prove', farge: '--health' }, notat: { navn: 'Notat', bilde: 'note', farge: '--acc' },
};
const PROVER = { bili: { navn: 'Bilirubin', enhet: 'µmol/l', des: 0, maks: 800 }, sukker: { navn: 'Blodsukker', enhet: 'mmol/l', des: 1, maks: 40 }, crp: { navn: 'CRP', enhet: 'mg/l', des: 0, maks: 600 }, hb: { navn: 'Hemoglobin', enhet: 'g/dl', des: 1, maks: 30 } };
const MAATE = { blod: 'blodprøve', hud: 'målt på huden' };
const erProve = e => e?.k === 'prove' && e.v != null && e.v !== '' && isFinite(+e.v) && isFinite(ms(e.t));
const proveOrd = e => { const p = PROVER[e.hva], navn = p?.navn || String(e.navn || '').trim() || 'Prøve', enhet = p ? p.enhet : String(e.enhet || '').trim(), v = +e.v; return { slag: p ? e.hva : 'annet:' + navn.toLowerCase(), navn, enhet, tall: (isFinite(v) ? no(v, p ? p.des : Number.isInteger(v) ? 0 : Math.min(3, (String(v).split('.')[1] || '').length)) : '?') + (enhet ? ' ' + enhet : ''), maate: e.hva === 'bili' ? MAATE[e.maate] || '' : '' }; };
const proveliste = slag => [...L, ...eldreProver].filter(e => erProve(e) && (!slag || proveOrd(e).slag === slag)).map(e => ({ ...e, d: ms(e.t), v: +e.v })).sort((a, b) => a.d - b.d);
function proveserier(til = Date.now() + M) {
  const S = new Map(), sk = BL.papir?.skjema?.(), serie = (o, hva) => { if (!S.has(o.slag)) S.set(o.slag, { slag: o.slag, navn: o.navn, enhet: o.enhet, des: PROVER[hva]?.des ?? 0, rader: [], linje: null, lys: null }); return S.get(o.slag); }, uten = o => o.enhet ? o.tall.slice(0, -o.enhet.length - 1) : o.tall;
  for (const r of sk?.rader || []) { const o = proveOrd({ hva: 'bili', ...r }), s = serie(o, 'bili'); s.rader.push({ id: 'skjema:' + r.maate + r.d, d: r.d, v: r.v, maate: r.maate, skjema: true, tall: 'ca. ' + o.tall, kort: 'ca. ' + uten(o) }); }
  for (const e of proveliste()) {
    const o = proveOrd(e), s = serie(o, e.hva), r = { id: e.id, d: e.d, v: e.v, maate: e.hva === 'bili' ? e.maate || '' : '', skjema: false, tall: o.tall, kort: uten(o) };
    if (!PROVER[e.hva]) s.des = Math.max(s.des, Math.min(3, (String(e.v).split('.')[1] || '').length));
    const i = e.hva === 'bili' ? s.rader.findIndex(x => x.skjema && x.v === r.v && x.maate === (r.maate || 'blod') && Math.floor(x.d / M) === Math.floor(r.d / M)) : -1;
    if (i < 0) s.rader.push(r); else s.rader[i] = { ...r, arket: true };
  }
  const b = S.get('bili'); if (b && sk) { b.linje = sk.linje; b.lys = sk.lys; }
  return [...S.values()].filter(s => (s.rader = s.rader.filter(r => r.d <= til).sort((x, y) => x.d - y.d)).length).sort((x, y) => (y.slag === 'bili') - (x.slag === 'bili') || y.rader.at(-1).d - x.rader.at(-1).d);
}
const bilde = e => e.g != null ? 'scale' : e.k === 'mat' ? (e.mate === 'bryst' ? 'milk' : e.mate === 'kopp' ? 'cup' : 'bottle') : e.k === 'bleie' ? (e.v && e.a ? 'both' : e.v ? 'wet' : e.a ? 'poo' : 'diaper') : TYPE[e.k]?.bilde || 'note';
const farge = e => e.k === 'bleie' && e.a && !e.v ? '--poo' : TYPE[e.g != null ? 'vekt' : e.k]?.farge || '--acc';
const antall = e => e?.k === 'bleie' && Number.isInteger(e.n) && e.n > 1 ? Math.min(e.n, 9) : 1;
const bleieNavn = e => { const n = antall(e); return n > 1 ? `${n} ${e.v ? 'våte bleier' : e.a ? 'bleier' : 'tørre bleier'}${e.a ? ' med bæsj' : ''}` : e.v && e.a ? 'Våt og bæsj' : e.v ? 'Våt bleie' : e.a ? 'Bæsj' : 'Tørr bleie'; };
let db = null, L = [], eldreProver = [], W = [], A = [], Q = [], T = [], P = [], I = {}, live = false, harI = false;
const EGNE = ['navn', 'fodt', 'fvekt', 'kjonn', 'ern', 'hver', 'start', 'mlm'];
let Ir = {}, ALT = { L, W, A, Q, E: eldreProver }, SETT = { 1: { L, W, A, Q, E: eldreProver, I }, 2: null }, barnNr = 1, iBruk = 1, inni = 0; try { if (localStorage.getItem('bl-barn') === '2') barnNr = 2; } catch {}
const tvil = () => Ir.antall === 2;
const barnAv = r => r?.barn === 'b' || r?.k === 'pump' ? 'b' : r?.barn === '2' ? 2 : 1, hos = (r, n) => { const b = barnAv(r); return b === 'b' || b === n; };
function flat(n) { if (n !== 2) return Ir; const o = { ...Ir }; for (const k of EGNE) { delete o[k]; const v = Ir[k + '2'] ?? (k === 'hver' || k === 'start' ? Ir[k] : null); if (v != null) o[k] = v; } return o; }
function fordel() {
  const en = n => { const s = { I: flat(n) }; for (const k in ALT) s[k] = ALT[k].every(r => hos(r, n)) ? ALT[k] : ALT[k].filter(r => hos(r, n)); return s; };
  SETT = { 1: en(1), 2: tvil() ? en(2) : null }; bruk(tvil() ? inni ? iBruk : barnNr : 1);
}
function bruk(n) { const s = SETT[n]; iBruk = n; ({ L, W, A, Q, I } = s); eldreProver = s.E; }
function som(n, f) { if (!tvil() || n === iBruk) return f(); const g = iBruk; inni++; bruk(n); try { return f(); } finally { inni--; bruk(tvil() ? g : 1); } }
function velgBarn(n) { n = +n === 2 ? 2 : 1; if (!tvil() || n === barnNr) return false; barnNr = n; try { localStorage.setItem('bl-barn', n); } catch {} bruk(n); fire('barn', n); fire('render'); return true; }
const egetNavn = n => String(SETT[n]?.I.navn ?? '').trim(), navnet = n => egetNavn(n) || `Baby ${n}`;
function bok(n) { const a = egetNavn(n), b = egetNavn(3 - n), f = (s, k) => [...s].slice(0, k).join('').replace(/^./u, c => c.toUpperCase()); return !a ? String(n) : f(a, 1) !== f(b, 1) ? f(a, 1) : f(a, 2) !== f(b, 2) ? f(a, 2) : String(n); }
const omArket = () => tvil() ? 'Om barna' : 'Om babyen';
const barna = () => tvil() ? [1, 2].map(n => ({ n, navn: navnet(n), bok: bok(n) })) : [];
const medBarn = (r, n) => { const { barn, ...x } = r; return n === 'b' || +n === 2 ? { ...x, barn: String(n) } : x; };
const merket = (o, n = iBruk) => { const { barn, ...r } = o; return tvil() && r.k !== 'pump' ? medBarn(r, barn === undefined ? n : barn) : r; };
const LITEN = /^(Lagret|Sovnet|Våknet|Krysset|Endringen|Slettet|Ført|Spørsmålet|Hud|Søvn|Haken|Svaret|Ikke|Den|Nå)(?![a-zæøå])/, navngi = (m, r) => !tvil() || barnAv(r) === 'b' ? m : `${navnet(barnAv(r))}: ${m.replace(LITEN, s => s.toLowerCase())}`;
const say = (m, undo) => { if (BL.ui?.toast) BL.ui.toast(m, undo); };
let hvem = ''; try { hvem = localStorage.getItem('bl-hvem') || ''; } catch {}
const setHvem = n => { hvem = String(n || '').trim().slice(0, 20); try { localStorage.setItem('bl-hvem', hvem); } catch {} fire('render'); };
const finn = key => { const [c, id] = String(key).split('/'); return (c === 'vekt' ? ALT.W : c === 'avtaler' ? ALT.A : c === 'sporsmal' ? ALT.Q : c === 'tips' ? T : c === 'papirer' ? P : ALT.L).find(e => e.id === id) || (c === 'log' ? ALT.E.find(e => e.id === id) : undefined); };
const fast = x => JSON.stringify(x ?? null, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(n => [n, v[n]])) : v), lik = (a, b) => fast(a) === fast(b);
const HENTER = 'Henter loggen …', UTEN = 'Lokal lagring er ikke tilgjengelig i denne nettleseren.', VENTLINJE = 'Vent til loggen er hentet.', LESER = 'Denne loggen lagres lokalt på denne telefonen.';
let eier = null, kan = null;
let basis = HENTER, nett = globalThis.navigator?.onLine !== false, gammel = false, status = HENTER;
const erAvtale = r => !!r && r.g == null && r.k != null && (!TYPE[r.k] || r.k === 'dr' && !r.hva);
const erSpm = r => !!r && r.k == null && r.g == null && typeof r.txt === 'string';
const kortNavn = e => erSpm(e) ? `spørsmålet «${e.txt.length > 34 ? e.txt.slice(0, 32).trim() + ' …' : e.txt}»` : erAvtale(e) ? `avtalen ${dato(D(String(e.t).slice(0, 10)))}` : `${e.g != null ? no(e.g) + ' g' : e.k === 'mat' && e.ml ? n1(e.ml) + ' ml' : (TYPE[e.k]?.navn || 'Notat').toLowerCase()} ${nar(ms(e.t))}`;
function meld() {
  const k = [...KO.values()], x = k.at(-1), e = x && (x.d || x.kjent.findLast(Boolean));
  const s = basis || (k.length > 1 ? `${k.length} oppføringer er ikke lagret ennå. Telefonen prøver igjen.` : x ? `Ikke ${x.d ? 'lagret' : 'slettet'} ennå: ${e ? kortNavn(e) : 'én oppføring'}. Telefonen prøver igjen.`
    : gammel ? 'Det oppstod et problem med lokal lagring.' : kan === false ? LESER : '');
  if (s !== status) { status = s; fire('status', s); }
}
const setStatus = s => { basis = s; meld(); };
const klar = () => { if (live && db) return true; say(basis && basis !== HENTER ? basis : VENTLINJE); return false; };
const KO = new Map(), igang = new Map(), SVARTID = 4000, sov = t => new Promise(f => setTimeout(f, t));
const forbig = e => e?.code === 'unavailable' || e?.code === 'resource_exhausted', erRad = p => /^(log|vekt|avtaler|sporsmal)\//.test(p);
const frist = (p, t) => Promise.race([p, sov(t).then(() => { throw { code: 'unavailable' }; })]);
const hvorfor = e => e?.code === 'invalid_argument' ? 'Ikke lagret: du har bare lesetilgang. Den som delte siden, kan gi deg redigeringstilgang.' : e?.code === 'quota_exceeded' ? 'Ikke lagret: loggen er full. Slett noe gammelt, og prøv igjen.' : /^(revoked|not_granted|capability)/.test(e?.code) ? 'Ikke lagret: mistet kontakten med loggen. Åpne siden på nytt.' : 'Ikke lagret. Prøv igjen om litt.';
const siste = new Map(); let nr = 0;
function skriv(path, data) {
  const n = ++nr, meg = { n, data, sendt: false }, forrige = igang.get(path); siste.set(path, meg);
  const send = () => { meg.sendt = true; const p = data ? db.doc(path).set(data) : db.doc(path).delete(); p.then(() => { const s = siste.get(path); if (s && s.n > n && s.sendt) skriv(path, s.data).catch(() => {}); }, () => {}); return p; };
  const w = (async () => { if (forrige) await Promise.race([forrige.catch(() => {}), sov(20000)]); try { await send(); } catch (e) { if (e?.code !== 'unavailable') throw e; await sov(500 + Math.random() * 700); await send(); } })();
  igang.set(path, w); const slipp = () => { if (igang.get(path) === w) igang.delete(path); }; w.then(slipp, slipp); return w;
}
const KOP = 'bl-ko:', UT = new Map();
const lagtil = (p, x) => { try { localStorage.setItem(KOP + p, JSON.stringify([x.d, x.kjent, x.naar])); } catch {} }, glem = p => { try { localStorage.removeItem(KOP + p); } catch {} };
function koLes() {
  const ut = [], gyldig = r => { try { const [p, d, kjent, naar] = r; if (erRad(p) && (d === null || typeof d === 'object') && Array.isArray(kjent)) ut.push([p, { d, kjent, naar: +naar || 0, w: null }]); } catch {} };
  try { const g = localStorage.getItem('bl-ko'); if (g) { let l = []; try { l = JSON.parse(g); } catch {} if (Array.isArray(l)) l.forEach(gyldig); for (const [p, x] of ut) lagtil(p, x); localStorage.removeItem('bl-ko'); } } catch {}
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(KOP)) { let r = null; try { r = JSON.parse(localStorage.getItem(k)); } catch {} if (Array.isArray(r)) gyldig([k.slice(KOP.length), ...r]); } } } catch {}
  return ut.sort((a, b) => a[1].naar - b[1].naar);
}
function koSkriv() { flett(); meld(); fire('render'); }
function koUt(p, x) { if (KO.get(p) !== x) return false; KO.delete(p); glem(p); koSkriv(); return true; }
const ferdig = x => x.d ? 'Nå er det lagret.' : 'Nå er det slettet.';
function koInn(p, d, kjent, w) {
  const g = KO.get(p), x = { d: d || null, kjent: [...(g ? [...g.kjent, g.d] : []), kjent], naar: Date.now(), w }; KO.delete(p); KO.set(p, x); lagtil(p, x); koSkriv();
  w?.then(() => { if (koUt(p, x)) say(KO.size ? 'Lagret. Resten prøves igjen.' : ferdig(x)); }, e => { x.w = null; if (e?.code && !forbig(e) && koUt(p, x)) say(hvorfor(e)); });
}
let prover = false;
async function koProv() {
  if (prover || !db || !live || !KO.size) return; prover = true;
  try { for (const [p, x] of [...KO]) { if (x.w && Date.now() - x.naar < 60000) continue;
    try {
      const s = await frist(db.doc(p).get(), 15000), er = s.exists ? s.data() : null; if (KO.get(p) !== x || s.metadata?.fromCache || s.metadata?.hasPendingWrites) continue;
      if (lik(er, x.d)) { koUt(p, x); continue; }
      let ny = x.d;
      if (!x.kjent.some(k => lik(er, k))) {
        const g = x.kjent[0]; if (er && x.d && !g) { koUt(p, x); continue; }
        ny = er && x.d ? forlik(g, er, x.d) : null; if (ny === er && er) { koUt(p, x); continue; }
        if (!ny) { if (koUt(p, x)) say('Raden er endret på den andre telefonen. Det som ventet her, er ikke lagret.'); continue; }
      }
      igang.delete(p); await frist(skriv(p, ny), 15000);
      if (koUt(p, x) && !KO.size) say(ferdig(x));
    } catch (e) { x.w = null; if (e?.code && !forbig(e) && koUt(p, x)) say(hvorfor(e)); } } } finally { prover = false; }
}
async function put(path, data, { feil = '', taus = false } = {}) {
  if (!db) { if (!taus) say(basis === UTEN ? UTEN : 'Ikke lagret: får ikke kontakt med loggen.'); return false; }
  const f = finn(path), foer = f ? strip(f) : null, u = UT.get(path), her = { d: data || null, kjent: [...(u ? [...u.kjent, u.d] : []), foer], naar: Date.now() }, ferdigMed = () => { if (UT.get(path) === her) { UT.delete(path); if (!KO.has(path)) glem(path); } };
  if (erRad(path) && !KO.has(path)) { UT.set(path, her); lagtil(path, her); }
  const w = skriv(path, data);
  if (KO.has(path)) { koInn(path, data, foer, w); return 'ko'; }
  try {
    if (!await Promise.race([w.then(() => 0), sov(SVARTID).then(() => 1)])) return true;
    if (erRad(path)) { koInn(path, data, foer, w); return 'ko'; }
    w.catch(() => say('Den siste endringen ble ikke lagret. Prøv igjen.')); setTimeout(() => say('Nettet er tregt. Sjekk om litt.'), 50); return true;
  } catch (e) { if (forbig(e) && erRad(path)) { koInn(path, data, foer, null); return 'ko'; } if (!taus) say(e?.code && e.code !== 'unavailable' ? hvorfor(e) : feil || hvorfor(e)); return false; } finally { ferdigMed(); }
}
const sagt = (u, m) => u === 'ko' ? 'Ikke lagret ennå. Telefonen prøver igjen av seg selv.' : m;
const angre = (gjor, feil = 'Ikke angret. Raden står fortsatt i loggen.') => { const f = async () => { if (!await gjor()) say(feil, f); }; return f; };
async function add(o, melding, col = 'log', sti) { const p = sti || col + '/' + nid(), r = merket(medPlan({ ...o })); if (hvem && !r.av) r.av = hvem; const u = await put(p, r); if (!u) return null; say(navngi(sagt(u, melding || `${line(r)}, kl. ${String(r.t).slice(11, 16)}`), r), angre(() => put(p, null, { taus: true }))); return p; }
const medPlan = r => { if (r.pl === undefined && r.k === 'mat' && r.mate !== 'bryst' && r.ml > 0 && I.mlm > 0) r.pl = +I.mlm; if (r.pl == null) delete r.pl; return r; };
const SAMMEN = [['mate', 'ml', 'inn', 'mm', 'min', 'mv', 'mh'], ['v', 'a', 'farge', 'n'], ['svar', 'svt']], SAMMENPROVE = [['hva', 'v', 'maate', 'navn', 'enhet']];
const grupper = (felt, ...r) => { const S = r.some(x => x?.k === 'prove') ? SAMMENPROVE : SAMMEN; return [...S, ...felt.filter(f => !S.flat().includes(f)).map(f => [f])]; };
const delt = r => erAvtale(r) ? (({ t, ...x }) => ({ ...x, _d: String(t || '').slice(0, 10), _k: String(t || '').slice(11, 16) }))(r) : r;
const samlet = r => r && '_d' in r ? (({ _d, _k, ...x }) => ({ ...x, t: _d + (_k ? 'T' + _k : '') }))(r) : r;
function flettRad(gml, naa, o) { return samlet(flettDelt(delt(gml), delt(naa), delt(o))); }
function flettDelt(gml, naa, o) {
  const r = { ...naa }, felt = [...new Set([...Object.keys(gml), ...Object.keys(o)])];
  for (const g of grupper(felt, gml, o)) if (g.some(f => !lik(gml[f], o[f]))) for (const f of g) if (o[f] === undefined) delete r[f]; else r[f] = o[f];
  return r;
}
function forlik(g0, er0, d0) {
  const g = delt(g0), er = delt(er0), d = delt(d0);
  const felt = [...new Set([...Object.keys(g), ...Object.keys(er), ...Object.keys(d)])], ulik = (a, b, x) => x.some(f => !lik(a[f], b[f])), mine = grupper(felt, g, d).filter(x => ulik(g, d, x));
  return mine.every(x => !ulik(er, d, x)) ? er0 : mine.some(x => ulik(g, er, x)) ? null : samlet(flettDelt(g, er, d));
}
async function endre(key, o, melding = 'Endringen er lagret.', gml) {
  const f = finn(key), naa = f ? strip(f) : null; let r = o, m = melding;
  if (!naa && gml) { if (!klar()) return false; if (!await BL.ui?.ask?.('Raden er slettet', 'Den ble slettet på den andre telefonen. Skal den føres på nytt?', 'Før på nytt')) return false; m = 'Ført på nytt.'; }
  if (naa && gml && !lik(naa, gml)) { r = flettRad(gml, naa, o); m = 'Lagret. Det den andre telefonen endret, er med.'; }
  if (naa && barnAv(naa) !== barnAv(r)) { if (r.k === 'mat') { const { pl, ...x } = r; r = som(barnAv(r), () => medPlan(x)); } m = barnAv(r) === 'b' ? 'Gjelder nå begge.' : `Flyttet til ${navnet(barnAv(r))}.`; } else m = navngi(m, r);
  const u = await put(key, r); if (!u) return false; say(sagt(u, m), naa ? angre(() => put(key, naa, { taus: true }), 'Ikke angret. Endringen står fortsatt i loggen.') : gml ? angre(() => put(key, null, { taus: true })) : null); return true;
}
async function slett(key, melding = 'Slettet.') {
  const e = finn(key); if (!e) { if (!klar()) return false; say('Den er alt slettet.'); return true; }
  const r = strip(e), u = await put(key, null, { feil: 'Ikke slettet. Prøv igjen om litt.' }); if (!u) return false;
  say(navngi(u === 'ko' ? 'Ikke slettet ennå. Telefonen prøver igjen av seg selv.' : melding, r), angre(() => put(key, r, { taus: true }), 'Ikke gjenopprettet. Prøv igjen.')); return true;
}
async function innstill(delta, n = iBruk) { if (!klar()) return false; if (!harI) { say(VENTLINJE); return false; } const d = n === 2 ? Object.fromEntries(Object.entries(delta).map(([k, v]) => [EGNE.includes(k) ? k + '2' : k, v])) : delta, o = { ...Ir, ...d }; for (const k in o) if (o[k] == null || o[k] === '') delete o[k]; return !!await put('innstillinger/barn', o); }
const SAMLINGER = ['tips', 'log', 'vekt', 'avtaler', 'sporsmal', 'innstillinger', 'papirer'];
async function hentAlt() {
  if (!db) throw { code: 'unavailable' }; const ut = {};
  const les = async q => { const s = await frist(q.get(), 20000); if (s.metadata?.fromCache && !s.metadata?.hasPendingWrites) throw { code: 'unavailable' }; return s.docs; };
  for (const c of SAMLINGER) {
    const r = ut[c] = {}, inn = l => { let n = 0; for (const d of l) if (!(d.id in r)) { r[d.id] = { ...d.data() }; n++; } return n; };
    inn(await les(db.collection(c).limit(1000))); if (Object.keys(r).length < 1000) continue;
    for (let t = ''; ;) { const l = await les((t ? db.collection(c).where('t', '>=', t) : db.collection(c)).orderBy('t').limit(1000)); inn(l); const s = l.length ? String(l.at(-1).data().t) : ''; if (l.length < 1000) break; if (s === t) throw { code: 'unavailable' }; t = s; }
  }
  for (const [p, x] of KO) { const [c, id] = p.split('/'); if (x.d) ut[c][id] = { ...x.d }; else delete ut[c][id]; }
  return ut;
}
const step = () => Math.min(12, Math.max(1, I.hver || 3)) * H;
const perDogn = () => Math.round(24 * H / step());
function slots(now) { const [h, m] = (I.start || '09:00').split(':'), s = step(), at = k => { const b = new Date(now); b.setHours(+h, +m || 0, 0, 0); b.setDate(b.getDate() + k); return +b; }, o = []; for (let k = -1; k < 2; k++) for (let t = at(k); t < at(k + 1); t += s) o.push(t); const i = o.findLastIndex(t => t <= now); return { cur: o[i], n1: o[i + 1], n2: o[i + 2], s, day: o.slice(i).filter(t => t < o[i] + 24 * H) }; }
function next(now = Date.now()) {
  const { cur, n1: a, s } = slots(now), tol = Math.min(s * .25, .75 * H), last = L.find(e => e.k === 'mat' && ms(e.t) <= now + 6e4), lt = last ? ms(last.t) : 0;
  if (!lt) return { t: a, lt: 0, fra: cur, late: false };
  let t = slots(lt + tol).n1; if (t - (lt + s) > 20 * 6e4) t = lt + s;
  return { t, lt, fra: Math.min(lt, t - 1), late: t <= now };
}
const tider = d0 => { const s = step(), [h, m] = (I.start || '09:00').split(':'), f = new Date(d0), o = []; f.setHours(+h, +m || 0, 0, 0); let t = +f; while (t - s >= d0) t -= s; for (const d1 = dag0(1, d0); t < d1; t += s) o.push(t); return o; };
const tomt = t => ({ t, e: null, rader: [], ml: 0, mm: 0, me: 0, min: 0, pl: 0, br: 0 }), legg = (x, e) => { const m = mmAv(e); x.rader.push(e); x.ml += e.ml || 0; x.mm += m; x.me = (x.me || 0) + (e.ml || 0) - m; if (e.mate === 'bryst') { x.min += e.min || 0; x.br++; } else if (e.pl > 0) x.pl = Math.max(x.pl, +e.pl); };
function planDag(d0 = dag0()) { const s = step(), tol = Math.min(s * .25, .75 * H); return tider(d0).map(t => { const x = tomt(t); for (const e of L) if (e.k === 'mat' && ms(e.t) >= t - tol && ms(e.t) < t + s - tol) legg(x, e); x.e = x.rader.at(-1) || null; return x; }); }
function planDogn(now = Date.now()) {
  const fra = now - 24 * H, s = step(), tol = Math.min(s * .25, .75 * H), o = []; for (let d = dag0(-1, fra); d <= now + tol; d = dag0(1, d)) o.push(...tider(d).map(tomt));
  for (const e of L) { if (e.k !== 'mat') continue; const d = ms(e.t); if (d > fra && d <= now + M) { const x = o.findLast(x => x.t - tol <= d); if (x) legg(x, e); } }
  for (const x of o) x.e = x.rader.at(-1) || null; return o.filter(x => x.e || x.t > fra && x.t <= now);
}
const avPlan = x => x && x.pl > 0 && x.ml > 0 && !x.br ? { pl: x.pl, ml: x.ml, igjen: Math.max(0, x.pl - x.ml) } : null;
const planOrd = (x, igjen = false) => { const p = avPlan(x); return !p ? '' : p.ml > p.pl ? `${n1(p.ml)} ml, planlagt ${n1(p.pl)} ml` : `${n1(p.ml)} av ${n1(p.pl)} ml${igjen && p.igjen ? `, ${n1(p.igjen)} ml igjen` : ''}`; };
const planSum = l => { const p = l.map(avPlan).filter(Boolean); return p.length ? { n: p.length, pl: p.reduce((s, x) => s + x.pl, 0), ml: p.reduce((s, x) => s + x.ml, 0), under: p.filter(x => x.ml < x.pl).length } : null; };
function maltider(maks = 12, now = Date.now()) {
  const o = []; let x = null;
  for (const e of L) { if (e.k !== 'mat') continue; const d = ms(e.t); if (!(d <= now + M)) continue;
    if (!x || x.fra - d > 45 * M) { if (o.length >= maks) break; o.push(x = { ...tomt(d), fra: d }); }
    x.fra = d; legg(x, e); x.e = e; }
  return o;
}
const nettopp = (k = 'mat', min = 45, now = Date.now()) => L.find(e => e.k === k && now - ms(e.t) < min * M && ms(e.t) <= now + M) || null;
const naer = (k, t, min = 45) => { let b = null, d = min * M; for (const e of L) if (e.k === k) { const x = Math.abs(ms(e.t) - t); if (x < d) { b = e; d = x; } } return b; };
const alder = () => { if (!I.fodt) return null; const n = new Date(), f = D(I.fodt), d = (n - f - (n.getTimezoneOffset() - f.getTimezoneOffset()) * M) / DAY; return d >= 0 ? d : null; };
const alderTekst = () => { const a = alder(); if (a == null) return ''; const d = Math.floor(a); return d < 14 ? `${d} ${d === 1 ? 'dag' : 'dager'} gammel` : `${Math.floor(d / 7)} uker${d % 7 ? ` og ${d % 7} ${d % 7 === 1 ? 'dag' : 'dager'}` : ''} gammel`; };
const dnr = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
const tilTermin = (fodt, termin) => { const n = dnr(D(termin)) - dnr(D(fodt)); return n >= -21 && n <= 122 ? n : null; };
const svang = () => {
  const n = I.fodt && I.termin ? tilTermin(I.fodt, I.termin) : null; if (n != null) return 283 - n < 259 ? { dager: 283 - n, igjen: n, sikker: true } : null;
  const t = Math.round(Math.max(0, Math.min(20, Number(I.tidlig) || 0)) * 7); return 280 - t < 259 ? { dager: 280 - t, igjen: t, sikker: false } : null;
};
const ukeDag = n => `${Math.floor(n / 7)}+${n % 7}`;
const korrigert = () => { const a = alder(), s = svang(); if (a == null || !s) return ''; const d = Math.floor(a), k = Math.floor((d - s.igjen) / 7); return k < 0 ? `tilsvarer uke ${ukeDag(s.dager + d)}` : `korrigert alder ${k} ${k === 1 ? 'uke' : 'uker'}`; };
const pct = e => e.ml ? Math.round((e.mm || 0) / e.ml * 100) : 0;
const mmAv = e => e.inn === 'mix' ? e.mm || 0 : e.inn === 'mme' ? 0 : e.ml || 0;
function sum(from, to) { const r = { m: 0, ml: 0, br: 0, v: 0, a: 0, p: 0, mm: 0, me: 0 }; let pm = 1 / 0; for (const e of L) { const d = ms(e.t); if (!(d > from && d <= to)) continue; if (e.k === 'mat') { if (pm - d > 45 * 6e4) r.m++; pm = d; const ml = +e.ml || 0, x = Math.min(ml, +mmAv(e) || 0); r.ml += ml; r.mm += x; r.me += ml - x; if (e.mate === 'bryst') r.br++; } if (e.k === 'bleie') { const n = antall(e); if (e.v) r.v += n; if (e.a) r.a += n; } if (e.k === 'pump') r.p += e.ml || 0; } return r; }
const iDag = () => sum(dag0() - 1, Date.now() + 6e4), dogn = () => sum(Date.now() - 24 * H, Date.now() + 6e4);
const wts = () => { const w = W.map(e => ({ ...e, d: ms(e.t) })).filter(e => isFinite(e.d)).sort((a, b) => a.d - b.d); if (I.fvekt && I.fodt && !isNaN(D(I.fodt))) w.unshift({ g: I.fvekt, d: +D(I.fodt), birth: 1 }); return w; };
const kilo = () => ((W.length ? wts().at(-1).g : I.fvekt) || 0) / 1000;
const need = () => null;
const want = a => a == null || a > 28 ? null : a < 2 ? 1 : a < 4 ? 3 : a < 6 ? 5 : 6;
const vaate = () => { const a = alder(), min = a == null || a < 1 || !L.some(e => e.k === 'bleie') ? null : want(a - .5), v = min ? dogn().v : 0; return min ? { v, min, lite: v < min } : null; };
const STEDI = { seng: 'egen seng', vogn: 'i vogn', arm: 'i armene', hud: 'hud mot hud', bilstol: 'i bilstol' };
function line(e) {
  let s = '';
  if (e.g != null) s = `Vekt ${no(e.g)} g`;
  else if (e.k === 'mat') s = e.mate === 'bryst' ? `Bryst${e.min ? `, ${n1(e.min)} min` : ''}${e.mv && e.mh ? ` (venstre ${n1(e.mv)}, høyre ${n1(e.mh)})` : e.mv ? ' venstre' : e.mh ? ' høyre' : ''}` : `${nm('mate', e.mate) || 'Mat'}, ${e.ml != null ? n1(e.ml) : '?'} ml${e.inn === 'mix' ? ` (${n1(e.mm)} ml morsmelk, ${n1(e.ml - e.mm)} ml erstatning)` : e.inn ? ' ' + nm('inn', e.inn).toLowerCase() : ''}`;
  else if (e.k === 'bleie') s = `${antall(e) > 1 ? bleieNavn(e) : `Bleie: ${e.v && e.a ? 'våt og bæsj' : e.v ? 'våt' : e.a ? 'bæsj' : 'tørr'}`}${e.a && e.farge ? ', ' + nm('farge', e.farge).toLowerCase() : ''}`;
  else if (e.k === 'pump') s = `Pumpet ${n1(e.ml)} ml`;
  else if (e.k === 'dr') s = e.hva === 'jern' ? 'Jern gitt' : 'D-vitamin gitt';
  else if (e.k === 'temp') s = `Temperatur ${no(e.c, 1)} °C`;
  else if (e.k === 'prove') { const p = proveOrd(e); s = `${p.navn} ${p.tall}${p.maate ? ', ' + p.maate : ''}`; }
  else if (e.k === 'sovn') { const f = ms(e.slutt); s = isFinite(f) ? `Sov ${hm(ms(e.t))}–${hm(f)}, ${dur(f - ms(e.t))}` : `Sovnet ${hm(ms(e.t))}`; if (STEDI[e.sted]) s += ', ' + STEDI[e.sted]; if (e.vekket) s += ', vekket til mat'; if (e.trott) s += ', vanskelig å vekke'; }
  else if (e.k === 'hud') { const f = ms(e.slutt); s = isFinite(f) ? `Hud mot hud ${hm(ms(e.t))}–${hm(f)}, ${dur(f - ms(e.t))}` : `Hud mot hud fra ${hm(ms(e.t))}`; }
  else s = 'Notat';
  return s + (e.txt ? (e.k === 'notat' ? ': ' : '. ') + e.txt : '') + (e.venter ? ' (ikke lagret ennå)' : '');
}
function kort(e) {
  const b = [], u = [];
  if (e.g != null) b.push(`${no(e.g)} g`), u.push('Vekt');
  else if (e.k === 'mat') { if (e.mate === 'bryst') { b.push(e.min ? `${n1(e.min)} min` : 'Bryst'); u.push(e.mv && e.mh ? `Bryst, venstre ${n1(e.mv)} og høyre ${n1(e.mh)}` : e.mv ? 'Venstre bryst' : e.mh ? 'Høyre bryst' : 'Bryst'); } else { b.push(`${e.ml != null ? n1(e.ml) : '?'} ml`); u.push(nm('mate', e.mate) || 'Mat'); u.push(e.inn === 'mix' ? `${pct(e)} % morsmelk` : nm('inn', e.inn).toLowerCase()); } }
  else if (e.k === 'bleie') { const n = antall(e); b.push(n > 1 ? bleieNavn(e) : e.v && e.a ? 'Våt og bæsj' : e.v ? 'Våt' : e.a ? 'Bæsj' : 'Tørr'); u.push(n > 1 ? 'Bleier' : 'Bleie'); if (e.a && e.farge) u.push(nm('farge', e.farge).toLowerCase()); }
  else if (e.k === 'pump') b.push(`${n1(e.ml)} ml`), u.push('Pumpet');
  else if (e.k === 'dr') b.push(e.hva === 'jern' ? 'Jern' : 'D-vitamin'), u.push('Dråper gitt');
  else if (e.k === 'temp') b.push(`${no(e.c, 1)} °C`), u.push('Temperatur');
  else if (e.k === 'prove') { const p = proveOrd(e); b.push(p.tall); u.push(p.navn, p.maate); }
  else if (e.k === 'sovn' || e.k === 'hud') { const f = ms(e.slutt); b.push(isFinite(f) ? dur(f - ms(e.t)) : e.k === 'hud' ? 'Pågår' : 'Sover'); u.push(e.k === 'hud' ? 'Hud mot hud' : 'Søvn'); if (isFinite(f)) u.push(`til ${hm(f)}`); if (STEDI[e.sted]) u.push(STEDI[e.sted]); }
  else b.push('Notat');
  if (e.txt) u.push(e.txt); if (e.venter) u.unshift('Ikke lagret ennå');
  return { b: b[0], u: u.filter(Boolean).join(' · ') };
}
const alle = () => [...L.map(e => ({ ...e, key: 'log/' + e.id })), ...W.map(e => ({ ...e, key: 'vekt/' + e.id }))].sort((a, b) => a.t < b.t ? 1 : -1);
const tempRad = c => c >= 37.95 ? '38,0 °C eller mer hos et så lite barn skal ses av lege. Ring legevakten på 116 117 nå.' : c < 36 ? 'Under 36,0 °C er for kaldt. Legg babyen hud mot hud med lue og teppe, og ring 116 117 nå.' : c < 36.5 ? 'Litt lavt. Legg babyen hud mot hud med lue og teppe, og mål igjen om en halvtime. Ring 116 117 hvis den fortsatt er under 36,5.' : c > 37.5 ? 'Litt høyt. Ta av et lag og mål igjen om en halvtime. Ring ved 38,0 °C eller mer, eller hvis babyen virker syk.' : '';
const vektRad = g => I.fvekt && g < I.fvekt * .9 ? 'Dette er mer enn 10 % under fødselsvekten. Vei på nytt, og ring barsel eller helsestasjonen i dag.' : '';
const maalt = e => e.k === 'temp' && e.c != null && e.c !== '' && isFinite(+e.c) && isFinite(ms(e.t));
function tempOppf(now = Date.now()) {
  const l = L.filter(e => maalt(e) && ms(e.t) <= now + M), e = l[0]; if (!e) return null; const c = +e.c, raad = tempRad(c), t = ms(e.t); if (!raad) return null;
  const lav = c < 36.5; let forst = t; if (lav) for (const x of l.slice(1)) { const d = ms(x.t); if (!(+x.c < 36.5) || forst - d > 12 * H) break; forst = d; }
  return { e, c, t, raad, alvor: c >= 37.95 || c < 36, lav, fortsatt: lav && t - forst >= 25 * M, igjen: Math.max(0, t + 30 * M - now), gammel: now - t > 12 * H };
}
const MAX = 12 * H;
function varer(k, ord) {
  const SL = () => { const o = []; for (const e of L) { if (e.k !== k) continue; const s = ms(e.t); if (!isFinite(s)) continue; const has = e.slutt != null && e.slutt !== '', f = has ? ms(e.slutt) : null; o.push({ e, id: e.id, s, f, on: !has, bad: has && !(f > s) }); } return o.sort((a, b) => b.s - a.s || a.on - b.on); };
  const slutt = (l, i, now) => { const x = l[i]; if (x.bad) return null; if (!x.on) return x.f; let f = now; for (let j = i - 1; j >= 0; j--) { f = Math.min(f, l[j].s); break; } return f - x.s > MAX ? null : f; };
  const aktiv = (now = Date.now()) => { const l = SL().filter(x => x.s <= now + M), a = l[0]; return a?.on && !l.some(x => x.s === a.s && !x.on && !x.bad) ? a : null; };
  const sist = (now = Date.now()) => { let b = null; for (const x of SL()) if (!x.on && !x.bad && x.f <= now + M && (b == null || x.f > b)) b = x.f; return b; };
  const total = (from, to) => { from = +from; to = +to; if (!(to > from)) return 0; const now = Date.now(), l = SL(), iv = []; for (let i = 0; i < l.length; i++) { const f = slutt(l, i, now); if (f == null) continue; const a = Math.max(l[i].s, from), b = Math.min(f, to); if (b > a) iv.push([a, b]); } iv.sort((p, q) => p[0] - q[0]); let t = 0, ca = 0, cb = 0, go = false; for (const [a, b] of iv) { if (!go || a > cb) { if (go) t += cb - ca; ca = a; cb = b; go = true; } else if (b > cb) cb = b; } return go ? t + cb - ca : 0; };
  const biter = (from, to) => { const now = Date.now(), l = SL(), o = []; for (let i = 0; i < l.length; i++) { const f = slutt(l, i, now); if (f == null) continue; const a = Math.max(l[i].s, from), b = Math.min(f, to); if (b > a) o.push({ a, b, id: l[i].id, on: l[i].on }); } return o; };
  let opptatt = false; const en = (f, nei) => async (...a) => { if (opptatt) return nei; opptatt = true; try { return await f(...a); } finally { opptatt = false; } };
  const start = en(async function (t = Date.now(), felt = {}) {
    if (!klar()) return null; const now = Date.now(), nr = iBruk; t = ms(loc(t));
    if (t > now + M) { say('Tidspunktet er frem i tid. Sjekk klokken.'); return null; }
    if (now - t > MAX) { say('Det er over 12 timer siden. Velg en senere tid.'); return null; }
    const a = aktiv(now);
    if (a) {
      if (t <= a.s) { say(`${ord.alt}, fra ${nar(a.s)}.`); return null; }
      if (t - a.s > MAX) { say(ord.lenge + ' Rett den først.'); fire('rett', k, a); return null; }
      if (!await BL.ui?.ask?.(ord.alt, `${ord.okten} fra ${nar(a.s)} står som pågående. Skal den avsluttes kl. ${hm(t)}, så en ny starter da?`, 'Avslutt og start ny')) return null;
      const op = 'log/' + a.id, old = strip(a.e), np = 'log/' + nid();
      if (!await put(op, { ...old, slutt: loc(t) })) return null;
      const ny = merket({ k, t: loc(t), ...felt, ...(hvem ? { av: hvem } : {}) }, nr), u = await put(np, ny); if (!u) { await put(op, old, { taus: true }); return null; }
      say(navngi(sagt(u, `${ord.start} kl. ${hm(t)}. Den forrige er avsluttet.`), ny), angre(async () => await put(np, null, { taus: true }) && put(op, old, { taus: true }), 'Ikke angret. Sjekk tidene i loggen.')); return np;
    }
    const le = sist(now); if (le != null && t < le) { say(`Den forrige sluttet kl. ${hm(le)}. Velg en senere tid, eller endre den forrige.`); return null; }
    return som(nr, () => add({ k, t: loc(t), ...felt }, `${ord.start} kl. ${hm(t)}.`));
  }, null);
  const stopp = en(async function (t = Date.now(), info) {
    if (!klar()) return { err: 'live' }; const now = Date.now(), a = aktiv(now); if (!a) { say(ord.ingen); return { err: 'none' }; }
    t = ms(loc(t));
    if (t > now + M) { say('Tidspunktet er frem i tid. Sjekk klokken.'); return { err: 'future' }; }
    if (t < a.s) { say(`Slutt kan ikke være før start (kl. ${hm(a.s)}).`); return { err: 'before' }; }
    if (t === a.s) { say('Det er under ett minutt siden start. Var det feil, trykk «Angre».', angre(() => put('log/' + a.id, null, { taus: true }))); return { err: 'zero' }; }
    if (t - a.s > MAX) { say('Over 12 timer er for lenge. Sjekk tidene.'); fire('rett', k, a); return { err: 'long', a }; }
    const p = 'log/' + a.id, old = strip(a.e), o = { ...old, slutt: loc(t) };
    if (info) for (const f in info) if (info[f]) o[f] = info[f]; else delete o[f];
    const par = SL().filter(x => x.on && x.id !== a.id && Math.abs(x.s - a.s) <= 5 * M).map(x => ['log/' + x.id, strip(x.e)]), u = await put(p, o); if (!u) return { err: 'put' };
    for (const [q, r] of par) await put(q, { ...r, slutt: loc(t) }, { taus: true });
    say(navngi(sagt(u, `${ord.slutt} kl. ${hm(t)} etter ${dur(t - a.s)}.`), old), angre(async () => { for (const [q, r] of par) await put(q, r, { taus: true }); return put(p, old, { taus: true }); }, 'Ikke angret. Slutten står fortsatt i loggen.')); return { p, id: a.id, s: a.s, f: t };
  }, { err: 'opptatt' });
  const felt = async (id, delta) => { if (!klar()) return false; const e = ALT.L.find(x => x.id === id); if (!e) return false; const o = { ...strip(e), ...delta }; for (const f in delta) if (delta[f] == null || delta[f] === false) delete o[f]; return !!await put('log/' + id, o); };
  return { k, MAX, okter: SL, slutt, aktiv, sist, total, biter, start, stopp, felt };
}
const sovn = varer('sovn', { start: 'Sovnet', slutt: 'Våknet', alt: 'Babyen sover allerede', okten: 'Søvnen', ingen: 'Ingen søvn pågår nå.', lenge: 'Søvnen som står som pågående, har vart over 12 timer.' });
const hud = varer('hud', { start: 'Hud mot hud startet', slutt: 'Hud mot hud avsluttet', alt: 'Hud mot hud pågår allerede', okten: 'Økten', ingen: 'Ingen økt pågår nå.', lenge: 'Økten som står som pågående, har vart over 12 timer.' });
const DR = [{ k: 'dvit', navn: 'D-vitamin', middel: 'Dråper med 2 mikrogram per dråpe', dag: 7, ved: '1 ukes alder', til: 'Hele det første året.', bilde: 'dropper' }];
const dose = (k, t) => ({ mm: 5, mme: 3 })[t];
const gitt = k => L.find(e => e.k === 'dr' && e.hva === k && String(e.t).slice(0, 10) === loc(new Date()).slice(0, 10)) || null;
const drStart = d => { if (!I.fodt) return null; const x = D(I.fodt); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + d.dag); return +x; };
const drMnd = k => k === 'dvit' ? 12 : I.fvekt >= 2000 && I.fvekt <= 2500 ? 6 : I.fvekt && I.fvekt < 2000 ? 12 : 0;
const lagrer = {};
async function giDraper(k) {
  const n = iBruk, nk = k + n; if (lagrer[nk]) return null; const d = DR.find(x => x.k === k), alt = () => som(n, () => { const g = gitt(k); if (g) say(navngi(`Allerede gitt i dag kl. ${String(g.t).slice(11, 16)}.`, g)); return !!g; });
  if (alt() || !klar()) return null; lagrer[nk] = true;
  try {
    const s = drStart(d);
    if ((s == null || Date.now() < s) && (!await BL.ui?.ask?.(s == null ? 'Fødselsdatoen mangler' : `${d.navn} starter ${dato(s)}`, s == null ? `Helsedirektoratet anbefaler start ved ${d.ved}. Legg inn fødselsdatoen under «${omArket()}». Skal ${d.navn} føres som gitt nå likevel?` : `Helsedirektoratet anbefaler start ved ${d.ved}. Skal ${d.navn} føres som gitt i dag likevel?`, 'Før likevel') || alt())) return null;
    return await som(n, () => add({ k: 'dr', hva: k, t: loc(new Date()) }, d.navn + ' er ført som gitt.'));
  } finally { delete lagrer[nk]; }
}
function oppsummering() {
  const now = new Date(), o = [`${I.navn || 'Babyen vår'}: oppsummering ${now.toLocaleDateString('nb-NO')} kl. ${hm(now)}`], sv = svang(), b = [alderTekst(), sv?.sikker ? `født i uke ${ukeDag(sv.dager)}` : I.tidlig ? `født ${I.tidlig} uker for tidlig` : '', I.fvekt ? `${no(I.fvekt)} g ved fødsel` : ''].filter(Boolean);
  if (b.length) o.push(b.join(' · ')); o.push('', 'Per døgn:');
  for (let i = 0; i < 7; i++) { const a = dag0(-i), z = dag0(1 - i), r = sum(a - 1, z - 1), s = sovn.total(a, Math.min(z, Date.now())), hh = hud.total(a, Math.min(z, Date.now())); if (r.m + r.v + r.a + r.p || s) o.push(`${dato(a, { day: 'numeric', month: 'short' })}: måltider ${r.m} (${no(r.ml)} ml${r.mm && r.me ? `, ${pct(r)} % morsmelk` : ''}${r.br ? `, ${r.br} ved bryst` : ''}), våte bleier ${r.v}, avføring ${r.a}${r.p ? `, pumpet ${no(r.p)} ml` : ''}${s ? `, søvn ${dur(s)}` : ''}${hh ? `, hud mot hud ${dur(hh)}` : ''}`); }
  if (W.length) { o.push('', 'Vekt:'); for (const e of wts().slice(-8)) o.push(`${dato(e.d, { day: 'numeric', month: 'short' })}: ${no(e.g)} g${e.birth ? ' (fødsel)' : ''}`); }
  const Te = L.filter(e => e.k === 'temp').slice(0, 6); if (Te.length) { o.push('', 'Temperatur:'); for (const e of Te) o.push(`${String(e.t).replace('T', ' ')}: ${no(e.c, 1)} °C`); }
  const Pr = proveliste().slice(-8); if (Pr.length) { o.push('', 'Prøver:'); for (const e of Pr) o.push(`${String(e.t).replace('T', ' ')}: ${line({ ...e, txt: '', venter: false })}`); }
  const q = Q.filter(e => !e.ok); if (q.length) { o.push('', 'Spørsmål:'); for (const e of q) o.push('– ' + e.txt + (e.svar ? ' Svar: ' + e.svar : '')); }
  return o.join('\n');
}
const HOT = {}, hot = (navn, get, set) => { HOT[navn] = { get, set }; if (hotData && hotData[navn] !== undefined) { const d = hotData[navn]; delete hotData[navn]; try { set(d); } catch (x) { console.error(x); } } };
let hotData = null;
const BL = { PROVER, MAATE, proveOrd, prover: proveliste, proveserier, VERSJON, antall, bleieNavn, medPlan, planDogn, avPlan, planOrd, planSum, tempOppf, vaate, klar, sagt, angre, lik, eldre, H, M, DAY, on, fire, esc, loc, D, ms, hm, num, n1, no, dur, siden, sod, dag0, dato, dagnavn, nar, nid, strip, OPT, TYPE, nm, bilde, farge, put, add, endre, slett, innstill, hentAlt, SAMLINGER, finn, say, step, perDogn, slots, next, planDag, maltider, nettopp, naer, alder, alderTekst, korrigert, svang, tilTermin, ukeDag, pct, mmAv, sum, iDag, dogn, wts, kilo, need, want, line, kort, alle, tempRad, vektRad, sovn, hud, DR, dose, gitt, drStart, drMnd, giDraper, oppsummering, hot, setHvem, EGNE, som, velgBarn, barna, barnAv, medBarn, merket, navngi, omArket, barnNavn: navnet, barnBok: bok,
  get L() { return L; }, get W() { return W; }, get A() { return A; }, get Q() { return Q; }, get T() { return T; }, get P() { return P; }, get I() { return I; }, get barn() { return iBruk; }, get tvil() { return tvil(); }, get raa() { return Ir; }, get alt() { return ALT; }, get live() { return live; }, get db() { return db; }, get status() { return status; }, get mangler() { return live ? '' : basis || HENTER; }, get fraDag() { return fraDag; }, get hvem() { return hvem; }, get eier() { return eier; }, get kanLagre() { return kan; }, get venter() { return KO.size; } };
for (const k of Object.keys(BL)) { const d = Object.getOwnPropertyDescriptor(BL, k); if ('value' in d) d.writable = false; d.configurable = false; Object.defineProperty(BL, k, d); }
window.BL = BL;
let dagen = loc(new Date()).slice(0, 10);
const tikk = () => { const d = loc(new Date()).slice(0, 10); if (d !== dagen) { dagen = d; fire('render'); } fire('tick'); koProv(); };
setInterval(tikk, 20000);
globalThis.document?.addEventListener('visibilitychange', () => { if (!document.hidden) { FORMAT.clear(); tikk(); if (kan === false) tilgang(); } });
globalThis.addEventListener?.('online', () => { nett = true; meld(); koProv(); }); globalThis.addEventListener?.('offline', () => { nett = false; meld(); });
globalThis.addEventListener?.('claude:export', e => e.detail?.setRows?.('#tidslinje', alle().map(x => ({ Tid: String(x.t).replace('T', ' '), Hva: line(x), Hvem: x.av || '' }))));
const V = []; let Wr = [], Ar = [], Qr = [], Pr = [], fraDag = 0, bunn = '';
function flett() {
  const l = new Map(), p0 = new Map(Pr.map(r => [r.id, r])), w = new Map(Wr.map(r => [r.id, r])), av = new Map(Ar.map(r => [r.id, r])), q = new Map(Qr.map(r => [r.id, r])), nyest = (a, b) => a.t < b.t ? 1 : a.t > b.t ? -1 : 0; for (const v of V) for (const r of v.rader) l.set(r.id, r);
  for (const [p, x] of KO) { const [c, id] = p.split('/'), m = c === 'vekt' ? w : c === 'avtaler' ? av : c === 'sporsmal' ? q : l; if (x.d) m.set(id, { ...x.d, id, venter: true }); else m.delete(id); if (m === l) p0.delete(id); }
  ALT.E = [...p0.values()].filter(e => !l.has(e.id));
  ALT.L = [...l.values()].filter(e => e.t).sort(nyest); ALT.W = [...w.values()].filter(e => e.t && e.g).sort(nyest); ALT.A = [...av.values()].filter(e => e.t).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.id < b.id ? -1 : 1);
  ALT.Q = [...q.values()].filter(e => String(e.txt ?? '').trim()).sort((a, b) => { const x = String(a.t || '~'), y = String(b.t || '~'); return x < y ? -1 : x > y ? 1 : 0; }); fordel();
}
const lytt = (q, f, feil, n = 0) => q.onSnapshot(f, e => { if (e?.code === 'unavailable' && n < 30) setTimeout(() => lytt(q, f, feil, n + 1), Math.min(60000, 3000 * 2 ** n)); else feil(e); });
const rows = s => s.docs.map(d => ({ ...d.data(), id: d.id }));
function vindu(fra, til, gammelt, ok, feil) {
  const v = { rader: [], fra, til, her: false }; V.push(v); let q = db.collection('log').where('t', '>=', fra); if (til) q = q.where('t', '<', til);
  lytt(q.orderBy('t', 'desc').limit(4000), s => { v.rader = rows(s); if (gammelt || !s.metadata?.fromCache) v.her = true; flett(); regn(); ok(s, v); fire('render'); }, feil);
}
function regn() { let t = '', v; while ((v = V.find(v => v.her && v.til === t && v.fra !== t))) t = v.fra; fraDag = t ? ms(t) : 0; }
let venter = null;
function eldre() {
  if (!db || !live) return Promise.resolve(0); let p = venter;
  if (!p) {
    const n = ALT.L.length, b = bunn, midt = loc(dag0(-15, ms(b))), her = new Set(); let ferdig = false; bunn = loc(dag0(-30, ms(b)));
    p = new Promise(f => {
      const slutt = x => { if (!ferdig) { ferdig = true; venter = null; f(x); } };
      for (const [fra, til] of [[midt, b], [bunn, midt]]) vindu(fra, til, false, (s, v) => { if (ferdig || !v.her) return; her.add(fra); if (her.size === 2) slutt(ALT.L.length - n); }, () => { if (!ferdig) bunn = b; slutt(0); });
    });
    venter = ferdig ? null : p;
  }
  return Promise.race([p, new Promise(f => setTimeout(() => f(0), 10000))]);
}
async function start(d) {
  if (d) { hotData = { ...d }; for (const n in HOT) if (hotData[n] !== undefined) { const v = hotData[n]; delete hotData[n]; try { HOT[n].set(v); } catch (x) { console.error(x); } } }
  for (const [p, x] of koLes()) KO.set(p, x);
  const fikk = new Set(), gamle = new Set(), alt = ['l', 'l2', 'w', 'a', 'q', 'i'], paa = () => { if (!live) { live = true; koProv(); } };
  const tm = setTimeout(() => { if (!live && gamle.has('l') && (gamle.has('i') || harI) && L.length) { gammel = true; paa(); setStatus(''); fire('render'); } else if (live) { gammel = true; setStatus(''); } else { setStatus('Får ikke kontakt med loggen ennå.'); fire('render'); } }, 10000);
  try { db = window.BabyloggLocalDB || null; } catch {}
  if (!db) { clearTimeout(tm); setStatus(UTEN); fire('render'); return; }
  eier = true; kan = true;
  const er = () => { clearTimeout(tm); setStatus('Mistet kontakten med loggen. Åpne siden på nytt.'); }; let gT;
  const ok = (s, k) => {
    if (s.metadata?.fromCache) { gamle.add(k); if (fikk.has(k)) { clearTimeout(gT); gT = setTimeout(() => { if (gamle.size) { gammel = true; meld(); } }, 5000); } return; }
    gamle.delete(k); fikk.add(k); if (k === 'i') harI = true; if (fikk.has('i') && fikk.has('l')) paa();
    if (alt.every(n => fikk.has(n))) { clearTimeout(tm); if (basis === HENTER || basis.startsWith('Får ikke')) basis = ''; if (!gamle.size) { clearTimeout(gT); gammel = false; } meld(); }
  };
  const d16 = loc(dag0(-16)); bunn = loc(dag0(-33)); vindu(d16, '', true, s => ok(s, 'l'), er); vindu(bunn, d16, true, s => ok(s, 'l2'), er);
  lytt(db.collection('vekt').orderBy('t', 'desc').limit(800), s => { Wr = rows(s); flett(); ok(s, 'w'); fire('render'); }, er);
  lytt(db.collection('avtaler').orderBy('t', 'desc').limit(1000), s => { Ar = rows(s); flett(); ok(s, 'a'); fire('render'); }, er);
  lytt(db.collection('sporsmal').orderBy('t').limit(1000), s => { Qr = rows(s); flett(); ok(s, 'q'); fire('render'); }, er);
  lytt(db.collection('tips').orderBy('t', 'desc').limit(300), s => { T = rows(s).filter(t => t.txt); fire('render'); }, () => {});
  lytt(db.collection('log').where('k', '==', 'prove').orderBy('t', 'desc').limit(800), s => { Pr = rows(s); flett(); fire('render'); }, () => {});
  lytt(db.collection('papirer').limit(50), s => { P = rows(s); fire('render'); }, () => {});
  lytt(db.doc('innstillinger/barn'), s => { Ir = { ...(s.data() || {}) }; fordel(); ok(s, 'i'); fire('render'); }, er);
}
const h = null;
const go = () => start(null);
globalThis.document && document.readyState === 'loading' ? addEventListener('DOMContentLoaded', go) : setTimeout(go, 0);
})();
