import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { localizedRollLabel, type RollLabelPart } from './rollLabel';

/** QA n258 basso 14: il giocatore in inglese pubblica il nome dell'arma senza italiano; il GM in italiano lo traduce lui. */
describe('registro dei tiri: nome dell’arma nella lingua di chi legge', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const parts: RollLabelPart[] = [{ k: 'weapons.attack' }, { s: ': ' }, { en: 'Shortbow', it: 'Shortbow' }];
    const roll = { label: 'Attack: Shortbow', labelParts: parts };
    const resolveNameIt = (en: string) => getContentNameIt('equipment', en) ?? getContentNameIt('spell', en);

    it('GM italiano: «Attacco: Arco Corto»; GM inglese: «Attack: Shortbow»', () => {
        expect(localizedRollLabel(roll, () => 'Attacco', 'it', { resolveNameIt })).toBe('Attacco: Arco Corto');
        expect(localizedRollLabel(roll, () => 'Attack', 'en', { resolveNameIt })).toBe('Attack: Shortbow');
    });

    it('il nome personalizzato (testo) resta com’è', () => {
        expect(localizedRollLabel({ label: 'x', labelParts: [{ s: 'Shortbow' }] }, k => k, 'it', { resolveNameIt })).toBe('Shortbow');
    });
});
