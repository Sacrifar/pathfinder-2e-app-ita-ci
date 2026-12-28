import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi } from 'vitest';
import type { EquippedItem } from '../../types';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { THROWING_SHIELD_ID } from '../../utils/throwingShield';
import { isCarryMoveBlocked } from '../../utils/inventoryData';
import { CarryPositionSelect } from './CarryPositionSelect';

const lang = { current: 'en' as 'en' | 'it' };
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => ((lang.current === 'en' ? en : itDict) as Record<string, string>)[key] ?? key, language: lang.current }),
}));

// D01 / B3 / B6: il selettore di posizione dell'oggetto (anche su desktop), con etichetta «Posizione» e valore coerente con la sezione dove l'oggetto è elencato.
const shield = { id: THROWING_SHIELD_ID, instanceId: 'ts1', name: 'Throwing Shield', bulk: 0 } as EquippedItem;
const render = (item: EquippedItem, showLabel = true) => renderToStaticMarkup(
    <CarryPositionSelect item={item} itemName="Throwing Shield" containers={[{ key: 'bag1', name: 'Backpack' }]} onMove={() => undefined} showLabel={showLabel} />,
);

describe('CarryPositionSelect', () => {
    it('Scudo da Lancio pronto: c\'è la scelta «Indossato» con l\'etichetta visibile «Posizione» (IT) / «Position» (EN)', () => {
        lang.current = 'it';
        const html = render(shield);
        expect(html).toContain('>Posizione<');
        expect(html).toContain('value="worn"');
        expect(html).toContain('value="container:bag1"');
        expect(html).toMatch(/<option value="ready" selected=""/);
        lang.current = 'en';
        expect(render(shield)).toContain('>Position<');
    });

    it('senza etichetta (riga della lista) mostra solo il selettore', () => {
        lang.current = 'en';
        const html = render(shield, false);
        expect(html).not.toContain('carry-position-label');
        expect(html.startsWith('<select')).toBe(true);
    });

    it('oggetto indossato: valore «worn»; oggetto solo investito (non indossato): anch\'esso «worn», e Pronto/Contenitore sono bloccati', () => {
        lang.current = 'en';
        const worn = render({ ...shield, worn: true });
        expect(worn).toMatch(/<option value="worn" selected=""/);
        const invested = render({ ...shield, invested: true });
        expect(invested).toMatch(/<option value="worn" selected=""/);
        expect(invested).toMatch(/<option value="ready" disabled=""/);
        expect(invested).toMatch(/<option value="container:bag1" disabled=""/);
        expect(worn).not.toMatch(/disabled=""/);
        // il motivo è testo visibile collegato al selettore (non un title su <option>)
        expect(invested).toContain('id="carry-hint-ts1"');
        expect(invested).toContain('aria-describedby="carry-hint-ts1"');
        expect(invested).toContain('>Uninvest the item first<');
        expect(invested).not.toContain('title=');
        expect(worn).not.toContain('carry-hint');
    });

    it('isCarryMoveBlocked: solo gli investiti, solo verso Pronto / contenitore', () => {
        expect(isCarryMoveBlocked({ invested: true }, 'ready')).toBe(true);
        expect(isCarryMoveBlocked({ invested: true }, 'stowed')).toBe(true);
        expect(isCarryMoveBlocked({ invested: true }, 'worn')).toBe(false);
        expect(isCarryMoveBlocked({ invested: false }, 'ready')).toBe(false);
        expect(isCarryMoveBlocked({}, 'stowed')).toBe(false);
    });

    it('in un contenitore: il valore è quel contenitore', () => {
        lang.current = 'en';
        expect(render({ ...shield, containerId: 'bag1' })).toMatch(/<option value="container:bag1" selected=""/);
    });
});
