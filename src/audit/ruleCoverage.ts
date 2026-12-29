// K16: copertura delle regole Foundry (system.rules[].key). Funzioni pure + rilevatori per i tipi "partial".
// La classificazione dei tipi sta in ruleCoverage.json (riga per tipo, scritta leggendo il codice); questo modulo
// enumera le regole degli item che l'app carica e segnala i tipi non classificati. Test: ruleCoverage.audit.test.ts.
import { createEmptyCharacter } from '../types';
import { mapFlatModifierSelector, expandAbilityBasedSelector, DEFENSE_DC_SELECTORS } from '../utils/recalcModifiers';
import { DEFENSE_DC_KEYS } from '../utils/defenseDCs';
import { readDamageDice, weaponGroupDamageSelector, degreeRollSelector, hasD20Condition, rollTwiceSelectors } from '../utils/situationalEffects';
import { buildSheetFacts, evaluateSheetPredicate, foundrySlug } from '../utils/activeRules';
import { INITIATIVE_TIEBREAK_FEAT_SLUGS } from '../utils/initiativeTiebreak';
import { REMINDER_ONLY_CONDITIONS } from '../utils/grantedConditions';
import { getConditionSlug } from '../utils/conditionModifiers';
import { getEffectLibrary, effectBaseName } from '../data/effectLibrary';
import { isWornArmorAlterationRead } from '../utils/armorAlterations';
import { isItemStatAlterationRead } from '../utils/itemToggleStats';
import { definitionAtoms, isOwnItemAtom, strikePropertyKind, strikePropertyNotRead, ITEM_ALTERATION_DEDICATED_SLUGS, FACES_READ_ELSEWHERE_SLUGS, itemAlterationFacesRead, itemAlterationFacesOverride, FIST_ITEM_ID, STRIKE_TAGS_GIVEN, itemAlterationIsOwn, itemAlterationTraitNotRead, itemAlterationRuneNotRead } from '../utils/strikePropertyRules';
import { persistentRecoveryNotRead } from '../utils/persistentRecovery';
import { featFrequencyNotRead } from '../utils/featFrequency';
import { featInlineAlterationRead, featInlineDamageRead, featOwnOptions } from '../utils/featInlineDamage';
import { actionTraitAlterationRead } from '../utils/actionAlterations';
import { itemAlterationDamageType } from '../utils/strikePropertyRules';
import { spellshapeRuleRead } from '../utils/spellshapeEffects';
import { spellAreaRuleRead } from '../utils/spellAreaRules';
import { fontHandsRuleRead } from '../utils/clericDivineFont';
import { ampDamageRuleRead } from '../utils/psychicAmpData';
import { FIST_D6_SOURCES } from '../utils/fistStrike';
import { getActions, getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { getActionNamesGrantedByRules } from '../utils/featGrantedActions';
import { isAmmoExtraDiceRule, isAmmoTraitRule, isStrikeAmmo, isStrikeBoostAmmo, isTypeOverrideAmmo } from '../utils/loadedAmmo';
import { getAllyBuffEntry } from '../data/allyBuffCatalog';
import { isWeaponOwnDamageRule } from '../utils/weaponOwnRules';
import { isWeaponChoiceRule } from '../utils/weaponChoiceEffects';
import { isShieldSpellRawPath } from '../data/errataSystem';
import { isGenericStrikeDieOverride, isOwnStrikeDieOverride, isStrikeOwnDamageOverride } from '../utils/grantedStrikeAlterations';
import { isReadableCritSpecRule, isOwnDamageCritSpecRule } from '../utils/grantedCritSpec';
import { PASSIVE_STRIKE_TRAITS } from '../utils/strikeTraitToggles';
import { resolveGrantedEquipment } from '../utils/grantedItems';
import { deriveAuraSelfRules } from '../utils/auraSelfEffects';
import { getAuraEffect } from '../data/auraEffects';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import type { ActiveRule } from '../utils/activeRules';
import { adjustModifierForm } from './adjustModifierCoverage';

/** Aura (lotto C1). Coperta quando non ha effetti, quando i suoi effetti arrivano alla scheda di chi la emana (`deriveAuraSelfRules`), quando colpiscono solo i nemici
 *  o sono gia' scritti a mano, o quando valgono solo per gli alleati e il catalogo delle offerte ha la voce di quel talento. Il resto restituisce il motivo. */
/** Effetti ospitati da un'Aura la cui carta non e' nei dati: posture e maledizioni dell'Oracolo. Valgono solo mentre sono accesi dalla libreria degli effetti (uuid esatti). */
const AURA_HOSTED_EFFECTS_NOT_IN_DATA: ReadonlySet<string> = new Set<string>([]);
/**
 * Aure di talento il cui lato «alleati» non si modella bene: nome (o id) del talento → forma. Undying Conviction (solo non morti sotto controllo) e' ignorata di proposito
 * (motivo in `ruleCoverage.json`, `ignoredForms`). Oath of the Defender (B729) e Aura of Faith (B730) sono ora offerte del catalogo (con la scelta del concedente) e non stanno piu' qui.
 */
const AURA_ALLY_NOT_MODELLED: ReadonlyMap<string, string> = new Map([
    ['Undying Conviction', 'aura:non-modellata:undying-conviction'],
]);
const bareName = (name: string): string => name.replace(/^(?:Spell Effect|Effect|Aura|Stance): /, '');

/**
 * Aura (lotto C1, criteri della revisione). Ogni effetto dell'Aura deve essere coperto su DUE lati:
 *  - su chi la emana: derivato (`deriveAuraSelfRules`), scritto a mano, escluso dal testo, di includesSelf falso (nulla da fare), o ospitato (elenco esplicito);
 *  - sugli alleati: se l'effetto vale anche per loro (affects allies/all) il catalogo delle offerte deve avere la voce (per `grantedBy` del talento, o per nome dell'effetto).
 * Un effetto per i nemici e' sempre una lacuna (l'app non ha ne' spunta ne' promemoria). Il resto restituisce il motivo.
 */
function auraForm(o: RuleOccurrence): string | null {
    const slug = o.item.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const kind = o.category === 'effects' ? 'effect' : 'feat';
    // Stendardi magici: la regola della scelta del Comandante (`magical-commanders-banner:<x>` senza `not`) da' lo stesso effetto della gemella «portata» e il codice applica
    // solo quella (deriveAuraSelfRules): si valuta la gemella, cosi' le due non si contano come lacune diverse
    const chosen = /magical-commanders-banner:/.test(JSON.stringify(o.rule.predicate)) && !/\{"not":"magical-commanders-banner:/.test(JSON.stringify(o.rule.predicate));
    const auraRule = chosen ? { ...o.rule, predicate: [{ not: 'magical-commanders-banner:twin' }] } : o.rule;
    const skipped = new Map(deriveAuraSelfRules(auraRule, { slug, kind, level: o.level }).skipped.map(s => [s.effect, s.reason]));
    const refs = (Array.isArray(o.rule.effects) ? o.rule.effects : []) as Array<{ uuid?: unknown; affects?: unknown }>;
    for (const ref of refs) {
        const uuid = String(ref?.uuid ?? '?');
        const name = getAuraEffect(uuid)?.name ?? uuid;
        const affects = typeof ref?.affects === 'string' ? ref.affects : 'all';
        const reason = skipped.get(name);
        if (affects === 'enemies' || reason === 'affects enemies') return 'aura:nemici-senza-promemoria';
        if (reason?.startsWith("needs a Commander's banner")) {
            // Glorious Banner (privilegio del Comandante): su di se' lo applica il codice scritto a mano (commanderSimpleFeats) e il catalogo ha l'offerta del talento
            if (o.category === 'feats' && ALLY_BUFF_CATALOG.some(e => e.grantedBy?.featRawId === o.id || e.grantedBy?.featSlug === o.id)) continue;
            return 'aura:stendardo-non-modellato';
        }
        // Stendardo del Riposo: la regola AdjustModifier alza la CD di Percezione contro Nascondersi e la scheda non mostra quella CD (la vede il GM): promemoria sulla carta dell'offerta
        if (reason === 'rule not applied by the sheet: AdjustModifier' && /^Banner of the Restful/.test(o.item) && ALLY_BUFF_CATALOG.some(e => e.key.startsWith('aura:item:banner-of-the-restful') && e.noteKeys?.length && e.grantedByItem)) return 'aura:promemoria-cd-percezione';
        // Aure di alleati che il catalogo non sa offrire: Undying Conviction e' ignorata di proposito (`ignoredForms`)
        if (reason === undefined || reason === 'includesSelf false' || reason === 'covered by hand-written code') {
            const notModelled = AURA_ALLY_NOT_MODELLED.get(o.id ?? '') ?? AURA_ALLY_NOT_MODELLED.get(o.item);
            if (notModelled && !ALLY_BUFF_CATALOG.some(e => e.grantedBy?.featRawId === o.id || e.grantedBy?.featSlug === o.id)) return notModelled;
        }
        if (reason === 'effect not in the game data') {
            if (!AURA_HOSTED_EFFECTS_NOT_IN_DATA.has(uuid)) return `aura:effetto-assente:${uuid}`;
            continue;
        }
        const selfHandled = reason === undefined || reason === 'covered by hand-written code' || reason === 'includesSelf false' || reason.startsWith('the text grants');
        if (!selfHandled) return `aura:${reason!.replace(/^rule not applied by the sheet: /, 'regola-non-applicata:')}`;
        // lato alleati: talento (id = slug del loader o `_id` Foundry) oppure effetto che il catalogo offre con lo stesso nome inglese
        const effectBare = bareName(name);
        // Wide Overwatch estende il campo di Overwatch Dedication (stesso effetto, stessa offerta, raggio 60 ft nella portata della voce)
        const offerOwnerId = o.id === 'wide-overwatch' || o.id === 'KNtnb9HwPnPDY2Mv' ? 'overwatch-dedication' : o.id;
        const hasOffer = ALLY_BUFF_CATALOG.some(e => e.grantedBy?.featRawId === offerOwnerId || e.grantedBy?.featSlug === offerOwnerId
            || e.grantedByHeritage?.heritageRawId === offerOwnerId || e.grantedByHeritage?.heritageSlug === offerOwnerId
            || e.name === effectBare || (o.category === 'effects' && e.name === bareName(o.item)));
        if (!hasOffer) return 'aura:senza-offerta-alleati';
    }
    return null;
}

export type RuleStatus ='handled' | 'partial' | 'ignored' | 'unhandled';
export type SourceReader = 'read' | 'dedicated' | 'not-read' | 'partial-defensive';

export interface RuleTypeClassification {
    status: RuleStatus;
    where?: string[];
    note?: string;
    reason?: string;
    /** Solo per i tipi partial: forme (stringhe restituite dal rilevatore) ignorate di proposito, con il motivo */
    ignoredForms?: Record<string, string>;
    /**
     * Come `ignoredForms` ma per UNA occorrenza precisa: chiave `<categoria>/<oggetto>|<forma>` (es. `feats/Signature Weapon|not-read:item-choice:materials`),
     * valore = motivo scritto. Tutte le regole di quella fonte con quella forma sono «ignorate con motivo» e restano fuori da «non coperte».
     */
    ignoredOccurrences?: Record<string, string>;
}

/** Chiave di `ignoredOccurrences` per un'occorrenza e la sua forma. */
export const ignoredOccurrenceKey = (o: Pick<RuleOccurrence, 'category' | 'item'>, form: string): string => `${o.category}/${o.item}|${form}`;
export interface RuleClassification {
    types: Record<string, RuleTypeClassification>;
    sources: Record<string, SourceReader>;
}

/** Un item caricato dall'app (talento, oggetto, patrimonio...) con le sue regole Foundry grezze. */
export interface CoverageItem { category: string; name: string; id?: string; level?: number; rules: unknown }
export interface RuleOccurrence {
    category: string; item: string; id: string; level?: number; key: string; index: number; rule: Record<string, unknown>;
}
/** Rilevatore di un tipo "partial": null = coperta, altrimenti la forma non coperta (es. `selector:reflex-dc`). */
export type CoverageDetector = (o: RuleOccurrence) => string | null;

export function collectRuleOccurrences(items: CoverageItem[]): RuleOccurrence[] {
    const out: RuleOccurrence[] = [];
    for (const it of items) {
        if (!Array.isArray(it.rules)) continue;
        it.rules.forEach((r, index) => {
            if (!r || typeof r !== 'object') return;
            const key = (r as { key?: unknown }).key;
            if (typeof key !== 'string') return;
            out.push({ category: it.category, item: it.name, id: it.id ?? it.name, level: it.level, key, index, rule: r as Record<string, unknown> });
        });
    }
    return out;
}

export interface UncoveredOccurrence { key: string; form: string; category: string; item: string; level?: number }
export interface TypeSummary {
    status: RuleStatus;
    total: number;
    /** nelle sorgenti lette dai lettori generici (valutate dal rilevatore) */
    inReadSources: number;
    /** in sorgenti con codice dedicato (non valutate per forma) */
    inDedicatedSources: number;
    /** in sorgenti che nessun lettore generico legge (azioni, incantesimi) */
    inNotReadSources: number;
    /** partial: occorrenze non coperte (esclusi le forme ignorate di proposito) */
    uncovered: number;
    /** partial: occorrenze delle forme ignorate di proposito */
    ignoredByDesign: number;
    /** partial: forma -> conteggio delle non coperte */
    uncoveredByForm: Record<string, number>;
}
export interface CoverageReport {
    totalRules: number;
    /** tipi presenti nei dati ma non in ruleCoverage.json: rosso */
    unclassified: Array<{ key: string; count: number; examples: string[] }>;
    /** tipi partial senza rilevatore: rosso (non si puo' contare cosa manca) */
    partialWithoutDetector: string[];
    /** tipi classificati che non compaiono piu' nei dati (informativo) */
    stale: string[];
    byType: Record<string, TypeSummary>;
    uncovered: UncoveredOccurrence[];
    notReadByCategory: Record<string, Record<string, number>>;
    unhandledTotal: number;
    partialUncoveredTotal: number;
}

/** Le voci che hanno una `Strike`, come `categoria/nome` */
export function itemsWithStrike(occurrences: ReadonlyArray<Pick<RuleOccurrence, 'key' | 'category' | 'item'>>): Set<string> {
    return new Set(occurrences.filter(o => o.key === 'Strike').map(o => `${o.category}/${o.item}`));
}

/**
 * Dei privilegi di stirpe (`sources`: partial-defensive) l'app legge i tipi difensivi (`ANCESTRY_FEATURE_RULE_KEYS` in activeRules.ts), le
 * `Strike`, le `BaseSpeed` e le `ItemAlteration` `other-tags` della stessa voce di una Strike (`grantedAncestryFeaturesOf` parte dalle voci con
 * una Strike o una Velocità). Strike e Velocità contano lette solo per i privilegi CONCESSI al personaggio (per nome dalla sua stirpe, o da un
 * GrantItem di un talento attivo): la concessione qui non si controlla.
 */
export function isPartiallyReadRule(o: Pick<RuleOccurrence, 'key' | 'rule' | 'category' | 'item'>, withStrike: ReadonlySet<string>): boolean {
    if (['Resistance', 'Weakness', 'Immunity', 'FastHealing', 'Strike', 'BaseSpeed'].includes(o.key)) return true;
    return o.key === 'ItemAlteration' && o.rule.property === 'other-tags' && withStrike.has(`${o.category}/${o.item}`);
}

export function checkRuleCoverage(occurrences: RuleOccurrence[], classification: RuleClassification, detectors: Record<string, CoverageDetector>): CoverageReport {
    const byType: Record<string, TypeSummary> = {};
    const uncovered: UncoveredOccurrence[] = [];
    const unclassifiedMap = new Map<string, { count: number; examples: string[] }>();
    const notReadByCategory: Record<string, Record<string, number>> = {};
    const seen = new Set<string>();
    const withStrike = itemsWithStrike(occurrences);

    for (const o of occurrences) {
        const cls = classification.types[o.key];
        if (!cls) {
            const e = unclassifiedMap.get(o.key) ?? { count: 0, examples: [] };
            e.count++;
            if (e.examples.length < 3) e.examples.push(`${o.category}/${o.item}`);
            unclassifiedMap.set(o.key, e);
            continue;
        }
        seen.add(o.key);
        const s = byType[o.key] ??= { status: cls.status, total: 0, inReadSources: 0, inDedicatedSources: 0, inNotReadSources: 0, uncovered: 0, ignoredByDesign: 0, uncoveredByForm: {} };
        s.total++;
        const reader = classification.sources[o.category] ?? 'read';
        if (reader === 'dedicated') { s.inDedicatedSources++; continue; }
        if (reader === 'not-read' || (reader === 'partial-defensive' && !isPartiallyReadRule(o, withStrike))) {
            s.inNotReadSources++;
            const c = notReadByCategory[o.category] ??= {};
            c[o.key] = (c[o.key] ?? 0) + 1;
            continue;
        }
        s.inReadSources++;
        if (cls.status !== 'partial') continue;
        const detector = detectors[o.key];
        if (!detector) continue;
        const form = detector(o);
        if (form === null) continue;
        if (cls.ignoredForms && form in cls.ignoredForms) { s.ignoredByDesign++; continue; }
        if (cls.ignoredOccurrences && ignoredOccurrenceKey(o, form) in cls.ignoredOccurrences) { s.ignoredByDesign++; continue; }
        s.uncovered++;
        s.uncoveredByForm[form] = (s.uncoveredByForm[form] ?? 0) + 1;
        uncovered.push({ key: o.key, form, category: o.category, item: o.item, level: o.level });
    }

    const partialTypes = Object.entries(classification.types).filter(([, c]) => c.status === 'partial').map(([k]) => k);
    const partialWithoutDetector = partialTypes.filter(k => !detectors[k]);
    const stale = Object.keys(classification.types).filter(k => !seen.has(k));
    const unclassified = [...unclassifiedMap.entries()].map(([key, v]) => ({ key, ...v })).sort((a, b) => b.count - a.count);
    const unhandledTotal = Object.entries(byType).filter(([, s]) => s.status === 'unhandled').reduce((n, [, s]) => n + s.total, 0);
    const partialUncoveredTotal = Object.values(byType).reduce((n, s) => n + s.uncovered, 0);
    return { totalRules: occurrences.length, unclassified, partialWithoutDetector, stale, byType, uncovered, notReadByCategory, unhandledTotal, partialUncoveredTotal };
}

// ---------------------------------------------------------------------------
// Rilevatori (approssimazioni leggendo il codice dell'app: dove possibile chiamano le sue stesse funzioni, cosi' un
// cambiamento del lettore si riflette nel conteggio). Aggiornali se un lettore cambia.
// ---------------------------------------------------------------------------

const selectorsOf = (rule: Record<string, unknown>, field: 'selector' | 'selectors' = 'selector'): string[] =>
    (Array.isArray(rule[field]) ? (rule[field] as unknown[]) : [rule[field]]).filter((s): s is string => typeof s === 'string' && s.length > 0);

/** Talenti con EphemeralEffect Off-Guard letti come spunta (+2 al tiro per colpire) o promemoria (Dread Striker): slug del loader (`o.id`), non il nome inglese */
const OFF_GUARD_TICK_FEATS: ReadonlySet<string> = new Set([
    'opportune-opening', 'tumble-behind-rogue', 'tumble-behind-swashbuckler', 'we-are-one', 'dread-striker',
    'surprise-attack', 'solo-dancer', 'voice-of-authority', 'eagle-knight-dedication', 'callow-may',
]);

/** Talenti con ActiveEffectLike `tiebreakPriority` letti da initiativeTiebreak.ts (slug del loader, `o.id`); il Pilgrim's Token solo con il gettone o un simbolo religioso nell'inventario */
const INITIATIVE_TIEBREAK_DETECTED_SLUGS: ReadonlySet<string> = new Set([...INITIATIVE_TIEBREAK_FEAT_SLUGS, "pilgrim's-token"]);

/** Off-guard feats of the first round that are also a tick on the spell attack roll (getSpellOffGuardTicks) */
const SPELL_OFF_GUARD_TICK_FEATS: ReadonlySet<string> = new Set(['surprise-attack', 'solo-dancer', 'voice-of-authority', 'eagle-knight-dedication', 'callow-may']);

const SPEED_OR_HP =/^(?:all-speeds|[a-z]+-speed|speed|hp)$/;
/** Selettori di danno dell'arma letti dai modificatori opzionali dell'attacco (weaponOptionalModifiers / classFeatureStrikes) */
const STRIKE_DAMAGE = new Set(['strike-damage', 'melee-strike-damage', 'weapon-damage', 'unarmed-damage', 'elemental-blast-damage', 'damage', 'ranged-strike-damage']);

function flatModifierCovered(sel: string): boolean {
    const s = sel.toLowerCase();
    // Le CD difensive (`fortitude-dc`...) le legge defenseDCs.ts per il GM (numeri sempre attivi + note dei condizionali): solo i selettori di DEFENSE_DC_KEYS;
    // coperte solo se l'helper le legge davvero (altri `*-dc`, come `inline-dc` o `spell-dc`, seguono le regole sotto)
    if (DEFENSE_DC_SELECTORS.includes(s)) return DEFENSE_DC_KEYS.some(k => `${k}-dc` === s);
    // Lotto F3: `spell-damage` = spunta sul tiro dei danni dell'incantesimo (spellFlatDamage.ts); `healing` / `inline-healing` = spunta sul tiro di cura (spellHealingBonus.ts)
    if (s === 'spell-damage' || s === 'healing' || s === 'inline-healing') return true;
    return !!(mapFlatModifierSelector(s) ?? mapFlatModifierSelector(sel) ?? expandAbilityBasedSelector(s))
        || SPEED_OR_HP.test(s)
        || s.startsWith('{')          // selettore scelto dal giocatore o danno proprio dell'arma ({item|id}-damage)
        || STRIKE_DAMAGE.has(s)
        || weaponGroupDamageSelector(s) !== undefined;
}

const SOURCE = { kind: 'feat' as const, id: 'k16', name: 'k16', slug: 'k16' };
const EMPTY_CHARACTER = createEmptyCharacter();
const LEVEL_20_CHARACTER = { ...EMPTY_CHARACTER, level: 20 };

/** ActiveEffectLike path -> true se un lettore dell'app lo legge (famiglie verificate sul codice il 2026-11-16) */
const AEL_READ_PATHS: RegExp[] = [
    /^system\.skills\./,                                   // rango/definizione abilita' (featSkillEffects, ancestryBackgroundEffects)
    /^system\.saves\.[a-z]+\.rank$/, /^system\.perception\.rank$/,
    /^system\.proficiencies\.(?:attacks|defenses)\./,       // weaponFamiliarity, featProficiencies, recalcDefenses
    /^system\.proficiencies\.(?:spellcasting|classDCs?)\./,  // CD di classe delle dediche (featProficiencies.ts)
    /^system\.resources\.focus\./,                           // riserva Focus (focusCalculator.ts)
    /^system\.attributes\.(?:ancestryhp|dying\.(?:recoveryDC|max)|hp\.(?:recoveryMultiplier|recoveryAddend|negativeHealing)|familiarAbilities\.value)/,
    // Lotto F3: portata (strikeReach.ts getCharacterReach: Lunge, Compliant Gold con il loro interruttore), +livello ai PF del riposo (Hillock Halfling, generalFeatEffects.ts),
    // ascendenza adottata / che conta come un'altra (getCountedAncestrySlugs: i talenti di quell'ascendenza), salvezza scelta (Perfection's Path, recalcDefenses.ts)
    /^system\.attributes\.reach\.base$/,
    /^system\.details\.ancestry\.(?:adopted|countsAs|versatile)$/,
    /^system\.saves\.\{[^}]*\}\.rank$/,
    /^system\.build\.languages\./,
    /^system\.resources\.(?:investiture|versatileVials)\./,
    /^system\.crafting\.entries\./,
    /^inventory\.bulk\./,
    /^flags\.system\./,                                      // flag numerici/stringa letti dalle formule (buildRuleFlags)
    // Oggetti apice: letta da equipmentRules.getApexExtraModifier (Heroic: +2 o fino a +5; l'apice base +1 o fino a +4 viene da
    // `system.apex.attribute`, applyApexItem, GM Core p. 270). Solo la forma con l'attributo apice.
    /^system\.abilities\.\{item\|system\.apex\.attribute\}\.mod$/,
];

/**
 * Sources whose `<strike>-damage` override of the die or the type is checked on the real Strike (sf2ColpiStirpe.test.ts: Vicious Incisors jaws 1d6, Littlehorn Minotaur horns 1d6,
 * Fearsome Fangs over the Iruxi claw, Fang Sharpener razortooth jaws 1d8; sf2FeverishEnzymes.test.ts: void on claws and jaws). The other overrides of the same shape
 * (Breaker Surki) are read by alterStrike on the same terms. Claws of the Dragon no longer has this override: Dragon Claws does not exist in the Remaster (it became Flurry of Claws, no claws,
 * no resistance), so `fixKnownFeatRules` drops the feat's `dragon-claw-damage` DamageDice and its Resistance (decision of the user, 2026-11-24, lotto R1). Lotto H1 proved the others (h1ColpiOverride.test.ts), lotto H7 Steelhoof.
 */
const STRIKE_OVERRIDE_PROVEN: ReadonlySet<string> = new Set([
    'Vicious Incisors', 'Littlehorn Minotaur', 'Fearsome Fangs', 'Feverish Enzymes', 'Fang Sharpener',
    // Lotto H1 (h1ColpiOverride.test.ts: the line of the Strike with and without the condition)
    'Automaton Armament', 'Puncturing Horn', 'Petrified Skin', 'Energy Beam', 'Powerful Lash',
    // Lotto H7 (h7SeguitiColpi.test.ts): the hoof of the Ironhoof Centaur heritage goes from 1d6 to 1d8 with Steelhoof (the comment above was wrong: the hoof Strike exists, it comes from that heritage)
    'Steelhoof',
    // Lotto I1 (i1Colpi.test.ts): the claw of the Breaker Surki goes from 1d4 to 1d6 with the digging wedge (evolution picked with Grand Metamorphosis, switch on)
    'Breaker Surki',
]);
/**
 * Sources whose `<strike>-damage` dice (persistent or critical-only) are offered on the real Strike and never in the total (h1ColpiNaturali.test.ts, lotto H1). Channel Rot (`melee-damage`) is proven
 * by the same test but is not a `slug-` selector, so it needs no entry.
 */
const STRIKE_SLUG_DICE_PROVEN: ReadonlySet<string> = new Set([
    'Accursed Touch', 'Accursed Claws', 'Aggravating Scratch', 'Thorned Seedpod', 'Fox Arson', 'Vicious Fangs', 'Soul Bleed', 'Spectral Dagger', 'Piercing Quills',
    // Lotto H7 (h7SeguitiColpi.test.ts): the nectar Strike's persistent (1d4 acid) and splash (1d4 acid, «Splash damage» button) dice, by the pick of the feat
    'Potent Nectar',
    // Lotto I1 (i1Colpi.test.ts): Bloodletting Fangs on the dhampir's fangs, Feeding Frenzy on the werecreature's jaws (the Strike of the form: werecreatureStrikes), Kishin Rage's horns (the library effect keeps its DamageDice)
    'Bloodletting Fangs', 'Feeding Frenzy', 'Effect: Kishin Rage',
    // Lotto R4a (r4K16a.test.ts): Stonebane's 1d6 on the Stonestrike Strike of the stance, a tick the player confirms with the target (construct, earth)
    'Stonebane',
]);
/** Sources whose `override.damageType` on the unarmed Strikes (`fist-base-damage`, `strike-damage` with `unarmed`) is read on the line of the Fist and of the granted unarmed Strikes (h1ColpiOverride.test.ts) */
const UNARMED_TYPE_PROVEN: ReadonlySet<string> = new Set(['Hand of the Lich', 'Ghost Dedication']);

function damageDiceForm(o: RuleOccurrence): string | null {
    const rule = o.rule;
    if (isWeaponOwnDamageRule(rule)) {
        // A rule with no die adds dice of the Strike's own die: a weapon gets it (Piston Gauntlets), the loaded ammunition does not yet (getLoadedAmmoDamageModifiers passes no die: Magnetic Shot waits for a reader)
        const noDie = rule.key === 'DamageDice' && rule.dieSize === undefined && rule.diceSize === undefined;
        // (an item of the gear list that is not a weapon: the ammunition; `isStrikeAmmo` only knows the ones with AdjustStrike rules, Magnetic Shot has none that count)
        // The extra dice of an ammunition that H6 reads (`ammoExtraDice`: Magnetic Shot) are covered: this exception goes BEFORE the «no reader» answer below
        if (isAmmoExtraDiceRule(rule) && o.category === 'equipment' && getGear().some(g => foundrySlug(g.name) === foundrySlug(o.item) && isStrikeBoostAmmo(g))) return null;
        if (noDie && o.category === 'equipment' && !getWeapons().some(w => foundrySlug(w.name) === foundrySlug(o.item)) && getGear().some(g => foundrySlug(g.name) === foundrySlug(o.item))) return 'ammo-dice-without-die';
        return null;
    }
    const sels = selectorsOf(rule);
    if (sels.length > 0 && sels.every(s => weaponGroupDamageSelector(s) !== undefined)) return null;
    let read: unknown;
    try {
        // the REAL slug of the source: the persistent dice a dedicated module reads (PERSISTENT_READ_ELSEWHERE) are not read by the generic reader
        // A level-20 character: the number of dice of a rule that grows with the level (`match(when(btwn(@actor.level, 8, 13), 1), ...)`: Exude Demonic Corruption) is 0 at the level of an empty sheet,
        // which says nothing about whether the reader can read the formula (lotto H5)
        // Draining Strike: the number of dice is the pick of its toggle (rulesSelections.drainingStrike, 1-3: h5SpunteColpo.test.ts)
        const selections = o.item === 'Draining Strike' ? { drainingStrike: '1' } : {};
        read = readDamageDice({ rule: rule as never, source: { ...SOURCE, slug: foundrySlug(o.item) }, selections } as ActiveRule, LEVEL_20_CHARACTER, undefined, 'd6');
    } catch {
        return 'unreadable';
    }
    if (read) {
        // The dice of ONE Strike (`<strike>-damage`: `slug-<strike>-damage`) count as read only for the sources proven on the real Strike (h1ColpiNaturali.test.ts); the others have no Strike in the app (Feeding
        // Frenzy's jaws, Bloodletting Fangs) or wait for an effect (Kishin Rage's horns)
        const slugSelector = ((read as { bonusSelectors?: string[] }).bonusSelectors ?? []).find(s => s.startsWith('slug-'));
        if (slugSelector && !STRIKE_SLUG_DICE_PROVEN.has(o.item)) return `strike-slug-not-proven:${sels.join('|')}`;
        return null;
    }
    // The die or the damage type of ONE Strike a rule gives (`<strike>-damage`): alterStrike (grantedStrikeAlterations.ts), with the order and the once-only steps of Foundry
    // Only the sources proven END TO END by a test that builds the character and reads the Strike's die or type (the others stay uncovered until one does)
    if ((isStrikeOwnDamageOverride(rule) || isOwnStrikeDieOverride(rule)) && STRIKE_OVERRIDE_PROVEN.has(o.item)) return null;
    if (typeof (rule.override as { damageType?: unknown } | undefined)?.damageType === 'string' && UNARMED_TYPE_PROVEN.has(o.item)) return null;
    // Lotto I1 (i1Colpi.test.ts): the blowgun's dice with a striking rune (Guerrilla Weaponry, 2d4 over the die-less 1) and the damage type of Iris of the Sky's own Strike with its switch on (fire)
    // Kishin Rage: the horns' 1d4 electricity enters every roll of that Strike by itself while the effect is on (getAppliedDamageDice, `STRIKE_DICE_ALWAYS_ON_EFFECTS`)
    if (o.item === 'Effect: Kishin Rage') return null;
    // Gird Champion (mythic): the 1d6 of the favored weapon (ChoiceSet `godlingWeapon`) is added to that Strike's damage by getAppliedDamageDice, in the domain damage type (lotto R4a, r4K16a.test.ts)
    if (o.item === 'Gird Champion') return null;
    // Artokus's Fire: the 1d4 persistent fire on an alchemist's fire is `getBombOwnModifiers` (bombOwnDamage.ts: the bomb's persistent roll with the additive's 1d4, lotto R3b / fix QA R3)
    if (o.item === "Artokus's Fire") return null;
    // Instrument of Slaughter: the persistent bleed (two weapon dice, on a critical hit of a reaction Strike) is `getChampionCriticalDiceModifiers` (championFeatEffects.ts, championBlessings.test.ts)
    if (o.item === 'Instrument of Slaughter') return null;
    if (rule.override && (o.item === 'Guerrilla Weaponry' || o.item === 'Iris of the Sky')) return null;
    // The die of a held weapon on the generic `strike-damage` selector (Dual-Handed Assault, with its toggle): applyGenericStrikeDieOverrides (strikeData.ts)
    if (isGenericStrikeDieOverride(rule)) return null;
    // `{item|id}-inline-damage` (Pummeling Whirlpool: 11d6 from 17): featInlineDamage.ts gives the inline roll of the feat's description (`@Damage[8d6]`) the dice of the sheet's level
    // (descriptionWithLevelDamage, used by the detail and the Actions row) and writes the line in the detail; the detector asks the same question as the reader (lotto I2)
    if (o.category === 'feats' && featInlineDamageRead(rule)) return null;
    // The damage type the loaded ammunition sets (Ooze Ammunition): applyLoadedAmmo (loadedAmmo.ts)
    if (o.category === 'equipment' && getGear().some(g => foundrySlug(g.name) === foundrySlug(o.item) && isTypeOverrideAmmo(g))) return null;
    // The extra weapon dice of the loaded ammunition (Magnetic Shot: 2 / 3 / 4 more dice of the weapon's die): applyLoadedAmmo (loadedAmmo.ts), lotto H6
    if (isAmmoExtraDiceRule(rule) && o.category === 'equipment' && getGear().some(g => foundrySlug(g.name) === foundrySlug(o.item) && isStrikeBoostAmmo(g))) return null;
    // Healing Hands / Harming Hands (d10 instead of d8 on Heal / Harm): applyFontHandsDice, inside resolveSpellDamage (lotto H3)
    if (fontHandsRuleRead(rule as { override?: { dieSize?: unknown } }, foundrySlug(o.item))) return null;
    // Parallel Breakthrough: the amp numbers of the psi cantrips (psychicAmpData.ts, amp panel), the override of Ignition, Daze and Dancing Blade (lotto H3)
    if (foundrySlug(o.item) === 'parallel-breakthrough' && rule.override && ampDamageRuleRead(rule)) return null;
    if (rule.override) return 'override';
    if (rule.hasCritical) return 'hasCritical';
    if (rule.category === 'persistent' || rule.category === 'splash') return String(rule.category);
    return `selector:${sels.join('|') || '?'}`;
}

/** Categorie di item le cui GrantItem verso `equipment-srd` finiscono in inventario (non gli oggetti che concedono parti di sé: Pistol Wand). */
const GRANTING_CATEGORIES = new Set(['feats', 'heritages', 'backgrounds', 'ancestries']);

export const RULE_DETECTORS: Record<string, CoverageDetector> = {
    FlatModifier: o => {
        const bad = selectorsOf(o.rule).find(s => !flatModifierCovered(s));
        return bad ? `selector:${bad.replace(/\{[^}]*\}/g, '{}')}` : null;
    },
    ItemAlteration: o => {
        // `ac-bonus` on the armor the same source grants (Reinforced Chassis): applyGrantedArmorAlterations (grantedItems.ts)
        if (o.rule.property === 'ac-bonus' && typeof o.rule.itemId === 'string' && /^\{item\|flags\.(?:pf2e|system)\.itemGrants\./.test(o.rule.itemId)) return null;
        // Traits added or removed on a weapon Strike (lotto E1): the shared reader (grantedStrikeAlterations.ts `strikeAlterationTraits`) when the rule is one it handles, or the
        // module of the feat whose toggle is the action itself (ITEM_ALTERATION_DEDICATED_SLUGS). A rule of a feat's own action, a spell, armor or a shield is not a Strike trait: not covered.
        // The trait the loaded ammunition adds to the Strike (Magnetic Shot's deadly die): applyLoadedAmmo (loadedAmmo.ts), lotto H6
        if (isAmmoTraitRule(o.rule) && o.category === 'equipment' && getGear().some(g => foundrySlug(g.name) === foundrySlug(o.item) && isStrikeBoostAmmo(g))) return null;
        if (o.rule.property === 'traits' && itemAlterationTraitNotRead(o.rule, foundrySlug(o.item)) === null) {
            if (ITEM_ALTERATION_DEDICATED_SLUGS.has(foundrySlug(o.item))) return null;
            // The weapon the rule belongs to (Fighter's Fork, Skysunder, Chimera's Claw): only an item that IS a weapon of the catalog has a Strike to land on
            if (!itemAlterationIsOwn(o.rule) || (o.category === 'equipment' && getWeapons().some(w => foundrySlug(w.name) === foundrySlug(o.item)))) return null;
        }
        // The die of a weapon (`damage-dice-faces`, upgrade / downgrade): the die of the Fist is the hand-written list of fistStrike.ts (FIST_D6_SOURCES); the Strike a rule gives is
        // altered by its own predicate when it names it (`item:slug:`, a tag the sheet gives: alterStrike, step 1); Deadly Simplicity is clericWeapon.ts (applyDeadlySimplicityDamage)
        // The die a weapon takes outright (Guerrilla Weaponry: the blowgun's 1 becomes 1d4): strikeAlterationTraits `setFaces` (lotto I1)
        if (itemAlterationFacesOverride(o.rule) !== undefined) return null;
        if (o.rule.property === 'damage-dice-faces' && (o.rule.mode === 'upgrade' || o.rule.mode === 'downgrade')) {
            if (o.rule.itemId === FIST_ITEM_ID && o.rule.mode === 'upgrade' && FIST_D6_SOURCES.has(o.item)) return null;
            if (o.item === 'Deadly Simplicity') return null;
            // Shield Warfare: the die of the shield is applied by the shield modules (with Everstand Stance), read elsewhere
            if (FACES_READ_ELSEWHERE_SLUGS.has(foundrySlug(o.item))) return null;
            // The die of a held weapon with a toggle or a sheet condition (Grasping Reach, Shield Warfare): the shared reader (strikeAlterationTraits)
            if (itemAlterationFacesRead(o.rule, foundrySlug(o.item))) return null;
            const predicate = JSON.stringify(o.rule.predicate ?? '');
            const tag = /item:tag:([a-z0-9:-]+)/.exec(predicate)?.[1];
            if (o.rule.itemType === 'weapon' && (/item:slug:[a-z0-9-]+/.test(predicate) || (tag !== undefined && STRIKE_TAGS_GIVEN.has(tag)))) return null;
        }
        // Lotto H4 (L16): the trait of a feat's own Strike (Bestial Manifestation: deadly d6 with Bestial Brutality: alterStrike), the trait of an ACTION (Disarming Flair: bravado on
        // Disarm: actionAlterations.ts) and the damage type of a weapon (Firework Technician: the versatile vial is fire: strikeAlterationTraits, alterStrike)
        if (o.rule.property === 'traits' && o.category === 'feats' && o.rule.itemId !== undefined && itemAlterationIsOwn(o.rule) && getFeats().some(f => f.name === o.item && (f.rules ?? []).some(r => r?.key === 'Strike'))) return null;
        if (actionTraitAlterationRead(o.rule)) return null;
        if (itemAlterationDamageType(o.rule) !== undefined && /item:slug:[a-z0-9-]+/.test(JSON.stringify(o.rule.predicate ?? ''))) return null;
        // The interval of a feat's frequency (Reliable Luck: Cat's Luck once per hour): featFrequency.ts, shown in the detail of the feat (lotto F2)
        // + the uses per day (`frequency-max`) and the actions a feat's rule changes (lotto H4, L9); the source slug is for the feat's own choice atom (`dragonblood-paragon:…`)
        if ((o.rule.property === 'frequency-per' || o.rule.property === 'frequency-max') && featFrequencyNotRead(o.rule, foundrySlug(o.item)) === null) return null;
        // The rune a Strike acts as if it carried (Phantom Shroud, Lion's Shield...): the shared reader strikeAlterationRunes (grantedStrikeAlterations.ts), by max with the real one (lotto F2)
        // (the Rod of Razors' flechette takes the runes of the item itself: specificRunes.test.ts, read elsewhere)
        if (o.rule.property === 'runes-potency' || o.rule.property === 'runes-striking') {
            const reason = itemAlterationRuneNotRead(o.rule, foundrySlug(o.item));
            if (reason === null || reason === 'read-elsewhere') return null;
            // Core Cannon: the potency rune is the pick of the library effect's ChoiceSet, read from the effect (coreCannonRune.ts), lotto H6
            if (o.rule.property === 'runes-potency' && foundrySlug(o.item) === 'effect-core-cannon') return null;
            // Invoke Offense: the raw rune is one formula over the level, the errata of the library splits it in one numeric rule per grade (maelstromRivethunEffects.test.ts)
            if (o.rule.property === 'runes-striking' && foundrySlug(o.item) === 'effect-invoke-offense') return null;
        }
        // The trait or the area a spellshape of the bar gives to the spell it is cast with (Burning Spell, Widen Spell...): spellshapeEffects.ts (lotto F2)
        if (spellshapeRuleRead(o.rule)) return null;
        // The area a toggle of the situational panel widens (Overwhelming Harm: Harm at 3 actions; Folding Drums: composition emanations): spellAreaRules.ts (lotto H3)
        if (spellAreaRuleRead(o.rule, o.item)) return null;
        // The worn armor an item alters (Armored Skirt: bonus, check penalty, Dex cap, Strength, traits, category): the shared reader armorAlterations.ts (lotto H2, L7)
        if (isWornArmorAlterationRead(o.rule, o.item)) return null;
        // The shield AC, Hardness and Bulk of an item behind its own toggle (Sapling Shield, Walking Cauldron): itemToggleStats.ts, with a row in the situational panel (lotto H2, L8)
        if (isItemStatAlterationRead(o.rule, o.item)) return null;
        // The DC of the flat check that ends a persistent damage (lotto F2): persistentRecovery.ts, shown on the Persistent Damage condition of the sheet
        if (o.rule.property === 'pd-recovery-dc' && persistentRecoveryNotRead(o.rule) === null) return null;
        return `property:${String(o.rule.property ?? '?')}`;
    },
    ActiveEffectLike: o => {
        const path = typeof o.rule.path === 'string' ? o.rule.path : '';
        // Lotto F3: pareggi d'iniziativa (initiativeTiebreak.ts: Elven Instincts, Ambush Awareness, Chronoskimmer Dedication, Pilgrim's Token)
        if (path === 'system.initiative.tiebreakPriority' && INITIATIVE_TIEBREAK_DETECTED_SLUGS.has(o.id)) return null;
        if (path.startsWith('{')) return 'path:{unresolved}';
        // Scudo, Scudo di Vetro e Scudo di Fuoco: al posto dello scudo che Foundry scrive sull'attore l'errata mette `SpellShield` (+1 alla CA e numeri dello scudo
        // nella descrizione dell'effetto, effectDescribe.ts); per lo Scudo di Fuoco fissa anche il tipo della resistenza
        if (o.category === 'effects' && isShieldSpellRawPath(effectBaseName(o.item), path)) return null;
        // These raw fields are handled by the stance itself (recalcAbilitiesSkills and sheetStats).
        if (o.category === 'effects' && effectBaseName(o.item) === "Assume Earth's Mantle" && path === 'system.abilities.str.mod') return null;
        if (o.category === 'effects' && path === 'system.attributes.shield.raised'
            && ['Cenotaph Stance', "Paragon's Guard", 'Buckler Dance'].includes(effectBaseName(o.item))) return null;
        if (AEL_READ_PATHS.some(re => re.test(path))) return null;
        return `path:${path.replace(/\{[^}]*\}/g, '{}').replace(/(weapon-base-)[a-z-]+/, '$1X')}`;
    },
    GrantItem: o => {
        const uuid = typeof o.rule.uuid === 'string' ? o.rule.uuid : '';
        if (!uuid || uuid.startsWith('{') || uuid.includes('{item|')) return null;   // concessione dinamica: segue la scelta
        const pack = uuid.match(/Compendium\.pf2e\.([a-z0-9-]+)\./i)?.[1] ?? 'other';
        // oggetti concessi da talenti/patrimoni/background/ascendenze: entrano in inventario (utils/grantedItems.ts, L-K16-1)
        if (pack === 'equipment-srd' && GRANTING_CATEGORIES.has(o.category) && resolveGrantedEquipment(uuid)) return null;
        // Condizioni concesse (lotto F3): con un predicato sono lette da grantedConditions.ts (condizione derivata di getEffectiveConditions quando la scheda decide il predicato);
        // senza predicato (forma o modo che la scheda non conosce) restano promemoria, ignorate per oggetto
        if (pack === 'conditionitems') {
            // Lette (condizione derivata con la fonte) quando cambiano un numero della scheda; Quickened, Invisible, Immobilized e Persistent Damage restano promemoria
            // Un effetto che NON e' nella libreria (Enlarge, Divine Vessel: taglia, Strike, PF temporanei non ammessi) non si accende: la sua condizione non e' letta (lotto F3, a parte)
            if (o.category === 'effects' && !getEffectLibrary().some(e => e.name === effectBaseName(o.item))) return 'pack:conditionitems:effetto-non-in-libreria';
            const conditionId = getConditionSlug(uuid.replace(/^.*Item\./, '').toLowerCase().replace(/\s+/g, '-'));
            return REMINDER_ONLY_CONDITIONS.has(conditionId) ? `pack:conditionitems:promemoria:${conditionId}` : null;
        }
        // Azioni dell'avventura concesse da un talento (Iron Lung → Exhale Poison; lotto H4 L15): lette se il generatore le carica e il lettore delle azioni concesse le trova per nome
        if (pack === 'adventure-specific-actions') {
            const name = uuid.replace(/^.*\.Item\./, '');
            return getActions().some(a => a.name === name) && getActionNamesGrantedByRules([o.rule]).includes(name) ? null : `pack:${pack}`;
        }
        // talenti, incantesimi, azioni (mostrate dai talenti), privilegi di classe/ascendenza: gestiti
        return ['feats-srd', 'spells-srd', 'actionspf2e', 'classfeatures', 'ancestryfeatures', 'heritages', 'backgrounds', 'ancestries', 'classes'].includes(pack) ? null : `pack:${pack}`;
    },
    DamageDice: damageDiceForm,
    // Tiri salvezza (L-K16-3a), abilita', Percezione e Lore (L-K16-3b-1): la regola e' una spunta sul tiro e cambia l'esito mostrato
    // (degreeOfSuccess.ts, saveRollDegree.ts, checkRollDegree.ts), gli attacchi con la CA (3b-3), le condizioni sul tiro natural/delta/outcome (3b-4),
    // `all`/`check` (3b-5); `check:statistic:<abilita'>` (Rope Runner) non e' una condizione sul d20: expandStatisticRule la spezza per abilita'.
    // Non coperte: selettori senza esito con CD (incantesimi/impulsi, recupero), condizioni sul tiro non leggibili,
    // regole senza predicato o con predicato sempre vero di fonti che non sono effetti o oggetti (scartate da collectSituationalEffects)
    AdjustDegreeOfSuccess: o => {
        const selectors = selectorsOf(o.rule);
        const label = selectors.join('|') || '?';
        if (!(selectors.length > 0 && selectors.every(s => degreeRollSelector(s)))) return `reminder-only:${label}`;
        if (hasD20Condition(o.rule.predicate)) return `d20-condition:${label}`;
        const p = o.rule.predicate;
        // Effects (library) and items (equipment) with no predicate or an always-true one are applied by the roll on their own (staticDegree, 3b-2); other sources drop them
        const staticSource = o.category === 'effects' || o.category === 'equipment';
        if (p === undefined || (Array.isArray(p) && p.length === 0)) return staticSource ? null : `no-predicate:${label}`;
        if (evaluateSheetPredicate(p, buildSheetFacts(EMPTY_CHARACTER)) === 'pass') return staticSource ? null : `always-true-predicate:${label}`;
        return null;
    },
    // Lotto E3: letta dal motore generico (adjustModifierRules.ts: buff per slug, tick opzionali, penalita' delle condizioni) o scritta a mano; il resto restituisce il motivo
    AdjustModifier: o => adjustModifierForm(o),
    Aura: auraForm,
    DamageAlteration: o => {
        const prop = String(o.rule.property ?? '?');
        // Read by hand-written modules (lotto R3b): Energy Blessed's dice of Energy Emanation (dwarfEnergyEmanation.ts: max(6, level - 3)d6 in the action's text) and Elemental Wrath's type of
        // Acid Splash (elementalWrath.ts: the damage and the trait of the chosen element on the innate row); lotto R4b: Dokkaebi Fire's mental damage and traits of Ignition (same file, withDokkaebiFire)
        if (o.category === 'feats' && (foundrySlug(o.item) === 'energy-blessed' || foundrySlug(o.item) === 'elemental-wrath' || foundrySlug(o.item) === 'dokkaebi-fire')) return null;
        // The alterations of the inline roll of a feat's description (`<feat>-inline-damage`, bare `inline-damage` of the spells): covered only when descriptionWithLevelDamage applies them (lotto I2)
        const selectors = (Array.isArray(o.rule.selectors ?? o.rule.selector) ? (o.rule.selectors ?? o.rule.selector) as unknown[] : [o.rule.selectors ?? o.rule.selector]).filter((s): s is string => typeof s === 'string');
        if (o.category === 'feats' && selectors.some(s => s.endsWith('inline-damage'))) {
            // (and the feat the selector names must exist in the data: Energy Blessed alters the roll of a feat the data does not have)
            const targets = selectors.every(s => s === '{item|id}-inline-damage' || getFeats().some(f => `${foundrySlug(f.name)}-inline-damage` === s));
            return targets && featInlineAlterationRead(o.rule, featOwnOptions(o.item), foundrySlug(o.item)) ? null : 'not-read:inline-alteration';
        }
        return ['damage-type', 'dice-faces', 'dice-number'].includes(prop) ? null : `property:${prop}`;
    },
    AdjustStrike: o => {
        const property = String(o.rule.property ?? '?');
        // Lunghezza dell'incremento: una per una a mano, sorvegliate dall'audit rangeRules (rangeRules.known.ts)
        if (property === 'range-increment') return null;
        // Tratti sempre attivi dei talenti che lo dicono per intero (strikeTraitToggles.ts, PASSIVE_STRIKE_TRAITS)
        if (property === 'traits' && o.rule.predicate === undefined && PASSIVE_STRIKE_TRAITS.some(p => p.name === o.item)) return null;
        // Tratto, materiale o runa di proprieta' aggiunti a un Colpo (grantedStrikeAlterations.ts `strikeRuleProperties`; le regole che aspettano il bersaglio o un'azione
        // sono conferme manuali del pannello situazionale): letti tutti, salvo quelli che strikePropertyNotRead scarta (arma scelta a tavola, Aggiunta dello scudo, aure altrui)
        // e le regole del proprio oggetto quando l'oggetto non e' un'arma: le munizioni (Awakened shots, Ghost Ammunition) si leggono dalla munizione CARICATA nell'arma
        // (loadedAmmo.ts, scelta sulla carta del Colpo a distanza, lotto D8); un altro oggetto che non e' un'arma ne' una munizione resta fuori
        if (strikePropertyKind(o.rule) !== undefined) {
            const reason = strikePropertyNotRead(o.rule, foundrySlug(o.item));
            // Aura of Faith (Effect: Aura of Faith): the tratto holy/unholy a Strikes of OTHER creatures is the ally offer `aura:champion:aura-of-faith` of the catalog
            // (allyBuffCatalog.ts, applied on the receiver's Strikes by allyStrikeTraits.ts): covered while the entry exists (lotto D8, point 4)
            if (reason === 'read-elsewhere' && foundrySlug(o.item) === 'effect-aura-of-faith' && getAllyBuffEntry('aura:champion:aura-of-faith')) return null;
            if (reason) return `not-read:${reason}:${property}`;
            const own = definitionAtoms(o.rule).some(isOwnItemAtom);
            if (own && o.category === 'equipment' && !getWeapons().some(w => foundrySlug(w.name) === foundrySlug(o.item))) {
                return getGear().some(g => foundrySlug(g.name) === foundrySlug(o.item) && isStrikeAmmo(g)) ? null : `non-weapon-item:${property}`;
            }
            return null;
        }
        return `property:${property}`;
    },
    // Letta da grantedCritSpec.ts (talenti, patrimoni, background, ascendenze, oggetti) quando il predicato si decide da arma, livello e rank, dalla scelta
    // salvata, dallo Strike concesso e dai suoi tag, dai fatti della scheda; o e' un gruppo alternativo (Spike Launcher). Drake Rifle e Lavasoul: il danno
    // persistente e' la regola propria dell'arma (isOwnDamageCritSpecRule). Restano alla spunta manuale: Tengu (spada del giorno), Improvised Critical,
    // Secrets of Steel (tag) e Aristocratic Arms (le armi scelte non sono nel modello: la casata da sola le copre tutte)
    // L'Undersea Privateer ha la lettura dedicata (isUnderseaPrivateerCritSpecOn: spunta «sott'acqua» + abilita' dell'arma)
    // Lotto D8: Tengu (spada esercitata = scelta giornaliera di un oggetto) e Aristocratic Arms (due armi designate) si leggono da designatedItems / aristocraticArms
    CriticalSpecialization: o => (isReadableCritSpecRule(o.rule) || isOwnDamageCritSpecRule(o.rule) || (o.category === 'feats' && (o.item === 'Undersea Privateer Dedication' || o.item === 'Aristocratic Arms')) ? null : 'crit-spec:solo-spunta-manuale'),
    ActorTraits: o => {
        // Talenti, patrimoni e oggetti: i tratti entrano nei fatti self:trait:* (buildSheetFacts, actorTraits.ts); nessun effetto della libreria ha ActorTraits
        if (['feats', 'heritages', 'equipment'].includes(o.category)) return null;
        const add = JSON.stringify(o.rule.add ?? o.rule.remove ?? '');
        return /sanctification|holy|unholy|celestial|fiend/.test(add) ? null : `traits:${add.replace(/[[\]"]/g, '')}`;
    },
    TempHP: o => (o.category === 'effects' ? null : 'temphp:fuori-libreria-effetti'),
    // Fortuna / sfortuna (lotto E2): coperta se il selettore e' un tiro che mostra un d20 raddoppiabile (rollTwiceSelectors: salvezze, abilita', Percezione, Colpi,
    // attacchi di incantesimo e impulso); la regola e' una spunta sul tiro (effetti accesi, talenti, oggetti). Restano fuori l'iniziativa e i tiri di recupero.
    RollTwice: o => {
        const sels = selectorsOf(o.rule);
        const unread = sels.filter(s => rollTwiceSelectors({ selectors: [s] }).length === 0);
        return sels.length > 0 && unread.length === 0 ? null : `selector:${(unread.length ? unread : sels).join('|') || '?'}`;
    },
    // Effetti applicati solo a un tiro (lotto E2): atterrano sul bersaglio o su chi attacca il personaggio, e la scheda non modella il bersaglio ne' l'avversario.
    // Forma = chi li riceve; ogni forma nota e' ignorata con motivo in ruleCoverage.json (ignoredForms). Una forma nuova resta non coperta.
    EphemeralEffect: o => {
        const uuid = typeof o.rule.uuid === 'string' ? o.rule.uuid : '';
        if (o.rule.affects === 'origin') return 'ephemeral:origine';
        // Bersaglio fuori guardia: il +2 sul tiro per colpire e' una spunta del Colpo (strikeActionTicks.ts `offGuard`, provata da strikeActionTicks.offGuard.test.ts);
        // Dread Striker e' il promemoria sul danno di rogueManualTicks.ts. Un'altra fonte con la stessa regola resta non coperta.
        // La spunta sta sulla carta del Colpo: gli attacchi con incantesimo (`spell-attack-roll`) restano scoperti (forma propria)
        if (/\.Off-Guard$/.test(uuid)) {
            if (!OFF_GUARD_TICK_FEATS.has(o.id)) return 'ephemeral:bersaglio-fuori-guardia';
            // Lotto F3: the first-round feats are also a +2 tick on the spell attack roll (strikeActionTicks.ts getSpellOffGuardTicks); Dread Striker (target frightened) is not
            return selectorsOf(o.rule, 'selectors').includes('spell-attack-roll') && !SPELL_OFF_GUARD_TICK_FEATS.has(o.id) ? 'ephemeral:bersaglio-fuori-guardia:spell-attack-roll' : null;
        }
        if (/Effect: (?:Hunter's Aim|Uncanny Bombs|Alchemist Goggles)$/.test(uuid)) return 'ephemeral:bersaglio-copertura';
        return `ephemeral:${uuid.replace(/^.*\./, '') || '?'}`;
    },
    SubstituteRoll: o => (selectorsOf(o.rule).includes('initiative') ? null : `selector:${selectorsOf(o.rule).join('|') || '?'}`),
};

// Rules of a library effect on the weapon it picks (`{item|flags…}-damage`, `item:id:{item|flags…}`): read per Strike by weaponChoiceEffects.ts (weaponChoiceEffects.test.ts)
for (const key of ['DamageDice', 'ItemAlteration', 'AdjustStrike', 'AdjustModifier', 'RollTwice']) {
    const detector = RULE_DETECTORS[key];
    RULE_DETECTORS[key] = o => (o.category === 'effects' && isWeaponChoiceRule(o.rule as never) ? null : detector(o));
}
