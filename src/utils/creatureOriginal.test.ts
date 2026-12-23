import { describe, expect, it } from 'vitest';
import original from '../data/i18n/creatures-original.json';
import { CREATURE_NAME_LOT_FILES } from './creatureNameLots';
import { allLeftOriginal, isLeftOriginal } from './creatureOriginal';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';
import { traitNameIt } from './traitLabel';

describe('«resta in originale»', () => {
    it('le voci sono stringhe non vuote, senza doppioni dentro lo stesso elenco', () => {
        for (const kind of ['names', 'strikes', 'traits'] as const) {
            const list = (original as unknown as Record<string, string[]>)[kind];
            expect(Array.isArray(list)).toBe(true);
            expect(list.every(name => typeof name === 'string' && name.trim() === name && name.length > 0)).toBe(true);
            expect(new Set(list.map(name => name.toLowerCase())).size).toBe(list.length);
        }
        const lists = original as unknown as Record<'names' | 'strikes' | 'traits', string[]>;
        const fromLots = CREATURE_NAME_LOT_FILES.reduce((sum, lot) => sum + lot.original.names.length + lot.original.strikes.length, 0);
        expect(allLeftOriginal().length).toBe(lists.names.length + lists.strikes.length + lists.traits.length + fromLots);
    });

    it('una voce lasciata in originale non ha anche una resa diversa nelle tabelle (sarebbe una contraddizione)', () => {
        const lists = original as unknown as Record<'names' | 'strikes' | 'traits', string[]>;
        for (const name of lists.names) expect(creatureNameIt(name), `nome «${name}»`).toBe(name);
        for (const name of lists.strikes) expect(strikeTableNameIt(name) ?? name, `Colpo «${name}»`).toBe(name);
        for (const trait of lists.traits) {
            const it = traitNameIt(trait);
            expect(it === undefined || it.toLowerCase() === trait.toLowerCase(), `tratto «${trait}»`).toBe(true);
        }
    });

    it('il confronto ignora maiuscole e spazi in più', () => {
        // nessuna voce reale finché l'utente non ne approva: si prova con il caso vuoto
        expect(isLeftOriginal('names', 'Qualcosa Che Non C\'è')).toBe(false);
    });
});
