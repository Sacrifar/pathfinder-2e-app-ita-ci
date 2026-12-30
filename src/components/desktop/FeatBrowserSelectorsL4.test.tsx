import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { FeatBrowser } from './FeatBrowser';
import { pickerTitleLevel } from './featBrowserLogic';

// SF2-UX L4 (S14, S15): titolo con il livello dello slot, descrizione breve dei tab, motivo del prerequisito in chiaro nella riga.
// Provider vero con la lingua letta da un localStorage finto (isolate:false: un vi.mock di useLanguage non raggiunge i moduli in cache).
const lang = { value: 'en' as 'en' | 'it' };
beforeAll(async () => { await loadContentTranslations(); }, 120_000);
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => lang.value, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); lang.value = 'en'; });
const renderToStaticMarkup = (element: React.ReactElement) => renderStatic(<LanguageProvider>{element}</LanguageProvider>);

const fighter = (level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level } as Character);
const featNamed = (name: string) => getFeats().find(f => f.name === name)!;
const dict = () => (lang.value === 'en' ? en : italian);
const h2Of = (markup: string) => /<h2>([^<]*)<\/h2>/.exec(markup)?.[1];
const renderSlot = (category: 'class' | 'ancestry' | 'skill' | 'general', level: number, extra: Partial<React.ComponentProps<typeof FeatBrowser>> = {}) => renderToStaticMarkup(
    <FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={fighter(level)} characterLevel={level} filterCategory={category} {...extra} />);

describe('S14: il titolo della finestra talenti dice il livello dello slot', () => {
    it('slot di classe del livello 4: «Level 4» in EN, «Livello 4» in IT', () => {
        expect(h2Of(renderSlot('class', 4))).toBe(`${en['builder.classFeat']} – Level 4`);
        lang.value = 'it';
        expect(h2Of(renderSlot('class', 4))).toBe(`${italian['builder.classFeat']} – Livello 4`);
    });
    it.each([['ancestry', 'builder.ancestryFeat'], ['skill', 'builder.skillFeat'], ['general', 'builder.generalFeat']] as const)('slot %s del livello 3', (category, key) => {
        expect(h2Of(renderSlot(category, 3))).toBe(`${en[key]} – Level 3`);
    });
    it('slot di archetipo: titolo da talento di archetipo + livello', () => {
        expect(h2Of(renderSlot('class', 6, { archetypeOnly: true }))).toBe(`${en['builder.archetypeFeat']} – Level 6`);
    });
    it('un titolo passato dal chiamante non viene toccato', () => {
        expect(h2Of(renderSlot('class', 4, { title: 'Scegli il talento' }))).toBe('Scegli il talento');
    });
    it('aperto da un talento già scelto al L4 da un PG L10: «Livello 4», non il livello del personaggio (rilievo reviewer)', () => {
        // stessa catena di titleLevelFor in CharacterSheetPage: pickerTitleLevel → titleLevel del FeatBrowser
        const chosen = [{ featId: 'power-attack', level: 4, slotType: 'class' }];
        const level = pickerTitleLevel({ selectionLevel: null, clickedLevel: 4, feats: chosen, ids: ['power-attack'], slotType: 'class' });
        expect(level).toBe(4);
        expect(h2Of(renderSlot('class', 10, { titleLevel: level }))).toBe(`${en['builder.classFeat']} – Level 4`);
        lang.value = 'it';
        expect(h2Of(renderSlot('class', 10, { titleLevel: level }))).toBe(`${italian['builder.classFeat']} – Livello 4`);
    });
    it('stesso talento al L3 e al L7, aperto dalla voce del L7: «Livello 7»; senza livello della voce e due voci: nessun suffisso', () => {
        const feats = [{ featId: 'assurance', level: 3, slotType: 'skill' }, { featId: 'assurance', level: 7, slotType: 'skill' }];
        const args = { selectionLevel: null, feats, ids: ['assurance'], slotType: 'skill' };
        const fromL7 = pickerTitleLevel({ ...args, clickedLevel: 7 });
        lang.value = 'it';
        expect(h2Of(renderSlot('skill', 10, { titleLevel: fromL7 }))).toBe(`${italian['builder.skillFeat']} – Livello 7`);
        expect(h2Of(renderSlot('skill', 10, { titleLevel: pickerTitleLevel({ ...args, clickedLevel: null }) }))).toBe(italian['builder.skillFeat']);
    });
    it('aperto da un talento di cui non si conosce lo slot (titleLevel null): nessun suffisso, non il livello del PG', () => {
        expect(h2Of(renderSlot('class', 10, { titleLevel: null }))).toBe(en['builder.classFeat']);
    });
    it('slot vuoto del L4 (titleLevel non passato): invariato, usa il livello dello slot', () => {
        expect(h2Of(renderSlot('class', 4))).toBe(`${en['builder.classFeat']} – Level 4`);
        expect(h2Of(renderSlot('class', 4, { titleLevel: 4 }))).toBe(`${en['builder.classFeat']} – Level 4`);
    });
    it('senza livello dello slot (sfoglia talenti) nessun suffisso', () => {
        const markup = renderToStaticMarkup(<FeatBrowser onClose={() => undefined} onSelect={() => undefined} />);
        expect(h2Of(markup)).toBe(en['browser.feats'] || 'Feat Browser');
    });
});

describe('S14: i tab hanno una descrizione breve (title)', () => {
    const tabsOf = (markup: string) => [...markup.matchAll(/<button[^>]*role="tab"[^>]*>/g)].map(m => m[0]);
    it('slot di classe: ogni tab ha un title non vuoto e distinto, in EN e IT', () => {
        for (const l of ['en', 'it'] as const) {
            lang.value = l;
            const tabs = tabsOf(renderSlot('class', 4));
            expect(tabs.length).toBeGreaterThanOrEqual(3);
            const titles = tabs.map(tb => /title="([^"]+)"/.exec(tb)?.[1]);
            expect(titles.every(Boolean), `tab senza title in ${l}: ${tabs.join('|')}`).toBe(true);
            expect(new Set(titles).size).toBe(titles.length);
            expect(titles.some(tt => tt === `feats.kind.hint.all` || /^feats\./.test(tt!))).toBe(false);
        }
    });
    it('chiavi presenti in EN e IT', () => {
        for (const k of ['base', 'skill', 'dedication', 'archetype', 'classArchetype', 'all']) {
            expect(en[`feats.kind.hint.${k}`], `en ${k}`).toBeTruthy();
            expect(italian[`feats.kind.hint.${k}`], `it ${k}`).toBeTruthy();
        }
    });
    it('il filtro livello predefinito resta «tutti i livelli»', () => {
        expect(renderSlot('class', 4)).toMatch(/<select class="level-filter"[^>]*><option value="" selected="">/);
    });
});

describe('S15: la riga di un talento con prerequisito mancante dice il motivo, senza hover', () => {
    const rowOf = (markup: string) => markup.split(/<div\b[^>]*\sclass="browser-item(?=[ "])/)[1] ?? '';
    const render = (name: string, level: number) => renderToStaticMarkup(
        <FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={fighter(level)} characterLevel={level}
            allowedFeatIds={[featNamed(name).id]} />);
    it('Furious Focus senza Vicious Swing: testo visibile «Missing: Vicious Swing» (EN) / «Manca: …» (IT)', () => {
        const row = rowOf(render('Furious Focus', 10));
        const visible = row.replace(/ title="[^"]*"/g, '');
        expect(visible).toContain('Missing: Vicious Swing');
        lang.value = 'it';
        const rowIt = rowOf(render('Furious Focus', 10)).replace(/ title="[^"]*"/g, '');
        expect(rowIt).toContain('Manca: ');
        expect(rowIt).toContain('Manca: Colpo Violento'); // nome del talento richiesto tradotto
        expect(rowIt).not.toContain('Vicious Swing');
        expect(rowIt).not.toContain('Missing');
    });
    it('un talento selezionabile non ha il testo', () => {
        const row = rowOf(render('Sudden Charge', 10));
        expect(row).not.toContain('Missing:');
        expect(row).not.toContain('Manca:');
    });
    it('chiave in EN e IT', () => {
        expect(dict()['feats.prereqMissingShort']).toContain('{list}');
        expect(italian['feats.prereqMissingShort']).toContain('{list}');
        expect(en['feats.prereqMissingShort']).toContain('{list}');
    });
});
