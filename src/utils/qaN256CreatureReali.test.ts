/** QA n256 sui testi veri: creature del catalogo e descrizioni italiane */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { loadContentTranslations } from '../data/i18n';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { parsePF2EAnnotations } from './pf2eAnnotationParser';
import { localizeMonsterForDisplay } from './summonLocalization';
import { loadSummonTexts } from './summonTexts';
import { stripTrailingAbilityName } from './trailingAbilityName';

beforeAll(async () => { await loadContentTranslations(); await loadSummonTexts(); });

async function testi(nome: string): Promise<string[]> {
    const entry = (await getCreatureIndex()).find(e => e.name === nome)!;
    const m = localizeMonsterForDisplay(foundryCreatureToGMMonster((await loadCreature(entry.id))!, { id: `db:${entry.id}` }), 'it');
    return m.actions.filter(a => a.textIt).map(a => stripTrailingAbilityName(a.textIt!, [a.nameIt, a.name]));
}

describe('testi veri delle creature', () => {
    it.each([
        ['Kanya', /Effetto dell'incantesimo/],
        ['Skeleton Infantry', /Difese della Truppa$/],
        ['Alchemical Golem', /Effetto: /],
        ['Rukh', /Effetto: /],
        ['Adamantine Dragon (Adult)', /(?:Percezione Tellurica|Presenza Spaventosa|Inghiottire Intero|Lancio di Roccia)$/],
    ])('%s non ha residui', async (nome, residuo) => {
        const tutti = await testi(nome);
        expect(tutti.length).toBeGreaterThan(0);
        expect(tutti.filter(t => residuo.test(t))).toEqual([]);
    });
});

function descrizione(file: string, finale: string): string {
    const raw = readFileSync(join(__dirname, '..', 'data', 'i18n', file), 'utf8');
    const line = raw.split('\n').find(l => l.includes(finale))!;
    return JSON.parse(`{${line.trim().replace(/,$/, '')}}`)[line.trim().slice(1, line.trim().indexOf('"', 1))] as string;
}

describe('descrizioni italiane vere', () => {
    it.each([
        ['feats.it.json', 'JournalEntryPage.K9Krytj8OtUvQxoc]{', /Taumaturgo\s*<\/p>\s*$|Taumaturgo$/],
        ['equipment.it.json', ']{Scheggia Gelida}', /Scheggia Gelida$/],
    ])('%s: nessun nome del diario in coda', (file, finale, coda) => {
        const html = descrizione(file, finale);
        expect(parsePF2EAnnotations(html, 'it').replace(/<[^>]*>/g, '').trim()).not.toMatch(coda);
    });

    it('Traboccare dell’Essenza: dadi del manuale col livello, a parole senza', () => {
        const html = descrizione('feats.it.json', 'floor((@actor.level - 4)/2))d6');
        expect(parsePF2EAnnotations(html, 'it', undefined, 6)).toContain('subiscono 6d6');
        expect(parsePF2EAnnotations(html, 'it', 10, 6)).toContain('subiscono 8d6');
        expect(parsePF2EAnnotations(html, 'it')).toContain('6d6 (+1d6 all’8° e poi ogni 2 livelli)');
    });

    it('Mago Catartico: le 10 emozioni restano, cade solo il nome dell’archetipo in coda', () => {
        const out = parsePF2EAnnotations(descrizione('feats.it.json', '"dkuY22d3yLUBcqhq"'), 'it');
        for (const emozione of ['Rabbia', 'Stupore', 'Dedizione', 'Paura', 'Odio', 'Gioia', 'Amore', 'Miseria', 'Orgoglio', 'Rimorso']) {
            expect(out).toContain(`<p>${emozione}</p>`);
        }
        expect(out).not.toContain('Mago Catartico');
    });
});
