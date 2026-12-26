import { describe, it, expect } from 'vitest';
import { en } from './en';
import { it as itDict } from './it';

/** Eccezioni dichiarate: chiave -> motivo. Vuota: ogni chiave UI deve esistere in entrambe le lingue. */
const IT_ONLY_EXCEPTIONS: Record<string, string> = {};
const EN_ONLY_EXCEPTIONS: Record<string, string> = {};

describe('parita\' chiavi UI en/it', () => {
    it('ogni chiave di it.ts esiste in en.ts (salvo eccezioni dichiarate)', () => {
        const missing = Object.keys(itDict).filter(k => !(k in en) && !(k in IT_ONLY_EXCEPTIONS));
        expect(missing).toEqual([]);
    });
    it('ogni chiave di en.ts esiste in it.ts (salvo eccezioni dichiarate)', () => {
        const missing = Object.keys(en).filter(k => !(k in itDict) && !(k in EN_ONLY_EXCEPTIONS));
        expect(missing).toEqual([]);
    });
    it('le eccezioni dichiarate esistono ancora davvero (nessuna eccezione obsoleta)', () => {
        for (const k of Object.keys(IT_ONLY_EXCEPTIONS)) expect(k in itDict && !(k in en), k).toBe(true);
        for (const k of Object.keys(EN_ONLY_EXCEPTIONS)) expect(k in en && !(k in itDict), k).toBe(true);
    });
    it('i segnaposto {nome} coincidono tra le due lingue', () => {
        const ph = (s: string) => (s.match(/\{[^}]+\}/g) ?? []).sort();
        const bad = Object.keys(itDict).filter(k => k in en && JSON.stringify(ph(itDict[k])) !== JSON.stringify(ph(en[k])));
        expect(bad).toEqual([]);
    });
});
