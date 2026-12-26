// @vitest-environment happy-dom
/**
 * Audit K9, famiglia INCANTESIMI (storici B032, B037, B061): il pannello Incantesimi vero, sottoscheda per sottoscheda e riga per riga.
 *  - CD e attacco: strisce / intestazioni della sottoscheda ↔ finestra dei dadi aperta dalla riga ↔ formula del tiro d'attacco;
 *  - danno: cella della riga ↔ titolo del pulsante nella finestra ↔ formula tirata;
 *  - stampa: le coppie attacco/CD della pagina incantesimi ↔ quelle delle strisce a schermo.
 * Grezzo in audit-out/k9-spells.json (con le righe non confrontabili in `notCompared`).
 */
import { act, createElement, useState } from 'react';
import { clearArmedModifiers } from '../utils/optionalRollStore';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character, InnateSpell } from '../types';
import { getSpells } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { SpellsPanel } from '../components/desktop/SpellsPanel';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import { getSpellPrintData } from '../utils/printSpells';
import { buildPrintPage4 } from '../utils/printSpellPage';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { isPsycheUnleashed, unleashPsyche } from '../utils/psychicUnleashPsyche';
import { it as itDictionary } from '../i18n/it';
import { en as enDictionary } from '../i18n/en';
import {
    Collector, changedCases, classifyFindings, damageCellBranch, findingLine, knownOnNonDiscriminating, pairDecl, type PairDecl,fixture, mount, parseTypedDamageText, sumOfFormula, sumText, textOf, totalOf, writeRaw, type Classified, type Mounted,
} from './k9ParityLib';
import { conditionsAndBuffs } from './k9Variants';
import { K9_EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './k9Parity.known';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('niente 3D nell\'audit')); } clear() { /* niente */ } roll() { /* niente */ } } }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const collector = new Collector('spells');
const notCompared: string[] = [];
let result: Classified;

/** Le coppie dichiarate della famiglia: ognuna deve avere almeno un confronto. Questa famiglia e' identica nelle due modalita' (dura pochi secondi) */
const PAIRS: PairDecl[] = [
    pairDecl('incantesimi:CD striscia↔finestra', 'discrimina', 'la FONTE dei numeri e\' scelta due volte (strisce del pannello e buildSpellRollData), sopra getSpellcastingStats (B037)'),
    pairDecl('incantesimi:attacco striscia↔finestra', 'discrimina', 'come la CD'),
    pairDecl('incantesimi:attacco finestra↔tiro', 'identita', 'spellData.spellAttack mostrato e passato al tiro'),
    pairDecl('incantesimi:danno riga↔finestra', 'discrimina', 'la riga e buildSpellRollData assemblano il danno ognuno per conto suo (B061)'),
    pairDecl('incantesimi:danno finestra↔tiro', 'guardia', 'la stessa spellData.damage per il titolo e per il tiro'),
    pairDecl('incantesimi:danno titolo↔tiro (con spunte)', 'guardia', 'planSpellDamage per il titolo (senza spendere) e per il tiro (K9-08 corretto)'),
    pairDecl('incantesimi:attacco titolo↔tiro (con spunte)', 'guardia', 'planSpellAttack per il titolo e per il tiro (K9-07 corretto)'),
    pairDecl('incantesimi:strisce a schermo↔stampa', 'guardia', 'le stesse funzioni (getSpellcastingStats, getInnateStripRows, getFocusStatsGroups)'),
];

/** Righe al massimo aperte per sottoscheda: la prima di ogni incantesimo diverso */
const MAX_ROWS = 12;

const DOM_SUBJECTS = [
    'Q10-mago-maestria-evocazioni-L20', 'Q10o-mago-oggetti-incantesimi-L10', 'Q11b-stregone-innato-L20', 'Q12-bardo-composizioni-L20',
    'Q13-chierico-fonte-divina-L12', 'Q13c-chierico-oggetti-harm-heal-L12', 'Q14b-strega-segreto-spirituale-L20', 'Q16-druido-forme-ordini-L12',
    'Q21d-psichico-L14', 'Q23b-guerriero-innati-focus-L14', 'Q30-mago-archetipi-incantesimi-L10', 'Q09-automa-augmentation-L17',
    'G-necromante-aura-ectoplasmatica-L18',
];

/** Un innato aggiunto a mano. NIENTE ricalcolo: ricostruisce gli innati da talenti e origine e toglierebbe quello di prova (per questo questi casi
 * girano solo a riposo; il pannello ricalcola solo quando la scheda cambia, e qui si leggono finestre e tiri) */
const withInnate = (base: Character, name: string, tradition: InnateSpell['tradition']): Character => {
    const spell = getSpells().find(s => s.name === name);
    if (!spell) throw new Error(`incantesimo assente dai dati: ${name}`);
    const sc = base.spellcasting!;
    return { ...base, spellcasting: { ...sc, innateSpells: [...(sc.innateSpells ?? []), { spellId: spell.id, uses: 999, maxUses: 999, source: 'k9', tradition } as InnateSpell] } };
};

/** B037: un innato su un personaggio con SOLI incantesimi di focalizzazione (intestazione con un'altra caratteristica) */
const BUILT: Array<{ name: string; build: () => Character }> = [
    { name: 'memoria:Campione con innato divino', build: () => withInnate(fixture('Q07-campione-zelo-L16'), 'Divine Lance', 'divine') },
    // incantesimi con tiro per colpire da fonte innata sopra un incantatore di classe (Intelligenza e Carisma diversi)
    { name: 'memoria:Mago con innato occulto', build: () => withInnate(fixture('Q10-mago-maestria-evocazioni-L20'), 'Telekinetic Projectile', 'occult') },
    { name: 'memoria:Chierico con innato arcano', build: () => withInnate(fixture('Q13-chierico-fonte-divina-L12'), 'Ignition', 'arcane') },
    // il Bardo ha la spunta vera dell'Inno di Coraggio sul tiro per colpire
    { name: 'memoria:Bardo con innato da attacco', build: () => withInnate(fixture('Q12-bardo-composizioni-L20'), 'Telekinetic Projectile', 'occult') },
    // B061: Psiche scatenata (+2 x rango al danno) su un incantesimo del repertorio e su un innato (la fixture dello Psichico non ha incantesimi)
    { name: 'memoria:Psichico con Psiche scatenata', build: () => unleashedPsychic() },
];

function unleashedPsychic(): Character {
    const base = fixture('Q21d-psichico-L14');
    const known = ['Breathe Fire', 'Lightning Bolt'].map(name => {
        const spell = getSpells().find(s => s.name === name);
        if (!spell) throw new Error(`incantesimo assente dai dati: ${name}`);
        return spell.id;
    });
    const character = withInnate({ ...base, spellcasting: { ...base.spellcasting!, knownSpells: known } }, 'Telekinetic Projectile', 'occult');
    const unleashed = unleashPsyche(character);
    if (!isPsycheUnleashed(unleashed)) throw new Error('la Psiche non risulta scatenata: il caso B061 non proverebbe niente');
    return unleashed;
}

function Harness({ initial }: { initial: Character }) {
    const [character, setCharacter] = useState(initial);
    return createElement('div', null,
        createElement(SpellsPanel, { character, onCharacterUpdate: (next: Character) => setCharacter(recalculateCharacter(next)) }),
        createElement(GlobalDiceDisplay));
}

const ATTACK_LABEL = itDictionary['stats.spellAttack'] ?? 'Attacco';
const DC_LABEL = itDictionary['stats.spellDC'] ?? 'CD';
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Titolo di un pulsante di guarigione («Guarigione: …» / «Healing: …»), con la parola del dizionario: sceglie il ramo della cella, non esclude controlli */
const HEALING_TITLE = new RegExp(`^(${[itDictionary, enDictionary].map(d => escape(d['spell.healing'])).join('|')}):`, 'i');

interface ScreenStat { attack: string; dc: string; where: string }

/** Le coppie attacco/CD scritte nella sottoscheda aperta: intestazione grande, strisce innate, righe di focalizzazione e di dedizione */
function screenStats(panel: Element): ScreenStat[] {
    const out: ScreenStat[] = [];
    const header = panel.querySelector('.spell-stats-header');
    if (header) {
        out.push({
            attack: String(Number(textOf(header.querySelector('.spell-attack-section .stat-value')))),
            dc: /\d+/.exec(textOf(header.querySelector('.spell-dc-section .stat-value')))?.[0] ?? '?', where: 'intestazione',
        });
    }
    const attackRe = new RegExp(`^${escape(ATTACK_LABEL)}\\s*([+-]\\d+)$`);
    const dcRe = new RegExp(`^${escape(DC_LABEL)}\\s*(\\d+)$`);
    for (const span of Array.from(panel.querySelectorAll('span'))) {
        const attack = attackRe.exec(textOf(span))?.[1];
        if (!attack) continue;
        const dc = Array.from(span.parentElement!.querySelectorAll(':scope > span')).map(s => dcRe.exec(textOf(s))?.[1]).find(Boolean);
        out.push({ attack: String(Number(attack)), dc: dc ?? '?', where: textOf(span.parentElement).slice(0, 60) });
    }
    return out;
}

const pairText = (s: { attack: string; dc: string }) => `attacco ${s.attack} / CD ${s.dc}`;

/** Il totale (dadi e piatto) del PRIMO danno scritto in un testo; senza la coda «(+N cura)» delle varianti e senza il persistente */
function firstDamage(text: string): string {
    const clean = text.replace(/\([^)]*\)/g, ' ').split(/\s\+\s(?=\d+(?:d\d+)?\s+(?:\S+\s+persistente|persistente))/)[0];
    const parsed = parseTypedDamageText(clean);
    const entries = Object.fromEntries(Object.entries(parsed).filter(([type]) => !/^persistent/.test(type)));
    return sumText(totalOf(entries));
}

async function compareTab(view: Mounted, subject: string, variant: string, tabName: string, allStats: ScreenStat[]): Promise<void> {
    const panel = () => view.el.querySelector('.spells-tab-content') ?? view.el;
    for (const toggle of Array.from(panel().querySelectorAll('.spell-rank-toggle[aria-expanded="false"]'))) await view.click(toggle);
    const stats = screenStats(panel());
    allStats.push(...stats);
    const rowsNow = () => Array.from(panel().querySelectorAll<HTMLElement>('.spell-row:not(.placeholder)'));
    const seen = new Set<string>();
    let opened = 0;
    for (let index = 0; index < rowsNow().length && opened < MAX_ROWS; index++) {
        const row = rowsNow()[index];
        const name = textOf(row.querySelector('.spell-name-text') ?? row.querySelector('.spell-row-name'));
        if (!name || seen.has(name)) continue;
        seen.add(name);
        const itemRow = !!row.querySelector('.custom-item-hint');
        const innateRow = !!row.querySelector('.spell-row-uses') && !itemRow;
        const opener = innateRow ? row : row.querySelector<HTMLElement>('.spell-row-actions.clickable');
        const id = { subject, variant, item: `${tabName}: ${name}` };
        if (!opener || itemRow) {
            // «Concessi da oggetti»: la finestra si apre solo lanciando (si consuma l'uso); si prova col pulsante «Lancia»
            const cast = itemRow ? row.querySelector<HTMLButtonElement>('.spell-row-cast .spell-cast-btn:not([disabled]):not(.spell-summon-btn)') : null;
            if (!cast) { notCompared.push(`${subject} ${variant} ${id.item}: nessun modo di aprire la finestra dalla riga`); continue; }
        }
        const rowDamageTitle = rowsNow()[index].querySelector('.spell-row-damage')?.getAttribute('title') ?? textOf(rowsNow()[index].querySelector('.spell-row-damage'));
        const rowDamageCell = textOf(rowsNow()[index].querySelector('.spell-row-damage'));
        view.api().clearPendingData();
        await view.click(itemRow ? rowsNow()[index].querySelector('.spell-row-cast .spell-cast-btn:not([disabled]):not(.spell-summon-btn)') : opener);
        const data = view.api().pendingSpellData;
        if (!data) { notCompared.push(`${subject} ${variant} ${id.item}: il clic non apre la finestra (niente da tirare)`); continue; }
        opened++;
        const section = view.el.querySelector('.weapon-actions-section');
        const buttons = Array.from(section?.querySelectorAll<HTMLElement>('.weapon-action-btn') ?? []);
        const attackButton = buttons.find(b => b.classList.contains('attack-btn'));
        const dcBox = buttons.find(b => !b.classList.contains('attack-btn') && !b.classList.contains('damage-btn'));
        const windowDc = /(\d+)$/.exec(textOf(dcBox))?.[1];
        const windowAttack = attackButton ? String(Number(/1d20\+?(-?\d+)/.exec(attackButton.getAttribute('title') ?? '')?.[1])) : undefined;

        // quali numeri a schermo valgono per questa riga: quelli della sottoscheda (una riga sola = uguaglianza secca)
        if (stats.length === 0) notCompared.push(`${subject} ${variant} ${id.item}: la sottoscheda non scrive nessuna CD / attacco`);
        else {
            if (windowDc !== undefined) {
                collector.check(stats.some(s => s.dc === windowDc), { ...id, pair: 'incantesimi:CD striscia↔finestra', shown: stats.map(s => s.dc).join(' o '), used: windowDc });
            }
            if (windowAttack !== undefined) {
                const match = stats.some(s => s.attack === windowAttack && (windowDc === undefined || s.dc === windowDc));
                collector.check(match, { ...id, pair: 'incantesimi:attacco striscia↔finestra', shown: stats.map(pairText).join(' o '), used: `attacco ${windowAttack} / CD ${windowDc ?? '—'}` });
            }
        }
        const lastRoll = () => view.api().rolls[view.api().rolls.length - 1];

        // danno: riga ↔ finestra ↔ tiro
        const damageButton = buttons.find(b => b.classList.contains('damage-btn') && !b.classList.contains('crit-btn'));
        const damageTitle = damageButton?.getAttribute('title') ?? '';
        if (damageButton && data.damage) {
            const inWindow = firstDamage(damageTitle.slice(damageTitle.indexOf(': ') + 2));
            if (/\d/.test(rowDamageCell)) {
                // cella a due rami («Guarigione: 42 · Danni: 7d6»): ogni pulsante si confronta col proprio ramo
                const inRow = firstDamage(damageCellBranch(rowDamageTitle, HEALING_TITLE.test(damageTitle)));
                collector.check(inRow === inWindow, { ...id, pair: 'incantesimi:danno riga↔finestra', shown: `${inRow} («${rowDamageTitle}»)`, used: `${inWindow} («${damageTitle}»)` });
            } else {
                collector.check(false, { ...id, pair: 'incantesimi:danno riga↔finestra', shown: `riga senza danno («${rowDamageCell}»)`, used: inWindow });
            }
        }
        if (attackButton) {
            await view.click(attackButton);
            collector.same(windowAttack!, String(Number(/^1d20([+-]\d+)/.exec(lastRoll().formula.replace(/\s+/g, ''))?.[1])), { ...id, pair: 'incantesimi:attacco finestra↔tiro' });
        }
        if (damageButton && data.damage) {
            const again = Array.from(view.el.querySelectorAll<HTMLElement>('.weapon-actions-section .damage-btn:not(.crit-btn)'))[0];
            await view.click(again);
            const rolled = lastRoll();
            const extras = (rolled.typedExtras ?? []).reduce((n, e) => n + e.value, 0);
            const total = sumOfFormula(rolled.formula);
            total.flat += extras;
            collector.same(firstDamage(damageTitle.slice(damageTitle.indexOf(': ') + 2)), sumText(total), { ...id, pair: 'incantesimi:danno finestra↔tiro' });
        }
        await compareTicked(view, id, rowsNow, index, itemRow ? null : innateRow);
    }
}

/** Le spunte VERE della finestra (Inno di Coraggio, bersaglio impreparato, Burn It!...): armate tutte, i titoli dei pulsanti devono dire quello che si tira */
async function compareTicked(view: Mounted, id: { subject: string; variant: string; item: string }, rowsNow: () => HTMLElement[], index: number, innateRow: boolean | null): Promise<void> {
    if (innateRow === null) return; // riga da oggetto: riaprirla consumerebbe un altro uso
    const row = rowsNow()[index];
    view.api().clearPendingData();
    await view.click(innateRow ? row : row.querySelector('.spell-row-actions.clickable'));
    const section = () => view.el.querySelector('.weapon-actions-section');
    const boxes = () => Array.from(section()?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []);
    const count = boxes().length;
    if (count === 0) return;
    for (let i = 0; i < count; i++) { const box = boxes()[i]; if (box && !box.checked && !box.disabled) await view.click(box); }
    const button = (selector: string) => section()?.querySelector<HTMLElement>(selector) ?? null;
    const names = Array.from(section()?.querySelectorAll('label') ?? []).map(textOf).join('; ');
    const damageButton = button('.damage-btn:not(.crit-btn)');
    const damageTitle = damageButton?.getAttribute('title') ?? '';
    const attackTitle = button('.attack-btn')?.getAttribute('title') ?? '';
    const lastRoll = () => view.api().rolls[view.api().rolls.length - 1];
    if (damageButton && /\d/.test(damageTitle)) {
        await view.click(damageButton);
        const total = sumOfFormula(lastRoll().formula);
        total.flat += (lastRoll().typedExtras ?? []).reduce((n, e) => n + e.value, 0);
        collector.check(firstDamage(damageTitle.slice(damageTitle.indexOf(': ') + 2)) === sumText(total),
            { ...id, pair: 'incantesimi:danno titolo↔tiro (con spunte)', shown: damageTitle, used: lastRoll().formula, context: names });
    }
    if (attackTitle && button('.attack-btn')) {
        await view.click(button('.attack-btn'));
        collector.check(Number(/1d20\+?(-?\d+)/.exec(attackTitle)?.[1]) === Number(/^1d20([+-]\d+)/.exec(lastRoll().formula.replace(/\s+/g, ''))?.[1]),
            { ...id, pair: 'incantesimi:attacco titolo↔tiro (con spunte)', shown: attackTitle, used: lastRoll().formula, context: names });
    }
    await act(async () => { clearArmedModifiers(); });
}

async function compareSpells(character: Character, subject: string, variant: string): Promise<void> {
    const view = await mount('it', createElement(Harness, { initial: character }));
    const allStats: ScreenStat[] = [];
    try {
        const tabs = Array.from(view.el.querySelectorAll('.subtab-btn')).length;
        if (tabs === 0) await compareTab(view, subject, variant, 'incantesimi', allStats);
        for (let i = 0; i < tabs; i++) {
            const tab = view.el.querySelectorAll('.subtab-btn')[i];
            await view.click(tab);
            await compareTab(view, subject, variant, textOf(tab).replace(/\s*\(?\d+\)?$/, ''), allStats);
        }
    } finally {
        await view.unmount();
    }
    // stampa: le stesse coppie attacco/CD delle strisce a schermo
    const page = buildPrintPage4(character, 'it');
    if (!page) return;
    const printed = new Set<string>();
    const walk = (value: unknown): void => {
        if (Array.isArray(value)) { value.forEach(walk); return; }
        if (!value || typeof value !== 'object') return;
        const line = value as { kind?: string; attack?: unknown; dc?: unknown };
        if ((line.kind === 'stats' || line.kind === 'entry') && typeof line.attack === 'number' && typeof line.dc === 'number') printed.add(pairText({ attack: String(line.attack), dc: String(line.dc) }));
        // i numeri stampati da un oggetto hanno una riga loro
        if (line.kind === 'item-stats' && typeof line.attack === 'number' && typeof line.dc === 'number') printed.add(pairText({ attack: String(line.attack), dc: String(line.dc) }));
        Object.values(value).forEach(walk);
    };
    walk(page);
    const onScreen = new Set(allStats.filter(s => s.dc !== '?').map(pairText));
    collector.same([...onScreen].sort().join('; '), [...printed].sort().join('; '), { subject, variant, item: 'coppie attacco/CD', pair: 'incantesimi:strisce a schermo↔stampa' });
    expect(getSpellPrintData(character).hasContent).toBe(true);
}

describe('audit K9: incantesimi, striscia ↔ riga ↔ finestra dei dadi ↔ tiro ↔ stampa', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
    afterAll(() => { if (result) writeRaw(collector, result, PAIRS, { domSubjects: DOM_SUBJECTS.length + BUILT.length, notCompared }); });

    it('il pannello vero sul campione di incantatori, a riposo e con condizioni e buff, piu\' i casi costruiti', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        const subjects = [...DOM_SUBJECTS.map(name => ({ name, build: () => fixture(name) })), ...BUILT];
        for (const s of subjects) {
            const character = s.build();
            if (!character.spellcasting) { notCompared.push(`${s.name}: senza incantesimi`); continue; }
            await compareSpells(character, s.name, 'base');
            if (s.name.startsWith('memoria:')) continue;
            const shaken = conditionsAndBuffs.apply(character);
            if (shaken) await compareSpells(shaken, s.name, conditionsAndBuffs.name);
        }
        expect(collector.compared.get('incantesimi:CD striscia↔finestra') ?? 0).toBeGreaterThan(80);
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Parity.known.ts (difetto) o nelle eccezioni (voluta): una differenza nuova e\' rossa', () => {
        result = classifyFindings('spells', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(result.unclassified.slice(0, 60).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
    });

    it('nessuna riga di KNOWN o di eccezione che non copre piu\' niente (difetto corretto: togliere la riga)', () => {
        const r = classifyFindings('spells', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(r.staleKnown).toEqual([]);
        expect(r.staleExceptions).toEqual([]);
    });

    it('ogni riga nota ha esattamente i casi di KNOWN_CASES, e sta su coppie che discriminano', () => {
        const r = classifyFindings('spells', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(changedCases(r, KNOWN_CASES), 'di piu\' = difetto nuovo sotto una riga nota; di meno = corretto in parte, aggiorna KNOWN_CASES').toEqual([]);
        expect(knownOnNonDiscriminating(r, PAIRS)).toEqual([]);
    });
});
