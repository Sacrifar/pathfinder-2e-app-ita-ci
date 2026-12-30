/**
 * L5-C1 (fase 5): cumulo di bonus e penalità per tipo sulla SCHEDA INTERA del Guerriero di riferimento (livello 10).
 *
 * Il valore atteso di ogni caso è: numero base dell'oracolo (`expectedFor`, formule scritte dalle regole) + il delta che dichiara la
 * regola del cumulo, scritto a mano nella tabella. Non viene mai da `aggregateTypedModifiers`/`combineSelectedBuffs` né da un
 * confronto con un'altra funzione del motore (una funzione confrontata con chi la chiama è sempre verde).
 *
 * Regola (Player Core, cap. "Playing the Game", "Bonuses" e "Penalties", `PF 2e - Player Core.txt` righe ~30779-30814, riassunto a ~30890-30905):
 *  - "If you have different types of bonuses that would apply to the same roll, you'll add them all. But if you have multiple
 *    bonuses of the same type, you can use only the highest bonus on a given roll" (righe ~30779-30782).
 *  - Penalità: "Like bonuses of the same type, you take only the worst all of various penalties of a given type. However, you can
 *    apply both a bonus and a penalty of the same type on a single roll" (righe ~30806-30814): Eroismo +1 stato e Nauseato −2 stato
 *    si applicano entrambi.
 *  - "you always add all your untyped penalties together" (righe ~30814-30824); i bonus senza tipo si sommano (nel motore sono i
 *    bonus di tipo 'penalty' positivi).
 *  - Esempi del manuale: un brocchiere alzato dà +1 circostanza alla CA, essere dietro copertura +2 circostanza (riga ~30785);
 *    armatura = bonus oggetto alla CA (riga ~30796); Eroismo 3° rango = +1 stato ad attacco, Percezione, TS, abilità (riga ~25808;
 *    6° rango +2, 9° rango +3).
 *  - Scudo: tabella SHIELDS (riga ~21127): Brocchiere +1, Scudo d'acciaio +2, "gaining a shield's circumstance bonus to AC requires
 *    using the Raise a Shield action".
 *  - Condizioni (Player Core, appendice Condizioni, elenco ~32825-32880): Spaventato e Nauseato = penalità di stato a tutte le prove
 *    e CD; Maldestro = penalità di stato alle prove e CD basate su Destrezza (CA e Riflessi compresi); Indebolito = penalità di stato
 *    alle prove, CD e danni basati su Forza; Impreparato = −2 circostanza alla CA.
 *
 * Un caso in cui il motore sbaglia NON si corregge qui: `it.fails` con la nota (bug candidato nel report f5-L5-C1.md).
 */
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Buff, Character } from '../../types/character';
import { getConditions, getFeats, getShields } from '../../data/pf2e-loader';
import { setStrikeStance } from '../grantedUnarmedStrikes';
import { getEffectByName } from '../../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices } from '../effectInstances';
import { recalculateCharacter } from '../characterRecalculator';
import { equipShieldFromInventory } from '../defenseEquip';
import fighter from './specs/fighter';
import { buildReference, findWeaponData } from './buildReference';
import { expectedFor, gearAt } from './oracle';
import { readSheet } from './readSheet';

const LEVEL = 10;
// Guerriero di riferimento al livello 10: cotta di maglia +1 potenza +1 resiliente (Des +4 con tetto +1, For +4), spada lunga +2 colpitrice
const weaponGear = gearAt(fighter, LEVEL).weapon!;
const expected = expectedFor(fighter, LEVEL);

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

/** I numeri della scheda toccati dai cumuli, letti con le stesse funzioni della scheda (readSheet). */
interface Numbers {
    ac: number; fort: number; reflex: number; will: number; perception: number;
    athletics: number; acrobatics: number; attack: number; damage: number; classDC: number;
}
type Delta = Partial<Numbers>;

const flatOf = (damage: string): number => {
    const m = damage.match(/^\d+d\d+([+-]\d+)?$/);
    if (!m) throw new Error(`formula di danno inattesa: ${damage}`);
    return m[1] ? Number(m[1]) : 0;
};

function read(character: Character): Numbers {
    return quietly(() => {
        const entry = character.equipment.find(e => e.id === findWeaponData(weaponGear).id)!;
        const sheet = readSheet(character, { gear: weaponGear, entry });
        return {
            ac: sheet.ac, fort: sheet.fortitude, reflex: sheet.reflex, will: sheet.will, perception: sheet.perception,
            athletics: sheet.skills.athletics, acrobatics: sheet.skills.acrobatics, attack: sheet.attack!, damage: flatOf(sheet.damage!), classDC: sheet.classDC!,
        };
    });
}

/** Base dall'ORACOLO (non dal motore): è il punto da cui parte ogni delta. */
const baseline: Numbers = {
    ac: expected.ac.value, fort: expected.fortitude.value, reflex: expected.reflex.value, will: expected.will.value,
    perception: expected.perception.value, athletics: expected.skills.athletics.value, acrobatics: expected.skills.acrobatics.value,
    attack: expected.attack!.value, damage: flatOf(expected.damage!), classDC: expected.classDC.value,
};

/** Delta su tutte le prove e CD (non sui danni): quello che dà una penalità o un bonus "a tutte le prove e CD". */
const checks = (n: number, extra: Delta = {}): Delta => ({
    ac: n, fort: n, reflex: n, will: n, perception: n, athletics: n, acrobatics: n, attack: n, classDC: n, ...extra,
});
/** Solo le prove (non CA né CD di classe): Eroismo e simili ad attacco, Percezione, TS, abilità. */
const rolls = (n: number, extra: Delta = {}): Delta => ({
    fort: n, reflex: n, will: n, perception: n, athletics: n, acrobatics: n, attack: n, ...extra,
});

const FIELDS: (keyof Numbers)[] = ['ac', 'fort', 'reflex', 'will', 'perception', 'athletics', 'acrobatics', 'attack', 'damage', 'classDC'];

/** `skip`: campi non confrontati (usato solo per isolare un bug già segnato in un `it.fails` dedicato, vedi sotto). */
function expectSheet(character: Character, delta: Delta, skip: (keyof Numbers)[] = []) {
    const got = read(character);
    for (const key of FIELDS) {
        if (skip.includes(key)) continue;
        expect(got[key], `${key}: atteso ${baseline[key]} ${(delta[key] ?? 0) >= 0 ? '+' : ''}${delta[key] ?? 0} (oracolo + delta della regola), scheda ${got[key]}`)
            .toBe(baseline[key] + (delta[key] ?? 0));
    }
}

let base: Character;
const offGuardId = getConditions().find(c => c.name === 'Off-Guard')!.id;

beforeAll(() => { base = quietly(() => buildReference(fighter, LEVEL)); });
afterAll(() => { vi.restoreAllMocks(); });

// ---------------------------------------------------------------------------------------------------------------
// Costruttori di stato, con le stesse API che usa la scheda
// ---------------------------------------------------------------------------------------------------------------

const cond = (slug: string, value = 1) => ({ id: slug, value });
const withConditions = (c: Character, conditions: { id: string; value?: number }[]): Character => ({ ...c, conditions });
let buffCounter = 0;
/** Un bonus/penalità manuale (come il "Bonus personalizzato" della scheda); 'untyped' è il tipo 'penalty' del modello. */
const buff = (selector: Buff['selector'], type: 'status' | 'circumstance' | 'item' | 'untyped', bonus: number): Buff =>
    ({ id: `b${buffCounter++}`, name: `${type} ${bonus} ${selector}`, selector, type: type === 'untyped' ? 'penalty' : type, bonus } as Buff);
const withBuffs = (c: Character, buffs: Buff[]): Character => ({ ...c, buffs: [...(c.buffs ?? []), ...buffs] });
/** Effetti della libreria (Eroismo, Inno di Coraggio) accesi come fa il pannello effetti, poi il ricalcolo. */
function withEffects(c: Character, effects: { name: string; rank?: number }[]): Character {
    return quietly(() => recalculateCharacter({
        ...c,
        activeEffects: effects.map((e, i) => {
            const def = getEffectByName(e.name);
            if (!def) throw new Error(`effetto ${e.name} mancante`);
            return createActiveEffect(def, `eff-${i}`, { rank: e.rank, choices: defaultEffectChoices(def) });
        }),
    }));
}
/** Scudo equipaggiato e ALZATO (Raise a Shield) con gli HP pieni, come lo stato che la scheda salva. */
function withRaisedShield(c: Character, name: string): Character {
    const shield = getShields().find(s => s.name === name);
    if (!shield) throw new Error(`scudo ${name} non trovato`);
    const equipped = equipShieldFromInventory(c, shield);
    return { ...equipped, shieldState: { ...equipped.shieldState!, raised: true } };
}

// ---------------------------------------------------------------------------------------------------------------
// Precondizioni
// ---------------------------------------------------------------------------------------------------------------

describe('precondizioni: la base della scheda coincide con l\'oracolo', () => {
    it('Guerriero L10 senza effetti: tutti i numeri letti = oracolo', () => {
        expectSheet(base, {});
    });
    it('gli scudi dei dati hanno i bonus del manuale (tabella SHIELDS ~21127): Brocchiere +1, Scudo d\'acciaio +2', () => {
        expect(getShields().find(s => s.name === 'Buckler')!.acBonus).toBe(1);
        expect(getShields().find(s => s.name === 'Steel Shield')!.acBonus).toBe(2);
    });
    it('il Guerriero L10 ha potenza +1 all\'armatura, resiliente +1 e potenza +2 all\'arma (la base per i bonus oggetto)', () => {
        const gear = gearAt(fighter, LEVEL);
        expect([gear.armor!.potency, gear.armor!.resilient, gear.weapon!.potency]).toEqual([1, 1, 2]);
    });
});

// ---------------------------------------------------------------------------------------------------------------
// Punto 1 — Bonus: dello stesso tipo vale il più alto; di tipo diverso si sommano; senza tipo si sommano
// ---------------------------------------------------------------------------------------------------------------

describe('bonus oggetto: la runa e un bonus oggetto da effetto competono (vale il più alto)', () => {
    // CA: il bonus di oggetto dell'armatura è la cotta di maglia +4 più la runa di potenza +1 = +5 (nella base). Un effetto conta solo sopra il +5
    it('CA: armatura +5 e bonus oggetto +7 → +7 in tutto (delta +2)', () => {
        expectSheet(withBuffs(base, [buff('ac', 'item', 7)]), { ac: 2 });
    });
    it('CA: armatura +5 e bonus oggetto +3 → resta +5 (delta 0)', () => {
        expectSheet(withBuffs(base, [buff('ac', 'item', 3)]), {});
    });
    // TS: runa resiliente +1 nella base. Bonus oggetto +2 a tutti i TS → conta +2 → delta +1
    it('TS: runa resiliente +1 e bonus oggetto +2 a tutti i TS → +2 in tutto (delta +1 su ognuno dei tre)', () => {
        expectSheet(withBuffs(base, [buff('all-saves', 'item', 2)]), { fort: 1, reflex: 1, will: 1 });
    });
    it('TS: resiliente +1 e bonus oggetto +1 → delta 0', () => {
        expectSheet(withBuffs(base, [buff('all-saves', 'item', 1)]), {});
    });
    // Colpire: spada +2 potenza nella base. Bonus oggetto +3 → delta +1; +1 → delta 0
    it('colpire: runa di potenza +2 e bonus oggetto +3 → +3 in tutto (delta +1)', () => {
        expectSheet(withBuffs(base, [buff('attack', 'item', 3)]), { attack: 1 });
    });
    it('colpire: runa di potenza +2 e bonus oggetto +1 → resta +2 (delta 0)', () => {
        expectSheet(withBuffs(base, [buff('attack', 'item', 1)]), {});
    });
    // Abilità e Percezione: nessuna runa, due bonus oggetto → il più alto
    it('abilità: due bonus oggetto +1 e +2 ad Atletica → +2 (non +3)', () => {
        expectSheet(withBuffs(base, [buff('skill-athletics', 'item', 1), buff('skill-athletics', 'item', 2)]), { athletics: 2 });
    });
    it('Percezione: due bonus oggetto +2 e +1 → +2', () => {
        expectSheet(withBuffs(base, [buff('perception', 'item', 2), buff('perception', 'item', 1)]), { perception: 2 });
    });
    it('CA: armatura +5, bonus oggetto +6 e +7 → +7 in tutto (delta +2, non +3)', () => {
        expectSheet(withBuffs(base, [buff('ac', 'item', 6), buff('ac', 'item', 7)]), { ac: 2 });
    });
});

describe('bonus di stato: Eroismo e Inno di Coraggio (e ogni altro bonus di stato) → ne vale uno solo, il più alto', () => {
    it('Eroismo 3° rango (+1) + Inno di Coraggio (+1): colpire +1, non +2; Percezione, TS e abilità +1 da Eroismo', () => {
        expectSheet(withEffects(base, [{ name: 'Heroism', rank: 3 }, { name: 'Courageous Anthem' }]),
            rolls(1, { damage: 1 })); // Inno di Coraggio dà anche +1 di stato ai danni (nessun altro bonus di stato ai danni)
    });
    it('Eroismo 6° rango (+2) + Inno di Coraggio (+1): colpire +2 (il più alto), danni +1 (solo Inno)', () => {
        expectSheet(withEffects(base, [{ name: 'Heroism', rank: 6 }, { name: 'Courageous Anthem' }]),
            rolls(2, { damage: 1 }));
    });
    it('Eroismo 6° rango (+2) + bonus di stato +1 a tutti i TS e alla Percezione: restano +2', () => {
        const c = withBuffs(withEffects(base, [{ name: 'Heroism', rank: 6 }]),
            [buff('all-saves', 'status', 1), buff('perception', 'status', 1)]);
        expectSheet(c, rolls(2));
    });
    // Eroismo: "+1 status bonus to attack rolls, Perception checks, saving throws, and skill checks" (~25808): vale per ogni abilità, anche addestrata
    // (B381, corretto: il selettore Foundry `skill-check` resta `skill-check`; solo Untrained Improvisation diventa `skill-*`, per le non addestrate).
    it('B381: Eroismo 3° rango dà +1 di stato anche alle abilità addestrate (Atletica, Acrobazia)', () => {
        expectSheet(withEffects(base, [{ name: 'Heroism', rank: 3 }]), { athletics: 1, acrobatics: 1 },
            FIELDS.filter(f => f !== 'athletics' && f !== 'acrobatics'));
    });
    it('un bonus di stato +1 a tutte le prove di abilità e uno +2 ad Atletica: Atletica +2 (il più alto), Acrobazia +1', () => {
        expectSheet(withBuffs(base, [buff('skill-check', 'status', 1), buff('skill-athletics', 'status', 2)]), { athletics: 2, acrobatics: 1 });
    });
    it('due bonus di stato +1 e +2 alla CA → +2', () => {
        expectSheet(withBuffs(base, [buff('ac', 'status', 1), buff('ac', 'status', 2)]), { ac: 2 });
    });
    it('Inno di Coraggio (+1 danni di stato) + bonus di stato +2 ai danni → +2, non +3', () => {
        const c = withBuffs(withEffects(base, [{ name: 'Courageous Anthem' }]), [buff('damage', 'status', 2)]);
        expectSheet(c, { attack: 1, damage: 2 });
    });
});

describe('bonus di circostanza: scudo alzato, Andare in Copertura e simili → vale il più alto', () => {
    // Un brocchiere alzato dà +1 circostanza, la copertura +2 (Player Core ~30785): si prende il +2, non +3.
    // B382 (corretto): `getAC` mette lo scudo alzato (circostanza) nello stesso insieme dei bonus di circostanza dei buff: vale il più alto.
    it('B382: CA: Brocchiere alzato (+1) + Andare in Copertura (+2 circostanza) → +2 in tutto, non +3', () => {
        expectSheet(withBuffs(withRaisedShield(base, 'Buckler'), [buff('ac', 'circumstance', 2)]), { ac: 2 });
    });
    it('B382: CA: Scudo d\'acciaio alzato (+2) + Andare in Copertura (+2) → +2 in tutto, non +4', () => {
        expectSheet(withBuffs(withRaisedShield(base, 'Steel Shield'), [buff('ac', 'circumstance', 2)]), { ac: 2 });
    });
    it('B382: CA: Scudo d\'acciaio alzato (+2) + bonus di circostanza +1 → resta +2', () => {
        expectSheet(withBuffs(withRaisedShield(base, 'Steel Shield'), [buff('ac', 'circumstance', 1)]), { ac: 2 });
    });
    // Posizione della Gru: +1 circostanza alla CA, stesso tipo dello scudo alzato e dei buff di circostanza (vale il più alto)
    const withCraneStance = (c: Character): Character => {
        const crane = getFeats().find(f => f.name === 'Crane Stance')!;
        // slot 'archetype': il talento e' attivo solo con Archetipo Gratuito acceso (sf2-attivi-effetti)
        // Entra senza armatura e poi indossa quella dell'oracolo. Il cambio non spegne la Gru già attiva.
        const unarmored = { ...c, equippedArmor: undefined, equippedArmorInstanceId: undefined,
            variantRules: { ...c.variantRules, freeArchetype: true }, feats: [...c.feats, { featId: crane.rawId || crane.id, level: 4, slotType: 'archetype' } as never] };
        const active = setStrikeStance(unarmored, 'stance:crane-stance', true);
        return { ...active, equippedArmor: c.equippedArmor, equippedArmorInstanceId: c.equippedArmorInstanceId };
    };
    it('B382: CA: Posizione della Gru da sola → +1', () => {
        expect(read(withCraneStance(base)).ac).toBe(baseline.ac + 1);
    });
    it('B382: CA: Posizione della Gru (+1) + Scudo d\'acciaio alzato (+2) → +2 in tutto, non +3', () => {
        expect(read(withCraneStance(withRaisedShield(base, 'Steel Shield'))).ac).toBe(baseline.ac + 2);
    });
    it('B382: CA: Posizione della Gru (+1) + Andare in Copertura (+2 circostanza) → +2 in tutto, non +3', () => {
        expect(read(withBuffs(withCraneStance(base), [buff('ac', 'circumstance', 2)])).ac).toBe(baseline.ac + 2);
    });
    it('CA: Scudo d\'acciaio alzato da solo → +2; Brocchiere alzato da solo → +1 (la base del confronto qui sopra)', () => {
        expectSheet(withRaisedShield(base, 'Steel Shield'), { ac: 2 });
        expectSheet(withRaisedShield(base, 'Buckler'), { ac: 1 });
    });
    it('CA: due bonus di circostanza +1 e +2 → +2', () => {
        expectSheet(withBuffs(base, [buff('ac', 'circumstance', 1), buff('ac', 'circumstance', 2)]), { ac: 2 });
    });
    it('colpire, TS, Percezione e abilità: due bonus di circostanza +1 e +2 → +2 (uno solo)', () => {
        const c = withBuffs(base, [
            buff('attack', 'circumstance', 1), buff('attack', 'circumstance', 2),
            buff('all-saves', 'circumstance', 1), buff('all-saves', 'circumstance', 2),
            buff('perception', 'circumstance', 1), buff('perception', 'circumstance', 2),
            buff('skill-athletics', 'circumstance', 1), buff('skill-athletics', 'circumstance', 2),
        ]);
        expectSheet(c, { attack: 2, fort: 2, reflex: 2, will: 2, perception: 2, athletics: 2 });
    });
});

describe('bonus senza tipo: si sommano', () => {
    it('colpire: due bonus senza tipo +1 e +1 → +2', () => {
        expectSheet(withBuffs(base, [buff('attack', 'untyped', 1), buff('attack', 'untyped', 1)]), { attack: 2 });
    });
    it('abilità: bonus senza tipo +1 e +2 ad Atletica → +3', () => {
        expectSheet(withBuffs(base, [buff('skill-athletics', 'untyped', 1), buff('skill-athletics', 'untyped', 2)]), { athletics: 3 });
    });
    it('CA, TS e Percezione: bonus senza tipo +1 e +1 → +2 ognuno', () => {
        const c = withBuffs(base, [
            buff('ac', 'untyped', 1), buff('ac', 'untyped', 1), buff('all-saves', 'untyped', 1), buff('all-saves', 'untyped', 1),
            buff('perception', 'untyped', 1), buff('perception', 'untyped', 1),
        ]);
        expectSheet(c, { ac: 2, fort: 2, reflex: 2, will: 2, perception: 2 });
    });
    it('danni: due bonus senza tipo +1 e +2 → +3', () => {
        expectSheet(withBuffs(base, [buff('damage', 'untyped', 1), buff('damage', 'untyped', 2)]), { damage: 3 });
    });
});

describe('tipi diversi si sommano tra loro (stato + circostanza + oggetto + senza tipo)', () => {
    it('CA: stato +1, circostanza +2, oggetto +7 (sopra l\'armatura +5: +2), senza tipo +1 → +6', () => {
        const c = withBuffs(base, [buff('ac', 'status', 1), buff('ac', 'circumstance', 2), buff('ac', 'item', 7), buff('ac', 'untyped', 1)]);
        expectSheet(c, { ac: 1 + 2 + 2 + 1 });
    });
    it('colpire: Inno di Coraggio +1 stato, circostanza +1, oggetto +3 (sopra la potenza +2: +1), senza tipo +1 → +4', () => {
        const c = withBuffs(withEffects(base, [{ name: 'Courageous Anthem' }]),
            [buff('attack', 'circumstance', 1), buff('attack', 'item', 3), buff('attack', 'untyped', 1)]);
        expectSheet(c, { attack: 1 + 1 + 1 + 1, damage: 1 });
    });
    it('TS: resiliente +1 nella base, oggetto +2 (delta +1), stato +1, circostanza +1 → +3 per ogni TS', () => {
        const c = withBuffs(base, [buff('all-saves', 'item', 2), buff('all-saves', 'status', 1), buff('all-saves', 'circumstance', 1)]);
        expectSheet(c, { fort: 3, reflex: 3, will: 3 });
    });
});

// ---------------------------------------------------------------------------------------------------------------
// Punto 2 — Penalità: dello stesso tipo vale la peggiore; bonus e penalità dello stesso tipo si applicano entrambi;
// penalità di tipi diversi si sommano
// ---------------------------------------------------------------------------------------------------------------

describe('penalità di stato: Spaventato e Nauseato → solo la peggiore, su tutte le prove e le CD', () => {
    it('Spaventato 2 + Nauseato 1 → −2 su CA, TS, Percezione, abilità, colpire e CD di classe (non −3); danni invariati', () => {
        expectSheet(withConditions(base, [cond('frightened', 2), cond('sickened', 1)]), checks(-2));
    });
    it('Spaventato 1 + Nauseato 2 → −2', () => {
        expectSheet(withConditions(base, [cond('frightened', 1), cond('sickened', 2)]), checks(-2));
    });
    it('Spaventato 2 + penalità di stato −1 manuale a CA, TS, Percezione, abilità e colpire → −2 (non −3)', () => {
        const c = withBuffs(withConditions(base, [cond('frightened', 2)]), [
            buff('ac', 'status', -1), buff('all-saves', 'status', -1), buff('perception', 'status', -1),
            buff('skill-check', 'status', -1), buff('attack', 'status', -1),
        ]);
        expectSheet(c, checks(-2));
    });
    it('Spaventato 1 + penalità di circostanza −1 a CA, TS, Percezione, abilità e colpire → −2 (tipi diversi si sommano)', () => {
        const c = withBuffs(withConditions(base, [cond('frightened', 1)]), [
            buff('ac', 'circumstance', -1), buff('all-saves', 'circumstance', -1), buff('perception', 'circumstance', -1),
            buff('skill-check', 'circumstance', -1), buff('attack', 'circumstance', -1),
        ]);
        expectSheet(c, checks(-2, { classDC: -1 })); // la CD di classe non ha un selettore di bonus: solo la penalità di stato della condizione
    });
    it('penalità senza tipo −1 e −1 a CA, colpire e Percezione → −2 (si sommano), + Spaventato 1 → −3', () => {
        const c = withBuffs(withConditions(base, [cond('frightened', 1)]), [
            buff('ac', 'untyped', -1), buff('ac', 'untyped', -1), buff('attack', 'untyped', -1), buff('attack', 'untyped', -1),
            buff('perception', 'untyped', -1), buff('perception', 'untyped', -1),
        ]);
        expectSheet(c, { ...checks(-1), ac: -3, attack: -3, perception: -3 });
    });
});

describe('bonus e penalità dello stesso tipo si applicano entrambi (Player Core ~30806-30814)', () => {
    it('Eroismo 3° rango (+1 stato) + Spaventato 1: colpire, Percezione e TS 0; CA e CD −1 (Eroismo non le tocca)', () => {
        expectSheet(withConditions(withEffects(base, [{ name: 'Heroism', rank: 3 }]), [cond('frightened', 1)]),
            { ac: -1, classDC: -1 });
    });
    it('Eroismo 6° rango (+2 stato) + Spaventato 1: colpire, Percezione, TS e abilità +1 (+2 e −1 si applicano entrambi)', () => {
        expectSheet(withConditions(withEffects(base, [{ name: 'Heroism', rank: 6 }]), [cond('frightened', 1)]),
            rolls(1, { ac: -1, classDC: -1 }));
    });
    it('Eroismo 3° rango (+1) + Spaventato 2 e Nauseato 1: −1 su colpire, Percezione, TS e abilità (+1 − 2)', () => {
        expectSheet(withConditions(withEffects(base, [{ name: 'Heroism', rank: 3 }]), [cond('frightened', 2), cond('sickened', 1)]),
            { ...rolls(-1), ac: -2, classDC: -2 });
    });
    // B381 (corretto): con Eroismo 3° rango (+1) e Spaventato 1 l'Atletica resta a 0 (+1 −1)
    it('B381: Eroismo 3° rango (+1) + Spaventato 1 → Atletica e Acrobazia 0 (+1 −1)', () => {
        expectSheet(withConditions(withEffects(base, [{ name: 'Heroism', rank: 3 }]), [cond('frightened', 1)]),
            { athletics: 0, acrobatics: 0 }, FIELDS.filter(f => f !== 'athletics' && f !== 'acrobatics'));
    });
    it('bonus di stato +1 alla CA + Spaventato 1 → CA 0, CD di classe −1', () => {
        expectSheet(withBuffs(withConditions(base, [cond('frightened', 1)]), [buff('ac', 'status', 1)]),
            { ...checks(-1), ac: 0 });
    });
    it('Inno di Coraggio (+1 stato colpire) + Nauseato 2 → colpire −1; danni +1 (Inno)', () => {
        expectSheet(withConditions(withEffects(base, [{ name: 'Courageous Anthem' }]), [cond('sickened', 2)]),
            { ...checks(-2), attack: -1, damage: 1 });
    });
});

describe('Maldestro e Indebolito: penalità di stato sulle prove e CD della loro caratteristica, anche col tetto Des dell\'armatura', () => {
    // La cotta di maglia ha tetto Des +1 e il Guerriero L10 ha Des +4: il tetto limita la Des, ma la penalità di stato si applica al totale della CA
    it('Maldestro 2 con tetto Des +1 → CA e Riflessi −2 (la penalità non si assorbe nel tetto), Acrobazia −2; Atletica, colpire (For) e CD (For) invariati', () => {
        expectSheet(withConditions(base, [cond('clumsy', 2)]), { ac: -2, reflex: -2, acrobatics: -2 });
    });
    it('Maldestro 1 + Spaventato 2 → CA, Riflessi e Acrobazia −2 (non −3); il resto −2 da Spaventato', () => {
        expectSheet(withConditions(base, [cond('clumsy', 1), cond('frightened', 2)]), checks(-2));
    });
    it('Maldestro 2 + Spaventato 1 → CA, Riflessi e Acrobazia −2; il resto −1', () => {
        expectSheet(withConditions(base, [cond('clumsy', 2), cond('frightened', 1)]),
            { ...checks(-1), ac: -2, reflex: -2, acrobatics: -2 });
    });
    it('Indebolito 2 → Atletica, colpire (For), CD di classe (For) −2 e danni −2 (For)', () => {
        expectSheet(withConditions(base, [cond('enfeebled', 2)]), { athletics: -2, attack: -2, classDC: -2, damage: -2 });
    });
    it('Indebolito 1 + Spaventato 2 → prove e CD −2, danni −1 (Spaventato non tocca i danni)', () => {
        expectSheet(withConditions(base, [cond('enfeebled', 1), cond('frightened', 2)]), checks(-2, { damage: -1 }));
    });
    it('Indebolito 2 + Maldestro 2: ognuno sulle proprie prove (stato su caratteristiche diverse)', () => {
        expectSheet(withConditions(base, [cond('enfeebled', 2), cond('clumsy', 2)]),
            { ac: -2, reflex: -2, acrobatics: -2, athletics: -2, attack: -2, classDC: -2, damage: -2 });
    });
});

describe('B381: `skill-check` (ogni abilità) e Improvvisare Senza Addestramento (solo le non addestrate) restano distinti', () => {
    it('Improvvisare Senza Addestramento (livello 10 → +10) dà il bonus alle abilità non addestrate (Arcano) e non alle addestrate (Atletica)', () => {
        const entry = base.equipment.find(e => e.id === findWeaponData(weaponGear).id)!;
        const withFeat = quietly(() => recalculateCharacter({
            ...base,
            feats: [...base.feats, { featId: 'untrained-improvisation', level: 3, source: 'general', slotType: 'general' } as Character['feats'][number]],
        }));
        const before = readSheet(base, { gear: weaponGear, entry }).skills;
        const after = quietly(() => readSheet(withFeat, { gear: weaponGear, entry })).skills;
        expect(after.athletics).toBe(before.athletics);
        expect(after.arcana).toBe(before.arcana + 10);
    });
});

describe('Impreparato (−2 circostanza alla CA) con lo scudo e con altri tipi', () => {
    it('Impreparato da solo → CA −2', () => {
        expectSheet(withConditions(base, [{ id: offGuardId }]), { ac: -2 });
    });
    // Scudo alzato = bonus di circostanza, Impreparato = penalità di circostanza: dello stesso tipo, si applicano entrambi (~30806-30814)
    it('Impreparato + Scudo d\'acciaio alzato (+2) → CA +2 −2 = 0 rispetto alla base', () => {
        expectSheet(withConditions(withRaisedShield(base, 'Steel Shield'), [{ id: offGuardId }]), {});
    });
    it('Impreparato + Brocchiere alzato (+1) → CA −1', () => {
        expectSheet(withConditions(withRaisedShield(base, 'Buckler'), [{ id: offGuardId }]), { ac: -1 });
    });
    // B382 (corretto): scudo alzato e bonus di circostanza manuale non si sommano, la penalità −2 sì
    it('B382: Impreparato + Scudo d\'acciaio alzato + Andare in Copertura (+2 circostanza): il bonus è uno solo (+2), la penalità −2 → CA 0', () => {
        const c = withBuffs(withConditions(withRaisedShield(base, 'Steel Shield'), [{ id: offGuardId }]), [buff('ac', 'circumstance', 2)]);
        expectSheet(c, {});
    });
    it('Impreparato (circostanza −2) + Maldestro 2 (stato −2) → CA −4 (tipi diversi si sommano)', () => {
        expectSheet(withConditions(base, [{ id: offGuardId }, cond('clumsy', 2)]), { ac: -4, reflex: -2, acrobatics: -2 });
    });
    it('Impreparato + Spaventato 1 → CA −3', () => {
        expectSheet(withConditions(base, [{ id: offGuardId }, cond('frightened', 1)]), { ...checks(-1), ac: -3 });
    });
});
