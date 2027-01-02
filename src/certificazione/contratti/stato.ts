/**
 * Contratto K5 «PG speso» (docs/certificazione/contratti.md §3): il gioco avviato sopravvive a livelli, salti, ricarica e ripresa.
 *
 * Decisioni che fanno da atteso, oltre a contratti.md:
 * - «going down a level must not hand back spent slots» (decisione utente 2026-11-13, utils/dormantSlots.ts);
 * - «Builder invariant: going down a level does not heal» (utils/recalcDefenses.ts);
 * - «going down and up again must not refill the pool», e «se il talento o la Dedizione è stato tolto, nessun residuo: come un PG che non
 *   l'ha mai avuta» (utils/recalcSpells.ts, updateFocusPool): solo per questo una risorsa tolta con la sua fonte può rinascere piena;
 * - «lo stato speso sopravvive a salvataggio e cambio di livello», mai cancellare talenti o scelte per livello (docs/MAPPA-APP.md §2).
 *
 * Il massimo di una risorsa a un livello viene dal PG che non ha speso nulla, portato allo stesso livello con le stesse condizioni.
 * Quanto può restare si calcola qui dai soli numeri del PG speso, mai dai campi di parcheggio dell'app.
 */
import { getConditions, getShields } from '../../data';
import type { Character } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import { calculateCompanionStats, calculateFamiliarStats, isAnimalCompanionPet, isFamiliarPet } from '../../utils/petStats';
import { COMPANION_FIELDS, COMPANION_SOURCES } from '../../utils/companionIds';
import { resolveCompanion } from '../../utils/animalCompanion';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { saveCharacters } from '../../utils/characterStorage';
import { getEquippedShieldEntry } from '../../utils/equippedDefense';
import { COMBAT_FLEXIBILITY_SOURCE } from '../../utils/fighterCombatFlexibility';
import { innateRowKey } from '../../utils/innateRows';
import { getVersatileVialsCount } from '../../utils/investigatorMethodology';
import { hasAlchemicalSciences } from '../../utils/investigatorMethodology';
import { getVersatileVialsRemaining } from '../../utils/investigatorVials';
import { getItemGrantedSpellEntries } from '../../utils/itemGrantedSpellList';
import { getPoisonWeaponMax, getPoisonWeaponRemaining } from '../../utils/rogueDailyResources';
import { getShieldMaxHp } from '../../utils/shieldStats';
import { mulberry32 } from '../banco/seme';
import { slotCredo } from '../strati/regoleClasse';
import { apri, chiave, derivati, differenze, indice, json, livello, rimettili, slug, togli, verificaRiapertura } from '../strati/proprieta';
import type { Costruito } from '../strati/scelte';
import { senzaVolatili } from '../strati/volatili';
import { perApertura } from '../strati/volatiliJson';
import { daTalento, innatoSpendibile, spendi } from './spendi';

export { spendi };
export interface EsitoContratto { errori: string[]; provati: Record<string, number> }

type Campo = keyof Character;
type Magia = NonNullable<Character['spellcasting']>;

/** Decisioni del giocatore: identiche a ogni livello. */
const DECISIONI = ['name', 'player', 'ancestryId', 'heritageId', 'ancestrySize', 'heritageChoice', 'heritageChoices', 'heritageGrantPicks',
    'backgroundChoices', 'classSkillChoice', 'secondaryClassSkillChoice', 'deitySkillChoice', 'backgroundSkillChoice', 'psychicSubconsciousMind',
    'abpSkillChoices', 'heritageSkillChoice', 'backgroundLoreChoice', 'chosenLanguages', 'backgroundId', 'backgroundChoice', 'classId',
    'eidolonTradition', 'classSpecializationId', 'kineticistGateMode', 'bespellStrikesType', 'sorcererExemplar', 'kineticistJunctions',
    'secondaryClassId', 'secondaryClassSpecializationId', 'deityId', 'abilityBoosts', 'abilityBaseScores', 'alternateAncestryBoosts',
    'voluntaryFlaws', 'manualSkillTraining', 'initiativeSkill', 'initiativeContext', 'initiativeRequirementsMet', 'initiativeUseBattlePlan',
    'classKeyAbility', 'fighterWeaponGroup', 'fighterWeaponLegendGroup', 'fighterWarriorOfLegend', 'fighterFlexibility', 'monkPathToPerfection', 'feats', 'skillIncreases',
    'extraAbilityIncreases', 'extraFeatSlots', 'extraSkillIncreases', 'extraSkillIncreaseChoices', 'intBonusSkills', 'receivedSessionGiftIds', 'sessionGiftCredits',
    'variantRules', 'formulas', 'previousAlchemicalCraftingFormulas', 'crafting', 'tactics', 'commanderBanner', 'cryHavocSquadmates', 'spellbook',
    'barbarianInstinctChoice', 'oracleChoices', 'clericDomains', 'divineFontChoice', 'sanctification', 'championDevotionChoice', 'monkQiTradition',
    'inventorModifications', 'inventorWeaponChoices', 'arcaneCascadeDamageType', 'magusStandbySpell', 'magusCaptureMagic', 'wizardArcaneSchool',
    'wizardElement', 'wizardRootedBranch', 'wizardArcaneThesis', 'wizardSpellbook', 'wizardUmtSpell', 'wizardDailySpellshape', 'witchHexSpell',
    'witchPatron', 'witchArmaments', 'exemplarEpithets', 'psychicParallelBreakthrough', 'psychicConsciousMind', 'thaumaturgeImplements',
    'investigatorMethodology', 'empiricismSkill', 'esoterica', 'pistoleroSkill', 'mastermindSkill', 'oracleMysteryLore', 'eldritchTricksterArchetype',
    'alchemistFieldFormulas', 'investigatorFormulas', 'druidOrder', 'druidVoiceOfNature', 'druidVerdantWeapon', 'rangerManifoldEdge',
    'rangerAnimalStrengthWeapon', 'swashbucklerStylishTricks', 'notes', 'biography', 'sacredFormWeapon', 'qiSpellDamageType', 'customBuffs',
] as const satisfies readonly Campo[];

/** Stato che `spendi` cambia, se il PG lo possiede: identico a ogni livello. */
export const SPESI = ['heroPoints', 'xp', 'currency', 'conditions', 'buffs', 'activeEffects', 'tempHpFromEffect', 'activeRage', 'rageTempHpLock',
    'rageHealingRounds',
    'shieldState', 'rogueDebilitations', 'roguePoisonWeaponUsed', 'roguePoisonWeaponApplied', 'rogueStratagemAllies', 'rogueStratagemUsed',
    'spellshapeUses', 'armedSpellshape', 'castSpellshape', 'castSpellshapeSpell', 'investigatorVials', 'oracleCurse',
    'criticalDeck', 'pendingSale',
] as const satisfies readonly Campo[];

/** Stato con un massimo che segue il livello, o su voci che si spengono sotto la propria fonte: lo legge `risorse`. */
type ConMassimo = 'hitPoints' | 'spellcasting' | 'customResources' | 'pets' | 'equipment' | 'rangerCompanion' | 'druidCompanion'
    | 'commanderCompanion' | 'championCompanion' | 'dormantStudiousCapacity' | 'dormantResources';

/** Stato che `spendi` non cambia, con il motivo. Se il PG lo possiede resta comunque nel confronto a ogni livello. */
export const FUORI = {
    'Interruttori, posizioni, forme e bersagli: sono accesi, non spesi. Li rappresenta un effetto attivo della biblioteca.': [
        'activeToggles', 'pausedBuffs', 'minionStates', 'suspendedAuras', 'manualAllyOffers', 'activeConditionalDamage', 'companionSupport',
        'conditionPenaltyRelief', 'activeFighterStance', 'activeMagusStance', 'activeMonkStance', 'manualBattleForm', 'battleForm', 'crackShotInstanceId',
        'rangerHuntPrey', 'swashbucklerPanache', 'investigatorDeviseStratagem', 'investigatorPursueALead', 'guardianTaunt', 'spellModification'],
    'Il comando compare solo con una classe che i piani non costruiscono, o con un talento che non prendono (delle altre classi hanno solo le Dedizioni).': [
        'immortalTechniquesUsed', 'persistentMutagenUsed', 'mutagenTempHpLock', 'mutagenVials', 'mutagenBlazing', 'stealDeathUses',
        'barbarianBreathUsed', 'fighterReactionsUsed', 'mindWeaponHealingUsed', 'championData', 'toughToKillUsed',
        'guardianEverReadyUsed', 'inventorConstruct', 'wizardArmedSpellshape', 'wizardSpellBlending', 'wizardBondConservation', 'arrivalReminder',
        'wizardSpellshapeReminder', 'wizardStaffNexus', 'wizardSpellSubstitution', 'witchHexCasting', 'witchCauldron', 'commanderTactics',
        'usedTactics', 'runesmithData', 'exemplarIkons', 'necromancerData', 'animistApparitions', 'magusHybridStudy', 'magusSpellstrike',
        'eldritchShot', 'psychicUnleashPsyche', 'psychicAmpTracking', 'thaumaturgeEsoterica', 'druidArmedSpellshape', 'armedSpellshapeDamage',
        'druidWildShape'],
    'Serve una munizione speciale nell’inventario: i copioni non comprano nulla.': ['loadedAmmo'],
    'Orario reale dell’ultimo riposo: il comando legge l’orologio, nessun valore si ricava dal seme senza riscriverlo.': ['restCooldowns'],
    'Lo scrive solo la sessione, quando il GM svuota l’iniziativa (`useTurnEffects`): i copioni non entrano in una sessione.': ['lastInitiativeClear'],
    'Segno di migrazione: vero nelle schede nuove e dopo la prima apertura delle vecchie (`adoptLegacyBackgroundGrant`), poi non cambia più.': [
        'customBackgroundGrantMigrated'],
    'Nessun componente chiama un comando che lo scriva.': ['dailyFeatUses', 'clericFocusPool', 'witchFocusPool', 'monkKiPool'],
} as const satisfies Record<string, readonly Campo[]>;

/** Ricostruiti dal ricalcolo, o identificativi e date: contano nel confronto fra due strade e nel ritorno, non fra due livelli. */
type Derivati = 'id' | 'createdAt' | 'updatedAt' | 'level' | 'unassignedLanguageSlots' | 'masterSummonerRank' | 'secondarySpellcasting'
    | 'archetypeDedications' | 'abilityScores' | 'skills' | 'saves' | 'perception' | 'initiativePreparedTotal' | 'armorClass' | 'speed'
    | 'weaponProficiencies' | 'armorProficiencies' | 'classDCs' | 'classDCProficiency' | 'spellcastingFromFeats' | 'equippedArmor' | 'equippedShield'
    | 'equippedArmorInstanceId' | 'equippedShieldInstanceId' | 'encumberedByBulk' | 'resistances' | 'immunities' | 'weaknesses' | 'fastHealing'
    | 'regeneration' | 'gunslingerArchetype' | 'swashbucklerArchetype' | 'psychicArchetype' | 'thaumaturgeArchetype' | 'werecreatureArchetype'
    | 'senses' | 'senseDetails' | 'conditionalSpeeds' | 'grantedItemLedger' | 'languages' | 'generalStats' | 'shieldHpBlessing';
type Dichiarati = Derivati | ConMassimo | (typeof DECISIONI | typeof SPESI | (typeof FUORI)[keyof typeof FUORI])[number];
// Un campo nuovo di Character, o uno tolto, ferma `tsc -b` finché non è dichiarato qui.
const elencoCompleto: [Exclude<Campo, Dichiarati>, Exclude<Dichiarati, Campo>] extends [never, never] ? true
    : [Exclude<Campo, Dichiarati>, Exclude<Dichiarati, Campo>] = true;
void elencoCompleto;

/** Lo stesso per il blocco degli incantesimi: ciò che si spende, il parcheggio dell'app e il resto (decisioni e derivati). */
type MagiaSpesa = 'spellSlots' | 'restrictedSlots' | 'archetypeEntry' | 'archetypeEntries' | 'apparitionEntry' | 'focusPool' | 'innateSpells'
    | 'preparedSlots' | 'lastPreparedSlots';
type MagiaParcheggio = 'dormantSlotsUsed' | 'dormantSlotsFor' | 'dormantRestrictedUsed' | 'dormantArchetypeEntries' | 'dormantInnateSpells' | 'focusSpentSources'
    | 'withdrawnCurriculum'; // Formule ritirate ancora pronte, da ricontrollare al riposo.
type MagiaNonSpesa = 'builtForClassId' | 'tradition' | 'spellcastingType' | 'keyAbility' | 'proficiency' | 'knownSpells' | 'preparedSpells'
    | 'focusSpells' | 'archetypeFocusSpells' | 'devotionFocusSpells' | 'grantedSpells' | 'itemGrantedSpells' | 'rituals' | 'reanimatorRitual'
    | 'customFocusSpells' | 'heightenedSpells' | 'spellRanks' | 'signatureSpells' | 'archetypeCasting' | 'archetypeBaseline' | 'classFocusSpells' | 'classRituals'
    | 'blendedCantrips'; // Derivato dagli slot effettivamente scambiati con Fusione di Incantesimi.
const magiaCompleta: [Exclude<keyof Magia, MagiaSpesa | MagiaParcheggio | MagiaNonSpesa>] extends [never] ? true : never = true;
void magiaCompleta;

const FISSI: readonly Campo[] = [...DECISIONI, ...SPESI, ...Object.values(FUORI).flat()];

/** PC 195–198. Le risposte restano anche sotto soglia, la riga derivata
 * esiste solo con gli slot del rango. Non dedurre la fonte da una data. */
export function libroComune(libro: NonNullable<Character['wizardSpellbook']>, livello: number, altro: number) {
    if (altro >= livello || !libro.curriculum) return libro;
    const { picks } = libro.curriculum;
    const visti = new Set<string>();
    const spells = libro.spells.filter(e => {
        const k = e.curriculumSlot;
        if (!k || e.source !== 'curriculum' || e.schoolGrantId || picks[k] !== e.spellId
            || e.rank <= Math.ceil(altro / 2) || e.rank > Math.min(9, Math.ceil(livello / 2))
            || k !== 'wizard-curriculum-' + e.rank + '-0' || visti.has(k)) return true;
        visti.add(k);
        return false;
    });
    return { ...libro, spells };
}
/**
 * I campi che non dipendono dal livello, con i PF temporanei. Un campo assente vale come uno vuoto. I bonus `automatici` (Improvvisazione)
 * li scrive il ricalcolo con il valore del livello: contano nel confronto a pari livello, non fra due livelli. Lo stesso vale per i PF dello
 * scudo, che con Scudo Benedetto seguono il massimo del livello (danno sospeso compreso): fra due livelli li confronta `risorse`.
 */
function fissi(c: Character, automatici: Set<string>, altroLivello = 20) {
    const pg = senzaVolatili({ ...c, buffs: c.buffs.filter(b => !automatici.has(b.id)) }) as Partial<Character>;
    if (pg.wizardSpellbook) pg.wizardSpellbook = libroComune(pg.wizardSpellbook, c.level, altroLivello);
    // Il posto è una decisione che deve restare anche sotto soglia. La copia derivata in feats
    // è presente solo al livello che la concede. Un'eventuale copia rimasta in basso è un errore.
    if (c.level > altroLivello) pg.feats = pg.feats?.filter(f =>
        f.grantedBy !== COMBAT_FLEXIBILITY_SOURCE || f.level <= altroLivello
        || !c.fighterFlexibility?.temporaryFeats.some(t => t.featId && slug(t.featId) === slug(f.featId)));
    if (pg.shieldState) {
        const { currentHp: _pf, dormantShieldDamage: _sospeso, ...scudo } = pg.shieldState;
        pg.shieldState = scudo as Character['shieldState'];
    }
    const vuoto = (v: unknown) => v === undefined || v === null || (Array.isArray(v) && !v.length);
    return Object.fromEntries([...FISSI.filter(k => !vuoto(pg[k])).map(k => [k, pg[k]]), ['temporanei', pg.hitPoints?.temporary]]);
}

type Percorso = (string | number)[];
interface Risorsa { max: number; rimasti: number; percorsi: Percorso[] }
/**
 * Il tipo di risorsa precede la barra. Il resto identifica la singola voce, e nella chiave del rilievo non entra. Fanno eccezione le
 * risorse dei talenti: ognuna ha il proprio passo del ricalcolo, quindi la propria causa.
 */
const tipo = (k: string) => k.startsWith('risorse/') ? k : k.split('/')[0];

/** Tutto ciò che ha un massimo, letto come lo mostra la scheda. */
export function risorse(c: Character): Map<string, Risorsa> {
    const r = new Map<string, Risorsa>();
    const metti = (k: string, max: number, rimasti: number, ...percorsi: Percorso[]) => {
        if (r.has(k)) throw new Error('Risorsa doppia ' + k);
        r.set(k, { max, rimasti, percorsi });
    };
    metti('PF', c.hitPoints.max, c.hitPoints.current, ['hitPoints', 'current'], ['hitPoints', 'dormantCurrent']);
    const scudo = c.shieldState && getShields().find(s => s.id === c.equippedShield);
    if (scudo) metti('PF scudo', getShieldMaxHp(c, scudo, getEquippedShieldEntry(c)), c.shieldState!.currentHp,
        ['shieldState', 'currentHp'], ['shieldState', 'dormantShieldDamage']);
    const m = c.spellcasting;
    const slot = (k: string, slots: Magia['spellSlots'], ...via: Percorso) => {
        for (const [rango, s] of Object.entries(slots)) if (s.max) metti(k + '/' + rango, s.max, s.max - s.used, [...via, rango, 'used']);
    };
    if (m) {
        slot('slot', m.spellSlots, 'spellcasting', 'spellSlots');
        if (m.archetypeEntry) slot('slot archetipo/' + m.archetypeEntry.archetypeSlug, m.archetypeEntry.spellSlots, 'spellcasting', 'archetypeEntry', 'spellSlots');
        for (const [i, e] of (m.archetypeEntries ?? []).entries()) slot('slot archetipo/' + e.archetypeSlug, e.spellSlots, 'spellcasting', 'archetypeEntries', i, 'spellSlots');
        if (m.apparitionEntry) slot('slot apparizione', m.apparitionEntry.spellSlots, 'spellcasting', 'apparitionEntry', 'spellSlots');
        // Il rango di uno slot ristretto segue il livello: l'identità è la fonte, e il posto fra quelli della stessa fonte.
        const viste = new Map<string, number>();
        for (const [i, s] of (m.restrictedSlots ?? []).entries()) {
            const n = viste.get(s.source) ?? 0;
            viste.set(s.source, n + 1);
            if (s.max) metti('slot ristretti/' + s.source + '/' + n, s.max, s.max - s.used, ['spellcasting', 'restrictedSlots', i, 'used']);
        }
        if (m.focusPool?.max) metti('focalizzazione', m.focusPool.max, m.focusPool.current,
            ...['current', 'dormantCurrent', 'dormantMax', 'spentBeyondMax'].map(k => ['spellcasting', 'focusPool', k]));
        for (const [i, s] of (m.innateSpells ?? []).entries()) {
            if (innatoSpendibile(s)) metti('innati/' + innateRowKey(s), s.maxUses, s.uses, ['spellcasting', 'innateSpells', i, 'uses']);
        }
    }
    for (const [i, x] of (c.customResources ?? []).entries()) metti('risorse/' + x.id, x.max, x.current, ['customResources', i, 'current']);
    if (getPoisonWeaponMax(c)) metti('veleni', getPoisonWeaponMax(c), getPoisonWeaponRemaining(c), ['roguePoisonWeaponUsed']);
    if (hasAlchemicalSciences(c)) metti('fiale', getVersatileVialsCount(c), getVersatileVialsRemaining(c), ['investigatorVials', 'used']);
    for (const e of getItemGrantedSpellEntries(c)) {
        if (e.castItemKey && e.maxCasts && e.maxCasts < 999) metti('oggetti/' + [e.castItemKey, e.spellId, e.useKey].join('/'), e.maxCasts, e.castsLeft ?? 0);
    }
    for (const fonte of COMPANION_SOURCES) {
        const pf = resolveCompanion(c, fonte)?.hitPoints;
        if (pf) metti('PF compagno/' + fonte, pf.max, pf.current, [COMPANION_FIELDS[fonte], 'hitPoints', 'current']);
    }
    for (const [i, p] of (c.pets ?? []).entries()) {
        const pf = isFamiliarPet(p) ? calculateFamiliarStats(p, c).hitPoints
            : isAnimalCompanionPet(p) && !p.data.classSource ? calculateCompanionStats(p, c)?.hitPoints : undefined;
        if (pf) metti('PF compagno/pet ' + i, pf.max, pf.current, ['pets', i, 'data', 'hitPoints', 'current']);
    }
    return r;
}

/** Gli usi di `atteso` scritti in una copia di `trovato`: isola una risorsa già segnalata dal resto del confronto. */
function riallinea(atteso: Character, trovato: Character, chiavi: string[]) {
    const copia = json(trovato), da = risorse(atteso), a = risorse(trovato);
    for (const k of chiavi) for (const [n, via] of a.get(k)!.percorsi.entries()) {
        type Nodo = Record<string | number, unknown>;
        const leggi = (radice: unknown, passi: Percorso) => passi.reduce<unknown>((x, p) => (x as Nodo | undefined)?.[p], radice);
        const valore = leggi(atteso, da.get(k)!.percorsi[n]);
        const nodo = leggi(copia, via.slice(0, -1)) as Nodo;
        if (valore === undefined) delete nodo[via[via.length - 1]];
        else nodo[via[via.length - 1]] = valore;
    }
    return copia;
}

/** Quattro liste facoltative degli incantesimi nascono vuote alla prima apertura: assenti e vuote sono la stessa cosa (`perApertura`). */
const dato = (c: Character) => {
    const pg = perApertura(c, slug);
    // Una risorsa di classe che torna si accoda all'elenco: la voce è la sua, conta il contenuto.
    return { ...pg, customResources: [...pg.customResources ?? []].sort((a, b) => a.id < b.id ? -1 : 1) };
};
function senzaParcheggio(c: ReturnType<typeof dato>) {
    const { dormantCurrent: _pf, ...hitPoints } = c.hitPoints;
    const m = c.spellcasting;
    if (!m) return { ...c, hitPoints };
    const { dormantSlotsUsed: _s, dormantSlotsFor: _f, dormantRestrictedUsed: _r, dormantArchetypeEntries: _v, focusSpentSources: _p, focusPool, ...resto } = m;
    const voce = (e: NonNullable<Magia['archetypeEntry']>) => {
        const { dormantSlotsUsed: _d, ...altro } = e;
        return altro;
    };
    return { ...c, hitPoints, spellcasting: { ...resto, ...(focusPool && { focusPool: { current: focusPool.current, max: focusPool.max } }),
        ...(m.archetypeEntry && { archetypeEntry: voce(m.archetypeEntry) }), ...(m.archetypeEntries && { archetypeEntries: m.archetypeEntries.map(voce) }),
        ...(m.apparitionEntry && { apparitionEntry: voce(m.apparitionEntry) }) } };
}

/** Percorso senza posizioni né nomi di voci: la chiave del rilievo resta la stessa per ogni PG e per ogni livello. */
const generico = (percorso: string) => percorso.replace(/(^|\.)\d+(?=\.|$)/g, '$1*');

type Prova = 'livelli' | 'salti' | 'ricarica' | 'ripresa';
/** `salita` e `ritorno` sono i salti di chi ha speso a un livello più basso: strade diverse, quindi chiavi diverse. */
type Gesto = Prova | 'salita' | 'ritorno';
/** Un punto della strada fatta: il livello, il massimo dei PF che il PG vi ha, con le stesse condizioni, e quello della focalizzazione. */
interface Tappa { l: number; max: number; punti: number }

export async function pgSpeso(costruito: Costruito, seme: number): Promise<EsitoContratto> {
    const provati: Record<Prova, number> = { livelli: 0, salti: 0, ricarica: 0, ripresa: 0 };
    const errori = new Set<string>();
    const pg = apri(costruito.livelli[19]);
    const grezzo = spendi(pg, seme);
    const salvato = salva(json(grezzo));
    const speso = apri(salvato);
    const segnala = (gesto: Gesto | 'spesa' | '', voce: string, dettaglio: string) => {
        const k = (gesto && gesto + ' ') + voce;
        if (!errori.has(k)) console.warn('K5', pg.name, 'seme', seme, k, '·', dettaglio);
        errori.add(k);
    };
    const vuoto = createEmptyCharacter();
    const manca = (r: Map<string, Risorsa>, da: Character) => new Set([...risorse(da).keys()].filter(k => !r.has(k)));

    console.warn('K5', pg.name, 'seme', seme, 'risorse', [...new Set([...risorse(speso).keys()].map(tipo))].join(', '), '· effetto',
        speso.activeEffects?.map(e => e.effectId).join() || 'nessuno', '· stato fuori da spendi',
        Object.values(FUORI).flat().filter(k => JSON.stringify(speso[k] ?? []) !== JSON.stringify(vuoto[k] ?? [])).join() || 'nessuno');
    // Una risorsa che `spendi` non ha toccato renderebbe vuoto tutto il resto.
    for (const [k, r] of risorse(speso)) {
        if (r.rimasti >= r.max) segnala('spesa', tipo(k) + ' non spesa', k + ' ' + r.rimasti + '/' + r.max);
    }

    /**
     * Il punto della `strada` in cui l'app perde le ferite, se c'è:
     * - il solo Risucchiato (livello × valore, Player Core) taglia i PF, che superano il massimo ridotto e non quello intero;
     * - i PF rimasti sono pari al massimo di una tappa, e il PG sembra illeso.
     * Dopo un taglio oltre il massimo intero i PF sono messi da parte: finché ci restano, guarirli è un altro difetto.
     */
    function causaCura(pf: number, strada: Tappa[]) {
        let daParte = false;
        for (const { l, max } of strada) {
            if (pf === max) return 'PF curati al massimo esatto';
            if (!daParte && pf > max && pf <= max + l * risucchiato) return 'PF curati con Risucchiato';
            daParte = pf > max;
        }
    }
    const tappe = (livelli: number[]): Tappa[] => livelli.map(l => ({ l, max: intatto(l).get('PF')!.max, punti: intatto(l).get('focalizzazione')?.max ?? 0 }));

    /**
     * Scendendo l'app toglie dalla riserva prima i punti spesi, e solo dopo quelli disponibili; risalendo rimette prima quelli spesi: dopo una
     * tappa con meno punti, a metà strada ne risultano spesi di più (2/3, 2/2, 1/1 e poi 1/2). Vale solo per quel numero esatto, a chi scendendo ne aveva `attesi`.
     */
    function giaSpesi(r: Risorsa, attesi: number, partenza: number, strada: Tappa[]) {
        const iniziale = risorse(speso).get('focalizzazione');
        const basso = Math.min(...strada.map(t => t.punti).filter(n => n > 0));
        return iniziale?.rimasti === partenza && basso < r.max && attesi === Math.min(r.max, partenza)
            && r.rimasti === Math.max(Math.min(partenza, basso), r.max - (iniziale.max - partenza));
    }

    /**
     * `assenti`: le risorse che sulla strada fatta sono sparite almeno una volta. Rinascere piene è una causa a sé, e così le due cure dei
     * PF (una chiave sola per ogni gesto: il punto perso è lo stesso), la focalizzazione che risalendo trova punti già spesi (anche qui una
     * chiave sola) e quella che tornando in basso perde il conto dei punti spesi lì. `partenza`: gli usi rimasti prima della `strada`, che
     * elenca le tappe attraversate fino a quella di `r`.
     */
    function scarto(gesto: Gesto, k: string, r: Risorsa, min: number, max: number, assenti: Set<string>, dove: string, partenza?: number,
        strada: Tappa[] = []) {
        if (r.rimasti >= min && r.rimasti <= max) return;
        const pieno = r.rimasti === r.max;
        const causa = partenza === undefined ? undefined : k === 'PF' && pieno && r.rimasti > max ? causaCura(partenza, strada)
            : k === 'focalizzazione' && min === max && r.rimasti < min && giaSpesi(r, min, partenza, strada) ? 'focalizzazione già spesa risalendo' : undefined;
        if (causa) {
            segnala('', causa, gesto + ' ' + dove + ' ' + r.rimasti + '/' + r.max + ' attesi ' + max);
            return;
        }
        const come = r.rimasti < min ? 'usi tolti' : pieno && assenti.has(k) ? 'rinascono dopo l’assenza'
            : gesto === 'ritorno' && k === 'focalizzazione' && partenza !== undefined && r.rimasti === Math.min(r.max, partenza) ? 'solo tagliata al massimo'
            : 'usi regalati';
        segnala(gesto, tipo(k) + ' ' + come, dove + ' ' + k + ' ' + r.rimasti + '/' + r.max + ' attesi ' + min + (min === max ? '' : '-' + max));
    }

    /** Lo stesso livello raggiunto per un'altra strada: stato e derivati identici. */
    function uguale(gesto: Gesto, dove: string, atteso: Character, trovato: Character, assenti = new Set<string>(), strada: number[] = [], da = speso) {
        const a = risorse(atteso), t = risorse(trovato);
        const diverse = [...a.keys()].filter(k => t.has(k) && t.get(k)!.rimasti !== a.get(k)!.rimasti);
        if (diverse.length) {
            const partenza = risorse(da);
            for (const k of diverse) scarto(gesto, k, t.get(k)!, a.get(k)!.rimasti, a.get(k)!.rimasti, assenti, dove, partenza.get(k)?.rimasti, tappe(strada));
        }
        const pari = diverse.length ? riallinea(atteso, trovato, diverse) : trovato;
        // Il parcheggio dell'app non si vede: a metà strada conta ciò che ne esce al ritorno, dove invece un residuo è un rilievo.
        const forma = atteso === speso ? dato : (x: Character) => senzaParcheggio(dato(x));
        for (const d of differenze(forma(atteso), forma(pari))) segnala(gesto, generico(d), dove + ' ' + d);
        for (const d of differenze(derivati(atteso), derivati(pari), 'derivati')) segnala(gesto, generico(d), dove + ' ' + d);
    }

    const automatici = new Set(Array.from({ length: 20 }, (_, i) => livello(pg, i + 1)).flatMap(x => x.buffs.map(b => b.id)));
    const variabili = new Set([...automatici, ...speso.buffs.filter(daTalento).map(b => b.id)]);
    const neutro = json({ ...pg, conditions: speso.conditions, activeEffects: speso.activeEffects, buffs: speso.buffs, activeRage: speso.activeRage });
    const risucchiato = speso.conditions.find(x => x.id === getConditions().find(y => y.name === 'Drained')!.id)?.value ?? 0;
    const intatti = new Map<number, Map<string, Risorsa>>();
    const intatto = (l: number) => {
        if (!intatti.has(l)) intatti.set(l, risorse(livello(neutro, l)));
        return intatti.get(l)!;
    };
    // Ciò che si perde a ogni salvataggio o a ogni apertura mancherebbe da tutte e due le parti dei confronti che seguono.
    for (const d of differenze(fissi(grezzo, automatici), fissi(salvato, automatici))) segnala('spesa', generico(d) + ' persa al salvataggio', d);
    for (const [k, r] of risorse(grezzo)) {
        const s = risorse(salvato).get(k);
        if (s?.rimasti !== r.rimasti) segnala('spesa', tipo(k) + ' persa al salvataggio', k + ' ' + s?.rimasti + ' attesi ' + r.rimasti);
    }
    uguale('ricarica', 'prima riapertura', salvato, speso);

    /** Coerenza a un livello rispetto al PG speso di partenza. */
    function coerente(gesto: Gesto, c: Character, partenza: Character, strada: number[], assenti = new Set<string>()) {
        const dove = 'L' + partenza.level + '-L' + c.level;
        const r = risorse(c), iniziali = risorse(partenza), massimi = intatto(c.level);
        for (const k of new Set([...r.keys(), ...massimi.keys()])) {
            // La risorsa scritta a mano nasce con la spesa e resta sempre.
            const max = k === 'risorse/banco-risorsa' ? 3 : massimi.get(k)?.max;
            if (r.get(k)?.max !== max) segnala(gesto, tipo(k) + ' massimo di un altro stato', dove + ' ' + k + ' ' + r.get(k)?.max + ' atteso ' + max);
        }
        for (const [k, x] of r) {
            if (x.rimasti < 0 || x.rimasti > x.max || !Number.isInteger(x.rimasti)) {
                segnala(gesto, tipo(k) + ' fuori dai limiti', dove + ' ' + k + ' ' + x.rimasti + '/' + x.max);
                continue;
            }
            const i = iniziali.get(k);
            if (!i) continue;
            const spesi = i.max - i.rimasti, cresciuti = Math.max(0, x.max - i.max);
            scarto(gesto, k, x, Math.max(0, Math.min(x.max - spesi, i.rimasti)), Math.min(x.max, i.rimasti + cresciuti), assenti, dove, i.rimasti, tappe(strada));
        }
        for (const d of differenze(fissi(partenza, variabili, c.level), fissi(c, variabili, partenza.level))) segnala(gesto, generico(d) + ' cambia col livello', dove + ' ' + d);
    }

    // Livelli: giù di uno alla volta e poi su.
    const scesi: Character[] = [];
    scesi[20] = speso;
    /** I livelli attraversati scendendo da 20 a `l` di uno alla volta. */
    const discesa = (l: number) => Array.from({ length: 20 - l }, (_, i) => 19 - i);
    for (let l = 19; l > 0; l--) {
        scesi[l] = livello(scesi[l + 1], l);
        coerente('livelli', scesi[l], speso, discesa(l));
        provati.livelli++;
    }
    let c = scesi[1];
    const perse = manca(risorse(c), speso);
    const strada = discesa(1);
    for (let l = 2; l <= 20; l++) {
        c = livello(c, l);
        strada.push(l);
        coerente('livelli', c, speso, strada, perse);
        uguale('livelli', 'risalito L' + l, scesi[l], c, perse, strada);
        for (const k of manca(risorse(c), speso)) perse.add(k);
        provati.livelli++;
    }

    // Salti: 20 → l → 20 per ogni livello, poi un giro solo che li tocca tutti in un ordine tratto dal seme.
    for (let l = 1; l < 20; l++) {
        const giu = livello(speso, l);
        uguale('salti', 'L20-L' + l, scesi[l], giu, new Set(), [l]);
        uguale('salti', 'L20-L' + l + '-L20', speso, livello(giu, 20), manca(risorse(giu), speso), [l, 20]);
        provati.salti += 2;
        // Il bordo: a 20 restano tanti PF quanti sono al massimo del livello basso. Altrove capiterebbe solo per caso.
        const { max } = intatto(l).get('PF')!;
        if (max >= speso.hitPoints.max) continue;
        const pari = salva({ ...speso, hitPoints: { ...speso.hitPoints, current: max } });
        scarto('salti', 'PF', risorse(livello(livello(pari, l), 20)).get('PF')!, max, max, new Set(), 'al bordo L20-L' + l + '-L20', max, tappe([l, 20]));
        provati.salti++;
    }
    const sorte = mulberry32(seme);
    const giro = Array.from({ length: 19 }, (_, i) => ({ l: i + 1, k: sorte() })).sort((a, b) => a.k - b.k).map(x => x.l);
    c = speso;
    const sparite = new Set<string>();
    for (const [i, l] of [...giro, 20].entries()) {
        c = livello(c, l);
        uguale('salti', 'giro ' + giro.join(',') + ' L' + l, scesi[l], c, sparite, [...giro, 20].slice(0, i + 1));
        for (const k of manca(risorse(c), speso)) sparite.add(k);
        provati.salti++;
    }
    // Speso a un livello più basso: salire non regala e non toglie, tornare giù restituisce lo stesso stato.
    for (let l = 1; l < 20; l++) {
        const basso = spendi(livello(pg, l), seme);
        const alto = livello(basso, 20);
        const r = risorse(alto);
        const credo = pg.classSpecializationId === 'doctrine_battle_creed';
        const iniziali = risorse(basso);
        if (credo) for (const [lv, valori] of [[l, iniziali], [20, r]] as const) {
            for (let rango = 1; rango <= 9; rango++) {
                if ((valori.get('slot/' + rango)?.max ?? 0) !== slotCredo(lv, rango))
                    segnala('salita', 'slot Credo errati', 'L' + lv + ' rango ' + rango);
            }
        }
        for (const [k, i] of iniziali) {
            const x = r.get(k);
            if (credo && /^slot\/[1-9]$/.test(k) && !slotCredo(20, Number(k.slice(5)))) continue;
            if (!x) segnala('salita', tipo(k) + ' persa', 'speso a L' + l + ' ' + k);
            else scarto('salita', k, x, Math.min(i.rimasti, x.max), Math.min(x.max, i.rimasti + Math.max(0, x.max - i.max)), new Set(), 'speso a L' + l + '-L20');
        }
        for (const d of differenze(fissi(basso, variabili), fissi(alto, variabili, basso.level))) segnala('salita', generico(d) + ' cambia col livello', 'speso a L' + l + '-L20 ' + d);
        uguale('ritorno', 'speso a L' + l + '-L20-L' + l, basso, livello(alto, l), new Set(), [l], alto);
        provati.salti += 2;
    }

    // Ricarica: a ogni livello salvataggio, riapertura, esportazione e importazione, poi ritorno a 20.
    for (let l = 1; l <= 20; l++) {
        const aperto = apri(scesi[l]);
        uguale('ricarica', 'riaperto a L' + l, scesi[l], aperto);
        for (const d of differenze(dato(scesi[l]), dato(aperto))) segnala('ricarica', generico(d), 'riaperto a L' + l + ' ' + d);
        // L'archivio riparte da un solo PG: l'importazione ne aggiunge uno.
        if (!saveCharacters([aperto], { immediate: true }).ok) throw new Error('Salvataggio fallito');
        for (const e of await verificaRiapertura(aperto)) {
            const [nome, percorsi] = [e.slice(0, e.lastIndexOf(' ')), e.slice(e.lastIndexOf(' ') + 1)];
            for (const d of percorsi.split(',')) segnala('ricarica', nome + ' ' + generico(d), 'L' + l + ' ' + d);
        }
        if (l < 20) uguale('ricarica', 'riaperto a L' + l + '-L20', speso, livello(aperto, 20), manca(risorse(aperto), speso), [...discesa(l), 20]);
        provati.ricarica++;
    }

    // Ripresa: ogni talento che ha un comando per toglierlo. Chi segue la propria fonte esce e rientra con lei.
    const mossi = new Set<string>();
    for (const f of speso.feats) {
        if (f.grantedBy && speso.feats.some(x => slug(x.featId) === slug(f.grantedBy!))) continue;
        const nome = slug(f.featId);
        try {
            const tolto = togli(json(speso), f);
            if (!tolto) throw new Error('rimozione rifiutata');
            const via = salva(tolto);
            for (const x of speso.feats) if (indice(via, x) < 0) mossi.add(chiave(x));
            if (indice(via, f) >= 0) throw new Error('ancora presente');
            const senza = risorse(via), prima = risorse(speso);
            for (const [k, r] of senza) {
                const i = prima.get(k);
                if (r.rimasti < 0 || r.rimasti > r.max) segnala('ripresa', tipo(k) + ' fuori dai limiti', 'senza ' + nome + ' ' + k);
                else if (i) scarto('ripresa', k, r, Math.max(0, Math.min(r.max - i.max + i.rimasti, i.rimasti)),
                    Math.min(r.max, i.rimasti + Math.max(0, r.max - i.max)), new Set(), 'senza ' + nome);
            }
            // Una risposta alternativa del menu è già un rilievo dello strato «proprieta»: qui conta solo lo stato.
            const ripreso = rimettili(speso, f, via, []);
            const dopo = risorse(ripreso);
            // Anche un talento tolto può abbassare il massimo dei PF, come un livello in meno.
            const strada = [senza, prima].map(r => ({ l: 20, max: r.get('PF')!.max, punti: r.get('focalizzazione')?.max ?? 0 }));
            for (const [k, i] of prima) {
                const r = dopo.get(k);
                if (!r) segnala('ripresa', tipo(k) + ' persa', 'ripreso ' + nome + ' ' + k);
                // Tolta con la sua fonte: come mai avuta, può tornare piena. Mai con meno usi di prima.
                else scarto('ripresa', k, r, i.rimasti, senza.has(k) ? i.rimasti : i.max, new Set(), 'ripreso ' + nome, i.rimasti, strada);
            }
            // Le decisioni prese dentro il talento escono con lui: le confronta lo strato «proprieta», con i derivati.
            for (const [dove, x] of [['senza', via], ['ripreso', ripreso]] as const) {
                // Solo la rimozione esplicita di un temporaneo cambia il posto, fino alla ripresa.
                const confrontaPosti = dove === 'ripreso' || f.grantedBy !== COMBAT_FLEXIBILITY_SOURCE;
                const esclusi = dove === 'ripreso' ? automatici : new Set([...variabili, ...via.buffs.filter(daTalento).map(b => b.id)]);
                const stato = (pg: Character) => Object.fromEntries(Object.entries(fissi(pg, esclusi)).filter(([k]) =>
                    k === 'fighterFlexibility' ? confrontaPosti : !(DECISIONI as readonly string[]).includes(k)));
                for (const d of differenze(stato(speso), stato(x))) segnala('ripresa', generico(d) + ' cambia', dove + ' ' + nome + ' ' + d);
            }
            // L'identificativo di una risposta contiene la posizione, che cambia per la voce accodata.
            const posti = (x: Character) => x.feats.map(y => [slug(y.featId), y.level, y.slotType, y.source, slug(y.grantedBy ?? '')].join('/')).sort();
            for (const d of new Set(posti(speso))) {
                if (posti(ripreso).filter(x => x === d).length !== posti(speso).filter(x => x === d).length) segnala('ripresa', 'talento perso o doppio', nome + ' ' + d);
            }
        } catch (e) {
            segnala('ripresa', 'comando fallito', nome + ' ' + String(e));
        }
        provati.ripresa++;
    }
    for (const f of speso.feats) if (!mossi.has(chiave(f))) segnala('ripresa', 'talento mai tolto', chiave(f));
    return { errori: [...errori].sort(), provati };
}
