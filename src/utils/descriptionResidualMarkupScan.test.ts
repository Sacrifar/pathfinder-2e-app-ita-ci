import { beforeAll, describe, expect, it } from 'vitest';
import {
    cleanDescriptionForDisplay, stripHtml, getActions, getArmor, getConditions, getFeats, getGear, getShields, getSpells, getWeapons,
} from '../data/pf2e-loader';
import { contentTranslationFiles, loadContentTranslations, type ContentCategory } from '../data/i18n';
import { loadClassFeatures } from '../data/classFeatures';
import { CLASS_FEATURE_DESCRIPTIONS_IT } from '../data/classFeatureDescriptionsIt';

/**
 * Whole-dataset scan: no visible description (spells, feats, actions, conditions, equipment; EN + IT) may keep
 * Foundry markup after cleanDescriptionForDisplay: leftover `{label}` braces (@Damage[...]{label}, @Template[...]{label},
 * @Check[...]{label}, @UUID[...]{label}, [[/r ...]]{label}), unresolved `@Tag[` annotations or `[[/cmd` commands.
 * EN comes from the loaders; IT straight from the bulk translation files (independent of loader caches).
 *
 * It also checks that the cleaners do not stutter: no saving-throw word said twice in a row ("tiro salvezza tiro
 * salvezza", "Will save Will save"), no skill/Perception/flat check turned into a save ("Perception save"), and no
 * damage / healing / duration word repeated by an annotation and the text around it ("spirit damage damage",
 * "1d4 rounds rounds").
 */
const RESIDUAL_MARKUP = /[{}]|@(?:Damage|Check|Template|UUID|Localize|Compendium|Actor|Item|Embed)\[|\[\[\/?|\]\]|@(?:Check|Template)\b/;

const SAVE_WORDS = '(?:tiro salvezza|salvezza|tempra|riflessi|volont[àa]|saving throw|save|fortitude|reflex|will)';
const SKILL_WORDS = '(?:perception|percezione|flat|acrobatics|acrobazia|athletics|atletica|crafting|artigianato|deception|inganno|diplomacy|diplomazia|intimidation|intimidire|intimidazione|medicine|medicina|nature|natura|occultism|occultismo|performance|intrattenere|esibizione|religion|religione|society|societ[àa]|stealth|furtivit[àa]|survival|sopravvivenza|thievery|furto)';
const REPEATED_SAVE_WORDS = new RegExp(
    `(?<!\\p{L})(${SAVE_WORDS})(?:\\s+(?:save|saving throw|salvezza))?\\s+\\1(?!\\p{L})`
    + `|(?<!\\p{L})${SKILL_WORDS}\\s+save(?!\\p{L})`
    + `|(?<!\\p{L})tiro salvezza ${SKILL_WORDS}(?!\\p{L})`,
    'iu',
);
const REPEATED_ROLL_WORDS = /(?<!\p{L})(damage|healing|rounds?|danni|guarigione)\s+\1(?!\p{L})/iu;

interface Described {
    name: string;
    description: string;
    rawDescription?: string;
}

function offendersIn(label: string, text: string, pattern: RegExp = RESIDUAL_MARKUP): string[] {
    const plain = pattern === RESIDUAL_MARKUP ? text : text.replace(/<[^>]*>/g, ' ');
    const match = pattern.exec(plain);
    return match ? [`${label}: …${plain.slice(Math.max(0, match.index - 40), match.index + 60)}…`] : [];
}

const cleanedEnglish = new WeakMap<object, string>();
function englishText(entity: Described): string {
    let text = cleanedEnglish.get(entity);
    if (text === undefined) {
        text = cleanDescriptionForDisplay(entity.rawDescription || entity.description, 'en');
        cleanedEnglish.set(entity, text);
    }
    return text;
}

function scanEnglish(entities: Described[], pattern: RegExp = RESIDUAL_MARKUP) {
    return entities.flatMap(entity => [
        ...offendersIn(`${entity.name} [en]`, englishText(entity), pattern),
        // The loader's own plain-text `description` (stripHtml) is shown too (and re-parsed when there is no rawDescription)
        ...offendersIn(`${entity.name} [en, loader description]`, entity.description || '', pattern),
    ]);
}

const cleanedItalian = new Map<string, string>();
function scanItalian(category: ContentCategory, pattern: RegExp = RESIDUAL_MARKUP) {
    return Object.entries(contentTranslationFiles[category].descriptions).flatMap(([id, html]) => {
        const key = `${category}:${id}`;
        let text = cleanedItalian.get(key);
        if (text === undefined) {
            text = cleanDescriptionForDisplay(html, 'it');
            cleanedItalian.set(key, text);
        }
        return offendersIn(`${category} ${id} [it]`, text, pattern);
    });
}

function englishEntities(): Record<string, Described[]> {
    return {
        spells: getSpells() as unknown as Described[],
        feats: getFeats() as unknown as Described[],
        actions: getActions() as unknown as Described[],
        conditions: getConditions() as unknown as Described[],
        equipment: [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()] as unknown as Described[],
    };
}

const ITALIAN_CATEGORIES: ContentCategory[] = ['spell', 'feat', 'action', 'condition', 'equipment'];

describe('no residual Foundry markup (braces, annotations, inline commands) in visible descriptions', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('spells (EN)', () => { expect(scanEnglish(getSpells() as unknown as Described[])).toEqual([]); });
    it('feats (EN)', () => { expect(scanEnglish(getFeats() as unknown as Described[])).toEqual([]); });
    it('actions (EN)', () => { expect(scanEnglish(getActions() as unknown as Described[])).toEqual([]); });
    it('conditions (EN)', () => { expect(scanEnglish(getConditions() as unknown as Described[])).toEqual([]); });
    it('equipment (EN)', () => {
        const items = [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()] as unknown as Described[];
        expect(scanEnglish(items)).toEqual([]);
    });
    it('spells (IT)', () => { expect(scanItalian('spell')).toEqual([]); });
    it('feats (IT)', () => { expect(scanItalian('feat')).toEqual([]); });
    it('actions (IT)', () => { expect(scanItalian('action')).toEqual([]); });
    it('conditions (IT)', () => { expect(scanItalian('condition')).toEqual([]); });
    it('equipment (IT)', () => { expect(scanItalian('equipment')).toEqual([]); });
    it('class features: no @Embed left (EN Foundry text and Italian class-feature descriptions)', () => {
        const en = [...loadClassFeatures().values()].flatMap(f =>
            offendersIn(`${f.name} [en class feature]`, cleanDescriptionForDisplay(f.description, 'en')));
        const it = Object.entries(CLASS_FEATURE_DESCRIPTIONS_IT).flatMap(([name, text]) =>
            offendersIn(`${name} [it class feature]`, cleanDescriptionForDisplay(text, 'it')));
        expect(en).toEqual([]);
        expect(it.filter(o => /@Embed/.test(o))).toEqual([]);
    });
    it('the Italian translation files are actually loaded', () => {
        expect(Object.keys(contentTranslationFiles.feat.descriptions).length).toBeGreaterThan(1000);
        expect(Object.keys(contentTranslationFiles.spell.descriptions).length).toBeGreaterThan(500);
    });
});

describe('cleaned descriptions do not stutter (repeated save words, skill checks as saves, repeated damage words)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('no repeated saving-throw words and no "<skill> save" (EN)', () => {
        const offenders = Object.entries(englishEntities()).flatMap(([group, entities]) =>
            scanEnglish(entities, REPEATED_SAVE_WORDS).map(o => `${group}: ${o}`));
        expect(offenders).toEqual([]);
    });
    it('no repeated saving-throw words and no "Tiro Salvezza <skill>" (IT)', () => {
        expect(ITALIAN_CATEGORIES.flatMap(category => scanItalian(category, REPEATED_SAVE_WORDS))).toEqual([]);
    });
    it('no damage / healing / duration word repeated by an annotation (EN)', () => {
        const offenders = Object.entries(englishEntities()).flatMap(([group, entities]) =>
            scanEnglish(entities, REPEATED_ROLL_WORDS).map(o => `${group}: ${o}`));
        expect(offenders).toEqual([]);
    });
    it('no damage / healing / duration word repeated by an annotation (IT)', () => {
        expect(ITALIAN_CATEGORIES.flatMap(category => scanItalian(category, REPEATED_ROLL_WORDS))).toEqual([]);
    });
});

/** "tiro salvezza base Tiro Salvezza Tempra base" / "tiro salvezza base tiro salvezza di Tempra": the save named twice around "base". */
const SAVE_NAMED_TWICE = /(?:tiro salvezza|salvezza)\s+(?:base\s+)?(?:di\s+|su\s+)?(?:tempra|riflessi|volont[àa])\s+base\s+(?:tiro salvezza|salvezza)|\bbase\s+(?:tiro salvezza|salvezza)\s+(?:di\s+|su\s+)?(?:tempra|riflessi|volont[àa])|(?:tiro salvezza|salvezza)\s+base\s+(?:tiro salvezza|salvezza)/i;
/** Raw Foundry formula variables left in visible text (`CD @self.level`, `@item.badge.value`, `resolve(`). */
const RAW_ACTOR_VARIABLE = /@(?:self|actor|item)\b|\bresolve\s*\(/;
/** Two spaces in a row: a vanished annotation or a block tag left a gap (a space before punctuation can be in the translated source itself). */
const SPACE_GAP = /[A-Za-zÀ-ÿ0-9),.]  +\S/;

describe('cleaned descriptions: saves named once, no raw actor variables, no gaps (M1, M2, M5)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    function italianPlain(category: ContentCategory) {
        return Object.entries(contentTranslationFiles[category].descriptions).map(([id, html]) => ({ id, text: stripHtml(html, true) }));
    }
    function offenders(pattern: RegExp, entries: Array<{ id: string; text: string }>, label: string): string[] {
        return entries.flatMap(({ id, text }) => {
            const match = pattern.exec(text);
            return match ? [`${label} ${id}: …${text.slice(Math.max(0, match.index - 40), match.index + 60)}…`] : [];
        });
    }

    it('IT rich + plain: the saving throw is never named twice around "base"', () => {
        const found = ITALIAN_CATEGORIES.flatMap(category => [
            ...scanItalian(category, SAVE_NAMED_TWICE),
            ...offenders(SAVE_NAMED_TWICE, italianPlain(category), `${category} [it plain]`),
        ]);
        expect(found).toEqual([]);
    });

    it('EN + IT: no raw @self / @actor / @item variable or resolve( in any visible description', () => {
        const english = Object.entries(englishEntities()).flatMap(([group, entities]) =>
            scanEnglish(entities, RAW_ACTOR_VARIABLE).map(o => `${group}: ${o}`));
        const italian = ITALIAN_CATEGORIES.flatMap(category => [
            ...scanItalian(category, RAW_ACTOR_VARIABLE),
            ...offenders(RAW_ACTOR_VARIABLE, italianPlain(category), `${category} [it plain]`),
        ]);
        expect([...english, ...italian]).toEqual([]);
    });

    it('IT plain (stripHtml): no run of spaces left by an annotation or a block tag', () => {
        const found = ITALIAN_CATEGORIES.flatMap(category => offenders(SPACE_GAP, italianPlain(category), `${category} [it plain]`));
        expect(found).toEqual([]);
    });
});
