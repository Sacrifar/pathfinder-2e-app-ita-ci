import { describe, expect, it } from 'vitest';
import { getWeapons } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { cleanAndParseDescription, parseDamageAnnotation } from './pf2eAnnotationParser';
import { withWeaponDice } from './weaponDiceText';

/** QA n257 FL1: il veleno persistente del Fucile Ragno è 1d4 + il numero di dadi di danno dell'arma. */
describe('@item.system.damage.dice', () => {
    const gun = (name = 'Spider Gun') => getWeapons().find(w => w.name === name)!;
    const shown = (name: string, strikingRune: string | undefined, language: 'en' | 'it') => {
        const weapon = gun(name);
        const entry = { id: weapon.id, name, runes: strikingRune ? { strikingRune } : undefined } as unknown as EquippedItem;
        const character: Character = { ...createEmptyCharacter(), level: 20 };
        return cleanAndParseDescription(withWeaponDice(weapon.rawDescription!, character, weapon, entry), language, 20);
    };

    it.each([
        ['Spider Gun', 'striking', '1d4+2'],
        ['Spider Gun', 'greaterStriking', '1d4+3'],
        ['Spider Gun', 'majorStriking', '1d4+4'],
        ['Spider Gun (Major)', undefined, '1d4+3'],
    ])('arma dello zaino %s, runa %s: %s', (name, rune, formula) => {
        expect(shown(name, rune, 'en')).toContain(`damage equal to ${formula}.`);
        expect(shown(name, rune, 'it')).toContain(formula);
    });

    // QA n258 basso 6: «persistent poison damage equal to …» non ripete il tipo dopo la formula
    it('la frase inglese non ripete «persistent poison», l’italiana resta giusta', () => {
        expect(shown('Spider Gun', 'striking', 'en')).toContain('they take persistent poison damage equal to 1d4+2. A spider gun');
        expect(cleanAndParseDescription(gun().rawDescription!, 'en')).toContain('they take persistent poison damage equal to (1d4 + 1 per weapon damage die). A spider gun');
        expect(gun().description).toContain('persistent poison damage equal to (1d4 + 1 per weapon damage die). A spider gun');
        expect(shown('Spider Gun', 'striking', 'it')).not.toMatch(/da veleno[^.]*da veleno/);
    });

    it('senza l’oggetto (Sfoglia) il termine è detto a parole', () => {
        const content = '(1d4+@item.system.damage.dice)[persistent,poison]';
        expect(parseDamageAnnotation(content, 'it')).toContain("(1d4 + 1 per dado di danno dell'arma)");
        expect(cleanAndParseDescription(`@Damage[${content}] danni`, 'it')).toBe("(1d4 + 1 per dado di danno dell'arma) danni persistenti da veleno");
    });
});
