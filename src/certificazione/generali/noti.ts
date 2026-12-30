// I numeri rimandano a docs/report/controlli-generali-codex.md.
// R1. Le sole 34 coppie osservate, nei due versi, con l'esatto beneficio in eccesso.
const societa: Array<[number, string]> = [];
for (const fonte of [
    'angelkin', 'axiomatic-lore', 'beastbrood', 'catch-the-details', 'champion-dedication/abadar',
    'cleric-dedication/abadar', 'fascinated-by-society', 'investigator-dedication', 'merfolk-lore',
    'minotaur-lore', 'oracle-dedication/ancestors', 'ru-shi', 'samsaran-lore', 'sorcerer-dedication/imperial',
    'surface-culture', 'tengu-lore', 'vampire-lore',
]) {
    const esito = fonte === 'investigator-dedication' ? '3 → expert 2 2' : '2 → expert 1 1';
    for (const altra of ['shieldmarshal-dedication', 'zephyr-guard-dedication']) {
        for (const coppia of [[fonte, altra], [altra, fonte]]) {
            societa.push([1, coppia.join('+') + ' society benefici attesi ' + esito]);
        }
    }
}

const noti: Record<string, Array<[number, string]>> = {
    addestramenti: societa,
    // Difetti di gioco aperti. Se cambia il risultato, ricontrollare anche
    // il rilievo 5: la firma della regola può essere rimasta identica.
    esiti: [
        [6, 'Aquatic Combat atteso 1d4+3 piercing → 1d4+3 piercing +1d4 fire'],
        [7, 'Serene Mutagen (Lesser) atteso 6d6-6 fire → 6d6 fire'],
        [7, 'Serene Mutagen (Moderate) atteso 6d6-6 fire → 6d6 fire'],
        [7, 'Serene Mutagen (Greater) atteso 6d6-6 fire → 6d6 fire'],
        [7, 'Serene Mutagen (Major) atteso 6d6-6 fire → 6d6 fire'],
        [8, 'Enlarge large atteso 1d4+4 bludgeoning → 1d4+6 bludgeoning'],
        [9, 'Follow The Expert atteso acrobatics arcana athletics crafting deception diplomacy intimidation lore medicine nature occultism performance religion society stealth survival thievery → acrobatics arcana athletics crafting deception diplomacy intimidation medicine nature occultism performance religion society stealth survival thievery'],
    ],
    italiano: [
        [2, 'privilegi ossa Bone/4Y2Bt7bvuOeptAqS, Bones/IaxmCkdsPlA52spu'],
        [3, 'privilegi schivatore di esplosioni Blast Dodger/Uz2Izzi5A8N6Dxjn, Explosion Dodger/ZqNKqBJWagU1fg4A'],
        [4, "oggetti manette buone Handcuffs (Good)/WR8GOQSx7B5AlzNu, Manacles (Good)/5g0rE5yMsTH3E2LJ"],
        [4, "oggetti manette normali Handcuffs (Average)/wBeljBAAFsvgkRMy, Manacles (Average)/lWeADBqMFwFlVIuV"],
        [4, "oggetti manette superiori Handcuffs (Superior)/XXALNl2JjJket1vr, Manacles (Superior)/5zkoqnp6X5yPCXVy"],
        [4, "oggetti tonaca della devozione Cassock of Devotion/62vH66XLehPiRwwo, Devoted Vestments/as84dZ5Hliru148n"],
        [4, "talenti continuare la buona battaglia Keep Up the Good Fight/DYayudEG8sZRB3Ot, Keep up the Good Fight/xdv75qkv5TOFlHmM"],
    ],
    // R5. Scarti dal JSON originale dovuti alle errata e a lettori dedicati.
    // Molteplicità significativa (varianti e gradi). Nessuna esenzione per l'intero effetto.
    regole: [
        [5, 'drained manca FlatModifier "status" hp'],
        [5, 'enfeebled manca FlatModifier "status" str-damage'],
        [5, '0h6dhuMU0fOr1OS5 in più ItemAlteration "untyped" "-" | in più ItemAlteration "untyped" "-"'],
        [5, '1RsScTvNdGD9zGWe in più FlatModifier "circumstance" ac | in più Resistance "cold" "-" | manca ActiveEffectLike "untyped" "flags.pf2e.fireShield.resistance" | manca ActiveEffectLike "untyped" "system.attributes.shield" | manca ActiveEffectLike "untyped" "system.attributes.shield.hardness" | manca ActiveEffectLike "untyped" "system.attributes.shield.max" | manca ActiveEffectLike "untyped" "system.attributes.shield.value" | manca Resistance "{actor|flags.pf2e.fireShield.resistance}" "-"'],
        [5, '1WqXbwhfT1f6OrPU in più Resistance "{item|flags.pf2e.rulesSelections.thermalNimbus}" "-" | in più Resistance "{item|flags.pf2e.rulesSelections.thermalNimbus}" "-" | manca Resistance "{item|origin.flags.pf2e.kineticist.thermalNimbus}" "-" | manca Resistance "{item|origin.flags.pf2e.kineticist.thermalNimbus}" "-"'],
        [5, '1ouUo8lLK6H79Rqh manca AdjustModifier "untyped" {item|id}-damage | manca AdjustModifier "untyped" {item|id}-damage | manca AdjustModifier "untyped" {item|id}-damage | manca FlatModifier "untyped" {item|id}-damage'],
        [5, '5xgapIXn5DwbXHKh in più FlatModifier "item" will | manca AdjustModifier "untyped" will'],
        [5, '6EDoy3OSFZ4L3Vs7 manca ActiveEffectLike "untyped" "system.attributes.shield.raised"'],
        [5, '7eCUXYunzGVEsaKh in più FlatModifier "item" saving-throw'],
        [5, '85w9OI1gMd6uJRKh manca ItemAlteration "untyped" "-"'],
        [5, 'EPqnA5OlNpwr41Os in più DamageDice "untyped" {item|flags.pf2e.rulesSelections.effectBeastmastersSigilRangedWeapon}-damage'],
        [5, 'HLn9nQY4SAvyhaom in più FlatModifier "circumstance" ac'],
        [5, 'I9lfZUiCwMiGogVi in più FlatModifier "circumstance" ac | in più FlatModifier "circumstance" ac | in più FlatModifier "circumstance" ac | in più FlatModifier "circumstance" initiative | in più FlatModifier "circumstance" reflex | in più FlatModifier "circumstance" stealth'],
        [5, 'IFHqrbQUOT2LzNDB in più FlatModifier "item" saving-throw'],
        [5, 'JBWZkGkNikSlQfNr in più FlatModifier "circumstance" ac | in più FlatModifier "circumstance" ac | in più FlatModifier "status" land-speed | manca AdjustModifier "untyped" land-speed | manca ItemAlteration "untyped" "-"'],
        [5, 'Jemq5UknGdMO7b73 in più FlatModifier "circumstance" ac | manca ActiveEffectLike "untyped" "system.attributes.shield" | manca ActiveEffectLike "untyped" "system.attributes.shield.hardness"'],
        [5, 'JmAYeBSVvr5QMNis manca AdjustModifier "untyped" {item|flags.pf2e.rulesSelections.weapon}-damage | manca DamageAlteration "untyped" ["{item|flags.pf2e.rulesSelections.weapon}-damage"] | manca ItemAlteration "untyped" "-"'],
        [5, 'KUNJk4bsCRDzArdK in più FlatModifier "circumstance" ac'],
        [5, 'KoHUnnrrcCHRkmJQ manca ActiveEffectLike "untyped" "system.attributes.shield.raised"'],
        [5, 'NAdAO5ElcSlSBkza manca FlatModifier "untyped" land-speed'],
        [5, 'NRGAkp9i7j0sWeM7 in più DamageDice "untyped" {item|flags.pf2e.rulesSelections.weapon}-damage | manca DamageAlteration "untyped" ["{item|flags.pf2e.rulesSelections.weapon}-damage"]'],
        [5, 'P80mwvCAEncR2snK in più FlatModifier "circumstance" damage | manca FlatModifier "circumstance" strike-damage'],
        [5, 'PS17dsXkTdQmOv7w manca ActiveEffectLike "untyped" "system.attributes.shield.raised"'],
        [5, 'QrJ06Sc2GiloQ6hB manca ActiveEffectLike "untyped" "system.abilities.str.mod" | manca ActiveEffectLike "untyped" "system.abilities.str.mod"'],
        [5, 'RATDyLyxXN3qmOas in più FlatModifier "status" will | manca AdjustModifier "untyped" will'],
        [5, 'RT1BxXrbbGgk40Ti in più ActiveEffectLike "untyped" "inventory.bulk.maxAddend" | in più FlatModifier "proficiency" acrobatics | in più FlatModifier "proficiency" arcana | in più FlatModifier "proficiency" athletics | in più FlatModifier "proficiency" crafting | in più FlatModifier "proficiency" deception | in più FlatModifier "proficiency" diplomacy | in più FlatModifier "proficiency" intimidation | in più FlatModifier "proficiency" medicine | in più FlatModifier "proficiency" mutagen-lore | in più FlatModifier "proficiency" nature | in più FlatModifier "proficiency" occultism | in più FlatModifier "proficiency" performance | in più FlatModifier "proficiency" religion | in più FlatModifier "proficiency" society | in più FlatModifier "proficiency" stealth | in più FlatModifier "proficiency" survival | in più FlatModifier "proficiency" thievery | manca ActiveEffectLike "untyped" "inventory.bulk.encumberedAfterAddend"'],
        [5, 'RyGaB5hDRcOeb34Q manca FlatModifier "circumstance" saving-throw'],
        [5, 'T7C0HaGu1Cn6Pt5j in più FlatModifier "item" saving-throw'],
        [5, 'TPbr1kErAAJKBi3V manca AdjustModifier "untyped" ["inline-damage","attack-damage","spell-damage"] | manca DamageAlteration "untyped" ["inline-damage","attack-damage","spell-damage"] | manca FlatModifier "circumstance" attack-roll'],
        [5, 'VCSpuc3Tf3XWMkd3 in più FlatModifier "circumstance" {item|flags.pf2e.rulesSelections.followTheExpertSkill} | in più FlatModifier "circumstance" {item|flags.pf2e.rulesSelections.followTheExpertSkill} | in più FlatModifier "circumstance" {item|flags.pf2e.rulesSelections.followTheExpertSkill} | in più FlatModifier "circumstance" {item|flags.pf2e.rulesSelections.followTheExpertSkill}'],
        [5, 'WUvjLX4ieyISdNbr in più ItemAlteration "untyped" "-" | manca DamageAlteration "untyped" ["strike-damage"]'],
        [5, 'WdXLgPashH5in5eB in più DamageDice "untyped" {item|flags.pf2e.rulesSelections.weapon}-damage'],
        [5, 'jJ038JXfHdvDindo in più AdjustDegreeOfSuccess "untyped" will'],
        [5, 'jUUjgpEEOeZeG7II in più DamageDice "untyped" {item|flags.pf2e.rulesSelections.weapon}-damage | manca FlatModifier "circumstance" saving-throw'],
        [5, 'jw6Tr9FbErjLAFLQ in più FlatModifier "item" will | manca AdjustModifier "untyped" will'],
        [5, 'jy4edd6pvJvJgOSP in più BaseSpeed "untyped" fly'],
        [5, 'nLige83aiMBh0ylb in più FlatModifier "circumstance" stealth | manca FlatModifier "status" stealth'],
        [5, 'oDDS6D2KTjpbA491 in più FlatModifier "circumstance" ac | manca ActiveEffectLike "untyped" "system.attributes.shield" | manca ActiveEffectLike "untyped" "system.attributes.shield.hardness"'],
        [5, 'qit1mLbJUyRTYcPU in più FlatModifier "proficiency" arcana | in più FlatModifier "proficiency" crafting | in più FlatModifier "proficiency" mutagen-lore | in più FlatModifier "proficiency" occultism | in più FlatModifier "proficiency" society'],
        [5, 'sPCWrhUHqlbGhYSD in più FlatModifier "status" melee-damage'],
        [5, 'xV8fmSn12652usGC in più FlatModifier "item" saving-throw'],
        [5, 'yrbz0rZzp8aZEqbv in più FlatModifier "item" will | manca AdjustModifier "untyped" will'],
    ],
};

export function verifica(area: string, scarti: string[]) {
    const attesi = new Set((noti[area] ?? []).map(([, caso]) => caso));
    const nuovi = scarti.filter(caso => !attesi.delete(caso));
    if (nuovi.length || attesi.size) throw new Error([
        ...nuovi.sort().map(s => '+ ' + s),
        ...[...attesi].sort().map(s => 'risolto? ' + s),
        'Verificare le fonti e i rilievi prima di aggiornare noti.ts per ' + area + '.',
    ].join('\n'));
}
