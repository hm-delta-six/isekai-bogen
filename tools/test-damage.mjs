import { resolveDamage, armorState, resistanceAgainst } from "../scripts/damage.js";

let fails = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { fails++; console.log(`FAIL ${name}\n  erwartet ${JSON.stringify(want)}\n  bekommen ${JSON.stringify(got)}`); }
  else console.log(`ok   ${name}`);
};

const actor = ({ armors = [], resistances = [], skills = [], hp = 100, wear = "highest" } = {}) => ({
  system: { armors, resistances, isekaiSkills: skills, armorWear: wear, isekai: { hp: { value: hp } } }
});

// --- Ruestung: DR-Summe, defekte Teile, Typen ---
const a = actor({ armors: [
  { name: "Helm",   dr: 2, durability: 5,  types: ["hieb", "stich", "wucht"] },
  { name: "Panzer", dr: 6, durability: 20, types: ["hieb", "stich", "wucht"] },
  { name: "Schild", dr: 4, durability: 0,  types: ["hieb"] }
]});
check("DR gegen Wucht ohne defektes Teil", armorState(a, "wucht").totalDR, 8);
check("DR gegen Feuer: kein Teil deckt es ab", armorState(a, "feuer").totalDR, 0);

const r1 = resolveDamage(a, 20, { types: ["wucht"] });
check("HP-Verlust nach DR", r1.hpLoss, 12);
check("HP danach", r1.hpAfter, 88);
check("Verschleiss am Teil mit hoechster DR", r1.wear, [{ index: 1, wear: 12, from: 20, to: 8 }]);

const r2 = resolveDamage(a, 20, { types: ["feuer"] });
check("ungedeckter Typ: volle 20 Schaden", r2.hpLoss, 20);
check("ungedeckter Typ: kein Verschleiss an Hieb-Ruestung", r2.wear, []);

// Teil ohne Typenauswahl schuetzt gegen alles (Altbestand)
const alt = actor({ armors: [{ name: "Alte Ruestung", dr: 5, durability: 10 }] });
check("Altbestand ohne Typen schuetzt gegen Feuer", armorState(alt, "feuer").totalDR, 5);

// --- Bester Durchgriff bei mehreren Typen ---
const b = actor({ armors: [
  { name: "Plattenpanzer", dr: 6, durability: 20, types: ["hieb", "stich", "wucht"] },
  { name: "Umhang",        dr: 2, durability: 8,  types: ["feuer", "energie"] }
]});
const r3 = resolveDamage(b, 20, { types: ["hieb", "feuer"], rarity: "Common" });
check("bester Durchgriff waehlt Feuer", r3.type, "feuer");
check("bester Durchgriff: 20 - 2 DR", r3.hpLoss, 18);
check("beide Typen werden genannt", r3.consideredTypes, ["Hieb", "Feuer"]);

// --- Verteilte Abnutzung ---
const c = actor({
  armors: [
    { name: "Helm",   dr: 2, durability: 5,  types: ["wucht"] },
    { name: "Panzer", dr: 6, durability: 20, types: ["wucht"] }
  ],
  wear: "spread"
});
const r4 = resolveDamage(c, 15, { types: ["wucht"], rarity: "Common" });
check("verteilt: HP-Verlust", r4.hpLoss, 7);
check("verteilt: Aufteilung", r4.wear.map(w => w.wear), [4, 3]);

// --- Resistenz: Skill-Level x Machtfaktor, ohne Deckel ---
const mitResistenz = (rarity, level) => actor({
  resistances: [{ name: "Feuerresistenz", rarity, skillName: "Feuerresistenz", types: ["feuer"] }],
  skills: [{ name: "Feuerresistenz", level }]
});

const durchkommend = (rarity, level) =>
  resolveDamage(mitResistenz(rarity, level), 60, { types: ["feuer"] }).hpLoss;

check("Common Level 5: 60 - 5", durchkommend("Common", 5), 55);
check("Common Level 20: 60 - 20", durchkommend("Common", 20), 40);
check("Uncommon Level 10: 60 - 20", durchkommend("Uncommon", 10), 40);
check("Rare Level 15: 60 - 60", durchkommend("Rare", 15), 0);
check("Epic Level 20: mehr als genug", durchkommend("Epic", 20), 0);

// --- Mehrere Resistenzen addieren sich, allgemeine zaehlen voll ---
const gestapelt = actor({
  resistances: [],
  skills: [
    { name: "Abhaertung",    rarity: "Common",   level: 15, types: "hieb,stich,wucht" },
    { name: "Hiebresistenz", rarity: "Uncommon", level: 10, types: "hieb" },
    { name: "Stahlhaut",     rarity: "Epic",     level: 10, types: "hieb,stich,wucht" }
  ]
});
check("Summe gegen Hieb: 15 + 20 + 80", resistanceAgainst(gestapelt, "hieb").value, 115);
check("alle drei genannt", resistanceAgainst(gestapelt, "hieb").entries.length, 3);
check("Feuer bleibt bei 0", resistanceAgainst(gestapelt, "feuer").value, 0);

// --- Stillgelegte Eltern zaehlen nicht mehr mit ---
const ersetzt = actor({
  skills: [
    { name: "Hiebresistenz", rarity: "Uncommon", level: 10, types: "hieb" },
    { name: "Dicke Haut",    rarity: "Rare",     level: 15, types: "hieb,stich,wucht",
      replaces: "Hiebresistenz" }
  ]
});
check("nur Dicke Haut: 15 x 4", resistanceAgainst(ersetzt, "hieb").value, 60);

// --- Von Hand eingetragene Skills holen ihre Schadensart aus dem Baum ---
const ohneTypen = actor({
  skills: [{ name: "Feuerresistenz", rarity: "Rare", level: 10 }]
});
check("ohne Nachschlagewerk: keine DR", resistanceAgainst(ohneTypen, "feuer").value, 0);
const baum = new Map([["feuerresistenz", { name: "Feuerresistenz", types: ["feuer"], replaces: [], cond: "" }]]);
check("mit Nachschlagewerk: 10 x 4", resistanceAgainst(ohneTypen, "feuer", baum).value, 40);
check("Schaden nutzt das Nachschlagewerk",
  resolveDamage(ohneTypen, 60, { types: ["feuer"], lookup: baum }).hpLoss, 20);

// --- Bedingte Resistenz zaehlt nicht gegen jeden Angriff ---
const bedingt = actor({
  skills: [{ name: "Arkane Resistenz", rarity: "Epic", level: 10, types: "feuer", cond: "magie" }]
});
check("bedingt: nicht automatisch", resistanceAgainst(bedingt, "feuer").value, 0);

// --- Reihenfolge: erst Ruestung, dann Resistenz ---
const beides = actor({
  armors: [{ name: "Umhang", dr: 10, durability: 20, types: ["feuer"] }],
  resistances: [{ name: "Feuerresistenz", rarity: "Common", skillName: "Feuerresistenz", types: ["feuer"] }],
  skills: [{ name: "Feuerresistenz", level: 5 }]
});
const r5 = resolveDamage(beides, 60, { types: ["feuer"] });
check("Ruestung zuerst: 60 - 10 DR", r5.afterArmor, 50);
check("dann Resistenz: 5 x 1 = 5", r5.resisted, 5);
check("Ergebnis 45", r5.hpLoss, 45);
check("Verschleiss zaehlt vor der Resistenz", r5.wear[0].wear, 50);

// --- Ohne Ruestung, ohne Typ ---
const nackt = actor();
check("ohne alles: voller Schaden", resolveDamage(nackt, 13, {}).hpLoss, 13);
check("HP-Boden bei 0", resolveDamage(actor({ hp: 4 }), 50, {}).hpAfter, 0);

// --- Waffen-Skill und Schadensbonus ---
const { weaponSkill, damageBonus, damageDice, dieBonus } = await import("../scripts/attack.js");

const held = {
  system: {
    abilities: { STR: { value: 6 } },
    boni: { awSkill: 5 },
    titles: [{ type: "STR", bonus: 2 }],
    isekaiSkills: [
      { name: "Elbenschwert (Hieb)", level: 8, attribute: "DEX" },
      { name: "Morgenstern", level: 4, attribute: "STR" }
    ]
  }
};

check("Skill verknuepft: Level", weaponSkill(held, { skillName: "Morgenstern" }).level, 4);
check("Gross-/Kleinschreibung egal", weaponSkill(held, { skillName: "  morgenstern " }).level, 4);
check("ohne Verknuepfung: STR", weaponSkill(held, {}).attribute, "STR");
check("unbekannter Skill wird gemeldet", weaponSkill(held, { skillName: "Bogen" }).missing, true);

// STR 6+2=8, halber AW-Skill ceil(5/2)=3, Skill 4 x Stufe 1, Bonus 3 => 18
// Morgenstern hat keine Raritaet, faellt also auf Common: Stufe 1.
check("Schadensbonus mit Skill", damageBonus(held, { skillName: "Morgenstern", bonus: 3 }), 18);
check("Schadensbonus ohne Skill", damageBonus(held, { bonus: 3 }), 14);

// --- Fuer jede Waffe zaehlt der hoehere der Werte ---
// Die Waffe nennt den schmalen Skill. Wer darueber den breiten hat, fuehrt
// sie mit dem besseren von beiden; der schmale verschwindet dabei nicht.
const breit = (werte) => ({
  system: {
    abilities: { STR: { value: 6 }, DEX: { value: 10 } },
    boni: { awSkill: 0 },
    isekaiSkills: werte
  }
});
const schmal = { name: "Einhändige Schwerter", level: 6, attribute: "STR", rarity: "Common" };
const gattung = { name: "Klingenwaffen", level: 4, attribute: "STR", rarity: "Rare",
  deckt: "Dolche,Einhändige Schwerter,Zweihändige Schwerter" };
const langschwert = { skillName: "Einhändige Schwerter" };

check("allein der schmale Skill zaehlt",
  weaponSkill(breit([schmal]), langschwert).name, "Einhändige Schwerter");
// Schmal: 6 x Stufe 1 + STR 6 = 12. Breit: 4 x Stufe 3 + STR 6 = 18.
check("der breite Skill gewinnt, wenn er mehr bringt",
  weaponSkill(breit([schmal, gattung]), langschwert).name, "Klingenwaffen");
check("der breite Skill wird als Ersatz gemeldet",
  weaponSkill(breit([schmal, gattung]), langschwert).statt, "Einhändige Schwerter");
// Derselbe breite Skill auf Level 1: 1 x 3 + 6 = 9, der schmale bleibt vorn.
check("der schmale Skill bleibt, wenn er mehr bringt",
  weaponSkill(breit([schmal, { ...gattung, level: 1 }]), langschwert).name,
  "Einhändige Schwerter");
check("ohne Ersatz steht nichts in statt",
  weaponSkill(breit([schmal]), langschwert).statt, "");
// Der breite Skill allein genuegt: die Waffe muss ihn nicht nennen.
check("der breite Skill traegt die Waffe auch allein",
  weaponSkill(breit([gattung]), langschwert).level, 4);
// Wer alles fuehrt, fuehrt auch, was nirgends steht.
check("Absolute Waffenmeisterschaft fuehrt jede Waffe",
  weaponSkill(breit([{ name: "Absolute Waffenmeisterschaft", level: 3, attribute: "DEX",
    rarity: "Legendary", alles: true }]), { skillName: "Steinschleuder vom Mars" }).level, 3);
check("Breite deckt nur, was dort steht",
  weaponSkill(breit([gattung]), { skillName: "Armbrüste" }).missing, true);

// --- Schadensbonus pro Wuerfel: (Wuerfel + Bonus) x Machtfaktor ---
check("ohne Wuerfelbonus", damageDice({ dice: "1d6" }, 1), "(1d6) * 1");
check("Common 1W+Bonus", damageDice({ dice: "1d10", dieBonus: 3 }, 1), "(1d10 + 3) * 1");
check("Uncommon 2W+2xBonus", damageDice({ dice: "1d10", dieBonus: 3 }, 2), "(1d10 + 3) * 2");
check("negativer Bonus", damageDice({ dice: "1d8", dieBonus: -2 }, 4), "(1d8 - 2) * 4");
check("Bonus als Text aus dem Formular", dieBonus({ dieBonus: "2" }), 2);
check("leeres Feld zaehlt als 0", dieBonus({ dieBonus: "" }), 0);
check("Dezimalzahl wird abgeschnitten", dieBonus({ dieBonus: 2.9 }), 2);

// --- Token-Balken: Erweiterung der Attributliste ---
globalThis.CONFIG = { Actor: { trackableAttributes: { character: { bar: ["attributes.hp"], value: [] } } }, Token: {} };
globalThis.TokenDocument = class {
  static getTrackedAttributes(data, path = []) {
    return path.length ? { bar: [], value: [] } : { bar: [["attributes", "hp"]], value: [["details", "xp"]] };
  }
};

const { registerTokenBars } = await import("../scripts/token-bars.js");
registerTokenBars();
registerTokenBars();

const dotted = (result) => result.bar.map(p => p.join("."));
check("Balken ergaenzt", dotted(TokenDocument.getTrackedAttributes()),
  ["attributes.hp", "isekai.hp", "isekai.mp", "isekai.ap"]);
check("keine Dubletten", dotted(TokenDocument.getTrackedAttributes()).length, 4);
check("Rekursion unberuehrt", dotted(TokenDocument.getTrackedAttributes({}, ["resources"])), []);


// --- Typlisten als Zeichenkette (Speicherform im Formular) ---
const { typeList, typeValue } = await import("../scripts/rules.js");
check("Zeichenkette wird gelesen", typeList("hieb,feuer"), ["hieb", "feuer"]);
check("Leerzeichen stoeren nicht", typeList(" hieb , feuer "), ["hieb", "feuer"]);
check("Array wird weiter gelesen", typeList(["wucht"]), ["wucht"]);
check("unbekannte Werte fliegen raus", typeList("hieb,quatsch"), ["hieb"]);
check("leere Eingabe", typeList(""), []);
check("Speicherform", typeValue(["hieb", "feuer"]), "hieb,feuer");

const stringArmor = actor({ armors: [{ name: "Panzer", dr: 6, durability: 20, types: "hieb,wucht" }] });
check("DR aus Zeichenkette gegen Wucht", armorState(stringArmor, "wucht").totalDR, 6);
check("DR aus Zeichenkette gegen Feuer", armorState(stringArmor, "feuer").totalDR, 0);


// --- Pools liegen unter system.isekai, nicht unter system.resources ---
const { currentPool } = await import("../scripts/damage.js");
check("liest system.isekai", currentPool({ system: { isekai: { mp: { value: 7 } } } }, "mp"), 7);
check("Altbestand unter resources wird noch gelesen",
  currentPool({ system: { resources: { ap: { value: 4 } } } }, "ap"), 4);
check("isekai hat Vorrang vor resources",
  currentPool({ system: { isekai: { hp: { value: 9 } }, resources: { hp: { value: 2 } } } }, "hp"), 9);
check("fehlender Wert ist 0", currentPool({ system: {} }, "hp"), 0);

const altbogen = { system: { armors: [], resistances: [], isekaiSkills: [], resources: { hp: { value: 30 } } } };
check("Schaden rechnet auch auf einem nicht migrierten Bogen",
  resolveDamage(altbogen, 10, {}).hpAfter, 20);


// --- Rarität des Angriffsskills zählt als Machtfaktor auf AW und Schaden ---
const { attackValue } = await import("../scripts/attack.js");

const kaempferMit = (rarity) => ({
  system: {
    abilities: { STR: { value: 6 } },
    boni: { awSkill: 5 },
    titles: [{ type: "STR", bonus: 2 }],
    isekaiSkills: [{ name: "Schwertkampf", level: 8, attribute: "STR", rarity }]
  }
});
const klinge = { skillName: "Schwertkampf", bonus: 0 };

// AW = 10 + AW-Skill 5 + Level 8 x Raritaetsstufe + STR 8
check("AW Common: 8 x 1", attackValue(kaempferMit("Common"), klinge), 31);
check("AW Uncommon: 8 x 2", attackValue(kaempferMit("Uncommon"), klinge), 39);
check("AW Rare: 8 x 3", attackValue(kaempferMit("Rare"), klinge), 47);
check("AW Legendary: 8 x 5", attackValue(kaempferMit("Legendary"), klinge), 63);
check("ohne verknuepften Skill nur der Grundwert",
  attackValue(kaempferMit("Rare"), { bonus: 0 }), 23);

// Schaden = STR 8 + halber AW-Skill 3 + Level 8 x Raritaetsstufe
// Derselbe Beitrag des Skills wie beim AW.
check("Schaden Common: 8 x 1", damageBonus(kaempferMit("Common"), klinge), 19);
check("Schaden Rare: 8 x 3", damageBonus(kaempferMit("Rare"), klinge), 35);
check("Schaden Epic: 8 x 4", damageBonus(kaempferMit("Epic"), klinge), 43);
check("ohne verknuepften Skill nur Attribut und halber AW-Skill",
  damageBonus(kaempferMit("Rare"), { bonus: 0 }), 11);

// AW und Schaden bekommen vom Skill denselben Beitrag
const skillAnteil = (rarity) =>
  attackValue(kaempferMit(rarity), klinge) - attackValue(kaempferMit(rarity), { bonus: 0 });
check("Skill-Anteil am AW bei Rare: 8 x 3", skillAnteil("Rare"), 24);
check("Skill-Anteil am Schaden gleich",
  damageBonus(kaempferMit("Rare"), klinge) - damageBonus(kaempferMit("Rare"), { bonus: 0 }), 24);

console.log(fails ? `\n${fails} Test(s) fehlgeschlagen` : "\nalle Tests bestanden");
process.exit(fails ? 1 : 0);
