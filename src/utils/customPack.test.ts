import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import type { CustomFeat } from '../types/customPack';
import { getFeatById, getFeats, getBackgrounds, getHeritageById as loaderHeritageById } from '../data/pf2e-loader';
import { getHeritagesForAncestry, getVersatileHeritages, getHeritageById, ancestries } from '../data';
import { getClassIdByName, getSpecializationById, getSpecializationsForClass } from '../data/classSpecializations';
import { isFeatAvailableForCharacter } from './featAvailability';
import { recalculateCharacter } from './characterRecalculator';
import { absorbBundledCustomDefinitions, withUsedCustomDefinitions } from './characterExport';
import {
    CUSTOM_PACK_STORAGE_KEY, emptyCustomPack, exportCustomPackJson, getCustomFeatById, getCustomFeats, getCustomPack, getUnmetCustomRequirements,
    importCustomPackJson, makeCustomId, mergeCustomPackSubset, removeCustomDefinition, resetCustomPackCache, setCustomPack, upsertCustomDefinition,
} from './customPack';

const mkFeat = (over: Partial<CustomFeat> & { name: string }): CustomFeat => ({
    id: makeCustomId(over.name), description: 'Does a thing.', traits: [], effects: [], actionType: 'passive', level: 1, timesTakable: 1, requirements: [], ...over,
});

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom pack store', () => {
    it('persists to localStorage, survives a cache reset and tolerates corrupt storage', () => {
        upsertCustomDefinition('feats', mkFeat({ name: 'My Feat' }));
        expect(JSON.parse(localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!).feats).toHaveLength(1);
        resetCustomPackCache();
        expect(getCustomFeats().map(f => f.id)).toEqual(['custom:my-feat']);
        localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, '{not json');
        resetCustomPackCache();
        expect(getCustomPack()).toEqual(emptyCustomPack());
    });

    it('upsert replaces by id, remove deletes, ids stay unique', () => {
        upsertCustomDefinition('feats', mkFeat({ name: 'A' }));
        upsertCustomDefinition('feats', { ...mkFeat({ name: 'A' }), id: 'custom:a', description: 'v2' });
        expect(getCustomFeats()).toHaveLength(1);
        expect(getCustomFeatById('custom:a')?.description).toBe('v2');
        expect(makeCustomId('A')).toBe('custom:a-2');
        removeCustomDefinition('feats', 'custom:a');
        expect(getCustomFeats()).toHaveLength(0);
    });

    it('export/import merges by id, validates and drops invalid entries', () => {
        upsertCustomDefinition('feats', mkFeat({ name: 'Keep', effects: [{ kind: 'bonus', target: 'ac', bonusType: 'item', value: 1 }] }));
        const json = exportCustomPackJson();
        setCustomPack(emptyCustomPack());
        const res = importCustomPackJson(json);
        expect(res).toMatchObject({ ok: true, added: 1, updated: 0 });
        expect(getCustomFeatById('custom:keep')?.effects).toHaveLength(1);
        expect(importCustomPackJson(json)).toMatchObject({ added: 0, updated: 1 });
        expect(importCustomPackJson('nope').ok).toBe(false);
        expect(importCustomPackJson(JSON.stringify({ type: 'something-else' })).error).toBe('not-a-custom-pack');
        const bad = JSON.stringify({ type: 'pf2e-custom-pack', feats: [{ id: 'no-prefix', name: 'x' }, { id: 'custom:ok', name: 'Ok', effects: [{ kind: 'bogus' }, { kind: 'language', language: 'Elven' }] }] });
        const r = importCustomPackJson(bad);
        expect(r).toMatchObject({ added: 1, rejected: 1 });
        expect(getCustomFeatById('custom:ok')?.effects).toEqual([{ kind: 'language', language: 'Elven' }]);
    });

    it('a character export carries the definitions it uses and importing absorbs them without overwriting local ones', () => {
        upsertCustomDefinition('feats', mkFeat({ name: 'Used' }));
        upsertCustomDefinition('feats', mkFeat({ name: 'Unused' }));
        const c = { ...createEmptyCharacter(), feats: [{ featId: 'custom:used', level: 1, source: 'general' as const }] };
        const exported = withUsedCustomDefinitions(c) as ReturnType<typeof withUsedCustomDefinitions>;
        expect((exported as { customPack?: { feats?: unknown[] } }).customPack?.feats).toHaveLength(1);
        // On another device: empty pack
        setCustomPack(emptyCustomPack());
        const imported = absorbBundledCustomDefinitions(JSON.parse(JSON.stringify(exported)));
        expect('customPack' in imported).toBe(false);
        expect(getCustomFeats().map(f => f.id)).toEqual(['custom:used']);
        // A local edit wins over the bundled copy
        upsertCustomDefinition('feats', { ...getCustomFeatById('custom:used')!, description: 'local edit' });
        absorbBundledCustomDefinitions(JSON.parse(JSON.stringify(exported)));
        expect(getCustomFeatById('custom:used')?.description).toBe('local edit');
        // No custom definitions used: nothing is added to the export
        expect('customPack' in withUsedCustomDefinitions(createEmptyCharacter())).toBe(false);
    });
});

describe('custom feats in the feat lists (pickers read getFeats)', () => {
    it('aggiorna i PF a scheda aperta cambiando ripetibilità e requisito nel pacchetto', () => {
        const feat = mkFeat({ name: 'Stamina', traits: ['Archetype'],
            effects: [{ kind: 'bonus', target: 'max-hp', bonusType: 'untyped', value: 10 }] });
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20 });
        upsertCustomDefinition('feats', feat);
        const c = recalculateCharacter({ ...base, feats: [2, 4].map(level => ({ featId: feat.id, level, source: 'class' })) });
        const hp = () => recalculateCharacter({ ...c }).hitPoints.max - base.hitPoints.max;
        expect(hp()).toBe(10);
        upsertCustomDefinition('feats', { ...feat, timesTakable: 3 });
        expect(hp()).toBe(20);
        upsertCustomDefinition('feats', { ...feat, requirements: [{ type: 'feat', featName: 'Pirate Dedication' }] });
        expect(hp()).toBe(0);
        upsertCustomDefinition('feats', feat);
        expect(hp()).toBe(10);
    });

    it('is resolvable by id and the list refreshes when the pack changes', () => {
        const before = getFeats().length;
        upsertCustomDefinition('feats', mkFeat({ name: 'Brand New', traits: ['General'] }));
        expect(getFeats()).toHaveLength(before + 1);
        expect(getFeatById('custom:brand-new')?.name).toBe('Brand New');
        removeCustomDefinition('feats', 'custom:brand-new');
        expect(getFeatById('custom:brand-new')).toBeUndefined();
        expect(getFeats()).toHaveLength(before);
    });

    it('derives the feat type from the traits', () => {
        const dwarf = ancestries.find(a => a.name === 'Dwarf')!.name;
        setCustomPack({
            ...emptyCustomPack(),
            feats: [
                mkFeat({ name: 'Fighter Trick', traits: ['Fighter', 'Flourish'] }),
                mkFeat({ name: 'Stone Thing', traits: [dwarf] }),
                mkFeat({ name: 'Cool Dedication', traits: ['Dedication', 'Archetype'] }),
                mkFeat({ name: 'Cool Move', traits: ['Archetype'], requirements: [{ type: 'feat', featName: 'Cool Dedication' }] }),
                mkFeat({ name: 'Skill Trick', traits: ['General', 'Skill'] }),
                mkFeat({ name: 'Plain General', traits: ['General'] }),
                mkFeat({ name: 'Forced', traits: ['Fighter'], category: 'general' }),
            ],
        });
        const cat = (id: string) => getFeatById(id)?.category;
        expect(cat('custom:fighter-trick')).toBe('class');
        expect(cat('custom:stone-thing')).toBe('ancestry');
        expect(cat('custom:cool-dedication')).toBe('archetype');
        expect(cat('custom:cool-move')).toBe('archetype');
        expect(cat('custom:skill-trick')).toBe('skill');
        expect(cat('custom:plain-general')).toBe('general');
        expect(cat('custom:forced')).toBe('general');
        // Class feat: the class trait is what the class picker filters on
        expect(getFeatById('custom:fighter-trick')!.traits).toContain('fighter');
        expect(getFeatById('custom:cool-move')!.prerequisites).toEqual(['Cool Dedication']);
    });

    it('archetype feat needs the dedication; level and times-selectable are respected', () => {
        setCustomPack({
            ...emptyCustomPack(),
            feats: [
                mkFeat({ name: 'Cool Dedication', traits: ['Dedication', 'Archetype'], level: 2 }),
                mkFeat({ name: 'Cool Move', traits: ['Archetype'], level: 4, requirements: [{ type: 'feat', featName: 'Cool Dedication' }] }),
                mkFeat({ name: 'Twice', traits: ['General'], timesTakable: 2 }),
                mkFeat({ name: 'Many', traits: ['General'], timesTakable: 0 }),
            ],
        });
        const c = createEmptyCharacter();
        const move = getFeatById('custom:cool-move')!;
        expect(isFeatAvailableForCharacter(c, move, 4)).toMatchObject({ available: false, reason: 'missing-dedication' });
        const withDed = { ...c, archetypeDedications: { cool: { dedicationLevel: 2, featsCount: 1 } } };
        expect(isFeatAvailableForCharacter(withDed, move, 4).available).toBe(true);
        expect(getFeatById('custom:cool-move')!.level).toBe(4);

        const take = (id: string, n: number) => ({ ...c, feats: Array.from({ length: n }, () => ({ featId: id, level: 1, source: 'general' as const })) });
        const twice = getFeatById('custom:twice')!;
        expect(isFeatAvailableForCharacter(take('custom:twice', 1), twice, 1).available).toBe(true);
        expect(isFeatAvailableForCharacter(take('custom:twice', 2), twice, 1)).toMatchObject({ available: false, reason: 'taken' });
        const many = getFeatById('custom:many')!;
        expect(many.maxTakable).toBeNull();
        expect(isFeatAvailableForCharacter(take('custom:many', 5), many, 1).available).toBe(true);
    });

    it('structured requirements are checked against the character', () => {
        const c = { ...createEmptyCharacter(), abilityScores: { str: 14, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, skills: [{ name: 'Athletics', ability: 'str' as const, proficiency: 'trained' as const }] };
        const unmet = getUnmetCustomRequirements(c, [
            { type: 'ability', ability: 'str', score: 14 }, { type: 'ability', ability: 'dex', score: 14 },
            { type: 'proficiency', skill: 'Athletics', rank: 'expert' }, { type: 'proficiency', skill: 'Athletics', rank: 'trained' },
            { type: 'special', text: 'GM approval' },
        ]);
        expect(unmet).toEqual([{ type: 'ability', ability: 'dex', score: 14 }, { type: 'proficiency', skill: 'Athletics', rank: 'expert' }]);
    });
});

describe('custom heritages, backgrounds and specials in their pickers', () => {
    it('heritage shows up for its ancestry (or as versatile) in the heritage picker functions', () => {
        const human = ancestries.find(a => a.name === 'Human')!;
        setCustomPack({
            ...emptyCustomPack(),
            heritages: [
                { id: 'custom:h1', name: 'Tall Human', description: '', traits: [], effects: [], ancestry: 'Human' },
                { id: 'custom:h2', name: 'Any Folk', description: '', traits: [], effects: [] },
            ],
        });
        expect(getHeritagesForAncestry(human.id).map(h => h.id)).toContain('custom:h1');
        expect(getHeritagesForAncestry(human.id).map(h => h.id)).not.toContain('custom:h2');
        expect(getVersatileHeritages().map(h => h.id)).toContain('custom:h2');
        expect(getHeritageById('custom:h1')?.name).toBe('Tall Human');
        expect(loaderHeritageById('custom:h2')?.name).toBe('Any Folk');
        removeCustomDefinition('heritages', 'custom:h1');
        expect(getHeritagesForAncestry(human.id).map(h => h.id)).not.toContain('custom:h1');
    });

    it('background appears in the loader list', () => {
        setCustomPack({ ...emptyCustomPack(), backgrounds: [{ id: 'custom:b1', name: 'Wanderer', description: '', traits: [], effects: [], skills: ['survival'], lore: 'Road Lore', boosts: ['con', 'wis'] }] });
        const b = getBackgrounds().find(x => x.id === 'custom:b1')!;
        expect(b.trainedSkills).toEqual(['survival']);
        expect(b.trainedLore).toBe('Road Lore');
    });

    it('subclass-type special is offered in the class specialization list; unsupported types are not', () => {
        const rogue = getClassIdByName('Rogue')!;
        setCustomPack({
            ...emptyCustomPack(),
            specials: [
                { id: 'custom:rr', name: 'Bandit', description: '', traits: [], effects: [], specialType: 'Rogue Racket', level: 1 },
                { id: 'custom:mc', name: 'Calling', description: '', traits: [], effects: [], specialType: 'Mythic Calling', level: 1 },
                { id: 'custom:un', name: 'Loose', description: '', traits: [], effects: [], specialType: 'Unassigned', level: 3 },
            ],
        });
        const ids = getSpecializationsForClass(rogue).flatMap(t => t.options).map(o => o.id);
        expect(ids).toContain('custom:rr');
        expect(ids).not.toContain('custom:mc');
        expect(getSpecializationById('custom:rr')?.name).toBe('Bandit');
        expect(getSpecializationById('custom:mc')).toBeNull();
        // Unassigned: an owned "bonus" entry, not in any feat picker category
        expect(getFeatById('custom:un')).toMatchObject({ category: 'bonus', level: 3 });
        removeCustomDefinition('specials', 'custom:rr');
        expect(getSpecializationsForClass(rogue).flatMap(t => t.options).map(o => o.id)).not.toContain('custom:rr');
    });
});
