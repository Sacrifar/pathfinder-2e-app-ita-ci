/**
 * QA giro D (N5): la casella della postura sulla carta del Colpo diceva «Posizione di Battaglia di Jotun», scritto a mano, mentre il talento
 * si chiama «Posizione di Battaglia del Jotun» (QA: letto «da Battaglia» nel JSON in blocco, ma il nome in uso è quello curato). Il nome sulla carta viene dai dati
 * tradotti del talento, non da una stringa scritta a mano.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getFeats } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { jotunStanceName } from './strikeReach';

beforeAll(async () => { await loadContentTranslations(); });

describe('N5: nome della postura di Jotun sulla carta', () => {
    it('in italiano è il nome tradotto del talento, in inglese il nome originale', () => {
        const feat = getFeats().find(f => f.id === "jotun's-battle-stance")!;
        expect(feat).toBeTruthy();
        // Il nome che l'app mostra per il talento (dati tradotti curati: «Posizione di Battaglia del Jotun»; il vecchio «da Battaglia» di feats.it.json non è quello in uso)
        expect(jotunStanceName('it')).toBe(getContentNameIt('feat', feat.name));
        expect(jotunStanceName('it')).toBe(feat.nameIt);
        expect(jotunStanceName('it')).toBe('Posizione di Battaglia del Jotun');
        expect(jotunStanceName('en')).toBe("Jotun's Battle Stance");
    });
});
