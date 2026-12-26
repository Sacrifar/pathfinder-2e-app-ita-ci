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
import { getEldritchShotOptions, getSelectedEldritchShot, setSelectedEldritchShot, spendEldritchShot } from './eldritchShotStrike';
import { getRestrictedSlotSpells } from './restrictedSlotSpells';
import { getSpellByStoredId } from './spellSlug';
import { getSignatureSpellState } from './signatureSpellRules';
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
/** Aggiunge l'incantesimo al solo libro e lo prepara. */
const presta = (c: Character, nome: string) => prepara(addSpellToEsotericPolymathBook(c, incantesimo(nome)), nome);
const livello = (c: Character, level: number) => prepareCharacterUpdate({ ...c, level });

/** La voce della Dedizione da Bardo, o quella di classe per un Bardo. */
function voce(c: Character) {
    const { entries } = getSpellPrintData(c);
    return entries.find(e => e.id === 'bard' || e.archetype === 'Bard Archetype') ?? entries[0];
}
const stampa = (c: Character, nome: string) => voce(c).ranks.filter(r => r.spells.some(s => s.spell.id === incantesimo(nome))).map(r => r.rank);
const evoca = (c: Character, slug = 'summon-animal') => getSummonSpellSources(c).find(s => s.slug === slug)?.ranks ?? [];
const colpo = (c: Character, nome: string) => getEldritchShotOptions(c).filter(o => o.spellId === incantesimo(nome)).map(o => o.rank);
const posti = (c: Character) => voce(c).ranks.map(r => `${r.knownCount}/${r.knownLimit}`);

describe('distintivi ordinari', () => {
    for (const soloVersione of [false, true]) {
        it(`stampa, Evoca e slot ristretto seguono il grado appreso e il livello (${soloVersione ? 'versione' : 'selettore'})`, () => {
            const id = incantesimo('Summon Animal');
            const c = conDedizione('Fighter', { signatureSpells: [id], knownSpells: soloVersione ? [] : [id],
                spellRanks: soloVersione ? {} : { [id]: 2 }, heightenedSpells: soloVersione ? [{ spellId: id, heightenedLevel: 2 }] : [] });
            const basso = livello(c, 4);
            for (const pg of [c, basso, livello(basso, 8)]) {
                const attivo = pg.level === 8;
                const gradi = attivo ? [1, 2, 3] : [];
                expect.soft(stampa(pg, 'Summon Animal')).toEqual(gradi);
                expect.soft(evoca(pg)).toEqual(gradi);
                expect.soft(hasSummonSpell(pg)).toBe(attivo);
                expect.soft(posti(pg)).toEqual(attivo ? ['0/1', '1/1', '0/1'] : ['0/1']);
                expect.soft(getSignatureSpellState(pg).active).toEqual(attivo ? [id] : []);
                expect.soft(getRestrictedSlotSpells(pg, { source: 'master-summoner', rank: 1, max: 1, used: 0, allowed: [id] },
                    getSpellByStoredId).map(s => s.id)).toEqual(attivo ? [id] : []);
            }
        });
    }

    it('Colpo Mistico offre la Freccia Acida distintiva ai gradi liberi una volta sola', () => {
        const id = incantesimo('Acid Arrow');
        for (const scelte of [
            { knownSpells: [id], spellRanks: {} },
            { knownSpells: [id], spellRanks: { [id]: 3 }, heightenedSpells: [{ spellId: id, heightenedLevel: 3 }] },
            { knownSpells: [], spellRanks: {}, heightenedSpells: [{ spellId: id, heightenedLevel: 3 }] },
        ]) {
            const c = conDedizione('Fighter', { ...scelte, signatureSpells: [id] });
            expect.soft(colpo(c, 'Acid Arrow')).toEqual([2, 3]);
            expect.soft(stampa(c, 'Acid Arrow')).toEqual([2, 3]);
            const scelto = setSelectedEldritchShot(c, `main|${id}@3`);
            expect.soft(getSelectedEldritchShot(scelto)?.parts[0]?.formula).toBe('3d8');
            const dopo = spendEldritchShot(scelto);
            expect.soft(colpo(dopo, 'Acid Arrow')).toEqual([2]);
            expect.soft(dopo.spellcasting!.spellSlots[3].used).toBe(1);
        }
    });

    it.each(['Sorcerer', 'Bard'])('%s senza Dedizione da Bardo mantiene i gradi in stampa e li offre al Colpo', nome => {
        const id = incantesimo('Acid Arrow');
        const c = personaggio(nome, { level: 8, feats: [talento('Eldritch Archer Dedication', 6)] }, pg => ({
            ...pg, spellcasting: { ...pg.spellcasting!, knownSpells: [id], signatureSpells: [id] },
        }));
        const gradi = getSpellPrintData(c).entries[0].ranks.flatMap(r => r.spells.filter(s => s.spell.id === id).map(s => s.rank));
        expect(gradi).toEqual([2, 3, 4]);
        expect(colpo(c, 'Acid Arrow')).toEqual(gradi);
        expect(getSelectedEldritchShot(setSelectedEldritchShot(c, `main|${id}@4`))?.parts[0].formula).toBe('5d8');
    });
});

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
        // Il libro presta solo incantesimi occulti, senza Impossible Polymath
        const c = conDedizione(nomeClasse, { knownSpells: [incantesimo('Soothe')],
            spellRanks: { [incantesimo('Summon Fey')]: 2, [incantesimo('Spiritual Armament')]: 3 } });
        const folletto = presta(c, 'Summon Fey');
        expect.soft(stampa(folletto, 'Summon Fey')).toEqual([1]);
        expect.soft(evoca(folletto, 'summon-fey')).toEqual([1]);
        const armamento = presta(c, 'Spiritual Armament');
        expect.soft(stampa(armamento, 'Spiritual Armament')).toEqual([2]);
        expect(colpo(armamento, 'Spiritual Armament')).toEqual([2]);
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
        expect(posti(presta(c, 'Summon Fey'))).toEqual(['2/2', '0/1', '0/1']);
    });
});

/** Ogni incantesimo si potenzia (Player Core, Heightened Spells), ma solo un distintivo lo fa senza impararne il grado. */
describe('prestiti e concessioni accanto ai distintivi', () => {
    it('Impossible Polymath presta al solo grado base, Supremo Eclettismo a tutti, e senza Arcano sparisce ovunque', () => {
        const bardo = personaggio('Bard', { level: 18, manualSkillTraining: ['Arcana'],
            feats: [talento('Esoteric Polymath', 2), talento('Eldritch Archer Dedication', 6), talento('Impossible Polymath', 18)] });
        // Freccia Acida ed Evoca Elementale sono arcani e primevi, di 2° grado
        for (const [nome, lettore] of [['Acid Arrow', (c: Character) => colpo(c, 'Acid Arrow')],
            ['Summon Elemental', (c: Character) => evoca(c, 'summon-elemental')]] as const) {
            const id = incantesimo(nome);
            const prestito = presta(bardo, nome);
            // Le scelte rimaste da quando era un distintivo potenziato non allargano il prestito
            const residui = { ...prestito, spellcasting: { ...prestito.spellcasting!, signatureSpells: [id],
                spellRanks: { [id]: 4 }, heightenedSpells: [{ spellId: id, heightenedLevel: 5 }] } };
            for (const c of [prestito, residui]) {
                expect.soft(stampa(c, nome), nome).toEqual([2]);
                expect.soft(lettore(c), nome).toEqual([2]);
            }
            const supremo = prepareCharacterUpdate({ ...prestito, level: 20, feats: [...prestito.feats, talento('Ultimate Polymath', 20)] });
            expect.soft(stampa(supremo, nome), nome).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
            expect.soft(lettore(supremo), nome).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
            const sospeso = prepareCharacterUpdate({ ...supremo, manualSkillTraining: [] });
            expect.soft(stampa(sospeso, nome), nome).toEqual([]);
            expect.soft(lettore(sospeso), nome).toEqual([]);
        }
    });

    it('Forma di Animale di Faceless Trickster, già imparata al 3°, si lancia dal 2° e occupa solo il suo posto', () => {
        const id = incantesimo('Animal Form');
        const bardo = personaggio('Bard', { level: 8, feats: [talento('Faceless Trickster', 8)] });
        const imparata = { ...bardo, spellcasting: { ...bardo.spellcasting!, knownSpells: [id], spellRanks: { [id]: 3 } } };
        for (const c of [bardo, imparata]) expect.soft(stampa(c, 'Animal Form')).toEqual([2, 3, 4]);
        expect.soft(posti(bardo)).toEqual(['1/4', '1/4', '0/3', '0/3']);
        expect(posti(imparata)).toEqual(['1/4', '0/3', '1/3', '0/3']);
    });

    it.each(['Fighter', 'Wizard'])('nella Dedizione del %s le forme seguono i suoi slot e il prestito resta al suo grado', nome => {
        const c = personaggio(nome, { level: 16, feats: [...talenti(), talento('Faceless Trickster', 16)] });
        const evocazione = presta(c, 'Summon Fey');
        const armamento = presta(c, 'Spiritual Armament');
        for (const pg of [c, evocazione, armamento]) {
            expect.soft(stampa(pg, 'Pest Form')).toEqual([1, 2, 3]);
            expect.soft(stampa(pg, 'Animal Form')).toEqual([2, 3]);
        }
        expect.soft(stampa(evocazione, 'Summon Fey')).toEqual([1]);
        expect.soft(evoca(evocazione, 'summon-fey')).toEqual([1]);
        expect.soft(stampa(armamento, 'Spiritual Armament')).toEqual([2]);
        expect.soft(colpo(armamento, 'Spiritual Armament')).toEqual([2]);
        // Freccia Acida non è occulta: senza Impossible Polymath non si può preparare
        expect(colpo(presta(c, 'Acid Arrow'), 'Acid Arrow')).toEqual([]);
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
