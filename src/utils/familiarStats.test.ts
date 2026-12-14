/**
 * Numeri del famiglio (Player Core p. 259 «Pet» e p. 212 «Familiars»): CA e tiri salvezza sono quelli del padrone PRIMA di bonus e penalità di
 * circostanza e di stato; Percezione e Furtività sono 3 + livello, o livello + modificatore di caratteristica degli incantesimi se più alto;
 * il famiglio alchemico usa l'Intelligenza (Player Core 2, «Alchemical Familiar»).
 */
import { describe, it, expect } from 'vitest';
import type { Buff, Character } from '../types/character';
import { createFamiliar } from '../data/pets';
import { recalculateCharacter } from './characterRecalculator';
import { calculateFamiliarStats, isFamiliarPet } from './petStats';
import { buildReference } from './__reference__/buildReference';
import { readSheet } from './__reference__/readSheet';
import fighterSpec from './__reference__/specs/fighter';
import wizardSpec from './__reference__/specs/wizard';

const familiarOf = (master: Character) => {
    const pet = createFamiliar('Pip', []);
    if (!isFamiliarPet(pet)) throw new Error('expected familiar');
    return calculateFamiliarStats(pet, master);
};

const buff = (type: Buff['type'], selector: Buff['selector'], bonus: number): Buff =>
    ({ id: `test-${type}-${selector}-${bonus}`, name: 'test', source: 'test', type, selector, bonus }) as Buff;

const withBuffs = (master: Character, ...buffs: Buff[]): Character => ({ ...master, buffs: [...(master.buffs ?? []), ...buffs] });

const defences = (master: Character) => {
    const stats = familiarOf(master);
    return { ac: stats.ac, ...stats.saves };
};

describe('famiglio: CA e tiri salvezza del padrone', () => {
    it.each([1, 7, 14])('al %i° livello sono i numeri della scheda del padrone (armatura e rune comprese)', level => {
        const master = buildReference(fighterSpec, level);
        const sheet = readSheet(master);
        expect(defences(master)).toEqual({ ac: sheet.ac, fortitude: sheet.fortitude, reflex: sheet.reflex, will: sheet.will });
    });

    it('condizioni, bonus di stato e di circostanza e scudo alzato del padrone non passano al famiglio', () => {
        const master = buildReference(fighterSpec, 7);
        const clean = defences(master);
        const busy: Character = withBuffs(
            { ...master, conditions: [{ id: 'frightened', value: 2 }, { id: 'off-guard' }, { id: 'clumsy', value: 1 }], shieldState: { raised: true, currentHp: 20 } } as Character,
            buff('status', 'ac', 1), buff('circumstance', 'ac', 2), buff('status', 'fortitude', 1), buff('circumstance', 'reflex', -2), buff('status', 'will', -1),
        );
        // la scheda del padrone cambia davvero, quella del famiglio no
        expect(readSheet(busy).ac).not.toBe(readSheet(master).ac);
        expect(defences(busy)).toEqual(clean);
    });

    it('un bonus di oggetto più alto delle rune passa al famiglio', () => {
        const master = buildReference(fighterSpec, 7);
        // Alla CA l'armatura con la sua runa è già un bonus di oggetto (qui cotta di maglia +4 e runa +1 = 5), e due bonus di
        // oggetto non si sommano: per contare, il buff deve superare 5. Con +7 la CA sale di 2
        const boosted = withBuffs(master, buff('item', 'ac', 7), buff('item', 'will', 5));
        expect(defences(boosted).ac).toBe(readSheet(boosted).ac);
        expect(defences(boosted).ac).toBe(defences(master).ac + 2);
        expect(defences(boosted).will).toBe(readSheet(boosted).will);
        expect(defences(boosted).will).toBeGreaterThan(defences(master).will);
    });
});

describe('famiglio: Percezione e Furtività', () => {
    it('chi non lancia incantesimi: 3 + livello', () => {
        const stats = familiarOf(buildReference(fighterSpec, 7));
        expect([stats.perception, stats.stealth]).toEqual([10, 10]);
    });

    it('incantatore: livello + caratteristica degli incantesimi se è più alta di 3', () => {
        const wizard = buildReference(wizardSpec, 7);
        const int = readSheet(wizard).mods.int;
        expect(int).toBeGreaterThan(3);
        const stats = familiarOf(wizard);
        expect([stats.perception, stats.stealth]).toEqual([7 + int, 7 + int]);
    });

    it('incantatore con la caratteristica sotto 3: restano 3 + livello', () => {
        const wizard = buildReference(wizardSpec, 7);
        const dull: Character = { ...wizard, abilityScores: { ...wizard.abilityScores, int: 12 } };
        expect(familiarOf(dull).perception).toBe(10);
    });

    it('famiglio alchemico: usa l\'Intelligenza anche senza incantesimi, e non sopra il livello del talento', () => {
        const fighter = buildReference(fighterSpec, 7);
        const clever: Character = { ...fighter, abilityScores: { ...fighter.abilityScores, int: 20 } };
        for (const featId of ['alchemical-familiar', 'loC0wIyIrsG43Zrd']) {
            const alchemist: Character = { ...clever, feats: [...clever.feats, { featId, level: 2, source: 'class', slotType: 'class' }] };
            expect(familiarOf(alchemist).perception, featId).toBe(12);
            expect(familiarOf({ ...alchemist, level: 1 }).perception, featId).toBe(4);
        }
    });

    it('variante Competenza senza livello: il livello non si somma', () => {
        const fighter = buildReference(fighterSpec, 7);
        const pwl = recalculateCharacter({ ...fighter, variantRules: { ...fighter.variantRules!, proficiencyWithoutLevel: true } });
        expect(familiarOf(pwl).perception).toBe(3);
        expect(familiarOf(pwl).ac).toBe(readSheet(pwl).ac);
    });
});
