/**
 * I tiri letti dal testo di un incantesimo risolvono `@item.rank` / `@item.level` col rango del lancio (prima uscivano come
 * «(@item.rank)d10» o «3*@item.level»). Scansione di tutti gli incantesimi senza danno nel dato.
 */
import { describe, expect, it } from 'vitest';
import { getSpells } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import { spellDescriptionRolls } from './spellDescriptionDamage';

describe('tiri dal testo: il rango è sempre risolto', () => {
    const character = { ...createEmptyCharacter(), level: 17 };
    const withTags = () => getSpells().filter(s => !s.damage && /@Damage\[/.test(s.rawDescription ?? ''));
    const formulas = (description: string, rank?: number) => spellDescriptionRolls(description, character, { rank }).map(r => r.damage);

    it('nessun riferimento `@item` resta nel tiro, per nessun incantesimo', () => {
        const spells = withTags();
        expect(spells.length).toBeGreaterThan(50);
        const unresolved = spells.map(s => [s.name, formulas(s.rawDescription!, 9).join(' | ')] as const)
            .filter(([, formula]) => formula.includes('@'));
        expect(unresolved).toEqual([]);
    });

    it('risolvere il rango non cambia i tiri degli incantesimi che non lo nominano (né hanno valori «Heightened (Nth)»)', () => {
        const changed = withTags().filter(s => !/@item\./.test(s.rawDescription!) && !/Heightened \(\d/.test(s.rawDescription!))
            .filter(s => formulas(s.rawDescription!, 9).join() !== formulas(s.rawDescription!).join())
            .map(s => s.name);
        expect(changed).toEqual([]);
    });
});
