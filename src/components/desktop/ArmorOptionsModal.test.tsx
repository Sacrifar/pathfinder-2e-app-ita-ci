import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getArmor } from '../../data/pf2e-loader';
import { en } from '../../i18n/en';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ArmorOptionsModal } from './ArmorOptionsModal';

// Real provider, language read from a stubbed localStorage: the suite runs with isolate:false, so a vi.mock of
// useLanguage does not reach modules already cached by an earlier test file in the same worker.
beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const noop = () => {};
const armor = getArmor().find(a => a.name === 'Chain Mail')!;
const render = (customization?: object, character: Character = createEmptyCharacter() as Character) => renderToStaticMarkup(
    <LanguageProvider>
        <ArmorOptionsModal character={character} armor={armor}
            equippedArmor={{ id: armor.id, name: armor.name, bulk: armor.bulk, customization } as never}
            onClose={noop} onSave={noop} />
    </LanguageProvider>);

describe('ArmorOptionsModal', () => {
    it('offers material and bulk override, with the armor bulk as placeholder', () => {
        const markup = render();
        expect(markup).toContain(en['weapons.material']);
        expect(markup).toContain('value="dawnsilver"');
        expect(markup).not.toContain('value="mithral"');
        expect(markup).toContain(en['weapons.bulkOverride']);
        expect(markup).toContain(`placeholder="${armor.bulk}"`);
    });

    it('shows the saved material and bulk override', () => {
        const markup = render({ material: 'mithral', bulkOverride: 1 });
        expect(markup).toContain('value="mithral" selected=""');
        expect(markup).toContain('value="1"');
    });

    it('shows the base armor info and the AC summary in read-only', () => {
        const markup = render();
        for (const key of ['armor.baseInfo', 'armor.group', 'armor.strengthRequired', 'armor.acSummary', 'armor.acTotal']) {
            expect(markup).toContain(en[key as keyof typeof en]);
        }
        // l'unità arriva dalla chiave i18n `currency.gp` (mo in italiano), non più "gp" fisso
        expect(markup).toContain(`${armor.priceGp} ${en['currency.gp'].toLowerCase()}`);
        expect(markup).toContain('armor-ac-total');
    });

    it('il salvataggio gratuito di un oggetto già posseduto dice «Salva senza pagare», non «Aggiungi gratis» (SF2 UX-L6)', () => {
        const markup = render();
        expect(markup).toContain(en['actions.saveFree']);
        expect(markup).toContain(en['actions.saveFreeHint']);
        expect(markup).not.toContain(en['actions.give']);
        expect(markup).not.toContain(en['actions.giveHint']);
    });

    it('has no button inside the option rows (the red icon next to Dex Cap Override is browser autofill)', () => {
        const markup = render();
        const rows = markup.match(/<div class="option-row">.*?<\/div>/g) ?? [];
        expect(rows.length).toBeGreaterThan(4);
        expect(rows.some(r => r.includes('<button'))).toBe(false);
        expect(markup).toContain('autoComplete="off"');
    });
});
