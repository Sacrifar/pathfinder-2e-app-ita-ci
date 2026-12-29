import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { it as italian } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { WeaponOptionsModal } from './WeaponOptionsModal';

// Real provider (Italian), language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const noop = () => {};
const render = (name: string, ruleChoices?: Record<string, string>) => {
    const weapon = getWeapons().find(w => w.name === name)!;
    return renderToStaticMarkup(<LanguageProvider><WeaponOptionsModal character={createEmptyCharacter() as Character} weapon={weapon}
        equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1, ruleChoices }} onClose={noop} onSave={noop} /></LanguageProvider>);
};

describe('Weapon options: weapon modes (Chimera\'s Claw head)', () => {
    it('offers the head select with the saved pick selected', () => {
        const markup = render("Chimera's Claw", { chimerasClaw: 'dragon-head' });
        expect(markup).toContain(italian['gear.itemChoices']);
        expect(markup).toContain('value="dragon-head" selected=""');
        expect(markup).toContain('value="cat-head"');
        expect(markup).toContain('value="goat-head"');
        // Italian labels come from choiceLabel.ts, not the raw slug
        expect(markup).toContain('Testa di drago');
        expect(markup).toContain('Testa di capra');
    });
    it('shows no modes section on a weapon without modes', () => {
        expect(render('Longsword')).not.toContain(italian['gear.itemChoices']);
    });
});
