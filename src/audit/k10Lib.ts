/**
 * Audit K10: soggetti, iniettori delle colonne e lettori delle righe.
 *
 * I soggetti si costruiscono in memoria, puliti (niente talenti scelti, buff, condizioni, Ingombro). Ogni lettore legge il numero DAVVERO TIRATO
 * (formula del dado dopo il clic) o, per CD e CA, il numero scritto dalla scheda, sui componenti montati. Niente calcoli dell'audit: la cella e'
 * la differenza fra due letture. Alcuni strumenti sono copie di quelli di k9ParityLib (K9 non e' ancora sulla base): da unificare dopo le unioni.
 */
import { act, createElement, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { DiceRollerProvider, useDiceRoller } from '../hooks/useDiceRoller';
import { LanguageProvider } from '../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../types/character';
import { it as itDictionary } from '../i18n/it';
import { en as enDictionary } from '../i18n/en';
import type { AbilityName, Buff, EquippedItem } from '../types';
import { getArmor, getConditions, getGear, getSpells, getWeapons } from '../data/pf2e-loader';
import { ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from '../utils/spellcastingInitializer';
import { addConditionToCharacter, buildGearEquipmentItem, buyDefenseCopy } from '../utils/sheetCharacterActions';
import { equipAndInvestArmor } from '../components/desktop/InvestToggleLogic';
import { itemKey } from '../utils/equipmentInstance';
import { safeSetItem } from '../utils/safeStorage';
import { clearArmedModifiers } from '../utils/optionalRollStore';
import { getConditionSlug, getEffectiveConditions } from '../utils/conditionModifiers';
import { DesktopCharacterLayout } from '../components/desktop/DesktopCharacterLayout';
import { SituationalEffectsPanel } from '../components/desktop/SituationalEffectsPanel';
import { SpellsPanel } from '../components/desktop/SpellsPanel';
import { ImpulsePanel } from '../components/desktop/ImpulsePanel';
import { GlobalDiceDisplay } from '../components/common/GlobalDiceDisplay';
import type { SubjectId } from './k10Matrix';

export const AUDIT_FULL = process.env.AUDIT_FULL === '1';

// ─────────────────────────────────────────── soggetti ───────────────────────────────────────────

interface Build {
    cls: string; abilities: Partial<Record<AbilityName, number>>; specialization?: string;
    weapons?: Array<{ name: string; runes?: EquippedItem['runes'] }>; armor?: string; spells?: { cantrips?: string[]; rank1?: string[] };
}

const BUILDS: Record<SubjectId, Build> = {
    marziale: {
        cls: 'Fighter', abilities: { str: 16, dex: 14, con: 14, int: 12, wis: 12, cha: 10 }, armor: 'Full Plate',
        weapons: [{ name: 'Longsword', runes: { potencyRune: 1 } as EquippedItem['runes'] }, { name: 'Dagger' }, { name: 'Shortbow' }],
    },
    mago: { cls: 'Wizard', abilities: { str: 10, dex: 14, con: 12, int: 18, wis: 12, cha: 10 }, spells: { cantrips: ['Telekinetic Projectile'] } },
    chierico: { cls: 'Cleric', abilities: { str: 12, dex: 12, con: 14, int: 10, wis: 18, cha: 14 }, spells: { rank1: ['Heal'] } },
    cineta: { cls: 'Kineticist', abilities: { str: 12, dex: 14, con: 18, int: 10, wis: 12, cha: 10 }, specialization: 'air' },
    ladro: { cls: 'Rogue', abilities: { str: 12, dex: 18, con: 12, int: 12, wis: 12, cha: 10 }, weapons: [{ name: 'Rapier' }, { name: 'Shortbow' }] },
    stregone: { cls: 'Sorcerer', abilities: { str: 10, dex: 14, con: 14, int: 10, wis: 12, cha: 18 }, spells: { cantrips: ['Telekinetic Projectile'] } },
};

function byName<T extends { name: string }>(list: readonly T[], name: string, what: string): T {
    const found = list.find(x => x.name === name);
    if (!found) throw new Error(`K10: ${what} assente dai dati: ${name}`);
    return found;
}

const spellId = (name: string): string => byName(getSpells(), name, 'incantesimo').id;

export function buildSubject(id: SubjectId): Character {
    const build = BUILDS[id];
    const specialization = build.specialization
        ? (CLASS_SPECIALIZATIONS_BY_NAME[build.cls] ?? []).flatMap(g => g.options ?? []).find(o => o.name.toLowerCase().includes(build.specialization!))?.id
        : undefined;
    if (build.specialization && !specialization) throw new Error(`K10: specializzazione «${build.specialization}» di ${build.cls} non trovata`);
    const wanted = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...build.abilities };
    let c: Character = {
        ...createEmptyCharacter(), id: `k10-${id}`, name: `K10 ${id}`, level: 5,
        ancestryId: byName(ancestries, 'Human', 'stirpe').id, classId: getClassIdByName(build.cls)!,
        ...(specialization ? { classSpecializationId: specialization } : {}),
        // punteggi di partenza scritti a mano (come i punteggi tirati): senza aumenti scelti il ricalcolo li lascia cosi'
        // Il Ladro senza racket ha l'aumento di classe in Des. Gli altri soggetti partono con quello in For.
        abilityBaseScores: id === 'ladro' ? { ...wanted, dex: wanted.dex - 2 } : { ...wanted, str: wanted.str - 2 },
        equipment: (build.weapons ?? []).map((w, i) => {
            const weapon = byName(getWeapons(), w.name, 'arma');
            return { id: weapon.id, instanceId: `k10-w${i}`, name: weapon.name, bulk: 0, wielded: { hands: 1 }, ...(w.runes ? { runes: w.runes } : {}) } as EquippedItem;
        }),
    };
    if (build.armor) {
        const armor = byName(getArmor(), build.armor, 'armatura');
        const bought = buyDefenseCopy(c, armor, 'armor', false);
        if (!bought) throw new Error(`K10: armatura non aggiunta: ${build.armor}`);
        c = equipAndInvestArmor(bought.character, armor, bought.entryKey).character;
        // For 16 non raggiunge il requisito: la forzatura a 0 spegne il malus alle prove della base (la colonna lo riaccende a -3)
        c = withArmorCheckPenalty(c, 0, bought.entryKey);
    }
    c = recalculateCharacter(updateSpellSlotsForLevel(initializeSpellcastingForClass(c)));
    if (build.spells) {
        const cantrips = (build.spells.cantrips ?? []).map(spellId);
        const rank1 = (build.spells.rank1 ?? []).map(spellId);
        const sc = c.spellcasting;
        if (!sc) throw new Error(`K10: ${id} non e' un incantatore`);
        c = { ...c, spellcasting: { ...sc, knownSpells: [...cantrips, ...rank1], preparedSlots: { ...(cantrips.length ? { 0: cantrips.map(s => ({ spellId: s })) } : {}), ...(rank1.length ? { 1: rank1.map(s => ({ spellId: s })) } : {}) } as never } };
    }
    // il soggetto e' davvero quello dichiarato, e pulito
    for (const [ability, score] of Object.entries(build.abilities)) {
        if (c.abilityScores[ability as AbilityName] !== score) throw new Error(`K10: ${id}: ${ability} ${c.abilityScores[ability as AbilityName]} invece di ${score}`);
    }
    const dirty = [...(c.buffs ?? []).map(b => b.name), ...getEffectiveConditions(c).map(x => x.id)];
    if (dirty.length) throw new Error(`K10: ${id}: la scheda di partenza ha gia' ${dirty.join(', ')}`);
    return c;
}

/** La forzatura del malus alle prove sulla voce dell'armatura; `undefined` la toglie (vale il malus dell'armatura) */
function withArmorCheckPenalty(c: Character, value: number | undefined, key?: string): Character {
    let touched = 0;
    const equipment = (c.equipment ?? []).map(e => {
        const isArmor = key ? itemKey(e) === key : e.id === c.equippedArmor;
        if (!isArmor) return e;
        touched++;
        const { checkPenaltyOverride: _old, ...rest } = (e.customization ?? {}) as Record<string, unknown>;
        return { ...e, customization: { ...rest, ...(value === undefined ? {} : { checkPenaltyOverride: value }) } } as EquippedItem;
    });
    if (touched !== 1) throw new Error('K10: voce dell\'armatura non trovata');
    return { ...c, equipment };
}

const armorOverride = (c: Character): number | undefined | 'nessuna armatura' => {
    const armor = (c.equipment ?? []).find(e => e.id === c.equippedArmor);
    return armor ? (armor.customization as { checkPenaltyOverride?: number } | undefined)?.checkPenaltyOverride : 'nessuna armatura';
};

// ─────────────────────────────────────────── colonne ───────────────────────────────────────────

export const TICK_NAME = 'K10 spunta';

export interface Injector {
    /** La stessa scheda con la fonte accesa */
    apply: (c: Character) => Character;
    /** La fonte e' davvero sulla scheda dopo il ricalcolo (se no ogni «non applicabile» passerebbe a vuoto) */
    present: (c: Character) => boolean;
    /** Spunta da armare prima di ogni tiro */
    tick?: boolean;
    /** La colonna legge il secondo attacco invece di cambiare la scheda */
    secondAttack?: boolean;
}

const recalc = (c: Character): Character => recalculateCharacter(c);
/** La condizione si aggiunge come fa la scheda: voce scelta dal catalogo (il suo identificativo, non lo slug) con il valore */
function addCondition(c: Character, slug: string, value?: number): Character {
    const found = getConditions().find(x => getConditionSlug(x.id) === slug);
    if (!found) throw new Error(`K10: condizione assente dal catalogo: ${slug}`);
    const next = addConditionToCharacter(c, found, value);
    if (!next) throw new Error(`K10: condizione non aggiunta: ${slug}`);
    return next;
}
const hasCondition = (c: Character, slug: string, value?: number): boolean =>
    getEffectiveConditions(c).some(x => getConditionSlug(x.id) === slug && (value === undefined || x.value === value));
const condition = (slug: string, value?: number): Injector => ({
    apply: c => recalc(addCondition(c, slug, value)),
    present: c => hasCondition(c, slug, value),
});
const buff = (id: string, bonus: number, type: Buff['type'], selector: Buff['selector'], extra: Partial<Buff> = {}): Buff => ({ id, name: id, bonus, type, selector, ...extra });
const buffs = (...list: Buff[]): Injector => ({
    apply: c => recalc({ ...c, buffs: [...(c.buffs ?? []), ...list] }),
    present: c => list.every(w => (c.buffs ?? []).some(b => b.id === w.id && b.bonus === w.bonus)),
});

export const INJECTORS: Record<string, Injector> = {
    spaventato2: condition('frightened', 2),
    infermo1: condition('sickened', 1),
    goffo2: condition('clumsy', 2),
    indebolito2: condition('enfeebled', 2),
    prosciugato2: condition('drained', 2),
    stupefatto2: condition('stupefied', 2),
    affaticato: condition('fatigued'),
    impreparato: condition('off-guard'),
    prono: condition('prone'),
    accecato: condition('blinded'),
    ingombrato: {
        // quattro scale col volume vero del catalogo (3 l'una, 12 in tutto), oltre il limite di ogni soggetto (al massimo 5 + For 3):
        // l'Ingombrato non si scrive a mano, lo decide il ricalcolo. Non un contenitore: il suo volume portato (`heldOrStowed`) viene dal catalogo
        apply: c => {
            const ladder = byName(getGear(), 'Ladder (10-foot)', 'oggetto');
            return recalc({ ...c, equipment: [...(c.equipment ?? []), { ...buildGearEquipmentItem(ladder), instanceId: 'k10-peso', quantity: 4 }] });
        },
        present: c => !!c.encumberedByBulk,
    },
    statoAttacco: buffs(buff('k10-atk-stato', 1, 'status', 'attack')),
    statoTS: buffs(buff('k10-ts', 1, 'status', 'all-saves')),
    circostanzaAttacco: buffs(buff('k10-atk-circ', 2, 'circumstance', 'attack')),
    statoDanno: buffs(buff('k10-danno', 2, 'status', 'damage')),
    oggettoAttacco: buffs(buff('k10-atk-ogg', 2, 'item', 'attack')),
    cumuloStato: buffs(buff('k10-cumulo-1', 1, 'status', 'attack'), buff('k10-cumulo-2', 2, 'status', 'attack')),
    statoPiuSpaventato: {
        apply: c => recalc({ ...addCondition(c, 'frightened', 2), buffs: [...(c.buffs ?? []), buff('k10-atk-stato', 1, 'status', 'attack')] }),
        present: c => hasCondition(c, 'frightened', 2) && (c.buffs ?? []).some(b => b.id === 'k10-atk-stato'),
    },
    spuntaCircostanza: { ...buffs(buff('k10-spunta', 2, 'circumstance', 'attack', { name: TICK_NAME, condition: 'K10' })), tick: true },
    spuntaStatoConBuff: { ...buffs(buff('k10-atk-stato', 1, 'status', 'attack'), buff('k10-spunta', 1, 'status', 'attack', { name: TICK_NAME, condition: 'K10' })), tick: true },
    secondoAttacco: { apply: c => c, present: () => true, secondAttack: true },
    // la partenza ha il malus forzato a 0: la colonna toglie la forzatura, e resta il malus vero dell'armatura con For insufficiente
    malusArmatura: {
        apply: c => recalc(withArmorCheckPenalty(c, undefined)),
        present: c => armorOverride(c) === undefined,
    },
};

// ─────────────────────────────────────────── montaggio ───────────────────────────────────────────

type DiceApi = ReturnType<typeof useDiceRoller>;

/** Una lettura: il numero, i dadi (per i danni: devono restare gli stessi) e, con la colonna delle spunte, dove l'app offriva la casella */
export interface Reading { value: number; dice?: string; offered?: 'finestra' | 'pannello' | 'nessuno' }
export type Readings = Map<string, Reading>;

export interface Stage {
    /** Mette sulla scheda montata il personaggio dato */
    show: (c: Character) => Promise<void>;
    /** Legge tutte le righe del soggetto; `armed` arma la spunta della colonna prima di ogni tiro; `second` legge il secondo attacco */
    read: (options: { armed: boolean; second: boolean }) => Promise<Readings>;
    /** Solo per il chierico: la cura di Guarire con le azioni scelte nel selettore della riga */
    healWith: (actions: 1 | 2) => Promise<Reading>;
    unmount: () => Promise<void>;
}

/** Il chierico con Guarire preparata solo in uno slot del rango dato (la matrice usa il rango 1) */
export function buildHealer(rank: 1 | 3): Character {
    const c = buildSubject('chierico');
    const sc = c.spellcasting!;
    const slots = sc.preparedSlots as unknown as Record<number, unknown[]>;
    return { ...c, spellcasting: { ...sc, preparedSlots: { [rank]: slots[1] } as never } };
}

const textOf = (node: Element | null | undefined): string => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
const lastNumber = (text: string, what: string): number => {
    const all = text.match(/[+-]?\d+/g);
    if (!all) throw new Error(`K10: nessun numero in ${what} («${text}»)`);
    return Number(all[all.length - 1]);
};

/** «2d8 + 7-1d4» → somma dei piatti e i dadi in forma canonica */
export function splitFormula(formula: string): { flat: number; dice: string } {
    let flat = 0;
    const dice: Record<string, number> = {};
    for (const m of formula.replace(/\s+/g, '').matchAll(/([+-]?)(\d+)(?:d(\d+))?/g)) {
        const sign = m[1] === '-' ? -1 : 1;
        if (m[3]) dice[m[3]] = (dice[m[3]] ?? 0) + sign * Number(m[2]);
        else flat += sign * Number(m[2]);
    }
    return { flat, dice: Object.entries(dice).sort(([a], [b]) => Number(a) - Number(b)).map(([s, n]) => `${n}d${s}`).join('+') };
}

export async function mountStage(subject: SubjectId, base: Character): Promise<Stage> {
    clearArmedModifiers();
    safeSetItem('pf2e-language', 'it');
    safeSetItem('pf2e-plan-visible', 'false');
    let api!: DiceApi;
    let setCharacter!: (c: Character) => void;
    const Probe = () => { api = useDiceRoller(); return null; };
    const needsLayout = subject === 'marziale' || subject === 'cineta' || subject === 'ladro';
    const readOnly = () => { /* sola lettura */ };
    // gli incantatori non montano tutta la scheda: accanto agli incantesimi c'e' il pannello situazionale, dove il giocatore arma le spunte
    const panel = (c: Character): ReactElement[] => needsLayout
        ? (subject === 'cineta' ? [createElement(ImpulsePanel, { key: 'impulsi', character: c, onCharacterUpdate: readOnly })] : [])
        : [createElement(SpellsPanel, { key: 'incantesimi', character: c, onCharacterUpdate: readOnly }), createElement(SituationalEffectsPanel, { key: 'situazioni', character: c, onCharacterUpdate: readOnly })];
    function Harness() {
        const [character, set] = useState(base);
        setCharacter = set;
        return createElement('div', null,
            needsLayout ? createElement('div', { 'data-k10': 'layout' }, createElement(DesktopCharacterLayout, { character, onCharacterUpdate: () => { /* sola lettura */ }, onOpenSelection: () => { /* niente */ }, mobile: false })) : null,
            createElement('div', { 'data-k10': 'pannello' }, ...panel(character)),
            createElement('div', { 'data-k10': 'dadi' }, createElement(GlobalDiceDisplay)));
    }
    const el = document.createElement('div');
    document.body.appendChild(el);
    const root = createRoot(el);
    await act(async () => {
        root.render(createElement(MemoryRouter, null, createElement(LanguageProvider, null, createElement(DiceRollerProvider, null, createElement(Probe), createElement(Harness)))));
    });

    const click = async (node: Element | null | undefined, what: string) => {
        if (!node) throw new Error(`K10 (${subject}): elemento non trovato: ${what}`);
        await act(async () => { (node as HTMLElement).click(); });
    };
    const area = (name: 'layout' | 'pannello' | 'dadi') => el.querySelector(`[data-k10="${name}"]`)!;
    const dice = (selector: string) => Array.from(area('dadi').querySelectorAll<HTMLElement>(selector));

    /**
     * Spunta la casella della colonna come farebbe il giocatore: nella finestra dei dadi aperta, se la offre; altrimenti nel pannello
     * situazionale (o accanto alla CA). Se nessuno la offre non si arma niente: il tiro si legge senza, e la cella lo dice.
     */
    const armTick = async (inWindow: boolean): Promise<Reading['offered']> => {
        const find = (root: Element, selector: string) => Array.from(root.querySelectorAll(selector))
            .find(label => textOf(label).includes(TICK_NAME))?.querySelector<HTMLInputElement>('input[type="checkbox"]');
        // per un tiro dalla scheda (abilita', TS, CA) una finestra rimasta aperta non conta: la sua casella puo' valere solo per quell'arma
        const places: Array<[Reading['offered'], HTMLInputElement | null | undefined]> = [
            ['finestra', inWindow ? find(area('dadi'), '.optional-ticks .optional-tick') : undefined],
            ['pannello', find(el, '.situational-roll .situational-toggle')],
        ];
        for (const [where, box] of places) {
            if (!box) continue;
            if (!box.checked) await click(box, `spunta (${where})`);
            return where;
        }
        return 'nessuno';
    };

    let offeredNow: Reading['offered'];

    /** Clic su `button` e ritorno della formula tirata; con la colonna delle spunte, la spunta si arma subito prima (si spende col tiro) */
    const roll = async (button: () => Element | null | undefined, armed: boolean, what: string, inWindow: boolean) => {
        await act(async () => { clearArmedModifiers(); });
        offeredNow = armed ? await armTick(inWindow) : undefined;
        const before = api.rolls.length;
        await click(button(), what);
        if (api.rolls.length <= before) throw new Error(`K10 (${subject}): il clic non ha tirato: ${what}`);
        const last = api.rolls[api.rolls.length - 1];
        await act(async () => { clearArmedModifiers(); });
        return last;
    };
    const d20 = async (button: () => Element | null | undefined, armed: boolean, what: string, inWindow = true): Promise<Reading> => {
        const r = await roll(button, armed, what, inWindow);
        // tutta la formula: un d20 e solo numeri. Un termine che il lettore non capisce ferma l'audit invece di sparire dal conto
        const m = /^1d20((?:[+-]+\d+)*)$/.exec(r.formula.replace(/\s+/g, ''));
        if (!m || r.typedExtras?.length) throw new Error(`K10 (${subject}): ${what}: tiro con il d20 non leggibile per intero: ${r.formula} ${JSON.stringify(r.typedExtras ?? [])}`);
        return { value: splitFormula(m[1]).flat, offered: offeredNow };
    };
    const damage = async (button: () => Element | null | undefined, armed: boolean, what: string): Promise<Reading> => {
        const r = await roll(button, armed, what, true);
        const split = splitFormula(r.formula);
        return { value: split.flat + (r.typedExtras ?? []).reduce((n, e) => n + e.value, 0), dice: split.dice, offered: offeredNow };
    };
    /** CD e CA non si tirano: il numero scritto si legge con la spunta (se offerta) accesa */
    const written = async (value: () => number, armed: boolean, inWindow = false): Promise<Reading> => {
        await act(async () => { clearArmedModifiers(); });
        const offered = armed ? await armTick(inWindow) : undefined;
        const reading = { value: value(), offered };
        await act(async () => { clearArmedModifiers(); });
        return reading;
    };

    /** La scheda mostra un pannello alla volta: apre quello con l'etichetta data, se non e' gia' aperto */
    async function openTab(name: RegExp) {
        const tab = Array.from(area('layout').querySelectorAll('.character-tab')).find(t => name.test(textOf(t)));
        await click(tab, `linguetta ${name}`);
        await until(() => !!area('layout').querySelector('.weapon-card'), 'le armi');
    }

    /** I pannelli della scheda si caricano a richiesta (React.lazy): si aspetta che compaiano */
    async function until(ready: () => boolean, what: string) {
        for (let i = 0; i < 3000 && !ready(); i++) await act(async () => { await new Promise(r => setTimeout(r, 10)); });
        if (!ready()) throw new Error(`K10 (${subject}): non compare: ${what}`);
    }

    async function readStrike(readings: Readings, rowAttack: string, rowDamage: string | undefined, cardName: RegExp, armed: boolean, second: boolean) {
        await openTab(/Armi/);
        const card = () => Array.from(area('layout').querySelectorAll('.weapon-card')).find(c => cardName.test(textOf(c.querySelector('.weapon-name'))));
        await click(card()?.querySelector('.main-attack'), `finestra del Colpo ${cardName}`);
        const grid = (n: number) => dice('.weapon-actions-grid .weapon-action-btn')[n];
        readings.set(rowAttack, await d20(() => grid(second ? 1 : 0), armed, `${rowAttack}${second ? ' (secondo attacco)' : ''}`));
        if (rowDamage && !second) readings.set(rowDamage, await damage(() => grid(3), armed, rowDamage));
    }

    async function readLayout(readings: Readings, armed: boolean, prefix: 'm' | 'r') {
        const layout = () => area('layout');
        const saves = () => Array.from(layout().querySelectorAll('.survival-saves .save-item'));
        const skill = (name: string) => () => Array.from(layout().querySelectorAll('.skills-list .skill-item-wrapper')).find(w => textOf(w.querySelector('.skill-name')) === name)?.querySelector('.skill-dice-btn');
        const set = async (row: string, read: () => Promise<Reading>) => { readings.set(`${prefix}.${row}`, await read()); };
        const classDc = () => lastNumber(textOf(layout().querySelector('.class-dc-display .dc-value')), 'CD di classe');
        const ac = () => lastNumber(textOf(layout().querySelector('.survival-ac .ac-value')), 'CA');
        const sheetRoll = (button: () => Element | null | undefined, what: string) => () => d20(button, armed, what, false);
        if (prefix === 'm') {
            await set('atletica', sheetRoll(skill('Atletica'), 'Atletica'));
            await set('furtivita', sheetRoll(skill('Furtività'), 'Furtività'));
            await set('arcana', sheetRoll(skill('Arcano'), 'Arcano'));
            await set('tempra', sheetRoll(() => saves()[0], 'Tempra'));
            await set('riflessi', sheetRoll(() => saves()[1], 'Riflessi'));
            await set('volonta', sheetRoll(() => saves()[2], 'Volontà'));
            await set('percezione', sheetRoll(() => layout().querySelector('.perception-display'), 'Percezione'));
            await set('iniziativa', sheetRoll(() => layout().querySelector('.initiative-display'), 'Iniziativa'));
        } else {
            await set('furtivita', sheetRoll(skill('Furtività'), 'Furtività'));
            await set('riflessi', sheetRoll(() => saves()[1], 'Riflessi'));
        }
        // CA e CD di classe sono numeri scritti: una spunta armata che li tocca entra nel numero mostrato
        await set('ca', () => written(ac, armed));
        await set('cdClasse', () => written(classDc, armed));
    }

    /** La riga dell'incantesimo nel pannello, con i ranghi aperti */
    async function spellRow(name: string) {
        const pane = () => area('pannello');
        for (const toggle of Array.from(pane().querySelectorAll('.spell-rank-toggle[aria-expanded="false"]'))) await click(toggle, 'rango');
        return Array.from(pane().querySelectorAll('.spell-row:not(.placeholder)')).find(r => textOf(r.querySelector('.spell-name-text') ?? r.querySelector('.spell-row-name')).startsWith(name));
    }
    /** Un incantesimo: finestra aperta dalla riga, poi attacco, CD scritta nella finestra, danno o cura */
    async function openSpell(name: string) {
        await click((await spellRow(name))?.querySelector('.spell-row-actions.clickable'), `riga dell'incantesimo ${name}`);
    }
    // the word of the healing buttons is read from the dictionaries, so a renamed term does not hide the button
    const healingTitle = new RegExp(`^(${[itDictionary, enDictionary].map(d => d['spell.healing']).join('|')}):`, 'i');
    const healingButton = () => dice('.weapon-actions-section .damage-btn').find(b => healingTitle.test(b.getAttribute('title') ?? ''));
    const spellAttack = (n: number) => () => dice('.weapon-actions-section .attack-btn')[n] as HTMLElement | undefined;
    const spellDc = () => lastNumber(textOf(dice('.weapon-actions-section .weapon-action-btn').find(b => !b.classList.contains('attack-btn') && !b.classList.contains('damage-btn'))), 'CD dell\'incantesimo');
    const mainDamage = () => dice('.weapon-actions-section .damage-btn:not(.crit-btn)')[0];

    async function read({ armed, second }: { armed: boolean; second: boolean }): Promise<Readings> {
        const readings: Readings = new Map();
        if (subject === 'marziale') {
            await readStrike(readings, 'm.spada.atk', 'm.spada.danno', /Spada d'Arme/i, armed, second);
            await readStrike(readings, 'm.pugnale.atk', 'm.pugnale.danno', /Pugnale/i, armed, second);
            await readStrike(readings, 'm.arco.atk', 'm.arco.danno', /Arco/i, armed, second);
            if (!second) await readLayout(readings, armed, 'm');
        } else if (subject === 'ladro') {
            await readStrike(readings, 'r.stocco.atk', 'r.stocco.danno', /Spada da Lato/i, armed, second);
            if (!second) await readLayout(readings, armed, 'r');
        } else if (subject === 'mago' || subject === 'stregone') {
            const prefix = subject === 'mago' ? 'w' : 's';
            await openSpell('Proiettile Telecinetico');
            if (second) {
                // due attacchi nello stesso turno, come li tira il giocatore: il secondo col pulsante del secondo attacco se la finestra lo offre, se no con lo stesso
                await d20(spellAttack(0), armed, 'primo attacco con incantesimo');
                const secondButton = () => spellAttack(1)() ?? spellAttack(0)();
                readings.set(`${prefix}.inc.atk`, await d20(secondButton, armed, 'secondo attacco con incantesimo'));
                return readings;
            }
            readings.set(`${prefix}.inc.cd`, await written(spellDc, armed, true));
            readings.set(`${prefix}.inc.atk`, await d20(spellAttack(0), armed, 'attacco con incantesimo'));
            if (subject === 'mago') readings.set('w.inc.danno', await damage(mainDamage, armed, 'danno dell\'incantesimo'));
        } else if (subject === 'chierico') {
            if (second) return readings;
            await openSpell('Guarire');
            readings.set('h.inc.cd', await written(spellDc, armed, true));
            readings.set('h.cura', await damage(healingButton, armed, 'cura'));
        } else {
            const cardNow = () => area('pannello').querySelector('.impulse-card.blast-card');
            const melee = () => Array.from(cardNow()?.querySelectorAll<HTMLInputElement>('.blast-option-checkbox input[type="checkbox"]') ?? []).find(b => /Corpo a corpo/i.test(textOf(b.parentElement)));
            for (const mode of ['dist', 'mischia'] as const) {
                const box = melee();
                if (!box) throw new Error('K10: casella «Corpo a corpo» dell\'Esplosione non trovata');
                if (box.checked !== (mode === 'mischia')) await click(box, 'Mischia');
                await click(cardNow()?.querySelector('.blast-dice-btn.attack'), `finestra dell'Esplosione (${mode})`);
                const attack = (n: number) => () => dice('.weapon-actions-section .attack-btn')[n];
                readings.set(`k.${mode}.atk`, await d20(attack(second ? 1 : 0), armed, `Esplosione ${mode}`));
                if (!second) readings.set(`k.${mode}.danno`, await damage(mainDamage, armed, `danno Esplosione ${mode}`));
            }
            if (!second) {
                const sheet = () => area('layout');
                readings.set('k.cd', await written(() => lastNumber(textOf(sheet().querySelector('.class-dc-display .dc-value')), 'CD di classe del Cineticista'), armed));
                readings.set('k.ca', await written(() => lastNumber(textOf(sheet().querySelector('.survival-ac .ac-value')), 'CA'), armed));
                readings.set('k.tempra', await d20(() => sheet().querySelectorAll('.survival-saves .save-item')[0], armed, 'Tempra', false));
                readings.set('k.percezione', await d20(() => sheet().querySelector('.perception-display'), armed, 'Percezione', false));
            }
        }
        return readings;
    }

    return {
        show: async c => {
            await act(async () => { clearArmedModifiers(); setCharacter(c); });
        },
        read,
        healWith: async actions => {
            const select = (await spellRow('Guarire'))?.querySelector<HTMLSelectElement>('.spell-row-damage select');
            if (!select) throw new Error('K10: il selettore delle azioni di Guarire non c\'e\'');
            await act(async () => {
                select.value = String(actions);
                select.dispatchEvent(new Event('change', { bubbles: true }));
            });
            await openSpell('Guarire');
            return damage(healingButton, false, `cura a ${actions} azioni`);
        },
        unmount: async () => {
            await act(async () => { root.unmount(); });
            el.remove();
            clearArmedModifiers();
            localStorage.clear();
        },
    };
}
