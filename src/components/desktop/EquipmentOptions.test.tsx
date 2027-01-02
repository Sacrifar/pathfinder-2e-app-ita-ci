import React from 'react';
import { renderToStaticMarkup as renderStatic } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getArmor, getShields, getWeapons } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { WeaponOptionsModal } from './WeaponOptionsModal';
import { ArmorOptionsModal } from './ArmorOptionsModal';
import { ShieldOptionsModal } from './ShieldOptionsModal';

// Real provider (Italian), language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
const renderToStaticMarkup = (element: React.ReactElement) => renderStatic(<LanguageProvider>{element}</LanguageProvider>);

const noop = () => {};
const character = () => createEmptyCharacter() as Character;

describe('equipment option catalogs', () => {
    it('offers localized mythic weapon tiers while hiding unsupported new runes and materials', () => {
        const weapon = getWeapons().find(w => w.name === 'Longsword')!;
        const render = (saved = false) => renderToStaticMarkup(<WeaponOptionsModal character={character()} weapon={weapon}
            equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1,
                runes: { potencyRune: 4, strikingRune: 'mythicStriking', propertyRunes: saved ? ['axiomatic'] : [] },
                customization: saved ? { material: 'gold' } : undefined }} onClose={noop} onSave={noop} />);
        const fresh = render();
        expect(fresh).toContain('Runa di Potenziamento +4 (');
        expect(fresh).toContain('Runa Poderosa (Mitica) (');
        expect(fresh).not.toContain('Colpitore');
        expect(fresh).not.toContain('Assiomatico');
        expect(fresh).not.toContain('value="gold"');
        const saved = render(true);
        expect(saved).toContain('Assiomatico');
        expect(saved).toContain('value="gold" selected=""');
    });

    it('offers localized mythic armor tiers with four property slots', () => {
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const markup = renderToStaticMarkup(<ArmorOptionsModal character={character()} armor={armor}
            equippedArmor={{ id: armor.id, name: armor.name, bulk: 1, runes: { potencyRune: 4, resilientRune: 4 } }}
            onClose={noop} onSave={noop} />);
        expect(markup).toMatch(/Runa di Potenziamento dell(?:'|&#x27;)Armatura \+4 \(/);
        expect(markup).toContain('Runa Resiliente (Mitico) (');
        for (const bonus of [1, 2, 3, 4]) {
            expect(markup).toContain(`>+${bonus} (`);
        }
        expect(markup).toContain('0/4');
    });

    it('hides unsupported shield properties for new selection and displays a saved one', () => {
        const shield = getShields()[0];
        const render = (propertyRunes: string[]) => renderToStaticMarkup(<ShieldOptionsModal character={character()} shield={shield}
            equippedShield={{ id: shield.id, name: shield.name, bulk: 1, runes: { propertyRunes } }}
            onClose={noop} onSave={noop} />);
        expect(render([])).not.toContain('Bashing');
        expect(render(['bashing'])).toContain('Bashing');
    });

    it('keeps the footer outside the scrollable content in weapon, armor and shield option modals', () => {
        const weapon = getWeapons().find(w => w.name === 'Shortbow')!;
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const shield = getShields()[0];
        const markups = [
            renderToStaticMarkup(<WeaponOptionsModal character={character()} weapon={weapon}
                equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1 }} onClose={noop} onSave={noop} />),
            renderToStaticMarkup(<ArmorOptionsModal character={character()} armor={armor}
                equippedArmor={{ id: armor.id, name: armor.name, bulk: 1 }} onClose={noop} onSave={noop} />),
            renderToStaticMarkup(<ShieldOptionsModal character={character()} shield={shield}
                equippedShield={{ id: shield.id, name: shield.name, bulk: 1 }} onClose={noop} onSave={noop} />),
        ];
        for (const markup of markups) {
            const start = markup.indexOf('class="modal-content"');
            const actionsAt = markup.indexOf('class="modal-actions"');
            expect(start).toBeGreaterThan(-1);
            expect(actionsAt).toBeGreaterThan(start);
            const between = markup.slice(start, actionsAt);
            // il div .modal-content e' gia' chiuso prima del footer: nessun div resta aperto
            expect((between.match(/<div/g) ?? []).length).toBe((between.match(/<\/div>/g) ?? []).length);
        }
    });
});
