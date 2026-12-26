import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { ancestries, classes } from '../../data';
import { getWeapons } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

const render = (character: Character, lang: 'it' | 'en') => {
    vi.stubGlobal('localStorage', { getItem: () => lang, setItem: () => undefined, removeItem: () => undefined });
    return renderToStaticMarkup(
        <LanguageProvider><DiceRollerProvider>
            <WeaponsPanel character={character} onCharacterUpdate={() => undefined} />
        </DiceRollerProvider></LanguageProvider>,
    );
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('WeaponsPanel: il tipo di danno della riga dei Colpi è un\'icona', () => {
    it('damage-value: icona con title e aria-label = parola (IT «tagliente», EN «slashing»), title del contenitore col testo completo', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(cl => cl.name === 'Fighter')!.id, level: 3, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            equipment: [{ id: longsword.id, name: longsword.name, bulk: 1, wielded: { hands: 1 as const } }],
        } as Character);
        for (const [lang, word] of [['it', 'tagliente'], ['en', 'slashing']] as const) {
            const html = render(c, lang);
            // il contenitore damage-value: title = testo completo con la parola («1d8+N tagliente»), e DENTRO di lui l'icona con title/aria-label = parola
            // (il primo Colpo è il Pugno, contundente: si cerca quello della Spada Lunga)
            const m = [...html.matchAll(/<span class="damage-value" title="([^"]*)">(.*?)<\/span><\/div>/gs)].find(x => x[1].endsWith(word));
            expect(m, lang).toBeTruthy();
            expect(m![1], lang).toMatch(new RegExp(`^1d8(\\+\\d+)? ${word}$`));
            expect(m![2], lang).toMatch(new RegExp(`^1d8(\\+\\d+)? <span class="damage-type-icon" title="${word}"><svg[^>]*aria-label="${word}"[^>]*data-icon="damage-slashing"`));
            expect(m![2], lang).not.toContain(`>${word}<`);
        }
    });
});
