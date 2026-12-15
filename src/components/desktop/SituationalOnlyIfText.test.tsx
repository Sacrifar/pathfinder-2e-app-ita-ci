import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';
import type { OptionalRollModifier } from '../../utils/situationalEffects';

// No vi.mock of useLanguage/react: with isolate:false a module already in the worker cache would ignore the mock.
// The real LanguageProvider reads the language from localStorage, which is stubbed per render.
//
// With isolate:false the worker's module cache is shared between test files. A file that ran earlier in the same
// worker and vi.mock'ed '../../hooks/useLanguage' (MobileCharacterSheet, CustomItemModal, ...) leaves OptionalModifierTicks /
// useRollAtomFormatter / SituationalEffectsPanel cached *bound to that mock*, while the real LanguageProvider imported here is
// a different module instance: the components then read the other file's language ("only if: Visual" in an Italian render).
// So this file builds its own module graph: reset the cache once and import everything that touches the language dynamically.
type Mod = {
    en: Record<string, string>; italian: Record<string, string>;
    createEmptyCharacter: () => Character; classes: Array<{ id: string; name: string }>;
    recalculateCharacter: (c: Character) => Character;
    listOptionalRollModifiers: (c: Character) => OptionalRollModifier[];
    OptionalModifierTicks: React.FC<{ mods: OptionalRollModifier[] }>;
    SituationalEffectsPanel: React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    swarmeaterClaspId: string;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
beforeAll(async () => {
    vi.resetModules();
    // Sequential on purpose: concurrent dynamic imports of the same (circular) graph can deadlock the module runner.
    const types = await import('../../types');
    const enMod = await import('../../i18n/en');
    const itMod = await import('../../i18n/it');
    const data = await import('../../data');
    const i18n = await import('../../data/i18n');
    const recalc = await import('../../utils/characterRecalculator');
    const situational = await import('../../utils/situationalEffects');
    const ticks = await import('../common/OptionalModifierTicks');
    const panel = await import('./SituationalEffectsPanel');
    const lang = await import('../../hooks/useLanguage');
    const loader = await import('../../data/pf2e-loader');
    await i18n.loadContentTranslations();
    m = {
        en: enMod.en, italian: itMod.it, createEmptyCharacter: types.createEmptyCharacter as () => Character, classes: data.classes,
        recalculateCharacter: recalc.recalculateCharacter, listOptionalRollModifiers: situational.listOptionalRollModifiers,
        OptionalModifierTicks: ticks.OptionalModifierTicks, SituationalEffectsPanel: panel.SituationalEffectsPanel, LanguageProvider: lang.LanguageProvider,
        swarmeaterClaspId: loader.getGear().find(g => g.name === "Swarmeater's Clasp")!.id,
    } as Mod;
}, 90_000); // re-evaluates the whole game dataset (pf2e-loader) after the cache reset
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

// E9b / QA v4 point 4: the condition of an optional roll modifier reads "only if X", and the bonus types
// "proficiency" and "ability" are translated, instead of a bare condition in parentheses / the English word.
const conditional = { id: 'm1', name: 'Test', bonus: 1, bonusType: 'status', selectors: ['all-saves'], conditions: ['visual'], source: 'Test Feat' } as OptionalRollModifier;

describe('"only if" on optional roll modifiers', () => {
    it('the dictionaries carry the text in both languages', () => {
        expect(m.en['situational.onlyIf']).toBe('only if');
        expect(m.italian['situational.onlyIf']).toBe('solo se');
    });
    it('the roll ticks show "solo se:" before the condition in Italian and "only if:" in English', () => {
        context.language = 'it';
        const it = render(<m.OptionalModifierTicks mods={[conditional]} />);
        expect(it).toContain('(solo se: ');
        context.language = 'en';
        expect(render(<m.OptionalModifierTicks mods={[conditional]} />)).toContain('(only if: ');
    });
    it('lotto R6: le condizioni di un `or` escono «A o B», quelle di un `and` «A e B» (le spunte; il pannello usa lo stesso formatter)', () => {
        const atoms = ['target:trait:construct', 'target:trait:earth'];
        const or = { ...conditional, conditions: atoms, conditionsJoin: 'or' as const };
        context.language = 'it';
        const it = render(<m.OptionalModifierTicks mods={[or]} />);
        expect(it).toMatch(/solo se: [^)]* o [^)]*\)/);
        expect(it).not.toMatch(/solo se: [^)]*, [^)]*\)/);
        context.language = 'en';
        expect(render(<m.OptionalModifierTicks mods={[or]} />)).toMatch(/only if: [^)]* or [^)]*\)/);
        const and = { ...conditional, conditions: ['action:lie', 'target:trait:humanoid'], conditionsJoin: 'and' as const };
        context.language = 'it';
        expect(render(<m.OptionalModifierTicks mods={[and]} />)).toMatch(/solo se: [^)]* e [^)]*\)/);
        // senza connettivo (un misto di and e or) resta l'elenco di prima
        const plain = { ...conditional, conditions: atoms };
        expect(render(<m.OptionalModifierTicks mods={[plain]} />)).toMatch(/solo se: [^)]*, [^)]*\)/);
    });
    it('the situational panel shows it for a real conditional modifier (Palatine Detective: +1 status against mental effects)', () => {
        const ch = m.recalculateCharacter({ ...m.createEmptyCharacter(), level: 4, classId: m.classes.find(c => c.name === 'Investigator')!.id, classSpecializationId: 'method_esoterica' } as Character);
        const mods = m.listOptionalRollModifiers(ch).filter(x => x.conditions.length > 0);
        expect(mods.length).toBeGreaterThan(0);
        context.language = 'it';
        const markup = render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />);
        expect(markup).toContain('solo se:');
        context.language = 'en';
        expect(render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />)).toContain('only if:');
    });
});

describe('unresolved effects in the situational panel', () => {
    const withClasp = () => m.recalculateCharacter({
        ...m.createEmptyCharacter(), level: 5, classId: m.classes.find(c => c.name === 'Fighter')!.id,
        equipment: [{ id: m.swarmeaterClaspId, name: "Swarmeater's Clasp", bulk: 0, worn: true, invested: true }],
    } as Character);
    it("lists Swarmeater's Clasp (resistance vs. swarms) with an unticked checkbox, in both languages", () => {
        const ch = withClasp();
        expect(m.en['situational.unresolved']).toBeTruthy();
        expect(m.italian['situational.unresolved']).toBeTruthy();
        const en = render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />);
        expect(en).toContain(m.en['situational.unresolved']);
        expect(en).toContain("Swarmeater&#x27;s Clasp");
        expect(en).toMatch(/type="checkbox"/);
        expect(en).not.toMatch(/checked=""/);
        context.language = 'it';
        expect(render(<m.SituationalEffectsPanel character={ch} onCharacterUpdate={() => undefined} />)).toContain(m.italian['situational.unresolved']);
    });
});

describe('bonus types "proficiency" and "ability"', () => {
    it('are translated in both languages (the +4 proficiency modifier of the Palatine Detective)', () => {
        expect(m.en['buff.type.proficiency']).toBe('Proficiency');
        expect(m.italian['buff.type.proficiency']).toBe('Competenza');
        expect(m.en['buff.type.ability']).toBe('Ability');
        expect(m.italian['buff.type.ability']).toBe('Caratteristica');
    });
});
