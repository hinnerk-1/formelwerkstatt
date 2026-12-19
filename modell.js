"use strict";
/* Modell: Formel lesen (Zeichen für Zeichen), prüfen (Arme, Ladungen), Gerüst finden */
{
const E = FW.E;
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const HOCH = "⁰¹²³⁴⁵⁶⁷⁸⁹";
FW.hoch = q => (Math.abs(q) > 1 ? String(Math.abs(q)).split("").map(d => HOCH[d]).join("") : "") + (q > 0 ? "⁺" : "⁻");

/* ---------- Lesen ---------- */
const NORM = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "-", "−": "-", "–": "-" };
FW.lesen = text => {
  const original = [...text];
  const s = original.map(c => NORM[c] || c).join("");
  const Z = [...s].map((c, i) => ({ c, original: original[i], k: "neutral" }));   // je Zeichen: Art und Token
  const r = { text: s, eingabe: text, Z, koeff: 1, toks: [], ladung: 0, fehler: [], warn: [] };
  let i = 0;
  const istZ = c => c >= "0" && c <= "9", gross = c => c >= "A" && c <= "Z", klein = c => c >= "a" && c <= "z";
  // Ladung am Ende
  let ende = s.length;
  const m = s.match(/^(.*?)(\s*\^\s*|\s+)?(\d?)([+-]+)\s*$/);
  const mv = m ? null : s.match(/^(.*?)(\s*\^\s*|\s+)?([+-])(\d)\s*$/);   // Vorzeichen vor der Zahl: Mg+2, SO4-2
  if (mv && mv[1].trim()) {
    const body = mv[1], zeichen = mv[3], dig = mv[4];
    r.ladung = (zeichen === "+" ? 1 : -1) * (+dig || 1);
    ende = body.length;
    for (let j = ende; j < s.length; j++) if (s[j].trim()) Z[j].k = "lad";
    const vz = s.indexOf(zeichen + dig, ende);
    r.warn.push({ pos: vz, t: `Üblich ist die Schreibweise ${body.trim()}${/\d$/.test(body.trim()) ? " " : ""}${+dig > 1 ? dig : ""}${zeichen === "+" ? "+" : "-"}: erst die Zahl, dann das Vorzeichen. Hier gelesen als ${+dig > 1 ? dig + " " : ""}${zeichen === "+" ? "positive" : "negative"} Ladung${+dig > 1 ? "en" : ""}.` });
  } else if (m && m[1].trim()) {
    const body = m[1], sep = m[2] || "", dig = m[3], zeichen = m[4];
    let betrag = zeichen.length, nimmZiffer = false;
    if (dig) {
      const ziffer = text[body.length + sep.length];
      // Eine ausdrücklich tiefgestellte Zahl bleibt Index, auch vor einem Ladungszeichen.
      if ("₀₁₂₃₄₅₆₇₈₉".includes(ziffer)) nimmZiffer = false;
      else if (HOCH.includes(ziffer) || sep) nimmZiffer = true;
      else if (/^[A-Z][a-z]?$/.test(body.trim())) nimmZiffer = true;       // Mg2+, Fe3+
      else if (/\d$/.test(body)) nimmZiffer = true;                     // SO42-, CO32-
    }
    if (nimmZiffer && zeichen.length > 1) r.fehler.push({ pos: body.length + (sep ? sep.length : 0), t: `Zahl und mehrere Vorzeichen zugleich sind doppelt gemeint. Schreibe entweder die Zahl (${body.trim()}${dig}${zeichen[0]}) oder die Vorzeichen (${body.trim()}${zeichen}).` });
    if (nimmZiffer) betrag = +dig * zeichen.length || zeichen.length;
    r.ladung = (zeichen[0] === "+" ? 1 : -1) * betrag;
    ende = body.length + (nimmZiffer ? 0 : dig.length);
    for (let j = ende; j < s.length; j++) if (s[j].trim()) Z[j].k = "lad";
  }
  // Koeffizient
  while (i < ende && s[i] === " ") i++;
  let kStart = i; while (i < ende && istZ(s[i])) i++;
  if (i > kStart) { r.koeff = +s.slice(kStart, i); for (let j = kStart; j < i; j++) Z[j].k = "koeff"; if (r.koeff === 0) r.fehler.push({ pos: kStart, t: "Eine 0 davor hieße: kein einziges Teilchen." }); }
  let gruppe = null, kleinGewarnt = false;
  const index = (tok) => {
    let a = i; while (i < ende && istZ(s[i])) i++;
    let d = s.slice(a, i);
    if (!d) return;
    if (d[0] === "0") {   // H0 → Null statt O
      Z[a].k = "warn"; Z[a].t = "Null statt Buchstabe O?";
      r.warn.push({ pos: a, t: "Die 0 (Null) ist kein O – gemeint ist wohl Sauerstoff." });
      i = a + 1; neuesToken("O", a, a + 1, true); index(r.toks[r.toks.length - 1]); return;
    }
    if (d.length >= 2 && d.endsWith("0") && +d > 12) {   // H30 → H3 + O
      const z = a + d.length - 1; i = z; d = d.slice(0, -1);
      setzeIndex(tok, d, a);
      Z[z].k = "warn"; Z[z].t = "Null statt Buchstabe O?";
      r.warn.push({ pos: z, t: "Die 0 (Null) ist kein O – gemeint ist wohl Sauerstoff." });
      i = z + 1; neuesToken("O", z, z + 1, true); index(r.toks[r.toks.length - 1]); return;
    }
    setzeIndex(tok, d, a);
  };
  const setzeIndex = (tok, d, a) => { tok.n = +d; tok.idx = [a, a + d.length]; for (let j = a; j < a + d.length; j++) { Z[j].k = "idx"; Z[j].tok = tok.id; } if (+d === 1) r.warn.push({ pos: a, t: "Die Eins als Index schreibt man nicht – sie ist selbstverständlich." }); if (+d === 0) r.fehler.push({ pos: a, t: "Index 0 hieße: kein einziges Atom." }); };
  function neuesToken(sym, a, b, ausNull) {
    const tok = { id: r.toks.length, sym, n: 1, pos: [a, b], idx: null, gruppe };
    r.toks.push(tok); if (gruppe) gruppe.toks.push(tok);
    for (let j = a; j < b; j++) { if (!ausNull) Z[j].k = "el"; Z[j].tok = tok.id; }
    if (!E[sym]) r.fehler.push({ pos: a, t: FW.alleSymbole.has(sym) ? `${sym} ist ein Element, kommt im Modell aber nicht vor.` : `${sym} ist kein Elementsymbol.` });
    return tok;
  }
  r.gruppen = [];
  while (i < ende) {
    const c = s[i];
    if (c === " ") { i++; continue; }
    if (c === "(") { gruppe = { toks: [], n: 1, pos: [i, i + 1] }; r.gruppen.push(gruppe); Z[i].k = "klammer"; i++; continue; }
    if (c === ")") {
      if (!gruppe) { Z[i].k = "fehler"; r.fehler.push({ pos: i, t: "Zu dieser Klammer fehlt die öffnende." }); i++; continue; }
      Z[i].k = "klammer"; const g = gruppe; gruppe = null; i++;
      let a = i; while (i < ende && istZ(s[i])) i++;
      if (i > a) {
        g.n = +s.slice(a, i);
        for (let j = a; j < i; j++) Z[j].k = "idx";
        if (!g.n) r.fehler.push({ pos: a, t: "Eine tiefgestellte 0 zählt keine Gruppe. Verwende für die Gruppe einen positiven Index." });
        else if (g.n === 1) r.warn.push({ pos: a, t: "Die Eins als Gruppenindex wird weggelassen." });
      }
      continue;
    }
    if (gross(c) || klein(c)) {
      const a = i, C1 = c.toUpperCase(), n = s[i + 1];
      if (klein(c) && !kleinGewarnt) { kleinGewarnt = true; r.warn.push({ pos: i, t: "Elementsymbole beginnen mit einem Großbuchstaben." }); }
      let sym = C1, b = i + 1;
      if (n && klein(n)) {
        const zwei = C1 + n;
        if (gross(c) ? FW.alleSymbole.has(zwei) : !!E[zwei]) { sym = zwei; b = i + 2; }
        else if (gross(c)) { sym = zwei; b = i + 2; }   // „Xy“: zwei Buchstaben, kein Symbol → Fehler unten
      }
      if (sym.length === 2 && !FW.alleSymbole.has(sym) && E[C1]) { sym = C1; b = i + 1; }
      i = b;
      const tok = neuesToken(sym, a, b);
      if (klein(c)) for (let j = a; j < b; j++) { Z[j].warn = true; }
      if (gross(c) && sym.length === 2 && !E[sym] && E[sym[0]] && E[sym[1].toUpperCase()]) r.warn.push({ pos: a, t: `${sym} ist das Symbol für ${sym === "Co" ? "Cobalt" : "ein anderes Element"}. Meintest du ${sym[0]}${sym[1].toUpperCase()}? Dann den zweiten Buchstaben groß schreiben.` });
      index(tok);
      continue;
    }
    Z[i].k = "fehler"; r.fehler.push({ pos: i, t: `„${c}“ gehört nicht in eine Formel.` }); i++;
  }
  if (gruppe) r.fehler.push({ pos: gruppe.pos[0], t: "Die Klammer wird nicht geschlossen." });
  for (const f of r.fehler) if (Z[f.pos] && Z[f.pos].k !== "warn") Z[f.pos].k = "fehler";
  // Anzahl je Element (ohne Koeffizient)
  r.anz = {};
  for (const t of r.toks) { const f = t.gruppe ? t.gruppe.n : 1; r.anz[t.sym] = (r.anz[t.sym] || 0) + t.n * f; }
  return r;
};

/* Hill-Schreibweise als Schlüssel: C, H, dann alphabetisch (ohne C alles alphabetisch) */
FW.hill = (anz, q = 0) => {
  const ks = Object.keys(anz), hatC = !!anz.C;
  const reihe = hatC ? ["C", ...(anz.H ? ["H"] : []), ...ks.filter(k => k !== "C" && k !== "H").sort()] : ks.sort();
  return reihe.map(k => k + (anz[k] > 1 ? anz[k] : "")).join("") + (q ? (Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "-") : "");
};
/* Übliche Reihenfolge: Metall zuerst; sonst nach Elektronegativität aufsteigend (B, Si, C, Sb, As, P, N, H, Te, Se, S, I, Br, Cl, O, F) */
const EN = ["B", "Si", "C", "Sb", "As", "P", "N", "H", "Te", "Se", "S", "I", "Br", "Cl", "O", "F"];
const nachEN = (a, b) => ((EN.indexOf(a) + 1 || 99) - (EN.indexOf(b) + 1 || 99)) || (a < b ? -1 : 1);
const formelText = (anz, q) => {
  const ks = Object.keys(anz), met = ks.filter(k => E[k] && E[k].art === "m"), rest = ks.filter(k => !met.includes(k));
  const ohneHO = rest.filter(k => k !== "H" && k !== "O").sort(nachEN);
  let reihe;
  const bekanntesIon = FW.IONEN.find(ion => q === ion.q && gleich(ion.z, anz));
  if (bekanntesIon) return bekanntesIon.f + (Math.abs(q) > 1 ? "^" + Math.abs(q) : "") + (q > 0 ? "+" : "-");
  if (met.length) reihe = [...met, ...rest.filter(k => k !== "H").sort(nachEN), ...rest.filter(k => k === "H")];          // NaOH, Na2SO4
  else if (anz.C) reihe = anz.C === 1 && anz.H === 2 && anz.O === 3 && ks.length === 3 ? ["H", "C", "O"] : ["C", ...rest.filter(k => k === "H"), ...rest.filter(k => k !== "C" && k !== "H").sort(nachEN)];   // CH4, C2H6O, H2CO3
  else if (anz.H && anz.O && ohneHO.length) reihe = ["H", ...ohneHO, "O"];                                                 // Säuren: HNO3, H2SO4, H3PO4
  else if (anz.H === 1 && anz.O === 1 && ks.length === 2 && q < 0) reihe = ["O", "H"];                                      // OH-
  else reihe = [...ks].sort(nachEN);
  return reihe.map(k => k + (anz[k] > 1 ? anz[k] : "")).join("") + (q ? (Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "−") : "");
};
FW.formelText = formelText;

/* ---------- Gerüst finden (Moleküle) ---------- */
function versuch(atome, ordnung, wahlT) {
  const n = atome.length, frei = atome.map(a => a.v), bind = [], nb = Array.from({ length: n }, () => []);
  const bb = ordnung.filter(i => atome[i].v >= 2), te = ordnung.filter(i => atome[i].v === 1);
  const verbinde = (a, b) => { const x = bind.find(q => (q.a === a && q.b === b) || (q.a === b && q.b === a)); if (x) x.o++; else { bind.push({ a, b, o: 1 }); nb[a].push(b); nb[b].push(a); } frei[a]--; frei[b]--; };
  for (let k = 1; k < bb.length; k++) if (frei[bb[k - 1]] > 0 && frei[bb[k]] > 0) verbinde(bb[k - 1], bb[k]);
  const lose = [];
  const zahl = new Array(n).fill(0);
  for (const t of te) {
    let best = -1;
    for (const b of bb) if (frei[b] > 0 && (best < 0 || frei[b] > frei[best] || (frei[b] === frei[best] && (wahlT ? wahlT() < .5 : zahl[b] < zahl[best])))) best = b;
    if (best >= 0) { verbinde(t, best); zahl[best]++; } else lose.push(t);
  }
  // nur Endatome: paarweise verbinden (H2, HCl)
  for (let k = 0; k + 1 < lose.length; k += 2) verbinde(lose[k], lose[k + 1]);
  const erhoehe = () => { let geaendert = false; for (const q of bind) if (atome[q.a].v >= 2 && atome[q.b].v >= 2) while (q.o < 3 && frei[q.a] > 0 && frei[q.b] > 0) { q.o++; frei[q.a]--; frei[q.b]--; geaendert = true; } return geaendert; };
  erhoehe();
  let ring = false;
  if (bb.length >= 3 && frei[bb[0]] > 0 && frei[bb[bb.length - 1]] > 0) { verbinde(bb[0], bb[bb.length - 1]); ring = true; erhoehe(); }
  const wurzel = atome.map((_, k) => k), w = k => wurzel[k] === k ? k : (wurzel[k] = w(wurzel[k]));
  for (const q of bind) wurzel[w(q.a)] = w(q.b);
  const teile = new Set(atome.map((_, k) => w(k))).size;
  const summeFrei = frei.reduce((a, b) => a + b, 0);
  return { bind, frei, ring, bb, nb, summeFrei, teile, wert: summeFrei + 100 * (teile - 1) };
}
/* Bekannte Stoffe: Gerüst aus FW.GERUESTE (schwere Atome nach Reihenfolge, z. B. „C1-C2 C2=O1“); H füllt die übrigen Arme */
function ausVorlage(atome, spec) {
  const n = atome.length, frei = atome.map(a => a.v), bind = [], nb = Array.from({ length: n }, () => []), nr = {};
  atome.forEach((a, k) => { (nr[a.sym] = nr[a.sym] || []).push(k); });
  const atom = t => { const m = t.match(/^([A-Z][a-z]?)(\d+)$/); return m && nr[m[1]] ? nr[m[1]][+m[2] - 1] : undefined; };
  const verbinde = (a, b, o) => { bind.push({ a, b, o }); nb[a].push(b); nb[b].push(a); frei[a] -= o; frei[b] -= o; };
  for (const t of spec.split(/\s+/)) {
    const m = t.match(/^(\w+)([-=#])(\w+)$/), a = m && atom(m[1]), b = m && atom(m[3]);
    if (a === undefined || b === undefined) return null;
    verbinde(a, b, "-=#".indexOf(m[2]) + 1);
  }
  const hs = (nr.H || []).filter(k => !nb[k].length);
  atome.forEach((x, k) => { if (x.sym !== "H") while (frei[k] > 0 && hs.length) verbinde(hs.shift(), k, 1); });
  if (hs.length || frei.some(f => f !== 0)) return null;
  return { bind, frei, ring: false, bb: atome.map((_, k) => k).filter(k => atome[k].v >= 2), nb, summeFrei: 0, teile: 1, wert: 0 };
}
/* O–O-Bindungen gibt es fast nur in Peroxiden: Gerüste ohne sie bevorzugen */
const ooZahl = (atome, g) => g.bind.filter(q => atome[q.a].sym === "O" && atome[q.b].sym === "O").length;
function geruest(atome, key) {
  if (key && FW.GERUESTE[key]) { const v = ausVorlage(atome, FW.GERUESTE[key]); if (v) return v; }
  const n = atome.length, idx = atome.map((_, i) => i);
  const nachV = [...idx].sort((a, b) => atome[b].v - atome[a].v);
  const mitte = []; nachV.forEach((x, k) => k % 2 ? mitte.unshift(x) : mitte.push(x));   // höchste Bindigkeit in die Mitte
  const guete = g => g.wert * 1000 + ooZahl(atome, g);
  let best = versuch(atome, mitte), bg = guete(best);
  if (bg === 0) return best;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 400 && bg > 0; k++) {
    const o = [...idx]; for (let j = o.length - 1; j > 0; j--) { const z = Math.floor(rnd() * (j + 1)); [o[j], o[z]] = [o[z], o[j]]; }
    const v = versuch(atome, o, rnd), vg = guete(v); if (vg < bg) { best = v; bg = vg; }
  }
  return best;
}

/* Prüfen eines Moleküls ohne Zeichnen (für Vorschläge) */
function molekuelGeht(anz, q) {
  if (q && !["H3O+", "H4N+", "HO-"].includes(FW.hill(anz, q))) return false;
  const atome = atomListe(Object.entries(anz).map(([sym, n]) => ({ sym, n })), q);
  if (!atome || atome.length > 30) return false;
  if (atome.length === 1) return atome[0].v === 0;
  const sum = atome.reduce((a, x) => a + x.v, 0);
  if (sum % 2) return false;
  return geruest(atome, FW.hill(anz, q)).wert === 0 && !FW.AUSNAHMEN[FW.hill(anz, q)];
}
/* Atome mit Bindigkeit; Ladung verändert die Armzahl eines O/N/S/P-Atoms */
function atomListe(teile, q) {
  const atome = [];
  for (const t of teile) for (let k = 0; k < t.n; k++) { const e = E[t.sym]; if (!e || e.art !== "nm") return null; atome.push({ sym: t.sym, v: e.arme, tok: t.id, q: 0 }); }
  let rest = q;
  const kandidaten = ["O", "N", "S", "P", "C"];
  while (rest > 0) { const a = kandidaten.map(s => atome.find(x => x.sym === s && !x.q)).find(Boolean); if (!a) return null; a.v++; a.q = 1; rest--; }
  while (rest < 0) { const a = ["O", "S", "N"].map(s => atome.find(x => x.sym === s && !x.q)).find(Boolean); if (!a) return null; a.v--; a.q = -1; rest++; }
  return atome;
}

/* ---------- Prüfen ---------- */
function pruefenKern(text) {
  const r = FW.lesen(text);
  const a = { r, typ: "leer", status: "leer", satz: "", gruende: [], vorschlag: [] };
  if (!r.text.trim()) return a;
  if (r.fehler.length) { a.typ = "fehler"; a.status = "rot"; a.satz = r.fehler[0].t; return a; }
  if (!r.toks.length) { a.typ = "fehler"; a.status = "rot"; a.satz = "Da steht noch kein Element."; return a; }
  const anz = r.anz, syms = Object.keys(anz), q = r.ladung, key = FW.hill(anz, q);
  a.key = key; a.stoff = FW.STOFFE[key];
  if (key === "C2H6O") {
    const halbstruktur = r.toks.map(t => t.sym + (t.n > 1 ? t.n : "")).join("");
    const struktur = ({
      C2H5OH: "ethanol",
      CH3CH2OH: "ethanol",
      CH3OCH3: "dimethylether",
    })[halbstruktur];
    if (!struktur) return Object.assign(a, {
      typ: "neutral", status: "grau",
      satz: "Zur Summenformel C2H6O passen verschiedene Strukturen. Wähle eine Halbstrukturformel für Ethanol oder Dimethylether.",
      vorschlag: ["CH3CH2OH", "CH3OCH3"],
    });
    a.stoff = FW.STOFFE[struktur];
    a.struktur = struktur;
  }
  if (key === "Fe3O4") return Object.assign(a, {
    typ: "neutral", status: "grau", stoff: ["Magnetit", "stein"],
    satz: "Magnetit Fe3O4 enthält formal Eisen(II) und Eisen(III). Fe²⁺ und zweimal Fe³⁺ ergeben zusammen +8, vier Oxid-Ionen zusammen −8. Die Waage rechnet nur mit einer Ladung pro Metallsorte.",
  });
  if (key === "F2Xe") return Object.assign(a, {
    typ: "neutral", status: "grau", stoff: ["Xenondifluorid", "flasche"],
    satz: "XeF2 ist eine Edelgasverbindung. Das vereinfachte Oktettmodell der Werkstatt zeigt diese Verbindung nicht.",
  });
  const met = syms.filter(s => E[s].art === "m"), eg = syms.filter(s => E[s].art === "eg");
  // Edelgase
  if (eg.length) {
    a.typ = "edelgas";
    if (syms.length === 1 && anz[eg[0]] === 1 && !q) { a.status = "gruen"; a.satz = `${E[eg[0]].name} ist ein Edelgas (Hauptgruppe VIII, volle Außenschale): keine ungepaarten Elektronen – die Atome bleiben einzeln.`; }
    else if (syms.length > 1 || q) return Object.assign(a, {
      typ: "neutral", status: "grau", satz: "Diese Edelgasverbindung oder dieses Edelgas-Ion liegt außerhalb des Modells.",
    });
    else { a.status = "rot"; a.satz = `Elementares ${E[eg[0]].name} wird ohne Index geschrieben. Mehrere einzelne Atome zählt ein Koeffizient vor dem Symbol.`; a.vorschlag = [eg[0]]; }
    a.atome = [{ sym: eg[0], v: 0, tok: r.toks.find(t => t.sym === eg[0]).id, q: 0 }];
    a.geruest = { bind: [], frei: [0], ring: false, bb: [], nb: [[]], summeFrei: 0 };
    return a;
  }
  // Metalle
  if (met.length) {
    if (met.length > 1) { a.typ = "neutral"; a.status = "grau"; a.satz = "Zwei verschiedene Metalle: Das ist eine Legierung oder ein Doppelsalz – im Modell nicht vorgesehen."; return a; }
    const M = met[0], em = E[M];
    if (syms.length === 1) {
      if (q) { a.typ = "ion"; const ok = em.kat.includes(q); a.status = ok && anz[M] === 1 ? "gruen" : "rot"; a.ionen = [{ sym: M, q, tok: r.toks[0].id }]; a.satz = ok && anz[M] > 1 ? `Ein ${em.name}-Ion ist ein einzelnes Atom mit Ladung und steht ohne Index: ${M}${FW.hoch(q)}. Die ${anz[M]} hinter ${M} hieße ${anz[M]} Atome in einem Teilchen.` : ok ? `Ein ${em.name}-Atom gibt ${q} Elektron${q > 1 ? "en" : ""} ab und wird zum ${em.name}-Ion ${M}${FW.hoch(q)}.` : `${em.name} bildet ${em.kat.map(k => k + "+").join(" oder ")}-Ionen, nicht ${Math.abs(q)}${q > 0 ? "+" : "−"}.`; if (!ok) a.vorschlag = [M + (em.kat[0] > 1 ? em.kat[0] : "") + "+"]; else if (anz[M] > 1) a.vorschlag = [M + (q > 1 ? q : "") + "+"]; return a; }
      a.typ = "metall"; a.status = anz[M] === 1 ? "gruen" : "orange";
      a.satz = anz[M] === 1 ? `${em.name} ist ein Metall: Viele Atome bilden ein Metallgitter. Die Formel ist nur das Symbol ${M}.` : `Metalle schreibt man ohne Index: ${M}. Im Metallgitter gibt es keine kleinen Gruppen aus ${anz[M]} Atomen.`;
      a.metall = { sym: M, tok: r.toks[0].id }; if (anz[M] > 1) a.vorschlag = [M]; return a;
    }
    return salz(a, M, r);
  }
  // Einatomige Nichtmetall-Ionen (Cl⁻, O²⁻, N³⁻, H⁺, H⁻ …)
  if (syms.length === 1 && q && anz[syms[0]] === 1) {
    const s = syms[0], e = E[s], ok = e.an === q || (s === "H" && q === 1), k = Math.abs(q);
    a.typ = "ion"; a.status = ok ? "gruen" : "rot"; a.ionen = [{ sym: s, q, tok: r.toks[0].id }];
    if (ok && q > 0) a.satz = "Ein Wasserstoff-Atom gibt sein einziges Elektron ab. Übrig bleibt der Kern: das Wasserstoff-Ion H⁺, ein einzelnes Proton. In Wasser bleibt es nicht allein, sondern hängt sich an ein Wassermolekül – so entsteht H₃O⁺.";
    else if (ok) a.satz = `Ein ${e.name}-Atom nimmt ${k} Elektron${k > 1 ? "en" : ""} auf und wird zum ${e.anName}-Ion ${s}${FW.hoch(q)}. Damit sind alle ungepaarten Elektronen gepaart (volle Außenschale). Solche Ionen kommen in Salzen vor, immer zusammen mit positiven Ionen.`;
    else if (e.an) { a.satz = `${e.name} bildet ${s}${FW.hoch(e.an)}-Ionen (${e.anName})${s === "H" ? " oder H⁺-Ionen" : ""}, nicht ${s}${FW.hoch(q)}. Ein Nichtmetall-Atom nimmt so viele Elektronen auf, wie es ungepaarte Elektronen hat.`; a.vorschlag = [s + (Math.abs(e.an) > 1 ? Math.abs(e.an) : "") + "-"]; }
    else a.satz = `${e.name} bildet keine einfachen Ionen, sondern geht über seine ${e.arme} ungepaarten Elektronen Elektronenpaarbindungen ein.`;
    return a;
  }
  // Molekülion allein (Sulfat, Nitrat …)
  const passendeGruppen = FW.IONEN.filter(x => gleich(x.z, anz) && !["OH", "NH4"].includes(x.f));
  // Neutrales O2 bleibt ein Sauerstoffmolekül. Geladene O2-Gruppen unterscheiden sich durch q.
  const mi = passendeGruppen.find(x => x.q === q) ||
    passendeGruppen.find(x => x.f !== "O2");
  if (mi) {
    const passt = mi.q === q, kopf = `Das ist das ${mi.name}-Ion ${mi.f}${FW.hoch(mi.q)}. Es kommt in Salzen vor und bleibt dort als Gruppe zusammen.`;
    if (passt && !mi.innen) {   // Carbonat, Hydrogencarbonat: geht im Armmodell auf
      const m = molekuel(a, r);
      if (m.status === "gruen") {
        m.satz = (r.koeff > 1 ? `${r.koeff} einzelne ${mi.name}-Ionen. ` : "") + kopf;
        m.mesomerie = true;
        m.satz += mi.f === "CO3"
          ? " Die Zeichnung zeigt eine von drei mesomeren Grenzstrukturen. Alle drei C–O-Bindungen sind im Ion gleichwertig."
          : mi.f === "NO2"
            ? " Die Zeichnung zeigt eine von zwei mesomeren Grenzstrukturen. Beide N–O-Bindungen sind im Ion gleichwertig."
            : " Die Zeichnung zeigt eine mesomere Grenzstruktur. Die negative Ladung ist über die beiden nicht protonierten O-Atome verteilt.";
        return m;
      }
      Object.assign(a, { typ: "leer", status: "leer", satz: "", gruende: [], vorschlag: [], atome: undefined, geruest: undefined });
    }
    if (!passt) return Object.assign(a, {
      typ: "neutral", status: "grau", stoff: undefined,
      satz: `Für das übliche ${mi.name}-Ion ist die Formel ${mi.f}${FW.hoch(mi.q)}. Die eingegebene Ladung wird für diese Gruppe nicht geprüft.`,
      vorschlag: [mi.f + "^" + (Math.abs(mi.q) > 1 ? Math.abs(mi.q) : "") + (mi.q > 0 ? "+" : "-")],
    });
    a.typ = "molion";
    a.status = "gruen";
    a.molion = { ...mi, toks: r.toks.map(t => t.id) };
    a.satz = `${kopf} ${mi.innen || "Die Struktur wird hier als Ionengruppe dargestellt."}`;
    if (mi.f === "O2") a.stoff = [`${mi.name}-Ion`, "flasche", mi.innen];
    return a;
  }
  // Ammoniumsalze (ohne Metall)
  const amm = r.gruppen.find(g => FW.hill(gruppenAnz(g)) === "H4N") || (r.toks[0] && r.toks[0].sym === "N" && r.toks[1] && r.toks[1].sym === "H" && r.toks[1].n === 4 && r.toks.length > 2 ? "vorn" : null);
  if (amm) { const s = salz(a, "NH4", r, amm); if (s) return s; }
  // Ausnahmen
  if (FW.AUSNAHMEN[key]) return Object.assign(a, {
    typ: "neutral", status: "violett", satz: FW.AUSNAHMEN[key],
  });
  if (q && !["H3O+", "H4N+", "HO-"].includes(key)) return Object.assign(a, {
    typ: "neutral", status: "grau", satz: "Diese Ladungsverteilung kann das Modell nicht fachlich zuordnen.",
  });
  return molekuel(a, r);
}
/* Koeffizient (große Zahl davor) zählt Teilchen – bei Molekülen erklärt molekuel() das selbst */
FW.pruefen = text => {
  const a = pruefenKern(text), k = a.r.koeff;
  if (k > 1 && ["gruen", "orange"].includes(a.status)) {
    if (a.typ === "salz") { const { kat, an } = a.ionen; a.satz += ` Die ${k} davor zählt Formeleinheiten: ${k} × ${salzText(kat.sym, kat.n, an, an.n)} sind ${k * kat.n} ${kat.name}-Ion${k * kat.n > 1 ? "en" : ""} und ${k * an.n} ${an.name}-Ion${k * an.n > 1 ? "en" : ""}. Am Verhältnis ändert sie nichts.`; }
    else if (a.typ === "ion") { const i = a.ionen[0], e = E[i.sym]; a.satz = `${k} einzelne ${e.art === "m" ? e.name : i.q > 0 ? "Wasserstoff" : e.anName}-Ionen. ` + a.satz; }
    else if (a.typ === "molion") a.satz = `${k} einzelne ${a.molion.name}-Ionen. ` + a.satz;
    else if (a.typ === "edelgas") a.satz = `${k} einzelne ${E[a.atome[0].sym].name}-Atome. ` + a.satz;
    else if (a.typ === "metall" && a.status === "gruen") a.satz = `Die ${k} davor zählt Atome: ${k} ${E[a.metall.sym].name}-Atome. ` + a.satz;
  }
  return a;
};
const gruppenAnz = g => { const z = {}; for (const t of g.toks) z[t.sym] = (z[t.sym] || 0) + t.n; return z; };
const gleich = (x, y) => { const a = Object.keys(x), b = Object.keys(y); return a.length === b.length && a.every(k => x[k] === y[k]); };

function molekuel(a, r) {
  a.typ = "molekuel";
  const atome = atomListe(r.toks.flatMap(t => Array.from({ length: (t.gruppe ? t.gruppe.n : 1) }, () => ({ sym: t.sym, n: t.n, id: t.id }))), r.ladung);
  if (!atome) { a.status = "grau"; a.satz = "Diese Kombination kennt das Modell nicht."; return a; }
  if (atome.length > 30) { a.status = "grau"; a.satz = "Das Molekül ist zu groß für das Modell (mehr als 30 Atome)."; return a; }
  a.atome = atome;
  if (a.key === "CO") {
    for (const atom of atome) {
      atom.v = 3;
      atom.q = atom.sym === "C" ? -1 : 1;
    }
  }
  const g = atome.length === 1 ? { bind: [], frei: [atome[0].v], ring: false, bb: atome[0].v >= 2 ? [0] : [], nb: [[]], summeFrei: atome[0].v, teile: 1, wert: atome[0].v } : geruest(atome, a.struktur || a.key);
  a.geruest = g;
  const sum = atome.reduce((s, x) => s + x.v, 0), anzB = g.bind.reduce((s, b) => s + b.o, 0);
  a.arme = sum; a.gebunden = 2 * anzB; a.bindungen = anzB; a.freiSumme = g.summeFrei;
  if (a.key === "CH3") return Object.assign(a, {
    status: "violett", satz: "Das Methylradikal CH3· besitzt drei C–H-Bindungen und ein ungepaartes Elektron am Kohlenstoff.",
  });
  const erklaerungen = {
    CO: "Kohlenstoffmonoxid hat eine Dreifachbindung und je ein freies Elektronenpaar an C und O. Die Formalladungen sind −1 am C und +1 am O.",
    O2: "Die schulübliche Lewis-Formel zeigt O=O mit je zwei freien Elektronenpaaren. Den paramagnetischen Grundzustand mit zwei ungepaarten Elektronen bildet diese Lewis-Formel nicht ab.",
    "H3O+": "Wasser nimmt ein Proton H⁺ auf: H2O + H⁺ → H3O⁺. Das Oxonium-Ion hat drei O–H-Bindungen und ein freies Elektronenpaar am O. Die Gesamtladung ist +1.",
    "H4N+": "Ammoniak nimmt ein Proton H⁺ auf: NH3 + H⁺ → NH4⁺. Das Ammonium-Ion hat vier N–H-Bindungen und kein freies Elektronenpaar am N. Die Gesamtladung ist +1.",
    "HO-": "Das Hydroxid-Ion OH⁻ besitzt eine O–H-Bindung und drei freie Elektronenpaare am O. Die Gesamtladung ist −1.",
  };
  if (erklaerungen[a.key]) {
    a.status = "gruen";
    a.satz = (r.koeff > 1 ? `${r.koeff} einzelne ${r.ladung ? "Ionen" : "Moleküle"}. ` : "") + erklaerungen[a.key];
    return a;
  }
  if (g.summeFrei === 0 && g.teile > 1) {
    a.status = "rot";
    a.satz = `Alle ungepaarten Elektronen sind verbunden, aber die Atome zerfallen in ${g.teile} getrennte Teilchen. Eine Formel beschreibt ein Teilchen, in dem alles zusammenhängt.`;
  } else if (g.summeFrei === 0) {
    a.status = "gruen";
    const dz = g.bind.filter(b => b.o === 2).length, tz = g.bind.filter(b => b.o === 3).length;
    const mehrf = (dz || tz) ? ` (${dz ? `${dz} Doppel` : ""}${tz ? `${dz ? " und " : ""}${tz} Dreifach` : ""}bindung${(dz + tz) > 1 ? "en" : ""})` : "";
    a.satz = `Alle ungepaarten Elektronen sind gepaart: ${anzB} Elektronenpaarbindung${anzB === 1 ? "" : "en"}${mehrf}.` + (r.ladung ? ` Die Ladung ${Math.abs(r.ladung) > 1 ? Math.abs(r.ladung) : ""}${r.ladung > 0 ? "+" : "−"} verändert die Zahl der ungepaarten Elektronen ${Math.abs(r.ladung) > 1 ? `an ${Math.abs(r.ladung)} Atomen` : "an einem Atom"} (violett markiert).` : "");
    if (r.koeff > 1) a.satz = `${r.koeff} einzelne ${r.ladung ? "Ionen" : "Moleküle"}. ` + a.satz;
    return a;
  }
  else {
  a.status = "rot";
  const maxA = atome.reduce((m, x) => x.v > m.v ? x : m, atome[0]), rest = sum - maxA.v, em = E[maxA.sym];
  if (atome.length === 1) {
    const fp = em.ae ? Math.floor((em.ae - maxA.v) / 2) : 0;
    a.satz = `Ein einzelnes ${em.name}-Atom (${em.hg ? `Hauptgruppe ${em.hg}, ${em.ae} Außenelektronen` : ""}) hat ${fp ? `${fp} freie${fp === 1 ? "s" : ""} Elektronenpaar${fp === 1 ? "" : "e"} und ` : ""}${maxA.v} ungepaarte${maxA.v === 1 ? "s" : ""} Elektron${maxA.v === 1 ? "" : "en"}. Allein ist es nicht stabil.`;
  } else if (sum % 2) a.satz = `Zusammen bringen die Atome ${sum} ungepaarte Elektronen mit – eine ungerade Zahl. Jede Elektronenpaarbindung braucht zwei Elektronen, also bleibt ${g.summeFrei === 1 ? "1 Elektron" : `${g.summeFrei} Elektronen`} ungepaart.`;
  else if (maxA.v > rest) a.satz = `${em.name} bringt ${maxA.v} ungepaarte Elektronen mit, alle anderen Atome zusammen nur ${rest} – es bleiben ${g.summeFrei} ungepaart.`;
  else if (sum / 2 < atome.length - 1) a.satz = `Die ungepaarten Elektronen reichen nicht, um alle ${atome.length} Atome zu einem Molekül zu verbinden.`;
  else { a.status = "grau"; a.satz = "Die ungepaarten Elektronen könnten reichen, aber das Modell findet keine Anordnung. Frag hier deine Lehrkraft."; }
  }
  // Vorschläge: eine Anzahl ändern oder Ladung
  const anz = r.anz, vs = [];
  if (!r.ladung && anz.O && anz.H && molekuelGeht(anz, 1)) vs.push(formelText(anz, 1));
  for (const k of Object.keys(anz)) for (const d of [-1, 1, -2, 2]) {
    const n2 = { ...anz, [k]: anz[k] + d }; if (n2[k] < 1) continue;
    if (molekuelGeht(n2, r.ladung)) { const f = formelText(n2, r.ladung); if (!vs.includes(f)) vs.push(f); }
  }
  a.vorschlag = vs.slice(0, 3);
  return a;
}

function salz(a, M, r, amm) {
  a.typ = "salz";
  const katT = M === "NH4" ? { sym: "NH4", q: [1], name: "Ammonium" } : { sym: M, q: E[M].kat, name: E[M].name };
  let nk, katTok;
  if (M === "NH4") {
    if (amm === "vorn") { nk = 1; katTok = [r.toks[0].id, r.toks[1].id]; } else { nk = amm.n; katTok = amm.toks.map(t => t.id); }
  } else { nk = r.anz[M]; katTok = r.toks.filter(t => t.sym === M).map(t => t.id); }
  // Anion bestimmen
  const restToks = r.toks.filter(t => !katTok.includes(t.id));
  let an = null, na = 0;
  const gr = r.gruppen.filter(g => g.toks.some(t => restToks.includes(t)));
  if (gr.length === 1 && restToks.every(t => t.gruppe === gr[0])) {
    const z = gruppenAnz(gr[0]), ion = FW.IONEN.find(x => gleich(x.z, z) && x.q < 0);
    if (ion) { an = { f: ion.f, q: ion.q, name: ion.name, gruppe: true, toks: restToks.map(t => t.id) }; na = gr[0].n; }
  } else if (!gr.length) {
    const z = {}; for (const t of restToks) z[t.sym] = (z[t.sym] || 0) + t.n;
    const ks = Object.keys(z);
    if (a.key === "Na2O2") {
      an = { f: "O2", q: -2, name: "Peroxid", gruppe: true, toks: restToks.map(t => t.id) };
      na = 1;
      a.stoff = ["Natriumperoxid", "kristall"];
    } else if (ks.length === 1 && E[ks[0]].an) { an = { f: ks[0], q: E[ks[0]].an, name: E[ks[0]].anName, toks: restToks.map(t => t.id) }; na = z[ks[0]]; }
    else for (const ion of FW.IONEN) {
      if (ion.q > 0 || ion.f === "O2") continue;
      const f = z[Object.keys(ion.z)[0]] / ion.z[Object.keys(ion.z)[0]];
      if (Number.isInteger(f) && f >= 1 && gleich(Object.fromEntries(Object.entries(ion.z).map(([k, v]) => [k, v * f])), z)) { an = { f: ion.f, q: ion.q, name: ion.name, gruppe: true, toks: restToks.map(t => t.id) }; na = f; break; }
    }
  }
  if (!an) { a.typ = "neutral"; a.status = "grau"; a.satz = `${katT.name} mit diesem Rest kennt das Modell nicht. Molekülionen wie OH, SO4 oder NO3 schreibt man bei mehreren in Klammern: Ca(OH)2.`; return a; }
  const plus = katT.q.map(c => nk * c), minus = na * Math.abs(an.q), soll = r.ladung;
  const passt = katT.q.find(c => nk * c - minus === soll);
  const qk = passt || katT.q[0];
  a.ionen = { kat: { sym: katT.sym, q: qk, n: nk, name: katT.name, toks: katTok }, an: { ...an, n: na } };
  a.ladungPlus = nk * qk; a.ladungMinus = minus;
  const nameSalz = `${katT.name}${an.name.toLowerCase()}`;
  if (soll && passt !== undefined) {
    const summe = soll > 0 ? `+${soll}` : `−${-soll}`;
    return Object.assign(a, {
      status: "grau",
      satz: `Die dargestellten Ionen ergeben zusammen ${summe}. Das ist keine neutrale Salzformel. Ob ein geladenes Teilchen dieser Zusammensetzung vorliegt, prüft die Ladungswaage nicht.`,
    });
  }
  if (passt !== undefined) {
    const standardformel = salzText(katT.sym, nk, an, na);
    const eingabeformel = r.text.replace(/^\s*\d+\s*/, "").replace(/\s/g, "");
    if (a.key !== "Na2O2" && (an.gruppe && na > 1 || katT.sym === "NH4" && nk > 1)
      && eingabeformel !== standardformel && gcd(nk, na) === 1) {
      r.warn.push({ t: `Bei mehreren Molekülionen steht deren Formel in Klammern: ${standardformel}.` });
      a.vorschlag = [standardformel];
    }
    const g = gcd(nk, na);
    if (g > 1 && !soll) { a.status = "orange"; a.satz = `Die Ladungen gleichen sich aus (+${nk * qk} und −${minus}). Bei Salzen schreibt man aber das kleinste Verhältnis: ${nk / g} : ${na / g}.`; a.vorschlag = [salzText(katT.sym, nk / g, an, na / g)]; }
    else { a.status = "gruen"; a.satz = `${nk} ${katT.name}-Ion${nk > 1 ? "en" : ""} (${katT.sym}${FW.hoch(qk)}) und ${na} ${an.name}-Ion${na > 1 ? "en" : ""} (${an.f}${FW.hoch(an.q)}): +${nk * qk} und −${minus} gleichen sich aus. ${soll ? "" : "Die Formel nennt das Verhältnis – es gibt keine einzelnen Moleküle, sondern ein Ionengitter."}`; }
    a.name = nameSalz; return a;
  }
  a.status = "rot";
  if (soll && nk * qk === minus) {   // Ionen gleichen sich aus, aber die Formel trägt eine Gesamtladung
    a.geladenesSalz = true;
    a.satz = `Ein Salz ist nach außen elektrisch neutral: Die Ionen gleichen sich hier schon aus (+${nk * qk} und −${minus}). Eine Gesamtladung hinter der Formel passt nicht dazu.`;
    a.vorschlag = [salzText(katT.sym, nk, an, na)];
    return a;
  }
  a.satz = `${katT.name} bildet ${katT.sym}${FW.hoch(qk)}-Ionen, ${an.name} ${an.f}${FW.hoch(an.q)}-Ionen. Bei ${nk} : ${na} stehen +${nk * qk} gegen −${minus}. Die Ladung eines Ions ändert sich nicht – ausgleichen geht nur über die Anzahl.`;
  const vs = []; for (const c of katT.q) { const l = c * Math.abs(an.q) / gcd(c, Math.abs(an.q)); vs.push(salzText(katT.sym, l / c, an, l / Math.abs(an.q))); }
  a.vorschlag = [...new Set(vs)];
  return a;
}
const salzText = FW.salzText = (k, nk, an, na) => (k === "NH4" && nk > 1 ? `(NH4)${nk}` : k + (nk > 1 ? nk : "")) + (an.gruppe && na > 1 ? `(${an.f})${na}` : an.f + (na > 1 ? na : ""));
}
