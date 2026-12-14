"use strict";
/* Oberfläche und Zeichnung */
{
const $ = id => document.getElementById(id);
const E = FW.E, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const z = { text: "H2O", ansicht: "kugel", tok: null, ion: null, herleitung: false };
const ROT = "#d23c32", VIOLETT = "#7a4fc4", GRUEN = "#1f8f5a", TINTE = "#17262b", LEISE = "#5b676b", STAB = "#9aa4aa";

/* ---------- Hilfen ---------- */
const hell = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return (r * .299 + g * .587 + b * .114) / 255; };
const tinte = sym => { const f = E[sym] ? E[sym].farbe : "#555"; return hell(f) > .72 ? "#7d868c" : hell(f) > .6 ? "#8a6a00" : f; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const satzHtml = s => esc(s).replace(/([A-Z][a-z]?|\))(\d+)/g, "$1<sub>$2</sub>");
/* Formel (ASCII) schön gesetzt: Indizes tief, Ladung hoch */
const fHtml = f => { const r = FW.lesen(f); let o = ""; r.Z.forEach(c => { if (c.k === "lad") return; o += c.k === "idx" ? `<sub>${c.c}</sub>` : esc(c.c); }); return o.trim() + (r.ladung ? `<sup>${Math.abs(r.ladung) > 1 ? Math.abs(r.ladung) : ""}${r.ladung > 0 ? "+" : "−"}</sup>` : ""); };
const T = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${(o.s || 14).toFixed(1)}" fill="${o.f || TINTE}" text-anchor="${o.a || "middle"}" font-weight="${o.w || 600}"${o.k ? ` class="${o.k}"` : ""}${o.op ? ` opacity="${o.op}"` : ""}>${s}</text>`;
const L = (x1, y1, x2, y2, f, w, extra = "") => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${f}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" ${extra}/>`;
const C = (x, y, r, f, extra = "") => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${f}" ${extra}/>`;
const gid = f => "g" + f.slice(1);
const verlauf = farben => `<defs>${[...new Set(farben)].map(f => `<radialGradient id="${gid(f)}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".25" stop-color="${f}"/><stop offset="1" stop-color="${f}" stop-opacity="1"/></radialGradient>`).join("")}<filter id="sch" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#17262b" flood-opacity=".22"/></filter></defs>`;
/* Formel als SVG-Text mit tiefgestellten Indizes */
const fSvg = (x, y, f, s, farbe, q) => { let t = ""; for (const m of f.matchAll(/([A-Z][a-z]?|[()])(\d*)/g)) t += `<tspan>${m[1]}</tspan>${m[2] ? `<tspan font-size="${(s * .66).toFixed(1)}" dy="${(s * .22).toFixed(1)}">${m[2]}</tspan><tspan dy="${(-s * .22).toFixed(1)}"></tspan>` : ""}`; if (q) t += `<tspan font-size="${(s * .62).toFixed(1)}" dy="${(-s * .38).toFixed(1)}">${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}</tspan>`; return `<text x="${x}" y="${y}" font-size="${s}" fill="${farbe}" text-anchor="middle" font-weight="600" class="mono">${t}</text>`; };

/* ---------- Anordnung eines Moleküls (Einheiten: Bindungslänge 1, y nach oben) ---------- */
function anordnen(a) {
  const at = a.atome, g = a.geruest, n = at.length, pos = new Array(n), arme = [], RAD = Math.PI / 180;
  const nb = Array.from({ length: n }, () => []); g.bind.forEach(b => { nb[b.a].push(b.b); nb[b.b].push(b.a); });
  const schwer = k => at[k].v >= 2, bb = at.map((_, k) => k).filter(schwer);
  const ring = g.ring && g.bb.filter(schwer).length >= 3;
  const start = [];   // zuerst gesetzte Atome: Ring oder längste Kette aus Atomen mit 2+ Armen
  if (ring) { const rb = g.bb.filter(schwer), R = 1 / (2 * Math.sin(Math.PI / rb.length)); rb.forEach((k, j) => { const w = Math.PI / 2 + j * 2 * Math.PI / rb.length; pos[k] = [R * Math.cos(w), R * Math.sin(w)]; start.push(k); }); }
  else {
    const weit = (k0, erlaubt) => { const vor = new Map([[k0, -1]]), q = [k0]; let z = k0; while (q.length) { z = q.shift(); for (const o of nb[z]) if (erlaubt(o) && !vor.has(o)) { vor.set(o, z); q.push(o); } } return { z, vor }; };
    let x0 = 0;
    for (const k of bb) if (!pos[k]) {
      const a1 = weit(k, schwer).z, { z: b1, vor } = weit(a1, schwer), kette = [];
      for (let y = b1; y !== -1; y = vor.get(y)) kette.push(y);
      kette.forEach((y, j) => { pos[y] = [x0 + j, 0]; start.push(y); });
      x0 += kette.length + 1.5;
    }
    const mx = start.length ? (Math.min(...start.map(k => pos[k][0])) + Math.max(...start.map(k => pos[k][0]))) / 2 : 0;
    start.forEach(k => pos[k][0] -= mx);
  }
  const plaetze = (k, m) => {
    const p = pos[k], D = nb[k].filter(o => pos[o]).map(o => Math.atan2(pos[o][1] - p[1], pos[o][0] - p[0]) / RAD);
    if (!D.length) {
      if (m === 1) return [0]; if (m === 2) return ["O", "S"].includes(at[k].sym) ? [215, 325] : [180, 0];
      if (m === 3) return [180, 0, 270]; if (m === 4) return [0, 90, 180, 270];
      return Array.from({ length: m }, (_, j) => j * 360 / m);
    }
    if (ring && start.includes(k)) { const aw = Math.atan2(p[1], p[0]) / RAD; return m === 1 ? [aw] : m === 2 ? [aw + 38, aw - 38] : [aw, aw + 70, aw - 70]; }
    const sx = D.reduce((s, d) => s + Math.cos(d * RAD), 0), sy = D.reduce((s, d) => s + Math.sin(d * RAD), 0);
    if (Math.hypot(sx, sy) < .3) { const b = D[0] + 90; return [b, b + 180, b + 45, b + 135].slice(0, m); }
    const aw = Math.atan2(-sy, -sx) / RAD;
    return m === 1 ? [aw] : m === 2 ? [aw + 55, aw - 55] : m === 3 ? [aw, aw + 100, aw - 100] : Array.from({ length: m }, (_, j) => aw + (j - (m - 1) / 2) * 50);
  };
  // von der Kette aus nach außen: Seitenäste (schwere Atome zuerst), dann Endatome und freie Arme
  const schlange = [...start];
  while (schlange.length) {
    const k = schlange.shift(), kinder = nb[k].filter(o => !pos[o]).sort((p, q) => at[q].v - at[p].v), m = kinder.length + g.frei[k], w = plaetze(k, m);
    kinder.forEach((t, j) => { const l = at[t].sym === "H" ? .82 : 1; pos[t] = [pos[k][0] + Math.cos(w[j] * RAD) * l, pos[k][1] + Math.sin(w[j] * RAD) * l]; if (schwer(t)) schlange.push(t); });
    for (let j = kinder.length; j < m; j++) arme.push({ k, w: w[j] });
  }
  // Übrige (Endatome unter sich, einzelne)
  let x0 = Math.max(-Infinity, ...pos.filter(Boolean).map(p => p[0]));
  x0 = isFinite(x0) ? x0 + 1.5 : 0;
  for (let k = 0; k < n; k++) if (!pos[k]) {
    pos[k] = [x0, 0];
    const p = nb[k].find(o => !pos[o]);
    if (p !== undefined) { pos[p] = [x0 + .9, 0]; x0 += 2.4; } else x0 += 1.6;
    if (g.frei[k] && !bb.includes(k)) arme.push({ k, w: nb[k].length ? 180 : 0 });
  }
  for (let k = 0; k < n; k++) if (g.frei[k] && !bb.includes(k) && nb[k].length && !arme.some(q => q.k === k)) arme.push({ k, w: 90 });
  return { pos, arme, nb };
}

/* Freie Elektronenpaare: Außenelektronen − Ladung − Bindigkeit, halbiert; in die größten Lücken */
function paare(a, L0, k) {
  const x = a.atome[k], ze = ((E[x.sym] && E[x.sym].ae) || 0) - x.q - x.v;
  if (ze <= 0 || ze % 2) return [];
  const p = L0.pos[k], belegt = [...L0.nb[k].map(o => Math.atan2(L0.pos[o][1] - p[1], L0.pos[o][0] - p[0]) * 180 / Math.PI), ...L0.arme.filter(f => f.k === k).map(f => f.w)];
  if (x.q) belegt.push(38);   // Ladungszeichen oben rechts
  const zahl = ze / 2;
  if (!belegt.length) return Array.from({ length: zahl }, (_, j) => 90 + j * 360 / zahl);
  const b = [...new Set(belegt.map(w => ((w % 360) + 360) % 360))].sort((u, v) => u - v);
  const luecken = b.map((w, j) => ({ von: w, breit: (j + 1 < b.length ? b[j + 1] : b[0] + 360) - w, n: 0 }));
  for (let j = 0; j < zahl; j++) luecken.reduce((m, l) => l.breit / (l.n + 2) > m.breit / (m.n + 2) ? l : m).n++;
  return luecken.flatMap(l => Array.from({ length: l.n }, (_, j) => l.von + l.breit * (j + 1) / (l.n + 1)));
}

/* Freies Elektronenpaar als dezente Paarkapsel auf der Kugeloberfläche */
function kugelPaar(x, y, r, wg, D) {
  const w = wg * Math.PI / 180, dist = r + Math.max(8, D * .11), cx = x + Math.cos(w) * dist, cy = y - Math.sin(w) * dist;
  const rot = 90 - wg, pw = Math.max(15, D * .21), ph = Math.max(7.5, D * .095), dp = pw * .23, dr = Math.max(2.1, D * .025);
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(1)})">` +
    `<rect x="${(-pw / 2).toFixed(1)}" y="${(-ph / 2).toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="${(ph / 2).toFixed(1)}" fill="rgba(23,38,43,.09)" stroke="rgba(23,38,43,.28)" stroke-width="1"/>` +
    C(-dp, 0, dr, "#2d3f46") + C(dp, 0, dr, "#2d3f46") + "</g>";
}

/* ---------- Zeichnen ---------- */
function zeichneMolekuel(a, W, H) {
  const L0 = anordnen(a), at = a.atome, ausn = a.typ === "ausnahme", strich = z.ansicht === "strich";
  const kopien = Math.min(a.r.koeff, 4), xs = L0.pos.map(p => p[0]), ys = L0.pos.map(p => p[1]);
  const pad = .9, bx0 = Math.min(...xs) - pad, bx1 = Math.max(...xs) + pad, by0 = Math.min(...ys) - pad, by1 = Math.max(...ys) + pad, bw = bx1 - bx0, gap = .9;
  const gesW = kopien * bw + (kopien - 1) * gap, rand = H < 260 ? 10 : 56, D = Math.min(130, (W - 24) / gesW, (H - rand) / (by1 - by0)), ox = (W - gesW * D) / 2 - bx0 * D, oy = H / 2 + (H < 260 ? 0 : 10) + (by0 + by1) / 2 * D;
  const farben = at.map(x => E[x.sym].farbe);
  let s = verlauf(farben);
  for (let c = 0; c < kopien; c++) {
    const dx = ox + c * (bw + gap) * D, X = p => dx + p[0] * D, Y = p => oy - p[1] * D;
    const dimm = k => z.tok !== null && at[k].tok !== z.tok ? ' opacity=".32"' : "";
    // Bindungen
    for (const b of a.geruest.bind) {
      const p = L0.pos[b.a], q = L0.pos[b.b], x1 = X(p), y1 = Y(p), x2 = X(q), y2 = Y(q), l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
      const ra = strich ? D * .26 : 0, rb = strich ? D * .26 : 0, ux = (x2 - x1) / l, uy = (y2 - y1) / l;
      const off = b.o === 1 ? [0] : b.o === 2 ? [-1, 1] : [-1.6, 0, 1.6], d = strich ? D * .06 : D * .075;
      for (const o of off) s += L(x1 + ux * ra + nx * d * o, y1 + uy * ra + ny * d * o, x2 - ux * rb + nx * d * o, y2 - uy * rb + ny * d * o, strich ? TINTE : STAB, strich ? Math.max(2, D * .035) : D * .085);
    }
    // ungepaarte Elektronen (offene Bindungsstellen)
    for (const f of L0.arme) {
      const p = L0.pos[f.k], eF = E[at[f.k].sym], rK = D * .27 * eF.r, w = f.w * Math.PI / 180, x = X(p), y = Y(p), farbe = ausn ? VIOLETT : ROT;
      if (strich) {
        // Valenzstrichformel: kein Strich mit Stecker-Kreis, sondern einzelner Elektronpunkt am Symbol
        const dist = D * .34;
        s += `<g class="frei"${dimm(f.k)}>` + C(x + Math.cos(w) * dist, y - Math.sin(w) * dist, Math.max(3.2, D * .042), farbe) + "</g>";
      } else {
        // Kugelmodell: deutlicher roter offener Punkt am Kugelrand (ungepaartes Elektron)
        const r1 = rK + D * .02, l = rK + Math.max(14, D * .2);
        s += `<g class="frei"${dimm(f.k)}>` + L(x + Math.cos(w) * r1, y - Math.sin(w) * r1, x + Math.cos(w) * l, y - Math.sin(w) * l, farbe, Math.max(2.5, D * .045), ausn ? `stroke-dasharray="${D * .06} ${D * .06}"` : "") + C(x + Math.cos(w) * l, y - Math.sin(w) * l, Math.max(4.5, D * .06), farbe, 'stroke="#fff" stroke-width="2"') + "</g>";
      }
    }
    // Atome
    const reihe = at.map((_, k) => k).sort((p, q) => L0.pos[q][1] - L0.pos[p][1]);
    for (const k of reihe) {
      const e = E[at[k].sym], p = L0.pos[k], x = X(p), y = Y(p), r = D * .27 * e.r;
      s += `<g data-tok="${at[k].tok}"${dimm(k)}>`;
      if (strich) {
        s += C(x, y, D * .3, "rgba(0,0,0,0)") + T(x, y + D * .15, at[k].sym, { s: D * .42, f: tinte(at[k].sym), w: 700, k: "mono" });
        if (!ausn) for (const wg of paare(a, L0, k)) { const w = wg * Math.PI / 180, cx = x + Math.cos(w) * D * .34, cy = y - Math.sin(w) * D * .34, tx = Math.sin(w) * D * .11, ty = Math.cos(w) * D * .11; s += L(cx - tx, cy - ty, cx + tx, cy + ty, TINTE, Math.max(2, D * .035)); }
      } else {
        s += C(x, y, r, `url(#${gid(e.farbe)})`, `filter="url(#sch)" stroke="rgba(23,38,43,.25)" stroke-width="1"`) + T(x, y + r * .32, at[k].sym, { s: r * .88, f: hell(e.farbe) > .55 ? TINTE : "#fff", w: 700, k: "sg" });
        if (!ausn) for (const wg of paare(a, L0, k)) s += kugelPaar(x, y, r, wg, D);
      }
      if (at[k].q) { const bx = x + (strich ? D * .28 : r * .78), by = y - (strich ? D * .22 : r * .78); s += C(bx, by, D * .1, VIOLETT) + T(bx, by + D * .055, at[k].q > 0 ? "+" : "−", { s: D * .16, f: "#fff", w: 700 }); }
      s += "</g>";
    }
  }
  if (a.r.koeff > 4) s += T(W - 24, H - 16, `… insgesamt ${a.r.koeff} Moleküle`, { s: 14, f: LEISE, a: "end" });
  if (a.r.koeff > 1) s += T(W / 2, H - 14, `${a.r.koeff} getrennte ${a.r.ladung ? "Ionen" : "Moleküle"} – die große Zahl davor zählt Teilchen`, { s: 14, f: "#0e6b73" });
  if (ausn) s += T(W / 2, H - (a.r.koeff > 1 ? 34 : 14), "Ohne freie Elektronenpaare: Das einfache Bindungsmodell reicht hier nicht.", { s: 13, f: VIOLETT, w: 500 });
  return s;
}

function ionKugel(x, y, r, sym, q, tok, ion = "ion") {
  const e = E[sym] || { farbe: "#6bb6c8" };
  return `<g data-tok="${tok}" data-ion="${ion}"${z.tok !== null && tok !== z.tok ? ' opacity=".32"' : ""}>` + C(x, y, r, `url(#${gid(e.farbe)})`, `filter="url(#sch)" stroke="rgba(23,38,43,.25)"`) + T(x, y + r * .3, sym, { s: r * .8, f: hell(e.farbe) > .55 ? TINTE : "#fff", w: 700, k: "sg" }) +
    C(x + r * .78, y - r * .78, r * .36, q > 0 ? "#2f6fd6" : ROT, 'stroke="#fff" stroke-width="2"') + T(x + r * .78, y - r * .78 + r * .13, (Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "−"), { s: r * .36, f: "#fff", w: 700 }) + "</g>";
}
function ionGruppe(x, y, w, h, f, q, tok, ion = "ion") {
  return `<g data-tok="${tok}" data-ion="${ion}"${z.tok !== null && tok !== z.tok ? ' opacity=".32"' : ""}><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="#dfeaf0" stroke="rgba(23,38,43,.3)" filter="url(#sch)"/>` + fSvg(x, y + h * .14, f, h * .42, TINTE) +
    C(x + w / 2 - h * .1, y - h * .42, h * .24, q > 0 ? "#2f6fd6" : ROT, 'stroke="#fff" stroke-width="2"') + T(x + w / 2 - h * .1, y - h * .42 + h * .09, (Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "−"), { s: h * .26, f: "#fff", w: 700 }) + "</g>";
}
function zeichneSalz(a, W, H) {
  const { kat, an } = a.ionen, nk = Math.min(kat.n, 6), na = Math.min(an.n, 6), spalten = Math.max(nk, na), eng = H < 430;
  const r = eng ? Math.min(40, (W - 40) / (nk + na) / 2.7, (H - 180) / 2.4) : Math.min(54, (W - 80) / spalten / 2.6, (H - 250) / 6.05), farben = [kat.sym, an.f].map(s => (E[s] || { farbe: "#6bb6c8" }).farbe);
  let s = verlauf(farben);
  // Gitter angedeutet
  for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) s += C(30 + i * (W - 60) / 13, 40 + j * (H - 200) / 6, 3.2, (i + j) % 2 ? "#e2403a" : "#2f6fd6", 'opacity=".09"');
  const y1 = eng ? 24 + r * 1.2 : 64 + r * 1.4, y2 = eng ? y1 : y1 + r * 3.1, gapX = r * 2.7;
  const reihe = (n, y, mal, seite) => Array.from({ length: n }, (_, i) => eng ? W / 2 + ((seite < 0 ? i : nk + i) - (nk + na - 1) / 2) * gapX : W / 2 + (i - (n - 1) / 2) * gapX).map(x => mal(x, y)).join("");
  s += reihe(nk, y1, (x, y) => kat.sym === "NH4" ? ionGruppe(x, y, r * 2.3, r * 1.3, "NH4", 1, kat.toks[0], "kat") : ionKugel(x, y, r * .82, kat.sym, kat.q, kat.toks[0], "kat"), -1);
  s += reihe(na, y2, (x, y) => an.gruppe ? ionGruppe(x, y, r * 2.4, r * 1.3, an.f, an.q, an.toks[0], "an") : ionKugel(x, y, r * 1.05, an.f, an.q, an.toks[0], "an"), 1);
  if (kat.n > 6) s += T(W - 30, y1 + 6, `× ${kat.n}`, { s: 16, a: "end" });
  if (an.n > 6) s += T(W - 30, y2 + 6, `× ${an.n}`, { s: 16, a: "end" });
  if (!eng) s += T(W / 2, y1 + r * 1.45, kat.sym === "NH4" ? "Molekülion" : `${E[kat.sym].name} gibt ${kat.q} Elektron${kat.q > 1 ? "en" : ""} ab`, { s: 13, f: LEISE, w: 500 });
  if (!eng) s += T(W / 2, y2 + r * 1.55, an.gruppe ? `${an.name}: Molekülion, bleibt zusammen` : `${E[an.f].name} nimmt ${-an.q} Elektron${an.q < -1 ? "en" : ""} auf`, { s: 13, f: LEISE, w: 500 });
  // Waage
  const plus = a.ladungPlus, minus = a.ladungMinus, diff = a.geladenesSalz ? 0 : plus - minus - a.r.ladung, kipp = Math.max(-16, Math.min(16, diff * 6)), cx = W / 2, cy = eng ? y2 + r * 1.3 + 30 : y2 + r * 1.55 + 70, bl = Math.min(170, W * .3), ok = diff === 0 && !a.geladenesSalz;
  const farbe = ok ? GRUEN : ROT, w = kipp * Math.PI / 180, lx = cx - bl * Math.cos(w), ly = cy + bl * Math.sin(w), rx = cx + bl * Math.cos(w), ry = cy - bl * Math.sin(w);
  s += `<path d="M${cx - 26} ${cy + 74} h52 l-18 -74 h-16 z" fill="#c9d1cf"/>` + L(lx, ly, rx, ry, TINTE, 5) + C(cx, cy, 7, TINTE);
  const schale = (x, y, txt, f) => L(x, y, x - 30, y + 34, LEISE, 1.5) + L(x, y, x + 30, y + 34, LEISE, 1.5) + `<path d="M${x - 40} ${y + 34} h80 a40 14 0 0 1 -80 0z" fill="#fff" stroke="${f}" stroke-width="2.5"/>` + T(x, y + 56, txt, { s: 18, f, w: 700, k: "mono" });
  s += schale(lx, ly, `+${plus}`, "#2f6fd6") + schale(rx, ry, `−${minus}`, ROT);
  s += T(cx, cy + 100, ok ? "Ladungen ausgeglichen" : a.geladenesSalz ? "Die Ionen gleichen sich aus – nach außen bleibt ein Salz neutral" : `Es ${Math.abs(diff) > 1 ? "fehlen" : "fehlt"} ${Math.abs(diff)} ${diff > 0 ? "negative" : "positive"} Ladung${Math.abs(diff) > 1 ? "en" : ""}`, { s: 15, f: farbe, w: 700 });
  return s;
}
function zeichneSonst(a, W, H) {
  const cx = W / 2, cy = H / 2;
  if (a.typ === "metall") {
    const e = E[a.metall.sym], k = Math.min(1, (W - 16) / 472, (H - 56) / 196), ccy = H / 2 - 20;   // Gitter 472 × 196, Platz für zwei Zeilen darunter
    let s = verlauf([e.farbe]) + `<g transform="translate(${(W / 2).toFixed(1)} ${ccy.toFixed(1)}) scale(${k.toFixed(3)}) translate(${-(cx + 16)} ${-(cy + 15)})">`;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = cx + (i - 2.5) * 74 + (j % 2) * 37, y = cy - 50 + j * 64; s += `<g data-tok="${a.metall.tok}">` + C(x, y, 30, `url(#${gid(e.farbe)})`, 'filter="url(#sch)"') + T(x, y + 9, a.metall.sym, { s: 24, f: "#fff", w: 700, k: "sg" }) + "</g>"; }
    for (let k2 = 0; k2 < 26; k2++) s += C(cx - 220 + (k2 * 97 % 440), cy - 80 + (k2 * 53 % 190), 3.5, "#2f6fd6", 'opacity=".55"');
    const ty = ccy + 98 * k + 26;
    return s + "</g>" + (W < 520 ? T(cx, ty, "Metallgitter: Atomrümpfe und", { s: 14, f: LEISE, w: 500 }) + T(cx, ty + 18, "frei bewegliche Elektronen", { s: 14, f: LEISE, w: 500 }) : T(cx, ty, "Metallgitter: Atomrümpfe und frei bewegliche Elektronen", { s: 14, f: LEISE, w: 500 }));
  }
  const kn = Math.min(Math.max(1, a.r.koeff), 4), kx = (j, d) => cx + (j - (kn - 1) / 2) * d;
  if (a.typ === "ion") { const i = a.ionen[0], e = E[i.sym], ri = Math.min(70, (W - 32) / kn / 2.5), name = e.art === "m" ? e.name : i.q > 0 ? "Wasserstoff" : e.anName || e.name; let s = verlauf([e.farbe]); for (let j = 0; j < kn; j++) s += ionKugel(kx(j, ri * 2.5), cy - 20, ri, i.sym, i.q, i.tok); return s + T(cx, cy + 90, `${name}-Ion: Elektron${Math.abs(i.q) > 1 ? "en" : ""} ${i.q > 0 ? "abgegeben" : "aufgenommen"}`, { s: 15, f: LEISE, w: 500 }) + (a.r.koeff > 4 ? T(W - 16, cy + 60, `× ${a.r.koeff}`, { s: 16, a: "end" }) : ""); }
  if (a.typ === "molion") { const gw = Math.min(220, (W - 32) / kn - 14); let s = verlauf(["#6bb6c8"]); for (let j = 0; j < kn; j++) s += ionGruppe(kx(j, gw + 14), cy - 10, gw, gw / 2, a.molion.f, a.molion.q, a.molion.toks[0]); return s + T(cx, cy + 90, "Molekülion: Die Atome bleiben als Gruppe zusammen", { s: 15, f: LEISE, w: 500 }) + (a.r.koeff > 4 ? T(W - 16, cy + 60, `× ${a.r.koeff}`, { s: 16, a: "end" }) : ""); }
  if (a.typ === "edelgas" && a.atome) { const sym = a.atome[0].sym, e = E[sym], n = Math.min(a.r.anz[sym] * Math.max(1, a.r.koeff), 5), k = Math.min(1, (W - 16) / (136 * (n - 1) + 120)), egW = sym === "He" ? [90] : [0, 90, 180, 270]; let s = verlauf([e.farbe]) + `<g transform="translate(${cx} ${cy}) scale(${k.toFixed(3)}) translate(${-cx} ${-cy})">`; for (let i = 0; i < n; i++) { const ax = cx + (i - (n - 1) / 2) * 136; s += `<g data-tok="${a.atome[0].tok}">` + C(ax, cy, 38, `url(#${gid(e.farbe)})`, 'filter="url(#sch)" stroke="rgba(23,38,43,.25)"') + T(ax, cy + 11, sym, { s: 30, w: 700, k: "sg" }) + egW.map(wg => kugelPaar(ax, cy, 38, wg, 110)).join("") + "</g>"; } return s + "</g>" + T(cx, cy + 92, "volle Außenschale: nur Elektronenpaare, keine ungepaarten Elektronen", { s: 14.5, f: LEISE, w: 500 }); }
  if (a.typ === "leer") return T(cx, cy, "Tippe oben eine Formel ein – oder wähle rechts ein Element.", { s: 17, f: LEISE, w: 500 });
  return T(cx, cy - 10, a.typ === "fehler" ? "Die Eingabe ist noch keine Formel." : "Hier kann das Modell nichts zeigen.", { s: 18, f: a.typ === "fehler" ? ROT : LEISE, w: 600 }) + T(cx, cy + 20, "Die markierte Stelle oben erklärt, warum.", { s: 14, f: LEISE, w: 500 });
}

/* ---------- Szenen ---------- */
const SZ = {
  wasser: f => `<rect width="320" height="150" fill="#e8f2f6"/><path d="M118 34 h84 l-10 96 h-64z" fill="#fff" stroke="#17262b" stroke-width="2.5"/><path d="M123 68 h74 l-7 60 h-60z" fill="#8ec9e8"/>${[0, 1, 2].map(i => `<circle cx="${140 + i * 18}" cy="${96 + (i % 2) * 12}" r="3" fill="#fff" opacity=".8"/>`).join("")}`,
  sprudel: f => `<rect width="320" height="150" fill="#e8f2f6"/><path d="M146 16 h28 v18 q16 10 16 28 v74 h-60 v-74 q0 -18 16 -28z" fill="#cfe9df" stroke="#17262b" stroke-width="2.5"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${140 + (i * 37) % 42}" cy="${70 + (i * 23) % 60}" r="${2 + i % 3}" fill="#fff" stroke="#6aa" stroke-width="1"/>`).join("")}`,
  herd: f => `<rect width="320" height="150" fill="#f2ede6"/><rect x="70" y="104" width="180" height="16" rx="4" fill="#3b4148"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${110 + i * 16} 104 q-8 -20 0 -34 q8 14 0 34z" fill="#4f8de8" opacity=".85"/>`).join("")}`,
  salz: f => `<rect width="320" height="150" fill="#f2ede6"/><path d="M136 40 q24 -18 48 0 v80 h-48z" fill="#fff" stroke="#17262b" stroke-width="2.5"/>${[0, 1, 2].map(i => `<circle cx="${148 + i * 12}" cy="38" r="2" fill="#17262b"/>`).join("")}${Array.from({ length: 14 }, (_, i) => `<rect x="${110 + (i * 29) % 100}" y="${126 + (i % 3) * 5}" width="4" height="4" fill="#fff" stroke="#bbb" stroke-width=".6"/>`).join("")}`,
  rost: f => `<rect width="320" height="150" fill="#efe8e2"/><rect x="70" y="72" width="170" height="12" rx="3" fill="#8a8f96"/><path d="M240 66 h16 v24 h-16z" fill="#8a8f96"/><path d="M70 72 l-18 6 18 6z" fill="#8a8f96"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="${84 + i * 15}" cy="${76 + (i % 3) * 3}" r="${4 + i % 3}" fill="#b5541f" opacity=".85"/>`).join("")}`,
  ballon: f => `<rect width="320" height="150" fill="#e8f2f6"/><ellipse cx="160" cy="60" rx="34" ry="42" fill="#f08a8a" stroke="#17262b" stroke-width="2.5"/><path d="M160 102 q-8 20 4 40" fill="none" stroke="#17262b" stroke-width="1.5"/>`,
  kalk: f => `<rect width="320" height="150" fill="#f2ede6"/><rect x="110" y="64" width="100" height="26" rx="6" fill="#fff" stroke="#17262b" stroke-width="2.5" transform="rotate(-8 160 77)"/><path d="M40 140 l40 -56 30 30 40 -46 60 72z" fill="#e6e1d6" stroke="#b9b2a2" stroke-width="2"/>`,
  zucker: f => `<rect width="320" height="150" fill="#f2ede6"/>${[[120, 80], [156, 80], [138, 50]].map(([x, y]) => `<rect x="${x}" y="${y}" width="34" height="30" rx="3" fill="#fff" stroke="#17262b" stroke-width="2"/>`).join("")}`,
  reiniger: f => `<rect width="320" height="150" fill="#e8f2f6"/><path d="M140 44 h40 v86 h-40z" fill="#9fd0e8" stroke="#17262b" stroke-width="2.5"/><path d="M146 44 v-14 h22 l14 8 -6 6z" fill="#fff" stroke="#17262b" stroke-width="2"/>`,
  melder: f => `<rect width="320" height="150" fill="#f2ede6"/><rect width="320" height="10" fill="#e0dacf"/><ellipse cx="160" cy="36" rx="56" ry="16" fill="#fff" stroke="#17262b" stroke-width="2.5"/><ellipse cx="160" cy="30" rx="34" ry="9" fill="#e8f2f6" stroke="#17262b" stroke-width="2"/><circle cx="198" cy="38" r="3.5" fill="#d23c32"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${100 + (i * 37) % 120}" cy="${76 + (i * 29) % 56}" r="${3 + i % 2}" fill="#9aa4aa" opacity=".6"/>`).join("")}`,
  atmen: f => `<rect width="320" height="150" fill="#e8f2f6"/><path d="M160 18 v44 M160 62 l-14 -6 M160 62 l14 -6" fill="none" stroke="#17262b" stroke-width="5" stroke-linecap="round"/><path d="M148 58 q-52 -6 -58 40 q-2 32 24 34 q30 0 34 -36z" fill="#f4b8b0" stroke="#17262b" stroke-width="2.5"/><path d="M172 58 q52 -6 58 40 q2 32 -24 34 q-30 0 -34 -36z" fill="#f4b8b0" stroke="#17262b" stroke-width="2.5"/>${[[112, 96], [128, 112], [208, 96], [192, 112], [118, 78], [202, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" opacity=".85"/>`).join("")}`,
  luft: f => `<rect width="320" height="150" fill="#dcecf6"/>${[[90, 50, 36], [140, 44, 30], [210, 58, 40], [250, 100, 28]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.5}" ry="${r * .6}" fill="#fff" opacity=".9"/>`).join("")}${Array.from({ length: 12 }, (_, i) => `<circle cx="${30 + (i * 53) % 270}" cy="${96 + (i * 31) % 44}" r="3.5" fill="${i % 4 ? "#3d6fe0" : "#e2403a"}" opacity=".6"/>`).join("")}`,
  stein: f => `<rect width="320" height="150" fill="#f2ede6"/><path d="M70 122 l30 -46 34 12 24 -32 40 22 36 -10 24 54z" fill="#cfd2d6" stroke="#17262b" stroke-width="2.5" stroke-linejoin="round"/><path d="M100 76 l20 46 M158 56 l-4 66 M198 78 l-10 44" fill="none" stroke="#9aa4aa" stroke-width="1.5"/>`,
  obst: f => `<rect width="320" height="150" fill="#f2ede6"/><path d="M160 50 C120 32 98 64 106 96 C114 128 140 140 160 130 C180 140 206 128 214 96 C222 64 200 32 160 50z" fill="#d9605a" stroke="#17262b" stroke-width="2.5"/><path d="M160 50 q2 -16 12 -26" fill="none" stroke="#17262b" stroke-width="2.5" stroke-linecap="round"/><path d="M168 36 q16 -12 30 -2 q-14 12 -30 2z" fill="#7ec27a" stroke="#17262b" stroke-width="2"/>`,
  flamme: f => `<rect width="320" height="150" fill="#eef0ec"/><rect x="138" y="116" width="44" height="18" rx="4" fill="#3b4148"/><path d="M160 114 C126 98 128 62 160 22 C192 62 194 98 160 114z" fill="#f6b042" stroke="#17262b" stroke-width="2.5"/><path d="M160 112 C146 104 148 84 160 66 C172 84 174 104 160 112z" fill="#8ec9e8"/>`,
  saeure: f => `<rect width="320" height="150" fill="#f2ede6"/><circle cx="160" cy="76" r="54" fill="#f6e27a" stroke="#17262b" stroke-width="2.5"/><circle cx="160" cy="76" r="44" fill="#fbf0a8"/>${Array.from({ length: 8 }, (_, i) => `<line x1="160" y1="76" x2="${160 + 44 * Math.cos(i * Math.PI / 4)}" y2="${76 + 44 * Math.sin(i * Math.PI / 4)}" stroke="#f6e27a" stroke-width="3"/>`).join("")}<circle cx="160" cy="76" r="5" fill="#f6e27a"/>`,
  seife: f => `<rect width="320" height="150" fill="#e8f2f6"/><rect x="112" y="90" width="96" height="40" rx="12" fill="#cfe9df" stroke="#17262b" stroke-width="2.5"/>${[[136, 62, 18], [178, 46, 13], [194, 74, 9], [112, 76, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".6" stroke="#6aa" stroke-width="1.5"/>`).join("")}`,
  duenger: f => `<rect width="320" height="150" fill="#f2ede6"/><path d="M160 104 v-56" fill="none" stroke="#17262b" stroke-width="2.5" stroke-linecap="round"/><path d="M160 80 q-36 -4 -42 -34 q36 0 42 34z" fill="#7ec27a" stroke="#17262b" stroke-width="2"/><path d="M160 66 q34 -4 40 -32 q-34 0 -40 32z" fill="#7ec27a" stroke="#17262b" stroke-width="2"/><path d="M122 102 h76 l-8 34 h-60z" fill="#c8814a" stroke="#17262b" stroke-width="2.5" stroke-linejoin="round"/>`,
  leuchte: f => `<rect width="320" height="150" fill="#e8f2f6"/><rect x="56" y="34" width="208" height="84" rx="10" fill="#2b3036" stroke="#17262b" stroke-width="2.5"/><path d="M84 76 q20 -30 40 0 t40 0 t40 0 t28 0" fill="none" stroke="#ff6a3d" stroke-width="9" stroke-linecap="round"/><path d="M84 76 q20 -30 40 0 t40 0 t40 0 t28 0" fill="none" stroke="#ffd0b8" stroke-width="3" stroke-linecap="round"/>`,
  essig: f => `<rect width="320" height="150" fill="#f2ede6"/><path d="M148 20 h24 v26 q22 10 22 40 v44 q0 8 -8 8 h-52 q-8 0 -8 -8 v-44 q0 -30 22 -40z" fill="#fff" stroke="#17262b" stroke-width="2.5"/><path d="M126 86 h68 v44 q0 8 -8 8 h-52 q-8 0 -8 -8z" fill="#d9a85a"/><rect x="146" y="12" width="28" height="10" rx="3" fill="#8a8f96" stroke="#17262b" stroke-width="2"/><rect x="134" y="94" width="52" height="28" rx="4" fill="#fffbe8" stroke="#17262b" stroke-width="1.5"/>`,
  ei: f => `<rect width="320" height="150" fill="#f2ede6"/><ellipse cx="160" cy="84" rx="40" ry="52" fill="#fff" stroke="#17262b" stroke-width="2.5"/><path d="M112 74 q-10 -10 0 -20 t0 -20 M208 74 q10 -10 0 -20 t0 -20 M232 84 q-10 -10 0 -20 t0 -20" fill="none" stroke="#8aa84a" stroke-width="3" stroke-linecap="round"/>`,
  kristall: f => `<rect width="320" height="150" fill="#f2ede6"/>${[[132, 84, -8], [158, 82, 10], [184, 84, -4], [144, 62, 12], [172, 62, -10], [158, 42, 6]].map(([x, y, w]) => `<rect x="${x - 10}" y="${y - 10}" width="20" height="20" rx="2" fill="#fff" stroke="#17262b" stroke-width="2" transform="rotate(${w} ${x} ${y})"/>`).join("")}<path d="M96 98 h128 q-6 34 -64 34 t-64 -34z" fill="#e6e1d6" stroke="#17262b" stroke-width="2.5"/>`,
  niederschlag: f => `<rect width="320" height="150" fill="#e8f2f6"/><path d="M118 24 h84 l-6 106 h-72z" fill="#fff" stroke="#17262b" stroke-width="2.5" stroke-linejoin="round"/><path d="M122 52 h76 l-4 76 h-68z" fill="#cfe3ee"/><path d="M126 110 q34 -10 68 0 l-2 18 h-64z" fill="#fff" stroke="#9aa4aa" stroke-width="1.5"/>${[[142, 80], [168, 92], [152, 100], [178, 72], [190, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff" stroke="#9aa4aa" stroke-width="1"/>`).join("")}`,
  flasche: (f, ok, q) => `<rect width="320" height="150" fill="#eef0ec"/><path d="M146 18 h28 v30 l26 50 q6 26 -20 32 h-40 q-26 -6 -20 -32 l26 -50z" fill="#fff" stroke="#17262b" stroke-width="2.5"/><path d="M128 100 q32 8 64 0 l6 12 q0 18 -18 18 h-40 q-18 0 -18 -18z" fill="${ok ? "#9fd8c0" : "#e8e8e8"}"/><rect x="128" y="64" width="64" height="26" rx="4" fill="#fffbe8" stroke="#17262b" stroke-width="1.5"/>${ok ? fSvg(160, 83, f, 15, TINTE, q) : `<text x="160" y="84" text-anchor="middle" font-size="18" font-weight="700" fill="${ROT}">?</text>`}`
};
const SZT = {
  wasser: "In jedem Tropfen stecken unvorstellbar viele H2O-Moleküle.", sprudel: "Die Bläschen im Sprudel sind Kohlenstoffdioxid.", herd: "Gas aus dem Herd oder der Gasflasche verbrennt mit blauer Flamme.",
  salz: "Kochsalz besteht aus Ionen. Jedes Körnchen ist ein winziger Kristall.", rost: "Rost entsteht, wenn Eisen mit Sauerstoff und Wasser reagiert.", ballon: "Helium ist leichter als Luft – der Ballon steigt.",
  kalk: "Kreide, Marmor und Kalkstein enthalten Calciumcarbonat.", zucker: "Traubenzucker liefert dem Körper schnell Energie.", reiniger: "Ammoniak steckt in manchen Glasreinigern.", flasche: "",
  kristall: "Salze bestehen aus Ionen, die in einem Gitter angeordnet sind. Jedes Körnchen ist ein winziger Kristall.", niederschlag: "Viele Salze fallen als Niederschlag aus, wenn sie sich kaum in Wasser lösen.",
  melder: "CO-Melder warnen vor dem giftigen, geruchlosen Gas.", atmen: "Beim Einatmen gelangt Sauerstoff in die Lunge und von dort ins Blut.", luft: "In der Luft schweben die Teilchen der Gase einzeln oder als kleine Moleküle.",
  stein: "Viele Gesteine und Mineralien bestehen aus Verbindungen von Metallen mit Sauerstoff.", obst: "Ethen lässt Früchte reifen – eine reife Banane gibt es ab.", flamme: "Ethin (Acetylen) brennt mit sehr heißer Flamme und wird zum Schweißen genutzt.",
  saeure: "Saure Lösungen wie Zitronensaft enthalten Oxonium-Ionen.", seife: "Seifenlauge und andere Laugen enthalten Hydroxid-Ionen.", duenger: "Dünger versorgen Pflanzen mit Stickstoff.",
  leuchte: "Neon glüht in Leuchtröhren rotorange.", essig: "Essig enthält Essigsäure – sie macht ihn sauer.", ei: "Faule Eier riechen nach Schwefelwasserstoff."
};
function szene(a) {
  const st = a.stoff, gut = ["gruen", "violett"].includes(a.status), art = st && SZ[st[1]] ? st[1] : "flasche";
  const f = FW.formelText(a.r.anz || {}, 0);   // Ladung getrennt: fSvg setzt sie hochgestellt
  $("szene").innerHTML = `<svg viewBox="0 0 320 150" role="img">${SZ[art](f, gut, a.r.ladung || 0)}</svg>`;
  let satz;
  if (st) satz = `<b>${esc(st[0])}.</b> ${satzHtml((FW.STOFFTEXT[a.key] || SZT[art]) || "Diesen Stoff gibt es wirklich.")}`;
  else if (a.status === "gruen") satz = "Die Formel geht auf. Ob es den Stoff wirklich gibt und wie er heißt, sagt das Modell nicht.";
  else if (a.status === "leer") satz = "Hier erscheint der Stoff zu deiner Formel.";
  else satz = "Einen Stoff mit dieser Formel kann es so nicht geben.";
  $("szene-satz").innerHTML = satz;
}

/* ---------- Herleitung („Wie komme ich darauf?“) ---------- */
function atomKurzInfo(sym) {
  const e = E[sym]; if (!e) return "";
  if (e.art === "nm") {
    const fp = Math.floor(((e.ae || 0) - e.arme) / 2);
    return `${e.hg ? `HG ${e.hg} (${e.ae} Außenelektronen) → ` : ""}${fp ? `${fp} freie${fp === 1 ? "s" : ""} Paar${fp === 1 ? "" : "e"} + ` : ""}${e.arme} ungepaarte${e.arme === 1 ? "s" : ""} e⁻ → ${e.arme} Bindung${e.arme === 1 ? "" : "en"}`;
  }
  if (e.art === "eg") return `HG VIII (${e.ae} Außenelektronen) → volle Schale, 0 ungepaarte e⁻`;
  return e.hg ? `HG ${e.hg} (${e.ae} Außenelektron${e.ae > 1 ? "en" : ""}) → gibt ${e.kat.join(" oder ")} e⁻ ab → ${e.kat.map(k => sym + FW.hoch(k)).join("/")}` : `Nebengruppe → bildet ${e.kat.map(k => sym + FW.hoch(k)).join(" oder ")}-Ionen`;
}
function lewisMini(sym) {
  const e = E[sym]; if (!e) return "";
  const fp = e.art === "eg" ? (e.ae / 2) : e.art === "nm" ? Math.floor(((e.ae || 0) - e.arme) / 2) : 0;
  const ung = e.art === "nm" ? e.arme : 0;
  const pos = [[17, 4, true], [30, 17, false], [17, 30, true], [4, 17, false]];   // oben, rechts, unten, links
  let g = "";
  for (let i = 0; i < Math.min(4, fp + ung); i++) {
    const [x, y, horiz] = pos[i];
    if (i < fp) g += horiz ? `<line x1="${x - 4.5}" y1="${y}" x2="${x + 4.5}" y2="${y}" stroke="#9de1e6" stroke-width="2" stroke-linecap="round"/>` : `<line x1="${x}" y1="${y - 4.5}" x2="${x}" y2="${y + 4.5}" stroke="#9de1e6" stroke-width="2" stroke-linecap="round"/>`;
    else g += `<circle cx="${x}" cy="${y}" r="2.2" fill="#ffd27a"/>`;
  }
  return `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">${g}<text x="17" y="21.5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="IBM Plex Mono,monospace">${sym}</text></svg>`;
}
function herleitungHtml(a) {
  if (!["molekuel", "salz", "edelgas", "ion", "ausnahme"].includes(a.typ)) return "";
  const syms = Object.keys(a.r.anz || {}).filter(s => E[s]);
  if (!syms.length) return "";
  let body = "";
  if (a.typ === "molekuel" || a.typ === "ausnahme") {
    const chips = syms.map(s => {
      const e = E[s], fp = Math.floor(((e.ae || 0) - e.arme) / 2);
      return `<span class="hl-chip">${lewisMini(s)}<span><b>${s}</b> (HG ${e.hg}): ${e.ae} e⁻ = ${fp ? `${fp} Paar${fp > 1 ? "e" : ""} + ` : ""}${e.arme} ungepaart</span></span>`;
    }).join("");
    const schwerZahl = (a.atome || []).filter(x => x.sym !== "H").length;
    body = `<p class="hl-schritt"><b>1. Aus dem Periodensystem (Hauptgruppe = Außenelektronen):</b> Erst alle Elektronenpaare bilden, die übrigen sind ungepaart (gelbe Punkte).</p><div class="herleitung-atome">${chips}</div>` +
      `<p class="hl-schritt"><b>2. Ungepaarte Elektronen paaren:</b> Je 2 ungepaarte Elektronen bilden 1 Elektronenpaarbindung. Bleiben zwischen zwei Atomen weitere ungepaarte Elektronen, entstehen Doppel- oder Dreifachbindungen.${a.r.ladung ? ` Ladung ${a.r.ladung > 0 ? "+" : "−"} verändert die Elektronenzahl entsprechend.` : ""}</p>` +
      (schwerZahl >= 3 ? `<p class="hl-schritt"><b>Hinweis:</b> Die Hauptgruppe legt die Zahl der Bindungen je Atom fest – bei größeren Molekülen gibt es oft mehrere mögliche Verknüpfungen (Isomere).</p>` : "");
  } else if (a.typ === "salz" && a.ionen) {
    const { kat, an } = a.ionen, ek = E[kat.sym], ea = E[an.f];
    body = `<p class="hl-schritt"><b>1. Positives Ion:</b> ${ek ? `${ek.name} (${ek.hg ? `Hauptgruppe ${ek.hg}, ${ek.ae} Außenelektron${ek.ae > 1 ? "en" : ""}` : "Nebengruppe"}) gibt ${kat.q} e⁻ ab → ${kat.sym}${FW.hoch(kat.q)}.` : `${kat.name}-Ion ${kat.sym}${FW.hoch(kat.q)} bleibt als Gruppe zusammen.`}</p>` +
      `<p class="hl-schritt"><b>2. Negatives Ion:</b> ${an.gruppe ? `${an.name}-Ion (${an.f}${FW.hoch(an.q)}) ist ein Molekülion und bleibt als Gruppe zusammen.` : `${ea.name} (Hauptgruppe ${ea.hg}, ${ea.ae} Außenelektronen) nimmt ${Math.abs(an.q)} e⁻ bis zur vollen Schale (8 e⁻) auf → ${an.f}${FW.hoch(an.q)}.`}</p>` +
      `<p class="hl-schritt"><b>3. Ladungsausgleich:</b> Anzahl der Ionen so wählen, dass die Summe aus + und − genau 0 ergibt (kleinstes Verhältnis).</p>`;
  } else if (a.typ === "edelgas") {
    const s = syms[0], e = E[s];
    body = `<div class="herleitung-atome"><span class="hl-chip">${lewisMini(s)}<span><b>${s}</b> (HG VIII): ${e.ae} Außenelektronen = volle Schale</span></span></div><p class="hl-schritt">Weil alle Außenelektronen schon gepaart sind, gibt es keine ungepaarten Elektronen für Bindungen.</p>`;
  } else if (a.typ === "ion" && a.ionen) {
    const i = a.ionen[0], e = E[i.sym];
    body = `<p class="hl-schritt">${e.hg ? `<b>Hauptgruppe ${e.hg}</b> → ${e.ae} Außenelektron${e.ae > 1 ? "en" : ""}. ` : ""}${e.art === "m" ? `Metalle erreichen die Edelgaskonfiguration, indem sie Außenelektronen abgeben.` : `Nichtmetalle füllen ihre Außenschale durch Elektronenaufnahme auf (bei H⁺ wird das einzige Elektron abgegeben).`}</p>`;
  }
  return `<details class="herleitung"${z.herleitung ? " open" : ""}><summary>Wie komme ich darauf?</summary><div class="herleitung-body">${body}</div></details>`;
}

/* ---------- Anzeige ---------- */
const STATUS = { gruen: "✓ geht auf", rot: "✗ geht nicht auf", orange: "! kürzen", violett: "gibt es · Modell reicht nicht", grau: "? offen", leer: "" };
function anzeigen() {
  const a = FW.pruefen(z.text), r = a.r;
  if (z.tok !== null && !r.toks[z.tok]) z.tok = null;
  if (z.ion && !(["kat", "an"].includes(z.ion) ? a.typ === "salz" && a.ionen : ["ion", "molion"].includes(a.typ))) z.ion = null;
  if (z.tok === null) z.ion = null;
  const ionToks = !z.ion ? null : z.ion === "ion" ? r.toks.map(t => t.id) : a.ionen[z.ion].toks;   // ganze Ionengruppe gewählt
  // Spiegel: jedes Zeichen in der Farbe seines Atoms
  $("spiegel").innerHTML = r.Z.map(c => {
    const tok = c.tok !== undefined ? r.toks[c.tok] : null, farbe = tok && (c.k === "el" || c.k === "idx" || c.k === "warn") ? tinte(tok.sym) : null;
    const kl = [c.k === "fehler" ? "fehler" : "", c.k === "warn" || c.warn ? "warn" : "", c.k === "koeff" ? "koeff" : "", c.k === "lad" ? "lad" : "", c.k === "klammer" ? "klammer" : "", tok && (ionToks ? ionToks.includes(tok.id) : z.tok === tok.id) ? "gewaehlt" : ""].filter(Boolean).join(" ");
    return `<span${kl ? ` class="${kl}"` : ""}${farbe ? ` style="color:${farbe}"` : ""}>${esc(c.c)}</span>`;
  }).join("");
  $("spiegel").scrollLeft = $("formel").scrollLeft;
  const schreib = a.status === "gruen" && r.warn.length;
  $("status").dataset.s = a.typ === "fehler" ? "rot" : schreib ? "orange" : a.status;
  const metallIdx = a.typ === "metall" && a.status === "orange";
  const lang = a.typ === "fehler" ? "Eingabe prüfen" : schreib ? "✓ geht auf · Schreibweise!" : metallIdx ? "! ohne Index schreiben" : STATUS[a.status] || "";
  const kurz = a.typ === "fehler" ? "✗ Eingabe" : schreib ? "✓ Schreibweise" : metallIdx ? "! Index" : { gruen: "✓ geht auf", rot: "✗ geht nicht", orange: "! kürzen", violett: "Ausnahme", grau: "? offen", leer: "" }[a.status] || "";
  $("status").innerHTML = `<span class="lang">${lang}</span><span class="kurz">${kurz}</span>`;
  // Auswahl
  const t = z.tok !== null ? r.toks[z.tok] : null;
  $("auswahl").hidden = !t;
  const stufe = n => `<span class="stufe"><button type="button" data-st="-1" aria-label="weniger">−</button><output>${n}</output><button type="button" data-st="1" aria-label="mehr">+</button></span>`;
  const ladTxt = q => `Ladung ${Math.abs(q)}${q > 0 ? "+" : "−"}`;
  if (t && z.ion) {
    let f, q, name, n;
    if (z.ion === "kat" || z.ion === "an") { const I = a.ionen[z.ion]; f = z.ion === "kat" ? I.sym : I.f; q = I.q; name = I.name; n = I.n; }
    else if (a.typ === "molion") { f = a.molion.f; q = a.molion.q; name = a.molion.name; n = Math.max(1, r.koeff); }
    else { const i = a.ionen[0], e = E[i.sym]; f = i.sym; q = i.q; name = e.art === "m" ? e.name : q > 0 ? "Wasserstoff" : e.anName || e.name; n = Math.max(1, r.koeff); }
    $("auswahl").innerHTML = `<span><b>${fHtml(f)}<sup>${Math.abs(q) > 1 ? Math.abs(q) : ""}${q > 0 ? "+" : "−"}</sup></b> ${name}-Ion · ${ladTxt(q)}</span>${stufe(n)}`;
  } else if (t) { const e = E[t.sym]; $("auswahl").innerHTML = `<span><b style="color:${tinte(t.sym)}">${t.sym}</b> ${e.name} · ${atomKurzInfo(t.sym)} · <a class="pse" href="https://hinnerk-1.github.io/periodensystem/#${t.sym}" target="_blank" rel="noopener">im Periodensystem ↗</a></span><span class="stufe"><button type="button" data-st="-1" aria-label="weniger">−</button><output>${t.n}</output><button type="button" data-st="1" aria-label="mehr">+</button></span>`; }
  // Modell
  const sys = $("sys"), rc = sys.getBoundingClientRect(), W = Math.max(280, Math.round(rc.width)), H = Math.max(240, Math.round(rc.height));
  sys.setAttribute("viewBox", `0 0 ${W} ${H}`);
  sys.innerHTML = (a.typ === "molekuel" || a.typ === "ausnahme") && a.atome ? zeichneMolekuel(a, W, H) : a.typ === "salz" && a.ionen ? zeichneSalz(a, W, H) : zeichneSonst(a, W, H);
  const OHNE = { salz: "Salze bestehen aus Ionen in einem Gitter – es gibt keine Elektronenpaarbindungen zwischen einzelnen Teilchen.", metall: "Metalle bilden ein Gitter aus Atomen – es gibt keine Moleküle mit Valenzstrichen.", edelgas: "Edelgas-Atome haben eine volle Außenschale und keine Elektronenpaarbindungen.", ion: "Ein einzelnes Ion hat keine Bindungen, die man als Valenzstriche zeichnen könnte.", molion: "Das Modell zeigt dieses Molekülion als Gruppe – das einfache Bindungsmodell reicht hier nicht." };
  const keine = OHNE[a.typ] || "";
  $("ansicht").querySelectorAll("button").forEach(b => { b.disabled = !!keine; b.title = keine; });
  $("ansicht-hinweis").textContent = keine; $("ansicht-hinweis").hidden = !keine;
  $("tipp").hidden = !(a.atome || a.ionen || a.metall || a.molion);
  // Werte
  const f = r.text.trim() ? fHtml(r.text.trim()) : "–";
  let w = [["Formel", `<span class="f">${f}</span>`]];
  if (a.typ === "salz" && a.ionen) w.push(["Ionen", `${r.koeff > 1 ? `${r.koeff} × (` : ""}${a.ionen.kat.n} ${a.ionen.kat.sym === "NH4" ? "NH<sub>4</sub>" : a.ionen.kat.sym}<sup>${a.ionen.kat.q > 1 ? a.ionen.kat.q : ""}+</sup> · ${a.ionen.an.n} ${fHtml(a.ionen.an.f)}<sup>${Math.abs(a.ionen.an.q) > 1 ? Math.abs(a.ionen.an.q) : ""}−</sup>${r.koeff > 1 ? ")" : ""}`], ["Ladungen", `+${a.ladungPlus} / −${a.ladungMinus}`]);
  else if (a.typ === "edelgas" && a.atome) w.push(["Atome", String((r.anz[a.atome[0].sym] || 1) * Math.max(1, r.koeff))], ["Bindungen", "0 (volle Schale)"]);
  else if (a.atome && a.geruest) {
    const bind = a.bindungen ?? 0, frei = a.freiSumme ?? 0;
    w.push(["Atome", String(a.atome.length * Math.max(1, r.koeff))], frei ? ["Bindungen / frei", `${bind} · <span class="rot-zahl">${frei} ungepaart</span>`] : ["Bindungen (e⁻-Paare)", String(bind)]);
  }
  else w.push(["Art", { metall: "Metall", ion: "Ion", molion: "Molekülion", edelgas: "Edelgas", fehler: "–", leer: "–", neutral: "–" }[a.typ] || "–"], ["", ""]);
  w.push(["Stoff", a.stoff ? esc(a.stoff[0]) : a.status === "gruen" ? "unbekannt" : "–"]);
  $("werte").innerHTML = w.slice(0, 4).map(([k, v]) => `<div><dt>${k}</dt><dd>${v || "&nbsp;"}</dd></div>`).join("");
  // Erklärung
  let h = a.satz ? `<p>${a.status === "gruen" ? "<b>Geht auf.</b> " : a.status === "rot" && a.typ !== "fehler" ? "<b>Geht nicht auf.</b> " : ""}${satzHtml(a.satz)}</p>` : "<p>Tippe eine Formel ein, zum Beispiel H2O.</p>";
  if (r.warn.length) h += `<p class="warnung">${r.warn.map(x => satzHtml(x.t)).join(" ")}</p>`;
  if (a.vorschlag && a.vorschlag.length) h += `<div class="vorschlaege">Meintest du ${a.vorschlag.map(v => `<button type="button" data-f="${esc(v)}">${fHtml(v)}</button>`).join("")}</div>`;
  h += herleitungHtml(a);
  $("erklaer").innerHTML = h;
  const det = $("erklaer").querySelector(".herleitung");
  if (det) det.addEventListener("toggle", () => { z.herleitung = det.open; });
  szene(a);
  history.replaceState(null, "", "#" + encodeURIComponent(z.text));
}

/* ---------- Bedienung ---------- */
const inp = $("formel");
const setze = (t, fokus) => { z.text = t; z.tok = null; z.ion = null; inp.value = t; anzeigen(); if (fokus) inp.focus(); };
inp.addEventListener("input", () => { z.text = inp.value; z.tok = null; z.ion = null; anzeigen(); });
inp.addEventListener("scroll", () => { $("spiegel").scrollLeft = inp.scrollLeft; });
inp.addEventListener("keyup", () => { $("spiegel").scrollLeft = inp.scrollLeft; });
$("ansicht").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; z.ansicht = b.dataset.v; $("ansicht").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); anzeigen(); });
$("sys").addEventListener("click", e => { const g = e.target.closest("[data-tok]"); const id = g ? +g.dataset.tok : null, ion = g && g.dataset.ion || null; const gleich = id === z.tok && ion === z.ion; z.tok = gleich ? null : id; z.ion = gleich ? null : ion; anzeigen(); });
$("erklaer").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) setze(b.dataset.f); });
// Anzahl des gewählten Elements ändern (im Text)
$("auswahl").addEventListener("click", e => {
  const b = e.target.closest("[data-st]"); if (!b) return; const r = FW.lesen(z.text), t = r.toks[z.tok]; if (!t) return;
  if (z.ion) {   // ganzes Ion: Anzahl im Salz bzw. Teilchenzahl davor
    const a = FW.pruefen(z.text), st = +b.dataset.st, ion = z.ion, vorn = r.koeff > 1 ? String(r.koeff) : "";
    let neu;
    if (ion === "kat" || ion === "an") {
      const { kat, an } = a.ionen, nk = kat.n + (ion === "kat" ? st : 0), na = an.n + (ion === "an" ? st : 0); if (nk < 1 || na < 1) return;
      neu = ladungText(vorn + FW.salzText(kat.sym, nk, an, na), r.ladung);
    } else { const k = Math.max(1, r.koeff) + st; if (k < 1) return; neu = (k > 1 ? k : "") + z.text.replace(/^\s*\d+\s*/, ""); }
    const a2 = FW.pruefen(neu);
    z.text = neu; inp.value = neu;
    z.tok = ion === "kat" || ion === "an" ? (a2.typ === "salz" && a2.ionen ? a2.ionen[ion].toks[0] : null) : 0; z.ion = z.tok === null ? null : ion;
    anzeigen(); return;
  }
  const n = t.n + +b.dataset.st, s = r.text, id = z.tok;
  const vor = s.slice(0, t.pos[1]), nach = s.slice(t.idx ? t.idx[1] : t.pos[1]);
  if (n < 1) { setze(s.slice(0, t.pos[0]) + nach); return; }
  z.text = vor + (n > 1 ? n : "") + nach; inp.value = z.text; z.tok = id; anzeigen();
});
// Baukasten
const KASTEN = ["H", "C", "N", "O", "F", "P", "S", "Cl", "Br", "I", "He", "Li", "Na", "K", "Mg", "Ca", "Al", "Fe", "Cu", "Zn", "Ag"];
$("kasten").innerHTML = KASTEN.map(s => { const e = E[s]; return `<button type="button" data-el="${s}" title="${e.name} – ${atomKurzInfo(s)}"><i style="background:${e.farbe}"></i><b style="color:${tinte(s)}">${s}</b><small>${e.art === "nm" ? `${e.arme} Bind.` : e.art === "m" ? e.kat.map(k => k + "+").join("/") : "0 Bind."}</small></button>`; }).join("");
const ladungTeilen = t => { const r = FW.lesen(t); const k = r.Z.findIndex(c => c.k === "lad"); let body = k >= 0 ? t.slice(0, k) : t; body = body.replace(/[\s^]+$/, ""); return { body, q: r.ladung }; };
const ladungText = (body, q) => q === 0 ? body : Math.abs(q) === 1 ? body + (q > 0 ? "+" : "-") : `${body} ${Math.abs(q)}${q > 0 ? "+" : "-"}`;
$("kasten").addEventListener("click", e => {
  const b = e.target.closest("[data-el]"); if (!b) return; const sym = b.dataset.el, { body, q } = ladungTeilen(z.text), r = FW.lesen(body), t = r.toks[r.toks.length - 1];
  let neu;
  if (t && t.sym === sym && (t.idx ? t.idx[1] : t.pos[1]) === body.length && !t.gruppe) neu = body.slice(0, t.pos[1]) + (t.n + 1);
  else neu = body + sym;
  setze(ladungText(neu, q));
});
$("werkzeug").addEventListener("click", e => {
  const b = e.target.closest("[data-w]"); if (!b) return; const w = b.dataset.w;
  if (w === "leer") return setze("", true);
  if (w === "zurueck") { const { body, q } = ladungTeilen(z.text); return setze(q ? body : z.text.slice(0, -1).replace(/[\s^]+$/, "")); }
  const { body, q } = ladungTeilen(z.text); setze(ladungText(body, q + (w === "plus" ? 1 : -1)));
});
$("beispiele").innerHTML = FW.BEISPIELE.map(f => `<button type="button" data-f="${esc(f)}">${fHtml(f)}</button>`).join("");
$("beispiele").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) setze(b.dataset.f); });

/* ---------- Stimmt das? ---------- */
const KARTEN = [
  ["Die 2 in H₂O und die 2 in 2 H₂O bedeuten dasselbe.", "<b>Nein.</b> Die kleine Zahl (Index) zählt Atome in einem Molekül, die große Zahl davor (Koeffizient) zählt ganze Moleküle. 2 H₂O sind zwei getrennte Wassermoleküle.", "2H2O"],
  ["Atome können sich mit beliebig vielen anderen verbinden – H₃O ist auch Wasser.", "<b>Nein.</b> Sauerstoff (HG VI) hat zwei freie Elektronenpaare und nur zwei ungepaarte Elektronen. Drei H-Atome bringen drei ungepaarte Elektronen mit: Eines bleibt ungepaart.", "H3O"],
  ["H₃O gibt es gar nicht.", "<b>Doch – mit Ladung.</b> Als H₃O⁺ (Oxonium-Ion) hat das O ein Elektron weniger und bildet drei Elektronenpaarbindungen plus ein freies Elektronenpaar. Es spielt bei Säuren eine große Rolle.", "H3O+"],
  ["Sauerstoff schreibt man einfach O.", "<b>Nicht als Stoff.</b> Ein einzelnes O-Atom hat zwei ungepaarte Elektronen. Sauerstoff kommt als O₂ vor, mit einer Doppelbindung.", "O"],
  ["NaCl ist ein Molekül aus einem Natrium und einem Chlor.", "<b>Nein.</b> Kochsalz besteht aus Ionen in einem Gitter. NaCl nennt nur das Verhältnis 1 : 1.", "NaCl"],
  ["Bei MgCl wird die Ladung von Magnesium einfach kleiner.", "<b>Nein.</b> Mg²⁺ bleibt Mg²⁺. Ausgleichen geht nur über die Anzahl: Es braucht zwei Cl⁻.", "MgCl"],
  ["Aluminium und Sauerstoff ergeben AlO.", "<b>Nein.</b> Al³⁺ und O²⁻: +3 gegen −2. Erst bei 2 : 3 (Al₂O₃) gleichen sich +6 und −6 aus.", "AlO"],
  ["Mg₂Cl₄ ist genauso richtig wie MgCl₂.", "<b>Fast.</b> Die Ladungen gehen auf, aber bei Salzen schreibt man das kleinste Verhältnis.", "Mg2Cl4"],
  ["In CO₂ hängen die Sauerstoff-Atome mit einfachen Strichen am C.", "<b>Nein.</b> C (HG IV) hat vier ungepaarte Elektronen, jedes O (HG VI) zwei: Es entstehen zwei Doppelbindungen (4 Elektronenpaarbindungen).", "CO2"],
  ["H₂O₂ ist ein Tippfehler für H₂O.", "<b>Nein.</b> Wasserstoffperoxid geht auf: O–O in der Mitte, an jedem O ein H. Das Modell prüft nach Regeln, nicht nach bekannten Namen.", "H2O2"]
];
$("karten").innerHTML = KARTEN.map(([q, a], i) => `<div class="k"><q>${q}</q><p id="l${i}" hidden>${a}</p><button type="button" data-k="${i}">Im Modell prüfen</button></div>`).join("");
$("karten").addEventListener("click", e => {
  const b = e.target.closest("[data-k]"); if (!b) return; const i = +b.dataset.k; $("l" + i).hidden = false; setze(KARTEN[i][2]);
  window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
});

// Start: Formel aus der Adresse (#H2O)
if (location.hash.length > 1) { try { z.text = decodeURIComponent(location.hash.slice(1)); } catch (_) { /* egal */ } }
inp.value = z.text;
anzeigen();
new ResizeObserver(() => anzeigen()).observe($("held"));
document.fonts?.ready.then(anzeigen);
}
