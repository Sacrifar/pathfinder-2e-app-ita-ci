/**
 * Fedeltà del loader (controllo K2 / lotto L4 di docs/audit/ANALISI-BUCHI-AUDIT-2.md).
 *
 * Per ogni condizione di `getConditions()` (pf2e-loader.ts) e per ogni effetto di `getEffectLibrary()` (effectLibrary.ts) confronta
 * le regole Foundry con quanto il codice ne conserva e conta quelle IGNORATE, per motivo:
 *   - selector-lost     un selettore che il loader sa leggere non compare tra le regole caricate (regressione del loader)
 *   - predicate-dropped la regola Foundry ha un `predicate` ma la regola caricata non è `conditional` (sempre attiva: B067, B069, B070)
 *   - grant-lost        un GrantItem / `onDeleteActions.granter: detach` non arriva in `grants` / `grantsDetached` (B038)
 *   - value-unparsed    il valore Foundry non è un numero né la formula del badge e il loader mette 0
 *   - missing-value     FlatModifier senza `value`: il loader la scarta
 *   - unmapped-selector selettore che la tabella del loader non conosce (`hp`, `str-damage`, ...) o, per gli effetti, che
 *                       `mapFlatModifierSelector` non sa leggere
 *   - unmapped-key      chiave di regola non gestita dal loader (Immunity, ActiveEffectLike, ItemAlteration, ...)
 * Una voce che coincide con INTENTIONALLY_IGNORED (con motivo verificato) non conta: va nel report come "intenzionale". Il resto
 * (`unexpected`) ha un ratchet sul file `loader.fidelity.baseline.json`: il conteggio non può salire, per voce e in totale.
 * Se scende, il test lo segnala e ricorda di abbassare la baseline (`AUDIT_UPDATE_BASELINE=1 npm run audit:effects -- loader.fidelity`).
 *
 * Output JSON: `$AUDIT_OUT/loader-fidelity.json` (default `audit-out/`). Lancio: `npm run audit:effects` o
 * `npx vitest run src/audit/loader.fidelity.audit.test.ts --config vitest.audit.config.ts`.
 */
import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { getConditions } from '../data/pf2e-loader';
import type { LoadedCondition } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { mapFlatModifierSelector } from '../utils/recalcModifiers';
import { EFFECT_RULE_KEYS, LIBRARY_EXTRA_RULE_KEYS, isAcBonusSuppression, isBulkLimitRule, isConditionGrant, isPlainRollOption } from '../utils/effectInstances';
import { degreeRollSelector } from '../utils/situationalEffects';
import { isWeaponChoiceRule } from '../utils/weaponChoiceEffects';
import { isShieldReaderRule } from '../utils/emblazonShield';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const BASELINE_PATH = path.join(process.cwd(), 'src', 'audit', 'loader.fidelity.baseline.json');
const CONDITIONS_DIR = path.join(process.cwd(), 'src', 'data', 'pf2e', 'conditions');

export type IgnoreReason =
    | 'selector-lost' | 'predicate-dropped' | 'grant-lost' | 'value-unparsed'
    | 'missing-value' | 'unmapped-selector' | 'unmapped-key';

/** Motivi che indicano un difetto del loader su dati che esso dovrebbe saper leggere: devono restare a 0. */
export const LOADER_DEFECT_REASONS: readonly IgnoreReason[] = ['selector-lost', 'predicate-dropped', 'grant-lost', 'value-unparsed'];

export interface IgnoredItem { reason: IgnoreReason; detail: string }
export interface FidelityEntry {
    name: string;
    rules: number;
    unexpected: IgnoredItem[];
    intentional: Array<IgnoredItem & { why: string }>;
    /** Buchi noti (regola davvero non applicata, non voluta): con motivo e seguito; non entrano nella baseline, ma ogni voce deve restare viva. */
    knownGaps: Array<IgnoredItem & { why: string }>;
}

interface RawRule { key?: string; selector?: unknown; predicate?: unknown; value?: unknown; type?: unknown; uuid?: unknown; onDeleteActions?: { granter?: string }; [k: string]: unknown }

/**
 * Selettori Foundry che il loader DEVE tradurre → selettore caricato (la specifica, scritta a mano: se il loader cambia mappa
 * senza che cambi qui, `selector-lost` lo segnala).
 */
const EXPECTED_CONDITION_SELECTORS: Record<string, string> = {
    all: 'all',
    'dex-based': 'dex-based', 'str-based': 'str-based', 'con-based': 'con-based',
    'int-based': 'int-based', 'wis-based': 'wis-based', 'cha-based': 'cha-based',
    attack: 'attack', 'attack-roll': 'attack',
    ac: 'ac',
    perception: 'perception',
    'skill-check': 'skill',
    reflex: 'reflex',
    'all-speeds': 'speed', speed: 'speed',
    'saving-throw': 'saving-throw', 'saving-throws': 'saving-throw', save: 'saving-throw', saves: 'saving-throw',
};

/**
 * Voci volutamente non lette dal loader, ciascuna con il punto del codice che le gestisce altrove (verificato a mano).
 * Chiave: `<condizione o *>|<motivo>|<dettaglio>`.
 */
export const INTENTIONALLY_IGNORED: Record<string, string> = {
    'Drained|unmapped-selector|hp': 'il massimo PF perso con Sfinito è `getDrainedMaxHpReduction` (conditionModifiers.ts), non una penalità ai tiri',
    'Enfeebled|unmapped-selector|str-damage': 'la penalità ai danni di Infiacchito è la stessa `strBased` letta da `getDamagePenalty(usesStrength)` (conditionModifiers.ts)',
    '*|unmapped-key|Note': 'solo promemoria a video (Note), nessun effetto sui numeri',
    // Composizioni del Bardo su sé stesso: la sola regola non letta è la RollOption con la firma di chi lancia (`…:origin:signature:{item|origin.signature}`)
    'Rallying Anthem|unmapped-key|RollOption': 'la RollOption registra la firma del bardo che lancia: nessun numero dipende da lei sulla scheda (bonus e resistenza sono letti)',
    'Song of Strength|unmapped-key|RollOption': 'come Rallying Anthem: solo la firma del bardo, i due bonus sono letti',
    'Triple Time|unmapped-key|RollOption': 'come Rallying Anthem: solo la firma del bardo, il bonus alle Velocità è letto',
    // Effetti di fortuna e sfortuna: la RollOption propria dell'effetto era solo il predicato del suo RollTwice; la correzione errata lo toglie
    'Bit of Luck|unmapped-key|RollOption': 'la RollOption propria dell\'effetto (`bit-of-luck`, solo il predicato del suo RollTwice) non si legge: la correzione errata (errataSystem.ts, `singleRollTwiceOwnOption`) toglie quel predicato, perché l\'effetto acceso già dice «puoi tirare due volte»',
    'Bottled Omen|unmapped-key|RollOption': 'come Bit of Luck: la RollOption propria (`bottled-omen`) è tolta dal predicato del RollTwice (errataSystem.ts, `singleRollTwiceOwnOption`)',
    'Benediction|unmapped-key|Aura': 'la regola Aura (alleati, non include chi lancia) è il lato alleati: lo copre la voce `spell:benediction` di allyBuffCatalog.ts (+1 di stato alla CA); su di sé conta solo il FlatModifier',
    // Mutageni della libreria (L-E2a): ciò che il percorso dei buff non legge arriva dal percorso situazionale/opzionale (situationalEffects.ts), provato in activeEffects.test.ts
    'Energy Mutagen (Lesser)|unmapped-selector|melee-strike-damage': '+1 ai danni in mischia: modificatore opzionale (listOptionalRollModifiers, selettore melee-damage), non un buff sempre attivo',
    // Mutageno Bestiale: artigli e fauci li dà getBestialPhysiqueStrikes (alchemistPhysicalMutagens.ts) con la carta accesa, grado compreso (mutagens.test.ts)
    'Bestial Mutagen (Lesser)|unmapped-key|Strike': 'artigli e fauci: getBestialPhysiqueStrikes, che legge la carta',
    'Bestial Mutagen (Lesser)|unmapped-key|ItemAlteration': 'segna i due Colpi per Fisico Mutante: il dado e letale li scrive getBestialPhysiqueStrikes',
    'Bestial Mutagen (Moderate)|unmapped-key|Strike': 'come Lesser',
    'Bestial Mutagen (Moderate)|unmapped-key|ItemAlteration': 'come Lesser',
    'Bestial Mutagen (Greater)|unmapped-key|Strike': 'come Lesser',
    'Bestial Mutagen (Greater)|unmapped-key|ItemAlteration': 'come Lesser',
    'Bestial Mutagen (Major)|unmapped-key|Strike': 'come Lesser',
    'Bestial Mutagen (Major)|unmapped-key|ItemAlteration': 'come Lesser',
    // Cuore di Drake: l'azione concessa è il pulsante «Ultima Ondata» sulla carta (mutagenActions.ts, mutagens.test.ts)
    'Drakeheart Mutagen (Lesser)|unmapped-key|GrantItem': 'Ultima Ondata: il pulsante sulla carta, non un\'azione aggiunta alla scheda',
    'Drakeheart Mutagen (Moderate)|unmapped-key|GrantItem': 'come Lesser',
    'Drakeheart Mutagen (Greater)|unmapped-key|GrantItem': 'come Lesser',
    'Drakeheart Mutagen (Major)|unmapped-key|GrantItem': 'come Lesser',
    // Ingrandire (lotto H4, L14): la taglia e la portata non sono buff ma fatti della scheda
    'Enlarge|unmapped-key|CreatureSize': 'le due regole di taglia (Grande, Enorme: predicato `enlarge:<taglia>`) le leggono getCharacterSize (recalcMovementSenses.ts) e getCharacterReach (strikeReach.ts), non il percorso dei buff: provato in enlargeEffect.test.ts (taglia, portata del Colpo)',
    'Serene Mutagen (Lesser)|unmapped-key|RollOption': 'interruttore «penalità alla CD degli incantesimi»: la RollOption alimenta il modificatore opzionale spell-dc (situationalEffects.ts)',
    'Serene Mutagen (Moderate)|unmapped-key|RollOption': 'interruttore «penalità alla CD degli incantesimi»: la RollOption alimenta il modificatore opzionale spell-dc (situationalEffects.ts)',
    'Serene Mutagen (Greater)|unmapped-key|RollOption': 'interruttore «penalità alla CD degli incantesimi»: la RollOption alimenta il modificatore opzionale spell-dc (situationalEffects.ts)',
    'Serene Mutagen (Major)|unmapped-key|RollOption': 'interruttore «penalità alla CD degli incantesimi»: la RollOption alimenta il modificatore opzionale spell-dc (situationalEffects.ts)',
    'Serene Mutagen (Greater)|unmapped-selector|strike-damage': 'penalità pari ai dadi dell’arma: la applica il danno del Colpo (classFeatureStrikes.ts; mutagens.test.ts)',
    'Serene Mutagen (Major)|unmapped-selector|strike-damage': 'penalità pari ai dadi dell’arma: la applica il danno del Colpo (classFeatureStrikes.ts; mutagens.test.ts)',
    // Le ultime famiglie di mutageni (mutagensLibrary3.test.ts)
    'Applereed Mutagen (Lesser)|unmapped-key|CreatureSize': 'una taglia in più: la legge getCharacterSize (recalcMovementSenses.ts); la portata non cambia',
    'Applereed Mutagen (Moderate)|unmapped-key|CreatureSize': 'come Lesser',
    'Applereed Mutagen (Greater)|unmapped-key|CreatureSize': 'come Lesser',
    'Bendy-Arm Mutagen (Lesser)|unmapped-key|ActiveEffectLike': 'la portata in più: la legge getCharacterReach (strikeReach.ts)',
    'Bendy-Arm Mutagen (Moderate)|unmapped-key|ActiveEffectLike': 'come Lesser',
    'Bendy-Arm Mutagen (Greater)|unmapped-key|ActiveEffectLike': 'come Lesser',
    'Bendy-Arm Mutagen (Major)|unmapped-key|ActiveEffectLike': 'come Lesser',
    'Bendy-Arm Mutagen (Lesser)|unmapped-selector|strike-damage': 'penalità pari ai dadi dell’arma: la applica il danno del Colpo (classFeatureStrikes.ts)',
    'Bendy-Arm Mutagen (Moderate)|unmapped-selector|strike-damage': 'come Lesser',
    'Bendy-Arm Mutagen (Greater)|unmapped-selector|strike-damage': 'come Lesser',
    'Bendy-Arm Mutagen (Major)|unmapped-selector|strike-damage': 'come Lesser',
    'Hydra Mutagen|unmapped-key|ActiveEffectLike': 'non si è presi ai fianchi: la scheda non calcola il fiancheggiamento, lo dice la riga della carta',
    'Hydra Mutagen|unmapped-selector|int-skill-check': 'le abilità di Intelligenza: expandAbilityBasedSelector (recalcEffects.ts)',
    'Hydra Mutagen|unmapped-selector|wis-skill-check': 'le abilità di Saggezza: expandAbilityBasedSelector (recalcEffects.ts)',
    'Ommatophoric Mutagen|unmapped-key|ActiveEffectLike': 'come Hydra: fiancheggiamento, lo dice la riga della carta',
    'Ichthyosis Mutagen|unmapped-selector|AdjustDegreeOfSuccess:pd-recovery-check': 'riuscita automatica contro il sanguinamento persistente: persistentRecovery.ts',
    'Prey Mutagen (Lesser)|unmapped-key|GrantItem': 'Schivata Tempestiva: l\'interruttore nel pannello situazionale (errata, preyDodge), non un\'azione aggiunta alla scheda',
    'Prey Mutagen (Moderate)|unmapped-key|GrantItem': 'come Lesser',
    'Prey Mutagen|unmapped-key|GrantItem': 'come Lesser',
    'Prey Mutagen (Lesser)|unmapped-key|EphemeralEffect': 'il +2 va ad animali e bestie che attaccano: lo dice la riga della carta',
    'Prey Mutagen (Moderate)|unmapped-key|EphemeralEffect': 'come Lesser',
    'Prey Mutagen|unmapped-key|EphemeralEffect': 'come Lesser',
    'Prey Mutagen (Moderate)|unmapped-key|ItemAlteration': 'cambia solo la descrizione dell\'azione Schivata Tempestiva: il numero è nell\'interruttore',
    // Effetti sull'arma scelta: l'interruttore è la condizione del danno, che weaponChoiceEffects.ts offre come spunta sul Colpo di quell'arma
    'Draw the Lightning|unmapped-key|RollOption': 'l\'interruttore `draw-the-lightning` è la spunta «primo Colpo del round» sul Colpo dell\'arma scelta (weaponChoiceEffects.ts)',
    'Shillelagh|unmapped-key|RollOption': 'l\'interruttore `shillelagh-third-die` è la spunta del terzo dado sul Colpo dell\'arma scelta (weaponChoiceEffects.ts)',
    'Beastmaster\'s Sigil - Ranged Weapon|unmapped-key|RollOption': 'l\'interruttore `adjacent-sigil-summon` è la condizione scritta sul pulsante del sanguinamento (weaponChoiceEffects.ts)',
    'Disarm (Success)|unmapped-key|EphemeralEffect': 'il bonus va a chi ha tentato di Disarmare (`affects: origin`), non a questa scheda',
    'Drop of Convergent Waters|unmapped-key|AdjustModifier': 'toglie la penalità del combattimento acquatico, che sulla scheda è una spunta facoltativa: lo dice la nota del Colpo (errata, weaponChoiceEffects.ts)',
    'Drop of Convergent Waters|unmapped-key|AdjustStrike': 'raddoppia l\'incremento di gittata sott\'acqua dei soli attacchi a distanza: nessun attacco senz\'armi a gittata subisce la regola dell\'acqua sulla scheda',
};

/**
 * Buchi NOTI: la regola non è applicata dall'app e non è voluto (a differenza di INTENTIONALLY_IGNORED). Ogni voce ha il motivo
 * e il riferimento al seguito; chiave `<effetto o *>|<motivo>|<dettaglio>`. Non si alza la baseline per un buco: lo si elenca qui.
 */
export const KNOWN_GAPS: Record<string, string> = {
    'Silvertongue Mutagen (Lesser)|unmapped-key|ActiveEffectLike': 'rinuncia «diventi non addestrato in un\'abilità scelta» (ChoiceSet `config: skills` + ActiveEffectLike su system.skills.<scelta>.rank): l\'infrastruttura degli effetti non legge né ActiveEffectLike né ChoiceSet con config; seguito 2 del report docs/report/l-k16-3b-2.md',
    'Silvertongue Mutagen (Moderate)|unmapped-key|ActiveEffectLike': 'come Lesser: scelta dell\'abilità che torna non addestrata, non applicata (seguito 2 di docs/report/l-k16-3b-2.md)',
    'Silvertongue Mutagen (Greater)|unmapped-key|ActiveEffectLike': 'come Lesser: scelta dell\'abilità che torna non addestrata, non applicata (seguito 2 di docs/report/l-k16-3b-2.md)',
    'Silvertongue Mutagen (Major)|unmapped-key|ActiveEffectLike': 'come Lesser: scelta dell\'abilità che torna non addestrata, non applicata (seguito 2 di docs/report/l-k16-3b-2.md)',
    'Desperate Swing|unmapped-key|AdjustModifier': 'la regola che sopprime la penalità di attacchi multipli (AdjustModifier su `multiple-attack-penalty`) non è letta dall\'infrastruttura degli effetti: il giocatore sceglie il MAP a mano e la nota dell\'effetto lo dice («vale per un solo Colpo e ignora il MAP»); seguito: MAP soppresso da un effetto acceso (docs/report/l-k16-3b-3-correttivi.md)',
    'Orchard\'s Endurance|unmapped-selector|RollTwice:pd-recovery-check': 'il «tira due volte, tieni il migliore» sulla prova di recupero dal danno persistente (RollTwice su `pd-recovery-check`): quella prova piatta non passa dalle spunte dei tiri; la descrizione dell\'effetto lo dice; la resistenza è applicata; seguito: RollTwice sulle prove piatte di recupero dal danno persistente (docs/report/impulsi-l2.md)',
    // Effetti di fortuna e sfortuna (docs/report/sf2-effetti-fortuna.md)
    'Sure Strike|unmapped-key|AdjustModifier': 'ignorare le penalità di circostanza al tiro e la prova piatta di Nascosto/Celato (AdjustModifier) non è letto dagli effetti: lo dice la descrizione dell\'effetto, il giocatore lo applica; il «tira due volte» è la spunta sul Colpo; seguito: penalità di circostanza al tiro soppresse da un effetto acceso (docs/report/sf2-effetti-fortuna.md)',
    'True Target|unmapped-key|AdjustModifier': 'come Sure Strike: ignorare le penalità di circostanza al tiro e la prova piatta contro il bersaglio Nascosto/Celato è nel testo dell\'effetto, non letto dagli effetti; il «tira due volte» è la spunta sul Colpo; seguito: stesso del Sure Strike (docs/report/sf2-effetti-fortuna.md)',
    // Core Cannon (docs/report/sf2-colpi-lacune.md): la forma a cannone dà l'opzione `core-cannon` (letta) e il Colpo del talento
    'Core Cannon|unmapped-key|GrantItem': 'la condizione Immobilizzato che la forma a cannone dà (GrantItem) non è applicata: è nel testo dell\'effetto, il giocatore la mette dalla barra delle condizioni; seguito: condizioni date da un effetto acceso',
    'Core Cannon|unmapped-key|ItemAlteration': 'il bonus di oggetto dal potenziamento scelto (ItemAlteration `runes-potency` sul Colpo `core-cannon`) non è applicato: i Colpi concessi non hanno rune (`runes: undefined`); il giocatore lo aggiunge a mano; seguito: rune sui Colpi concessi (docs/report/sf2-colpi-concessi.md B3)',};

const asList =(v: unknown): string[] => (Array.isArray(v) ? v : [v]).filter((s): s is string => typeof s === 'string' && s.length > 0);
const hasPredicate = (p: unknown): boolean => (Array.isArray(p) ? p.length > 0 : !!p);

function classify(name: string, items: IgnoredItem[]): Pick<FidelityEntry, 'unexpected' | 'intentional' | 'knownGaps'> {
    const unexpected: IgnoredItem[] = [];
    const intentional: FidelityEntry['intentional'] = [];
    const knownGaps: FidelityEntry['knownGaps'] = [];
    for (const item of items) {
        const key = `${name}|${item.reason}|${item.detail}`;
        const why = INTENTIONALLY_IGNORED[key] ?? INTENTIONALLY_IGNORED[`*|${item.reason}|${item.detail}`];
        const gap = KNOWN_GAPS[key] ?? KNOWN_GAPS[`*|${item.reason}|${item.detail}`];
        if (why) intentional.push({ ...item, why });
        else if (gap) knownGaps.push({ ...item, why: gap });
        else unexpected.push(item);
    }
    return { unexpected, intentional, knownGaps };
}

/** Una condizione Foundry (JSON grezzo) contro la versione caricata dal loader. */
export function analyzeConditionFidelity(name: string, rawRules: RawRule[], loaded: Pick<LoadedCondition, 'rules' | 'grants' | 'grantsDetached'>): FidelityEntry {
    const items: IgnoredItem[] = [];
    for (const rule of rawRules) {
        if (rule.key === 'GrantItem') {
            const m = typeof rule.uuid === 'string' ? rule.uuid.match(/conditionitems\.Item\.([\w-]+)$/) : null;
            if (!m) { items.push({ reason: 'grant-lost', detail: String(rule.uuid) }); continue; }
            const slug = m[1].toLowerCase();
            if (!loaded.grants.includes(slug)) items.push({ reason: 'grant-lost', detail: slug });
            else if (rule.onDeleteActions?.granter === 'detach' && !loaded.grantsDetached.includes(slug)) items.push({ reason: 'grant-lost', detail: `${slug} (detach)` });
            continue;
        }
        if (rule.key !== 'FlatModifier') {
            items.push({ reason: 'unmapped-key', detail: String(rule.key) });
            continue;
        }
        const selectors = asList(rule.selector).map(s => s.toLowerCase());
        if (!rule.value) { items.push({ reason: 'missing-value', detail: selectors.join(',') }); continue; }
        const conditional = hasPredicate(rule.predicate);
        for (const s of selectors) {
            const target = EXPECTED_CONDITION_SELECTORS[s];
            if (!target) { items.push({ reason: 'unmapped-selector', detail: s }); continue; }
            const candidates = loaded.rules.filter(r => r.selector === target);
            if (candidates.length === 0) { items.push({ reason: 'selector-lost', detail: s }); continue; }
            if (conditional && !candidates.some(r => r.conditional === true)) items.push({ reason: 'predicate-dropped', detail: s });
            if (typeof rule.value === 'number' && rule.value !== 0 && candidates.every(r => r.value === 0)) items.push({ reason: 'value-unparsed', detail: s });
            if (typeof rule.value === 'string' && !rule.value.includes('@item.badge.value') && candidates.every(r => r.value === 0)) items.push({ reason: 'value-unparsed', detail: `${s}: ${rule.value}` });
        }
    }
    return { name, rules: rawRules.length, ...classify(name, items) };
}

/** Un effetto della libreria: i suoi FlatModifier raggiungono `processEffectBonuses` tramite `mapFlatModifierSelector`. */
export function analyzeEffectFidelity(name: string, rules: RawRule[]): FidelityEntry {
    const items: IgnoredItem[] = [];
    for (const rule of rules) {
        const key = String(rule.key);
        if (key === 'ChoiceSet') continue; // le scelte sono lette da `parseChoices`
        if (isWeaponChoiceRule(rule as never)) continue; // sull'arma scelta (`{item|flags...}-damage`): le legge weaponChoiceEffects.ts per Colpo (weaponChoiceEffects.test.ts)
        // AdjustDegreeOfSuccess: `instantiateEffect` la conserva e il tiro la applica (da sola, `staticDegree`, o come spunta se ha un
        // predicato: situationalEffects.ts) SOLO se il selettore è di un tiro con esito (abilità, Lore, Percezione, TS: `degreeRollSelector`);
        // gli altri (attacco, iniziativa, scelte non fatte…) restano promemoria, cioè ignorati come regola
        if (key === 'AdjustDegreeOfSuccess') {
            const selectors = asList(rule.selector);
            if (selectors.length === 0) items.push({ reason: 'unmapped-selector', detail: `${key}:(nessuno)` });
            for (const s of selectors) if (!degreeRollSelector(s.toLowerCase())) items.push({ reason: 'unmapped-selector', detail: `${key}:${s.toLowerCase()}` });
            continue;
        }
        // RollTwice (fortuna / sfortuna): `instantiateEffect` la conserva e il tiro la offre come spunta «tira due volte» (situationalEffects.ts), ma solo per i
        // selettori dei tiri che la finestra dei dadi sa raddoppiare (`degreeRollSelector`: TS, abilità, Percezione, Colpi; `attack`/`attack-roll` anche gli
        // attacchi con incantesimo e impulso, sf2-fortuna-incantesimi); gli altri (iniziativa, prove piatte di recupero…) restano promemoria, cioè ignorati come regola
        if (key === 'RollTwice') {
            const selectors = asList(rule.selector);
            if (selectors.length === 0) items.push({ reason: 'unmapped-selector', detail: `${key}:(nessuno)` });
            for (const s of selectors) if (!s.startsWith('{') && !degreeRollSelector(s.toLowerCase())) items.push({ reason: 'unmapped-selector', detail: `${key}:${s.toLowerCase()}` });
            continue;
        }
        if (isShieldReaderRule(rule)) continue; // resistenza dello scudo blasonato e numeri degli incantesimi di scudo: emblazonShield.ts ed effectDescribe.ts
        if (isAcBonusSuppression(rule)) continue; // Vapor Form / Body of Air: getAC (sheetStats.ts) toglie il tipo di bonus alla CA
        if (isConditionGrant(rule)) continue; // Leaden Steps: la condizione che l'effetto acceso impone e' una condizione derivata con la fonte (grantedConditions.ts)
        if (isBulkLimitRule(rule)) continue; // Mutageno Cognitivo: l'ingombro in meno lo legge getBulkLimitAddends (equipmentRules.ts)
        if (isPlainRollOption(rule as never)) continue; // Core Cannon: l'opzione `core-cannon` la legge applyRollOptionRules (instantiateEffect la tiene)
        // Chiavi tenute per nome (Invoke Offense: il Colpo e le sue rune; One with the Spirits: runa, interruttore e tipo di danno; maelstromRivethunEffects.test.ts)
        if (LIBRARY_EXTRA_RULE_KEYS[name]?.has(key)) continue;
        if (!EFFECT_RULE_KEYS.has(key)) { items.push({ reason: 'unmapped-key', detail: key }); continue; }
        if (key !== 'FlatModifier') continue;
        for (const s of asList(rule.selector)) {
            if (s.startsWith('{')) continue; // riferimento a una scelta ({item|flags...}), risolto a runtime
            // Velocità (`all-speeds`, `speed`, `<tipo>-speed`): non sono buff, le legge `modifierTargets` in recalcMovementSenses.ts dalle stesse regole
            if (s === 'all-speeds' || s === 'speed' || /^[a-z]+-speed$/.test(s)) continue;
            const mapped = mapFlatModifierSelector(s.toLowerCase());
            if (!mapped) items.push({ reason: 'unmapped-selector', detail: s.toLowerCase() });
        }
    }
    return { name, rules: rules.length, ...classify(name, items) };
}

function readRawConditions(): Map<string, RawRule[]> {
    const out = new Map<string, RawRule[]>();
    for (const f of fs.readdirSync(CONDITIONS_DIR)) {
        if (!f.endsWith('.json') || f.startsWith('_')) continue;
        const j = JSON.parse(fs.readFileSync(path.join(CONDITIONS_DIR, f), 'utf8')) as { name: string; type: string; system?: { rules?: RawRule[] } };
        if (j.type === 'condition') out.set(j.name, j.system?.rules ?? []);
    }
    return out;
}

interface Baseline { conditions: Record<string, number>; effects: Record<string, number> }
const readBaseline = (): Baseline => JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) as Baseline;
const tally = (entries: FidelityEntry[]): Record<string, number> =>
    Object.fromEntries(entries.filter(e => e.unexpected.length > 0).map(e => [e.name, e.unexpected.length]).sort());
const total = (m: Record<string, number>): number => Object.values(m).reduce((a, b) => a + b, 0);

function byReason(entries: FidelityEntry[], pick: 'unexpected' | 'intentional' | 'knownGaps'): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const e of entries) for (const i of e[pick]) counts[i.reason] = (counts[i.reason] ?? 0) + 1;
    return counts;
}

describe('fedeltà del loader: regole Foundry ignorate', () => {
    const raws = readRawConditions();
    const loaded = getConditions();
    const conditionEntries: FidelityEntry[] = loaded.map(c => analyzeConditionFidelity(c.name, raws.get(c.name) ?? [], c));
    const effectEntries: FidelityEntry[] = getEffectLibrary().map(e => analyzeEffectFidelity(e.name, e.rules as RawRule[]));

    it('scrive il report JSON con il conteggio per condizione e per effetto', () => {
        const report = {
            conditions: {
                total: conditionEntries.length,
                unexpected: total(tally(conditionEntries)),
                byReason: byReason(conditionEntries, 'unexpected'),
                intentionalByReason: byReason(conditionEntries, 'intentional'),
                entries: conditionEntries.filter(e => e.unexpected.length || e.intentional.length),
            },
            effects: {
                total: effectEntries.length,
                unexpected: total(tally(effectEntries)),
                byReason: byReason(effectEntries, 'unexpected'),
                intentionalByReason: byReason(effectEntries, 'intentional'),
                knownGapsByReason: byReason(effectEntries, 'knownGaps'),
                entries: effectEntries.filter(e => e.unexpected.length || e.intentional.length || e.knownGaps.length),
            },
        };
        fs.mkdirSync(OUT, { recursive: true });
        fs.writeFileSync(path.join(OUT, 'loader-fidelity.json'), JSON.stringify(report, null, 2));
        expect(conditionEntries.length).toBeGreaterThan(30);
        expect(effectEntries.length).toBeGreaterThan(50);
    });

    it('ogni condizione caricata ha il suo JSON grezzo', () => {
        const missing = loaded.filter(c => !raws.has(c.name)).map(c => c.name);
        expect(missing).toEqual([]);
    });

    it('difetti del loader (selettore perso, predicato scartato, concessione persa, valore non letto): nessuno', () => {
        const defects = conditionEntries.flatMap(e => e.unexpected.filter(i => LOADER_DEFECT_REASONS.includes(i.reason)).map(i => `${e.name}: ${i.reason} ${i.detail}`));
        expect(defects).toEqual([]);
    });

    it('lista "volutamente ignorati": ogni voce è usata davvero (nessuna voce morta) ', () => {
        const used = new Set<string>();
        for (const e of [...conditionEntries, ...effectEntries]) for (const i of e.intentional) used.add(`${e.name}|${i.reason}|${i.detail}`);
        const dead = Object.keys(INTENTIONALLY_IGNORED).filter(k => ![...used].some(u => u === k || (k.startsWith('*|') && u.endsWith(k.slice(1)))));
        expect(dead).toEqual([]);
    });

    it('lista "buchi noti": ogni voce è viva (se il buco si chiude va tolta) e ha un motivo con seguito', () => {
        const used = new Set<string>();
        for (const e of [...conditionEntries, ...effectEntries]) for (const i of e.knownGaps) used.add(`${e.name}|${i.reason}|${i.detail}`);
        const dead = Object.keys(KNOWN_GAPS).filter(k => !used.has(k));
        expect(dead).toEqual([]);
        for (const [k, why] of Object.entries(KNOWN_GAPS)) expect(why, k).toMatch(/seguito/);
        // un buco noto non può stare anche tra i volutamente ignorati
        expect(Object.keys(KNOWN_GAPS).filter(k => k in INTENTIONALLY_IGNORED)).toEqual([]);
    });

    it('AdjustDegreeOfSuccess degli effetti di 3b-2 (Silvertongue, Spilla Orchestrale, Discord Fulu, Reckless Abandon, Tempt Fate) è applicata: nessuna regola ignorata di quel tipo', () => {
        const names = /^(Silvertongue Mutagen|Orchestral Brooch|Discord Fulu|Reckless Abandon \(Goblin\)|Tempt Fate|Skinstitch Salve)/;
        const scoped = effectEntries.filter(e => names.test(e.name));
        expect(scoped.length).toBeGreaterThanOrEqual(9);
        const dropped = scoped.flatMap(e => [...e.unexpected, ...e.knownGaps].filter(i => i.detail.startsWith('AdjustDegreeOfSuccess')).map(i => `${e.name}: ${i.detail}`));
        expect(dropped).toEqual([]);
    });

    it('ratchet: il conteggio delle regole ignorate non può salire (per condizione, per effetto e in totale)', () => {
        const current: Baseline = { conditions: tally(conditionEntries), effects: tally(effectEntries) };
        if (process.env.AUDIT_UPDATE_BASELINE === '1') {
            fs.writeFileSync(BASELINE_PATH, JSON.stringify(current, null, 2) + '\n');
            return;
        }
        const base = readBaseline();
        const worse: string[] = [];
        const better: string[] = [];
        for (const kind of ['conditions', 'effects'] as const) {
            for (const name of new Set([...Object.keys(current[kind]), ...Object.keys(base[kind])])) {
                const now = current[kind][name] ?? 0;
                const was = base[kind][name] ?? 0;
                if (now > was) worse.push(`${kind}/${name}: ${was} → ${now}`);
                if (now < was) better.push(`${kind}/${name}: ${was} → ${now}`);
            }
            if (total(current[kind]) > total(base[kind])) worse.push(`${kind}: totale ${total(base[kind])} → ${total(current[kind])}`);
        }
        if (better.length) console.log(`[loader.fidelity] migliorato, abbassa la baseline (AUDIT_UPDATE_BASELINE=1):\n  ${better.join('\n  ')}`);
        expect(worse).toEqual([]);
    });
});

describe('fedeltà del loader: l\'analizzatore vede un loader che scarta informazione (casi unitari)', () => {
    const raws = readRawConditions();
    const real = (name: string) => getConditions().find(c => c.name === name)!;
    const count = (name: string, loadedCondition: Pick<LoadedCondition, 'rules' | 'grants' | 'grantsDetached'>) =>
        analyzeConditionFidelity(name, raws.get(name)!, loadedCondition).unexpected.length;

    it('Assordato: il loader reale conserva il predicato, uno che lo scarta fa salire il conteggio (vecchio B067)', () => {
        const deafened = real('Deafened');
        const defects = (l: Pick<LoadedCondition, 'rules' | 'grants' | 'grantsDetached'>) =>
            analyzeConditionFidelity('Deafened', raws.get('Deafened')!, l).unexpected.filter(i => i.reason === 'predicate-dropped').length;
        expect(defects(deafened)).toBe(0);
        const noPredicate = { ...deafened, rules: deafened.rules.map(({ conditional: _c, ...r }) => r) };
        expect(defects(noPredicate)).toBe(2); // perception + skill-check
        expect(count('Deafened', noPredicate)).toBe(count('Deafened', deafened) + 2);
    });

    it('un loader che butta via i selettori fa salire il conteggio (Spaventato, Sfinito)', () => {
        for (const name of ['Frightened', 'Clumsy', 'Fatigued']) {
            const lost = { ...real(name), rules: [] };
            expect(count(name, lost), name).toBeGreaterThan(count(name, real(name)));
        }
    });

    it('un loader che perde le concessioni (Privo di sensi → Prono detach) fa salire il conteggio', () => {
        const unconscious = real('Unconscious');
        expect(count('Unconscious', unconscious)).toBe(0);
        expect(count('Unconscious', { ...unconscious, grantsDetached: [] })).toBe(1);
        expect(count('Unconscious', { ...unconscious, grants: [], grantsDetached: [] })).toBeGreaterThanOrEqual(3);
    });

    it('un valore che il loader legge come 0 viene segnalato', () => {
        const offGuard = real('Off-Guard'); // Foundry: ac, circostanza, −2 numerico
        expect(analyzeConditionFidelity('Off-Guard', raws.get('Off-Guard')!, offGuard).unexpected).toEqual([]);
        const zero = { ...offGuard, rules: offGuard.rules.map(r => ({ ...r, value: 0 })) };
        expect(analyzeConditionFidelity('Off-Guard', raws.get('Off-Guard')!, zero).unexpected.map(i => i.reason)).toEqual(['value-unparsed']);
    });

    it('effetti: un selettore che mapFlatModifierSelector non conosce viene contato; uno noto o dinamico no', () => {
        const rules: RawRule[] = [
            { key: 'FlatModifier', selector: 'ac', value: 1, type: 'status' },
            { key: 'FlatModifier', selector: '{item|flags.pf2e.rulesSelections.foo}', value: 1 },
            { key: 'FlatModifier', selector: ['will', 'selettore-inventato'], value: 1 },
            { key: 'GrantItem', uuid: 'x' },
        ];
        const e = analyzeEffectFidelity('prova', rules);
        expect(e.unexpected).toEqual([
            { reason: 'unmapped-selector', detail: 'selettore-inventato' },
            { reason: 'unmapped-key', detail: 'GrantItem' },
        ]);
    });

    it('effetti: AdjustDegreeOfSuccess su un tiro con esito è applicata (abilità, TS, Percezione, anche con predicato); su un attacco o senza selettore è contata', () => {
        const adjust = { failure: 'one-degree-worse' };
        const ok: RawRule[] = [
            { key: 'AdjustDegreeOfSuccess', selector: 'diplomacy', adjustment: adjust },
            { key: 'AdjustDegreeOfSuccess', selector: 'saving-throw', adjustment: adjust },
            { key: 'AdjustDegreeOfSuccess', selector: 'perception', adjustment: adjust },
            { key: 'AdjustDegreeOfSuccess', selector: 'skill-check', predicate: ['action:recall-knowledge'], adjustment: adjust },
            { key: 'AdjustDegreeOfSuccess', selector: 'medicine', predicate: ['action:treat-wounds'], adjustment: adjust },
        ];
        expect(analyzeEffectFidelity('prova', ok).unexpected).toEqual([]);
        // L-K16-3b-3: anche gli attacchi con arma hanno l'esito con la CA (degreeRollSelector li mappa): sono applicati
        expect(analyzeEffectFidelity('prova', [
            { key: 'AdjustDegreeOfSuccess', selector: 'attack-roll', adjustment: adjust },
            { key: 'AdjustDegreeOfSuccess', selector: 'strike-attack-roll', adjustment: adjust },
        ]).unexpected).toEqual([]);
        const bad = analyzeEffectFidelity('prova', [
            { key: 'AdjustDegreeOfSuccess', selector: 'spell-attack', adjustment: adjust },
            { key: 'AdjustDegreeOfSuccess', adjustment: adjust },
        ]);
        expect(bad.unexpected).toEqual([
            { reason: 'unmapped-selector', detail: 'AdjustDegreeOfSuccess:spell-attack' },
            { reason: 'unmapped-selector', detail: 'AdjustDegreeOfSuccess:(nessuno)' },
        ]);
    });

    it('Silvertongue: l\'ActiveEffectLike della rinuncia è un buco noto (non una voce della baseline)', () => {
        const entry = getEffectLibrary().map(e => analyzeEffectFidelity(e.name, e.rules as RawRule[])).find(e => e.name === 'Silvertongue Mutagen (Lesser)')!;
        expect(entry.unexpected).toEqual([]);
        expect(entry.knownGaps.map(i => i.detail)).toEqual(['ActiveEffectLike']);
    });

    it('la voce intenzionale non conta: Sfinito `hp`, Infiacchito `str-damage`', () => {
        const drained = analyzeConditionFidelity('Drained', raws.get('Drained')!, real('Drained'));
        expect(drained.intentional.map(i => i.detail)).toContain('hp');
        expect(drained.unexpected.map(i => i.detail)).not.toContain('hp');
        const enfeebled = analyzeConditionFidelity('Enfeebled', raws.get('Enfeebled')!, real('Enfeebled'));
        expect(enfeebled.intentional.map(i => i.detail)).toContain('str-damage');
        expect(enfeebled.unexpected).toEqual([]);
    });
});
