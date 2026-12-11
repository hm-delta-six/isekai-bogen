// Dreht den Waffenbereich um: unten die einzelne Waffe, nach oben hin breiter.
//
//   node tools/umbau-waffen.mjs [ziel.json]
//
// Vorher stand oben der allgemeine Skill (Nahkampf, Fernkampf) und unten die
// Spezialisierung. Wer nur mit dem Langschwert kaempfte, musste erst zwei
// Skills kaufen, auf die er nie wuerfelt. Jetzt faengt er bei "Einhaendige
// Schwerter" an; Breite kommt darueber.
//
// Das Skript ist absichtlich einmalig und deklarativ: NEU, AENDERN und
// ENTFERNEN beschreiben den Umbau, der Rest rechnet Ebene, Einstiegsraritaet
// und Werte-Tabelle aus und prueft das Ergebnis.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LEVEL_FLOOR } from "../scripts/skill-graph.js";

const root = join(import.meta.dirname, "..");
const ziel = process.argv[2] || "data/skill-baum.json";
const RARITY = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Transzendiert"];
const BRIEF = ["C", "U", "R", "E", "L", "T"];

// Die Schadensformel ist fuer jeden Waffenskill dieselbe; sie steht einmal
// ueber der Tabelle, nicht in jeder Zeile.
const schadensformel = (attr) =>
  `Würfel der Waffe × Machtfaktor der Waffe + ${attr} + Stufe × Raritätsstufe + Bonus der Waffe`;

// --- Die neuen Skills ----------------------------------------------------
// e: Ebene, p: Eltern, u: umfasst, n: umfasst nicht, fx: Bonuseffekte je
// Raritaet (alles ohne Eintrag ist "keiner").
const NEU = [
  // Klingen
  { id: "waf_schwert1h", name: "Einhändige Schwerter", e: 1, attr: "STR", p: [],
    u: "Kurzschwert, Langschwert, einhändig geführtes Bastardschwert, Säbel, Gladius, Entermesser, Rapier, Degen",
    n: "Dolch, Zweihänder",
    fx: { R: "Du führst eine zweite Einhandwaffe ohne Nachteil, der zweite Angriff trifft mit 2 weniger Angriffswert" } },
  { id: "waf_schwert2h", name: "Zweihändige Schwerter", e: 2, attr: "STR", p: ["waf_schwert1h"],
    u: "Zweihänder, Bidenhänder, Nodachi, zweihändig geführtes Bastardschwert", n: "",
    fx: { R: "Ein Hieb erfasst 2 Ziele, die nebeneinander stehen" } },
  { id: "waf_axt2h", name: "Zweihändige Äxte", e: 2, attr: "STR", p: ["waf_axt"],
    u: "Bartaxt, Dänenaxt, Mondaxt, Rodungsaxt", n: "",
    fx: { R: "Du ziehst Schild oder Waffe des Ziels beiseite: Gegenwurf Stärke gegen Stärke, bei Erfolg verliert das Ziel seine Deckung bis zu seinem Zug" } },
  { id: "waf_kettenklinge", name: "Kettenklingen", e: 2, attr: "STR", p: ["waf_schwert1h"],
    u: "Kettenschwert, Kettenaxt, Motorsäge als Waffe", n: "",
    fx: { U: "Die Kette beißt sich fest: 3 Schaden je Runde, bis das Ziel sie mit einem Gegenwurf Stärke gegen Stärke loswird",
          R: "Du zersägst Schilde und Rüstungsteile: die Schadensreduktion des getroffenen Teils sinkt dauerhaft um 2" } },
  { id: "waf_lichtschwert", name: "Lichtschwert", e: 2, attr: "DEX",
    p: ["waf_dolch", "allg_akrobatik", "allg_selbst"],
    u: "Lichtschwert, Energieklinge, Plasmaklinge", n: "Monoklinge",
    fx: { C: "Die Klinge hat kein Gewicht und keine Trägheit: sie durchschneidet Rüstung, die Schadensreduktion des Ziels zählt 4 weniger",
          U: "Du fängst ein Geschoss mit der Klinge: Gegenwurf gegen den Angriffswert des Schützen",
          R: "Die Schadensreduktion des Ziels zählt 8 weniger, und du schneidest durch Wände bis 1 Kästchen Dicke",
          E: "Ein gefangenes Geschoss schickst du zurück: der Schütze wirft gegen seinen eigenen Angriffswert",
          L: "Die Schadensreduktion des Ziels zählt 0",
          T: "Du trennst, was keine Klinge trennt: gegen eine Beschwörung oder Zauberwirkung Probe gegen deinen Angriffswert, bei Erfolg endet sie" } },
  // Wucht
  { id: "waf_wucht1h", name: "Einfache Einhand-Wuchtwaffen", e: 1, attr: "STR", p: [],
    u: "Keule, Knüppel, Schlagstock, Stuhlbein, Streitkolben, Morgenstern, Hammer", n: "Flegel",
    fx: { R: "Ein Treffer betäubt: Gegenwurf Ausdauer gegen deinen Angriffswert, bei Misserfolg handelt das Ziel eine Runde später" } },
  { id: "waf_wucht2h", name: "Zweihändige Wuchtwaffen", e: 2, attr: "STR", p: ["waf_wucht1h"],
    u: "Kriegshammer, Zweihandkolben, Vorschlaghammer, Brechstange", n: "Flegel",
    fx: { U: "Gegen Rüstung und Schilde zählt die Schadensreduktion des Ziels 2 weniger",
          R: "Der Schlag wirft um: Gegenwurf Stärke gegen deinen Angriffswert, bei Misserfolg liegt das Ziel" } },
  { id: "waf_schock", name: "Schock- und Elektrowaffen", e: 2, attr: "DEX", p: ["waf_wucht1h"],
    u: "Taser, Schockstab, Elektrofaust, Betäubungsstab", n: "Elektropeitsche",
    fx: { C: "Statt Schaden lähmen: Gegenwurf Ausdauer gegen deinen Angriffswert, bei Misserfolg ist das Ziel 1 Runde handlungsunfähig",
          R: "Die Lähmung hält 2 Runden, und der Strom springt auf einen zweiten Gegner in 1 Kästchen Abstand",
          L: "Auch Maschinen und Rüstungen mit Energiezelle fallen aus: 2 Runden ohne Funktion" } },
  // Stangen
  { id: "waf_staebe", name: "Stäbe", e: 1, attr: "DEX", p: [],
    u: "Kampfstab, Bo, Langstock, Jo, Spazierstock", n: "Speer",
    fx: { R: "Du hältst 2 Gegner auf Abstand: wer in deine Reichweite tritt, nimmt einen Angriff als Reaktion" } },
  { id: "waf_speere", name: "Speere", e: 1, attr: "STR", p: [],
    u: "Speer, Jagdspeer, Dreizack, Bajonettgewehr im Nahkampf", n: "Hellebarde",
    fx: { U: "Du reichst 1 Kästchen weiter als andere Nahkämpfer",
          R: "Gegen Berittene und große Gegner trifft der Stoß mit 3 mehr Angriffswert" } },
  { id: "waf_stangenklinge", name: "Stangenklingen", e: 2, attr: "STR", p: ["waf_speere"],
    u: "Hellebarde, Glefe, Naginata, Partisane, Kriegssense", n: "",
    fx: { U: "Hieb und Stich mit derselben Waffe: du wählst je Angriff, und beides reicht 1 Kästchen weit",
          R: "Der Haken zieht: Gegenwurf Stärke gegen deinen Angriffswert, bei Misserfolg steht das Ziel 1 Kästchen näher oder liegt" } },
  { id: "waf_lanzen", name: "Lanzen", e: 2, attr: "STR", p: ["waf_speere"],
    u: "Turnierlanze, Reiterlanze, Stoßlanze vom Fahrzeug", n: "",
    fx: { C: "Aus der Bewegung heraus: je 2 Kästchen Anlauf 2 Schaden mehr",
          R: "Der Anlauf zählt 2-fach, und ein Treffer wirft das Ziel aus dem Sattel: Gegenwurf Reiten gegen deinen Angriffswert" } },
  // Waffenlos
  { id: "waf_klauen", name: "Klauenwaffen", e: 2, attr: "DEX", p: ["waf_faust"],
    u: "Katar, Bagh Nakh, Handklingen, ausfahrbare Klauen", n: "",
    fx: { U: "Du greifst und schlägst in derselben Bewegung: ein Griff gelingt mit bewaffneter Hand, der Gegenwurf des Ziels zählt 2 weniger",
          R: "Die Wunden bluten: 2 Schaden je Runde über 3 Runden, heilbar mit einer Probe auf Erste Hilfe" } },
  // Wurfwaffen
  { id: "waf_schleuder", name: "Schleudern", e: 1, attr: "DEX", p: [],
    u: "Schleuder, Stabschleuder, Steinschleuder", n: "Bola",
    fx: { U: "Munition findest du überall: ein Stein vom Boden zählt als Geschoss mit 1 Würfel Schaden",
          R: "Ein Treffer an den Kopf betäubt: Gegenwurf Ausdauer gegen deinen Angriffswert" } },
  { id: "waf_wurfspeer", name: "Wurfspeere", e: 2, attr: "STR", p: ["waf_speere"],
    u: "Wurfspeer, Atlatl, Javelin, Harpune von Hand", n: "",
    fx: { U: "Reichweite 4 Kästchen mehr als beim Wurfmesser",
          R: "Die Harpunenschnur hält: das Ziel kann sich 2 Kästchen weit nicht entfernen" } },
  { id: "waf_fessel", name: "Fesselwaffen", e: 2, attr: "DEX", p: ["waf_ringen"],
    u: "Netz, Bola, Lasso, Wurfkette", n: "",
    fx: { C: "Statt Schaden fesseln: Gegenwurf Stärke gegen deinen Angriffswert, bei Misserfolg ist das Ziel 1 Runde gebunden",
          R: "Die Fesselung hält 3 Runden, und das Netz fängt 2 Ziele, die nebeneinander stehen",
          L: "Auch Fliegende und Körperlose fängst du: Gegenwurf Ausdauer gegen deinen Angriffswert, bei Misserfolg stürzen sie oder werden greifbar" } },
  { id: "waf_sprengwurf", name: "Wurfsprengsätze", e: 2, attr: "DEX", p: ["waf_wurfmesser"],
    u: "Handgranate, Molotow, Haftbombe, Plasmagranate", n: "gelegte Sprengsätze",
    fx: { C: "Fläche 1 Kästchen, auch wer nicht getroffen wird, nimmt die Hälfte",
          U: "Fläche 2 Kästchen",
          R: "Fläche 3 Kästchen, und du wählst ein Kästchen aus, das verschont bleibt",
          E: "Fläche 4 Kästchen",
          L: "Fläche 6 Kästchen",
          T: "Fläche 8 Kästchen" } },
  // Bogen und Druck
  { id: "waf_langboegen", name: "Langbögen", e: 2, attr: "STR", p: ["waf_bogen"],
    u: "Langbogen, Kriegsbogen, Yumi", n: "",
    fx: { U: "Reichweite 8 Kästchen mehr als beim Kurzbogen",
          R: "Der Pfeil durchschlägt Rüstung: die Schadensreduktion des Ziels zählt 4 weniger" } },
  { id: "waf_mechbogen", name: "Mechanikbögen", e: 2, attr: "DEX", p: ["waf_armbrust"],
    u: "Repetierarmbrust, Compoundbogen mit Visier, Rollenbogen", n: "",
    fx: { U: "2 Schüsse in einer Runde, der zweite mit 2 weniger Angriffswert",
          R: "Nachladen kostet keine Handlung, und der zweite Schuss verliert keinen Angriffswert mehr" } },
  { id: "waf_blasrohr", name: "Blasrohre & Luftdruckwaffen", e: 2, attr: "DEX", p: ["waf_armbrust"],
    u: "Blasrohr, Luftgewehr, Dartpistole, Harpunengewehr", n: "",
    fx: { C: "Der Schuss ist lautlos: niemand außerhalb von 2 Kästchen bemerkt ihn",
          R: "Du bringst Gift oder Mittel ins Ziel, die Probe dagegen zählt 4 schwerer" } },
  { id: "waf_bogenbreite", name: "Bogenwaffen", e: 3, attr: "DEX",
    p: ["waf_bogen", "waf_langboegen", "waf_armbrust", "waf_mechbogen"],
    u: "jeden Bogen und jede Armbrust, egal ob Holz, Verbund oder Mechanik", n: "",
    fx: { R: "Du führst jede fremde Bogenwaffe sofort, ohne den Malus von 4 Angriffswert, den eine fremde Waffe sonst kostet" } },
  // Pulverwaffen
  { id: "waf_auto1h", name: "Einhändige automatische Waffen", e: 2, attr: "DEX", p: ["waf_pistole"],
    u: "MAC-10, Auto-Pistole, einhändig geführte Maschinenpistole, Skorpion", n: "MP-5",
    fx: { C: "Feuerstoß: 2 Ziele in 1 Kästchen Abstand, je mit 3 weniger Angriffswert",
          R: "3 Ziele, und der Rückstoß kostet keinen Angriffswert mehr" } },
  { id: "waf_auto2h", name: "Zweihändige automatische Waffen", e: 2, attr: "DEX", p: ["waf_buechse"],
    u: "MP-5, M-16, AK-47, Uzi mit Schulterstütze", n: "MG, Minigun",
    fx: { C: "Feuerstoß: 3 Ziele in 2 Kästchen Abstand, je mit 3 weniger Angriffswert",
          R: "5 Ziele, und du hältst einen Gang unter Feuer: wer ihn betritt, nimmt einen Angriff als Reaktion" } },
  { id: "waf_flammen", name: "Flammen- und Spritzwaffen", e: 2, attr: "STR", p: ["waf_buechse"],
    u: "Flammenwerfer, Säurespritze, Chemiewerfer", n: "",
    fx: { C: "Kegel von 2 Kästchen Länge, alles darin wird getroffen, kein Angriffswurf gegen einzelne Ziele",
          R: "Kegel von 4 Kästchen, und Getroffene brennen 3 Runden mit 4 Schaden je Runde weiter",
          L: "Der Kegel reicht 6 Kästchen und brennt am Boden 3 Runden nach" } },
  { id: "waf_schusswaffen", name: "Schusswaffen", e: 3, attr: "DEX",
    p: ["waf_pistole", "waf_buechse", "waf_auto1h", "waf_auto2h"],
    u: "jede Pulverwaffe von der Steinschlosspistole bis zum Sturmgewehr", n: "Energiewaffen",
    fx: { R: "Du führst jede fremde Pulverwaffe sofort, ohne den Malus von 4 Angriffswert, den eine fremde Waffe sonst kostet, und räumst eine Ladehemmung ohne Handlung" } },
  // Energiewaffen
  { id: "waf_strahl1h", name: "Strahl-Handwaffen", e: 1, attr: "DEX", p: [],
    u: "Laserpistole, Phaser Typ 1 und 2, Blaster, Laspistole", n: "Strahlgewehr",
    fx: { U: "Kein Rückstoß und keine Flugbahn: auf jede Entfernung derselbe Angriffswert",
          R: "Du stellst auf Betäuben um: Gegenwurf Ausdauer gegen deinen Angriffswert statt Schaden" } },
  { id: "waf_strahlgewehr", name: "Strahlgewehre", e: 1, attr: "DEX", p: [],
    u: "Phasergewehr, Lasgewehr, Blastergewehr, Laserkarabiner", n: "Plasmagewehr",
    fx: { U: "Der Strahl durchschlägt: 2 Ziele, die hintereinander stehen",
          R: "3 Ziele hintereinander, und 1 Kästchen Wand dazwischen hält den Strahl nicht auf" } },
  { id: "waf_plasma", name: "Plasmawaffen", e: 2, attr: "DEX", p: ["waf_strahl1h"],
    u: "Plasmapistole, Plasmagewehr, leichter Plasmawerfer", n: "Plasmakanone",
    fx: { C: "Die Hitze schmilzt Rüstung: die Schadensreduktion des getroffenen Teils sinkt dauerhaft um 2",
          R: "Fläche 1 Kästchen um das Ziel, und die Waffe überhitzt erst nach 3 Schüssen statt nach 1" } },
  { id: "waf_disruptor", name: "Disruptor- und Partikelwaffen", e: 2, attr: "DEX", p: ["waf_strahl1h"],
    u: "Disruptor, Partikelstrahler, Ionenwaffe", n: "",
    fx: { C: "Gegen Schildgeneratoren und Energieschilde zählt der Schaden 2-fach",
          R: "Ein Treffer legt Maschinen und Rüstungen mit Energiezelle 2 Runden still" } },
  { id: "waf_magnet", name: "Magnetbeschleuniger", e: 2, attr: "DEX", p: ["waf_buechse"],
    u: "Railpistole, Gaußgewehr, Nagelbeschleuniger", n: "Railkanone",
    fx: { C: "Die Schadensreduktion des Ziels zählt 4 weniger",
          R: "Der Nagel durchschlägt 2 Ziele hintereinander und 1 Kästchen Wand" } },
  // Breite auf Ebene 3, die du genannt hast
  { id: "waf_wuchtfort", name: "Fortgeschrittene Wuchtwaffen", e: 3, attr: "STR",
    p: ["waf_wucht1h", "waf_wucht2h"],
    u: "Flegel, Kettenmorgenstern, Dreschflegel — der Kopf läuft dem Griff nach", n: "",
    fx: { R: "Der Kopf schlägt um Deckung herum: die Schadensreduktion eines Schildes zählt 0" } },
  { id: "waf_peitsche", name: "Peitschen & Kettenwaffen", e: 3, attr: "DEX", p: ["waf_fessel"],
    u: "Peitsche, Kusarigama, Elektropeitsche", n: "",
    fx: { R: "Du entwaffnest auf 3 Kästchen Abstand: Gegenwurf Gewandtheit gegen deinen Angriffswert, bei Erfolg liegt die Waffe des Ziels am Boden",
          E: "Du ziehst dich oder das Ziel 2 Kästchen heran" } },
  // Die Spitze
  { id: "waf_absolut", name: "Absolute Waffenmeisterschaft", e: 6, attr: "DEX",
    p: ["waf_waffenmeister", "waf_arena", "waf_falke"],
    u: "jede Waffe, die existiert — vertraut, fremd, exotisch oder nie gesehen", n: "",
    fx: { L: "Du führst jede Waffe auf deiner eigenen Stufe, ohne den Malus von 4 Angriffswert, den eine fremde Waffe sonst kostet — auch eine, die im Baum nirgends steht",
          T: "Auch ein improvisierter Gegenstand zählt als Waffe deiner Wahl, mit 2 Würfeln Schaden" } },
  // Voraussetzung ausserhalb der Waffen
  { id: "allg_selbst", name: "Selbstbeherrschung", e: 1, attr: "WIS", p: [], domain: "allgemein",
    type: "F", kern: "Selbstbeherrschung: Atem, Puls und Hand gehorchen dir. Du hältst still, wenn Stillhalten zählt, und bewegst nur, was sich bewegen soll — Grundlage für alles, was ohne Gewicht und ohne Trägheit geführt wird." }
];

// --- Was bleibt, aber neue Eltern bekommt --------------------------------
const AENDERN = {
  // Die alten Gruppen werden zur Breite auf Ebene 3
  waf_klinge:  { name: "Klingenwaffen", p: ["waf_dolch", "waf_schwert1h", "waf_schwert2h"],
    u: "jede Klinge — Dolch, Schwert, Zweihänder, auch eine fremde Form",
    fx: { R: "Du führst jede fremde Klinge sofort, ohne den Malus von 4 Angriffswert, den eine fremde Waffe sonst kostet" },
    kern: "Klingenwaffen: Jede Klinge liegt dir — Dolch, Schwert, Zweihänder, auch eine fremde Form, die du nie geführt hast." },
  waf_wucht:   { name: "Wuchtwaffen", p: ["waf_wucht1h", "waf_wucht2h"],
    u: "jede Waffe, die durch Masse wirkt",
    fx: { R: "Du führst jede fremde Wuchtwaffe sofort, ohne den Malus von 4 Angriffswert, den eine fremde Waffe sonst kostet — auch einen aufgenommenen Gegenstand" },
    kern: "Wuchtwaffen: Alles, was durch Masse wirkt, führst du gleich sicher — vom Schlagstock bis zum Vorschlaghammer." },
  waf_stange:  { name: "Stangenwaffen", p: ["waf_staebe", "waf_speere", "waf_stangenklinge"],
    u: "jede Waffe an langem Schaft",
    fx: { R: "Du führst jede fremde Stangenwaffe sofort, ohne den Malus von 4 Angriffswert, den eine fremde Waffe sonst kostet, und hältst 3 Gegner auf Abstand" },
    kern: "Stangenwaffen: Jede Waffe an langem Schaft, ob Stab, Speer oder Stangenklinge." },
  waf_wurf:    { name: "Wurfwaffen", p: ["waf_wurfmesser", "waf_schleuder", "waf_wurfspeer"],
    u: "alles, was man wirft oder schleudert",
    fx: { R: "Du wirfst jeden Gegenstand als Waffe: 1 Würfel Schaden auch ohne passende Waffe" },
    kern: "Wurfwaffen: Was man wirft oder schleudert, fliegt dir richtig — Klinge, Stein, Speer." },
  // Aus Gruppen werden einzelne Waffen
  waf_dolch:   { name: "Dolche", p: [],
    u: "Dolch, Stilett, Kampfmesser, Sichel, Bowiemesser, Vibroklinge, Monoklinge",
    fx: { U: "Gegen ein überraschtes Ziel trifft der Stich mit 4 mehr Angriffswert",
          R: "Du führst zwei Dolche, der zweite Angriff mit 2 weniger Angriffswert" },
    kern: "Dolche: Dolch, Stilett, Kampfmesser, Sichel, Bowiemesser — und alles, was sich wie ein Messer führt, bis zur Vibroklinge." },
  waf_axt:     { name: "Äxte & Beile", p: [],
    u: "Handbeil, einhändige Streitaxt, Tomahawk, Feuerwehraxt",
    fx: { U: "Gegen Holz, Türen und Schilde zählt die Schadensreduktion 4 weniger",
          R: "Der Haken zieht Schilde beiseite: Gegenwurf Stärke gegen Stärke" },
    kern: "Äxte & Beile: Handbeil, einhändige Streitaxt, Tomahawk, Feuerwehraxt. Der Kopf sitzt vorn, das Gewicht arbeitet mit." },
  waf_bogen:   { name: "Kurzbögen", p: [],
    u: "Kurzbogen, Jagdbogen, Reflexbogen",
    fx: { U: "Du schießt aus der Bewegung, ohne Angriffswert zu verlieren",
          R: "2 Pfeile in einer Runde, der zweite mit 3 weniger Angriffswert" },
    kern: "Kurzbögen: Kurzbogen, Jagdbogen, Reflexbogen. Schnell gespannt, auch vom Pferd oder im Unterholz." },
  waf_armbrust: { name: "Armbrüste", p: [],
    u: "Handarmbrust, leichte und schwere Armbrust",
    fx: { U: "Aus dem Hinterhalt: gegen ein unaufmerksames Ziel 4 mehr Angriffswert",
          R: "Der Bolzen durchschlägt: die Schadensreduktion des Ziels zählt 4 weniger" },
    kern: "Armbrüste: Handarmbrust, leichte und schwere Armbrust. Gespannt wird vorher, gezielt wird in Ruhe." },
  waf_pistole: { name: "Einhand-Schusswaffen", p: [],
    u: "Pistole, Revolver, Derringer, Signalpistole, Steinschlosspistole",
    fx: { U: "Ziehen kostet keine Handlung: der erste Schuss einer Begegnung trifft mit 2 mehr Angriffswert",
          R: "2 Schüsse in einer Runde, der zweite mit 2 weniger Angriffswert" },
    kern: "Einhand-Schusswaffen: Pistole, Revolver, Derringer, Signalpistole, auch die Steinschlosspistole. Eine Hand genügt." },
  waf_buechse: { name: "Zweihand-Schusswaffen", p: [],
    u: "Jagdgewehr, Büchse, Repetiergewehr, Schrotflinte, Scharfschützengewehr, Muskete, Donnerbüchse",
    fx: { U: "Aufgelegt und in Ruhe: 4 mehr Angriffswert, wenn du dich in der Runde nicht bewegst",
          R: "Die Reichweite der Waffe zählt 2-fach" },
    kern: "Zweihand-Schusswaffen: Jagdgewehr, Büchse, Repetiergewehr, Schrotflinte, Scharfschützengewehr, dazu Muskete, Steinschlossgewehr und Donnerbüchse. An der Schulter liegt sie ruhig." },
  waf_wurfmesser: { name: "Wurfklingen", p: [],
    u: "Wurfmesser, Wurfbeil, Shuriken, Chakram",
    fx: { U: "2 Klingen in einer Runde, die zweite mit 2 weniger Angriffswert",
          R: "Im Nahkampf wirfst du ohne den Malus von 4 Angriffswert, den der Wurf auf kurze Distanz sonst kostet" },
    kern: "Wurfklingen: Wurfmesser, Wurfbeil, Shuriken, Chakram. Die Drehung muss sitzen, sonst trifft der Griff." },
  waf_faust:   { name: "Faustkampf", p: [],
    u: "Fäuste, Schlagringe, Cestus, Panzerhandschuh",
    fx: { C: "Deine Fäuste zählen als Waffe mit 1 Würfel Schaden",
          R: "Ein Treffer betäubt: Gegenwurf Ausdauer gegen deinen Angriffswert" },
    kern: "Faustkampf: Fäuste, Schlagringe, Cestus, Panzerhandschuh. Schlag, Tritt, Ellbogen." },
  waf_ringen:  { name: "Ringen & Griffe", p: [],
    u: "Würfe, Hebel, Klammern, Würgegriffe, Entwaffnen",
    fx: { C: "Statt Schaden greifen: Gegenwurf Stärke gegen Stärke, bei Erfolg ist das Ziel gehalten",
          R: "Du entwaffnest im Griff: Gegenwurf Gewandtheit gegen deinen Angriffswert" },
    kern: "Ringen & Griffe: Würfe, Hebel, Klammern, Würgegriffe. Auch Entwaffnen gehört hierher." },
  // Die Kuenste haengen jetzt an den Waffen, nicht an den Gruppen
  waf_schwert:  { p: ["waf_schwert1h", "waf_schwert2h"] },
  waf_fechten:  { p: ["waf_schwert1h", "waf_dolch", "allg_selbst"] },
  waf_meuchel:  { p: ["waf_dolch", "allg_heimlichkeit"] },
  waf_axtkampf: { p: ["waf_axt", "waf_axt2h"] },
  waf_zweihand: { p: ["waf_schwert2h", "waf_axt2h", "waf_wucht2h"] },
  waf_speer:    { p: ["waf_speere", "waf_stangenklinge"] },
  waf_kampfkunst: { p: ["waf_faust", "waf_ringen", "waf_klauen"] },
  waf_reitbogen: { p: ["waf_bogen", "allg_reiten"] },
  waf_lanzenreiter: { p: ["waf_lanzen", "waf_speer", "allg_reiten"] },
  waf_klingenmeister: { p: ["waf_schwert", "waf_klinge"] },
  waf_meisterschuetze: { p: ["waf_bogenbreite", "waf_reitbogen"] },
  waf_scharf:   { p: ["waf_bogenbreite", "allg_wahrnehmung"] },
  waf_schuetze: { p: ["waf_schusswaffen", "waf_auto2h"] },
  mod_energiewaffen: { name: "Energiewaffen",
    p: ["waf_strahl1h", "waf_strahlgewehr", "waf_plasma", "waf_disruptor"],
    u: "jede Waffe, die Energie statt Blei verschießt — egal von welchem Volk",
    fx: { R: "Du führst jede fremde Energiewaffe sofort, ohne den Malus von 4 Angriffswert, den eine fremde Waffe sonst kostet, und lädst ihre Zelle an jeder Stromquelle" },
    kern: "Energiewaffen: Jede Waffe, die Energie statt Blei verschießt — Strahl, Plasma, Partikel, egal von welchem Volk sie stammt." },
  mod_schwerwaffen: { name: "Schwere Schusswaffen", p: ["waf_auto2h", "waf_schusswaffen"],
    u: "MG, Minigun, Granatwerfer",
    fx: { U: "Fläche 1 Kästchen", R: "Fläche 2 Kästchen, und Deckung zählt gegen dich 4 weniger" },
    kern: "Schwere Schusswaffen: MG, Minigun, Granatwerfer. Zu schwer für eine Hand, zu laut für Heimlichkeit." },
  mod_railgun:  { p: ["waf_magnet", "mod_schwerwaffen"] }
};

// --- Was ganz verschwindet ----------------------------------------------
const ENTFERNEN = [
  "waf_nah",        // zu allgemein, erzwang Kaeufe, auf die niemand wuerfelt
  "waf_fern",       // dito
  "waf_unbew",      // Faustkampf und Ringen stehen jetzt selbst unten
  "waf_hellebarde", // steckt in Stangenklingen
  "mod_schrot",     // steckt in Zweihand-Schusswaffen
  // Diese vier gibt es weiter, nur unter neuer Id und eine Ebene tiefer:
  "waf_langbogen",  // -> waf_langboegen, Ebene 2
  "waf_repetier",   // -> waf_mechbogen, Ebene 2
  "mod_automatik",  // -> waf_auto1h und waf_auto2h, Ebene 2
  "mod_plasma"      // -> waf_plasma, Ebene 2
];

// --- Wer die Waffen seiner Eltern mit abdeckt ----------------------------
// Breite heisst: dieselbe Waffe, hoeherer Wert. Der schmale Skill bleibt
// stehen und zaehlt weiter, es gewinnt nur der bessere von beiden. Darum
// steht das nicht an jeder Ableitung: Fesselwaffen bauen auf Ringen auf,
// ersetzen aber keinen Griff; Wurfsprengsaetze sind keine Wurfklinge.
const BREIT = [
  // Die Gruppen, die jetzt oben stehen
  "waf_klinge", "waf_wucht", "waf_stange", "waf_wurf", "waf_bogenbreite",
  "waf_schusswaffen", "mod_energiewaffen", "waf_zweihand",
  // Kuenste an einer Waffe: wer sie beherrscht, fuehrt die Waffe erst recht
  "waf_schwert", "waf_axtkampf", "waf_speer", "waf_kampfkunst", "waf_fechten",
  "waf_meuchel", "waf_reitbogen",
  // Fortgeschrittene Formen derselben Gattung
  "waf_wuchtfort", "waf_peitsche", "mod_schwerwaffen", "mod_railgun",
  // Meisterschaften
  "waf_klingenmeister", "waf_hiebmeister", "waf_lanzenreiter",
  "waf_meisterschuetze", "waf_scharf", "waf_schuetze", "waf_zweiwaffen",
  "waf_gladiator", "waf_arena", "waf_falke", "waf_pulverkoenig",
  "waf_schwerthei", "waf_waffenmeister", "waf_leerehand", "waf_absolut"
];

// --- Anwenden ------------------------------------------------------------
const baum = JSON.parse(readFileSync(join(root, ziel), "utf8"));
const sk = baum.skills;
const fehler = [];

for (const id of ENTFERNEN) {
  if (!sk[id]) fehler.push(`${id}: zum Entfernen nicht gefunden`);
  delete sk[id];
}

for (const [id, wunsch] of Object.entries(AENDERN)) {
  const skill = sk[id];
  if (!skill) { fehler.push(`${id}: zum Aendern nicht gefunden`); continue; }
  if (wunsch.name) skill.name = wunsch.name;
  if (wunsch.kern) skill.kern = wunsch.kern;
  if (wunsch.p) skill.parents = wunsch.p;
  // Eine Waffe, die unten steht, traegt keine Staffel aus ihrer alten Zeit.
  if (wunsch.weg || wunsch.name) skill.ms = {};
}

for (const eintrag of NEU) {
  if (sk[eintrag.id]) { fehler.push(`${eintrag.id}: gibt es schon`); continue; }
  const domain = eintrag.domain || "waffen";
  const kern = eintrag.kern
    || `${eintrag.name}: ${eintrag.u}.${eintrag.n ? ` Nicht dabei: ${eintrag.n}.` : ""}`;
  sk[eintrag.id] = {
    id: eintrag.id, name: eintrag.name, domain,
    parents: eintrag.p, attr: eintrag.attr, type: eintrag.type || "A", res: "",
    level: eintrag.e, kern, ms: {}, types: [], replaces: [], cond: "", cat: "", bm: "",
    boosts: [], arch: domain === "waffen" ? "waffe" : (eintrag.type === "F" ? "probe" : "mod"),
    fl: 1, floor: "Common", kind: eintrag.p.length ? "Ableitung" : "Grundlage"
  };
}

// Ebene aus den Eltern: tiefster Eltern + 1. Wer keine Eltern mehr hat, steht
// auf Ebene 1 — eine Wurzel ist der Anfang des Weges.
for (let runde = 0; runde < 12; runde++) {
  for (const skill of Object.values(sk)) {
    if (!skill.parents.length) { skill.level = 1; continue; }
    const tiefen = skill.parents.map(p => sk[p]?.level);
    if (tiefen.some(t => t === undefined)) continue;
    skill.level = Math.min(7, Math.max(...tiefen) + 1);
  }
}
for (const skill of Object.values(sk)) {
  skill.fl = LEVEL_FLOOR[skill.level];
  skill.floor = RARITY[skill.fl - 1];
}

// Werte-Tabelle: die Schadensformel einmal, je Raritaet nur der Bonuseffekt
// — oder "keiner". Gilt fuer alles, was der Umbau angefasst hat; die
// Kuenste und Meisterschaften weiter oben kommen im naechsten Durchgang.
const mitWerten = [
  ...NEU.map(e => [e.id, e]),
  ...Object.entries(AENDERN).filter(([, wunsch]) => wunsch.u)
];
for (const [id, eintrag] of mitWerten) {
  const skill = sk[id];
  if (!skill || skill.domain !== "waffen") continue;
  const st = {};
  for (let rang = skill.fl; rang <= 6; rang++) {
    const brief = BRIEF[rang - 1];
    st[brief] = { w: eintrag.fx?.[brief] || "keiner", k: "—" };
  }
  skill.werte = { rw: `Reichweite der Waffe — ${eintrag.u}`, sf: schadensformel(skill.attr), st };
}

// --- Pruefen -------------------------------------------------------------
const namen = new Map();
for (const [id, skill] of Object.entries(sk)) {
  for (const p of skill.parents) {
    if (!sk[p]) fehler.push(`${id}: Eltern ${p} gibt es nicht`);
  }
  if (skill.parents.length) {
    const tiefste = Math.max(...skill.parents.map(p => sk[p]?.level ?? 0));
    if (skill.level !== tiefste + 1 && skill.level < 7) {
      fehler.push(`${id}: Ebene ${skill.level}, Eltern bis ${tiefste}`);
    }
  }
  const key = skill.name.toLowerCase();
  if (namen.has(key)) fehler.push(`Name doppelt: ${skill.name} (${id} und ${namen.get(key)})`);
  namen.set(key, id);
  if (skill.parents.includes(id)) fehler.push(`${id}: eigener Eltern`);
}

for (const id of BREIT) {
  if (!sk[id]) { fehler.push(`${id}: breit gesetzt, aber nicht gefunden`); continue; }
  sk[id].breit = true;
}
// Wer wirklich jede Waffe fuehrt, braucht keine Liste.
if (sk.waf_absolut) sk.waf_absolut.alles = true;

// Reihenfolge neu setzen: nach Bereich, dann Ebene, dann Name.
const bereiche = baum.doms;
baum.order = Object.values(sk)
  .sort((a, b) => (bereiche.indexOf(a.domain) - bereiche.indexOf(b.domain))
    || (a.level - b.level) || a.name.localeCompare(b.name, "de"))
  .map(skill => skill.id);

if (fehler.length) {
  console.error(`${fehler.length} Fehler:`);
  for (const zeile of fehler) console.error(`  ${zeile}`);
  process.exit(1);
}

writeFileSync(join(root, ziel), JSON.stringify(baum), "utf8");
const waf = Object.values(sk).filter(s => s.domain === "waffen");
const jeEbene = {};
for (const s of waf) jeEbene[s.level] = (jeEbene[s.level] || 0) + 1;
console.log(`${Object.keys(sk).length} Skills, davon ${waf.length} Waffenskills`);
console.log("Waffenskills je Ebene:", JSON.stringify(jeEbene));
