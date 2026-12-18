import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { ancestries, classes } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

const render = (character: Character) => renderToStaticMarkup(
    <LanguageProvider><DiceRollerProvider>
        <WeaponsPanel character={character} onCharacterUpdate={() => undefined} />
    </DiceRollerProvider></LanguageProvider>,
);

const dwarfWithPistol = (): Character => {
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 3, ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id,
        feats: [{ featId: getFeats().find(f => f.name === 'Clan Pistol')!.id, level: 1, source: 'ancestry', slotType: 'ancestry' }],
    } as Character);
    return recalculateCharacter({ ...base, equipment: base.equipment.map(e => (e.name === 'Clan Pistol' ? { ...e, wielded: { hands: 1 as const } } : e)) });
};

describe('WeaponsPanel: arma concessa impugnata e poi inattiva (K16 P3)', () => {
    beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined, removeItem: () => undefined }); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('attiva: carta normale, tiro d\'attacco attivo', () => {
        const html = render(dwarfWithPistol());
        expect(html).toContain('Clan Pistol');
        expect(html).not.toContain('granted-inactive');
        expect(html).toMatch(/attack-btn main-attack"[^>]*>/);
        expect(html).not.toMatch(/attack-btn main-attack"[^>]*disabled/);
    });

    it('inattiva (stirpe cambiata): carta grigia «Inactive», attacco spento, il − di rimozione c\'è, nessun bonus calcolato', () => {
        const dwarf = dwarfWithPistol();
        const human = recalculateCharacter({ ...dwarf, ancestryId: ancestries.find(a => a.name === 'Human')!.id });
        const html = render(human);
        expect(html).toContain('Clan Pistol');
        expect(html).toContain('weapon-card granted-inactive');
        expect(html).toContain('>Inactive<');
        expect(html).toMatch(/attack-btn main-attack"[^>]*disabled/);
        expect(html).toContain('remove-weapon-btn');
        expect(html).toContain('<span class="attack-bonus-value">—</span>');
    });
});
