import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { getAllMysteryIds } from './oracleMystery';
import { getDivineAccessDeities, getDivineAccessDeityLabel, getDivineAccessOptions, getDivineAccessSpellIds, getOtherMysteryRevelationOptions, getOracleChosenRevelationSpellIds } from './oracleChoices';
import { processClassSpellExtras } from './classSpellExtras';

const classId = getClassIdByName('Oracle')!;
function oracle(level: number, featIds: string[], oracleChoices: Character['oracleChoices'] = {}): Character {
    const slots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) slots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, classSpecializationId: 'mystery_flames', customResources: [], oracleChoices,
        feats: featIds.map(featId => ({ featId, level: 1 })),
        spellcasting: { spellcastingType: 'spontaneous', tradition: 'divine', knownSpells: [], spellSlots: slots, focusSpells: [] },
    } as unknown as Character;
}

describe('Oracle choices', () => {
    it('Divine Access: divinità compatibili, max 3 incantesimi, solo ranghi lanciabili, nel repertorio', () => {
        const base = oracle(11, []);
        const deities = getDivineAccessDeities(base);
        expect(deities.length).toBeGreaterThan(0);
        const deity = deities.find(d => getDivineAccessOptions(d.id).length >= 2)!;
        const opts = getDivineAccessOptions(deity.id);
        const c = oracle(11, [], { divineAccessDeityId: deity.id, divineAccessSpells: opts.map(o => o.spellId) });
        const ids = getDivineAccessSpellIds(c);
        expect(ids.length).toBeLessThanOrEqual(3);
        for (const id of ids) expect(opts.find(o => o.spellId === id)!.rank).toBeLessThanOrEqual(6);
        const sc = processClassSpellExtras(c).spellcasting!;
        for (const id of ids) expect(sc.knownSpells).toContain(id);
        expect(getDivineAccessSpellIds(oracle(10, [], c.oracleChoices))).toEqual([]);
    });
    it('Divine Access: il nome della divinità è italiano quando esiste una traduzione, originale altrimenti', () => {
        const all = getAllMysteryIds().flatMap(id => getDivineAccessDeities({ ...oracle(11, []), classSpecializationId: id } as Character));
        const asmodeus = all.find(d => d.name === 'Asmodeus');
        expect(asmodeus, 'Asmodeus compare in almeno un elenco Accesso Divino').toBeDefined();
        expect(getDivineAccessDeityLabel(asmodeus!, 'it')).toBe('Asmodeo');
        expect(getDivineAccessDeityLabel(asmodeus!, 'en')).toBe('Asmodeus');
        // un nome proprio senza traduzione resta in inglese anche in italiano
        const untranslated = all.find(d => !d.nameIt)!;
        expect(getDivineAccessDeityLabel(untranslated, 'it')).toBe(untranslated.name);
    });
    it('Diverse / Paradoxical Mystery: rivelazione di un altro mistero nel pool focus solo con il talento', () => {
        const opts = getOtherMysteryRevelationOptions(oracle(16, []));
        expect(opts.length).toBeGreaterThan(0);
        const spell = opts[0].spellId;
        expect(getOracleChosenRevelationSpellIds(oracle(16, [], { diverseMysterySpell: spell }))).toEqual([]);
        const c = oracle(16, ['diverse-mystery'], { diverseMysterySpell: spell });
        expect(getOracleChosenRevelationSpellIds(c)).toEqual([spell]);
        expect(processClassSpellExtras(c).spellcasting!.focusSpells).toContain(spell);
        expect(getOracleChosenRevelationSpellIds(oracle(19, ['paradoxical-mystery'], { paradoxicalSpell: spell }))).toEqual([]);
        expect(getOracleChosenRevelationSpellIds(oracle(20, ['paradoxical-mystery'], { paradoxicalSpell: spell }))).toEqual([spell]);
    });
});

describe('Diverse Mystery: effetti situazionali', () => {
    it('senza scelta nessun effetto; con scelta solo quelli dell\'incantesimo scelto, senza duplicati', async () => {
        const { createEmptyCharacter } = await import('../types');
        const { ancestries } = await import('../data');
        const { recalculateCharacter } = await import('./characterRecalculator');
        const { collectSituationalEffects } = await import('./situationalEffects');
        const build = (choices: Character['oracleChoices']) => recalculateCharacter({
            ...createEmptyCharacter(), classId, level: 20, classSpecializationId: 'mystery_flames', ancestryId: ancestries[0].id,
            oracleChoices: choices, feats: [{ featId: 'diverse-mystery', level: 16, source: 'class' }],
        } as never);
        const diverse = (c: Character) => collectSituationalEffects(c).groups.flatMap(g => g.effects).filter(e => e.source.slug === 'diverse-mystery');
        expect(diverse(build({}))).toEqual([]);
        const chosen = diverse(build({ diverseMysterySpell: 'weapon-trance' }));
        expect(chosen.length).toBeGreaterThan(0);
        expect(new Set(chosen.map(e => e.id)).size).toBe(1);
        expect(chosen.every(e => e.rollAtoms.includes('diverse-mystery:weapon-trance'))).toBe(true);
    });
});
