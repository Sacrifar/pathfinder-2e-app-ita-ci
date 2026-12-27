import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider } from '../hooks/useLanguage';
import { CharacterChoiceModal } from '../components/desktop/CharacterChoiceModal';
import { SkillTrainingModal } from '../components/desktop/SkillTrainingModal';
import { createEmptyCharacter } from '../types';
import { migrateCharacter } from '../types/character';
import type { Character, CharacterFeat } from '../types';
import { classes, ancestries, heritages, backgrounds } from '../data';
import { getFeatById, getSpells } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { migrateFeatPlanChoices } from './featChoiceMigration';
import { getFeatChoiceValue, parseGrantedItems } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { applyFeatSelection } from './featSelection';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getLanguageChoices } from './recalcMovementSenses';
import { getSkillTrainingPicks, getSkillTrainingSlots } from './skillTrainingSlots';

const labels = { t: (key: string) => en[key] || key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const classId = (name: string) => classes.find(c => c.name === name)!.id;
const character = (patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classId('Fighter'), ...patch,
});
const taken = (featId: string, choices?: string[], level = 1): CharacterFeat => ({ featId, choices, level, source: 'general', slotType: 'general' });
const sections = (ch: Character) => buildLevelSections({
    character: ch, ...labels, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
    selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: classes.find(c => c.id === ch.classId),
    onOpenSelection: () => {}, openChoiceModal: () => {},
});

describe('feat child slots shared by the desktop and mobile plan', () => {
    it('adds an unanswered Assurance slot immediately; parent details do not supply its choice', () => {
        const ch = character({ manualSkillTraining: ['Athletics'], feats: [taken('assurance')] });
        const [slot] = getFeatPlanChoices(ch, labels);
        expect(slot.value).toBe('');
        expect(slot.options.some(o => o.value === 'Athletics')).toBe(true);
        const rows = sections(ch).flatMap(s => s.choices).filter(c => 'parentId' in c && c.parentId === 'feat-0');
        expect(rows).toHaveLength(1);
        expect(rows[0].required).toBe(true);
    });

    it('Natural Skill creates TWO independent slots; replacing one keeps the other and drops its old training', () => {
        const ch = character({ feats: [taken('natural-skill')] });
        expect(getFeatPlanChoices(ch, labels)).toHaveLength(2);
        const first = getFeatPlanChoices(ch, labels)[0].select(ch, 'Arcana');
        const second = getFeatPlanChoices(first, labels)[1];
        expect(second.options.some(o => o.value === 'Arcana')).toBe(false);
        const both = second.select(first, 'Religion');
        const changed = getFeatPlanChoices(both, labels)[0].select(both, 'Society');
        expect(changed.feats[0].choices).toEqual(['Society', 'Religion']);
        expect(changed.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        expect(changed.skills.find(s => s.name === 'Religion')?.proficiency).toBe('trained');
        expect(both.feats[0].choices).toEqual(['Arcana', 'Religion']);
    });

    it('edits exactly one repeated feat, including two copies at the same level and with mixed ids', () => {
        const feat = getFeatById('assurance')!;
        const ch = character({ manualSkillTraining: ['Medicine', 'Survival'], feats: [
            taken(feat.rawId!, ['Medicine']), taken(feat.id, ['Survival']),
        ] });
        const original = JSON.stringify(ch);
        const changed = setFeatPlanChoice(ch, 1, 'assurance', 'Athletics');
        expect(changed.feats[0]).toEqual(ch.feats[0]);
        expect(changed.feats[1].choices).toEqual(['Athletics']);
        expect(JSON.stringify(ch)).toBe(original);
    });

    it('removes stale bare/raw-id aliases when changing a choice', () => {
        const feat = getFeatById('assurance')!;
        const ch = character({ feats: [{ ...taken(feat.rawId!), choices: ['Athletics'], choiceMap: {
            assurance: 'Athletics', [`${feat.rawId}_assurance_0`]: 'Athletics',
        } }] });
        const changed = setFeatPlanChoice(ch, 0, 'assurance', 'Medicine');
        expect(getFeatChoiceValue(changed.feats[0], feat, 'assurance')).toBe('Medicine');
        expect(Object.values(changed.feats[0].choiceMap!)).toEqual(['Medicine']);
    });

    it('preserves future-level choices and only applies their effects at the relevant level', () => {
        const ch = character({ level: 7, feats: [taken('natural-skill', ['Arcana', 'Religion'], 7)] });
        const down = recalculateCharacter({ ...ch, level: 1 });
        expect(down.feats).toEqual(ch.feats);
        expect(down.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        expect(getFeatPlanChoices(down, labels).map(s => s.value)).toEqual(['Arcana', 'Religion']);
        const up = recalculateCharacter({ ...down, level: 7 });
        expect(up.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('trained');
    });

    it('adds slots for a granted feat immediately, including two copies of a grant', () => {
        const feat = getFeatById('elemental-trade')!;
        const selected = applyFeatSelection(character(), { feat, source: 'ancestry', slotType: 'ancestry', level: 1, grantedItems: parseGrantedItems(feat) }, 0)!;
        const slots = getFeatPlanChoices(selected, labels).filter(s => s.label === 'Specialty Crafting');
        expect(slots).toHaveLength(2);
        expect(slots.map(s => s.value)).toEqual(['stonemasonry', 'blacksmithing']);
        const changed = slots[1].select(selected, 'woodworking');
        expect(getFeatPlanChoices(changed, labels).filter(s => s.label === 'Specialty Crafting').map(s => s.value)).toEqual(['stonemasonry', 'woodworking']);
    });

    it('Basic Dogma grants a separate Domain Initiate child with a domain slot', () => {
        const ch = character({ level: 4, feats: [taken('basic-dogma', undefined, 4)] });
        const slot = getFeatPlanChoices(ch, labels).find(s => s.id.endsWith('-basicDogma'))!;
        const changed = slot.select(ch, 'domain-initiate');
        expect(changed.feats.some(f => f.featId === 'domain-initiate')).toBe(true);
        expect(getFeatPlanChoices(changed, labels).filter(s => s.label === 'Domain Initiate')).toHaveLength(1);
        const replaced = getFeatPlanChoices(changed, labels).find(s => s.id.endsWith('-basicDogma'))!.select(changed, 'healing-hands');
        expect(replaced.feats.some(f => f.featId === 'domain-initiate')).toBe(false);
    });

    it('Skill Mastery has two skill slots plus a feat slot', () => {
        const ch = character({ level: 10, feats: [taken('skill-mastery', undefined, 10)] });
        expect(getFeatPlanChoices(ch, labels).map(s => s.id.split('-').pop())).toEqual(['skillMaster', 'skillExpert', 'skillMastery']);
    });

    it('preserves another same-level copy\'s granted feat when replacing a granted choice', () => {
        const root = (skill: string, child: string) => ({ ...taken('skill-mastery', ['Athletics', skill, child], 10), choiceMap: {
            'skill-mastery_skillMaster_0': 'Athletics', 'skill-mastery_skillExpert_1': skill, 'skill-mastery_skillMastery_2': child,
        } });
        const ch = character({ level: 10, feats: [root('Medicine', 'battle-medicine'), root('Religion', 'assurance'),
            { ...taken('battle-medicine', undefined, 10), source: 'bonus', grantedBy: 'skill-mastery' },
            { ...taken('assurance', ['Religion'], 10), source: 'bonus', grantedBy: 'skill-mastery' },
        ] });
        const original = JSON.stringify(ch);
        const changed = setFeatPlanChoice(ch, 1, 'skillMastery', 'continual-recovery');
        expect(changed.feats.some(f => f.featId === 'battle-medicine')).toBe(true);
        expect(changed.feats.some(f => f.featId === 'continual-recovery')).toBe(true);
        expect(changed.feats.some(f => f.featId === 'assurance')).toBe(false);
        expect(JSON.stringify(ch)).toBe(original);
    });

    it('Celestial, Fiendish and Methodical Magic each grant TWO spell slots, with legacy Methodical picks migrated', () => {
        for (const id of ['celestial-magic', 'fiendish-magic', 'methodical-magic']) {
            const ch = character({ level: 9, feats: [taken(id, id === 'methodical-magic' ? ['calm'] : undefined, 9)] });
            const slots = getFeatPlanChoices(ch, labels);
            expect(slots, id).toHaveLength(2);
            if (id === 'methodical-magic') expect(slots[0].value).toBe(getSpells().find(s => s.name === 'Calm')!.id);
            const first = slots[0].select(ch, slots[0].options[0].value);
            const second = getFeatPlanChoices(first, labels)[1];
            expect(second.options.some(o => o.value === slots[0].options[0].value)).toBe(false);
            const both = second.select(first, second.options[0].value);
            const innate = both.spellcasting?.innateSpells?.filter(s => s.sourceType === 'feat') || [];
            expect(innate).toHaveLength(2);
        }
    });
});

describe('S18: la scelta figlia dice cosa si sceglie, non «Addestramento abilità» / «Talento»', () => {
    const labelsIt = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (entity: { name: string }) => entity.name };
    const prompt = (ch: Character, l: typeof labels | typeof labelsIt = labels) => getFeatPlanChoices(ch, l)[0].prompt;

    it('Assurance chiede una «Skill», non il «Skill Training» del talento Addestramento abilità', () => {
        const ch = character({ manualSkillTraining: ['Athletics'], feats: [taken('assurance')] });
        expect(prompt(ch)).toBe('Skill');
        expect(prompt(ch)).not.toBe(en['builder.skillTraining']);
        expect(prompt(ch, labelsIt)).toBe('Abilità');
        expect(prompt(ch, labelsIt)).not.toBe(italian['builder.skillTraining']);
    });

    it('General Training chiede un talento generico, in inglese e in italiano', () => {
        const ch = character({ level: 3, feats: [taken('general-training', undefined, 1)] });
        expect(prompt(ch)).toBe('General Feat');
        expect(prompt(ch, labelsIt)).toBe('Talento generico');
    });

    it('Natural Ambition chiede un talento di classe, non un generico «Feat»', () => {
        const ch = character({ feats: [taken('natural-ambition')] });
        expect(prompt(ch)).toBe('Class Feat');
        expect(prompt(ch, labelsIt)).toBe('Talento di classe');
    });

    it('la riga del piano mostra «<talento> — <tipo>»', () => {
        const ch = character({ manualSkillTraining: ['Athletics'], feats: [taken('assurance')] });
        const row = sections(ch).flatMap(s => s.choices).find(c => 'parentId' in c && c.parentId === 'feat-0');
        expect(row?.label).toBe('Assurance — Skill');
    });
});

describe('migration and feature-specific slots', () => {
    it.each([12, 20])('does not reuse a compact mapped feat choice as a skill choice at level %s', level => {
        const feat = getFeatById('skill-mastery')!;
        const child = level === 12 ? 'unusual-treatment' : 'shameless-request';
        const ch = { ...createEmptyCharacter(), feats: [{ ...taken(feat.rawId!, [child], level),
            choiceMap: { [`${feat.id}_skillMastery_0`]: child },
        }] };
        const original = JSON.stringify(ch);
        const migrated = migrateFeatPlanChoices(ch);
        expect(migrated.feats[0].choices).toEqual(['', '', child]);
        expect(getFeatChoiceValue({ choiceMap: migrated.feats[0].choiceMap }, feat, 'skillMaster')).toBeUndefined();
        expect(getFeatChoiceValue({ choiceMap: migrated.feats[0].choiceMap }, feat, 'skillExpert')).toBeUndefined();
        expect(getFeatChoiceValue(migrated.feats[0], feat, 'skillMastery')).toBe(child);
        expect(migrateFeatPlanChoices(migrated)).toBe(migrated);
        expect(JSON.stringify(ch)).toBe(original);
    });

    it('normalizes legacy positional and raw-id maps idempotently without losing future or unknown choices', () => {
        const feat = getFeatById('natural-skill')!;
        const ch = { ...createEmptyCharacter(), feats: [{ ...taken(feat.rawId!, ['Arcana', 'Religion', 'legacy-note'], 15),
            choiceMap: { [`${feat.rawId}_skillTwo_0`]: 'Society', custom: 'untouched' },
        }] };
        const original = JSON.stringify(ch);
        const migrated = migrateFeatPlanChoices(ch);
        expect(migrated.feats[0].choices).toEqual(['Arcana', 'Society', 'legacy-note']);
        expect(migrated.feats[0].choiceMap?.custom).toBe('untouched');
        expect(migrateFeatPlanChoices(migrated)).toBe(migrated);
        expect(JSON.stringify(ch)).toBe(original);
    });

    it('keeps separate indexed values when Foundry repeats the same ChoiceSet flag', () => {
        const first = taken('versatile-mutation', ['acid', '', ''], 8);
        const second = taken('versatile-mutation', ['', 'cold', 'fire'], 16);
        const ch = character({ level: 16, feats: [first, second] });
        expect(ch.feats[1].choices).toEqual(['', 'cold', 'fire']);
        const slots = getFeatPlanChoices(ch, labels).filter(s => s.parentId === 'feat-1');
        expect(slots.map(s => s.value)).toEqual(['cold', 'fire']);
        const changed = slots[0].select(ch, 'sonic');
        expect(changed.feats[1].choices).toEqual(['', 'sonic', 'fire']);
        expect(changed.feats[0]).toEqual(ch.feats[0]);
        expect(migrateFeatPlanChoices(changed).feats[1].choices).toEqual(['', 'sonic', 'fire']);
    });

    it('imports the old archetype modal state into the feat without clearing it', () => {
        const base = character({ feats: [taken('gunslinger-dedication', undefined, 2)], level: 2 });
        const migrated = migrateFeatPlanChoices({ ...base, gunslingerArchetype: {
            selectedWay: 'sniper', deeds: { hasInitialDeed: false, hasSlingersReload: false },
            proficiencies: { gunslingerDC: { trained: true, expert: false }, perception: { master: false } }, lastUpdated: 'old',
        } });
        const slot = getFeatPlanChoices(migrated, labels).find(s => s.id.endsWith('-way'))!;
        expect(slot.value).toBe('sniper');
        const changed = slot.select(migrated, 'drifter');
        expect(changed.gunslingerArchetype?.selectedWay).toBe('drifter');
        expect(migrated.gunslingerArchetype?.selectedWay).toBe('sniper');
    });

    it.each([
        ['psychic-dedication', '-consciousMind', 'psychicArchetype', 'selectedConsciousMind'],
        ['swashbuckler-dedication', '-swashbucklersStyle', 'swashbucklerArchetype', 'selectedStyle'],
        ['thaumaturge-dedication', '-implement', 'thaumaturgeArchetype', 'selectedImplement'],
        ['werecreature-dedication', '-werecreatureDedication', 'werecreatureArchetype', 'selectedType'],
    ] as const)('%s: the archetype choice is reachable from the plan and stored in the character', (slug, suffix, field, prop) => {
        const base = character({ feats: [taken(slug, undefined, 2)], level: 2 });
        const slot = getFeatPlanChoices(base, labels).find(s => s.id.endsWith(suffix))!;
        expect(slot).toBeDefined();
        expect(slot.options.length).toBeGreaterThan(1);
        const picked = slot.options[1].value;
        const changed = slot.select(base, picked);
        expect((changed[field] as Record<string, unknown> | undefined)?.[prop]).toBe(picked);
    });

    it('Ghost exposes two saved text choices in two slots, including characters stored by raw id', () => {
        const feat = getFeatById('ghost-dedication')!;
        const ch = character({ feats: [taken(feat.rawId!, ['boundSite:Old tower', 'unfinishedBusiness:Find my family'], 2)] });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.parentId === 'feat-0');
        expect(slots).toHaveLength(2);
        expect(slots.map(s => s.value)).toEqual(['Old tower', 'Find my family']);
        const changed = slots[0].select(ch, 'Harbour');
        expect(changed.feats[0].choices).toEqual(['unfinishedBusiness:Find my family', 'boundSite:Harbour']);
    });

    it('Esoterica has THREE slots: trained skill and two simultaneous cantrips', () => {
        const ch = character({ classId: classId('Investigator'), classSpecializationId: 'method_esoterica' });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('esoterica-'));
        expect(slots).toHaveLength(3);
        expect(slots[1].options.length).toBeGreaterThan(0);
        const chosen = slots[1].select(ch, slots[1].options[0].value);
        expect(chosen.esoterica?.divineCantrip).toBe(slots[1].options[0].value);
    });

    it('Necromancer has independent fatal-method and fascination slots', () => {
        const ch = character({ classId: classId('Necromancer') });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('necromancer-'));
        expect(slots).toHaveLength(2);
        const first = slots[0].select(ch, slots[0].options[0].value);
        const both = slots[1].select(first, slots[1].options[0].value);
        expect(both.classSpecializationId).toEqual([slots[0].options[0].value, slots[1].options[0].value]);
    });

    it('Exemplar has three separate ikon slots and keeps an additional ikon above the current level', () => {
        const ch = character({ classId: classId('Exemplar'), feats: [taken('additional-ikon', undefined, 8)] });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('exemplar-ikon-'));
        expect(slots.map(s => s.level)).toEqual([1, 1, 1, 8]);
        expect(getFeatPlanChoices(ch, labels)).toHaveLength(0);
    });

    it('le impressioni offrono le icone possedute del tipo indicato, anche quelle non di arma', () => {
        const body = 'GyvVXuL0fDaNsa93', worn = 'lJAQPRT2t8IABR4v', weapon = 'Jm8L7uSM01pJxSiW';
        const ch = character({ classId: classId('Exemplar'), level: 20, exemplarIkons: { selectedIkons: [body, worn, weapon] } });
        for (const [ids, expected] of [
            ['leap-the-falls riddle-the-sphinx breath-of-vital-ash gift-of-the-immortal-herb', [body]],
            ['shield-of-stone destined-victory mark-of-the-sage shroud-of-ghosts', [worn]],
            ['journey-of-the-sky-chariot warped-by-rage crown-of-rule', [body, worn]],
            ['follow-the-threads-of-fate steel-on-steel', [worn, weapon]],
            ['twin-stars', [weapon]],
        ] as const) {
            for (const id of ids.split(' ')) {
                const f = getFeatById(id)!;
                const [box] = getFeatPlanChoices({ ...ch, feats: [taken(f.rawId!, undefined, f.level)] }, labels);
                expect(box.options.map(o => o.value), id).toEqual(expected);
            }
        }
    });

    it('Mani del Selvaggio resta al suo posto tra le tre icone e si offre solo come arma', () => {
        const hands = 'MhM6u4Stl0jV6CF2', body = 'GyvVXuL0fDaNsa93', bow = 'Jm8L7uSM01pJxSiW';
        const selectedIkons = [body, hands, bow];
        const ch = character({ classId: classId('Exemplar'), level: 10, exemplarIkons: { selectedIkons, activeIkon: hands } });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('exemplar-ikon-'));
        expect(slots.map(s => s.value)).toEqual(selectedIkons);
        expect(slots.filter(s => s.options.some(o => o.value === hands))).toEqual([slots[1]]);
        for (const [ids, expected] of [
            [['twin-stars', 'red-gold-mortality', "through-the-needle's-eye"], [hands, bow]],
            [['leap-the-falls', 'riddle-the-sphinx', 'breath-of-vital-ash'], [body]],
        ] as const) {
            for (const id of ids) {
                const feat = getFeatById(id)!;
                for (const featId of [feat.id, feat.rawId!]) {
                    const [box] = getFeatPlanChoices({ ...ch, feats: [taken(featId, undefined, feat.level)] }, labels);
                    expect.soft(box.options.map(o => o.value), featId).toEqual(expected);
                }
            }
        }
    });

    it('riaprendo una vecchia impressione da corpo, Mani del Selvaggio resta salvata ma non è più offerta', () => {
        const hands = 'MhM6u4Stl0jV6CF2', body = 'GyvVXuL0fDaNsa93';
        const exemplarIkons = { selectedIkons: [body, hands, 'Jm8L7uSM01pJxSiW'], activeIkon: hands, imbues: { 'leap-the-falls': hands } };
        const ch = recalculateCharacter(migrateCharacter({
            ...createEmptyCharacter(), classId: classId('Exemplar'), level: 2, exemplarIkons,
            feats: [taken('leap-the-falls', [hands], 2)],
        }));
        const [box] = getFeatPlanChoices(ch, labels, 0);
        expect(ch.exemplarIkons).toMatchObject(exemplarIkons);
        expect(ch.feats[0].choices).toEqual([hands]);
        expect(box.options.map(o => o.value)).toEqual([body]);
        expect(box.stalePick).toEqual({ label: 'Hands of the Wildling', reason: 'unavailable' });
        expect(getFeatPlanChoices(box.select(ch, body), labels, 0)[0].value).toBe(body);
    });

    it('dopo il cambio di classe le impressioni seguono la Dedizione e Second Ikon, salvo Esemplare come seconda classe attiva', () => {
        const hands = 'MhM6u4Stl0jV6CF2', bow = 'Jm8L7uSM01pJxSiW', blade = 'o8Q7wWx2oKvKMi1s';
        const exemplarIkons = { selectedIkons: [blade], activeIkon: blade };
        const original = character({ classId: classId('Exemplar'), level: 12, exemplarIkons });
        const menu = (c: Character) => getFeatPlanChoices(c, labels, 2)[0];
        for (const raw of [false, true]) {
            const feats = ['exemplar-dedication', 'second-ikon', 'red-gold-mortality'].map((id, i) =>
                taken(raw ? getFeatById(id)!.rawId! : id, undefined, [2, 12, 4][i]));
            const changed = recalculateCharacter({ ...original, classId: classId('Fighter'), feats });
            const first = setFeatPlanChoice(changed, 0, 'firstIkon', hands);
            expect(menu(first).options.map(o => o.value)).toEqual([hands]);
            const both = setFeatPlanChoice(first, 1, 'ikon', bow);
            expect(menu(both).options.map(o => o.value)).toEqual([hands, bow]);
            const dual = { ...both, secondaryClassId: original.classId, variantRules: { ...both.variantRules, dualClass: true } };
            expect(menu(dual).options.map(o => o.value)).toEqual([blade]);
            const off = { ...dual, variantRules: { ...dual.variantRules, dualClass: false } };
            expect(menu(off).options.map(o => o.value)).toEqual([hands, bow]);
            expect(off.exemplarIkons).toMatchObject(exemplarIkons);
            expect(menu(dual).select(off, blade)).toBe(off);
            const picked = menu(off).select(off, hands);
            expect(menu(picked).value).toBe(hands);
            expect(menu({ ...picked, variantRules: dual.variantRules }).options.map(o => o.value)).toEqual([blade]);
        }
    });

    it('heritage innate spells have their own slot without a nested selection flow', () => {
        const heritage = heritages.find(h => h.name === 'Spellhorn Kobold')!;
        const ch = character({ heritageId: heritage.id });
        expect(getFeaturePlanChoices(ch, labels).some(s => s.id === 'heritage-spell')).toBe(true);
    });

    it('Deep Lore creates one slot per rank, retaining selections through level changes and replacement', () => {
        const old = getSpells().find(s => s.rank === 1 && s.traditions.includes('occult') && !s.isRitual)!;
        const ch = character({ classId: classId('Bard'), level: 18, feats: [taken('deep-lore', undefined, 18)], spellbook: { deepLore: { extraSpells: { 1: old.id } } } });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('deep-lore-'));
        expect(slots).toHaveLength(10);
        expect(slots[0].value).toBe(old.id);
        const down = recalculateCharacter({ ...ch, level: 1 });
        expect(down.spellbook?.deepLore?.extraSpells[1]).toBe(old.id);
        expect(down.spellcasting?.knownSpells).not.toContain(old.id);
        const option = slots[0].options.find(s => s.value !== old.id)!;
        const changed = slots[0].select(ch, option.value);
        expect(changed.spellcasting?.knownSpells).not.toContain(old.id);
        expect(changed.spellcasting?.knownSpells).toContain(option.value);
    });

    it('has matching translations for new plan strings', () => {
        const keys = ['builder.choicesInPlan', 'builder.choice', 'builder.psiCantrip', 'builder.devotionSpell', 'builder.exemplar',
            'builder.esoterica', 'builder.animisticPractice', 'builder.cantrip', 'builder.boundSite', 'builder.unfinishedBusiness', 'builder.unitedCompanion', 'builder.dragonType', 'choice.languagesAutomatic'];
        for (const key of keys) { expect(en[key]).toBeTruthy(); expect(italian[key]).toBeTruthy(); }
    });

    it('gives each class training pick its own slot and changes only that pick', () => {
        const ch = character({ manualSkillTraining: ['Arcana', 'Medicine'] });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('class-training-'));
        expect(slots).toHaveLength(classes.find(c => c.id === ch.classId)!.additionalSkills);
        const changed = slots[0].select(ch, 'Society');
        expect(changed.manualSkillTraining).toEqual(['Society', 'Medicine']);
        expect(changed.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
    });

    it('leaves all three Kineticist free slots selectable when stored training contains class-granted Nature', () => {
        let ch = character({ classId: classId('Kineticist'), manualSkillTraining: ['nature'] });
        const original = ch;
        const training = (c: Character) => getFeaturePlanChoices(c, labels).filter(s => s.parentId === 'class-skill-training');
        expect(training(ch)).toHaveLength(3);
        expect(training(ch).every(s => !s.value && s.options.length > 0 && !s.options.some(o => o.value.toLowerCase() === 'nature'))).toBe(true);
        for (const [index, skill] of ['Athletics', 'Medicine', 'Stealth'].entries()) {
            const slot = training(ch)[index];
            expect(slot.options.some(o => o.value === skill)).toBe(true);
            ch = slot.select(ch, skill);
        }
        // Nature is a pick made before the class trained it: it stays saved after the three boxes and comes back with another class
        expect(ch.manualSkillTraining).toEqual(['Athletics', 'Medicine', 'Stealth', 'nature']);
        expect(getSkillTrainingPicks(ch)).toEqual(['Athletics', 'Medicine', 'Stealth']);
        expect(getSkillTrainingSlots(ch).totalSlots).toBe(3);
        const row = sections(ch)[0].choices.find(c => c.id === 'skillTraining')!;
        expect(row.currentCount).toBe(3);
        expect(row.maxValue).toBe(3);
        expect(ch.skills.find(s => s.name === 'Nature')?.proficiency).toBe('trained');
        expect(original.manualSkillTraining).toEqual(['nature']);
        // Any empty slot can be filled first, without sparse entries crashing recalculation.
        // The pick stays in the box it was put in; the empty box before it is '' (no sparse array) and the hidden Nature keeps its own
        const third = training(original)[2].select(original, 'Society');
        expect(third.manualSkillTraining).toEqual(['nature', '', 'Society']);
        expect(training(third).map(s => s.value)).toEqual(['', '', 'Society']);
    });

    it('shows Common automatically and gives ancestry and Intelligence their full separate language choices', () => {
        for (const intMod of [0, 2]) {
            const ch = character({ abilityBaseScores: { int: 10 + intMod * 2 }, chosenLanguages: ['common', 'Draconic', 'draconic'] });
            const languageChoices = getLanguageChoices(ch);
            expect(languageChoices.fixedLanguages).toEqual(['Common']);
            expect(languageChoices.chosenLanguages).toEqual(['Draconic']);
            // Human grants one additional language as well as Intelligence choices.
            expect(languageChoices.totalSlots).toBe(1 + intMod);
            const rows = sections(ch)[0].choices;
            expect(rows.find(c => c.id === 'automatic-languages')).toMatchObject({ readOnly: true, required: false });
            expect(rows.find(c => c.id === 'automatic-languages')?.label).toContain('Common');
            // Common + the language chosen = 2 known, out of Common + every slot (ancestry + Int)
            expect(rows.find(c => c.id === 'automatic-languages')?.label).toContain(`2/${2 + intMod}`);
            const editable = rows.filter(c => c.id.startsWith('choice-languages-'));
            expect(editable).toHaveLength(1 + intMod);
            expect(editable.map(c => c.value)).toEqual(['Draconic', ...Array(intMod).fill('')]);
            expect(ch.languages).toContain('Common');
            expect(ch.unassignedLanguageSlots).toBe(intMod);
        }
    });

    it('renders automatic Common outside the language picker and starts class-granted Nature at zero free picks', () => {
        vi.stubGlobal('localStorage', { getItem: () => 'en' });
        try {
            const ch = character({ classId: classId('Kineticist'), manualSkillTraining: ['nature'],
                abilityBaseScores: { int: 14 }, chosenLanguages: ['Common', 'Draconic'],
            });
            const languages = renderToStaticMarkup(createElement(LanguageProvider, { children: createElement(CharacterChoiceModal, {
                kind: 'languages', character: ch, onCharacterUpdate: () => {}, onClose: () => {},
            }) }));
            expect(languages).toContain('Automatically known languages:</strong> Common');
            expect(languages.match(/<select\b/g)).toHaveLength(3);
            expect(languages).not.toContain('value="Common"');
            const skills = renderToStaticMarkup(createElement(LanguageProvider, { children: createElement(SkillTrainingModal, {
                character: character({ classId: classId('Kineticist'), manualSkillTraining: ['nature'] }), onApply: () => {}, onClose: () => {},
            }) }));
            expect(skills).toContain('class="info-value">0/3</span>');
            const granted = renderToStaticMarkup(createElement(LanguageProvider, { children: createElement(SkillTrainingModal, {
                character: character({ classId: classId('Kineticist'), feats: [taken('natural-skill', ['Arcana', 'Religion'])] }), onApply: () => {}, onClose: () => {},
            }) }));
            expect(granted).toContain('class="info-value">0/3</span>');
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('does not mistake feat-granted skills for manual class-training picks', () => {
        const ch = character({ feats: [taken('natural-skill', ['Arcana', 'Religion'])] });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('class-training-'));
        expect(slots.every(s => !s.value)).toBe(true);
        const changed = slots[0].select(ch, 'Society');
        expect(changed.manualSkillTraining).toEqual(['Society']);
    });

    it('Wizard school and thesis have separate slots and selecting a school retains the thesis', () => {
        const ch = character({ classId: classId('Wizard') });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('wizard-'));
        expect(slots).toHaveLength(2);
        const thesis = slots[1].select(ch, slots[1].options[0].value);
        const school = slots[0].select(thesis, slots[0].options[0].value);
        expect(school.wizardArcaneThesis).toBe(thesis.wizardArcaneThesis);
    });

    it('Zodiac Bound reads the stored sign and changes it through its own background slot', () => {
        const bg = backgrounds.find(b => b.name === 'Zodiac Bound')!;
        const ch = character({ backgroundId: bg.id, backgroundChoice: 'ox' });
        const slot = getFeaturePlanChoices(ch, labels).find(s => s.id === 'background-zodiac')!;
        expect(slot.value).toBe('ox');
        expect(slot.select(ch, 'dog').backgroundChoice).toBe('dog');
    });

    it('Zodiac Bound: il segno completa e riapre il contatore del piano anche con lo slug salvato', () => {
        const ch = character({ backgroundId: 'zodiac-bound', backgroundChoice: 'ox',
            abilityBoosts: { ancestry: ['dex', 'int'], background: ['dex', 'int'], class: 'str',
                free: ['str', 'dex', 'wis', 'int'], levelUp: {} } });
        const row = (c: Character) => sections(c).flatMap(s => s.choices).find(r => r.id === 'boosts')!;
        const change = (c: Character, sign: string) => recalculateCharacter(
            getFeaturePlanChoices(c, labels).find(s => s.id === 'background-zodiac')!.select(c, sign));
        expect(row(ch)).toMatchObject({ currentCount: 8, maxValue: 9 });
        const completed = change(ch, 'sky-dragon');
        expect(row(completed)).toMatchObject({ currentCount: 9, maxValue: 9 });
        expect(row(change(completed, 'ox'))).toMatchObject({ currentCount: 8, maxValue: 9 });
    });

    it('companion type and Incredible Companion advancement are separate feat slots', () => {
        const ch = character({ classId: classId('Druid'), level: 8, feats: [taken('animal-companion'), taken('incredible-companion-druid', undefined, 8)] });
        const slots = getFeaturePlanChoices(ch, labels).filter(s => s.id.startsWith('companion-druid-'));
        expect(slots.map(s => s.level)).toEqual([1, 8]);
        const first = slots[0].select(ch, slots[0].options[0].value);
        const changed = slots[1].select(first, 'nimble');
        expect(changed.druidCompanion?.incredibleChoice).toBe('nimble');
        expect(first.druidCompanion?.incredibleChoice).toBeUndefined();
    });

    it('Runic Tattoo reads and replaces its old modal field without mutating the repertoire', () => {
        const ch = character({ classId: classId('Runesmith'), level: 2, feats: [taken('runic-tattoo', undefined, 2)],
            runesmithData: { repertoire: [{ name: 'First', level: 1 }, { name: 'Second', level: 1 }], etched: [], tattoo: 'First' },
        });
        const slot = getFeaturePlanChoices(ch, labels).find(s => s.id.startsWith('runic-tattoo-'))!;
        expect(slot.value).toBe('First');
        expect(slot.select(ch, 'Second').runesmithData?.tattoo).toBe('Second');
        expect(ch.runesmithData?.tattoo).toBe('First');
    });

    it('Eternal Guide keeps its saved settlement in a separate text slot', () => {
        const ch = character({ classId: classId('Animist'), level: 20, feats: [taken('eternal-guide', undefined, 20)],
            animistApparitions: { boundApparitions: [], eternalGuideSettlement: 'Absalom' },
        });
        const slot = getFeaturePlanChoices(ch, labels).find(s => s.id.startsWith('eternal-guide-'))!;
        expect(slot.value).toBe('Absalom');
        expect(slot.select(ch, 'Kintargo').animistApparitions?.eternalGuideSettlement).toBe('Kintargo');
        expect(ch.animistApparitions?.eternalGuideSettlement).toBe('Absalom');
    });
});

describe('Kineticist dependent plan slots', () => {
    const kineticist = () => {
        const classData = classes.find(c => c.name === 'Kineticist')!;
        const gate = getSpecializationsForClass(classData.id).find(s => s.id === 'kineticist_single_gate')!.options[0].id;
        return character({ classId: classData.id, classSpecializationId: gate, level: 5 });
    };

    it('Dual Gate gives two element slots and two separate impulse slots', () => {
        const ch = kineticist();
        const mode = getKineticistPlanChoices(ch, labels).find(s => s.id === 'kinetic-gate-mode')!;
        const dual = mode.select(ch, 'dual');
        const slots = getKineticistPlanChoices(dual, labels);
        expect(slots.filter(s => s.id.startsWith('kinetic-gate-element-'))).toHaveLength(2);
        expect(slots.filter(s => s.id.startsWith('kinetic-gate-impulse-')).map(s => s.id)).toEqual(['kinetic-gate-impulse-0']);
        const secondElement = slots.find(s => s.id === 'kinetic-gate-element-1')!;
        const withElements = secondElement.select(dual, secondElement.options[0].value);
        const children = getKineticistPlanChoices(withElements, labels).filter(s => s.parentId === 'kinetic-gate-mode');
        expect(children.map(s => s.id)).toEqual([
            'kinetic-gate-element-0', 'kinetic-gate-element-1', 'kinetic-gate-impulse-0', 'kinetic-gate-impulse-1',
        ]);
    });

    it('Fork and Expand expose separate subchoices, preserving an ordinary class impulse on replacement', () => {
        const base = kineticist();
        const gateImpulse = getKineticistPlanChoices(base, labels).find(s => s.id === 'kinetic-gate-impulse-0')!.options[0];
        const ch = { ...base, feats: [ { ...taken(gateImpulse.value, undefined, 5), source: 'class' as const, slotType: 'class' as const } ] };
        const fork = getKineticistPlanChoices(ch, labels).find(s => s.id === 'kinetic-threshold-5')!.select(ch, 'fork_the_path');
        const children = getKineticistPlanChoices(fork, labels).filter(s => s.parentId === 'kinetic-threshold-5');
        expect(children.map(s => s.id)).toEqual(['kinetic-threshold-5-element']);
        const element = children.find(s => s.id.endsWith('-element'))!;
        const withElement = element.select(fork, element.options[0].value);
        expect(getKineticistPlanChoices(withElement, labels).filter(s => s.parentId === 'kinetic-threshold-5').map(s => s.id))
            .toEqual(['kinetic-threshold-5-element', 'kinetic-threshold-5-impulse']);
        const impulse = getKineticistPlanChoices(withElement, labels).find(s => s.id === 'kinetic-threshold-5-impulse')!;
        const complete = impulse.select(withElement, impulse.options[0].value);
        expect(complete.feats.filter(f => f.slotType === 'impulse' && f.level === 5)).toHaveLength(1);
        const expanded = getKineticistPlanChoices(complete, labels).find(s => s.id === 'kinetic-threshold-5')!.select(complete, 'expand_the_portal');
        expect(expanded.feats.some(f => f.slotType === 'class' && f.featId === gateImpulse.value)).toBe(true);
        expect(expanded.feats.filter(f => f.slotType === 'impulse' && f.level === 5)).toHaveLength(0);
        expect(getKineticistPlanChoices(expanded, labels).filter(s => s.parentId === 'kinetic-threshold-5').map(s => s.id))
            .toEqual(['kinetic-threshold-5-junction', 'kinetic-threshold-5-impulse']);
        const down = recalculateCharacter({ ...complete, level: 1 });
        expect(down.kineticistJunctions).toEqual(complete.kineticistJunctions);
        expect(down.feats).toEqual(complete.feats);
    });
});
