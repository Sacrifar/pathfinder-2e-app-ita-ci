/**
 * Il giro su un elenco di occorrenze. Esito di ciascuna:
 *  - 'effetto'        : spegnendo la regola cambia una destinazione che il giocatore vede (le parti cambiate sono in `where`), con le spunte del
 *                       pannello come stanno oppure (seconda passata, `state: 'accese'`) con tutte accese;
 *  - 'atteso'         : il valore che la regola chiede e' sulla scheda (k16OccorrenzeAtteso: la applica anche codice che non legge la regola);
 *  - 'atteso-assente' : il valore che la regola chiede NON c'e' sulla scheda, e spegnerla non cambia niente;
 *  - 'niente'         : nessuna destinazione cambia e non c'e' un valore atteso che il controllo sappia leggere;
 *  - 'senza-possessore': nessuna strada dell'app da' al personaggio la fonte.
 */
import type { Character } from '../types/character';
import { getReachedClassFeatures } from '../utils/activeRules';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { expectation } from './k16OccorrenzeAtteso';
import { ablate, sheetParts, type Baseline, type SheetState } from './k16OccorrenzeLib';
import type { Occurrence } from './k16OccorrenzeSources';

export type Outcome = 'effetto' | 'atteso' | 'atteso-assente' | 'niente' | 'senza-possessore';

export interface OccurrenceResult {
    outcome: Outcome;
    where?: string[];
    level?: number;
    state?: SheetState;
    detail?: string;
    visiblePaths?: string[];
    hiddenPaths?: string[];
}

/** Il livello del privilegio e il 20: certi effetti si vedono solo a uno dei due (formule per livello, predicati, gradi superati dopo) */
const levelsOf = (o: Occurrence) => [...new Set([o.sourceLevel, 20])];

export function createRunner() {
    const baselines = new Map<string, Baseline>();
    const sheets = new Map<string, Character>();
    /** `first`: lo stato da provare per primo (la base ricorda quali effetti si vedono solo a spunte accese: risparmia una passata) */
    return (o: Occurrence, first: SheetState = 'spente'): OccurrenceResult => {
        const owner = o.owner;
        if (!owner) return { outcome: 'senza-possessore' };
        const sheetKey = `${owner.path}|${o.sourceLevel}`;
        let sheet = sheets.get(sheetKey);
        if (!sheet) { sheet = recalculateCharacter(owner.build(o.sourceLevel)); sheets.set(sheetKey, sheet); }
        const expected = expectation(o.rule, sheet);
        // Il valore atteso c'e': la regola ha il suo effetto, comunque lo applichi l'app
        if (expected?.present) return { outcome: 'atteso', detail: expected.detail };
        const hidden = new Set<string>();
        const states: SheetState[] = first === 'accese' ? ['accese', 'spente'] : ['spente', 'accese'];
        for (const state of states) {
            for (const level of levelsOf(o)) {
                const key = `${owner.path}|${level}|${state}`;
                let baseline = baselines.get(key);
                if (!baseline) { baseline = { sheet: sheetParts(owner.build(level), state) }; baselines.set(key, baseline); }
                // Nessuna spunta da accendere: lo stato 'accese' e' lo stesso di 'spente'
                if (state === 'accese' && baseline.sheet._spunte === '[]') continue;
                const { changed, visiblePaths, hiddenPaths } = ablate(o.rule, () => owner.build(level), baseline, state);
                if (changed.length > 0) return { outcome: 'effetto', where: changed, level, state, visiblePaths };
                for (const found of hiddenPaths) hidden.add(found);
            }
        }
        const silent = { hiddenPaths: [...hidden].sort() };
        return expected ? { outcome: 'atteso-assente', detail: expected.detail, ...silent } : { outcome: 'niente', ...silent };
    };
}

/**
 * La controprova di un valore atteso: il valore c'e' anche sul PG SENZA la scelta (o senza il talento)? Allora non dimostra niente: o l'app lo da'
 * qualunque sia la scelta, o il PG di prova lo ha gia' per altro. `undefined` = nessuna controprova (PG-tipo o stirpe, oppure il PG «senza»
 * possiede ancora la fonte)
 */
export function createCounterProof() {
    const sheets = new Map<string, Character>();
    return (o: Occurrence): boolean | undefined => {
        const owner = o.owner;
        if (!owner?.without) return undefined;
        // Allo stesso livello del PG con la scelta (certe scelte hanno un livello minimo)
        const level = owner.build(o.sourceLevel).level;
        const key = `${owner.without.key}|${level}`;
        let bare = sheets.get(key);
        if (!bare) { bare = recalculateCharacter(owner.without.build(level)); sheets.set(key, bare); }
        if (o.featureId && getReachedClassFeatures(bare).some(f => f.id === o.featureId)) return undefined;
        return expectation(o.rule, bare)?.present === true;
    };
}

/** Identificatore stabile di una occorrenza: categoria, fonte, posizione della regola e suo tipo */
export const occurrenceId = (o: Occurrence) => `${o.category}:${o.source}#${o.index}:${String(o.rule.key)}`;

const short = (value: unknown) => String(value).replace(/\{[^}]*\}/g, '{}');

/**
 * La FORMA di una regola: l'unita' di eccezione e di cricchetto (stesso tipo e stesso bersaglio). I nomi di abilita', categorie e flag
 * si raggruppano
 */
export function ruleForm(rule: Record<string, unknown>): string {
    const key = String(rule.key);
    if (key === 'ActiveEffectLike') {
        return `${key}|${short(rule.path)
            .replace(/(system\.skills\.)[^.]+(\.rank)/, '$1*$2')
            .replace(/(system\.proficiencies\.(?:attacks|defenses|aliases|classDCs)\.)[^.]+/, '$1*')
            .replace(/^(flags\.(?:system|pf2e)\.[^.]+)\..*/, '$1.*')}`;
    }
    if (key === 'ItemAlteration') return `${key}|${short(rule.itemType)} ${short(rule.property)}`;
    if (key === 'GrantItem') return `${key}|${/^Compendium\.pf2e\.([^.]+)\.Item\./.exec(String(rule.uuid))?.[1] ?? 'uuid da una scelta'}`;
    if (key === 'RollOption') return `${key}|${rule.toggleable ? 'interruttore' : 'fissa'}`;
    if (['FlatModifier', 'DamageDice', 'AdjustModifier', 'AdjustDegreeOfSuccess', 'Note', 'DamageAlteration'].includes(key)) {
        return `${key}|${short([rule.selector ?? rule.selectors ?? '?'].flat()[0])}`;
    }
    return `${key}|`;
}
