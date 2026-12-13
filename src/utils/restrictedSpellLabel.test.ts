import { describe, expect, it } from 'vitest';
import { getSpellById, getSpells } from '../data/pf2e-loader';
import { restrictedSpellLabel } from './restrictedSpellLabel';
import { makePrintTranslator } from './printSheet';

/**
 * Etichetta di uno degli incantesimi ammessi in uno slot ristretto (`RestrictedSlot.allowed`): puo' essere uno slug con la sua chiave
 * `spells.restricted.<slug>` (Heal, Harm, Summon Undead…) oppure l'ID Foundry di un incantesimo (Gifted Power dell'Oracolo, Spell Mastery
 * del Mago). Condivisa dal pannello Incantesimi e dalla pagina 4 della stampa.
 */
describe('restrictedSpellLabel', () => {
    it('uno slug del nome senza chiave (Raise Dead, Bane del Battle Creed, incantesimi dello Psichico) diventa il nome dell\'incantesimo', () => {
        const tNone = (key: string) => key;
        expect(restrictedSpellLabel('raise-dead', tNone, 'en')).toBe('Raise Dead');
        expect(restrictedSpellLabel('bane', tNone, 'en')).toBe('Bane');
    });

    const tIt = makePrintTranslator('it');
    const tEn = makePrintTranslator('en');
    const withItalianName = getSpells().find(s => s.nameIt && s.nameIt !== s.name)!;

    it('premessa: l\'incantesimo di prova ha un nome italiano diverso e un ID che non e\' una chiave di traduzione', () => {
        expect(getSpellById(withItalianName.id)).toBe(withItalianName);
        expect(tIt(`spells.restricted.${withItalianName.id}`)).toBe(`spells.restricted.${withItalianName.id}`);
    });

    it('slug con chiave di traduzione: l\'etichetta tradotta (non l\'ID)', () => {
        expect(restrictedSpellLabel('heal', tIt, 'it')).toBe('Guarigione');
        expect(restrictedSpellLabel('harm', tIt, 'it')).toBe('Danno');
        expect(restrictedSpellLabel('heal', tEn, 'en')).toBe('Heal');
    });

    it('ID Foundry di un incantesimo: il nome localizzato (italiano se c\'e\', altrimenti inglese)', () => {
        expect(restrictedSpellLabel(withItalianName.id, tIt, 'it')).toBe(withItalianName.nameIt);
        expect(restrictedSpellLabel(withItalianName.id, tEn, 'en')).toBe(withItalianName.name);
    });

    it('valore sconosciuto: restituito com\'e\', senza errori', () => {
        expect(restrictedSpellLabel('non-esiste-xyz', tIt, 'it')).toBe('non-esiste-xyz');
        expect(restrictedSpellLabel('', tIt, 'it')).toBe('');
    });

    it('la lingua e\' facoltativa (default inglese)', () => {
        expect(restrictedSpellLabel(withItalianName.id, tEn)).toBe(withItalianName.name);
    });
});
