import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getShields } from '../../data/pf2e-loader';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks',() => ({ OptionalModifierTicks: () => null, default: () => null }));

const render = (character: Character) => renderToStaticMarkup(
    <LanguageProvider><DiceRollerProvider>
        <WeaponsPanel character={character} onCharacterUpdate={() => undefined} />
    </DiceRollerProvider></LanguageProvider>,
);

describe('WeaponsPanel Shield Bash', () => {
    beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('mostra Shield Bash solo con uno scudo equipaggiato, senza pulsanti rimuovi/riponi', () => {
        const base = createEmptyCharacter();
        expect(render(base)).not.toMatch(/Shield Bash|Attacco con lo Scudo/);
        const html = render({ ...base, equippedShield: getShields()[0].id });
        expect(html).toMatch(/Shield Bash|Attacco con lo Scudo/);
        expect(html).not.toContain('remove-weapon-btn');
        expect(html).not.toContain('stow-weapon-btn');
    });
});
