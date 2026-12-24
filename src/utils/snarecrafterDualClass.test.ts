/**
 * Snarecrafter Dedication, «Rangers can use Survival instead of Crafting for all prerequisites and functions of feats from this
 * archetype»: vale anche col Ranger come seconda classe (Classe Doppia), non con la variante spenta.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getPreparedSnareEntries } from './craftingSlots';
import { hasCraftingTab } from './sheetTabs';

const dedication = () => {
    const feat = getFeats().find(f => f.id === 'snarecrafter-dedication')!;
    return { featId: feat.rawId || feat.id, level: 8, source: 'class' as const, slotType: 'class' as const };
};

// Survival master, Crafting trained: the Ranger counts Survival (6 snares), everyone else Crafting (4)
const withSkills = (c: Character): Character => ({
    ...c,
    skills: [
        ...c.skills.filter(s => !['survival', 'crafting'].includes(s.name.toLowerCase())),
        { name: 'Survival', ability: 'wis', proficiency: 'master' },
        { name: 'Crafting', ability: 'int', proficiency: 'trained' },
    ],
});

function build(first: string, second: string | undefined, on = true): Character {
    const c = createEmptyCharacter();
    return withSkills(recalculateCharacter({
        ...c, id: `${first}-${second ?? 'solo'}`, level: 8,
        classId: getClassIdByName(first)!,
        secondaryClassId: second ? getClassIdByName(second)! : undefined,
        variantRules: { ...c.variantRules, dualClass: !!second && on },
        feats: [dedication()],
    }));
}

const slots = (c: Character) => getPreparedSnareEntries(c).find(e => e.entry === 'snarecrafter')?.slots;

describe('Snarecrafter col Ranger come seconda classe', () => {
    it('le trappole preparate usano Sopravvivenza come per il Ranger da solo; variante spenta, Artigianato', () => {
        expect(slots(build('Ranger', undefined))).toBe(6);
        expect(slots(build('Fighter', undefined))).toBe(4);
        expect(slots(build('Fighter', 'Ranger'))).toBe(6);
        expect(slots(build('Fighter', 'Ranger', false))).toBe(4);
    });

    it('la linguetta Artigianato con la sola Sopravvivenza: col Ranger seconda classe sì, con la variante spenta no', () => {
        const noCrafting = (c: Character): Character => ({ ...c, skills: c.skills.map(s => s.name === 'Crafting' ? { ...s, proficiency: 'untrained' } : s) });
        expect(hasCraftingTab(noCrafting(build('Fighter', 'Ranger')))).toBe(true);
        expect(hasCraftingTab(noCrafting(build('Fighter', 'Ranger', false)))).toBe(false);
    });
});
