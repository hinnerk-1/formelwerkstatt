"use strict";
/* Daten: Elemente, Molekülionen, Ausnahmen, bekannte Stoffe */
const FW = window.FW = {};

/* Alle Elementsymbole (um „gibt es, aber nicht im Modell“ von „kein Element“ zu trennen) */
FW.alleSymbole = new Set(("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og").split(" "));

/* art: nm = Nichtmetall (arme = Bindigkeit/ungepaarte e⁻, ae = Außenelektronen, hg = Hauptgruppe, an = Ladung als Anion),
   m = Metall (kat = mögliche Ladungen, hg/ae bei Hauptgruppen), eg = Edelgas
   farbe: Kugelfarbe (an übliche Molekülbaukästen angelehnt) */
FW.E = {
  H:  { name: "Wasserstoff", art: "nm", hg: "I", ae: 1, arme: 1, an: -1, anName: "Hydrid", farbe: "#f4f4f0", r: .72 },
  B:  { name: "Bor", art: "nm", hg: "III", ae: 3, arme: 3, farbe: "#f2b28a", r: .92 },
  C:  { name: "Kohlenstoff", art: "nm", hg: "IV", ae: 4, arme: 4, farbe: "#3b4148", r: 1 },
  N:  { name: "Stickstoff", art: "nm", hg: "V", ae: 5, arme: 3, an: -3, anName: "Nitrid", farbe: "#3d6fe0", r: .98 },
  O:  { name: "Sauerstoff", art: "nm", hg: "VI", ae: 6, arme: 2, an: -2, anName: "Oxid", farbe: "#e2403a", r: .96 },
  F:  { name: "Fluor", art: "nm", hg: "VII", ae: 7, arme: 1, an: -1, anName: "Fluorid", farbe: "#9fe07a", r: .9 },
  Si: { name: "Silicium", art: "nm", hg: "IV", ae: 4, arme: 4, farbe: "#d9b48a", r: 1.08 },
  P:  { name: "Phosphor", art: "nm", hg: "V", ae: 5, arme: 3, an: -3, anName: "Phosphid", farbe: "#f08a2c", r: 1.06 },
  S:  { name: "Schwefel", art: "nm", hg: "VI", ae: 6, arme: 2, an: -2, anName: "Sulfid", farbe: "#f1d23a", r: 1.06 },
  Cl: { name: "Chlor", art: "nm", hg: "VII", ae: 7, arme: 1, an: -1, anName: "Chlorid", farbe: "#3cc25a", r: 1.04 },
  Br: { name: "Brom", art: "nm", hg: "VII", ae: 7, arme: 1, an: -1, anName: "Bromid", farbe: "#a8322c", r: 1.08 },
  I:  { name: "Iod", art: "nm", hg: "VII", ae: 7, arme: 1, an: -1, anName: "Iodid", farbe: "#8a4fc0", r: 1.12 },
  He: { name: "Helium", art: "eg", hg: "VIII", ae: 2, farbe: "#d8f4f7", r: .8 }, Ne: { name: "Neon", art: "eg", hg: "VIII", ae: 8, farbe: "#d8f4f7", r: .86 },
  Ar: { name: "Argon", art: "eg", hg: "VIII", ae: 8, farbe: "#d8f4f7", r: .96 }, Kr: { name: "Krypton", art: "eg", hg: "VIII", ae: 8, farbe: "#d8f4f7", r: 1 }, Xe: { name: "Xenon", art: "eg", hg: "VIII", ae: 8, farbe: "#d8f4f7", r: 1.06 },
  Li: { name: "Lithium", art: "m", hg: "I", ae: 1, kat: [1], farbe: "#c58de6", r: .96 },
  Na: { name: "Natrium", art: "m", hg: "I", ae: 1, kat: [1], farbe: "#9a6ae0", r: 1.04 },
  K:  { name: "Kalium", art: "m", hg: "I", ae: 1, kat: [1], farbe: "#7a52c8", r: 1.12 },
  Rb: { name: "Rubidium", art: "m", hg: "I", ae: 1, kat: [1], farbe: "#6a46b4", r: 1.14 }, Cs: { name: "Caesium", art: "m", hg: "I", ae: 1, kat: [1], farbe: "#5a3aa0", r: 1.16 },
  Be: { name: "Beryllium", art: "m", hg: "II", ae: 2, kat: [2], farbe: "#b9e07a", r: .9 },
  Mg: { name: "Magnesium", art: "m", hg: "II", ae: 2, kat: [2], farbe: "#7bd16a", r: 1 },
  Ca: { name: "Calcium", art: "m", hg: "II", ae: 2, kat: [2], farbe: "#5fb85a", r: 1.08 },
  Sr: { name: "Strontium", art: "m", hg: "II", ae: 2, kat: [2], farbe: "#4aa050", r: 1.1 }, Ba: { name: "Barium", art: "m", hg: "II", ae: 2, kat: [2], farbe: "#3a8a46", r: 1.12 },
  Al: { name: "Aluminium", art: "m", hg: "III", ae: 3, kat: [3], farbe: "#b8b2c4", r: 1.02 },
  Fe: { name: "Eisen", art: "m", kat: [2, 3], farbe: "#d0743a", r: 1.02 },
  Cu: { name: "Kupfer", art: "m", kat: [1, 2], farbe: "#c8814a", r: 1 },
  Zn: { name: "Zink", art: "m", kat: [2], farbe: "#8e98b4", r: 1 },
  Ag: { name: "Silber", art: "m", kat: [1], farbe: "#c8ccd4", r: 1.04 },
  Mn: { name: "Mangan", art: "m", kat: [2], farbe: "#9c7ab4", r: 1 },
  Sn: { name: "Zinn", art: "m", hg: "IV", ae: 4, kat: [2, 4], farbe: "#a8aab4", r: 1.06 },
  Pb: { name: "Blei", art: "m", hg: "IV", ae: 4, kat: [2, 4], farbe: "#6e7280", r: 1.1 }
};

/* Molekülionen: Zusammensetzung → Ladung */
FW.IONEN = [
  { f: "OH", z: { O: 1, H: 1 }, q: -1, name: "Hydroxid" },
  { f: "O2", z: { O: 2 }, q: -1, name: "Superoxid", innen: "Die tiefgestellte 2 zählt zwei Sauerstoffatome. Das Superoxid-Ion ist ein Radikalion. Seine Bindung wird hier nicht als Lewis-Formel gezeichnet." },
  { f: "O2", z: { O: 2 }, q: -2, name: "Peroxid", innen: "Zwei Sauerstoffatome sind durch eine Einfachbindung verbunden. Die Gesamtladung des Peroxid-Ions beträgt 2−." },
  { f: "NO2", z: { N: 1, O: 2 }, q: -1, name: "Nitrit" },
  { f: "NO3", z: { N: 1, O: 3 }, q: -1, name: "Nitrat", innen: "In einer Lewis-Grenzstruktur trägt N die Formalladung +1, zwei O-Atome tragen je −1. Im Nitrat-Ion sind alle drei N–O-Bindungen gleichwertig." },
  { f: "HCO3", z: { H: 1, C: 1, O: 3 }, q: -1, name: "Hydrogencarbonat" },
  { f: "SO4", z: { S: 1, O: 4 }, q: -2, name: "Sulfat", innen: "Die Kapsel steht für das gesamte Ion. Die S–O-Bindungen werden in dieser Ansicht nicht aufgelöst." },
  { f: "CO3", z: { C: 1, O: 3 }, q: -2, name: "Carbonat" },
  { f: "PO4", z: { P: 1, O: 4 }, q: -3, name: "Phosphat", innen: "Im Inneren bildet das P-Atom mehr als drei Bindungen – mehr, als das einfache Bindungsmodell zeigt." },
  { f: "NH4", z: { N: 1, H: 4 }, q: 1, name: "Ammonium" }
];

/* Gibt es, sprengt aber das einfache Bindungsmodell (Schlüssel: Formel in Hill-Schreibweise ohne Einsen, mit Ladung) */
FW.AUSNAHMEN = {
  "NO": "Stickstoffmonoxid gibt es (Autoabgas). Es hat ein ungepaartes Elektron – das einfache Bindungsmodell reicht hier nicht.",
  "NO2": "Stickstoffdioxid gibt es (braunes Abgas). Es hat ein ungepaartes Elektron – das einfache Bindungsmodell reicht hier nicht.",
  "N2O": "Distickstoffmonoxid (Lachgas) gibt es. Es lässt sich nur mit Ladungen im Molekül beschreiben.",
  "O3": "Ozon gibt es. Es lässt sich nur mit Ladungen im Molekül beschreiben.",
  "O2S": "Schwefeldioxid gibt es. Schwefel bildet hier mehr als zwei Bindungen.",
  "O3S": "Schwefeltrioxid gibt es. Schwefel bildet hier mehr als zwei Bindungen.",
  "H2O4S": "Schwefelsäure gibt es. Schwefel bildet hier mehr als zwei Bindungen.",
  "H2O3S": "Schweflige Säure gibt es. Schwefel bildet hier mehr als zwei Bindungen.",
  "HNO3": "Salpetersäure gibt es. Stickstoff trägt hier eine Ladung im Molekül.",
  "H3O4P": "Phosphorsäure gibt es. Phosphor bildet hier mehr als drei Bindungen.",
  "Cl5P": "Phosphorpentachlorid gibt es. Phosphor bildet hier fünf Bindungen.",
  "F6S": "Schwefelhexafluorid gibt es. Schwefel bildet hier sechs Bindungen.",
  "ClO2": "Chlordioxid gibt es. Es hat ein ungepaartes Elektron.",
  "CN-": "Das Cyanid-Ion gibt es. Ladung und Dreifachbindung passen nicht ins einfache Bindungsmodell."
};

/* Gerüste bekannter Stoffe, die die einfache Suche nicht trifft (Schlüssel wie FW.STOFFE; schwere Atome nach Reihenfolge, H füllt den Rest) */
FW.GERUESTE = {
  "CO": "C1#O1",
  "ethanol": "C1-C2 C2-O1",
  "dimethylether": "C1-O1 O1-C2",
  "C2H4O2": "C1-C2 C2=O1 C2-O2",                                                  // Essigsäure CH3–COOH
  "CH2O3": "C1=O1 C1-O2 C1-O3",                                                   // Kohlensäure (HO)2C=O
  "C6H12O6": "O1=C1 C1-C2 C2-C3 C3-C4 C4-C5 C5-C6 C2-O2 C3-O3 C4-O4 C5-O5 C6-O6"  // Glucose, offene Kette
};

/* Bekannte Stoffe für Namen und Alltagsszene */
FW.STOFFE = {
  "H2O": ["Wasser", "wasser"], "H2O2": ["Wasserstoffperoxid", "flasche"], "CO2": ["Kohlenstoffdioxid", "sprudel"], "CO": ["Kohlenstoffmonoxid", "melder"],
  "CH4": ["Methan (Erdgas)", "herd"], "H3N": ["Ammoniak", "reiniger"], "O2": ["Sauerstoff", "atmen"], "N2": ["Stickstoff", "luft"], "H2": ["Wasserstoff", "flasche"],
  "Cl2": ["Chlor", "flasche"], "ClH": ["Chlorwasserstoff (Gas)", "flasche"], "ClNa": ["Natriumchlorid (Kochsalz)", "salz"], "Cl2Mg": ["Magnesiumchlorid", "kristall"],
  "CCaO3": ["Calciumcarbonat (Kalk)", "kalk"], "HNaO": ["Natriumhydroxid", "flasche"], "Al2O3": ["Aluminiumoxid", "stein"], "Fe2O3": ["Eisen(III)-oxid (Rost)", "rost"],
  "CuO": ["Kupfer(II)-oxid", "stein"], "ethanol": ["Ethanol (Alkohol)", "flasche"], "dimethylether": ["Dimethylether", "flasche"], "CH3": ["Methylradikal", "flasche"], "C6H12O6": ["Glucose (Traubenzucker)", "zucker"], "C3H8": ["Propan", "herd"],
  "C2H6": ["Ethan", "herd"], "C2H4": ["Ethen", "obst"], "C2H2": ["Ethin", "flamme"], "H3O+": ["Oxonium-Ion", "saeure"], "HO-": ["Hydroxid-Ion", "seife"],
  "H4N+": ["Ammonium-Ion", "duenger"], "MgO": ["Magnesiumoxid", "flamme"], "CaO": ["Calciumoxid (Branntkalk)", "stein"], "Na+": ["Natrium-Ion", "wasser"], "Cl-": ["Chlorid-Ion", "wasser"],
  "H+": ["Wasserstoff-Ion (Proton)", "saeure"], "O2-": ["Oxid-Ion", "stein"], "CO32-": ["Carbonat-Ion", "kalk"], "CHO3-": ["Hydrogencarbonat-Ion", "sprudel"],
  "He": ["Helium", "ballon"], "Ne": ["Neon", "leuchte"], "Ar": ["Argon", "luft"], "CH4O": ["Methanol", "flasche"], "CH2O": ["Methanal (Formaldehyd)", "flasche"], "CH2O2": ["Methansäure (Ameisensäure)", "flasche"],
  "C2H4O2": ["Ethansäure (Essigsäure)", "essig"], "CH2O3": ["Kohlensäure", "sprudel"], "H2S": ["Schwefelwasserstoff", "ei"], "CaCl2": ["Calciumchlorid", "kristall"],
  "Na2O4S": ["Natriumsulfat", "kristall"], "CaH2O2": ["Calciumhydroxid", "wasser"], "ClH4N": ["Ammoniumchlorid (Salmiak)", "kristall"], "KNO3": ["Kaliumnitrat", "duenger"], "AgCl": ["Silberchlorid", "niederschlag"]
};

/* Eigene Sätze zur Alltagsszene je Stoff (Schlüssel wie in FW.STOFFE); ohne Eintrag gilt der Satz der Szene */
FW.STOFFTEXT = {
  "ClNa": "Kochsalz besteht aus Ionen. Jedes Körnchen ist ein winziger Kristall.",
  "Cl2Mg": "Magnesiumchlorid ist ein Salz aus Ionen. Man gewinnt es unter anderem aus Meerwasser.",
  "CaCl2": "Calciumchlorid ist ein Salz aus Ionen. Es zieht Wasser an und dient als Trockenmittel und Streusalz.",
  "Na2O4S": "Natriumsulfat ist ein Salz aus Ionen. Man findet es zum Beispiel in Waschpulvern.",
  "ClH4N": "Ammoniumchlorid (Salmiak) ist ein Salz aus Ionen. Es würzt manche Lakritze.",
  "AgCl": "Silberchlorid ist ein Salz aus Ionen, das sich kaum in Wasser löst: Es fällt als weißer Niederschlag aus.",
  "Na+": "Natrium-Ionen gibt es als einzelne Teilchen vor allem gelöst in Wasser, zum Beispiel im Meer.",
  "Cl-": "Chlorid-Ionen gibt es als einzelne Teilchen vor allem gelöst in Wasser, zum Beispiel im Meer.",
  "CaO": "Branntkalk entsteht beim Brennen von Kalkstein. Mit Wasser reagiert er heftig und wird heiß.",
  "CaH2O2": "Kalkwasser ist eine Lösung von Calciumhydroxid in Wasser. Mit Kohlenstoffdioxid wird es trüb – so weist man CO2 nach.",
  "ClH": "Chlorwasserstoff ist ein stechend riechendes Gas. Löst es sich in Wasser, entsteht Salzsäure.",
  "CH2O3": "Kohlensäure entsteht in kleinen Mengen, wenn sich Kohlenstoffdioxid in Wasser löst. Was im Mineralwasser sprudelt, ist das Gas CO2.",
  "H2O2": "Verdünntes Wasserstoffperoxid dient zum Bleichen und Desinfizieren.",
  "H2": "Wasserstoff ist das leichteste aller Gase.",
  "Cl2": "Chlor ist ein giftiges, gelbgrünes Gas. Man nutzt es zum Desinfizieren, etwa von Schwimmbadwasser.",
  "HNaO": "Natriumhydroxid ist stark ätzend. In Wasser gelöst heißt es Natronlauge.",
  "ethanol": "Ethanol ist der Alkohol in Getränken, Desinfektionsmitteln und Brennspiritus.",
  "dimethylether": "Das O-Atom verbindet zwei Methylgruppen. Dimethylether und Ethanol haben die gleiche Summenformel C2H6O.",
  "CH3": "Das Methylradikal ist ein reaktives Teilchen mit einem ungepaarten Elektron.",
  "CH4O": "Methanol ist giftig und darf nicht getrunken werden.",
  "CH2O": "Methanal (Formaldehyd) ist ein stechend riechendes Gas. In Wasser gelöst konserviert es als Formalin.",
  "CH2O2": "Ameisensäure steckt im Gift der Ameisen und in Brennnesseln.",
  "Al2O3": "Aluminiumoxid bildet Edelsteine wie Rubin und Saphir und dient als Schleifmittel (Korund).",
  "CuO": "Kupfer(II)-oxid ist ein schwarzes Pulver. Es entsteht, wenn Kupfer an der Luft stark erhitzt wird.",
  "MgO": "Magnesium verbrennt mit grellweißem Licht. Dabei entsteht Magnesiumoxid.",
  "N2": "Knapp vier Fünftel der Luft bestehen aus Stickstoff.",
  "Ar": "Argon macht nur etwa 1 % der Luft aus und reagiert kaum mit anderen Stoffen.",
  "H4N+": "Ammonium-Ionen stecken in vielen Düngern.",
  "H+": "In Wasser hängt sich H⁺ sofort an ein Wassermolekül: Es entsteht H₃O⁺. Das macht Lösungen sauer.",
  "O2-": "Oxid-Ionen stecken in vielen Gesteinen und im Rost – immer zusammen mit Metall-Ionen.",
  "CHO3-": "Hydrogencarbonat-Ionen stecken in Mineralwasser und im Natron von Backpulver.",
  "KNO3": "Kaliumnitrat ist ein Salz aus Ionen und versorgt Pflanzen als Dünger mit Kalium und Stickstoff."
};

/* Beispiele im Pult */
FW.BEISPIELE = ["H2O", "CO2", "NH3", "CH4", "O2", "NaCl", "MgCl2", "Al2O3", "Ca(OH)2", "C2H6O"];
