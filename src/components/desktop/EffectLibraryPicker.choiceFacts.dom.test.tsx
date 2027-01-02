// @vitest-environment happy-dom
/**
 * Selettore degli effetti montato (DOM reale): la scelta della Parata (`parry-bonus-upgrade`, no/yes) compare solo a chi ha il fatto `weapon-parry`
 * (Defensive Armaments, Pistolero 2): select con titolo e opzioni tradotte, «Attiva» abilitato col valore di partenza, «yes» arriva all'effetto attivato.
 * Il Guerriero senza il talento non vede nessuna scelta e l'effetto si attiva senza.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ActiveEffect, Character } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    createEmptyCharacter: () => Character;
    recalculateCharacter: (c: Character) => Character;
    classId: (name: string) => string;
    featEntry: (name: string) => { featId: string; level: number; source: string; slotType: string };
    EffectLibraryPicker: React.FC<{ character: Character; onActivate: (e: ActiveEffect) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    parryId: string;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const recalc = await import('../../utils/characterRecalculator');
    const picker = await import('./EffectLibraryPicker');
    const lang = await import('../../hooks/useLanguage');
    const i18n = await import('../../data/i18n');
    const loader = await import('../../data/pf2e-loader');
    const meta = await import('../../data/classMetadata');
    const library = await import('../../data/effectLibrary');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        recalculateCharacter: recalc.recalculateCharacter,
        classId: (name: string) => meta.getClassIdByName(name)!,
        featEntry: (name: string) => { const f = loader.getFeats().find(x => x.name === name)!; return { featId: f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' }; },
        EffectLibraryPicker: picker.EffectLibraryPicker,
        LanguageProvider: lang.LanguageProvider,
        parryId: library.getEffectByName('Parry')!.id,
    };
}, 90_000);

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

const character = (cls: string, featNames: string[]): Character => m.recalculateCharacter({
    ...m.createEmptyCharacter(), classId: m.classId(cls), level: 8, feats: featNames.map(m.featEntry),
} as Character);

async function openEffect(c: Character, language: 'en' | 'it', title: string, onActivate: (e: ActiveEffect) => void): Promise<void> {
    try { localStorage.setItem('pf2e-language', language); } catch { /* ignorato */ }
    await act(async () => { root.render(<m.LanguageProvider><m.EffectLibraryPicker character={c} onActivate={onActivate} /></m.LanguageProvider>); });
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(search, title);
        search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const row = [...container.querySelectorAll<HTMLElement>('.effect-library-row')].find(r => r.querySelector('.preset-name')?.textContent === title);
    expect(row, title).toBeDefined();
    await act(async () => { row!.click(); });
}

const openParry = (c: Character, language: 'en' | 'it', onActivate: (e: ActiveEffect) => void = () => undefined) =>
    openEffect(c, language, language === 'it' ? 'Parata' : 'Parry', onActivate);

const choiceSelects = () => [...container.querySelectorAll<HTMLSelectElement>('.effect-library-detail select, .effect-library-form select, select')].filter(s => [...s.options].some(o => /^(Yes|Sì)$/.test(o.textContent ?? '')));
const activate = () => container.querySelector<HTMLButtonElement>('button.add-btn')!;

it.each(['it', 'en'] as const)('B1843, una sola Sapienza anche dopo il salvataggio (%s)', async language => {
    const c: Character = { ...character('Fighter', []), skills: [
        { name: 'Sailing Lore', ability: 'int', proficiency: 'trained' },
        { name: 'Fishing Lore', ability: 'int', proficiency: 'trained' },
    ] };
    let active: ActiveEffect | undefined;
    await openEffect(c, language, language === 'it' ? "Seguire l'Esperto" : 'Follow The Expert', e => { active = e; });
    const skill = [...container.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === 'acrobatics'))!;
    const names = [...skill.options].map(o => o.textContent);
    expect(names).toHaveLength(18);
    expect(names).toContain(language === 'it' ? 'Sapienza (Navigazione)' : 'Sailing Lore');
    const fishing = names.indexOf(language === 'it' ? 'Sapienza (Pesca)' : 'Fishing Lore');
    expect(fishing).toBeGreaterThanOrEqual(0);
    await act(async () => {
        skill.value = skill.options[fishing].value;
        skill.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => { activate().click(); });
    expect(active?.choices?.followTheExpertSkill).toBe('skill-fishing lore');
    const { migrateCharacter } = await import('../../types/character');
    const { processEffectBonuses } = await import('../../utils/recalcEffects');
    const saved = migrateCharacter(JSON.parse(JSON.stringify({ ...c, activeEffects: [active] })));
    expect(saved.activeEffects?.[0].choices).toEqual(active?.choices);
    // Both modifiers in the source (proficiency and circumstance) must point to Fishing.
    expect(processEffectBonuses(saved).buffs?.filter(b => b.selector?.includes('lore')).map(b => b.selector))
        .toEqual(['skill-fishing lore', 'skill-fishing lore']);
});

describe('selettore degli effetti: la scelta della Parata dipende dai fatti del personaggio', () => {
    it('Pistolero con Defensive Armaments: compare il select (titolo e opzioni tradotte in en e it), «Attiva» è abilitato e parte da «No»', async () => {
        const c = character('Gunslinger', ['Defensive Armaments']);
        await openParry(c, 'en');
        const [select] = choiceSelects();
        expect(select, 'select della scelta').toBeDefined();
        expect([...select.options].map(o => o.textContent)).toEqual(['No', 'Yes']);
        expect(select.value).toBe('no');
        expect(container.textContent).toContain('The weapon already has the parry trait (+2 instead of +1)');
        expect(activate().disabled).toBe(false);
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await openParry(c, 'it');
        expect([...choiceSelects()[0].options].map(o => o.textContent)).toEqual(['No', 'Sì']);
        expect(container.textContent).toContain("L'arma ha già il tratto parata (+2 invece di +1)");
        expect(container.textContent).not.toContain('Choose');
    });

    it('scelgo «yes» e attivo: l\'effetto attivato porta la scelta, e la CA sale di +2 (non +1)', async () => {
        const c = character('Gunslinger', ['Defensive Armaments']);
        let activated: ActiveEffect | undefined;
        await openParry(c, 'en', e => { activated = e; });
        const select = choiceSelects()[0];
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!;
            setter.call(select, 'yes');
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        // l'anteprima dice +2
        expect(container.querySelector('.effect-library-preview')?.textContent).toMatch(/\+2/);
        await act(async () => { activate().click(); });
        expect(activated?.choices).toEqual({ 'parry-bonus-upgrade': 'yes' });
        const { getAC } = await import('../../utils/sheetStats');
        const { calculateConditionPenalties } = await import('../../utils/conditionModifiers');
        const none = calculateConditionPenalties([]);
        const without = getAC(c, none);
        const withYes = getAC(m.recalculateCharacter({ ...c, activeEffects: [activated!] } as Character), none);
        expect(withYes).toBe(without + 2);
    });

    it('Guerriero senza il talento: nessun select di scelta e «Attiva» abilitato subito; l\'effetto non porta scelte', async () => {
        let activated: ActiveEffect | undefined;
        await openParry(character('Fighter', []), 'en', e => { activated = e; });
        expect(choiceSelects()).toEqual([]);
        expect(activate().disabled).toBe(false);
        await act(async () => { activate().click(); });
        expect(activated?.choices ?? {}).toEqual({});
        expect(activated?.effectId).toBe(m.parryId);
    });
});
