// Gemeinsame Regeldaten. Lagen vorher teils doppelt in custom-sheet.js und
// attack.js — eine Änderung musste dort an zwei Stellen nachgezogen werden.

// Raritätsstufe R: geht in Skill-Caps, Rüstungsvergleiche und Resistenzen ein.
export const RARITY_MAP = {
  "Common": 1, "Uncommon": 2, "Rare": 3, "Epic": 4, "Legendary": 5, "Transzendiert": 6
};

// Machtfaktor M: Multiplikator auf den Schadenswürfel.
export const MACHTFAKTOR_MAP = {
  "Common": 1, "Uncommon": 2, "Rare": 4, "Epic": 8, "Legendary": 16, "Transzendiert": 32
};

export const RARITY_CHOICES = Object.keys(RARITY_MAP)
  .reduce((choices, name) => ({ ...choices, [name]: name }), {});

// Schlüssel werden gespeichert, die Beschriftung nur angezeigt.
export const DAMAGE_TYPES = {
  hieb: "Hieb",
  stich: "Stich",
  wucht: "Wucht",
  feuer: "Feuer",
  saeure: "Säure",
  elektrizitaet: "Elektrizität",
  schall: "Schall",
  kaelte: "Kälte",
  energie: "Energie",
  // Gift richtet Schaden an und ist deshalb eine Schadensart wie die anderen.
  // Krankheit dagegen kostet Proben und Zustaende, nicht Lebenspunkte, und
  // hat darum keine Schadensart.
  gift: "Gift"
};

export const rarityRank = (rarity) => RARITY_MAP[rarity] || 1;
export const machtfaktor = (rarity) => MACHTFAKTOR_MAP[rarity] || 1;

/**
 * Machtstufe: 2 hoch (Raritätsstufe − 1), mindestens 1 — also 1, 2, 4, 8, 16,
 * 32. Dieselbe Reihe wie der Machtfaktor; die Regeln nennen sie beim
 * Flächenangriff Machtstufe und beim Schaden Machtfaktor. Ein Zahlenwerk
 * unter zwei Namen, damit beide nicht auseinanderlaufen können.
 */
export const machtstufe = machtfaktor;

export const toArray = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : Object.values(value);
};

/**
 * Typlisten werden als kommagetrennte Zeichenkette gespeichert, damit sie ein
 * normales Formularfeld sein können: _getSubmitData sammelt nur Felder, die im
 * Formular stehen, und ersetzt die ganze Liste — ein Feld ausserhalb des
 * Formulars wäre beim nächsten Speichern weg.
 *
 * Ältere Einträge können noch ein Array oder Objekt enthalten.
 */
export const typeList = (value) => {
  const raw = typeof value === "string" ? value.split(",") : toArray(value);
  return raw.map(key => String(key).trim()).filter(key => key in DAMAGE_TYPES);
};

export const typeValue = (value) => typeList(value).join(",");

/**
 * Wie typeList, aber fuer freie Namen (stillgelegte Eltern). Auch hier ist die
 * Speicherform eine kommagetrennte Zeichenkette, damit das Feld im Formular
 * stehen kann.
 */
export const nameList = (value) => (typeof value === "string" ? value.split(",") : toArray(value))
  .map(entry => String(entry).trim()).filter(Boolean);

export const typeLabels = (value) => typeList(value).map(key => DAMAGE_TYPES[key]);

// Angriffsbereich einer Waffe
export const AREA_MODES = {
  single: "Einzelangriff",
  marked: "Markierte Gegner",
  cone: "Kegel",
  circle: "Kreis",
  line: "Linie"
};

/**
 * Größte zulässige Ausdehnung in Kästchen (1 Kästchen = 5 Fuß / 1,5 m),
 * bei "marked" die Zahl der Ziele. Einzelangriff hat keine Größe.
 *
 * Grundlage ist die Machtstufe der Waffe (2 hoch Raritätsstufe):
 *
 *   Markierte Gegner  Skill-Level
 *   Kegel             Machtstufe × Skill-Level        (Länge)
 *   Kreis             Machtstufe × Skill-Level / 2    (Durchmesser)
 *   Linie             Machtstufe × Skill-Level × 2    (Länge, 1 breit)
 */
export function areaMaximum(mode, rarity, skillLevel) {
  const level = Math.max(0, Number(skillLevel || 0));
  const base = machtstufe(rarity) * level;
  switch (mode) {
    case "marked": return Math.max(1, level);
    case "cone":   return Math.max(1, base);
    case "circle": return Math.max(1, Math.floor(base / 2));
    case "line":   return Math.max(1, base * 2);
    default:       return null;
  }
}

/**
 * Tatsächliche Größe aus der Eingabe im Bogen. Leeres Feld bedeutet volle
 * Größe — so wächst die Fläche mit dem Skill mit, ohne dass ein einmal
 * gespeicherter Wert veraltet. Wer die Fläche verkleinert, zahlt −1 AW pro
 * Kästchen; weniger markierte Ziele kosten nichts.
 */
export function areaSetting(mode, rarity, skillLevel, requested) {
  const key = mode in AREA_MODES ? mode : "single";
  const max = areaMaximum(key, rarity, skillLevel);
  if (max === null) return { mode: key, max: null, size: null, malus: 0 };

  const wanted = Math.floor(Number(requested));
  const empty = requested === "" || requested === null || requested === undefined;
  const size = empty || !Number.isFinite(wanted) || wanted <= 0 ? max : Math.min(wanted, max);
  const malus = key === "marked" ? 0 : max - size;

  return { mode: key, max, size, malus };
}

// Skill-Kategorien. Alle Skills stehen weiter in einer Liste, damit
// Verknüpfungen von Waffen und Resistenzen gültig bleiben; die Kategorie
// steuert nur, in welcher Tabelle der Skill erscheint.
export const SKILL_CATEGORIES = {
  fertigkeit:   "Fertigkeiten",
  aktiv:        "Aktive Skills",
  modifikation: "Angriffs-Modifikationen",
  passiv:       "Passive Skills",
  resistenz:    "Resistenzen"
};

export const SKILL_CATEGORY_HINTS = {
  fertigkeit:   "Hängen von nichts ab und ändern nichts. Offen oder vergleichend gewürfelt.",
  aktiv:        "Werden mit einer Waffe oder einem Zauber eingesetzt.",
  modifikation: "Verändern einen Angriff. Lassen sich in der Waffenkarte hinzufügen.",
  passiv:       "Immer aktiv, kein Wurf nötig.",
  resistenz:    "Mindern Schaden einer Art. Zählen in die Schadensreduktion der Kampfwerte."
};

export const skillCategory = (skill) =>
  skill?.category in SKILL_CATEGORIES ? skill.category : "fertigkeit";

// Was ein Modifikations-Skill am Angriff verändert.
export const MOD_BONUS_TYPES = {
  aw:      "AW",
  damage:  "Schaden",
  targets: "Anzahl Gegner",
  range:   "Reichweite"
};

export const COST_TYPES = { hp: "HP", mp: "MP", ap: "AP" };

/**
 * Quellen, auf die sich eine Resistenz beschraenken kann. Sie zählen nicht in
 * die flache DR, weil ein Angriff im Modul keine Quelle mitbringt.
 */
export const COND_LABELS = { magie: "Magie" };

/**
 * Skill eines Bogens nach Namen. Gross- und Kleinschreibung spielt keine
 * Rolle, damit eine Verknuepfung durch Tippen nicht zerbricht.
 */
export function skillByName(skills, name) {
  const wanted = String(name || "").trim().toLowerCase();
  if (!wanted) return null;
  return toArray(skills).find(skill =>
    String(skill?.name || "").trim().toLowerCase() === wanted) || null;
}

/**
 * Welches Attribut den Verteidigungswert traegt: das des Abwehr-Skills, der am
 * meisten dazu beitraegt. Ausweichen rechnet mit DEX, Parade mit STR. Wer
 * beides hat, verteidigt mit seinem starkeren Skill.
 *
 * Fruehere Fassungen liessen das im Bogen auswaehlen. Das war nicht noetig:
 * die Skills sagen selbst, welches Attribut sie fuehren.
 */
export function defenceSkill(skills, fallbackAttribute = "DEX") {
  let beste = null;

  for (const skill of toArray(skills)) {
    if (!skill) continue;
    for (const boost of skillBoosts(skill)) {
      // Nur was wirklich zaehlt: eine Steigerung mit Lage traegt den Wert
      // nicht, also auch nicht das Attribut.
      if (boost.target !== "vw" || boost.situation) continue;
      if (!beste || boost.amount > beste.amount) {
        beste = { name: skill.name, amount: boost.amount, attribute: skill.attribute || fallbackAttribute };
      }
    }
  }

  return {
    name: beste?.name || null,
    amount: beste?.amount || 0,
    attribute: beste?.attribute || fallbackAttribute
  };
}
export const condLabel = (cond) => COND_LABELS[cond] || "";

// Rechenregel des Skill-Bonus je Kategorie, für die Hilfe im Bogen.
export const SKILL_BONUS_FORMULAS = {
  fertigkeit:   "Raritätsstufe × (Skill-Level + Attribut ÷ 2, abgerundet)",
  aktiv:        "Skill-Level + Raritätsstufe × Attribut ÷ 2 (abgerundet)",
  modifikation: "Raritätsstufe × (Skill-Level + Attribut ÷ 2, abgerundet)",
  passiv:       "Skill-Level × Raritätsstufe ÷ 2 + Raritätsstufe × Attribut ÷ 2 (beides abgerundet)",
  // Bei einer Resistenz ist der Bonus die Schadensreduktion selbst.
  resistenz:    "Skill-Level × Machtfaktor der Raritätsstufe"
};

// Das Attribut geht in den Bonus ein: halb und mit der Rarietaet. Fruehere
// Fassungen rechneten es je Kategorie voll, halb oder gar nicht — dabei
// verschwand sein Anteil nach oben hin, weil der Levelteil mit der Rarietaet
// waechst und ein flaches Attribut daneben nicht mithaelt.
//
// Die Resistenz bleibt aussen vor: dort ist der Bonus die Schadensreduktion
// selbst (resistanceDR). Das Attribut dort mitzuzaehlen hiesse, die DR zu
// aendern — und damit die Kampfwerte bestehender Charaktere.
export const SKILL_USES_ATTRIBUTE = {
  fertigkeit:   true,
  aktiv:        true,
  modifikation: true,
  passiv:       true,
  resistenz:    false
};

/**
 * Bonus eines Skills. Die Formel hängt an der Kategorie.
 * attributeValue ist der effektive Attributswert inklusive Titel-Boni.
 */
/**
 * Rechenregel des eigenen Bonus je Kategorie, wenn der Skill keine eigene
 * angibt. Es sind dieselben Regeln wie bei den Steigerungen (BOOST_FORMULAS),
 * damit es nur eine Liste gibt.
 */
export const CATEGORY_BONUS_FORMULA = {
  fertigkeit:   "standard",
  aktiv:        "level",
  modifikation: "standard",
  passiv:       "half",
  resistenz:    "factor"
};

// Aeltere Schreibweisen aus der Zeit, als es zwei Listen gab.
const BONUS_FORMULA_ALIAS = { rank: "standard", none: "level" };

export const bonusFormula = (skill) => {
  const eigene = BONUS_FORMULA_ALIAS[skill?.bonusMode] || skill?.bonusMode;
  if (eigene in BOOST_FORMULAS) return eigene;
  return CATEGORY_BONUS_FORMULA[skillCategory(skill)] || "standard";
};

/**
 * Bonus eines Skills: die Rechenregel liefert den Wert aus Level und
 * Raritaet, die Kategorie sagt, ob und wie das Attribut dazukommt.
 */
export function skillBonus(skill, attributeValue = 0) {
  const attribute = Math.max(0, Number(attributeValue || 0));
  const wert = boostAmount(skill, bonusFormula(skill));

  // Das Attribut zaehlt halb und waechst mit der Rarietaet mit. Bei einer
  // Fertigkeit ist das Ergebnis genau Raritaetsstufe x (Level + Attribut / 2),
  // also dasselbe wie effectValue(). Bei einer Resistenz bleibt der Bonus die
  // Schadensreduktion und damit ohne Attribut.
  if (!SKILL_USES_ATTRIBUTE[skillCategory(skill)]) return wert;
  return wert + rarityRank(skill?.rarity) * Math.floor(attribute / 2);
}

// Bonushöhe eines Modifikations-Skills: Raritätsstufe × Skill-Level.
export const modBonus = (skill) => skillBonus({ ...skill, category: "modifikation" });

/**
 * Preis dafür, einen Angriff auf mehrere Gegner zu verteilen: 6 − Raritätsstufe
 * auf den AW. Ein Common-Rundumschlag kostet also 5 AW, ein transzendierter
 * nichts mehr — die Zahl der Ziele selbst ist Skill-Level × Raritätsstufe und
 * nicht begrenzt.
 */
export const targetMalus = (skill) => Math.max(0, 6 - rarityRank(skill?.rarity));

/**
 * Fasst die gewählten Modifikationen zu Summen je Bonustyp und zu Kosten je
 * Ressource zusammen.
 */
export function summarizeMods(mods) {
  const bonus = { aw: 0, damage: 0, targets: 0, range: 0 };
  const cost = { hp: 0, mp: 0, ap: 0 };
  let malus = 0;

  for (const mod of toArray(mods)) {
    if (!mod) continue;
    if (mod.bonusType in bonus) bonus[mod.bonusType] += Number(mod.bonus || 0);
    if (mod.costType in cost) cost[mod.costType] += Math.max(0, Number(mod.costValue || 0));
    malus += Math.max(0, Number(mod.awMalus || 0));
  }

  return { bonus, cost, malus };
}

/**
 * Schadensreduktion einer Resistenz: Skill-Level × Machtfaktor der Rarität.
 *
 * Flach, ohne Deckel und ohne Unterschied zwischen spezialisierten und
 * allgemeinen Resistenzen. Die früheren Prozentregeln aus Wiki 9.2 und 9.3
 * entfallen damit vollständig — es gibt genau diese eine Formel.
 */
export const RESISTANCE_FORMULA = "Skill-Level × Machtfaktor der Raritätsstufe";

export const resistanceDR = (skill) =>
  Math.max(0, Number(skill?.level || 0)) * machtfaktor(skill?.rarity);

/**
 * Startlevel eines abgeleiteten Skills: die Haelfte dessen, was die
 * Elternskills im Schnitt stehen, abgerundet, mindestens 1.
 *
 * Ein Skill entwickelt sich nicht aus seinem Eltern heraus — der Eltern
 * bleibt. Wer die Voraussetzungen erfuellt, lernt das Kind dazu und faengt
 * dort auf halbem Weg an: das Geuebte traegt, ersetzt das Neue aber nicht.
 */
export const DERIVED_START_NOTE =
  "Das Startlevel ist die Hälfte des Durchschnitts der Elternlevel, abgerundet, mindestens 1. " +
  "Der Elternskill bleibt erhalten.";

export function derivedStartLevel(parentLevels) {
  const levels = toArray(parentLevels).map(value => Math.max(0, Number(value || 0)));
  if (!levels.length) return 1;
  const schnitt = levels.reduce((sum, value) => sum + value, 0) / levels.length;
  return Math.max(1, Math.floor(schnitt / 2));
}

/**
 * Gesamte DR je Schadensart aus Rüstung und Resistenz-Skills.
 *
 * Ein Skill zählt nicht, wenn ein anderer vorhandener Skill ihn stilllegt —
 * im Baum steht dafür `replaces`. Bedingte Resistenzen (nur gegen Magie, nur
 * gegen Gift) werden getrennt geführt, weil ein Angriff im Modul keine Quelle
 * mitbringt und sie sonst gegen alles zählen würden.
 */
export function damageReduction({ armors = [], resistances = [] } = {}) {
  const flat = {};
  const conditional = {};
  for (const key of Object.keys(DAMAGE_TYPES)) { flat[key] = 0; conditional[key] = 0; }

  for (const armor of toArray(armors)) {
    // Was nicht angelegt ist, schuetzt auch nicht.
    if (!armor || !isWorn(armor)) continue;
    const covered = typeList(armor.types);
    const against = covered.length ? covered : Object.keys(DAMAGE_TYPES);
    for (const key of against) flat[key] += Number(armor.dr || 0);
  }

  const retired = new Set();
  const retiredLabels = [];
  for (const skill of toArray(resistances)) {
    for (const name of nameList(skill?.replaces)) {
      if (retired.has(name.toLowerCase())) continue;
      retired.add(name.toLowerCase());
      retiredLabels.push(name);
    }
  }

  const active = [];
  for (const skill of toArray(resistances)) {
    if (!skill) continue;
    if (retired.has(String(skill.name || "").trim().toLowerCase())) continue;
    const value = resistanceDR(skill);
    const types = typeList(skill.types);
    // Ohne Schadensart traegt der Skill nichts zur DR bei — etwa Abhaertung
    // oder Willensstaerke, die nur Proben verbessern.
    if (!value || !types.length) continue;

    const target = skill.cond ? conditional : flat;
    for (const key of types) target[key] += value;
    active.push({ name: skill.name, value, cond: skill.cond || "", types });
  }

  return { flat, conditional, active, retired: [...retired], retiredLabels };
}

/**
 * Fuellt Schadensarten, Ersetzungen und Bedingung aus dem Skill-Baum nach.
 *
 * Von Hand eingetragene Skills haben diese Felder nicht — nur Skills, die
 * ueber den Baum hinzugefuegt wurden, bringen sie mit. Ohne das Nachfuellen
 * waere die DR eines alten Bogens null.
 */
export function enrichSkill(skill, lookup = null) {
  if (!skill) return skill;
  const found = lookup?.get?.(String(skill.name || "").trim().toLowerCase());
  if (!found) return skill;

  return {
    ...skill,
    types: typeValue(skill.types) || typeValue(found.types),
    replaces: nameList(skill.replaces).length
      ? nameList(skill.replaces).join(",")
      : nameList(found.replaces).join(","),
    cond: skill.cond || found.cond || "",
    // Welche Waffen dieser Skill mit abdeckt, und ob er alle fuehrt. Steht
    // nur im Baum: der Bogen schlaegt es beim Namen nach.
    deckt: nameList(skill.deckt).length
      ? nameList(skill.deckt).join(",")
      : nameList(found.deckt).join(","),
    alles: Boolean(skill.alles || found.alles),
    boosts: toArray(skill.boosts).length ? skill.boosts : toArray(found.boosts),
    bonusMode: skill.bonusMode || found.bonusMode || "",
    // Die Tabelle bestimmt der Baum. Im Bogen laesst sie sich nicht aendern,
    // und Resistenzen standen vor der eigenen Tabelle bei den passiven Skills.
    category: found.cat in SKILL_CATEGORIES ? found.cat : skill.category
  };
}

/**
 * Alle Resistenzquellen eines Charakters in einer Liste: die eigene
 * Resistenztabelle und die Skills selbst. Ein Eintrag der Tabelle, der auf
 * einen Skill verweist, vertritt diesen Skill — sonst zaehlte er doppelt.
 */
export function resistanceSources({ resistances = [], skills = [], lookup = null } = {}) {
  const key = (value) => String(value || "").trim().toLowerCase();
  const list = [];
  const seen = new Set();

  const add = (entry) => {
    if (!key(entry?.name) || seen.has(key(entry.name))) return;
    seen.add(key(entry.name));
    list.push(entry);
  };

  for (const resistance of toArray(resistances)) {
    if (!resistance) continue;
    const linked = key(resistance.skillName);
    const found = linked
      ? toArray(skills).find(skill => key(skill?.name) === linked)
      : null;
    const level = linked ? Number(found?.level || 0) : Number(resistance.level || 0);
    add(enrichSkill({ ...resistance, level }, lookup));
    if (linked) seen.add(linked);
  }

  for (const skill of toArray(skills)) {
    if (!skill) continue;
    add(enrichSkill(skill, lookup));
  }

  return list;
}

/**
 * Rechenregel je Skill-Archetyp des Baums, fuer die Anzeige im Skill-Baum.
 * Steht genau hier, damit eine Formel nicht in jeder Raritaetszeile wiederholt
 * werden muss — die Zeilen nennen nur noch den konkreten Wert.
 */
/**
 * Glossar: jede Abkuerzung und jeder Fachbegriff, den eine Skill-
 * Beschreibung verwenden darf, genau einmal erklaert. Was hier nicht steht,
 * gehoert nicht in eine Beschreibung.
 */
export const EFFECT_FORMULA =
  "Primäreffekt = Raritätsstufe × (Stufe + Attribut ÷ 2, abgerundet). " +
  "Reichweiten, Runden und Zielzahlen rechnen ohne das Attribut.";

/**
 * Kosten eines Skills je Raritaet: zwei Punkte seiner Ressource je Ebene und
 * je Raritaetsstufe. Tiefer im Baum und hoeher in der Rarietaet kostet mehr,
 * und beides zaehlt gleich. MP und AP wachsen mit INT beziehungsweise CON um
 * je fuenf Punkte, ein Zauber der Ebene 5 auf Rare kostet also etwa ein
 * Drittel eines gut ausgebauten Vorrats.
 *
 * Eigene Werte am Skill gehen vor: steht dort eine Kostenangabe, gilt die.
 */
export const SKILL_COST_FORMULA =
  "Kosten = 2 × Ebene × Raritätsstufe, in der Ressource des Skills. " +
  "Wer keine Ressource verbraucht, zahlt nichts.";

export function skillCost({ level = 0, rank = 0, res = "" } = {}) {
  const ebene = Math.max(0, Math.trunc(Number(level) || 0));
  const stufe = Math.max(0, Math.trunc(Number(rank) || 0));
  if (!res || !ebene || !stufe) return "—";
  return `${2 * ebene * stufe} ${res}`;
}

/**
 * Die Werte-Tabelle eines Skills zaehlt von unten nach oben zusammen: in der
 * Einstiegsrarietaet steht die ganze Wirkung, in jeder hoeheren nur, was sich
 * aendert oder dazukommt. Wer Epic hat, hat alles aus Common bis Rare
 * ebenfalls — ausser dort, wo eine Zahl ausdruecklich ersetzt wird.
 */
export const WERTE_NOTE =
  "Die Zeilen zählen zusammen: in jeder Rarität steht nur, was sich zur " +
  "Rarität darunter ändert. Alles andere gilt weiter.";

/**
 * Was ueber der Tabelle eines Waffenskills steht. Der Schaden kommt bei
 * Waffen aus der Formel, nicht aus einer Beschreibung je Raritaet: die
 * Raritaet steckt schon in der Formel. Die Tabelle traegt darum nur den
 * Bonuseffekt — und der ist entweder eine Zahl oder eine Regel mit Wurf.
 */
export const WAFFEN_NOTE =
  "Den Schaden rechnet die Formel darüber; die Raritätsstufe steckt schon " +
  "darin. In der Tabelle steht nur der Bonuseffekt, den die Rarität " +
  "zusätzlich freischaltet — steht dort „keiner“, bleibt es beim Schaden.";

/**
 * Was dort steht, wo ein Skill noch keine eigenen Werte hat: die allgemeine
 * Leiter seiner Art. Sie ist ein Platzhalter und muss als solcher kenntlich
 * sein, damit niemand sie fuer die Beschreibung des Skills haelt.
 */
export const LADDER_NOTE =
  "Für diesen Skill ist die Wirkung noch nicht ausgeschrieben: hier steht, " +
  "was seine Art auf der jeweiligen Rarität allgemein kann. Die Kosten " +
  "rechnet die Regel — 2 × Ebene × Raritätsstufe.";

/** Der Primaereffekt eines Skills aus Level, Raritaet und Attribut. */
export const effectValue = ({ level = 0, rarity = "", attribute = 0 } = {}) =>
  rarityRank(rarity) * (Math.max(0, Math.trunc(Number(level) || 0)) +
    Math.floor(Math.max(0, Number(attribute) || 0) / 2));

export const GLOSSARY = [
  { gruppe: "Werte des Charakters", begriffe: [
    { kurz: "HP", lang: "Trefferpunkte", text: "Lebenspunkte. Bei 0 ist der Charakter kampfunfähig." },
    { kurz: "AP", lang: "Ausdauerpunkte", text: "Zahlen Anstrengung: Spezialangriffe, Abwehrmanöver, Hetzen, Sprinten. Eine Waffengattung zu führen kostet nichts." },
    { kurz: "MP", lang: "Manapunkte", text: "Zahlen Zauber." },
    { kurz: "AW", lang: "Angriffswert", text: "Der Wurf gegen den Verteidigungswert des Ziels." },
    { kurz: "VW", lang: "Verteidigungswert", text: "Was ein Angreifer mit seinem AW übertreffen muss." },
    { kurz: "DR", lang: "Schadensreduktion", text: "Zieht sich von jedem Treffer ab, je Schadensart getrennt." },
    { kurz: "INI", lang: "Initiative", text: "Die Reihenfolge im Kampf." },
    { kurz: "Bonus", lang: "", text: "Die Zahl, die ein Skill im Bogen liefert — die Spalte Bonus in der Skill-Tabelle. Wie sie gerechnet wird, hängt an der Kategorie des Skills." },
    { kurz: "Cap", lang: "Deckel", text: "Bis zu welchem Level ein Skill steigen sollte: Attribut × 3 + Raritätsstufe × 5." }
  ] },
  { gruppe: "Maße einer Wirkung", begriffe: [
    { kurz: "Stufe", lang: "Skill-Level", text: "Das Level genau dieses Skills im Bogen — nicht die Charakterstufe." },
    { kurz: "Raritätsstufe", lang: "", text: "Common 1, Uncommon 2, Rare 3, Epic 4, Legendary 5, Transzendiert 6." },
    { kurz: "Machtfaktor", lang: "", text: "Verdoppelt sich je Raritätsstufe: 1, 2, 4, 8, 16, 32." },
    { kurz: "Kästchen", lang: "", text: "Ein Feld auf der Karte, 1,5 m. Entfernungen zählen in Kästchen, nicht in Metern." },
    { kurz: "Runde", lang: "", text: "Eine Kampfrunde, in der jeder einmal handelt." },
    { kurz: "1W6, 2W6", lang: "Würfel", text: "So viele sechsseitige Würfel. Gewürfelt wird die Wirkung, nie die Kosten." },
    { kurz: "Ebene", lang: "", text: "Die Tiefe im Skill-Baum, 1 bis 7. Sie legt fest, ab welcher Rarität ein Skill überhaupt existiert." },
    { kurz: "Steigerungspunkt", lang: "", text: "Wofür ein Skill-Level gekauft wird." },
    { kurz: "Attribut ÷ 2", lang: "", text: "Das passende Attribut zählt zur Hälfte, abgerundet, in den Primäreffekt — STR, DEX, CON, INT, WIS oder CHA, je Skill festgelegt." }
  ] },
  { gruppe: "Wie eine Wirkung wächst", begriffe: [
    { kurz: "S", lang: "nach Stufe", text: "Der Wert ist das Skill-Level." },
    { kurz: "R", lang: "nach Rarität", text: "Skill-Level × Raritätsstufe." },
    { kurz: "M", lang: "nach Macht", text: "Skill-Level × Machtfaktor." },
    { kurz: "Primäreffekt", lang: "", text: "Worum es dem Skill geht: Schaden, Schutz, Zahl der Ziele. Er rechnet Raritätsstufe × (Stufe + Attribut ÷ 2)." },
    { kurz: "Sekundäreffekt", lang: "", text: "Was ab Rare dazukommt, auf einer anderen Dimension als der Primäreffekt." }
  ] }
];

/** Die Zahlen im Glossar sind keine Erfindung: sie kommen aus den Regeln. */
export const glossaryLines = () => GLOSSARY.map(block => ({
  gruppe: block.gruppe,
  begriffe: block.begriffe.map(eintrag => ({
    ...eintrag,
    titel: eintrag.lang ? `${eintrag.kurz} — ${eintrag.lang}` : eintrag.kurz
  }))
}));

export const ARCH_FORMULAS = {
  resist:   `Schadensreduktion = ${RESISTANCE_FORMULA}. Mehrere Resistenzen addieren sich, es gibt keinen Deckel.`,
  passiv:   `Passiver Wert = ${SKILL_BONUS_FORMULAS.passiv}.`,
  mod:      `Bonus auf den Angriff = ${SKILL_BONUS_FORMULAS.modifikation}.`,
  probe:    `Bonus auf die Probe = ${SKILL_BONUS_FORMULAS.fertigkeit}.`,
  waffe:    "Der Machtfaktor vervielfacht Schadenswürfel und Schadensbonus; Skill-Level und Machtfaktor zählen auf den AW.",
  zauber:   "Der Machtfaktor vervielfacht Schadenswürfel und Schadensbonus des Zaubers.",
  abwehr:   "Die Rarität entscheidet, gegen welche Angriffsstufe die Abwehr noch voll zählt.",
  wissen:   "",
  handwerk: ""
};

/**
 * Werte, die ein Skill steigern kann. Der Bogen rechnet sie von selbst ein —
 * niemand muss ein Skill-Level von Hand in ein Bonusfeld eintragen.
 */
export const BOOST_TARGETS = {
  aw:         "Angriffswert",
  vw:         "Verteidigungswert",
  init:       "Initiative",
  hp:         "HP",
  mp:         "MP",
  ap:         "AP",
  armormalus: "Rüstungsmalus",
  speed:      "Geschwindigkeit",
  range:      "Reichweite",
  // Zaehlt auf jede Skill-Probe dieses Charakters.
  check:      "Skill-Proben"
};

// Diese Ziele senken einen Malus, statt einen Wert zu heben.
export const BOOST_LOWERS = new Set(["armormalus"]);

/**
 * Rechenregeln einer Steigerung. Ohne Angabe gilt `standard`:
 * Skill-Level × Raritätsstufe.
 */
export const BOOST_FORMULAS = {
  standard: "Skill-Level × Raritätsstufe",
  half:     "Skill-Level × Raritätsstufe ÷ 2 (abgerundet)",
  factor:   "Skill-Level × Machtfaktor",
  level:    "Skill-Level",
  fifth:    "Skill-Level ÷ 5 (abgerundet)"
};

/**
 * Die Grundregel, einmal formuliert: ohne eigene Angabe steigert ein Skill um
 * Skill-Level × Raritätsstufe.
 */
export const BOOST_DEFAULT_NOTE =
  `Ohne eigene Rechenregel steigert ein Skill um ${BOOST_FORMULAS.standard}.`;

export function boostAmount(skill, formula = "standard") {
  const level = Math.max(0, Number(skill?.level || 0));
  const rank = rarityRank(skill?.rarity);

  switch (formula) {
    case "half":   return Math.floor(level * rank / 2);
    case "factor": return level * machtfaktor(skill?.rarity);
    case "level":  return level;
    case "fifth":  return Math.floor(level / 5);
    default:       return level * rank;
  }
}

/**
 * Steigerungen eines Skills aus dem Baum. Ein Eintrag ist
 * { t: Ziel, f: Rechenregel (optional), s: Bedingung (optional) }.
 *
 * Mit Bedingung wird die Steigerung im Bogen genannt, aber nicht
 * mitgerechnet: sie gilt nur in einer bestimmten Lage (in Bewegung, gegen
 * Angriffe von vorn), und die kennt der Bogen nicht.
 */
export function skillBoosts(skill) {
  return toArray(skill?.boosts)
    .filter(entry => entry && entry.t in BOOST_TARGETS)
    .map(entry => ({
      target: entry.t,
      formula: entry.f in BOOST_FORMULAS ? entry.f : "standard",
      situation: entry.s || "",
      amount: boostAmount(skill, entry.f),
      lowers: BOOST_LOWERS.has(entry.t)
    }));
}

/**
 * Summe aller Steigerungen einer Skill-Liste, getrennt nach Ziel. `sources`
 * nennt, woher ein Wert kommt, damit der Bogen es zeigen kann; `situational`
 * sammelt, was nur in einer bestimmten Lage gilt.
 */
export function boostTotals(skills) {
  const totals = {};
  const sources = {};
  const situational = [];
  for (const key of Object.keys(BOOST_TARGETS)) { totals[key] = 0; sources[key] = []; }

  for (const skill of toArray(skills)) {
    if (!skill) continue;
    for (const boost of skillBoosts(skill)) {
      const entry = { name: skill.name, ...boost };
      if (boost.situation) { situational.push(entry); continue; }
      if (!boost.amount) continue;
      totals[boost.target] += boost.amount;
      sources[boost.target].push(entry);
    }
  }

  return { totals, sources, situational };
}

/**
 * Flache Boni eines Typs. Titel und Ausruestung koennen beide einen Typ und
 * einen Bonus tragen; beides wird hier gezaehlt, damit Bogen und Angriffswurf
 * dieselbe Summe sehen. Vorher las der Bogen nur die Titel und der
 * Angriffswurf beides.
 */
export function typeBonus(system, type) {
  const sum = (list) => toArray(list)
    .reduce((acc, entry) => (entry?.type === type ? acc + Number(entry.bonus || 0) : acc), 0);
  return sum(system?.titles) + sum(system?.equipment);
}

// Attributswert samt flacher Boni auf dieses Attribut.
export const abilityValue = (system, key) => {
  const attribute = String(key || "STR").toUpperCase();
  return Number(system?.abilities?.[attribute]?.value || 0) + typeBonus(system, attribute);
};

/**
 * Ein Ruestungsteil zaehlt nur, solange es angelegt und heil ist. Alte
 * Eintraege ohne das Feld gelten als angelegt, damit sich an einem
 * vorhandenen Bogen nichts stillschweigend aendert.
 */
export const isWorn = (armor) => armor?.worn !== false && Number(armor?.durability || 0) > 0;

/**
 * Ruestungsmalus: die DR aller angelegten Teile zusammen, abzueglich Staerke
 * und Ausdauer des Charakters — wer kraeftig ist, traegt Ruestung leichter,
 * und wer zaeh ist, haelt sie den Tag lang aus. Was uebrig bleibt, senken
 * Skills wie Ruestungstragen; der Rest geht auf Angriffswert,
 * Verteidigungswert und Bewegung.
 *
 * Nur Ausruestung macht Malus. Resistenzen nicht: sie wiegen nichts.
 */
export function armorMalus(system, skills = []) {
  const teile = toArray(system?.armors).filter(isWorn);
  const ruestung = teile.reduce((summe, armor) => summe + Math.max(0, Number(armor.dr || 0)), 0);
  // Rüstung wiegt weniger, wer kräftig ist — und wer zäh ist, erträgt sie
  // länger. Stärke und Ausdauer tragen sie gemeinsam. Gewandtheit nicht:
  // die zählt schon beim Verteidigungswert und beim Cap ihrer Skills.
  const staerke = abilityValue(system, "STR");
  const ausdauer = abilityValue(system, "CON");
  const traegt = staerke + ausdauer;
  const extra = Number(system?.boni?.armormalus || 0);

  const roh = Math.max(0, ruestung - traegt) + extra;
  const ausSkills = boostTotals(skills).totals.armormalus;

  return {
    teile: teile.length,
    ruestung,
    staerke,
    ausdauer,
    traegt,
    extra,
    roh,
    ausSkills,
    wert: Math.max(0, roh - ausSkills)
  };
}

/**
 * Angriffswert. Ohne Waffe ist es der Grundwert des Bogens, mit Waffe der
 * Wert des Angriffs: dann kommen Level und Machtfaktor des Waffenskills, das
 * Attribut dieses Skills und der Waffenbonus hinzu.
 *
 * Eine Funktion fuer beide Faelle, damit der Wert im Bogen und der Wert im
 * Wurf nicht auseinanderlaufen koennen.
 */
export function attackTotal(system, skills, weapon = null, skill = null) {
  const boni = system?.boni || {};
  const used = weapon ? (skill || { level: 0, factor: 0, attribute: "STR" }) : null;
  const attribute = used ? used.attribute || "STR" : "STR";

  // Der Angriffsskill zaehlt mit Skill-Level x Raritaetsstufe auf den AW,
  // nicht mit Level plus Machtfaktor.
  return 10 +
    Number(boni.awSkill || 0) +
    (used ? Number(used.level || 0) * rarityRank(used.rarity) : 0) +
    abilityValue(system, attribute) +
    Number(boni.aw || 0) + typeBonus(system, "AW") +
    boostTotals(skills).totals.aw +
    (weapon ? Number(weapon.bonus || 0) : 0) -
    armorMalus(system, skills).wert;
}

/**
 * Verteidigungswert. Dieselbe Rechnung fuer den Bogen und fuer den Angriff
 * gegen diesen Charakter — vorher las der Angriff einen Wert, den nur der
 * Bogen schreibt, und fiel ohne ihn auf 10 zurueck.
 */
export function defenceTotal(system, skills) {
  const boni = system?.boni || {};
  const boosts = boostTotals(skills);
  const defence = defenceSkill(skills);
  const malus = armorMalus(system, skills).wert;

  return 10 +
    Number(boni.vwSkill || 0) +
    abilityValue(system, defence.attribute) +
    Number(boni.vw || 0) + typeBonus(system, "VW") -
    malus +
    boosts.totals.vw;
}

// Initiative.
export function initiativeTotal(system, skills) {
  const boni = system?.boni || {};
  return abilityValue(system, "DEX") + Number(boni.init || 0) +
    typeBonus(system, "INIT") + boostTotals(skills).totals.init;
}
