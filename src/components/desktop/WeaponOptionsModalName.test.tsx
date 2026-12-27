import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { withBaseRunes } from '../../utils/baseRunes';
import { LanguageProvider } from '../../hooks/useLanguage';
import { WeaponOptionsModal } from './WeaponOptionsModal';

// Real provider (Italian), language read from a stubbed localStorage (same setup as WeaponOptionsModalModes.test.tsx)
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const noop = () => {};
const render = (name: string) => {
    const weapon = getWeapons().find(w => w.name === name)!;
    const entry = withBaseRunes({ id: weapon.id, name: weapon.name, bulk: 1 });
    return { weapon, entry, html: renderToStaticMarkup(<LanguageProvider><WeaponOptionsModal character={createEmptyCharacter() as Character} weapon={weapon}
        equippedWeapon={entry} onClose={noop} onSave={noop} /></LanguageProvider>) };
};

describe('Opzioni arma: il titolo di un’arma specifica non ripete le rune di serie', () => {
    it.each(['Spellcutter', 'Aerekostes'])('%s', name => {
        const { weapon, entry, html } = render(name);
        expect(entry.runes).toBeDefined();
        const title = weapon.nameIt ?? weapon.name;
        expect(html).toContain(title);
        // nessuna runa accanto al nome (le tendine delle rune hanno il nome della runa da solo, mai vicino al nome dell'arma)
        expect(html).not.toMatch(new RegExp(`(\\+\\d|Poderosa|Poderosa \\([^)]*\\)|Mutaforma) ${title}`));
        expect(html).not.toMatch(new RegExp(`${title} (\\+\\d|Poderos[oaie]|Mutamento)`));
    });
});
