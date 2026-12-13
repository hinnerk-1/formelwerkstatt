# Übergabe-Prompt: Die Formelwerkstatt (Chemische Formeln, Klasse 7–10)

Erst lesen, dann `git pull`, dann am Stand im Repo weiterarbeiten. Verbindlich: `DESIGNREGELN.md` und `MATHE-PRUEFLISTE.md` (gilt sinngemäß) im Repo hinnerk-1/nw-lernseiten. Vorbild für Aufbau und Technik: `hinnerk-1/mathewerkstatt`. Eigenes Design.

## Ziel
Lernende tippen eine Formel ein (H2O, MgCl2, H3O+ …) und sehen sie **1:1** als Modell: Jedes Zeichen der Eingabe hat die Farbe seines Atoms, jeder Index erzeugt genauso viele Kugeln. Das Modell zeigt sofort, ob die Formel aufgeht, und **warum nicht**: freie Arme leuchten rot, bei Salzen zeigt eine Waage den Ladungsausgleich. **Nur erklären**, keine Übungen. Nichts wird als falsch markiert, nur weil es selten ist: geprüft wird nach Regeln (Bindigkeit, Ladungsausgleich), nicht nach einer Liste.

## Inhalt
- Moleküle (Nichtmetalle): Kugeln mit Armen (H 1, O/S 2, N/P 3, C/Si 4, Halogene 1), Einfach-, Doppel-, Dreifachbindungen; Ansicht Valenzstrichformel.
- Salze (Metall + Nichtmetall, Molekülionen OH⁻, NO₃⁻, SO₄²⁻, CO₃²⁻, PO₄³⁻, NH₄⁺, HCO₃⁻): Ionen mit Ladung, Waage, Verhältnisformel statt Molekül.
- Ladungen in der Eingabe (H3O+, OH-, Na+), Koeffizient (2H2O) gegen Index.
- Eingabefehler erkennen und erklären: Kleinbuchstaben (h2o), Null statt O (H30), unbekannte Symbole.
- Ausnahmen, die es gibt, die aber das einfache Armmodell sprengen (CO, NO, SO2, H2SO4 …): als „gibt es, Modell reicht nicht“ kennzeichnen, nicht rot.

## Technik
Statisch ohne Build (bei jeder Änderung `?v=` in index.html hochzählen, sonst zeigen Handys bis zu 10 min die alte Fassung): `index.html`, `style.css`, `daten.js` (Elemente, Ionen, Ausnahmen, bekannte Stoffe), `modell.js` (Lesen, Prüfen, Anordnen), `app.js` (Oberfläche, Zeichnen). Erst lokal, Veröffentlichung (öffentliches Repo, Pages) nur nach ausdrücklichem Ja des Nutzers.

## Stand
13.12.2026: Recherche und erster Bau, lokal geprüft (1180×820, 820×1180, 390×844, Antippen, Baukasten, Ladung, Prüfkarten). Online seit 13.12.2026: https://hinnerk-1.github.io/formelwerkstatt/ Offen: Kerncurriculum Niedersachsen auf NIBIS prüfen, echtes iPad/iPhone.
13.12.2026 (Mängelliste, lokal, nicht veröffentlicht): einatomige Ionen (Cl⁻, O²⁻, N³⁻, H⁺, H⁻) als Ionen; CO₃²⁻ und HCO₃⁻ im Armmodell, SO₄²⁻/NO₃⁻/PO₄³⁻ mit eigenem Satz je Ion (`innen` in FW.IONEN); Gerüste ohne O–O-Ketten, Vorlagen für Essigsäure, Kohlensäure, Glucose (`FW.GERUESTE`), Zeichnung mit Seitenästen; freie Elektronenpaare in der Valenzstrich-Ansicht (nicht bei Ausnahmen); Koeffizient bei Salzen, Ionen, Edelgasen, Metallen; ganze Ionen im Salz antippen und zählen.
