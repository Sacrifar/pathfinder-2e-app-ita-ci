// @vitest-environment happy-dom
/**
 * Audit K9, estensione G3 (docs/report/confronto-audit-bug.md, A13, A14, A15): NOMI ED ELENCHI nelle uscite.
 *  - «oggetti: scheda ↔ blocco statistiche»: le righe dello zaino montato (GearPanel, contenitori aperti) e le carte delle armi impugnate
 *    contro l'elenco del testo di «Copia blocco statistiche»: quanti, quali, ingombro scritto come sulla scheda, quantita' delle pile.
 *  - «nome dell'arma: carta ↔ attivazioni ↔ blocco statistiche»: armi specifiche con rune di serie (e con una runa in piu' o il nome
 *    salvato da una versione di prima), una per scheda.
 * Il blocco statistiche e' in inglese: la scheda si monta in inglese.
 */
import { createElement } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character, EquippedItem, WeaponRunes } from '../types';
import { createEmptyCharacter } from '../types/character';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { GearPanel } from '../components/desktop/GearPanel';
import { WeaponsPanel } from '../components/desktop/WeaponsPanel';
import { generateStatBlock } from '../utils/statBlock';
import { recalculateCharacter } from '../utils/characterRecalculator';
import {
    AUDIT_FULL, Collector, changedCases, classifyFindings, findingLine, fixture, knownOnNonDiscriminating, loadFixtureSubjects, mount, pairDecl, textOf, writeRaw,
    type Classified, type Mounted, type PairDecl,
} from './k9ParityLib';
import { EXT_EXCEPTIONS, EXT_KNOWN, EXT_KNOWN_CASES } from './k9Ext.known';

const collector = new Collector('names');
let result: Classified;

const PAIRS: PairDecl[] = [
    pairDecl('oggetti:ogni oggetto dello zaino e\' nel blocco', 'discrimina', 'lo zaino sceglie le voci per sezione, il blocco scorre l\'inventario per conto suo (B737: solo le prime 10)'),
    pairDecl('oggetti:ogni riga del blocco e\' sulla scheda', 'discrimina', 'come sopra, al contrario'),
    pairDecl('oggetti:le armi impugnate sono nel blocco', 'discrimina', 'le armi impugnate stanno nelle carte delle armi, non nello zaino: il blocco le deve elencare per conto suo'),
    pairDecl('oggetti:ingombro riga↔blocco', 'guardia', 'formatBulk da tutti e due i lati: scatta se il blocco torna a scrivere il numero grezzo (B737)'),
    pairDecl('oggetti:quantita\' riga↔blocco', 'discrimina', 'la riga mostra il numero della pila, il blocco ha un testo suo'),
    pairDecl('nome-arma:carta↔blocco', 'discrimina', 'la carta compone il nome in getStrikeLine, il blocco con getRecomposedItemName (B738)'),
    pairDecl('nome-arma:carta↔attivazioni', 'discrimina', 'come sopra'),
    pairDecl('nome-arma:attivazioni↔blocco', 'guardia', 'getRecomposedItemName da tutti e due i lati'),
];

// ─────────────────────────────── oggetti ───────────────────────────────

interface SheetEntry { name: string; kind: 'riga' | 'contenitore' | 'carta'; bulk?: string; quantity: number }

/** Il testo di una riga dello zaino senza i distintivi (i soli nodi di testo del nome) */
const ownText = (node: Element | null): string => Array.from(node?.childNodes ?? []).filter(n => n.nodeType === 3).map(n => n.textContent ?? '').join('').replace(/\s+/g, ' ').trim();

async function readSheet(view: Mounted): Promise<SheetEntry[]> {
    // i contenitori chiusi non disegnano il contenuto: si aprono tutti (anche quelli dentro altri, finche' ne compaiono)
    for (let pass = 0; pass < 3; pass++) {
        for (const header of Array.from(view.el.querySelectorAll('.container-header:not(.expanded) .container-info'))) await view.click(header);
    }
    const rows: SheetEntry[] = Array.from(view.el.querySelectorAll('.gear-item')).map(row => ({
        name: ownText(row.querySelector('.gear-name')), kind: 'riga' as const,
        bulk: textOf(row.querySelector('.gear-bulk')),
        quantity: Number(textOf(row.querySelector('.quantity-value')) || 1),
    }));
    // un contenitore portato compare due volte (riga dello zaino e intestazione fra i riposti): e' un oggetto solo
    const shownAsRow = rows.map(r => r.name);
    const containers: SheetEntry[] = [];
    for (const header of Array.from(view.el.querySelectorAll('.container-name'))) {
        const at = shownAsRow.indexOf(textOf(header));
        if (at >= 0) shownAsRow.splice(at, 1);
        else containers.push({ name: textOf(header), kind: 'contenitore', quantity: 1 });
    }
    const cards: SheetEntry[] = Array.from(view.el.querySelectorAll('.weapon-card:not(.granted-inactive) .weapon-name')).map(n => ({ name: textOf(n), kind: 'carta' as const, quantity: 1 }));
    return [...rows, ...containers, ...cards];
}

interface BlockLine { name: string; bulk: string; text: string }

function readBlock(character: Character): BlockLine[] {
    const block = generateStatBlock(character);
    return block.split('\n').filter(l => l.startsWith('• ')).map(text => {
        const m = /^• (.*) \(Bulk ([^)]*)\)(.*)$/.exec(text);
        if (!m) throw new Error(`K9 nomi: riga del blocco che l'audit non sa leggere: «${text}»`);
        return { name: m[1], bulk: m[2], text };
    });
}

/** `wielded`: quante voci dello zaino sono armi impugnate (stanno nelle carte delle armi) */
function compareItems(sheet: SheetEntry[], block: BlockLine[], wielded: number, subject: string): void {
    const free = new Set(sheet);
    const matched = new Map<BlockLine, SheetEntry>();
    // prima i nomi identici (e, per le righe, con lo stesso ingombro), poi i nomi contenuti: lo zaino scrive le armi senza le rune
    const passes: Array<(l: BlockLine, e: SheetEntry) => boolean> = [
        (l, e) => e.name === l.name && (e.bulk === undefined || e.bulk === l.bulk),
        (l, e) => e.name === l.name,
        (l, e) => e.name !== '' && l.name.includes(e.name),
        (l, e) => e.name !== '' && e.name.includes(l.name),
    ];
    for (const fits of passes) {
        for (const line of block) {
            if (matched.has(line)) continue;
            const found = [...free].find(e => fits(line, e));
            if (found) { matched.set(line, found); free.delete(found); }
        }
    }
    block.forEach((line, i) => collector.check(matched.has(line), { pair: 'oggetti:ogni riga del blocco e\' sulla scheda', subject, variant: 'base', item: `${line.name}#${i}`, shown: '(non sulla scheda)', used: line.text }));
    // le carte senza riga nel blocco sono i Colpi che non sono oggetti (Pugno, attacchi dati da talenti): contano solo righe e contenitori
    sheet.filter(e => e.kind !== 'carta').forEach((entry, i) => collector.check(!free.has(entry), { pair: 'oggetti:ogni oggetto dello zaino e\' nel blocco', subject, variant: 'base', item: `${entry.name}#${i}`, shown: entry.name, used: '(non nel blocco)' }));
    const onCards = [...matched.values()].filter(e => e.kind === 'carta').length;
    collector.check(onCards === wielded, { pair: 'oggetti:le armi impugnate sono nel blocco', subject, variant: 'base', item: 'armi impugnate', shown: `${wielded} armi impugnate`, used: `${onCards} nel blocco con il nome della carta` });
    let n = 0;
    for (const [line, entry] of matched) {
        const id = { subject, variant: 'base', item: `${entry.name}#${n++}` };
        if (entry.bulk !== undefined) collector.same(entry.bulk, line.bulk, { ...id, pair: 'oggetti:ingombro riga↔blocco' });
        if (entry.quantity > 1) {
            const said = new RegExp(`(×|\\bx)\\s?${entry.quantity}\\b|\\b${entry.quantity}\\s?(×|x\\b)`).test(line.text);
            collector.check(said, { ...id, pair: 'oggetti:quantita\' riga↔blocco', shown: `×${entry.quantity}`, used: line.text });
        }
    }
}

const noop = () => { /* sola lettura */ };
const panels = (character: Character) => [
    createElement(WeaponsPanel, { key: 'armi', character, onCharacterUpdate: noop }),
    createElement(GearPanel, { key: 'zaino', character, onAddGear: noop, onCharacterUpdate: noop }),
];

const ITEM_SAMPLE = 'Q08-cinetista-body-of-air-L14';
const WIELDED_SUBJECT = `${ITEM_SAMPLE}+armi`;

/** Il campione degli oggetti non impugna niente: la stessa scheda con due armi in mano (una con la runa), in coda all'inventario */
function withWeaponsInHand(c: Character): Character {
    const entry = (name: string, key: string, runes?: object) => {
        const weapon = getWeapons().find(w => w.name === name)!;
        return { id: weapon.id, instanceId: key, name: weapon.name, bulk: 1, invested: false, worn: false, wielded: { hands: 1 }, ...(runes ? { runes } : {}) } as unknown as EquippedItem;
    };
    return recalculateCharacter({ ...c, equipment: [...c.equipment, entry('Longsword', 'k9-spada', { potencyRune: 1 }), entry('Dagger', 'k9-pugnale')] });
}

const itemCharacter = (name: string): Character => (name === WIELDED_SUBJECT ? withWeaponsInHand(fixture(ITEM_SAMPLE)) : fixture(name));
const wieldedWeapons = (c: Character): number => {
    const ids = new Set(getWeapons().map(w => w.id));
    return c.equipment.filter(e => e.wielded && ids.has(e.id)).length;
};

// ─────────────────────────────── nome dell'arma ───────────────────────────────

/** Armi specifiche con rune di serie e almeno un'attivazione */
const SPECIFIC_NORMAL = ['Spellcutter', 'Callooh Callay', 'Aerekostes'];
const SPECIFIC_FULL = [...SPECIFIC_NORMAL, "Lance of Sun's Radiance", "Gravedigger's Call", 'Spellender', "Hyldarf's Fang"];

function specificSheet(name: string): Character {
    const weapon = getWeapons().find(w => w.name === name);
    if (!weapon) throw new Error(`K9 nomi: arma assente dai dati: ${name}`);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 20,
        equipment: [{ id: weapon.id, instanceId: 'w', name: weapon.name, bulk: 1, invested: false, worn: false, wielded: { hands: 1 } } as unknown as EquippedItem],
    });
}

const NAME_VARIANTS: Array<{ name: string; apply: (c: Character) => Character }> = [
    { name: 'di-serie', apply: c => c },
    {
        name: 'runa-in-piu',
        apply: c => {
            const runes = (c.equipment[0].runes ?? {}) as WeaponRunes;
            if (runes.propertyRunes?.includes('ghostTouch' as never)) throw new Error('K9 nomi: la runa di prova c\'e\' gia\'');
            return recalculateCharacter({ ...c, equipment: [{ ...c.equipment[0], baseRunesApplied: true, runes: { ...runes, propertyRunes: [...(runes.propertyRunes ?? []), 'flaming'] } } as unknown as EquippedItem] });
        },
    },
    {
        // le versioni di prima salvavano sulla voce il nome con le rune di serie
        name: 'nome-salvato-vecchio',
        apply: c => recalculateCharacter({ ...c, equipment: [{ ...c.equipment[0], name: `+2 Greater Striking ${c.equipment[0].name}` }] }),
    },
];

async function compareNames(character: Character, subject: string, variant: string): Promise<void> {
    const view = await mount('en', ...panels(character));
    try {
        const cards = Array.from(view.el.querySelectorAll('.weapon-card .weapon-name')).map(textOf).filter(n => n !== 'Fist');
        const activations = Array.from(view.el.querySelectorAll('.item-activation-group > strong')).map(textOf);
        const block = readBlock(character).map(l => l.name);
        const only = (list: string[], what: string) => {
            if (list.length !== 1) throw new Error(`K9 nomi: ${subject} (${variant}): attesa una voce in ${what}, trovate ${JSON.stringify(list)}`);
            return list[0];
        };
        const card = only(cards, 'carte delle armi');
        const activation = only(activations, 'attivazioni');
        const line = only(block, 'blocco statistiche');
        const id = { subject, variant, item: subject };
        collector.same(card, line, { ...id, pair: 'nome-arma:carta↔blocco' });
        collector.same(card, activation, { ...id, pair: 'nome-arma:carta↔attivazioni' });
        collector.same(activation, line, { ...id, pair: 'nome-arma:attivazioni↔blocco' });
    } finally {
        await view.unmount();
    }
}

describe(`audit K9: nomi ed elenchi nelle uscite (${AUDIT_FULL ? 'completa' : 'normale'})`, () => {
    beforeAll(async () => { await loadContentTranslations(); });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
    afterAll(() => { if (result) writeRaw(collector, result, PAIRS); });

    it('oggetti: lo zaino montato e il blocco statistiche elencano le stesse cose, con lo stesso ingombro', async () => {
        const subjects = AUDIT_FULL
            ? loadFixtureSubjects().subjects.filter(s => (s.build().equipment?.length ?? 0) > 8).map(s => s.name)
            : [ITEM_SAMPLE];
        for (const name of [...subjects, WIELDED_SUBJECT]) {
            const character = itemCharacter(name);
            const view = await mount('en', ...panels(character));
            try {
                compareItems(await readSheet(view), readBlock(character), wieldedWeapons(character), name);
            } finally {
                await view.unmount();
            }
        }
        // il campione deve avere piu' di 10 oggetti, pile e oggetti di ingombro L, e la seconda scheda armi in mano: se no non prova B737
        const sample = fixture(ITEM_SAMPLE).equipment;
        expect({ piuDiDieci: sample.length > 10, pile: sample.some(e => (e.quantity ?? 1) > 1), leggeri: sample.some(e => e.bulk === 0.1), armiInMano: wieldedWeapons(itemCharacter(WIELDED_SUBJECT)) >= 2 })
            .toEqual({ piuDiDieci: true, pile: true, leggeri: true, armiInMano: true });
    }, 600_000);

    it('nome dell\'arma: carta, attivazioni e blocco statistiche scrivono la stessa cosa', async () => {
        for (const name of AUDIT_FULL ? SPECIFIC_FULL : SPECIFIC_NORMAL) {
            const base = specificSheet(name);
            // l'arma ha davvero rune di serie: se no il caso di B738 non esiste
            expect((base.equipment[0].runes as WeaponRunes | undefined)?.potencyRune ?? 0, `${name}: senza rune di serie`).toBeGreaterThan(0);
            for (const variant of NAME_VARIANTS) await compareNames(variant.apply(base), name, variant.name);
        }
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Ext.known.ts, nessuna riga e\' superata e i casi sono quelli di EXT_KNOWN_CASES', () => {
        result = classifyFindings('names', collector.findings, EXT_KNOWN, EXT_EXCEPTIONS);
        expect(result.unclassified.slice(0, 60).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
        expect(result.staleKnown).toEqual([]);
        expect(result.staleExceptions).toEqual([]);
        expect(changedCases(result, EXT_KNOWN_CASES)).toEqual([]);
        expect(knownOnNonDiscriminating(result, PAIRS)).toEqual([]);
    });
});
