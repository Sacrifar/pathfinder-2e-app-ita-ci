import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, getFeats } from '../data';
import { getInnateSpellSource, innateSpellGrantToCharacterSpell, type InnateSpellGrant } from '../data/innateSpellSources';
import { recalculateCharacter } from './characterRecalculator';
import { computeGeneralFeatStats } from './generalFeatEffects';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { selectorMatches } from './situationalEffects';
import { parseFeatChoices } from './featChoiceParsing';
import { getAncestries, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getPerceptionMod } from './sheetStats';
import type { ConditionPenalties } from './conditionModifiers';

const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const mk = (cls: string, extra: Partial<Character>) =>
    ({ ...createEmptyCharacter(), classId: classes.find(c => c.name === cls)!.id, ...extra } as Character);

describe('fixes from the branch review', () => {
    it('level formulas in FlatModifiers are evaluated (Scales of Steel +1, +2 from level 5)', () => {
        const ac = (level: number) => (recalculateCharacter(mk('Fighter', { level, feats: [feat('Scales of Steel')] })).buffs || [])
            .filter(b => b.selector === 'ac' && b.source === 'feat:Scales of Steel').map(b => b.bonus);
        expect(ac(1)).toEqual([1]);
        expect(ac(10)).toEqual([2]);
    });

    it("Thaumaturge's Investiture reads the Charisma modifier", () => {
        const stats = (cha: number) => computeGeneralFeatStats(mk('Thaumaturge', {
            level: 10, feats: [feat("Thaumaturge's Investiture", 10)],
            abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha } as Character['abilityScores'],
        })).investitureMax;
        expect(stats(16)).toBe(12);
        expect(stats(18)).toBe(14);
    });

    it('Animal Summoner heightens Summon Animal to half the level rounded up', () => {
        const grant = (getInnateSpellSource('0hmGJt1GiGYYxFFA')!.spells as InnateSpellGrant[])[0];
        const rank = (level: number) => innateSpellGrantToCharacterSpell(grant, 'Animal Summoner', 'feat', level).heightenedRank;
        expect([9, 10, 11, 14, 17, 20].map(rank)).toEqual([5, 5, 6, 7, 9, 10]);
    });

    it('Summoner Dedication casts only from Basic Summoner Spellcasting; Eldritch Archer gets one cantrip', () => {
        const summ = (feats: CharacterFeat[]) => getDedicationSpellcastingList(mk('Fighter', { level: 4, feats }));
        expect(summ([feat('Summoner Dedication', 2)])).toEqual([]);
        expect(summ([feat('Summoner Dedication', 2), feat('Basic Summoner Spellcasting', 4)]).map(e => e.archetype)).toEqual(['Summoner']);
        const ea = getDedicationSpellcastingList(mk('Fighter', { level: 6, feats: [feat('Eldritch Archer Dedication', 6)] }));
        expect(ea[0]?.cantrips).toBe(1);
    });

    it("a second caster dedication's spells survive leveling below it and back up", () => {
        const feats = [feat('Wizard Dedication', 2), feat('Cleric Dedication', 8)];
        let ch = recalculateCharacter(mk('Fighter', { level: 8, feats }));
        const entries = ch.spellcasting!.archetypeEntries!;
        expect(entries.map(e => e.archetype)).toEqual(['Cleric']);
        ch = { ...ch, spellcasting: { ...ch.spellcasting!, archetypeEntries: [{ ...entries[0], knownSpells: ['heal'] }] } };
        ch = recalculateCharacter({ ...ch, level: 7 });
        expect(ch.spellcasting!.archetypeEntries).toBeUndefined();
        ch = recalculateCharacter({ ...ch, level: 8 });
        expect(ch.spellcasting!.archetypeEntries![0].knownSpells).toEqual(['heal']);
        expect(ch.spellcasting!.dormantArchetypeEntries).toBeUndefined();
    });

    it('melee-only damage modifiers do not reach ranged damage rolls; generic ones do', () => {
        expect(selectorMatches('melee-damage', 'damage')).toBe(true);
        expect(selectorMatches('melee-damage', 'ranged-damage')).toBe(false);
        expect(selectorMatches('damage', 'ranged-damage')).toBe(true);
    });
    it('Cathartic Mage Dedication lets the player pick the tradition (default arcane)', () => {
        const ded = getFeats().find(x => x.name === 'Cathartic Mage Dedication')!;
        const choice = parseFeatChoices(ded).find(c => c.flag === 'tradition');
        expect(choice?.options?.map(o => o.value)).toEqual(['arcane', 'divine', 'occult', 'primal']);
        const tradition = (pick?: string) => {
            const f = { ...feat('Cathartic Mage Dedication', 2), choices: pick ? [pick] : undefined };
            return getDedicationSpellcastingList(mk('Fighter', { level: 2, feats: [f] }))[0]?.tradition;
        };
        expect(tradition()).toBe('arcane');
        expect(tradition('occult')).toBe('occult');
        expect(tradition('primal')).toBe('primal');
    });

    it('Desert Rat: +5 land Speed "if you have both hands free" (from the weapons and shield held; the "object in hand" toggle takes one away)', () => {
        const h = getHeritages().find(x => x.name === 'Desert Rat')!;
        const ancestry = getAncestries().find(a => a.name === 'Ratfolk')!;
        const base = { ...createEmptyCharacter(), level: 1, ancestryId: ancestry.id, heritageId: h.id } as Character;
        // nothing in the hands: both free
        expect(recalculateCharacter(base).speed.land).toBe(30);
        // a one-handed weapon wielded: one hand free, no bonus
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const armed = { ...base, equipment: [{ id: sword.id, instanceId: 'ls', name: sword.name, bulk: 1, wielded: { hands: 1 } }] } as Character;
        expect(recalculateCharacter(armed).speed.land).toBe(25);
        // the player holds an object the sheet cannot see: the "object in hand" toggle takes one hand away
        expect(recalculateCharacter({ ...base, activeToggles: ['held-object'] }).speed.land).toBe(25);
        // toggles of the old kind (hands-free:K) saved before are ignored: the number comes from the weapons held
        expect(recalculateCharacter({ ...armed, activeToggles: ['hands-free:2'] }).speed.land).toBe(25);
        expect(recalculateCharacter({ ...base, activeToggles: ['hands-free:1'] }).speed.land).toBe(30);
    });
});

describe('perception buffs', () => {
    const buff = (type: 'item' | 'status', bonus: number) => ({ id: `p-${type}-${bonus}`, name: 'x', source: 'test', type, selector: 'perception', bonus } as unknown as NonNullable<Character['buffs']>[number]);
    const per = (buffs: NonNullable<Character['buffs']>) =>
        getPerceptionMod({ ...createEmptyCharacter(), buffs } as Character, { } as ConditionPenalties);

    it('item and status perception buffs add to the sheet value', () => {
        const base = per([]);
        expect(per([buff('item', 2), buff('status', 1)])).toBe(base + 3);
    });

    it('two item perception buffs do not stack', () => {
        expect(per([buff('item', 1), buff('item', 2)])).toBe(per([]) + 2);
    });
});
