import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { getGear } from '../../data';
import { getDataset, localizeMeta } from './browseData';

// QA ondata 2, FL-4: in /browse la Torcia diceva «Prezzo: 0.01 mo» e «Ingombro: 0.1», il catalogo della scheda «0,01 mo» e «L».
const t = (lang: 'it' | 'en') => (k: string) => (lang === 'it' ? itDict : enDict)[k as keyof typeof itDict] ?? k;

beforeAll(async () => { await loadContentTranslations(); });

describe('/browse: prezzo e Ingombro come nel catalogo della scheda', () => {
    const torch = () => {
        const gear = getGear().find(g => g.name === 'Torch')!;
        const row = getDataset('equipment').items.find(i => i.id.endsWith(`:${gear.id}`))!;
        return Object.fromEntries(row.meta);
    };
    const shown = (key: string, value: string, lang: 'it' | 'en') => localizeMeta(key, value, lang, t(lang));

    it('la Torcia in italiano: virgola decimale e «L»', () => {
        expect(shown('browse.price', torch()['browse.price'], 'it')).toBe('0,01 mo');
        expect(shown('browse.bulk', torch()['browse.bulk'], 'it')).toBe('L');
    });

    it('in inglese: punto decimale, «gp» e «L»', () => {
        expect(shown('browse.price', torch()['browse.price'], 'en')).toBe('0.01 gp');
        expect(shown('browse.bulk', torch()['browse.bulk'], 'en')).toBe('L');
    });

    it('prezzo intero e Ingombro intero, nullo o misto', () => {
        expect(shown('browse.price', '35 gp', 'it')).toBe('35 mo');
        expect(shown('browse.bulk', '2', 'it')).toBe('2');
        expect(shown('browse.bulk', '0', 'it')).toBe('-');
        expect(shown('browse.bulk', '1.2', 'it')).toBe('1; 2 L');
    });
});
