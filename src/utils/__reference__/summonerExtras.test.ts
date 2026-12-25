/**
 * L5-8c: numeri propri dell'Evocatore (Remaster) che non stanno nei 16 campi base della spec di riferimento: l'eidolon.
 * Valori scritti a mano dal manuale (Pathfinder Impossible Magic, cap. "Summoner"), non dalle funzioni del motore:
 * - PF condivisi: "you both share a single pool of Hit Points" (righe ~4377-4388);
 * - competenze dell'eidolon (righe ~4647-4654 e privilegi ~4538-4645): livello = quello dell'Evocatore; Tempra e Volontà esperte, Riflessi
 *   e Percezione addestrate, senz'armi e difesa senza armatura addestrati; Shared Vigilance (3°) Percezione esperta; Eidolon Unarmed Expertise
 *   (5°) esperto e Mastery (13°) maestro; Shared Reflexes (9°) Riflessi esperti; Twin Juggernauts (11°) Tempra maestra; Eidolon Defensive
 *   Expertise (11°) e Mastery (19°) difesa senza armatura esperta e maestra; Shared Resolve (15°) Volontà maestra;
 * - caratteristiche (righe ~4656-4680, ~4770-4800): chiave Forza +4 e Destrezza +2 (CA +2 oggetto, tetto Des +3), Angelo Con +1 Int -1 Sag +1
 *   Car +2; quattro aumenti a 5/10/15/20 (se il modificatore è già +4 o più servono due aumenti: mezzo aumento); Eidolon Transcendence (17°)
 *   +1 a un modificatore a scelta (qui Car);
 * - attacchi (righe ~4698-4705): primario 1d8, secondario 1d6 agile e finesse; Eidolon Weapon Specialization (7°) +2/+3/+4 e Greater (15°) +4/+6/+8
 *   con attacchi senz'armi esperti/maestri/leggendari; il danno somma la Forza.
 * - tradizione dell'Angelo: divina (riga ~4770).
 * PG: spec `summoner` (aumenti per l'eidolon: For, Des, Con, Sag a ogni passo).
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import type { Character, EidolonData } from '../../types';
import { createEidolon } from '../../data/pets';
import { calculateEidolonStats, isEidolonPet } from '../petStats';
import type { EidolonPet } from '../petStats';
import { buildReference } from './buildReference';
import spec from './specs/summoner';

const LEVELS = [1, 5, 10, 20] as const;

interface EidolonExpected {
    attributes: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
    ac: number;
    perception: number;
    fortitude: number;
    reflex: number;
    will: number;
    /** [bonus per colpire, danno] di primario e secondario */
    primary: [number, string];
    secondary: [number, string];
}

// Derivazione a mano (manuale): L1 For +4 Des +2 Con +1 Int -1 Sag +1 Car +2. Aumenti For/Des/Con/Sag a 5/10/15/20:
// L5 For (già +4: mezzo) Des +3 Con +2 Sag +2; L10 For +5 Des +4 Con +3 Sag +3; L15 For mezzo, Des mezzo, Con +4, Sag +4;
// L20 For +6, Des +5, Con mezzo, Sag mezzo; Car +3 dal 17° (Transcendence).
// Competenza: addestrato 2+liv, esperto 4+liv, maestro 6+liv.
const EXPECTED: Record<number, EidolonExpected> = {
    1: {
        attributes: { str: 4, dex: 2, con: 1, int: -1, wis: 1, cha: 2 },
        ac: 10 + 2 + 2 + (1 + 2), // Des +2 (tetto +3), oggetto +2, difesa senza armatura addestrata
        perception: 1 + (1 + 2), // addestrata (esperta dal 3)
        fortitude: 1 + (1 + 4), // esperta
        reflex: 2 + (1 + 2), // addestrati
        will: 1 + (1 + 4), // esperta
        primary: [4 + (1 + 2), '1d8+4'], // For +4, senz'armi addestrato; specializzazione dal 7
        secondary: [4 + (1 + 2), '1d6+4'], // Finesse: max(For, Des) = +4
    },
    5: {
        attributes: { str: 4, dex: 3, con: 2, int: -1, wis: 2, cha: 2 },
        ac: 10 + 3 + 2 + (5 + 2), // ancora addestrata (esperta dall'11)
        perception: 2 + (5 + 4), // esperta dal 3
        fortitude: 2 + (5 + 4),
        reflex: 3 + (5 + 2), // addestrati (esperti dal 9)
        will: 2 + (5 + 4),
        primary: [4 + (5 + 4), '1d8+4'], // senz'armi esperto dal 5
        secondary: [4 + (5 + 4), '1d6+4'],
    },
    10: {
        attributes: { str: 5, dex: 4, con: 3, int: -1, wis: 3, cha: 2 },
        ac: 10 + 3 + 2 + (10 + 2), // Des +4 limitata dal tetto +3; ancora addestrata
        perception: 3 + (10 + 4),
        fortitude: 3 + (10 + 4), // esperta (maestra dall'11)
        reflex: 4 + (10 + 4), // esperti dal 9
        will: 3 + (10 + 4),
        primary: [5 + (10 + 4), '1d8+7'], // For +5, Eidolon Weapon Specialization esperto +2
        secondary: [5 + (10 + 4), '1d6+7'],
    },
    20: {
        attributes: { str: 6, dex: 5, con: 4, int: -1, wis: 4, cha: 3 },
        ac: 10 + 3 + 2 + (20 + 6), // difesa senza armatura maestra dal 19
        perception: 4 + (20 + 4),
        fortitude: 4 + (20 + 6), // maestra dall'11
        reflex: 5 + (20 + 4),
        will: 4 + (20 + 6), // maestra dal 15
        primary: [6 + (20 + 6), '1d8+12'], // senz'armi maestro dal 13; For +6, Greater Eidolon Specialization maestro +6
        secondary: [6 + (20 + 6), '1d6+12'],
    },
};

// --- Livelli di passaggio dell'eidolon: i passi di rango sono copiati dal manuale (non dal motore) ---------------------------------------
type R = 'T' | 'E' | 'M' | 'L';
const stepAt = (steps: ReadonlyArray<readonly [number, R]>, level: number): R => steps.filter(([l]) => l <= level).sort((a, b) => b[0] - a[0])[0][1];
const EIDOLON_RANKS = {
    perception: [[1, 'T'], [3, 'E']], // Percezione addestrata; Shared Vigilance (3°)
    fortitude: [[1, 'E'], [11, 'M']], // Tempra esperta; Twin Juggernauts (11°)
    reflex: [[1, 'T'], [9, 'E']], // Riflessi addestrati; Shared Reflexes (9°)
    will: [[1, 'E'], [15, 'M']], // Volontà esperta; Shared Resolve (15°)
    unarmed: [[1, 'T'], [5, 'E'], [13, 'M']], // senz'armi addestrato; Eidolon Unarmed Expertise (5°) e Mastery (13°)
    unarmored: [[1, 'T'], [11, 'E'], [19, 'M']], // senza armatura addestrata; Eidolon Defensive Expertise (11°) e Mastery (19°)
} as const satisfies Record<string, ReadonlyArray<readonly [number, R]>>;
const BONUS: Record<R, number> = { T: 2, E: 4, M: 6, L: 8 };
const prof = (rank: R, level: number) => BONUS[rank] + level;

/** Caratteristiche dell'Angelo (chiave Forza) a un livello: For +4, Des +2, Con +1, Int -1, Sag +1, Car +2; aumenti For/Des/Con/Sag a 5/10/15/20; Car +1 dal 17° */
function angelAttributes(level: number): EidolonExpected['attributes'] {
    const a = { str: 4, dex: 2, con: 1, int: -1, wis: 1, cha: 2 };
    const half = { str: false, dex: false, con: false, wis: false };
    for (const boostLevel of [5, 10, 15, 20]) {
        if (boostLevel > level) break;
        for (const k of ['str', 'dex', 'con', 'wis'] as const) {
            if (a[k] < 4) a[k] += 1; // sotto +4 un aumento vale +1
            else if (half[k]) { a[k] += 1; half[k] = false; } // da +4 servono due aumenti
            else half[k] = true;
        }
    }
    if (level >= 17) a.cha += 1; // Eidolon Transcendence (17°)
    return a;
}

/** Danno di Eidolon Weapon Specialization (7°) e Greater (15°): +2/+3/+4 poi +4/+6/+8 con senz'armi esperto/maestro/leggendario */
function specializationDamage(level: number, rank: R): number {
    if (level < 7) return 0;
    const base = rank === 'E' ? 2 : rank === 'M' ? 3 : rank === 'L' ? 4 : 0;
    return level >= 15 ? base * 2 : base;
}

function quietly<T>(fn: () => T): T {
    const spies = (['log', 'info', 'warn'] as const).map(k => vi.spyOn(console, k).mockImplementation(() => undefined));
    try { return fn(); } finally { spies.forEach(s => s.mockRestore()); }
}

describe.each(LEVELS)('Evocatore di riferimento, livello %i: eidolon (Angelo, chiave Forza)', level => {
    let character: Character;
    let stats: NonNullable<ReturnType<typeof calculateEidolonStats>>;
    beforeAll(() => {
        quietly(() => {
            const built = buildReference(spec, level);
            const pet = createEidolon('Angelo', 'angel', level, 'str');
            if (!isEidolonPet(pet)) throw new Error('atteso un eidolon');
            const boosts = [5, 10, 15, 20].reduce<NonNullable<EidolonData['abilityBoosts']>>((acc, l) => ({ ...acc, [l]: ['str', 'dex', 'con', 'wis'] }), {});
            const eidolon: EidolonPet = { ...pet, data: { ...pet.data, keyAttribute: 'str', abilityBoosts: boosts, transcendenceBoost: 'cha' } };
            character = { ...built, pets: [eidolon] };
            const result = calculateEidolonStats(eidolon, character);
            if (!result) throw new Error('eidolon non calcolato');
            stats = result;
        });
    });

    it('caratteristiche: array dell\'Angelo, aumenti a 5/10/15/20 con mezzi aumenti oltre +4, Transcendence dal 17°', () => {
        expect(stats.attributes).toEqual(EXPECTED[level].attributes);
    });

    it('difese e Percezione: CA (oggetto +2, tetto Des +3), tre salvezze e Percezione dalle competenze del manuale', () => {
        const e = EXPECTED[level];
        expect({ ac: stats.armorClass, perception: stats.perception.modifier, fortitude: stats.saves.fortitude.modifier, reflex: stats.saves.reflex.modifier, will: stats.saves.will.modifier })
            .toEqual({ ac: e.ac, perception: e.perception, fortitude: e.fortitude, reflex: e.reflex, will: e.will });
    });

    it('Colpi senz\'armi: primario 1d8 e secondario 1d6 (agile, finesse), attacco e danno con specializzazione', () => {
        const [primary, secondary] = stats.attacks;
        const e = EXPECTED[level];
        expect([primary.attackBonus, primary.damage.replace(/\s/g, '')]).toEqual(e.primary);
        expect([secondary.attackBonus, secondary.damage.replace(/\s/g, '')]).toEqual(e.secondary);
        expect(secondary.traits).toEqual(expect.arrayContaining(['agile', 'finesse']));
    });

    it('PF condivisi: l\'eidolon non ha una riserva propria, usa quella dell\'Evocatore', () => {
        expect(stats.hitPoints.max).toBe(spec.anchors[level].hp);
        expect(stats.hitPoints.max).toBe(character.hitPoints.max);
        expect(stats.hitPoints.current).toBe(character.hitPoints.current);
    });

    it('tradizione divina dell\'Angelo: la scheda lancia incantesimi della tradizione divina', () => {
        expect(character.spellcasting?.tradition).toBe('divine');
    });
});

// Livelli in cui cambia un passo dell'eidolon (3, 7, 9, 11, 13, 15, 17, 19): i valori si derivano dalle regole del manuale scritte sopra
describe.each([3, 7, 9, 11, 13, 15, 17, 19])('Evocatore di riferimento, livello %i: eidolon ai livelli di passaggio', level => {
    it('caratteristiche, difese, salvezze, Percezione e Colpi = passi del manuale', () => {
        const stats = quietly(() => {
            const pet = createEidolon('Angelo', 'angel', level, 'str');
            if (!isEidolonPet(pet)) throw new Error('atteso un eidolon');
            const boosts = [5, 10, 15, 20].reduce<NonNullable<EidolonData['abilityBoosts']>>((acc, l) => ({ ...acc, [l]: ['str', 'dex', 'con', 'wis'] }), {});
            const eidolon: EidolonPet = { ...pet, data: { ...pet.data, keyAttribute: 'str', abilityBoosts: boosts, transcendenceBoost: 'cha' } };
            const result = calculateEidolonStats(eidolon, { ...buildReference(spec, level), pets: [eidolon] });
            if (!result) throw new Error('eidolon non calcolato');
            return result;
        });
        const a = angelAttributes(level);
        const unarmed = stepAt(EIDOLON_RANKS.unarmed, level);
        const spec7 = specializationDamage(level, unarmed);
        expect({
            attributes: stats.attributes,
            ac: stats.armorClass,
            perception: stats.perception.modifier,
            fortitude: stats.saves.fortitude.modifier,
            reflex: stats.saves.reflex.modifier,
            will: stats.saves.will.modifier,
            primaryAttack: stats.attacks[0].attackBonus,
            primaryDamage: stats.attacks[0].damage.replace(/\s/g, ''),
        }).toEqual({
            attributes: a,
            ac: 10 + Math.min(a.dex, 3) + 2 + prof(stepAt(EIDOLON_RANKS.unarmored, level), level),
            perception: a.wis + prof(stepAt(EIDOLON_RANKS.perception, level), level),
            fortitude: a.con + prof(stepAt(EIDOLON_RANKS.fortitude, level), level),
            reflex: a.dex + prof(stepAt(EIDOLON_RANKS.reflex, level), level),
            will: a.wis + prof(stepAt(EIDOLON_RANKS.will, level), level),
            primaryAttack: a.str + prof(unarmed, level),
            primaryDamage: `1d8+${a.str + spec7}`,
        });
    });
});

// Cantrip di collegamento (link cantrip), Impossible Magic righe ~13398-13460, lanciati come trucchetti (rango = metà livello per eccesso):
// boost eidolon: +2 di stato ai danni con i Colpi senz'armi (+2 per dado se più dadi: l'eidolon ne ha uno);
// reinforce eidolon: +1 di stato a CA e salvezze e resistenza a tutti i danni pari a metà del rango dell'incantesimo (minimo 1).
const REINFORCE_RESISTANCE: Record<number, number> = { 1: 1, 5: 1, 10: 2, 20: 5 }; // rango 1, 3, 5, 10 → metà (minimo 1)
describe.each(LEVELS)('Evocatore di riferimento, livello %i: link cantrip sull\'eidolon', level => {
    const statsWith = (spellEffect: 'boost' | 'reinforce' | undefined) => quietly(() => {
        const built = buildReference(spec, level);
        const pet = createEidolon('Angelo', 'angel', level, 'str');
        if (!isEidolonPet(pet)) throw new Error('atteso un eidolon');
        const boosts = [5, 10, 15, 20].reduce<NonNullable<EidolonData['abilityBoosts']>>((acc, l) => ({ ...acc, [l]: ['str', 'dex', 'con', 'wis'] }), {});
        const eidolon: EidolonPet = { ...pet, data: { ...pet.data, keyAttribute: 'str', abilityBoosts: boosts, transcendenceBoost: 'cha', spellEffect } };
        return calculateEidolonStats(eidolon, { ...built, pets: [eidolon] })!;
    });

    it('boost eidolon: +2 ai danni dei Colpi, nient\'altro cambia', () => {
        const base = statsWith(undefined);
        const boosted = statsWith('boost');
        const [bonus, formula] = EXPECTED[level].primary;
        expect(base.attacks[0].damage.replace(/\s/g, '')).toBe(formula);
        const flat = Number(/\+(\d+)$/.exec(formula)![1]);
        expect(boosted.attacks[0].damage.replace(/\s/g, '')).toBe(`1d8+${flat + 2}`);
        expect([boosted.attacks[0].attackBonus, boosted.armorClass]).toEqual([bonus, EXPECTED[level].ac]);
    });

    it('reinforce eidolon: +1 di stato a CA e tre salvezze, resistenza a tutti i danni', () => {
        const e = EXPECTED[level];
        const reinforced = statsWith('reinforce');
        expect({ ac: reinforced.armorClass, fortitude: reinforced.saves.fortitude.modifier, reflex: reinforced.saves.reflex.modifier, will: reinforced.saves.will.modifier })
            .toEqual({ ac: e.ac + 1, fortitude: e.fortitude + 1, reflex: e.reflex + 1, will: e.will + 1 });
        expect(reinforced.resistances).toEqual([`all ${REINFORCE_RESISTANCE[level]}`]);
    });
});
