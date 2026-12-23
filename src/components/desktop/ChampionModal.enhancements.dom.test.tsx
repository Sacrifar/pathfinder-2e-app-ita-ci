// @vitest-environment happy-dom
/**
 * Pannello del Campione, linguetta delle benedizioni: di ogni potenziamento preso si leggono nome, livello e descrizione.
 * I nomi delle rune nei testi italiani sono quelli della tendina dell'Armamento Benedetto (`weaponRunes.ts`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes } from '../../data';
import { PROPERTY_RUNES } from '../../data/weaponRunes';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { BLESSING_ENHANCEMENTS, CHAMPION_BLESSINGS, getBlessedArmamentRuneOptions } from '../../utils/championBlessingSystem';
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

const champion = (featIds: string[], level = 20): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Champion')!.id, level,
    championData: { blessingSelections: ['blessed-armament', 'blessed-shield'] },
    feats: featIds.map(featId => ({ featId, level: BLESSING_ENHANCEMENTS.find(e => e.featId === featId)!.level, source: 'class', slotType: 'class' })),
} as unknown as Character);

async function blessingsText(c: Character, language: 'en' | 'it'): Promise<string> {
    state.language = language;
    await act(async () => { root.render(<ChampionModal key={`${language}-${c.level}`} isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />); });
    await act(async () => { Array.from(document.body.querySelectorAll<HTMLButtonElement>('.champion-tab')).at(-1)!.click(); });
    return Array.from(document.body.querySelectorAll('.blessing-enhancements')).map(n => n.textContent ?? '').join(' ');
}

const ALL = BLESSING_ENHANCEMENTS.map(e => e.featId);

describe('Campione: descrizioni dei potenziamenti delle benedizioni', () => {
    it.each(['it', 'en'] as const)('%s: ogni potenziamento preso mostra la sua descrizione', async language => {
        const text = await blessingsText(champion(ALL), language);
        for (const e of BLESSING_ENHANCEMENTS) expect(text).toContain(language === 'it' ? e.descriptionIt : e.description);
    });

    it('sotto il livello del talento la descrizione non c\'è, e torna col livello', async () => {
        const reflexes = BLESSING_ENHANCEMENTS.find(e => e.featId === 'divine-reflexes')!;
        expect(await blessingsText(champion(['divine-reflexes'], 13), 'it')).not.toContain(reflexes.descriptionIt);
        expect(await blessingsText(champion(['divine-reflexes'], 14), 'it')).toContain(reflexes.descriptionIt);
    });

    it('lo Scudo della Resa dei Conti dice anche lo Speciale della reazione aggiuntiva', () => {
        const reckoning = BLESSING_ENHANCEMENTS.find(e => e.featId === 'shield-of-reckoning')!;
        expect(reckoning.descriptionIt).toContain('reazione aggiuntiva');
        expect(reckoning.description).toContain('additional reaction');
    });

    it('i testi italiani dell\'Armamento Benedetto chiamano le rune come la tendina', () => {
        const blessing = CHAMPION_BLESSINGS['blessed-armament'];
        const armament = BLESSING_ENHANCEMENTS.filter(e => e.blessingType === 'blessed-armament');
        const texts = [blessing.descriptionIt, ...blessing.benefitsIt, ...armament.map(e => e.descriptionIt)].join(' ');
        for (const rune of getBlessedArmamentRuneOptions(champion(['radiant-armament', 'armament-paragon']))) {
            // «Brillante (Superiore)» basta nominarla, la santificazione (Sacro/Empio) dipende dal campione
            if (rune !== 'holy' && rune !== 'unholy') expect(texts).toContain(PROPERTY_RUNES[rune].nameIt);
        }
    });
});
