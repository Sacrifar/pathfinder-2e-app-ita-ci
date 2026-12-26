import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomAncestry } from '../types/customAncestry';
import type { CustomClass } from '../types/customClass';
import type { CustomBackground, CustomSpecial } from '../types/customPack';
import { ancestries, backgrounds, classes, getHeritagesForAncestry, calculateSpellSlots, getClassById } from '../data';
import { getBackgrounds, getClasses, getAncestries } from '../data/pf2e-loader';
import { getClassProgression } from '../data/classProgressions';
import { recalculateCharacter } from './characterRecalculator';
import { specialBackgroundBoostLabel } from './backgroundBoosts';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { applyAbilityBoosts, getBoostSources } from './boostActions';
import { getLevelOneBoostProgress } from './levelOneBoosts';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import {
    sanitizeCustomEffect, emptyCustomPack, exportCustomPackJson, importCustomPackJson, resetCustomPackCache, sanitizeCustomPack, setCustomPack,
    upsertCustomAncestry, upsertCustomClass, upsertCustomDefinition, collectCustomDefinitionsUsed, removeCustomDefinition, sanitizeCustomFeat,
} from './customPack';
import { emptyCustomAncestry, sanitizeCustomAncestry } from './customAncestry';
import { emptyCustomClass, sanitizeCustomClass } from './customClass';
import { getSlotFeats } from './featOffers';
import { customFeatToLoaded } from '../data/customPackLoaded';

const ANCESTRY_ID = 'custom:glimmerkin';
const CLASS_ID = 'custom:ember-warden';
const BACKGROUND_ID = 'custom:cave-hermit';

const special = (id: string, name: string, effects: CustomSpecial['effects'], level = 1): CustomSpecial =>
    ({ id, name, description: name, traits: [], effects, specialType: 'Unassigned', level });

function ancestry(): CustomAncestry {
    return {
        ...emptyCustomAncestry(ANCESTRY_ID, 'Glimmerkin'), nameIt: 'Glimmerkin', descriptionIt: 'Piccoli esseri luminosi.',
        traits: ['humanoid', 'glimmerkin'], hp: 6, speed: 30, size: 'small', boosts: ['dex', 'con'], flaws: ['wis'], freeBoosts: 1,
        languages: ['Common', 'Elven'], specialIds: ['custom:glow'],
    };
}

function warden(): CustomClass {
    return {
        ...emptyCustomClass(CLASS_ID, 'Ember Warden'), nameIt: 'Custode della Brace', hp: 10, skillPoints: 2,
        keyAbilities: ['str', 'dex'], additionalFeatTraits: ['fire'], fortitude: 'expert', perception: 'trained',
        attacks: { simple: 'trained', martial: 'trained', advanced: 'untrained', unarmed: 'trained' },
        defenses: { unarmored: 'trained', light: 'trained', medium: 'trained', heavy: 'untrained' },
        trainedSkills: ['athletics'], classFeatLevels: [1, 3, 5], hasClassDC: true,
        spellcasting: { tradition: 'primal', type: 'spontaneous', slots: [[2], [3], [3, 2], ...Array.from({ length: 17 }, () => [3, 3])] },
        features: [{ name: 'Ember Skin', description: 'Fire resistance', level: 3, effects: [{ kind: 'resistance', damageType: 'fire', value: 5 }, { kind: 'set-proficiency', category: 'save', name: 'reflex', rank: 'expert' }] }],
        specials: [{ specialId: 'custom:spark', level: 2 }],
    };
}

const background = (): CustomBackground => ({
    id: BACKGROUND_ID, name: 'Cave Hermit', nameIt: 'Eremita delle Grotte', description: 'Lived alone.', story: 'Story text', traits: [], effects: [],
    skills: ['occultism'], lore: 'Cave Lore', boosts: ['int', 'wis'], source: 'Homebrew',
});

function build(level = 1): Character {
    const c = createEmptyCharacter();
    c.level = level;
    c.ancestryId = ANCESTRY_ID;
    c.backgroundId = BACKGROUND_ID;
    c.classId = CLASS_ID;
    c.abilityBoosts = { ancestry: ['dex', 'con', 'cha'], background: ['int', 'str'], class: 'dex', free: ['dex', 'wis', 'int', 'con'], levelUp: {} };
    return c;
}

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
    setCustomPack({
        ...emptyCustomPack(),
        specials: [special('custom:glow', 'Glow', [{ kind: 'sense', sense: 'low-light-vision' }]), special('custom:spark', 'Spark', [{ kind: 'bonus', target: 'perception', bonusType: 'status', value: 1 }], 1)],
        backgrounds: [background()], ancestries: [ancestry()], classes: [warden()],
    });
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom ancestry / background / class: pickers and live data', () => {
    it('il filtro di classe ignora un tratto inventato, conserva quelli dichiarati e quelli noti', () => {
        upsertCustomClass({ ...warden(), traits: ['Stella'], additionalFeatTraits: ['fire', 'Stella', 'agile-5'] });
        const feats = ['fire', 'Stella', 'agile-5'].map((name, i) => customFeatToLoaded(sanitizeCustomFeat({
            id: 'custom:prova-' + i, name, category: 'class', traits: [name],
        })!));
        expect(getSlotFeats(feats, { category: 'class', level: 1, classId: CLASS_ID }).map(f => f.name).sort()).toEqual(['Stella', 'fire']);
    });

    for (const name of ['The Hunted', 'Zodiac Bound', 'Raised by Belief', 'Sign Bound', 'Harrow-Chosen', 'Harrow-Led']) {
        it(`Custom Pack: l’omonimo di ${name} conserva le proprie opzioni e la libera anche all’importazione`, () => {
            upsertCustomDefinition('backgrounds', { ...background(), name, boosts: ['str', 'cha'] });
            const bg = backgrounds.find(b => b.id === BACKGROUND_ID)!;
            const c = { ...createEmptyCharacter(), backgroundId: bg.id, deityId: 'deity-abadar', backgroundChoice: 'archer' };
            c.abilityBoosts.background = ['str', 'int'];
            const loaded = prepareStoredCharacter(c);
            expect.soft(loaded.abilityScores).toMatchObject({ str: 12, int: 12 });
            expect.soft(getBoostSources(loaded).find(s => s.id === 'background')).toMatchObject({
                backgroundOptions: ['str', 'cha'], hasFreeBoost: true, selected: ['str', 'int'],
            });
            expect.soft(specialBackgroundBoostLabel(bg, key => key)).toBeUndefined();
            expect(getFeaturePlanChoices(loaded, { language: 'en', t: k => k, getName: e => e.name })
                .filter(row => row.parentId === 'background')).toEqual([]);
            expect(loaded.spellcasting?.innateSpells?.filter(row => row.sourceType === 'background')).toEqual([]);
            expect.soft(getLevelOneBoostProgress(loaded, undefined, bg).current).toBe(2 + Number(!!loaded.abilityBoosts.class));
            c.abilityBoosts.background = ['int', 'str'];
            expect(prepareStoredCharacter(c).abilityBoosts.background).toEqual(['str', 'int']);
        });
    }

    it('un omonimo personalizzato non conserva abilità extra per un ipotetico cambio di divinità', () => {
        upsertCustomDefinition('backgrounds', { ...background(), name: 'Raised by Belief' });
        const c = { ...createEmptyCharacter(), level: 5, backgroundId: BACKGROUND_ID, deityId: 'deity-abadar',
            abilityBaseScores: { int: 16 }, intBonusSkills: { 5: ['Thievery'] } };
        c.abilityBoosts.background = ['int', 'dex'];
        c.abilityBoosts.levelUp = { 5: ['int'] };
        expect(applyAbilityBoosts(c, c.abilityScores, c.abilityBoosts).intBonusSkills).toEqual({});
    });

    it('shows up in every list the builder reads, with Italian names', () => {
        expect(getAncestries().some(a => a.id === ANCESTRY_ID)).toBe(true);
        expect(ancestries.find(a => a.id === ANCESTRY_ID)?.nameIt).toBe('Glimmerkin');
        expect(getClasses().some(c => c.id === CLASS_ID)).toBe(true);
        expect(classes.find(c => c.id === CLASS_ID)?.nameIt).toBe('Custode della Brace');
        expect(getClassById(CLASS_ID)?.hitPoints).toBe(10);
        expect(getBackgrounds().some(b => b.id === BACKGROUND_ID)).toBe(true);
        expect(backgrounds.find(b => b.id === BACKGROUND_ID)?.nameIt).toBe('Eremita delle Grotte');
    });

    it('the live arrays follow later edits and removals', () => {
        upsertCustomAncestry({ ...ancestry(), id: 'custom:second', name: 'Second' });
        expect(ancestries.some(a => a.id === 'custom:second')).toBe(true);
        setCustomPack(emptyCustomPack());
        expect(ancestries.some(a => a.id === ANCESTRY_ID)).toBe(false);
        expect(classes.some(c => c.id === CLASS_ID)).toBe(false);
        expect(getClassProgression(CLASS_ID).hitPointsPerLevel).toBeUndefined(); // default progression again
    });

    it('background: choice of two abilities plus a free one, lore, skill', () => {
        const bg = backgrounds.find(b => b.id === BACKGROUND_ID)!;
        expect(bg.abilityBoosts).toEqual(['int', 'wis', 'free']);
        expect(bg.trainedLore).toBe('Cave Lore');
        expect(bg.trainedSkills).toEqual(['occultism']);
    });

    it('custom heritages linked to the custom ancestry show in its heritage list', () => {
        upsertCustomDefinition('heritages', { id: 'custom:ember-line', name: 'Ember Line', description: '', traits: [], effects: [], ancestry: 'Glimmerkin' });
        expect(getHeritagesForAncestry(ANCESTRY_ID).map(h => h.id)).toContain('custom:ember-line');
    });
});

describe('custom origins: values on the sheet after recalculateCharacter', () => {
    it('ancestry: HP, speed, size, boosts and flaw, languages, special effect', () => {
        const c = recalculateCharacter(build(1));
        // dex: 10 +2 (ancestry) +2 (class) +2 (free) = 16; con 10 +2 +2 = 14 (free pick) ; wis 10 -2 +2 = 10; cha: ancestry free pick +2
        expect(c.abilityScores.dex).toBe(16 + 0 - 0 + 0);
        expect(c.abilityScores.wis).toBe(10);
        expect(c.abilityScores.int).toBe(14); // background choice + free
        expect(c.abilityScores.str).toBe(12); // background free boost
        expect(c.abilityScores.cha).toBe(12);
        // HP: ancestry 6 + (class 10 + con mod) x level
        const conMod = Math.floor((c.abilityScores.con - 10) / 2);
        expect(c.hitPoints.max).toBe(6 + (10 + conMod) * 1);
        expect(c.speed.land ?? c.speed).toBeTruthy();
        expect(JSON.stringify(c.languages)).toMatch(/elven/i);
    });

    it('class: saves, perception, weapon/armor ranks, class DC, key ability, skills', () => {
        const c = recalculateCharacter(build(1));
        expect(c.saves.fortitude).toBe('expert');
        expect(c.saves.reflex).toBe('trained');
        expect(c.perception).toBe('trained');
        expect(c.weaponProficiencies.find(p => p.category === 'martial')?.proficiency).toBe('trained');
        expect(c.armorProficiencies.find(p => p.category === 'medium')?.proficiency).toBe('trained');
        expect(c.armorProficiencies.find(p => p.category === 'heavy')).toBeUndefined();
        expect(c.classDCProficiency).toBe('trained');
        expect(c.classKeyAbility).toBe('dex');
        expect(c.skills.find(s => s.name === 'Athletics')?.proficiency).toBe('trained');
        expect(c.skills.find(s => s.name === 'Occultism')?.proficiency).toBe('trained');
    });

    it('class features and assigned specials apply from their level, and go away when the level drops', () => {
        const low = recalculateCharacter(build(2));
        expect(low.saves.reflex).toBe('trained');
        expect(JSON.stringify(low.resistances ?? [])).not.toMatch(/fire/i);
        const high = recalculateCharacter({ ...low, level: 3 });
        expect(high.saves.reflex).toBe('expert');
        expect(JSON.stringify(high.resistances ?? [])).toMatch(/fire/i);
        const back = recalculateCharacter({ ...high, level: 1 });
        expect(back.saves.reflex).toBe('trained');
        expect(JSON.stringify(back.resistances ?? [])).not.toMatch(/fire/i);
    });

    it('spell slots come from the custom class table', () => {
        expect(calculateSpellSlots(CLASS_ID, 1)).toEqual({ 1: { max: 2, used: 0 } });
        expect(calculateSpellSlots(CLASS_ID, 3)).toEqual({ 1: { max: 3, used: 0 }, 2: { max: 2, used: 0 } });
    });

    it('feat levels come from the class definition', () => {
        const cls = classes.find(c => c.id === CLASS_ID)!;
        expect(cls.classFeatLevels).toEqual([1, 3, 5]);
        expect(cls.additionalSkills).toBe(2);
    });
});

describe('custom origins: sanitize, export / import', () => {
    it('sanitizers clamp values and reject definitions without a custom id', () => {
        expect(sanitizeCustomAncestry({ id: 'x', name: 'Bad' }, sanitizeCustomEffect)).toBeNull();
        const a = sanitizeCustomAncestry({ id: 'custom:a', name: 'A', hp: 500, freeBoosts: 9, boosts: ['str', 'dex', 'con'], flaws: ['int', 'wis'], size: 'colossal' }, sanitizeCustomEffect)!;
        expect([a.hp, a.freeBoosts, a.boosts.length, a.flaws.length, a.size]).toEqual([99, 2, 2, 1, 'medium']);
        const c = sanitizeCustomClass({ id: 'custom:c', name: 'C', keyAbilities: [], perception: 'mythic' }, sanitizeCustomEffect)!;
        expect(c.keyAbilities).toEqual(['str']);
        expect(c.perception).toBe('trained');
        expect(sanitizeCustomPack({ ancestries: [{ id: 'nope', name: 'x' }] }).rejected).toBe(1);
    });

    it('round trips through export / import and bundles with the character', () => {
        const json = exportCustomPackJson();
        setCustomPack(emptyCustomPack());
        expect(classes.some(c => c.id === CLASS_ID)).toBe(false);
        expect(importCustomPackJson(json).ok).toBe(true);
        expect(classes.some(c => c.id === CLASS_ID)).toBe(true);
        expect(ancestries.some(a => a.id === ANCESTRY_ID)).toBe(true);
        const used = collectCustomDefinitionsUsed(build());
        expect(used.ancestries?.[0].id).toBe(ANCESTRY_ID);
        expect(used.classes?.[0].id).toBe(CLASS_ID);
        expect(used.specials?.map(s => s.id).sort()).toEqual(['custom:glow', 'custom:spark']);
        expect(used.backgrounds?.[0].id).toBe(BACKGROUND_ID);
    });
});

void upsertCustomClass;

it('un talento mancante conserva le scelte e riprende il bonus solo dal suo livello', () => {
    const feat = sanitizeCustomFeat({ id: 'custom:vigor', name: 'Vigor', effects: [
        { kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: 7, minLevel: 3 },
    ] })!;
    upsertCustomDefinition('feats', feat);
    const c = build(3);
    c.feats = [{ featId: feat.id, level: 1, source: 'bonus', choices: ['a'] }];
    const before = recalculateCharacter(c);
    const json = exportCustomPackJson();
    removeCustomDefinition('feats', feat.id);
    const missing = recalculateCharacter(before);
    expect(missing.hitPoints.max).toBe(before.hitPoints.max - 7);
    expect(importCustomPackJson(json).ok).toBe(true);
    const low = recalculateCharacter({ ...missing, level: 2 });
    expect(low.hitPoints.max).toBe(recalculateCharacter(build(2)).hitPoints.max);
    const restored = recalculateCharacter({ ...low, level: 3 });
    expect(restored.hitPoints.max).toBe(before.hitPoints.max);
    expect(restored.feats).toContainEqual(expect.objectContaining({ featId: feat.id, choices: ['a'] }));
});

it('rimuovere origini e classe sospende le concessioni senza perdere le scelte', () => {
    const before = recalculateCharacter(build(3));
    const backup = exportCustomPackJson();
    setCustomPack(emptyCustomPack());
    const missing = recalculateCharacter(before);
    expect.soft(missing.abilityBoosts).toEqual(before.abilityBoosts);
    expect.soft(missing.abilityScores).toMatchObject({ str: 10, dex: 12, con: 12, cha: 10, int: 12 });
    expect.soft(missing.armorClass.proficiency).toBe('untrained');
    expect.soft(missing.hitPoints.max).toBe(3);
    expect.soft(missing.speed.land).not.toBe(30);
    expect.soft(missing.skills.find(s => s.name === 'Occultism')?.proficiency).toBe('untrained');
    expect.soft(missing.resistances?.some(r => r.value === 5)).toBeFalsy();
    importCustomPackJson(backup);
    const restored = recalculateCharacter(missing);
    expect(restored.abilityScores).toEqual(before.abilityScores);
    expect(restored.hitPoints.max).toBe(before.hitPoints.max);
    expect(restored.armorClass.proficiency).toBe(before.armorClass.proficiency);
    expect(restored.speed).toEqual(before.speed);
});

it('background mancante sospende il talento concesso e i suoi effetti', () => {
    upsertCustomDefinition('backgrounds', { ...background(), featId: 'toughness' });
    const before = recalculateCharacter(build(3));
    const backup = exportCustomPackJson();
    expect(before.feats?.some(f => f.featId === 'toughness')).toBe(true);
    setCustomPack({ ...emptyCustomPack(), classes: [warden()], ancestries: [ancestry()] });
    const missing = recalculateCharacter(before);
    expect(missing.hitPoints.max).toBe(before.hitPoints.max - 3);
    importCustomPackJson(backup);
    expect(recalculateCharacter(missing).hitPoints.max).toBe(before.hitPoints.max);
});
