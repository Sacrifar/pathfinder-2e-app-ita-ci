import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { classes } from '../../data';
import { getShields } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { DefensePanel } from './DefensePanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

const render = (character: Character) => renderToStaticMarkup(
    <LanguageProvider><DiceRollerProvider>
        <DefensePanel character={character} ac={10} onCharacterUpdate={() => undefined} />
    </DiceRollerProvider></LanguageProvider>,
);

const steel = () => getShields().find(s => s.name === 'Steel Shield')!;
const carrying = (extra: { grantedInactive?: boolean }): Character => {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character);
    return {
        ...base,
        equipment: [...base.equipment, { id: steel().id, instanceId: 'granted-shield', name: steel().name, bulk: steel().bulk, grantedBy: 'feat:x', ...extra }],
        equippedShield: steel().id,
        equippedShieldInstanceId: 'granted-shield',
        shieldState: { currentHp: 20, raised: true },
    };
};

describe('DefensePanel: scudo concesso imbracciato e poi inattivo (B503)', () => {
    beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined, removeItem: () => undefined }); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('voce attiva: slot scudo con PF, scudo alzato e pulsante per alzarlo', () => {
        const html = render(carrying({}));
        expect(html).toContain('Steel Shield');
        expect(html).toContain('shield-raised');
        expect(html).toContain('raise-shield-btn');
        expect(html).toContain('shield-hp-section');
    });

    it('voce inattiva (anche con lo stato non ancora ricalcolato): slot vuoto, niente scudo alzato, niente PF, niente Alza', () => {
        const html = render(carrying({ grantedInactive: true }));
        expect(html).not.toContain('Steel Shield');
        expect(html).not.toContain('shield-raised');
        expect(html).not.toContain('raise-shield-btn');
        expect(html).not.toContain('shield-hp-section');
    });
});
