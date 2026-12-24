/**
 * Interruttori dell'oggetto che cambiano i suoi numeri (lotto H2, L8): lo Scudo di Virgulto (Sapling Shield: espanso diventa uno scudo torre,
 * +1 alla CA dello scudo, Durezza +2, Ingombro 4) e il Calderone Semovente (Walking Cauldron: che cammina pesa Ingombro 0).
 * Sono `ItemAlteration` su CA dello scudo, Durezza o Ingombro dell'oggetto stesso, il cui predicato nomina un interruttore dell'oggetto
 * (RollOption `toggleable`). Si leggono dai dati dell'oggetto e si calcolano a OGNI lettura, senza salvare nulla nell'inventario:
 * spento l'interruttore (o tolto l'oggetto) tutto torna come prima e un secondo ricalcolo non somma due volte.
 *
 * Foglia (niente import di activeRules / situationalToggles: sono nel ciclo di import di pf2e-math e della scheda). Gli interruttori di
 * questi oggetti sono solo quelli salvati (`character.activeToggles`): nessuno è derivato dalla scheda. Il predicato è valutato qui con gli atomi
 * che le regole usano: l'interruttore (`activeToggles`) e `item:slug:<slug>` (il nome dell'oggetto). Un atomo sconosciuto = regola non applicata.
 */
import type { Character, EquippedItem } from '../types/character';
import { getGear, getShields } from '../data/pf2e-loader';
import { activeEquipment, ruleEquipment } from './grantedItemsActive';
import { isItemActive } from './ruleValues';
import { foundrySlug } from './foundrySlug';

type FoundryRule = Record<string, unknown>;

export type ItemStatProperty = 'ac-bonus' | 'hardness' | 'bulk';
const STAT_PROPERTIES = new Set<string>(['ac-bonus', 'hardness', 'bulk']);

/** Cosa cambia un interruttore ai numeri dell'oggetto. `bulk` è il nuovo valore (override), gli altri sono somme. */
export interface ItemStatChanges { acBonus?: number; hardness?: number; bulk?: number }

/** `ItemAlteration` dell'oggetto stesso (`itemId` = `{item|id}`, oppure l'oggetto per tipo con `item:slug:` nel predicato) su CA dello scudo, Durezza o Ingombro. */
export function isItemStatAlteration(rule: FoundryRule): boolean {
    return rule.key === 'ItemAlteration' && typeof rule.property === 'string' && STAT_PROPERTIES.has(rule.property)
        && (rule.itemId === '{item|id}' || (rule.itemType === 'equipment' && JSON.stringify(rule.predicate ?? '').includes('item:slug:')));
}

/**
 * La regola è una di quelle che i lettori applicano davvero (rilevatore dell'audit): dell'oggetto di catalogo `itemName` che è uno SCUDO (`getShieldToggleChanges`)
 * o un oggetto di `getGear()` (`getGearToggleChanges`), con UN solo interruttore nel predicato (`getItemToggleRows`), valore numerico e modo che il lettore conosce.
 * Un'armatura o un'arma che altera se stessa, o una regola con più interruttori, NON è letta.
 */
export function isItemStatAlterationRead(rule: FoundryRule, itemName: string): boolean {
    if (!isItemStatAlteration(rule) || itemStatToggleAtoms(rule).length !== 1 || typeof rule.value !== 'number') return false;
    const mode = rule.mode;
    if (rule.property === 'bulk' ? mode !== 'override' : !(mode === undefined || mode === 'add' || mode === 'subtract')) return false;
    return getShields().some(s => s.name === itemName) || getGear().some(g => g.name === itemName);
}

/** Gli atomi di interruttore nel predicato (quelli che non sono `item:slug:`): per sapere quale interruttore accende la regola. */
export function itemStatToggleAtoms(rule: FoundryRule): string[] {
    const out: string[] = [];
    const walk = (p: unknown): void => {
        if (typeof p === 'string') { if (!p.startsWith('item:')) out.push(p); }
        else if (Array.isArray(p)) p.forEach(walk);
        else if (p && typeof p === 'object') Object.values(p as Record<string, unknown>).forEach(walk);
    };
    walk(rule.predicate);
    return out;
}

function evalPredicate(predicate: unknown, on: ReadonlySet<string>, itemSlug: string): boolean | undefined {
    if (predicate === undefined || predicate === null) return true;
    if (Array.isArray(predicate)) {
        let unknown = false;
        for (const p of predicate) {
            const r = evalPredicate(p, on, itemSlug);
            if (r === false) return false;
            if (r === undefined) unknown = true;
        }
        return unknown ? undefined : true;
    }
    if (typeof predicate === 'string') {
        if (predicate.startsWith('item:slug:')) return predicate.slice('item:slug:'.length) === itemSlug;
        if (predicate.startsWith('item:')) return undefined;
        return on.has(predicate);
    }
    if (typeof predicate === 'object') {
        const p = predicate as Record<string, unknown>;
        if (Array.isArray(p.or)) {
            const results = p.or.map(x => evalPredicate(x, on, itemSlug));
            return results.includes(true) ? true : results.includes(undefined) ? undefined : false;
        }
        if (Array.isArray(p.and)) return evalPredicate(p.and, on, itemSlug);
        if ('not' in p) {
            const r = evalPredicate(p.not, on, itemSlug);
            return r === undefined ? undefined : !r;
        }
    }
    return undefined;
}

function changesOf(rules: FoundryRule[] | undefined, itemName: string, on: ReadonlySet<string>): ItemStatChanges {
    const out: ItemStatChanges = {};
    const slug = foundrySlug(itemName);
    for (const rule of rules ?? []) {
        if (!isItemStatAlteration(rule) || evalPredicate(rule.predicate, on, slug) !== true) continue;
        const value = typeof rule.value === 'number' ? rule.value : undefined;
        if (value === undefined) continue;
        if (rule.property === 'bulk') { if (rule.mode === 'override') out.bulk = value; }
        else if (rule.mode === 'subtract') out[rule.property === 'ac-bonus' ? 'acBonus' : 'hardness'] = (out[rule.property === 'ac-bonus' ? 'acBonus' : 'hardness'] ?? 0) - value;
        else if (rule.mode === undefined || rule.mode === 'add') out[rule.property === 'ac-bonus' ? 'acBonus' : 'hardness'] = (out[rule.property === 'ac-bonus' ? 'acBonus' : 'hardness'] ?? 0) + value;
    }
    return out;
}

/** Una riga del pannello situazionale: l'interruttore di un oggetto e i numeri che cambia (indipendentemente dal fatto che sia acceso). */
export interface ItemToggleRow { atom: string; source: { kind: 'item'; name: string; slug: string }; changes: ItemStatChanges; defaultOn: boolean }

/**
 * Prefisso di un interruttore SPENTO apposta (`off:<atomo>` in `activeToggles`): serve solo agli interruttori che i dati accendono di default
 * (RollOption `value: true`, Calderone Semovente «cammina»). Senza stato salvato vale il default dei dati; spegnere salva `off:`, riaccendere lo toglie.
 */
export const TOGGLE_OFF_PREFIX = 'off:';

/** Gli interruttori degli oggetti attivi (scudo portato, oggetti indossati/investiti) che cambiano CA dello scudo, Durezza o Ingombro. */
export function getItemToggleRows(character: Character): ItemToggleRow[] {
    const rows = new Map<string, ItemToggleRow>();
    const add = (name: string, rules: FoundryRule[] | undefined): void => {
        const slug = foundrySlug(name);
        for (const rule of rules ?? []) {
            if (!isItemStatAlteration(rule)) continue;
            const atoms = itemStatToggleAtoms(rule);
            if (atoms.length !== 1) continue;
            // Il predicato è vero con quell'interruttore acceso: i numeri sono quelli che l'interruttore dà
            const one = changesOf([rule], name, new Set(atoms));
            if (Object.keys(one).length === 0) continue;
            const key = `${slug}:${atoms[0]}`;
            const defaultOn = (rules ?? []).some(r => r.key === 'RollOption' && r.option === atoms[0] && r.value === true);
            const row = rows.get(key) ?? { atom: atoms[0], source: { kind: 'item' as const, name, slug }, changes: {}, defaultOn };
            const c = row.changes;
            if (one.acBonus !== undefined) c.acBonus = (c.acBonus ?? 0) + one.acBonus;
            if (one.hardness !== undefined) c.hardness = (c.hardness ?? 0) + one.hardness;
            if (one.bulk !== undefined) c.bulk = one.bulk;
            rows.set(key, row);
        }
    };
    const shield = character.equippedShield ? getShields().find(s => s.id === character.equippedShield) : undefined;
    if (shield) add(shield.name, shield.rules as FoundryRule[] | undefined);
    for (const item of ruleEquipment(character.equipment)) {
        const gear = getGear().find(g => g.id === item.id);
        if (gear?.rules?.length && isItemActive(item, gear.traits)) add(gear.name, gear.rules as FoundryRule[]);
    }
    return [...rows.values()];
}

/**
 * Interruttori accesi di partenza nei dati che non cambiano numeri dell'oggetto, decisi UNO PER UNO sulla description (lotto H2: «per loro il default acceso
 * va deciso oggetto per oggetto»). Le due sedie (Howl of the Wild): una sedia indossata è quella su cui si sta seduti, e la spunta si può togliere.
 * La Gemma della Fronte (lotto 3D-fix A): le resistenze di Gioiello Protettore valgono «while you possess your head gem»; chi la registra la possiede,
 * e la spunta si può togliere (gemma rimossa o distrutta).
 * Gli altri oggetti con `value: true` restano spenti finché il giocatore non li accende.
 */
const DEFAULT_ON_BY_DESCRIPTION: Record<string, string> = { 'Supramarine Chair': 'in-the-chair', "Land-delver's Chair": 'in-the-chair', 'Head Gem': 'has-sarangay-head-gem' };

/** Gli interruttori decisi sopra degli oggetti attivi, se i dati li accendono davvero. */
function decidedDefaultOnAtoms(character: Character): string[] {
    return ruleEquipment(character.equipment).flatMap(item => {
        const gear = getGear().find(g => g.id === item.id);
        const atom = gear && DEFAULT_ON_BY_DESCRIPTION[gear.name];
        if (!gear || !atom || !isItemActive(item, gear.traits)) return [];
        return (gear.rules as FoundryRule[] | undefined)?.some(r => r.key === 'RollOption' && r.option === atom && r.value === true) ? [atom] : [];
    });
}

/** Gli atomi che partono accesi: quelli che cambiano i numeri dell'oggetto più quelli decisi sulla description. */
function defaultOnAtoms(character: Character): string[] {
    return [...getItemToggleRows(character).filter(r => r.defaultOn).map(r => r.atom), ...decidedDefaultOnAtoms(character)];
}

/** Gli interruttori degli oggetti accesi di default dai dati (RollOption `value: true`) e non spenti apposta. */
export function getItemDefaultOnToggles(character: Character): Set<string> {
    const stored = new Set(character.activeToggles ?? []);
    return new Set(defaultOnAtoms(character).filter(atom => !stored.has(TOGGLE_OFF_PREFIX + atom)));
}

/** L'interruttore ha un default acceso nei dati (per salvare lo «spento» esplicito). */
export function hasItemDefaultOn(character: Character, atom: string): boolean {
    return defaultOnAtoms(character).includes(atom);
}

/** Gli interruttori accesi per questi oggetti: salvati, più i default dei dati non spenti apposta. */
const toggles = (character: Character): ReadonlySet<string> => {
    const out = new Set((character.activeToggles ?? []).filter(t => !t.startsWith(TOGGLE_OFF_PREFIX)));
    for (const t of getItemDefaultOnToggles(character)) out.add(t);
    return out;
};

/** Cosa cambiano gli interruttori accesi dello scudo portato (CA dello scudo alzato, Durezza, Ingombro). Vuoto senza scudo o senza interruttore acceso. */
export function getShieldToggleChanges(character: Character): ItemStatChanges {
    if (!character.equippedShield) return {};
    const shield = getShields().find(s => s.id === character.equippedShield);
    if (!shield?.rules?.length) return {};
    // Uno scudo magico con il tratto «invested» funziona solo investito (come per le sue altre regole)
    if ((shield.traits ?? []).some(t => t.toLowerCase() === 'invested')) {
        const entry = activeEquipment(character.equipment).find(e => e.id === shield.id && (!character.equippedShieldInstanceId || e.instanceId === character.equippedShieldInstanceId));
        if (!entry?.invested) return {};
    }
    return changesOf(shield.rules as FoundryRule[], shield.name, toggles(character));
}

/** Bonus alla CA dello scudo alzato, con quello che gli dà l'interruttore dell'oggetto (Scudo di Virgulto espanso +1). `base` = il valore dei dati. */
export function getShieldAcBonus(character: Character, shield: { acBonus?: number } | null | undefined): number {
    return (shield?.acBonus || 2) + (getShieldToggleChanges(character).acBonus ?? 0);
}

/** Interruttore del pannello situazionale: «Andare in Copertura» con uno scudo torre alzato (Player Core: «Getting the higher bonus for a tower shield requires using the Take Cover action while the shield is raised»). */
export const TAKE_COVER_TOGGLE = 'take-cover';

/** Andare in Copertura vale finché lo scudo resta alzato: abbassato (o tolto) la spunta si spegne, al prossimo «Alzare lo Scudo» serve una nuova azione. */
export function dropTakeCoverWhenLowered<T extends Pick<Character, 'activeToggles' | 'shieldState' | 'equippedShield'>>(character: T): T {
    if (!(character.activeToggles ?? []).includes(TAKE_COVER_TOGGLE)) return character;
    if (character.equippedShield && character.shieldState?.raised) return character;
    return { ...character, activeToggles: (character.activeToggles ?? []).filter(t => t !== TAKE_COVER_TOGGLE) };
}

/**
 * Bonus alla CA dello scudo con Andare in Copertura («AC increases to +4 if you are using the Take Cover action»), 0 se lo scudo non ne ha.
 * Scudi torre veri: dal testo (lo Scudo Fortezza non dà il numero: +4, tabella Treasure Vault). Scudo di Virgulto espanso («becomes a tower shield, gaining the corresponding
 * AC bonus, Speed penalty, and ability to Take Cover»): quello dello scudo torre vero.
 */
export function getShieldCoverBonus(character: Character, shield: { name?: string; rawDescription?: string } | null | undefined): number {
    if (!shield) return 0;
    const own = Number(shield.rawDescription?.match(/AC increases to \+(\d+)/i)?.[1]) || (shield.name === 'Fortress Shield' ? 4 : 0);
    if (own) return own;
    if (!shield.rawDescription || !/becomes a tower shield/i.test(shield.rawDescription)) return 0;
    if (Object.keys(getShieldToggleChanges(character)).length === 0) return 0;
    const tower = getShields().find(s => s.name === 'Tower Shield');
    return Number(tower?.rawDescription?.match(/AC increases to \+(\d+)/i)?.[1]) || 4;
}

/** Cosa cambiano gli interruttori accesi di un oggetto dell'inventario (Calderone Semovente: Ingombro 0). Vuoto se l'oggetto non è attivo. */
export function getGearToggleChanges(character: Character, item: Pick<EquippedItem, 'id' | 'worn' | 'invested'>): ItemStatChanges {
    const gear = getGear().find(g => g.id === item.id);
    if (!gear?.rules?.length || !isItemActive(item, gear.traits)) return {};
    return changesOf(gear.rules as FoundryRule[], gear.name, toggles(character));
}

/** Ingombro di un oggetto dell'inventario con l'interruttore acceso (scudo portato o oggetto indossato/investito); `undefined` = nessun cambio. */
export function getToggledBulk(character: Character, item: EquippedItem): number | undefined {
    if (character.equippedShield && item.id === character.equippedShield
        && (!character.equippedShieldInstanceId || item.instanceId === character.equippedShieldInstanceId)) {
        const bulk = getShieldToggleChanges(character).bulk;
        if (bulk !== undefined) return bulk;
    }
    return getGearToggleChanges(character, item).bulk;
}
