import { describe, it, expect } from 'vitest';
import { getFeats } from './pf2e-loader';
import { getAllInnateSpellsForCharacter, getInnateSpellSource, hasInnateChoice } from './innateSpellSources';
import { checkPrerequisites } from '../utils/prereqValidator';
import { getItemGrantedSpellEntries } from '../utils/itemGrantedSpellList';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { createEmptyCharacter } from '../types';

const feat = (name: string) => getFeats().find(f => f.name === name)!;

describe('innate registry resolves slug and rawId (audit 13.13)', () => {
    const supplication = feat('Extraplanar Supplication');

    it.each(['rawId', 'slug'] as const)('Extraplanar Supplication stored by %s grants its innate spell', which => {
        const featId = which === 'rawId' ? supplication.rawId! : supplication.id;
        const spells = getAllInnateSpellsForCharacter({
            level: 5,
            // a real spell of the feat's list (Bless): a pick that is not a spell grants nothing
            feats: [{ featId, level: 1, choiceMap: { spell: 'XSujb7EsSwKl19Uu' }, choices: ['XSujb7EsSwKl19Uu'] }],
        });
        expect(spells.length).toBeGreaterThan(0);
        expect(hasInnateChoice(featId)).toBe(true);
        expect(getInnateSpellSource(featId)).toBeDefined();
    });
});

describe('lineage feat prerequisite (audit 13.14)', () => {
    it('Fiendish Magic / Celestial Magic are met with a lineage feat of the ancestry', () => {
        const hellspawn = feat('Hellspawn');
        const fiendish = feat('Fiendish Magic');
        const celestial = feat('Celestial Magic');
        const c = createEmptyCharacter();
        c.level = 9;
        expect(checkPrerequisites(fiendish, c).met).toBe(false);
        c.feats = [{ featId: hellspawn.rawId || hellspawn.id, level: 1, source: 'ancestry', slotType: 'ancestry' } as never];
        expect(checkPrerequisites(fiendish, c).met).toBe(true);
        expect(checkPrerequisites(celestial, c).met).toBe(true); // any lineage feat qualifies
    });
});

describe('item-granted spell list (audit 13.16)', () => {
    it('lists the spells of an invested Ring of Minor Arcana for a non-caster and drops them when uninvested', () => {
        const c = createEmptyCharacter();
        c.equipment = [{ id: '3RPYWoUv1VKGjJ7i', name: 'Ring of Minor Arcana', invested: true, quantity: 1 } as never];
        expect(getItemGrantedSpellEntries(c).map(e => e.itemId)).toEqual(['3RPYWoUv1VKGjJ7i', '3RPYWoUv1VKGjJ7i', '3RPYWoUv1VKGjJ7i']);
        const un = recalculateCharacter({ ...c, equipment: c.equipment.map(i => ({ ...i, invested: false })) });
        expect(getItemGrantedSpellEntries(un)).toEqual([]);
        expect(un.spellcasting?.knownSpells ?? []).toEqual([]);
    });
});
