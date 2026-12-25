import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes, ancestries } from '../data';
import { getFeatById, getSpellById, getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { restoreAllSlotUses } from './dormantSlots';
import {
    getAutoPreparedSpells, getSpellMasteryChoices, getSpellMasterySpells, setSignatureSpells, setSpellMasteryChoice, clearSpellMasteryChoice,
    getSpellMasteryCandidates, getInactiveSpellMasteryChoices, getBookSpellIds, resolveSpell, clearSpellMasteryRank,
    type WizardSpellbookEntry,
} from './wizardSpellbook';
import { buildSpellSlugIndex, resolveSpellSlug } from './spellListData';
import { getPreparableSpellIds } from './preparedSlots';
import { buildPrintPage4 } from './printSpellPage';

/**
 * Spell Mastery (Mago, talento di livello 20; Player Core 1, pp. 204-205): «Select any four spells of 9th rank or lower that are in your
 * spellbook; each spell you select must be of a different rank. These spells are automatically prepared when you make your daily preparations,
 * and you gain an extra spell slot for each spell». Modello: scelte in `choices` della voce del talento (id degli incantesimi), uno slot
 * ristretto (`restrictedSlots`, source 'spell-mastery') per incantesimo scelto, al suo rango.
 */
const wizardClassId = classes.find(c => c.name === 'Wizard')!.id;
const human = ancestries.find(a => a.name === 'Human')!.id;

/** Id di incantesimi arcani non rituali, non trucchetti, del rango dato (dai dati). */
const spellIdsOfRank = (rank: number, count = 1): string[] => {
    const found = getSpells().filter(s => s.rank === rank && s.traditions.includes('arcane') && !s.isRitual && !s.traits.includes('cantrip')).map(s => s.id);
    if (found.length < count) throw new Error(`servono ${count} incantesimi arcani di rango ${rank}`);
    return found.slice(0, count);
};
const cantrip = (): string => getSpells().find(s => s.traits.includes('cantrip') && s.traditions.includes('arcane'))!.id;

/** Voce del libro con il rango come lo scriverebbe il codice (puo' essere sbagliato: i curriculum partono da 1). */
const bookEntry = (spellId: string, rank: number, source: WizardSpellbookEntry['source'] = 'learned'): WizardSpellbookEntry => ({ spellId, rank, source });

const masteryFeat = (choices?: string[]): CharacterFeat => ({ featId: 'spell-mastery', level: 20, source: 'class', slotType: 'class', ...(choices ? { choices } : {}) });

const wizard = (opts: { level?: number; choices?: string[]; book?: WizardSpellbookEntry[]; feat?: boolean } = {}): Character => {
    const level = opts.level ?? 20;
    const feats: CharacterFeat[] = opts.feat === false ? [] : [masteryFeat(opts.choices)];
    return recalculateCharacter({
        ...createEmptyCharacter(), ancestryId: human, classId: wizardClassId, level, feats,
        wizardSpellbook: { spells: opts.book ?? [] },
    } as Character);
};

/** Aggiunge incantesimi a `spellcasting.knownSpells`, come fa il pannello Incantesimi per il libro del Mago. */
const withKnown = (c: Character, ids: string[]): Character =>
    recalculateCharacter({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [...(c.spellcasting!.knownSpells ?? []), ...ids] } });

const FOUR = [1, 3, 5, 7].map(r => spellIdsOfRank(r)[0]);
const bookOf = (ids: string[]): WizardSpellbookEntry[] => ids.map(id => bookEntry(id, getSpellById(id)!.rank));
const masterySlots = (c: Character) => (c.spellcasting?.restrictedSlots ?? []).filter(s => s.source === ('spell-mastery' as never));

describe('Spell Mastery: scelte e slot extra', () => {
    it('premessa: i quattro incantesimi dei test hanno ranghi diversi (1, 3, 5, 7) e il talento esiste nei dati', () => {
        expect(FOUR.map(id => getSpellById(id)!.rank)).toEqual([1, 3, 5, 7]);
        expect(getFeatById('spell-mastery')?.rawId).toBeTruthy();
    });

    it('livello 20 con il talento e 4 scelte di ranghi diversi: 4 slot ristretti da 1 al rango dell\'incantesimo, slot normali invariati', () => {
        const withMastery = wizard({ choices: FOUR, book: bookOf(FOUR) });
        const without = wizard({ feat: false, book: bookOf(FOUR) });
        expect(masterySlots(withMastery).map(s => [s.rank, s.max, s.used, s.allowed])).toEqual(FOUR.map((id, i) => [[1, 3, 5, 7][i], 1, 0, [id]]));
        expect(withMastery.spellcasting!.spellSlots).toEqual(without.spellcasting!.spellSlots);
        expect(masterySlots(without)).toEqual([]);
    });

    it('l\'incantesimo si legge con il rango dei dati, non con quello (sbagliato) scritto nel libro: un curriculum con rank 1 di un incantesimo di 3° rango conta come 3°', () => {
        const [rank3] = spellIdsOfRank(3);
        const c = wizard({ choices: [rank3], book: [bookEntry(rank3, 1, 'curriculum')] });
        expect(masterySlots(c).map(s => s.rank)).toEqual([3]);
        expect(getSpellMasterySpells(c).map(e => [e.spellId, e.rank])).toEqual([[rank3, 3]]);
    });

    it('due scelte dello stesso rango: ne conta una sola (l\'ultima salvata)', () => {
        const [a, b] = spellIdsOfRank(3, 2);
        const c = wizard({ choices: [a, b, FOUR[0]], book: bookOf([a, b, FOUR[0]]) });
        expect(masterySlots(c).map(s => [s.rank, s.allowed[0]])).toEqual([[1, FOUR[0]], [3, b]]);
    });

    it('una quinta scelta (di un quinto rango) e\' ignorata', () => {
        const fifth = spellIdsOfRank(9)[0];
        const ids = [...FOUR, fifth];
        const c = wizard({ choices: ids, book: bookOf(ids) });
        expect(masterySlots(c)).toHaveLength(4);
        expect(masterySlots(c).map(s => s.rank)).toEqual([1, 3, 5, 7]);
    });

    it('un trucchetto o un incantesimo fuori dal libro non contano, ma la scelta resta salvata', () => {
        const c0 = cantrip();
        const [outside] = spellIdsOfRank(2);
        const c = wizard({ choices: [c0, outside, FOUR[1]], book: bookOf([c0, FOUR[1]]) });
        expect(masterySlots(c).map(s => s.rank)).toEqual([3]);
        expect(getSpellMasteryChoices(c)).toEqual([c0, outside, FOUR[1]]);
    });

    it('sotto il livello 20, o senza il talento: nessuno slot e nessun preparato; le scelte restano; tornando a 20 gli slot ritornano', () => {
        const book = bookOf(FOUR);
        const at19 = wizard({ level: 19, choices: FOUR, book });
        expect(masterySlots(at19)).toEqual([]);
        expect(getSpellMasterySpells(at19)).toEqual([]);
        expect(getSpellMasteryChoices(at19)).toEqual(FOUR);
        const back = recalculateCharacter({ ...at19, level: 20 });
        expect(masterySlots(back)).toHaveLength(4);
        const noFeat = wizard({ feat: false, choices: FOUR, book });
        expect(masterySlots(noFeat)).toEqual([]);
    });

    it('lanciare consuma lo slot e la spesa sopravvive al ricalcolo; il riposo lo ripristina', () => {
        const c = wizard({ choices: FOUR, book: bookOf(FOUR) });
        const sc = c.spellcasting!;
        const spent = { ...c, spellcasting: { ...sc, restrictedSlots: sc.restrictedSlots!.map(s => (s.source === ('spell-mastery' as never) && s.rank === 3 ? { ...s, used: 1 } : s)) } };
        const again = recalculateCharacter(spent);
        expect(masterySlots(again).map(s => [s.rank, s.used])).toEqual([[1, 0], [3, 1], [5, 0], [7, 0]]);
        const rested = { ...again, spellcasting: restoreAllSlotUses(again.spellcasting!) };
        expect(masterySlots(rested).every(s => s.used === 0)).toBe(true);
    });

    it('preparati in automatico: sono le scelte, non gli incantesimi firma', () => {
        const [sig] = spellIdsOfRank(2);
        const c = setSignatureSpells(wizard({ choices: FOUR, book: bookOf([...FOUR, sig]) }), [sig]);
        expect(getAutoPreparedSpells(c).map(e => e.spellId)).toEqual(FOUR);
        expect(getSpellMasterySpells(c).map(e => e.spellId)).toEqual(FOUR);
    });

    it('il ricalcolo non toglie le scelte salvate sulla voce del talento (invariante del builder)', () => {
        const c = wizard({ choices: FOUR, book: bookOf(FOUR) });
        expect(getSpellMasteryChoices(recalculateCharacter(recalculateCharacter(c)))).toEqual(FOUR);
    });
});

describe('Spell Mastery: candidati e scelte non contate (per la scelta nel modale)', () => {
    it('i candidati sono gli incantesimi del libro di rango 1-9 (rango dai dati), senza trucchetti', () => {
        const [rank3] = spellIdsOfRank(3);
        const c0 = cantrip();
        const c = wizard({ choices: [], book: [bookEntry(rank3, 1, 'curriculum'), bookEntry(c0, 0), bookEntry(FOUR[0], 1)] });
        const candidates = getSpellMasteryCandidates(c);
        expect(Object.keys(candidates).map(Number)).toEqual([1, 3]);
        expect(candidates[3].map(e => e.spellId)).toEqual([rank3]);
        expect(candidates[1].map(e => e.spellId)).toEqual([FOUR[0]]);
    });

    it('le scelte salvate ma non contate: fuori dal libro, stesso rango di una precedente; vuoto senza il talento attivo', () => {
        const [a, b] = spellIdsOfRank(3, 2);
        const [outside] = spellIdsOfRank(2);
        const c = wizard({ choices: [a, b, outside], book: bookOf([a, b]) });
        expect(getInactiveSpellMasteryChoices(c)).toEqual([a, outside]);
        expect(getInactiveSpellMasteryChoices(wizard({ level: 19, choices: [a, b, outside], book: bookOf([a, b]) }))).toEqual([]);
    });
});

describe('Spell Mastery: modifica delle scelte', () => {
    it('setSpellMasteryChoice aggiunge, e una nuova scelta dello stesso rango sostituisce la precedente', () => {
        const [a, b] = spellIdsOfRank(3, 2);
        let c = wizard({ choices: [], book: bookOf([a, b, FOUR[0]]) });
        c = setSpellMasteryChoice(c, a);
        c = setSpellMasteryChoice(c, FOUR[0]);
        expect(getSpellMasteryChoices(c)).toEqual([a, FOUR[0]]);
        c = setSpellMasteryChoice(c, b);
        expect(getSpellMasteryChoices(c)).toEqual([FOUR[0], b]);
        expect(masterySlots(recalculateCharacter(c)).map(s => [s.rank, s.allowed[0]])).toEqual([[1, FOUR[0]], [3, b]]);
    });

    it('un quinto rango non si aggiunge (massimo quattro); si puo\' togliere una scelta', () => {
        const fifth = spellIdsOfRank(9)[0];
        let c = wizard({ choices: FOUR, book: bookOf([...FOUR, fifth]) });
        expect(getSpellMasteryChoices(setSpellMasteryChoice(c, fifth))).toEqual(FOUR);
        c = clearSpellMasteryChoice(c, FOUR[1]);
        expect(getSpellMasteryChoices(c)).toEqual([FOUR[0], FOUR[2], FOUR[3]]);
        expect(getSpellMasteryChoices(setSpellMasteryChoice(c, fifth))).toEqual([FOUR[0], FOUR[2], FOUR[3], fifth]);
    });

    it('senza il talento o fuori dal libro non cambia nulla; un trucchetto non e\' ammesso', () => {
        const [outside] = spellIdsOfRank(2);
        const c = wizard({ choices: [], book: bookOf([FOUR[0]]) });
        expect(getSpellMasteryChoices(setSpellMasteryChoice(c, outside))).toEqual([]);
        const noFeat = wizard({ feat: false, book: bookOf([FOUR[0]]) });
        expect(setSpellMasteryChoice(noFeat, FOUR[0])).toBe(noFeat);
        const c0 = cantrip();
        const withCantrip = wizard({ choices: [], book: [bookEntry(c0, 0)] });
        expect(getSpellMasteryChoices(setSpellMasteryChoice(withCantrip, c0))).toEqual([]);
    });

    it('un incantesimo di rango 10 non e\' ammesso: ne\' candidato, ne\' scelta, ne\' slot (nemmeno con la scelta gia\' salvata)', () => {
        const tenth = getSpells().find(s => s.rank === 10 && !s.isRitual && !s.traits.includes('cantrip'));
        expect(tenth, 'nei dati esiste un incantesimo di rango 10').toBeDefined();
        const c = withKnown(wizard({ choices: [], book: [bookEntry(tenth!.id, 10)] }), [tenth!.id]);
        expect(Object.keys(getSpellMasteryCandidates(c))).toEqual([]);
        expect(setSpellMasteryChoice(c, tenth!.id)).toBe(c);
        const saved = withKnown(wizard({ choices: [tenth!.id], book: [bookEntry(tenth!.id, 10)] }), [tenth!.id]);
        expect(masterySlots(saved)).toEqual([]);
        expect(getInactiveSpellMasteryChoices(saved)).toEqual([tenth!.id]);
    });

    it('un rituale non e\' ammesso: ne\' candidato, ne\' scelta, ne\' slot', () => {
        const ritual = getSpells().find(s => s.isRitual && s.rank >= 1 && s.rank <= 9);
        expect(ritual, 'nei dati esiste un rituale di rango 1-9').toBeDefined();
        const c = wizard({ choices: [], book: [bookEntry(ritual!.id, ritual!.rank)] });
        expect(getSpellMasteryCandidates(c)[ritual!.rank] ?? []).toEqual([]);
        expect(setSpellMasteryChoice(c, ritual!.id)).toBe(c);
        const saved = wizard({ choices: [ritual!.id], book: [bookEntry(ritual!.id, ritual!.rank)] });
        expect(masterySlots(saved)).toEqual([]);
        expect(getInactiveSpellMasteryChoices(saved)).toEqual([ritual!.id]);
    });

    it('anche il talento salvato per _id Foundry riceve le scelte', () => {
        const rawId = getFeatById('spell-mastery')!.rawId!;
        const base = wizard({ choices: [], book: bookOf(FOUR) });
        const c = { ...base, feats: [{ ...masteryFeat(), featId: rawId }] } as Character;
        expect(getSpellMasteryChoices(setSpellMasteryChoice(c, FOUR[0]))).toEqual([FOUR[0]]);
    });
});

describe('Spell Mastery: il libro e\' quello dell\'app (spellcasting.knownSpells + wizardSpellbook)', () => {
    it('un incantesimo aggiunto in knownSpells, come fa il pannello, e\' candidato, si sceglie e da\' lo slot', () => {
        const [a] = spellIdsOfRank(4);
        const c = withKnown(wizard({ choices: [], book: [] }), [a]);
        expect(c.wizardSpellbook?.spells).toEqual([]);
        expect(getSpellMasteryCandidates(c)[4]?.map(e => e.spellId)).toEqual([a]);
        const picked = recalculateCharacter(setSpellMasteryChoice(c, a));
        expect(getSpellMasteryChoices(picked)).toEqual([a]);
        expect(masterySlots(picked).map(s => [s.rank, s.max, s.allowed])).toEqual([[4, 1, [a]]]);
    });

    it('la stessa fonte dell\'app: tutto cio\' che si puo\' preparare dal libro e\' candidato (salvo trucchetti, rituali, rango 10)', () => {
        const [a] = spellIdsOfRank(2);
        const [b] = spellIdsOfRank(6);
        const c = withKnown(wizard({ choices: [], book: bookOf([b]) }), [a]);
        expect(getBookSpellIds(c).sort()).toEqual([a, b].sort());
        expect(getPreparableSpellIds(c).sort()).toEqual(getBookSpellIds(c).sort());
        const candidates = Object.values(getSpellMasteryCandidates(c)).flat().map(e => e.spellId).sort();
        expect(candidates).toEqual([a, b].sort());
    });

    it('knownSpells puo\' tenere lo slug del nome: stesso incantesimo, una sola volta, scelta salvata con l\'id canonico', () => {
        const spell = getSpellById(spellIdsOfRank(4)[0])!;
        const slug = spell.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        // lo stesso risolutore del pannello Incantesimi (resolveSpellSlug sull'indice di tutti gli incantesimi)
        expect(resolveSpell(slug)).toBe(resolveSpellSlug(buildSpellSlugIndex(getSpells()), slug));
        expect(resolveSpell(slug)).toBeDefined();
        const c = withKnown(wizard({ choices: [], book: bookOf([spell.id]) }), [slug]);
        expect(getSpellMasteryCandidates(c)[4]?.map(e => e.spellId)).toEqual([spell.id]);
        const picked = setSpellMasteryChoice(c, slug);
        expect(getSpellMasteryChoices(picked)).toEqual([spell.id]);
    });
});

describe('Spell Mastery: scelte che non sono piu\' nel libro (orfane)', () => {
    it('un\'orfana non conta per il tetto di quattro: con tre scelte vere e un\'orfana si puo\' ancora aggiungere la quarta', () => {
        const [orphan] = spellIdsOfRank(2);
        let c = wizard({ choices: [orphan, FOUR[0], FOUR[1], FOUR[2]], book: bookOf(FOUR) });
        expect(masterySlots(c).map(s => s.rank)).toEqual([1, 3, 5]);
        c = setSpellMasteryChoice(c, FOUR[3]);
        expect(getSpellMasteryChoices(c)).toEqual([orphan, FOUR[0], FOUR[1], FOUR[2], FOUR[3]]);
        expect(masterySlots(recalculateCharacter(c)).map(s => s.rank)).toEqual([1, 3, 5, 7]);
    });

    it('un\'orfana non occupa il rango: scegliere un incantesimo di quel rango non la cancella e non viene rifiutato', () => {
        const [inBook] = spellIdsOfRank(3);
        const orphan = spellIdsOfRank(3, 2)[1];
        const c = setSpellMasteryChoice(wizard({ choices: [orphan], book: bookOf([inBook]) }), inBook);
        expect(getSpellMasteryChoices(c)).toEqual([orphan, inBook]);
        expect(masterySlots(recalculateCharacter(c)).map(s => [s.rank, s.allowed[0]])).toEqual([[3, inBook]]);
        expect(getInactiveSpellMasteryChoices(c)).toEqual([orphan]);
    });

    it('A scelta, A esce dal libro, B (stesso rango) scelta, A rientra: vince B (l\'ultima), A resta tra le non contate', () => {
        const [a, b] = spellIdsOfRank(3, 2);
        // A scelta e nel libro
        let c = setSpellMasteryChoice(wizard({ choices: [], book: bookOf([a, b]) }), a);
        // A esce dal libro, si sceglie B
        c = recalculateCharacter({ ...c, wizardSpellbook: { spells: bookOf([b]) } });
        c = setSpellMasteryChoice(c, b);
        expect(getSpellMasteryChoices(c)).toEqual([a, b]);
        // A rientra nel libro
        c = recalculateCharacter({ ...c, wizardSpellbook: { spells: bookOf([a, b]) } });
        expect(masterySlots(c).map(s => [s.rank, s.allowed[0]])).toEqual([[3, b]]);
        expect(getInactiveSpellMasteryChoices(c)).toEqual([a]);
    });

    it('«— nessuno —» (clearSpellMasteryRank) svuota il rango: toglie la scelta attiva e quelle piu\' vecchie dello stesso rango, nessuna subentra', () => {
        const [a, b] = spellIdsOfRank(3, 2);
        const outsideOtherRank = spellIdsOfRank(2)[0];
        let c = wizard({ choices: [a, outsideOtherRank, b, FOUR[0]], book: bookOf([a, b, FOUR[0]]) });
        expect(masterySlots(c).map(s => [s.rank, s.allowed[0]])).toEqual([[1, FOUR[0]], [3, b]]);
        c = recalculateCharacter(clearSpellMasteryRank(c, 3));
        expect(getSpellMasteryChoices(c)).toEqual([outsideOtherRank, FOUR[0]]);
        expect(masterySlots(c).map(s => s.rank)).toEqual([1]);
        expect(getInactiveSpellMasteryChoices(c)).toEqual([outsideOtherRank]);
        expect(clearSpellMasteryRank(c, 3)).toBe(c);
    });

    it('si toglie con clearSpellMasteryChoice anche se non e\' piu\' nel libro (e il resto resta)', () => {
        const [orphan] = spellIdsOfRank(2);
        const c = wizard({ choices: [orphan, FOUR[0]], book: bookOf([FOUR[0]]) });
        expect(getInactiveSpellMasteryChoices(c)).toEqual([orphan]);
        const cleared = clearSpellMasteryChoice(c, orphan);
        expect(getSpellMasteryChoices(cleared)).toEqual([FOUR[0]]);
        expect(getInactiveSpellMasteryChoices(cleared)).toEqual([]);
        expect(clearSpellMasteryChoice(cleared, orphan)).toBe(cleared);
    });

    it('una scelta che esce dal libro (incantesimo tolto) smette di dare lo slot ma resta salvata; rimessa nel libro, lo slot torna', () => {
        const c = wizard({ choices: FOUR, book: bookOf(FOUR) });
        const without = recalculateCharacter({ ...c, wizardSpellbook: { spells: bookOf(FOUR.slice(1)) } });
        expect(masterySlots(without).map(s => s.rank)).toEqual([3, 5, 7]);
        expect(getSpellMasteryChoices(without)).toEqual(FOUR);
        const back = recalculateCharacter({ ...without, wizardSpellbook: { spells: bookOf(FOUR) } });
        expect(masterySlots(back).map(s => s.rank)).toEqual([1, 3, 5, 7]);
    });
});

describe('Spell Mastery: slot spesi', () => {
    const spend = (c: Character, rank: number): Character => {
        const sc = c.spellcasting!;
        return { ...c, spellcasting: { ...sc, restrictedSlots: sc.restrictedSlots!.map(s => (s.source === ('spell-mastery' as never) && s.rank === rank ? { ...s, used: 1 } : s)) } };
    };

    it('20 -> 19 -> 20 con uno slot gia\' speso: lo slot torna speso (non si ricarica scendendo di livello)', () => {
        const c = spend(wizard({ choices: FOUR, book: bookOf(FOUR) }), 5);
        const at19 = recalculateCharacter({ ...c, level: 19 });
        expect(masterySlots(at19)).toEqual([]);
        const back = recalculateCharacter({ ...at19, level: 20 });
        expect(masterySlots(back).map(s => [s.rank, s.used])).toEqual([[1, 0], [3, 0], [5, 1], [7, 0]]);
    });

    it('con una sola scelta, cambiarla con un incantesimo di un altro rango dopo averla lanciata: il nuovo slot non risulta speso', () => {
        const [low, high] = [FOUR[1], FOUR[2]]; // ranghi 3 e 5
        let c = spend(wizard({ choices: [low], book: bookOf([low, high]) }), 3);
        expect(masterySlots(c).map(s => [s.rank, s.used])).toEqual([[3, 1]]);
        c = recalculateCharacter(setSpellMasteryChoice(clearSpellMasteryChoice(c, low), high));
        expect(masterySlots(c).map(s => [s.rank, s.used])).toEqual([[5, 0]]);
    });

    it('sostituire la scelta con un altro incantesimo dello stesso rango mantiene lo slot (stesso rango, stessa chiave)', () => {
        const [a, b] = spellIdsOfRank(3, 2);
        let c = spend(wizard({ choices: [a], book: bookOf([a, b]) }), 3);
        c = recalculateCharacter(setSpellMasteryChoice(c, b));
        expect(masterySlots(c).map(s => [s.rank, s.used, s.allowed[0]])).toEqual([[3, 1, b]]);
    });
});

describe('Spell Mastery: stampa (pagina 4)', () => {
    it('la riga dello slot porta l\'etichetta dell\'incantesimo, non il suo ID Foundry (risolta in un punto solo)', () => {
        const c = wizard({ choices: [FOUR[1]], book: bookOf([FOUR[1]]) });
        const page = buildPrintPage4(c, 'en');
        expect(page).not.toBeNull();
        const lines = page!.columns.columns.flat().filter((l): l is Extract<typeof l, { kind: 'restricted' }> => l.kind === 'restricted' && l.source === 'spell-mastery');
        expect(lines).toHaveLength(1);
        expect(lines[0].allowed).toEqual([getSpellById(FOUR[1])!.name]);
        expect(lines[0].allowed[0]).not.toBe(FOUR[1]);
    });
});
