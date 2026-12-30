import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { it as itDict } from '../i18n/it';
import { localizeSpellDamage } from './spellText';

/**
 * Il TIPO di danno `spirit` si scrive «spirituale» in italiano, ovunque (decisione dell'utente 2026-11-19, GLOSSARIO-IT). «Spirito» resta il sostantivo
 * (uno spirito, il tratto spirito delle creature, Spirit Warrior…). Qui i due punti principali (la tabella dei tipi di danno degli incantesimi e le chiavi
 * `damage.spirit` / `gm.damageType.spirit`) e una guardia sulle frasi «danni da spirito» dei testi dei dati.
 */
describe('tipo di danno spirit in italiano: «spirituale»', () => {
    it('spellText (colonna danni, finestra dei dadi): il tipo spirit esce «spirituale»', () => {
        expect(localizeSpellDamage('1d8 spirit', 'it')).toBe('1d8 spirituale');
        expect(localizeSpellDamage('2d6+3 spirit', 'it')).toBe('2d6+3 spirituale');
        expect(localizeSpellDamage('1d8 spirit', 'en')).toBe('1d8 spirit');
    });
    it('damage.spirit e gm.damageType.spirit', () => {
        const dict = itDict as Record<string, string>;
        expect(dict['damage.spirit']).toBe('Spirituale');
        expect(dict['gm.damageType.spirit']).toBe('spirituale');
    });
    it('i testi italiani dei dati non dicono più «danni da/di spirito» (tipo di danno)', () => {
        const dir = new URL('../data/i18n/', import.meta.url);
        const bad: string[] = [];
        for (const name of readdirSync(dir).filter(n => n.endsWith('.it.json'))) {
            const text = readFileSync(new URL(name, dir), 'utf8');
            for (const m of text.matchAll(/dann[oi] (?:[a-zà]+ )?(?:da|di) spirito\b/gi)) bad.push(`${name}: ${m[0]}`);
        }
        expect(bad).toEqual([]);
    });
});
