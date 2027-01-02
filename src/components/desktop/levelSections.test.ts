import { beforeAll, describe, expect, it } from 'vitest';
import { classes, ancestries, backgrounds } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { getContentNameIt } from '../../data/translations';
import { getFeats, getFeatById } from '../../data/pf2e-loader';
import { getFeatPlanChoices, setFeatPlanChoice } from '../../utils/featPlanChoices';
import { getFeatChoiceDisplayLabels } from '../../utils/featChoiceDisplay';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { isFeatOfArchetype, getOpenDedicationConstraints } from '../../utils/archetypeDedication';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { applyFeatSelection } from '../../utils/featSelection';
import { pickFeat, removeFeat, type FeatPickerPlace } from '../../utils/featActions';
import { removeExtraFeatSlot } from '../../utils/customSlotRemoval';
import { getCommanderTactics } from '../../utils/commanderTactics';
import { buildLevelSections, countPendingChoices, findFirstPendingChoice, getPlannerIconName, isChoicePending, isInlinePlanChoice, methodologyFeatureLabel, selectInlinePlanChoice } from './levelSections';
import type { BuildChoice } from './LevelSidebar';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

const labels = { t: (key: string) => key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const cls = (name: string) => classes.find(c => c.name === name)!;

it('Giustiziere: Viaggio Senza Tracce al 5° offre i due terreni, conserva e sostituisce la risposta', () => {
    const empty = createEmptyCharacter();
    const sheet = (second: boolean) => recalculateCharacter({
        ...empty, level: 5, classId: cls(second ? 'Fighter' : 'Ranger').id,
        classSpecializationId: second ? undefined : 'edge_vindication',
        secondaryClassId: second ? cls('Ranger').id : undefined,
        secondaryClassSpecializationId: second ? 'edge_vindication' : undefined,
        variantRules: { ...empty.variantRules, dualClass: second },
    });
    for (const language of ['it', 'en'] as const) {
        const it = language === 'it';
        const local = {
            language, t: (key: string) => (it ? itDict : enDict)[key] ?? key,
            getName: (entity: { name: string; nameIt?: string }) => it && entity.nameIt || entity.name,
        };
        const rows = (character: Character) => buildLevelSections({
            character, ...local, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
            backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined,
            selectedClass: classes.find(c => c.id === character.classId),
            onOpenSelection: () => {}, openChoiceModal: () => {},
        }).find(s => s.level === 5)!.choices;
        const terrain = (c: Character) => rows(c).filter(r => r.id.endsWith('-tracklessTerrain'));
        for (const second of [false, true]) {
            const c = sheet(second);
            expect(terrain(c)).toHaveLength(1);
            const row = terrain(c)[0];
            expect(row.label).toContain(it ? 'Viaggio Senza Tracce' : 'Trackless Journey');
            expect(row.choiceRequired).toBe(true);
            const slot = row.inlineChoice!;
            expect(slot.options).toEqual([
                { value: 'natural', label: it ? 'Naturale' : 'Natural' },
                { value: 'urban', label: it ? 'Urbano' : 'Urban' },
            ]);
            const picked = selectInlinePlanChoice(slot, c, 'urban');
            const down = prepareStoredCharacter(JSON.parse(JSON.stringify({ ...picked, level: 4 })));
            expect(terrain(down)[0].choiceRequired).toBe(false);
            const up = recalculateCharacter({ ...down, level: 5 });
            expect(terrain(up)[0].value).toBe(it ? 'Urbano' : 'Urban');
            expect([...getFeatChoiceDisplayLabels(up, local).values()].flat()).toContain(it ? 'Urbano' : 'Urban');
            const changed = selectInlinePlanChoice(terrain(up)[0].inlineChoice!, up, 'natural');
            expect(terrain(changed)[0].value).toBe(it ? 'Naturale' : 'Natural');
            if (!second) {
                expect(rows(up).find(r => r.type === 'classFeature' && r.label === slot.label)?.description).toContain(it ? 'urbano' : 'urban');
                const ordinary = recalculateCharacter({ ...up, classSpecializationId: 'edge_flurry' });
                expect(terrain(ordinary)).toHaveLength(0);
                expect(slot.select(ordinary, 'natural')).toBe(ordinary);
            }
        }
    }
});

const sectionsFor = (ch: Character, onOpenSelection: Parameters<typeof buildLevelSections>[0]['onOpenSelection'] = () => {}) => buildLevelSections({
    character: ch, ...labels, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
    backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
    selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: classes.find(c => c.id === ch.classId),
    onOpenSelection, openChoiceModal: () => {},
});

it.each([3, 7, 15])('B1989/B2012, il talento scelto nel posto Custom al %i resta lì anche riaprendo il piano', level => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), level, classId: cls('Swashbuckler').id,
        classSpecializationId: '4lGhbEjlEoGP4scl', manualSkillTraining: ['Athletics'], extraFeatSlots: [{ level, type: 'skill' }] });
    const rows = (sheet: Character, open?: Parameters<typeof sectionsFor>[1]) => sectionsFor(sheet, open)
        .find(s => s.level === level)!.choices.filter(r => r.type === 'skillFeat');
    let place: FeatPickerPlace | undefined;
    rows(c, (selectionType, selectionLevel, selectionSlotIndex) => {
        place = { selectionType, selectionLevel: selectionLevel!, selectionSlotIndex: selectionSlotIndex!, entryIndex: null };
    }).find(r => r.label === 'builder.skillFeatCustom')!.onClick();
    expect(place?.selectionSlotIndex).toBe(1);
    const picked = pickFeat(c, place!, { feat: feat('Titan Wrestler'), source: 'skill' })!;
    for (const sheet of [picked, prepareStoredCharacter(JSON.parse(JSON.stringify(picked)))]) {
        expect(rows(sheet).map(r => [r.label, r.value])).toEqual([
            ['builder.skillFeat', ''], ['builder.skillFeatCustom', 'Titan Wrestler'],
        ]);
    }
});

describe('B2012, due posti aggiunti dello stesso tipo e livello', () => {
    const riapri = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
    const piano = (c: Character, livello = 3, tipo = 'general') => sectionsFor(c).flatMap(s => s.choices)
        .filter(r => r.id.startsWith(tipo + 'Feat' + livello + '-'))
        .map(r => getFeatById(c.feats[r.featEntryIndex!]?.featId ?? '')?.id);
    const vecchia = (...nomi: string[]) => riapri({ ...createEmptyCharacter(), classId: cls('Fighter').id, level: 3,
        extraFeatSlots: [{ type: 'general', level: 3 }, { type: 'general', level: 3 }],
        feats: nomi.map(featId => ({ featId, source: 'general', level: 3 })) });
    const apri = (c: Character, i: number) => {
        let posto: FeatPickerPlace | undefined;
        sectionsFor(c, (selectionType, level, slot) => {
            posto = { selectionType, selectionLevel: level!, selectionSlotIndex: slot!, entryIndex: null };
        }).flatMap(s => s.choices).find(r => r.id === 'generalFeat3-' + i)!.onClick();
        expect(posto?.selectionSlotIndex).toBe(i);
        return posto!;
    };
    const verifica = (c: Character, attesi: (string | undefined)[]) => {
        expect(piano(c)).toEqual(attesi);
        const basso = riapri(recalculateCharacter({ ...riapri(c), level: 1 }));
        expect(piano(basso)).toEqual(attesi);
        const alto = riapri(recalculateCharacter({ ...basso, level: 3 }));
        expect(piano(alto)).toEqual(attesi);
        return alto;
    };
    it('sostituire il secondo conserva il primo della scheda senza contrassegni', () => {
        const c = vecchia('toughness', 'fleet', 'incredible-initiative');
        const dopo = pickFeat(c, apri(c, 2), { feat: feat('Diehard'), source: 'general' })!;
        const alto = verifica(dopo, ['toughness', 'fleet', 'diehard']);
        expect(piano(riapri(removeExtraFeatSlot(alto, 1)))).toEqual(['toughness', 'fleet']);
        expect(piano(c)).toEqual(['toughness', 'fleet', 'incredible-initiative']);
    });
    it('riempire il secondo e togliere il primo vuoto conserva la scelta', () => {
        const c = vecchia();
        const dopo = pickFeat(c, apri(c, 2), { feat: feat('Fleet'), source: 'general' })!;
        const alto = verifica(dopo, [undefined, undefined, 'fleet']);
        const id = alto.extraFeatSlots![1].slotId;
        expect(id).toBeDefined();
        expect(alto.extraFeatSlots![0].slotId).not.toBe(id);
        const rimasto = riapri(removeExtraFeatSlot(alto, 0));
        expect(rimasto.extraFeatSlots![0].slotId).toBe(id);
        expect(rimasto.feats.find(f => f.featId === 'fleet')?.customSlotId).toBe(id);
        expect(piano(rimasto)).toEqual([undefined, 'fleet']);
    });
    it('svuotare il primo non sposta il secondo', () => {
        const c = vecchia('toughness', 'fleet', 'incredible-initiative');
        const alto = verifica(removeFeat(c, apri(c, 1), 'fleet')!, ['toughness', undefined, 'incredible-initiative']);
        expect(piano(riapri(removeExtraFeatSlot(alto, 0)))).toEqual(['toughness', 'incredible-initiative']);
    });
    it('la Dedizione imposta rimane davanti ai due posti aggiunti', () => {
        const c = riapri({ ...createEmptyCharacter(), level: 2, classId: cls('Rogue').id,
            classSpecializationId: 'racket_avenger', deityId: 'deity-sarenrae',
            extraFeatSlots: [{ type: 'class', level: 2 }, { type: 'class', level: 2 }],
            feats: ['mobility', 'quick-draw'].map(featId => ({ featId, source: 'class', level: 2, customSlot: true })) });
        const posto = { selectionType: 'classFeat', selectionLevel: 2, selectionSlotIndex: 1, entryIndex: null };
        const basso = riapri(recalculateCharacter({ ...removeFeat(c, posto, 'mobility')!, level: 1 }));
        const alto = riapri(recalculateCharacter({ ...basso, level: 2 }));
        expect(piano(alto, 2, 'class')).toEqual(['avenger-dedication', undefined, 'quick-draw']);
        expect(piano(riapri(removeExtraFeatSlot(alto, 0)), 2, 'class')).toEqual(['avenger-dedication', 'quick-draw']);
    });
});

it.each([true, false])('Credo di Battaglia nel piano, Chierico principale %s, nasconde solo la concessione sopra livello', first => {
    const c = createEmptyCharacter();
    const high = recalculateCharacter({ ...c, level: 9, variantRules: { ...c.variantRules, dualClass: true },
        classId: cls(first ? 'Cleric' : 'Barbarian').id, secondaryClassId: cls(first ? 'Barbarian' : 'Cleric').id,
        classSpecializationId: first ? 'doctrine_battle_creed' : undefined,
        secondaryClassSpecializationId: first ? undefined : 'doctrine_battle_creed' });
    const rows = (ch: Character) => sectionsFor(ch).flatMap(s => s.choices).filter(r => r.id === 'freeFeat-reactive-strike-9');
    expect(rows(high)).toHaveLength(1);
    expect(rows(recalculateCharacter({ ...high, level: 8 }))).toHaveLength(0);
});

it('Quick Alchemy concessa conserva le due voci nel Piano', () => {
    const c = recalculateCharacter({ ...createEmptyCharacter(), level: 2, classId: cls('Fighter').id,
        feats: [{ featId: 'alchemist-dedication', level: 2, source: 'class' }] });
    const row = sectionsFor(c).flatMap(s => s.choices).find(r => r.id.startsWith('grantedAction-') && r.label === 'Quick Alchemy');
    expect(row?.description?.match(/<li>/g)).toHaveLength(2);
});

it('la sostitutiva già data da Leaf conta come una casella vuota solo dal livello della Dedizione', () => {
    const sheet = (answer: string) => recalculateCharacter({ ...createEmptyCharacter(), level: 2, classId: cls('Fighter').id,
        manualSkillTraining: ['Nature'], feats: [{ featId: 'druid-dedication', level: 2, source: 'class', slotType: 'class',
            choices: ['leaf-order', answer] }] });
    const pending = (answer: string, level = 2) => countPendingChoices(sectionsFor(sheet(answer)).map(s => ({
        ...s, choices: s.choices.filter(row => row.id.endsWith('-grantPick_0')),
    })), level);
    expect(pending('')).toBe(1);
    expect(pending('Diplomacy')).toBe(1);
    expect(pending('Diplomacy', 1)).toBe(0);
    expect(pending('Thievery')).toBe(0);
});

it('ABP: il piano mostra la Sapienza salvata al 3° e al 9° finché esiste sulla scheda', () => {
    const base = createEmptyCharacter();
    const ch: Character = { ...base, level: 9, classId: cls('Fighter').id,
        skills: [...base.skills, { name: 'Warfare Lore', ability: 'int', proficiency: 'trained' }],
        variantRules: { ...base.variantRules, automaticBonusProgression: true },
        abpSkillChoices: { 3: ['Warfare Lore'], 6: ['athletics'], 9: ['warfare lore'] } };
    const rows = (c: Character) => sectionsFor(c).flatMap(s => s.choices.filter(row => row.id.startsWith('choice-abpSkill-') && s.level <= 9));
    expect(rows(ch).map(row => row.value)).toEqual(['Warfare Lore', 'Athletics', 'Warfare Lore']);
    expect(rows({ ...ch, skills: base.skills }).filter(isChoicePending).map(row => row.id))
        .toEqual(['choice-abpSkill-3-0', 'choice-abpSkill-9-0']);
});

it('ABP: nel piano sono da completare solo le caselle scartate, anche nello stesso livello', () => {
    const base = createEmptyCharacter();
    const ch = { ...base, level: 20, classId: cls('Fighter').id,
        variantRules: { ...base.variantRules, automaticBonusProgression: true },
        abpSkillChoices: { 3: ['nature'], 6: ['athletics'], 9: ['acrobatics'], 13: ['arcana'], 15: ['stealth'],
            17: ['athletics', 'society'], 20: ['athletics', 'society', 'society'] } };
    const rows = (character: Character) => sectionsFor(character).map(section => ({
        level: section.level, choices: section.choices.filter(c => c.id.startsWith('choice-abpSkill-')),
    }));
    const plan = rows(ch);
    expect(plan.flatMap(s => s.choices).filter(isChoicePending).map(c => c.id)).toEqual([
        'choice-abpSkill-9-0', 'choice-abpSkill-17-0', 'choice-abpSkill-20-0', 'choice-abpSkill-20-2',
    ]);
    expect(countPendingChoices(plan, 8)).toBe(0);
    expect(countPendingChoices(plan, 9)).toBe(1);
    const restored = rows({ ...ch, abpSkillChoices: { ...ch.abpSkillChoices, 3: ['acrobatics'] } });
    expect(restored.find(s => s.level === 9)!.choices[0].value).toBe('Acrobatics');
    expect(restored.find(s => s.level === 20)!.choices.map(c => c.value)).toEqual(['', 'Society', '']);
    expect(countPendingChoices(restored, 20)).toBe(2);
});

describe('archetype feats that need another archetype feat', () => {
    it('Advanced Trickery belongs to the Rogue archetype through Basic Trickery', () => {
        expect(isFeatOfArchetype(feat('Advanced Trickery'), 'Rogue')).toBe(true);
        expect(isFeatOfArchetype(feat('Basic Trickery'), 'Rogue')).toBe(true);
        expect(isFeatOfArchetype(feat('Advanced Trickery'), 'Wizard')).toBe(false);
    });
});

describe('class features granted by a dedication of another class', () => {
    it('a Kineticist with Rogue Dedication lists Surprise Attack at the dedication level', () => {
        const ch = recalculateCharacter({
            ...createEmptyCharacter(), level: 3, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            classId: cls('Kineticist').id,
            feats: [{ featId: feat('Rogue Dedication').id, level: 2, source: 'general', slotType: 'general' }],
        });
        const rows = sectionsFor(ch).filter(s => s.level === 2).flatMap(s => s.choices).filter(c => c.id.startsWith('grantedClassFeature-'));
        expect(rows.map(r => r.id)).toEqual(['grantedClassFeature-Surprise Attack-2']);
        expect(rows[0].readOnly).toBe(true);
    });

    it('a Rogue does not get a duplicate Surprise Attack row from its own class features', () => {
        const ch = recalculateCharacter({
            ...createEmptyCharacter(), level: 3, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            classId: cls('Rogue').id,
        });
        const all = sectionsFor(ch).flatMap(s => s.choices).map(c => c.id);
        expect(all.some(id => id.startsWith('grantedClassFeature-Surprise Attack'))).toBe(false);
    });
});

describe('feat picked through a parent feat ChoiceSet (General Training)', () => {
    const human = ancestries.find(a => a.name === 'Human')!.id;

    it('is listed once, as the indented child row, not also as a free feat', () => {
        let ch = recalculateCharacter({
            ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Fighter').id,
            feats: [{ featId: feat('General Training').id, level: 1, source: 'ancestry', slotType: 'ancestry' }],
        });
        const slot = getFeatPlanChoices(ch, labels).find(s => s.parentId === 'feat-0' && s.options.some(o => o.value === feat('Toughness').id));
        expect(slot).toBeDefined();
        ch = slot!.select(ch, feat('Toughness').id);
        expect(ch.feats.some(f => f.source === 'bonus' && f.grantedBy && getFeatById(f.featId)?.name === 'Toughness')).toBe(true);
        const rows = sectionsFor(ch).filter(s => s.level === 1).flatMap(s => s.choices);
        expect(rows.filter(c => c.id.startsWith('freeFeat-') && c.value === 'Toughness')).toEqual([]);
        expect(rows.filter(c => c.parentId && c.value === 'Toughness')).toHaveLength(1);
    });
});

describe('feat added outside the plan slots (Browse feats with the slot already taken)', () => {
    const human = ancestries.find(a => a.name === 'Human')!.id;

    it('has its own row, with its choices right under it, at any current level', () => {
        let ch = recalculateCharacter({
            ...createEmptyCharacter(), level: 2, ancestryId: human, classId: cls('Fighter').id,
            feats: [{ featId: feat('Sudden Charge').id, level: 2, source: 'class', slotType: 'class' }],
        });
        ch = applyFeatSelection(ch, { feat: feat('Rogue Dedication'), source: 'class', slotType: undefined, level: 2 }, Number.MAX_SAFE_INTEGER)!;
        const added = ch.feats.findIndex(f => getFeatById(f.featId)?.name === 'Rogue Dedication');
        for (const level of [2, 1]) {
            const rows = sectionsFor({ ...ch, level }).find(s => s.level === 2)!.choices;
            const at = rows.findIndex(c => c.featEntryIndex === added);
            expect(rows[at]).toMatchObject({ label: 'builder.addedFeat', value: 'Rogue Dedication' });
            const children = rows.filter(c => c.parentId === `feat-${added}`);
            expect(children.length).toBeGreaterThan(0);
            expect(rows.slice(at + 1, at + 1 + children.length)).toEqual(children);
        }
    });
});

describe('actions granted by a class feature or a feat', () => {
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const rowsAt = (ch: Character, level: number) => sectionsFor(ch).filter(s => s.level === level).flatMap(s => s.choices);

    it('Reactive Striker senza Dedizione conserva solo il talento segnalato', () => {
        for (const featId of ['reactive-striker', feat('Reactive Striker').rawId!]) {
            const pick = { featId, level: 6, source: 'class' as const, slotType: 'class' as const };
            const ded = { ...pick, featId: 'fighter-dedication', level: 2, slotType: 'archetype' as const };
            const base = createEmptyCharacter();
            const c = { ...base, level: 20, classId: cls('Rogue').id, feats: [pick], variantRules: { ...base.variantRules, freeArchetype: true } };
            const actions = (sheet: Character) => rowsAt(sheet, 6).filter(r => r.id.startsWith('grantedAction-') && r.label === 'Reactive Strike');
            expect(actions(c)).toEqual([]);
            expect(actions(prepareStoredCharacter(c))).toEqual([]);
            expect(rowsAt(c, 6).find(r => r.value?.includes('Reactive Striker'))?.valueFlags).toContain('warning');
            for (const feats of [[ded, pick], [pick, ded]]) {
                expect(actions({ ...c, feats, level: 1 })).toHaveLength(1);
                expect(actions({ ...c, feats, variantRules: { ...c.variantRules, freeArchetype: false } })).toEqual([]);
                expect(actions(prepareStoredCharacter({ ...c, feats }))).toHaveLength(1);
            }
        }
    });

    it('On the Case lists Clue In (reaction) and Pursue a Lead as read-only rows', () => {
        // Esoterica: its methodology grants no action of its own (Empiricism adds Expeditious Inspection, see below)
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Investigator').id, classSpecializationId: 'method_esoterica' });
        const rows = rowsAt(ch, 1).filter(c => c.id.startsWith('grantedAction-'));
        expect(rows.map(r => r.label).sort()).toEqual(['Clue In', 'Pursue a Lead']);
        expect(rows.every(r => r.readOnly)).toBe(true);
        expect(rows.find(r => r.label === 'Clue In')!.featAction).toEqual({ actionType: 'reaction', actionCost: null });
        expect(rows.find(r => r.label === 'Pursue a Lead')!.featAction?.actionType).toBe('action');
    });

    it('Palatine Detective Dedication lists Mystic Aegis and Eldritch Archer Dedication lists Eldritch Shot at the feat level', () => {
        const ch = recalculateCharacter({
            ...createEmptyCharacter(), level: 4, ancestryId: human, classId: cls('Investigator').id, classSpecializationId: 'method_esoterica',
            // un talento in slot 'archetype' e' attivo solo con Archetipo Gratuito acceso (sf2-attivi-effetti)
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype: true },
            feats: [
                { featId: feat('Palatine Detective Dedication').id, level: 2, source: 'class', slotType: 'class' },
                { featId: feat('Eldritch Archer Dedication').id, level: 4, source: 'general', slotType: 'archetype' },
            ],
        });
        const at2 = rowsAt(ch, 2).filter(c => c.id.startsWith('grantedAction-'));
        expect(at2.map(r => r.label)).toEqual(['Mystic Aegis']);
        expect(at2[0].featAction).toEqual({ actionType: 'reaction', actionCost: null });
        expect(rowsAt(ch, 4).filter(c => c.id.startsWith('grantedAction-')).map(r => r.label)).toEqual(['Eldritch Shot']);
    });

    it('a character without those sources gets no granted-action rows', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 3, ancestryId: human, classId: cls('Fighter').id });
        expect(sectionsFor(ch).flatMap(s => s.choices).filter(c => c.id.startsWith('grantedAction-'))).toEqual([]);
    });
});

describe('Duelist Dedication grants Quick Draw', () => {
    // La dedizione concede Quick Draw (GrantItem, "You gain the Quick Draw feat"): è una riga "concesso" (freeFeat), non
    // occupa lo slot di archetipo e non conta come secondo talento dell'archetipo.
    it('Quick Draw is a free granted row, the archetype slot holds only the Dedication', () => {
        const human = ancestries.find(a => a.name === 'Human')!.id;
        const ded = feat('Duelist Dedication');
        let ch = { ...createEmptyCharacter(), level: 2, ancestryId: human, classId: cls('Fighter').id } as Character;
        ch.variantRules = { ...ch.variantRules, freeArchetype: true } as Character['variantRules'];
        ch = recalculateCharacter(applyFeatSelection(ch, { feat: ded, source: 'general', slotType: 'archetype', level: 2, grantedItems: parseGrantedItems(ded) }, 0)!);
        const rows = sectionsFor(ch).filter(s => s.level === 2).flatMap(s => s.choices);
        expect(rows.find(r => r.id.startsWith('archetypeFeat'))?.value).toBe('Duelist Dedication');
        expect(rows.filter(r => r.value === 'Quick Draw').map(r => r.id)).toEqual(['freeFeat-quick-draw-2']);
        expect(getOpenDedicationConstraints(ch)[0]).toMatchObject({ archetypeName: 'duelist', featsCount: 1 });
    });
});

describe('Investigator methodology feature name', () => {
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const label = (spec: string) => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Investigator').id, classSpecializationId: spec });
        return sectionsFor(ch).find(s => s.level === 1)!.choices.find(c => c.id === 'classFeature-Methodology-1')?.label;
    };
    it('is named after the chosen methodology', () => {
        expect(label('method_esoterica')).toBe('Esoterica Methodology');
        expect(label('method_empiricism')).toBe('Empiricism Methodology');
        expect(label('method_forensic')).toBe('Forensic Medicine Methodology');
        expect(label('method_interrogation')).toBe('Interrogation Methodology');
        expect(label('method_alchemy')).toBe('Alchemical Sciences Methodology');
    });
    it('localizes in Italian', () => {
        expect(methodologyFeatureLabel({ classSpecializationId: 'method_esoterica' }, 'Investigator', 'Methodology', 'it')).toBe('Metodologia Esoterica');
        expect(methodologyFeatureLabel({ classSpecializationId: 'method_forensic' }, 'Investigator', 'Methodology', 'it')).toBe('Metodologia Medicina Forense');
        expect(methodologyFeatureLabel({ classSpecializationId: 'method_forensic' }, 'Fighter', 'Methodology', 'it')).toBeUndefined();
        expect(methodologyFeatureLabel({}, 'Investigator', 'Methodology', 'en')).toBeUndefined();
    });
});

describe('feats granted by a class specialization', () => {
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const rowIds = (ch: Character, level: number) => sectionsFor(ch).filter(s => s.level === level).flatMap(s => s.choices).map(c => c.id);

    it('an Esoterica Investigator sees Quick Identification as a free feat at level 1 (no skill slot there)', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Investigator').id, classSpecializationId: 'method_esoterica' });
        expect(rowIds(ch, 1)).toContain('freeFeat-quick-identification-1');
    });

    // E9 / QA v4 V3. Design decision reversed (documented on purpose): this test used to say that a granted class feat
    // "fills the slot". Player Core 2 (Empiricism): "You gain the That's Odd investigator feat" and the Foundry class
    // feature has an unconditional GrantItem: a granted feat never uses a slot. Pathbuilder lists it as an Awarded Feat next
    // to the "Investigator Feat 1" slot; here it also made the only 1st-level class slot unusable (applyFeatSelection refused
    // to replace a feat granted by a specialization).
    it("the Empiricism Investigator's That's Odd is a free row and the 1st-level class feat slot stays empty", () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Investigator').id, classSpecializationId: 'method_empiricism' });
        expect(ch.feats.some(f => f.featId === "that's-odd")).toBe(true);
        expect(rowIds(ch, 1)).toContain("freeFeat-that's-odd-1");
        const slot = sectionsFor(ch).filter(s => s.level === 1).flatMap(s => s.choices).find(c => c.type === 'classFeat');
        expect(slot).toBeDefined();
        expect(slot!.value).toBe('');
    });

    it("a class feat can be picked in the 1st-level class slot next to the granted That's Odd", () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Investigator').id, classSpecializationId: 'method_empiricism' });
        const picked = applyFeatSelection(base, { feat: feat('Known Weaknesses'), source: 'class', slotType: 'class', level: 1 }, 0);
        expect(picked).not.toBeNull();
        expect(picked!.feats.map(f => f.featId)).toEqual(expect.arrayContaining(["that's-odd", feat('Known Weaknesses').rawId || feat('Known Weaknesses').id]));
        expect(picked!.feats.find(f => f.featId === "that's-odd")?.grantedBy).toBe('specialization:method_empiricism');
        const slot = sectionsFor(picked!).filter(s => s.level === 1).flatMap(s => s.choices).find(c => c.type === 'classFeat');
        expect(slot!.value).toBe('Known Weaknesses');
    });

    it('the Empiricism Investigator sees the granted action Expeditious Inspection at level 1; other methodologies theirs', () => {
        const actions = (spec: string, level = 1) => sectionsFor(recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: human, classId: cls('Investigator').id, classSpecializationId: spec }))
            .filter(s => s.level === level).flatMap(s => s.choices).filter(c => c.id.startsWith('grantedAction-')).map(c => c.label);
        expect(actions('method_empiricism')).toContain('Expeditious Inspection');
        expect(actions('method_esoterica')).not.toContain('Expeditious Inspection');
        expect(actions('method_alchemy')).toContain('Quick Tincture');
        expect(actions('method_interrogation')).toContain('Pointed Question');
        // once: no duplicate row
        expect(actions('method_empiricism').filter(l => l === 'Expeditious Inspection')).toHaveLength(1);
    });
});

describe('Battle Creed Dedication in the planner after a doctrine change (QA-A2 H-1/H-1b)', () => {
    const cleric = () => cls('Cleric').id;
    const l2Rows = (ch: Character) => sectionsFor(ch).filter(s => s.level === 2).flatMap(s => s.choices).map(c => ({ ...c, value: c.value ?? '' }));

    it('Battle Creed al posto di First–Final Doctrine, anche nel piano dei livelli futuri', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 1, classId: cleric(), classSpecializationId: 'doctrine_battle_creed' });
        const rows = sectionsFor(c).flatMap(s => s.choices.filter(r => /^classFeature-.+ (Creed|Doctrine)-/.test(r.id)));
        expect(rows.map(r => r.id)).toEqual(['Initial Creed-1', 'Lesser Creed-5', 'Moderate Creed-9', 'Greater Creed-11',
            'Major Creed-13', 'True Creed-15', 'Final Creed-19'].map(key => 'classFeature-' + key));
        for (const row of rows) expect(row.description).toBeTruthy();
    });

    it('Battle Creed -> another doctrine -> Battle Creed keeps the locked Dedication row and a single Toughness', () => {
        let ch = recalculateCharacter({ ...createEmptyCharacter(), level: 4, classId: cleric(), classSpecializationId: 'doctrine_battle_creed' });
        ch = setFeatPlanChoice(ch, ch.feats.findIndex(f => f.featId === 'battle-harbinger-dedication'), 'skill', 'acrobatics');
        const other = recalculateCharacter({ ...ch, classSpecializationId: 'doctrine_warpriest' });
        expect(l2Rows(other).filter(r => /toughness/i.test(r.value))).toHaveLength(0);
        expect(l2Rows(other).filter(r => r.type === 'classFeat').every(r => !/battle harbinger|toughness/i.test(r.value))).toBe(true);

        const back = recalculateCharacter({ ...other, classSpecializationId: 'doctrine_battle_creed' });
        const lock = l2Rows(back).filter(r => r.type === 'classFeat' && r.valueFlags?.includes('locked'));
        expect(lock).toHaveLength(1);
        expect(lock[0].value).toContain('Battle Harbinger Dedication');
        // the lock is metadata: the text value carries no emoji prefix
        expect(lock[0].value).toMatch(/^Battle Harbinger Dedication/);
        expect(l2Rows(back).filter(r => /toughness/i.test(r.value))).toHaveLength(1);
        expect(back.feats.filter(f => f.featId === 'toughness')).toMatchObject([{ grantedBy: 'battle-harbinger-dedication' }]);
    });

    it('the locked Dedication row says who granted it (hint for the tap with no effect)', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 4, classId: cleric(), classSpecializationId: 'doctrine_battle_creed' });
        const rows = buildLevelSections({
            character: ch, ...labels, t: (key: string) => (enDict as Record<string, string>)[key] ?? key, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
            backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined, selectedClass: classes.find(c => c.id === ch.classId),
            onOpenSelection: () => {}, openChoiceModal: () => {},
        }).filter(s => s.level === 2).flatMap(s => s.choices).map(c => ({ ...c, value: c.value ?? '' }));
        const row = rows.find(r => r.type === 'classFeat' && r.valueFlags?.includes('locked'))!;
        expect(row.lockedNote).toMatch(/^Granted by your choice of .+\.$/);
        expect(row.lockedNote).not.toContain('{feature}');
        // The row stays unselectable, and other class feat rows carry no note
        expect(() => row.onClick()).not.toThrow();
        expect(rows.filter(r => r.type === 'classFeat' && !r.valueFlags?.includes('locked')).every(r => !r.lockedNote)).toBe(true);
    });

    it('lockedNote strings exist in both languages with the {feature} placeholder', () => {
        for (const dict of [enDict, itDict] as Record<string, string>[]) {
            expect(dict['builder.dedicationLockedBy']).toContain('{feature}');
            expect(dict['builder.dedicationLockedGeneric']).toBeTruthy();
        }
        expect(itDict['builder.dedicationLockedBy' as keyof typeof itDict]).toBe('Concessa dalla tua scelta di {feature}.');
    });

    it('a sheet saved with the orphan Toughness shows no duplicate row once recalculated', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), level: 4, classId: cleric(), classSpecializationId: 'doctrine_warpriest' });
        const saved = recalculateCharacter({ ...base, feats: [{ featId: 'toughness', level: 2, source: 'bonus', slotType: 'class', grantedBy: 'battle-harbinger-dedication' }] });
        expect(l2Rows(saved).filter(r => /toughness/i.test(r.value))).toHaveLength(0);
    });

    it('the locked Dedication keeps the class slot even when a feat it granted comes before it in the list', () => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 4, classId: cleric(), classSpecializationId: 'doctrine_battle_creed' });
        const dedication = ch.feats.find(f => f.featId === 'battle-harbinger-dedication')!;
        const child = { featId: 'toughness', level: 2, source: 'bonus' as const, slotType: 'class' as const, grantedBy: 'battle-harbinger-dedication' };
        const reordered = { ...ch, feats: [child, ...ch.feats.filter(f => f !== dedication), dedication] };
        const slot = l2Rows({ ...reordered } as Character).find(r => r.type === 'classFeat');
        expect(slot?.value).toContain('Battle Harbinger Dedication');
    });
});

describe('Magus level 19: Double Spellstrike is listed once in every language', () => {
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const build = (language: 'en' | 'it') => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: 19, ancestryId: human, classId: cls('Magus').id });
        return buildLevelSections({
            character: ch, t: (key: string) => key, language, getName: (entity: { name: string }) => entity.name, choiceSummary: () => '', ancestryName: '', className: '',
            secondaryClassName: null, backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
            selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: classes.find(c => c.id === ch.classId),
            onOpenSelection: () => {}, openChoiceModal: () => {},
        }).filter(s => s.level === 19).flatMap(s => s.choices);
    };

    it.each(['en', 'it'] as const)('%s: a single row for the class feature, no extra granted-action row', language => {
        const rows = build(language);
        expect(rows.filter(c => c.id.startsWith('classFeature-Double Spellstrike-'))).toHaveLength(1);
        expect(rows.filter(c => c.id.startsWith('grantedAction-') && /spellstrike/i.test(c.label))).toEqual([]);
    });
});

describe('granted action rows of Necromancer and Runesmith in Italian (QA fase 2 P, M2)', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const human = ancestries.find(a => a.name === 'Human')!.id;
    const build = (className: string, level: number) => {
        const ch = recalculateCharacter({ ...createEmptyCharacter(), level: Math.max(level, 1), ancestryId: human, classId: cls(className).id });
        return buildLevelSections({
            character: ch, t: (key: string) => key, language: 'it', getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name,
            choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
            selectedAncestry: ancestries.find(a => a.id === ch.ancestryId), selectedBackground: backgrounds.find(b => b.id === ch.backgroundId),
            selectedClass: classes.find(c => c.id === ch.classId), onOpenSelection: () => {}, openChoiceModal: () => {},
        }).filter(s => s.level === level).flatMap(s => s.choices);
    };

    it('Necromancer level 3: Inevitable Return appears once, with its Italian title', () => {
        const labels = build('Necromancer', 3).map(c => c.label);
        expect(labels.filter(l => l === 'Ritorno Inevitabile')).toHaveLength(1);
        expect(labels).not.toContain('Inevitable Return');
    });

    it('the granted actions of Necromancer and Runesmith have Italian titles', () => {
        expect(getContentNameIt('action', 'Command a Thrall')).toBe('Comandare uno Schiavo');
        expect(getContentNameIt('action', 'Inevitable Return')).toBe('Ritorno Inevitabile');
        expect(getContentNameIt('action', 'Invoke Rune')).toBe('Invocare Runa');
        expect(getContentNameIt('action', 'Trace Rune')).toBe('Tracciare Runa');
    });
});

describe('child slots with an unanswered ChoiceSet are flagged as "choice required"', () => {
    const wizardWithCanny = (level: number, featLevel: number, choice?: string) => recalculateCharacter({
        ...createEmptyCharacter(), level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: cls('Wizard').id,
        feats: [{ featId: feat('Canny Acumen').rawId || feat('Canny Acumen').id, level: featLevel, source: 'general', slotType: 'general', ...(choice ? { choices: [choice], choiceMap: { 'canny-acumen_cannyAcumen_0': choice } } : {}) }],
    });
    const cannyRow = (ch: Character) => sectionsFor(ch).flatMap(s => s.choices).find(c => c.parentId && c.label.startsWith('Canny Acumen'));

    it('flags the Canny Acumen child slot while nothing is chosen, and stops once answered', () => {
        expect(cannyRow(wizardWithCanny(3, 3))?.choiceRequired).toBe(true);
        const answered = cannyRow(wizardWithCanny(3, 3, 'system.saves.fortitude.rank'));
        expect(answered?.value).toBeTruthy();
        expect(answered?.choiceRequired).toBe(false);
    });

    it('does not warn for a slot above the current level (the choice is kept, not deleted)', () => {
        expect(cannyRow(wizardWithCanny(3, 5))?.choiceRequired).toBe(false);
    });
});

describe('simple sub-choices are picked with a dropdown in the plan row', () => {
    const wizardWithCanny = (choice?: string) => recalculateCharacter({
        ...createEmptyCharacter(), level: 3, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: cls('Wizard').id,
        feats: [{ featId: feat('Canny Acumen').rawId || feat('Canny Acumen').id, level: 3, source: 'general', slotType: 'general', ...(choice ? { choices: [choice], choiceMap: { 'canny-acumen_cannyAcumen_0': choice } } : {}) }],
    });
    const cannyRow = (ch: Character) => sectionsFor(ch).flatMap(s => s.choices).find(c => c.parentId && c.label.startsWith('Canny Acumen'))!;

    it('marks a closed list of plain options as inline, with the slot to pick from', () => {
        const row = cannyRow(wizardWithCanny());
        expect(row.inlineChoice).toBeDefined();
        expect(row.inlineChoice!.options.length).toBeGreaterThan(1);
        expect(row.inlineChoice!.options.length).toBeLessThanOrEqual(20);
    });

    it('picking an option replaces the feat entry choice and recalculates (the feat is kept)', () => {
        const ch = wizardWithCanny('system.saves.fortitude.rank');
        const slot = cannyRow(ch).inlineChoice!;
        const other = slot.options.find(o => o.value !== 'system.saves.fortitude.rank')!;
        const updated = selectInlinePlanChoice(slot, ch, other.value);
        const entries = updated.feats.filter(f => f.featId === (feat('Canny Acumen').rawId || feat('Canny Acumen').id));
        expect(entries).toHaveLength(1);
        expect(entries[0].choices?.[0]).toBe(other.value);
        expect(cannyRow(updated).value).toBe(other.label);
        expect(updated).not.toBe(ch);
    });

    it('keeps the modal for free text, long lists and options with rules text', () => {
        const base = { id: 'x', parentId: 'feat-0', level: 1, label: 'L', prompt: 'P', value: '', select: (c: Character) => c };
        const options = (n: number, description?: string) => Array.from({ length: n }, (_, i) => ({ value: `v${i}`, label: `V${i}`, ...(description ? { description } : {}) }));
        expect(isInlinePlanChoice({ ...base, options: options(5) })).toBe(true);
        expect(isInlinePlanChoice({ ...base, options: options(20) })).toBe(true);
        expect(isInlinePlanChoice({ ...base, options: options(21) })).toBe(false);
        expect(isInlinePlanChoice({ ...base, options: options(0) })).toBe(false);
        expect(isInlinePlanChoice({ ...base, options: options(5), text: true })).toBe(false);
        expect(isInlinePlanChoice({ ...base, options: options(5, '<p>Rules.</p>') })).toBe(false);
        // a feat sub-choice carries the parent feat's text as `description`: still a dropdown; shared rules of other slots stay in the modal
        expect(isInlinePlanChoice({ ...base, options: options(5), description: '<p>Feat text.</p>' })).toBe(true);
        expect(isInlinePlanChoice({ ...base, parentId: 'class-feature', options: options(5), description: '<p>Shared rules.</p>' })).toBe(false);
        expect(isInlinePlanChoice({ ...base, parentId: 'class-feature', options: options(5) })).toBe(true);
    });
});

describe('getPlannerIconName', () => {
    it('gives each plan concept its own catalog icon', () => {
        expect(getPlannerIconName('ancestry')).toBe('planner-ancestry');
        expect(getPlannerIconName('heritage')).toBe('twisting-tree');
        expect(getPlannerIconName('ancestryFeat')).toBe('feats');
        expect(getPlannerIconName('heritageFeat')).toBe('feats');
        expect(getPlannerIconName('class')).toBe('planner-class');
        expect(getPlannerIconName('classFeat')).toBe('class-feat');
        expect(getPlannerIconName('languages', 'choice-languages-1-0')).toBe('globe');
        expect(getPlannerIconName('skill', 'skillTraining')).toBe('brain');
        expect(getPlannerIconName('generalFeat', 'kinetic-gate-mode')).toBe('kinetic-gate');
        expect(getPlannerIconName('generalFeat', 'kinetic-threshold-5-junction')).toBe('aura');
        expect(getPlannerIconName('generalFeat', 'kinetic-gate-impulse-0')).toBe('kinetic-impulses');
        expect(getPlannerIconName('generalFeat', 'kinetic-threshold-5-impulse')).toBe('kinetic-impulses');
        expect(getPlannerIconName('generalFeat', 'other')).toBe('planner-general');
    });
});

describe('S02: scelte ancora da fare (countPendingChoices)', () => {
    const row = (patch: Partial<BuildChoice>): BuildChoice => ({ id: 'r', type: 'classFeat', label: 'Class Feat', value: '', required: true, onClick: () => {}, ...patch });

    it('conta le righe obbligatorie vuote dei livelli fino a quello corrente, non quelle dei livelli futuri', () => {
        const sections = [
            { level: 1, choices: [row({ id: 'a' }), row({ id: 'b', value: 'Power Attack' })] },
            { level: 3, choices: [row({ id: 'c' })] },
            { level: 5, choices: [row({ id: 'd' })] },
        ];
        expect(countPendingChoices(sections, 3)).toBe(2);
        expect(countPendingChoices(sections, 1)).toBe(1);
        expect(countPendingChoices(sections, 5)).toBe(3);
    });

    it('riempire uno slot toglie una scelta (N → N-1)', () => {
        const before = [{ level: 3, choices: [row({ id: 'a' }), row({ id: 'b' })] }];
        const after = [{ level: 3, choices: [row({ id: 'a', value: 'Toughness' }), row({ id: 'b' })] }];
        expect(countPendingChoices(before, 3)).toBe(2);
        expect(countPendingChoices(after, 3)).toBe(1);
    });

    it('le righe informative, quelle non obbligatorie e i contatori pieni non contano; un contatore a metà sì', () => {
        const sections = [{ level: 2, choices: [
            row({ id: 'info', readOnly: true }),
            row({ id: 'free', required: false }),
            row({ id: 'boosts-full', type: 'boost', currentCount: 4, maxValue: 4 }),
            row({ id: 'boosts-half', type: 'boost', currentCount: 2, maxValue: 4 }),
        ] }];
        expect(countPendingChoices(sections, 2)).toBe(1);
    });

    it('una scelta figlia conta solo se è davvero da fare (choiceRequired): le opzionali e quelle senza opzioni no', () => {
        const sections = [{ level: 3, choices: [
            row({ id: 'p', value: 'Canny Acumen' }),
            row({ id: 'p-c0', parentId: 'p', choiceRequired: true }),
            row({ id: 'p-c1', parentId: 'p', choiceRequired: false }),
        ] }];
        expect(countPendingChoices(sections, 3)).toBe(1);
        expect(findFirstPendingChoice(sections, 3)).toEqual({ level: 3, id: 'p-c0' });
    });

    it('findFirstPendingChoice dà la prima in ordine di livello e riga, e undefined se non c\'è nulla da fare', () => {
        const sections = [
            { level: 1, choices: [row({ id: 'a', value: 'x' })] },
            { level: 2, choices: [row({ id: 'b', value: 'y' }), row({ id: 'c' })] },
            { level: 4, choices: [row({ id: 'd' })] },
        ];
        expect(findFirstPendingChoice(sections, 4)).toEqual({ level: 2, id: 'c' });
        expect(findFirstPendingChoice(sections, 1)).toBeUndefined();
        expect(countPendingChoices([], 5)).toBe(0);
    });

    it('guerriero di livello 3 appena creato: ha scelte in attesa; dopo il talento di classe del livello 1 ne ha una in meno', () => {
        const base = recalculateCharacter({
            ...createEmptyCharacter(), level: 3, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: cls('Fighter').id,
        });
        const n = countPendingChoices(sectionsFor(base), 3);
        expect(n).toBeGreaterThan(3);
        // Scelte di livelli futuri escluse: a livello 1 ce ne sono meno che a livello 3
        expect(countPendingChoices(sectionsFor(base), 1)).toBeLessThan(n);
        const filled = recalculateCharacter(applyFeatSelection(base, { feat: feat('Double Slice'), source: 'class', slotType: 'class', level: 1 }, 0)!);
        expect(countPendingChoices(sectionsFor(filled), 3)).toBe(n - 1);
    });
});

describe('Commander tactics count among the choices to make (basse D, UX-L3)', () => {
    const commander = (level: number, known: string[]): Character => ({
        ...createEmptyCharacter(), level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: cls('Commander').id,
        tactics: { known, prepared: [] },
    });
    const tacticsRow = (ch: Character, level: number) => sectionsFor(ch).find(s => s.level === level)?.choices.find(c => c.type === 'tactics');
    const tacticIds = (n: number) => getCommanderTactics().slice(0, n).map(t => t.id);

    it('level 1 with no tactic in the folio: the row is pending and the badge count includes it; with the 5 of the folio it is not', () => {
        const empty = commander(1, []);
        const row = tacticsRow(empty, 1)!;
        expect(row.value).toBe('0/5'); // «known/folio», no English word; the row is pending through the counters, not the text
        expect(row.currentCount).toBe(0);
        expect(row.maxValue).toBe(5);
        expect(isChoicePending(row)).toBe(true);
        const without = countPendingChoices(sectionsFor(commander(1, [])).map(s => ({ ...s, choices: s.choices.filter(c => c.type !== 'tactics') })), 1);
        expect(countPendingChoices(sectionsFor(empty), 1)).toBe(without + 1);

        const full = commander(1, tacticIds(5));
        expect(isChoicePending(tacticsRow(full, 1)!)).toBe(false);
        expect(countPendingChoices(sectionsFor(full), 1)).toBe(without);
    });

    it('partial folio (3 of 5) is still pending', () => {
        expect(isChoicePending(tacticsRow(commander(1, tacticIds(3)), 1)!)).toBe(true);
    });

    it('level 7 asks for the 2 more tactics (folio of 7); the level 7 row is not counted while the character is level 6', () => {
        const five = commander(7, tacticIds(5));
        expect(tacticsRow(five, 1) && isChoicePending(tacticsRow(five, 1)!)).toBe(false);
        const row7 = tacticsRow(five, 7)!;
        expect(row7.maxValue).toBe(7);
        expect(isChoicePending(row7)).toBe(true);
        expect(isChoicePending(tacticsRow(commander(7, tacticIds(7)), 7)!)).toBe(false);
        const countAt = (ch: Character, level: number) => countPendingChoices(sectionsFor(ch).map(s => ({ ...s, choices: s.choices.filter(c => c.type === 'tactics') })), level);
        expect(countAt(five, 7)).toBe(1);
        expect(countAt(five, 6)).toBe(0);
    });
});
