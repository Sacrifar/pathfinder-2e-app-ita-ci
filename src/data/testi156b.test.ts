import { beforeAll, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { getContentDescriptionIt } from './translations';
import { blocksToPlainText, parseDescriptionBlocks } from '../utils/richDescription';

beforeAll(async () => { await loadContentTranslations(); });

const casi = [
    ['feat', 'HjinlKihkadhkQ4Z', 'Ululato Terrificante', 'Terrifying Howl'],
    ['feat', 'oEvcWFvBnsZ03OGW', 'Strix Uccello Canoro', 'Songbird Strix'],
    ['feat', 'L1fnOLZQX68kTmHF', 'Brutalità Ferina', 'Brutalità Animalistica'],
    ['background', 'irDibuV3Wi7T43sL', 'le Pozzanghere', 'the Puddles'],
    ['background', 'HMIfr9N4rco1dzBO', 'Recuperatori Cremisi', 'Crimson Reclaimers'],
    ['background', 'y0WZS51fSi6dILHq', 'Leggi della Mortalità', 'Laws of Mortality'],
    ['spell', 'vctIUOOgSmxAF0KG', 'Cecità alla Luce', 'Light Blindness'],
    ['spell', 'vQMAdnIwnV9prPiG', 'Spingere 3 m', 'Push'],
] as const;

for (const [category, id, label, old] of casi) {
    it('B2015–16 descrizione resa in italiano, ' + label, () => {
        const html = getContentDescriptionIt(category, id)!;
        const text = blocksToPlainText(parseDescriptionBlocks(html, 'it'));
        expect(text).toContain(label);
        expect(text).not.toContain(old);
    });
}
