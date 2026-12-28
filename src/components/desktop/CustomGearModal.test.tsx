import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';

let currentLanguage: 'en' | 'it' = 'it';
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => {
        const dict = (currentLanguage === 'it' ? itDict : en) as Record<string, string>;
        return { t: (key: string) => dict[key] ?? key, language: currentLanguage };
    },
}));

import { CustomGearModal } from './CustomGearModal';

/** Le etichette dei campi del modulo di uno scudo personalizzato. */
const labels = () => {
    const out = renderToStaticMarkup(<CustomGearModal kind="shields" onSaved={() => {}} onClose={() => {}} />);
    return [...out.matchAll(/<label class="cpm-field[^"]*"><span>([^<]*)<\/span>/g)].map(m => m[1]);
};

describe('CustomGearModal, scudo: i Punti Ferita (T15)', () => {
    beforeEach(() => { currentLanguage = 'it'; });

    it('in italiano il campo si chiama «PF»', () => {
        expect(labels()).toContain('PF');
        expect(labels()).not.toContain('HP');
    });

    it('in inglese resta «HP»', () => {
        currentLanguage = 'en';
        expect(labels()).toContain('HP');
    });
});
