import { describe, it, expect } from 'vitest';
import { calculateSneakAttack, getSneakAttackBonus, getSneakAttackStrikeModifiers } from './rogueSneakAttack';
import { hasSneakAttack, getSneakAttackDice } from './rogueRacket';
import type { Character } from '../types/character';

const make = (level: number, feats: string[], classId = 'other'): Character =>
    ({ level, classId, feats: feats.map(featId => ({ featId })) } as unknown as Character);

describe('archetype Sneak Attacker', () => {
    it('gives 1d4 then 1d6 at level 6, one die only', () => {
        const c5 = make(5, ['sneak-attacker']);
        expect(hasSneakAttack(c5)).toBe(true);
        expect(calculateSneakAttack(c5, true, ['agile'], '1d6', true, false).damageString).toBe('1d4');
        const c12 = make(12, ['bCAvo59b5RyW12iI']);
        expect(getSneakAttackDice(c12)).toBe(1);
        expect(getSneakAttackBonus(c12, true).damage).toBe('1d6');
    });
    it('needs the feat, its level, and finesse/agile/ranged', () => {
        expect(hasSneakAttack(make(8, []))).toBe(false);
        expect(hasSneakAttack(make(3, ['sneak-attacker']))).toBe(false);
        expect(calculateSneakAttack(make(6, ['sneak-attacker']), true, [], '1d8', true, false).enabled).toBe(false);
        expect(calculateSneakAttack(make(6, ['sneak-attacker']), true, [], '1d8', false, true).enabled).toBe(true);
    });
});

describe('Sneak Attack optional damage modifier', () => {
    const rogue = (level: number) => ({ level, classId: 'LO9STvskJemPkiAI', classSpecializationId: 'racket_scoundrel', feats: [] } as unknown as Character);
    it('offers Nd6 precision for agile/finesse melee and ranged weapons only', () => {
        const mods = getSneakAttackStrikeModifiers(rogue(11), { traits: ['agile', 'finesse'], range: null });
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ dice: '3d6', bonusType: 'precision', selectors: ['damage'] });
        expect(getSneakAttackStrikeModifiers(rogue(20), { traits: [], range: 80 })[0].dice).toBe('4d6');
        expect(getSneakAttackStrikeModifiers(rogue(5), { traits: ['two-hand-d10'], range: null })).toEqual([]);
        expect(getSneakAttackStrikeModifiers(make(8, []), { traits: ['agile'], range: null })).toEqual([]);
    });
});

describe('Ruffian sneak attack die limit and thrown weapons', () => {
    const ruffian = { level: 5, classId: 'LO9STvskJemPkiAI', classSpecializationId: 'racket_ruffian', feats: [] } as unknown as Character;
    const scoundrel = { level: 5, classId: 'LO9STvskJemPkiAI', classSpecializationId: 'racket_scoundrel', feats: [] } as unknown as Character;
    it('Ruffian: simple up to d8, martial/advanced up to d6', () => {
        expect(getSneakAttackStrikeModifiers(ruffian, { traits: [], range: null, damage: '1d8', category: 'simple' })).toHaveLength(1);
        expect(getSneakAttackStrikeModifiers(ruffian, { traits: [], range: null, damage: '1d10', category: 'simple' })).toEqual([]);
        expect(getSneakAttackStrikeModifiers(ruffian, { traits: [], range: null, damage: '1d6', category: 'martial' })).toHaveLength(1);
        expect(getSneakAttackStrikeModifiers(ruffian, { traits: [], range: null, damage: '1d8', category: 'martial' })).toEqual([]);
        expect(getSneakAttackStrikeModifiers(scoundrel, { traits: [], range: null, damage: '1d6', category: 'martial' })).toEqual([]);
    });
    it('thrown melee weapon needs agile or finesse even when thrown', () => {
        expect(getSneakAttackStrikeModifiers(scoundrel, { traits: ['thrown-20'], range: 20, damage: '1d6', category: 'simple' })).toEqual([]);
        expect(getSneakAttackStrikeModifiers(scoundrel, { traits: ['agile', 'thrown-10'], range: 10, damage: '1d4', category: 'simple' })).toHaveLength(1);
    });
});

describe('Ruffian medium armor proficiency', () => {
    it('trained at 1, expert at 13, master at 19; other rackets none', async () => {
        const { getArmorProficiencyAtLevel } = await import('../data/classProgressions');
        const id = 'LO9STvskJemPkiAI';
        expect([1, 13, 19].map(l => getArmorProficiencyAtLevel(id, 'medium', l, 'racket_ruffian'))).toEqual([1, 2, 3]);
        expect(getArmorProficiencyAtLevel(id, 'medium', 19, 'racket_thief')).toBe(0);
    });
});

describe('Mastermind extra skill', () => {
    it('adds the chosen skill to the racket skills', async () => {
        const { getSpecializationTrainedSkills } = await import('./specializationSkills');
        const c = { classId: 'LO9STvskJemPkiAI', classSpecializationId: 'racket_mastermind', mastermindSkill: 'nature', feats: [] } as unknown as Character;
        expect(getSpecializationTrainedSkills(c)).toEqual(['society', 'nature']);
        expect(getSpecializationTrainedSkills({ ...c, mastermindSkill: undefined })).toEqual(['society']);
    });
});

describe('Rogue critical specialization tick', () => {
    const mk = (level: number, racket: string) => ({ level, classId: 'LO9STvskJemPkiAI', classSpecializationId: racket, feats: [] } as unknown as Character);
    it('Weapon Tricks: level 5+ agile/finesse; Ruffian: weapons it can sneak attack with', async () => {
        const { getRogueCriticalSpecializationModifiers: f } = await import('./rogueSneakAttack');
        expect(f(mk(5, 'racket_thief'), { traits: ['agile'], range: null })).toHaveLength(1);
        expect(f(mk(4, 'racket_thief'), { traits: ['agile'], range: null })).toEqual([]);
        expect(f(mk(5, 'racket_thief'), { traits: [], range: null, damage: '1d8', category: 'martial' })).toEqual([]);
        expect(f(mk(1, 'racket_ruffian'), { traits: [], range: null, damage: '1d6', category: 'martial' })[0]).toMatchObject({ critical: true, bonus: 0 });
        expect(f(mk(1, 'racket_ruffian'), { traits: [], range: null, damage: '1d10', category: 'martial' })).toEqual([]);
    });
});

describe('Debilitating Strike', () => {
    const mk = (level: number, featIds: string[], deb: string[]) => ({
        level, classId: 'LO9STvskJemPkiAI', classSpecializationId: 'racket_thief', rogueDebilitations: deb,
        feats: featIds.map(featId => ({ featId })),
    } as unknown as Character);
    it('limita per livello e per talento; Precise aggiunge 2d6 precisione, le altre sono a valore zero', async () => {
        const m = await import('./rogueDebilitations');
        expect(m.getDebilitatingStrikeModifiers(mk(8, [], ['enfeebled']))).toEqual([]);
        expect(m.getActiveDebilitations(mk(10, [], ['enfeebled', 'speed-penalty'])).map(d => d.id)).toEqual(['enfeebled']);
        expect(m.getActiveDebilitations(mk(15, [], ['enfeebled', 'speed-penalty'])).map(d => d.id)).toEqual(['enfeebled', 'speed-penalty']);
        expect(m.getActiveDebilitations(mk(10, [], ['stupefied']))).toEqual([]);
        const precise = m.getDebilitatingStrikeModifiers(mk(10, ['wvJBIzgS298ZRp6w'], ['precision-damage']));
        expect(precise[0]).toMatchObject({ dice: '2d6', bonusType: 'precision', bonus: 0 });
        const crit = m.getDebilitatingStrikeModifiers(mk(12, ['critical-debilitation'], ['critical']));
        expect(crit[0]).toMatchObject({ critical: true, bonus: 0 });
        expect(m.getMasterStrikeDC(mk(18, [], []))).toBeUndefined();
    });
    it('sf2: Bloody Debilitation (3d6 persistent bleed) is a reminder outside the Strike total, not dice added to the roll', async () => {
        // Player Core: Debilitating Strike is a free action after a Strike that hit and dealt damage; "Debilitation: the target takes 3d6 persistent
        // bleed damage" is a separate fixed effect, taken at the end of the target's turns: not part of the Strike's damage (a critical hit does not double it)
        const m = await import('./rogueDebilitations');
        const bloody = m.getDebilitatingStrikeModifiers(mk(12, ['QicYF43HqgpOBLzo'], ['bloody']));
        expect(bloody).toHaveLength(1);
        expect(bloody[0].dice).toBeUndefined();
        expect(bloody[0].undoubled).toBeUndefined();
        expect(bloody[0].bonus).toBe(0);
        expect(bloody[0].degreeNote).toMatch(/3d6 persistent bleed/);
        expect(bloody[0].degreeNote).toMatch(/not doubled on a critical hit/);
        expect(bloody[0].degreeNoteIt).toMatch(/3d6 danni persistenti da sanguinamento/);
        // below level 12 or without the feat: no tick
        expect(m.getDebilitatingStrikeModifiers(mk(11, ['QicYF43HqgpOBLzo'], ['bloody']))).toEqual([]);
        expect(m.getDebilitatingStrikeModifiers(mk(12, [], ['bloody']))).toEqual([]);
        // Precise (2d6 precision) still adds its dice to the damage: it is part of the Strike
        expect(m.getDebilitatingStrikeModifiers(mk(10, ['wvJBIzgS298ZRp6w'], ['precision-damage']))[0].dice).toBe('2d6');
    });
});

describe('Eldritch Trickster', () => {
    const mk = (racket: string, arch?: string, feats: unknown[] = []) => ({
        level: 5, classId: 'LO9STvskJemPkiAI', classSpecializationId: racket, eldritchTricksterArchetype: arch, feats,
    } as unknown as Character);
    it('concede la dedizione scelta solo col racket giusto e la toglie quando cambia', async () => {
        const { ensureEldritchTricksterDedication: ens } = await import('./rogueEldritchTrickster');
        const c = ens(mk('racket_eldritch_trickster', 'wizard'));
        expect(c.feats).toEqual([{ featId: 'wizard-dedication', level: 1, source: 'bonus', slotType: 'archetype', grantedBy: 'eldritch-trickster' }]);
        expect(ens(c)).toBe(c);
        expect(ens({ ...c, eldritchTricksterArchetype: 'bard' }).feats.map(f => f.featId)).toEqual(['bard-dedication']);
        expect(ens({ ...c, classSpecializationId: 'racket_thief' }).feats).toEqual([]);
        expect(ens(mk('racket_eldritch_trickster', 'nope')).feats).toEqual([]);
        // già posseduta da un altro slot a livello 1 (attiva al livello della concessione): nessun duplicato
        const own1 = [{ featId: 'wizard-dedication', level: 1, source: 'archetype' }];
        expect(ens(mk('racket_eldritch_trickster', 'wizard', own1)).feats).toHaveLength(1);
        // Decisione coordinatore (L-r): una copia a livello PIU' ALTO (2) non copre i livelli sotto, dove la Dedizione del racket
        // vale gia' dal livello 1: la concessione resta (la copia resta in elenco, builder-mode). Il tracking delle dedizioni la conta una volta.
        const own2 = [{ featId: 'wizard-dedication', level: 2, source: 'archetype' }];
        const both = ens(mk('racket_eldritch_trickster', 'wizard', own2));
        expect(both.feats.map(f => [f.featId, f.level, f.grantedBy ?? null])).toEqual([['wizard-dedication', 2, null], ['wizard-dedication', 1, 'eldritch-trickster']]);
        // copia salvata col Foundry _id (livello 1): riconosciuta, nessun duplicato
        const raw = (await import('../data/pf2e-loader')).getFeatById('wizard-dedication')?.rawId;
        expect(raw).toBeTruthy();
        expect(ens(mk('racket_eldritch_trickster', 'wizard', [{ featId: raw, level: 1, source: 'archetype' }])).feats).toHaveLength(1);
    });
});

describe('Magical Trickster', () => {
    it('tick di sneak attack sul danno degli incantesimi solo col talento', async () => {
        const { getMagicalTricksterSpellModifiers: f } = await import('./rogueSneakAttack');
        const mk = (feats: string[]) => ({ level: 5, classId: 'LO9STvskJemPkiAI', classSpecializationId: 'racket_thief', feats: feats.map(featId => ({ featId })) } as unknown as Character);
        expect(f(mk([]))).toEqual([]);
        expect(f(mk(['magical-trickster']))[0]).toMatchObject({ dice: '2d6', selectors: ['spell-damage'], bonusType: 'precision' });
        expect(f(mk(['mxO7u59ms58q7zyj']))).toHaveLength(1);
    });
});

describe('Magical Trickster livello 2 per l\'Eldritch Trickster', () => {
    it('abbassa il livello del talento solo con quel racket', async () => {
        const { getEffectiveFeatLevel: f } = await import('./rogueEldritchTrickster');
        const feat = { id: 'magical-trickster', rawId: 'mxO7u59ms58q7zyj', level: 4 };
        const mk = (racket: string) => ({ classSpecializationId: racket } as unknown as Character);
        expect(f(mk('racket_eldritch_trickster'), feat)).toBe(2);
        expect(f(mk('racket_thief'), feat)).toBe(4);
        expect(f(mk('racket_eldritch_trickster'), { id: 'other', level: 4 })).toBe(4);
    });
});
