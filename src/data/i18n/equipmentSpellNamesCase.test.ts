import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Decisione dell'utente: i nomi degli incantesimi sono sempre maiuscoli nel testo, anche in corsivo (QA n252: Fiamma Primordiale).
const descriptions = (JSON.parse(readFileSync('src/data/i18n/equipment.it.json', 'utf8')) as { descriptions: Record<string, string> }).descriptions;
const spellNames = (JSON.parse(readFileSync('src/data/i18n/spells.it.json', 'utf8')) as { names: Record<string, string> }).names;

/** «nome minuscolo: quante volte» di ogni nome di incantesimo citato con @UUID nella stessa descrizione e scritto in minuscolo altrove */
function lowercaseCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const desc of Object.values(descriptions)) {
        const names = [...desc.matchAll(/spells-srd\.Item\.([^\]}]+)\]/g)].map(m => spellNames[m[1]]).filter(Boolean);
        const masked = desc.replace(/<[^>]+>|@UUID\[[^\]]*\](\{[^}]*\})?/g, m => ' '.repeat(m.length));
        const taken: Array<[number, number]> = [];
        for (const name of [...new Set(names)].sort((a, b) => b.length - a.length)) {
            for (const lower of new Set([name[0].toLowerCase() + name.slice(1), name.toLowerCase()])) {
                if (lower === name) continue;
                for (const m of masked.matchAll(new RegExp(`(?<![\\p{L}\\p{N}_])${lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_])`, 'gu'))) {
                    const start = m.index!, end = start + m[0].length;
                    if (taken.some(([a, b]) => a < end && start < b)) continue;
                    taken.push([start, end]);
                    counts[lower] = (counts[lower] ?? 0) + 1;
                }
            }
        }
    }
    return counts;
}

/**
 * Minuscole rimaste, tutte controllate una a una: sono il nome comune (la luce, uno scudo, il centro della palla di fuoco come area),
 * non l'incantesimo. Lista chiusa: una minuscola nuova, o una risolta, rende rosso il test.
 */
const COMMON_NOUNS: Record<string, number> = {
    'ali di drago': 3, comando: 5, desiderio: 3, fulmine: 3, guida: 1, incubo: 7,
    'invisibilità': 2, levitazione: 1, luce: 55, messaggio: 9, 'muro di pietra': 3, 'muro di spine': 1, nebbia: 9,
    'oscurità': 9, 'palla di fuoco': 15, paura: 1, presagio: 1, ragnatela: 8, 'scambio mentale': 1, scudo: 4, sonno: 1,
    suggestione: 2, teletrasporto: 12, turbine: 1,
    // «dardo di disintegrazione»: il nome dell'oggetto, che nel testo è in corsivo minuscolo
    disintegrazione: 1,
    // verbi comuni («la serratura che stai cercando di scassinare», «puoi saltare fino a 18 m») e il tratto «scrutare»
    riparare: 1, saltare: 3, scassinare: 2, scrutare: 18,
};

describe('nomi di incantesimo nelle descrizioni degli oggetti', () => {
    it('distingue il nome del rituale o dell’incantesimo dalle parole comuni nello stesso testo', () => {
        expect(descriptions.uf05VGoYSaeKtUG1).toContain(`sotto l'effetto della <em>${spellNames.Geas}</em>`);
        expect(descriptions.ZTQLe0i6KHrhnSMm).toContain(`influenzato dal <em>${spellNames.Command}</em>`);
        expect(descriptions.ZTQLe0i6KHrhnSMm).toContain('lo stesso comando');
        expect(descriptions.QPWWO89YR0uZ881r.split(`<em>${spellNames.Harrowing}</em>`)).toHaveLength(3);
        expect(descriptions.QPWWO89YR0uZ881r).toContain('completata la lettura');
    });
    it('Fiamma Primordiale potenzia «Esplosione Solare» e «Combustione», con la maiuscola', () => {
        const text = descriptions['8q9ylEH525g6XqFC'];
        expect(text).toContain('potenzia automaticamente <em>Esplosione Solare</em> a metà');
        expect(text).toContain('potenzia automaticamente <em>Combustione</em> a metà');
        expect(text).not.toMatch(/scoppio solare|automaticamente accensione/);
    });

    it('le minuscole rimaste sono solo i nomi comuni della lista chiusa', () => {
        expect(lowercaseCounts()).toEqual(COMMON_NOUNS);
    });

    it('gli usi dell’incantesimo trovati nella revisione hanno la maiuscola e il corsivo', () => {
        const all = Object.values(descriptions).join('\n');
        for (const quote of ['incantesimo <em>Scudo</em> della', "durata dello <em>Charme</em>", 'innato <em>Ingrandire</em>', 'lancia <em>Tradurre</em>',
            "contro l'incantesimo <em>Dominare</em>", "contro l'<em>Incubo</em>", 'la <em>Visione del Vero</em> ma', 'due azioni di <em>Guarire</em> come',
            "l'occultamento di <em>Sfocatura</em>", 'Si tratta di un <em>Muro di Pietra</em>', 'una <em>Suggestione Inconscia</em>',
            'il <em>Desiderio</em> non viene lanciato', 'Una volta lanciato il <em>Desiderio</em>']) {
            expect(all, quote).toContain(quote);
        }
    });

    it('i lanci forniti dai tatuaggi, dalle Creazioni e dalle altre voci nominano l’incantesimo con la maiuscola', () => {
        const all = Object.values(descriptions).join('\n');
        for (const lower of ['lancio di arma spirituale', 'lancio di luce rivelatrice', '<em>puntura di ragno.</em>', 'lancio separato di unione con le piante',
            'lanciare unione con le piante', 'per spia d\'ombra', 'duplicare il nemico funziona', 'tua stessa calamità fantasmatica']) {
            expect(all, lower).not.toContain(lower);
        }
        // in corsivo, come le altre citazioni di incantesimo del file (il corsivo è facoltativo per questa guardia)
        expect(all).toMatch(/Fornisci un lancio di (<em>)?Arma Spirituale(<\/em>)? di/);
        expect(all).toMatch(/lanciare (<em>)?Unione Vegetale(<\/em>)?/);
        for (const name of ['Arma Spirituale', 'Luce Rivelatrice', "Spia d'Ombra", 'Duplicare Nemico', 'Unione Vegetale', 'Allucinazione Catastrofica']) {
            expect(all, name).toContain(`<em>${name}</em>`);
        }
    });
});
