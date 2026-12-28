/**
 * Buff degli alleati (fase 7, lotto L1): modello puro e offerte derivate dal possesso.
 *
 * In rete viaggia solo una chiave di catalogo (`allyBuffCatalog.ts`) con grado/scelte: mai regole. Chi riceve risolve
 * nome, portata ed effetto dal proprio catalogo. Qui non c'e' UI, ne' Firestore, ne' stato di modulo.
 * Architettura: docs/buff-alleati/architettura.md (§4.1, §5 L1, §6).
 */

import type { Character, ManualAllyOffer } from '../types';
import type { EffectChoice, EffectDef, EffectRule } from '../data/effectLibrary';
import { getAllyOfferChoices } from './allyOfferChoices';
import { getEffectById, getEffectLibrary } from '../data/effectLibrary';
import { ALLY_BUFF_CATALOG, allyRulesEffectId, buildAllyRulesEffectDef, getAllyBuffEntry } from '../data/allyBuffCatalog';
import { ALLY_EXTRA_RULE_KEYS, EFFECT_RULE_KEYS, createActiveEffect, normalizeEffectChoices } from './effectInstances';
import { getClassChoiceFacts } from './classFeatureChoices';
import { getEffectiveEdgeType } from './rangerFeatEffects';
import { ruleEquipment } from './grantedItemsActive';
import { getAbilityModifier } from './pf2e-math';
import { getEffectiveToggles } from './situationalToggles';
import { hasBlessing } from './championBlessingSystem';
import { hasLingeringComposition } from './lingeringComposition';
import { ownsAuraFeat } from './championAuraAllies';
import { endPreviousCompositionCards, keepsPreviousCompositions } from './compositionLimit';
import { getAlteredWornArmor } from './armorAlterations';
import { getArmorProficiencyRank } from './armorItemProficiency';
import { cannotRaiseHeldShield, isHeldShieldBroken } from './shieldStats';
import { getShields } from '../data/pf2e-loader';
import { getRaisedShieldAcBonus } from './sheetStats';
import { hasParagonBenefit } from './thaumaturgeImplement';
import { classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { getPreparedTacticByName } from './commanderTactics';
import { getAutoHeightenRank } from './spellRanks';

/**
 * aura = sempre attiva per regola (derivata dal possesso); composition = composizione del Bardo; spell = incantesimo con durata;
 * ability = capacita' di un talento che richiede condizioni non rilevabili (es. stendardo issato), offerta solo con gesto esplicito
 */
export type AllyBuffCategory = 'aura' | 'composition' | 'spell' | 'ability';

/** Offerta come viaggia nel documento del membro: solo chiave di catalogo, grado e scelte */
export interface PublishedOffer {
    key: string;
    kind: AllyBuffCategory;
    /** Grado dell'incantesimo per gli effetti scalabili */
    rank?: number;
    /** Scelte dei ChoiceSet (es. tipo di energia) */
    choices?: Record<string, string>;
    /** Round rimasti, se l'offerta ha durata */
    rounds?: number;
}

/** Offerta ricevuta da un altro membro della sessione */
export interface ReceivedOffer extends PublishedOffer {
    fromUid: string;
    fromName: string;
}

/** Da dove viene l'effetto: una voce della libreria effetti oppure regole scritte a mano in forma Foundry */
export type AllyBuffSource =
    | { type: 'library'; effectId: string }
    | { type: 'rules'; rules: EffectRule[]; level?: number };

/** Il talento che fa dell'aura una concessione sempre attiva: slug E `_id` Foundry (AGENTS.md, «Feat / item identifiers») */
export interface AllyAuraGrant {
    featSlug: string;
    featRawId: string;
}

/**
 * Aura che non viene da un talento ma da una giunzione d'aura del Cineticista (Cancello dell'Aria/Acqua/Legno): il possesso e' la
 * roll option `junction:<elemento>:aura` che la scheda gia' ricava dalle scelte del Portale (`getClassChoiceFacts`).
 * `rankFrom`: come il livello del concedente diventa il `rank` pubblicato (il livello vero supera il tetto dei gradi, 10):
 * `half-level` = meta' del livello (Acqua: la resistenza e' `@item.level`), `tier` = 1/2/3 ai livelli 1/10/15 (Legno: i PF temporanei).
 */
export interface AllyJunctionAuraGrant {
    element: 'air' | 'earth' | 'fire' | 'metal' | 'water' | 'wood';
    rankFrom?: 'half-level' | 'tier';
}

/**
 * Aura che viene da un oggetto: `itemId` e' l'`_id` Foundry dell'oggetto (e' l'id che la scheda tiene nell'inventario). Vale se l'oggetto e' in uso:
 * indossato/investito/impugnato, oppure e' lo scudo equipaggiato; con `raisedShield` lo scudo deve anche essere alzato (testo: «while you have the shield raised»).
 */
export interface AllyItemGrant {
    itemId: string;
    raisedShield?: boolean;
    /** Arma o oggetto tenuto in mano: conta solo se impugnato (`wielded`), non se e' solo indossato o investito */
    wieldedOnly?: boolean;
}

/** Aura che viene dal retaggio del concedente (lotto C1d): slug (nome generato del loader) E `_id` Foundry; `character.heritageId` puo' tenere l'uno o l'altro */
export interface AllyHeritageGrant {
    heritageSlug: string;
    heritageRawId: string;
}

/**
 * Aura che viene da un privilegio di classe che non e' un talento (lotto C1d). Oggi solo la Benedizione del Campione «Rapidita' Benedetta»:
 * il possesso e' `hasBlessing` (slot di benedizione al livello attuale, Seconda Benedizione compresa), non una voce di `feats`.
 */
export interface AllyFeatureGrant {
    blessing: 'blessed-swiftness';
}

/** Cosa deve possedere il concedente per poter offrire una voce `rules` (le voci di libreria usano la fonte dell'effetto): incantesimo per nome inglese, oppure talento (slug e `_id`) */
/** `tactic`: nome inglese di una tattica del Comandante, da avere preparata */
export type AllyOfferSource = { spell: string } | AllyAuraGrant | { tactic: string };

export interface AllyBuffEntry {
    /** Chiave stabile (non cambia mai: viaggia in rete), prefisso = categoria */
    key: string;
    name: string;
    nameIt: string;
    /** Testo breve (EN) dell'effetto, per le voci `rules` che non hanno una descrizione di libreria: diventa la descrizione dell'effetto accettato */
    description?: string;
    category: AllyBuffCategory;
    source: AllyBuffSource;
    /**
     * Il testo comprende chi la usa («You and your allies…») e non è una composizione (lo sono già tutte): offrendola la scheda
     * accende anche la propria carta (`ownCardEffect`). Mai sulle aure (derivate dal possesso) né sulle posture del Cineticista,
     * che chi le ha accende dalla propria barra.
     */
    includesSelf?: boolean;
    /**
     * Il testo vale per TUTTI gli alleati nell'area («your allies in the area», «allies in your kinetic aura»), non per bersagli scelti:
     * la prendono anche i servitori di chi la usa (minionModifiers.ts). Le voci che comprendono chi lancia (`includesSelf`,
     * composizioni, aure) non ne hanno bisogno.
     */
    areaAllies?: boolean;
    /** Portata come solo testo (l'app non ha posizioni: la spunta di chi riceve e' la conferma «sono nel raggio») */
    range: string;
    /** Distanze in metri (1,5 m = 5 ft) */
    rangeIt: string;
    /** Durata in round, se l'effetto ne ha una */
    rounds?: number;
    /**
     * Trucchetto di composizione di durata 1 round: con il talento Lingering Composition il concedente puo' offrirlo per 3 o 4 round
     * (successo / successo critico della prova di Esibizione, B466). Il tetto di rete e' `LINGERING_MAX_ROUNDS`; senza il talento resta `rounds`.
     */
    lingers?: boolean;
    /** Grado minimo/massimo accettato per gli effetti scalabili */
    minRank?: number;
    maxRank?: number;
    /**
     * Il «grado» pubblicato e' il LIVELLO del concedente (effetti degli impulsi il cui numero e' il livello di chi li crea), non un grado d'incantesimo:
     * il tetto e' il suo livello (`maxRank` fino a 20), il selettore del grado non c'e' e chi riceve accetta senza scegliere. L'effetto accettato
     * (`fromAlly`) tiene quel livello e NON segue il livello di chi riceve; se il concedente sale di livello va rinnovato con una nuova offerta.
     */
    rankIsLevel?: boolean;
    /** Livello minimo del concedente per poter offrire la voce (es. Ascesa Ciclonica dal 14°: prima agisce solo su di se'). Solo lato concedente */
    minLevel?: number;
    /** Testo pre-remaster: chiave separata dalla versione Remaster */
    legacy?: boolean;
    /** Tratti dell'effetto che decidono chi puo' riceverlo (dalla fonte): `mental` non tocca le creature mindless, `linguistic` solo chi capisce la lingua (minionModifiers.ts) */
    traits?: readonly ('mental' | 'linguistic')[];
    /** Scelte dell'effetto fissate dalla voce: prevalgono su quelle dell'offerta (es. Benedizione della Sfida solo a 3 azioni, la versione a piu' bersagli) */
    fixedChoices?: Readonly<Record<string, string>>;
    /** Solo per le aure: il possesso del talento genera l'offerta */
    grantedBy?: AllyAuraGrant;
    /** L'effetto da' PF temporanei a ogni turno di chi e' nell'aura, ma la scheda li imposta una volta sola all'attivazione: la carta dell'effetto ricevuto dice come rinnovarli */
    renewTempHpEachTurn?: boolean;
    /** Solo per le aure di classe: il possesso di una giunzione d'aura genera l'offerta (alternativa a `grantedBy`) */
    grantedByJunction?: AllyJunctionAuraGrant;
    /** Solo per le aure di oggetto (lotto C1b): l'oggetto in uso (indossato, investito, impugnato o scudo equipaggiato) genera l'offerta (alternativa a `grantedBy`) */
    grantedByItem?: AllyItemGrant;
    /** Solo per le aure di retaggio (lotto C1d): il retaggio del concedente genera l'offerta (alternativa a `grantedBy`) */
    grantedByHeritage?: AllyHeritageGrant;
    /** Solo per le aure di un privilegio di classe che non e' un talento (lotto C1d): la benedizione del Campione genera l'offerta (alternativa a `grantedBy`) */
    grantedByFeature?: AllyFeatureGrant;
    /**
     * Solo per le aure di talento il cui numero dipende dal concedente (lotto C1b): da dove viene il `rank` pubblicato (le regole lo leggono come `@item.level`).
     * `wisdom-mod` = modificatore di Saggezza (Egida Primordiale: resistenza pari al modificatore); `armor-mastery` = 2 se maestro nell'armatura media/pesante indossata, 1 altrimenti,
     * e nessuna offerta senza armatura media o pesante (Armatura d'Area).
     */
    rankFrom?: 'wisdom-mod' | 'armor-mastery' | 'level' | 'shield-bonus';
    /** Il concedente deve avere in mano uno scudo non rotto (`raised`: anche alzato); vale per le aure e per le offerte manuali, che senza spariscono dalla pubblicazione */
    requiresShield?: 'held' | 'raised';
    /** Con `requiresShield`: effetto di durata che vale «se lo scudo e' alzato»: senza scudo l'offerta si ferma ma resta, e torna col scudo (il conto dei round va avanti) */
    pausesWithoutShield?: boolean;
    /** Con `requiresShield`: lo scudo e' una condizione del momento in cui si usa la capacita', non della durata («when you use … while wielding a shield»): l'offerta fatta resta */
    shieldOnlyToOffer?: boolean;
    /** Solo per le aure: il beneficio supremo (paragon) di questo strumento del Taumaturgo genera l'offerta (alternativa a `grantedBy`) */
    grantedByParagon?: string;
    /**
     * Solo per le voci `rules` (B729, B730): le domande dell'effetto (stessa forma dei ChoiceSet delle voci di libreria): i predicati delle regole leggono la scelta come
     * `<rollOption>:<valore>`. La scelta la fa il CONCEDENTE (`offerChoicesFrom`) e viaggia nell'offerta: chi riceve non la decide.
     */
    choices?: readonly EffectChoice[];
    /** Da dove il concedente prende la scelta pubblicata: `oath-trait` = il tratto del Giuramento del Difensore del giorno, `sanctification` = holy/unholy del Campione. Senza scelta nessuna offerta */
    offerChoicesFrom?: 'oath-trait' | 'sanctification';
    /** Solo per le voci `rules` non-aura: il possesso che rende la voce offribile da «Offri agli alleati» */
    ownedBy?: AllyOfferSource | readonly AllyAuraGrant[];
    /**
     * Solo per le voci `rules`: la scheda applica anche `MultipleAttackPenalty` e `DamageDice` di questa voce (`ALLY_EXTRA_RULE_KEYS`; Condividi
     * Cacciatore: PAM di Fitta e dadi di Precisione). Mai per le voci di libreria: le loro regole di quel tipo restano ignorate.
     */
    extraRuleKeys?: boolean;
    /** Condividi Cacciatore: la voce si puo' offrire solo se il vantaggio del cacciatore del concedente (anche quello di Molteplici Vantaggi) e' questo */
    requiresHuntersEdge?: 'flurry' | 'outwit' | 'precision' | 'vindication';
    /** Solo per le aure: privilegio di classe (nome inglese della classe, da livello 1): il concedente di quella classe genera l'offerta (alternativa a `grantedBy`; lotto C1c: stendardo del Comandante) */
    grantedByClass?: string;
    /** Solo per le aure: la voce si offre solo con questa spunta situazionale accesa sulla scheda del concedente (stendardo del Comandante: `commanders-banner`, «sospendi/riprendi») */
    requiresToggle?: string;
    /**
     * Solo per le voci `rules`: chiavi i18n di righe di promemoria mostrate sulla carta dell'effetto ricevuto (`EffectDef.noteKeys`). Una voce con `rules` vuote e
     * `noteKeys` e' un effetto solo-promemoria: nessuna regola inerte (Stendardo del Riposo: la scheda non mostra la CD di Percezione).
     */
    noteKeys?: readonly string[];
    /** Solo per le aure: con questo talento attivo al livello attuale la voce cede il posto a quella del talento (Glorious Banner sostituisce lo stendardo base) */
    replacedByFeat?: AllyAuraGrant;
}

/** Durata massima di una composizione con Lingering Composition: «The composition lasts 4 rounds» (successo critico; successo = 3) */
export const LINGERING_MAX_ROUNDS = 4;

/** Tetto di rete dei round di una voce (ricevente): le composizioni «lingers» arrivano a `LINGERING_MAX_ROUNDS` */
export function maxOfferRounds(entry: Pick<AllyBuffEntry, 'rounds' | 'lingers'>): number | undefined {
    if (entry.rounds === undefined) return undefined;
    return entry.lingers ? Math.max(entry.rounds, LINGERING_MAX_ROUNDS) : entry.rounds;
}

/** Tetto dei round per questo concedente: il talento Lingering Composition alza il tetto delle voci «lingers» (la scheda del GM/ricevente non lo sa: usa `maxOfferRounds`) */
export function maxOfferRoundsFor(character: Pick<Character, 'level'>, entry: AllyBuffEntry): number | undefined {
    if (entry.rounds === undefined) return undefined;
    const full = character as Character;
    return entry.lingers && 'feats' in character && hasLingeringComposition(full) ? maxOfferRounds(entry) : entry.rounds;
}

/** Le condizioni del concedente oltre al possesso della fonte: il vantaggio del cacciatore (Condividi Cacciatore) e lo scudo in mano o alzato */
export function meetsOfferRequirements(character: Character, entry: AllyBuffEntry): boolean {
    // Lo scudo implemento rotto si alza ancora (Taumaturgo): le voci che lo chiedono alzato restano, con il bonus ridotto; per quelle che lo chiedono solo in mano rotto non vale
    if (entry.requiresShield && (!character.equippedShield
        || (entry.requiresShield === 'raised' ? character.shieldState?.raised !== true || cannotRaiseHeldShield(character) : isHeldShieldBroken(character)))) return false;
    const from = entry.ownedBy;
    if (from && 'tactic' in from && !getPreparedTacticByName(character, from.tactic)) return false;
    return entry.requiresHuntersEdge === undefined || getEffectiveEdgeType(character) === entry.requiresHuntersEdge;
}

/** Cio' che deve restare vero perche' un'offerta gia' fatta continui: per le voci `shieldOnlyToOffer` lo scudo non conta piu' */
function stillMeetsOfferRequirements(character: Character, entry: AllyBuffEntry): boolean {
    return meetsOfferRequirements(character, entry.shieldOnlyToOffer ? { ...entry, requiresShield: undefined } : entry);
}

/**
 * Il bonus di circostanza che lo scudo alzato da' sulla scheda (stesso conto della CA: Andare in Copertura compreso), nei limiti della voce: e' il numero di «il bonus del tuo scudo».
 * `null` = nessun bonus da dare (Brocchiere implemento rotto): niente da offrire.
 */
function shieldBonusRank(character: Character, entry: AllyBuffEntry): number | null {
    const raw = getRaisedShieldAcBonus(character, getShields().find(s => s.id === character.equippedShield));
    if (raw < 1) return null;
    return Math.max(entry.minRank ?? 1, Math.min(entry.maxRank ?? raw, raw));
}

/** Regole accettate per un effetto ricevuto: stesse chiavi che la scheda sa applicare, con i campi indispensabili (`extra`: anche quelle del flag `extraRuleKeys`) */
export function isValidAllyRules(rules: unknown, extra = false): rules is EffectRule[] {
    if (!Array.isArray(rules) || rules.length === 0) return false;
    return rules.every(rule => {
        if (!rule || typeof rule !== 'object') return false;
        const key = (rule as EffectRule).key;
        if (typeof key !== 'string' || !(EFFECT_RULE_KEYS.has(key) || (extra && ALLY_EXTRA_RULE_KEYS.has(key)))) return false;
        const r = rule as Record<string, unknown>;
        const hasValue = typeof r.value === 'number' || typeof r.value === 'string';
        if (key === 'MultipleAttackPenalty') return typeof r.selector === 'string' && typeof r.value === 'number';
        if (key === 'DamageDice') return typeof r.selector === 'string' && (typeof r.diceNumber === 'number' || typeof r.diceNumber === 'string') && typeof r.dieSize === 'string';
        if (key === 'FlatModifier') {
            const selector = r.selector;
            const hasSelector = typeof selector === 'string' || (Array.isArray(selector) && selector.length > 0 && selector.every(s => typeof s === 'string'));
            return hasSelector && typeof r.type === 'string' && hasValue;
        }
        // B730 (Aura of Faith): solo l'aggiunta di un tratto ai Colpi (`allyStrikeTraits.ts` la legge); nessun altro AdjustStrike
        if (key === 'AdjustStrike') return r.property === 'traits' && r.mode === 'add' && typeof r.value === 'string' && r.value.length > 0;
        if (key === 'Resistance' || key === 'Weakness') return typeof r.type === 'string' && hasValue;
        return true;
    });
}

/**
 * Regole e livello base dell'effetto di una voce, o `undefined` se il riferimento non si risolve.
 * Una voce di libreria porta le regole cosi' come sono (la scheda ignora quelle che non sa applicare, es. DamageDice
 * di Courageous Anthem); le regole scritte a mano devono invece passare `isValidAllyRules`.
 */
export function resolveAllyBuff(entry: AllyBuffEntry): { rules: EffectRule[]; level: number } | undefined {
    if (entry.source.type === 'library') {
        const def = getEffectById(entry.source.effectId);
        return def ? { rules: def.rules, level: def.level } : undefined;
    }
    // Effetto solo-promemoria: nessuna regola, le righe della carta sono le `noteKeys`
    // (solo una voce del catalogo con `noteKeys`: una lista vuota senza promemoria, o rovinata, resta un rifiuto)
    if (Array.isArray(entry.source.rules) && entry.source.rules.length === 0 && (entry.noteKeys?.length ?? 0) > 0) return { rules: [], level: entry.source.level ?? 1 };
    return isValidAllyRules(entry.source.rules, entry.extraRuleKeys === true) ? { rules: entry.source.rules, level: entry.source.level ?? 1 } : undefined;
}

/** Il `rank` pubblicato di un'aura di giunzione, dal livello del concedente e nei limiti `minRank/maxRank` della voce (`undefined` se non scala) */
function junctionAuraRank(entry: AllyBuffEntry, level: number): number | undefined {
    const from = entry.grantedByJunction?.rankFrom;
    if (!from) return undefined;
    const raw = from === 'half-level' ? Math.floor(level / 2) : level >= 15 ? 3 : level >= 10 ? 2 : 1;
    return Math.max(entry.minRank ?? 1, Math.min(entry.maxRank ?? raw, raw));
}

/** L'oggetto e' in uso (lotto C1b): voce d'inventario indossata, investita o impugnata, o scudo equipaggiato (alzato se serve) */
function ownsItemInUse(character: Character, grant: AllyItemGrant): boolean {
    if (character.equippedShield === grant.itemId) return !isHeldShieldBroken(character) && (grant.raisedShield ? character.shieldState?.raised === true : true);
    if (grant.raisedShield) return false;
    return ruleEquipment(character.equipment).some(e => e.id === grant.itemId && (grant.wieldedOnly ? !!e.wielded : (e.worn || e.invested || !!e.wielded)));
}

/**
 * Il `rank` di un'aura di talento che dipende dal concedente (`rankFrom`), nei limiti `minRank/maxRank` della voce.
 * `null` = nessuna offerta (Armatura d'Area senza armatura media o pesante); `undefined` = la voce non scala.
 */
function featAuraRank(entry: AllyBuffEntry, character: Character): number | null | undefined {
    if (!entry.rankFrom) return undefined;
    if (entry.rankFrom === 'shield-bonus') return shieldBonusRank(character, entry);
    let raw: number;
    if (entry.rankFrom === 'level') {
        raw = character.level; // Giuramento del Difensore: il numero e' il livello del Campione (`@item.origin.level`)
    } else if (entry.rankFrom === 'wisdom-mod') {
        raw = getAbilityModifier(character.abilityScores.wis);
        if (raw < 1) return null; // resistenza 0 o negativa: niente da offrire
    } else {
        const armor = getAlteredWornArmor(character);
        if (!armor || (armor.category !== 'medium' && armor.category !== 'heavy')) return null;
        // «master in your armor»: the rank with the worn armor (its category, or a rule that names it)
        const proficiency = getArmorProficiencyRank(character, armor);
        raw = proficiency === 'master' || proficiency === 'legendary' ? 2 : 1;
    }
    return Math.max(entry.minRank ?? 1, Math.min(entry.maxRank ?? raw, raw));
}

/** Il retaggio del concedente e' questo (l'id salvato puo' essere lo slug del loader o l'`_id` Foundry) */
function ownsHeritage(character: Character, grant: AllyHeritageGrant): boolean {
    const id = character.heritageId;
    return !!id && (id === grant.heritageSlug || id === grant.heritageRawId);
}

/**
 * Offerte in uscita (il giocatore e' il concedente):
 * - aure (categoria «aura»): una per ogni aura del catalogo il cui talento e' posseduto al livello attuale, meno quelle
 *   sospese (`character.suspendedAuras`, decisione D6: offerte per default, «sospendi» le toglie);
 * - composizioni, incantesimi e capacita' (B/C): compaiono SOLO se il giocatore le ha offerte esplicitamente
 *   (`character.manualAllyOffers`), mai in modo automatico.
 */
export function getAllyOffers(character: Character): PublishedOffer[] {
    const offers: PublishedOffer[] = [];
    const suspended = new Set(character.suspendedAuras ?? []);
    let junctionOptions: readonly string[] | undefined;
    let toggles: Set<string> | undefined;
    for (const entry of ALLY_BUFF_CATALOG) {
        if (entry.category !== 'aura' || suspended.has(entry.key)) continue;
        if (entry.requiresToggle && !(toggles ??= getEffectiveToggles(character)).has(entry.requiresToggle)) continue;
        if (entry.replacedByFeat && ownsAuraFeat(character, entry.replacedByFeat)) continue;
        if (!meetsOfferRequirements(character, entry)) continue;
        if (entry.grantedByParagon) {
            // Anche da seconda classe (Dual Class): si legge la scheda come la vede il Taumaturgo
            const thaumaturge = classViewOf(character, 'Thaumaturge');
            if (!thaumaturge || !hasParagonBenefit(thaumaturge, entry.grantedByParagon)) continue;
            const rank = featAuraRank(entry, character);
            if (rank === null) continue;
            offers.push({ key: entry.key, kind: 'aura', ...(typeof rank === 'number' ? { rank } : {}) });
        } else if (entry.grantedByClass) {
            // Dual Class: the granting class may be the second one
            if (!hasClassFeatureOf(character, entry.grantedByClass)) continue;
            offers.push({ key: entry.key, kind: 'aura' });
        } else if (entry.grantedBy) {
            if (!ownsAuraFeat(character, entry.grantedBy)) continue;
            const rank = featAuraRank(entry, character);
            if (rank === null) continue;
            // B729/B730: la scelta del concedente (tratto del giorno, santificazione) viaggia nell'offerta; senza scelta non c'e' nulla da offrire
            let choices: Record<string, string> | undefined;
            if (entry.offerChoicesFrom) {
                choices = getAllyOfferChoices(character, entry.offerChoicesFrom);
                if (!choices) continue;
            }
            offers.push({ key: entry.key, kind: 'aura', ...(rank === undefined ? {} : { rank }), ...(choices ? { choices } : {}) });
        } else if (entry.grantedByItem) {
            if (ownsItemInUse(character, entry.grantedByItem)) offers.push({ key: entry.key, kind: 'aura' });
        } else if (entry.grantedByHeritage) {
            if (ownsHeritage(character, entry.grantedByHeritage)) offers.push({ key: entry.key, kind: 'aura' });
        } else if (entry.grantedByFeature) {
            if (hasBlessing(character, entry.grantedByFeature.blessing)) offers.push({ key: entry.key, kind: 'aura' });
        } else if (entry.grantedByJunction) {
            junctionOptions ??= getClassChoiceFacts(character).rollOptions;
            if (!junctionOptions.includes(`junction:${entry.grantedByJunction.element}:aura`)) continue;
            const rank = junctionAuraRank(entry, character.level);
            offers.push(rank === undefined ? { key: entry.key, kind: 'aura' } : { key: entry.key, kind: 'aura', rank });
        }
    }
    const seen = new Set<string>();
    for (const manual of character.manualAllyOffers ?? []) {
        const entry = getAllyBuffEntry(manual.key);
        if (!entry || entry.category === 'aura' || seen.has(manual.key) || !stillMeetsOfferRequirements(character, entry)) continue;
        seen.add(manual.key);
        // In lettura i round rovinati (non interi o <= 0) non si correggono: l'offerta non viene pubblicata
        const normalized = normalizeManualAllyOffer(character, entry, manual, true);
        if (normalized) offers.push({ key: entry.key, kind: entry.category, ...normalized });
    }
    return offers;
}

const isValidRounds = (rounds: unknown): rounds is number => typeof rounds === 'number' && Number.isInteger(rounds) && rounds > 0;

/**
 * Rank, scelte e round di un'offerta manuale, limitati come nel catalogo e come li convalida chi riceve (`validateOffer`):
 * - `rank` solo per le voci scalabili (con `maxRank`), in `[minRank ?? 1, maxRank]` e al massimo `ceil(livello / 2)` (grado massimo lanciabile);
 *   se quel massimo e' sotto `minRank` il concedente non puo' lanciare la voce: ritorna `undefined` (offerta da non pubblicare);
 * - voce `rankIsLevel` (effetti degli impulsi): il tetto e' il LIVELLO del concedente (non `ceil(livello / 2)`), `maxRank` fino a 20; senza grado richiesto vale il livello;
 * - voce con `minLevel`: sotto quel livello del concedente ritorna `undefined`;
 * - composizione scalabile (trucchetto che si potenzia da solo, es. Inno di Raduno): il grado e' sempre `min(maxRank, ceil(livello / 2))`, quello richiesto e' ignorato;
 * - `rounds` solo per le voci con durata: intero positivo limitato alla durata del catalogo; se manca vale la durata del catalogo.
 * Round non validi (non interi o <= 0): con `strict` ritorna `undefined` (offerta da scartare), altrimenti si usa la durata del catalogo.
 */
export function normalizeManualAllyOffer(
    character: Pick<Character, 'level'>,
    entry: AllyBuffEntry,
    offer: Omit<ManualAllyOffer, 'key'>,
    strict = false,
): Omit<ManualAllyOffer, 'key'> | undefined {
    // Le voci `rules` con scelte proprie (The Bigger They Are: quanti aiutano) le decide chi offre, come quelle di libreria
    const def = entry.source.type === 'library' ? getEffectById(entry.source.effectId) : entry.choices && !entry.offerChoicesFrom ? buildAllyRulesEffectDef(entry) : undefined;
    const out: Omit<ManualAllyOffer, 'key'> = {};
    if (entry.minLevel !== undefined && character.level < entry.minLevel) return undefined;
    if (entry.rankFrom === 'shield-bonus') {
        // Imposto dallo scudo in mano: serve la scheda intera (chi offre la passa sempre)
        const rank = shieldBonusRank(character as Character, entry);
        if (rank === null) return undefined;
        out.rank = rank;
    } else if (entry.maxRank !== undefined) {
        const lowest = entry.minRank ?? 1;
        // rankIsLevel: il numero e' il livello del concedente (tetto = livello, fino a maxRank), non un grado d'incantesimo
        const highest = Math.min(entry.maxRank, entry.rankIsLevel ? character.level : getAutoHeightenRank(character.level));
        if (highest < lowest) return undefined;
        if (entry.category === 'composition') out.rank = highest;
        else if (typeof offer.rank === 'number' && Number.isFinite(offer.rank)) out.rank = Math.max(lowest, Math.min(highest, Math.trunc(offer.rank)));
        // Senza grado richiesto un'offerta a livello parte dal livello attuale del concedente (e lo tiene finche' non la rinnova)
        else if (entry.rankIsLevel) out.rank = highest;
    }
    if (def && offer.choices && typeof offer.choices === 'object') {
        const choices = normalizeEffectChoices(def, offer.choices);
        if (Object.keys(choices).length > 0) out.choices = choices;
    }
    if (entry.rounds !== undefined) {
        if (strict && offer.rounds != null && !isValidRounds(offer.rounds)) return undefined;
        out.rounds = Math.min(isValidRounds(offer.rounds) ? offer.rounds : entry.rounds, maxOfferRoundsFor(character, entry) ?? entry.rounds);
    }
    return out;
}

/**
 * Instance id of the caster's own card of an offered composition. Offer and card are one casting: same rank and rounds,
 * removing either removes both.
 */
export const ownCardId = (key: string): string => `offer:${key}`;

/**
 * The effect an offer puts on its caster too: every composition of the catalog says «You and your allies…», the other entries
 * say it with `includesSelf`. A hand-written (`rules`) entry that is not a composition uses the effect its receivers get.
 */
export function ownCardEffect(entry: AllyBuffEntry): EffectDef | undefined {
    const composition = entry.category === 'composition';
    if (!composition && !entry.includesSelf) return undefined;
    if (entry.source.type === 'library') return getEffectById(entry.source.effectId);
    return composition ? getEffectLibrary().find(d => d.name === entry.name) : getEffectById(allyRulesEffectId(entry.key));
}

/**
 * The caster's own card of the offer: it replaces a card of the same effect switched on by hand; a received one stays (the other
 * compositions are ended by `addManualAllyOffer`). It counts rounds like the offer, from the very next turn start (`ownTurnEnded`);
 * an offer without a duration gives a card without a counter.
 */
function lightOwnCard(character: Character, entry: AllyBuffEntry, offer: ManualAllyOffer): Character {
    const def = ownCardEffect(entry);
    if (!def) return character;
    const others = (character.activeEffects ?? []).filter(e => e.fromAlly || e.effectId !== def.id);
    const choices = normalizeEffectChoices(def, { ...offer.choices, ...entry.fixedChoices });
    const card = {
        ...createActiveEffect(def, ownCardId(entry.key), { rank: offer.rank, choices }),
        ...(offer.rounds !== undefined ? { roundsRemaining: offer.rounds, ownTurnEnded: true } : {}),
    };
    return { ...character, activeEffects: [...others, card] };
}

/**
 * Il personaggio con l'offerta esplicita aggiunta (o rinnovata: la stessa chiave sostituisce la precedente, come un rilancio).
 * Una sola composizione attiva per volta (Player Core): offrirne una toglie le altre offerte di categoria composizione e le
 * carte delle proprie composizioni accese prima (con Armonizzare o Sinfonia della Musa restano, compositionLimit.ts).
 * Una composizione, e ogni voce con `includesSelf`, vale anche per chi la lancia: l'offerta accende la sua carta (`lightOwnCard`).
 * Stesso oggetto se la chiave non e' nel catalogo, e' un'aura (le aure derivano dal possesso e si sospendono, non si offrono)
 * o il concedente non puo' lanciare la voce (livello troppo basso per il grado minimo).
 */
export function addManualAllyOffer(character: Character, offer: ManualAllyOffer): Character {
    const entry = typeof offer?.key === 'string' ? getAllyBuffEntry(offer.key) : undefined;
    if (!entry || entry.category === 'aura' || !meetsOfferRequirements(character, entry)) return character;
    const normalized = normalizeManualAllyOffer(character, entry, offer);
    if (!normalized) return character;
    const stored: ManualAllyOffer = { key: entry.key, ...normalized };
    const isComposition = (key: string) => getAllyBuffEntry(key)?.category === 'composition';
    const replaces = entry.category === 'composition' && !keepsPreviousCompositions(character);
    const others = (character.manualAllyOffers ?? []).filter(o => o.key !== entry.key && !(replaces && isComposition(o.key)));
    const card = ownCardEffect(entry);
    const base = replaces && card ? endPreviousCompositionCards(character, card) : character;
    return lightOwnCard({ ...base, manualAllyOffers: [...others, stored] }, entry, stored);
}

/** Il personaggio senza l'offerta esplicita `key` (e senza la propria carta di quella composizione); stesso oggetto se non c'era */
export function removeManualAllyOffer(character: Character, key: string): Character {
    const offers = character.manualAllyOffers;
    if (!offers?.some(o => o.key === key)) return character;
    const rest = offers.filter(o => o.key !== key);
    const { manualAllyOffers: _removed, ...others } = character;
    const card = ownCardId(key);
    const effects = others.activeEffects?.some(e => e.id === card) ? { activeEffects: others.activeEffects.filter(e => e.id !== card) } : {};
    return rest.length > 0 ? { ...others, ...effects, manualAllyOffers: rest } : { ...others, ...effects };
}

/**
 * Le offerte esplicite che chiedono lo scudo (`requiresShield`) cadono appena lo scudo viene meno (abbassato, tolto, rotto): rialzarlo
 * non le riporta in vita, vanno offerte di nuovo. La chiama il ricalcolo, da cui passa ogni modifica della scheda. Stesso oggetto se non cade nulla.
 */
export function dropAllyOffersWithoutShield(character: Character): Character {
    const offers = character.manualAllyOffers;
    if (!offers) return character;
    return offers.reduce((current, offer) => {
        const entry = getAllyBuffEntry(offer.key);
        return entry?.requiresShield && !entry.pausesWithoutShield && !stillMeetsOfferRequirements(current, entry) ? removeManualAllyOffer(current, offer.key) : current;
    }, character);
}

/** Sospende l'aura `key` se era offerta, la riattiva se era sospesa. Stesso oggetto se la chiave non e' un'aura del catalogo. */
export function toggleSuspendedAura(character: Character, key: string): Character {
    const entry = getAllyBuffEntry(key);
    if (!entry || entry.category !== 'aura') return character;
    const suspended = character.suspendedAuras ?? [];
    if (!suspended.includes(key)) return { ...character, suspendedAuras: [...suspended, key] };
    const rest = suspended.filter(k => k !== key);
    const { suspendedAuras: _removed, ...others } = character;
    return rest.length > 0 ? { ...others, suspendedAuras: rest } : others;
}

/**
 * Combattimento finito (iniziativa azzerata): chi offre non avra' un altro inizio di turno, quindi le offerte a cui resta un solo round
 * cadono; quelle piu' lunghe (minuti) restano. Stesso oggetto se non cade nulla.
 */
export function endOneRoundAllyOffers(character: Character): Character {
    return (character.manualAllyOffers ?? []).reduce((current, offer) => {
        const left = offer.rounds ?? getAllyBuffEntry(offer.key)?.rounds;
        return left !== undefined && left <= 1 ? removeManualAllyOffer(current, offer.key) : current;
    }, character);
}

/**
 * Inizio del turno del concedente (Player Core, «Durations»): le offerte esplicite con `rounds` ne perdono uno e a 0 vengono tolte.
 * Un'offerta senza `rounds` su una voce con durata nel catalogo parte dalla durata del catalogo (cosi' scade comunque);
 * una voce senza durata resta. Stesso oggetto se nulla scade o scala.
 */
export function tickManualAllyOffers(character: Character): Character {
    const offers = character.manualAllyOffers;
    if (!offers) return character;
    const duration = (o: ManualAllyOffer) => o.rounds ?? getAllyBuffEntry(o.key)?.rounds;
    if (!offers.some(o => duration(o) !== undefined)) return character;
    const next = offers
        .map(o => {
            const left = duration(o);
            return left === undefined ? o : { ...o, rounds: left - 1 };
        })
        .filter(o => o.rounds === undefined || o.rounds > 0);
    if (next.length > 0) return { ...character, manualAllyOffers: next };
    const { manualAllyOffers: _removed, ...others } = character;
    return others;
}
