import type React from 'react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getShields, getWeapons } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { WeaponOptionsModal } from './WeaponOptionsModal';
import { ShieldOptionsModal } from './ShieldOptionsModal';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
// The player really changes the material select (fake DOM + real React tree) instead of a vi.mock of 'react' that simulated it:
// that mock needed vi.resetModules(), which loads another copy of the whole dataset into the worker (M2, memory).
let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    // The modals close on browser Back (useBackToClose): the fake window needs a minimal history
    vi.stubGlobal('window', {
        event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {},
        history: { state: null, pushState: () => undefined, back: () => undefined },
    });
});
afterEach(async () => {
    root?.unmount();
    root = null;
    // useBackToClose releases its history entry in a setTimeout(0) after unmount: let it run while the fake window still exists
    await new Promise(resolve => setTimeout(resolve, 5));
    vi.unstubAllGlobals();
});

const noop = () => {};
const character = () => createEmptyCharacter() as Character;
const mount = (element: React.ReactElement) => {
    const r = mountFake();
    root = r;
    r.render(<LanguageProvider>{element}</LanguageProvider>);
    return r;
};
const optionValues = (r: FakeRoot, select: FakeNode) => {
    const out: string[] = [];
    const walk = (n: FakeNode) => { if (n.nodeName.toLowerCase() === 'option') out.push(String(r.props(n).value)); n.childNodes.forEach(walk); };
    walk(select);
    return out;
};
/** The material select: the one that offers dawnsilver (always available) */
const materialSelect = (r: FakeRoot) => r.find('select').find(s => optionValues(r, s).includes('dawnsilver'))!;
const pick = (r: FakeRoot, select: FakeNode, value: string) => act(() => { (r.props(select).onChange as (e: unknown) => void)({ target: { value } }); });

describe('Weapon/shield options keep the SAVED material in the list when the select changes', () => {
    it('weapon: saved mithral stays offered while dawnsilver is the current pick', () => {
        const weapon = getWeapons().find(w => w.name === 'Longsword')!;
        const r = mount(<WeaponOptionsModal character={character()} weapon={weapon}
            equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1, customization: { material: 'mithral' } } as never}
            onClose={noop} onSave={noop} />);
        expect(r.props(materialSelect(r)).value).toBe('mithral');
        pick(r, materialSelect(r), 'dawnsilver');
        expect(r.props(materialSelect(r)).value).toBe('dawnsilver'); // the new current pick
        expect(optionValues(r, materialSelect(r))).toContain('mithral');
    });

    it('shield: saved mithral stays offered while dawnsilver is the current pick', () => {
        const shield = getShields()[0];
        const r = mount(<ShieldOptionsModal character={character()} shield={shield}
            equippedShield={{ id: shield.id, name: shield.name, bulk: 1, customization: { material: 'mithral' } } as never}
            onClose={noop} onSave={noop} />);
        expect(r.props(materialSelect(r)).value).toBe('mithral');
        pick(r, materialSelect(r), 'dawnsilver');
        expect(r.props(materialSelect(r)).value).toBe('dawnsilver');
        expect(optionValues(r, materialSelect(r))).toContain('mithral');
    });

    it('without a saved mithral the legacy material is not offered', () => {
        const weapon = getWeapons().find(w => w.name === 'Longsword')!;
        const r = mount(<WeaponOptionsModal character={character()} weapon={weapon}
            equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1 }} onClose={noop} onSave={noop} />);
        pick(r, materialSelect(r), 'dawnsilver');
        expect(r.props(materialSelect(r)).value).toBe('dawnsilver');
        expect(optionValues(r, materialSelect(r))).not.toContain('mithral');
    });
});
