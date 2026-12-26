/**
 * Due nomi che avevano più rese italiane:
 * - Healing Potion = «Pozione Guaritrice» (nome dell'oggetto in equipment.it.json, wiki del Remaster, lotto 5), mai «Pozione Curativa», «di Cura» o «di Guarigione»;
 * - Bound in Death = «Legato nella Morte», sia per l'incantesimo sia per la capacità omonima delle creature.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import equipmentIt from './equipment.it.json';
import spellsIt from './spells.it.json';
import bestiaryNames from './creatures-bestiary-texts/lotto-1.it.json';

const SRC = resolve(__dirname, '../..');
const SKIPPED_DIRS = new Set(['pf2e', 'generated', 'module', 'scripts', 'util']);

/** Ogni sorgente con testi italiani: dati e dizionari, senza i dati inglesi di Foundry e senza i test. */
function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const path = resolve(dir, entry.name);
        if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : sources(path);
        return /\.(json|tsx?)$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
    });
}

function matches(pattern: RegExp): string[] {
    return [...sources(resolve(SRC, 'data')), ...sources(resolve(SRC, 'i18n'))].flatMap(file => {
        const text = readFileSync(file, 'utf8');
        return [...text.matchAll(pattern)].map(m => `${file.slice(SRC.length + 1)}: …${text.slice(Math.max(0, m.index - 40), m.index + 50)}…`);
    });
}

describe('Healing Potion in italiano', () => {
    it('mai «pozione di cura / di guarigione / curativa», neanche con il grado in mezzo', () => {
        const other = /(?<!\p{L})pozion[ei](?:\s+(?:minor[ei]|inferior[ei]|moderat[ae]|superior[ei]|maggior[ei]))?\s+(?:di\s+(?:cura|guarigione)|della\s+guarigione|curativ[ae])(?!\p{L})/giu;
        expect(matches(other), 'il nome dell\'oggetto è «Pozione Guaritrice»').toEqual([]);
    });

    it('i cinque gradi dell\'oggetto si chiamano «Pozione Guaritrice»', () => {
        const names = equipmentIt.names as Record<string, string>;
        for (const grade of ['Minor', 'Lesser', 'Moderate', 'Greater', 'Major']) {
            expect(names[`Healing Potion (${grade})`]).toMatch(/^Pozione Guaritrice \(/);
        }
    });
});

describe('Bound in Death in italiano', () => {
    it('incantesimo e capacità delle creature hanno lo stesso nome', () => {
        expect((spellsIt.names as Record<string, string>)['Bound in Death']).toBe('Legato nella Morte');
        expect((bestiaryNames.names as Record<string, string>)['Bound in Death']).toBe('Legato nella Morte');
    });

    it('nessun\'altra resa in tutti i testi', () => {
        expect(matches(/vincolat[oiae] nella morte/giu), 'scrivi «Legato nella Morte»').toEqual([]);
    });

    it('nella sua descrizione l\'incantesimo si cita con le maiuscole', () => {
        const description = (spellsIt.descriptions as Record<string, string>).B0Ng2VlhEJMuUXUH;
        expect(description.match(/legato nella morte/giu)).toEqual(['Legato nella Morte', 'Legato nella Morte', 'Legato nella Morte']);
    });
});
