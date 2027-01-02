/**
 * Oracolo dei numeri di scheda (fase 5): le formule delle regole Remaster scritte da zero.
 *
 * NON importa niente dal motore (pf2e-math, classProgressions, characterRecalculator, dati Foundry): solo tipi.
 * Così un errore del motore non può annullarsi con un errore uguale qui. Ogni formula cita il manuale
 * (cartella "Manuali txt", Player Core = `PF 2e - Player Core.txt`). Mai copiare testo dei manuali: solo numeri e nomi.
 *
 * Ogni funzione che produce un numero della scheda restituisce anche la derivazione (`why`) per i messaggi di errore.
 */
import type {
    Ability, ArmorGear, ArmorCategory, GearStep, Rank, RankSteps, ReferenceSpec, SpellTable, WeaponCategory, WeaponGear,
} from './referenceSpec';

export interface Calc {
    value: number;
    why: string;
}

const RANK_ORDER: Rank[] = ['U', 'T', 'E', 'M', 'L'];
/** Player Core, "Proficiency": non addestrato 0, altrimenti livello + 2/4/6/8 */
const RANK_VALUE: Record<Rank, number> = { U: 0, T: 2, E: 4, M: 6, L: 8 };

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** Player Core, "Proficiency": bonus = 0 se non addestrato, altrimenti livello + 2 (T), 4 (E), 6 (M), 8 (L). */
export function proficiencyBonus(level: number, rank: Rank): number {
    return rank === 'U' ? 0 : level + RANK_VALUE[rank];
}

/** Grado al livello: il più alto tra i passi con `da livello <= livello`; non addestrato se nessuno. */
export function rankAt(steps: RankSteps | undefined, level: number): Rank {
    let best: Rank = 'U';
    for (const [from, rank] of steps ?? []) {
        if (from <= level && RANK_ORDER.indexOf(rank) > RANK_ORDER.indexOf(best)) best = rank;
    }
    return best;
}

/** Valore al livello di una tabella a passi `[livello da cui vale, valore]` (il passo più alto con livello <= livello; 0 se nessuno). */
export function stepValueAt(steps: ReadonlyArray<readonly [level: number, value: number]>, level: number): number {
    let best = 0;
    let from = -1;
    for (const [l, v] of steps) {
        if (l <= level && l > from) { from = l; best = v; }
    }
    return best;
}

export function maxRank(a: Rank, b: Rank): Rank {
    return RANK_ORDER.indexOf(a) >= RANK_ORDER.indexOf(b) ? a : b;
}

/** Un aumento di abilità: da non addestrato ad addestrato, poi di un grado per volta (Player Core, "Skill Increases"). */
export function bumpRank(rank: Rank): Rank {
    return RANK_ORDER[Math.min(RANK_ORDER.length - 1, RANK_ORDER.indexOf(rank) + 1)];
}

// ---------------------------------------------------------------------------------------------------------------
// Caratteristiche. Player Core, "Attribute Modifier Overview" e "Attribute Boosts" della classe: ogni caratteristica
// parte da +0 (Remaster ragiona in modificatori); un aumento dà +1; se il modificatore è già +4 o più ne servono due
// (aumento parziale). Un difetto dà -1.
// ---------------------------------------------------------------------------------------------------------------

const ABILITIES: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export interface AttributeSteps {
    ancestry: Ability[];
    background: Ability[];
    class: Ability;
    free: Ability[];
    levelUp: Partial<Record<5 | 10 | 15 | 20, Ability[]>>;
}

/** Modificatori a un livello: aumenti del livello 1 poi quelli ai livelli 5/10/15/20 raggiunti. */
export function attributeModifiers(steps: AttributeSteps, level: number, flaws: Ability[] = []): Record<Ability, number> {
    const mod = Object.fromEntries(ABILITIES.map(a => [a, 0])) as Record<Ability, number>;
    const half = Object.fromEntries(ABILITIES.map(a => [a, false])) as Record<Ability, boolean>;
    for (const a of flaws) mod[a] -= 1;
    const boost = (a: Ability | undefined) => {
        if (!a) return;
        if (mod[a] >= 4) {
            if (half[a]) { mod[a] += 1; half[a] = false; } else half[a] = true;
        } else mod[a] += 1;
    };
    [...steps.ancestry, ...steps.background, steps.class, ...steps.free].forEach(boost);
    for (const lvl of [5, 10, 15, 20] as const) {
        if (lvl <= level) (steps.levelUp[lvl] ?? []).forEach(boost);
    }
    return mod;
}

// ---------------------------------------------------------------------------------------------------------------
// Statistiche difensive e di classe
// ---------------------------------------------------------------------------------------------------------------

/** Player Core, "Hit Points" della classe: PF ascendenza + (PF classe + Cos) per livello. */
export function hitPoints(ancestryHp: number, classHp: number, conMod: number, level: number): Calc {
    return {
        value: ancestryHp + (classHp + conMod) * level,
        why: `${ancestryHp} ascendenza + (${classHp} classe ${sign(conMod)} Cos) x ${level}`,
    };
}

/** Player Core, "Armor Class": 10 + Des (fino al tetto dell'armatura) + competenza + bonus oggetto dell'armatura + potenza. */
export function armorClass(p: { dexMod: number; armor?: ArmorGear; rank: Rank; level: number }): Calc {
    const cap = p.armor ? p.armor.dexCap : Infinity;
    const dex = Math.min(p.dexMod, cap);
    const base = p.armor?.acBonus ?? 0;
    const potency = p.armor?.potency ?? 0;
    const prof = proficiencyBonus(p.level, p.rank);
    return {
        value: 10 + dex + base + prof + potency,
        why: `10 + Des ${sign(dex)}${dex < p.dexMod ? ` (tetto ${cap})` : ''} + armatura ${sign(base)} + competenza ${prof} (${p.rank}, liv ${p.level}) + potenza ${potency}`,
    };
}

/** Player Core, "Saving Throws": caratteristica + competenza + runa resiliente (bonus oggetto). */
export function savingThrow(p: { abilityMod: number; rank: Rank; level: number; resilient: number }): Calc {
    const prof = proficiencyBonus(p.level, p.rank);
    return { value: p.abilityMod + prof + p.resilient, why: `${sign(p.abilityMod)} car + competenza ${prof} (${p.rank}) + resiliente ${p.resilient}` };
}

/** Player Core, "Perception": Sag + competenza. */
export function perception(p: { wisMod: number; rank: Rank; level: number }): Calc {
    const prof = proficiencyBonus(p.level, p.rank);
    return { value: p.wisMod + prof, why: `Sag ${sign(p.wisMod)} + competenza ${prof} (${p.rank})` };
}

/** Player Core, "Class DC": 10 + caratteristica chiave + competenza. */
export function classDC(p: { keyMod: number; rank: Rank; level: number }): Calc {
    const prof = proficiencyBonus(p.level, p.rank);
    return { value: 10 + p.keyMod + prof, why: `10 + chiave ${sign(p.keyMod)} + competenza ${prof} (${p.rank})` };
}

/** Player Core, "Spell DC" e "Spell attack modifier": CD = 10 + car + competenza; attacco = car + competenza. */
export function spellDC(p: { abilityMod: number; rank: Rank; level: number }): Calc {
    const prof = proficiencyBonus(p.level, p.rank);
    return { value: 10 + p.abilityMod + prof, why: `10 + car ${sign(p.abilityMod)} + competenza ${prof} (${p.rank})` };
}
export function spellAttack(p: { abilityMod: number; rank: Rank; level: number }): Calc {
    const prof = proficiencyBonus(p.level, p.rank);
    return { value: p.abilityMod + prof, why: `car ${sign(p.abilityMod)} + competenza ${prof} (${p.rank})` };
}

// ---------------------------------------------------------------------------------------------------------------
// Abilità. Player Core, cap. 5 "Skills" (caratteristica di ogni abilità) e "Armor Check Penalty".
// ---------------------------------------------------------------------------------------------------------------

export const SKILL_ABILITY: Record<string, Ability> = {
    acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha',
    intimidation: 'cha', medicine: 'wis', nature: 'wis', occultism: 'int', performance: 'cha', religion: 'wis',
    society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
};

/** Grado di un'abilità: addestrata al livello 1 se in elenco, poi un grado per ogni aumento a un livello raggiunto. */
// L5-7a: `extraIncreases` = secondo aumento dello stesso livello (Taumaturgo,Thaumaturgic Expertise/Mastery)
export function skillRank(trained: string[], increases: Record<number, string>, skill: string, level: number, intBonus?: Record<number, string[]>, extraIncreases?: Record<number, string>): Rank {
    const name = skill.toLowerCase();
    let rank: Rank = trained.some(s => s.toLowerCase() === name) ? 'T' : 'U';
    const levels = [...new Set([...Object.keys(increases), ...Object.keys(intBonus ?? {}), ...Object.keys(extraIncreases ?? {})].map(Number))].sort((a, b) => a - b);
    for (const lvl of levels) {
        if (lvl > level) continue;
        // Player Core, "Intelligence": un aumento di Int dà un'abilità addestrata in più (da non addestrata ad addestrata)
        if (rank === 'U' && intBonus?.[lvl]?.some(s => s.toLowerCase() === name)) rank = 'T';
        if (increases[lvl]?.toLowerCase() === name) rank = bumpRank(rank);
        if (extraIncreases?.[lvl]?.toLowerCase() === name) rank = bumpRank(rank); // L5-7a
    }
    return rank;
}

/**
 * Player Core, "Check Penalty" e tratti armatura (righe ~20842-20870 e ~20954-20960): la penalità vale per prove di For/Des,
 * e solo se il modificatore di Forza è sotto la soglia dell'armatura; ma
 * - Flexible: niente penalità ad Acrobazia e Atletica;
 * - Noisy: la penalità si applica a Furtività anche con la Forza richiesta.
 * `skill` (nome inglese) serve solo per questi due tratti.
 */
export function armorCheckPenalty(armor: ArmorGear | undefined, strMod: number, ability: Ability, skill?: string): number {
    if (!armor || (ability !== 'str' && ability !== 'dex')) return 0;
    const name = skill?.toLowerCase();
    if (armor.traits?.includes('flexible') && (name === 'acrobatics' || name === 'athletics')) return 0;
    if (armor.traits?.includes('noisy') && name === 'stealth') return armor.checkPenalty;
    return strMod >= armor.strengthMod ? 0 : armor.checkPenalty;
}

export function skillModifier(p: { skill: string; abilityMods: Record<Ability, number>; rank: Rank; level: number; armor?: ArmorGear }): Calc {
    const ability = SKILL_ABILITY[p.skill.toLowerCase()];
    const mod = p.abilityMods[ability];
    const prof = proficiencyBonus(p.level, p.rank);
    const penalty = armorCheckPenalty(p.armor, p.abilityMods.str, ability, p.skill);
    return { value: mod + prof + penalty, why: `${ability} ${sign(mod)} + competenza ${prof} (${p.rank})${penalty ? ` ${penalty} penalità armatura` : ''}` };
}

// ---------------------------------------------------------------------------------------------------------------
// Colpire e danno. Player Core, cap. 6 "Weapons" e "Strikes"; il Guerriero ha "Weapon Specialization" (Player Core, Fighter).
// ---------------------------------------------------------------------------------------------------------------

/** Tiro per colpire: caratteristica (For in mischia, Des a distanza) + competenza + potenza. */
export function strikeAttack(p: { weapon: WeaponGear; abilityMods: Record<Ability, number>; rank: Rank; level: number }): Calc {
    // Mischia: For; con Finezza il migliore tra For e Des (a parità resta For); a distanza: Des
    const finesseDex = p.weapon.kind === 'melee' && p.weapon.finesse === true && p.abilityMods.dex > p.abilityMods.str;
    const ability: Ability = p.weapon.kind === 'melee' && !finesseDex ? 'str' : 'dex';
    const mod = p.abilityMods[ability];
    const prof = proficiencyBonus(p.level, p.rank);
    // G&G, Kickback. Il PG di riferimento non usa un supporto.
    const recoil = p.weapon.traits?.includes('kickback') && p.abilityMods.str < 2 ? 2 : 0;
    return { value: mod + prof + p.weapon.potency - recoil, why: `${ability} ${sign(mod)} + competenza ${prof} (${p.rank}) + potenza ${p.weapon.potency}${recoil ? ' - 2 Contraccolpo' : ''}` };
}

/** Specializzazione nelle armi: +2/+3/+4 per esperto/maestro/leggendario; la versione maggiore raddoppia (4/6/8). */
export function weaponSpecializationBonus(rank: Rank, greater: boolean): number {
    const base = rank === 'E' ? 2 : rank === 'M' ? 3 : rank === 'L' ? 4 : 0;
    return greater ? base * 2 : base;
}

/**
 * Bonus di For al danno. Player Core, "Ranged damage roll" (riga ~21213) e tratti Thrown / Propulsive (~21697, ~21738):
 * mischia e armi da lancio sommano la For intera; propulsiva metà For (arrotondata per difetto, ma intera se negativa);
 * un'arma a distanza senza questi tratti non somma For.
 */
export function strengthDamage(weapon: WeaponGear, strMod: number): number {
    if (weapon.kind === 'melee' || weapon.traits?.includes('thrown')) return strMod;
    if (weapon.traits?.includes('propulsive')) return strMod > 0 ? Math.floor(strMod / 2) : strMod;
    return 0;
}

/** Danno: (1 + dadi della runa colpitrice) dadi del tipo dell'arma + For (secondo `strengthDamage`) + specializzazione. */
export function strikeDamage(p: { weapon: WeaponGear; abilityMods: Record<Ability, number>; specialization: number; thiefDexDamage?: boolean }): string {
    const dice = 1 + p.weapon.striking;
    // Ladro (Thief): su una mischia con Finezza la Des al posto della For ai danni (Player Core, Rogue's Racket, Thief)
    const thiefDex = p.thiefDexDamage === true && p.weapon.kind === 'melee' && p.weapon.finesse === true && p.abilityMods.dex > p.abilityMods.str;
    const flat = (thiefDex ? p.abilityMods.dex : strengthDamage(p.weapon, p.abilityMods.str)) + p.specialization
        + (p.weapon.traits?.includes('kickback') ? 1 : 0);
    return `${dice}d${p.weapon.die}${flat > 0 ? `+${flat}` : flat < 0 ? `${flat}` : ''}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Slot e trucchetti. Player Core, tabella "<CLASSE> Spells per Day" (numeri nella spec) e, per il Mago, "Arcane School":
// una voce di curriculum extra per ogni rango che si può lanciare (in uno slot in più) e un trucchetto di curriculum extra.
// ---------------------------------------------------------------------------------------------------------------

export interface SpellSlotsExpected {
    /** Trucchetti: colonna "Cantrips" + curriculum */
    cantrips: number;
    /** Rango → slot, scuola compresa */
    slots: Record<number, number>;
    /** Rango → slot della sola tabella (quello che deve dare `calculateSpellSlots`, senza scuola) */
    baseSlots: Record<number, number>;
    baseCantrips: number;
    // L5-4: Rango → incantesimi di repertorio attesi (incantatori spontanei): uno per slot (ranghi 1-9) + voci extra della spec
    repertoire?: Record<number, number>;
}

export function spellsPerDay(table: SpellTable, level: number, curriculum: boolean): SpellSlotsExpected {
    // Riga della tabella: la voce con il livello più alto ≤ livello
    const rows = Object.keys(table.perDay).map(Number).filter(l => l <= level).sort((a, b) => b - a);
    const row = rows.length ? table.perDay[rows[0]] : [];
    const baseSlots: Record<number, number> = {};
    row.forEach((n, i) => { if (n > 0) baseSlots[i + 1] = n; });
    const slots: Record<number, number> = { ...baseSlots };
    const extra = curriculum ? table.curriculum : undefined;
    if (extra) for (const rank of Object.keys(slots).map(Number)) if (rank <= 9) slots[rank] += extra.slotsPerRank;
    const rule = table.repertoire;
    let repertoire: Record<number, number> | undefined;
    if (rule) {
        // L5-4: "Each time you get a spell slot, you add a spell to your spell repertoire of the same rank"; il 10° rango ha lo slot unico
        // di Magnum Opus / Bloodline Paragon / Oracular Clarity, che aggiunge DUE incantesimi di 10° rango al repertorio
        repertoire = {};
        for (const [rank, n] of Object.entries(baseSlots).map(([r, n]) => [Number(r), n] as const)) {
            repertoire[rank] = rank <= 9 ? n + (rule.extraByRank?.[rank] ?? 0) : (rule.tenthRank ?? n);
        }
    }
    return {
        cantrips: table.cantrips + (extra?.cantrips ?? 0) + (rule?.extraCantrips ?? 0),
        slots, baseSlots, baseCantrips: table.cantrips, repertoire,
    };
}

// L5-3: Fonte Divina. Player Core, "Divine Font": "4 additional spell slots each day at your highest rank of cleric spell slots ...
// 5 at 5th level, 6 at 15th level". L'asterisco del 19° e 20° livello è sul rango 10 (Player Core p. 111).
export function divineFontSlots(table: SpellTable, level: number): { rank: number; slots: number } | undefined {
    if (!table.divineFont) return undefined;
    const steps = table.divineFont.filter(([l]) => l <= level).sort((a, b) => b[0] - a[0]);
    if (steps.length === 0) return undefined;
    const base = spellsPerDay(table, level, false).baseSlots;
    const topRank = Math.max(...Object.keys(base).map(Number));
    return { rank: topRank, slots: steps[0][1] };
}

// ---------------------------------------------------------------------------------------------------------------
// Valori attesi di una spec a un livello
// ---------------------------------------------------------------------------------------------------------------

export function gearAt(spec: ReferenceSpec, level: number): GearStep {
    const levels = Object.keys(spec.gear).map(Number).filter(l => l <= level).sort((a, b) => b - a);
    return levels.length ? spec.gear[levels[0]] : {};
}

/** Grado nel gruppo/categoria dell'arma: il più alto tra categoria e gruppo (Padronanza con le armi del Guerriero). */
export function weaponRank(spec: ReferenceSpec, weapon: WeaponGear, level: number): Rank {
    const byCategory = rankAt(spec.ranks.weapon[weapon.category], level);
    const byGroup = rankAt(spec.ranks.weaponGroup?.[weapon.group]?.[weapon.category], level);
    return maxRank(byCategory, byGroup);
}

export interface Expected {
    mods: Record<Ability, number>;
    hp: Calc;
    ac: Calc;
    fortitude: Calc;
    reflex: Calc;
    will: Calc;
    perception: Calc;
    classDC: Calc;
    attack?: Calc;
    damage?: string;
    spellDC?: Calc;
    spellAttack?: Calc;
    /** Slot per rango e trucchetti (solo incantatori con tabella) */
    spellSlots?: SpellSlotsExpected;
    /** L5-4: Punti Focus massimi attesi (senza talenti) */
    focus?: number;
    // L5-7b: Psichico (psi cantrip e incantesimi concessi per rango) e Animista (apparizioni, slot e trucchetti da apparizione, grado di Sapienza)
    psiCantrips?: number;
    granted?: Record<number, number>;
    apparitions?: { count: number; slots: Record<number, number>; cantrips: number; loreRank: Rank };
    /** Dadi (e danno fisso) di precisione al livello, dai passi della tabella del manuale */
    precisionDice?: number;
    precisionFlat?: number;
    /** L5-6: facce del dado di precisione (Pistolero) */
    precisionDie?: number;
    skills: Record<string, Calc>;
    /** Gradi attesi (verifica doppia con i campi di `Character`) */
    ranks: {
        perception: Rank; fortitude: Rank; reflex: Rank; will: Rank; classDC: Rank;
        armor: Rank; weapon?: Rank; spell?: Rank;
        armorByCategory: Record<ArmorCategory, Rank>;
        weaponByCategory: Record<WeaponCategory, Rank>;
    };
}

export function expectedFor(spec: ReferenceSpec, level: number): Expected {
    // Aumenti fissi e difetti dell'ascendenza li applica il motore dai dati: nella spec stanno a parte, l'oracolo li somma qui
    const mods = attributeModifiers(
        { ...spec.boosts, ancestry: [...(spec.boosts.ancestryFixed ?? []), ...spec.boosts.ancestry] },
        level,
        spec.boosts.ancestryFlaws ?? [],
    );
    const gear = gearAt(spec, level);
    const armor = gear.armor;
    const armorRank = rankAt(spec.ranks.armor[armor?.category ?? 'unarmored'], level);
    const ranks = {
        perception: rankAt(spec.ranks.perception, level),
        fortitude: rankAt(spec.ranks.fortitude, level),
        reflex: rankAt(spec.ranks.reflex, level),
        will: rankAt(spec.ranks.will, level),
        classDC: rankAt(spec.ranks.classDC, level),
        armor: armorRank,
        weapon: gear.weapon ? weaponRank(spec, gear.weapon, level) : undefined,
        spell: spec.ranks.spell ? rankAt(spec.ranks.spell, level) : undefined,
        armorByCategory: {
            unarmored: rankAt(spec.ranks.armor.unarmored, level), light: rankAt(spec.ranks.armor.light, level),
            medium: rankAt(spec.ranks.armor.medium, level), heavy: rankAt(spec.ranks.armor.heavy, level),
        },
        weaponByCategory: {
            simple: rankAt(spec.ranks.weapon.simple, level), martial: rankAt(spec.ranks.weapon.martial, level),
            advanced: rankAt(spec.ranks.weapon.advanced, level), unarmed: rankAt(spec.ranks.weapon.unarmed, level),
        },
    };
    const resilient = armor?.resilient ?? 0;
    const skills: Record<string, Calc> = {};
    for (const skill of Object.keys(SKILL_ABILITY)) {
        skills[skill] = skillModifier({
            skill, abilityMods: mods, level, armor,
            rank: skillRank(spec.skills.trained, spec.skills.increases, skill, level, spec.skills.intBonus, spec.skills.extraIncreases), // L5-7a: extraIncreases
        });
    }
    const out: Expected = {
        mods,
        hp: hitPoints(spec.ancestryHp, spec.hpPerLevel, mods.con, level),
        ac: armorClass({ dexMod: mods.dex, armor, rank: armorRank, level }),
        fortitude: savingThrow({ abilityMod: mods.con, rank: ranks.fortitude, level, resilient }),
        reflex: savingThrow({ abilityMod: mods.dex, rank: ranks.reflex, level, resilient }),
        will: savingThrow({ abilityMod: mods.wis, rank: ranks.will, level, resilient }),
        perception: perception({ wisMod: mods.wis, rank: ranks.perception, level }),
        classDC: classDC({ keyMod: mods[spec.key], rank: ranks.classDC, level }),
        skills,
        ranks,
    };
    if (gear.weapon && ranks.weapon) {
        const w = gear.weapon;
        out.attack = strikeAttack({ weapon: w, abilityMods: mods, rank: ranks.weapon, level });
        const sp = spec.specialization;
        // Lotto H1: a bonus of ANOTHER damage type (Spirit Striking: spirit) is not part of the Strike's own formula (Player Core, «Damage Rolls»: immunities, weaknesses and resistances per type)
        const specBonus = sp && !sp.apartType && level >= sp.from ? weaponSpecializationBonus(ranks.weapon, level >= sp.greaterFrom) : 0;
        // L5-8b: Runic Optimization (danno fisso con runa colpitrice): ultimo passo con livello ≤ al livello del PG, colonna = grado della runa
        const optimizationStep = [...(spec.strikingDamage ?? [])].reverse().find(([from]) => level >= from);
        const optimization = optimizationStep && w.striking >= 1 ? optimizationStep[1][w.striking - 1] : 0;
        // Precise Strike (Player Core 2): il danno di precisione fisso entra nel Colpo, senza panache
        const precisionFlat = spec.precision?.flat ? stepValueAt(spec.precision.flat, level) : 0;
        out.damage = strikeDamage({ weapon: w, abilityMods: mods, specialization: specBonus + optimization + precisionFlat, thiefDexDamage: spec.thiefDexDamage });
    }
    if (spec.precision) {
        out.precisionDice = stepValueAt(spec.precision.dice, level);
        if (spec.precision.flat) out.precisionFlat = stepValueAt(spec.precision.flat, level);
        if (spec.precision.die) out.precisionDie = stepValueAt(spec.precision.die, level); // L5-6
    }
    if (spec.spellAbility && ranks.spell) {
        const p = { abilityMod: mods[spec.spellAbility], rank: ranks.spell, level };
        out.spellDC = spellDC(p);
        out.spellAttack = spellAttack(p);
    }
    if (spec.spellTable) out.spellSlots = spellsPerDay(spec.spellTable, level, !!spec.spellTable.curriculum);
    if (spec.focusPool !== undefined) out.focus = spec.focusPool; // L5-4
    // L5-7b: Punti Focus che crescono con il livello (vincono sul valore fisso)
    if (spec.focusSteps) out.focus = stepValueAt(spec.focusSteps, level);
    // L5-7b: mente cosciente del Psichico: psi cantrip dalla tabella dei passi; un incantesimo concesso per ogni rango lanciabile (1 .. metà livello per eccesso, max 9)
    if (spec.consciousMind) {
        out.psiCantrips = stepValueAt(spec.consciousMind.psiCantrips, level);
        const top = Math.min(spec.consciousMind.grantedMaxRank, Math.ceil(level / 2));
        out.granted = {};
        for (let rank = 1; rank <= top; rank++) out.granted[rank] = 1;
    }
    // L5-7b: apparizioni dell'Animista: slot per rango dalla colonna "dopo il +" della tabella, trucchetti e grado di Sapienza
    if (spec.apparitions) {
        const rows = Object.keys(spec.apparitions.slots).map(Number).filter(l => l <= level).sort((a, b) => b - a);
        const row = rows.length ? spec.apparitions.slots[rows[0]] : [];
        const slots: Record<number, number> = {};
        row.forEach((n, i) => { if (n > 0) slots[i + 1] = n; });
        out.apparitions = {
            count: stepValueAt(spec.apparitions.count, level), slots,
            cantrips: stepValueAt(spec.apparitions.cantrips, level), loreRank: rankAt(spec.apparitions.loreRank, level),
        };
    }
    return out;
}
