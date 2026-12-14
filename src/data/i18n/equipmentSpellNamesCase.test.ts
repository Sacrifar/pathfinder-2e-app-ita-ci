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
 * Minuscole rimaste, tutte controllate una a una: sono il nome comune (la luce, uno scudo, il centro della palla di fuoco come area,
 * il tratto «scrutamento»), non l'incantesimo. Lista chiusa: una minuscola nuova, o una risolta, rende rosso il test.
 */
const COMMON_NOUNS: Record<string, number> = {
    'ali di drago': 3, ammaliamento: 3, comando: 6, danno: 1, desiderio: 3, fulmine: 3, geas: 1, guarigione: 12, guida: 1, incubo: 7,
    'invisibilità': 2, levitazione: 1, luce: 55, messaggio: 9, 'muro di pietra': 3, 'muro di spine': 1, nebbia: 9,
    'oscurità': 9, 'palla di fuoco': 15, 'parlare con le piante': 1, paura: 1, ragnatela: 8, resurrezione: 3, rimpicciolire: 2,
    riparazione: 1, 'scambio mentale': 1, scrutamento: 17, scudo: 4, 'servitore fantasmatico': 1, sonno: 1, strazio: 3, suggestione: 2,
    teletrasporto: 12, turbine: 1, 'untuosità': 1, "vedere l'invisibile": 1,
    // «la Velocità di volo» e «terminare il volo»: la capacità di volare, non l'incantesimo Volo
    volo: 2,
};

describe('nomi di incantesimo nelle descrizioni degli oggetti', () => {
    it('Fiamma Primordiale potenzia «Scoppio Solare» e «Accensione», con la maiuscola', () => {
        const text = descriptions['8q9ylEH525g6XqFC'];
        expect(text).toContain('potenzia automaticamente <em>Scoppio Solare</em> a metà');
        expect(text).toContain('potenzia automaticamente <em>Accensione</em> a metà');
        expect(text).not.toMatch(/scoppio solare|automaticamente accensione/);
    });

    it('le minuscole rimaste sono solo i nomi comuni della lista chiusa', () => {
        expect(lowercaseCounts()).toEqual(COMMON_NOUNS);
    });

    it('gli usi dell’incantesimo trovati nella revisione hanno la maiuscola e il corsivo', () => {
        const all = Object.values(descriptions).join('\n');
        for (const quote of ['incantesimo <em>Scudo</em> della', "durata dell'<em>Ammaliamento</em>", 'innato <em>Ingrandire</em>', 'lancia <em>Tradurre</em>',
            "contro l'incantesimo <em>Dominare</em>", "contro l'<em>Incubo</em>", 'la <em>Vista Verace</em> ma', 'due azioni di <em>Guarigione</em> come',
            "l'occultamento di <em>Offuscamento</em>", 'Si tratta di un <em>Muro di Pietra</em>', 'una <em>Suggestione Subconscia</em>',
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
        expect(all).toMatch(/lanciare (<em>)?Unione con le Piante(<\/em>)?/);
        for (const name of ['Arma Spirituale', 'Luce Rivelatrice', "Spia d'Ombra", 'Duplicare il Nemico', 'Unione con le Piante', 'Calamità Fantasmatica']) {
            expect(all, name).toContain(`<em>${name}</em>`);
        }
    });
});
