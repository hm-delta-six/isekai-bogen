# Mein ISEKAI Charakterbogen

Eigener Foundry-VTT-Charakterbogen fuer das TTRPG-LBDS-Hausregelsystem (Actor-Sheet fuer das System `pf1`).

## Installation

In Foundry unter **Konfiguration -> Add-on Module -> Modul installieren** diese Manifest-URL eintragen:

```
https://github.com/hm-delta-six/isekai-bogen/releases/latest/download/module.json
```

Danach meldet Foundry neue Versionen selbst, ein Klick auf **Update** genuegt.

## Token-Balken

Die drei Pools liegen unter diesen Pfaden und sind in der Token-Konfiguration
bzw. in Bar Brawl als Attribut einzutragen:

```
isekai.hp
isekai.mp
isekai.ap
```

Keine Pfade unter `attributes` oder `resources` verwenden: beide Namensraeume
gehoeren pf1. `attributes.hp.max` berechnet pf1 aus Klassen-Trefferwuerfeln neu
und setzt es ohne pf1-Klassen auf 0. In `resources` liegen die
Klassen-Ressourcen; eigene Eintraege dort lassen die Datenvorbereitung von pf1
bei jedem actor.update abstuerzen.

Damit die Felder ueberhaupt existieren, muss der Bogen eines Charakters einmal
geoeffnet worden sein.

Die drei Pfade stehen sowohl in der Token-Konfiguration eines Akteurs als auch
in der Standard-Token-Konfiguration zur Auswahl. Letztere kennt keinen Akteur
und leitet ihre Liste sonst aus dem pf1-Datenmodell ab, in dem die Felder nicht
vorkommen; scripts/token-bars.js erweitert deshalb die Ermittlung selbst.

## Funktionen

- Abgeleitete Werte (HP/MP/AP, AW, VW, Initiative, Skill-Caps, Waffenschaden) aus Rasse, Klasse, Raritaet und Titel-Boni
- Waffenangriff nach Wiki-Regel: Erfolgschance = 50 x (AW / VW), W100 unter der Chance trifft
- Skill-Proben additiv: `1d100 + Skill-Level + Attribut (inkl. Titel-Boni) + Modifikator`
- Vergleichende Proben gegen beliebig viele markierte Tokens
- Verdeckte Wuerfe fuer den Spielleiter

## Skills

Der Skill-Reiter zeigt vier Tabellen, alphabetisch sortiert. Alle Skills liegen
weiter in einer Liste, die Kategorie steuert nur die Zuordnung — Verknuepfungen
von Waffen und Resistenzen bleiben davon unberuehrt.

| Kategorie | Bedeutung |
|---|---|
| Fertigkeiten | Haengen von nichts ab und aendern nichts. Offen oder vergleichend gewuerfelt. |
| Aktive Skills | Werden mit einer Waffe oder einem Zauber eingesetzt. |
| Angriffs-Modifikationen | Veraendern einen Angriff, vergleichbar mit Talenten. |
| Passive Skills | Immer aktiv, kein Wurf noetig. |

Bestehende Skills landen unter Fertigkeiten und lassen sich dort umsortieren,
indem man sie loescht und in der richtigen Tabelle neu anlegt.

Jede Kategorie rechnet ihren Bonus anders. Das Fragezeichen neben der
Ueberschrift zeigt die Regel beim Ueberfahren mit der Maus.

Das Attribut zaehlt ueberall gleich: halb, abgerundet, und mit der
Raritaetsstufe vervielfacht. Nur der Levelteil haengt an der Kategorie.

| Kategorie | Bonus |
|---|---|
| Fertigkeiten | Raritaetsstufe x (Skill-Level + Attribut / 2) |
| Aktive Skills | Skill-Level + Raritaetsstufe x Attribut / 2 |
| Angriffs-Modifikationen | Raritaetsstufe x (Skill-Level + Attribut / 2) |
| Passive Skills | Skill-Level x Raritaetsstufe / 2 + Raritaetsstufe x Attribut / 2 |

Fruehere Fassungen rechneten das Attribut je Kategorie voll, halb oder gar
nicht. Dabei verschwand sein Anteil nach oben hin: der Levelteil waechst mit
der Raritaet, ein flaches Attribut haelt nicht mit. So bleibt der Anteil bei
jeder Raritaet gleich gross.

Die Skill-Probe wuerfelt 1d100 + Bonus + Modifikator. Der Angriffswert bleibt
bei seiner eigenen Formel. Bei einer Resistenz ist der Bonus die
Schadensreduktion selbst (Skill-Level x Machtfaktor) und bleibt ohne
Attribut, damit beide Zahlen nicht auseinanderlaufen.

## Skill-Baum

Im Reiter **Skills** öffnet **Skill-Baum öffnen** ein Fenster mit allen 459 Skills
des TTRPG-LBDS-Baums. Ohne Bogen geht es aus der Makroleiste:

```js
game.isekaiBogen.openSkillTree();   // gewählter Token, sonst der eigene Charakter
```

- **Bereiche** als Reiter, die Skills stehen in Spalten nach Ebene (1 bis 7).
- **Skill anklicken:** Beschreibung, Wirkung je Rarität, Voraussetzungen, alle
  enthaltenen Vorstufen ("Enthält") und die Skills, die darauf aufbauen. Im Baum
  sind die Vorstufen blau und die Nachfolger gelb markiert.
- **Was jede Rarität bringt** steht als Tabelle mit Wirkung und Kosten. Die
  Zeilen zählen zusammen: jede Rarität schreibt nur, was sich zur Rarität
  darunter ändert. Bei **Waffenskills** steht der Schaden stattdessen als
  Formel über der Tabelle — die Raritätsstufe steckt schon darin —, und die
  Tabelle trägt nur den **Bonuseffekt**, den die Rarität zusätzlich
  freischaltet, oder „keiner". Jeder Bonuseffekt nennt eine Zahl oder eine
  Regel mit Wurf, damit er anwendbar ist.
- Ein **Haken** zeigt Skills, die der Charakter schon im Bogen hat.
- **Zum Bogen hinzufügen** legt den Skill mit seiner Einstiegsrarität und Level 1 an.
  Die Voraussetzung ist: jeder Elternskill steht im Bogen auf mindestens Level 5
  (Ebene 2), 10 (Ebene 3), 15 (Ebene 4), 20 (Ebene 5), 30 (Ebene 6) oder 40 (Ebene 7).
  Spieler kommen nur mit erfüllten Voraussetzungen durch, der Spielleiter darf
  nach einer Rückfrage trotzdem vergeben.

Die Daten liegen in `data/skill-baum.json`. Die Vorlage dazu mit Suche und
Rechnern ist `docs/skill-baum.html` und läuft in jedem Browser.

### Eigene Skills

Der Spielleiter legt über **+ Eigener Skill** (oben rechts im Fenster) neue
Skills an. Sie gelten für die ganze Welt und stehen im Baum kursiv.

| Feld | Bedeutung |
|---|---|
| Ebene | 1 bis 7. Ebene 1 hat keine Eltern, ab Ebene 2 braucht der Skill mindestens einen. |
| Elternskills | beliebig viele, aus dem ganzen Baum. Nur Skills unterhalb der Ebene sind wählbar. Mehrere Eltern machen eine Verschmelzung. |
| Bereich, Typ, Attribut, Kosten | wie bei den mitgelieferten Skills |
| Beschreibung | was der Skill bewirkt |
| Neu pro Rarität | optional, eine Zeile je Rarität, z. B. `Rare: Das Licht folgt dem Ziel.` |

Die Einstiegsrarität folgt der Ebene (Ebene 1 und 2 Common, 3 Uncommon, 4 Rare,
5 Epic, 6 Legendary, 7 Transzendiert). Steht der tiefste Elternskill mehr als
eine Ebene unter dem neuen Skill, gibt es einen Hinweis; gespeichert wird trotzdem.
Eigene Skills lassen sich bearbeiten und löschen, solange kein anderer Skill auf
ihnen aufbaut. Bereits vergebene Skills in Bögen bleiben davon unberührt.

## Waffenschaden: Bonus pro Würfel

Neben dem Festbonus hat jede Waffe das Feld **+ je Würfel**. Es wird zu jedem
Würfel addiert, danach multipliziert der Machtfaktor:

```
Schaden = (Würfel + Würfelbonus) x Machtfaktor + Attribut + halber AW-Skill
          + Skill-Level der Waffe + Waffenbonus
```

Mit Würfelbonus 3 auf einem W10 heißt das: Common 1W+3, Uncommon 2W+6,
Rare 4W+12, Epic 8W+24. Der Festbonus (Spalte **Bonus**) kommt weiter nur
einmal dazu und erhöht auch den Angriffswert.

## Angriffs-Modifikationen

In der Waffenkarte legt **+ SKILL** eine Modifikation an. Sie besteht aus:

- **Skill** aus der Kategorie Angriffs-Modifikationen
- **Bonustyp**: AW, Schaden, Anzahl Gegner oder Reichweite
- **Bonushoehe**: berechnet als Raritaetsstufe x Skill-Level, nicht eingebbar
- **Kosten**: Wert und Ressource (HP, MP oder AP)

Bei Bonustyp **Anzahl Gegner** zaehlt hoechstens die Raritaetsstufe des Skills
als zusaetzliche Ziele, nicht Level x Stufe. Steht die Waffe auf
Einzelangriff, wird daraus automatisch ein Angriff auf markierte Gegner mit
1 + Bonus Zielen.

Im Angriffsdialog steht jede Modifikation als Haken. Nicht bezahlbare
Modifikationen sind gesperrt und nennen den fehlenden Betrag. Angehakte
Modifikationen erhoehen AW, Schaden, Zielzahl oder Flaechengroesse, die Kosten
werden beim Angriff abgezogen und im Chat genannt.

## Waffen und Skills

Jede Waffe verweist in der Spalte **Skill** auf einen Skill aus der Skill-Liste
des Charakters. Von dort kommen beide Werte, die der Angriffswert braucht:

```
AW = 10 + AW-Skill + Skill-Level der Waffe + Machtfaktor des Skills
     + steuerndes Attribut des Skills + allgemeine Boni + Waffenbonus
```

Der Machtfaktor des Angriffsskills kommt aus dessen Raritaet: Common 1,
Uncommon 2, Rare 4, Epic 8, Legendary 16, Transzendiert 32. Er zaehlt flach
auf AW und auf den Schaden. Davon getrennt multipliziert der Machtfaktor der
*Waffe* weiterhin den Schadenswuerfel.

### Der hoehere Wert zaehlt

Die Waffenskills gehen von unten nach oben von der einzelnen Waffe zur Breite:
unten *Einhaendige Schwerter*, darueber *Schwertkampf*, darueber
*Klingenwaffen*, an der Spitze *Absolute Waffenmeisterschaft*. Ein breiter
Skill fuehrt auch die Waffen seiner Vorstufen — im Baum steht dafür `breit`,
und der Baum rechnet daraus aus, welche Skills er mit abdeckt.

Die Waffe nennt weiter nur einen Skill. Hat der Charakter darueber einen
breiteren, zaehlt automatisch der hoehere der beiden Werte: verglichen wird
Skill-Level x Raritaetsstufe plus das steuernde Attribut. Der schmale Skill
verschwindet dabei nicht — er zaehlt weiter, wenn er mehr bringt. Welcher
Skill gilt, steht in der Herkunft des Angriffswerts.

Ableitung allein genuegt dafuer nicht: *Fesselwaffen* bauen auf *Ringen &
Griffe* auf, ersetzen aber keinen Griff, und *Wurfsprengsaetze* sind keine
Wurfklinge. Darum traegt nur, was wirklich dieselbe Waffe fuehrt, das
Merkmal.

Jede Waffe traegt ausserdem eine Mehrfachauswahl der Schadensarten
(Hieb, Stich, Wucht, Feuer, Saeure, Elektrizitaet, Schall, Kaelte, Energie).

Derselbe Skill zaehlt auch auf den Schaden:

```
Schaden = Wuerfel x Machtfaktor der Waffe + Attribut des Skills
          + halber AW-Skill + Skill-Level + Machtfaktor des Skills + Waffenbonus
```

Angriffswert und Schaden nutzen dasselbe Attribut: das des verknuepften Skills.
Ein Bogen auf einem DEX-Skill rechnet also auch den Schaden mit DEX. Ohne
Verknuepfung ist es STR.

Das Level wird nicht an der Waffe gepflegt. Steigt der Skill in der Skill-Liste,
steigt der Angriffswert sofort mit. Ohne Verknuepfung zaehlt der Skill als 0 und
das Attribut ist STR.

## Ruestung, Resistenzen und Schadensarten

Eine Ruestung hat DR, Haltbarkeit und eine Mehrfachauswahl der Schadensarten,
gegen die ihre DR zaehlt. Gegen jede nicht gewaehlte Art ist ihre DR null; ein
Eintrag ohne Auswahl schuetzt gegen alles.

Resistenzen sind passive Skills. Sie rechnen nach genau einer Formel:

```
Schadensreduktion = Skill-Level x Machtfaktor der Raritaetsstufe
```

Machtfaktor: Common 1, Uncommon 2, Rare 4, Epic 8, Legendary 16,
Transzendiert 32. Es gibt keine Prozentdeckel und keinen Unterschied zwischen
spezialisierten und allgemeinen Resistenzen mehr.

Welche Schadensarten ein Skill abdeckt und welche Eltern er stilllegt, bringt
er aus dem Skill-Baum mit. Legt ein vorhandener Skill einen anderen still,
zaehlt der stillgelegte nicht mehr mit; alle uebrigen addieren sich. Bedingte
Resistenzen wie Arkane Resistenz wirken nur gegen eine bestimmte Quelle und
werden deshalb getrennt ausgewiesen.

Ein abgeleiteter Skill startet mit dem abgerundeten Durchschnitt der
Elternlevel, die der Charakter bereits hat.

Die Kampfwerte zeigen die Summe je Schadensart aus Ruestung und Resistenzen.

## Angriffsbereich

Jede Waffe hat ein Feld **Bereich** und dahinter ein Groessenfeld. Der Wuerfel
an der Waffe und `game.isekaiBogen.attack()` greifen danach an.

| Bereich | Groesse (1 Kaestchen = 5 Fuss / 1,5 m) |
|---|---|
| Einzelangriff | keine, Feld gesperrt |
| Markierte Gegner | hoechstens Skill-Level Ziele |
| Kegel | Raritaetsstufe x Skill-Level Kaestchen lang, 53 Grad |
| Kreis | Raritaetsstufe x Skill-Level / 2 Kaestchen Durchmesser |
| Linie | Raritaetsstufe x Skill-Level x 2 Kaestchen lang, 1 breit |

Raritaetsstufe und Skill-Level sind die der Waffe bzw. ihres verknuepften
Skills. Leeres Groessenfeld heisst volle Groesse; der Hoechstwert steht als
Platzhalter darin und waechst mit dem Skill. Wer die Flaeche kleiner eintraegt,
bekommt -1 AW pro Kaestchen. Weniger markierte Ziele kosten nichts.

- **Markierte Gegner:** Schaden auf alle markierten Tokens. Sind mehr markiert
  als erlaubt, wird der Angriff mit Hinweis verweigert.
- **Kegel, Kreis, Linie:** nach dem Dialog wird die Flaeche auf der Karte
  platziert (Klick setzt, Shift/Strg + Mausrad dreht, Rechtsklick bricht ab).
  Getroffen ist jeder Token, der mindestens zur Haelfte in der Flaeche steht,
  ausser dem Angreifer selbst.

Jedes Ziel bekommt einen eigenen Angriffswurf gegen seinen VW und bei einem
Treffer einen eigenen Schadenswurf. Gegner im selben Angriff koennen also
unterschiedlich getroffen werden.

## Vergleichende Proben

Ein Klick auf den Wuerfel neben einem Skill oeffnet den Probendialog.

| Markierte Tokens | Gegenstueck konfiguriert | Ergebnis |
|---|---|---|
| keine | egal | offener Wurf |
| eines oder mehrere | nein | offener Wurf |
| eines oder mehrere | ja | vergleichender Wurf gegen jedes Ziel |

Mehrere Ziele markieren: erstes mit `T`, weitere mit `Shift+T`.
Bei Gleichstand gewinnt das Ziel. Besitzt ein Ziel den Gegen-Skill nicht, wuerfelt es mit Skill-Level 0.

Die Paare stehen in **Konfiguration -> Moduleinstellungen -> Gegensaetzliche Skills**:

```
Heimlichkeit:DEX <-> Wahrnehmung:WIS
```

Ein Paar pro Zeile. Das Attribut hinter dem Doppelpunkt ist optional und greift nur,
wenn das Ziel den Skill nicht auf dem Bogen hat.

## Aus der Makroleiste

Ein Skript-Makro mit genau dieser Zeile:

```js
game.isekaiBogen.attack();
```

Es nimmt den ausgewaehlten Token, sonst den eigenen Charakter, und oeffnet
denselben Angriffsdialog wie der Wuerfel im Bogen: Waffenauswahl (zuletzt
benutzte Waffe vorausgewaehlt), Wurf-Modus Normal / Vorteil / Nachteil,
Trefferchance live berechnet. Schaden, DR und Haltbarkeit laufen durch
dieselbe Logik wie beim Angriff aus dem Bogen.

Weitere Einstiegspunkte:

```js
game.isekaiBogen.attackWith(actor, weapon);  // feste Waffe
game.isekaiBogen.rollSkillCheck(actor, 0);   // Skill nach Index
```

## Tests

```
node tools/test-damage.mjs
node tools/test-area.mjs
node tools/test-wiring.mjs
node tools/test-skill-graph.mjs
```

Der erste prueft die Rechenwege (Ruestung, Resistenzen, Waffen-Skill,
Token-Balken) und rechnet die Beispieltabelle aus Wiki-Kapitel 9.3 nach.
Der zweite prueft, dass jeder Klick-Listener im Bogen eine Klasse im Template
findet und umgekehrt.

## Release bauen

```
git tag v1.2.0
git push origin v1.2.0
```

Der Workflow in `.github/workflows/release.yml` setzt die Version aus dem Tag,
packt `module.json`, `scripts/`, `templates/` und `data/` und haengt beides ans Release.
