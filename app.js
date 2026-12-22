"use strict";
/* Oberfläche und Zeichnung */
{
const $ = id => document.getElementById(id);
const E = FW.E, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const z = { text: "H2O", ansicht: "kugel", tok: null, ion: null, herleitung: false };
const stationen = [
  {
    name: "Aufbau eines Moleküls",
    frage: "Was steckt in H₂O?",
    auftrag: "Tippe ein Atom an und finde das passende Zeichen in der Formel.",
    titel: "Wasser untersuchen",
    proben: [["H2O", "Wasser"], ["H2O2", "Wasserstoff\u00ADperoxid"]],
  },
  {
    name: "Bindungen",
    frage: "Wann entsteht eine Doppelbindung?",
    auftrag: "Vergleiche die Moleküle in der Valenzstrichansicht. Was bedeuten die parallelen Striche?",
    titel: "Bindungen vergleichen",
    ansicht: "strich",
    proben: [["CO2", "Zwei Doppelbindungen"], ["O2", "Eine Doppelbindung"], ["H2", "Eine Einfachbindung"]],
  },
  {
    name: "Index und Koeffizient",
    frage: "Was zählt die Zwei?",
    auftrag: "Wechsle zwischen den drei Formeln. Zähle erst die Moleküle und dann die Atome pro Molekül.",
    titel: "Zahlen vergleichen",
    proben: [["2H2O", "Zwei Wassermoleküle"], ["H2O", "Ein Wassermolekül"], ["H2O2", "Zwei O-Atome im Molekül"]],
  },
  {
    name: "Geladene Teilchen",
    frage: "Wie entsteht das Oxonium-Ion?",
    auftrag: "Wasser nimmt ein Proton auf: H₂O + H⁺ → H₃O⁺. Vergleiche die Bindungen und freien Elektronenpaare vor und nach der Protonenaufnahme.",
    titel: "Protonenaufnahme vergleichen",
    proben: [["H2O", "Wasser"], ["H3O+", "Oxonium-Ion"]],
  },
  {
    name: "Salze und Ladungsausgleich",
    frage: "Wann ist die Ladungswaage im Gleichgewicht?",
    auftrag: "Vergleiche die Ladungen. Ändere die Zahl der Chlorid-Ionen und beobachte die Waage.",
    titel: "Ionenverhältnisse vergleichen",
    proben: [["MgCl", "Ein Chlorid-Ion"], ["MgCl2", "Zwei Chlorid-Ionen"], ["NaCl", "Kochsalz"]],
  },
];
let station = 0;
const ROT = "#d23c32", VIOLETT = "#7a4fc4", GRUEN = "#1f8f5a", TINTE = "#17262b", LEISE = "#5b676b";

/* ---------- Hilfen ---------- */
const hell = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return (r * .299 + g * .587 + b * .114) / 255; };
const tinte = sym => { const f = E[sym] ? E[sym].farbe : "#555"; return hell(f) > .72 ? "#7d868c" : hell(f) > .6 ? "#8a6a00" : f; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const satzHtml = s => esc(s).replace(/([A-Z][a-z]?|\))(\d+)/g, "$1<sub>$2</sub>");
/* Formel typografisch setzen und die bereits gelesene Ladung beibehalten. */
function fHtml(formel) {
  const r = typeof formel === "string" ? FW.lesen(formel) : formel;
  const rumpf = r.Z.filter(c => c.k !== "lad").map(c =>
    c.k === "idx" ? `<sub>${esc(c.c)}</sub>` : esc(c.c)
  ).join("").trim();
  const ladung = r.ladung ? `<sup>${Math.abs(r.ladung) > 1 ? Math.abs(r.ladung) : ""}${r.ladung > 0 ? "+" : "−"}</sup>` : "";
  return rumpf + ladung;
}
const T = (x, y, s, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${(o.s || 14).toFixed(1)}" fill="${o.f || TINTE}" text-anchor="${o.a || "middle"}" font-weight="${o.w || 600}"${o.k ? ` class="${o.k}"` : ""}${o.op ? ` opacity="${o.op}"` : ""}>${s}</text>`;
const L = (x1, y1, x2, y2, f, w, extra = "") => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${f}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" ${extra}/>`;
const C = (x, y, r, f, extra = "") => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${f}" ${extra}/>`;
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return "#" + [0, 1, 2].map(i => Math.max(0, Math.min(255, Math.round(A[i] + (B[i] - A[i]) * t))).toString(16).padStart(2, "0")).join(""); };
const gid = f => "sp" + f.slice(1).toLowerCase();
const cid = f => "ca" + f.slice(1).toLowerCase();
const mid = f => "mt" + f.slice(1).toLowerCase();

function verlauf(farben) {
  const unikat = [...new Set(farben.filter(Boolean))];
  const kugelDefs = unikat.map(f => {
    const h = hell(f), sehrHell = h > .84, dunkel = h < .28;
    const s0 = sehrHell ? "#ffffff" : dunkel ? mix(f, "#eef4f8", .58) : mix(f, "#fffdf7", .82);
    const s1 = sehrHell ? "#fcf8f0" : dunkel ? mix(f, "#9aa6b0", .22) : mix(f, "#fff4dd", .26);
    const s2 = sehrHell ? "#ece3d3" : f;
    const s3 = sehrHell ? "#bfb29e" : dunkel ? "#14181c" : mix(f, "#221612", .48);
    const s4 = sehrHell ? "#f6efe3" : dunkel ? mix(f, "#d7c9b6", .42) : mix(f, "#ffefd4", .42);
    const ca = sehrHell ? "#fffdf6" : mix(f, "#fff8e8", .58);
    const m0 = mix(f, "#fffaf0", .55), m1 = mix(f, "#1e1a18", .36), m2 = mix(f, "#fff3dc", .46);
    return `<radialGradient id="${gid(f)}" cx="33%" cy="27%" fx="27%" fy="21%" r="74%">` +
      `<stop offset="0" stop-color="${s0}"/><stop offset=".23" stop-color="${s1}"/>` +
      `<stop offset=".56" stop-color="${s2}"/><stop offset=".87" stop-color="${s3}"/>` +
      `<stop offset="1" stop-color="${s4}"/></radialGradient>` +
      `<radialGradient id="${cid(f)}" cx="64%" cy="68%" r="48%">` +
      `<stop offset="0" stop-color="${ca}" stop-opacity=".46"/>` +
      `<stop offset=".55" stop-color="${ca}" stop-opacity=".16"/>` +
      `<stop offset="1" stop-color="${ca}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="${mid(f)}" x1="12%" y1="8%" x2="88%" y2="92%">` +
      `<stop offset="0" stop-color="${m0}" stop-opacity=".44"/>` +
      `<stop offset=".36" stop-color="${f}" stop-opacity="0"/>` +
      `<stop offset=".68" stop-color="${m1}" stop-opacity=".34"/>` +
      `<stop offset="1" stop-color="${m2}" stop-opacity=".38"/></linearGradient>`;
  }).join("");
  return `<defs>${kugelDefs}` +
    `<filter id="sch" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="5" stdDeviation="4.4" flood-color="#5d4833" flood-opacity=".22"/></filter>` +
    `<filter id="sch-kl" x="-45%" y="-45%" width="190%" height="200%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#5d4833" flood-opacity=".22"/></filter>` +
    `<filter id="sch-b" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="7.5"/></filter>` +
    `<filter id="weich" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.3"/></filter>` +
    `<linearGradient id="stab-3d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf8"/><stop offset=".24" stop-color="#f5eee0"/><stop offset=".56" stop-color="#ded2be"/><stop offset=".86" stop-color="#a59782"/><stop offset="1" stop-color="#d2c6b3"/></linearGradient>` +
    `<linearGradient id="stab-ring" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".45" stop-color="#d8ecf5" stop-opacity=".82"/><stop offset=".85" stop-color="#87aec2" stop-opacity=".75"/><stop offset="1" stop-color="#eef7fb" stop-opacity=".9"/></linearGradient>` +
    `<linearGradient id="glanz-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".52" stop-color="#fffdf7" stop-opacity=".34"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="kapsel-glas" cx="38%" cy="24%" r="74%"><stop offset="0" stop-color="#ffffff" stop-opacity=".92"/><stop offset=".35" stop-color="#d3edf8" stop-opacity=".76"/><stop offset=".78" stop-color="#7eb9d4" stop-opacity=".68"/><stop offset="1" stop-color="#e3f4fb" stop-opacity=".86"/></radialGradient>` +
    `<linearGradient id="mol-glas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".92"/><stop offset=".32" stop-color="#edf5f8" stop-opacity=".74"/><stop offset=".78" stop-color="#c3d9e3" stop-opacity=".66"/><stop offset="1" stop-color="#f7f1e6" stop-opacity=".88"/></linearGradient>` +
    `<radialGradient id="el-perle" cx="32%" cy="28%" r="72%"><stop offset="0" stop-color="#e6f9ff"/><stop offset=".3" stop-color="#2c7b94"/><stop offset=".82" stop-color="#113342"/><stop offset="1" stop-color="#5d9cb0"/></radialGradient>` +
    `<radialGradient id="egas-perle" cx="34%" cy="28%" r="72%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#82caf0"/><stop offset=".82" stop-color="#2a6cb5"/><stop offset="1" stop-color="#b8e4fa"/></radialGradient>` +
    `<linearGradient id="arm-rot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe5df"/><stop offset=".32" stop-color="#e47266"/><stop offset=".78" stop-color="#9e2a22"/><stop offset="1" stop-color="#d97f75"/></linearGradient>` +
    `<linearGradient id="arm-vio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0e4ff"/><stop offset=".34" stop-color="#a57ce0"/><stop offset=".8" stop-color="#54308c"/><stop offset="1" stop-color="#b292e0"/></linearGradient>` +
    `<radialGradient id="jw-blau" cx="32%" cy="26%" r="74%"><stop offset="0" stop-color="#d4eeff"/><stop offset=".28" stop-color="#4086e6"/><stop offset=".82" stop-color="#19448a"/><stop offset="1" stop-color="#7eb6f7"/></radialGradient>` +
    `<radialGradient id="jw-rot" cx="32%" cy="26%" r="74%"><stop offset="0" stop-color="#ffe0d8"/><stop offset=".28" stop-color="#de4c41"/><stop offset=".82" stop-color="#7c1c16"/><stop offset="1" stop-color="#f2998d"/></radialGradient>` +
    `<radialGradient id="jw-vio" cx="32%" cy="26%" r="74%"><stop offset="0" stop-color="#f2e6ff"/><stop offset=".28" stop-color="#8e62d6"/><stop offset=".82" stop-color="#45237a"/><stop offset="1" stop-color="#bfa1ed"/></radialGradient>` +
    `<radialGradient id="jw-gruen" cx="32%" cy="26%" r="74%"><stop offset="0" stop-color="#d6f7e8"/><stop offset=".28" stop-color="#22966a"/><stop offset=".82" stop-color="#0d4f37"/><stop offset="1" stop-color="#7cd4b0"/></radialGradient>` +
    `<linearGradient id="w-saeule" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a69784"/><stop offset=".28" stop-color="#f5efe3"/><stop offset=".54" stop-color="#d8ccb9"/><stop offset=".84" stop-color="#8c7d6b"/><stop offset="1" stop-color="#b8aa97"/></linearGradient>` +
    `<radialGradient id="w-schale-p" cx="38%" cy="25%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#eef6fc"/><stop offset=".82" stop-color="#c3dcf0"/><stop offset="1" stop-color="#e3eff9"/></radialGradient>` +
    `<radialGradient id="w-schale-m" cx="38%" cy="25%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fdf1ee"/><stop offset=".82" stop-color="#efd0c9"/><stop offset="1" stop-color="#f9e6e1"/></radialGradient>` +
    `</defs>`;
}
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

/* ---------- Organisch-glasige Präparat-Bausteine ---------- */
/* Glänzende 3D-Glasperle für Ladungen und Status-Juwelen */
function ladungsPerle(x, y, r, txt, typ) {
  const grad = typ === "p" ? "jw-blau" : typ === "m" ? "jw-rot" : typ === "g" ? "jw-gruen" : "jw-vio";
  return `<g filter="url(#sch-kl)">` +
    C(x, y, r, `url(#${grad})`, 'stroke="rgba(255,252,246,.82)" stroke-width="1.3"') +
    `<ellipse cx="${(x - r * .28).toFixed(1)}" cy="${(y - r * .34).toFixed(1)}" rx="${(r * .36).toFixed(1)}" ry="${(r * .2).toFixed(1)}" transform="rotate(-32 ${(x - r * .28).toFixed(1)} ${(y - r * .34).toFixed(1)})" fill="#fff" opacity=".68"/>` +
    (txt ? T(x, y + r * .36, txt, { s: r * (txt.length > 1 ? .96 : 1.18), f: "#fff", w: 700 }) : "") + "</g>";
}

/* Mehrschichtige 3D-Präparatkugel (Glas/Harz für Nichtmetalle, satiniertes Metall für Metalle, Eisglas für Edelgase) */
function specimenKugel(x, y, r, sym, opts = {}) {
  const e = E[sym] || { farbe: "#6bb6c8", art: "nm" };
  const f = e.farbe, art = e.art || "nm", h = hell(f);
  const txtFarbe = h > .56 ? "#2a2420" : "#fffdf9";
  const txtSchatten = h > .56 ? "rgba(255,252,246,.72)" : "rgba(24,18,14,.38)";
  const rInner = r * .9;
  const g1 = `M${(x - r * .62).toFixed(1)} ${(y - r * .18).toFixed(1)} A${(r * .65).toFixed(1)} ${(r * .65).toFixed(1)} 0 0 1 ${(x + r * .05).toFixed(1)} ${(y - r * .68).toFixed(1)} A${(r * .82).toFixed(1)} ${(r * .56).toFixed(1)} 0 0 0 ${(x - r * .46).toFixed(1)} ${(y - r * .12).toFixed(1)} Z`;
  const bounce = `M${(x + r * .14).toFixed(1)} ${(y + r * .76).toFixed(1)} A${(r * .78).toFixed(1)} ${(r * .78).toFixed(1)} 0 0 0 ${(x + r * .76).toFixed(1)} ${(y + r * .14).toFixed(1)}`;
  let out = "";
  if (opts.aktiv) out += C(x, y, r + Math.max(4, r * .14), "none", 'stroke="#086c68" stroke-width="2.4" opacity=".88"') + C(x, y, r + Math.max(7.5, r * .24), "none", 'stroke="#086c68" stroke-width="1" opacity=".32"');
  if (opts.aura) out += C(x, y, r * 1.19, "none", `stroke="${opts.aura}" stroke-width="${Math.max(2, r * .085).toFixed(1)}" opacity=".26"`) + C(x, y, r * 1.09, "none", `stroke="${opts.aura}" stroke-width="1.1" opacity=".42"`);
  if (art === "eg") out += C(x, y, r * 1.15, "none", 'stroke="#78bdd4" stroke-width="1.6" opacity=".48"') + C(x, y, r * 1.24, "none", 'stroke="#b4e2f0" stroke-width=".9" opacity=".35"');
  out += C(x, y, r, `url(#${gid(f)})`, `filter="url(#sch)" stroke="${h > .82 ? "rgba(130,115,96,.42)" : "rgba(56,42,30,.26)"}" stroke-width="1"`);
  if (art === "m") {
    out += C(x, y, r * .97, `url(#${mid(f)})`);
    out += C(x, y, rInner, "none", 'stroke="rgba(255,252,245,.34)" stroke-width="1.1"');
  } else {
    out += C(x, y, r * .96, `url(#${cid(f)})`);
    out += C(x, y, rInner, "none", `stroke="${h > .82 ? "rgba(255,255,255,.72)" : "rgba(255,252,244,.32)"}" stroke-width="${Math.max(1, r * .045).toFixed(1)}"`);
  }
  out += `<path d="${g1}" fill="url(#glanz-b)" filter="url(#weich)" opacity="${h > .82 ? ".92" : ".8"}"/>`;
  out += `<ellipse cx="${(x - r * .33).toFixed(1)}" cy="${(y - r * .36).toFixed(1)}" rx="${(r * .17).toFixed(1)}" ry="${(r * .095).toFixed(1)}" transform="rotate(-34 ${(x - r * .33).toFixed(1)} ${(y - r * .36).toFixed(1)})" fill="#fff" opacity="${h > .82 ? ".95" : ".72"}"/>`;
  out += `<path d="${bounce}" fill="none" stroke="#fff7e8" stroke-width="${Math.max(1.2, r * .05).toFixed(1)}" stroke-linecap="round" opacity="${art === "m" ? ".52" : ".42"}"/>`;
  if (sym) {
    const fs = r * (opts.fs || (sym.length > 1 ? .74 : .86));
    out += T(x, y + fs * .36 + .9, sym, { s: fs, f: txtSchatten, w: 700, k: "sg" });
    out += T(x, y + fs * .36, sym, { s: fs, f: txtFarbe, w: 700, k: "sg" });
  }
  return out;
}

/* 3D-Bindung im Perlmutt-Elfenbein- und Kristallglas-Stil (Einfach-, Doppel-, Dreifachbindung) */
function zeichneBindung(x1, y1, x2, y2, r1, r2, ordnung, D, dimm) {
  const dx = x2 - x1, dy = y2 - y1, L0 = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const s1 = Math.min(L0 * .42, r1 * .72), s2 = Math.max(L0 * .58, L0 - r2 * .72), mx = (s1 + s2) / 2;
  const c1 = Math.min(mx - 2, r1 * 1.02), c2 = Math.max(mx + 2, L0 - r2 * 1.02);
  const rohr = (yOff, bow, h) => {
    const cy = yOff + bow;
    const d = `M${s1.toFixed(1)} ${yOff.toFixed(1)} Q${mx.toFixed(1)} ${cy.toFixed(1)} ${s2.toFixed(1)} ${yOff.toFixed(1)}`;
    const dh = `M${(s1 + 2).toFixed(1)} ${(yOff - h * .2).toFixed(1)} Q${mx.toFixed(1)} ${(cy - h * .2).toFixed(1)} ${(s2 - 2).toFixed(1)} ${(yOff - h * .2).toFixed(1)}`;
    const ds = `M${(s1 + 2).toFixed(1)} ${(yOff + h * .24).toFixed(1)} Q${mx.toFixed(1)} ${(cy + h * .24).toFixed(1)} ${(s2 - 2).toFixed(1)} ${(yOff + h * .24).toFixed(1)}`;
    const my = yOff + bow * .5;
    return `<path d="${d}" fill="none" stroke="rgba(116,100,82,.42)" stroke-width="${(h + 1.5).toFixed(1)}" stroke-linecap="round"/>` +
      `<path d="${d}" fill="none" stroke="#e8dfd0" stroke-width="${h.toFixed(1)}" stroke-linecap="round"/>` +
      `<path d="${ds}" fill="none" stroke="rgba(138,121,100,.44)" stroke-width="${(h * .34).toFixed(1)}" stroke-linecap="round"/>` +
      `<path d="${dh}" fill="none" stroke="#fffdf9" stroke-width="${(h * .32).toFixed(1)}" stroke-linecap="round" opacity=".92"/>` +
      `<ellipse cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" rx="${(h * .34).toFixed(1)}" ry="${(h * .66).toFixed(1)}" fill="url(#stab-ring)" stroke="rgba(104,132,146,.32)" stroke-width=".7"/>`;
  };
  let b = `<g transform="translate(${x1.toFixed(1)} ${y1.toFixed(1)}) rotate(${ang.toFixed(2)})" filter="url(#sch-kl)"${dimm}>`;
  if (ordnung === 1) {
    const h = Math.max(5.5, D * .112);
    b += `<rect x="${s1.toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${Math.max(4, s2 - s1).toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="url(#stab-3d)" stroke="rgba(114,98,80,.34)" stroke-width=".9"/>`;
    if (s2 - s1 > 6) b += L(s1 + 3, -h * .22, s2 - 3, -h * .22, "#fffdf9", Math.max(1.2, h * .22), 'opacity=".88"');
    b += `<ellipse cx="${c1.toFixed(1)}" cy="0" rx="${(h * .34).toFixed(1)}" ry="${(h * .66).toFixed(1)}" fill="url(#stab-3d)" stroke="rgba(114,98,80,.28)" stroke-width=".7"/>`;
    b += `<ellipse cx="${c2.toFixed(1)}" cy="0" rx="${(h * .34).toFixed(1)}" ry="${(h * .66).toFixed(1)}" fill="url(#stab-3d)" stroke="rgba(114,98,80,.28)" stroke-width=".7"/>`;
    b += `<ellipse cx="${mx.toFixed(1)}" cy="0" rx="${(h * .36).toFixed(1)}" ry="${(h * .68).toFixed(1)}" fill="url(#stab-ring)" stroke="rgba(96,128,144,.34)" stroke-width=".8"/>`;
    b += C(mx - h * .08, -h * .22, Math.max(1, h * .14), "#fff", 'opacity=".85"');
  } else if (ordnung === 2) {
    const h = Math.max(4.4, D * .08), sep = Math.max(4.5, D * .088), bow = Math.max(2.5, D * .042);
    b += rohr(-sep, -bow, h) + rohr(sep, bow, h);
  } else {
    const h = Math.max(3.8, D * .066), sep = Math.max(6.2, D * .132), bow = Math.max(2.8, D * .046);
    b += rohr(-sep, -bow, h) + rohr(0, 0, h) + rohr(sep, bow, h);
  }
  return b + "</g>";
}

/* Freies Elektronenpaar als transluzente Eisglas-Orbitalkapsel mit zwei glänzenden Elektronenperlen */
function kugelPaar(x, y, r, wg, D) {
  const w = wg * Math.PI / 180, dist = r + Math.max(9.5, D * .125), cx = x + Math.cos(w) * dist, cy = y - Math.sin(w) * dist;
  const rot = 90 - wg, pw = Math.max(19, D * .245), ph = Math.max(9.5, D * .122), dp = pw * .225, dr = Math.max(2.5, D * .031);
  const hw = pw / 2, hh = ph / 2, kr = ph * .22;
  const form = `M${(-hw + hh).toFixed(1)} ${(-hh).toFixed(1)} Q0 ${(-hh - kr).toFixed(1)} ${(hw - hh).toFixed(1)} ${(-hh).toFixed(1)} A${hh.toFixed(1)} ${hh.toFixed(1)} 0 0 1 ${(hw - hh).toFixed(1)} ${hh.toFixed(1)} Q0 ${(hh - kr * .7).toFixed(1)} ${(-hw + hh).toFixed(1)} ${hh.toFixed(1)} A${hh.toFixed(1)} ${hh.toFixed(1)} 0 0 1 ${(-hw + hh).toFixed(1)} ${(-hh).toFixed(1)} Z`;
  const glanz = `M${(-hw * .58).toFixed(1)} ${(-hh * .48).toFixed(1)} Q0 ${(-hh * .96).toFixed(1)} ${(hw * .58).toFixed(1)} ${(-hh * .48).toFixed(1)}`;
  const perle = px => C(px, 0, dr, "url(#el-perle)", 'stroke="rgba(16,44,58,.35)" stroke-width=".6"') + C(px - dr * .32, -dr * .32, Math.max(.8, dr * .28), "#fff", 'opacity=".9"');
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(1)})" filter="url(#sch-kl)">` +
    `<path d="${form}" fill="url(#kapsel-glas)" stroke="rgba(46,104,130,.38)" stroke-width="1"/>` +
    `<path d="${glanz}" fill="none" stroke="#fff" stroke-width="${Math.max(1.1, ph * .14).toFixed(1)}" stroke-linecap="round" opacity=".78"/>` +
    perle(-dp) + perle(dp) + "</g>";
}

/* Offene Bindungsstelle / ungepaartes Elektron als leuchtender Kristallglas-Stecker */
function freierArm(x, y, rK, wg, D, radikal, dimm) {
  const r1 = rK * .86, l = rK + Math.max(17, D * .23), h = Math.max(3.8, D * .054), rk = Math.max(5.2, D * .072);
  const gradStab = radikal ? "arm-vio" : "arm-rot", gradKopf = radikal ? "jw-vio" : "jw-rot", halo = radikal ? "#8e62d6" : "#de4c41";
  let s = `<g class="frei" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-wg).toFixed(2)})"${dimm}>`;
  if (radikal) {
    s += L(r1, 0, l - rk * .6, 0, "#7a4fc4", h * .78, `stroke-dasharray="${(D * .055).toFixed(1)} ${(D * .05).toFixed(1)}" opacity=".88"`);
  } else {
    s += `<rect x="${r1.toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${Math.max(4, l - r1).toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="url(#${gradStab})" stroke="rgba(118,32,26,.34)" stroke-width=".8" filter="url(#sch-kl)"/>`;
    s += L(r1 + 2, -h * .22, l - rk * .8, -h * .22, "#fff5f2", Math.max(1, h * .24), 'opacity=".82"');
  }
  s += C(l, 0, rk * 1.62, halo, 'opacity=".18"') + C(l, 0, rk * 1.24, "none", `stroke="${halo}" stroke-width="1" opacity=".36"`);
  s += `<g filter="url(#sch-kl)">` + C(l, 0, rk, `url(#${gradKopf})`, 'stroke="#fffaf4" stroke-width="1.6"') +
    `<ellipse cx="${(l - rk * .28).toFixed(1)}" cy="${(-rk * .32).toFixed(1)}" rx="${(rk * .34).toFixed(1)}" ry="${(rk * .2).toFixed(1)}" transform="rotate(-30 ${(l - rk * .28).toFixed(1)} ${(-rk * .32).toFixed(1)})" fill="#fff" opacity=".82"/></g>`;
  return s + "</g>";
}

/* ---------- Zeichnen ---------- */
function zeichneMolekuel(a, W, H) {
  const L0 = anordnen(a), at = a.atome, strich = z.ansicht === "strich";
  const radikal = a.key === "CH3";
  const kopien = Math.min(a.r.koeff, 4), xs = L0.pos.map(p => p[0]), ys = L0.pos.map(p => p[1]);
  const wasser = !strich && kopien === 1 && a.key === "H2O";
  const pad = wasser ? .68 : .9, bx0 = Math.min(...xs) - pad, bx1 = Math.max(...xs) + pad, by0 = Math.min(...ys) - pad, by1 = Math.max(...ys) + pad, bw = bx1 - bx0, gap = .9;
  const gesW = kopien * bw + (kopien - 1) * gap, rand = H < 260 ? 10 : 56, D = Math.min(wasser ? 176 : 130, (W - 24) / gesW, (H - rand) / (by1 - by0)), ox = (W - gesW * D) / 2 - bx0 * D, oy = H / 2 + (H < 260 ? 0 : 10) + (by0 + by1) / 2 * D;
  const farben = at.map(x => E[x.sym].farbe);
  let s = verlauf(farben);
  for (let c = 0; c < kopien; c++) {
    const dx = ox + c * (bw + gap) * D, X = p => dx + p[0] * D, Y = p => oy - p[1] * D;
    const dimm = k => z.tok !== null && at[k].tok !== z.tok ? ' opacity=".32"' : "";
    // Weicher Studio-Bodenschatten unter jedem Präparat-Molekül
    if (!strich) {
      const mxs = L0.pos.map(X), mys = L0.pos.map(Y), sCx = (Math.min(...mxs) + Math.max(...mxs)) / 2;
      const sRx = Math.max(D * .46, (Math.max(...mxs) - Math.min(...mxs)) * .52 + D * .32);
      const sCy = Math.min(H - 18, Math.max(...mys) + D * .44);
      s += `<ellipse cx="${sCx.toFixed(1)}" cy="${sCy.toFixed(1)}" rx="${sRx.toFixed(1)}" ry="${Math.max(8, D * .085).toFixed(1)}" fill="#8a745b" opacity=".14" filter="url(#sch-b)"/>`;
    }
    // Bindungen
    for (const b of a.geruest.bind) {
      const p = L0.pos[b.a], q = L0.pos[b.b], x1 = X(p), y1 = Y(p), x2 = X(q), y2 = Y(q), l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
      const bDimm = z.tok !== null && at[b.a].tok !== z.tok && at[b.b].tok !== z.tok ? ' opacity=".35"' : "";
      if (strich) {
        const ra = D * .26, rb = D * .26, ux = (x2 - x1) / l, uy = (y2 - y1) / l;
        const off = b.o === 1 ? [0] : b.o === 2 ? [-1, 1] : [-1.6, 0, 1.6], d = D * .062, sw = Math.max(2.3, D * .037);
        s += `<g${bDimm}>`;
        for (const o of off) {
          const ax = x1 + ux * ra + nx * d * o, ay = y1 + uy * ra + ny * d * o, bx = x2 - ux * rb + nx * d * o, by = y2 - uy * rb + ny * d * o;
          s += L(ax, ay, bx, by, "#26211e", sw);
          if (sw >= 3.2) s += L(ax, ay, bx, by, "#5c534c", sw * .26, 'opacity=".45"');
        }
        s += "</g>";
      } else {
        const r1 = D * .27 * E[at[b.a].sym].r, r2 = D * .27 * E[at[b.b].sym].r;
        s += zeichneBindung(x1, y1, x2, y2, r1, r2, b.o, D, bDimm);
      }
    }
    // ungepaarte Elektronen (offene Bindungsstellen)
    for (const f of L0.arme) {
      const p = L0.pos[f.k], eF = E[at[f.k].sym], rK = D * .27 * eF.r, w = f.w * Math.PI / 180, x = X(p), y = Y(p);
      if (strich) {
        const dist = D * .34, ex = x + Math.cos(w) * dist, ey = y - Math.sin(w) * dist, er = Math.max(3.8, D * .048);
        s += `<g class="frei"${dimm(f.k)}>` + C(ex, ey, er * 1.65, radikal ? VIOLETT : ROT, 'opacity=".18"') + C(ex, ey, er, `url(#${radikal ? "jw-vio" : "jw-rot"})`, 'stroke="#fffaf4" stroke-width="1"') + C(ex - er * .3, ey - er * .3, er * .28, "#fff", 'opacity=".85"') + "</g>";
      } else {
        s += freierArm(x, y, rK, f.w, D, radikal, dimm(f.k));
      }
    }
    // Atome
    const reihe = at.map((_, k) => k).sort((p, q) => L0.pos[q][1] - L0.pos[p][1]);
    for (const k of reihe) {
      const e = E[at[k].sym], p = L0.pos[k], x = X(p), y = Y(p), r = D * .27 * e.r, aktiv = z.tok !== null && at[k].tok === z.tok;
      s += `<g data-tok="${at[k].tok}"${dimm(k)}>`;
      if (strich) {
        s += C(x, y, D * .25, `url(#${gid(e.farbe)})`, `opacity="${aktiv ? ".28" : ".14"}"`) +
          (aktiv ? C(x, y, D * .26, "none", 'stroke="#086c68" stroke-width="1.8" opacity=".8"') : "") +
          C(x, y, D * .3, "rgba(0,0,0,0)") +
          T(x, y + D * .15, at[k].sym, { s: D * .42, f: tinte(at[k].sym), w: 700, k: "mono" });
        for (const wg of paare(a, L0, k)) {
          const w = wg * Math.PI / 180, cx = x + Math.cos(w) * D * .34, cy = y - Math.sin(w) * D * .34, tx = Math.sin(w) * D * .115, ty = Math.cos(w) * D * .115;
          s += L(cx - tx, cy - ty, cx + tx, cy + ty, "#234a50", Math.max(2.6, D * .038));
        }
      } else {
        for (const wg of paare(a, L0, k)) s += kugelPaar(x, y, r, wg, D);
        s += specimenKugel(x, y, r, at[k].sym, { aktiv });
      }
      if (at[k].q) {
        const bx = x + (strich ? D * .28 : r * .76), by = y - (strich ? D * .22 : r * .76);
        s += ladungsPerle(bx, by, Math.max(9.5, D * .108), at[k].q > 0 ? "+" : "−", "v");
      }
      s += "</g>";
    }
    if (strich && a.r.ladung) {
      const links = X([Math.min(...xs)]) - D * .55;
      const rechts = X([Math.max(...xs)]) + D * .55;
      const oben = Y([0, Math.max(...ys)]) - D * .55;
      const unten = Y([0, Math.min(...ys)]) + D * .55;
      const tiefe = D * .1;
      const ladung = (Math.abs(a.r.ladung) > 1 ? Math.abs(a.r.ladung) : "") + (a.r.ladung > 0 ? "+" : "−");
      s += `<g class="gesamtladung"><path d="M${links + tiefe} ${oben} H${links} V${unten} H${links + tiefe} M${rechts - tiefe} ${oben} H${rechts} V${unten} H${rechts - tiefe}" fill="none" stroke="${TINTE}" stroke-width="1.5"/>`;
      s += T(rechts + 4, oben + 4, ladung, { s: Math.max(12, D * .17), a: "start" }) + "</g>";
    }
  }
  if (wasser && W >= 590) {
    const sauerstoff = at.findIndex(atom => atom.sym === "O");
    const wasserstoff = at.findIndex(atom => atom.sym === "H");
    const [hx, hy] = L0.pos[wasserstoff];
    const [sx, sy] = L0.pos[sauerstoff];
    const [oxSvg, oySvg] = [ox + sx * D, oy - sy * D];
    const radius = D * .27 * E.O.r;
    const winkel = paare(a, L0, sauerstoff)[0] * Math.PI / 180;
    const abstand = radius + Math.max(9.5, D * .125);
    s += modellmarke("Wasserstoff", 18, oy - hy * D + 33, ox + hx * D, oy - hy * D, at[wasserstoff].tok, "links");
    s += modellmarke("Sauerstoff", W - 18, oySvg + 36, oxSvg + radius * .62, oySvg + radius * .42, at[sauerstoff].tok, "rechts");
    s += modellmarke("Freies Elektronenpaar", W - 18, oySvg - 80,
      oxSvg + Math.cos(winkel) * abstand, oySvg - Math.sin(winkel) * abstand, null, "rechts");
  }
  if (a.r.koeff > 4) s += T(W - 24, H - 16, `… insgesamt ${a.r.koeff} Moleküle`, { s: 14, f: LEISE, a: "end" });
  if (a.r.koeff > 1) s += T(W / 2, H - 14, `${a.r.koeff} getrennte ${a.r.ladung ? "Ionen" : "Moleküle"} – die große Zahl davor zählt Teilchen`, { s: 14, f: "#0e6b73" });
  return s;
}

function modellmarke(text, rand, y, zielX, zielY, tok, seite) {
  const links = seite === "links";
  const breite = text.length * 9 + 20;
  const x = links ? rand : rand - breite;
  const ende = links ? x + breite : x;
  const knick = ende + (zielX - ende) * .5;
  const aktiv = tok !== null && z.tok === tok;
  const farbe = aktiv ? "#086c68" : "#7c6d5c";
  return `<g${tok === null ? "" : ` data-tok="${tok}"`}>` +
    L(ende, y, knick, y, farbe, 1.3, 'opacity=".82"') + L(knick, y, zielX, zielY, farbe, 1.3, 'opacity=".82"') +
    C(zielX, zielY, 4.2, "#fffaf4", `stroke="${farbe}" stroke-width="1.4"`) + C(zielX, zielY, 1.7, farbe) +
    `<rect x="${x}" y="${y - 16}" width="${breite}" height="32" rx="6" fill="#fffaf4" fill-opacity=".94" stroke="${aktiv ? farbe : "rgba(155,140,122,.32)"}" stroke-width="${aktiv ? 1.5 : 1}" filter="url(#sch-kl)"/>` +
    T(x + breite / 2, y + 6, text, { s: 17, w: 700, f: aktiv ? "#07534f" : TINTE, k: "modellmarke" }) + "</g>";
}

function ionKugel(x, y, r, sym, q, tok, ion = "ion") {
  const aktiv = z.tok !== null && tok === z.tok;
  const aura = q > 0 ? "#3d82de" : "#dc4c40";
  const qTxt = (Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "−");
  return `<g data-tok="${tok}" data-ion="${ion}"${z.tok !== null && tok !== z.tok ? ' opacity=".32"' : ""}>` +
    specimenKugel(x, y, r, sym, { aktiv, aura, fs: sym.length > 1 ? .72 : .82 }) +
    ladungsPerle(x + r * .76, y - r * .76, r * .36, qTxt, q > 0 ? "p" : "m") + "</g>";
}

/* Molekülion als transluzente Eisglas-Ampulle mit schwach durchscheinenden inneren Atomkugeln */
function ionGruppe(x, y, w, h, f, q, tok, ion = "ion") {
  const aktiv = z.tok !== null && tok === z.tok;
  const rx = h / 2, qTxt = (Math.abs(q) > 1 ? Math.abs(q) : "") + (q > 0 ? "+" : "−");
  const info = FW.IONEN.find(item => item.f === f);
  let innen = "";
  if (info && info.z) {
    const teile = [];
    for (const [sym, anz] of Object.entries(info.z)) for (let i = 0; i < anz; i++) teile.push(sym);
    const rMini = Math.min(h * .25, w * .15);
    teile.forEach((sym, idx) => {
      const ang = (idx / teile.length) * Math.PI * 2 - Math.PI / 4;
      const ox = teile.length === 2 ? (idx === 0 ? -w * .17 : w * .17) : idx === 0 ? 0 : Math.cos(ang) * w * .23;
      const oy = teile.length === 2 ? 0 : idx === 0 ? 0 : Math.sin(ang) * h * .18;
      const col = (E[sym] && E[sym].farbe) || "#6bb6c8";
      innen += C(x + ox, y + oy, rMini * (idx === 0 && teile.length > 2 ? 1.15 : .88), `url(#${gid(col)})`, 'opacity=".26"');
    });
  }
  const glanz = `M${(x - w * .34).toFixed(1)} ${(y - h * .34).toFixed(1)} Q${x.toFixed(1)} ${(y - h * .46).toFixed(1)} ${(x + w * .28).toFixed(1)} ${(y - h * .34).toFixed(1)}`;
  const boden = `M${(x - w * .28).toFixed(1)} ${(y + h * .38).toFixed(1)} Q${x.toFixed(1)} ${(y + h * .46).toFixed(1)} ${(x + w * .28).toFixed(1)} ${(y + h * .38).toFixed(1)}`;
  return `<g data-tok="${tok}" data-ion="${ion}"${z.tok !== null && tok !== z.tok ? ' opacity=".32"' : ""}>` +
    (aktiv ? `<rect x="${(x - w / 2 - 4).toFixed(1)}" y="${(y - h / 2 - 4).toFixed(1)}" width="${(w + 8).toFixed(1)}" height="${(h + 8).toFixed(1)}" rx="${(rx + 4).toFixed(1)}" fill="none" stroke="#086c68" stroke-width="2.2" opacity=".85"/>` : "") +
    `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx.toFixed(1)}" fill="url(#mol-glas)" stroke="${q > 0 ? "rgba(45,108,188,.42)" : "rgba(76,112,130,.42)"}" stroke-width="1.3" filter="url(#sch)"/>` +
    innen +
    `<rect x="${(x - w / 2 + 2.5).toFixed(1)}" y="${(y - h / 2 + 2.5).toFixed(1)}" width="${(w - 5).toFixed(1)}" height="${(h - 5).toFixed(1)}" rx="${Math.max(2, rx - 2.5).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1" opacity=".62"/>` +
    `<path d="${glanz}" fill="none" stroke="#fff" stroke-width="${Math.max(2, h * .09).toFixed(1)}" stroke-linecap="round" opacity=".76" filter="url(#weich)"/>` +
    `<path d="${boden}" fill="none" stroke="#fff7e8" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>` +
    fSvg(x, y + h * .14, f, h * .42, "#24211e") +
    ladungsPerle(x + w / 2 - h * .1, y - h * .42, h * .24, qTxt, q > 0 ? "p" : "m") + "</g>";
}

function zeichneSalz(a, W, H) {
  const { kat, an } = a.ionen, nk = Math.min(kat.n, 6), na = Math.min(an.n, 6), spalten = Math.max(nk, na), eng = H < 430;
  const r = eng ? Math.min(40, (W - 40) / (nk + na) / 2.7, (H - 180) / 2.4) : Math.min(54, (W - 80) / spalten / 2.6, (H - 250) / 6.05);
  const farben = [kat.sym, an.f].map(s => (E[s] || { farbe: "#6bb6c8" }).farbe);
  [kat.sym, an.f].forEach(f => { const info = FW.IONEN.find(x => x.f === f); if (info) Object.keys(info.z).forEach(sym => E[sym] && farben.push(E[sym].farbe)); });
  let s = verlauf(farben);
  // Feines kristallines Ionengitter im Hintergrund
  const gx = i => 30 + i * (W - 60) / 13, gy = j => 40 + j * (H - 200) / 6;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) {
    const x = gx(i), y = gy(j);
    if (i < 13) s += L(x, y, gx(i + 1), y, "#9c8d7a", .6, 'opacity=".08"');
    if (j < 6) s += L(x, y, x, gy(j + 1), "#9c8d7a", .6, 'opacity=".08"');
    s += C(x, y, 3.6, (i + j) % 2 ? "url(#jw-rot)" : "url(#jw-blau)", 'opacity=".14"');
  }
  const y1 = eng ? 24 + r * 1.2 : 64 + r * 1.4, y2 = eng ? y1 : y1 + r * 3.1, gapX = r * 2.7;
  const reihe = (n, y, mal, seite) => Array.from({ length: n }, (_, i) => eng ? W / 2 + ((seite < 0 ? i : nk + i) - (nk + na - 1) / 2) * gapX : W / 2 + (i - (n - 1) / 2) * gapX).map(x => mal(x, y)).join("");
  s += reihe(nk, y1, (x, y) => kat.sym === "NH4" ? ionGruppe(x, y, r * 2.3, r * 1.3, "NH4", 1, kat.toks[0], "kat") : ionKugel(x, y, r * .82, kat.sym, kat.q, kat.toks[0], "kat"), -1);
  s += reihe(na, y2, (x, y) => an.gruppe ? ionGruppe(x, y, r * 2.4, r * 1.3, an.f, an.q, an.toks[0], "an") : ionKugel(x, y, r * 1.05, an.f, an.q, an.toks[0], "an"), 1);
  if (kat.n > 6) s += T(W - 30, y1 + 6, `× ${kat.n}`, { s: 16, a: "end" });
  if (an.n > 6) s += T(W - 30, y2 + 6, `× ${an.n}`, { s: 16, a: "end" });
  if (!eng) s += T(W / 2, y1 + r * 1.45, kat.sym === "NH4" ? "Molekülion" : `${E[kat.sym].name} gibt ${kat.q} Elektron${kat.q > 1 ? "en" : ""} ab`, { s: 13, f: LEISE, w: 500 });
  if (!eng) s += T(W / 2, y2 + r * 1.55, an.gruppe ? `${an.name}: Molekülion, bleibt zusammen` : `${E[an.f].name} nimmt ${-an.q} Elektron${an.q < -1 ? "en" : ""} auf`, { s: 13, f: LEISE, w: 500 });
  // Plastische Präparat-Waage (Porzellan-Elfenbein, gebürstete Bronze & Glasschalen)
  const plus = a.ladungPlus, minus = a.ladungMinus, diff = plus - minus, kipp = Math.max(-16, Math.min(16, diff * 6)), cx = W / 2, cy = eng ? y2 + r * 1.3 + 30 : y2 + r * 1.55 + 70, bl = Math.min(170, W * .3), ok = diff === 0 && !a.geladenesSalz;
  const farbe = ok ? GRUEN : ROT, w = kipp * Math.PI / 180, lx = cx - bl * Math.cos(w), ly = cy + bl * Math.sin(w), rx = cx + bl * Math.cos(w), ry = cy - bl * Math.sin(w);
  s += `<ellipse cx="${cx.toFixed(1)}" cy="${(cy + 75).toFixed(1)}" rx="44" ry="7" fill="#7d674f" opacity=".2" filter="url(#sch-b)"/>`;
  s += `<g filter="url(#sch-kl)">` +
    `<path d="M${(cx - 10).toFixed(1)} ${(cy + 4).toFixed(1)} L${(cx - 18).toFixed(1)} ${(cy + 64).toFixed(1)} L${(cx + 18).toFixed(1)} ${(cy + 64).toFixed(1)} L${(cx + 10).toFixed(1)} ${(cy + 4).toFixed(1)} Z" fill="url(#w-saeule)" stroke="rgba(94,78,60,.36)" stroke-width="1"/>` +
    `<rect x="${(cx - 30).toFixed(1)}" y="${(cy + 62).toFixed(1)}" width="60" height="12" rx="6" fill="url(#w-saeule)" stroke="rgba(94,78,60,.38)" stroke-width="1"/>` +
    `<ellipse cx="${cx.toFixed(1)}" cy="${(cy + 14).toFixed(1)}" rx="12" ry="3.2" fill="url(#w-saeule)" stroke="rgba(94,78,60,.34)" stroke-width=".8"/>` +
    `</g>`;
  s += `<g filter="url(#sch-kl)">` +
    L(lx, ly, rx, ry, "#322c27", 7.2) +
    L(lx, ly, rx, ry, "#73685d", 3.6) +
    L(lx, ly - 1.2, rx, ry - 1.2, "#ece3d5", 1.2, 'opacity=".65"') +
    C(lx, ly, 4.4, "url(#w-saeule)", 'stroke="#4a4138" stroke-width="1"') +
    C(rx, ry, 4.4, "url(#w-saeule)", 'stroke="#4a4138" stroke-width="1"') +
    `</g>`;
  s += C(cx, cy, 10.5, "url(#w-saeule)", 'stroke="rgba(78,64,50,.5)" stroke-width="1.2" filter="url(#sch-kl)"');
  s += ladungsPerle(cx, cy, 6.2, "", ok ? "g" : "m");
  const schale = (x, y, txt, f, istPlus) => {
    const bg = istPlus ? "w-schale-p" : "w-schale-m";
    return L(x, y + 3, x - 31, y + 34, "#8a7c6c", 1.4, 'opacity=".85"') +
      L(x, y + 3, x + 31, y + 34, "#8a7c6c", 1.4, 'opacity=".85"') +
      `<g filter="url(#sch-kl)">` +
      `<path d="M${(x - 41).toFixed(1)} ${(y + 34).toFixed(1)} h82 a41 16 0 0 1 -82 0z" fill="url(#${bg})" stroke="${f}" stroke-width="2.2"/>` +
      `<ellipse cx="${x.toFixed(1)}" cy="${(y + 34).toFixed(1)}" rx="40" ry="4" fill="#fff" opacity=".68" stroke="${f}" stroke-width=".9"/>` +
      `<path d="M${(x - 26).toFixed(1)} ${(y + 42).toFixed(1)} Q${x.toFixed(1)} ${(y + 49).toFixed(1)} ${(x + 22).toFixed(1)} ${(y + 42).toFixed(1)}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".72"/>` +
      `</g>` + T(x, y + 60, txt, { s: 18, f, w: 700, k: "mono" });
  };
  s += schale(lx, ly, `+${plus}`, "#2868c8", true) + schale(rx, ry, `−${minus}`, ROT, false);
  const summe = diff > 0 ? `+${diff}` : `−${-diff}`;
  const bilanz = ok ? "Ladungen ausgeglichen"
    : diff === 0 ? "Ionensumme 0"
    : a.r.ladung ? `Ionensumme ${summe}`
    : `Es ${Math.abs(diff) > 1 ? "fehlen" : "fehlt"} ${Math.abs(diff)} ${diff > 0 ? "negative" : "positive"} Ladung${Math.abs(diff) > 1 ? "en" : ""}`;
  s += T(cx, cy + 100, bilanz, { s: 15, f: farbe, w: 700 });
  return s;
}

function zeichneSonst(a, W, H) {
  const cx = W / 2, cy = H / 2;
  if (a.typ === "metall") {
    const e = E[a.metall.sym], k = Math.min(1, (W - 16) / 472, (H - 56) / 196), ccy = H / 2 - 20;
    const aktiv = z.tok !== null && a.metall.tok === z.tok;
    let s = verlauf([e.farbe]) + `<g transform="translate(${(W / 2).toFixed(1)} ${ccy.toFixed(1)}) scale(${k.toFixed(3)}) translate(${-(cx + 16)} ${-(cy + 15)})">`;
    s += `<ellipse cx="${(cx + 16).toFixed(1)}" cy="${(cy + 108).toFixed(1)}" rx="215" ry="18" fill="#826c54" opacity=".14" filter="url(#sch-b)"/>`;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const x = cx + (i - 2.5) * 74 + (j % 2) * 37, y = cy - 50 + j * 64;
      s += `<g data-tok="${a.metall.tok}">` + specimenKugel(x, y, 30, a.metall.sym, { aktiv, fs: .8 }) + "</g>";
    }
    for (let k2 = 0; k2 < 26; k2++) {
      const ex = cx - 220 + (k2 * 97 % 440), ey = cy - 80 + (k2 * 53 % 190);
      s += C(ex, ey, 7.2, "#74c2ee", 'opacity=".2"') + C(ex, ey, 4.1, "url(#egas-perle)", 'stroke="#fff" stroke-width=".7"') + C(ex - 1.2, ey - 1.2, 1.1, "#fff", 'opacity=".9"');
    }
    const ty = ccy + 98 * k + 26;
    return s + "</g>" + (W < 520 ? T(cx, ty, "Metallgitter: Atomrümpfe und", { s: 14, f: LEISE, w: 500 }) + T(cx, ty + 18, "frei bewegliche Elektronen", { s: 14, f: LEISE, w: 500 }) : T(cx, ty, "Metallgitter: Atomrümpfe und frei bewegliche Elektronen", { s: 14, f: LEISE, w: 500 }));
  }
  const kn = Math.min(Math.max(1, a.r.koeff), 4), kx = (j, d) => cx + (j - (kn - 1) / 2) * d;
  if (a.typ === "ion") {
    const i = a.ionen[0], e = E[i.sym], ri = Math.min(70, (W - 32) / kn / 2.5), name = e.art === "m" ? e.name : i.q > 0 ? "Wasserstoff" : e.anName || e.name;
    let s = verlauf([e.farbe]);
    s += `<ellipse cx="${cx.toFixed(1)}" cy="${(cy + ri * .92).toFixed(1)}" rx="${(ri * kn * 1.15).toFixed(1)}" ry="${Math.max(8, ri * .14).toFixed(1)}" fill="#826c54" opacity=".15" filter="url(#sch-b)"/>`;
    for (let j = 0; j < kn; j++) s += ionKugel(kx(j, ri * 2.5), cy - 20, ri, i.sym, i.q, i.tok);
    return s + T(cx, cy + 90, `${name}-Ion: Elektron${Math.abs(i.q) > 1 ? "en" : ""} ${i.q > 0 ? "abgegeben" : "aufgenommen"}`, { s: 15, f: LEISE, w: 500 }) + (a.r.koeff > 4 ? T(W - 16, cy + 60, `× ${a.r.koeff}`, { s: 16, a: "end" }) : "");
  }
  if (a.typ === "molion") {
    const gw = Math.min(220, (W - 32) / kn - 14), farben = ["#6bb6c8"];
    const info = FW.IONEN.find(x => x.f === a.molion.f);
    if (info) Object.keys(info.z).forEach(sym => E[sym] && farben.push(E[sym].farbe));
    let s = verlauf(farben);
    s += `<ellipse cx="${cx.toFixed(1)}" cy="${(cy + gw * .32).toFixed(1)}" rx="${(gw * kn * .48).toFixed(1)}" ry="10" fill="#826c54" opacity=".14" filter="url(#sch-b)"/>`;
    for (let j = 0; j < kn; j++) s += ionGruppe(kx(j, gw + 14), cy - 10, gw, gw / 2, a.molion.f, a.molion.q, a.molion.toks[0]);
    return s + T(cx, cy + 90, "Molekülion: Die Atome bleiben als Gruppe zusammen", { s: 15, f: LEISE, w: 500 }) + (a.r.koeff > 4 ? T(W - 16, cy + 60, `× ${a.r.koeff}`, { s: 16, a: "end" }) : "");
  }
  if (a.typ === "edelgas" && a.atome) {
    const sym = a.atome[0].sym, e = E[sym], n = Math.min(a.r.anz[sym] * Math.max(1, a.r.koeff), 5), k = Math.min(1, (W - 16) / (136 * (n - 1) + 120)), egW = sym === "He" ? [90] : [0, 90, 180, 270];
    const aktiv = z.tok !== null && a.atome[0].tok === z.tok;
    let s = verlauf([e.farbe]) + `<g transform="translate(${cx} ${cy}) scale(${k.toFixed(3)}) translate(${-cx} ${-cy})">`;
    s += `<ellipse cx="${cx.toFixed(1)}" cy="${(cy + 62).toFixed(1)}" rx="${(n * 56).toFixed(1)}" ry="10" fill="#826c54" opacity=".13" filter="url(#sch-b)"/>`;
    for (let i = 0; i < n; i++) {
      const ax = cx + (i - (n - 1) / 2) * 136;
      s += `<g data-tok="${a.atome[0].tok}">` + egW.map(wg => kugelPaar(ax, cy, 38, wg, 110)).join("") + specimenKugel(ax, cy, 38, sym, { aktiv, fs: .78 }) + "</g>";
    }
    return s + "</g>" + T(cx, cy + 92, "volle Außenschale: nur Elektronenpaare, keine ungepaarten Elektronen", { s: 14.5, f: LEISE, w: 500 });
  }
  if (a.typ === "leer") return T(cx, cy, "Tippe oben eine Formel ein.", { s: 17, f: LEISE, w: 500 });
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
  const f = a.molion?.f || FW.formelText(a.r.anz || {}, 0);   // Ladung getrennt: fSvg setzt sie hochgestellt
  $("szene").innerHTML = `<svg viewBox="0 0 320 150" role="img">${SZ[art](f, gut, a.r.ladung || 0)}</svg>`;
  let satz;
  if (st) satz = `<b>${esc(st[0])}.</b> ${satzHtml(st[2] || FW.STOFFTEXT[a.struktur || a.key] || SZT[art] || "")}`;
  else if (a.status === "leer") satz = "Hier erscheint ein passendes Stoffbeispiel.";
  else if (a.status === "gruen" && !a.molion) satz = "Die Regeln des Modells ergeben eine Darstellung. Daraus allein folgt noch kein Stoffname.";
  else satz = "Zu dieser Eingabe zeigt die Werkstatt kein Stoffbeispiel.";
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
    else g += `<circle cx="${x}" cy="${y}" r="2.5" fill="#ffd27a" stroke="#fff7e2" stroke-width=".5"/>`;
  }
  return `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">${g}<text x="17" y="21.5" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="IBM Plex Mono,monospace">${sym}</text></svg>`;
}
function herleitungHtml(a) {
  if (a.mesomerie || ["CO", "O2", "CH3", "H3O+", "H4N+", "HO-"].includes(a.key) || !["molekuel", "salz", "edelgas", "ion"].includes(a.typ)) return "";
  const syms = Object.keys(a.r.anz || {}).filter(s => E[s]);
  if (!syms.length) return "";
  let body = "";
  if (a.typ === "molekuel") {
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
const STATUS = { gruen: "✓ passt zum Modell", rot: "! im Modell prüfen", orange: "! kürzen", violett: "Fachlicher Sonderfall", grau: "Grenze des Modells", leer: "" };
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
    return `<span${kl ? ` class="${kl}"` : ""}${farbe ? ` style="color:${farbe}"` : ""}>${esc(c.original)}</span>`;
  }).join("");
  $("spiegel").scrollLeft = $("formel").scrollLeft;
  const schreib = a.status === "gruen" && r.warn.length;
  $("status").dataset.s = a.typ === "fehler" ? "rot" : schreib ? "orange" : a.status;
  const metallIdx = a.typ === "metall" && a.status === "orange";
  const lang = a.typ === "fehler" ? "Eingabe prüfen" : schreib ? "! Schreibweise prüfen" : metallIdx ? "! ohne Index schreiben" : STATUS[a.status] || "";
  const kurz = a.typ === "fehler" ? "✗ Eingabe" : schreib ? "! Schreibweise" : metallIdx ? "! Index" : { gruen: "✓ passt", rot: "! prüfen", orange: "! kürzen", violett: "Sonderfall", grau: "Modellgrenze", leer: "" }[a.status] || "";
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
  zeichne(a);
  teilchenauswahl(r);
  const OHNE = { salz: "Zählbild für das Ionenverhältnis. Die Waage zeigt die Ladungsbilanz der dargestellten Ionen.", metall: "Metalle bilden ein Gitter aus Atomen – es gibt keine Moleküle mit Valenzstrichen.", edelgas: "Edelgas-Atome haben eine volle Außenschale und keine Elektronenpaarbindungen.", ion: "Ein einzelnes Ion hat keine Bindungen, die man als Valenzstriche zeichnen könnte.", molion: "Das Modell zeigt dieses Molekülion als Gruppe – das einfache Bindungsmodell reicht hier nicht." };
  const keine = OHNE[a.typ] || "";
  $("ansicht").querySelectorAll("button").forEach(b => { b.disabled = !!keine; b.title = keine; });
  const ansichtHinweis = keine || (a.mesomerie ? "Die Zeichnung zeigt eine mesomere Grenzstruktur." : "");
  $("ansicht-hinweis").textContent = ansichtHinweis;
  $("ansicht-hinweis").hidden = !ansichtHinweis;
  $("tipp").hidden = $("teilchen-auswahl").hidden;
  // Werte
  const f = r.text.trim() ? fHtml(r) : "–";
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
  let h = a.satz ? `<p>${satzHtml(a.satz)}</p>` : "<p>Tippe eine Formel ein, zum Beispiel H<sub>2</sub>O.</p>";
  if (r.warn.length) h += `<p class="warnung">${r.warn.map(x => satzHtml(x.t)).join(" ")}</p>`;
  if (a.vorschlag && a.vorschlag.length) h += `<div class="vorschlaege">Meintest du ${a.vorschlag.map(v => `<button type="button" data-f="${esc(v)}">${fHtml(v)}</button>`).join("")}</div>`;
  h += herleitungHtml(a);
  $("erklaer").innerHTML = h;
  const det = $("erklaer").querySelector(".herleitung");
  if (det) det.addEventListener("toggle", () => { z.herleitung = det.open; });
  szene(a);
  for (const probe of $("proben").querySelectorAll("button")) {
    probe.setAttribute("aria-pressed", String(probe.dataset.f === z.text));
  }
  const hash = "#" + encodeURIComponent(z.text);
  if (location.hash !== hash && (z.text || location.hash)) history.replaceState(null, "", hash);
}

function zeichne(a) {
  $("flaeche").toggleAttribute("data-salz", a.typ === "salz" && !!a.ionen);
  const sys = $("sys");
  const rect = sys.getBoundingClientRect();
  const W = Math.max(280, Math.round(rect.width));
  const H = Math.max(206, Math.round(rect.height));
  sys.setAttribute("viewBox", `0 0 ${W} ${H}`);
  sys.innerHTML = a.typ === "molekuel" && a.atome
    ? zeichneMolekuel(a, W, H)
    : a.typ === "salz" && a.ionen
      ? zeichneSalz(a, W, H)
      : zeichneSonst(a, W, H);
}

function teilchenauswahl(r) {
  const picker = $("teilchen");
  const optionen = new Map();
  for (const el of $("sys").querySelectorAll("[data-tok]")) {
    const { tok, ion = "" } = el.dataset;
    const symbol = r.toks[tok]?.sym;
    if (!symbol) continue;
    const text = ion === "kat" ? "Positives Ion"
      : ion === "an" ? "Negatives Ion"
      : ion ? "Ion" : `${E[symbol].name} (${symbol})`;
    optionen.set(`${tok}:${ion}`, text);
  }
  const liste = ['<option value="">Auswählen</option>'];
  for (const [wert, text] of optionen) liste.push(`<option value="${wert}">${text}</option>`);
  const html = liste.join("");
  if (picker.dataset.liste !== html) {
    picker.innerHTML = html;
    picker.dataset.liste = html;
  }
  picker.value = z.tok === null ? "" : `${z.tok}:${z.ion || ""}`;
  $("teilchen-auswahl").hidden = optionen.size === 0;
}

/* ---------- Bedienung ---------- */
const inp = $("formel");
const setze = (t, fokus) => { z.text = t; z.tok = null; z.ion = null; inp.value = t; anzeigen(); if (fokus) inp.focus(); };
inp.addEventListener("input", () => { z.text = inp.value; z.tok = null; z.ion = null; anzeigen(); });
inp.addEventListener("scroll", () => { $("spiegel").scrollLeft = inp.scrollLeft; });
inp.addEventListener("keyup", () => { $("spiegel").scrollLeft = inp.scrollLeft; });
function setzeAnsicht(wert) {
  z.ansicht = wert;
  for (const button of $("ansicht").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.v === wert));
  }
}

$("ansicht").addEventListener("click", e => {
  const button = e.target.closest("[data-v]");
  if (!button || button.disabled) return;
  setzeAnsicht(button.dataset.v);
  anzeigen();
});

$("teilchen").addEventListener("change", e => {
  const [tok, ion] = e.target.value.split(":");
  z.tok = tok === "" ? null : Number(tok);
  z.ion = ion || null;
  anzeigen();
});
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
  const n = t.n + +b.dataset.st, s = r.eingabe, id = z.tok;
  const vor = s.slice(0, t.pos[1]), nach = s.slice(t.idx ? t.idx[1] : t.pos[1]);
  if (n < 1) { setze(s.slice(0, t.pos[0]) + nach); return; }
  z.text = vor + (n > 1 ? n : "") + nach; inp.value = z.text; z.tok = id; anzeigen();
});
// Baukasten
const KASTEN = ["H", "C", "N", "O", "F", "P", "S", "Cl", "Br", "I", "He", "Li", "Na", "K", "Mg", "Ca", "Al", "Fe", "Cu", "Zn", "Ag"];
$("kasten").innerHTML = KASTEN.map(s => { const e = E[s]; return `<button type="button" data-el="${s}" title="${e.name} – ${atomKurzInfo(s)}"><i style="background:radial-gradient(circle at 32% 28%,#fff,${e.farbe} 52%,#2a201855)"></i><b style="color:${tinte(s)}">${s}</b><small>${e.art === "nm" ? `${e.arme} Bind.` : e.art === "m" ? e.kat.map(k => k + "+").join("/") : "0 Bind."}</small></button>`; }).join("");
const ladungTeilen = t => { const r = FW.lesen(t); const k = r.Z.findIndex(c => c.k === "lad"); let body = k >= 0 ? t.slice(0, k) : t; body = body.replace(/[\s^]+$/, ""); return { body, q: r.ladung }; };
const ladungText = (body, q) => {
  if (!q) return body;
  const betrag = Math.abs(q);
  const trenner = betrag > 1 || /\d$/.test(body) ? "^" : "";
  return `${body}${trenner}${betrag > 1 ? betrag : ""}${q > 0 ? "+" : "-"}`;
};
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
  ["Wasser hat am Sauerstoff zwei freie Elektronenpaare.", "<b>Ja.</b> Zwei Elektronenpaare verbinden O mit den beiden H-Atomen. Zwei weitere Elektronenpaare bleiben am O frei.", "H2O"],
  ["Wasser kann ein Proton aufnehmen.", "<b>Ja.</b> Ein freies Elektronenpaar am O bildet eine Bindung zum Proton: H₂O + H⁺ → H₃O⁺. Am O bleibt ein freies Elektronenpaar.", "H3O+"],
  ["Sauerstoff schreibt man einfach O.", "<b>Nicht als Stoff.</b> Ein einzelnes O-Atom hat zwei ungepaarte Elektronen. Sauerstoff kommt als O₂ vor, mit einer Doppelbindung.", "O"],
  ["NaCl ist ein Molekül aus einem Natrium und einem Chlor.", "<b>Nein.</b> Kochsalz besteht aus Ionen in einem Gitter. NaCl nennt nur das Verhältnis 1 : 1.", "NaCl"],
  ["Bei MgCl wird die Ladung von Magnesium einfach kleiner.", "<b>Nein.</b> Mg²⁺ bleibt Mg²⁺. Ausgleichen geht nur über die Anzahl: Es braucht zwei Cl⁻.", "MgCl"],
  ["Die Verhältnisformel von Aluminiumoxid lautet AlO.", "<b>Nein.</b> Al³⁺ und O²⁻: +3 gegen −2. Erst bei 2 : 3 (Al₂O₃) gleichen sich +6 und −6 aus.", "AlO"],
  ["Mg₂Cl₄ ist genauso richtig wie MgCl₂.", "<b>Fast.</b> Die Ladungen gehen auf, aber bei Salzen schreibt man das kleinste Verhältnis.", "Mg2Cl4"],
  ["In CO₂ hängen die Sauerstoff-Atome mit einfachen Strichen am C.", "<b>Nein.</b> C (HG IV) hat vier ungepaarte Elektronen, jedes O (HG VI) zwei: Es entstehen zwei Doppelbindungen (4 Elektronenpaarbindungen).", "CO2"],
  ["H₂O₂ ist ein Tippfehler für H₂O.", "<b>Nein.</b> Wasserstoffperoxid geht auf: O–O in der Mitte, an jedem O ein H. Das Modell prüft nach Regeln, nicht nach bekannten Namen.", "H2O2"]
];
$("karten").innerHTML = KARTEN.map(([q, a], i) => `<div class="k"><q>${q}</q><p id="l${i}" hidden>${a}</p><button type="button" data-k="${i}">Im Modell prüfen</button></div>`).join("");
$("karten").addEventListener("click", e => {
  const b = e.target.closest("[data-k]"); if (!b) return; const i = +b.dataset.k; $("l" + i).hidden = false; setze(KARTEN[i][2]);
  window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
});

function stationAnzeigen() {
  const eintrag = stationen[station];
  $("frage").textContent = eintrag.frage;
  $("auftrag").textContent = eintrag.auftrag;
  $("vergleich-titel").textContent = eintrag.titel;
  $("proben").innerHTML = eintrag.proben.map(([formel, name]) =>
    `<button type="button" data-f="${esc(formel)}" aria-pressed="false"><b>${fHtml(formel)}</b><span>${esc(name)}</span></button>`
  ).join("");
  $("zurueck").disabled = station === 0;
  const naechste = stationen[station + 1];
  $("weiter").textContent = naechste ? "Weiter ›" : "Zum Anfang ›";
  $("weiter").title = (naechste || stationen[0]).name;
  for (const button of $("lernliste").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.station) === station));
  }
}

function geheZuStation(index) {
  station = index;
  const eintrag = stationen[station];
  z.herleitung = false;
  setzeAnsicht(eintrag.ansicht || "kugel");
  stationAnzeigen();
  setze(eintrag.proben[0][0]);
  window.scrollTo(0, 0);
}

$("lernliste").innerHTML = stationen.map(({ name }, index) =>
  `<button type="button" data-station="${index}">${esc(name)}</button>`
).join("");
$("lernliste").addEventListener("click", e => {
  const button = e.target.closest("[data-station]");
  if (!button) return;
  $("lernweg-dialog").close();
  geheZuStation(Number(button.dataset.station));
});
$("lernweg").onclick = () => $("lernweg-dialog").showModal();
$("grenzen").onclick = () => $("grenzen-dialog").showModal();
$("zurueck").onclick = () => geheZuStation(station - 1);
$("weiter").onclick = () => geheZuStation((station + 1) % stationen.length);
$("reset").onclick = () => geheZuStation(station);
$("proben").addEventListener("click", e => {
  const button = e.target.closest("[data-f]");
  if (button) setze(button.dataset.f);
});

let startFormel = z.text;
if (location.hash.length > 1) {
  try { startFormel = decodeURIComponent(location.hash.slice(1)); } catch { /* Standardformel verwenden */ }
}
stationAnzeigen();
setze(startFormel);
new ResizeObserver(() => zeichne(FW.pruefen(z.text))).observe($("flaeche"));
}
