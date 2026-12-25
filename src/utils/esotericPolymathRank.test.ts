/**
 * Il grado scelto nella Dedizione (`spellRanks`) insieme al libro del Cultore dell'Esoterismo.
 * Player Core, Esoteric Polymath: «If that spell is already in your spell repertoire, you can treat it as an additional signature spell that day.»
 * Player Core, Signature Spells: «If you've learned a signature spell at a higher rank than its minimum, you can also cast all its lower-rank versions».
 */
import { describe, expect, it } from 'vitest';
import { incantesimo, personaggio, talento } from '../pages/personaggioTestUtils';
import type { Character } from '../types/character';
import { getSpells } from '../data';
import { prepareCharacterUpdate } from './characterUpdate';
import { getEldritchShotOptions } from './eldritchShotStrike';
import { addSpellToEsotericPolymathBook, getEsotericPolymathAvailableSpells, setEsotericPolymathDailyPreparation } from './esotericPolymath';
import { getSpellPrintData } from './printSpells';
import { hasSummonSpell } from './sheetTabs';
import { getSummonSpellSources } from './summonSources';

const talenti = () => [talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4), talento('Esoteric Polymath', 6), talento('Eldritch Archer Dedication', 8)];

/** Dedizione da Bardo all'8° (uno slot di 1°, 2° e 3°): Evoca Animale (1°) imparato al 2°, Freccia Acida (2°) imparata al 3°. */
function conDedizione(nomeClasse: 'Fighter' | 'Wizard', scelte: Partial<NonNullable<Character['spellcasting']>> = {}) {
    const libro = {
        knownSpells: [incantesimo('Summon Animal'), incantesimo('Acid Arrow')],
        spellRanks: { [incantesimo('Summon Animal')]: 2, [incantesimo('Acid Arrow')]: 3 }, ...scelte,
    };
    return personaggio(nomeClasse, { level: 8, feats: talenti() }, c => ({ ...c, spellcasting: nomeClasse === 'Fighter'
        ? { ...c.spellcasting!, ...libro }
        : { ...c.spellcasting!, archetypeEntry: { ...c.spellcasting!.archetypeEntry!, ...libro } } }));
}
const prepara = (c: Character, nome: string) => prepareCharacterUpdate(setEsotericPolymathDailyPreparation(c, incantesimo(nome)));
const livello = (c: Character, level: number) => prepareCharacterUpdate({ ...c, level });

const voce = (c: Character) => getSpellPrintData(c).entries.find(e => e.id === 'bard' || e.archetype === 'Bard Archetype')!;
const stampa = (c: Character, nome: string) => voce(c).ranks.filter(r => r.spells.some(s => s.spell.id === incantesimo(nome))).map(r => r.rank);
const evoca = (c: Character) => getSummonSpellSources(c).find(s => s.slug === 'summon-animal')?.ranks ?? [];
const colpo = (c: Character, nome: string) => getEldritchShotOptions(c).filter(o => o.spellId === incantesimo(nome)).map(o => o.rank);
const posti = (c: Character) => voce(c).ranks.map(r => `${r.knownCount}/${r.knownLimit}`);

// La stessa Dedizione nel blocco principale (Guerriero) e nella voce separata (Mago) dà gli stessi gradi
describe.each(['Fighter', 'Wizard'] as const)('grado scelto e libro del Bardo, %s', nomeClasse => {
    it('senza preparazione vale solo il grado scelto', () => {
        const c = conDedizione(nomeClasse);
        expect.soft(stampa(c, 'Summon Animal')).toEqual([2]);
        expect.soft(evoca(c)).toEqual([2]);
        expect.soft(stampa(c, 'Acid Arrow')).toEqual([3]);
        expect(colpo(c, 'Acid Arrow')).toEqual([3]);
    });

    it('preparato dal libro si lancia dal suo grado base in su, e il giorno dopo torna al grado scelto', () => {
        const c = conDedizione(nomeClasse);
        const animale = prepara(c, 'Summon Animal');
        expect.soft(stampa(animale, 'Summon Animal')).toEqual([1, 2, 3]);
        expect.soft(evoca(animale)).toEqual([1, 2, 3]);
        expect.soft(stampa(animale, 'Acid Arrow'), 'l\'altro resta al grado scelto').toEqual([3]);
        const freccia = prepara(c, 'Acid Arrow');
        expect.soft(stampa(freccia, 'Acid Arrow')).toEqual([2, 3]);
        expect.soft(colpo(freccia, 'Acid Arrow')).toEqual([2, 3]);
        expect.soft(evoca(freccia)).toEqual([2]);
        const domani = prepareCharacterUpdate(setEsotericPolymathDailyPreparation(animale, null));
        expect.soft(stampa(domani, 'Summon Animal')).toEqual([2]);
        expect(evoca(domani)).toEqual([2]);
    });

    it('il prestito si lancia al suo grado base anche se resta salvato un vecchio grado scelto', () => {
        const c = conDedizione(nomeClasse, { knownSpells: [incantesimo('Soothe')] });
        const prestito = (nome: string) => prepareCharacterUpdate(setEsotericPolymathDailyPreparation(
            addSpellToEsotericPolymathBook(c, incantesimo(nome)), incantesimo(nome)));
        const animale = prestito('Summon Animal');
        expect.soft(stampa(animale, 'Summon Animal')).toEqual([1]);
        expect.soft(evoca(animale)).toEqual([1]);
        const freccia = prestito('Acid Arrow');
        expect.soft(stampa(freccia, 'Acid Arrow')).toEqual([2]);
        expect(colpo(freccia, 'Acid Arrow')).toEqual([2]);
    });

    it('sotto il grado scelto esce dal libro e la preparazione torna risalendo', () => {
        const id = incantesimo('Summon Animal');
        const alto = prepara(conDedizione(nomeClasse, { knownSpells: [id], spellRanks: { [id]: 3 } }), 'Summon Animal');
        expect.soft(evoca(alto)).toEqual([1, 2, 3]);
        // Al 6° il Cultore è attivo ma la Dedizione ha slot fino al 2°, al 4° manca anche il talento: imparato al 3° non è nel repertorio
        for (const n of [6, 4]) {
            const basso = livello(alto, n);
            expect.soft(getEsotericPolymathAvailableSpells(basso), `${n}°`).toEqual([]);
            expect.soft(stampa(basso, 'Summon Animal'), `${n}°`).toEqual([]);
            expect.soft(evoca(basso), `${n}°`).toEqual([]);
            expect.soft(hasSummonSpell(basso), `${n}°`).toBe(false);
            expect.soft(evoca(livello(basso, 8)), `${n}° → 8°`).toEqual([1, 2, 3]);
        }
    });
});

describe('posti del repertorio sul Guerriero', () => {
    it('il distintivo del giorno occupa solo il posto del grado scelto', () => {
        const c = conDedizione('Fighter', { knownSpells: [incantesimo('Summon Animal')] });
        expect.soft(posti(c)).toEqual(['0/1', '1/1', '0/1']);
        expect(posti(prepara(c, 'Summon Animal'))).toEqual(['0/1', '1/1', '0/1']);
    });

    it('grado scelto e versione appresa allo stesso grado contano una volta', () => {
        const id = incantesimo('Summon Animal');
        const c = conDedizione('Fighter', { knownSpells: [id], heightenedSpells: [{ spellId: id, heightenedLevel: 2 }] });
        for (const pg of [c, prepara(c, 'Summon Animal')]) {
            expect.soft(posti(pg)).toEqual(['0/1', '1/1', '0/1']);
            expect(voce(pg).ranks[1].spells).toHaveLength(1);
        }
    });

    it('il prestito aggiunge il suo posto al grado base', () => {
        const c = conDedizione('Fighter', { knownSpells: [incantesimo('Soothe')] });
        const id = incantesimo('Summon Animal');
        const pg = prepareCharacterUpdate(setEsotericPolymathDailyPreparation(addSpellToEsotericPolymathBook(c, id), id));
        expect(posti(pg)).toEqual(['2/2', '0/1', '0/1']);
    });
});

it('il danno del grado base e dei potenziati parte dall\'incantesimo originale', () => {
    const id = incantesimo('Acid Arrow');
    const base = getSpells().find(s => s.id === id)!;
    const righe = voce(prepara(conDedizione('Fighter'), 'Acid Arrow')).ranks.flatMap(r => r.spells.filter(s => s.spell.id === id));
    expect(righe.map(r => [r.rank, r.baseRank, r.signature])).toEqual([[2, 2, true], [3, 2, true]]);
    expect(righe[0].spell.damage).toBe(base.damage);
});

it('il libro mostra il preparato una volta sola, nel repertorio', () => {
    const righe = getEsotericPolymathAvailableSpells(prepara(conDedizione('Fighter'), 'Summon Animal')).filter(s => s.isDailyPreparation);
    expect(righe.map(s => [s.spell.name, s.isInRepertoire, s.signature])).toEqual([['Summon Animal', true, true]]);
});
