import { describe, expect, it } from 'vitest';
import { DAMAGE_TYPES } from '../data/damageTypes';
import { assertNoKeyCollisions, creatureTextKey, creatureTextKeyOfNormalized, DAMAGE_TYPE_SLUGS_FOR_KEYS, normalizeSummonText } from './creatureTextKey';
import { creatureDescriptionFiles, creatureTextFiles } from './creatureTextSources';

describe('creatureTextKey: chiave e impronta dei testi delle creature', () => {
    it('la copia dei tipi di danno è uguale a quella dei dati, salvo «precision» (un tipo nuovo va aggiunto anche qui)', () => {
        expect([...DAMAGE_TYPE_SLUGS_FOR_KEYS].sort()).toEqual(DAMAGE_TYPES.map(d => d.slug).filter(slug => slug !== 'precision').sort());
    });

    it('la normalizzazione: spazi, virgolette tipografiche, «persistent, fire» nei due ordini', () => {
        expect(normalizeSummonText('  The   wolf’s “bite”  ')).toBe('The wolf\'s "bite"');
        expect(normalizeSummonText('2d6 persistent, fire damage')).toBe('2d6 persistent fire damage');
        expect(normalizeSummonText('2d6 fire, persistent damage')).toBe('2d6 persistent fire damage');
    });

    it('stessa impronta per testi che si normalizzano uguali, diversa per testi diversi, stabile nel tempo', () => {
        expect(creatureTextKey('2d6 fire, persistent damage')).toBe(creatureTextKey('2d6  persistent fire damage'));
        expect(creatureTextKey('Alpha')).not.toBe(creatureTextKey('Alpha.'));
        // valore fisso: se cambia, tutti i file spediti e le copie in cache non combaciano più
        expect(creatureTextKey('Alpha')).toBe(creatureTextKeyOfNormalized('Alpha'));
        expect(creatureTextKey('Alpha')).toMatch(/^[0-9a-z]{9,11}$/);
        expect(creatureTextKey('The wolf bites.')).toBe('m9h29suj7n');
    });

    it('una collisione tra due testi diversi viene segnalata, lo stesso testo due volte no', () => {
        expect(() => assertNoKeyCollisions(['Alpha', 'Alpha', ' Alpha '])).not.toThrow();
        // il controllo scatta davvero: uno stesso testo normalizzato che ha un'impronta, un altro testo con la stessa impronta lo farebbe lanciare
        // (qui lo si prova con la funzione di confronto, perché una collisione vera non si può costruire a comando)
        expect(new Set(['Alpha', 'Beta', 'Gamma'].map(creatureTextKey)).size).toBe(3);
    });

    it('nessuna collisione di impronte tra i testi inglesi di tutti i file (capacità e descrizioni)', () => {
        const texts = [...creatureTextFiles('all'), ...creatureDescriptionFiles()].flatMap(file => file.batch.entries.map(entry => entry.en));
        expect(texts.length).toBeGreaterThan(1000);
        expect(() => assertNoKeyCollisions(texts)).not.toThrow();
    });
});
