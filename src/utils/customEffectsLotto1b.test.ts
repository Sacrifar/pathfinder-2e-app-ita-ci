import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomEffect, CustomFeat } from '../types/customPack';
import { getClassIdByName } from '../data/classSpecializations';
import { ancestries } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getAppliedDamageDice, listOptionalRollModifiers } from './situationalEffects';
import { getBuffBonus } from './conditionModifiers';
import { getActiveRules } from './activeRules';
import { AQUATIC_COMBAT_EFFECT_ID } from './rangeToggles';
import { checkPrerequisites } from './prereqValidator';
import { resetCustomPackCache, setCustomPack, emptyCustomPack } from './customPack';

function feat(effects: CustomEffect[], over: Partial<CustomFeat> = {}): CustomFeat {
    return { id: 'custom:test-feat', name: 'Test Feat', description: '', traits: ['general'], effects, actionType: 'passive', level: 1, timesTakable: 1, requirements: [], ...over };
}
function fighter(withFeat = true, level = 8): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.level = level;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    c.abilityBoosts = { ancestry: ['str', 'dex'], background: ['str', 'con'], class: 'str', free: ['dex', 'con', 'wis', 'cha'], levelUp: {} };
    c.feats = withFeat ? [{ featId: 'custom:test-feat', level: 1, source: 'general' }] : [];
    return c;
}
const pack = (effects: CustomEffect[]) => setCustomPack({ ...emptyCustomPack(), feats: [feat(effects)] });
const calc = (c: Character) => recalculateCharacter(c);

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom effects: Speed', () => {
    it('Speed bonus changes the final land Speed and removing the effect restores it in the SAME recalculation', () => {
        pack([{ kind: 'bonus', target: 'speed', bonusType: 'status', value: 10 }]);
        const base = calc(fighter(false)).speed.land;
        const withFeat = calc(fighter());
        expect(withFeat.speed.land).toBe(base + 10);
        expect(calc({ ...withFeat, feats: [] }).speed.land).toBe(base); // stale customPack buff must not linger
        expect(calc({ ...withFeat, level: 8 }).speed.land).toBe(base + 10);
    });
    it('an untyped Speed bonus stacks with a typed one', () => {
        pack([{ kind: 'bonus', target: 'speed', bonusType: 'status', value: 5 }, { kind: 'bonus', target: 'speed', bonusType: 'untyped', value: 5 }]);
        expect(calc(fighter()).speed.land).toBe(calc(fighter(false)).speed.land + 10);
    });
    it('a conditional Speed bonus does not change the Speed', () => {
        pack([{ kind: 'bonus', target: 'speed', bonusType: 'status', value: 10, condition: 'while raging' }]);
        expect(calc(fighter()).speed.land).toBe(calc(fighter(false)).speed.land);
    });
    it('grants a fly Speed equal to the land Speed, and a fixed swim Speed; removed with the feat', () => {
        pack([{ kind: 'speed', move: 'fly', value: 'land' }, { kind: 'speed', move: 'swim', value: 20 }]);
        const c = calc(fighter());
        expect(c.speed.fly).toBe(c.speed.land);
        expect(c.speed.swim).toBe(20);
        const without = calc({ ...c, feats: [] });
        expect(without.speed.fly).toBeUndefined();
        expect(without.speed.swim).toBeUndefined();
    });
    it('a conditional movement Speed goes to conditionalSpeeds only', () => {
        pack([{ kind: 'speed', move: 'climb', value: 15, condition: 'in caves' }]);
        const c = calc(fighter());
        expect(c.speed.climb).toBeUndefined();
        expect(c.conditionalSpeeds?.some(s => s.type === 'climb' && s.value === 15)).toBe(true);
    });
    it('nuoto condizionato non elimina Impreparato, senso e debolezza conservano il testo', () => {
        const condition = 'di notte';
        pack([{ kind: 'speed', move: 'swim', value: 'land', condition },
            { kind: 'sense', sense: 'darkvision', condition },
            { kind: 'weakness', damageType: 'fire', value: 3, condition }]);
        const c = calc({ ...fighter(), activeEffects: [{ id: 'aq', effectId: AQUATIC_COMBAT_EFFECT_ID }] as Character['activeEffects'] });
        expect(c.speed.swim).toBeUndefined();
        expect(c.senses).not.toContain('darkvision');
        expect(c.conditionalSpeeds).toContainEqual(expect.objectContaining({ type: 'swim', condition }));
        expect(c.senseDetails).toContainEqual(expect.objectContaining({ type: 'darkvision', conditional: true, condition }));
        expect(c.weaknesses).toContainEqual(expect.objectContaining({ type: 'Fire', conditional: true, condition }));
        expect(getActiveRules(c, ['FlatModifier']).some(r => r.source.id === 'aquatic-combat' && r.rule.selector === 'ac')).toBe(true);
    });
});

describe('custom effects: temporary HP grant', () => {
    it('grants temp HP; removing the effect takes back what is unspent; spent HP are not restored', () => {
        pack([{ kind: 'temp-hp', value: 10 }]);
        const c = calc(fighter());
        expect(c.hitPoints.temporary).toBe(10);
        expect(c.hitPoints.customTempHpGrant).toBe(10);
        const spent = calc({ ...c, hitPoints: { ...c.hitPoints, temporary: 6 } });
        expect(spent.hitPoints.temporary).toBe(6);
        const removed = calc({ ...spent, feats: [] });
        expect(removed.hitPoints.temporary).toBe(0);
        expect(removed.hitPoints.customTempHpGrant).toBeUndefined();
    });
    // Player Core p. 410: temporary HP come from one source at a time. 12 with a grant of 5 are not the effect's: nothing to take back
    it('manual temp HP above the grant are from elsewhere: removal leaves them', () => {
        pack([{ kind: 'temp-hp', value: 5 }]);
        const c = calc(fighter());
        const withManual = calc({ ...c, hitPoints: { ...c.hitPoints, temporary: 12 } });
        expect(withManual.hitPoints.temporary).toBe(12);
        expect(calc({ ...withManual, feats: [] }).hitPoints.temporary).toBe(12);
    });
});

describe('custom effects: spell attack / spell DC proficiency', () => {
    it('raises the spellcasting proficiency and is removed with the feat', () => {
        pack([{ kind: 'set-proficiency', category: 'spell-attack', rank: 'expert' }]);
        const c = calc(fighter());
        expect(c.spellcasting?.proficiency).toBe('expert');
        const without = calc({ ...c, feats: [] });
        expect(without.spellcasting?.proficiency ?? 'untrained').not.toBe('expert');
    });
    it('spell DC effect raises the same proficiency; the highest rank wins', () => {
        pack([{ kind: 'set-proficiency', category: 'spell-dc', rank: 'master' }, { kind: 'set-proficiency', category: 'spell-attack', rank: 'trained' }]);
        expect(calc(fighter()).spellcasting?.proficiency).toBe('master');
    });
});

describe('custom effects: immunity', () => {
    it('adds an immunity to the sheet and removes it with the feat; conditional is flagged', () => {
        pack([{ kind: 'immunity', immunityType: 'poison' }, { kind: 'immunity', immunityType: 'fire', condition: 'while raging' }]);
        const c = calc(fighter());
        const poison = (c.immunities ?? []).find(i => i.type.toLowerCase() === 'poison');
        const fire = (c.immunities ?? []).find(i => i.type.toLowerCase() === 'fire');
        expect(poison).toBeTruthy();
        expect(poison?.conditional).toBeFalsy();
        expect(fire?.conditional).toBe(true);
        const without = calc({ ...c, feats: [] });
        expect((without.immunities ?? []).some(i => i.type.toLowerCase() === 'poison')).toBe(false);
    });
});

describe('custom effects: extra damage and weapon trait filter', () => {
    it('always-on extra damage dice appear for every Strike; removed with the feat', () => {
        pack([{ kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire' }]);
        const c = calc(fighter());
        expect(getAppliedDamageDice(c, {}).some(d => d.dice === '1d6' && d.damageType === 'fire')).toBe(true);
        expect(getAppliedDamageDice(calc({ ...c, feats: [] }), {}).some(d => d.dice === '1d6' && d.damageType === 'fire')).toBe(false);
    });
    it('extra damage with a trait filter applies only to weapons with that trait', () => {
        pack([{ kind: 'extra-damage', diceNumber: 2, die: 4, damageType: 'cold', weaponTraits: ['agile'] }]);
        const c = calc(fighter());
        expect(getAppliedDamageDice(c, { weaponTraits: ['agile'] }).some(d => d.dice === '2d4')).toBe(true);
        expect(getAppliedDamageDice(c, { weaponTraits: ['reach'] }).some(d => d.dice === '2d4')).toBe(false);
        expect(getAppliedDamageDice(c, {}).some(d => d.dice === '2d4')).toBe(false);
    });
    it('conditional extra damage is an optional roll modifier, not always-on', () => {
        pack([{ kind: 'extra-damage', diceNumber: 1, die: 8, damageType: 'good', condition: 'against fiends' }]);
        const c = calc(fighter());
        expect(getAppliedDamageDice(c, {}).some(d => d.dice === '1d8')).toBe(false);
        expect(listOptionalRollModifiers(c).some(m => m.dice === '1d8')).toBe(true);
    });
    it('a damage bonus with a weapon trait filter counts only for matching weapons (final value)', () => {
        pack([{ kind: 'bonus', target: 'damage', bonusType: 'status', value: 2, weaponTraits: ['agile'] }]);
        const c = calc(fighter());
        expect(getBuffBonus(c.buffs, 'damage', ['agile'])).toBe(2);
        expect(getBuffBonus(c.buffs, 'damage', ['reach'])).toBe(0);
        expect(getBuffBonus(calc({ ...c, feats: [] }).buffs, 'damage', ['agile'])).toBe(0);
    });
});

describe('custom feats: structured requirements in checkPrerequisites', () => {
    const asLoaded = (f: CustomFeat) => ({ id: f.id, level: f.level, prerequisites: ['Strength 18'], traits: f.traits });
    it('ability and proficiency requirements block until met; special only warns', () => {
        const f = feat([], { requirements: [{ type: 'ability', ability: 'str', score: 40 }, { type: 'proficiency', skill: 'Athletics', rank: 'legendary' }, { type: 'special', text: 'GM approval' }] });
        setCustomPack({ ...emptyCustomPack(), feats: [f] });
        const res = checkPrerequisites(asLoaded(f), calc(fighter(false)));
        expect(res.met).toBe(false);
        expect(res.unmet?.length).toBe(2);
        expect(res.warnings).toContain('GM approval');
    });
    it('a feat requirement is met by owning that custom feat', () => {
        const base = feat([], { id: 'custom:base-feat', name: 'Base Feat' });
        const f = feat([], { id: 'custom:next-feat', name: 'Next Feat', requirements: [{ type: 'feat', featName: 'Base Feat' }] });
        setCustomPack({ ...emptyCustomPack(), feats: [base, f] });
        expect(checkPrerequisites(asLoaded(f), fighter(false)).met).toBe(false);
        const owner = { ...fighter(false), feats: [{ featId: 'custom:base-feat', level: 1, source: 'general' }] } as Character;
        expect(checkPrerequisites(asLoaded(f), owner).met).toBe(true);
    });
    it('met when requirements are satisfied (the free-text prerequisite is not parsed)', () => {
        const f = feat([], { requirements: [{ type: 'ability', ability: 'str', score: 10 }] });
        setCustomPack({ ...emptyCustomPack(), feats: [f] });
        expect(checkPrerequisites(asLoaded(f), calc(fighter(false))).met).toBe(true);
    });
});

describe('custom effects: applied custom buffs (Character.customBuffs)', () => {
    const buffEntry = (effects: CustomEffect[]) => ({ id: 'b1', name: 'Test Buff', nameIt: 'Buff di prova', effects });
    const withBuff = (effects: CustomEffect[]) => ({ ...fighter(false), customBuffs: [buffEntry(effects)] });

    it('temp-hp, resistance, speed and max-dex-cap from a buff change the sheet and revert when the entry is removed', () => {
        const base = calc(fighter(false));
        const c = calc(withBuff([
            { kind: 'temp-hp', value: 9 },
            { kind: 'resistance', damageType: 'fire', value: 5 },
            { kind: 'bonus', target: 'speed', bonusType: 'status', value: 10 },
            { kind: 'speed', move: 'swim', value: 25 },
        ]));
        expect(c.hitPoints.temporary).toBe(9);
        expect((c.resistances ?? []).some(r => r.type.toLowerCase() === 'fire' && r.value === 5)).toBe(true);
        expect(c.speed.land).toBe(base.speed.land + 10);
        expect(c.speed.swim).toBe(25);
        const removed = calc({ ...c, customBuffs: [] });
        expect(removed.hitPoints.temporary).toBe(0);
        expect((removed.resistances ?? []).some(r => r.type.toLowerCase() === 'fire' && r.value === 5)).toBe(false);
        expect(removed.speed.land).toBe(base.speed.land);
        expect(removed.speed.swim).toBeUndefined();
    });
    it('max-dex-cap from a buff is read by getCustomMaxDexCapBonus and gone after removal', async () => {
        const { getCustomMaxDexCapBonus } = await import('./customEffects');
        const c = withBuff([{ kind: 'max-dex-cap', value: 2 }]);
        expect(getCustomMaxDexCapBonus(c)).toBe(2);
        expect(getCustomMaxDexCapBonus({ ...c, customBuffs: [] })).toBe(0);
    });
    it('survives migrateCharacter', async () => {
        const { migrateCharacter } = await import('../types/character');
        const m = migrateCharacter(withBuff([{ kind: 'temp-hp', value: 3 }]));
        expect(m.customBuffs?.[0].effects).toHaveLength(1);
    });
});

describe('custom pack bundle in transport formats', () => {
    it('share link: carries the used custom feat, the receiving device absorbs it, the character stays clean', async () => {
        const { encodeSharePayload, decodeSharePayload } = await import('./shareLink');
        const { getCustomFeats } = await import('./customPack');
        pack([{ kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: 10 }]);
        const payload = await encodeSharePayload(fighter());
        setCustomPack(emptyCustomPack()); // other device
        expect(getCustomFeats()).toHaveLength(0);
        const received = await decodeSharePayload(payload);
        expect(getCustomFeats().map(f => f.id)).toEqual(['custom:test-feat']);
        expect('customPack' in received).toBe(false);
        expect(calc(received).hitPoints.max - calc(fighter(false)).hitPoints.max).toBe(10);
    });
    it('Drive/Firebase helpers (same bundle functions): an unused definition is not exported', async () => {
        const { withUsedCustomDefinitions } = await import('./customPack');
        setCustomPack({ ...emptyCustomPack(), feats: [feat([])] });
        expect('customPack' in withUsedCustomDefinitions(fighter(false))).toBe(false);
        expect((withUsedCustomDefinitions(fighter()) as { customPack?: { feats?: unknown[] } }).customPack?.feats).toHaveLength(1);
    });
});
