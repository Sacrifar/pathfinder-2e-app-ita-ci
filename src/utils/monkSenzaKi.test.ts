/**
 * QA n275: nel Remaster il Monaco non ha la riserva di ki (usa i Punti Focalizzazione, come in MonkModal). Restavano le
 * stringhe «Riserva Ki / Punti Ki» che nessun componente leggeva, e il pannello Risorse offriva al Monaco «Punti Ki»
 * (tanti quanti i livelli) con «Carica risorse di classe».
 */
import { describe, expect, it } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getResourceTemplatesForClass } from '../data/classResourceTemplates';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

describe('Monaco: niente riserva di ki', () => {
    it('nessuna risorsa di classe automatica per il Monaco', () => {
        expect(getResourceTemplatesForClass(getClassIdByName('Monk')!)).toEqual([]);
    });

    it.each([['en', en], ['it', itDict]] as const)('%s: nessuna voce del Monaco parla di ki', (_language, dict) => {
        const rows = Object.entries(dict as Record<string, string>).filter(([key, value]) => key.startsWith('monk.') && /\bki\b/i.test(value));
        expect(rows).toEqual([]);
    });
});
