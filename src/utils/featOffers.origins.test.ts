import { expect, it } from 'vitest';
import { ancestries, getFeatById, getHeritages } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { createEmptyCharacter, type Character } from '../types';
import { checkSlotFeatPrerequisites, getSlotFeats } from './featOffers';
import { getSetAsideFeats } from './ignoredFeats';

const fey = ['fey-influence', 'fey-ascension', 'drain-emotion', 'cannibalize-magic', 'eldritch-calm', 'glamour', 'fey-transcendence'];
const plant = ['caustic-nectar', 'wilderness-born', 'quick-root', 'grow-tool', 'pollinate', 'unfettered-growth', 'irresistible-bloom', 'one-with-the-wild', 'potent-nectar'];
const ardande = ['flowering-path', 'wood-ward'];
const feat = (id: string) => getFeatById(id)!;
const offered = (ancestry: string, ids: string[], heritage?: string, level = 20) => {
    const ancestryId = ancestries.find(a => a.name === ancestry)!.id;
    const heritageId = heritage && getHeritages().find(h => h.name === heritage)!.id;
    const character = { ...createEmptyCharacter(), level, ancestryId, heritageId };
    return getSlotFeats(ids.map(feat), { character, ancestryId, heritageId, level, category: 'ancestry' }).map(f => f.id);
};
it('Fey Influence e seguito sono talenti di ogni stirpe dal livello indicato', () => {
    expect(offered('Human', fey)).toEqual(fey);
    expect(offered('Leshy', fey, undefined, 4)).toEqual([]);
    expect(offered('Leshy', fey, undefined, 5)).toEqual(['fey-influence']);
});
it('Eldritch Calm richiede Fey Influence (Impossible Lands p. 128, AoN 4051)', () => {
    const c: Character = { ...createEmptyCharacter(), level: 13 };
    expect(checkSlotFeatPrerequisites(feat('eldritch-calm'), c, c).met).toBe(false);
    for (const featId of ['fey-influence', feat('fey-influence').rawId!]) {
        const withFey: Character = { ...c, feats: [{ featId, level: 5, source: 'ancestry' }] };
        expect(checkSlotFeatPrerequisites(feat('eldritch-calm'), withFey, withFey).met).toBe(true);
    }
});
it('i tratti pianta e ardande aprono la serie di Severed at the Root', () => {
    expect(offered('Leshy', plant)).toEqual(plant);
    expect(offered('Human', plant, 'Ardande')).toEqual(plant);
    expect(offered('Human', plant)).toEqual([]);
});
it.each([['one-with-the-wild', 'wilderness-born'], ['potent-nectar', 'caustic-nectar']])('%s chiede solo il talento precedente', (id, prerequisite) => {
    const ancestryId = ancestries.find(a => a.name === 'Human')!.id;
    const c: Character = { ...createEmptyCharacter(), level: 17, ancestryId,
        feats: [{ featId: feat(prerequisite).rawId!, level: 1, source: 'ancestry' }] };
    expect(getSlotFeats([feat(id)], { character: c, ancestryId, level: c.level, category: 'ancestry' })).toEqual([feat(id)]);
    expect(checkSlotFeatPrerequisites(feat(id), c, c).met).toBe(true);
});
it('Intrattenere vale per i talenti di abilità, non per le Dedizioni', () => {
    for (const featId of ['versatile-performance', feat('versatile-performance').rawId!]) {
        const c: Character = { ...createEmptyCharacter(), level: 2, feats: [{ featId, level: 1, source: 'class' }],
            skills: [{ name: 'Performance', proficiency: 'trained', ability: 'cha' }, { name: 'Athletics', proficiency: 'trained', ability: 'str' }] };
        for (const id of ['pirate-dedication', 'ulfen-guard-dedication']) expect.soft(checkSlotFeatPrerequisites(feat(id), c, c).met, id).toBe(false);
        expect(checkSlotFeatPrerequisites(feat('intimidating-glare'), c, c).met).toBe(true);
        const agent = feat('alkenstar-agent-dedication');
        expect(checkSlotFeatPrerequisites(agent, c, c).met).toBe(false);
        const trained: Character = { ...c, skills: [...c.skills, { name: 'Deception', proficiency: 'trained', ability: 'cha' }] };
        expect(checkSlotFeatPrerequisites(agent, trained, trained)).toMatchObject({ met: true, warnings: ['at least one firearm'] });
    }
});
it('il Bardo Polimata può prendere Seasoned Command con Intrattenere maestro anche senza il tratto skill sul talento', () => {
    const command = feat('seasoned-command');
    const bard: Character = { ...createEmptyCharacter(), level: 7, classId: getClassIdByName('Bard')!, classSpecializationId: 'muse_polymath',
        feats: [{ featId: 'versatile-performance', level: 1, source: 'class' }],
        skills: [{ name: 'Performance', proficiency: 'master', ability: 'cha' }] };
    const expert: Character = { ...bard, skills: [{ name: 'Performance', proficiency: 'expert', ability: 'cha' }] };
    expect(checkSlotFeatPrerequisites(command, expert, expert).met).toBe(false);
    expect(checkSlotFeatPrerequisites(command, bard, bard).met).toBe(true);
});
it('il retaggio dello yaksha concede il tratto pianta ma non i talenti ardande', () => {
    expect(offered('Yaksha', ardande, 'Respite of Loam and Leaf')).toEqual([]);
    expect(offered('Yaksha', plant, 'Respite of Loam and Leaf')).toEqual(plant);
    expect(offered('Human', ardande, 'Ardande')).toEqual(ardande);
});
it('Surface Rush è disponibile con Marine Marauder e resta in gioco', () => {
    const classId = getClassIdByName('Fighter')!;
    const c: Character = { ...createEmptyCharacter(), classId, level: 4,
        archetypeDedications: { 'marine marauder': { dedicationLevel: 2, featsCount: 0 } },
        feats: [{ featId: 'marine-marauder-dedication', level: 2, source: 'class' }] };
    const f = feat('surface-rush');
    expect(getSlotFeats([f], { category: 'class', character: c, classId, level: 4 })).toEqual([f]);
    expect(checkSlotFeatPrerequisites(f, c, c).met).toBe(true);
    expect(getSetAsideFeats({ ...c, feats: [...c.feats, { featId: f.rawId!, level: 4, source: 'class' }] })).toEqual([]);
});
it('Munitions Master avvisa un Liturgista senza bloccare la scelta', () => {
    const classId = getClassIdByName('Animist')!;
    const spec = getSpecializationsForClass(classId).flatMap(s => s.options).find(o => o.name === 'Liturgist')!;
    const c = { ...createEmptyCharacter(), classId, level: 2, classSpecializationId: spec.id };
    expect(checkSlotFeatPrerequisites(feat('munitions-master-dedication'), c, c)).toMatchObject({ met: true, warnings: ['light mortar innovation'] });
    // «Elemental stances» is a count of feats, not a specialization named “five”.
    const higher = { ...c, level: 6 };
    expect(checkSlotFeatPrerequisites(feat('five-breath-vanguard-dedication'), higher, higher).met).toBe(true);
});
