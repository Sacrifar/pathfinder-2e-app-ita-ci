import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomEffect, CustomFeat } from '../types/customPack';
import { getClassIdByName } from '../data/classSpecializations';
import { ancestries, getSpells, getWeapons } from '../data';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacterSize } from './recalcMovementSenses';
import { getAppliedDamageDice, getOptionalRollModifiers } from './situationalEffects';
import { getCustomMaxDexCapBonus } from './customEffects';
import { resetCustomPackCache, setCustomPack, emptyCustomPack, sanitizeCustomPack } from './customPack';
import { chosenFeats } from './__fixtures__/chosenFeats';
import { calculateSkills } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { getArmorPenalties } from './armorPenalties';
import { emptyCustomClass } from './customClass';
import { emptyCustomAncestry } from './customAncestry';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import { contentTranslationFiles } from '../data/i18n';
import { defenseSourceName } from './defenseTypeLabel';
import { getBuffDisplayName } from './buffDisplayName';
import { getFeatsByLevel } from './printLevels';
import { inactiveFeatNoteKey } from './featSlotUsage';
import { isFeatWithoutSlot } from './featSlotRows';
import { getBackgrounds, getFeatById } from '../data/pf2e-loader';
import * as loader from '../data/pf2e-loader';

const FEAT_LEVEL = 5;

it('il talento non riconosciuto del background resta una sola volta in stampa, inattivo e con la risposta salvata', () => {
    const backgroundId = 'custom:refuso';
    const bg = { id: backgroundId, name: 'Zeta', description: '', traits: [], effects: [], skills: [], featId: 'Robustezzza' };
    setCustomPack({ ...emptyCustomPack(), backgrounds: [bg] });
    const first = calc({ ...fighter(5, false), backgroundId });
    const entry = first.feats.find(f => f.featId === bg.featId)!;
    const saved = { ...entry, choices: ['A'] };
    const c = calc(calc({ ...first, feats: first.feats.map(f => f === entry ? saved : f) }));
    expect(c.feats.filter(f => f.featId === bg.featId)).toEqual([saved]);
    expect(getFeatsByLevel(c, 'it')[0].inactiveFreeFeats).toContainEqual({ name: bg.featId, noteKey: 'feats.unrecognizedBackgroundFeat' });
    setCustomPack({ ...emptyCustomPack(), backgrounds: [{ ...bg, featId: 'Robustezza' }] });
    const corrected = calc(c);
    expect(corrected.hitPoints.max).toBe(c.hitPoints.max + 5);
    expect(corrected.feats.find(f => f.featId === bg.featId)?.choices).toEqual(['A']);
    expect(getFeatsByLevel(corrected, 'it')[0].freeFeats.filter(n => n === 'Robustezza')).toHaveLength(1);
    for (const sheet of [calc(corrected), calc({ ...c, backgroundId: '' })]) {
        const old = sheet.feats.find(f => f.featId === bg.featId)!;
        expect.soft(inactiveFeatNoteKey(sheet, old)).toBe('feats.inactiveBackground');
        expect.soft(isFeatWithoutSlot(sheet, old, [])).toBe(false);
        for (const lang of ['it', 'en'] as const) {
            expect.soft(getFeatsByLevel(sheet, lang)[0].freeFeats).not.toContain(bg.featId);
        }
    }
    setCustomPack({ ...emptyCustomPack(), backgrounds: [bg] });
    const restored = calc(corrected);
    expect(restored.feats.find(f => f.featId === bg.featId)).toEqual(saved);
    expect(getFeatsByLevel(restored, 'it')[0].inactiveFreeFeats).toContainEqual({ name: 'Robustezza', noteKey: 'feats.inactiveBackground' });
});

it('background con alias remaster o apostrofo curvo recupera la risposta e stampa il nome corrente', () => {
    const backgroundId = 'custom:alias';
    for (const [name, id] of [['Attack of Opportunity', 'reactive-strike'], ['Cat’s Luck', "cat's-luck"], ['Power Attack', 'vicious-swing']]) {
        const bg = { id: backgroundId, name: 'Zeta', description: '', traits: [], effects: [], skills: [], featId: name };
        setCustomPack({ ...emptyCustomPack(), backgrounds: [bg] });
        const saved = { featId: name, level: 1, source: 'bonus' as const, customBackgroundGrant: { id: backgroundId }, choices: ['A'] };
        const c = calc(calc({ ...fighter(5, false), classId: getClassIdByName('Wizard')!, backgroundId, feats: [saved] }));
        expect.soft(c.feats.filter(f => f.customBackgroundGrant)).toEqual([{ ...saved, featId: id }]);
        const row = getFeatsByLevel(c, 'en')[0];
        expect.soft(row.freeFeats).toContain(getFeatById(id)!.name);
        expect.soft(row.inactiveFreeFeats ?? []).toHaveLength(0);
    }
});

it('background salvato in italiano: applica Robustezza una sola volta e recupera la vecchia copia', () => {
    const pg = { ...fighter(10, false), backgroundId: 'custom:qa28' };
    const bg = { id: pg.backgroundId!, name: 'Zeta', description: '', traits: [], effects: [], skills: [] };
    setCustomPack({ ...emptyCustomPack(), backgrounds: [bg] });
    const hp = calc(pg).hitPoints.max;
    for (const featId of [' Robustezza ', 'Toughness', getFeatById('toughness')!.rawId!]) {
        setCustomPack({ ...emptyCustomPack(), backgrounds: [{ ...bg, featId }] });
        const c = calc(calc({ ...pg, feats: [{ featId: 'Robustezza', level: 1, source: 'bonus', customBackgroundGrant: { id: pg.backgroundId } }] }));
        expect(c.hitPoints.max).toBe(hp + 10);
        expect(c.feats.filter(f => f.customBackgroundGrant).map(f => f.featId)).toEqual(['toughness']);
        expect(getFeatsByLevel(c, 'it')[0].freeFeats.filter(n => n === 'Robustezza')).toHaveLength(1);
    }
});

it('riapertura dopo Robustezza → Toughness: 45 PF e una sola voce anche se il doppione è già salvato', () => {
    const backgroundId = 'custom:qa28';
    const bg = { id: backgroundId, name: 'Zeta', description: '', traits: [], effects: [], skills: [], featId: 'Toughness' };
    setCustomPack({ ...emptyCustomPack(), backgrounds: [bg] });
    const pg = { ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 5, backgroundId };
    const bonus = { source: 'bonus' as const, level: 1, customBackgroundGrant: { id: backgroundId } };
    const old = { ...bonus, featId: 'Robustezza', customBackgroundGrant: { id: backgroundId, inactive: true } };
    for (const id of ['toughness', getFeatById('toughness')!.rawId!]) {
        const valid = { ...bonus, featId: id };
        for (const feats of [[old, valid], [valid, old], [valid, valid]]) {
            const sheet = calc(calc({ ...pg, feats }));
            expect(sheet.hitPoints.max).toBe(45);
            expect(sheet.feats.filter(f => f.customBackgroundGrant)).toHaveLength(1);
            expect(getFeatsByLevel(sheet, 'it')[0].freeFeats.filter(n => n === 'Robustezza')).toHaveLength(1);
        }
        const manual = { featId: id, level: 3, source: 'general' as const };
        expect(calc({ ...pg, feats: [valid, old, manual] }).feats).toContainEqual(manual);
    }
    setCustomPack({ ...emptyCustomPack(), backgrounds: [{ ...bg, featId: 'Additional Lore' }] });
    const lore = ['A', 'B'].map(name => ({ ...bonus, featId: 'additional-lore', choices: [name] }));
    // Two answered copies require two actual grants. The custom editor currently writes just one.
    const backgrounds = getBackgrounds().map(b => b.id === backgroundId ? { ...b, featIds: ['additional-lore', 'additional-lore'] } : b);
    const catalog = vi.spyOn(loader, 'getBackgrounds').mockReturnValue(backgrounds);
    try {
        expect(calc({ ...pg, feats: lore }).feats).toMatchObject(lore);
        expect(calc(calc(pg)).feats.filter(f => f.customBackgroundGrant)).toHaveLength(2);
    } finally {
        catalog.mockRestore();
    }
});

it.each([['assurance', 'Garanzia', 'Athletics'], ['additional-lore', 'Sapienza Aggiuntiva', 'Sailing Lore']])(
    'background, %s sospeso e attivo conservano una sola risposta e la copia manuale', (id, name, answer) => {
        const backgroundId = 'custom:qa28';
        const bg = { id: backgroundId, name: 'Zeta', description: '', traits: [], effects: [], skills: [], featId: id };
        setCustomPack({ ...emptyCustomPack(), backgrounds: [bg] });
        const bonus = { source: 'bonus' as const, level: 1, customBackgroundGrant: { id: backgroundId } };
        const old = { ...bonus, featId: name, customBackgroundGrant: { id: backgroundId, inactive: true } };
        const valid = { ...bonus, featId: getFeatById(id)!.rawId!, choices: [answer] };
        const manual = { featId: id, level: 3, source: 'general' as const, choices: ['Medicine'] };
        for (const feats of [[old, valid], [valid, old], [{ ...old, featId: id }, valid]]) {
            const c = calc(calc({ ...fighter(5, false), backgroundId, feats: [...feats, manual] }));
            expect(c.feats.filter(f => f.customBackgroundGrant).map(f => f.choices)).toEqual([[answer]]);
            expect(c.feats.find(f => f.source === 'general')?.choices).toEqual(['Medicine']);
            expect(getFeatsByLevel(c, 'it')[0].freeFeats.filter(n => n.startsWith(name))).toHaveLength(1);
        }
    });

it('la stampa di Accolito comprende una sola volta il talento del background', () => {
    const c = calc({ ...fighter(10, false), backgroundId: getBackgrounds().find(b => b.name === 'Acolyte')!.id });
    expect(getFeatsByLevel(c, 'en')[0].freeFeats.filter(n => n === 'Student of the Canon')).toHaveLength(1);
});

function feat(effects: CustomEffect[], level = FEAT_LEVEL): CustomFeat {
    return { id: 'custom:test-feat', name: 'Test Feat', description: '', traits: ['general'], effects, actionType: 'passive', level, timesTakable: 1, requirements: [] };
}

function fighter(level = 8, withFeat = true, featLevel = FEAT_LEVEL): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.level = level;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    c.abilityBoosts = { ancestry: ['str', 'dex'], background: ['str', 'con'], class: 'str', free: ['dex', 'con', 'wis', 'cha'], levelUp: {} };
    c.feats = withFeat ? [{ featId: 'custom:test-feat', level: featLevel, source: 'general' }] : [];
    return c;
}

function pack(effects: CustomEffect[], level = FEAT_LEVEL) {
    setCustomPack({ ...emptyCustomPack(), feats: [feat(effects, level)] });
}

const calc = (c: Character) => recalculateCharacter(c);
const buffOf = (c: Character, selector: string) => (c.buffs ?? []).filter(b => b.source?.startsWith('customPack:') && b.selector === selector);

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

/** Runs `read` on the baseline (feat absent), with the feat, with the feat above the level, and checks the first and last agree. */
function check<T>(effects: CustomEffect[], read: (c: Character) => T, expectWith: (withFeat: T, base: T) => void) {
    pack(effects);
    const base = read(calc(fighter(8, false)));
    const withFeat = read(calc(fighter(8, true)));
    expectWith(withFeat, base);
    // Level below the feat's level: ignored, but the feat entry is not touched
    const low = calc(fighter(3, true));
    expect(chosenFeats(low.feats)).toHaveLength(1);
    expect(read(low)).toEqual(read(calc(fighter(3, false))));
    // Back up: the effect is restored
    expect(read(calc({ ...low, level: 8 }))).toEqual(withFeat);
    // Feat removed: back to the baseline
    expect(read(calc(fighter(8, false)))).toEqual(base);
}

describe('custom effects: typed bonuses (buffs)', () => {
    it('B1062 un privilegio rinominato conserva le spunte e senza traduzione non usa quella di un omonimo ufficiale', () => {
        const def = emptyCustomClass('custom:stelle', 'Stelle');
        const condition = 'Contro i draghi';
        const effetti: CustomEffect[] = [
            { kind: 'bonus', target: 'damage', bonusType: 'status', value: 2, condition },
            { kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire', condition },
        ];
        const spunte = (name: string, nameIt?: string) => {
            setCustomPack({ ...emptyCustomPack(), classes: [{ ...def, features: [{ level: 1, name, nameIt, description: '', effects: effetti }] }] });
            const c = calc({ ...fighter(1, false), classId: def.id });
            const mods = getOptionalRollModifiers(c, 'damage').filter(m => m.conditions.includes(condition));
            expect.soft(mods.map(m => m.sourceIt)).toEqual([nameIt || name, nameIt || name]);
            expect.soft(getBuffDisplayName(buffOf(c, 'damage')[0], 'it')).toBe(nameIt || name);
            return mods.map(m => m.id);
        };
        expect(spunte('Star Oath', 'Giuramento Stellare')).toEqual(spunte('Double Slice'));
    });

    it('B1059 il filtro libero concede bonus, dadi e spunte solo con lo stesso testo sull’arma', () => {
        const weaponTraits = ['agile-5', 'Lama Lunare'];
        pack([
            { kind: 'bonus', target: 'attack', bonusType: 'status', value: 2, weaponTraits },
            { kind: 'bonus', target: 'damage', bonusType: 'status', value: 3, weaponTraits, condition: 'al buio' },
            { kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire', weaponTraits },
            { kind: 'extra-damage', diceNumber: 1, die: 8, damageType: 'fire', weaponTraits, condition: 'al buio' },
        ]);
        const c = calc(fighter());
        expect.soft(buffOf(c, 'attack')).toMatchObject([{ bonus: 2, weaponTraits }]);
        expect.soft(getOptionalRollModifiers(c, 'damage').filter(m => m.conditions.includes('al buio'))).toEqual([]);
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        for (const traits of [weaponTraits, ['Lama Lunare'], ['agile-5'], ['agile'], ['Lama'], []]) {
            const matches = traits.some(t => weaponTraits.includes(t));
            const ticks = getWeaponOptionalModifiers(c, { ...sword, traits }, undefined, undefined, 'arma');
            expect.soft(ticks.filter(m => m.conditions.includes('al buio')), traits.join()).toHaveLength(matches ? 2 : 0);
            expect.soft(getAppliedDamageDice(c, { weaponTraits: traits }).filter(d => d.name === 'Test Feat')).toHaveLength(matches ? 1 : 0);
        }
    });

    it('B1059 filtro misto, agile-5 non equivale ad agile', () => {
        const weaponTraits = ['agile', 'Lama Lunare'];
        pack([{ kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire', weaponTraits }]);
        const c = calc(fighter());
        const dice = (trait: string) => getAppliedDamageDice(c, { weaponTraits: [trait] }).map(d => d.dice);
        expect(dice('agile')).toContain('1d6');
        expect.soft(dice('agile-5')).not.toContain('1d6');
        expect.soft(dice('Lama Lunare')).toContain('1d6');
    });
    const selectors: Array<[string, Partial<Extract<CustomEffect, { kind: 'bonus' }>>, string]> = [
        ['ac', { target: 'ac' }, 'ac'],
        ['perception', { target: 'perception' }, 'perception'],
        ['initiative', { target: 'initiative' }, 'initiative'],
        ['speed', { target: 'speed' }, 'speed'],
        ['attack', { target: 'attack' }, 'attack'],
        ['damage', { target: 'damage' }, 'damage'],
        ['spell-attack', { target: 'spell-attack' }, 'spell-attack'],
        ['spell-dc', { target: 'spell-dc' }, 'spell-dc'],
        ['one save', { target: 'save', save: 'will' }, 'will'],
        ['all saves', { target: 'save', save: 'all' }, 'all-saves'],
        ['one skill', { target: 'skill', skill: 'Athletics' }, 'skill-athletics'],
        ['all skills', { target: 'skill', skill: 'all' }, 'skill-*'],
        ['one ability', { target: 'ability', ability: 'str' }, 'ability-str'],
        ['all abilities', { target: 'ability', ability: 'all' }, 'ability-*'],
    ];
    for (const [label, partial, selector] of selectors) {
        it(`bonus to ${label} becomes a ${selector} buff only while the feat is active`, () => {
            check([{ kind: 'bonus', bonusType: 'status', value: 2, target: 'ac', ...partial } as CustomEffect],
                c => buffOf(c, selector).map(b => [b.bonus, b.type]),
                (w, base) => { expect(base).toEqual([]); expect(w).toEqual([[2, 'status']]); });
        });
    }

    it('ciascun bonus condizionato supportato arriva alla spunta della scheda', () => {
        const condition = 'contro i draghi';
        const supported = selectors.filter(([, e]) => !['ability', 'speed', 'spell-dc'].includes(e.target!));
        pack(supported.map(([, e]) => ({ kind: 'bonus', target: e.target!, bonusType: 'status', value: 2, condition, ...e })));
        const pg = calc(fighter());
        for (const [, , selector] of supported) {
            const options = getOptionalRollModifiers(pg, selector);
            expect(options.some(m => m.conditions.includes(condition) && m.selectors.includes(selector) && m.bonus === 2), selector).toBe(true);
        }
    });

    it('untyped bonus stacks (stored as the stacking kind) and a formula "half-level" is evaluated', () => {
        pack([{ kind: 'bonus', target: 'ac', bonusType: 'untyped', value: 'half-level' }]);
        const c = calc(fighter(8));
        expect(buffOf(c, 'ac').map(b => [b.bonus, b.type])).toEqual([[4, 'penalty']]);
    });

    it('a bonus with a condition is an optional roll modifier, never in the always-on list', () => {
        pack([{ kind: 'bonus', target: 'attack', bonusType: 'circumstance', value: 1, condition: 'against undead' }]);
        const c = calc(fighter(8));
        const buff = buffOf(c, 'attack')[0];
        expect(buff.condition).toBe('against undead');
        expect(getOptionalRollModifiers(c, 'attack').map(m => m.bonus)).toContain(1);
    });

    it('damage bonus filtered by weapon traits is a real weapon filter (Buff.weaponTraits), not a condition note', () => {
        pack([{ kind: 'bonus', target: 'damage', bonusType: 'status', value: 2, weaponTraits: ['agile'] }]);
        const b = buffOf(calc(fighter(8)), 'damage')[0];
        expect(b.weaponTraits).toEqual(['agile']);
        expect(b.condition).toBeUndefined();
    });
});

describe('custom effects: derived stats', () => {
    it('legge Acrobazia dal background e dalla classe salvati in italiano', () => {
        const pg = fighter(1, false);
        pg.abilityBoosts.free = ['str', 'con', 'wis', 'cha'];
        const bonus = (c: Character) => calculateSkills(calc(c), calculateConditionPenalties([]), getArmorPenalties(0, null))
            .find(s => s.id === 'acrobatics')!.modifier;
        const skills = ['aCrObAzIa'];
        setCustomPack({ ...emptyCustomPack(), backgrounds: [{ id: 'custom:bg', name: 'Salti', description: '', traits: [], effects: [], skills }],
            classes: [{ ...emptyCustomClass('custom:classe', 'Salto'), trainedSkills: skills }] });
        expect(bonus(pg)).toBe(1);
        expect(bonus({ ...pg, backgroundId: 'custom:bg' })).toBe(4);
        expect(bonus({ ...pg, classId: 'custom:classe' })).toBe(4);
    });
    it('contro i draghi non aumenta i PF massimi né genera spunte senza un tiro', () => {
        const condition = 'contro i draghi';
        pack((['max-hp', 'speed', 'ability', 'spell-dc'] as const).map(target =>
            ({ kind: 'bonus', target, bonusType: 'untyped', value: 10, condition })), 1);
        const c = calc(fighter(1, true, 1));
        expect(c.hitPoints.max).toBe(19);
        expect(c.hitPoints.max).toBe(calc(fighter(1, false)).hitPoints.max);
        expect(c.buffs?.filter(b => b.condition === condition)).toEqual([]);
    });
    it('max HP bonus', () => {
        check([{ kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: 10 }], c => c.hitPoints.max, (w, base) => expect(w - base).toBe(10));
    });
    it('una condizione importata anche su un effetto senza campo resta salvata e inattiva', () => {
        const raw = { ...feat([], 1), effects: [{ kind: 'max-dex-cap', value: 2, condition: 'al buio' }] };
        const { pack } = sanitizeCustomPack({ feats: [raw] });
        setCustomPack(pack);
        expect(getCustomMaxDexCapBonus(calc(fighter(1, true, 1)))).toBe(0);
        expect(pack.feats[0].effects).toEqual(raw.effects);
    });
    it('max HP bonus scales with a level formula', () => {
        check([{ kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: '@actor.level' }], c => c.hitPoints.max, (w, base) => expect(w - base).toBe(8));
    });
    it('temporary HP', () => {
        pack([{ kind: 'temp-hp', value: 7 }]);
        expect(calc(fighter(8)).hitPoints.temporary).toBe(7);
        expect(calc(fighter(8, false)).hitPoints.temporary).toBe(0);
        expect(calc(fighter(3)).hitPoints.temporary).toBe(0);
    });
    it('ability modifier raises the modifier by the value', () => {
        check([{ kind: 'ability-modifier', ability: 'int', value: 2 }], c => c.abilityScores.int, (w, base) => expect(w - base).toBe(4));
    });
    it('set proficiency: skill, save, perception, weapon, armor (raises, never lowers)', () => {
        check([
            { kind: 'set-proficiency', category: 'skill', name: 'Occultism', rank: 'master' },
            { kind: 'set-proficiency', category: 'save', name: 'will', rank: 'legendary' },
            { kind: 'set-proficiency', category: 'perception', rank: 'legendary' },
            { kind: 'set-proficiency', category: 'weapon', name: 'advanced', rank: 'expert' },
            { kind: 'set-proficiency', category: 'armor', name: 'heavy', rank: 'master' },
        ], c => [
            c.skills.find(s => s.name.toLowerCase() === 'occultism')?.proficiency ?? 'untrained', c.saves.will, c.perception,
            c.weaponProficiencies.find(p => p.category === 'advanced')?.proficiency, c.armorProficiencies.find(p => p.category === 'heavy')?.proficiency,
        ], (w, base) => {
            expect(w).toEqual(['master', 'legendary', 'legendary', 'expert', 'master']);
            expect(w).not.toEqual(base);
        });
    });
    it('trained skill', () => {
        check([{ kind: 'trained-skill', skill: 'Occultism' }], c => c.skills.find(s => s.name.toLowerCase() === 'occultism')?.proficiency ?? 'untrained', (w, base) => { expect(base).toBe('untrained'); expect(w).toBe('trained'); });
    });
    it('B1941: le difese distinguono gli omonimi personali e ufficiali agli avvii EN e IT', () => {
        const talent = 'Pain Tolerance';
        const robe = 'Energy Robe of Fire';
        const ancestry = emptyCustomAncestry('custom:human', 'Human');
        const background = { id: 'custom:scarred', name: 'Energy Scarred', description: '', traits: [], skills: [] };
        setCustomPack({
            ...emptyCustomPack(),
            feats: [{ ...feat([{ kind: 'resistance', damageType: 'cold', value: 3 }]), name: talent }],
            backgrounds: [{ ...background, effects: [{ kind: 'weakness', damageType: 'acid', value: 2 }] }],
            ancestries: [{ ...ancestry, effects: [{ kind: 'immunity', immunityType: 'poison' }] }],
        });
        const custom = createCustomEquippedItem({ ...emptyCustomItemForm(), name: robe,
            effects: [{ kind: 'immunity', immunityType: 'disease' }] });
        const officialRobe = loader.getGear().find(g => g.name === robe)!;
        const pg = fighter();
        pg.ancestryId = ancestry.id;
        pg.backgroundId = background.id;
        pg.feats.push({ featId: 'pain-tolerance', source: 'class', level: 8 });
        pg.equipment = [{ ...custom, worn: true }, { id: officialRobe.id, name: robe, bulk: 0, worn: true, invested: true }];

        const start = (language: 'en' | 'it') => {
            localStorage.setItem('pf2e-language', language);
            const c = calc(pg);
            return [...c.resistances, ...(c.weaknesses ?? []), ...(c.immunities ?? [])]
                .map(d => ({ id: d.id, source: d.source! }));
        };
        // Populate the shared loader caches in Italian. Simulate a cold lookup only for the names under test.
        const italian = start('it');
        const dictionaries = { ...contentTranslationFiles };
        let english: typeof italian;
        try {
            for (const [key, name] of [['feat', talent], ['equipment', robe], ['background', background.name]] as const) {
                const names = { ...dictionaries[key].names };
                delete names[name];
                contentTranslationFiles[key] = { ...dictionaries[key], names };
            }
            english = start('en');
        } finally {
            Object.assign(contentTranslationFiles, dictionaries);
        }
        expect(english).toEqual(italian);
        const personal = italian.filter(d => d.id.startsWith('derived:custom:')).map(d => d.source);
        expect(personal).toHaveLength(4);
        for (const [kind, name] of [['feat', talent], ['item', robe], ['background', background.name], ['ancestry', ancestry.name]]) {
            const source = personal.find(s => s.kind === kind)!;
            expect(source).toEqual({ kind, name, nameIt: name });
            expect(defenseSourceName(source, 'en')).toBe(name);
            expect(defenseSourceName(source, 'it')).toBe(name);
        }
        // Even a sheet created in English picks up the official translations after switching to Italian.
        const official = english.filter(d => !d.id.startsWith('derived:custom:')).map(d => d.source);
        for (const [name, translated] of [[talent, 'Tolleranza al Dolore'], [robe, 'Veste Energetica di Fuoco']]) {
            const source = official.find(s => s.name === name)!;
            expect(defenseSourceName(source, 'en')).toBe(name);
            expect(defenseSourceName(source, 'it')).toBe(translated);
        }
    });

    it('resistance (fixed and half level) and weakness, conditional flag kept', () => {
        check([
            { kind: 'resistance', damageType: 'fire', value: 5 },
            { kind: 'resistance', damageType: 'cold', value: 'half-level', condition: 'while raging' },
            { kind: 'resistance', damageType: 'acid', value: 'half-level' },
            { kind: 'weakness', damageType: 'void', value: 3 },
        ], c => [
            (c.resistances ?? []).filter(r => r.id.startsWith('derived:custom:')).map(r => [r.type, r.value, !!r.conditional]),
            (c.weaknesses ?? []).filter(r => r.id.startsWith('derived:custom:')).map(r => [r.type, r.value]),
        ], (w, base) => {
            expect(base).toEqual([[], []]);
            expect(w).toEqual([[['Fire', 5, false], ['Cold', 4, true], ['Acid', 4, false]], [['Void', 3]]]);
        });
    });
    it('size change', () => {
        check([{ kind: 'size', size: 'large' }], c => getCharacterSize(c), (w, base) => { expect(base).toBe('medium'); expect(w).toBe('large'); });
    });
    it('max Dex armor cap', () => {
        check([{ kind: 'max-dex-cap', value: 2 }], c => getCustomMaxDexCapBonus(c), (w, base) => { expect(base).toBe(0); expect(w).toBe(2); });
    });
    it('sense and language', () => {
        check([
            { kind: 'sense', sense: 'tremorsense', acuity: 'imprecise', range: 30 },
            { kind: 'language', language: 'Sylvan' },
        ], c => [(c.senseDetails ?? []).some(s => s.type === 'tremorsense'), (c.languages ?? []).includes('Sylvan')], (w, base) => {
            expect(base).toEqual([false, false]);
            expect(w).toEqual([true, true]);
        });
    });
});

describe('custom effects: spells and focus', () => {
    const spellId = getSpells().find(s => s.name === 'Shield')?.id ?? getSpells()[0].id;
    it('un talento personalizzato conserva le spese sotto il suo livello e le dimentica quando viene tolto', () => {
        pack([{ kind: 'innate-spell', spellId, tradition: 'arcane', uses: 2 }, { kind: 'focus-point', value: 2 }]);
        const c = calc(fighter());
        expect.soft(c.spellcasting!.focusPool).toMatchObject({ current: 2, max: 2 });
        const spent = calc({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { current: 1, max: 2 },
            innateSpells: c.spellcasting!.innateSpells!.map(s => ({ ...s, uses: 1 })) } });
        const down = calc({ ...spent, level: 1 });
        const up = calc({ ...down, level: 8 });
        expect.soft(up.spellcasting!.focusPool).toMatchObject({ current: 1, max: 2 });
        expect.soft(up.spellcasting!.innateSpells).toMatchObject([{ uses: 1 }]);
        const fresh = calc({ ...calc({ ...down, feats: [] }), feats: c.feats, level: 8 });
        expect(fresh.spellcasting!.focusPool).toMatchObject({ current: 2, max: 2 });
        expect(fresh.spellcasting!.innateSpells).toMatchObject([{ uses: 2 }]);
    });
    it('innate spell keeps spent uses across recalculations and disappears with the feat', () => {
        pack([{ kind: 'innate-spell', spellId, tradition: 'arcane', uses: 2 }]);
        const c = calc(fighter(8));
        const entry = () => (x: Character) => (x.spellcasting?.innateSpells ?? []).filter(s => s.itemGrantKey?.startsWith('customPack:'));
        expect(entry()(c)).toHaveLength(1);
        const spent = { ...c, spellcasting: { ...c.spellcasting!, innateSpells: c.spellcasting!.innateSpells!.map(s => s.itemGrantKey?.startsWith('customPack:') ? { ...s, uses: 1 } : s) } };
        expect(entry()(calc(spent))[0].uses).toBe(1);
        expect(entry()(calc({ ...spent, feats: [] }))).toHaveLength(0);
        expect(entry()(calc({ ...spent, level: 3 }))).toHaveLength(0);
    });
    it('focus spell and focus point', () => {
        pack([{ kind: 'focus-spell', spellId }, { kind: 'focus-point', value: 1 }]);
        const c = calc(fighter(8));
        expect(c.spellcasting?.focusSpells).toContain(spellId);
        expect(c.spellcasting?.focusPool?.max).toBe(1);
        const without = calc({ ...c, feats: [] });
        expect(without.spellcasting?.focusSpells ?? []).not.toContain(spellId);
        expect(without.spellcasting?.focusPool?.max ?? 0).toBe(0);
    });
});

describe('custom effects: other sources', () => {
    it('minLevel on an effect delays it without touching the feat', () => {
        pack([{ kind: 'bonus', target: 'ac', bonusType: 'item', value: 1, minLevel: 7 }], 1);
        expect(buffOf(calc(fighter(6, true, 1)), 'ac')).toHaveLength(0);
        expect(buffOf(calc(fighter(7, true, 1)), 'ac')).toHaveLength(1);
    });
    it('heritage effects apply while the heritage is selected', () => {
        setCustomPack({ ...emptyCustomPack(), heritages: [{ id: 'custom:hh', name: 'HH', description: '', traits: [], effects: [{ kind: 'bonus', target: 'perception', bonusType: 'status', value: 1 }] }] });
        const c = { ...fighter(3, false), heritageId: 'custom:hh' };
        expect(buffOf(calc(c), 'perception')).toHaveLength(1);
        expect(buffOf(calc({ ...c, heritageId: undefined }), 'perception')).toHaveLength(0);
    });
    it('a custom subclass special chosen as specialization applies its effects', () => {
        setCustomPack({ ...emptyCustomPack(), specials: [{ id: 'custom:sp', name: 'SP', description: '', traits: [], effects: [{ kind: 'bonus', target: 'ac', bonusType: 'status', value: 1 }], specialType: 'Rogue Racket', level: 1 }] });
        const c = { ...fighter(3, false), classSpecializationId: 'custom:sp' };
        expect(buffOf(calc(c), 'ac')).toHaveLength(1);
    });
});
