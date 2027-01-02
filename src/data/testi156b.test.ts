import { beforeAll, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { getFeatById } from './index';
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
    ['feat', 'QRqs9NIWeh0ONRSP', 'archetipo del Furiasangue', 'bloodrager'],
    ['feat', 'Iqlv8dQHGweSNW7V', 'archetipo del Furiasangue', 'bloodrager'],
    ['feat', 'PiBXXCeDNQGfQVoJ', 'Radioso', 'Radiant'],
    ['background', 'ffcNsTUBsxFwbNgJ', 'Tiranno Sussurrante', 'Whispering Tyrant'],
    ['background', 'wU1qd8tZNcYn43y2', 'Tiranno Sussurrante', 'Whispering Tyrant'],
    ['background', 'vjhB0ZTV9OZgSuSz', 'Signori delle Rune', 'Runelords'],
] as const;

for (const [category, id, label, old] of casi) {
    it('descrizione resa in italiano, ' + label + ' ' + id, () => {
        const html = getContentDescriptionIt(category, id)!;
        const text = blocksToPlainText(parseDescriptionBlocks(html, 'it'));
        expect(text).toContain(label);
        expect(text).not.toContain(old);
    });
}

it('S07 · tutte le capacità del famiglio in italiano', () => {
    const text = blocksToPlainText(parseDescriptionBlocks(getContentDescriptionIt('feat', 'PiBXXCeDNQGfQVoJ')!, 'it'));
    for (const name of ['Erudito', 'Luminoso', 'Medico', 'Radioso']) expect(text).toContain(name);
});

it('R08 e R12 · spazio tra le frasi del Compagno Animale Adulto (Ranger) in entrambe le lingue', () => {
    const id = 'tpkJXDpSuGznfzGJ';
    const feat = getFeatById(id)!;
    expect.soft(feat.description).toContain('independence. During');
    expect.soft(blocksToPlainText(parseDescriptionBlocks(feat.rawDescription!, 'en'))).toContain('independence. During');
    expect(blocksToPlainText(parseDescriptionBlocks(getContentDescriptionIt('feat', id)!, 'it'))).toContain('indipendenza. Durante');
});
