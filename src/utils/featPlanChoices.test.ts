import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import { ancestries, getHeritageById } from '../data';
import { choiceSlug } from './featChoiceParsing';
import { buildLevelSections, isChoicePending } from '../components/desktop/levelSections';
import { getFeatChoiceDisplayLabels, hasShownFeatChoices } from './featChoiceDisplay';
import { getOfferedSpells, type SpellBrowserQuery } from './spellOffers';
import { getSpellBySlug } from './spellSlug';
import { spellRowTraditionMismatch } from './spellPanelStats';
import { addBrowserSpellTo } from './spellsPanelState';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getCharacterActions } from './characterActions';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from './characterRecalculator';
import { applySkillIncrease, getIncreasableSkills, getNextProficiency, getSkillRank } from './skillActions';
import { ANIMIST_APPARITIONS, getActiveApparitions } from './animistApparitions';
import { getFeatPlanChoices } from './featPlanChoices';
import { makeDetailKey, resolveDetailFeat } from './featDetailKey';
import { isPlanChoiceRequired } from './planChoiceRequired';
import { skills } from '../data/skills';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };
const itLabels: PlanChoiceLabels = { language: 'it', t: key => italian[key] || key, getName: e => e.nameIt || e.name };

it('mostra il testo delle opzioni di Arcane Tattoos, Witch e Wizard Dedication', () => {
    for (const featId of ['arcane-tattoos', 'Dq4JSejEdCzGNeTc', 'witch-dedication', 'wizard-dedication']) {
        const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId, source: 'bonus', level: 2 }] };
        for (const lang of [labels, itLabels]) {
            const options = getFeatPlanChoices(c, lang).find(s => s.options.length >= 5)?.options;
            expect.soft(options?.filter(o => !o.description).map(o => o.label), featId).toEqual([]);
        }
    }
});

it('le sei capacità aggiuntive di Pirate’s Pet hanno un testo proprio', () => {
    const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId: 'pet', source: 'bonus', level: 4, grantedBy: "pirate's-pet" }] };
    for (const lang of [labels, itLabels]) {
        const boxes = getFeatPlanChoices(c, lang).filter(s => s.id.includes('-petAbility'));
        const extra = boxes[2].options.filter(o => !boxes[0].options.some(b => b.value === o.value));
        expect(extra).toHaveLength(6);
        expect.soft(extra.filter(o => !o.description)).toEqual([]);
    }
});

it.each([
    ['elf-atavism', 8], ['chosen-of-lamashtu', 8], ['awakened-yaoguai-heritage', 5],
    ['late-awakener', 4], ['secondary-adaptation', 4],
] as const)('%s mostra per ogni stirpe il testo del catalogo nella lingua del Piano', (featId, count) => {
    const c: Character = { ...createEmptyCharacter(), level: 20, feats: [{ featId, source: 'bonus', level: 20 }] };
    for (const lang of [labels, itLabels]) {
        const options = getFeatPlanChoices(c, lang).flatMap(b => b.options);
        expect(options).toHaveLength(count);
        for (const option of options) {
            const heritage = getHeritageById(option.value)!;
            expect(heritage.descriptionIt?.trim(), heritage.name).toBeTruthy();
            expect.soft(option.description, heritage.name).toBe(lang.language === 'it' ? heritage.descriptionIt : heritage.description);
        }
    }
});

it('Adopted Ancestry mostra il testo italiano del catalogo anche per i valori salvati come slug', () => {
    const c: Character = { ...createEmptyCharacter(), feats: [{ featId: 'adopted-ancestry', source: 'bonus', level: 1 }] };
    const options = getFeatPlanChoices(c, itLabels).flatMap(b => b.options);
    expect(options.some(o => o.value === 'elf')).toBe(true);
    for (const option of options) {
        const ancestry = ancestries.find(a => choiceSlug(a.name) === option.value)!;
        expect(ancestry.descriptionIt?.trim(), ancestry.name).toBeTruthy();
        expect.soft(option.description, ancestry.name).toBe(ancestry.descriptionIt);
    }
});

it('le scelte di contenuto del Piano hanno una descrizione nelle due lingue', () => {
    const ids = [
        "arcane-tattoos", "dragon-spit", "elf-atavism", "awakened-yaoguai-heritage",
        "chosen-of-lamashtu", "late-awakener", "secondary-adaptation", "kineticist-dedication",
        "add-element", "parallel-breakthrough", "witch-dedication", "wizard-dedication",
        "champion-dedication", "inventor-dedication", "animal-shape", "qi-spells",
        "advanced-qi-spells", "master-qi-spells", "grandmaster-qi-spells", "initiate-warden",
        "advanced-warden", "masterful-warden", "peerless-warden", "devout-magic",
        "hallowed-initiate", "advanced-hallowed-spell", "seeker-of-truths", "special-sentinel-technique",
        "wyldsinger", "deathly-secrets", "greater-deathly-secrets", "night's-glow",
        "night's-shine", "chronomancer's-secrets", "primal-guardian", "shadow-magic",
        "additional-shadow-magic",
    ];
    for (const featId of ids) {
        const c: Character = { ...createEmptyCharacter(), level: 20, feats: [{ featId, source: 'bonus', level: 20 }] };
        const english = getFeatPlanChoices(c, labels);
        const localized = getFeatPlanChoices(c, itLabels);
        for (const [lang, boxes] of [['en', english], ['it', localized]] as const) {
            expect.soft(boxes.some(b => b.options.length && b.options.every(o => o.description?.trim())),
                featId + ' ' + lang + ' ' + boxes.map(b => b.id + ' ' + b.options.slice(0, 2).map(o => o.value))).toBe(true);
        }
        for (const box of english) {
            const texts = new Map(localized.find(b => b.id === box.id)?.options.map(o => [o.value, o.description]));
            const untranslated = box.options.filter(o => o.description && (!texts.get(o.value) || texts.get(o.value) === o.description));
            expect.soft(untranslated.map(o => o.label), box.id).toEqual([]);
        }
    }
});

describe('Dedizione dell’Animista', () => {
    const custodian = 'custodian-of-groves';
    const query = (character: Character, separate = false): SpellBrowserQuery => ({
        character, activeSubTab: 'class', browserTarget: separate ? 'archetype' : 'class',
        browserArchetypeSlug: separate ? 'animist' : null, browserSlotRank: null, browserSlotIndex: null,
        browserSlotAlt: false, browserMiraculous: false,
    });
    const bonded = (className = 'Fighter'): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 6,
        feats: [{ featId: 'animist-dedication', source: 'class', level: 6, choiceMap: { apparition: custodian } }],
    });

    it.each(['Guerriero con Dedizione', 'Animista'])('%s in sintonia: anteprima e Applica partono dal grado permanente di Agricoltura', source => {
        const c = bonded();
        const attuned = source === 'Animista'
            ? { ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, animistApparitions: { boundApparitions: [custodian] } }
            : getFeatPlanChoices(c, labels).find(s => s.optional)!.select(c, custodian);
        const lore = 'Farming Lore';
        const seventh = recalculateCharacter({ ...attuned, level: 7 });
        expect(getSkillRank(seventh.skills, lore)).toBe('trained');
        const before = getSkillProficienciesBeforeIncrease(seventh, 7);
        expect(getIncreasableSkills(before, 7).filter(s => s.name === lore)).toHaveLength(1);
        const preview = getNextProficiency(getSkillRank(before, lore));
        const applied = applySkillIncrease(seventh, 7, lore);
        expect.soft(getSkillRank(applied.skills, lore)).toBe(preview);
        expect.soft(preview).toBe('trained');

        // Al 9° la sintonia dà già Esperto, ma il primo aumento ha lasciato Addestrato permanente.
        const ninth = recalculateCharacter({ ...applied, level: 9 });
        expect(getSkillRank(ninth.skills, lore)).toBe('expert');
        const previous = getSkillRank(getSkillProficienciesBeforeIncrease(ninth, 9), lore);
        expect.soft(previous).toBe('trained');
        expect(getSkillRank(applySkillIncrease(ninth, 9, lore).skills, lore)).toBe(getNextProficiency(previous));
    });

    it('Guerriero, sintonia al 6°: niente promozione retroattiva degli aumenti del 3° e del 7°', () => {
        const c = bonded();
        const daily = getFeatPlanChoices(c, labels).find(s => s.optional)!;
        const trained = daily.select({ ...c, skillIncreases: { 3: 'Farming Lore' } }, custodian);
        const rank = (sheet: Character) => sheet.skills.filter(s => s.name === 'Farming Lore').map(s => s.proficiency);
        expect.soft(rank(trained)).toEqual(['trained']);
        const expert = recalculateCharacter({ ...trained, level: 8, skillIncreases: { 3: 'Farming Lore', 7: 'Farming Lore' } });
        expect.soft(rank(expert)).toEqual(['expert']);
        expect(rank(daily.select(expert, 'none'))).toEqual(['expert']);
        expect(rank(recalculateCharacter({ ...expert, level: 9, skillIncreases: { ...expert.skillIncreases, 9: 'Farming Lore' } }))).toEqual(['master']);
    });

    it('anche la sintonia di classe si sovrappone agli aumenti già spesi senza promuoverli', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, level: 8,
            skillIncreases: { 3: 'Farming Lore', 7: 'Farming Lore' }, animistApparitions: { boundApparitions: [custodian] } });
        expect(c.skills.find(s => s.name === 'Farming Lore')?.proficiency).toBe('expert');
    });

    it.each(['basic-animist-spellcasting', 'l64p70oQ6a3AtMq9'])('Protector Tree dal legame solo con %s, anche nella voce separata', featId => {
        const tree = getSpellBySlug('protector-tree')!;
        for (const name of ['Fighter', 'Wizard']) {
            const c = bonded(name);
            const separate = name === 'Wizard';
            const offers = (sheet: Character) => getOfferedSpells([tree], query(sheet, separate));
            expect(offers(c)).toHaveLength(0);
            const basic = recalculateCharacter({ ...c, level: 8, feats: [...c.feats, { featId, source: 'class', level: 8 }] });
            expect.soft(offers(basic).map(s => s.id)).toEqual([tree.id]);
            if (separate) {
                expect(getOfferedSpells([tree], query(basic))).toHaveLength(0);
                expect(basic.spellcasting?.archetypeEntry?.archetypeSlug).toBe('animist');
            }
            expect.soft(spellRowTraditionMismatch(basic, tree, false, basic.spellcasting?.archetypeEntry)).toBe(false);
            expect(offers(recalculateCharacter({ ...basic, level: 7 }))).toHaveLength(0);
        }
    });

    it('il riepilogo Talenti mostra una volta il legame, anche in sintonia', () => {
        const c = bonded();
        const daily = getFeatPlanChoices(c, labels).find(s => s.optional)!;
        for (const sheet of [c, daily.select(c, custodian)]) {
            expect(getFeatChoiceDisplayLabels(sheet, itLabels).get(0)).toEqual(['Custode di Boschi e Giardini']);
        }
    });

    it('Truffatore Mistico al 1°: trucchetto del legame e Sapienze solo in sintonia, con i gradi del livello', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!,
            classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'animist' });
        const bond = getFeatPlanChoices(c, labels).find(s => s.options.some(o => o.value === 'custodian-of-groves'))!;
        expect(bond?.options.find(o => o.value === 'custodian-of-groves')?.description).toContain('Tangle Vine');
        const bound = bond.select(c, 'custodian-of-groves');
        const vine = getSpellBySlug('tangle-vine')!;
        const offered = (sheet: Character) => getOfferedSpells([vine], query(sheet)).map(s => s.id);
        expect.soft(offered(bound)).toEqual([vine.id]);
        const prepared = addBrowserSpellTo(bound, vine, { ...query(bound), slotMode: false, altMode: null });
        expect(prepared.spellcasting?.knownSpells).toContain(vine.id);
        expect.soft(spellRowTraditionMismatch(prepared, vine, false)).toBe(false);
        const rank = (sheet: Character) => sheet.skills.find(s => s.name === 'Farming Lore')?.proficiency;
        expect(rank(bound)).toBeUndefined();
        const daily = getFeatPlanChoices(bound, labels).find(s => s.optional)!;
        const attuned = daily.select(bound, 'custodian-of-groves');
        expect(attuned.skills.find(s => s.name === 'Herbalism Lore')?.proficiency).toBe('trained');
        expect([1, 7, 8, 15, 16, 1].map(level => rank(recalculateCharacter({ ...attuned, level }))))
            .toEqual(['trained', 'trained', 'expert', 'expert', 'master', 'trained']);
        expect(rank(daily.select(attuned, 'none'))).toBeUndefined();
        const changed = bond.select(attuned, 'crafter-in-the-vault');
        expect(offered(changed)).toEqual([]);
        expect(changed.feats.find(f => f.grantedBy === 'eldritch-trickster')?.choiceMap).not.toHaveProperty('apparitionAttunement');
        expect(rank(bond.select(changed, custodian))).toBeUndefined();
        expect(rank(changed)).toBeUndefined();
        expect(getFeatPlanChoices(changed, labels).find(s => s.optional)?.value).toBe('none');
        expect(changed.animistApparitions).toBeUndefined();
    });

    it.each(['animist-dedication', '5hFFM5TmhKYSQwtG'])('legame permanente separato dalle apparizioni di classe (%s)', featId => {
        const base = createEmptyCharacter();
        const c: Character = { ...base, classId: getClassIdByName('Rogue')!, level: 2,
            variantRules: { ...base.variantRules, freeArchetype: true },
            feats: [{ featId, source: 'class', slotType: 'archetype', level: 2 }] };
        const slots = getFeatPlanChoices(c, itLabels);
        expect(slots).toHaveLength(1);
        expect(slots[0].options).toHaveLength(ANIMIST_APPARITIONS.length);
        const option = slots[0].options.find(o => o.label === 'Artefice nel Caveau')!;
        const chosen = slots[0].select(c, option.value);
        expect(getFeatPlanChoices(chosen, labels)[0].value).toBe('crafter-in-the-vault');
        expect(getActiveApparitions(chosen)).toEqual([]);
        expect(chosen.spellcasting?.apparitionEntry).toBeUndefined();
        expect(chosen.spellcasting?.keyAbility).toBe('wis');
        expect(c.feats[0].choiceMap).toBeUndefined();
        const active = getFeatPlanChoices(chosen, labels).find(s => s.optional)!.select(chosen, option.value);
        const low = recalculateCharacter({ ...active, level: 1 });
        expect(getFeatPlanChoices(low, labels)[0].value).toBe(option.value);
        expect(low.skills.some(s => s.name === 'Architecture Lore')).toBe(false);
        const restored = recalculateCharacter({ ...low, level: 2 });
        expect(restored.feats[0].choiceMap).toEqual(active.feats[0].choiceMap);
        expect(restored.skills.find(s => s.name === 'Architecture Lore')?.proficiency).toBe('trained');
        const inactive = recalculateCharacter({ ...restored, variantRules: { ...restored.variantRules, freeArchetype: false } });
        expect(inactive.feats[0].choiceMap).toEqual(active.feats[0].choiceMap);
        expect(inactive.skills.some(s => s.name === 'Architecture Lore')).toBe(false);
    });
});

describe('Scelte dal testo dei talenti', () => {
    const planRows = (character: Character) => buildLevelSections({
        character, ...itLabels, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
        backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
        onOpenSelection: () => {}, openChoiceModal: () => {},
    }).flatMap(s => s.choices);

    it.each([{ value: 'cat' }, 42])('un valore importato non testuale %j lascia vuote le caselle', bad => {
        const c = migrateCharacter({ ...createEmptyCharacter(), level: 5, feats: [
            { featId: 'pet', level: 3, source: 'general', choiceMap: { petType: bad, petHabitat: bad, petAbility1: bad, petAbility2: bad } },
            { featId: 'secret-speech', level: 4, source: 'skill', choiceMap: { secretSociety: bad } },
            { featId: 'quah-bond', level: 5, source: 'ancestry', choiceMap: { quahSkill: bad } },
        ] });
        const boxes = getFeatPlanChoices(c, itLabels);
        expect.soft(boxes.map(b => b.value)).toEqual(Array(6).fill(''));
        expect.soft(boxes.every(b => !b.valueLabel)).toBe(true);
        expect(getFeatChoiceDisplayLabels(c, itLabels).size).toBe(0);
    });

    const speech = (...names: string[]): Character => ({ ...createEmptyCharacter(), level: 4,
        feats: names.map(secretSociety => ({ featId: 'secret-speech', level: 4, source: 'skill', choiceMap: { secretSociety } })) });

    it('Secret Speech accetta la terza società concordata col GM anche senza suggerimenti', () => {
        const c = speech('lacunafex', 'bellflower-network', '');
        const third = getFeatPlanChoices(c, labels, 2)[0];
        expect.soft(isPlanChoiceRequired(third, 4)).toBe(true);
        const changed = third.select(c, '  La Luna Rossa  ');
        expect(getFeatChoiceDisplayLabels(changed, itLabels).get(2)).toEqual(['La Luna Rossa']);
        const fourth = speech('lacunafex', 'bellflower-network', 'La Luna Rossa', '');
        expect(getFeatPlanChoices(fourth, labels, 3)[0].select(fourth, 'la luna rossa')).toBe(fourth);
    });

    it('Secret Speech riserva la società di una copia futura anche al livello 2', () => {
        const c = speech('', 'bellflower-network');
        c.feats[0].level = 2;
        const low = recalculateCharacter({ ...c, level: 2 });
        const first = getFeatPlanChoices(low, labels, 0)[0];
        expect(first.options.map(o => o.value)).toEqual(['lacunafex']);
        expect(first.select(low, 'bellflower-network')).toBe(low);
        expect(first.select(low, 'Rete della Campanula')).toBe(low);
    });

    it.each([true, false])('Secret Speech non scambia le società tra copie compilate, Doppia Classe %s', dualClass => {
        const c = speech('lacunafex', 'bellflower-network');
        const both = recalculateCharacter({ ...c, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue'),
            variantRules: { ...c.variantRules, dualClass: true },
            feats: c.feats.map((f, i) => ({ ...f, slotType: 'skill', level: i + 2 })) });
        const sheet = recalculateCharacter({ ...both, variantRules: { ...both.variantRules, dualClass } });
        const first = getFeatPlanChoices(sheet, itLabels, 0)[0];
        expect.soft(first.options.map(o => o.value)).toEqual(['lacunafex']);
        expect(first.select(sheet, 'Bellflower Network') === sheet).toBe(true);
    });

    it('il dettaglio della seconda società segue la copia dopo uno spostamento', () => {
        const { feats } = speech('lacunafex', 'bellflower-network');
        const key = makeDetailKey(feats[1], 1);
        expect(resolveDetailFeat([feats[1], feats[0]], key)).toBe(feats[1]);
        expect(resolveDetailFeat([feats[0]], key)).toBeNull();
    });

    it('società duplicate importate restano tradotte e segnalate', () => {
        const c = speech('bellflower-network', 'bellflower-network');
        const boxes = getFeatPlanChoices(c, itLabels);
        expect(boxes.every(b => b.duplicate)).toBe(true);
        expect(boxes.every(b => isPlanChoiceRequired(b, 4))).toBe(true);
        expect([...getFeatChoiceDisplayLabels(c, itLabels).values()]).toEqual([['Rete della Campanula'], ['Rete della Campanula']]);
        const rows = planRows(c).filter(r => r.id.endsWith('-secretSociety'));
        expect(rows.filter(isChoicePending)).toHaveLength(2);
        expect(rows.every(r => r.staleNote?.includes(italian['featChoice.alreadyChosen']))).toBe(true);
    });

    it('Pet segnala due Scurovisioni importate e richiede di nuovo i valori estranei', () => {
        const c: Character = { ...createEmptyCharacter(), level: 3, feats: [{ featId: 'pet', source: 'general', level: 3,
            choiceMap: { petHabitat: 'unknown', petAbility1: 'darkvision', petAbility2: 'darkvision' } }] };
        const boxes = getFeatPlanChoices(c, itLabels);
        expect.soft(boxes.slice(2).every(b => b.duplicate)).toBe(true);
        expect.soft(boxes.slice(2).every(b => isPlanChoiceRequired(b, 3))).toBe(true);
        expect.soft(isPlanChoiceRequired(boxes[1], 3)).toBe(true);
        expect.soft(getFeatChoiceDisplayLabels(c, itLabels).get(0)).toEqual(['Scurovisione', 'Scurovisione']);
        const rows = planRows(c).filter(r => r.id.includes('-petAbility'));
        expect(rows.filter(isChoicePending)).toHaveLength(2);
        expect(rows.every(r => r.staleNote?.includes(italian['featChoice.alreadyChosen']))).toBe(true);
        c.feats[0].choiceMap!.petAbility2 = 'invented';
        expect(isPlanChoiceRequired(getFeatPlanChoices(c, labels)[3], 3)).toBe(true);
    });

    it('Secret Speech offre le due società una sola volta fra copie dello stesso livello', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 4, feats:
            ['secret-speech', 'wbjTkaKRygpaZS0r'].map(featId => ({ featId, level: 4, source: 'skill' as const })) });
        const boxes = getFeatPlanChoices(c, labels);
        expect(boxes.map(b => b.prompt)).toEqual(['Secret society', 'Secret society']);
        expect(boxes[0].options.map(o => o.label).sort()).toEqual(['Bellflower Network', 'Lacunafex']);
        const one = boxes[0].select(c, 'bellflower-network');
        expect(boxes[1].select(one, 'bellflower-network')).toBe(one);
        expect(boxes[1].select(one, '  Bellflower Network  ')).toBe(one);
        const second = getFeatPlanChoices(one, itLabels, 1)[0];
        expect(second.options.map(o => o.label)).toEqual(['Lacunafex']);
        const two = second.select(one, 'lacunafex');
        const low = recalculateCharacter({ ...two, level: 3 });
        const shown = getFeatChoiceDisplayLabels(recalculateCharacter({ ...low, level: 4 }), itLabels);
        expect(shown.get(0)).toEqual(['Rete della Campanula']);
        expect(shown.get(1)).toEqual(['Lacunafex']);
    });

    it.each(['pet', '6yPrvbSDaa8glLjn'])('Pet %s mostra tipo libero, variante acquatica e due capacità distinte', featId => {
        let c = recalculateCharacter({ ...createEmptyCharacter(), level: 3, feats: [{ featId, source: 'general', level: 3 }] });
        const boxes = () => getFeatPlanChoices(c, itLabels, 0);
        expect(boxes().map(b => b.prompt)).toEqual(['Tipo di animale', 'Ambiente', 'Capacità 1', 'Capacità 2']);
        expect(boxes()[0].text).toBe(true);
        expect(boxes()[1].options.map(o => o.label)).toEqual(['Terrestre', 'Acquatico']);
        expect(boxes()[0].options.map(o => o.label).sort()).toEqual(['Gatto', 'Roditore', 'Uccello']);
        for (const box of boxes().slice(2)) expect(box.options.map(o => o.value).sort()).toEqual([
            'amphibious', 'burrower', 'climber', 'darkvision', 'echolocation', 'fast-movement', 'flier', 'manual-dexterity', 'scent', 'tough',
        ]);
        c = boxes()[0].select(c, 'Cavalluccio marino');
        c = boxes()[1].select(c, 'aquatic');
        c = boxes()[2].select(c, 'darkvision');
        expect(boxes()[3].options.map(o => o.value)).not.toContain('darkvision');
        expect(boxes()[3].select(c, 'darkvision')).toBe(c);
        c = boxes()[3].select(c, 'tough');
        const low = recalculateCharacter({ ...c, level: 2 });
        expect(getFeatChoiceDisplayLabels(recalculateCharacter({ ...low, level: 3 }), itLabels).get(0))
            .toEqual(['Cavalluccio marino', 'Acquatico', 'Scurovisione', 'Resistente']);
        expect(getFeatChoiceDisplayLabels(c, labels).get(0)).toEqual(['Cavalluccio marino', 'Aquatic', 'Darkvision', 'Tough']);
    });

    it('il piano mostra la specie del Pet senza trasformarla in una Sapienza', () => {
        const species = (name: string) => {
            const character = recalculateCharacter({ ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Fighter')!,
                feats: [{ featId: 'pet', level: 3, source: 'general', choiceMap: { petType: name } }] });
            return planRows(character).find(b => b.id === 'feat-0-petType')?.value;
        };
        expect.soft(species('cat')).toBe('Gatto');
        expect(species('Cavalluccio marino')).toBe('Cavalluccio marino');
    });

    it.each(['familiar', 'bcxIg7wi8ZAhvhOD', 'elver-pet', 'aBa7dGY2TuDE4R7A'])('il Pet interno di %s non chiede un secondo animale', grantedBy => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 1,
            feats: [{ featId: 'pet', source: 'bonus', level: 1, grantedBy }] });
        expect(getFeatPlanChoices(c, labels, 0).map(b => b.id)).toEqual([]);
    });

    it.each(['general-training', 'D3SuA5MaKucO1flE', "pirate's-pet", 'TICDIaGvSqWHncox', 'friend-of-the-sea', 'EzI59y5268cLH3Fe'])(
        'il Pet concesso da %s offre entrambe le capacità ordinarie', grantedBy => {
            const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId: 'pet', source: 'bonus', level: 4, grantedBy }] };
            const boxes = getFeatPlanChoices(c, itLabels);
            const pirate = ["pirate's-pet", 'TICDIaGvSqWHncox'].includes(grantedBy);
            const sea = ['friend-of-the-sea', 'EzI59y5268cLH3Fe'].includes(grantedBy);
            expect(boxes.map(b => b.prompt)).toEqual(['Tipo di animale', 'Ambiente',
                ...(sea ? ['Capacità concessa', 'Capacità concessa'] : []),
                'Capacità 1', 'Capacità 2', ...(pirate ? ['Capacità 3'] : [])]);
            if (['friend-of-the-sea', 'EzI59y5268cLH3Fe'].includes(grantedBy)) {
                expect(boxes[1].value).toBe('aquatic');
                expect(boxes[1].select(c, 'land')).toBe(c);
            }
            const [first, second] = boxes.filter(b => b.id.includes('-petAbility'));
            const chosen = second.select(first.select(c, 'scent'), 'climber');
            expect(getFeatChoiceDisplayLabels(chosen, itLabels).get(0)?.slice(-2)).toEqual(['Fiuto', 'Scalatore']);
        });

    it('il Pet del background Eagle Hunter può essere solo un’aquila', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), backgroundId: 'dy0D2mkooBgt06VW' });
        const type = getFeatPlanChoices(c, itLabels).find(b => b.id.endsWith('-petType'))!;
        expect(type).toMatchObject({ value: 'eagle', options: [{ value: 'eagle', label: 'Aquila' }] });
        expect(type.text).toBeFalsy();
        expect(type.select(c, 'cat')).toBe(c);
        expect([...getFeatChoiceDisplayLabels(c, itLabels).values()].flat()).toContain('Aquila');
    });

    const human = (extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 5,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: getClassIdByName('Fighter')!,
        feats: [{ featId: 'quah-bond', level: 5, source: 'ancestry' }], ...extra });
    const bondBoxes = (c: Character) => getFeatPlanChoices(c, labels, 0);
    const choose = (c: Character, skill: string) => bondBoxes(c)[0].select(c, skill);
    const assuredSkills = (c: Character) => c.skills.filter(s => s.assuranceRanks).map(s => s.name);
    const overlap = () => choose(human({ skillIncreases: { 3: 'Religion' } }), 'religion');

    it('Quah Bond dopo il cambio da Umano a Elfo sospende anche Assurance', () => {
        const c = choose(human(), 'medicine');
        const elf = recalculateCharacter({ ...c, ancestryId: ancestries.find(a => a.name === 'Elf')!.id });
        expect(getSkillRank(elf.skills, 'Medicine')).toBe('untrained');
        expect.soft(assuredSkills(elf)).toEqual([]);
        expect.soft(elf.feats.find(f => f.grantedBy === 'quah-bond')?.choices).toBeUndefined();
        expect.soft(bondBoxes(elf)[0].value).toBe('medicine');
        const empty = choose(elf, '');
        expect.soft(isChoicePending(planRows(empty).find(r => r.id.endsWith('-quahSkill'))!)).toBe(false);
        const saved = choose(empty, 'medicine');
        expect.soft(bondBoxes(saved)[0]).toMatchObject({ optional: true, value: 'medicine' });
        expect(assuredSkills(saved)).toEqual([]);
        expect(assuredSkills(recalculateCharacter({ ...saved, ancestryId: c.ancestryId }))).toEqual(['Medicine']);
    });

    it('Quah Bond senza quahSkill ignora la vecchia Assurance compilata a mano', () => {
        const c = human();
        c.feats.push({ featId: 'assurance', source: 'bonus', level: 5, grantedBy: 'quah-bond', choices: ['medicine'] });
        const reopened = recalculateCharacter(migrateCharacter(c));
        expect.soft(assuredSkills(reopened)).toEqual([]);
        expect(reopened.feats[1].choices).toBeUndefined();
        expect(isPlanChoiceRequired(bondBoxes(reopened)[0], 5)).toBe(true);
    });

    it('Quah Bond riapre la sostitutiva quando Furtività è diventata già addestrata', () => {
        const c = overlap();
        const chosen = bondBoxes(c)[1].select(c, 'Stealth');
        const changed = recalculateCharacter({ ...chosen, manualSkillTraining: ['Stealth'] });
        const box = bondBoxes(changed)[1];
        expect(assuredSkills(changed)).toEqual([]);
        expect.soft(box.options.map(o => o.value)).not.toContain('Stealth');
        expect(isPlanChoiceRequired(box, 5)).toBe(true);
        expect(assuredSkills(recalculateCharacter({ ...changed, manualSkillTraining: [] }))).toEqual(['Stealth']);
    });

    it.each([false, true])('Quah Bond addestra Sapienza (Guerra) con Assurance, tutte le abilità note %s', all => {
        const c = all ? choose(human({ manualSkillTraining: skills.filter(s => s.id !== 'lore').map(s => s.name) }), 'religion') : overlap();
        const box = bondBoxes(c)[1];
        expect(box?.options.map(o => o.value)).toContain('Lore');
        const lore = box.select(c, 'Lore');
        const subject = getFeatPlanChoices(lore, itLabels, 0).find(b => b.text)!;
        expect(isPlanChoiceRequired(subject, 5)).toBe(true);
        const chosen = recalculateCharacter(subject.select(lore, 'Sapienza (Guerra)'));
        expect(getSkillRank(chosen.skills, 'Warfare Lore')).toBe('trained');
        expect(assuredSkills(chosen)).toEqual(['Warfare Lore']);
        expect(getFeatChoiceDisplayLabels(chosen, itLabels).get(0)).toContain('Sapienza (Guerra)');
    });

    const chooseLore = (c: Character, name: string) => {
        const lore = bondBoxes(c)[1].select(c, 'Lore');
        return bondBoxes(lore)[2].select(lore, name);
    };

    it('Quah Bond conserva Guerra alla riconferma di Sapienza nel modale', () => {
        const c = chooseLore(overlap(), 'Sapienza (Guerra)');
        const box = getFeatPlanChoices(c, itLabels, 0)[1];
        expect(box.options.find(o => o.value === box.value)?.label).toBe('Sapienza');
        const confirmed = box.select(c, box.value);
        expect(confirmed.feats[0].choices).toEqual(['Warfare Lore']);
        expect(getSkillRank(confirmed.skills, 'Warfare Lore')).toBe('trained');
        expect(assuredSkills(confirmed)).toEqual(['Warfare Lore']);
        const cleared = bondBoxes(confirmed)[2].select(confirmed, '');
        expect(isPlanChoiceRequired(bondBoxes(cleared)[2], 5)).toBe(true);
        expect(assuredSkills(cleared)).toEqual([]);
    });

    it('Quah Bond conserva warfare lore importata alla riconferma di Sapienza', () => {
        const c = overlap();
        const imported = recalculateCharacter(migrateCharacter({
            ...c, feats: [{ ...c.feats[0], choices: ['warfare lore'] }, ...c.feats.slice(1)],
        }));
        expect(assuredSkills(imported)).toEqual(['Warfare Lore']);
        const box = getFeatPlanChoices(imported, itLabels, 0)[1];
        expect(box.value).toBe('Lore');
        const confirmed = box.select(imported, box.value);
        expect.soft(confirmed.feats[0].choices).toEqual(['Warfare Lore']);
        expect.soft(getSkillRank(confirmed.skills, 'Warfare Lore')).toBe('trained');
        expect(assuredSkills(confirmed)).toEqual(['Warfare Lore']);
    });

    it('Quah Bond mostra il suggerimento Sapienza Elfica nei Talenti', () => {
        const c = overlap();
        const lore = bondBoxes(c)[1].select(c, 'Lore');
        const subject = getFeatPlanChoices(lore, itLabels, 0)[2];
        const option = subject.options.find(o => o.value === 'Elven Lore')!;
        expect(option.label).toBe('Sapienza Elfica');
        const chosen = subject.select(lore, option.value);
        expect(getFeatChoiceDisplayLabels(chosen, itLabels).get(0)).toEqual(['Lyrune-Quah — Religione', option.label]);
    });

    it('Quah Bond mostra Valleverde come Sapienza nel piano e nei Talenti', () => {
        const c = chooseLore(overlap(), 'Valleverde');
        const label = planRows(c).find(r => r.id.endsWith('-quahLore'))?.value;
        expect(label).toBe('Sapienza (Valleverde)');
        expect(getFeatChoiceDisplayLabels(c, itLabels).get(0)).toEqual(['Lyrune-Quah — Religione', label]);
        expect(getFeatChoiceDisplayLabels(c, labels).get(0)).toContain('Valleverde Lore');
    });

    it.each(['Animista', 'Dedizione'])('Quah Bond mantiene Agricoltura durante la sintonia del Custode (%s)', source => {
        const c = human({ classId: getClassIdByName(source === 'Animista' ? 'Animist' : 'Fighter')!, manualSkillTraining: ['Religion'] });
        const chosen = chooseLore(choose(c, 'religion'), 'Farming Lore');
        expect(assuredSkills(chosen)).toEqual(['Farming Lore']);
        const apparition = 'custodian-of-groves';
        const attuned = recalculateCharacter(source === 'Animista'
            ? { ...chosen, animistApparitions: { boundApparitions: [apparition] } }
            : { ...chosen, feats: [...chosen.feats, { featId: 'animist-dedication', source: 'class', level: 2,
                choiceMap: { apparition, apparitionAttunement: apparition } }] });
        expect(getSkillRank(attuned.skills, 'Herbalism Lore')).toBe('trained');
        expect.soft(assuredSkills(attuned)).toEqual(['Farming Lore']);
        expect(bondBoxes(attuned)[2]?.value).toBe('Farming Lore');
        const changed = recalculateCharacter({ ...attuned, animistApparitions: undefined,
            feats: attuned.feats.map(f => f.featId === 'animist-dedication' ? { ...f, choiceMap: { apparition } } : f) });
        expect(assuredSkills(changed)).toEqual(['Farming Lore']);
        expect(getSkillRank(changed.skills, 'Farming Lore')).toBe('trained');
    });

    it.each(['Investigator', 'Thaumaturge'])('Quah Bond ignora la preparazione temporanea di %s', cls => {
        const investigator = cls === 'Investigator';
        const skill = investigator ? 'nature' : 'medicine';
        const c = human({ classId: getClassIdByName(cls)! });
        if (investigator) c.feats.push({ featId: 'flexible-studies', source: 'class', level: 1, choiceMap: { flexibleStudies: skill } });
        else c.thaumaturgeImplements = { implements: ['tome'], tomeSkills: ['Medicine'], esotericaPool: 0 };
        expect(getSkillRank(recalculateCharacter(c).skills, investigator ? 'Nature' : 'Medicine')).toBe(investigator ? 'trained' : 'expert');
        const chosen = choose(c, skill);
        expect.soft(bondBoxes(chosen)).toHaveLength(1);
        expect.soft(assuredSkills(chosen)).toEqual([investigator ? 'Nature' : 'Medicine']);
        const changed = recalculateCharacter({ ...chosen, thaumaturgeImplements: undefined,
            feats: chosen.feats.map(f => f.featId === 'flexible-studies' ? { ...f, choiceMap: { flexibleStudies: 'survival' } } : f) });
        expect(assuredSkills(changed)).toEqual(assuredSkills(chosen));
    });

    it('Quah Bond ricollega una sola Assurance importata con grantedBy Foundry', () => {
        const c = human();
        c.feats.push({ featId: 'W6Gl9ePmItfDHji0', source: 'bonus', level: 5, grantedBy: 'liqDAd5xk2b3xzeE' });
        const chosen = choose(c, 'medicine');
        expect.soft(chosen.skills.find(s => s.name === 'Medicine')?.assuranceRanks).toBe(1);
        const children = chosen.feats.filter(f => f.grantedBy === 'liqDAd5xk2b3xzeE' || f.grantedBy === 'quah-bond');
        expect(children).toHaveLength(1);
        expect(children[0].choiceParentId).toBe(chosen.feats[0].planChoiceId);
    });

    it('Quah Bond ritrova una sola Assurance anche riaprendo una scheda con entrambe le concessioni', () => {
        const c = choose(human(), 'medicine');
        const child = c.feats.find(f => f.grantedBy === 'quah-bond')!;
        const duplicate = { ...child, grantedBy: 'liqDAd5xk2b3xzeE', choiceParentId: undefined };
        const reopened = recalculateCharacter({ ...c, feats: [...c.feats, duplicate] });
        expect(reopened.skills.find(s => s.name === 'Medicine')?.assuranceRanks).toBe(1);
        expect(reopened.feats.filter(f => f.choices?.[0] === 'medicine')).toHaveLength(1);
    });

    it('Quah Bond assegna Assurance alla nuova Sapienza anche con la figlia salvata prima del genitore', () => {
        const c = overlap();
        const chosen = bondBoxes(c)[1].select(c, 'Warfare Lore');
        const reopened = recalculateCharacter({ ...chosen, feats: [...chosen.feats].reverse() });
        expect(assuredSkills(reopened)).toEqual(['Warfare Lore']);
    });

    it('Quah Bond non crea Invented Skill né conserva una sostitutiva estranea', () => {
        const c = overlap();
        const imported = recalculateCharacter({ ...c, feats: [{ ...c.feats[0], choices: ['Invented Skill'] }, ...c.feats.slice(1)] });
        expect.soft(imported.skills.map(s => s.name)).not.toContain('Invented Skill');
        expect.soft(assuredSkills(imported)).toEqual([]);
        expect.soft(isPlanChoiceRequired(bondBoxes(imported)[1], 5)).toBe(true);
        expect(bondBoxes(c)[1].select(c, 'Invented Skill') === c).toBe(true);
    });

    it('Quah Bond mostra Furtività non attiva quando Religione perde il precedente addestramento', () => {
        const c = overlap();
        const changed = recalculateCharacter({ ...bondBoxes(c)[1].select(c, 'Stealth'), skillIncreases: {} });
        const inactive = new Set<string>();
        expect(getFeatChoiceDisplayLabels(changed, itLabels, undefined, inactive).get(0))
            .toEqual(['Lyrune-Quah — Religione', 'Furtività, non attiva']);
        expect(inactive.has('Furtività, non attiva')).toBe(true);
    });

    it('svuotare il quah toglie la sola Assurance concessa e lascia intatte le altre copie', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 5, classId: getClassIdByName('Fighter')!,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id, skillIncreases: { 3: 'Stealth' },
            feats: [{ featId: 'quah-bond', source: 'ancestry', level: 5 },
                { featId: 'assurance', source: 'skill', level: 4, choices: ['stealth'] }] });
        const pick = getFeatPlanChoices(c, labels, 0)[0];
        const chosen = pick.select(c, 'medicine');
        expect(chosen.skills.filter(s => s.assuranceRanks).map(s => s.name).sort()).toEqual(['Medicine', 'Stealth']);
        const cleared = pick.select(chosen, '');
        expect(cleared.skills.filter(s => s.assuranceRanks).map(s => s.name)).toEqual(['Stealth']);
        expect(getSkillRank(cleared.skills, 'Medicine')).toBe('untrained');
    });

    it.each(['quah-bond', 'liqDAd5xk2b3xzeE'])('Quah Bond %s addestra e vincola Assurance anche dopo una sostituzione', featId => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 5, classId: getClassIdByName('Fighter')!,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id, skillIncreases: { 3: 'Religion' },
            feats: [{ featId, source: 'ancestry', level: 5 }] });
        const boxes = (pg: Character) => getFeatPlanChoices(pg, itLabels, 0);
        const assured = (pg: Character) => pg.skills.filter(s => s.assuranceRanks).map(s => s.name);
        expect(boxes(c)).toHaveLength(1);
        expect(boxes(c)[0].options).toHaveLength(7);
        expect(Object.fromEntries(boxes(c)[0].options.map(o => [o.value, o.label]))).toEqual({
            religion: 'Lyrune-Quah — Religione', athletics: 'Shadde-Quah — Atletica', nature: 'Shriikirri-Quah — Natura',
            diplomacy: 'Shundar-Quah — Diplomazia', intimidation: 'Sklar-Quah — Intimidazione', medicine: 'Skoan-Quah — Medicina',
            acrobatics: 'Tamiir-Quah — Acrobazia',
        });
        const direct = boxes(c)[0].select(c, 'medicine');
        expect(getSkillRank(direct.skills, 'Medicine')).toBe('trained');
        expect(assured(direct)).toEqual(['Medicine']);
        expect(getFeatPlanChoices(direct, labels)).toHaveLength(1);
        const overlap = boxes(direct)[0].select(direct, 'religion');
        expect(assured(overlap)).toEqual([]);
        const replacement = boxes(overlap)[1];
        expect(replacement.options.map(o => o.label)).not.toContain('Religione');
        const chosen = replacement.select(overlap, 'Stealth');
        expect(getSkillRank(chosen.skills, 'Stealth')).toBe('trained');
        expect(getSkillRank(chosen.skills, 'Religion')).toBe('trained');
        expect(assured(chosen)).toEqual(['Stealth']);
        expect(chosen.feats.find(f => f.grantedBy === 'quah-bond')?.choices).toEqual(['stealth']);
        const low = recalculateCharacter({ ...chosen, level: 4 });
        expect(assured(low)).toEqual([]);
        expect(getSkillRank(low.skills, 'Stealth')).toBe('untrained');
        expect(assured(recalculateCharacter({ ...low, level: 5 }))).toEqual(['Stealth']);
        const changed = recalculateCharacter({ ...chosen, skillIncreases: {} });
        expect(assured(changed)).toEqual(['Religion']);
        expect(getSkillRank(changed.skills, 'Stealth')).toBe('untrained');
        expect(assured(recalculateCharacter({ ...changed, skillIncreases: { 3: 'Religion' } }))).toEqual(['Stealth']);
    });
});

describe('Kreighton', () => {
    it('il piano richiede una specialità, anche con una scelta importata non testuale', () => {
        const c = migrateCharacter({ ...createEmptyCharacter(), level: 4, feats: [{ featId: 'kIXFNPFBStOKunq4', level: 4,
            source: 'skill', choiceMap: { crossoverSkill1: 'lore', crossoverLore: 42 } }] });
        expect(getFeatPlanChoices(c, itLabels).find(s => s.text)?.value).toBe('');
    });
    it('Lore da sola lascia vuota la specialità', () => {
        const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId: 'kIXFNPFBStOKunq4', level: 4, source: 'skill' }] };
        const picked = getFeatPlanChoices(c, labels)[0].select(c, 'lore');
        const generic = getFeatPlanChoices(picked, labels).find(s => s.text)!.select(picked, 'Lore');
        expect(getFeatPlanChoices(generic, labels).find(s => s.text)?.value).toBe('');
    });
    it.each(["kreighton's-cognitive-crossover", 'kIXFNPFBStOKunq4'])('due abilità distinte e reazione al livello del talento (%s)', featId => {
        const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId, level: 4, source: 'skill' }] };
        const [first, second] = getFeatPlanChoices(c, labels);
        expect(first?.options.map(o => o.label)).toEqual(['Arcana', 'Crafting', 'Lore', 'Medicine', 'Nature', 'Occultism', 'Religion', 'Society']);
        expect(second.id).not.toBe(first.id);
        const one = first.select(c, 'arcana');
        expect(getFeatPlanChoices(one, labels)[1].options.some(o => o.value === 'arcana')).toBe(false);
        expect(second.select(one, 'arcana')).toBe(one);
        const two = second.select(one, 'society');
        expect.soft(hasShownFeatChoices(two)).toBe(true);
        expect.soft(getFeatChoiceDisplayLabels(two, itLabels).get(0)).toEqual(['Arcano', 'Società']);
        const action = getCharacterActions(two, 'it').find(a => a.name.includes('Kreighton'))!;
        expect.soft(action.description).toContain('Arcano ↔ Società');
        expect.soft(action.rawDescription).toContain('Arcano ↔ Società');
        expect.soft(getCharacterActions(two, 'en').find(a => a.name.includes('Kreighton'))?.description).toContain('Arcana ↔ Society');
        expect(getFeatPlanChoices(two, itLabels).map(s => s.options.find(o => o.value === s.value)?.label)).toEqual(['Arcano', 'Società']);
        expect(getFeatPlanChoices(two, itLabels).map(s => s.prompt)).toEqual([
            'Se Ricordare Conoscenze con Società non dà informazioni, riprova con', 'Se Ricordare Conoscenze con Arcano non dà informazioni, riprova con',
        ]);
        expect(getFeatPlanChoices(two, labels)[0].options.some(o => o.value === 'society')).toBe(false);
        expect(c.feats[0].choiceMap).toBeUndefined();
        const low = { ...two, level: 3 };
        expect(getFeatPlanChoices(low, labels).map(s => s.value)).toEqual(['arcana', 'society']);
        const reaction = (sheet: Character) => getCharacterActions(sheet, 'en').find(a => a.name.includes('Kreighton'));
        expect(reaction(low)).toBeUndefined();
        expect(reaction({ ...low, level: 4 })?.cost).toBe('reaction');
    });

    it('una Sapienza specifica senza concedere addestramento', () => {
        const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId: 'kIXFNPFBStOKunq4', level: 4, source: 'skill' }] };
        const picked = getFeatPlanChoices(c, labels)[1].select(c, 'lore');
        const lore = getFeatPlanChoices(picked, labels).find(s => s.text)!;
        const saved = lore.select(picked, 'Warfare Lore');
        expect(getFeatPlanChoices(saved, labels).find(s => s.text)?.value).toBe('Warfare Lore');
        expect(saved.skills.some(s => s.name === 'Warfare Lore')).toBe(false);
        const paired = getFeatPlanChoices(saved, labels)[0].select(saved, 'nature');
        expect(getFeatPlanChoices(paired, labels)[0].prompt).toContain('Recall Knowledge with Warfare Lore');
        expect(getFeatChoiceDisplayLabels(paired, itLabels).get(0)).toEqual(['Natura', 'Sapienza (Guerra)']);
        expect(getCharacterActions(paired, 'it').find(a => a.name.includes('Kreighton'))?.description).toContain('Natura ↔ Sapienza (Guerra)');
        const changed = getFeatPlanChoices(saved, labels)[1].select(saved, 'nature');
        expect(getFeatPlanChoices(changed, labels)).toHaveLength(2);
        expect(changed.feats[0].choiceMap).not.toHaveProperty('crossoverLore');
        const again = getFeatPlanChoices(changed, labels)[1].select(changed, 'lore');
        expect(getFeatPlanChoices(again, labels).find(s => s.text)?.value).toBe('');
    });
});

// Aldori Duelist Dedication taken at level 2 (each skill offered "untrained -> trained" or "trained -> expert", by the rank
// the character had BEFORE the feat). The Fighter is trained in Athletics from level 1; Athletics goes to expert at level 3.
// The choice belongs to the character as he was at the slot's level (2), never to the character as he is now (B598).
const aldori = (level: number): Character => {
    const base = createEmptyCharacter();
    return {
        ...base, classId: getClassIdByName('Fighter')!, level,
        variantRules: { ...base.variantRules, freeArchetype: true },
        skillIncreases: { 3: 'athletics' },
        feats: [{ featId: 'aldori-duelist-dedication', level: 2, source: 'class', slotType: 'archetype' }],
    };
};

const skillOptions = (character: Character) =>
    getFeatPlanChoices(character, labels).find(s => s.options.some(o => /slug/.test(o.value)))?.options.map(o => o.label) ?? [];

describe('Rank-gated sub-choices are judged on the build at the slot level, not the current level (B598)', () => {
    it('level 10, feat taken at level 2: Athletics (trained at 2, expert only from 3) is still offered', () => {
        expect(skillOptions(aldori(10))).toEqual(['Acrobatics', 'Athletics']);
    });

    it('level 2 and level 10 offer the same options, so lowering and raising the level changes nothing', () => {
        expect(skillOptions(aldori(2))).toEqual(skillOptions(aldori(10)));
    });

    it('below the slot (level 1) the feat stays in the plan and the choice still resolves', () => {
        const character = aldori(1);
        expect(character.feats).toHaveLength(1);
        expect(() => getFeatPlanChoices(character, labels)).not.toThrow();
        expect(skillOptions(character)).toEqual(skillOptions(aldori(2)));
    });
});
