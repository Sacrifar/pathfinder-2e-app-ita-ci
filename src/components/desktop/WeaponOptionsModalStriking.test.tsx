import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { WeaponOptionsModal } from './WeaponOptionsModal';

// Real provider (Italian), language read from a stubbed localStorage (same setup as WeaponOptionsModalModes.test.tsx)
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const noop = () => {};
const render = (name: string) => {
    const weapon = getWeapons().find(w => w.name === name)!;
    return renderToStaticMarkup(<LanguageProvider><WeaponOptionsModal character={createEmptyCharacter() as Character} weapon={weapon}
        equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1 }} onClose={noop} onSave={noop} /></LanguageProvider>);
};

describe('Weapon options: a striking rune on a weapon that gains no striking dice says so', () => {
    // the markup escapes the apostrophe of the Italian text: compare the part before it
    const NOTE = italian['weapons.strikingNoEffect'].split("'")[0];
    // FL-14: a bomb says why (no runes on consumables), whatever its dice; the generic note is for the weapons that just have more dice
    const BOMB_NOTE = 'Nessun effetto su una bomba';
    it('Ankylostar (3d6): the note under the striking rune, in Italian', () => {
        expect(NOTE).toBe('Nessun effetto su quest');
        expect(render('Ankylostar')).toContain(NOTE);
        expect(render('Ankylostar')).not.toContain(BOMB_NOTE);
    });
    it('bombs (Alchemist\'s Fire Lesser 1d8, Moderate 2d8): the bomb note, never the generic one', () => {
        expect(italian['weapons.strikingNoEffectBomb']).toContain(BOMB_NOTE);
        expect(en['weapons.strikingNoEffectBomb']).toBeTruthy();
        for (const name of ["Alchemist's Fire (Lesser)", "Alchemist's Fire (Moderate)"]) {
            expect(render(name)).toContain(BOMB_NOTE);
            expect(render(name)).not.toContain(NOTE);
            // the same note under the potency rune, the striking rune and the property runes (a bomb has none of them)
            expect(render(name).split(BOMB_NOTE).length - 1).toBe(3);
        }
        expect(render('Longsword')).not.toContain(BOMB_NOTE);
    });
    it('a weapon with one die (longsword) has no note', () => {
        expect(render('Longsword')).not.toContain(NOTE);
    });
    it('the note exists in English and Italian', () => {
        expect(en['weapons.strikingNoEffect']).toBeTruthy();
        expect(italian['weapons.strikingNoEffect']).toMatch(/Nessun effetto/);
    });
});
