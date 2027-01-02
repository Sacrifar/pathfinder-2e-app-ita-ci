// @vitest-environment happy-dom
/**
 * Audit K9, famiglia COLPI (docs/audit/ANALISI-BUCHI-AUDIT-2.md, K9: lo stesso numero calcolato in due posti).
 *
 * Strato 1 (tutte le fixture QA × varianti, funzioni pure): la CARTA (`getStrikeLine`, che legge `calculateDamageBreakdown`) contro il COSTRUTTORE DEL
 * TIRO (`buildWeaponStrikeViews`, che legge `getStrikeDamageSources`): bonus d'attacco, dadi e piatto del danno, parti di un altro tipo; e la STAMPA.
 * Strato 2 (campione di fixture × varianti, pannelli veri montati): testo della carta ↔ etichetta del pulsante ↔ titoli della finestra dei dadi ↔
 * formula ed etichetta del tiro (attacco 1/2/3, danno, critico) ↔ riga di stampa. Il tipo di danno del tiro nasce dentro `WeaponsPanel`
 * (`handleOpenWeaponDiceBox`): per questo si legge dalla finestra montata e non si ricalcola.
 * Grezzo in audit-out/k9-strikes.json.
 */
import { act, createElement, useState } from 'react';
import { clearArmedModifiers } from '../utils/optionalRollStore';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character, EquippedItem } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { classes } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { WeaponsPanel } from '../components/desktop/WeaponsPanel';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import { buildWeaponStrikeViews } from '../utils/weaponStrikeView';
import { getEquippedStrikeItems, getStrikeLine } from '../utils/strikeData';
import { getStrikeRows } from '../utils/printStrikes';
import { activeElementalDice } from '../utils/conditionalDamage';
import { itemKey } from '../utils/equipmentInstance';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { en } from '../i18n/en';
import {
    AUDIT_FULL, Collector, addDamage, canonicalType, changedCases, classifyFindings, findingLine, knownOnNonDiscriminating, pairDecl, type PairDecl, firstSigned, fixture, formulaTerms, loadFixtureSubjects, mergeSums, mount, pureSubjects,
    parseTypedDamageText, sumOfFormula, sumText, textOf, totalOf, typedText, writeRaw, type Classified, type DamageSum, type Mounted, type TypedDamage,
} from './k9ParityLib';
import { STRIKE_VARIANTS } from './k9Variants';
import { K9_EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './k9Parity.known';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('niente 3D nell\'audit')); } clear() { /* niente */ } roll() { /* niente */ } } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const tEn = (key: string): string => en[key] || key;
const collector = new Collector('strikes');
let result: Classified;

const flatSum = (list: ReadonlyArray<{ value: number }> | undefined): DamageSum => ({ dice: {}, flat: (list ?? []).reduce((n, e) => n + e.value, 0) });

const runeContext = (dice: string): string | undefined => (dice ? `rune accese ${dice}` : undefined);

/** Le parti del danno di un ALTRO tipo rispetto a quello base (la precisione e' una categoria del danno del Colpo, non un tipo) */
function otherTypes(damage: TypedDamage, baseType: string): TypedDamage {
    return Object.fromEntries(Object.entries(damage).filter(([type, sum]) => type !== baseType && type !== 'precision' && type !== '' && (sum.flat !== 0 || Object.values(sum.dice).some(n => n !== 0))));
}

// ─────────────────────────────── strato 1: funzioni pure su tutte le fixture ───────────────────────────────

function comparePure(character: Character, subject: string, variant: string): void {
    const rows = getStrikeRows(character, { language: 'en' });
    getEquippedStrikeItems(character, getWeapons()).forEach((item, index) => {
        const line = getStrikeLine(character, item, { language: 'en', t: tEn });
        const id = `${line.displayName}#${index}`;
        // La stessa chiamata di WeaponsPanel.handleOpenWeaponDiceBox
        const { view } = buildWeaponStrikeViews(character, item.weaponData, item as unknown as EquippedItem, item.isTwoHanded,
            r => activeElementalDice(r, character.activeConditionalDamage, itemKey(item)));
        const base = { subject, variant, item: id };
        collector.same(String(line.baseAttackBonus), String(view.attackBonus), { ...base, pair: 'puro:attacco carta↔tiro' });

        const card = parseTypedDamageText(line.damageText);
        const roll = mergeSums(sumOfFormula(view.damage), flatSum(view.extraTypedDamage));
        collector.same(sumText(totalOf(card)), sumText(roll), { ...base, pair: 'puro:danno carta↔tiro' });

        const cardBase = Object.keys(card)[0] ?? '';
        const rollTyped: TypedDamage = {};
        const diceTerms = formulaTerms(view.damage).filter(t => t.sides !== null);
        diceTerms.forEach((term, i) => { const type = view.diceGroupTypes?.[i]; if (type) addDamage(rollTyped, canonicalType(type), term.sides, term.amount); });
        for (const e of view.extraTypedDamage ?? []) addDamage(rollTyped, canonicalType(e.damageType), null, e.value);
        collector.same(typedText(otherTypes(card, cardBase)), typedText(otherTypes(rollTyped, cardBase)),
            { ...base, pair: 'puro:altri tipi carta↔tiro', context: runeContext(activeElementalDice(line.weaponRunes, character.activeConditionalDamage, itemKey(item))) });

        const printed = rows[index];
        collector.same(`${line.attackWithMAP} ${line.damageText}`, `${printed?.attackWithMAP} ${printed?.damage}`, { ...base, pair: 'puro:carta↔stampa' });
    });
}

// ─────────────────────────────── strato 2: pannelli veri ───────────────────────────────

/** Varianti dello strato DOM (le altre restano allo strato puro: ogni montaggio costa secondi) */
const DOM_VARIANTS = ['tipo-personalizzato', 'condizioni-e-buff', 'rune'];
interface DomPlan {
    name: string; variants: string[];
    /** Spunte provate per Colpo nello stato «base» (0 = nessuna): ogni spunta riapre la finestra due volte, e' la parte piu' lenta */
    ticks: number;
    /** Anche nello stato «base» le finestre di Pugno e Colpo di Scudo restano chiuse (le carte si confrontano comunque con la stampa) */
    onlyWeapons?: boolean;
}

/** Giro completo: classi e forme di Colpo diverse (armi da mischia e a distanza, posture, dinamo, bombe, ikon, rune specifiche, spunte) */
const FULL_DOM_PLAN: DomPlan[] = [
    'Q01-guerriero-arsenale-L12', 'Q04-barbaro-guardia-ulfen-L18', 'Q05-monaco-posizioni-L14', 'Q17a-alchimista-bombe-L12', 'Q17c-inventore-L20',
    'Q18c-ranger-pistola-pugnale-L8', 'Q19a-spadaccino-panache-L16', 'Q20-esemplare-ikon-L10', 'Q22b-goblin-razortooth-twitchy-L5', 'A-guerriero-rune-incorporate-L5',
].map(name => ({ name, variants: DOM_VARIANTS, ticks: 6 }));

/** Modalita' normale: Q01 con le tre varianti (B735 = tipo-personalizzato, i dadi delle rune = rune), Q19a per le spunte vere, Q17c per i dadi dei privilegi di classe */
const NORMAL_DOM_PLAN: DomPlan[] = [
    { name: 'Q01-guerriero-arsenale-L12', variants: DOM_VARIANTS, ticks: 0, onlyWeapons: true },
    { name: 'Q19a-spadaccino-panache-L16', variants: [], ticks: 3, onlyWeapons: true },
    { name: 'Q17c-inventore-L20', variants: [], ticks: 0, onlyWeapons: true },
];

/** Varianti dello strato puro nella modalita' normale: B735 e le rune (testimone dell'eccezione); il giro completo le applica tutte */
const NORMAL_PURE_VARIANTS = ['tipo-personalizzato', 'rune'];

/** Le coppie dichiarate della famiglia, con la classe (vedi `PairKind`): ognuna deve avere almeno un confronto in entrambe le modalita' */
const ASSEMBLERS = 'due assemblatori: calculateDamageBreakdown + formatDamageInline (carta) e weaponStrikeView (tiro), sopra la fonte comune getStrikeDamageSources';
const SAME_ATTACK = 'getStrikeAttackBonus da entrambi i lati (strikeData.ts e weaponStrikeView.ts)';
const PAIRS: PairDecl[] = [
    pairDecl('puro:attacco carta↔tiro', 'guardia', `${SAME_ATTACK}: non esiste un secondo calcolo puro dell'attacco; l'unico calcolo scritto due volte e' la MAP (attacchi 2 e 3 sui pannelli)`),
    pairDecl('puro:danno carta↔tiro', 'discrimina', ASSEMBLERS),
    pairDecl('puro:altri tipi carta↔tiro', 'discrimina', ASSEMBLERS),
    pairDecl('puro:carta↔stampa', 'guardia', 'getStrikeRows avvolge getStrikeLine'),
    pairDecl('colpi:numero di Colpi pannello↔stampa', 'guardia', 'getEquippedStrikeItems da entrambi i lati'),
    pairDecl('colpi:carta↔stampa', 'guardia', 'getStrikeLine da entrambi i lati'),
    pairDecl('colpi:attacco carta↔etichetta del pulsante', 'identita', 'stessa variabile baseAttackBonus nello stesso componente'),
    pairDecl('colpi:attacco carta↔titolo finestra', 'guardia', SAME_ATTACK),
    pairDecl('colpi:attacco 1 carta↔tiro', 'guardia', SAME_ATTACK),
    pairDecl('colpi:attacco 2 carta↔tiro', 'discrimina', 'la MAP e\' scritta due volte: calculateMAP sulla carta, passo e sottrazione in GlobalDiceDisplay'),
    pairDecl('colpi:attacco 3 carta↔tiro', 'discrimina', 'come l\'attacco 2'),
    pairDecl('colpi:danno carta↔titolo finestra', 'discrimina', ASSEMBLERS),
    pairDecl('colpi:danno carta↔tiro', 'discrimina', ASSEMBLERS),
    pairDecl('colpi:tipo di danno carta↔titolo finestra', 'discrimina', 'il tipo e\' deciso due volte: damageBreakdown e WeaponsPanel.handleOpenWeaponDiceBox (B735)'),
    pairDecl('colpi:tipo di danno carta↔tiro', 'discrimina', 'come sopra'),
    pairDecl('colpi:altri tipi carta↔titolo finestra', 'discrimina', ASSEMBLERS),
    pairDecl('colpi:altri tipi carta↔tiro', 'discrimina', ASSEMBLERS),
    pairDecl('colpi:critico titolo↔tiro', 'guardia', 'weaponCriticalDamage per il titolo e per il tiro'),
    pairDecl('colpi:danno titolo↔tiro (con spunta)', 'guardia', 'previewArmedToFormula delega ad applyArmedToFormula, la stessa del tiro'),
    pairDecl('colpi:attacco titolo↔tiro (con spunta)', 'guardia', 'applyArmedModifiers per il titolo e per il tiro'),
];

function Harness({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    return createElement('div', null,
        createElement(WeaponsPanel, { character, onCharacterUpdate: (next: Character) => setCharacter(recalculateCharacter(next)) }),
        createElement(GlobalDiceDisplay));
}

/** Titolo di un pulsante del danno della finestra → totale dentro il tiro e valori a parte. Il «(…)» dopo la formula e' la nota: i suoi dadi sono
 * stati tolti dalla formula del titolo, i suoi piatti ci sono gia' dentro (labelTypedDamage) */
function titleDamage(title: string): { inRoll: DamageSum; apart: number; factor: number; type: string; noteText: string; apartText: string } {
    let body = title.slice(title.indexOf(': ') + 2);
    let factor = 1;
    const crit = /^\((.*?)\)×(\d)(.*)$/.exec(body);
    let formula: string;
    let rest: string;
    if (crit) { factor = Number(crit[2]); formula = crit[1]; rest = crit[3]; } else { formula = ''; rest = body; }
    // coda: «[ + extra del critico] [formula] <tipo> [(nota)] [ + N tipo a parte]»
    const typeAt = rest.search(/\s[a-zà-ù]{3,}/i);
    const head = typeAt === -1 ? rest : rest.slice(0, typeAt);
    body = typeAt === -1 ? '' : rest.slice(typeAt).trim();
    const type = canonicalType(/^[a-zà-ù-]+/i.exec(body)?.[0] ?? '');
    const note = /\(([^)]*)\)/.exec(body)?.[1] ?? '';
    const apartText = body.replace(/^[a-zà-ù-]+/i, '').replace(/\([^)]*\)/g, '');
    const noteDice: DamageSum = { dice: {}, flat: 0 };
    for (const t of formulaTerms(note)) if (t.sides !== null) noteDice.dice[t.sides] = (noteDice.dice[t.sides] ?? 0) + t.amount;
    return {
        inRoll: mergeSums(sumOfFormula(formula), sumOfFormula(head), noteDice),
        apart: formulaTerms(apartText).filter(t => t.sides === null).reduce((n, t) => n + t.amount, 0),
        factor, type, noteText: note, apartText,
    };
}

/** Le parti di un tipo diverso da quello base che un testo DICHIARA con il loro nome («+1d6 fuoco», « + 1 forza») */
function declaredOtherTypes(baseType: string, ...texts: string[]): string {
    const out: TypedDamage = {};
    for (const text of texts) {
        for (const [type, sum] of Object.entries(parseTypedDamageText(text))) {
            for (const [sides, n] of Object.entries(sum.dice)) addDamage(out, type, Number(sides), n);
            if (sum.flat !== 0) addDamage(out, type, null, sum.flat);
        }
    }
    return typedText(otherTypes(out, baseType));
}

/** Il tipo di danno scritto nell'etichetta del tiro: la prima parentesi che comincia con un tipo noto */
function labelType(label: string): string {
    for (const m of label.matchAll(/\(([^()]*)\)/g)) {
        const type = canonicalType(m[1].split(' ')[0]);
        if (['bludgeoning', 'piercing', 'slashing', 'fire', 'cold', 'electricity', 'acid', 'sonic', 'force', 'vitality', 'void', 'spirit', 'poison', 'mental', 'bleed'].includes(type)) return type;
    }
    return `(nessun tipo in «${label}»)`;
}

/**
 * Le spunte VERE della finestra, una per volta (famiglia di B416 / B305): con la spunta armata i titoli dei pulsanti devono dire quello che si tira.
 * Una per volta, perche' alcune si escludono; la finestra si riapre ogni volta (le spunte di un Colpo si spendono col tiro).
 */
async function compareArmed(view: Mounted, index: number, id: { subject: string; variant: string; item: string }, maxTicks: number): Promise<void> {
    const open = async () => {
        await act(async () => { clearArmedModifiers(); });
        await view.click(view.el.querySelectorAll('.weapon-card')[index]?.querySelector('.main-attack'));
    };
    await open();
    const boxes = () => Array.from(view.el.querySelectorAll<HTMLInputElement>('.weapon-actions-section input[type="checkbox"]'));
    const count = Math.min(boxes().length, maxTicks);
    for (let i = 0; i < count; i++) {
        await open();
        const box = boxes()[i];
        if (!box || box.checked || box.disabled) continue;
        const name = textOf(box.closest('label'));
        await view.click(box);
        const buttons = () => view.el.querySelectorAll<HTMLButtonElement>('.weapon-actions-grid .weapon-action-btn');
        const attackTitle = /1d20([+-]\d+)/.exec(buttons()[0]?.getAttribute('title') ?? '')?.[1];
        const damage = titleDamage(buttons()[3]?.getAttribute('title') ?? ': ');
        const last = () => view.api().rolls[view.api().rolls.length - 1];
        await view.click(buttons()[3]);
        const rolled = mergeSums(sumOfFormula(last().formula), flatSum(last().typedExtras));
        // una spunta «solo sul mancato / fallimento» cambia che cosa fa il pulsante, e l'etichetta del tiro lo dice: non e' il danno del titolo
        if (!/solo il danno|damage only/i.test(last().label)) {
            collector.check(sumText(mergeSums(damage.inRoll, { dice: {}, flat: damage.apart })) === sumText(rolled),
                { ...id, pair: 'colpi:danno titolo↔tiro (con spunta)', shown: sumText(mergeSums(damage.inRoll, { dice: {}, flat: damage.apart })), used: `${sumText(rolled)} («${last().label}»)`, context: name });
        }
        await open();
        const again = boxes()[i];
        if (!again || again.checked || again.disabled) continue;
        await view.click(again);
        const title = /1d20([+-]\d+)/.exec(buttons()[0]?.getAttribute('title') ?? '')?.[1];
        await view.click(buttons()[0]);
        // «tira due volte» (fortuna / sfortuna): la formula tirata e' 2d20+X
        collector.same(firstSigned(title ?? attackTitle), firstSigned(/^[12]d20([+-]\d+)/.exec(last().formula.replace(/\s+/g, ''))?.[1]), { ...id, context: name, pair: 'colpi:attacco titolo↔tiro (con spunta)' });
    }
    await act(async () => { clearArmedModifiers(); });
}

/** `full`: variante «base» (i tre attacchi e, se il piano le chiede, le spunte); nelle altre si saltano Pugno e Colpo di Scudo ripetuti e si tira solo il primo attacco */
async function compareDom(character: Character, subject: string, variant: string, full: boolean, plan: DomPlan): Promise<void> {
    const printed = getStrikeRows(character, { language: 'it' });
    const view = await mount('it', createElement(Harness, { initial: character }));
    try {
        const count = view.el.querySelectorAll('.weapon-card').length;
        collector.same(String(count), String(printed.length), { pair: 'colpi:numero di Colpi pannello↔stampa', subject, variant, item: 'elenco' });
        for (let index = 0; index < count; index++) {
            // si rilegge dal DOM a ogni giro: un clic puo' ricostruire le carte (spunte spese)
            const card = view.el.querySelectorAll('.weapon-card')[index];
            if (card.classList.contains('granted-inactive')) continue;
            const name = textOf(card.querySelector('.weapon-name'));
            const id = { subject, variant, item: `${name}#${index}` };
            const attackTexts = textOf(card.querySelector('.attack-bonus-value')).split('/');
            const cardDamageText = card.querySelector('.damage-row .damage-value')?.getAttribute('title') ?? '';
            const cardDamage = parseTypedDamageText(cardDamageText);
            const cardType = Object.keys(cardDamage)[0] ?? '';
            const rollButton = card.querySelector('.main-attack');
            const row = printed[index];
            // il nome della carta ha in coda le leghe dell'innovazione (« (ferro freddo)»), che la stampa tiene nelle note
            collector.same(`${name} | ${attackTexts.join('/')} | ${cardDamageText}`, `${[row?.name, ...(row?.notes.length ? [`(${row.notes.join(', ')})`] : [])].join(' ')} | ${row?.attackWithMAP} | ${row?.damage}`, { ...id, pair: 'colpi:carta↔stampa' });
            collector.same(firstSigned(attackTexts[0]), firstSigned(/[+-]\d+$/.exec(rollButton?.getAttribute('aria-label') ?? '')?.[0]), { ...id, pair: 'colpi:attacco carta↔etichetta del pulsante' });
            if ((!full || plan.onlyWeapons) && (/^(Pugno|Attacco con lo Scudo)$/.test(name))) continue;

            await view.click(rollButton);
            // solo la griglia dei tre attacchi e dei danni: i pulsanti del danno persistente stanno prima, nella stessa sezione
            const buttons = () => view.el.querySelectorAll<HTMLButtonElement>('.weapon-actions-grid .weapon-action-btn');
            const titles = Array.from(buttons()).map(b => b.getAttribute('title') ?? '');
            if (titles.length < 5) { collector.check(false, { ...id, pair: 'colpi:finestra dei dadi', shown: 'carta con tiro', used: `finestra con ${titles.length} pulsanti` }); continue; }
            collector.same(firstSigned(attackTexts[0]), firstSigned(/1d20([+-]\d+)/.exec(titles[0])?.[1]), { ...id, pair: 'colpi:attacco carta↔titolo finestra' });
            const last = () => view.api().rolls[view.api().rolls.length - 1];

            // danno normale e critico, prima dell'attacco: il tiro per colpire puo' armare spunte (Backswing) che sulla carta non ci sono ancora
            const normal = titleDamage(titles[3]);
            collector.same(sumText(totalOf(cardDamage)), sumText(mergeSums(normal.inRoll, { dice: {}, flat: normal.apart })), { ...id, pair: 'colpi:danno carta↔titolo finestra' });
            collector.same(cardType, normal.type, { ...id, pair: 'colpi:tipo di danno carta↔titolo finestra' });
            await view.click(buttons()[3]);
            const damageRoll = last();
            const rolled = mergeSums(sumOfFormula(damageRoll.formula), flatSum(damageRoll.typedExtras));
            collector.same(sumText(totalOf(cardDamage)), sumText(rolled), { ...id, pair: 'colpi:danno carta↔tiro' });
            collector.same(cardType, labelType(damageRoll.label), { ...id, pair: 'colpi:tipo di danno carta↔tiro' });
            // Le parti di un altro tipo che la carta dichiara («+1d6 fuoco»): il titolo del pulsante e l'etichetta del tiro (piu' i valori a parte) devono dirle
            const cardOthers = typedText(otherTypes(cardDamage, cardType));
            // le spunte delle rune elementali ACCESE sulla carta, con il loro dado
            const context = runeContext(Array.from(view.el.querySelectorAll('.weapon-card')[index].querySelectorAll('.elemental-rune-toggle.active .rune-type')).map(textOf).join('+'));
            collector.same(cardOthers, declaredOtherTypes(cardType, normal.noteText, normal.apartText), { ...id, context, pair: 'colpi:altri tipi carta↔titolo finestra' });
            const labelNotes = Array.from(damageRoll.label.matchAll(/\(([^()]*)\)/g)).map(m => m[1]).filter(text => /\d/.test(text));
            const apartRolled = (damageRoll.typedExtras ?? []).map(e => `+${e.value} ${e.damageType}`);
            collector.same(cardOthers, declaredOtherTypes(cardType, ...labelNotes, ...apartRolled), { ...id, context, pair: 'colpi:altri tipi carta↔tiro' });

            const critTitle = titleDamage(titles[4]);
            await view.click(buttons()[4]);
            const critRoll = last();
            collector.same(
                `${sumText(critTitle.inRoll)} · a parte ${critTitle.apart} · ×${critTitle.factor}`,
                `${sumText(sumOfFormula(critRoll.formula))} · a parte ${flatSum(critRoll.typedExtras).flat} · ×${critRoll.doubled ? critRoll.damageFactor ?? 2 : 1}`,
                { ...id, pair: 'colpi:critico titolo↔tiro' });

            for (const attack of full ? [0, 1, 2] : [0]) {
                await view.click(buttons()[attack]);
                collector.same(firstSigned(attackTexts[attack]), firstSigned(/^1d20([+-]\d+)/.exec(last().formula.replace(/\s+/g, ''))?.[1]), { ...id, pair: `colpi:attacco ${attack + 1} carta↔tiro` });
            }
            if (full && plan.ticks > 0) await compareArmed(view, index, id, plan.ticks);
        }
    } finally {
        await view.unmount();
    }
}

describe('audit K9: Colpi, valore mostrato ↔ valore tirato', () => {
    const all = loadFixtureSubjects().subjects;
    const subjects = pureSubjects(all);
    const domPlan = AUDIT_FULL ? FULL_DOM_PLAN : NORMAL_DOM_PLAN;

    beforeAll(async () => { await loadContentTranslations(); });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
    afterAll(() => { if (result) writeRaw(collector, result, PAIRS, { pureSubjects: subjects.length, domSubjects: domPlan.map(p => `${p.name} (base + ${p.variants.join(', ') || 'nessuna variante'})`) }); });

    it('gli strati puri hanno almeno una scheda per ogni classe dei dati', () => {
        const covered = new Set(subjects.map(s => s.classId));
        expect(classes.filter(c => !covered.has(c.id)).map(c => c.name)).toEqual([]);
    });

    it('funzioni pure: carta ↔ costruttore del tiro ↔ stampa sulle schede della modalita\' e le varianti', () => {
        const variants = AUDIT_FULL ? STRIKE_VARIANTS : STRIKE_VARIANTS.filter(v => NORMAL_PURE_VARIANTS.includes(v.name));
        for (const s of subjects) {
            const character = s.build();
            comparePure(character, s.name, 'base');
            for (const v of variants) {
                const next = v.apply(character);
                if (next) comparePure(next, s.name, v.name);
            }
        }
        if (AUDIT_FULL) expect(collector.compared.get('puro:danno carta↔tiro') ?? 0).toBeGreaterThan(800);
    }, 600_000);

    it('pannelli veri: carta ↔ finestra dei dadi ↔ tiro ↔ stampa sul campione e le varianti', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        for (const plan of domPlan) {
            const character = fixture(plan.name);
            await compareDom(character, plan.name, 'base', true, plan);
            for (const wanted of plan.variants) {
                const next = STRIKE_VARIANTS.find(x => x.name === wanted)!.apply(character);
                // nel campione scritto a mano della modalita' normale una variante che non cambia niente vorrebbe dire che non prova quello che dichiara;
                // nel giro completo le varianti si applicano a tutte le schede, e senza un'arma adatta si saltano
                if (!AUDIT_FULL) expect(next, `${plan.name}: la variante «${wanted}» non cambia niente`).toBeDefined();
                if (next) await compareDom(next, plan.name, wanted, false, plan);
            }
        }
        if (AUDIT_FULL) expect(collector.compared.get('colpi:danno carta↔tiro') ?? 0).toBeGreaterThanOrEqual(50);
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Parity.known.ts (difetto) o nelle eccezioni (voluta): una differenza nuova e\' rossa', () => {
        result = classifyFindings('strikes', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(result.unclassified.slice(0, 60).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
    });

    it('nessuna riga di KNOWN o di eccezione che non copre piu\' niente (difetto corretto: togliere la riga)', () => {
        const r = classifyFindings('strikes', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(r.staleKnown).toEqual([]);
        expect(r.staleExceptions).toEqual([]);
    });

    it('ogni riga nota ha esattamente i casi di KNOWN_CASES, e sta su coppie che discriminano', () => {
        const r = classifyFindings('strikes', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(changedCases(r, KNOWN_CASES), 'di piu\' = difetto nuovo sotto una riga nota; di meno = corretto in parte, aggiorna KNOWN_CASES').toEqual([]);
        expect(knownOnNonDiscriminating(r, PAIRS)).toEqual([]);
    });
});
