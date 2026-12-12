import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getGear } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { flatModifierBonusType, groupsForPanel, isPreciseStrikeEffect, collectSituationalEffects, getOptionalRollModifiers, listOptionalRollModifiers, d20WhenOf, simplifyWhen } from './situationalEffects';
import { getBuffBonus } from './conditionModifiers';
import { classifyAtom, getEffectiveToggles, setSituationToggle } from './situationalToggles';
import { hasActiveRageState } from './barbarianRage';
import { getCharacterSize } from './recalcMovementSenses';

const barbarian = classes.find(c => c.name === 'Barbarian')!;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const g = getGear().find(x => x.name === name)!;
    return { id: g.id, name: g.name, bulk: 0, worn: true, ...extra };
};
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: barbarian.id, level: 4, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra } as Character);

describe('conditional buffs', () => {
    const willBuff = { id: 'b1', name: 'Bravura', bonus: 2, type: 'status' as const, selector: 'will' as const, condition: 'against fear effects', source: 'Bard' };

    it('is offered as an optional roll modifier for the matching selector', () => {
        const mods = listOptionalRollModifiers(build({ buffs: [willBuff] }));
        const m = mods.find(x => x.id === 'buff:b1');
        expect(m).toBeDefined();
        expect(m).toMatchObject({ bonus: 2, bonusType: 'status', selectors: ['will'], conditions: ['against fear effects'], source: 'Bard' });
        expect(getOptionalRollModifiers(build({ buffs: [willBuff] }), 'will').map(x => x.id)).toContain('buff:b1');
        expect(getOptionalRollModifiers(build({ buffs: [willBuff] }), 'fortitude').map(x => x.id)).not.toContain('buff:b1');
    });

    it('never enters the always-on buff totals', () => {
        expect(getBuffBonus([willBuff], 'will')).toBe(0);
    });

    it('a buff without condition stays always-on and is not offered per roll', () => {
        const plain = { ...willBuff, id: 'b2', condition: undefined };
        expect(getBuffBonus([plain], 'will')).toBe(2);
        expect(listOptionalRollModifiers(build({ buffs: [plain] })).some(x => x.id === 'buff:b2')).toBe(false);
    });
});

describe('situational toggles', () => {
    it('classifies roll options', () => {
        expect(classifyAtom('self:effect:rage')).toBe('toggle');
        expect(classifyAtom('self:condition:drained')).toBe('condition');
        expect(classifyAtom('armor:category:heavy')).toBe('gear');
        expect(classifyAtom('action:climb')).toBe('roll');
        expect(classifyAtom('visual')).toBe('roll');
    });

    it('Raging Athlete: climb and swim only with rage on, kept through the Rage button', () => {
        const off = build({ feats: [feat('Raging Athlete', 4)] });
        expect(off.speed.climb).toBeUndefined();
        const raging = build(setSituationToggle(off, 'self:effect:rage', true));
        expect(hasActiveRageState(raging)).toBe(true);
        expect(raging.speed.climb).toBe(raging.speed.land);
        expect(raging.speed.swim).toBe(raging.speed.land);
        const stopped = build(setSituationToggle(raging, 'self:effect:rage', false));
        expect(stopped.speed.climb).toBeUndefined();
    });

    it('Acute Vision: darkvision while raging, panel group follows the rage state', () => {
        const ch = build({ feats: [feat('Acute Vision')] });
        expect(ch.senses).not.toContain('darkvision');
        const group = collectSituationalEffects(ch).groups.find(g => g.toggle === 'self:effect:rage');
        expect(group?.on).toBe(false);
        expect(group?.effects.map(e => e.type)).toContain('darkvision');
        const raging = build(setSituationToggle(ch, 'self:effect:rage', true));
        expect(raging.senses).toContain('darkvision');
        expect(collectSituationalEffects(raging).groups.find(g => g.toggle === 'self:effect:rage')?.on).toBe(true);
    });

    it('Sanguine Tenacity: HP bonus follows the drained condition, toggled from the panel', () => {
        const feats = [{ ...feat('Sanguine Tenacity', 11), source: 'general' as const }];
        const base = build({ level: 11, feats });
        const group = collectSituationalEffects(base).groups.find(g => g.toggle === 'self:condition:drained');
        expect(group?.on).toBe(false);
        const drained = build(setSituationToggle(base, 'self:condition:drained', true));
        expect(drained.conditions.length).toBe(1);
        expect(collectSituationalEffects(drained).groups.find(g => g.toggle === 'self:condition:drained')?.on).toBe(true);
        const cleared = build(setSituationToggle(drained, 'self:condition:drained', false));
        expect(cleared.conditions.length).toBe(0);
    });

    it('Eyes of the Cat: Perception +2 only as an optional roll modifier', () => {
        const plain = build();
        const worn = build({ equipment: [item('Eyes of the Cat', { worn: true, invested: true })] });
        expect(worn.buffs.filter(b => b.selector === 'perception')).toEqual([]);
        expect(getOptionalRollModifiers(plain, 'perception')).toEqual([]);
        const opt = getOptionalRollModifiers(worn, 'perception');
        expect(opt.map(o => [o.bonus, o.bonusType, o.conditions])).toEqual([[2, 'item', ['visual']]]);
        expect(getOptionalRollModifiers(worn, 'skill-athletics')).toEqual([]);
    });

    it('toggles survive migration, level up/down and recalculation', () => {
        const ch = build({ feats: [feat('Raging Athlete', 4)], activeToggles: ['self:effect:untamed-form'] });
        const up = recalculateCharacter({ ...ch, level: 8 });
        const down = recalculateCharacter({ ...up, level: 2 });
        expect(down.activeToggles).toEqual(['self:effect:untamed-form']);
        const stored = migrateCharacter(JSON.parse(JSON.stringify(down)));
        expect(stored.activeToggles).toEqual(['self:effect:untamed-form']);
        expect(getEffectiveToggles(stored).has('self:effect:untamed-form')).toBe(true);
        expect(migrateCharacter({ activeToggles: ['a', 'a', 3, ''] } as unknown as object).activeToggles).toEqual(['a']);
    });
});

describe('bonus type of rule effects', () => {
    it('Precise Strike (damageCategory precision, no type) is shown as precision', () => {
        const c = recalculateCharacter(setSituationToggle(
            recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Swashbuckler')!.id, level: 1 } as Character),
            'self:effect:panache', false));
        const fx = collectSituationalEffects(c);
        const all = [...fx.groups.flatMap(g => g.effects), ...fx.rollModifiers, ...fx.unresolved];
        const precise = all.filter(e => e.source.name.includes('Precise Strike') && e.kind === 'modifier');
        expect(precise.length).toBeGreaterThan(0);
        expect(precise.every(e => e.bonusType === 'precision')).toBe(true);
        const finisher = all.filter(e => e.source.name.includes('Precise Strike') && e.kind === 'damage-dice');
        expect(finisher.every(e => e.bonusType === 'precision')).toBe(true);
    });
});

describe('flatModifierBonusType', () => {
    it('keeps an explicit type, falls back to the damage category, then untyped', () => {
        expect(flatModifierBonusType({ type: 'circumstance', damageCategory: 'precision' })).toBe('circumstance');
        expect(flatModifierBonusType({ damageCategory: 'precision' })).toBe('precision');
        expect(flatModifierBonusType({})).toBe('untyped');
    });
});

describe('situational panel groups', () => {
    it('hides Precise Strike rows but keeps the Panache toggle and the other rows', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Swashbuckler')!.id, level: 1 } as Character);
        const fx = collectSituationalEffects(c);
        const panache = fx.groups.find(g => g.toggle === 'self:effect:panache')!;
        expect(panache.effects.some(isPreciseStrikeEffect)).toBe(true);
        const shown = groupsForPanel(fx.groups);
        const shownPanache = shown.find(g => g.toggle === 'self:effect:panache')!;
        expect(shownPanache).toBeDefined();
        expect(shownPanache.effects.some(isPreciseStrikeEffect)).toBe(false);
        expect(shownPanache.effects.length).toBe(panache.effects.filter(e => !isPreciseStrikeEffect(e)).length);
        expect(shown.length).toBe(fx.groups.length);
        // the source data keeps them: the weapon sheet still reads them
        expect(fx.groups.flatMap(g => g.effects).some(isPreciseStrikeEffect)).toBe(true);
    });
});

describe('Werecreature: Dire Growth effects are listed once', () => {
    const werewolf = (extra: Partial<Character> = {}) => build({
        // slot 'archetype': i talenti sono attivi solo con Archetipo Gratuito acceso (sf2-attivi-effetti)
        variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
        level: 6, feats: [
            { ...feat('Werecreature Dedication', 2), slotType: 'archetype' },
            { ...feat('Dire Growth', 6), slotType: 'archetype' },
        ],
        werecreatureArchetype: { selectedType: 'werewolf', currentForm: 'humanoid', forcedTransformation: false, silverWeakness: 3,
            feats: { hasDedication: true, hasBeastkinResilience: false, hasRapidHybridization: false, hasWingsOfTheMoon: false, hasDireGrowth: true, hasFeralSenses: false, hasUndyingBeast: false } },
        ...extra,
    });

    it('Large size and +2 melee damage sit under Dire Growth only; the animal form keeps speed', () => {
        const { groups } = collectSituationalEffects(werewolf());
        const animal = groups.find(g => g.toggle === 'change-shape:animal');
        const dire = groups.find(g => g.toggle === 'dire-growth');
        expect(dire).toBeDefined();
        expect(dire!.effects.map(e => e.kind).sort()).toEqual(['modifier', 'size']);
        expect(animal?.effects.some(e => e.kind === 'size')).toBeFalsy();
        expect(animal?.effects.some(e => e.kind === 'modifier' && e.value === 2)).toBeFalsy();
        expect(animal?.effects.some(e => e.kind === 'speed')).toBe(true);
    });

    it('turning animal form and Dire Growth on still applies the effects (animal and hybrid stay exclusive)', () => {
        let ch = setSituationToggle(werewolf(), 'change-shape:animal', true);
        ch = setSituationToggle(ch, 'dire-growth', true);
        expect(getEffectiveToggles(ch).has('change-shape:animal')).toBe(true);
        expect(getEffectiveToggles(ch).has('dire-growth')).toBe(true);
        expect(getCharacterSize(ch)).toBe('large');
        expect(getCharacterSize(setSituationToggle(ch, 'dire-growth', false))).toBe('medium');
        const hybrid = setSituationToggle(ch, 'change-shape:hybrid', true);
        expect(getEffectiveToggles(hybrid).has('change-shape:animal')).toBe(false);
        expect(getEffectiveToggles(hybrid).has('change-shape:hybrid')).toBe(true);
    });
});

describe('Arcane Cascade custom resistance', () => {
    it('shows the spell damage label, never the raw word "custom"', () => {
        const magus = classes.find(c => c.name === 'Magus')!;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: magus.id, level: 4, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character);
        const fx = collectSituationalEffects(c);
        const all = [...fx.groups.flatMap(g => g.effects), ...fx.rollModifiers, ...fx.unresolved];
        const resistances = all.filter(e => e.source.slug === 'arcane-cascade' && e.type !== undefined && /spell/i.test(e.type));
        expect(resistances.length).toBeGreaterThan(0);
        expect(resistances[0].type).toBe('spell damage');
        expect(all.some(e => /custom/i.test(e.type ?? ''))).toBe(false);
    });
});

describe('d20WhenOf: le condizioni sul tiro di un predicato (L-K16-3b-4)', () => {
    it('legge natural, delta e outcome al livello alto; ignora gli atomi che non sono check:*', () => {
        expect(d20WhenOf(['item:proficiency:rank:4', 'check:roll:total:natural:19', 'check:outcome:success'])).toEqual({ natural: 19, outcome: 'success' });
        expect(d20WhenOf(['ageless-patience', 'check:total:natural:1', { gte: ['check:total:delta', -9] }])).toEqual({ natural: 1, deltaGte: -9 });
        expect(d20WhenOf([{ gt: ['check:total:delta', 4] }, { lt: ['check:total:delta', 10] }])).toEqual({ deltaGte: 5, deltaLte: 9 });
        expect(d20WhenOf({ lte: ['check:total:delta', -1] })).toEqual({ deltaLte: -1 });
        expect(d20WhenOf(['check:outcome:critical-failure'])).toEqual({ outcome: 'criticalFailure' });
    });
    it('undefined senza atomi check; null se l\'atomo non è letto al livello alto o non è noto', () => {
        expect(d20WhenOf(['self:condition:frightened'])).toBeUndefined();
        expect(d20WhenOf(undefined)).toBeUndefined();
        expect(d20WhenOf([{ or: ['check:total:natural:1', 'check:total:natural:20'] }])).toBeNull();
        expect(d20WhenOf([{ not: { gte: ['check:total', 'check:total:delta'] } }, 'check:total:natural:1'])).toBeNull();
        expect(d20WhenOf(['check:something:else'])).toBeNull();
        expect(d20WhenOf(['check:total:natural:1', 'check:roll:total:natural:2'])).toBeNull();
    });
    it('simplifyWhen toglie l\'esito ridondante con la sola regola «success»', () => {
        expect(simplifyWhen({ natural: 19, outcome: 'success' }, { success: 'to-critical-success' })).toEqual({ natural: 19 });
        expect(simplifyWhen({ outcome: 'success' }, { success: 'to-critical-success' })).toBeUndefined();
        expect(simplifyWhen({ outcome: 'success' }, { all: 'one-degree-better' })).toEqual({ outcome: 'success' });
    });
});

describe('B499: talenti non validi nel pannello situazionale', () => {
    it('Pistola del Clan offerta con stirpe Nano, ignorata con stirpe Umano (talento non valido)', () => {
        const f = getFeats().find(x => x.name === 'Clan Pistol')!;
        const stored = (anc: string): Character => ({
            ...createEmptyCharacter(), classId: barbarian.id, level: 4,
            ancestryId: ancestries.find(a => a.name === anc)!.id,
            feats: [{ featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry' }],
        } as Character);
        const offers = (c: Character) => JSON.stringify(collectSituationalEffects(c)).includes('Clan Pistol');
        expect(offers(recalculateCharacter(stored('Dwarf')))).toBe(true);
        expect(offers(recalculateCharacter(stored('Human')))).toBe(false);
        const rolls = (c: Character) => JSON.stringify(listOptionalRollModifiers(c)).includes('Clan Pistol');
        expect(rolls(recalculateCharacter(stored('Dwarf')))).toBe(true);
        expect(rolls(recalculateCharacter(stored('Human')))).toBe(false);
    });
});
