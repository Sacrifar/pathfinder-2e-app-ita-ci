// @vitest-environment happy-dom
/**
 * Lotto F2: le rune che una ItemAlteration da' al Colpo (Dwarven Thrower di un nano: striking maggiore) NON finiscono nell'inventario quando si apre il modale delle opzioni
 * dell'arma e si salva: il modale riceve la voce dell'inventario, non quella del Colpo con le rune finali.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter, type Character } from '../../types';
import { getAncestries, getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getEquippedStrikeItems } from '../../utils/strikeData';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined, removeItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ''; });

describe('WeaponsPanel: aprire le opzioni di un\'arma con rune virtuali e salvare', () => {
    it('Dwarven Thrower di un nano: il Colpo ha greaterStriking, la voce salvata nell\'inventario no', async () => {
        const hammer = getWeapons().find(w => w.name === 'Dwarven Thrower')!;
        const character = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, ancestryId: getAncestries().find(a => a.name === 'Dwarf')!.id,
            equipment: [{ id: hammer.id, name: hammer.name, quantity: 1, worn: true, invested: true, wielded: { hands: 1 }, instanceId: 'thrower-1' }],
        } as unknown as Character);
        // il Colpo ha le rune virtuali (la prova sta a monte: senza, il test non dimostrerebbe nulla)
        const strike = (getEquippedStrikeItems(character, getWeapons()) as unknown as Array<{ id: string; runes?: { strikingRune?: string } }>).find(i => i.id === hammer.id)!;
        expect(strike.runes?.strikingRune).toBe('greaterStriking');
        const inventoryRunes = character.equipment!.find(e => e.id === hammer.id)!.runes as { strikingRune?: string } | undefined;
        expect(inventoryRunes?.strikingRune).not.toBe('greaterStriking');

        const saved: Character[] = [];
        const container = document.createElement('div');
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider><WeaponsPanel character={character} onCharacterUpdate={c => saved.push(c)} /></DiceRollerProvider></LanguageProvider>);
        });
        const options = container.querySelector('.weapon-options-btn') as HTMLButtonElement | null;
        expect(options, 'pulsante delle opzioni').not.toBeNull();
        await act(async () => { options!.click(); });
        const gives = [...document.querySelectorAll('.give-btn')] as HTMLButtonElement[];
        const give = gives[gives.length - 1] ?? null;
        expect(give, 'pulsante Salva del modale').not.toBeNull();
        const errors: unknown[] = [];
        const spy = vi.spyOn(console, 'error').mockImplementation((...a) => { errors.push(a); });
        window.addEventListener('error', e => { errors.push(e.error ?? e.message); e.preventDefault(); });
        await act(async () => { give!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
        spy.mockRestore();
        expect(errors.map(String).join('|').slice(0, 400)).toBe('');
        expect(saved.length, `modal still open=${!!document.querySelector('.give-btn')}; inContainer=${container.contains(give)}; connected=${give!.isConnected}`).toBeGreaterThan(0);
        const stored = saved[saved.length - 1].equipment!.find(e => e.id === hammer.id)!;
        // niente rune virtuali scritte nell'inventario: lo striking salvato e' quello che la voce aveva (le rune incorporate dell'arma), non il greaterStriking del Colpo
        expect((stored.runes as { strikingRune?: string } | undefined)?.strikingRune).toBe(inventoryRunes?.strikingRune);
        expect((stored.runes as { strikingRune?: string } | undefined)?.strikingRune).not.toBe('greaterStriking');
        await act(async () => { root.unmount(); });
    });
});
