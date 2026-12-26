import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, backgrounds, classes, heritages } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getFeatById, getFeats, getHeritages } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { buildLevelSections } from '../components/desktop/levelSections';
import { recalculateCharacter } from './characterRecalculator';
import { applyBackgroundSelection } from './characterSelections';
import { applyHeritageFeat, isInnateFeatSource } from './heritageFeatChoices';
import { setFeatPlanChoice } from './featPlanChoices';
import { CLASS_FEATURE_FEATS } from './classFeatureGrantedFeats';

/* Seguito di 1C e 1J («avviso al 1°»): il giocatore prende a mano, al livello della concessione, un talento non ripetibile che
 * l'eredita', il background o la classe gli danno gia'. La copia a mano copre la concessione, quindi la voce dell'origine non
 * c'e': la riga del giocatore deve dirlo, perche' e' li' che puo' scegliere altro. Niente si cancella, una nota sola. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritage = (name: string) => heritages.find(h => h.name === name)!;
const heritageId = (name: string) => getHeritages().find(h => h.name === name)!.id;
const background = (name: string) => backgrounds.find(b => b.name === name)!;
const sheet = (className: string, ancestryName: string, level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName(className), ancestryId: ancestry(ancestryName), feats, ...extra } as Character);
const idOf = (f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;
const where = (f: CharacterFeat) => `${f.level}@${f.grantedBy ? f.grantedBy.split(':')[0] : f.source}`;
const copies = (c: Character, featId: string) => c.feats.filter(f => idOf(f) === featId).map(where).sort();
const feat = (featId: string, raw: boolean) => (raw ? getFeatById(featId)!.rawId! : featId);
const inSlot = (featId: string, level: number, slotType: 'general' | 'skill' | 'class' | 'ancestry', raw = false): CharacterFeat =>
    ({ featId: feat(featId, raw), level, source: slotType, slotType } as CharacterFeat);

type Language = 'it' | 'en';
const planRows = (character: Character, language: Language) => {
    const dict: Record<string, string> = language === 'it' ? itDict : enDict;
    return buildLevelSections({
        character, t: (key: string) => dict[key] ?? key, language,
        getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name), choiceSummary: () => '',
        ancestryName: '', className: '', secondaryClassName: null, backgroundName: nameOf(backgrounds.find(b => b.id === character.backgroundId), language),
        heritageName: nameOf(heritages.find(h => h.id === character.heritageId), language),
        selectedAncestry: undefined, selectedBackground: backgrounds.find(b => b.id === character.backgroundId),
        selectedClass: classes.find(c => c.id === character.classId),
        onOpenSelection: () => {}, openChoiceModal: () => {},
    }).flatMap(s => s.choices);
};
const nameOf = (e: { name: string; nameIt?: string } | undefined, language: Language) => (language === 'it' ? e?.nameIt || e?.name : e?.name) ?? '';
/** Tutte le note del piano, con l'id della riga che le porta */
const notes = (character: Character, language: Language = 'it') =>
    planRows(character, language).filter(r => r.staleNote).map(r => ({ row: r.id, note: r.staleNote! }));
const noteTexts = (character: Character, language: Language = 'it') => notes(character, language).map(n => n.note);
const fromOrigin = (name: string, language: Language = 'it') =>
    (language === 'it' ? itDict : enDict)['featChoice.alreadyFromOrigin'].replace('{origin}', name);

/** Il talento generale del 1° scelto con l'Umano Versatile */
const versatile = (className: string, featId: string, level = 5, raw = false) =>
    recalculateCharacter(applyHeritageFeat(sheet(className, 'Human', level, [], { heritageId: heritageId('Versatile Human') }), heritageId('Versatile Human'), feat(featId, raw)));

describe('copia al livello della concessione di classe', () => {
    it.each([['slug', false], ['_id', true]] as const)('Q01: Guerriero con Parare con lo Scudo al 1° dall’Umano Versatile (%s)', (_label, raw) => {
        const character = versatile('Fighter', 'shield-block', 5, raw);
        expect(copies(character, 'shield-block')).toEqual(['1@' + heritageId('Versatile Human')]);
        expect(notes(character, 'it')).toEqual([{ row: 'heritageFeat', note: itDict['featChoice.alreadyFromClass'] }]);
        expect(noteTexts(character, 'en')).toEqual([enDict['featChoice.alreadyFromClass']]);
        expect(recalculateCharacter(character).feats).toEqual(character.feats);
    });

    it('sulla scheda Q01, con la sua copia a mano portata dal 3° al 1° (in memoria)', () => {
        const stored = JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', 'Q01-guerriero-arsenale-L12.json'), 'utf8')) as Character;
        const moved = stored.feats.map(f => !f.grantedBy && idOf(f) === 'shield-block' ? { ...f, level: 1 } : f)
            .filter(f => !f.grantedBy?.startsWith('class-feature-feat:'));
        const character = recalculateCharacter({ ...stored, feats: moved, extraFeatSlots: [...(stored.extraFeatSlots ?? []), { type: 'general', level: 1 }] });
        expect(copies(character, 'shield-block')).toEqual(['1@general']);
        expect(noteTexts(character)).toEqual([itDict['featChoice.alreadyFromClass']]);
        expect(recalculateCharacter(character).feats).toEqual(character.feats);
    });

    it('in un posto di talento generico al 1° (posto aggiunto a mano)', () => {
        const character = sheet('Fighter', 'Human', 5, [inSlot('shield-block', 1, 'general')], { extraFeatSlots: [{ type: 'general', level: 1 }] });
        expect(copies(character, 'shield-block')).toEqual(['1@general']);
        expect(noteTexts(character)).toEqual([itDict['featChoice.alreadyFromClass']]);
    });

    it('ogni talento che la classe concede, con la copia nel posto del livello della concessione', () => {
        const specName: Record<string, string> = {
            liturgist: 'Liturgist', medium: 'Medium', seer: 'Seer', shaman: 'Shaman',
            'sparkling-targe': 'Sparkling Targe', 'aloof-firmament': 'Aloof Firmament',
        };
        for (const grant of CLASS_FEATURE_FEATS) {
            const option = specName[grant.feature] && specializationId(grant.className, specName[grant.feature]);
            const slotType = grant.slotType as 'general' | 'skill' | 'class';
            const character = sheet(grant.className, 'Human', 20, [inSlot(grant.featId, grant.level, slotType)], {
                ...(option ? { classSpecializationId: option } : {}), extraFeatSlots: [{ type: slotType, level: grant.level }],
            });
            expect(noteTexts(character), `${grant.className} ${grant.featId}`).toContain(itDict['featChoice.alreadyFromClass']);
            expect(copies(character, grant.featId), `${grant.className} ${grant.featId}`).toHaveLength(1);
        }
    });

    it('sotto il livello della concessione non è ancora «già concesso»: niente nota', () => {
        const character = sheet('Guardian', 'Human', 20, [inSlot('diehard', 1, 'general')], { extraFeatSlots: [{ type: 'general', level: 1 }] });
        expect(copies(character, 'diehard')).toEqual(['1@general']);
        expect(noteTexts(character)).toEqual([]);
    });

    it('una classe che non lo concede, e Warrior of Legend che lo perde: niente nota', () => {
        expect(noteTexts(versatile('Wizard', 'shield-block'))).toEqual([]);
        const base = versatile('Fighter', 'shield-block');
        const warrior = recalculateCharacter({ ...base, feats: [...base.feats], fighterWarriorOfLegend: 'piercing' } as Character);
        expect(noteTexts(warrior)).toEqual([]);
    });
});

describe('copia al 1° di un talento del background o dell’eredità', () => {
    const rogue = (featId: string, raw: boolean) => sheet('Rogue', 'Human', 5, [inSlot(featId, 1, 'skill', raw)]);
    const chooseBackground = (character: Character, name: string, skill?: string) => applyBackgroundSelection(character, background(name).id, undefined, skill)!;

    it.each([['slug', false], ['_id', true]] as const)('talento fisso del background (%s)', (_label, raw) => {
        const character = chooseBackground(rogue('quick-coercion', raw), 'Guard');
        expect(copies(character, 'quick-coercion')).toEqual(['1@skill']);
        for (const language of ['it', 'en'] as const) {
            expect(noteTexts(character, language), language).toEqual([fromOrigin(nameOf(background('Guard'), language), language)]);
        }
    });

    it('talento dato dall’abilità del background', () => {
        const character = chooseBackground(rogue('cat-fall', false), 'Martial Disciple', 'acrobatics');
        expect(copies(character, 'cat-fall')).toEqual(['1@skill']);
        expect(noteTexts(character)).toEqual([fromOrigin(nameOf(background('Martial Disciple'), 'it'))]);
        // con l'altra abilità il background da' un altro talento: la nota sparisce
        expect(noteTexts(chooseBackground(character, 'Martial Disciple', 'athletics'))).toEqual([]);
    });

    it('talento dato da una regola del background', () => {
        const base = versatile('Fighter', 'toughness');
        const character = chooseBackground(base, 'Shielded Fortune');
        expect(copies(character, 'toughness')).toHaveLength(1);
        expect(notes(character)).toEqual([{ row: 'heritageFeat', note: fromOrigin(nameOf(background('Shielded Fortune'), 'it')) }]);
    });

    it.each([['slug', false], ['_id', true]] as const)('talento dell’eredità (%s)', (_label, raw) => {
        const withFleet = sheet('Fighter', 'Human', 5, [inSlot('fleet', 1, 'general', raw)],
            { heritageId: heritageId('Ambitious Human'), extraFeatSlots: [{ type: 'general', level: 1 }] });
        expect(copies(withFleet, 'fleet')).toEqual(['1@general']);
        expect(noteTexts(withFleet)).toEqual([fromOrigin(nameOf(heritage('Ambitious Human'), 'it'))]);
        expect(noteTexts(withFleet, 'en')).toEqual([fromOrigin('Ambitious Human', 'en')]);
    });

    it('Nano dell’Incudine: una copia a mano al 1° occupa un posto che l’eredità darebbe da sola', () => {
        const character = sheet('Fighter', 'Dwarf', 5, [inSlot('specialty-crafting', 1, 'skill')],
            { heritageId: heritageId('Anvil Dwarf'), extraFeatSlots: [{ type: 'skill', level: 1 }] });
        expect(copies(character, 'specialty-crafting')).toEqual(['1@heritage-grant', '1@skill']);
        expect(noteTexts(character)).toEqual([fromOrigin(nameOf(heritage('Anvil Dwarf'), 'it'))]);
    });

    it('eredità e classe insieme: una nota sola, quella dell’eredità', () => {
        const character = sheet('Guardian', 'Catfolk', 7, [inSlot('diehard', 7, 'general')], { heritageId: heritageId('Nine Lives Catfolk') });
        expect(noteTexts(character)).toEqual([fromOrigin(nameOf(heritage('Nine Lives Catfolk'), 'it'))]);
    });

    it('talento ripetibile: niente nota', () => {
        const character = chooseBackground(sheet('Rogue', 'Human', 5, [inSlot('terrain-expertise', 1, 'skill')]), 'Miner');
        expect(noteTexts(character)).toEqual([]);
    });

    it('la scelta propria dell’eredità non si segnala da sola, per nessuna eredità con quella scelta', () => {
        const innate = getHeritages().filter(h => isInnateFeatSource(h.id));
        expect(innate.length).toBeGreaterThan(0);
        // Un talento che nessuna di queste eredita', la classe Mago e nessun background danno da soli
        const unrelated = getFeats().find(f => f.name === 'Armor Proficiency')!;
        for (const h of innate) {
            const base = sheet('Wizard', 'Human', 5, [], { heritageId: h.id });
            const character = recalculateCharacter(applyHeritageFeat(base, h.id, unrelated.id));
            expect(noteTexts(character), h.name).toEqual([]);
        }
    });
});

describe('talento scelto dentro la scelta di un altro talento', () => {
    /** Umano con Addestramento Generale al 1° (posto di stirpe) e il talento generale scelto al suo interno */
    const training = (className: string, picked: string, extra: Partial<Character> = {}) => {
        const base = sheet(className, 'Human', 5, [inSlot('general-training', 1, 'ancestry')], extra);
        const index = base.feats.findIndex(f => idOf(f) === 'general-training');
        return setFeatPlanChoice(base, index, 'feat', picked);
    };

    it('la riga della scelta lo dice (classe), una volta sola: scelta già salvata, il menu non la offre più', () => {
        const character = training('Fighter', 'shield-block');
        expect(copies(character, 'shield-block')).toEqual(['1@class-feature-feat']);
        const found = notes(character);
        expect(found.map(n => n.note)).toEqual([itDict['featChoice.alreadyFromClass']]);
        expect(found[0].row).toMatch(/^feat-\d+-feat$/);
    });

    it('con l’origine scelta dopo: la nota ha il nome del background', () => {
        const first = training('Wizard', 'toughness');
        expect(noteTexts(first)).toEqual([]);
        const character = applyBackgroundSelection(first, background('Shielded Fortune').id, undefined, undefined)!;
        expect(noteTexts(character)).toEqual([fromOrigin(nameOf(background('Shielded Fortune'), 'it'))]);
    });

    it('niente nota per un talento che nessuno concede', () => {
        expect(noteTexts(training('Wizard', 'toughness'))).toEqual([]);
    });
});

function specializationId(className: string, name: string): string {
    return getSpecializationsForClass(getClassIdByName(className)!).flatMap(s => s.options).find(o => o.name === name)!.id;
}
