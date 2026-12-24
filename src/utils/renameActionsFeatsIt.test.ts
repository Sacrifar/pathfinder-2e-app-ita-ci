import { describe, expect, it } from 'vitest';
import { applyFixes, fixArticles, renameName, renameText } from '../../scripts/rename-actions-feats-it.mjs';
import { normalizeLoreName, savedSkillName } from './loreNames';

const r = (text: string, english: string | null) => renameText(text, english, undefined);

describe('renameText: decide il testo inglese della stessa voce', () => {
    it.each([
        ['Ti Muovi due volte', 'You Stride twice', 'Avanzi due volte'],
        ['Puoi Cercare', 'You can Seek', 'Puoi Individuare'],
        ['Tenti di Sgambettare la creatura', 'Attempt to Trip the creature', 'Tenti di Sbilanciare la creatura'],
        ['Tenti di Afferrare la creatura', 'Attempt to Grapple the creature', 'Tenti di Lottare con la creatura'],
        ['ti Metti al Riparo', 'you Take Cover', 'Vai in Copertura'],
        ['Rotoli Attraverso il suo spazio', 'you Tumble Through its space', 'ti Destreggi attraverso il suo spazio'],
        ["puoi Sostenere l'incantesimo", 'you can Sustain the spell', "puoi Mantenere l'incantesimo"],
        ['la reazione Blocco con lo Scudo', 'the Shield Block reaction', 'la reazione Parare con lo Scudo'],
        ['il talento Tradizione Bardica', 'the Bardic Lore feat', 'il talento Sapienza dei Bardi'],
    ])('%s -> %s', (text, english, out) => expect(r(text, english)).toBe(out));

    it.each([
        ['ti muovi nello spazio', 'you move into the space'],
        ['puoi Cercare la stanza', 'you can Search the room'],
        ['Il mostro può Afferrare', 'The monster can Grab'],
        ['Ti Muovi Furtivamente', 'You Sneak'],
        ['Tradizione Bardica', null],
    ])('resta com’è: %s', (text, english) => expect(r(text, english)).toBe(text));

    it('gli articoli e le preposizioni seguono il verbo nuovo', () => {
        expect(fixArticles('ad Lottare, a Avanzare')).toBe('a Lottare, ad Avanzare');
        expect(fixArticles('il Sfuggire')).toBe('lo Sfuggire');
        expect(fixArticles('il Avanzare')).toBe("l'Avanzare");
    });
});

describe('renameName', () => {
    it('la tabella dà il nome del manuale, con le differenze fra talento e incantesimo; gli altri restano', () => {
        expect(renameName('Shield Block', 'Blocco con lo Scudo')).toBe('Parare con lo Scudo');
        expect(renameName('Grab', 'Afferrare')).toBe('Afferrare');
        expect(renameName('Fortissimo Composition', 'x', 'src/data/i18n/spells.it.json')).toBe('Composizione in Fortissimo');
    });
});

describe('applyFixes (--only-fixes)', () => {
    it('corregge solo la voce indicata, in ordine, e segna le correzioni usate', () => {
        const fixes = [
            { f: ['feats.it.json', 'descriptions/a', 'una Falcata', 'un Passo'], used: 0 },
            { f: ['feats.it.json', 'descriptions/a', 'Fai un Passo', 'Avanzi'], used: 0 },
            { f: ['spells.it.json', 'descriptions/a', 'Avanzi', 'x'], used: 0 },
        ];
        expect(applyFixes('src/data/i18n/feats.it.json', 'descriptions/a', 'Fai una Falcata', fixes)).toBe('Avanzi');
        expect(applyFixes('src/data/i18n/feats.it.json', 'descriptions/b', 'Fai una Falcata', fixes)).toBe('Fai una Falcata');
        expect(fixes.map((x) => x.used)).toEqual([1, 1, 0]);
    });
});

describe('schede salvate con i nomi di prima del 2026-12-22', () => {
    it.each([
        ['Tradizione Bardica', 'Bardic Lore'],
        ['Sapienza Bardica', 'Bardic Lore'],
        ['Sapienza dei Bardi', 'Bardic Lore'],
        ['Sapienza (Maestro di Sapere)', 'Loremaster Lore'],
        ['Maestro di Sapere Lore', 'Loremaster Lore'],
        ['Sapienza (Maestro di Sapienza)', 'Loremaster Lore'],
    ])('%s è ancora %s', (saved, lore) => {
        expect(normalizeLoreName(saved)).toBe(lore);
        expect(savedSkillName(saved)).toBe(lore);
    });
});
