import { describe, it, expect } from 'vitest';
import { DOMAINS, ensureWarpriestFeats } from './clericDomainSystem';
import { getSpells } from '../data';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getCharacterActions } from './characterActions';
import { getEffectiveFeats, getFeatsInPlay } from './featSlotUsage';
import { getPrintActions } from './printActions';
import { getFeatsByLevel } from './printLevels';
import { prepareCharacterUpdate } from './characterUpdate';
import { prepareStoredCharacter } from './prepareStoredCharacter';

describe('cleric domain table', () => {
    const spells = getSpells();
    const byId = new Map(spells.map(s => [s.id, s]));

    it('every domain initial/advanced spell id resolves to an existing focus spell', () => {
        for (const [id, d] of Object.entries(DOMAINS)) {
            const initial = byId.get(d.initialSpellId);
            const advanced = byId.get(d.advancedSpellId ?? '');
            expect(initial, `${id} initial`).toBeDefined();
            expect(advanced, `${id} advanced`).toBeDefined();
            expect(initial!.traits).toContain('focus');
            expect(advanced!.traits).toContain('focus');
        }
    });

    it('air, fire, healing resolve to the Player Core spells', () => {
        const name = (id?: string) => byId.get(id ?? '')?.name;
        expect(name(DOMAINS.air.initialSpellId)).toBe('Pushing Gust');
        expect(name(DOMAINS.air.advancedSpellId)).toBe('Disperse into Air');
        expect(name(DOMAINS.fire.initialSpellId)).toBe('Fire Ray');
        expect(name(DOMAINS.fire.advancedSpellId)).toBe('Flame Barrier');
        expect(name(DOMAINS.healing.initialSpellId)).toBe("Healer's Blessing");
        expect(name(DOMAINS.healing.advancedSpellId)).toBe('Rebuke Death');
    });

    it('has Italian names for all domains', () => {
        for (const d of Object.values(DOMAINS)) expect(d.nameIt).not.toMatch(/^\?\?/);
    });
});

// Moderate Creed (9th level): "You gain Reactive Strike as a cleric feat." The grant arrives at level 9, not before (builder invariant);
// Initial Creed (1st level) grants Deadly Simplicity at level 1.
describe('Battle Creed: Reactive Strike concesso al livello 9', () => {
    const battleCreed = (level: number): Character => ({
        ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level, classSpecializationId: 'doctrine_battle_creed', deityId: 'deity-pharasma',
    } as Character);
    const reactive = (c: Character) => c.feats.filter(f => f.grantedBy === 'doctrine:battle-creed:reactive-strike');

    it('a livello 8 non c\'e\'; a livello 9 c\'e\' con livello 9', () => {
        expect(reactive(ensureWarpriestFeats(battleCreed(8), true))).toHaveLength(0);
        expect(reactive(ensureWarpriestFeats(battleCreed(9), true)).map(f => [f.featId, f.level])).toEqual([['reactive-strike', 9]]);
    });

    it('9 → 8 → 9 conserva Colpo Reattivo al suo posto ma spegne azioni, reazioni, stampa e conteggi', () => {
        const at9 = prepareCharacterUpdate(battleCreed(9));
        expect(ensureWarpriestFeats(at9, true)).toBe(at9);
        const start = prepareCharacterUpdate({ ...at9, feats: [...at9.feats, { featId: 'fleet', level: 7, source: 'general', slotType: 'general' }] });
        const check = (c: Character, count: number) => {
            expect.soft(reactive(c)).toHaveLength(1);
            expect.soft(c.feats).toEqual(start.feats);
            for (const list of [getFeatsInPlay(c), getEffectiveFeats(c)])
                expect(list.filter(f => f.featId === 'reactive-strike')).toHaveLength(count);
            for (const list of [getCharacterActions(c, 'en'), getPrintActions(c, 'en')]) {
                const strikes = list.filter(a => a.name === 'Reactive Strike');
                expect(strikes).toHaveLength(count);
                expect(strikes.filter(a => a.cost === 'reaction')).toHaveLength(count);
            }
            const rows = getFeatsByLevel(c, 'en');
            expect.soft(rows.flatMap(r => r.freeFeats).filter(n => n === 'Reactive Strike')).toHaveLength(count);
        };
        check(start, 1);
        const down = prepareCharacterUpdate({ ...start, level: 8 });
        check(down, 0);
        const open = prepareStoredCharacter(JSON.parse(JSON.stringify(down)));
        check(open, 0);
        check(prepareCharacterUpdate({ ...open, level: 9 }), 1);
        expect(reactive(prepareCharacterUpdate({ ...open, classSpecializationId: 'doctrine_warpriest' }))).toHaveLength(0);
    });

    it('la stampa dei livelli non anticipa la concessione dormiente', () => {
        const c = { ...ensureWarpriestFeats(battleCreed(9), true), level: 8 };
        expect(getFeatsByLevel(c, 'en').flatMap(r => r.freeFeats)).not.toContain('Reactive Strike');
    });

    it('Deadly Simplicity dell\'Initial Creed resta a livello 1 anche a livello 1', () => {
        const out = ensureWarpriestFeats(battleCreed(1), true);
        expect(out.feats.filter(f => f.grantedBy === 'doctrine:battle-creed:deadly-simplicity').map(f => [f.featId, f.level])).toEqual([['deadly-simplicity', 1]]);
        expect(reactive(out)).toHaveLength(0);
    });
});
