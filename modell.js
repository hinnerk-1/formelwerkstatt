"use strict";
/* Modell: Formel lesen (Zeichen für Zeichen), prüfen (Arme, Ladungen), Gerüst finden */
{
const E = FW.E;
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const HOCH = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶" };
FW.hoch = q => (Math.abs(q) > 1 ? String(Math.abs(q)).split("").map(d => HOCH[d]).join("") : "") + (q > 0 ? "⁺" : "⁻");

/* ---------- Lesen ---------- */
const NORM = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁺": "+", "⁻": "-", "−": "-", "–": "-" };
FW.lesen = text => {
  const s = [...text].map(c => NORM[c] || c).join("");
  const Z = [...s].map(c => ({ c, k: "neutral" }));   // je Zeichen: Art und Token
  const r = { text: s, Z, koeff: 1, toks: [], ladung: 0, fehler: [], warn: [] };
  let i = 0;
  const istZ = c => c >= "0" && c <= "9", gross = c => c >= "A" && c <= "Z", klein = c => c >= "a" && c <= "z";
  // Ladung am Ende
  let ende = s.length;
  const m = s.match(/^(.*?)(\s*\^\s*|\s+)?(\d?)([+-]+)\s*$/);
  if (m && m[1].trim()) {
    const body = m[1], sep = m[2] || "", dig = m[3], zeichen = m[4];
    let betrag = zeichen.length, nimmZiffer = false;
    if (dig) {
      if (sep) nimmZiffer = true;
      else if (/^[A-Z][a-z]?$/.test(body.trim())) nimmZiffer = true;      // Mg2+ , Fe3+
      else if (/\d$/.test(body)) nimmZiffer = true;                        // SO42- , CO32-
    }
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
      r.warn.push({ pos: a, t: "Die Null sieht aus wie ein O. Gemeint ist wohl der Buchstabe O (Sauerstoff)." });
      i = a + 1; neuesToken("O", a, a + 1, true); index(r.toks[r.toks.length - 1]); return;
    }
    if (d.length >= 2 && d.endsWith("0") && +d > 12) {   // H30 → H3 + O
      const z = a + d.length - 1; i = z; d = d.slice(0, -1);
      setzeIndex(tok, d, a);
      Z[z].k = "warn"; Z[z].t = "Null statt Buchstabe O?";
      r.warn.push({ pos: z, t: "Die Null sieht aus wie ein O. Gemeint ist wohl der Buchstabe O (Sauerstoff)." });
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
      if (i > a) { g.n = +s.slice(a, i); for (let j = a; j < i; j++) Z[j].k = "idx"; }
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
const formelText = (anz, q) => {   // gut lesbar: Metall vorn, C/H wie Hill
  const ks = Object.keys(anz), met = ks.filter(k => E[k] && E[k].art === "m"), rest = ks.filter(k => !met.includes(k));
  const reihe = [...met, ...(anz.C ? ["C"] : []), ...(anz.H && !met.length ? ["H"] : []), ...rest.filter(k => k !== "C" && k !== "H").sort((a, b) => (E[a].arme || 0) - (E[b].arme || 0)), ...(anz.H && met.length ? ["H"] : [])];
  return reihe.filter((k, i, a) => a.indexOf(k) === i).map(k => k + (anz[k] > 1 ? anz[k] : "")).join("") + (q ? (Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "−") : "");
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
function geruest(atome) {
  const n = atome.length, idx = atome.map((_, i) => i);
  const nachV = [...idx].sort((a, b) => atome[b].v - atome[a].v);
  const mitte = []; nachV.forEach((x, k) => k % 2 ? mitte.unshift(x) : mitte.push(x));   // höchste Bindigkeit in die Mitte
  let best = versuch(atome, mitte);
  if (best.wert === 0) return best;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 400 && best.wert > 0; k++) {
    const o = [...idx]; for (let j = o.length - 1; j > 0; j--) { const z = Math.floor(rnd() * (j + 1)); [o[j], o[z]] = [o[z], o[j]]; }
    const v = versuch(atome, o, rnd); if (v.wert < best.wert) best = v;
  }
  return best;
}

/* Prüfen eines Moleküls ohne Zeichnen (für Vorschläge) */
function molekuelGeht(anz, q) {
  const atome = atomListe(Object.entries(anz).map(([sym, n]) => ({ sym, n })), q);
  if (!atome || atome.length > 30) return false;
  if (atome.length === 1) return atome[0].v === 0;
  const sum = atome.reduce((a, x) => a + x.v, 0);
  if (sum % 2) return false;
  return geruest(atome).wert === 0 && !FW.AUSNAHMEN[FW.hill(anz, q)];
}
/* Atome mit Bindigkeit; Ladung verändert die Armzahl eines O/N/S/P-Atoms */
function atomListe(teile, q) {
  const atome = [];
  for (const t of teile) for (let k = 0; k < t.n; k++) { const e = E[t.sym]; if (!e || e.art !== "nm") return null; atome.push({ sym: t.sym, v: e.arme, tok: t.id, q: 0 }); }
  let rest = q;
  const kandidaten = ["O", "N", "S", "P", "C"];
  while (rest > 0) { const a = kandidaten.map(s => atome.find(x => x.sym === s && !x.q)).find(Boolean) || atome.find(x => !x.q); if (!a) break; a.v++; a.q = 1; rest--; }
  while (rest < 0) { const a = ["O", "S", "N"].map(s => atome.find(x => x.sym === s && !x.q)).find(Boolean); if (!a) return atome; a.v--; a.q = -1; rest++; }
  return atome;
}

/* ---------- Prüfen ---------- */
FW.pruefen = text => {
  const r = FW.lesen(text);
  const a = { r, typ: "leer", status: "leer", satz: "", gruende: [], vorschlag: [] };
  if (!r.text.trim()) return a;
  if (r.fehler.length) { a.typ = "fehler"; a.status = "rot"; a.satz = r.fehler[0].t; return a; }
  if (!r.toks.length) { a.typ = "fehler"; a.status = "rot"; a.satz = "Da steht noch kein Element."; return a; }
  const anz = r.anz, syms = Object.keys(anz), q = r.ladung, key = FW.hill(anz, q);
  a.key = key; a.stoff = FW.STOFFE[key];
  const met = syms.filter(s => E[s].art === "m"), eg = syms.filter(s => E[s].art === "eg");
  // Edelgase
  if (eg.length) {
    a.typ = "edelgas";
    if (syms.length === 1 && anz[eg[0]] === 1 && !q) { a.status = "gruen"; a.satz = `${E[eg[0]].name} ist ein Edelgas: Die Atome bleiben einzeln, sie haben keine Arme.`; }
    else { a.status = "rot"; a.satz = `Edelgase wie ${E[eg[0]].name} haben im Modell keine Arme und gehen fast keine Verbindungen ein.`; a.vorschlag = [eg[0]]; }
    a.atome = [{ sym: eg[0], v: 0, tok: r.toks.find(t => t.sym === eg[0]).id, q: 0 }];
    a.geruest = { bind: [], frei: [0], ring: false, bb: [], nb: [[]], summeFrei: 0 };
    return a;
  }
  // Metalle
  if (met.length) {
    if (met.length > 1) { a.typ = "neutral"; a.status = "grau"; a.satz = "Zwei verschiedene Metalle: Das ist eine Legierung oder ein Doppelsalz – im Modell nicht vorgesehen."; return a; }
    const M = met[0], em = E[M];
    if (syms.length === 1) {
      if (q) { a.typ = "ion"; const ok = em.kat.includes(q); a.status = ok && anz[M] === 1 ? "gruen" : "rot"; a.ionen = [{ sym: M, q, tok: r.toks[0].id }]; a.satz = ok ? `Ein ${em.name}-Atom gibt ${q} Elektron${q > 1 ? "en" : ""} ab und wird zum ${em.name}-Ion ${M}${FW.hoch(q)}.` : `${em.name} bildet ${em.kat.map(k => k + "+").join(" oder ")}-Ionen, nicht ${Math.abs(q)}${q > 0 ? "+" : "−"}.`; if (!ok) a.vorschlag = [M + (em.kat[0] > 1 ? em.kat[0] : "") + "+"]; return a; }
      a.typ = "metall"; a.status = anz[M] === 1 ? "gruen" : "orange";
      a.satz = anz[M] === 1 ? `${em.name} ist ein Metall: Viele Atome bilden ein Metallgitter. Die Formel ist nur das Symbol ${M}.` : `Metalle schreibt man ohne Index: ${M}. Im Metallgitter gibt es keine kleinen Gruppen aus ${anz[M]} Atomen.`;
      a.metall = { sym: M, tok: r.toks[0].id }; return a;
    }
    return salz(a, M, r);
  }
  // Molekülion allein (Sulfat, Nitrat …): gibt es, Armmodell reicht nicht
  const mi = FW.IONEN.find(x => gleich(x.z, anz) && !["OH", "NH4"].includes(x.f));
  if (mi && !r.koeff_ignoriert) {
    a.typ = "molion"; const passt = mi.q === q;
    a.status = passt ? "gruen" : "rot";
    a.molion = { ...mi, toks: r.toks.map(t => t.id) };
    a.satz = passt ? `Das ist das ${mi.name}-Ion ${mi.f}${FW.hoch(mi.q)}. Es kommt in Salzen vor und bleibt dort als Gruppe zusammen. Im Inneren bildet ${mi.f[0] === "H" ? mi.f[1] : mi.f[0]} mehr Bindungen, als das einfache Armmodell zeigt.` : `${mi.f} kommt als ${mi.name}-Ion mit der Ladung ${Math.abs(mi.q) > 1 ? Math.abs(mi.q) : ""}${mi.q > 0 ? "+" : "−"} vor.`;
    if (!passt) a.vorschlag = [mi.f + (Math.abs(mi.q) > 1 ? Math.abs(mi.q) : "") + (mi.q > 0 ? "+" : "-")];
    return a;
  }
  // Ammoniumsalze (ohne Metall)
  const amm = r.gruppen.find(g => FW.hill(gruppenAnz(g)) === "H4N") || (r.toks[0] && r.toks[0].sym === "N" && r.toks[1] && r.toks[1].sym === "H" && r.toks[1].n === 4 && r.toks.length > 2 ? "vorn" : null);
  if (amm) { const s = salz(a, "NH4", r, amm); if (s) return s; }
  // Ausnahmen
  if (FW.AUSNAHMEN[key]) { a.typ = "ausnahme"; a.status = "violett"; a.satz = FW.AUSNAHMEN[key]; return molekuel(a, r, true); }
  return molekuel(a, r);
};
const gruppenAnz = g => { const z = {}; for (const t of g.toks) z[t.sym] = (z[t.sym] || 0) + t.n; return z; };
const gleich = (x, y) => { const a = Object.keys(x), b = Object.keys(y); return a.length === b.length && a.every(k => x[k] === y[k]); };

function molekuel(a, r, ausnahme) {
  a.typ = ausnahme ? "ausnahme" : "molekuel";
  const atome = atomListe(r.toks.flatMap(t => Array.from({ length: (t.gruppe ? t.gruppe.n : 1) }, () => ({ sym: t.sym, n: t.n, id: t.id }))), r.ladung);
  if (!atome) { a.status = "grau"; a.satz = "Diese Kombination kennt das Modell nicht."; return a; }
  if (atome.length > 30) { a.status = "grau"; a.satz = "Das Molekül ist zu groß für das Modell (mehr als 30 Atome)."; return a; }
  a.atome = atome;
  const g = atome.length === 1 ? { bind: [], frei: [atome[0].v], ring: false, bb: atome[0].v >= 2 ? [0] : [], nb: [[]], summeFrei: atome[0].v, teile: 1, wert: atome[0].v } : geruest(atome);
  a.geruest = g;
  const sum = atome.reduce((s, x) => s + x.v, 0), anzB = g.bind.reduce((s, b) => s + b.o, 0);
  a.arme = sum; a.gebunden = 2 * anzB; a.freiSumme = g.summeFrei;
  if (ausnahme) return a;
  if (g.summeFrei === 0 && g.teile > 1) {
    a.status = "rot";
    a.satz = `Alle Arme sind verbunden, aber die Atome zerfallen in ${g.teile} getrennte Teilchen. Eine Formel beschreibt ein Teilchen, in dem alles zusammenhängt.`;
  } else if (g.summeFrei === 0) {
    a.status = "gruen";
    const dz = g.bind.filter(b => b.o === 2).length, tz = g.bind.filter(b => b.o === 3).length;
    a.satz = `Alle ${sum} Arme sind verbunden: ${anzB} Bindung${anzB === 1 ? "" : "en"}${dz ? `, davon ${dz} Doppel` : ""}${tz ? `${dz ? " und" : ", davon"} ${tz} Dreifach` : ""}${dz || tz ? "bindung" + ((dz + tz) > 1 ? "en" : "") : ""}.` + (r.ladung ? ` Die Ladung ${r.ladung > 0 ? "+" : "−"} ändert die Armzahl eines Atoms.` : "");
    if (r.koeff > 1) a.satz = `${r.koeff} einzelne Moleküle. ` + a.satz;
    return a;
  }
  else {
  a.status = "rot";
  const maxA = atome.reduce((m, x) => x.v > m.v ? x : m, atome[0]), rest = sum - maxA.v;
  if (atome.length === 1) a.satz = `Ein einzelnes ${E[maxA.sym].name}-Atom hat ${maxA.v} freie Arm${maxA.v > 1 ? "e" : ""}. Allein ist es nicht stabil.`;
  else if (sum % 2) a.satz = `Zusammen haben die Atome ${sum} Arme – eine ungerade Zahl. Jede Bindung braucht zwei Arme, also bleibt immer einer frei.`;
  else if (maxA.v > rest) a.satz = `${E[maxA.sym].name} hat ${maxA.v} Arme, alle anderen Atome zusammen nur ${rest}.`;
  else if (sum / 2 < atome.length - 1) a.satz = `Die Arme reichen nicht, um alle ${atome.length} Atome zu verbinden.`;
  else { a.status = "grau"; a.satz = "Die Arme könnten reichen, aber das Modell findet keine Anordnung. Frag hier deine Lehrkraft."; }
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
    if (ks.length === 1 && E[ks[0]].an) { an = { f: ks[0], q: E[ks[0]].an, name: E[ks[0]].anName, toks: restToks.map(t => t.id) }; na = z[ks[0]]; }
    else for (const ion of FW.IONEN) {
      if (ion.q > 0) continue;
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
  if (passt !== undefined) {
    const g = gcd(nk, na);
    if (g > 1 && !soll) { a.status = "orange"; a.satz = `Die Ladungen gleichen sich aus (+${nk * qk} und −${minus}). Bei Salzen schreibt man aber das kleinste Verhältnis: ${nk / g} : ${na / g}.`; a.vorschlag = [salzText(katT.sym, nk / g, an, na / g)]; }
    else { a.status = "gruen"; a.satz = `${nk} ${katT.name}-Ion${nk > 1 ? "en" : ""} (${katT.sym}${FW.hoch(qk)}) und ${na} ${an.name}-Ion${na > 1 ? "en" : ""} (${an.f}${FW.hoch(an.q)}): +${nk * qk} und −${minus} gleichen sich aus. ${soll ? "" : "Die Formel nennt das Verhältnis – es gibt keine einzelnen Moleküle, sondern ein Ionengitter."}`; }
    a.name = nameSalz; return a;
  }
  a.status = "rot";
  a.satz = `${katT.name} bildet ${katT.sym}${FW.hoch(qk)}-Ionen, ${an.name} ${an.f}${FW.hoch(an.q)}-Ionen. Bei ${nk} : ${na} stehen +${nk * qk} gegen −${minus}. Die Ladung eines Ions ändert sich nicht – ausgleichen geht nur über die Anzahl.`;
  const vs = []; for (const c of katT.q) { const l = c * Math.abs(an.q) / gcd(c, Math.abs(an.q)); vs.push(salzText(katT.sym, l / c, an, l / Math.abs(an.q))); }
  a.vorschlag = [...new Set(vs)];
  return a;
}
const salzText = (k, nk, an, na) => (k === "NH4" && nk > 1 ? `(NH4)${nk}` : k + (nk > 1 ? nk : "")) + (an.gruppe && na > 1 ? `(${an.f})${na}` : an.f + (na > 1 ? na : ""));
}
