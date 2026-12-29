// @vitest-environment happy-dom
/**
 * QA ricontrollo #663-7 (F-14): la sezione «Incantesimo di devozione» della finestra Campione si vede anche senza divinità, con un avviso
 * che la divinità manca (Player Core: la divinità è obbligatoria, ma solo l'incantesimo del canale ne dipende).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes } from '../../data';
import { getDeities } from '../../data/deities';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ChampionModal } from './ChampionModal';

const state = vi.hoisted(() => ({ language: 'it' as 'en' | 'it' }));
vi.mock('../../hooks/useLanguage', async importOriginal => ({
    ...(await importOriginal<Record<string, unknown>>()),
    useLanguage: () => ({
        language: state.language,
        t: (k: string) => ((state.language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k,
    }),
    useLocalizedName: () => (e: { name: string; nameIt?: string }) => (state.language === 'it' ? e.nameIt || e.name : e.name),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    state.language = 'it';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

const champion = (extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Champion')!.id, level: 5, ...extra,
} as unknown as Character);

const section = async (c: Character, language: 'en' | 'it'): Promise<string | null> => {
    state.language = language;
    await act(async () => { root.render(<ChampionModal key={`${language}-${c.deityId ?? 'no'}`} isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />); });
    return document.body.querySelector('.devotion-section')?.textContent ?? null;
};

describe('Campione: sezione dell\'incantesimo di devozione', () => {
    it('senza divinità la sezione c\'è, con l\'avviso e con la scelta «non scelto»', async () => {
        const it = await section(champion(), 'it');
        expect(it).toContain('Incantesimo di devozione');
        expect(it).toContain((itDict as Record<string, string>)['champion.noDeityWarning']);
        expect(it).toContain('Non scelto');
        const en = await section(champion(), 'en');
        expect(en).toContain((enDict as Record<string, string>)['champion.noDeityWarning']);
    });

    it('senza divinità e con Scudi dello Spirito scelto: la sezione lo mostra', async () => {
        expect(await section(champion({ championDevotionChoice: 'shields' }), 'it')).toContain('Scudi dello Spirito');
    });

    it('con una divinità: la sezione c\'è e l\'avviso no', async () => {
        const text = await section(champion({ deityId: getDeities().find(d => d.font === 'heal')!.id }), 'it');
        expect(text).toContain('Incantesimo di devozione');
        expect(text).not.toContain((itDict as Record<string, string>)['champion.noDeityWarning']);
    });
});
