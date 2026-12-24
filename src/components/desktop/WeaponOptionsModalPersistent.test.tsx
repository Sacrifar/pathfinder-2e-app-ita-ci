import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { WeaponOptionsModal } from './WeaponOptionsModal';

// Real provider (Italian), language read from a stubbed localStorage (same setup as WeaponOptionsModalName.test.tsx)
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const noop = () => {};

describe('Opzioni arma: le rune col solo danno persistente lo dicono accanto al livello e al prezzo', () => {
    it('Ferimento: 1d6 sanguinamento, danno persistente', () => {
        const weapon = getWeapons().find(w => w.name === 'Longsword')!;
        const html = renderToStaticMarkup(<LanguageProvider><WeaponOptionsModal character={createEmptyCharacter() as Character} weapon={weapon}
            equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1, runes: { potencyRune: 1, propertyRunes: ['wounding'] } }} onClose={noop} onSave={noop} /></LanguageProvider>);
        const meta = html.split('class="rune-meta"').slice(1).map(part => part.slice(1, part.indexOf('</span>')).replace(/<!-- -->/g, ''));
        expect(meta.filter(line => line.includes('(danno persistente)')).join(' | ')).toContain('1d6 Sanguinamento (danno persistente)');
    });
});
