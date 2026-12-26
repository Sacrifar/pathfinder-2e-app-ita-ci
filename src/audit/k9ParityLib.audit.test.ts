/** Prove degli strumenti dell'audit K9: se le forme canoniche o il cricchetto si rompono, l'audit non deve poter restare verde per sbaglio */
import { describe, expect, it, vi } from 'vitest';
import type { Character } from '../types';
import { classes } from '../data';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { localizeSpellDamage } from '../utils/spellText';
import { buildPrintPage1 } from '../utils/printSheet';
import { buildPrintPage4 } from '../utils/printSpellPage';
import { getStrikeRows } from '../utils/printStrikes';
import { generateStatBlock } from '../utils/statBlock';
import { recalculateCharacter } from '../utils/characterRecalculator';
import {
    CANONICAL_TYPES, Collector, canonicalType, changedCases, classifyFindings, damageCellBranch, loadFixtureSubjects, pairDecl, parseTypedDamageText, sumOfFormula, sumText, totalOf, typedText, type Finding,
} from './k9ParityLib';
import { K9_EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './k9Parity.known';
import { EXT_EXCEPTIONS, EXT_KNOWN, EXT_KNOWN_CASES } from './k9Ext.known';

/** Riga nota di esempio per le prove del cricchetto (l'elenco vero puo' essere vuoto) */
const SAMPLE_BUG = { id: 'K9-S', family: 'physical' as const, severity: 'media' as const, description: 'esempio', matches: (f: Finding) => f.pair === 'taglia:desktop↔stampa' };

const finding = (over: Partial<Finding>): Finding =>({ family: 'strikes', pair: 'colpi:tipo di danno carta↔tiro', subject: 's', variant: 'base', item: 'i', shown: 'slashing', used: 'bludgeoning', ...over });

describe('audit K9: strumenti', () => {
    it('il testo della scheda e il titolo in italiano si leggono nella stessa forma canonica', () => {
        const card = parseTypedDamageText('2d8+7 tagliente +2 precisione +1d6 fuoco');
        expect(typedText(card)).toBe('1d6 fire | 2 precision | 2d8 + 7 slashing');
        expect(sumText(totalOf(card))).toBe('1d6 + 2d8 + 9');
        expect(sumText(sumOfFormula('2d8 + 7+1d6+2'))).toBe('1d6 + 2d8 + 9');
        expect(typedText(parseTypedDamageText('1d4-1 slashing 2 persistent bleed'))).toBe('2 persistent bleed | 1d4 + -1 slashing');
    });

    it('cella del danno: il pulsante di guarigione prende il ramo prima del «·», quello di danno il ramo dopo; un ramo solo vale intero', () => {
        const two = 'Cura: 1d8 vitalità (+8 guarigione) · Danni: 1d8+1 spirituale';
        expect(damageCellBranch(two, true)).toBe('1d8 vitalità (+8 guarigione)');
        expect(damageCellBranch(two, false)).toBe('1d8+1 spirituale');
        expect(damageCellBranch('1d8 vitalità · Danni: 1d8+1 vitalità', true)).toBe('1d8 vitalità');
        expect(damageCellBranch('Guarigione: 1d10+4', true)).toBe('1d10+4');
        expect(damageCellBranch('Danni: 7d6 fuoco', false)).toBe('7d6 fuoco');
        expect(damageCellBranch('1d8 vitalità (+8: guarigione)', true)).toBe('1d8 vitalità (+8: guarigione)');
        expect(damageCellBranch('Guarigione: 4d10+16 · Danni: 8d6 fuoco / 4d6 mentale', false)).toBe('8d6 fuoco');
        expect(damageCellBranch('Danni: 2d6 / 1d6 persistente', false)).toBe('2d6 persistente');
    });

    it('ogni tipo di danno, tradotto come lo traduce la scheda, torna al tipo canonico', () => {
        for (const type of CANONICAL_TYPES) expect(canonicalType(localizeSpellDamage(type, 'it')), type).toBe(type);
    });

    it('il caso di B735 (carta e tiro con due tipi diversi) non e\' coperto da nessuna riga nota ne\' da un\'eccezione: l\'audit diventa rosso', () => {
        const r = classifyFindings('strikes', [finding({})], KNOWN_BUGS, K9_EXCEPTIONS);
        expect(r.unclassified).toHaveLength(1);
    });

    it('i riconoscitori stretti non coprono un errore diverso sulla stessa coppia', () => {
        // i dadi di un altro tipo non nominati nel titolo (K9-01, K9-09, corretti) tornerebbero scoperti: l'audit diventa rosso
        const noRune = finding({ pair: 'colpi:altri tipi carta↔tiro', shown: '1d6 fire', used: '' });
        expect(classifyFindings('strikes', [noRune], KNOWN_BUGS, K9_EXCEPTIONS).unclassified).toHaveLength(1);
        // K9-04 (corretto): una stampa che torna a scrivere un'altra taglia resta scoperta
        expect(classifyFindings('physical', [finding({ family: 'physical', pair: 'taglia:desktop↔stampa', shown: 'Piccolo', used: 'Medio' })], KNOWN_BUGS, K9_EXCEPTIONS).unclassified).toHaveLength(1);
    });

    it('una riga nota che non copre piu\' niente e\' segnalata (difetto corretto: togliere la riga)', () => {
        const r = classifyFindings('physical', [], [SAMPLE_BUG], []);
        expect(r.staleKnown.map(s => s.split(':')[0])).toEqual([SAMPLE_BUG.id]);
    });

    it('modalita\' normale: solo una riga marcata «solo nel giro completo» puo\' restare senza occorrenze; nel giro completo conta anche quella', () => {
        const never = { family: 'physical' as const, id: 'K9-X', severity: 'bassa' as const, description: 'solo completo', matches: () => false, fullOnly: 'il campione non ha il soggetto' };
        const unseen = { ...never, id: 'K9-Y', description: 'non vista', fullOnly: undefined };
        expect(classifyFindings('physical', [], [never, unseen], [], false).staleKnown).toEqual(['K9-Y: non vista']);
        expect(classifyFindings('physical', [], [never, unseen], [], true).staleKnown).toEqual(['K9-X: solo completo', 'K9-Y: non vista']);
        const exception = { id: 'K9-EX', family: 'physical' as const, reason: 'voluta, solo completo', matches: () => false, fullOnly: 'campione' };
        expect(classifyFindings('physical', [], [], [exception], false).staleExceptions).toEqual([]);
        expect(classifyFindings('physical', [], [], [exception], true).staleExceptions).toEqual(['voluta, solo completo']);
    });

    it('oggi ogni riga nota ha un testimone nel campione della modalita\' normale', () => {
        expect([...KNOWN_BUGS, ...K9_EXCEPTIONS].filter(e => e.fullOnly)).toEqual([]);
    });

    it('un elenco di coppie incompleto o un campione che ne salta una si vedono', () => {
        const c = new Collector('shield');
        c.same('1', '1', { pair: 'a', subject: 's', variant: 'base', item: 'i' });
        expect(c.pairCoverage([pairDecl('a', 'guardia', ''), pairDecl('b', 'guardia', '')])).toEqual({ missing: ['b'], undeclared: [] });
        expect(c.pairCoverage([])).toEqual({ missing: [], undeclared: ['a'] });
        expect(c.byKind([pairDecl('a', 'discrimina', '')])).toEqual({ discrimina: 1, guardia: 0, identita: 0, altro: 0 });
    });

    // la prova del cricchetto sul numero di casi, con una riga di esempio: lo stesso difetto su un soggetto in piu' non passa in silenzio
    it('un caso in piu\' sotto una riga nota e\' rosso; un caso in meno anche; il numero giusto no', () => {
        const medium = (subject: string) => finding({ family: 'physical', pair: 'taglia:desktop↔stampa', subject, shown: 'Piccolo', used: 'Medio' });
        const run = (n: number) => classifyFindings('physical', Array.from({ length: n }, (_, i) => medium(`s${i}`)), [SAMPLE_BUG], [], false);
        const cases = { [SAMPLE_BUG.id]: { normale: 3, completa: 16 } };
        expect(changedCases(run(3), cases, false)).toEqual([]);
        const more = run(4);
        expect(more.unclassified, 'il caso in piu\' lo riconosce la riga nota: lo vede solo il conteggio').toEqual([]);
        expect(changedCases(more, cases, false).join()).toContain(`${SAMPLE_BUG.id}: 4 casi, in KNOWN_CASES 3 (modalita' normale)`);
        expect(changedCases(run(2), cases, false)).toHaveLength(1);
        // nel giro completo vale l'altro numero
        expect(changedCases(run(16), cases, true)).toEqual([]);
    });

    it('ogni riga nota ed eccezione ha il suo numero di casi, e viceversa', () => {
        for (const [cases, entries] of [[KNOWN_CASES, [...KNOWN_BUGS, ...K9_EXCEPTIONS]], [EXT_KNOWN_CASES, [...EXT_KNOWN, ...EXT_EXCEPTIONS]]] as const) {
            expect(Object.keys(cases).sort()).toEqual(entries.map(e => e.id).sort());
            for (const [id, n] of Object.entries(cases)) expect(n.completa >= n.normale && n.normale > 0, id).toBe(true);
        }
    });

    // dal coordinatore: il ricalcolo scrive nel libro degli incantesimi `dateAdded: new Date()`. K9 non confronta due stati della scheda (legge due
    // uscite dallo stesso oggetto), e comunque le uscite che legge non dipendono dall'ora del ricalcolo
    it('lo stesso ricalcolo fatto in due momenti diversi da\' le stesse uscite lette da K9 (schede dei Maghi)', () => {
        const wizard = classes.find(c => c.name === 'Wizard')!.id;
        const wizards = loadFixtureSubjects().subjects.filter(s => s.classId === wizard);
        expect(wizards.length).toBeGreaterThan(5);
        // la data la scrive il ricalcolo quando il Mago ha una scuola arcana (aggiunge il curriculum al libro): nessuna fixture ne ha una, si sceglie qui
        const schools = getSpecializationsForClass(wizard).flatMap(type => type.options);
        const withSchool = (c: Character, school: string): Character => ({ ...c, classSpecializationId: school, wizardSpellbook: undefined });
        const school = schools.find(o => recalculateCharacter(withSchool(wizards[0].build(), o.id)).wizardSpellbook?.spells.some(e => e.dateAdded))?.id;
        expect(school, 'nessuna scuola che riempia il libro con una data: la prova non proverebbe niente').toBeDefined();
        let changedState = 0;
        const read = (c: Character) => JSON.stringify({
            page1: buildPrintPage1(c, 'it'), page4: buildPrintPage4(c, 'it'), strikes: getStrikeRows(c, { language: 'it' }), block: generateStatBlock(c),
        });
        const built = wizards.map(s => ({ name: s.name, character: s.build() }));
        vi.useFakeTimers();
        try {
            for (const w of built) {
                vi.setSystemTime(new Date('2020-01-01T00:00:00Z'));
                const first = recalculateCharacter(withSchool(w.character, school!));
                vi.setSystemTime(new Date('2030-06-15T12:00:00Z'));
                const second = recalculateCharacter(withSchool(w.character, school!));
                if (JSON.stringify(first.wizardSpellbook) !== JSON.stringify(second.wizardSpellbook)) changedState++;
                expect(read(second), w.name).toBe(read(first));
            }
        } finally {
            vi.useRealTimers();
        }
        // la prova ha senso solo se lo stato cambia davvero da un'ora all'altra
        expect(changedState, 'nessuna scheda con un libro che cambia: la prova non proverebbe niente').toBe(built.length);
    }, 60_000);

    it('ogni riga nota ha un id unico', () => {
        expect(new Set(KNOWN_BUGS.map(k => k.id)).size).toBe(KNOWN_BUGS.length);
    });
});
