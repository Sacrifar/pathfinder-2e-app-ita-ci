// @vitest-environment happy-dom
/**
 * Audit K9, estensione G2 (docs/report/confronto-audit-bug.md, A10, A11, A24, A25, C15): la parita' non vede due lati sbagliati allo stesso modo.
 * Qui i confronti sono DIFFERENZIALI (registro e impronte in k9InvariantsLib.ts):
 *  1. per ogni scelta che indica un'arma: le voci offerte sono distinte e ammesse dalla regola; ognuna riceve davvero l'effetto; l'effetto sta
 *     dove dice la regola (un oggetto solo, o ogni arma del tipo scelto: ogni scelta dichiara la sua unita' con la frase del testo);
 *  2. con la scelta fatta, trasformazioni che non devono cambiare niente (nome salvato, runa senza effetti, seconda copia, lingua): le carte
 *     restano quelle di prima, e la copia aggiunta non riceve la scelta;
 *  3. cambiata lingua dopo aver salvato: le tendine delle scelte non mostrano il nome salvato nell'altra lingua.
 */
import { createElement } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character, EquippedItem, WeaponRunes } from '../types';
import { migrateCharacter } from '../types/character';
import { loadContentTranslations } from '../data/i18n';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { parseFeatChoices } from '../utils/featChoiceParsing';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { itemKey } from '../utils/equipmentInstance';
import { Collector, changedCases, classifyFindings, findingLine, knownOnNonDiscriminating, mount, pairDecl, textOf, writeRaw, type Classified, type PairDecl } from './k9ParityLib';
import { DESIGNATIONS, TRANSFORMATIONS, cards, changed, savedName, weaponByName, withoutOwnKey, type Designation } from './k9InvariantsLib';
import { EXT_EXCEPTIONS, EXT_KNOWN, EXT_KNOWN_CASES } from './k9Ext.known';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('niente 3D nell\'audit')); } clear() { /* niente */ } roll() { /* niente */ } } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const collector = new Collector('invariants');
let result: Classified;

const DIFFERENTIAL = 'confronto differenziale: la stessa scheda con e senza';
const PAIRS: PairDecl[] = [
    pairDecl('scelta:le voci offerte sono distinte', 'discrimina', 'le voci offerte contro le voci dello zaino'),
    pairDecl('scelta:le voci offerte sono ammesse', 'discrimina', 'le voci offerte contro l\'elenco delle ammesse scritto a mano dalla frase del testo'),
    pairDecl('scelta:la voce offerta riceve l\'effetto', 'discrimina', DIFFERENTIAL),
    pairDecl('scelta:l\'effetto sta dove dice la regola', 'discrimina', `${DIFFERENTIAL}; l'atteso viene dall'unita' della regola (voce o tipo)`),
    ...TRANSFORMATIONS.map(t => pairDecl(`invariante:${t.id}`, 'discrimina', DIFFERENTIAL)),
    pairDecl('invariante:la copia aggiunta riceve la scelta solo se la regola lo dice', 'discrimina', DIFFERENTIAL),
    pairDecl('invariante:lingua, carte in italiano↔inglese', 'discrimina', DIFFERENTIAL),
    pairDecl('lingua:tendina senza il nome salvato nell\'altra lingua', 'discrimina', 'la tendina montata in inglese contro i nomi italiani salvati sulla voce'),
    pairDecl('tendina:la scelta resta selezionata', 'discrimina', 'la tendina montata contro la scelta salvata'),
    pairDecl('tendina:le voci sono in italiano', 'discrimina', 'la tendina montata contro il nome italiano del catalogo'),
];

/** Le voci offerte, dalla finestra montata o dalla funzione che la finestra chiama */
interface Offered { value: string; text: string }

async function readOptions(d: Designation, character: Character, language: 'en' | 'it'): Promise<{ options: Offered[]; selected: string; selectedText: string }> {
    if (d.source.kind === 'funzione') return { options: d.source.options(character).map(value => ({ value, text: value })), selected: '', selectedText: '' };
    const selector = d.source.select;
    const view = await mount(language, d.source.element(character, () => { /* sola lettura */ }));
    try {
        const find = () => document.body.querySelector<HTMLSelectElement>(selector);
        // la finestra mostra una linguetta alla volta: si aprono finche' compare la tendina
        const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).filter(b => /(^|\s|-)tab(\s|$)/.test(b.className));
        for (let i = 0; i < tabs.length && !find(); i++) await view.click(tabs[i]);
        const select = find();
        if (!select) throw new Error(`K9 invarianti: ${d.id}: tendina «${selector}» non trovata`);
        return {
            options: Array.from(select.options).filter(o => o.value !== '').map(o => ({ value: o.value, text: textOf(o) })),
            selected: select.value,
            selectedText: textOf(select.selectedOptions[0]),
        };
    } finally {
        await view.unmount();
        document.body.innerHTML = '';
    }
}

/** Le voci su cui la scelta cambia qualcosa rispetto alla stessa scheda senza scelta */
function reached(without: Character, withPick: Character): Map<string, string[]> {
    const before = cards(without);
    const after = cards(withPick);
    return new Map([...new Set([...before.keys(), ...after.keys()])].map(key => [key, changed(before.get(key), after.get(key))] as const).filter(([, diff]) => diff.length > 0));
}

/** Salvata, riletta e ricalcolata, come una scheda riaperta */
const reopened = (c: Character): Character => recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(c))));

/** Per ogni scelta, la prima voce offerta che cambia qualcosa: e' lo stato su cui si provano le trasformazioni */
const effective = new Map<string, string>();

/** La scheda di confronto: senza scelta, o con la scelta su un'arma che non c'e' (vedi `Designation.elsewhere`) */
const unpicked = (d: Designation): Character => (d.elsewhere ? d.set(d.base(), d.elsewhere) : d.base());

/** Le voci dello zaino che una voce offerta indica (una, o tutte le armi di quell'identificativo se la tendina offre valori di catalogo) */
const entriesOf = (d: Designation, c: Character, value: string): EquippedItem[] => c.equipment.filter(e => (d.saves === 'voce' ? itemKey(e) === value : e.id === value));

const weaponOf = (entry: EquippedItem) => {
    const weapon = getWeapons().find(w => w.id === entry.id);
    if (!weapon) throw new Error(`K9 invarianti: la voce «${itemKey(entry)}» non e' un'arma del catalogo`);
    return weapon;
};

async function checkDesignation(d: Designation): Promise<void> {
    const base = d.base();
    const without = unpicked(d);
    const { options } = await readOptions(d, base, 'it');
    // le voci montate si leggono in italiano su una scheda di prima (sulla voce il nome di catalogo inglese): devono dire il nome italiano
    if (d.source.kind === 'finestra') {
        for (const [i, option] of options.entries()) {
            const entry = entriesOf(d, base, option.value)[0];
            if (!entry) continue;
            const weapon = weaponOf(entry);
            collector.check(option.text.includes(weapon.nameIt!) && !option.text.includes(weapon.name), { subject: d.id, variant: 'nome di catalogo', item: `${weapon.name}#${i}`, pair: 'tendina:le voci sono in italiano', shown: weapon.nameIt!, used: option.text });
        }
    }
    expect(options.length, `${d.id}: nessuna voce offerta`).toBeGreaterThan(0);
    const id = (item: string) => ({ subject: d.id, variant: 'base', item });

    const repeated = options.filter((o, i) => options.findIndex(x => x.value === o.value) !== i).map(o => o.value);
    collector.check(repeated.length === 0, { ...id('elenco'), pair: 'scelta:le voci offerte sono distinte', shown: `${options.length} voci`, used: `${new Set(options.map(o => o.value)).size} valori diversi` });

    // il vincolo si prova solo se lo zaino di prova ha almeno un'arma che non e' ammessa
    if (d.admits.entries) expect(base.equipment.map(e => itemKey(e)).filter(k => !d.admits.entries!.includes(k)), `${d.id}: nello zaino non c'e' un'arma non ammessa`).not.toEqual([]);

    for (const value of new Set(options.map(o => o.value))) {
        const hit = reached(without, d.set(base, value));
        const pointed = entriesOf(d, base, value);
        if (pointed.length === 0) throw new Error(`K9 invarianti: ${d.id}: voce offerta «${value}» che non e' nello zaino`);
        const label = `${pointed[0].name}|${d.saves === 'voce' ? value : 'catalogo'}`;
        if (d.admits.entries) {
            const keys = pointed.map(e => itemKey(e));
            collector.check(keys.every(k => d.admits.entries!.includes(k)), { ...id(label), pair: 'scelta:le voci offerte sono ammesse', shown: `ammesse: ${d.admits.entries.join(', ')}`, used: `offerta: ${weaponOf(pointed[0]).name} (${keys.join(', ')})` });
        }
        // l'effetto deve arrivare almeno a una delle voci che la voce offerta indica
        collector.check(pointed.some(e => hit.has(itemKey(e))), { ...id(label), pair: 'scelta:la voce offerta riceve l\'effetto', shown: `offerta: ${label}`, used: hit.size ? `cambia ${[...hit.keys()].join(', ')}` : 'non cambia niente' });
        // dove deve stare lo dice la REGOLA: ogni arma del tipo scelto, oppure un oggetto solo fra quelli indicati
        const ofType = base.equipment.filter(e => e.id === pointed[0].id).map(e => itemKey(e)).sort();
        const reachedKeys = [...hit.keys()].sort();
        const asRuled = d.unit === 'tipo'
            ? JSON.stringify(reachedKeys) === JSON.stringify(ofType)
            : hit.size <= 1 && reachedKeys.every(k => pointed.some(e => itemKey(e) === k));
        collector.check(asRuled, {
            ...id(label), pair: 'scelta:l\'effetto sta dove dice la regola', shown: d.unit === 'tipo' ? `tipo ${weaponOf(pointed[0]).name}: ${ofType.join(', ')}` : `voce ${label}`,
            used: reachedKeys.join(', '), context: [...hit.values()][0]?.slice(0, 3).join('; '),
        });
        if (hit.size > 0 && !effective.has(d.id)) effective.set(d.id, value);
    }
    // se nessuna voce cambia niente, il soggetto non prova la scelta
    expect(effective.has(d.id), `${d.id}: nessuna voce offerta cambia una carta: il soggetto non prova niente`).toBe(true);
}

function checkTransformations(d: Designation): void {
    const base = d.base();
    const value = effective.get(d.id)!;
    const picked = reopened(d.set(base, value));
    const before = cards(picked);
    for (const t of TRANSFORMATIONS) {
        const after = reopened(t.apply(picked));
        if (!t.landed(picked, after)) throw new Error(`K9 invarianti: ${d.id}: «${t.id}» non e' sulla scheda dopo il ricalcolo`);
        if (!!after.encumberedByBulk !== !!picked.encumberedByBulk) throw new Error(`K9 invarianti: ${d.id}: «${t.id}» cambia l'Ingombrato`);
        const now = cards(after);
        for (const [key, card] of before) {
            const diff = changed(card, now.get(key));
            collector.check(diff.length === 0, { subject: d.id, variant: t.id, item: key, pair: `invariante:${t.id}`, shown: 'come prima', used: diff.slice(0, 3).join('; ') });
        }
        for (const key of t.added ?? []) {
            const copy = after.equipment.find(e => itemKey(e) === key)!;
            const chosen = entriesOf(d, after, value)[0];
            // per un TIPO la copia dell'arma scelta deve essere come la voce scelta; per una VOCE, e per un'arma di un altro tipo, come la stessa copia su una scheda senza la scelta
            const sharesType = d.unit === 'tipo' && chosen.id === copy.id;
            const expected = sharesType
                ? withoutOwnKey(now.get(itemKey(chosen)), itemKey(chosen))
                : withoutOwnKey(cards(reopened(t.apply(reopened(unpicked(d))))).get(key), key);
            const diff = changed(expected, withoutOwnKey(now.get(key), key));
            // se per un tipo la voce scelta stessa non avesse l'effetto, «uguali» non proverebbe niente
            if (sharesType) expect(changed(withoutOwnKey(cards(reopened(unpicked(d))).get(itemKey(chosen)), itemKey(chosen)), expected), `${d.id}: la voce scelta non ha l'effetto`).not.toEqual([]);
            collector.check(diff.length === 0, { subject: d.id, variant: t.id, item: key, pair: 'invariante:la copia aggiunta riceve la scelta solo se la regola lo dice', shown: sharesType ? 'come la voce scelta' : 'come senza la scelta', used: diff.slice(0, 3).join('; ') });
        }
    }
    // lingua: i nomi salvati in italiano, letti in inglese e in italiano, danno gli stessi numeri
    const savedInItalian = reopened(TRANSFORMATIONS[0].apply(picked));
    const english = cards(savedInItalian, 'en');
    const italian = cards(savedInItalian, 'it');
    for (const [key, card] of before) {
        const diff = [...changed(card, english.get(key)), ...changed(english.get(key), italian.get(key))];
        collector.check(diff.length === 0, { subject: d.id, variant: 'lingua', item: key, pair: 'invariante:lingua, carte in italiano↔inglese', shown: 'come prima', used: diff.slice(0, 3).join('; ') });
    }
}

describe('audit K9: scelte che indicano un\'arma e trasformazioni che non devono cambiare niente', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
    afterAll(() => { if (result) writeRaw(collector, result, PAIRS); });

    // Il registro e' chiuso per i TALENTI: ogni scelta che indica un oggetto compare qui (arms2 non ha una riga sua: stesso meccanismo di arms1, e
    // le sue voci dipendono dalla prima). I campi che non vengono da un talento (Inventore, Tengu, Esemplare, Campione) non si possono contare cosi':
    // vengono dalla lettura del codice
    it('le scelte dei talenti che indicano un\'arma dello zaino sono quelle del registro', () => {
        const found = getFeats().flatMap(f => parseFeatChoices(f).filter(c => c.optionsSource === 'designatedWeapon').map(c => `${f.name}|${c.flag}`)).sort();
        expect(found).toEqual(['Aristocratic Arms|arms1', 'Aristocratic Arms|arms2', 'Signature Weapon|weapon']);
    }, 60_000);

    for (const d of DESIGNATIONS) {
        it(`scelta: ${d.label}`, async () => { await checkDesignation(d); }, 120_000);
        it(`trasformazioni: ${d.label}`, () => {
            expect(effective.has(d.id), `${d.id}: la scelta non e' stata provata`).toBe(true);
            checkTransformations(d);
        }, 120_000);
    }

    it('lingua cambiata dopo aver salvato: le tendine montate in inglese non mostrano i nomi italiani salvati', async () => {
        for (const d of DESIGNATIONS.filter(x => x.source.kind === 'finestra')) {
            const saved = reopened(TRANSFORMATIONS[0].apply(reopened(d.set(d.base(), effective.get(d.id)))));
            const { options } = await readOptions(d, saved, 'en');
            const italianNames = saved.equipment.map(e => weaponOf(e).nameIt!).filter(Boolean);
            for (const [i, option] of options.entries()) {
                const found = italianNames.find(n => option.text.toLowerCase().includes(n.toLowerCase()));
                collector.check(!found, { subject: d.id, variant: 'lingua', item: `voce ${i}`, pair: 'lingua:tendina senza il nome salvato nell\'altra lingua', shown: 'interfaccia in inglese', used: option.text });
            }
        }
    }, 120_000);

    // B736 (A11): la tendina del Potenziamento mostrava «—» e il nome inglese dopo una runa
    it('Inventore: la tendina dell\'arma potenziata dopo una runa tiene la scelta e scrive le voci in italiano', async () => {
        const d = DESIGNATIONS.find(x => x.id === 'potenziamento-offensivo')!;
        const value = effective.get(d.id)!;
        // come una scheda di prima: sulla voce il nome di catalogo inglese
        const old = reopened(d.set(d.base(), value));
        const runed = reopened(TRANSFORMATIONS.find(t => t.id.startsWith('runa'))!.apply(old));
        for (const [state, character] of [['nome di catalogo', old], ['dopo una runa', runed]] as const) {
            const { options, selected, selectedText } = await readOptions(d, character, 'it');
            const id = { subject: d.id, variant: state };
            collector.check(selected === value && selectedText !== '—' && selectedText !== '', { ...id, item: 'scelta', pair: 'tendina:la scelta resta selezionata', shown: value, used: `${selected} «${selectedText}»` });
            if (state === 'nome di catalogo') continue; // le voci su questo stato le ha gia' lette il controllo della scelta
            for (const option of options) {
                const weapon = weaponOf(character.equipment.find(e => itemKey(e) === option.value)!);
                collector.check(option.text.includes(weapon.nameIt!) && !option.text.includes(weapon.name), { ...id, item: option.value, pair: 'tendina:le voci sono in italiano', shown: weapon.nameIt!, used: option.text });
            }
        }
        // le prove sopra valgono solo se la runa c'e' davvero e il nome salvato e' cambiato
        expect((runed.equipment[0].runes as WeaponRunes).propertyRunes).toContain('returning');
        expect(runed.equipment[0].name).toBe(savedName(runed.equipment[0], weaponByName('Longsword'), 'it'));
        expect(old.equipment[0].name).toBe('Longsword');
    }, 120_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Ext.known.ts, nessuna riga e\' superata e i casi sono quelli di EXT_KNOWN_CASES', () => {
        result = classifyFindings('invariants', collector.findings, EXT_KNOWN, EXT_EXCEPTIONS);
        expect(result.unclassified.slice(0, 80).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
        expect(result.staleKnown).toEqual([]);
        expect(result.staleExceptions).toEqual([]);
        expect(changedCases(result, EXT_KNOWN_CASES)).toEqual([]);
        expect(knownOnNonDiscriminating(result, PAIRS)).toEqual([]);
    });
});
