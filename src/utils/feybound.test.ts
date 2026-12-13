import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getHeritages, getFeats, getSpells, getBackgrounds } from '../data/pf2e-loader';
import { FEYBOUND_INNATE_SPELL_SOURCES } from '../data/innateSpellSourcesFeybound';
import { INNATE_SPELL_SOURCES, getAllInnateSpellsForCharacter } from '../data/innateSpellSources';
import { recalculateCharacter } from './characterRecalculator';
import { backgrounds } from '../data';
import { getOriginChoices } from './originGrants';
import { getSpecializationsForClass, getSpecializationById } from '../data/classSpecializations';
import { getGrantedFeatsForSpecialization } from '../data/classGrantedFeats';
import { getBardMuseSpell } from '../data/classGrantedSpells';
import { checkPrerequisites } from './prereqValidator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { setSituationToggle } from './situationalToggles';
import { getFistWeapon } from './fistStrike';
import { getWeapons } from '../data/pf2e-loader';
import { getArchetypeFeatFocusSpellIds, getArchetypeFeatFocusPoints } from './archetypeSpellFeats';

const ancestryId = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritageId = (name: string) => getHeritages().find(h => h.name === name)!.id;
const classId = (name: string) => classes.find(c => c.name === name)!.id;

function base(over: Partial<Character> = {}): Character {
    return { ...createEmptyCharacter(), classId: classId('Fighter'), level: 1, ...over } as Character;
}
const rank = (c: Character, name: string) => c.skills.find(s => s.name.toLowerCase() === name.toLowerCase())?.proficiency;

describe('Feybound: Faun Lore e Swift Waters (feat supplement)', () => {
    it('Faun Lore rende trained Acrobatics e Performance', () => {
        const c = recalculateCharacter(base({
            ancestryId: ancestryId('Faun'),
            feats: [{ featId: 'faun-lore', level: 1, source: 'ancestry' }],
        }));
        expect(rank(c, 'Acrobatics')).toBe('trained');
        expect(rank(c, 'Performance')).toBe('trained');
        const without = recalculateCharacter(base({ ancestryId: ancestryId('Faun') }));
        expect(rank(without, 'Performance')).not.toBe('trained');
    });

    it('Swift Waters: la naiade ottiene nuoto 15, la oceanide max(25, terra)', () => {
        const naiad = recalculateCharacter(base({
            level: 5,
            ancestryId: ancestryId('Nymph'),
            heritageId: heritageId('Naiad Nymph'),
            feats: [{ featId: 'swift-waters', level: 5, source: 'ancestry' }],
        }));
        expect(naiad.speed.swim).toBe(15);
        const oceanid = recalculateCharacter(base({
            level: 5,
            ancestryId: ancestryId('Nymph'),
            heritageId: heritageId('Oceanid Nymph'),
            feats: [{ featId: 'swift-waters', level: 5, source: 'ancestry' }],
        }));
        expect(oceanid.speed.swim).toBeGreaterThanOrEqual(25);
    });
});

describe('Feybound: registry incantesimi innati', () => {
    const featIds = new Set(getFeats().map(f => f.rawId || f.id));
    const heritageIds = new Set(getHeritages().map(h => h.id));
    const backgroundIds = new Set(getBackgrounds().map(b => b.id));
    const spellIds = new Set(getSpells().map(s => s.id));

    it("ogni chiave e' un feat/heritage/background reale e ogni spell esiste, ed e' fuso nel registry", () => {
        for (const [key, src] of Object.entries(FEYBOUND_INNATE_SPELL_SOURCES)) {
            expect(src.id).toBe(key);
            expect(INNATE_SPELL_SOURCES[key]).toBe(src);
            const known = src.type === 'heritage' ? heritageIds.has(key) : src.type === 'background' ? backgroundIds.has(key) : featIds.has(key);
            expect(known, `${src.name} (${key})`).toBe(true);
            const grants = [...(Array.isArray(src.spells) ? src.spells : []), ...(src.fixedSpells ?? [])];
            for (const g of grants) expect(spellIds.has(g.spellId), `${src.name}: ${g.spellId}`).toBe(true);
            for (const id of src.spellSelection?.filter?.spellIds ?? []) expect(spellIds.has(id), `${src.name}: ${id}`).toBe(true);
        }
    });

    const names = (c: Parameters<typeof getAllInnateSpellsForCharacter>[0]) => getAllInnateSpellsForCharacter(c).map(s => `${s.spellId}|${s.maxUses}|${s.tradition}|${s.heightenedRank ?? ''}`);

    it("Fadrim: Light a volonta', sostituita dal lineage feat (slug o _id)", () => {
        const heritage = heritageId('Fadrim');
        expect(names({ level: 1, heritageId: heritage })).toEqual(['WBmvzNDfpwka3qT4|999|primal|']);
        expect(names({ level: 1, heritageId: heritage, feats: [{ featId: 'IfBhcpCX8WZSP1qP', level: 1 }] })).toEqual(['pwzdSlJgYqN7bs2w|999|primal|']);
        expect(names({ level: 1, heritageId: heritage, feats: [{ featId: 'trickster-fadrim', level: 1 }] })).toEqual(['0zU8CPejjQFnhZFI|999|primal|']);
        expect(names({ level: 1, heritageId: heritage, feats: [{ featId: 'KbLe6M7FuHk5te6P', level: 1 }] })).toEqual(['TVKNbcgTee19PXZR|999|primal|']);
        // builder-mode: il feat sopra il livello corrente viene ignorato, Light torna
        expect(names({ level: 1, heritageId: heritage, feats: [{ featId: 'auf-fadrim', level: 3 }] })).toEqual(['WBmvzNDfpwka3qT4|999|primal|']);
    });

    it('One With the Earth: spell diverso per driade e lampade, niente per le altre ninfe', () => {
        const feats = [{ featId: 'one-with-the-earth', level: 9 }];
        expect(names({ level: 9, heritageId: heritageId('Dryad Nymph'), feats })).toEqual(['dileJ0Yxqg76LMvu|2|primal|2']);
        expect(names({ level: 9, heritageId: heritageId('Lampad Nymph'), feats })).toEqual(['vh1RpbWfqdNC4L3P|1|primal|3']);
        expect(names({ level: 9, heritageId: heritageId('Naiad Nymph'), feats })).toEqual([]);
        expect(names({ level: 9, feats })).toEqual([]);
    });

    // «once per day, one of X, Y or Z»: the spell is chosen when casting, so every one has its row (one shared use) and a saved pick changes nothing
    it("Neighborly Graces: Speak with Animals a volonta' piu le tre scelte, una volta al giorno in comune", () => {
        const all = ['BBvV7qoXGdw09q1C|999|occult|', 'qvwIwJ9QBihy8R0t|1|occult|', 'YIMampGpij4Y30yE|1|occult|', '9F4qWQ1ITWFSNDiz|1|occult|'];
        expect(names({ level: 17, feats: [{ featId: '0UhGmal2reVQVhpQ', level: 17, choices: ['qvwIwJ9QBihy8R0t'] }] })).toEqual(all);
        expect(names({ level: 17, feats: [{ featId: 'neighborly-graces', level: 17 }] })).toEqual(all);
        expect(getAllInnateSpellsForCharacter({ level: 17, feats: [{ featId: 'neighborly-graces', level: 17 }] }).map(s => s.usesGroup))
            .toEqual([undefined, '0UhGmal2reVQVhpQ', '0UhGmal2reVQVhpQ', '0UhGmal2reVQVhpQ']);
    });

    it('Entrancing Magic e Fey Illusions: rank dipendente dal livello', () => {
        const entrancing = (level: number) => names({ level, feats: [{ featId: 'entrancing-magic', level: 5 }] });
        const charms = (rank: number) => ['vLA0q0WOK2YPuJs6', 'aIHY2DArKFweIrpf', '8xRzLhwGL7Dgy3EZ'].map(id => `${id}|1|occult|${rank}`);
        expect(entrancing(5)).toEqual(charms(3));
        expect(entrancing(10)).toEqual(charms(5));
        const illusions = (level: number) => names({ level, feats: [{ featId: '8ipQ6NbRvL2Edle7', level: 5 }] });
        const images = (rank: number) => ['i35dpZFI7jZcRoBo', '2oH5IufzdESuYxat'].map(id => `${id}|1|primal|${rank}`);
        expect(illusions(5)).toEqual(images(1));
        expect(illusions(7)).toEqual(images(2));
        expect(illusions(11)).toEqual(images(4));
    });

    it('Dramatic Magic, Gremlin Cantrips, Primal Guidance, Tricky Gremlin, Interplanar Teleport, Unicorn Magic, Star-Browed, Fey Magic', () => {
        expect(names({ level: 1, feats: [{ featId: 'dramatic-magic', level: 1, choices: ['izcxFQFwf3woCnFs'] }] })).toEqual(['izcxFQFwf3woCnFs|999|occult|']);
        expect(names({ level: 1, feats: [{ featId: 'gremlin-cantrips', level: 1, choices: ['gISYsBFby1TiXfBt'] }] })).toEqual(['gISYsBFby1TiXfBt|999|primal|']);
        expect(names({ level: 1, feats: [{ featId: 'primal-guidance', level: 1 }] })).toEqual(['izcxFQFwf3woCnFs|999|primal|']);
        expect(names({ level: 13, feats: [{ featId: 'tricky-gremlin', level: 13 }] })).toEqual(['XXqE1eY3w3z6xJCB|2|occult|4']);
        expect(names({ level: 17, feats: [{ featId: 'walk-the-gremlin-road', level: 17 }] })).toEqual(['5bTt2CvYHPvaR7QQ|2|primal|']);
        expect(names({ level: 17, feats: [{ featId: "answer-the-first-world's-call", level: 17 }] })).toEqual(['5bTt2CvYHPvaR7QQ|2|primal|']);
        expect(names({ level: 10, feats: [{ featId: 'unicorn-magic', level: 10 }] })).toEqual(['F1qxaqsEItmBura2|1|primal|5', 'rfZpqmj0AIIdkVIs|1|primal|5']);
        expect(names({ level: 1, backgroundId: 'ooMIa738pv6wY6Kb' })).toEqual(['0qaqksrGGDj74HXE|1|occult|']);
        expect(names({ level: 9, feats: [{ featId: 'fey-magic', level: 9 }] })).toEqual(['XXqE1eY3w3z6xJCB|1|primal|2', '0qaqksrGGDj74HXE|1|primal|2']);
    });
});

describe('Feybound: background con skill a scelta libera', () => {
    const bg = (name: string) => backgrounds.find(b => b.name === name)!;

    it.each(['The Returned', 'Banished Celestial', 'Chosen One'])('%s offre tutte le skill e allena quella scelta', name => {
        const b = bg(name);
        expect(b.skillChoices).toHaveLength(16);
        const c = recalculateCharacter(base({ backgroundId: b.id, backgroundSkillChoice: 'occultism' }));
        expect(rank(c, 'Occultism')).toBe('trained');
        expect(rank(recalculateCharacter(base({ backgroundId: b.id })), 'Occultism')).not.toBe('trained');
    });

    it('un background con elenco esplicito mantiene il suo elenco', () => {
        expect(bg('Martial Disciple').skillChoices).toEqual(['acrobatics', 'athletics']);
    });

    it('The Hunted: scelta fra Terrain Expertise e Terrain Stalker', () => {
        const choices = getOriginChoices('background', bg('The Hunted').id);
        expect(choices).toHaveLength(1);
        expect(choices[0].options).toHaveLength(2);
        expect(choices[0].options.every(o => !!o.featId)).toBe(true);
    });
});

describe('Feybound: muse Trickster del bardo', () => {
    it("e' tra le muse del bardo, con nome e descrizione IT", () => {
        const muses = getSpecializationsForClass(classId('Bard'))[0].options;
        expect(muses.map(m => m.id)).toContain('muse_trickster');
        const trickster = getSpecializationById('muse_trickster')!;
        expect(trickster.name).toBe('Trickster');
        expect(trickster.nameIt).toBe('Truffatore');
        expect(trickster.descriptionIt).toContain('Esibizione Ingannevole');
        expect(trickster.descriptionIt).toContain('Parole Mordaci');
    });

    it('concede Bamboozling Performance e Biting Words, e soddisfa il prerequisito "trickster muse"', () => {
        expect(getGrantedFeatsForSpecialization(classId('Bard'), 'muse_trickster').map(f => f.featId)).toEqual(['bamboozling-performance']);
        expect(getBardMuseSpell({ feats: [], classSpecializationId: 'muse_trickster' })).toBe('yafsV0ni7rFgqJBj');
        const bard = base({ classId: classId('Bard'), level: 10, classSpecializationId: 'muse_trickster' });
        expect(checkPrerequisites({ level: 10, prerequisites: ['trickster muse'] }, bard).met).toBe(true);
        expect(checkPrerequisites({ level: 10, prerequisites: ['trickster muse'] }, { ...bard, classSpecializationId: 'muse_enigma' }).met).toBe(false);
    });
});

describe('Feybound: Theatrical Throwdown', () => {
    it('insegna la composizione Theatrical Throwdown e aggiunge un punto focus', () => {
        const bard = base({ classId: classId('Bard'), level: 10, feats: [{ featId: 'eaa8PAXbgRI2NWGo', level: 10, source: 'class' }] });
        const ids = getArchetypeFeatFocusSpellIds(bard);
        expect(ids).toHaveLength(1);
        expect(getSpells().find(sp => sp.id === ids[0])?.name).toBe('Theatrical Throwdown');
        expect(getArchetypeFeatFocusPoints(bard, 0)).toBe(1);
        // stesso risultato con lo slug
        expect(getArchetypeFeatFocusSpellIds({ ...bard, feats: [{ featId: 'theatrical-throwdown', level: 10, source: 'class' }] } as Character)).toEqual(ids);
    });
});

describe('Feybound: danno proprio delle armi e Stone Blows', () => {
    const weaponByName = (name: string) => getWeapons().find(w => w.name === name)!;
    const mods = (name: string, c: Character = base({ level: 5 })) => getWeaponOptionalModifiers(c, weaponByName(name), undefined, undefined, 'k');

    it('Blood Red Bludgeon: un solo tick di bleed, 1d4 solo sul critico, 2d4 con il toggle Tear Teeth acceso (mai sempre attivo)', () => {
        const m = mods('Blood Red Bludgeon').filter(x => x.id.includes('|weapon-rule:'));
        expect(m).toHaveLength(1);
        // persistent bleed: the roll of the Strike's persistent button, never dice of the damage formula
        expect(m[0]).toMatchObject({ persistentRoll: { base: '1d4', damageType: 'bleed', criticalOnly: true, multiplies: false }, selectors: ['damage'] });
        expect(m[0].dice).toBeUndefined();
        const on = mods('Blood Red Bludgeon', base({ level: 5, activeToggles: ['tear-teeth'] })).filter(x => x.id.includes('|weapon-rule:'));
        expect(on).toHaveLength(1);
        expect(on[0]).toMatchObject({ persistentRoll: { base: '2d4', damageType: 'bleed', criticalOnly: true } });
    });

    it('Callooh Callay: +2d6 bleed solo contro linnorm / Tane', () => {
        const m = mods('Callooh Callay').find(x => x.id.includes('|weapon-rule:'))!;
        // on every hit: doubled on a critical hit, like any persistent damage
        expect(m).toMatchObject({ persistentRoll: { base: '2d6', damageType: 'bleed', multiplies: true, criticalOnly: false } });
        expect(m.conditions).toEqual(['target:trait:linnorm', 'target:trait:tane']);
    });

    it('Fungicidal Hatchet: +1 veleno (non contro funghi) e +1d6 veleno contro funghi', () => {
        const m = mods('Fungicidal Hatchet').filter(x => x.id.includes('|weapon-rule:'));
        expect(m.find(x => !x.dice)).toMatchObject({ bonus: 1, damageType: 'poison', conditions: ['not:target:trait:fungus'] });
        expect(m.find(x => x.dice)).toMatchObject({ dice: '1d6', diceType: 'poison', conditions: ['target:trait:fungus'] });
    });

    it("un'arma senza regole proprie non riceve nulla", () => {
        expect(mods('Longsword').filter(x => x.id.includes('|weapon-rule:'))).toEqual([]);
    });

    it("Stone Blows: +1d6 / 2d6 / 3d6 sul colpo senz'armi solo con il toggle acceso", () => {
        const nymph = (level: number, on: boolean) => {
            const c = recalculateCharacter(base({ level, ancestryId: ancestryId('Nymph'), feats: [{ featId: 'stone-blows', level: 5, source: 'ancestry' }] }));
            return on ? recalculateCharacter(setSituationToggle(c, 'stone-blows', true)) : c;
        };
        const fist = (c: Character) => getWeaponOptionalModifiers(c, getFistWeapon(c), undefined, undefined, 'f').filter(m => m.name === 'Stone Blows');
        expect(fist(nymph(5, false))).toEqual([]);
        expect(fist(nymph(5, true)).map(m => m.dice)).toEqual(['1d6']);
        expect(fist(nymph(10, true)).map(m => m.dice)).toEqual(['2d6']);
        expect(fist(nymph(18, true)).map(m => m.dice)).toEqual(['3d6']);
        // un'arma normale non riceve i dadi senz'armi
        expect(getWeaponOptionalModifiers(nymph(5, true), weaponByName('Longsword'), undefined, undefined, 'l').filter(m => m.name === 'Stone Blows')).toEqual([]);
    });
});
