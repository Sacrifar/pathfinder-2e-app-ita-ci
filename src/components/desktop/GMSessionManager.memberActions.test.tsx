import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { it as itDict } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { GMMemberIconActions as RealGMMemberIconActions } from './GMSessionManager';

/* F6 L16-6. «Dai oggetto» e «Rimuovi dalla sessione» del pannello giocatori sono pulsanti a sola icona: il testo sta in aria-label e title
 * insieme al nome del personaggio, nessun testo visibile; la conferma di rimozione resta. */
// Moduli veri e LanguageProvider vero (italiano da localStorage finto): con isolate:false nessun vi.mock di hook/contesti (non raggiunge i
// moduli gia' in cache) e nessun vi.resetModules(), che ricarica un'altra copia di tutto il dataset e rivaluta services/firebase
// (initializeFirestore() due volte nello stesso worker lancia "has already been called with different options"), M2.
// Il solo vi.mock di services/firebase resta: evita di inizializzare il vero Firebase se questo e' il primo file del worker a importare
// GMSessionManager; se il modulo e' gia' in cache e' ininfluente.
vi.mock('../../services/firebase', () => ({ app: {}, auth: { currentUser: null }, db: {}, googleProvider: {}, firebaseConfig: {} }));

beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });
// Tutto il test rende dentro il provider
const GMMemberIconActions = (props: React.ComponentProps<typeof RealGMMemberIconActions>) => <LanguageProvider><RealGMMemberIconActions {...props} /></LanguageProvider>;

const noop = () => undefined;
const props = { name: 'Seelah', giftDisabled: false, confirmingRemoval: false, onGift: noop, onAskRemoval: noop, onConfirmRemoval: noop, onCancelRemoval: noop };

/** Testo visibile = testo fuori dai tag, senza il contenuto degli svg delle icone */
const visibleText = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim();

describe('pulsanti a icona del pannello giocatori', () => {
    it('Dai oggetto e Rimuovi: aria-label e title col testo e il nome del PG, nessun testo visibile', () => {
        const html = renderToStaticMarkup(<GMMemberIconActions {...props} />);
        const buttons = [...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(match => match[0]);
        expect(buttons).toHaveLength(2);
        const [gift, remove] = buttons;
        expect(gift).toContain(`aria-label="${itDict['gm.giveItem']}: Seelah"`);
        expect(gift).toContain(`title="${itDict['gm.giveItem']}: Seelah"`);
        expect(remove).toContain(`aria-label="${itDict['gm.removePlayer']}: Seelah"`);
        expect(remove).toContain(`title="${itDict['gm.removePlayer']}: Seelah"`);
        expect(visibleText(gift)).toBe('');
        expect(visibleText(remove)).toBe('');
        expect(gift).toContain('data-icon="gift"');
        expect(remove).toContain('data-icon="trash"');
    });

    it('il dono è disabilitato se il giocatore è offline', () => {
        const html = renderToStaticMarkup(<GMMemberIconActions {...props} giftDisabled />);
        const gift = html.match(/<button\b[^>]*>/)![0];
        expect(gift).toContain('disabled=""');
    });

    it('con la rimozione da confermare compare la conferma col nome, con Rimuovi e Annulla a parole', () => {
        const html = renderToStaticMarkup(<GMMemberIconActions {...props} confirmingRemoval />);
        expect(html).toContain('role="alertdialog"');
        expect(html).toContain(`Seelah: ${itDict['gm.removePlayerConfirm']}`);
        expect(html).toContain(`>${itDict['gm.removePlayerYes']}</button>`);
        expect(html).toContain(`>${itDict['actions.cancel']}</button>`);
        expect(html).not.toContain('data-icon="trash"');
    });
});
