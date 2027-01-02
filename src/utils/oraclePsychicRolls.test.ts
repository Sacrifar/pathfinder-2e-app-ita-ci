import { expect, it } from 'vitest';
import { ancestries, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { getSpellByStoredId } from './spellSlug';
import { collectSituationalEffects, getOptionalRollModifiers } from './situationalEffects';
import { stackOptionalBonus } from './optionalRollStore';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { applyEncounterEndEffects } from './turnEffects';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from './effectInstances';

function build(slug: string, raw: boolean, value = 0): Character {
    const feat = getFeats().find(f => f.id === slug)!;
    return recalculateCharacter({ ...createEmptyCharacter(), level: 20,
        classId: getClassIdByName(feat.traits.includes('psychic') ? 'Psychic' : 'Oracle')!,
        classSpecializationId: feat.traits.includes('psychic') ? 'the-infinite-eye' : 'mystery_flames',
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        oracleCurse: { curseboundValue: value, maxCurseboundValue: 4, lastReset: '' },
        feats: [{ featId: raw ? feat.rawId! : slug, level: feat.level, source: 'class' }] });
}

for (const raw of [false, true]) {
    it.each([
        ['emotional-surge', 'Emotional Surge', ['attack', 'spell-attack', 'skill-arcana'], 'perception', 2, 'status'],
        ['psychic-rapport', 'Psychic Rapport', ['skill-deception', 'skill-diplomacy', 'skill-intimidation', 'perception'], 'skill-arcana', 1, 'circumstance'],
        ['whispers-of-weakness', 'Whispers of Weakness', ['attack', 'spell-attack', 'skill-athletics'], 'damage', 2, 'status'],
    ] as const)('P3 · %s raw=' + raw, (slug, name, targets, excluded, bonus, type) => {
        const c = build(slug, raw);
        const mods = (s: string, owner = c) => getOptionalRollModifiers(owner, s).filter(m => m.source === name);
        expect(mods(excluded)).toHaveLength(0);
        if (targets.some(s => s === 'attack')) expect(mods('impulse-attack')[0]?.everyAttackRoll).toBe(true);
        for (const selector of targets) {
            const ticks = mods(selector);
            expect(ticks).toHaveLength(1);
            expect(ticks[0]).toMatchObject({ bonusType: type, bonus });
            expect(stackOptionalBonus(ticks, selector)).toBe(bonus);
            expect(stackOptionalBonus(ticks, selector, [{ type, bonus: 3, selector }])).toBe(0);
            expect(ticks[0].reminderTextIt).toBeTruthy();
            expect(mods(selector, { ...c, level: 0, feats: [] })).toHaveLength(0);
        }
    });
    it('Egida · due alternative su ogni TS raw=' + raw, () => {
        const c = build('divine-aegis', raw);
        for (const s of ['fortitude', 'reflex', 'will']) {
            const ticks = getOptionalRollModifiers(c, s).filter(m => m.source === 'Divine Aegis');
            expect(ticks.map(t => t.bonus).sort()).toEqual([-1, 1]);
            expect(ticks[0].exclusiveGroup).toBeTruthy();
            expect(ticks[1].exclusiveGroup).toBe(ticks[0].exclusiveGroup);
        }
    });
    it.each([2, 3, 4])('Futuri · Guerriero e Adepto stadio %i raw=' + raw, value => {
        const c = build('meddling-futures', raw, value);
        const rolls = ['attack', 'damage', 'skill-arcana', 'perception', 'spell-attack'];
        expect(rolls.map(s => stackOptionalBonus(getOptionalRollModifiers(c, s).filter(t => t.source === 'Meddling Futures'), s)))
            .toEqual(value === 3 ? [1, 6, 2, 2, 0] : [1, value === 4 ? 6 : 2, 1, 1, 0]);
    });
    it.each([2, 3])('Futuri · Saggio su cura e danno stadio %i raw=' + raw, value => {
        const character = build('meddling-futures', raw, value);
        const { spellData } = buildSpellRollData({ character, spell: getSpellByStoredId('heal')!, castSource: 'slot',
            heightenedLevel: 4, variantActions: {}, focusSpellIdSet: new Set(),
            mainStats: { keyAbility: 'cha', keyMod: 4, spellAttack: 11, spellDC: 21 },
            language: 'it', t: k => k, getName: s => s.name, spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined });
        for (const selector of ['spell-damage', 'spell-healing']) {
            const ticks = spellData.optionalModifiers?.filter(m => m.source === 'Meddling Futures' && m.selectors.includes(selector));
            expect(ticks?.map(t => t.bonus)).toEqual([value === 3 ? 7 : 4]);
        }
    });
    it.each([2, 3])('Futuri · Viandante stadio %i raw=' + raw, value => {
        const c = build('meddling-futures', raw, value);
        const atom = 'self:effect:meddling-futures-wanderer';
        expect(collectSituationalEffects(c).groups.filter(g => g.toggle === atom)).toHaveLength(1);
        const on = recalculateCharacter(setSituationToggle(c, atom, true));
        expect(on.speed.land).toBe(c.speed.land + (value === 3 ? 20 : 10));
        expect(recalculateCharacter(applyEncounterEndEffects(on)).speed.land).toBe(c.speed.land);
    });
}

it('P1 · Scansione Onnidirezionale con amp solo contro il bersaglio', () => {
    const c = { ...build('psychic-rapport', false), psychicConsciousMind: 'the-infinite-eye' };
    const active: Character = { ...c, psychicAmpTracking: { focusPointsSpent: 1,
        activeAmp: { cantrip: 'omnidirectional-scan', kind: 'standard', rank: 10 } } };
    for (const selector of ['attack', 'spell-attack', 'damage']) {
        const scan = (owner: Character) => getOptionalRollModifiers(owner, selector).filter(t => t.source === 'Omnidirectional Scan');
        expect(scan(c)).toHaveLength(0);
        expect(scan(active).map(t => t.bonus)).toEqual([1]);
    }
});

it('Scansione · Psichico come seconda classe, sospensione e ritorno', () => {
    const c: Character = { ...build('psychic-rapport', false), classId: getClassIdByName('Fighter')!,
        classSpecializationId: undefined, secondaryClassId: getClassIdByName('Psychic'),
        variantRules: { ...createEmptyCharacter().variantRules!, dualClass: true },
        psychicConsciousMind: 'the-infinite-eye',
        psychicAmpTracking: { focusPointsSpent: 1, activeAmp: { cantrip: 'omnidirectional-scan', kind: 'standard', rank: 3 } } };
    const scan = (owner: Character) => getOptionalRollModifiers(owner, 'attack').filter(t => t.id === 'class:scan-attack').map(t => t.bonus);
    for (const level of [6, 5, 6]) expect.soft(scan({ ...c, level })).toEqual(level === 5 ? [] : [1]);
    expect(scan({ ...c, variantRules: { ...c.variantRules!, dualClass: false } })).toEqual([]);
});

it('O10 · Tempesta sopprime solo contro effetti sensibili al metallo', () => {
    const atom = 'self:effect:tempest-metal';
    const effect = getEffectByName('Spun Cloud (Blue)')!;
    const c = recalculateCharacter({ ...build('meddling-futures', false, 1), classSpecializationId: 'mystery_tempest',
        activeEffects: [createActiveEffect(effect, 'cloud', { rank: defaultEffectRank(effect), choices: defaultEffectChoices(effect) })] });
    const resistance = (owner: Character) => owner.resistances?.find(r => r.type === 'electricity')?.value;
    const visible = (owner: Character) => collectSituationalEffects(owner).groups.filter(g => g.toggle === atom).length;
    expect.soft(visible(c)).toBe(1);
    expect.soft(resistance(c)).toBe(5);
    expect(c.weaknesses?.find(w => w.type === 'electricity')?.value).toBe(2);
    const on = recalculateCharacter(setSituationToggle(c, atom, true));
    expect.soft(visible(on)).toBe(1);
    expect(resistance(on)).toBeUndefined();
    expect.soft(resistance(recalculateCharacter(setSituationToggle(on, atom, false)))).toBe(5);
    expect(visible(recalculateCharacter({ ...c, activeEffects: [] }))).toBe(0);
    expect(visible(recalculateCharacter({ ...c, oracleCurse: { ...c.oracleCurse!, curseboundValue: 0 } }))).toBe(0);
});
