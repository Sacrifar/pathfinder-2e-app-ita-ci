/**
 * Lotto 1C (N12): i talenti e l'azione che il testo di un privilegio di classe concede devono comparire sulla scheda.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getActiveFeats, occupiesFeatSlot } from './featSlotUsage';
import { getCharacterActions } from './characterActions';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { CLASS_FEATURE_FEATS, CLASS_FEATURE_FEAT_GRANT_PREFIX } from './classFeatureGrantedFeats';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { classes } from '../data';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getFeatsByLevel } from './printLevels';
import { checkPrerequisites } from './prereqValidator';
import {
    confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaChoices, getAlchemicalCraftingFormulaOptions, getAlchemicalCraftingFormulaRules,
} from './alchemicalCraftingFormulas';

beforeAll(async () => { await loadContentTranslations(); });

const spec = (className: string, name: string): string => {
    const found = getSpecializationsForClass(getClassIdByName(className)!).flatMap(s => s.options).find(o => o.name === name);
    if (!found) throw new Error(`${className}: specializzazione ${name} non trovata`);
    return found.id;
};
const char = (className: string, level: number, patch: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, ...patch } as Character);
const at = (c: Character, level: number): Character => recalculateCharacter({ ...c, level });
const copies = (feats: CharacterFeat[], slug: string) => feats.filter(f => (getFeatById(f.featId)?.id ?? f.featId) === slug);
const active = (c: Character, slug: string) => copies(getActiveFeats(c).filter(f => f.level <= c.level), slug);
const saved = (c: Character, slug: string) => copies(c.feats ?? [], slug);
const reactiveStrikes = (c: Character) => getCharacterActions(c, 'en').filter(a => a.name === 'Reactive Strike');

interface Row { title: string; className: string; specName?: string; slug: string; level: number }
const ROWS: Row[] = [
    { title: 'Campione: Parare con lo Scudo', className: 'Champion', slug: 'shield-block', level: 1 },
    { title: 'Guerriero: Parare con lo Scudo', className: 'Fighter', slug: 'shield-block', level: 1 },
    { title: 'Custode: Parare con lo Scudo', className: 'Guardian', slug: 'shield-block', level: 1 },
    { title: 'Magus Sparkling Targe: Parare con lo Scudo', className: 'Magus', specName: 'Sparkling Targe', slug: 'shield-block', level: 1 },
    { title: 'Alchimista: Fabbricazione Alchemica', className: 'Alchemist', slug: 'alchemical-crafting', level: 1 },
    { title: 'Magus Aloof Firmament: Cat Fall', className: 'Magus', specName: 'Aloof Firmament', slug: 'cat-fall', level: 1 },
    { title: 'Taumaturgo: Dubious Knowledge', className: 'Thaumaturge', slug: 'dubious-knowledge', level: 1 },
    { title: 'Custode: Duro a Morire (Tough To Kill)', className: 'Guardian', slug: 'diehard', level: 3 },
    { title: 'Animista Liturgist: Circle of Spirits', className: 'Animist', specName: 'Liturgist', slug: 'circle-of-spirits', level: 1 },
    { title: 'Animista Medium: Relinquish Control', className: 'Animist', specName: 'Medium', slug: 'relinquish-control', level: 1 },
    { title: 'Animista Seer: Apparition Sense', className: 'Animist', specName: 'Seer', slug: 'apparition-sense', level: 1 },
    { title: 'Animista Shaman: Spirit Familiar', className: 'Animist', specName: 'Shaman', slug: 'spirit-familiar-animist', level: 1 },
    { title: 'Animista Shaman: Enhanced Familiar al 2°', className: 'Animist', specName: 'Shaman', slug: 'enhanced-familiar', level: 2 },
    { title: 'Animista Shaman: Incredible Familiar al 9°', className: 'Animist', specName: 'Shaman', slug: 'incredible-familiar-animist', level: 9 },
];

describe('talenti concessi dai privilegi di classe', () => {
    for (const row of ROWS) {
        describe(row.title, () => {
            const build = (level: number, patch: Partial<Character> = {}) =>
                char(row.className, level, { ...(row.specName ? { classSpecializationId: spec(row.className, row.specName) } : {}), ...patch });

            it('una sola voce concessa, al livello del privilegio, che non occupa uno slot', () => {
                const found = active(build(20), row.slug);
                expect(found.map(f => [f.level, f.source, !!f.grantedBy])).toEqual([[row.level, 'bonus', true]]);
                expect(found.map(occupiesFeatSlot)).toEqual([false]);
            });

            it('abbassando e rialzando il livello torna una sola voce, e il ricalcolo ripetuto non cambia niente', () => {
                const top = build(row.level);
                if (row.level > 1) expect(active(at(top, row.level - 1), row.slug)).toEqual([]);
                const back = at(at(top, 1), 20);
                expect(saved(back, row.slug)).toHaveLength(1);
                expect(recalculateCharacter(back).feats).toEqual(back.feats);
            });

            it('una copia propria presa a quel livello non viene doppiata; una presa piu\' in alto resta', () => {
                const own = (level: number): CharacterFeat => ({ featId: row.slug, level, source: 'general', slotType: 'general' });
                const covered = build(20, { feats: [own(row.level)] });
                expect(saved(covered, row.slug).map(f => !!f.grantedBy)).toEqual([false]);
                const higher = build(20, { feats: [own(row.level + 10)] });
                expect(saved(higher, row.slug).map(f => [f.level, !!f.grantedBy]).sort()).toEqual(
                    [[row.level, true], [row.level + 10, false]].sort());
            });

            it('una copia salvata con il Foundry _id vale come quella con lo slug', () => {
                const rawId = getFeatById(row.slug)!.rawId!;
                const sheet = build(20, { feats: [{ featId: rawId, level: row.level, source: 'general', slotType: 'general' }] });
                expect(saved(sheet, row.slug).map(f => [f.featId, !!f.grantedBy])).toEqual([[rawId, false]]);
            });

            it('cambiando classe la voce concessa sparisce', () => {
                const other = recalculateCharacter({ ...build(20), classId: getClassIdByName('Wizard')!, classSpecializationId: undefined });
                expect(saved(other, row.slug)).toEqual([]);
            });
        });
    }

    it('le altre scelte di classe non ricevono i talenti di una scelta', () => {
        const magus = char('Magus', 20, { classSpecializationId: spec('Magus', 'Aloof Firmament') });
        expect(saved(magus, 'shield-block')).toEqual([]);
        const seer = char('Animist', 20, { classSpecializationId: spec('Animist', 'Seer') });
        for (const slug of ['circle-of-spirits', 'relinquish-control', 'spirit-familiar-animist', 'enhanced-familiar', 'incredible-familiar-animist']) {
            expect(saved(seer, slug), slug).toEqual([]);
        }
        const moved = recalculateCharacter({ ...seer, classSpecializationId: spec('Animist', 'Medium') });
        expect(saved(moved, 'apparition-sense')).toEqual([]);
        expect(saved(moved, 'relinquish-control')).toHaveLength(1);
    });

    it('Warrior of Legend non riceve il Parare con lo Scudo dalla classe; tornando Guerriero normale lo riceve', () => {
        // War of Immortals, Warrior of Legend Adjustments: «You don't gain Shield Block as a class feature.»
        const legend = char('Fighter', 20, { fighterWarriorOfLegend: 'slashing' } as Partial<Character>);
        expect(saved(legend, 'shield-block')).toEqual([]);
        expect(reactiveStrikes(legend)).toHaveLength(1);
        const normal = recalculateCharacter({ ...legend, fighterWarriorOfLegend: undefined });
        expect(saved(normal, 'shield-block')).toHaveLength(1);
        expect(saved(recalculateCharacter({ ...normal, fighterWarriorOfLegend: 'slashing' } as Character), 'shield-block')).toEqual([]);
        // il talento scelto a mano resta
        const own: CharacterFeat = { featId: 'shield-block', level: 3, source: 'general', slotType: 'general' };
        expect(saved(char('Fighter', 20, { fighterWarriorOfLegend: 'slashing', feats: [own] } as Partial<Character>), 'shield-block')
            .map(f => [f.level, !!f.grantedBy])).toEqual([[3, false]]);
    });

    it('chi aveva gia\' il talento da un\'altra strada ne ha ancora una copia sola, con la sua origine', () => {
        const cases: Array<[string, Partial<Character>]> = [
            ['Commander', {}],
            ['Druid', { classSpecializationId: 'order_leaf' }],
            ['Exemplar', {}],
            ['Runesmith', {}],
            ['Thaumaturge', { thaumaturgeImplements: { implements: ['shield'] } } as Partial<Character>],
            ['Cleric', { classSpecializationId: 'doctrine_warpriest' }],
        ];
        for (const [className, patch] of cases) {
            const found = saved(char(className, 20, patch), 'shield-block');
            expect(found, className).toHaveLength(1);
            expect(found[0].grantedBy, className).not.toContain('class-feature-feat:');
        }
    });

    it('Alchimista: la voce concessa offre le formule di Fabbricazione Alchemica', () => {
        expect(getAlchemicalCraftingFormulaRules(char('Alchemist', 1))).toEqual(['standard']);
    });

    it('Alchimista: la formula confermata sulla voce concessa resta dopo il ricalcolo', () => {
        const base = char('Alchemist', 1);
        const item = getAlchemicalCraftingFormulaOptions(base, 0)[0];
        const chosen = confirmAlchemicalCraftingFormula(base, 0, item.id);
        expect(getAlchemicalCraftingFormulaChoices(at(chosen, 20))[0]).toBe(item.id);
    });
});

describe('pannello situazionale: che cosa aggiungono le voci concesse', () => {
    // il numero in coda all'id di una riga e' un contatore delle regole: un talento qualsiasi in piu' lo sposta
    const comparable = <T,>(value: T): T => JSON.parse(JSON.stringify(value).replace(/("id":"[^"]+):\d+"/g, '$1"')) as T;
    const panel = (c: Character) => {
        const { groups, rollModifiers, unresolved } = collectSituationalEffects(c);
        return comparable({ groups: groupsForPanel(groups), rollModifiers, unresolved });
    };

    it('solo Relinquish Control aggiunge righe (due, che cambiano un numero); gli altri talenti non ne mettono', () => {
        const differences: Record<string, unknown> = {};
        for (const row of ROWS) {
            const sheet = char(row.className, 20, row.specName ? { classSpecializationId: spec(row.className, row.specName) } : {});
            // La stessa scheda, con un talento estraneo al posto delle voci concesse
            const neutral: CharacterFeat = { featId: 'fleet', level: 1, source: 'general', slotType: 'general' };
            const before = panel({ ...sheet, feats: [...sheet.feats.filter(f => !f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX)), neutral] });
            const after = panel(sheet);
            const changed = (Object.keys(after) as Array<keyof typeof after>).filter(k => JSON.stringify(after[k]) !== JSON.stringify(before[k]));
            if (changed.length) differences[row.title] = changed;
        }
        expect(differences).toEqual({ 'Animista Medium: Relinquish Control': ['groups'] });
    });
});

describe('Parare con lo Scudo scritto una volta sola, e mai al Warrior of Legend', () => {
    const SHIELD = { it: 'Parare con lo Scudo', en: 'Shield Block' } as const;
    const legend = () => char('Fighter', 3, { fighterWarriorOfLegend: 'slashing' } as Partial<Character>);
    /** I nomi della casella stampata di un livello: talenti gratuiti e privilegi, nell'ordine della stampa */
    const printed = (c: Character, level: number, language: 'it' | 'en') => {
        const row = getFeatsByLevel(c, language)[level - 1];
        return [...row.freeFeats, ...row.features];
    };
    /** Le righe di sola lettura dei privilegi nel piano (computer) e in «Privilegi speciali» (telefono) */
    const planFeatures = (c: Character, language: 'it' | 'en') => buildLevelSections({
        character: c, language, t: (key: string) => key,
        getName: (entity: { name: string; nameIt?: string }) => (language === 'it' && entity.nameIt) || entity.name,
        choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: undefined, selectedBackground: undefined, selectedClass: classes.find(k => k.id === c.classId),
        onOpenSelection: () => {}, openChoiceModal: () => {},
    }).flatMap(s => s.choices).filter(r => r.type === 'classFeature').map(r => r.value || r.label);
    // Bastion Dedication, prerequisito «Shield Block»
    const bastion = (c: Character) => checkPrerequisites(getFeatById('bastion-dedication')!, c).met;

    for (const className of ['Fighter', 'Champion', 'Guardian']) {
        for (const language of ['it', 'en'] as const) {
            it(`stampa, ${className} (${language}): al 1° il nome c'è una volta`, () => {
                expect(printed(char(className, 3), 1, language).filter(n => n === SHIELD[language])).toHaveLength(1);
            });
        }
    }

    it('stampa: nessuna classe scrive due volte lo stesso nome nella casella di un livello', () => {
        const doubled = classes.flatMap(k => {
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: k.id, level: 20 } as Character);
            return getFeatsByLevel(c, 'en').flatMap(row => {
                const names = [...row.freeFeats, ...row.features];
                return names.filter((n, i) => names.indexOf(n) !== i).map(n => `${k.name} ${row.level}: ${n}`);
            });
        });
        expect(doubled).toEqual([]);
    });

    for (const language of ['it', 'en'] as const) {
        it(`Warrior of Legend (${language}): niente privilegio nella stampa e nel piano; il resto resta`, () => {
            expect(printed(legend(), 1, language)).not.toContain(SHIELD[language]);
            expect(planFeatures(legend(), language)).not.toContain(SHIELD[language]);
            expect(planFeatures(char('Fighter', 3), language)).toContain(SHIELD[language]);
        });
    }

    it('Warrior of Legend: il prerequisito «Shield Block» non è soddisfatto dalla classe', () => {
        expect(bastion(char('Fighter', 3))).toBe(true);
        expect(bastion(legend())).toBe(false);
        const own: CharacterFeat = { featId: 'shield-block', level: 3, source: 'general', slotType: 'general' };
        expect(bastion(char('Fighter', 3, { fighterWarriorOfLegend: 'slashing', feats: [own] } as Partial<Character>))).toBe(true);
    });

    it('Warrior of Legend: il talento preso a mano si stampa una volta', () => {
        const own: CharacterFeat = { featId: 'shield-block', level: 3, source: 'general', slotType: 'general' };
        const c = char('Fighter', 3, { fighterWarriorOfLegend: 'slashing', feats: [own] } as Partial<Character>);
        expect(printed(c, 1, 'en')).not.toContain('Shield Block');
        expect(getFeatsByLevel(c, 'en')[2].slots.map(s => s.name)).toContain('Shield Block');
    });
});

describe('piano: copia scelta a mano di un talento che la classe concede già', () => {
    const NOTE = {
        it: 'Già concesso dalla classe: puoi sceglierne un altro',
        en: 'Already granted by your class: you can choose another',
    } as const;
    const DICTIONARY = { it: italian, en: english } as const;
    /** Le righe del piano (computer e telefono leggono le stesse) */
    const rows = (character: Character, language: 'it' | 'en') => buildLevelSections({
        character, language, t: (key: string) => (DICTIONARY[language] as Record<string, string>)[key] || key,
        getName: (entity: { name: string; nameIt?: string }) => (language === 'it' && entity.nameIt) || entity.name,
        choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: undefined, selectedBackground: undefined, selectedClass: classes.find(c => c.id === character.classId),
        onOpenSelection: () => {}, openChoiceModal: () => {},
    }).flatMap(s => s.choices);
    const withNote = (character: Character, language: 'it' | 'en' = 'it') => rows(character, language).filter(r => r.staleNote === NOTE[language]);
    /** Le righe con la nota, come indice della voce in character.feats e se sono la riga di uno slot */
    const noted = (character: Character, language: 'it' | 'en' = 'it') =>
        withNote(character, language).map(r => [r.featEntryIndex, /Feat\d+-\d+$/.test(r.id)]);
    const handIndex = (character: Character, slug: string) => (character.feats ?? []).findIndex(f => !f.grantedBy && (getFeatById(f.featId)?.id ?? f.featId) === slug);
    const hand = (featId: string, level: number, slotType: CharacterFeat['slotType']): CharacterFeat =>
        ({ featId, level, source: slotType as CharacterFeat['source'], slotType });

    it('Q01: la riga dello slot del 3° lo dice, in italiano e in inglese; la voce a mano resta', () => {
        const stored = JSON.parse(readFileSync(join(process.cwd(), 'scripts', 'qa', 'fixtures', 'Q01-guerriero-arsenale-L12.json'), 'utf8')) as Character;
        const sheet = recalculateCharacter(stored);
        const index = handIndex(sheet, 'shield-block');
        expect(sheet.feats[index]).toMatchObject({ level: 3, slotType: 'general' });
        for (const language of ['it', 'en'] as const) expect(noted(sheet, language), language).toEqual([[index, true]]);
        expect(recalculateCharacter(sheet).feats).toEqual(sheet.feats);
    });

    /** Il primo livello con uno slot di quel tipo sopra il livello della concessione */
    const SLOT_ABOVE: Record<string, Record<number, number>> = { general: { 1: 3, 3: 7 }, skill: { 1: 2 }, class: { 1: 2, 2: 4, 9: 10 } };

    it('vale per ogni talento che la classe concede, anche con la copia salvata con il Foundry _id', () => {
        for (const row of ROWS) {
            const slotType = CLASS_FEATURE_FEATS.find(g => g.className === row.className && g.featId === row.slug)!.slotType!;
            const level = SLOT_ABOVE[slotType][row.level];
            for (const featId of [row.slug, getFeatById(row.slug)!.rawId!]) {
                const sheet = char(row.className, 20, {
                    ...(row.specName ? { classSpecializationId: spec(row.className, row.specName) } : {}), feats: [hand(featId, level, slotType)],
                });
                expect(noted(sheet), `${row.title} (${featId})`).toEqual([[handIndex(sheet, row.slug), true]]);
            }
        }
    });

    // Attesa rovesciata dal seguito «avviso al 1°» (docs/report/fix-avviso-primo-livello.md, «Attese rovesciate»)
    it('presa al livello della concessione: la voce di classe non c’è, e la riga della copia a mano lo dice', () => {
        const sheet = char('Guardian', 20, { feats: [hand('diehard', 3, 'general')] });
        expect(saved(sheet, 'diehard')).toHaveLength(1);
        expect(noted(sheet)).toEqual([[handIndex(sheet, 'diehard'), true]]);
    });

    it('niente nota quando la classe non lo concede o il talento è ripetibile', () => {
        // una classe che non lo concede
        expect(withNote(char('Wizard', 20, { feats: [hand('shield-block', 3, 'general')] }))).toEqual([]);
        // senza copia a mano: la riga della concessione non ha note
        expect(withNote(char('Fighter', 20))).toEqual([]);
        // un talento ripetibile si può prendere di nuovo: nessun talento di classe lo è oggi, quindi la voce concessa è scritta a mano
        const granted: CharacterFeat = { featId: 'additional-lore', level: 1, source: 'bonus', slotType: 'skill', grantedBy: `${CLASS_FEATURE_FEAT_GRANT_PREFIX}test` };
        const repeatable = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, feats: [hand('additional-lore', 2, 'skill'), granted] } as Character;
        expect(withNote(repeatable)).toEqual([]);
    });

    // Caso riscritto dal seguito «avviso al 1°» (docs/report/fix-avviso-primo-livello.md, «Attese rovesciate»): l'avviso chiede
    // alle regole, non alle voci salvate, quindi serve una concessione vera (Duro a Morire del Custode, al 3°) al posto della voce
    // scritta a mano di un Guerriero, a cui Parare con lo Scudo spetta in realta' al 1°
    it('una concessione a un livello più alto della copia non la segnala', () => {
        const sheet = char('Guardian', 20, { feats: [hand('diehard', 1, 'general')], extraFeatSlots: [{ type: 'general', level: 1 }] });
        expect(handIndex(sheet, 'diehard')).toBeGreaterThanOrEqual(0);
        expect(withNote(sheet)).toEqual([]);
    });
});

describe('Reactive Strike del Guerriero', () => {
    it('il Guerriero la ha tra le azioni, una volta, come reazione', () => {
        const found = reactiveStrikes(char('Fighter', 1));
        expect(found.map(a => a.cost)).toEqual(['reaction']);
    });

    it('chi non ha il privilegio non la riceve', () => {
        for (const className of ['Champion', 'Wizard', 'Barbarian']) expect(reactiveStrikes(char(className, 20)), className).toEqual([]);
    });

    it('ha il nome italiano', () => {
        expect(reactiveStrikes(char('Fighter', 1))[0]?.nameIt).toBeTruthy();
    });
});
