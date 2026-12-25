import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { getFeats } from '../data/pf2e-loader';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';

// SF2 H2 (grantedLore): "You gain the Additional Lore skill feat for Politics Lore" (Eagle Knight Dedication, 2nd-level class feat).
// The Additional Lore bonus feat takes the level of the feat that grants it (2), never a fixed 1: below that level the Lore is
// not trained; the entry stays stored (builder invariant) and the Lore returns when the level comes back.
beforeAll(async () => { await loadContentTranslations(); });

const take = (ch: Character, name: string, level: number): Character => {
    const f = getFeats().find(x => x.name === name)!;
    return recalculateCharacter(applyFeatSelection(ch, { feat: f, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(f) }, 0)!);
};
const fighter = (level: number): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level }) as Character;
const lore = (c: Character) => c.skills.find(s => s.name === 'Politics Lore')?.proficiency ?? 'untrained';

describe('Additional Lore concesso da Eagle Knight Dedication: livello del talento concesso', () => {
    it('il figlio ha il livello del talento che lo concede (2)', () => {
        const ch = take(fighter(10), 'Eagle Knight Dedication', 2);
        const child = ch.feats.find(f => f.featId === 'additional-lore' && f.source === 'bonus');
        expect(child?.level).toBe(2);
    });

    it('livello 1 (N-1): Politics Lore non allenata; livello 2 (N): allenata; la voce resta salvata sotto il livello', () => {
        const ch10 = take(fighter(10), 'Eagle Knight Dedication', 2);
        expect(lore(ch10)).not.toBe('untrained');
        const at1 = recalculateCharacter({ ...ch10, level: 1 });
        expect(lore(at1)).toBe('untrained');
        expect(at1.feats.some(f => f.featId === 'additional-lore' && f.source === 'bonus')).toBe(true);
        expect(lore(recalculateCharacter({ ...at1, level: 2 }))).not.toBe('untrained');
        expect(lore(recalculateCharacter({ ...at1, level: 10 }))).not.toBe('untrained');
    });
});
