/**
 * QA giro D (N6, N8): l'oggetto si chiama «Potenziamento dello Scudo» ma l'etichetta del select diceva «Scudo con questo aumento»;
 * e senza l'oggetto «Indossato» i tratti non arrivano al Colpo di Scudo, senza alcun avviso.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getGear } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';

beforeAll(async () => { await loadContentTranslations(); });

const itT = italian as Record<string, string>;
const enT = en as Record<string, string>;

describe('N6: etichetta coerente con il nome dell\'oggetto', () => {
    it('l\'etichetta italiana usa lo stesso nome dell\'oggetto («potenziamento»), quella inglese «augmentation»', () => {
        const item = getGear().find(g => g.name === 'Shield Augmentation')!;
        expect(item.nameIt).toBe('Potenziamento dello Scudo');
        expect(itT['gear.itemChoice.designatedShield']).toBe('Scudo con questo potenziamento');
        expect(enT['gear.itemChoice.designatedShield']).toBe('Shield with this augmentation');
    });
});

describe('N8: avviso quando il potenziamento non è indossato', () => {
    it('la frase esiste nelle due lingue e dice che serve indossarlo', () => {
        expect(itT['gear.itemChoice.augmentationNotWorn']).toMatch(/indoss/i);
        expect(enT['gear.itemChoice.augmentationNotWorn']).toMatch(/worn/i);
    });
});
