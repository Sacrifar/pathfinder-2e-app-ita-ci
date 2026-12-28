// @vitest-environment happy-dom
/**
 * Audit K9, famiglia IMPULSI del Cineticista (storici B008, B035, B048, B305): il pannello Impulsi vero.
 *  - attacco: somma delle voci dell'intestazione ↔ card (Esplosione e impulsi d'attacco) ↔ titolo della finestra dei dadi ↔ formula tirata;
 *  - danno: formula della card ↔ titolo del pulsante nella finestra ↔ formula tirata (e il tipo di danno nel titolo);
 *  - con una spunta armata nella finestra (attacco e danni): titolo ↔ tiro.
 * Grezzo in audit-out/k9-impulses.json.
 */
import { act, createElement, useState } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../types';
import { loadContentTranslations } from '../data/i18n';
import { ImpulsePanel } from '../components/desktop/ImpulsePanel';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { clearArmedModifiers, scopedModifierId, setArmedModifier } from '../utils/optionalRollStore';
import type { OptionalRollModifier } from '../utils/situationalEffects';
import {
    AUDIT_FULL, Collector, canonicalType, changedCases, classifyFindings, findingLine, knownOnNonDiscriminating, pairDecl, type PairDecl,fixture, formulaTerms, mount, parseTypedDamageText, sumOfFormula, sumText, textOf, totalOf, writeRaw,
    type Classified, type DamageSum, type Mounted,
} from './k9ParityLib';
import { conditionsAndBuffs, type Variant } from './k9Variants';
import { K9_EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './k9Parity.known';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('niente 3D nell\'audit')); } clear() { /* niente */ } roll() { /* niente */ } } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const collector = new Collector('impulses');
const notCompared: string[] = [];
let result: Classified;

/** Le coppie dichiarate della famiglia: ognuna deve avere almeno un confronto in entrambe le modalita' */
const PAIRS: PairDecl[] = [
    pairDecl('impulsi:attacco intestazione↔card', 'guardia', 'getImpulseAttackBreakdown per entrambi; l\'intestazione scrive le voci a parte, e se ne salta una si vede (B048)'),
    pairDecl('impulsi:attacco card↔titolo finestra', 'guardia', 'la stessa espressione (getBlastAttackBonus) per la card e per i dati del tiro'),
    pairDecl('impulsi:danno card↔titolo finestra', 'guardia', 'nell\'Esplosione e\' la stessa stringa; negli altri impulsi le stesse parti (getImpulseDamageParts)'),
    pairDecl('impulsi:tipo di danno nel titolo', 'guardia', 'il titolo deve scrivere il tipo che sta negli stessi dati (B008)'),
    pairDecl('impulsi:danno titolo↔tiro', 'guardia', 'gli stessi dati e le stesse funzioni delle spunte per titolo e tiro'),
    pairDecl('impulsi:attacco titolo↔tiro', 'identita', 'impulseData.attackBonus mostrato e passato al tiro'),
    pairDecl('impulsi:danno titolo↔tiro (con spunta)', 'guardia', 'previewArmedToFormula delega ad applyArmedToFormula (B305)'),
    pairDecl('impulsi:attacco titolo↔tiro (con spunta)', 'guardia', 'planImpulseAttack per il titolo (senza spendere) e per il tiro (K9-06 corretto)'),
];

const FULL_SUBJECTS = [
    'E-cineta-weapon-infusion-L5', 'G-cineta-scudi-frantumati-L12', 'Q08-cinetista-body-of-air-L14', 'Q24-cinetista-acqua-aura-L13', 'taren-L8',
];
/** Modalita' normale: Weapon Infusion (la prova di B305 e' su questa scheda) e un Cineticista d'Aria con piu' impulsi */
const NORMAL_SUBJECTS = ['E-cineta-weapon-infusion-L5', 'taren-L8'];
const DOM_SUBJECTS = AUDIT_FULL ? FULL_SUBJECTS : NORMAL_SUBJECTS;

const impulseBuffs: Variant = {
    name: 'buff-impulsi',
    apply: c => recalculateCharacter({
        ...c, buffs: [...(c.buffs ?? []),
            { id: 'k9-imp-atk', name: 'K9 attacco', bonus: 1, type: 'item', selector: 'attack' },
            { id: 'k9-imp-dmg', name: 'K9 danno', bonus: 2, type: 'status', selector: 'damage' },
        ],
    }),
};

function Harness({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    return createElement('div', null,
        createElement(ImpulsePanel, { character, onCharacterUpdate: (next: Character) => setCharacter(recalculateCharacter(next)) }),
        createElement(GlobalDiceDisplay));
}

const attackFrom = (text: string): string | undefined => {
    const m = /([+-]\d+)/.exec(text);
    return m ? String(Number(m[1])) : undefined;
};

/** Titolo di un pulsante di danno d'impulso → totale: tutti i termini scritti (anche persistente a parte); sul critico «(…)×2 + extra» */
function titleSum(title: string): { all: DamageSum; initial: DamageSum; types: string[] } {
    const body = title.slice(title.indexOf(': ') + 2);
    const parsed = parseTypedDamageText(body);
    const initialOnly = Object.fromEntries(Object.entries(parsed).filter(([type]) => !/^persistent/.test(type)));
    return { all: totalOf(parsed), initial: totalOf(initialOnly), types: Object.keys(parsed).map(canonicalType) };
}

interface Card { name: string; attack?: string; damage?: string; open: () => HTMLElement | null }

function cards(el: HTMLElement): Card[] {
    const out: Card[] = [];
    el.querySelectorAll('.impulse-card.blast-card').forEach((card, index) => {
        const button = card.querySelector<HTMLElement>('.blast-dice-btn.attack');
        if (!button) return;
        const label = textOf(button);
        const hasAttack = /^[+-]\d+/.test(label);
        const damageText = hasAttack ? label.replace(/^[+-]\d+\s*(·\s*)?/, '') : label;
        // il tipo di danno della card sta in un'icona: la formula e' nel testo
        out.push({
            name: `${textOf(card.querySelector('.impulse-name'))} ${textOf(card.querySelector('.impulse-cost'))}#${index}`,
            attack: hasAttack ? attackFrom(label) : undefined,
            damage: /\d/.test(damageText) ? damageText : undefined,
            open: () => el.querySelectorAll('.impulse-card.blast-card')[index].querySelector<HTMLElement>('.blast-dice-btn.attack'),
        });
    });
    return out;
}

async function compareWindow(view: Mounted, card: Card, id: { subject: string; variant: string; item: string }, ticked: boolean): Promise<void> {
    view.api().clearPendingData();
    await view.click(card.open());
    const data = view.api().pendingImpulseData;
    if (!data) { notCompared.push(`${id.subject} ${id.variant} ${id.item}: il pulsante non apre la finestra`); return; }
    if (ticked) {
        // spunta di circostanza armata come fa la finestra (una per l'attacco, una per i danni), legata a questo impulso
        const tick = (selector: 'impulse-attack' | 'impulse-damage'): OptionalRollModifier => ({
            id: scopedModifierId(data.scopeKey ?? '', `k9-${selector}`), name: `K9 ${selector}`, bonus: 3, bonusType: 'circumstance', selectors: [selector], conditions: [], source: 'K9',
        });
        await act(async () => { setArmedModifier(tick('impulse-attack'), true); setArmedModifier(tick('impulse-damage'), true); });
    }
    const buttons = () => Array.from(view.el.querySelectorAll<HTMLElement>('.weapon-actions-section .weapon-action-btn'));
    const attackButtons = () => buttons().filter(b => b.classList.contains('attack-btn'));
    const damageButtons = () => buttons().filter(b => b.classList.contains('damage-btn') && !b.classList.contains('crit-btn'));
    const attackTitle = attackButtons()[0]?.getAttribute('title') ?? '';
    const titleAttack = /1d20\+?(-?\d+)/.exec(attackTitle)?.[1];
    const damageTitle = damageButtons()[0]?.getAttribute('title') ?? '';
    const lastRoll = () => view.api().rolls[view.api().rolls.length - 1];
    const suffix = ticked ? ' (con spunta)' : '';

    if (card.attack !== undefined && !ticked) collector.same(card.attack, titleAttack === undefined ? '(nessun pulsante d\'attacco)' : String(Number(titleAttack)), { ...id, pair: 'impulsi:attacco card↔titolo finestra' });
    if (card.damage !== undefined && damageButtons()[0] && !ticked) {
        const title = titleSum(damageTitle);
        const cardSum = totalOf(parseTypedDamageText(card.damage));
        collector.check(sumText(cardSum) === sumText(title.all) || sumText(cardSum) === sumText(title.initial),
            { ...id, pair: 'impulsi:danno card↔titolo finestra', shown: `${sumText(cardSum)} («${card.damage}»)`, used: `${sumText(title.all)} («${damageTitle}»)` });
        const expected = data.damageType ? canonicalType(data.damageType.replace(/^persistent\s+/, '')) : undefined;
        if (expected) collector.check(title.types.some(t => t.replace(/^persistent\s+/, '') === expected), { ...id, pair: 'impulsi:tipo di danno nel titolo', shown: damageTitle, used: expected });
    }

    // il danno si tira prima dell'attacco: le spunte armate si spendono con il tiro che le usa
    if (damageButtons()[0]) {
        const title = titleSum(damageTitle);
        await view.click(damageButtons()[0]);
        const rolled = lastRoll();
        const total = sumOfFormula(rolled.formula);
        total.flat += (rolled.typedExtras ?? []).reduce((n, e) => n + e.value, 0);
        const flatOnly = (sum: DamageSum) => sumText(sum);
        collector.check(flatOnly(total) === sumText(title.initial) || flatOnly(total) === sumText(title.all),
            { ...id, pair: `impulsi:danno titolo↔tiro${suffix}`, shown: `${sumText(title.all)} («${damageTitle}»)`, used: `${sumText(total)} («${rolled.formula}»)` });
    }
    if (attackButtons()[0]) {
        await view.click(attackButtons()[0]);
        const rolled = /^1d20([+-]\d+)/.exec(lastRoll().formula.replace(/\s+/g, ''))?.[1];
        collector.same(String(Number(titleAttack)), String(Number(rolled)), { ...id, pair: `impulsi:attacco titolo↔tiro${suffix}` });
    }
    await act(async () => { clearArmedModifiers(); });
}

async function compareImpulses(character: Character, subject: string, variant: string): Promise<void> {
    const view = await mount('it', createElement(Harness, { initial: character }));
    try {
        // intestazione: «Cos +4 | Comp +2 | Liv +5 | Altro +0» = il bonus delle card
        const breakdown = Array.from(view.el.querySelectorAll('.impulse-proficiencies-header .stat-breakdown > span:not(.separator)'))
            .map(span => formulaTerms(textOf(span).replace(/^\D*?(?=[+-]\d)/, '')).reduce((n, t) => n + t.amount, 0));
        const headerTotal = String(breakdown.reduce((a, b) => a + b, 0));
        const check = async (suffix: string) => {
            const list = cards(view.el);
            for (const card of list) {
                const id = { subject, variant: `${variant}${suffix}`, item: card.name };
                if (card.attack !== undefined) collector.same(headerTotal, card.attack, { ...id, pair: 'impulsi:attacco intestazione↔card' });
                await compareWindow(view, card, id, false);
                await compareWindow(view, card, id, true);
            }
            return list.length;
        };
        const count = await check('');
        if (count === 0) notCompared.push(`${subject} ${variant}: nessuna card con un tiro`);
        // la stessa Esplosione in mischia (spunta «Mischia» della card)
        const meleeBoxes = () => Array.from(view.el.querySelectorAll<HTMLInputElement>('.blast-card .blast-options .blast-option-checkbox input[type="checkbox"]'))
            .filter(box => /Mischia/i.test(textOf(box.parentElement)));
        const total = meleeBoxes().length;
        for (let i = 0; i < total; i++) await view.click(meleeBoxes()[i]);
        if (total) await check('-mischia');
    } finally {
        await view.unmount();
    }
}

describe('audit K9: impulsi, intestazione ↔ card ↔ finestra dei dadi ↔ tiro', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); clearArmedModifiers(); });
    afterAll(() => { if (result) writeRaw(collector, result, PAIRS, { domSubjects: DOM_SUBJECTS.length, notCompared }); });

    it('il pannello vero sul campione di Cineticisti, a riposo, con buff e con condizioni', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        for (const name of DOM_SUBJECTS) {
            const character = fixture(name);
            await compareImpulses(character, name, 'base');
            for (const v of [impulseBuffs, conditionsAndBuffs]) {
                const next = v.apply(character);
                if (next) await compareImpulses(next, name, v.name);
            }
        }
        if (AUDIT_FULL) {
            expect(collector.compared.get('impulsi:attacco intestazione↔card') ?? 0).toBeGreaterThanOrEqual(25);
            expect(collector.compared.get('impulsi:danno titolo↔tiro') ?? 0).toBeGreaterThanOrEqual(60);
        }
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Parity.known.ts (difetto) o nelle eccezioni (voluta): una differenza nuova e\' rossa', () => {
        result = classifyFindings('impulses', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(result.unclassified.slice(0, 60).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
    });

    it('nessuna riga di KNOWN o di eccezione che non copre piu\' niente (difetto corretto: togliere la riga)', () => {
        const r = classifyFindings('impulses', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(r.staleKnown).toEqual([]);
        expect(r.staleExceptions).toEqual([]);
    });

    it('ogni riga nota ha esattamente i casi di KNOWN_CASES, e sta su coppie che discriminano', () => {
        const r = classifyFindings('impulses', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(changedCases(r, KNOWN_CASES), 'di piu\' = difetto nuovo sotto una riga nota; di meno = corretto in parte, aggiorna KNOWN_CASES').toEqual([]);
        expect(knownOnNonDiscriminating(r, PAIRS)).toEqual([]);
    });
});
