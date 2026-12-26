// @vitest-environment happy-dom
/**
 * Audit K9, famiglia SERVITORI (compagno animale, famiglio, costrutto dell'Inventore, evocazione; non l'eidolon, che non e' un servitore).
 * I numeri di un servitore stanno in piu' posti: la carta della scheda Compagni, la finestra di classe (compagno di classe) o dell'Inventore
 * (costrutto), il tiro e la stampa (printCompanions). Qui si leggono i quattro lati dai pannelli veri montati e dal modello di stampa e si
 * confrontano, a riposo e con condizioni, carte proprie e aure del personaggio. Niente ricalcoli: ogni lato e' testo, formula tirata o campo di stampa.
 * Grezzo in audit-out/k9-minions.json.
 */
import { createElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ActiveEffect, Character, MinionState, Pet } from '../types/character';
import { createEmptyCharacter } from '../types';
import { classes } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { loadSummonTexts } from '../utils/summonTexts';
import { getClassFeatureByName } from '../data/classFeatures';
import { getEffectLibrary } from '../data/effectLibrary';
import { getConditions } from '../data/pf2e-loader';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { PetsPanel } from '../components/desktop/PetsPanel';
import { ClassCompanionPanel } from '../components/desktop/ClassCompanionPanel';
import { InventorModal } from '../components/desktop/InventorModal';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import { getPrintCompanions, type PrintCompanion, type PrintCompanionKind } from '../utils/printCompanions';
import { makePrintTranslator } from '../utils/printSheet';
import { getConditionSlug } from '../utils/conditionModifiers';
import { addSummon, createSummonedPet } from '../utils/summonedCreatures';
import { recalculateCharacter } from '../utils/characterRecalculator';
import type { CompanionSource } from '../utils/animalCompanion';
import { it as itDictionary } from '../i18n/it';
import {
    Collector, changedCases, classifyFindings, findingLine, fixture, knownOnNonDiscriminating, mount, pairDecl, textOf, writeRaw,
    firstSigned, formulaTerms, mergeSums, parseTypedDamageText, sumOfFormula, sumText, totalOf, type Classified, type Mounted, type PairDecl,
} from './k9ParityLib';
import { K9_EXCEPTIONS, KNOWN_BUGS, KNOWN_CASES } from './k9Parity.known';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('niente 3D nell\'audit')); } clear() { /* niente */ } roll() { /* niente */ } } }));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const t = (key: string): string => (itDictionary as Record<string, string>)[key] || key;
const collector = new Collector('minions');
let result: Classified;

// ─────────────────────────────── soggetti ───────────────────────────────

interface MinionSubject { name: string; kind: PrintCompanionKind; build: () => Character }

/** Il costrutto: Chiave di Volta Runica con la runa Infuocata accesa e Potenziamento Offensivo (privilegio dal 9° livello) */
function constructSubject(): Character {
    return recalculateCharacter({
        ...createEmptyCharacter(), name: 'Audit', level: 15, classId: classes.find(c => c.name === 'Inventor')!.id,
        classSpecializationId: getClassFeatureByName('Construct Innovation')!.id,
        inventorModifications: [{ name: 'Runic Keystone', level: 15 }, { name: 'Projectile Launcher', level: 1 }],
        inventorWeaponChoices: { offensiveBoost: 'fire' },
        inventorConstruct: { runicRune: 'weapon:flaming', runicDamage: true },
    } as unknown as Character);
}

/** Uno statblock con un Colpo di ogni forma (mischia, agile con dadi di un altro tipo, a distanza) e difese proprie */
function creature(): GMMonster {
    return {
        ...createGMMonster(), id: 'audit-creature', name: 'Audit Beast', nameIt: 'Bestia di Prova', level: 3, traits: 'animal', ac: 19, hp: 45,
        perception: 9, fortitude: 11, reflex: 9, will: 6, str: 4, dex: 2, speeds: '30 ft', skills: 'Athletics +11, Stealth +8',
        resistances: 'fire 5', weaknesses: 'cold 5',
        attacks: [
            { name: 'jaws', bonus: 12, damage: '1d10+6 piercing', traits: 'reach 10 feet, deadly d10' },
            { name: 'claw', bonus: 12, damage: '1d6+6 slashing plus 1d6 fire', traits: 'agile' },
            { name: 'spine', bonus: 9, damage: '1d6+2 piercing plus 1 spirit', traits: 'range increment 30 feet' },
        ],
    } as GMMonster;
}

function summonSubject(): Character {
    const base = recalculateCharacter({ ...createEmptyCharacter(), name: 'Audit', level: 7 } as Character);
    return addSummon(base, createSummonedPet(creature(), { creatureId: 'audit-creature', sourceKind: 'spell', castRank: 3, id: 'audit-summon', now: 0 }));
}

const SUBJECTS: MinionSubject[] = [
    { name: 'DCP2-druido-scorpione-L5', kind: 'animal-companion', build: () => fixture('DCP2-druido-scorpione-L5') },
    { name: 'DCP10-ranger-precisione-lupo-L5', kind: 'animal-companion', build: () => fixture('DCP10-ranger-precisione-lupo-L5') },
    { name: 'A-guerriero-unicorn-rider-L2', kind: 'animal-companion', build: () => fixture('A-guerriero-unicorn-rider-L2') },
    { name: 'D-strega-famiglio-L5', kind: 'familiar', build: () => fixture('D-strega-famiglio-L5') },
    { name: 'costrutto-runico-L15', kind: 'construct', build: constructSubject },
    { name: 'evocazione-L3', kind: 'summon', build: summonSubject },
];

// ─────────────────────────────── stati ───────────────────────────────

const effect = (effectId: string, extra: Partial<ActiveEffect> = {}): ActiveEffect => ({ id: `k9-${effectId}`, effectId, ...extra });
const effectNamed = (name: string) => getEffectLibrary().find(d => d.name === name)!.id;
const condition = (slug: string, value?: number) => ({ id: getConditions().find(c => getConditionSlug(c.id) === slug)!.id, ...(value ? { value } : {}) });
const ANTHEM = 'beReeFroAx24hj83';
const RESIST_ENERGY = 'con2Hzt47JjpuUej';
const THERMAL_NIMBUS = '1WqXbwhfT1f6OrPU';

const onMinion = (c: Character, minionId: string, state: MinionState): Character => ({ ...c, minionStates: { ...c.minionStates, [minionId]: state } });

/** Gli stati: ognuno cambia i numeri del servitore in un modo diverso. `aure`: niente sul servitore, tutto viene dal personaggio */
const VARIANTS: { name: string; apply: (c: Character, minionId: string) => Character }[] = [
    { name: 'base', apply: c => c },
    { name: 'condizioni', apply: (c, id) => onMinion(c, id, { conditions: [condition('frightened', 2), condition('enfeebled', 1), condition('clumsy', 1)] }) },
    {
        name: 'carte', apply: (c, id) => onMinion(c, id, {
            effects: [effect(effectNamed('Heroism'), { rank: 6 }), effect(RESIST_ENERGY, { rank: 7, choices: { resistEnergyType: 'fire' } })],
            conditions: [condition('off-guard')],
        }),
    },
    {
        name: 'aure', apply: c => recalculateCharacter({
            ...c, activeEffects: [...(c.activeEffects ?? []), effect(ANTHEM), effect(THERMAL_NIMBUS, { rank: 12, choices: { thermalNimbus: 'cold' } })],
        }),
    },
];

/**
 * Di quanto ogni stato sposta i numeri rispetto a «base», detto dalle regole. La parita' da sola non vede uno stato che non arriva a NESSUN lato:
 * tutti i lati leggono la stessa vista. Penalita' di stato: vale la peggiore (spaventato 2 copre maldestro 1); il debilitato pesa sul danno in mischia.
 * `checks`: Percezione, TS, abilita'; `damage`: il fisso del primo Colpo (in mischia per tutti i soggetti)
 */
interface Anchor { ac: number; checks: number; attack: number; damage: number; resistance?: string }
const ANCHORS: Record<string, Anchor> = {
    condizioni: { ac: -2, checks: -2, attack: -2, damage: -1 },
    // Eroismo di rango 6 (+2), impreparato (CA -2), Resistere all'Energia di rango 7 (15)
    carte: { ac: -2, checks: 2, attack: 2, damage: 0, resistance: 'fuoco 15' },
    // Inno di Coraggio (+1 ad attacchi e danni; il +1 ai TS e' solo contro la paura), Nimbo Termico di rango 12 (12)
    aure: { ac: 0, checks: 0, attack: 1, damage: 1, resistance: 'freddo 12' },
};

// ─────────────────────────────── lati ───────────────────────────────

interface Strike { bonus: string; damage: string }
/** Un lato: i numeri per nome, i Colpi in ordine, le difese come elenco ordinato. Un campo assente non si confronta (quel lato non lo mostra) */
interface Surface { numbers: Record<string, string>; strikes: Strike[]; defenses: Record<string, string> }
const emptySurface = (): Surface => ({ numbers: {}, strikes: [], defenses: {} });

const NUMBER_IDS = ['ac', 'perception', 'fortitude', 'reflex', 'will'] as const;
const list = (parts: string[]): string => parts.flatMap(p => p.split(', ')).map(p => p.trim()).filter(Boolean).sort().join(', ');
const diceOf = (text: string): string => sumText(sumOfFormula(text));
/** Il testo senza le parentesi (tratti, con i loro numeri: portata, gittata) */
const bare = (text: string): string => text.replace(/\([^()]*\)/g, ' ');

/** Il testo di un nodo senza i figli che contengono comandi (tiri, spunte) */
function ownText(node: Element): string {
    const copy = node.cloneNode(true) as Element;
    for (const child of Array.from(copy.children)) if (child.matches('button, input') || child.querySelector('button, input')) child.remove();
    return textOf(copy);
}

function printSurface(card: PrintCompanion): Surface {
    const out = emptySurface();
    for (const stat of card.stats) if (stat.id !== 'hp') out.numbers[stat.id] = firstSigned(stat.text);
    const line = (id: string) => card.lines.find(l => l.id === id)?.text ?? '';
    if (card.kind === 'familiar') {
        for (const [id, label] of [['stealth', t('pets.stealth')], ['otherSkills', t('pets.familiar.otherSkills')]]) {
            out.numbers[id] = firstSigned(line('skills').split(', ').find(part => part.startsWith(label))?.slice(label.length));
        }
    }
    if (card.kind === 'summon') out.numbers.skills = (line('skills').match(/[+-]\d+/g) ?? []).join(' ');
    out.strikes = card.strikes.map(s => ({ bonus: firstSigned(s.attack.split('/')[0]), damage: sumText(totalOf(parseTypedDamageText(bare(s.damage)))) }));
    out.defenses = { resistances: list([line('resistances')]), weaknesses: list([line('weaknesses')]), immunities: list([line('immunities')]) };
    return out;
}

/** La carta del compagno animale nella scheda Compagni */
function companionCardSurface(card: Element): Surface {
    const out = emptySurface();
    const lines = Array.from(card.querySelectorAll('.pet-stat-line')).map(textOf);
    const value = (label: string) => lines.find(l => l.startsWith(`${label}: `))?.slice(label.length + 2) ?? '';
    for (const id of NUMBER_IDS) out.numbers[id] = firstSigned(value(t(`pets.${id}`)));
    // la CA del compagno animale sta nel riquadro in testa alla carta (CompanionView), non fra le righe delle statistiche
    const acLabel = Array.from(card.querySelectorAll('div')).find(d => d.children.length === 0 && textOf(d) === t('pets.ac'));
    out.numbers.ac = firstSigned(textOf(acLabel?.nextElementSibling));
    out.strikes = Array.from(card.querySelectorAll('.pet-attack-rolls')).map(rolls => {
        const [bonus, damage] = textOf(rolls.parentElement!.children[1]).split('•');
        return { bonus: firstSigned(bonus), damage: diceOf(bare(damage ?? '')) };
    });
    const weak = `${t('defense.weakness')} `;
    out.defenses = {
        resistances: list([value(t('eidolon.resistances'))]),
        weaknesses: list(lines.filter(l => l.startsWith(weak)).map(l => l.slice(weak.length))),
        immunities: list([value(t('pets.familiar.immunities'))]),
    };
    return out;
}

/** La scheda del compagno nella finestra di classe (Ranger, Druido, Campione, Comandante) */
function companionWindowSurface(root: Element): Surface {
    const out = emptySurface();
    const items = Array.from(root.querySelectorAll('.stat-item')).map(item => [textOf(item.querySelector('.stat-label')), textOf(item.querySelector('.stat-value'))]);
    const value = (label: string) => items.find(([l]) => l === label)?.[1] ?? '';
    out.numbers.ac = firstSigned(value(t('pets.ac')));
    out.numbers.perception = firstSigned(value(t('pets.perception')));
    const saves = value(t('pets.saves')).split(', ');
    (['fortitude', 'reflex', 'will'] as const).forEach((id, i) => { out.numbers[id] = firstSigned(saves[i]); });
    out.strikes = Array.from(root.querySelectorAll('.attack-item')).map(item => {
        const [head, damage] = bare(ownText(item)).split(': ');
        return { bonus: firstSigned(head), damage: diceOf(damage ?? '') };
    });
    const all = (label: string) => items.filter(([l]) => l === label).map(([, v]) => v);
    out.defenses = { resistances: list(all(t('buff.resistanceLabel'))), weaknesses: list(all(t('defense.weakness'))), immunities: list(all(t('pets.familiar.immunities'))) };
    return out;
}

function familiarCardSurface(card: Element): Surface {
    const out = emptySurface();
    const lines = Array.from(card.querySelectorAll('.familiar-view div')).filter(d => !d.querySelector('div')).map(textOf);
    const value = (label: string) => lines.find(l => l.startsWith(`${label}: `))?.slice(label.length + 2) ?? '';
    for (const id of NUMBER_IDS) out.numbers[id] = firstSigned(value(t(`pets.${id}`)));
    out.numbers.stealth = firstSigned(value(t('pets.stealth')));
    out.numbers.otherSkills = firstSigned(value(t('pets.familiar.otherSkills')));
    out.defenses = {
        resistances: list([value(t('pets.familiar.resistances'))]),
        weaknesses: list([value(t('defense.weakness'))]),
        immunities: list([value(t('pets.familiar.immunities'))]),
    };
    return out;
}

/** La finestra dell'Inventore: la scheda del costrutto */
function constructWindowSurface(root: Element): Surface {
    const out = emptySurface();
    const box = root.querySelector('.inventor-construct')!;
    const items = Array.from(box.querySelectorAll(':scope > ul > li'));
    const texts = items.map(textOf);
    const head = texts.find(l => l.includes(` · ${t('stats.acShort')} `))!.split(' · ');
    out.numbers.ac = firstSigned(head[1]);
    out.numbers.perception = firstSigned(head[2]);
    const saves = texts.find(l => l.startsWith('Tempra '))!.split(' · ');
    (['fortitude', 'reflex', 'will'] as const).forEach((id, i) => { out.numbers[id] = firstSigned(saves[i]); });
    out.strikes = items.filter(li => li.querySelector('.pet-attack-rolls')).map(li => {
        const text = bare(ownText(li));
        const bonus = /[+-]\d+/.exec(text)!;
        return { bonus: firstSigned(bonus[0]), damage: diceOf(text.slice(bonus.index + bonus[0].length)) };
    });
    const after = (label: string) => texts.filter(l => l.startsWith(`${label} `)).map(l => l.slice(label.length + 1));
    out.defenses = {
        resistances: list(after(t('buff.resistanceLabel')).map(v => `${t('buff.resistanceLabel')} ${v}`)),
        weaknesses: list(after(t('defense.weakness'))),
        immunities: list(after(t('defense.immunityTo'))),
    };
    return out;
}

/** La scheda dell'evocazione (blocco statistiche) */
function summonCardSurface(card: Element): Surface {
    const out = emptySurface();
    const tile = Array.from(card.querySelectorAll('.gm-stat-tile')).find(x => textOf(x.querySelector('.label')) === t('gm.ac'));
    out.numbers.ac = firstSigned(textOf(tile?.querySelector('.val')));
    out.numbers.perception = firstSigned(textOf(card.querySelector('.gm-perception-btn')));
    const saves = card.querySelectorAll('.gm-save-bonus');
    (['fortitude', 'reflex', 'will'] as const).forEach((id, i) => { out.numbers[id] = firstSigned(textOf(saves[i])); });
    out.numbers.skills = Array.from(card.querySelectorAll('.gm-skill-btn')).map(b => /[+-]\d+/.exec(textOf(b))?.[0]).join(' ');
    out.strikes = Array.from(card.querySelectorAll('.gm-attack-damage')).map(damage => ({
        bonus: firstSigned(/[+-]\d+/.exec(textOf(damage.previousElementSibling))?.[0]),
        damage: diceOf(bare(textOf(damage))),
    }));
    const defense = (label: string) => Array.from(card.querySelectorAll('p')).map(textOf).find(l => l.startsWith(`${label}: `))?.slice(label.length + 2) ?? '';
    out.defenses = { resistances: list([defense(t('gm.resistances'))]), weaknesses: list([defense(t('gm.weaknesses'))]), immunities: list([defense(t('gm.immunities'))]) };
    return out;
}

const flatOf = (damage: string): number => (damage.replace(/\d+d\d+/g, '').match(/[+-]?\s*\d+/g) ?? []).reduce((n, x) => n + Number(x.replace(/\s+/g, '')), 0);

/** Le ancore mancate di uno stato, lette sul lato della stampa (gli altri lati le seguono per parita') */
function missedAnchors(base: Surface, now: Surface, expected: Anchor): string[] {
    const out: string[] = [];
    const shift = (label: string, from: string | number, to: string | number | undefined, by: number) => {
        if (Number(to) - Number(from) !== by) out.push(`${label}: da ${from} a ${to}, atteso ${by < 0 ? '' : '+'}${by}`);
    };
    for (const [key, value] of Object.entries(base.numbers)) {
        value.split(' ').forEach((part, i) => shift(key, part, now.numbers[key].split(' ')[i], key === 'ac' ? expected.ac : expected.checks));
    }
    base.strikes.forEach((strike, i) => shift(`attacco ${i + 1}`, strike.bonus, now.strikes[i]?.bonus, expected.attack));
    if (base.strikes.length) shift('danno 1', flatOf(base.strikes[0].damage), flatOf(now.strikes[0].damage), expected.damage);
    if (expected.resistance && !now.defenses.resistances.includes(expected.resistance)) out.push(`manca la resistenza ${expected.resistance}`);
    return out;
}

// ─────────────────────────────── confronti ───────────────────────────────

type Sides = 'carta↔stampa' | 'finestra↔stampa' | 'carta↔finestra';
type Id = { subject: string; variant: string };

/** Un lato letto a vuoto passerebbe il confronto con un altro letto a vuoto: ogni numero e ogni danno devono esserci davvero */
function expectRead(side: Surface, where: string): void {
    expect(Object.entries(side.numbers).filter(([, value]) => !/^[+-]?\d+( [+-]\d+)*$/.test(value)), `${where}: numeri non letti`).toEqual([]);
    expect(side.strikes.filter(s => !/^-?\d+$/.test(s.bonus) || !/\dd\d/.test(s.damage)), `${where}: Colpi non letti`).toEqual([]);
}

function compare(a: Surface, b: Surface, sides: Sides, id: Id): void {
    const where = `${id.subject}, ${id.variant}, ${sides}`;
    expectRead(a, where);
    expectRead(b, where);
    for (const key of Object.keys(a.numbers)) {
        if (b.numbers[key] === undefined) continue;
        collector.same(a.numbers[key], b.numbers[key], { ...id, item: key, pair: `servitori:numeri ${sides}` });
    }
    collector.same(String(a.strikes.length), String(b.strikes.length), { ...id, item: 'elenco', pair: `servitori:Colpi ${sides}` });
    a.strikes.forEach((strike, i) => {
        collector.same(`${strike.bonus} · ${strike.damage}`, b.strikes[i] ? `${b.strikes[i].bonus} · ${b.strikes[i].damage}` : '(manca)', { ...id, item: `Colpo ${i + 1}`, pair: `servitori:Colpi ${sides}` });
    });
    for (const key of Object.keys(a.defenses)) {
        collector.same(a.defenses[key], b.defenses[key] ?? '', { ...id, item: key, pair: `servitori:difese ${sides}` });
    }
}

const lastRoll = (view: Mounted) => view.api().rolls[view.api().rolls.length - 1];
const d20 = (formula: string): string => firstSigned(/^[12]d20([+-]\d+)?/.exec(formula.replace(/\s+/g, ''))?.[1] ?? '+0');
const rolledDamage = (view: Mounted): string => {
    const roll = lastRoll(view);
    const apart = (roll.typedExtras ?? []).reduce((n, e) => n + e.value, 0);
    return sumText(mergeSums(sumOfFormula(roll.formula), { dice: {}, flat: apart }));
};

/** Dadi di mortale o fatale del primo Colpo di un soggetto: il critico li aggiunge senza moltiplicarli (il morso dell'evocazione e' mortale) */
const CRIT_EXTRA_DICE: Record<string, number> = { 'evocazione-L3': 1 };

/** Critico e triplo del primo Colpo: con Math.random a 0 ogni dado da' 1, quindi il totale tirato e' il minimo del danno mostrato per due o per tre */
async function criticalRolls(view: Mounted, buttons: (Element | null | undefined)[], damage: string, id: Id): Promise<void> {
    const sum = sumOfFormula(damage);
    const least = Object.values(sum.dice).reduce((n, dice) => n + dice, sum.flat);
    for (const [i, factor] of [2, 3].entries()) {
        await view.click(buttons[i]);
        const roll = lastRoll(view);
        const total = (roll.typedExtras ?? []).reduce((n, e) => n + e.value, roll.total);
        collector.same(String(least * factor + (CRIT_EXTRA_DICE[id.subject] ?? 0)), String(total), { ...id, item: `Colpo 1 per ${factor}`, pair: 'servitori:critico mostrato↔tiro' });
    }
}

/** I tiri di un compagno o del costrutto: tre attacchi e il danno di ogni Colpo, contro la carta (primo bonus, danno) e la stampa (i tre bonus) */
async function companionRolls(view: Mounted, root: Element, shown: Surface, card: PrintCompanion, id: Id): Promise<void> {
    const groups = () => Array.from(root.querySelectorAll('.pet-attack-rolls'));
    for (let i = 0; i < groups().length; i++) {
        const printed = card.strikes[i].attack.split('/').map(part => firstSigned(part));
        for (let nth = 0; nth < 3; nth++) {
            await view.click(groups()[i].querySelectorAll(':scope > .pet-attack-roll')[nth]);
            const used = d20(lastRoll(view).formula);
            if (nth === 0) collector.same(shown.strikes[i].bonus, used, { ...id, item: `Colpo ${i + 1}`, pair: 'servitori:attacco mostrato↔tiro' });
            collector.same(printed[nth], used, { ...id, item: `Colpo ${i + 1}, attacco ${nth + 1}`, pair: 'servitori:attacco stampa↔tiro' });
        }
        await view.click(root.querySelectorAll('.pet-damage-rolls')[i]?.querySelector(':scope > .pet-damage-roll'));
        collector.same(shown.strikes[i].damage, rolledDamage(view), { ...id, item: `Colpo ${i + 1}`, pair: 'servitori:danno mostrato↔tiro' });
        if (i === 0) {
            const damage = root.querySelectorAll('.pet-damage-rolls')[0].querySelectorAll(':scope > .pet-damage-roll');
            await criticalRolls(view, [damage[1], damage[2]], shown.strikes[0].damage, id);
        }
    }
}

/** I tiri dell'evocazione: Percezione, TS, abilita', tre attacchi e danno di ogni Colpo */
async function summonRolls(view: Mounted, root: Element, shown: Surface, card: PrintCompanion, id: Id): Promise<void> {
    const check = async (button: Element | null | undefined, expected: string, item: string) => {
        await view.click(button);
        collector.same(expected, d20(lastRoll(view).formula), { ...id, item, pair: 'servitori:prova mostrata↔tiro' });
    };
    await check(root.querySelector('.gm-perception-btn'), shown.numbers.perception, 'perception');
    const saves = () => root.querySelectorAll('.gm-save-button');
    for (const [i, save] of (['fortitude', 'reflex', 'will'] as const).entries()) await check(saves()[i], shown.numbers[save], save);
    const skills = shown.numbers.skills.split(' ');
    for (let i = 0; i < skills.length; i++) await check(root.querySelectorAll('.gm-skill-btn')[i], firstSigned(skills[i]), `abilita' ${i + 1}`);
    for (let i = 0; i < card.strikes.length; i++) {
        const printed = card.strikes[i].attack.split('/').map(part => firstSigned(part));
        for (let nth = 0; nth < 3; nth++) {
            await view.click(root.querySelectorAll('.gm-attack-roll')[i]?.querySelectorAll('button')[nth]);
            const used = d20(lastRoll(view).formula);
            if (nth === 0) collector.same(shown.strikes[i].bonus, used, { ...id, item: `Colpo ${i + 1}`, pair: 'servitori:attacco mostrato↔tiro' });
            collector.same(printed[nth], used, { ...id, item: `Colpo ${i + 1}, attacco ${nth + 1}`, pair: 'servitori:attacco stampa↔tiro' });
        }
        await view.click(root.querySelectorAll('.gm-damage-button:not(.gm-crit-button)')[i]);
        collector.same(shown.strikes[i].damage, rolledDamage(view), { ...id, item: `Colpo ${i + 1}`, pair: 'servitori:danno mostrato↔tiro' });
        if (i === 0) {
            const critical = root.querySelector('.gm-crit-button:not(.gm-triple-button):not(.gm-crit-button-inline)');
            const triple = root.querySelector('.gm-triple-button:not(.gm-crit-button-inline)');
            await criticalRolls(view, [critical, triple], shown.strikes[0].damage, id);
        }
    }
}

const noop = () => undefined;
const panel = (...children: Parameters<typeof mount>[1][]) => mount('it', createElement(MemoryRouter, null, ...children), createElement(GlobalDiceDisplay));

/** Un soggetto in uno stato: monta i suoi pannelli, li confronta con la stampa e fra loro, tira. Torna il lato della stampa */
async function audit(subject: MinionSubject, variant: (typeof VARIANTS)[number]): Promise<Surface> {
    const plain = subject.build();
    const found = getPrintCompanions(plain, 'it').filter(c => c.kind === subject.kind);
    expect(found.length, `${subject.name}: un solo servitore di tipo ${subject.kind}`).toBe(1);
    const minionId = found[0].key;
    const character = variant.apply(plain, minionId);
    const card = getPrintCompanions(character, 'it').find(c => c.key === minionId)!;
    const printed = printSurface(card);
    const id = { subject: subject.name, variant: variant.name };

    if (subject.kind === 'construct') {
        const view = await panel(createElement(InventorModal, { isOpen: true, onClose: noop, character, onCharacterUpdate: noop, initialTab: 'innovation' }));
        try {
            const shown = constructWindowSurface(document.body);
            compare(shown, printed, 'finestra↔stampa', id);
            await companionRolls(view, document.body.querySelector('.inventor-construct')!, shown, card, id);
        } finally { await view.unmount(); }
        return printed;
    }

    const view = await panel(createElement(PetsPanel, { character, onCharacterUpdate: noop }));
    try {
        const root = view.el.querySelector(subject.kind === 'summon' ? '.summon-card' : '.pet-card')!;
        const shown = subject.kind === 'summon' ? summonCardSurface(root) : subject.kind === 'familiar' ? familiarCardSurface(root) : companionCardSurface(root);
        compare(shown, printed, 'carta↔stampa', id);
        if (subject.kind === 'summon') await summonRolls(view, root, shown, card, id);
        if (subject.kind === 'animal-companion') {
            await companionRolls(view, root, shown, card, id);
            if (minionId.startsWith('class-companion-')) {
                const source = minionId.slice('class-companion-'.length) as CompanionSource;
                const windowView = await panel(createElement(ClassCompanionPanel, { character, onCharacterUpdate: noop, source }));
                try {
                    const inWindow = companionWindowSurface(windowView.el);
                    compare(inWindow, printed, 'finestra↔stampa', id);
                    compare(shown, inWindow, 'carta↔finestra', id);
                    await companionRolls(windowView, windowView.el, inWindow, card, id);
                } finally { await windowView.unmount(); }
            }
        }
    } finally { await view.unmount(); }
    return printed;
}

const SAME_VIEW = 'la stessa vista di minionView dai due lati: scatta se un lettore si stacca (dimentica la vista o il padrone)';
const PAIRS: PairDecl[] = [
    pairDecl('servitori:numeri carta↔stampa', 'guardia', SAME_VIEW),
    pairDecl('servitori:numeri finestra↔stampa', 'guardia', SAME_VIEW),
    pairDecl('servitori:numeri carta↔finestra', 'guardia', SAME_VIEW),
    pairDecl('servitori:Colpi carta↔stampa', 'discrimina', 'il danno e\' composto da ogni lettore'),
    pairDecl('servitori:Colpi finestra↔stampa', 'discrimina', 'il danno e\' composto da ogni lettore'),
    pairDecl('servitori:Colpi carta↔finestra', 'discrimina', 'il danno e\' composto da ogni lettore'),
    pairDecl('servitori:difese carta↔stampa', 'discrimina', 'ogni lettore unisce da se\' le difese proprie e quelle degli effetti'),
    pairDecl('servitori:difese finestra↔stampa', 'discrimina', 'come sopra'),
    pairDecl('servitori:difese carta↔finestra', 'discrimina', 'come sopra'),
    pairDecl('servitori:attacco mostrato↔tiro', 'guardia', SAME_VIEW),
    pairDecl('servitori:attacco stampa↔tiro', 'discrimina', 'la penalita\' per attacchi multipli e\' scritta dalla stampa e dai pulsanti'),
    pairDecl('servitori:danno mostrato↔tiro', 'discrimina', 'il testo del danno e la formula del tiro sono due assemblaggi (planPetDamageRoll, attackDamageRolls)'),
    pairDecl('servitori:prova mostrata↔tiro', 'guardia', 'il valore mostrato e\' lo stesso passato al tiro'),
    pairDecl('servitori:critico mostrato↔tiro', 'discrimina', 'il moltiplicatore e\' applicato dal tiro, il danno atteso si ricava dal testo mostrato'),
];

describe('audit K9: servitori, valore mostrato ↔ tirato ↔ stampato', () => {
    beforeAll(async () => { await loadContentTranslations(); await loadSummonTexts(); });
    afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });
    afterAll(() => { if (result) writeRaw(collector, result, PAIRS, { subjects: SUBJECTS.map(s => s.name), variants: VARIANTS.map(v => v.name) }); });

    it('carta, finestra, tiro e stampa dicono gli stessi numeri, a riposo e con condizioni, carte e aure', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0);
        // Raccolti e detti alla fine: un lettore staccato non deve fermare il giro prima degli altri soggetti
        const mute: string[] = [];
        for (const subject of SUBJECTS) {
            let base: Surface | undefined;
            for (const variant of VARIANTS) {
                const printed = await audit(subject, variant);
                if (!base) base = printed;
                else mute.push(...missedAnchors(base, printed, ANCHORS[variant.name]).map(miss => `${subject.name}, ${variant.name}: ${miss}`));
            }
        }
        expect(mute).toEqual([]);
    }, 600_000);

    it('ogni coppia dichiarata e\' confrontata almeno una volta, e non ce ne sono di non dichiarate', () => {
        expect(collector.pairCoverage(PAIRS)).toEqual({ missing: [], undeclared: [] });
    });

    it('ogni differenza e\' in k9Parity.known.ts (difetto) o nelle eccezioni (voluta): una differenza nuova e\' rossa', () => {
        result = classifyFindings('minions', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(result.unclassified.slice(0, 80).map(findingLine), `${result.unclassified.length} differenze non classificate`).toEqual([]);
    });

    it('nessuna riga di KNOWN o di eccezione che non copre piu\' niente, e ogni riga con i suoi casi', () => {
        const r = classifyFindings('minions', collector.findings, KNOWN_BUGS, K9_EXCEPTIONS);
        expect(r.staleKnown).toEqual([]);
        expect(r.staleExceptions).toEqual([]);
        expect(changedCases(r, KNOWN_CASES)).toEqual([]);
        expect(knownOnNonDiscriminating(r, PAIRS)).toEqual([]);
    });
});
