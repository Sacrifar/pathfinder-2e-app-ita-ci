/**
 * Classe Doppia nella stampa: la seconda classe incantatrice ha la sua voce (numeri della proiezione, come la sotto-linguetta del
 * pannello) e le due voci di classe portano il nome della classe.
 */
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getSpellPrintData } from './printSpells';
import { buildPrintPage4 } from './printSpellPage';
import { getSpellcastingStats } from './spellStats';
import { secondaryClassView } from './secondaryClassView';
import { makePrintTranslator } from './printSheet';
import { PrintPage4 } from '../components/print/PrintPage4';

function dual(first: string, second: string | undefined, level: number): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `pg-${first}-${second}`, level, classId: getClassIdByName(first)!, secondaryClassId: second ? getClassIdByName(second) : undefined,
        variantRules: { ...c.variantRules, dualClass: !!second },
    }));
}

describe('stampa degli incantesimi con la Classe Doppia', () => {
    it('Mago + Chierico: due voci di classe, ognuna con il suo nome e i suoi numeri', () => {
        const c = dual('Wizard', 'Cleric', 5);
        const entries = getSpellPrintData(c).entries.filter(e => e.kind === 'class' || e.kind === 'secondaryClass');
        expect(entries.map(e => [e.id, e.kind, e.className, e.tradition])).toEqual([
            ['class', 'class', 'Wizard', 'arcane'],
            ['secondary-class', 'secondaryClass', 'Cleric', 'divine'],
        ]);
        const secondStats = getSpellcastingStats(secondaryClassView(c)!);
        expect(entries[1].stats.spellDC).toBe(secondStats.spellDC);
        expect(entries[1].keyAbility).toBe('wis');
        expect(entries[1].ranks.map(r => r.rank)).toEqual([1, 2, 3]);
        expect(entries[1].ranks[0].preparedSlots?.length).toBe(c.secondarySpellcasting?.spellSlots[1]?.max);
    });

    it('Guerriero + Mago: una sola voce, quella della seconda classe', () => {
        const entries = getSpellPrintData(dual('Fighter', 'Wizard', 3)).entries;
        expect(entries.map(e => [e.kind, e.className, e.tradition])).toEqual([['secondaryClass', 'Wizard', 'arcane']]);
    });

    it('senza Classe Doppia la voce di classe resta senza nome, come prima', () => {
        const entries = getSpellPrintData(dual('Wizard', undefined, 3)).entries;
        expect(entries).toHaveLength(1);
        expect(entries[0].className).toBeUndefined();
    });

    it('la pagina stampata intitola le voci con il nome italiano della classe', () => {
        const page = buildPrintPage4(dual('Wizard', 'Cleric', 5), 'it')!;
        const html = renderToStaticMarkup(<PrintPage4 data={page} subtitle="" t={makePrintTranslator('it')} />);
        const titles = [...html.matchAll(/class="ps-sp-entry-title">([^<]*)</g)].map(m => m[1]);
        expect(titles[0]).toMatch(/^Mago · /);
        expect(titles[1]).toMatch(/^Chierico · /);
    });
});
