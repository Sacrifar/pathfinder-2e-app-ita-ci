// @vitest-environment happy-dom
/**
 * Audit K9, famiglie STATISTICHE e FISICO (storici B126, B218, B737).
 *  - CA, PF, TS, Percezione, abilita', CD di classe: scheda desktop (DOM) ↔ tiro (formula del dado cliccato) ↔ stampa ↔ blocco statistiche ↔ scheda mobile (DOM);
 *  - taglia, Velocita' e sensi: barra in alto desktop (DOM) ↔ scheda «Info» mobile (DOM) ↔ stampa ↔ blocco statistiche (solo Velocita' a terra);
 *  - scomposizione delle abilita' (le voci mostrate sommano al totale).
 *
 * Strato 1 (tutte le fixture): stampa ↔ blocco statistiche. Strato 2 (campione): il layout VERO della scheda montato in desktop e in mobile.
 * Grezzo in audit-out/k9-stats.json e audit-out/k9-physical.json.
 */
import { act, createElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../types';
import { loadContentTranslations } from '../data/i18n';
import { DesktopCharacterLayout } from '../components/desktop/DesktopCharacterLayout';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import { buildPrintPage1, makePrintTranslator } from '../utils/printSheet';
import { generateStatBlock } from '../utils/statBlock';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { _resetCharacterStorageForTests } from '../utils/characterStorage';
import {
    AUDIT_FULL, Collector, changedCases, classifyFindings, findingLine, knownOnNonDiscriminating, pairDecl, type PairDecl,fixture, loadFixtureSubjects, mount, pureSubjects, textOf, writeRaw, type Classified, type Mounted,
} from './k9ParityLib';
import { classes } from '../data';
import { conditionsAndBuffs, type Variant } from './k9Variants';
import { K9_EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './k9Parity.known';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('niente 3D nell\'audit')); } clear() { /* niente */ } roll() { /* niente */ } } }));
// la scheda «Attacco» del telefono monta l'iniziativa di sessione, che chiede l'utente: nessuno, nessun Firebase
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const stats = new Collector('stats');
const physical = new Collector('physical');
let statsResult: Classified;
let physicalResult: Classified;

const signed = (n: number): string => (n >= 0 ? `+${n}` : String(n));
const number = (text: string | null | undefined): string => {
    const m = /[+\-−]?\d+/.exec(text ?? '');
    return m ? String(Number(m[0].replace('−', '-'))) : `(nessun numero in «${text ?? ''}»)`;
};

interface DomPlan { name: string; variants: Variant[] }

/** Giro completo, layout montato: taglie (minuscola, piccola, media, grande, scelta), sensi, velocita' speciali, condizioni, doppia classe, compagni */
const FULL_DOM_PLAN: DomPlan[] = [
    'Q10n-folletto-firefly-scintilla-L5', 'Q22b-goblin-razortooth-twitchy-L5', 'Q41-halfling-danza-ribaltante-L13', 'Q22a-ratfolk-desert-rat-L5',
    'Q22h-minotauro-L9', 'Q22i-tengu-L5', 'Q10k-kitsune-foxfire-L5', 'Q10l-leshy-seedpod-L5', 'Q09-automa-augmentation-L17', 'Q22g-dragonet-soffio-L5',
    'Q22k-coboldo-strongjaw-L5', 'Q04-barbaro-guardia-ulfen-L18', 'Q05-monaco-posizioni-L14', 'Q08-cinetista-body-of-air-L14', 'Q22o-werecreature-ghost-L12',
    'Q19a-spadaccino-panache-L16', 'Q18-ranger-gittata-L8', 'Q14-strega-calderone-L20',
].map(name => ({ name, variants: [conditionsAndBuffs] }));

/** Modalita' normale: stirpe piccola senza taglia scelta (K9-04) anche con condizioni e buff, una grande, una con la taglia da scegliere (menu a tendina) */
const NORMAL_DOM_PLAN: DomPlan[] = [
    { name: 'Q22b-goblin-razortooth-twitchy-L5', variants: [conditionsAndBuffs] },
    { name: 'Q22h-minotauro-L9', variants: [] },
    { name: 'Q09-automa-augmentation-L17', variants: [] },
];

/** Le coppie dichiarate delle due famiglie: ognuna deve avere almeno un confronto in entrambe le modalita' */
const SAME_STATS = 'le stesse funzioni (getAC, calculateSavingThrow, getPerceptionMod, calculateSkills, getClassDC): scatta se un lettore si stacca (B737)';
const SHOWN_AND_ROLLED = 'il valore mostrato e\' lo stesso passato al tiro';
const STATS_PAIRS: PairDecl[] = [
    pairDecl('statistiche:stampa↔blocco statistiche', 'guardia', SAME_STATS),
    pairDecl('statistiche:desktop↔mobile', 'guardia', SAME_STATS),
    pairDecl('statistiche:desktop↔stampa', 'guardia', SAME_STATS),
    pairDecl('statistiche:desktop↔blocco statistiche', 'guardia', SAME_STATS),
    pairDecl('abilita\':desktop↔mobile', 'guardia', 'lo stesso elenco di calculateSkills'),
    pairDecl('abilita\':desktop↔stampa', 'guardia', SAME_STATS),
    pairDecl('TS:scheda↔tiro (desktop)', 'identita', SHOWN_AND_ROLLED),
    pairDecl('percezione:scheda↔tiro (desktop)', 'identita', SHOWN_AND_ROLLED),
    pairDecl('abilita\':scheda↔tiro (desktop)', 'identita', SHOWN_AND_ROLLED),
    pairDecl('TS:scheda↔tiro (mobile)', 'identita', SHOWN_AND_ROLLED),
    pairDecl('percezione:scheda↔tiro (mobile)', 'identita', SHOWN_AND_ROLLED),
    pairDecl('abilita\':scheda↔tiro (mobile)', 'identita', SHOWN_AND_ROLLED),
    pairDecl('percezione:mobile, riga↔riquadro di combattimento', 'identita', 'la stessa proprieta\' perception'),
    pairDecl('abilita\':stampa, scomposizione↔totale', 'identita', 'torna per costruzione: in calculateSkills `other = buffTotal - item` e il totale somma gli stessi addendi'),
    pairDecl('abilita\':mobile, scomposizione↔totale', 'guardia', 'la stessa somma, ma scritta a schermo voce per voce: se una voce non nulla non si vede, e\' rossa'),
];
const PHYSICAL_PAIRS: PairDecl[] = [
    pairDecl('velocita\':stampa↔blocco statistiche', 'guardia', 'character.speed.land da entrambi i lati'),
    pairDecl('taglia:mobile, intestazione↔scheda Info', 'guardia', 'getCharacterSize da entrambi i lati'),
    pairDecl('taglia:desktop↔mobile', 'guardia', 'getCharacterSize da entrambi i lati'),
    pairDecl('taglia:desktop↔stampa', 'guardia', 'getCharacterSize da entrambi i lati: scatta se la stampa si stacca (K9-04)'),
    pairDecl('velocita\':desktop↔mobile', 'discrimina', 'l\'elenco delle velocita\' e\' scritto a parte (formatSpeedLine e la scheda mobile)'),
    pairDecl('velocita\':desktop↔stampa', 'discrimina', 'la stampa ha il suo elenco di velocita\' speciali'),
    pairDecl('sensi:desktop↔mobile', 'discrimina', 'filtro e testo dei sensi scritti due volte (TopBar e scheda mobile)'),
    pairDecl('sensi:desktop↔stampa', 'discrimina', 'la stampa scrive i sensi per conto suo'),
];

// ─────────────────────────────── strato 1: stampa ↔ blocco statistiche ───────────────────────────────

function compareExports(character: Character, subject: string, variant: string): void {
    const page = buildPrintPage1(character, 'en');
    const block = generateStatBlock(character);
    const read = (re: RegExp): string => re.exec(block)?.[1] ?? '(assente nel blocco)';
    const id = { subject, variant };
    stats.same(String(page.ac.total), read(/\*\*AC\*\* (-?\d+)/), { ...id, item: 'CA', pair: 'statistiche:stampa↔blocco statistiche' });
    stats.same(signed(page.perception.total), read(/\*\*Perception\*\* ([+-]\d+)/), { ...id, item: 'Percezione', pair: 'statistiche:stampa↔blocco statistiche' });
    for (const [key, label] of [['fortitude', 'Fort'], ['reflex', 'Ref'], ['will', 'Will']] as const) {
        stats.same(signed(page.saves.find(s => s.key === key)!.total), read(new RegExp(`\\*\\*${label}\\*\\* ([+-]\\d+)`)), { ...id, item: label, pair: 'statistiche:stampa↔blocco statistiche' });
    }
    stats.same(String(page.hitPoints.max), read(/\*\*HP\*\* -?\d+\/(\d+)/), { ...id, item: 'PF massimi', pair: 'statistiche:stampa↔blocco statistiche' });
    physical.same(page.speed.land, `${read(/\*\*Speed\*\* (\d+) feet/)} ft`, { ...id, item: 'Velocita\' a terra', pair: 'velocita\':stampa↔blocco statistiche' });
    for (const skill of page.skills) {
        stats.same(String(skill.total), String(skill.ability + skill.proficiency + skill.item + skill.armor), { ...id, item: skill.name, pair: 'abilita\':stampa, scomposizione↔totale' });
    }
}

// ─────────────────────────────── strato 2: il layout vero ───────────────────────────────

const layout = (character: Character, mobile: boolean) => createElement(MemoryRouter, null,
    createElement(DesktopCharacterLayout, { character, onCharacterUpdate: () => { /* sola lettura */ }, onOpenSelection: () => { /* niente */ }, mobile }));

const lastRoll = (view: Mounted): string => {
    const rolls = view.api().rolls;
    return /^1d20([+-]\d+)/.exec((rolls[rolls.length - 1]?.formula ?? '').replace(/\s+/g, ''))?.[1] ?? '(nessun tiro)';
};
async function rolledBy(view: Mounted, node: Element | null | undefined): Promise<string> {
    const before = view.api().rolls.length;
    await view.click(node);
    return view.api().rolls.length > before ? String(Number(lastRoll(view))) : '(nessun tiro)';
}

/** «Velocità 25 ft, nuoto 4,5 m · Situazionale: …» → le voci, senza ordine, senza le situazionali */
const speedSet = (text: string, situationalLabel: string): string =>
    text.split(new RegExp(`(?:·\\s*)?${situationalLabel}:`))[0].split(/\s*(?:,(?!\d)|·)\s*/).map(s => s.trim().toLowerCase().replace(/\s+/g, ' ')).filter(Boolean).sort().join(' + ');

/** Sensi: «Scurovisione», «Olfatto (impreciso 9 m)» in desktop/mobile e «Olfatto (impreciso) 9 m» in stampa → stesse tre informazioni */
const senseSet = (list: string[]): string => list.map(s => s.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()).filter(s => s && s !== '—').sort().join(' + ');
const splitSenses = (text: string): string[] => text.split(/,(?!\d)/);

interface Shown {
    ac: string; hpMax: string; saves: [string, string, string]; perception: string; skills: Map<string, string>; classDCs: string;
    size: string; speed: string; senses: string;
}

async function readDesktop(character: Character, subject: string, variant: string, situational: string): Promise<Shown> {
    const view = await mount('it', layout(character, false), createElement(GlobalDiceDisplay));
    try {
        const el = view.el;
        const id = { subject, variant };
        const saveItems = Array.from(el.querySelectorAll('.survival-saves .save-item'));
        const saves = saveItems.map(s => number(textOf(s.querySelector('.save-value')))) as Shown['saves'];
        for (const [i, name] of ['Tempra', 'Riflessi', 'Volonta\''].entries()) {
            stats.same(saves[i], await rolledBy(view, saveItems[i]), { ...id, item: name, pair: 'TS:scheda↔tiro (desktop)' });
        }
        const perception = number(textOf(el.querySelector('.perception-value')));
        stats.same(perception, await rolledBy(view, el.querySelector('.perception-display')), { ...id, item: 'Percezione', pair: 'percezione:scheda↔tiro (desktop)' });
        const skills = new Map<string, string>();
        for (const row of Array.from(el.querySelectorAll('.skills-list .skill-item-wrapper'))) {
            const name = textOf(row.querySelector('.skill-name'));
            const modifier = number(textOf(row.querySelector('.skill-modifier')));
            skills.set(name, modifier);
            stats.same(modifier, await rolledBy(view, row.querySelector('.skill-dice-btn')), { ...id, item: name, pair: 'abilita\':scheda↔tiro (desktop)' });
        }
        // per etichetta: il blocco «Sensi» non c'e' quando il personaggio non ne ha
        const physicalValue = (label: string) => Array.from(el.querySelectorAll('.character-physical .physical-stat'))
            .find(block => textOf(block.querySelector('.physical-label')) === label)?.querySelector('.physical-value') ?? null;
        const sizeNode = physicalValue('Taglia');
        const select = el.querySelector<HTMLSelectElement>('.physical-size-select');
        return {
            ac: number(textOf(el.querySelector('.survival-ac .ac-value'))),
            hpMax: number(textOf(el.querySelector('.survival-hp .hp-max'))),
            saves, perception, skills,
            classDCs: Array.from(el.querySelectorAll('.class-dc-display .dc-value')).map(n => number(textOf(n))).join(', '),
            size: select ? textOf(select.selectedOptions[0]) : textOf(sizeNode),
            speed: speedSet(textOf(physicalValue('Velocità')), situational),
            senses: senseSet(splitSenses(textOf(physicalValue('Sensi')))),
        };
    } finally {
        await view.unmount();
    }
}

async function readMobile(character: Character, subject: string, variant: string, situational: string): Promise<Shown> {
    // La parità dei valori e dei tiri qui legge le righe delle linguette classiche.
    localStorage.setItem('pf2e-mobile-ui', 'attuale');
    const view = await mount('it', layout(character, true), createElement(GlobalDiceDisplay));
    try {
        await act(async () => { await vi.dynamicImportSettled(); });
        const el = view.el;
        const id = { subject, variant };
        const openTab = async (tab: string, ready: string) => {
            const button = el.querySelector<HTMLButtonElement>(`[role="tab"][id$="-${tab}"]`);
            if (!button) throw new Error(`scheda mobile «${tab}» non trovata: ${Array.from(el.querySelectorAll('[role="tab"]')).map(b => b.id).join(', ')}`);
            await view.click(button);
            const panel = () => el.querySelector(`.mobile-sheet-content.mobile-tab-${tab}:not(.mobile-sheet-peek)`);
            // i pannelli possono essere chunk lazy: si aspetta che compaia il contenuto
            for (let attempt = 0; attempt < 200 && !panel()?.querySelector(ready); attempt++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
            const node = panel();
            if (!node?.querySelector(ready)) throw new Error(`scheda mobile «${tab}»: «${ready}» non compare`);
            return node;
        };
        const headerSize = textOf(el.querySelector('.mobile-header-size'));
        const defense = await openTab('defense', '.mobile-ac strong');
        const ac = number(textOf(defense.querySelector('.mobile-ac strong')));
        const hpMax = /\/(\d+)/.exec(textOf(defense.querySelector('.mobile-hp-label')))?.[1] ?? '(assente)';
        // i tre TS sono le prime righe con la scomposizione (`.mobile-stat-breakdown`) dopo CA e PF
        const saveButtons = Array.from(defense.querySelectorAll('.mobile-stat-row')).filter(row => row.querySelector('.mobile-stat-breakdown')).map(row => row.querySelector('button')!);
        if (saveButtons.length !== 3) throw new Error(`TS sulla scheda mobile: ${saveButtons.length} righe — ${defense.innerHTML.slice(0, 1500)}`);
        const saves = saveButtons.map(b => number(textOf(b.querySelector('strong')))) as Shown['saves'];
        for (const [i, name] of ['Tempra', 'Riflessi', 'Volonta\''].entries()) {
            stats.same(saves[i] ?? '(assente)', await rolledBy(view, saveButtons[i]), { ...id, item: name, pair: 'TS:scheda↔tiro (mobile)' });
        }
        const skillPanel = await openTab('skills', '.mobile-skill-row');
        const skills = new Map<string, string>();
        for (const row of Array.from(skillPanel.querySelectorAll('.mobile-skill-row'))) {
            const label = row.querySelector('button:not(.mobile-skill-roll)');
            const modifier = number(textOf(label?.querySelector('strong')));
            const name = textOf(label).replace(/\s*[+\-−]\d+$/, '');
            skills.set(name, modifier);
            stats.same(modifier, await rolledBy(view, row.querySelector('.mobile-skill-roll')), { ...id, item: name, pair: 'abilita\':scheda↔tiro (mobile)' });
            const parts = Array.from(row.querySelectorAll('.mobile-skill-breakdown > span > strong')).map(n => Number(number(textOf(n))));
            if (parts.length) stats.same(modifier, String(parts.reduce((a, b) => a + b, 0)), { ...id, item: name, pair: 'abilita\':mobile, scomposizione↔totale' });
        }
        const offense = await openTab('offense', '.perception-display');
        const perceptionButton = Array.from(offense.querySelectorAll('.mobile-stat-row > button')).find(b => /^Percezione/.test(textOf(b)));
        const perception = number(textOf(perceptionButton).replace(/^Percezione/, ''));
        stats.same(perception, await rolledBy(view, perceptionButton), { ...id, item: 'Percezione', pair: 'percezione:scheda↔tiro (mobile)' });
        const classDCs = Array.from(offense.querySelectorAll('.class-dc-display .dc-value')).map(n => number(textOf(n))).join(', ');
        // anche il riquadro «combattimento» della scheda Attacco mostra la Percezione: deve essere la stessa
        stats.same(perception, number(textOf(offense.querySelector('.perception-value'))), { ...id, item: 'Percezione', pair: 'percezione:mobile, riga↔riquadro di combattimento' });
        const about = await openTab('about', '.mobile-profile-stats');
        const list = about.querySelector('.mobile-profile-stats')!;
        const dd = (label: string) => Array.from(list.querySelectorAll('dt')).find(d => textOf(d) === label)?.nextElementSibling ?? null;
        const sizeCell = dd('Taglia');
        const select = sizeCell?.querySelector('select');
        const without = (cell: Element | null): string => textOf(cell).split(new RegExp(`${situational}:`))[0];
        physical.same(headerSize, select ? textOf(select.selectedOptions[0]) : textOf(sizeCell), { ...id, item: 'Taglia', pair: 'taglia:mobile, intestazione↔scheda Info' });
        return {
            ac, hpMax, saves, perception, skills, classDCs,
            size: select ? textOf(select.selectedOptions[0]) : textOf(sizeCell),
            speed: speedSet(without(dd('Velocità')), situational),
            senses: senseSet(splitSenses(without(dd('Sensi')))),
        };
    } finally {
        await view.unmount();
    }
}

async function compareLayouts(character: Character, subject: string, variant: string): Promise<void> {
    const t = makePrintTranslator('it');
    const situational = t('stats.situational');
    const desktop = await readDesktop(character, subject, variant, situational);
    const mobile = await readMobile(character, subject, variant, situational);
    const page = buildPrintPage1(character, 'it');
    const block = generateStatBlock(character);
    const id = { subject, variant };

    const pairs: Array<[string, string, string, string]> = [
        ['CA', desktop.ac, mobile.ac, String(page.ac.total)],
        ['PF massimi', desktop.hpMax, mobile.hpMax, String(page.hitPoints.max)],
        ['Tempra', desktop.saves[0], mobile.saves[0], String(page.saves.find(s => s.key === 'fortitude')!.total)],
        ['Riflessi', desktop.saves[1], mobile.saves[1], String(page.saves.find(s => s.key === 'reflex')!.total)],
        ['Volonta\'', desktop.saves[2], mobile.saves[2], String(page.saves.find(s => s.key === 'will')!.total)],
        ['Percezione', desktop.perception, mobile.perception, String(page.perception.total)],
        ['CD di classe', desktop.classDCs, mobile.classDCs, page.classDCs.map(d => String(d.value)).join(', ')],
    ];
    for (const [item, onDesktop, onMobile, printed] of pairs) {
        stats.same(onDesktop, onMobile, { ...id, item, pair: 'statistiche:desktop↔mobile' });
        stats.same(onDesktop, printed, { ...id, item, pair: 'statistiche:desktop↔stampa' });
    }
    // il blocco statistiche legge le stesse voci della scheda desktop
    stats.same(desktop.ac, /\*\*AC\*\* (-?\d+)/.exec(block)?.[1] ?? '(assente)', { ...id, item: 'CA', pair: 'statistiche:desktop↔blocco statistiche' });
    stats.same(desktop.hpMax, /\*\*HP\*\* -?\d+\/(\d+)/.exec(block)?.[1] ?? '(assente)', { ...id, item: 'PF massimi', pair: 'statistiche:desktop↔blocco statistiche' });

    const skillList = (map: Map<string, string>) => [...map].map(([name, value]) => `${name} ${value}`).sort().join('; ');
    const printedSkills = new Map(page.skills.map(s => [s.name, String(s.total)]));
    stats.same(skillList(desktop.skills), skillList(mobile.skills), { ...id, item: 'tutte', pair: 'abilita\':desktop↔mobile' });
    stats.same(skillList(desktop.skills), skillList(printedSkills), { ...id, item: 'tutte', pair: 'abilita\':desktop↔stampa' });

    physical.same(desktop.size, mobile.size, { ...id, item: 'Taglia', pair: 'taglia:desktop↔mobile' });
    physical.same(desktop.size, page.header.size, { ...id, item: 'Taglia', pair: 'taglia:desktop↔stampa' });
    physical.same(desktop.speed, mobile.speed, { ...id, item: 'Velocita\'', pair: 'velocita\':desktop↔mobile' });
    physical.same(desktop.speed, speedSet([page.speed.land, ...page.speed.special].join(', '), situational), { ...id, item: 'Velocita\'', pair: 'velocita\':desktop↔stampa' });
    physical.same(desktop.senses, mobile.senses, { ...id, item: 'Sensi', pair: 'sensi:desktop↔mobile' });
    physical.same(desktop.senses, senseSet(page.senses), { ...id, item: 'Sensi', pair: 'sensi:desktop↔stampa' });
}

describe('audit K9: statistiche, taglia, Velocita\' e sensi (desktop ↔ mobile ↔ tiro ↔ stampa ↔ blocco statistiche)', () => {
    const { subjects: all, skipped } = loadFixtureSubjects();
    const subjects = pureSubjects(all);
    const domPlan = AUDIT_FULL ? FULL_DOM_PLAN : NORMAL_DOM_PLAN;
    const planText = domPlan.map(p => `${p.name} (base${p.variants.map(v => ` + ${v.name}`).join('')})`);

    beforeAll(async () => {
        await loadContentTranslations();
        window.matchMedia = window.matchMedia ?? ((() => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined })) as unknown as typeof window.matchMedia);
        Element.prototype.scrollIntoView = Element.prototype.scrollIntoView ?? (() => undefined);
    });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); _resetCharacterStorageForTests(); });
    afterAll(() => {
        if (statsResult) writeRaw(stats, statsResult, STATS_PAIRS, { skippedFixtures: skipped, pureSubjects: subjects.length, domSubjects: planText });
        if (physicalResult) writeRaw(physical, physicalResult, PHYSICAL_PAIRS, { pureSubjects: subjects.length, domSubjects: planText });
    });

    it('lo strato stampa ↔ blocco statistiche ha almeno una scheda per ogni classe dei dati', () => {
        const covered = new Set(subjects.map(s => s.classId));
        expect(classes.filter(c => !covered.has(c.id)).map(c => c.name)).toEqual([]);
    });

    it('stampa ↔ blocco statistiche sulle schede della modalita\' (a riposo e con condizioni e buff)', () => {
        for (const s of subjects) {
            const character = s.build();
            compareExports(character, s.name, 'base');
            compareExports(conditionsAndBuffs.apply(character)!, s.name, conditionsAndBuffs.name);
        }
        if (AUDIT_FULL) expect(stats.compared.get('statistiche:stampa↔blocco statistiche') ?? 0).toBeGreaterThan(1000);
    }, 600_000);

    it('il layout vero in desktop e in mobile ↔ tiro ↔ stampa sul campione', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        for (const plan of domPlan) {
            localStorage.setItem('pf2e-plan-visible', 'false');
            const character = recalculateCharacter(fixture(plan.name));
            await compareLayouts(character, plan.name, 'base');
            for (const v of plan.variants) {
                const next = v.apply(character);
                if (next) await compareLayouts(next, plan.name, v.name);
            }
        }
        if (AUDIT_FULL) {
            expect(stats.compared.get('abilita\':scheda↔tiro (desktop)') ?? 0).toBeGreaterThan(200);
            expect(physical.compared.get('taglia:desktop↔mobile') ?? 0).toBeGreaterThan(15);
        }
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(stats.pairCoverage(STATS_PAIRS)).toEqual({ missing: [], undeclared: [] });
        expect(physical.pairCoverage(PHYSICAL_PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('statistiche: ogni differenza e\' tra i difetti noti o le eccezioni', () => {
        statsResult = classifyFindings('stats', stats.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(statsResult.unclassified.slice(0, 60).map(findingLine), `${statsResult.unclassified.length} differenze non classificate`).toEqual([]);
    });

    it('taglia, Velocita\' e sensi: ogni differenza e\' tra i difetti noti o le eccezioni', () => {
        physicalResult = classifyFindings('physical', physical.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(physicalResult.unclassified.slice(0, 60).map(findingLine), `${physicalResult.unclassified.length} differenze non classificate`).toEqual([]);
    });

    it('nessuna riga di KNOWN o di eccezione che non copre piu\' niente (difetto corretto: togliere la riga)', () => {
        for (const [family, collector] of [['stats', stats], ['physical', physical]] as const) {
            const r = classifyFindings(family, collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
            expect(r.staleKnown).toEqual([]);
            expect(r.staleExceptions).toEqual([]);
        }
    });

    it('ogni riga nota ha esattamente i casi di KNOWN_CASES, e sta su coppie che discriminano', () => {
        for (const [family, collector, pairs] of [['stats', stats, STATS_PAIRS], ['physical', physical, PHYSICAL_PAIRS]] as const) {
            const r = classifyFindings(family, collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
            expect(changedCases(r, KNOWN_CASES), 'di piu\' = difetto nuovo sotto una riga nota; di meno = corretto in parte, aggiorna KNOWN_CASES').toEqual([]);
            expect(knownOnNonDiscriminating(r, pairs)).toEqual([]);
        }
    });
});
