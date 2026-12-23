/**
 * Pezzi comuni dell'audit «K16 per occorrenza» (k16OccorrenzeSuite.ts):
 *  - lo SCATTO della scheda: solo cio' che il giocatore vede (campi visibili della scheda ricalcolata, azioni e concessioni, numeri, scelte del
 *    piano, pannello situazionale, spunte sul tiro, righe dei Colpi con le loro spunte e i Colpi concessi). Ogni campo che contiene la regola stessa
 *    viene tolto: senno' ogni regola «cambierebbe qualcosa»;
 *  - due STATI: con le spunte del pannello come stanno, e con tutte accese (solo se il primo non vede niente);
 *  - l'ABLAZIONE: si spegne in memoria una sola regola (la sua `key`), si rifa' lo scatto e si ripristina.
 */
import { getWeapons } from '../data/pf2e-loader';
import type { Character, EquippedItem } from '../types/character';
import { getAllyOffers } from '../utils/allyOffers';
import { getCharacterActions } from '../utils/characterActions';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getClassFeatureStrikeDamage } from '../utils/classFeatureStrikes';
import { getBulkLimitAddends } from '../utils/equipmentRules';
import { getFeaturePlanChoices } from '../utils/featurePlanChoices';
import { getRuleGrantedStrikes } from '../utils/grantedUnarmedStrikes';
import { getCountedAncestrySlugs } from '../utils/originGrants';
import { persistentRecoveryByType } from '../utils/persistentRecovery';
import { getCharacterSize } from '../utils/recalcMovementSenses';
import { collectSituationalEffects, groupsForPanel, isDefenseDCOnlyEffect, listOptionalRollModifiers } from '../utils/situationalEffects';
import { setSituationToggle } from '../utils/situationalToggles';
import { getEquippedStrikeItems, getStrikeLine } from '../utils/strikeData';
import { getWeaponOptionalModifiers } from '../utils/weaponOptionalModifiers';
import { readSheet } from '../utils/__reference__/readSheet';
import { diffPaths, languageSlots, normalize, visibleSheet } from './visibleSheet';

export type AuditedRule = Record<string, unknown> & { key?: unknown };

/** Campi che portano la regola (o il testo grezzo della fonte): mai parte dello scatto */
const RULE_CARRIERS = new Set(['rules', 'rule', 'sourceRules', 'adjustRules', 'itemRules', 'ownRules', 'weaponRules', 'rawRules']);

/**
 * Campi che cambiano da soli tra due scatti dello stesso personaggio (il libro del Mago riceve `dateAdded` quando il ricalcolo crea le voci): senza
 * toglierli ogni regola sembrerebbe avere un effetto. Lo prova k16OccorrenzeStabile.audit.test.ts
 */
const TIME_FIELDS = new Set(['dateAdded', 'startedAt', 'createdAt', 'updatedAt', 'lastUpdateDate', 'lastModified', 'sourceDate', 'summonedAt', 'timestamp']);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
/** Identificativi di copia: non si leggono sulla scheda */
const INSTANCE_FIELDS = new Set(['instanceId', 'equippedShieldInstanceId', 'equippedArmorInstanceId']);

const replacer = (key: string, value: unknown) => {
    if (RULE_CARRIERS.has(key) || TIME_FIELDS.has(key) || INSTANCE_FIELDS.has(key)) return undefined;
    if (typeof value === 'string' && ISO_DATE.test(value)) return '<data>';
    if (value instanceof Set) return [...value].sort();
    if (value instanceof Map) return [...value.entries()].sort();
    return value;
};

/** Il dizionario non serve: le etichette restano chiavi, identiche tra i due scatti */
const ctx = { language: 'en' as const, t: (key: string) => key };

/** Armi di prova, oltre a quella del PG-tipo (e al pugno): mischia a due mani, agile da lancio, arco, arma da fuoco, bomba */
const PROBE_WEAPONS = ['Greatsword', 'Dagger', 'Composite Longbow', 'Flintlock Pistol', "Alchemist's Fire (Lesser)"];

export function withProbeWeapons(character: Character): Character {
    const all = getWeapons();
    const extra: EquippedItem[] = [];
    for (const name of PROBE_WEAPONS) {
        const weapon = all.find(w => w.name === name);
        if (!weapon) throw new Error(`Arma di prova assente: ${name}`);
        extra.push({ id: weapon.id, instanceId: `audit-${name}`, name, bulk: weapon.bulk, wielded: { hands: 1 }, runes: {} });
    }
    return { ...character, equipment: [...(character.equipment ?? []), ...extra] };
}

const failures = new Map<string, string>();
/** Parti dello scatto che hanno lanciato un errore (si vedono nel rapporto: un pezzo che non si calcola non osserva niente) */
export const snapshotFailures = () => [...failures.entries()];

function part<T>(name: string, run: () => T): T | string {
    try {
        return run();
    } catch (error) {
        const message = (error as Error).message;
        if (!failures.has(name)) failures.set(name, message);
        return `errore: ${message}`;
    }
}

const serialize = (values: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(values).map(([name, value]) => [name, normalize(JSON.stringify(value, replacer) ?? '')]));

/**
 * Del pannello situazionale solo cio' che si vede (gli stessi filtri di SituationalEffectsPanel) e le voci che il tiro applica da solo. L'elenco
 * grezzo `rollModifiers` non e' una destinazione: arriva al giocatore solo come spunta sul tiro (`tiri`)
 */
function shownSituational(sheet: Character) {
    const effects = collectSituationalEffects(sheet);
    return {
        groups: groupsForPanel(effects.groups),
        unresolved: effects.unresolved.filter(e => !isDefenseDCOnlyEffect(e)),
        staticDegree: effects.staticDegree,
        staticRollTwice: effects.staticRollTwice,
        weaponDegree: effects.weaponDegree,
    };
}

/** `spente`: le spunte del pannello come le ha il personaggio; `accese`: tutte quelle che il pannello offre */
export type SheetState = 'spente' | 'accese';

const offToggles = (sheet: Character) => groupsForPanel(collectSituationalEffects(sheet).groups).filter(g => !g.on).map(g => g.toggle);

/** La scheda ricalcolata nello stato chiesto, e le spunte che e' stato necessario accendere (si ricalcolano anche a regola spenta) */
function sheetIn(character: Character, state: SheetState): { sheet: Character; switched: string[] } {
    const sheet = recalculateCharacter(character);
    if (state === 'spente') return { sheet, switched: [] };
    const switched = offToggles(sheet);
    if (switched.length === 0) return { sheet, switched };
    return { sheet: recalculateCharacter(switched.reduce((c, atom) => setSituationToggle(c, atom, true), sheet)), switched };
}

const planLabels = { t: ctx.t, getName: (entity: { name: string }) => entity.name, language: ctx.language };

/** Le regole che possono cambiare le caselle di scelta del piano (leggerle costa: solo per queste) */
export const mayChangeChoices = (rule: AuditedRule) => ['ChoiceSet', 'GrantItem', 'ActiveEffectLike', 'RollOption'].includes(String(rule.key));

/**
 * Primo stadio dello scatto (economico): scheda visibile, azioni e concessioni, numeri, scelte del piano, pannello situazionale, spunte sul tiro,
 * Colpi concessi. Le parti col nome che inizia con `_` non si confrontano: `_intera` e' tutta la scheda salvata (per dire che cosa scrive una
 * regola che non si vede), `_spunte` quelle accese per lo stato `accese`
 */
export function sheetParts(character: Character, state: SheetState = 'spente', choices = true): Record<string, string> {
    const { sheet, switched } = sheetIn(character, state);
    return serialize({
        _intera: sheet,
        _spunte: switched,
        scheda: part('scheda', () => visibleSheet(sheet)),
        concessioni: part('concessioni', () => [getCharacterActions(sheet, 'en').map(a => a.name), getCountedAncestrySlugs(sheet), getAllyOffers(sheet), languageSlots(sheet)]),
        numeri: part('numeri', () => [readSheet(sheet), getCharacterSize(sheet), persistentRecoveryByType(sheet), getBulkLimitAddends(sheet)]),
        ...(choices ? { scelte: part('scelte del piano', () => getFeaturePlanChoices(sheet, planLabels)) } : {}),
        pannello: part('pannello', () => shownSituational(sheet)),
        tiri: part('spunte sul tiro', () => [listOptionalRollModifiers(sheet), listOptionalRollModifiers(sheet, { forStrike: true })]),
        concessi: part('Colpi concessi', () => getRuleGrantedStrikes(sheet)),
    });
}

/** Secondo stadio (costoso, circa quattro volte il primo): le righe dei Colpi impugnati, il danno dei privilegi e le spunte di ogni arma */
export function strikeParts(character: Character, state: SheetState = 'spente'): Record<string, string> {
    const { sheet } = sheetIn(character, state);
    const strikes = part('colpi', () => getEquippedStrikeItems(sheet, getWeapons()).map(item => {
        const weapon = item.weaponData;
        const custom = (item as { customization?: Parameters<typeof getWeaponOptionalModifiers>[3] }).customization;
        const runes = (item as { runes?: Parameters<typeof getWeaponOptionalModifiers>[2] }).runes;
        return {
            line: part('riga del Colpo', () => getStrikeLine(sheet, item, ctx)),
            classDamage: part('danno dei privilegi', () => getClassFeatureStrikeDamage(sheet, weapon as Parameters<typeof getClassFeatureStrikeDamage>[1])),
            ticks: part('spunte dell\'arma', () => getWeaponOptionalModifiers(sheet, weapon, runes, custom, String((item as { id?: string }).id))),
        };
    }));
    return serialize({ colpi: strikes });
}

/**
 * Tipi di regola che possono cambiare la carta di un Colpo: solo per questi si paga il secondo stadio. Le altre (concessioni, scelte, opzioni, aure,
 * gradi di successo) si vedono nel primo stadio (scheda, pannello, spunte) o non si vedono affatto
 */
export function mayChangeStrikes(rule: AuditedRule): boolean {
    const key = String(rule.key);
    if (['Strike', 'AdjustStrike', 'DamageDice', 'CriticalSpecialization', 'MultipleAttackPenalty', 'DamageAlteration', 'MartialProficiency'].includes(key)) return true;
    if (key === 'ItemAlteration') return /weapon|melee|ammo/.test(String(rule.itemType ?? '')) || (rule.itemType === undefined && rule.property !== 'description');
    if (key === 'FlatModifier' || key === 'AdjustModifier' || key === 'Note') return /strike|damage|attack|weapon|melee|ranged|unarmed|\{/.test(JSON.stringify(rule.selector ?? rule.selectors ?? ''));
    if (key === 'ActiveEffectLike') return /attacks|reach|flanking/.test(String(rule.path));
    return false;
}

export interface Baseline { sheet: Record<string, string>; strikes?: Record<string, string> }

export interface Ablation {
    /** Le destinazioni visibili che cambiano */
    changed: string[];
    /** Se cambia solo la scheda: i percorsi dei campi visibili cambiati */
    visiblePaths: string[];
    /** Se non cambia niente di visibile: i percorsi che cambiano nella scheda salvata intera (cio' che la regola scrive e nessuno vede) */
    hiddenPaths: string[];
}

/** Che cosa cambia spegnendo la regola. `build` deve dare ogni volta un personaggio nuovo; `baseline` e' dello stesso stato */
export function ablate(rule: AuditedRule, build: () => Character, baseline: Baseline, state: SheetState): Ablation {
    const after = withoutRules([rule], () => sheetParts(build(), state, mayChangeChoices(rule)));
    let changed = changedParts(baseline.sheet, after);
    if (changed.length === 0 && mayChangeStrikes(rule)) {
        baseline.strikes ??= strikeParts(build(), state);
        changed = changedParts(baseline.strikes, withoutRules([rule], () => strikeParts(build(), state)));
    }
    const only = changed.length === 1 && changed[0] === 'scheda';
    return {
        changed,
        visiblePaths: only ? diffPaths(JSON.parse(baseline.sheet.scheda), JSON.parse(after.scheda)) : [],
        hiddenPaths: changed.length === 0 && baseline.sheet._intera !== after._intera ? diffPaths(JSON.parse(baseline.sheet._intera), JSON.parse(after._intera)) : [],
    };
}

const ABLATED = 'AuditAblated';

/** Esegue `run` con le regole date spente (stessi oggetti in memoria), e le ripristina anche se qualcosa lancia */
export function withoutRules<T>(rules: AuditedRule[], run: () => T): T {
    const keys = rules.map(r => r.key);
    for (const rule of rules) rule.key = ABLATED;
    try {
        return run();
    } finally {
        rules.forEach((rule, i) => { rule.key = keys[i]; });
    }
}

/** Le destinazioni che cambiano tra due scatti (solo quelle presenti nel secondo; le parti `_…` non sono destinazioni) */
export function changedParts(before: Record<string, string>, after: Record<string, string>): string[] {
    return Object.keys(after).filter(name => !name.startsWith('_') && before[name] !== after[name]);
}
