import { expect, it } from 'vitest';
import { getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createAnimalCompanion } from '../data/pets';
import { calculateCompanionStats, isAnimalCompanionPet } from './petStats';
import { migrateFeatIds } from './archetypeDedication';
import { createEmptyCharacter, type Character } from '../types';
import { checkSlotFeatPrerequisites, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from './featOffers';

function ranger(...ids: string[]): Character {
    return {
        ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Ranger')!,
        feats: ids.map(featId => ({ featId, level: getFeatById(featId)!.level, source: 'class' })),
    };
}

function check(id: string, c: Character) {
    return checkSlotFeatPrerequisites(getFeatById(id)!, c, c);
}

function animal(type: string, flags = {}) {
    const pet = createAnimalCompanion('Test', type, 12);
    if (!isAnimalCompanionPet(pet)) throw new Error(type);
    return { ...pet, data: { ...pet.data, ...flags } };
}

it('nel piano senza carta il Ranger può scegliere Companion’s Cry e Side by Side con le due fonti mancanti', () => {
    for (const [source, id, level] of [
        ['demon-hunting-companion', "companion's-cry", 6],
        ['demon-hunting-companion', 'side-by-side-ranger', 12],
        ['apocalypse-rider-dedication', 'side-by-side-ranger', 14],
    ] as const) {
        const c = source === 'demon-hunting-companion' ? ranger('wylderheart-dedication', source) : ranger(source);
        const offered = getSlotFeats(getFeats(), { character: c, classId: c.classId, category: 'class', level });
        const feat = offered.find(f => f.id === id)!;
        expect(feat, id).toBeDefined();
        const result = checkSlotFeatPrerequisites(feat, c, getPrerequisiteCharacter(c, level)!);
        expect.soft(isSlotFeatSelectable(feat, {
            ownedFeatIds: new Set(), aboveSlotLevel: feat.level > level, prerequisitesMet: result.met,
        }), source + ' ' + result.unmet).toBe(true);
    }
});

it('le fonti del catalogo valgono solo se effettive, con ID o slug e anche prima di creare la carta', () => {
    for (const [slug, parent] of [
        ['animal-companion'], ['animal-companion-ranger'], ["commander's-companion"], ['faithful-steed'],
        ['beastmaster-dedication'], ['additional-companion', 'beastmaster-dedication'],
        ['animal-trainer-dedication'], ['cavalier-dedication'], ['drake-rider-dedication'],
        ['mammoth-lord-dedication'], ['unicorn-rider-dedication'], ['spirit-companion', 'rivethun-involutionist-dedication'],
        ['demon-hunting-companion', 'wylderheart-dedication'], ['apocalypse-rider-dedication'],
    ]) {
        const raw = ranger(...(parent ? [parent] : []), getFeatById(slug)!.rawId!);
        for (const c of [raw, migrateFeatIds(raw)]) {
            expect.soft(check('side-by-side-ranger', c).met, slug).toBe(true);
            if (!slug.startsWith('animal-companion')) {
                expect(check('mature-animal-companion-ranger', c).unmet).toContain('Animal Companion');
            }
            const inactive = { ...c, feats: c.feats.map(f => ({ ...f, slotType: 'archetype' as const })),
                variantRules: { ...c.variantRules, freeArchetype: false } };
            expect(check('side-by-side-ranger', inactive).met, slug).toBe(false);
            expect(check('side-by-side-ranger', { ...c, level: 12, feats: c.feats.map(f => ({ ...f, level: 14 })) }).met, slug).toBe(false);
            if (parent) expect(check('side-by-side-ranger', { ...c, feats: c.feats.slice(1) }).met, slug).toBe(false);
        }
    }
    const druid = { ...ranger(), classId: getClassIdByName('Druid')!, classSpecializationId: 'order_animal' };
    expect(check('side-by-side-ranger', druid).met).toBe(true);
    // A custom slot can grant Additional Companion independently of the two archetypes.
    const extra = ranger('additional-companion');
    expect(check('side-by-side-ranger', { ...extra, feats: [{ ...extra.feats[0], customSlot: true }] }).met).toBe(true);
    for (const id of ['wylderheart-dedication', 'dragon-grip', 'rough-rider', 'undead-master-dedication',
        'corgi-mount', 'beast-lord-dedication', 'bonded-animal', 'swarmkeeper-dedication', 'prototype-companion']) {
        expect(check('side-by-side-ranger', ranger(id)).met, id).toBe(false);
    }
    const future = { ...ranger('apocalypse-rider-dedication'), level: 6, pets: [animal('horse')] };
    expect.soft(check("companion's-cry", future).met).toBe(false);
});

it('Undead Master applica solo i suoi talenti aggiuntivi al compagno non morto', () => {
    for (const c of [ranger('undead-master-dedication'), ranger('undead-master-dedication', 'additional-companion')]) {
        expect.soft(check('side-by-side-ranger', c).met).toBe(false);
        expect.soft(check("companion's-cry", { ...c, level: 4 }).met).toBe(false);
        expect.soft(check("companion's-cry", { ...c, level: 6 }).met).toBe(true);
    }
});

it('Chorus Companion usa lo stadio della carta anche per animali addestrati e megafauna', () => {
    for (const [source, mature, pet] of [
        ['animal-trainer-dedication', 'mature-trained-companion', animal('horse', { trainedAnimal: true })],
        ['mammoth-lord-dedication', 'mature-megafauna-companion', animal('elephant', { megafauna: true })],
        ['beastmaster-dedication', 'mature-beastmaster-companion', animal('horse')],
    ] as const) {
        const bard = {
            ...ranger(source, mature), level: 12, classId: getClassIdByName('Bard')!,
            classSpecializationId: 'muse_zoophonia', pets: [pet],
        };
        const raw = { ...bard, feats: bard.feats.map(f => ({ ...f, featId: getFeatById(f.featId)!.rawId! })) };
        for (const c of [raw, migrateFeatIds(raw)]) {
            expect(calculateCompanionStats(pet, c)?.stage).toBe('mature');
            expect.soft(check('chorus-companion', c).met, source).toBe(true);
            expect.soft(check('chorus-companion', { ...c, pets: [] }).met, source).toBe(true);
            expect.soft(check('chorus-companion', { ...c, pets: [], feats: c.feats.slice(1) }).met, source).toBe(false);
            expect(check('chorus-companion', { ...c, pets: [], feats: c.feats.slice(0, 1) }).met).toBe(false);
            expect(check('incredible-companion-ranger', c).unmet).toContain('Mature Animal Companion');
            const future = { ...c, feats: [c.feats[0], { ...c.feats[1], level: 14 }] };
            expect(check('chorus-companion', future).unmet).toContain('mature animal companion');
            expect(check('chorus-companion', { ...future, pets: [] }).unmet).toContain('mature animal companion');
            if (source !== 'beastmaster-dedication') {
                expect(check('chorus-companion', { ...c, feats: c.feats.slice(1) }).met).toBe(false);
                expect(check('chorus-companion', { ...c, pets: [animal('horse')] }).met).toBe(false);
            }
        }
    }
});

it('Fell Rider e i requisiti generici accettano Beastmaster, quelli nominali no', () => {
    const beastmaster = {
        ...ranger('beastmaster-dedication'), level: 9, pets: [animal('horse')],
    };
    const generic = getFeats().filter(f => f.prerequisites.some(p => p === 'animal companion' || p === 'an animal companion'));
    expect(generic).toHaveLength(6);
    for (const c of [beastmaster, { ...beastmaster, pets: [] }, ranger('wdmUH6hdat7jpEWt')]) {
        expect.soft(check('fell-rider', c).met).toBe(true);
        expect(check('mature-animal-companion-ranger', c).unmet).toContain('Animal Companion');
        for (const f of generic) {
            const result = check(f.id, c);
            expect.soft([...(result.unmet ?? []), ...(result.warnings ?? [])], f.id)
                .not.toContain(f.id === 'fell-rider' ? 'animal companion' : 'an animal companion');
        }
    }
    for (const source of ['animal-trainer-dedication', 'mammoth-lord-dedication', 'cavalier-dedication', 'faithful-steed']) {
        expect.soft(check('fell-rider', ranger(source)).met, source).toBe(true);
    }
    for (const c of [ranger(), ranger('incredible-construct-companion'), ranger('familiar'),
        { ...ranger(), pets: [animal('horse', { trainedAnimal: true })] },
        { ...beastmaster, pets: [], feats: [{ ...beastmaster.feats[0], level: 10 }] }]) {
        for (const f of generic) {
            expect.soft(check(f.id, c).unmet ?? [], f.id).toContain(f.id === 'fell-rider' ? 'animal companion' : 'an animal companion');
        }
    }
});

it('al 6° offre Mature e al 14° Stealthy solo con Camouflage, anche dopo la migrazione', () => {
    for (const id of ['animal-companion-ranger', '1JnERVwnPtX620f2']) {
        const c = ranger(id);
        expect.soft(check('mature-animal-companion-ranger', { ...c, level: 6 }).met).toBe(true);
        expect.soft(check('stealthy-companion', c).unmet).toEqual(['Camouflage']);
        expect.soft(check('stealthy-companion', { ...ranger(id, 'camouflage'), level: 14 }).met).toBe(true);
        const future = { ...c, level: 6, feats: [{ ...c.feats[0], level: 8 }] };
        expect(check('mature-animal-companion-ranger', future).met).toBe(false);
        expect(check('mature-animal-companion-ranger', {
            ...c, feats: [{ ...c.feats[0], slotType: 'archetype' }],
            variantRules: { ...c.variantRules, freeArchetype: false },
        }).met).toBe(false);
        expect(check('incredible-companion-ranger', c).unmet).toContain('Mature Animal Companion');
        expect(check('specialized-companion-ranger', ranger(id, 'mature-animal-companion-ranger')).unmet).toContain('Incredible Companion');
    }
});

it('ogni requisito letterale della serie richiede il talento giusto, senza confondere il costrutto', () => {
    const series = [
        ['animal companion', 8, ['animal-companion-ranger', 'animal-companion']],
        ['mature animal companion', 3, ['mature-animal-companion-ranger', 'mature-animal-companion-druid']],
        ['incredible companion', 5, ['incredible-companion-ranger', 'incredible-companion-druid']],
    ] as const;
    for (const [name, count, ids] of series) {
        const targets = getFeats().filter(f => f.prerequisites.some(p => p.toLowerCase() === name));
        expect(targets).toHaveLength(count);
        for (const target of targets) {
            const p = target.prerequisites.find(s => s.toLowerCase() === name)!;
            const construct = target.id === 'paragon-companion';
            const wrong = construct ? ids[0] : 'incredible-construct-companion';
            expect.soft(check(target.id, ranger(wrong)).unmet ?? [], target.id).toContain(p);
            for (const slug of construct ? ['incredible-construct-companion'] : ids) {
                for (const id of [slug, getFeatById(slug)!.rawId!]) {
                    // Chorus requires an actual source as well as a mature stage.
                    const c = target.id === 'chorus-companion' ? ranger('animal-companion-ranger', id) : ranger(id);
                    const result = check(target.id, c);
                    expect.soft([...(result.unmet ?? []), ...(result.warnings ?? [])], target.id).not.toContain(p);
                }
            }
        }
    }
});
