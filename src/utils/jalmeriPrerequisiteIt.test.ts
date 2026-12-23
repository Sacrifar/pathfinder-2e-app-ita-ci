import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getFeats } from '../data';
import { localizePrerequisite } from './spellText';

beforeAll(async () => { await loadContentTranslations(); });

// SR22 punto 2: il prerequisito di Jalmeri Heavenseeker Dedication restava in inglese.
describe('prerequisito di Jalmeri Heavenseeker Dedication in italiano', () => {
    it('frase tradotta con il nome italiano della Dedizione, senza parole inglesi', () => {
        const out = localizePrerequisite("Student of Perfection Dedication, or you've trained with a champion of the Challenge of Sky and Heaven", 'it');
        expect(out).toBe("Dedizione dell'Allievo della Perfezione, oppure hai seguito l'addestramento di un campione della Sfida del Cielo e del Paradiso");
        expect(out).not.toMatch(/\b(?:Student|Dedication|trained|champion|Challenge|Sky|Heaven|or you)\b/);
    });
    it('il testo reale del talento viene tradotto e in inglese resta invariato', () => {
        const feat = getFeats().find(f => f.name === 'Jalmeri Heavenseeker Dedication')!;
        const raw = (feat.prerequisites ?? []).map(p => (typeof p === 'string' ? p : (p as { value?: string }).value ?? ''));
        expect(raw.length).toBeGreaterThan(0);
        for (const p of raw) {
            expect(localizePrerequisite(p, 'en')).toBe(p);
            expect(localizePrerequisite(p, 'it')).not.toMatch(/Dedication|trained|champion/);
        }
    });
});
