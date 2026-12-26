import { beforeAll, describe, expect, it } from 'vitest';
import { stripHtml } from '../data/pf2e-loader';
import { contentTranslationFiles, loadContentTranslations } from '../data/i18n';
import { blocksToPlainText, parseDescriptionBlocks } from './richDescription';

/**
 * QA n241, KO #9: un link a una condizione senza etichetta mostra il nome base (maschile singolare: «Nascosto»), anche dopo
 * «le creature». Le traduzioni corrette danno l'etichetta accordata; qui i testi segnalati, nelle due rese.
 */
const both = (html: string) => [stripHtml(html, true), blocksToPlainText(parseDescriptionBlocks(html, 'it'))];

describe('condizioni accordate nei testi segnalati dal QA n241', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Elisir dell\'Occhio di Gatto: «le creature Nascoste», «creature Occultate», CD 5 della prova semplice', () => {
        const html = contentTranslationFiles.equipment.descriptions.bQPRKEpnLakJBAAh;
        expect(html).toBeTruthy();
        for (const text of both(html)) {
            expect(text).toMatch(/riduci la CD della prova semplice per bersagliare le creature Nascoste a 5, e non devi/);
            expect(text).toMatch(/bersagliare creature Occultate\./);
            expect(text).not.toMatch(/creature (?:Nascosto|Occultato)\b/);
        }
    });

    it('talento con Drained e Doomed dopo «la creatura diventa»: «Risucchiata 1», «Condannata 1»', () => {
        const entry = Object.values(contentTranslationFiles.feat.descriptions).find(h => h.includes('Item.Doomed]{Condannata 1}') && h.includes('Item.Drained]{Risucchiata 1}'));
        expect(entry).toBeTruthy();
        for (const text of both(entry!)) expect(text).toMatch(/la creatura diventa anche Risucchiata 1, .*la creatura diventa anche Condannata 1\./);
    });
});
