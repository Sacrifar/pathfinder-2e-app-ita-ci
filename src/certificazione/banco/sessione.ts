/** Esecuzione del copione sulla scheda. Solo le trasformazioni della UI scrivono le scelte. */
import { confirmFormulaBookChoice, getFormulaBookPage } from '../../utils/craftingFormulaBook';
import { CROSSOVER_FLAGS, crossoverPicks } from '../../utils/kreightonCrossover';
import { ancestries, backgrounds, classes, createAnimalCompanion, getAnimalCompanionTemplates, getFeatById, getFeats, getHeritageById, getHeritagesForAncestry, getSpells, getVersatileHeritages, skills } from '../../data';
import { getBackgrounds, getWeapons } from '../../data/pf2e-loader';
import { getDeities, getDeityData } from '../../data/deities';
import { en } from '../../i18n/en';
import type { AbilityName, Character, CharacterFeat } from '../../types';
import { createEmptyCharacter, migrateCharacter } from '../../types/character';
import { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaOptions, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { getCharacterClassArchetype } from '../../utils/classArchetypeDedication';
import { markCompanionsSeparate } from '../../utils/classCompanionPets';
import { getClassKeyAbilityOptions, sanitizeClassBoost } from '../../utils/classKeyAbility';
import { isCompanionTemplateAvailable } from '../../utils/companionStage';
import { isAnimalCompanionPet } from '../../utils/petStats';
import { hasCompanionSource, hasCraftingTab } from '../../utils/sheetTabs';
import { applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, getBoostSources, getLevelUpBoostRules, previewBoostScores, toggleBoostSource, toggleLevelUpBoost } from '../../utils/boostActions';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from '../../utils/characterRecalculator';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection } from '../../utils/characterSelections';
import { commitCharacterUpdate, prepareCharacterUpdate } from '../../utils/characterUpdate';
import { CHARACTERS_STORAGE_KEY, flushCharacterStorage, loadCharacters, sameCharacterContent, saveCharacters } from '../../utils/characterStorage';
import { isBlankCharacter } from '../../utils/blankCharacter';
import { getClassExemplar, getDedicationBloodlineKey, getDedicationExemplar } from '../../utils/bloodlineSkills';
import { applyCharacterChoice, getChoiceSlots, narrowChoiceOptions } from '../../utils/choiceActions';
import { pickFeat, pickHeritageFeat, selectHeritage } from '../../utils/featActions';
import { getFeatChoiceValue, parseFeatChoices, parseGrantedItems } from '../../utils/featChoiceParsing';
import { checkSlotFeatPrerequisites, featLevelFor, getPickedFeatSource, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { FEAT_CHOICE_CLEANUPS, getFeatPlanChoices } from '../../utils/featPlanChoices';
import { buildWalkContext, quahTraining } from '../../utils/featSkillGrantWalk';
import { recalculateForPlan } from '../../utils/planRecalc';
import { findOpenSlotFeatIndex, grantedChoiceFlag } from '../../utils/featSelection';
import { getFeatSlotRows } from '../../utils/featSlotRows';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getSpecializationById } from '../../data/classSpecializations';
import { FATAL_METHODS, GRIM_FASCINATIONS } from '../../data/necromancerData';
import { ANIMISTIC_PRACTICES, getDedicationApparition } from '../../utils/animistApparitions';
import { normalizeLoreName } from '../../utils/ancestryBackgroundEffects';
import { getBackgroundLorePick, getBackgroundWeaponChoice, getHeritageSkillPick, PERSONA_FLAG } from '../../utils/backgroundPickedSkills';
import { sceltaFinestra } from './istinto';
import { getInvestigatorFormulaOptions } from '../../utils/investigatorVials';
import { getAnimalChoice } from '../../utils/barbarianAnimalInstinct';
import { getUnitedCompanion } from '../../utils/beastLord';
import { getPsychicSubconsciousMind } from '../../utils/characterChoices';
import { COMPANION_FIELDS, COMPANION_SOURCES } from '../../utils/companionIds';
import { getDragonDiscipleType } from '../../utils/dragonDisciple';
import { COMBAT_FLEXIBILITY_SOURCE, getFighterFlexibilityState } from '../../utils/fighterCombatFlexibility';
import { canChooseSanctification, getSanctificationOptions } from '../../utils/championSanctification';
import { VINDICATOR_DEADLY_SIMPLICITY_GRANT, BATTLE_CREED_DEADLY_SIMPLICITY_GRANT, BATTLE_CREED_REACTIVE_STRIKE_GRANT, CLOISTERED_DOMAIN_GRANT, WARPRIEST_DEADLY_SIMPLICITY_GRANT, WARPRIEST_SHIELD_BLOCK_GRANT } from '../../utils/clericDomainSystem';
import { WARRIOR_OF_LEGEND_GRANT } from '../../utils/grantTags';
import { getClassIdByName } from '../../data/classMetadata';
import { getVisiblePreparedSlots } from '../../utils/preparedSlots';
import { getGhostSummary } from '../../utils/ghostArchetype';
import { backgroundLoreIsTerrain, getTerrainLoreOptions } from '../../utils/loreSuggestions';
import { getWidespreadFeatSlots } from '../../utils/necromancerThralls';
import { getSacredBenefitChoice, SACRED_PICK_KEYS } from '../../utils/sacredSpells';
import { getStylishTricksSkills, setStylishTricksIncrease, STYLISH_TRICKS_LEVELS } from '../../utils/swashbucklerStylishTricks';
import { getSkillTrainingSlotPicks, getValidClassSkillChoice, saveSkillTrainingPicks } from '../../utils/skillTrainingSlots';
import { getSecondaryExemplar } from '../../utils/sorcererCrossblood';
import { getDruidOrderByRef } from '../../utils/druidOrderSystem';
import { getEvolutionPick } from '../../utils/sorcererEvolutions';
import { getCharacterArcaneSchool, getRootedWisdomBranches } from '../../utils/wizardArcaneSchool';
import { getAllArcaneTheses } from '../../utils/wizardArcaneThesis';
import { getBookSpellEntries, getSpellMasteryCandidates, setSpellMasteryChoice } from '../../utils/wizardSpellbook';
import { getAvailableCompanionSpecializations } from '../../utils/companionStage';
import { toggleClassCompanionSpecialization } from '../../utils/animalCompanion';
import { getUmtFeatEntry } from '../../utils/wizardUnifiedTheory';
import { foundrySlug } from '../../utils/foundrySlug';
import { getHeritageFeatChoices, getHeritageFeatOptions, getOwnedFeatIds, isHeritagePickFeat } from '../../utils/heritageFeatChoices';
import { applyIntBonusSkills, getIntBonusUnavailableSkills, normalizeIntBonusPick } from '../../utils/intBonusSkills';
import { getKnownLoreNames } from '../../utils/knownLore';
import { getCharacterSkillIncreaseLevels, hasAbilityBoostAtLevel } from '../../utils/levelingSchedule';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { characterWithoutEntry, getIntBonusSkillSlots, getKeptIntBonusSlots } from '../../utils/recalcAbilitiesSkills';
import { getLanguageChoices } from '../../utils/recalcMovementSenses';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { ELDRITCH_TRICKSTER_GRANT, getEldritchDedicationSlug } from '../../utils/rogueEldritchTrickster';
import { specializationGrantTag } from '../../utils/specializationGrantedFeats';
import { applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getNextProficiency, getSkillRank, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick } from '../../utils/skillActions';
import { getSignatureSpellLimit, isSignatureSpell } from '../../utils/spellHeightening';
import { getArchetypeConsciousMind, getArchetypePsiCantrips, getPsychicArchetype } from '../../utils/psychicArchetype';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { bookCantrips, getCantripsKnownLimit, getSpellsKnownLimits, getValidKnownSpellIds, setBookCantrip } from '../../utils/spellListData';
import { mainSpellRepertoire } from '../../utils/mainSpellRepertoire';
import { DEFAULT_SPELL_BROWSER_FILTERS, getEmptySpellCount, getOfferedSpells, getRankSpellLimit } from '../../utils/spellOffers';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { addBrowserSpellTo, canMakeSignatureSpell, toggleSignatureSpellOf, withoutRepertoireBase } from '../../utils/spellsPanelState';
import { getGrantedFeatsForSpecialization } from '../../data/classGrantedFeats';
import { getEffectiveAncestryBoosts, getForcedBackgroundBoost, sanitizeVoluntaryFlaws } from '../../utils/ancestryBoosts';
import { migrateFeatIds } from '../../utils/archetypeDedication';
import { buildSheetFacts, evaluateSheetPredicate } from '../../utils/activeRules';
import { backgroundItemFeatIds, isBackgroundOwnEntry } from '../../utils/backgroundItemFeats';
import { getClassTrainedSkills, findBackgroundClassSkillOverlap } from '../../utils/classTrainedSkills';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX, getClassFeatureFeatGrants } from '../../utils/classFeatureGrantedFeats';
import { fixedGrantedLore } from '../../utils/grantedLore';
import { BACKGROUND_SKILL_GRANT_PREFIX } from '../../utils/redundantFeatCopies';
import { BACKGROUND_GRANT_PREFIX, HERITAGE_GRANT_PREFIX, getBackgroundGrantedFeatIds, getHeritageGrantedFeatIds, getOriginChoices, resolveGrantedFeat } from '../../utils/originGrants';
import { equipaggia } from '../contratti/equipaggia';
import { spendi } from '../contratti/spendi';
import { FORMULA_METODOLOGIA, nomeNelMenu, type Azione, type Copione } from './azioni';
import { formulaNelLibro } from './scelteTesto';
import type { SceltaPiano, TipoPosto } from './piano';

const etichette: PlanChoiceLabels = { language: 'en', t: k => en[k] || k, getName: e => e.name };

export class NonOfferta extends Error {
    readonly rilievo: string;
    constructor(c: Character, readonly posto: string, readonly voce: string, dettaglio = '') {
        const rilievo = `${c.name} L${c.level} [${posto}] non offerta: ${voce}`;
        super(dettaglio ? rilievo + ' — ' + dettaglio : rilievo);
        this.rilievo = rilievo;
    }
}

function richiedi<T>(c: Character, posto: string, voce: string, valore: T | undefined | null | false, dettaglio?: string): T {
    if (valore === undefined || valore === null || valore === false) throw new NonOfferta(c, posto, voce, dettaglio);
    return valore;
}

function perNome<T extends { name: string }>(c: Character, posto: string, nome: string, lista: T[]): T {
    return richiedi(c, posto, nome, lista.find(v => v.name === nome));
}

type Risposte = Map<string, string>;
type Compagno = { chiave: string; precedente?: string; tipo: string; nome: string };
export type RispostaPiano = { id: string; valore: string };
interface Passo {
    caselle?: RispostaPiano[];
    atteso: Character;
    applica: (pg: Character) => Character;
    /** Le voci dell'atteso che danno i talenti concessi (`nipotiDi`): il comando può lasciarle al ricalcolo. */
    nipoti?: CharacterFeat[];
    libroDedizione?: readonly string[];
    compagno?: Compagno;
}

const invariato = (atteso: Character): Passo => ({ atteso, applica: pg => pg });

// Le offerte successive vedono soltanto i valori già dichiarati. Le trasformazioni
// della scheda partono dopo aver determinato l'intera sequenza.
function sequenza(prima: Character, passi: Passo[]): Passo {
    return {
        caselle: passi.flatMap(p => p.caselle ?? []),
        atteso: passi[passi.length - 1]?.atteso ?? prima,
        nipoti: passi[passi.length - 1]?.nipoti,
        applica: pg => passi.reduce((c, passo, i) => {
            const nuovo = passo.applica(c);
            if (i === passi.length - 1) return nuovo;
            const attesi = campiSalvati(passo.atteso);
            confronta(nuovo, attesi, inArrivo(passo));
            const intermedio = prepareCharacterUpdate(nuovo);
            confronta(intermedio, attesi);
            return intermedio;
        }, pg),
    };
}

const slug = (id: string) => getFeatById(id)?.id ?? id;

// Stesso limite dell'inventario del banco. In Foundry null indica copie illimitate.
const limiteCopie = (f: { maxTakable?: number | null }) => f.maxTakable === null ? Infinity : f.maxTakable ?? 1;

function senzaCopie(feats: CharacterFeat[], togli: (f: CharacterFeat) => boolean) {
    const eliminate = new Set(feats.filter(togli));
    for (const padre of eliminate) {
        for (const f of feats) {
            if (f.source !== 'bonus' || !f.grantedBy || slug(f.grantedBy) !== slug(padre.featId)) continue;
            if (f.choiceParentId ? f.choiceParentId === padre.planChoiceId : f.level === padre.level) eliminate.add(f);
        }
    }
    return feats.filter(f => !eliminate.has(f));
}

// Risolve i GrantItem dai dati e dalla risposta prevista, senza eseguire il selettore dell'app.
function figli(c: Character, padre: CharacterFeat): CharacterFeat[] {
    const feat = getFeatById(padre.featId)!;
    const figli: CharacterFeat[] = [];
    for (const g of parseGrantedItems(feat)) {
        if (g.type !== 'feat' || (g.predicate && evaluateSheetPredicate(g.predicate, buildSheetFacts(c)) !== 'pass')) continue;
        const flag = grantedChoiceFlag(g.uuid);
        const uuid = flag ? getFeatChoiceValue(padre, feat, flag) : g.uuid;
        const figlio = resolveGrantedFeat(uuid);
        if (!figlio) continue;
        const lore = figlio.id === 'additional-lore' && fixedGrantedLore(feat.id);
        const preset = g.preselectChoices ?? (lore ? { lore } : undefined);
        const altre = c.feats.filter(f => slug(f.featId) === figlio.id && f.grantedBy !== feat.id);
        if (altre.length && (altre.length >= limiteCopie(figlio) || g.allowDuplicate === false
            || (preset && altre.some(f => Object.values(preset).every(v => f.choices?.includes(v)))))) continue;
        const valori = preset && parseFeatChoices(figlio).map(x => preset[x.flag]);
        figli.push({ featId: figlio.id, source: 'bonus', level: padre.level, slotType: padre.slotType, grantedBy: feat.id,
            choiceParentId: padre.planChoiceId, choiceMap: preset,
            choices: preset && (valori?.length && valori.every(Boolean) ? valori : Object.values(preset)) });
    }
    return figli;
}

/** Ciò che danno a loro volta i talenti concessi: Multitalented dà l'Alchemist Dedication, e lei Alchemical Crafting. */
function nipotiDi(c: Character, concessi: CharacterFeat[]): CharacterFeat[] {
    const nipoti: CharacterFeat[] = [];
    const padri = [...concessi];
    for (const padre of padri) {
        const nuovi = figli({ ...c, feats: [...c.feats, ...nipoti] }, padre);
        nipoti.push(...nuovi);
        padri.push(...nuovi);
    }
    return nipoti;
}

function talento(c: Character, posto: TipoPosto | 'retaggio', nome: string): Passo {
    const level = c.level;
    const slotCategory = posto === 'retaggio' ? undefined : posto;
    let allowedFeatIds: string[] | undefined;
    if (posto === 'retaggio') {
        const scelta = richiedi(c, posto, nome, c.heritageId && getHeritageFeatChoices(c.heritageId)[0] || undefined);
        allowedFeatIds = getHeritageFeatOptions(scelta, c).map(f => f.id);
    } else {
        const riga = richiedi(c, posto, nome, getFeatSlotRows(c, level).find(r => r.slot.type === posto));
        const obbligo = posto === 'class' && getCharacterClassArchetype(c);
        if (obbligo && obbligo.grantedAtLevel === level) {
            richiedi(c, 'concessione', nome, obbligo.dedicationName === nome && riga.feat?.grantedBy === obbligo.grantId
                && getFeatById(riga.feat.featId)?.name === nome);
            return invariato(c);
        }
        richiedi(c, posto, nome, !riga.feat, 'posto occupato');
    }
    const feat = perNome(c, posto, nome, getSlotFeats(getFeats(), {
        character: c, category: slotCategory ?? 'all', slotCategory, level, allowedFeatIds,
        ancestryId: posto === 'ancestry' ? c.ancestryId : undefined,
        heritageId: posto === 'ancestry' ? c.heritageId : undefined,
        classId: posto === 'class' ? c.classId : undefined,
    }));
    const aperto = slotCategory && findOpenSlotFeatIndex(c, slotCategory, level, 0);
    const prereq = checkSlotFeatPrerequisites(feat, c, getPrerequisiteCharacter(c, level, allowedFeatIds, aperto)!);
    richiedi(c, posto, nome, isSlotFeatSelectable(feat, {
        ownedFeatIds: getOwnedFeatIds(c), aboveSlotLevel: featLevelFor(c, feat) > level, prerequisitesMet: prereq.met,
    }), JSON.stringify(prereq));
    const grantedItems = parseGrantedItems(feat);
    const retaggio = posto === 'retaggio';
    const source = retaggio ? 'heritage' : getPickedFeatSource(feat, posto);
    const voce: CharacterFeat = { featId: feat.id, level: retaggio ? 1 : level, source,
        slotType: retaggio ? 'ancestry' : posto, grantedBy: retaggio ? c.heritageId : undefined };
    const base = retaggio ? senzaCopie(c.feats, isHeritagePickFeat) : c.feats;
    const atteso = { ...c, feats: [...base, voce], ...(retaggio ? { heritageChoice: feat.id } : {}) };
    const concessi = figli(atteso, voce);
    const nipoti = nipotiDi({ ...atteso, feats: [...atteso.feats, ...concessi] }, concessi);
    atteso.feats.push(...concessi, ...nipoti);
    return { atteso, nipoti, applica: pg => richiedi(pg, posto, nome, retaggio ? pickHeritageFeat(pg, feat.id, { feat, grantedItems })
        : pickFeat(pg, { selectionType: posto + 'Feat', selectionLevel: level, selectionSlotIndex: 0, entryIndex: null },
            { feat, source, grantedItems })) };
}

/**
 * Le abilità di Intelligenza dopo una conferma di aumenti. Aumenti iniziali (senza livello): sulla scheda con le regole facoltative
 * della conferma, e restano quelle pagate con l'una o l'altra regola degli aumenti graduali (getKeptIntBonusSlots, rilievi L2-1, L2-10,
 * R2 della #824). Aumenti di un livello: solo quel livello, e solo se questa conferma ne riduce i posti (applyLevelUpBoosts: una
 * scelta che il livello non pagava già prima resta salvata, correttivo 2 della #824, B3).
 */
function bonusInt(c: Character, abilityBoosts: Character['abilityBoosts'], livello?: number) {
    const intBonusSkills = { ...c.intBonusSkills };
    if (livello !== undefined) {
        const valori = intBonusSkills[livello];
        const prima = getIntBonusSkillSlots(c, livello);
        const n = getIntBonusSkillSlots({ ...c, abilityBoosts }, livello);
        if (valori && n < prima) {
            if (n) intBonusSkills[livello] = valori.slice(0, n);
            else delete intBonusSkills[livello];
        }
        return intBonusSkills;
    }
    const dopo: Character = { ...c, abilityBoosts, alternateAncestryBoosts: undefined, voluntaryFlaws: undefined };
    for (const [k, valori] of Object.entries(intBonusSkills)) {
        const n = getKeptIntBonusSlots(dopo, Number(k));
        if (n) intBonusSkills[Number(k)] = valori.slice(0, n);
        else delete intBonusSkills[Number(k)];
    }
    return intBonusSkills;
}

function aumenti(c: Character, azione: Extract<Azione, { a: 'aumenti iniziali' }>): Passo {
    const fonti = getBoostSources(c).map(fonte => {
        const scelte = { class: [azione.chiave], ancestry: azione.stirpe, background: azione.background, free: azione.liberi }[fonte.id];
        const posto = fonte.id === 'class' ? 'chiave' : 'aumenti ' + fonte.id;
        let corrente = fonte;
        if (!fonte.backgroundOptions) {
            for (const vecchio of fonte.selected) {
                if (!scelte.includes(vecchio)) corrente = toggleBoostSource(corrente, vecchio);
            }
        }
        for (const [i, nome] of scelte.entries()) {
            if (fonte.backgroundOptions || !corrente.selected.includes(nome)) corrente = toggleBoostSource(corrente, nome, i);
            richiedi(c, posto, nome, fonte.backgroundOptions ? corrente.selected[i] === nome : corrente.selected.includes(nome), fonte.boosts.join(','));
        }
        richiedi(c, posto, scelte.join(','), scelte.length === fonte.required && new Set(scelte).size === fonte.required
            && corrente.selected.length === fonte.required && scelte.every(nome => corrente.selected.includes(nome)));
        return corrente;
    });
    richiedi(c, 'aumenti', 'quattro fonti', fonti.length === 4);
    const boosts = boostsFromSources(fonti, c.abilityBoosts.levelUp);
    const regole = { alternateAncestryBoosts: false, voluntaryFlaws: [] };
    return {
        atteso: { ...c, abilityBoosts: boosts, alternateAncestryBoosts: undefined, voluntaryFlaws: undefined, intBonusSkills: bonusInt(c, boosts) },
        applica: pg => applyAbilityBoosts(pg, previewBoostScores(pg, boosts, regole), boosts, regole),
    };
}

function addestramento(c: Character, azione: Extract<Azione, { a: 'addestramento' }>): Passo {
    const offerta = getSkillTrainingOffer(c);
    let scelte = offerta.initialPicks;
    const libere = skills.filter(s => s.id !== 'lore' && !isSkillAlreadyTrained(offerta, s.name, scelte.includes(s.name)));
    const aggiungi = (nome: string) => {
        if (scelte.some(s => s.toLowerCase() === nome)) return;
        const abilita = richiedi(c, 'addestramento', nome, libere.find(s => s.name.toLowerCase() === nome));
        scelte = toggleSkillPick(offerta, scelte, abilita.name);
        richiedi(c, 'addestramento', nome, scelte.includes(abilita.name));
    };
    azione.nomi.forEach(aggiungi);
    if (azione.completa) {
        // Una casella vuota prima di un'altra scelta ('') è un posto libero, non una scelta
        const fatte = () => scelte.filter(Boolean).length;
        for (const s of libere) {
            if (fatte() >= offerta.totalSlots) break;
            if (!azione.riservate.includes(s.name.toLowerCase())) aggiungi(s.name.toLowerCase());
        }
        richiedi(c, 'addestramento', 'posti liberi', fatte() === offerta.totalSlots);
    }
    // Una scelta che oggi un'altra fonte dà gratis non si vede nella finestra ma resta salvata, per quando la fonte se ne va: si
    // salvano le scelte della finestra e le nascoste, nient'altro. Il posto delle nascoste lo decide l'app, il resto è controllato qui.
    const nascoste = (c.manualSkillTraining ?? []).filter(n => n && !offerta.initialPicks.some(s => s.toLowerCase() === n.toLowerCase()));
    const salvate = nascoste.length ? saveSkillTrainingPicks(c, scelte) : scelte;
    const elenco = (nomi: string[]) => nomi.filter(Boolean).map(n => n.toLowerCase()).sort().join();
    richiedi(c, 'addestramento', 'scelte nascoste conservate', elenco(salvate) === elenco([...scelte, ...nascoste]));
    richiedi(c, 'addestramento', 'caselle come nella finestra',
        elenco(getSkillTrainingSlotPicks({ ...c, manualSkillTraining: salvate })) === elenco(scelte));
    const dati = buildSkillTraining(offerta, scelte);
    return {
        // la finestra non cambia la scelta di abilità della classe: quella salvata resta, anche con una classe senza opzioni (rilievo L2-13)
        atteso: { ...c, manualSkillTraining: salvate, classSkillChoice: offerta.classSkillChoice || undefined },
        applica: pg => applySkillTraining(pg, dati.skills, dati.manualSkillTraining, dati.classSkillChoice),
    };
}

function lingue(c: Character, variante = 0): Passo {
    const posti = getChoiceSlots(c, 'languages');
    const altre = c.feats.filter(f => f.level > c.level || getFeatById(f.featId)?.name !== 'Multilingual');
    const copie = c.feats.length - altre.length;
    if (copie) {
        const grado = c.skills.find(s => s.name.toLowerCase() === 'society')?.proficiency;
        const perCopia = grado === 'legendary' ? 4 : grado === 'master' ? 3 : 2;
        const base = getChoiceSlots({ ...c, feats: altre }, 'languages').length;
        richiedi(c, 'Multilingual', (copie * perCopia) + ' lingue', posti.length - base >= copie * perCopia);
    }
    const valori = posti.map(p => p.value);
    if (valori.every(Boolean)) return invariato(c);
    const nuove = posti.flatMap((p, i) => p.value ? [] : [i]);
    for (const [i, p] of posti.entries()) {
        if (p.value) continue;
        const offerte = narrowChoiceOptions(c, 'languages', undefined, valori, i, p.options);
        valori[i] = richiedi(c, 'lingue', String(i + 1), offerte[variante % offerte.length]);
    }
    richiedi(c, 'lingue', 'scelte distinte', new Set(valori).size === posti.length);
    return {
        // Il banco non svuota caselle: quelle da riempire vengono dopo tutte le lingue salvate, comprese quelle oggi automatiche, che restano
        atteso: { ...c, chosenLanguages: [...c.chosenLanguages ?? [], ...nuove.map(i => valori[i])] },
        applica: pg => applyCharacterChoice(pg, 'languages', undefined, valori),
    };
}

function nomeCasella(casella: PlanChoice) {
    return casella.id.slice(casella.parentId.length + 1);
}

function flagDi(f: CharacterFeat, box: PlanChoice) {
    const nome = nomeCasella(box);
    const feat = getFeatById(f.featId)!;
    if (box.choiceIndex !== undefined) return parseFeatChoices(feat)[box.choiceIndex]?.flag ?? nome;
    return feat.id === 'sorcerer-dedication' && nome === 'exemplar' ? 'draconicExemplar' : nome;
}

function risposta(c: Character, i: number, box: PlanChoice, selezione: string): Passo {
    const voce = c.feats[i];
    const feat = getFeatById(voce.featId)!;
    // La specialità completa il nome dell'abilità nello stesso posto della sostitutiva.
    const specialitaQuah = feat.id === 'quah-bond' && nomeCasella(box) === 'quahLore';
    const flag = specialitaQuah ? 'grantPick_0' : flagDi(voce, box);
    const pos = specialitaQuah ? 0 : box.choiceIndex;
    // Riconfermare la categoria nel modale lascia intatta la specialità già compilata.
    const valore = feat.id === 'quah-bond' && flag === 'grantPick_0' && selezione === 'Lore'
        && box.value === 'Lore' && voce.choices?.[0]?.endsWith(' Lore') ? voce.choices[0] : selezione;
    const choices = [...voce.choices ?? []];
    const choiceMap = { ...voce.choiceMap };
    const domande = parseFeatChoices(feat);
    for (const regola of FEAT_CHOICE_CLEANUPS) {
        if (regola.featId !== feat.id || !regola.flags.includes(flag) || !regola.when(choiceMap[flag], valore)) continue;
        for (const chiave of regola.remove) delete choiceMap[chiave];
    }
    // Come setFeatPlanChoice, sostituisci anche gli alias storici (flag nudo o prefisso
    // con ID Foundry). Per un flag ripetuto le altre posizioni sono risposte distinte.
    const ripetuto = domande.filter(d => d.flag === flag).length > 1;
    for (const key of Object.keys(choiceMap)) {
        if (ripetuto && key !== flag && !key.endsWith(`_${flag}_${pos}`)) continue;
        if (key === flag || key.endsWith('_' + flag) || key.replace(/_\d+$/, '').endsWith('_' + flag)) delete choiceMap[key];
    }
    if (pos !== undefined) choices[pos] = valore;
    // B1926. Il beneficio e il numero di tratti hanno lo stesso flag. Con
    // un tratto unico la prima posizione è riservata, anche nella mappa.
    if (feat.id === 'bloodline-mutation' && pos !== undefined) {
        const prima = domande.findIndex(d => d.rollOption === 'bloodline-mutation-traits');
        if (prima < 0) throw new Error('Posizione dei tratti assente');
        // Il primo passo che supera la domanda nascosta è già il senso.
        if (pos > prima) {
            choices[prima] ??= '';
            choiceMap[feat.id + '_' + domande[prima].flag + '_' + prima] = choices[prima];
        }
    }
    // Una domanda subordinata mai riempita ha un segnaposto esplicito (eidolonTradition).
    // Una risposta già salvata resta invece vincolante anche quando il piano la nasconde.
    for (const [j, domanda] of domande.entries()) {
        if (domanda.showWhen?.flag === flag && domanda.showWhen.value !== valore && choices[j] == null) choices[j] = '';
    }
    choiceMap[pos === undefined ? flag : feat.id + '_' + flag + '_' + pos] = valore;
    const atteso = { ...c, feats: [...c.feats] };
    const cambiata = getFeatChoiceValue(voce, feat, flag, pos) !== valore;
    if (feat.id === 'psychic-dedication') {
        const mente = getPsychicArchetype(c);
        if (flag === 'consciousMind') {
            if (cambiata) delete choiceMap.psiCantrip;
            atteso.psychicArchetype = { ...mente, selectedConsciousMind: valore, selectedPsiCantrips: cambiata ? [] : mente.selectedPsiCantrips };
        }
        if (flag === 'psiCantrip') atteso.psychicArchetype = { ...mente, selectedPsiCantrips: [valore] };
    }
    const secondi = {
        'gunslinger-dedication': ['way', 'gunslingerArchetype', 'selectedWay'],
        'swashbuckler-dedication': ['swashbucklersStyle', 'swashbucklerArchetype', 'selectedStyle'],
        'thaumaturge-dedication': ['implement', 'thaumaturgeArchetype', 'selectedImplement'],
        'werecreature-dedication': ['werecreatureDedication', 'werecreatureArchetype', 'selectedType'],
    } as const;
    const secondo = secondi[feat.id as keyof typeof secondi];
    if (secondo && flag === secondo[0]) Object.assign(atteso, { [secondo[1]]: { ...c[secondo[1]], [secondo[2]]: valore } });

    // Alla prima risposta anche le copie preesistenti ricevono il legame col proprio genitore. Il legame serve ai talenti concessi: chi
    // concede solo altro (l'eidolon dell'Evocatore, il famiglio del Fattucchiere) non ha figli da legare e resta senza.
    if (parseGrantedItems(feat).some(g => g.type === 'feat')) {
        const assegnati = new Set<number>();
        c.feats.forEach((f, j) => {
            if (slug(f.featId) !== feat.id || f.level !== voce.level) return;
            const key = f.planChoiceId ?? [feat.id, f.source, f.level, j].join(':');
            atteso.feats[j] = { ...f, planChoiceId: key };
            for (const figlio of figli(c, f)) {
                const k = c.feats.findIndex((g, k) => !assegnati.has(k) && g.grantedBy && slug(g.grantedBy) === feat.id && g.level === f.level
                    && slug(g.featId) === figlio.featId && (!g.choiceParentId || g.choiceParentId === key));
                if (k < 0) continue;
                assegnati.add(k);
                atteso.feats[k] = { ...atteso.feats[k], choiceParentId: key };
            }
        });
    }
    const padre = { ...atteso.feats[i], choices: Array.from(choices, x => x ?? ''), choiceMap };
    atteso.feats[i] = padre;
    const nipoti: CharacterFeat[] = [];
    if (padre.planChoiceId) {
        const vecchi = atteso.feats.filter(f => f.choiceParentId === padre.planChoiceId);
        const nuovi = figli(atteso, padre).map(f => {
            const j = vecchi.findIndex(v => slug(v.featId) === f.featId);
            return j < 0 ? f : vecchi.splice(j, 1)[0];
        });
        atteso.feats = senzaCopie(atteso.feats, f => vecchi.includes(f));
        const aggiunti = nuovi.filter(f => !atteso.feats.includes(f));
        atteso.feats.push(...aggiunti);
        nipoti.push(...nipotiDi(atteso, aggiunti));
        atteso.feats.push(...nipoti);
    }
    return { atteso, nipoti, caselle: [{ id: box.id, valore: selezione }], applica: pg => box.select(pg, selezione) };
}

function opzione(c: Character, casella: PlanChoice, s: SceltaPiano, risposte: Risposte, riservati: string[], copia: number): Passo {
    const { valore, variante } = s;
    const opzioni = riservati.length ? casella.options.filter(o =>
        !(s.flag === 'druidicOrder' && valore === null && riservati.includes(getDruidOrderByRef(o.value)?.orderSkill ?? '')) &&
        !riservati.includes(o.label.toLowerCase()) && !riservati.includes(getFeatById(o.value)?.name ?? o.label)
        && !riservati.some(nome => o.value === 'system.skills.' + nome + '.rank')) : casella.options;
    const richiesta = valore === null ? opzioni[variante % opzioni.length] : opzioni.find(o =>
        o.value === valore || o.label === valore || foundrySlug(o.label) === valore
        || (s.flag === 'bloodline' && o.label === nomeNelMenu(valore))
        || o.value === 'system.skills.' + valore + '.rank');
    const opzione = richiedi(c, s.fonte + '/' + s.flag, valore ?? 'variante ' + variante, richiesta,
        JSON.stringify(opzioni.slice(0, 5).map(o => [o.label, o.value])));
    risposte.set(s.fonte + '|' + s.flag, opzione.value);
    return risposta(c, indiceTalento(c, s.fonte, copia), casella, opzione.value);
}

// I vincoli del talento si applicano a ciò che il giocatore può effettivamente selezionare.
export function formuleCompatibili(fonte: string, flag: string, catalogo: ReturnType<typeof getCraftingFormulaItems>) {
    return catalogo.filter(item => {
        if (fonte === 'Snare Specialist') return ['common', 'uncommon'].includes(item.rarity) && item.traits.includes('snare');
        const ha = (t: string) => item.traits.includes(t);
        // Munitions Crafter: «four 1st-level types of common or uncommon alchemical ammunition or bombs of your choice»
        if (fonte === 'Munitions Crafter') return ['common', 'uncommon'].includes(item.rarity) && item.level === 1 && ha('alchemical')
            && (ha('bomb') || 'isAmmo' in item && !!item.isAmmo);
        if (item.rarity !== 'common') return false;
        const magico = ['magical', 'arcane', 'divine', 'occult', 'primal'].some(ha);
        switch (fonte) {
            case 'Graft Technician': return ha('graft') && item.level <= 3;
            case 'Tattoo Artist': return ha('tattoo') && magico && item.level <= (flag.endsWith(':7') ? 7 : 2);
            case 'Magical Crafting': return magico && item.level <= 2;
            case 'Snare Crafting': return ha('snare') && item.level === 1;
            default: throw new Error('Fonte di formule sconosciuta: ' + fonte);
        }
    });
}

function offerteLibro(c: Character, s: SceltaPiano, catalogo: ReturnType<typeof getCraftingFormulaItems>) {
    richiedi(c, s.fonte, 'libro delle formule', hasCraftingTab(c));
    const opzioni: typeof catalogo = [];
    // La variante è un indice nell'offerta compatibile, anche quando copre più pagine.
    for (let pagina = 1; ; pagina++) {
        const { items, pages } = getFormulaBookPage(c, '', pagina, catalogo);
        opzioni.push(...formuleCompatibili(s.fonte, s.flag, items));
        if (opzioni.length > s.variante || pagina >= pages) return opzioni;
    }
}

function formule(c: Character, s: SceltaPiano, indice: number) {
    const passi: Passo[] = [];
    const alchemiche = s.fonte === 'Alchemical Crafting';
    const catalogo = getCraftingFormulaItems();
    const grado = c.skills.find(x => x.name === 'Crafting')?.proficiency;
    const quante = s.fonte === 'Snare Specialist' ? (grado === 'legendary' ? 9 : grado === 'master' ? 6 : 3) : 4;
    for (let i = 0; i < quante; i++) {
        const opzioni = alchemiche ? getAlchemicalCraftingFormulaOptions(c, i).filter(f => !c.formulas?.includes(f.id))
            : offerteLibro(c, s, catalogo);
        const { id } = richiedi(c, s.fonte + '/' + s.flag,
            'variante ' + s.variante + ', formula ' + (i + 1), opzioni[s.variante % opzioni.length]);
        const feats = [...c.feats];
        const chiave = 'alchemicalCraftingFormula' + (i + 1);
        const f = feats[indice];
        const vecchia = alchemiche && f.choiceMap?.[chiave];
        if (alchemiche) feats[indice] = { ...f, choiceMap: { ...f.choiceMap, [chiave]: id } };
        c = { ...c, feats, formulas: [...(c.formulas ?? []).filter(x => x !== vecchia), id] };
        passi.push({ atteso: c, applica: pg => alchemiche ? confirmAlchemicalCraftingFormula(pg, i, id)
            : confirmFormulaBookChoice(pg, id, catalogo) });
    }
    return sequenza(c, passi);
}

function indiceTalento(c: Character, nome: string, copia: number) {
    const indici = c.feats.flatMap((f, i) => f.level <= c.level && getFeatById(f.featId)?.name === nome ? [i] : []);
    return richiedi(c, 'talento acquisito', nome, indici[copia]);
}

function sostituzioni(c: Character, a: Extract<Azione, { a: 'sostituzioni' }>) {
    const i = indiceTalento(c, a.nome, a.copia);
    const voce = c.feats[i];
    const feat = getFeatById(voce.featId)!;
    const iniziali = getFeatPlanChoices(c, etichette, i).filter(b => b.level <= c.level && /-(conditionalSkill_|grantPick_)/.test(b.id));
    const posto = a.nome + '/addestramenti sostitutivi';
    richiedi(c, posto, String(a.minime), iniziali.length >= a.minime);
    const occupate = new Set(a.riservate);
    const passi: Passo[] = [];
    for (const box of iniziali) {
        // Il piano guida il gesto, solo la risposta precedente decide l'impronta.
        // Se il piano nasconde una risposta, il confronto deve vedere la sovrascrittura.
        const salvata = getFeatChoiceValue(voce, feat, flagDi(voce, box), box.choiceIndex);
        if (salvata && box.value) continue;
        const nuova = richiedi(c, posto, box.id, box.options.find(o => !occupate.has(o.label.toLowerCase())
            && c.skills.some(s => s.name.toLowerCase() === o.label.toLowerCase() && s.proficiency === 'untrained')));
        occupate.add(nuova.label.toLowerCase());
        if (!salvata) c = risposta(c, i, box, nuova.value).atteso;
        passi.push({ atteso: c, caselle: box.value ? [] : [{ id: box.id, valore: nuova.value }], applica: pg => {
            if (box.value) return pg;
            const attuale = richiedi(pg, posto, box.id, getFeatPlanChoices(pg, etichette, i).find(b => b.id === box.id));
            richiedi(pg, posto, nuova.label, attuale.options.some(o => o.value === nuova.value));
            const dopo = box.select(pg, nuova.value);
            richiedi(dopo, posto, nuova.label, dopo.skills.some(s => s.name.toLowerCase() === nuova.label.toLowerCase() && s.proficiency === 'trained'));
            return dopo;
        } });
    }
    return sequenza(c, passi);
}

function scelta(c: Character, azione: Extract<Azione, { a: 'scelta' }>, risposte: Risposte): Passo {
    const { scelta: s, copia, riservati } = azione;
    const { fonte, flag, valore } = s;
    const posto = fonte + '/' + flag;
    const nome = valore ?? 'variante ' + s.variante;
    if (flag === 'branch' && fonte === 'School of Rooted Wisdom') {
        // Come WizardModal, che memorizza l'ID del ramo scelto.
        const id = perNome(c, posto, nome.split('.Item.').at(-1)!, getRootedWisdomBranches()).id;
        return { atteso: { ...c, wizardRootedBranch: id }, applica: pg => ({ ...pg, wizardRootedBranch: id }) };
    }
    if (flag === 'mastermind') {
        const skill = richiedi(c, posto, nome, getMastermindSkillOptions(c)?.find(x => x.toLowerCase() === nome));
        return { atteso: { ...c, mastermindSkill: skill }, applica: pg => chooseMastermindSkill(pg, skill) };
    }
    if (flag === 'eldritchTrickster') {
        const archetipo = richiedi(c, posto, nome, getEldritchArchetypeOptions(c).find(x => x.en + ' Dedication' === nome));
        return { atteso: diClasse({ ...c, eldritchTricksterArchetype: archetipo.id }),
            applica: pg => chooseEldritchArchetype(pg, archetipo.id) };
    }
    if (flag === 'deity') {
        const deityId = perNome(c, posto, nome, getDeities()).id;
        return { atteso: { ...c, deityId }, applica: pg => ({ ...pg, deityId }) };
    }
    const indice = indiceTalento(c, fonte, copia);
    if (fonte === 'Spell Mastery' && flag === 'testo:incantesimo') {
        const candidati = getSpellMasteryCandidates(c);
        const scelte = [1, 2, 3, 4].map(rango => {
            const lista = candidati[rango] ?? [];
            const id = richiedi(c, posto, 'rango ' + rango, lista[s.variante % lista.length]).spellId;
            richiedi(c, posto, id, getSpellByStoredId(id)?.rank === rango);
            return id;
        });
        const feats = c.feats.map((f, i) => i === indice ? { ...f, choices: scelte } : f);
        return { atteso: { ...c, feats }, applica: pg => scelte.reduce(setSpellMasteryChoice, pg) };
    }
    if (fonte === 'Specialized Companion (Ranger)' && flag === 'testo:altro') {
        const stato = richiedi(c, posto, 'compagno', c.rangerCompanion);
        const fatte = stato.specializations ?? [];
        const libere = getAvailableCompanionSpecializations(c).filter(x => !fatte.includes(x));
        const id = richiedi(c, posto, nome, libere[s.variante % libere.length]);
        return { atteso: { ...c, rangerCompanion: { ...stato, specializations: [...fatte, id] } },
            applica: pg => ({ ...pg, ...toggleClassCompanionSpecialization(pg, 'ranger', id) }) };
    }
    if (flag === 'companionType' && fonte === 'Beastmaster Dedication') {
        // Stessa offerta di PetAddModal e conferma di PetsPanel. Il nome è obbligatorio nella finestra.
        richiedi(c, posto, nome, hasCompanionSource(c, id => getFeatById(id)?.name));
        const disponibili = getAnimalCompanionTemplates().filter(t => (!t.minLevel || c.level >= t.minLevel)
            && isCompanionTemplateAvailable(c, t));
        const tipo = valore === null ? richiedi(c, posto, nome, disponibili[s.variante % disponibili.length])
            : perNome(c, posto, valore, disponibili);
        const chiave = chiaviTalenti(c)[indice] + '.companionType';
        const precedente = risposte.get(chiave);
        // Il nome proprio resta identico nelle due lingue, anche nella spunta di supporto.
        const nomeCompagno = tipo.nameIt;
        return {
            atteso: c, compagno: { chiave, precedente, tipo: tipo.id, nome: nomeCompagno },
            applica: pg => {
                const animale = createAnimalCompanion(nomeCompagno, tipo.id, pg.level);
                const pets = pg.pets ?? [];
                return { ...markCompanionsSeparate(pg), pets: precedente
                    ? pets.map(p => p.id === precedente ? { ...animale, id: precedente } : p)
                    : [...pets, animale] };
            },
        };
    }
    if (flag === 'testo:lingua') {
        richiedi(c, posto, nome, getChoiceSlots(c, 'languages').some(p => !p.value));
        return lingue(c, s.variante);
    }
    if (formulaNelLibro(s)) return formule(c, s, indice);
    if (flag === 'testo:incantesimo' && fonte.endsWith(' Dedication') && fonte !== 'Psychic Dedication') {
        richiedi(c, posto, nome, c.spellcasting?.archetypeCasting === fonte.replace(/ Dedication$/, ' Archetype'), c.spellcasting?.archetypeCasting);
        const libro = libroDellaDedizione(fonte);
        // Se la scheda offre meno trucchetti del libro dello Spellshot, il copione prende quelli offerti e va avanti:
        // che debbano essere quattro lo pretende lo strato dei numeri, e così il resto del personaggio si prova lo stesso.
        const n = fonte === 'Spellshot Dedication' ? Math.min(libro!.noti, getCantripsKnownLimit(c)) : libro?.noti ?? 2;
        const passi: ReturnType<typeof impara>[] = [];
        for (let i = 0; i < n; i++) {
            // Il primo trucchetto soddisfa il vincolo indipendentemente dal filtro del secondo posto.
            const attacco = fonte === 'Bloodrager Dedication' && !i ? c.spellcasting?.tradition === 'divine' ? 'Divine Lance' : 'Ignition' : undefined;
            const passo = impara(c, 0, posto, s.variante, attacco);
            passi.push(passo);
            c = passo.atteso;
        }
        const risultato = sequenza(c, passi);
        // Registra i nomi scelti prima che il selettore scriva sulla scheda.
        if (libro) risultato.libroDedizione = passi.map(p => p.nomeScelto);
        return risultato;
    }
    // Assurance è una conseguenza della scelta su Quah Bond, non una seconda scelta libera.
    if (fonte === 'Assurance' && s.stessaDi === 'Quah Bond|testo:abilita') {
        const skill = richiedi(c, posto, s.stessaDi, risposte.get(s.stessaDi));
        const concessa = c.feats[indice];
        if (valore !== null && valore.toLowerCase() !== skill) throw new NonOfferta(c, posto, valore);
        richiedi(c, posto, skill, concessa.grantedBy && slug(concessa.grantedBy) === 'quah-bond' && concessa.choices?.[0] === skill
            && c.skills.some(x => x.name.toLowerCase() === skill && x.proficiency !== 'untrained' && x.assuranceRanks === 1));
        return invariato(c);
    }
    const kreighton = flag === 'testo:abilita' && fonte === "Kreighton's Cognitive Crossover";
    const pet = fonte === 'Pet' && flag === 'testo:elenco';
    const quah = fonte === 'Quah Bond' && flag === 'testo:abilita';
    // G&G, Munitions Crafter: quattro formule, ciascuna in una casella del Piano che scrive la sola mappa delle risposte
    if (fonte === 'Munitions Crafter') {
        const passi: Passo[] = [];
        for (const i of [1, 2, 3, 4]) {
            const chiave = 'munitionsFormula' + i;
            const box = richiedi(c, posto, chiave, getFeatPlanChoices(c, etichette, indice).find(b => b.level <= c.level && b.id === b.parentId + '-' + chiave));
            const offerte = box.options.map(o => o.value).sort();
            const scelta = richiedi(c, posto, chiave, offerte[s.variante % offerte.length]);
            c = { ...c, feats: c.feats.map((f, j) => j === indice ? { ...f, choiceMap: { ...f.choiceMap, [chiave]: scelta } } : f) };
            passi.push({ atteso: c, caselle: [{ id: box.id, valore: scelta }], applica: pg => box.select(pg, scelta) });
        }
        return sequenza(c, passi);
    }
    if (kreighton || pet || quah || (flag === 'testo:incantesimo' && fonte === 'Minor Magic')) {
        const passi: Passo[] = [];
        const prima = quah ? recalculateForPlan(characterWithoutEntry(c, c.feats[indice])) : undefined;
        const scegli = (chiave: string) => {
            const box = getFeatPlanChoices(c, etichette, indice).find(b => b.level <= c.level && b.id === b.parentId + '-' + chiave);
            const richiesta = quah && chiave !== 'quahSkill' ? { ...s, valore: null } : s;
            const passo = opzione(c, richiedi(c, posto, chiave, box), richiesta, risposte, riservati, copia);
            let sostitutiva = false;
            if (prima) {
                const abilita = risposte.get(postoChiave)!.toLowerCase();
                // Anche al primo passo può già esserci una sostitutiva valida sulla copia attesa.
                const padre = passo.atteso.feats[indice];
                const { skill, options } = quahTraining(buildWalkContext(prima, prima.skills, padre.choices, padre.featId, passo.atteso));
                sostitutiva = !!options;
                const assicurata = skill?.toLowerCase();
                if (chiave !== 'quahSkill' && abilita !== 'lore' && assicurata !== abilita) throw new NonOfferta(c, posto, abilita);
                risposte.set(postoChiave, abilita);
                passo.atteso.feats = passo.atteso.feats.map(f => f.grantedBy && slug(f.grantedBy) === 'quah-bond' && slug(f.featId) === 'assurance'
                    ? { ...f, choices: assicurata ? [assicurata] : undefined, choiceMap: assicurata ? { assurance: assicurata } : undefined } : f);
            }
            passi.push(passo);
            c = passo.atteso;
            return sostitutiva;
        };
        const postoChiave = fonte + '|' + flag;
        if (prima) {
            if (scegli('quahSkill')) scegli('grantPick_0');
            if (risposte.get(postoChiave) === 'lore') scegli('quahLore');
            return sequenza(c, passi);
        }
        for (const chiave of kreighton ? CROSSOVER_FLAGS : pet ? ['petAbility1', 'petAbility2'] : ['cantrip1', 'cantrip2']) scegli(chiave);
        if (kreighton && crossoverPicks(c.feats[indice], etichette.language).picks.some(p => p.value === 'lore')) {
            scegli('crossoverLore');
        }
        return sequenza(c, passi);
    }
    const caselle = getFeatPlanChoices(c, etichette, indice).filter(b => b.level <= c.level);
    const chiavi: Record<string, string> = {
        'testo:altro': fonte === 'Secret Speech' ? 'secretSociety' : flag,
        'testo:altro:tipo': 'petType', 'testo:altro:acquatico': 'petHabitat',
        'testo:elenco': fonte === 'Favored Terrain' ? 'terrain' : fonte === 'Favored Prey' ? 'favoredPrey' : flag,
        'testo:percorso': fonte === 'Animist Dedication' ? 'apparition' : flag,
        'testo:divinita': fonte === 'Syncretism' ? 'syncretismDeity' : flag,
        'testo:dominio': { 'Advanced Domain': 'advancedDomain', 'Expanded Domain Initiate': 'expandedDomain', Syncretism: 'syncretismBenefit' }[fonte] ?? flag,
        ...Object.fromEntries([1, 2, 3, 4].map(i => ['testo:dominio:' + i, 'splinterDomain' + i])),
        'testo:tradizione': 'tradition', 'testo:scuola': 'school', 'testo:arma': 'advancedWeapon', arma: 'weapon',
        'testo:abilita': fonte === 'Additional Lore' ? 'lore' : caselle.some(b => b.id.endsWith('-grantPick_0')) ? 'grantPick_0' : flag,
        'testo:incantesimo': fonte === 'Psychic Dedication' ? 'psiCantrip' : flag, eidolon: 'eidolonType',
    };
    const chiave = chiavi[flag] ?? flag;
    const corrisponde = (b: PlanChoice) => b.id === b.parentId + '-' + chiave
        || (b.choiceIndex !== undefined && flag === 'scelta' + b.choiceIndex);
    const casella = richiedi(c, posto, nome, caselle.find(corrisponde),
        'caselle: ' + caselle.map(b => b.id.slice(b.parentId.length + 1)).join(','));
    const vincolo = s.stessaDi && risposte.get(s.stessaDi);
    if (s.stessaDi && !vincolo) throw new NonOfferta(c, posto, s.stessaDi);
    return opzione(c, casella, vincolo ? { ...s, valore: vincolo } : s, risposte, riservati, copia);
}

function noti(c: Character) {
    return mainSpellRepertoire(c, getValidKnownSpellIds(c, getSpells()), getSpellByStoredId);
}

function impara(c: Character, rango: number, posto: string, variante: number, nome?: string): Passo & { nomeScelto: string } {
    richiedi(c, posto, nome ?? 'incantesimi', c.spellcasting);
    const presenti = new Set((noti(c).byRank[rango] ?? []).map(s => s.id));
    if (posto === 'libro') for (const voce of getBookSpellEntries(c)) presenti.add(voce.spellId);
    const query = { character: c, activeSubTab: 'spells', browserTarget: 'class' as const, browserArchetypeSlug: null,
        browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, browserMiraculous: false };
    const offerti = getOfferedSpells(getSpells(), query, { ...DEFAULT_SPELL_BROWSER_FILTERS, rankFilter: rango })
        .filter(s => !s.isRitual && !presenti.has(s.id) && (nome || s.rarity === 'common'));
    const preso = nome ? perNome(c, posto, nome, offerti) : richiedi(c, posto, 'incantesimo', offerti[variante % offerti.length]);
    const sc = c.spellcasting!;
    const dopo = { ...sc, knownSpells: [...sc.knownSpells, preso.id] };
    // Un'aggiunta non può far uscire un trucchetto già preparato. Quando l'ordine
    // implicito cambierebbe i pronti, ci aspettiamo di ritrovarli nei posti salvati.
    const prima = rango === 0 && posto === 'libro' && !sc.preparedSlots?.[0]?.length && bookCantrips(c);
    if (prima) {
        const impliciti = bookCantrips({ ...c, spellcasting: dopo })!.prepared.map(s => s.id);
        if (prima.prepared.some(s => !impliciti.includes(s.id))) {
            const nuovi = impliciti.filter(id => !prima.prepared.some(s => s.id === id));
            const pronti = prima.slots.map(s => ({ spellId: s?.id ?? nuovi.shift() ?? null }));
            dopo.preparedSlots = { ...sc.preparedSlots, 0: pronti };
        }
    }
    return {
        nomeScelto: preso.name,
        atteso: { ...c, spellcasting: dopo },
        applica: pg => {
            const nuovo = addBrowserSpellTo(pg, preso, { ...query, slotMode: false, altMode: null });
            richiedi(pg, posto, preso.name, noti(nuovo).byRank[rango]?.some(s => s.id === preso.id));
            return nuovo;
        },
    };
}

/**
 * Quanti posti può avere un rango: cinque trucchetti, oppure tre incantesimi e quello di Deep Lore. Chi fa il giro dopo riparte da lì,
 * così i Bardi in fila percorrono tutto l'elenco invece di imparare tutti i primi.
 */
const passoGiro = (rango: number) => rango === 0 ? 5 : 4;

function repertorio(c: Character, richiesto?: { nome: string; rango: number }, giro = 0) {
    const passi: Passo[] = [];
    const limiti = getSpellsKnownLimits(c, getSpells());
    const { byRank: gruppi, placesAt } = noti(c);
    const ranghi = richiesto ? [richiesto.rango] : Object.keys(gruppi).map(Number);
    for (const rango of ranghi) {
        const limite = rango === 0 ? getCantripsKnownLimit(c) : getRankSpellLimit(c, rango, limiti);
        const gruppo = gruppi[rango] ?? [];
        const posti = getEmptySpellCount(c, rango, limite, rango ? placesAt(rango) : gruppo.length);
        const posto = 'repertorio ' + rango;
        if (richiesto) richiedi(c, posto, richiesto.nome, posti > 0);
        for (let n = 0; n < (richiesto ? 1 : posti); n++) {
            const passo = impara(c, rango, posto, giro * passoGiro(rango), richiesto?.nome);
            passi.push(passo);
            c = passo.atteso;
        }
    }
    // Il selettore ordinario lascia libero il posto di Deep Lore. Lo si
    // riempie dalla casella del piano, anche al primo accesso a un nuovo rango.
    if (!richiesto && c.feats.some(f => f.level <= c.level && slug(f.featId) === 'deep-lore')) {
        const caselle = getFeaturePlanChoices(c, etichette);
        const presenti = new Set(getValidKnownSpellIds(c, getSpells()));
        for (const [rango, slot] of Object.entries(c.spellcasting!.spellSlots)) {
            if (!slot.max || Number(rango) <= 0 || c.spellbook?.deepLore?.extraSpells?.[Number(rango)]) continue;
            const id = 'deep-lore-' + rango;
            const box = richiedi(c, 'Deep Lore', id, caselle.find(b => b.id === id && b.level <= c.level));
            const sc = c.spellcasting!;
            const adatti = box.options.filter(o => {
                const inc = getSpellByStoredId(o.value);
                return inc?.rank === Number(rango) && inc.traditions.includes('occult') && inc.rarity === 'common'
                    && !inc.isRitual && !presenti.has(inc.id);
            });
            const scelta = richiedi(c, 'Deep Lore', id, adatti[giro * passoGiro(Number(rango)) % adatti.length]).value;
            const extraSpells = { ...c.spellbook?.deepLore?.extraSpells, [rango]: scelta };
            c = { ...c, spellbook: { ...c.spellbook, deepLore: { ...c.spellbook?.deepLore, extraSpells } },
                spellcasting: { ...sc, knownSpells: [...sc.knownSpells, scelta] } };
            passi.push({ atteso: c, applica: pg => box.select(pg, scelta) });
        }
    }
    return sequenza(c, passi);
}

/** Una casella di classe del piano dei livelli: ogni valore passa dalla casella offerta, mai dal campo */
function privilegio(c: Character, a: Extract<Azione, { a: 'privilegio' }>): Passo {
    if (a.casella === FORMULA_METODOLOGIA) {
        const offerte = getInvestigatorFormulaOptions(c).map(x => x.id).sort();
        const valore = richiedi(c, a.a, a.casella, offerte[a.variante % offerte.length]);
        return { atteso: sceltaFinestra(c, a.casella, valore)!, caselle: [{ id: a.casella, valore }],
            applica: pg => recalculateCharacter(sceltaFinestra(pg, a.casella, valore)!) };
    }
    const modale = sceltaFinestra(c, a.casella, a.valore);
    if (modale) {
        const atteso = a.casella !== 'furyFeat' ? modale : {
            ...modale, feats: [...c.feats, { featId: a.valore!, level: 1, source: 'bonus', slotType: 'class', grantedBy: 'instinct:fury' } as CharacterFeat],
        };
        return { atteso, applica: pg => recalculateCharacter(sceltaFinestra(pg, a.casella, a.valore)!) };
    }
    const indice = a.fonte ? indiceTalento(c, a.fonte, 0) : -1;
    const id = a.casella.replace('#', String(indice));
    const casella = (pg: Character) => richiedi(pg, a.a, id, getFeaturePlanChoices(pg, etichette).find(b => b.id === id && b.level <= pg.level));
    // un ordine che non dipende dalla lingua: la scheda ordina per etichetta
    const offerte = [...casella(c).options].filter(o => {
        if (a.riservati.includes(getFeatById(o.value)?.name ?? o.label)) return false;
        // Firma giornaliera di un incantesimo noto, oppure prestito mentale di rango positivo.
        if (id.startsWith('arcane-evolution-spell-')) return c.spellcasting?.knownSpells.includes(o.value) && !isSignatureSpell(c, o.value);
        if (id.startsWith('occult-evolution-spell-')) {
            const inc = getSpellByStoredId(o.value);
            return inc && inc.rank > 0 && inc.rarity === 'common' && !inc.traits.includes('focus');
        }
        return true;
    })
        .sort((x, y) => (x.value < y.value ? -1 : 1));
    const valore = richiedi(c, a.a, a.casella + ' ' + (a.valore ?? 'variante ' + a.variante),
        a.valore ? offerte.find(o => o.value === a.valore) : offerte[a.variante % offerte.length],
        offerte.slice(0, 5).map(o => o.value).join()).value;
    const applica = (pg: Character) => casella(pg).select(pg, valore);
    const caselle = [{ id, valore }];
    if (a.fonte) {
        const flag = id.includes('-evolution-spell-') ? 'dailySpell'
            : (id.startsWith('blessed-blood-') ? 'blessed' : 'crossGift') + id.slice(-1);
        const feats = [...c.feats];
        feats[indice] = { ...feats[indice], choiceMap: { ...feats[indice].choiceMap,
            ...(id.startsWith('arcane-evolution-spell-') ? { dailyRank: '' } : {}), [flag]: valore } };
        return { atteso: { ...c, feats }, applica, caselle };
    }
    if (a.casella === 'barbarian-animal') return { caselle, atteso: { ...c, barbarianInstinctChoice: { ...c.barbarianInstinctChoice, animal: valore } }, applica };
    if (a.casella.startsWith('esoterica-')) {
        const campoEsoterico = ({ 'esoterica-skill': 'skill', 'esoterica-divine': 'divineCantrip', 'esoterica-occult': 'occultCantrip' })[a.casella]!;
        return { caselle, atteso: { ...c, esoterica: { ...c.esoterica, [campoEsoterico]: valore } }, applica };
    }
    if (a.casella === 'sorcerer-exemplar') return { caselle, atteso: { ...c, sorcererExemplar: valore }, applica };
    if (a.casella === 'wizard-school') return { caselle, atteso: cambiaClasse(c, c.classId, valore), applica };
    if (id.startsWith('wizard-curriculum-')) {
        const schoolId = richiedi(c, a.a, 'scuola del curriculum', getCharacterArcaneSchool(c)?.id);
        const libro = c.wizardSpellbook ?? { spells: [] };
        const precedenti = libro.curriculum?.schoolId === schoolId ? libro.curriculum.picks : {};
        const curriculum = { schoolId, picks: { ...precedenti, [id]: valore } };
        return { caselle, atteso: { ...c, wizardSpellbook: { ...libro, curriculum } }, applica };
    }
    if (a.casella === 'wizard-exp-feat' || a.casella === 'wizard-umt-feat') {
        const grantedBy = a.casella === 'wizard-exp-feat' ? 'experimental-spellshaping' : String(c.classSpecializationId);
        const voce: CharacterFeat = { featId: valore, level: 1, source: 'bonus', slotType: 'class', grantedBy, planChoiceId: a.casella };
        return { caselle, atteso: { ...c, feats: [...c.feats.filter(f => f.grantedBy !== grantedBy), voce] }, applica };
    }
    if (a.casella === 'wizard-exp-daily') return { caselle, atteso: { ...c, wizardDailySpellshape: {
        selectedFeatId: valore, maxFeatLevel: Math.floor(c.level / 2), lastPreparation: '',
    } }, applica };
    if (a.casella === 'companion-ranger-type') return { caselle, atteso: { ...c, rangerCompanion: {
        companionTypeId: valore, hitPoints: { current: 0, max: 0 },
    } }, applica };
    if (a.casella === 'companion-ranger-advancement' && c.rangerCompanion && (valore === 'nimble' || valore === 'savage')) {
        return { caselle, atteso: { ...c, rangerCompanion: { ...c.rangerCompanion, incredibleChoice: valore } }, applica };
    }
    const flessibile = /^fighter-flexibility-(\d)$/.exec(a.casella);
    if (flessibile) {
        const temporaryFeats = [...c.fighterFlexibility?.temporaryFeats ?? []];
        temporaryFeats[Number(flessibile[1])] = { featId: valore, level: getFeatById(valore)!.level, sourceDate: '' };
        return { caselle, atteso: { ...c, fighterFlexibility: { temporaryFeats, lastUpdateDate: '' } }, applica };
    }
    if (a.casella === 'wizard-thesis') {
        const feats = senzaCopie(c.feats, f => f.grantedBy === 'improved-familiar-attunement');
        if (valore === 'improved-familiar-attunement' && !feats.some(f => slug(f.featId) === 'familiar')) {
            const familiar: CharacterFeat = { featId: 'familiar', level: 1, source: 'bonus', slotType: 'class', grantedBy: valore };
            feats.push(familiar, ...nipotiDi({ ...c, feats: [...feats, familiar] }, [familiar]));
        }
        return { caselle, atteso: { ...c, feats, wizardArcaneThesis: valore }, applica };
    }
    const campo = ({ 'cleric-font': 'divineFontChoice', 'deity-skill': 'deitySkillChoice', 'class-skill': 'classSkillChoice',
        'wizard-umt-spell': 'wizardUmtSpell', 'empiricism-skill': 'empiricismSkill' } as const)[a.casella];
    if (!campo) throw new Error('Casella di classe senza campo: ' + a.casella);
    return { caselle, atteso: { ...c, [campo]: valore }, applica };
}

/** Il Chierico: i trucchetti mancanti, poi ogni slot vuoto con un incantesimo della sua lista, diverso da slot a slot */
function preparati(c: Character): Passo {
    const passi: Passo[] = [];
    const inizio = c;
    // Libro del Mago. Le scelte libere sono indipendenti dalle aggiunte del curriculum.
    const libro = c.classId === getClassIdByName('Wizard');
    if (libro) {
        const rango = Math.ceil(c.level / 2);
        for (const r of c.level === 1 ? [...Array<number>(10).fill(0), ...Array<number>(5).fill(1)] : [rango, rango]) {
            const passo = impara(c, r, 'libro', 0);
            passi.push(passo);
            c = passo.atteso;
        }
    }
    const gia = (noti(c).byRank[0] ?? []).length;
    for (let n = libro ? 0 : getEmptySpellCount(c, 0, getCantripsKnownLimit(c), gia); n > 0; n--) {
        const passo = impara(c, 0, 'trucchetti', 0);
        passi.push(passo);
        c = passo.atteso;
    }
    // Con una preparazione esplicita, i posti guadagnati dopo non si riempiono da soli.
    if (libro) {
        const pronti = bookCantrips(c)!;
        for (const [indice, presente] of pronti.slots.entries()) {
            if (presente) continue;
            const vista = bookCantrips(c)!;
            const inc = richiedi(c, 'trucchetti', 'posto ' + (indice + 1), vista.known.find(s => vista.canPrepare(indice, s)));
            const sc = c.spellcasting!;
            const salvati = sc.preparedSlots?.[0];
            const slots = salvati?.length ? [...salvati] : vista.slots.map(s => ({ spellId: s?.id ?? null }));
            slots[indice] = { spellId: inc.id };
            c = { ...c, spellcasting: { ...sc, preparedSlots: { ...sc.preparedSlots, 0: slots } } };
            passi.push({ atteso: c, applica: pg => setBookCantrip(pg, indice, inc.id) });
        }
    }
    // Una magia non comune già appresa nel curriculum è preparabile (es. Detonate Magic).
    const diScuola = new Set(libro ? getBookSpellEntries(c).filter(x => x.source === 'curriculum').map(x => x.spellId) : []);
    for (const rango of Object.keys(c.spellcasting?.spellSlots ?? {}).map(Number).filter(r => r > 0)) {
        for (const [indice, slot] of getVisiblePreparedSlots(c, rango).entries()) {
            if (slot.spellId) continue;
            const query = { character: c, activeSubTab: 'spells', browserTarget: 'class' as const, browserArchetypeSlug: null,
                browserSlotRank: rango, browserSlotIndex: indice, browserSlotAlt: false, browserMiraculous: false };
            const offerti = getOfferedSpells(getSpells(), query, { ...DEFAULT_SPELL_BROWSER_FILTERS, rankFilter: rango })
                .filter(s => !s.isRitual && (s.rarity === 'common' || diScuola.has(s.id))).sort((x, y) => (x.id < y.id ? -1 : 1));
            const posto = 'slot ' + rango;
            const preso = richiedi(c, posto, String(indice + 1), offerti[(c.level + indice) % offerti.length]);
            const sc = c.spellcasting!;
            const slots = Array.from({ length: Math.max(indice + 1, sc.preparedSlots?.[rango]?.length ?? 0) }, (_, i) =>
                (i === indice ? { spellId: preso.id } : sc.preparedSlots?.[rango]?.[i] ?? { spellId: null }));
            c = { ...c, spellcasting: { ...sc, preparedSlots: { ...sc.preparedSlots, [rango]: slots } } };
            passi.push({ atteso: c, applica: pg => addBrowserSpellTo(pg, preso, { ...query, slotMode: true, altMode: null }) });
        }
    }
    return passi.length ? sequenza(c, passi) : invariato(inizio);
}

function firma(c: Character, variante: number, limite?: number) {
    const passi: Passo[] = [];
    const posto = 'Incantesimo Distintivo';
    const espansione = c.feats.some(f => f.level <= c.level && getFeatById(f.featId)?.id === 'signature-spell-expansion');
    const { entries, byRank } = noti(c);
    const rango = (id: string) => entries.get(getSpellByStoredId(id)?.id ?? id)?.placed;
    const aggiungi = (id: string, nome: string) => {
        const sc = c.spellcasting!;
        c = { ...c, spellcasting: { ...sc, signatureSpells: [...sc.signatureSpells ?? [], id] } };
        passi.push({ atteso: c, applica: pg => richiedi(pg, posto, nome, toggleSignatureSpellOf(pg, id)) });
    };
    for (const gruppo of Object.values(byRank)) {
        if (limite && (c.spellcasting?.signatureSpells?.length ?? 0) >= limite) break;
        if (!gruppo.length || gruppo[0].rank === 0) continue;
        if (espansione && c.spellcasting?.signatureSpells?.some(id => rango(id) === gruppo[0].rank)) continue;
        const offerte = gruppo.filter(s => !isSignatureSpell(c, s.id) && canMakeSignatureSpell(c, s.id));
        if (!offerte.length) continue;
        const selezione = offerte[variante % offerte.length];
        aggiungi(selezione.id, selezione.name);
    }
    if (espansione) for (const inc of Object.values(byRank).flat()) {
        if (inc.rank > 0 && inc.rank <= 3 && !isSignatureSpell(c, inc.id) && canMakeSignatureSpell(c, inc.id)) aggiungi(inc.id, inc.name);
    }
    const sequenzaFirme = sequenza(c, passi);
    if (limite) {
        richiedi(c, posto, 'firme di archetipo', c.spellcasting?.signatureSpells?.length === limite);
        return sequenzaFirme;
    }
    return { atteso: c, applica: (pg: Character) => controllaFirme(sequenzaFirme.applica(pg), posto) };
}

function controllaFirme(c: Character, posto: string) {
    const stato = getSignatureSpellState(c);
    if (stato.all) return c;
    // Un dono può essere appreso a un rango superiore al minimo.
    const { entries } = noti(c);
    const ranghi = stato.active.map(id => entries.get(getSpellByStoredId(id)?.id ?? id)?.learned);
    const usate = new Map<number, number>();
    // Non usare due volte la stessa firma se la magia è nota a due gradi.
    const assegna = (grado: number, viste = new Set<number>()): boolean => ranghi.some((gradi, i) => {
        if (!gradi?.has(grado) || viste.has(i)) return false;
        viste.add(i);
        const occupato = usate.get(i);
        if (occupato !== undefined && !assegna(occupato, viste)) return false;
        usate.set(i, grado);
        return true;
    });
    for (const [rango, slot] of Object.entries(c.spellcasting?.spellSlots ?? {})) {
        if (slot.max > 0) richiedi(c, posto, 'rango ' + rango, assegna(Number(rango)));
    }
    richiedi(c, posto, 'un incantesimo per rango', stato.active.length === getSignatureSpellLimit(c) && !stato.conflicts.length);
    return c;
}

function chiaviTalenti(c: Pick<Character, 'feats'>) {
    const copie = new Map<string, number>();
    return c.feats.map(f => {
        const nome = getFeatById(f.featId)?.name ?? f.featId;
        const chiave = ['talento', nome, f.level, f.slotType, f.source, f.grantedBy, f.choiceParentId].join('|');
        const copia = copie.get(chiave) ?? 0;
        copie.set(chiave, copia + 1);
        return chiave + '|' + copia;
    });
}

type Campi = Record<string, string | number | boolean>;

function registra(dati: Campi, chiave: string, valore: unknown) {
    if (valore == null) return;
    if (typeof valore === 'object') {
        for (const [k, v] of Object.entries(valore)) registra(dati, chiave + '.' + k, v);
    } else if (typeof valore === 'string' || typeof valore === 'number' || typeof valore === 'boolean') dati[chiave] = valore;
}

// R4 precede ogni migrazione che potrebbe riallineare una rappresentazione all'altra.
// Le domande dinamiche delle Dedizioni hanno l'indice nella chiave anche a casella nascosta.
function verificaMappa(c: Character, f: CharacterFeat) {
    const feat = getFeatById(f.featId);
    if (feat?.id === 'bloodline-mutation' && f.choices && Array.from(f.choices).some(x => x == null))
        throw new NonOfferta(c, 'risposta incoerente', 'Bloodline Mutation', 'posizione senza segnaposto');
    if (!feat || !f.choiceMap || !f.choices) return;
    const parsed = parseFeatChoices(feat);
    for (const [key, v] of Object.entries(f.choiceMap)) {
        const pos = /_(\d+)$/.exec(key);
        const i = pos && (key.startsWith(feat.id + '_') || key.startsWith(feat.rawId + '_'))
            ? Number(pos[1]) : parsed.findIndex(x => key === x.flag || key.endsWith('_' + x.flag));
        const array = f.choices[i];
        if (array != null && array !== v) throw new NonOfferta(c, 'risposta incoerente', key, 'choices: ' + array + ', choiceMap: ' + v);
    }
}

// Il vecchio flag senza prefisso individua la stessa casella solo se è univoco.
// Non ricostruire qui una mappa persa dall'array (o viceversa).
function mappaSalvata(f: CharacterFeat) {
    const feat = getFeatById(f.featId);
    if (!feat || !f.choiceMap) return f.choiceMap;
    const mappa = { ...f.choiceMap };
    const domande = parseFeatChoices(feat);
    domande.forEach(({ flag }, i) => {
        const key = feat.id + '_' + flag + '_' + i;
        if (mappa[flag] === undefined || key in mappa || domande.filter(d => d.flag === flag).length !== 1) return;
        mappa[key] = mappa[flag];
        delete mappa[flag];
    });
    return mappa;
}

/** Proiezione chiusa del pilota. Le posizioni delle risposte sono significative, l'ordine delle concessioni no. */
export function campiSalvati(pg: Character): Campi {
    for (const f of pg.feats) verificaMappa(pg, f);
    const c = migrateFeatIds(migrateCharacter(pg));
    const dati: Campi = {};
    for (const k of ['id', 'name', 'level', 'ancestryId', 'backgroundId', 'backgroundChoice', 'backgroundChoices', 'backgroundLoreChoice',
        'backgroundSkillChoice', 'classId', 'heritageId', 'heritageChoice', 'heritageChoices', 'heritageGrantPicks',
        'heritageSkillChoice', 'classSpecializationId', 'mastermindSkill', 'eldritchTricksterArchetype', 'deityId',
        'abilityBoosts', 'alternateAncestryBoosts', 'voluntaryFlaws', 'manualSkillTraining', 'classSkillChoice',
        'skillIncreases', 'intBonusSkills', 'chosenLanguages', 'formulas', 'deitySkillChoice', 'divineFontChoice', 'sanctification',
        'barbarianInstinctChoice', 'sorcererExemplar', 'swashbucklerStylishTricks',
        'pistoleroSkill', 'empiricismSkill', 'esoterica', 'investigatorFormulas',
        'fighterWeaponGroup', 'fighterWeaponLegendGroup', 'fighterWarriorOfLegend', 'wizardArcaneThesis', 'wizardUmtSpell', 'wizardRootedBranch'] as const) registra(dati, k, c[k]);
    registra(dati, 'wizardDailySpellshape', c.wizardDailySpellshape?.selectedFeatId);
    registra(dati, 'wizardSpellbook.curriculum', c.wizardSpellbook?.curriculum);
    registra(dati, 'rangerCompanion.tipo', c.rangerCompanion?.companionTypeId);
    registra(dati, 'rangerCompanion.specializzazioni', c.rangerCompanion?.specializations);
    registra(dati, 'rangerCompanion.avanzamento', c.rangerCompanion?.incredibleChoice);
    // Le date della scelta cambiano a ogni giro: si confrontano il talento e il suo posto
    c.fighterFlexibility?.temporaryFeats.forEach((f, i) => registra(dati, 'fighterFlexibility.' + i, slug(f.featId)));
    // Solo chi prepara dall'intera lista ha gli slot come decisione del copione (azione «preparati»)
    if (c.classId === getClassIdByName('Cleric') || c.classId === getClassIdByName('Wizard')) {
        for (const [rango, slot] of Object.entries(c.spellcasting?.preparedSlots ?? {})) {
            slot.forEach((s, i) => registra(dati, `preparato.${rango}.${i}`, s?.spellId));
        }
    }
    registra(dati, 'psychicArchetype.selectedConsciousMind', c.psychicArchetype?.selectedConsciousMind);
    registra(dati, 'psychicArchetype.selectedPsiCantrips', c.psychicArchetype?.selectedPsiCantrips);
    registra(dati, 'gunslingerArchetype.selectedWay', c.gunslingerArchetype?.selectedWay);
    registra(dati, 'swashbucklerArchetype.selectedStyle', c.swashbucklerArchetype?.selectedStyle);
    registra(dati, 'thaumaturgeArchetype.selectedImplement', c.thaumaturgeArchetype?.selectedImplement);
    registra(dati, 'werecreatureArchetype.selectedType', c.werecreatureArchetype?.selectedType);
    // Con Multitalented la Dedizione principale può diventare secondaria.
    // La scelta resta vincolata alla fonte e alla posizione nel suo libro.
    const sc = c.spellcasting;
    const fonte = sc?.archetypeCasting?.replace(/ Archetype$/, '');
    // Le scelte di Deep Lore restano per rango. Le copie in knownSpells
    // sono derivate dal livello e vengono verificate dopo il ricalcolo.
    const extra = c.spellbook?.deepLore?.extraSpells;
    // Le concessioni rigenerate a ogni livello non sono decisioni manuali.
    // L9 ne confronta identità, rango e presenza nel repertorio con la tabella risolta.
    const dedicati = new Set([...Object.values(extra ?? {}), ...sc?.grantedSpells ?? []]);
    registra(dati, 'deepLore', extra);
    registra(dati, fonte ? 'knownSpells.' + fonte : 'knownSpells', sc?.knownSpells.filter(id => !dedicati.has(id)));
    if (sc?.archetypeEntry) registra(dati, 'knownSpells.' + sc.archetypeEntry.archetype, sc.archetypeEntry.knownSpells);
    for (const e of sc?.archetypeEntries ?? []) registra(dati, 'knownSpells.' + e.archetype, e.knownSpells);
    registra(dati, 'signatureSpells', c.spellcasting?.signatureSpells);
    const ids = new Set<string>();
    for (const pet of c.pets ?? []) {
        richiedi(c, 'compagno', pet.name, !!pet.id && !ids.has(pet.id));
        ids.add(pet.id);
        registra(dati, 'compagno.' + pet.id, { type: pet.type, name: pet.name,
            companionType: isAnimalCompanionPet(pet) ? pet.data.companionType : undefined });
    }
    const chiavi = chiaviTalenti(c);
    c.feats.forEach((f, i) => {
        // Lo specchio di Combat Flexibility lo riscrive ogni ricalcolo dalla scelta salvata, già registrata qui sopra
        if (f.grantedBy === COMBAT_FLEXIBILITY_SOURCE) return;
        const { featId, level, slotType, source, grantedBy, planChoiceId, choiceParentId } = f;
        // Una posizione senza risposta può essere un buco, null dopo JSON o '' (B1833).
        // registra omette i nulli. map mantiene l'indice di ciascuna risposta effettiva.
        const choices = f.choices?.map(v => v === '' ? undefined : v);
        const choiceMap = mappaSalvata(f);
        registra(dati, chiavi[i], { featId, level, slotType, source, grantedBy, choices, choiceMap, planChoiceId, choiceParentId });
    });
    return dati;
}

// Elenco chiuso dei lettori di getFeaturePlanChoices. Nessuna casella esclusa:
// un nuovo id senza lettore deve rendere visibile il buco nel banco.
function leggiPrivilegio(c: Character, box: PlanChoice, addestramenti: string[]): string | undefined {
    const { id } = box;
    if (id.startsWith('wizard-curriculum-')) {
        const curriculum = c.wizardSpellbook?.curriculum;
        return curriculum && curriculum.schoolId === getCharacterArcaneSchool(c)?.id ? curriculum.picks[id] : undefined;
    }
    const specializzazione = () => typeof c.classSpecializationId === 'string'
        ? getSpecializationById(c.classSpecializationId)?.name : undefined;
    switch (id) {
        case 'classSpecialization':
        case 'secondaryClassSpecialization': {
            const scelta = id === 'classSpecialization' ? c.classSpecializationId : c.secondaryClassSpecializationId;
            return Array.isArray(scelta) ? scelta.find(v => box.options.some(o => o.value === v)) : scelta;
        }
        case 'oracle-mystery-lore':
        case 'second-oracle-mystery-lore': return c.oracleMysteryLore;
        case 'sorcerer-exemplar':
        case 'second-sorcerer-exemplar': return getClassExemplar(c);
        case 'wizard-element':
        case 'second-wizard-element': return c.wizardElement;
        case 'second-psychic-subconscious': return getPsychicSubconsciousMind(c)?.id;
        case 'second-class-skill': return c.secondaryClassSkillChoice;
        // La scelta di un'altra classe resta salvata ma la casella è vuota (correttivo R9 della #824)
        case 'class-skill': return getValidClassSkillChoice(classes.find(x => x.id === c.classId), c.classSkillChoice);
        case 'deity-skill': return c.deitySkillChoice;
        case 'witch-hex': return c.witchHexSpell || 'patrons-puppet';
        case 'barbarian-animal': return getAnimalChoice(c);
        case 'druid-voice-of-nature': return c.druidVoiceOfNature;
        case 'champion-devotion': return c.championDevotionChoice;
        case 'monk-qi-tradition': return c.monkQiTradition;
        case 'cleric-font': return c.divineFontChoice;
        case 'empiricism-skill': return c.empiricismSkill;
        case 'esoterica-skill': return c.esoterica?.skill;
        case 'esoterica-divine': return c.esoterica?.divineCantrip;
        case 'esoterica-occult': return c.esoterica?.occultCantrip;
        case 'wizard-school': return getCharacterArcaneSchool(c)?.id;
        case 'wizard-thesis': return c.wizardArcaneThesis || getAllArcaneTheses().find(t => t.name === specializzazione())?.id;
        case 'wizard-exp-feat': return c.feats.find(f => f.grantedBy === 'experimental-spellshaping')?.featId;
        case 'wizard-exp-daily': return c.wizardDailySpellshape?.selectedFeatId;
        case 'wizard-umt-feat': return getUmtFeatEntry(c)?.featId;
        case 'wizard-umt-spell': return c.wizardUmtSpell;
        case 'animist-practice': return c.animistApparitions?.animisticPractice
            || Object.values(ANIMISTIC_PRACTICES).find(p => p.name === specializzazione())?.id;
        case 'necromancer-fatalMethod':
        case 'necromancer-grimFascination': {
            const scelte = [c.classSpecializationId].flat();
            const opzioni = id === 'necromancer-fatalMethod' ? FATAL_METHODS : GRIM_FASCINATIONS;
            return opzioni.find(o => scelte.includes(o.id))?.id;
        }
        case 'exemplar-epithet-root': return c.exemplarEpithets?.root;
        case 'exemplar-epithet-dominion': return c.exemplarEpithets?.dominion;
        case 'exemplar-epithet-sovereignty': return c.exemplarEpithets?.sovereignty;
        case 'background-sign':
        case 'background-suit':
        case 'background-zodiac': return c.backgroundChoice;
        case 'background-alignedSuit': return c.backgroundChoices?.alignedSuit;
        case 'background-misalignedSuit': return c.backgroundChoices?.misalignedSuit;
        case 'background-spell': return c.backgroundChoices?.spell;
        case 'background-overlap': return c.skillIncreases?.[0];
        case 'background-lore': {
            const lore = getBackgroundLorePick(c, 0);
            const background = backgrounds.find(b => b.id === c.backgroundId);
            if (!lore || !backgroundLoreIsTerrain(background?.description)) return lore;
            const terreno = normalizeLoreName(lore);
            return getTerrainLoreOptions(c, 'en', background?.description, lore).some(o => o.value === terreno) ? terreno : lore;
        }
        case 'heritage-skill': return getHeritageSkillPick(c);
        case 'heritage-spell':
        case 'heritage-tradition': return c.heritageChoice;
    }

    const indicizzata = /^(.+)-(\d+)$/.exec(id);
    if (indicizzata) {
        const i = Number(indicizzata[2]);
        switch (indicizzata[1]) {
            case 'class-training': return addestramenti[i];
            case 'fighter-flexibility': return getFighterFlexibilityState(c).temporaryFeats[i]?.featId;
            case 'widespread': return getWidespreadFeatSlots(c).find(s => s.index === i)?.fascination;
            case 'exemplar-ikon': return c.exemplarIkons?.selectedIkons?.[i];
            case 'background-lore': return getBackgroundLorePick(c, i - 1);
            case 'heritage-grant': return c.heritageGrantPicks?.[i];
            case 'eternal-guide': return c.animistApparitions?.eternalGuideSettlement;
            case 'runic-tattoo': return c.runesmithData?.tattoo || '__none';
            case 'deep-lore': return c.spellbook?.deepLore?.extraSpells?.[i];
            case 'arcane-evolution-spell': return getEvolutionPick(c, 'arcane');
            case 'occult-evolution-spell': return getEvolutionPick(c, 'occult');
            case 'crossblooded-exemplar': return getSecondaryExemplar(c);
            case 'sacred-spells-benefit': return getSacredBenefitChoice(c);
        }
    }
    // Le altre domande dell'origine hanno il flag del dato dopo il prefisso.
    if (box.parentId === 'background' || box.parentId === 'heritage') {
        const origine = box.parentId;
        const flag = nomeCasella(box);
        const background = origine === 'background';
        const speciale = background && (flag === PERSONA_FLAG || flag === getBackgroundWeaponChoice(c.backgroundId)?.flag);
        if (speciale || getOriginChoices(origine, background ? c.backgroundId : c.heritageId).some(o => o.flag === flag)) {
            return (background ? c.backgroundChoices : c.heritageChoices)?.[flag];
        }
    }
    const doppia = /^(blessed-blood|sacred-spells|greater-crossblooded-gift)-(\d+)-(\d+)$/.exec(id);
    if (doppia) {
        const mappa = c.feats[Number(doppia[2])]?.choiceMap;
        const posto = Number(doppia[3]);
        const flag = doppia[1] === 'sacred-spells' ? SACRED_PICK_KEYS[posto]
            : (doppia[1] === 'blessed-blood' ? 'blessed' : 'crossGift') + posto;
        return mappa?.[flag];
    }
    switch (/^legacy-\d+-(.+)$/.exec(id)?.[1]) {
        case 'boundSite': return getGhostSummary(c).boundSite;
        case 'unfinishedBusiness': return getGhostSummary(c).unfinishedBusiness;
        case 'unitedCompanion': return getUnitedCompanion(c)?.name;
        case 'dragonType': return getDragonDiscipleType(c);
    }
    for (const fonte of COMPANION_SOURCES) {
        const stato = c[COMPANION_FIELDS[fonte]];
        if (id === `companion-${fonte}-type`) return stato?.companionTypeId;
        if (id === `companion-${fonte}-advancement`) return stato?.incredibleChoice;
    }
    throw new Error('Casella del piano senza lettore R6: ' + id);
}

// R6 è indipendente dalla conservazione. Il piano non decide mai quali chiavi confrontare.
function verificaPiano(c: Character) {
    const extra = c.spellbook?.deepLore?.extraSpells;
    if (extra) {
        const attivo = c.feats.some(f => f.level <= c.level && slug(f.featId) === 'deep-lore');
        for (const [rango, id] of Object.entries(extra)) {
            const copie = c.spellcasting?.knownSpells.filter(x => x === id).length ?? 0;
            const previsto = attivo && !!c.spellcasting?.spellSlots[Number(rango)]?.max;
            richiedi(c, 'Deep Lore', id, copie === Number(previsto));
        }
    }
    const addestramenti = getSkillTrainingSlotPicks(c);
    for (const box of getFeaturePlanChoices(c, etichette)) {
        if (box.level > c.level) continue;
        const letto = leggiPrivilegio(c, box, addestramenti) ?? '';
        if (box.value === letto) continue;
        // Il piano può esporre l'ID Foundry di un talento salvato con lo slug.
        const talento = /^fighter-flexibility-|^wizard-(exp-feat|exp-daily|umt-feat)$/.test(box.id);
        if (talento && letto && box.value && slug(box.value) === slug(letto)) continue;
        throw new NonOfferta(c, 'risposta incoerente', box.id, 'piano: ' + box.value + ', lettore: ' + letto);
    }
    for (const [i, f] of c.feats.entries()) {
        if (f.level > c.level || (!f.choices?.length && !f.choiceMap)) continue;
        const feat = getFeatById(f.featId);
        if (!feat) continue;
        for (const box of getFeatPlanChoices(c, etichette, i)) {
            if (box.level > c.level) continue;
            const flag = flagDi(f, box);
            const dato = getFeatChoiceValue(f, feat, flag, box.choiceIndex);
            let letto = dato;
            if (feat.id === 'quah-bond' && f.choices?.[0]?.endsWith(' Lore')) {
                if (flag === 'grantPick_0') letto = 'Lore';
                if (flag === 'quahLore') letto = f.choices[0];
            }
            if (feat.id === 'animist-dedication') {
                if (flag === 'apparition') letto = getDedicationApparition(c)?.id;
                if (flag === 'apparitionAttunement') letto = getDedicationApparition(c, true)?.id ?? 'none';
            }
            if (feat.id === "kreighton's-cognitive-crossover") {
                const { picks, lore } = crossoverPicks(f, etichette.language);
                letto = flag === 'crossoverLore' ? lore : picks[CROSSOVER_FLAGS.indexOf(flag)]?.value;
            }
            if (feat.id === 'sorcerer-dedication' && flag === 'bloodline') letto = getDedicationBloodlineKey(f);
            if (feat.id === 'sorcerer-dedication' && flag === 'draconicExemplar') letto = getDedicationExemplar(c, f);
            if (feat.id === 'psychic-dedication' && flag === 'consciousMind') letto = getArchetypeConsciousMind(c)?.id;
            if (feat.id === 'psychic-dedication' && flag === 'psiCantrip') letto = getArchetypePsiCantrips(c)[0];
            if ((dato || letto) && box.value !== (letto ?? '')) {
                throw new NonOfferta(c, 'risposta incoerente', box.id, 'piano: ' + box.value + ', lettore: ' + letto);
            }
        }
    }
}

/** I campi delle voci date dai talenti concessi: le scrive il ricalcolo, e fino a lì possono mancare. Se ci sono, sono già quelle attese. */
function inArrivo({ atteso, nipoti }: Passo): Set<string> {
    if (!nipoti?.length) return new Set();
    const senza = campiSalvati({ ...atteso, feats: atteso.feats.filter(f => !nipoti.includes(f)) });
    return new Set(Object.keys(campiSalvati(atteso)).filter(k => !(k in senza)));
}

function confronta(c: Character, attesi: Campi, dopo?: Set<string>) {
    const salvati = campiSalvati(c);
    for (const k of new Set([...Object.keys(attesi), ...Object.keys(salvati)])) {
        if (salvati[k] === attesi[k] || (!(k in salvati) && dopo?.has(k))) continue;
        const posto = k.startsWith('talento|') ? 'concessione o talento' : 'decisione persa';
        const nome = k.endsWith('.draconicExemplar') ? 'exemplar ' + k : k;
        throw new NonOfferta(c, posto, nome + '=' + (attesi[k] ?? 'assente'), 'salvato: ' + (salvati[k] ?? 'assente'));
    }
}

function verificaSalvataggio(c: Character) {
    if (isBlankCharacter(c)) return;
    // Solo quelle nei posti attuali devono essere attive.
    for (const lingua of getLanguageChoices(c).chosenLanguages) {
        richiedi(c, 'lingue', lingua, c.languages?.includes(lingua));
    }
    if (!flushCharacterStorage().ok) throw new Error(c.name + ': salvataggio fallito');
    const salvati: Character[] = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) ?? '[]');
    const salvato = salvati.find(x => x.id === c.id);
    if (!salvato || salvato.updatedAt !== c.updatedAt || !sameCharacterContent(c, salvato)) {
        throw new Error(c.name + ': salvataggio diverso dalla scheda');
    }
}

function conferma(aggiornato: Character, attesi: Campi) {
    const prima = loadCharacters();
    try {
        const confermato = commitCharacterUpdate(aggiornato);
        verificaPiano(confermato);
        confronta(confermato, attesi);
        verificaSalvataggio(confermato);
        return confermato;
    } catch (errore) {
        if (!saveCharacters(prima, { immediate: true }).ok) throw new Error(aggiornato.name + ': ripristino fallito');
        throw errore;
    }
}

type Dono = { featId: string; level: number; slotType: 'general' | 'class'; grantedBy: string; armaSemplice?: true };
/**
 * I talenti che la dottrina del Chierico e Warrior of Legend danno col loro testo (Player Core, «Doctrine»; Divine Mysteries, «Battle
 * Creed»; War of Immortals, «Warrior of Legend»). L'elenco è scritto qui dal testo, non letto dall'app: solo le etichette sono le sue.
 */
const DONI: Record<string, Dono[]> = {
    'Cloistered Cleric': [{ featId: 'domain-initiate', level: 1, slotType: 'class', grantedBy: CLOISTERED_DOMAIN_GRANT }],
    Warpriest: [
        { featId: 'shield-block', level: 1, slotType: 'general', grantedBy: WARPRIEST_SHIELD_BLOCK_GRANT },
        { featId: 'deadly-simplicity', level: 1, slotType: 'class', grantedBy: WARPRIEST_DEADLY_SIMPLICITY_GRANT, armaSemplice: true },
    ],
    'Battle Creed': [
        { featId: 'deadly-simplicity', level: 1, slotType: 'class', grantedBy: BATTLE_CREED_DEADLY_SIMPLICITY_GRANT, armaSemplice: true },
        { featId: 'reactive-strike', level: 9, slotType: 'class', grantedBy: BATTLE_CREED_REACTIVE_STRIKE_GRANT },
    ],
    Vindicator: [{ featId: 'deadly-simplicity', level: 1, slotType: 'class', grantedBy: VINDICATOR_DEADLY_SIMPLICITY_GRANT, armaSemplice: true }],
    'Warrior of Legend': [{ featId: 'diehard', level: 1, slotType: 'general', grantedBy: WARRIOR_OF_LEGEND_GRANT }],
};
const ETICHETTE_DONI = new Set(Object.values(DONI).flat().map(d => d.grantedBy));

/** «If your deity's favored weapon is a simple weapon or an unarmed attack», dai dati grezzi della divinità e delle armi */
function armaPreferitaSemplice(c: Character, vindicator: boolean): boolean {
    const nome = getDeities().find(d => d.id === c.deityId)?.name;
    const armi = getDeityData().find(d => d.name === nome)?.weapons ?? [];
    return armi.some(a => (vindicator && a.name.toLowerCase() === 'fist') || getWeapons().some(w =>
        w.name.toLowerCase() === a.name.toLowerCase() && ['simple', 'unarmed'].includes(w.category)
        && (!vindicator || /d4\b/.test(w.damage ?? ''))));
}

export function doniDovuti(c: Character): CharacterFeat[] {
    const classe = classes.find(x => x.id === c.classId)?.name;
    const vindicator = classe === 'Ranger' && getSpecializationById(String(c.classSpecializationId))?.name === 'Vindicator';
    // senza una dottrina scelta la scheda dà quella predefinita, Cloistered Cleric
    const fonte = vindicator ? 'Vindicator' : classe === 'Fighter' ? (c.fighterWarriorOfLegend ? 'Warrior of Legend' : undefined)
        : classe === 'Cleric' ? (typeof c.classSpecializationId === 'string' && getSpecializationById(c.classSpecializationId)?.name) || 'Cloistered Cleric' : undefined;
    // Il livello governa la prima concessione. Finché resta la fonte, scendere non cancella la voce (B1834).
    return (DONI[fonte ?? ''] ?? [])
        .filter(d => (d.level <= c.level || c.feats.some(f => f.grantedBy === d.grantedBy)) && (!d.armaSemplice || armaPreferitaSemplice(c, vindicator)))
        .map(({ featId, level, slotType, grantedBy }) => ({ featId, level, source: 'bonus', slotType, grantedBy }));
}

// Le fonti vengono risolte dai dati sulla classe e sulle scelte dichiarate.
// Le copie ancora dovute conservano tutte le risposte già presenti.
function diClasse(c: Character): Character {
    const doni = doniDovuti(c);
    const obbligo = getCharacterClassArchetype(c);
    const dedizione = getEldritchDedicationSlug(c);
    const privilegi = getClassFeatureFeatGrants(c);
    const feats = senzaCopie(c.feats, f => {
        if (f.grantedBy === ELDRITCH_TRICKSTER_GRANT) return slug(f.featId) !== dedizione;
        if (f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX)) {
            return !privilegi.some(p => f.grantedBy === CLASS_FEATURE_FEAT_GRANT_PREFIX + p.feature && slug(f.featId) === p.featId);
        }
        if (f.grantedBy && ETICHETTE_DONI.has(f.grantedBy)) return !doni.some(d => d.grantedBy === f.grantedBy && d.featId === slug(f.featId));
        return false;
    });
    for (const dono of doni) {
        if (!feats.some(f => f.grantedBy === dono.grantedBy)) feats.push(dono);
    }
    function concedi(f: CharacterFeat) {
        if (feats.some(g => slug(g.featId) === slug(f.featId) && g.level <= f.level)) return;
        feats.push(f);
    }
    if (dedizione) concedi({ featId: dedizione, source: 'bonus', slotType: 'archetype', level: 1, grantedBy: ELDRITCH_TRICKSTER_GRANT });
    if (typeof c.classSpecializationId === 'string') {
        for (const g of getGrantedFeatsForSpecialization(c.classId, c.classSpecializationId)) {
            concedi({ featId: g.featId, source: g.source, slotType: g.slotType, level: g.grantedAtLevel,
                grantedBy: specializationGrantTag(c.classSpecializationId) });
        }
    }
    for (const g of privilegi) concedi({ featId: g.featId, source: 'bonus', slotType: g.slotType, level: g.level,
        grantedBy: CLASS_FEATURE_FEAT_GRANT_PREFIX + g.feature });
    if (obbligo && c.level >= obbligo.grantedAtLevel && !feats.some(f => slug(f.featId) === obbligo.dedicationId)) {
        const level = obbligo.grantedAtLevel;
        const i = feats.findIndex(f => f.level === level && f.slotType === 'class' && !f.grantedBy);
        const voce: CharacterFeat = { featId: obbligo.dedicationId, source: 'class', slotType: 'class', level, grantedBy: obbligo.grantId };
        feats.splice(i < 0 ? feats.length : i, i < 0 ? 0 : 1, voce);
        // ciò che la Dedizione imposta dà a sua volta (Battle Harbinger: Toughness)
        feats.push(...figli({ ...c, feats }, voce));
    }
    return { ...c, feats };
}

function cambiaClasse(c: Character, classId: string, classSpecializationId?: string) {
    const vecchio = typeof c.classSpecializationId === 'string' && specializationGrantTag(c.classSpecializationId);
    const precedente = getCharacterClassArchetype(c);
    const nuova = { ...c, classId, classSpecializationId };
    const obbligo = getCharacterClassArchetype(nuova);
    nuova.feats = senzaCopie(c.feats, f => (!!vecchio && f.grantedBy === vecchio && c.classSpecializationId !== classSpecializationId)
        || (!!precedente && f.grantedBy === precedente.grantId && precedente.grantId !== obbligo?.grantId));
    return diClasse(nuova);
}

// La scelta che background o retaggio fissano sul talento concesso («you gain the Assurance skill feat in Athletics»), letta dai
// GrantItem dei dati. Quando il valore (Scholar) o il talento concesso (Conservator) dipende da un'altra scelta («{item|…}»)
// l'atteso non si sa calcolare: il comando si rifiuta, invece di passare senza aver controllato nulla.
type RegolaConcessione = { key: string; uuid?: string; preselectChoices?: Record<string, string> };
function rifiutaSceltaDipendente(nome: string, regole: unknown) {
    const dipendente = ((regole ?? []) as RegolaConcessione[]).some(r => r.key === 'GrantItem' && r.preselectChoices
        && [r.uuid ?? '', ...Object.values(r.preselectChoices)].some(v => v.includes('{')));
    if (dipendente) throw new Error(nome + ': la scelta fissata dipende da un\'altra scelta, caso non coperto dal banco');
}

function sceltaFissata(regole: unknown, featId: string): Pick<CharacterFeat, 'choices' | 'choiceMap'> | undefined {
    const feat = getFeatById(featId);
    if (!feat) return undefined;
    for (const r of (regole ?? []) as RegolaConcessione[]) {
        if (r.key !== 'GrantItem' || !r.uuid || !r.preselectChoices || resolveGrantedFeat(r.uuid)?.id !== feat.id) continue;
        const flags = parseFeatChoices(feat).map(x => x.flag);
        const choiceMap = Object.fromEntries(Object.entries(r.preselectChoices).filter(([flag, v]) => flags.includes(flag) && !v.includes('{')));
        if (Object.keys(choiceMap).length) return { choiceMap, choices: flags.map(flag => choiceMap[flag] ?? '') };
    }
    return undefined;
}

function origine(c: Character, prima: Character) {
    const bg = backgrounds.find(b => b.id === c.backgroundId);
    const retaggio = c.heritageId ? getHeritageById(c.heritageId) : undefined;
    const feats = senzaCopie(c.feats, f =>
        (prima.ancestryId !== c.ancestryId && f.grantedBy === 'ancestry-feature:aquatic-adaptation')
        || (prima.backgroundId !== c.backgroundId && (isBackgroundOwnEntry(prima.backgroundId, f) || f.grantedBy === BACKGROUND_GRANT_PREFIX + prima.backgroundId))
        || (prima.heritageId !== c.heritageId && (isHeritagePickFeat(f) || f.grantedBy === HERITAGE_GRANT_PREFIX + prima.heritageId)));
    const aggiungi = (f: CharacterFeat) => {
        const feat = getFeatById(f.featId);
        const copie = feats.filter(g => slug(g.featId) === slug(f.featId) && g.level <= 1);
        if (!copie.some(g => g.grantedBy === f.grantedBy) && copie.length < (feat ? limiteCopie(feat) : 1)) feats.push(f);
    };
    if (ancestries.find(a => a.id === c.ancestryId)?.featureNames?.includes('Aquatic Adaptation')) {
        aggiungi({ featId: 'breath-control', level: 1, source: 'bonus', grantedBy: 'ancestry-feature:aquatic-adaptation' });
    }
    if (c.heritageId) for (const featId of getHeritageGrantedFeatIds(c)) {
        aggiungi({ featId, level: 1, source: 'heritage', slotType: 'ancestry', grantedBy: HERITAGE_GRANT_PREFIX + c.heritageId,
            ...sceltaFissata(retaggio?.rules, featId) });
    }
    if (bg) {
        const regole = getBackgrounds().find(b => b.id === bg.id)?.rules;
        for (const featId of getBackgroundGrantedFeatIds(c)) {
            aggiungi({ featId, level: 1, source: 'bonus', slotType: 'skill', grantedBy: BACKGROUND_GRANT_PREFIX + bg.id,
                ...sceltaFissata(regole, featId) });
        }
        for (const featId of backgroundItemFeatIds(bg)) {
            const lore = slug(featId) === 'additional-lore' && bg.loreOptions?.[0];
            aggiungi({ featId, level: 1, source: 'bonus', choices: lore ? [lore] : undefined, ...sceltaFissata(regole, featId) });
        }
    }
    return { ...c, feats };
}

/** Dove la scheda salva la risposta a una casella di retaggio o background: `leggiPrivilegio` al contrario. */
function conRisposta(c: Character, box: PlanChoice, valore: string): Character {
    switch (box.id) {
        case 'background-overlap': return { ...c, skillIncreases: { ...c.skillIncreases, 0: valore } };
        case 'background-lore': return { ...c, backgroundLoreChoice: valore };
        case 'background-sign':
        case 'background-suit':
        case 'background-zodiac': return { ...c, backgroundChoice: valore };
        case 'heritage-skill': return { ...c, heritageSkillChoice: valore };
        case 'heritage-spell':
        case 'heritage-tradition': return { ...c, heritageChoice: valore };
    }
    const posto = /^heritage-grant-(\d+)$/.exec(box.id)?.[1];
    if (posto) {
        const heritageGrantPicks = [...c.heritageGrantPicks ?? []];
        heritageGrantPicks[Number(posto)] = valore;
        return { ...c, heritageGrantPicks };
    }
    if (/^background-lore-\d+$/.test(box.id)) throw new Error('Casella di origine non coperta dal banco: ' + box.id);
    const campo = box.parentId === 'background' ? 'backgroundChoices' : 'heritageChoices';
    return { ...c, [campo]: { ...c[campo], [nomeCasella(box)]: valore } };
}

/** Riempie tutte le caselle vuote di retaggio e background, anche quelle che una risposta apre. */
function caselleOrigine(c: Character, a: Extract<Azione, { a: 'origine' }>): Passo {
    const prima = c;
    const passi: Passo[] = [];
    // L'abilità a scelta del background (Martial Disciple) sta in una riga propria del piano, col talento che ne dipende
    const dati = getBackgrounds().find(b => b.id === c.backgroundId);
    const [posto] = getChoiceSlots(c, 'backgroundSkill');
    if (posto?.options.length && !posto.value) {
        const offerte = posto.options.filter(o => !a.riservate.includes(o.toLowerCase()));
        const abilita = richiedi(c, a.a, 'abilità del background', offerte[a.variante % offerte.length]);
        const regola = (dati?.rules as Array<{ key?: string; uuid?: string; predicate?: unknown[] }> | undefined)
            ?.find(r => r.key === 'GrantItem' && r.predicate?.some(x => typeof x === 'string' && x.endsWith(':' + abilita.toLowerCase())));
        const talento = resolveGrantedFeat(regola?.uuid ?? '');
        c = { ...c, backgroundSkillChoice: abilita, feats: talento ? [...c.feats, { featId: talento.id, level: 1, source: 'bonus', slotType: 'skill',
            grantedBy: BACKGROUND_SKILL_GRANT_PREFIX + c.backgroundId }] : c.feats };
        passi.push({ atteso: c, caselle: [{ id: 'choice-backgroundSkill-1-0', valore: abilita }],
            applica: pg => applyCharacterChoice(pg, 'backgroundSkill', undefined, [abilita]) });
    }
    const vuota = (pg: Character) => getFeaturePlanChoices(pg, etichette)
        .find(b => (b.parentId === 'background' || b.parentId === 'heritage') && b.level <= pg.level && !b.value);
    for (let box = vuota(c); box; box = vuota(c)) {
        const { id } = box;
        const offerte = box.options.filter(o => !a.riservate.includes(o.label.toLowerCase()));
        const { value } = richiedi(c, a.a, id, offerte[a.variante % offerte.length]);
        const dopo = conRisposta(c, box, value);
        c = origine(dopo, dopo);
        passi.push({ atteso: c, caselle: [{ id, valore: value }],
            applica: pg => richiedi(pg, a.a, id, getFeaturePlanChoices(pg, etichette).find(b => b.id === id)).select(pg, value) });
        if (passi.length > 20) throw new Error('Caselle di origine senza fine ' + id);
    }
    richiedi(prima, a.a, a.minime + ' caselle', passi.length >= a.minime);
    return sequenza(prima, passi);
}

/**
 * Ogni comando dichiara prima della trasformazione lo stato atteso, partendo dalle sole
 * decisioni precedenti, dal copione e dalle offerte e concessioni dei dati. Anche nelle
 * sequenze si usano solo le risposte previste. Fuori dall'impronta ogni valore resta
 * identico dopo migrazione, dentro deve coincidere con il dichiarato (array e mappa
 * concordi). Solo un nuovo ID tecnico si lega alla prima assegnazione. Le caselle
 * presenti nel piano hanno un controllo ulteriore rispetto ai lettori della scheda.
 */
function impronta(c: Character, a: Azione, risposte: Risposte): Passo {
    const lv = a.livello;
    switch (a.a) {
        case 'nuovo':
            return { atteso: { ...c, name: a.nome, level: 1, abilityBoosts: { ancestry: [], background: [], class: 'str', free: [], levelUp: {} } },
                applica: pg => prepareStoredCharacter({ ...pg, name: a.nome }) };
        case 'livello':
            richiedi(c, 'livello', String(lv), Number.isInteger(lv) && lv >= 1 && lv <= 20);
            return { atteso: diClasse({ ...c, level: lv }), applica: pg => ({ ...pg, level: lv }) };
        case 'salva': return invariato(c);
        // Spendere risorse non cambia nessuna decisione.
        case 'spendi': return { atteso: c, applica: pg => spendi(pg, a.seme) };
        // Nemmeno un oggetto indossato o impugnato.
        case 'equipaggia': return { atteso: c, applica: pg => equipaggia(pg, a.tipo, a.nome) };
        case 'stirpe': {
            const stirpe = perNome(c, a.a, a.nome, ancestries);
            const atteso = { ...c, ancestryId: stirpe.id, heritageId: '', heritageSkillChoice: undefined,
                heritageGrantPicks: undefined, heritageChoices: undefined };
            if (stirpe.id !== c.ancestryId) {
                atteso.abilityBoosts = { ...c.abilityBoosts, ancestry: [] };
                if (c.voluntaryFlaws) atteso.voluntaryFlaws = sanitizeVoluntaryFlaws(c.voluntaryFlaws,
                    getEffectiveAncestryBoosts(stirpe, c.alternateAncestryBoosts).flaws);
            }
            return { atteso: origine(atteso, c), applica: pg => applyAncestrySelection(pg, stirpe.id) };
        }
        case 'background': {
            const bg = perNome(c, a.a, a.nome, backgrounds);
            rifiutaSceltaDipendente(bg.name, getBackgrounds().find(b => b.id === bg.id)?.rules);
            const fisso = getForcedBackgroundBoost(bg);
            const atteso = origine({ ...c, backgroundId: bg.id, backgroundChoices: bg.id === c.backgroundId ? c.backgroundChoices : undefined,
                backgroundChoice: bg.id === c.backgroundId ? c.backgroundChoice : undefined,
                backgroundSkillChoice: undefined, backgroundLoreChoice: undefined, skillIncreases: { ...c.skillIncreases },
                abilityBoosts: { ...c.abilityBoosts, background: fisso ? [fisso] : [] } }, c);
            const addestrate = getClassTrainedSkills(classes.find(x => x.id === c.classId), c);
            if (findBackgroundClassSkillOverlap(bg.trainedSkills, addestrate, undefined) === null) delete atteso.skillIncreases[0];
            return { atteso, applica: pg => richiedi(pg, a.a, a.nome, applyBackgroundSelection(pg, bg.id, undefined, undefined)) };
        }
        case 'classe': {
            const classe = perNome(c, a.a, a.nome, classes);
            // Lo Psichico riceve la chiave dalla mente, anche se la classe precedente usava già Int o Car.
            const chiave = classe.name === 'Psychic'
                ? (getPsychicSubconsciousMind(c)?.keyAbility ?? '')
                : sanitizeClassBoost(c.abilityBoosts.class, getClassKeyAbilityOptions(classe.id, classe.keyAbility));
            const atteso = { ...(classe.id === c.classId ? c : cambiaClasse(c, classe.id)),
                abilityBoosts: { ...c.abilityBoosts, class: chiave as Character['abilityBoosts']['class'] }, skillIncreases: { ...c.skillIncreases } };
            const bonus = c.skillIncreases[0];
            if (bonus && !getClassTrainedSkills(classe, atteso).some(x => x.toLowerCase() === bonus.toLowerCase())) delete atteso.skillIncreases[0];
            return { atteso, applica: pg => applyClassSelection(pg, classe.id) };
        }
        case 'retaggio': {
            const id = perNome(c, a.a, a.nome, [...getHeritagesForAncestry(c.ancestryId), ...getVersatileHeritages()]).id;
            const atteso = id === c.heritageId ? c : origine({ ...c, heritageId: id, heritageChoice: undefined,
                heritageSkillChoice: undefined, heritageGrantPicks: undefined, heritageChoices: undefined }, c);
            return { atteso, applica: pg => selectHeritage(pg, id) };
        }
        case 'talento retaggio': return talento(c, 'retaggio', a.nome);
        case 'talento': return talento(c, a.posto, a.nome);
        case 'specializzazione': {
            const box = richiedi(c, a.a, a.nome, getFeaturePlanChoices(c, etichette).find(b => b.id === 'classSpecialization'));
            const id = richiedi(c, a.a, a.nome, box.options.find(o => o.label === nomeNelMenu(a.nome))).value;
            return { atteso: cambiaClasse(c, c.classId, id), applica: pg => box.select(pg, id) };
        }
        case 'concessione': {
            const voce = c.feats[indiceTalento(c, a.nome, a.copia)];
            richiedi(c, 'concessione', a.nome, voce.level === lv && !!voce.grantedBy);
            return invariato(c);
        }
        case 'sostituzioni': return sostituzioni(c, a);
        case 'divinità': {
            const deityId = perNome(c, a.a, a.nome, getDeities()).id;
            // la finestra delle divinità salva solo questa scelta; l'arma preferita può dare o togliere Deadly Simplicity
            return { atteso: diClasse({ ...c, deityId }), applica: pg => recalculateCharacter({ ...pg, deityId }) };
        }
        case 'santità': {
            const offerte = canChooseSanctification(c) ? getSanctificationOptions(c) : [];
            const sanctification = richiedi(c, a.a, a.valore, offerte.find(o => o === a.valore), offerte.join());
            return { atteso: { ...c, sanctification }, applica: pg => recalculateCharacter({ ...pg, sanctification }) };
        }
        case 'privilegio': return privilegio(c, a);
        case 'scelta classe': {
            const offerte = getChoiceSlots(c, a.tipo, lv)[0]?.options ?? [];
            const valore = richiedi(c, a.a, a.tipo + ' ' + a.valore, offerte.find(o => o === a.valore), offerte.join());
            const campo = a.tipo === 'fighterWeaponLegend' ? 'fighterWeaponLegendGroup' : a.tipo;
            const atteso: Character = { ...c, [campo]: valore };
            return { atteso: a.tipo === 'fighterWarriorOfLegend' ? diClasse(atteso) : atteso, applica: pg => applyCharacterChoice(pg, a.tipo, lv, [valore]) };
        }
        case 'preparati': return preparati(c);
        case 'repertorio': return repertorio(c, undefined, a.giro);
        case 'incantesimo': return repertorio(c, a);
        case 'firma': return firma(c, a.variante, a.limite);
        case 'scelta': return scelta(c, a, risposte);
        case 'origine': return caselleOrigine(c, a);
        case 'aumenti iniziali': return aumenti(c, a);
        case 'aumenti': {
            const { required, usedInBlock } = getLevelUpBoostRules(c.variantRules, c.abilityBoosts.levelUp, lv);
            const scelti = a.nomi.reduce<AbilityName[]>((v, nome) => toggleLevelUpBoost(v, nome, required, usedInBlock), []);
            richiedi(c, a.a, a.nomi.join(','), hasAbilityBoostAtLevel(lv) && scelti.length === required && a.nomi.length === required);
            const abilityBoosts = { ...c.abilityBoosts, levelUp: { ...c.abilityBoosts.levelUp, [lv]: scelti } };
            return { atteso: { ...c, abilityBoosts, intBonusSkills: bonusInt(c, abilityBoosts, lv) },
                applica: pg => applyLevelUpBoosts(pg, lv, scelti) };
        }
        case 'addestramento': return addestramento(c, a);
        case 'abilità': {
            const prima = getSkillProficienciesBeforeIncrease(c, lv);
            const opzioni = getIncreasableSkills(prima, lv);
            const abilita = opzioni.find(s => a.nome ? s.name.toLowerCase() === a.nome : !a.riservate.includes(s.name.toLowerCase()));
            const presa = richiedi(c, a.a, a.nome ?? 'libera', getCharacterSkillIncreaseLevels(c).includes(lv) && abilita);
            if (a.grado) richiedi(c, a.a, presa.name + ' ' + a.grado, getNextProficiency(getSkillRank(prima, presa.name)) === a.grado);
            return { atteso: { ...c, skillIncreases: { ...c.skillIncreases, [lv]: presa.name } },
                applica: pg => applySkillIncrease(pg, lv, presa.name) };
        }
        case 'abilità extra': {
            // La finestra (SwashbucklerModal) offre le sole abilità ammesse. Il grado di partenza conta anche l'aumento ordinario del livello.
            const posto = STYLISH_TRICKS_LEVELS.findIndex(l => l === lv);
            const nome = richiedi(c, a.a, a.nome, posto >= 0 && getStylishTricksSkills(c).find(s => s.toLowerCase() === a.nome));
            const prima = c.skills.find(s => s.name === nome)?.proficiency ?? 'untrained';
            richiedi(c, a.a, nome + ' ' + a.grado, getNextProficiency(prima) === a.grado, 'parte da ' + prima);
            const swashbucklerStylishTricks = [0, 1, 2].map(i => (i === posto ? nome : c.swashbucklerStylishTricks?.[i] ?? ''));
            return { atteso: { ...c, swashbucklerStylishTricks },
                applica: pg => recalculateCharacter(setStylishTricksIncrease(pg, posto as 0 | 1 | 2, nome)) };
        }
        case 'intelligenza': {
            const n = getIntBonusSkillSlots(c, lv);
            if (!n) return invariato(c);
            const vietate = getIntBonusUnavailableSkills(c, lv);
            const nomi = getKnownLoreNames().filter(nome => !vietate.has(nome.toLowerCase())).slice(0, n);
            richiedi(c, a.a, 'Sapienze', nomi.length === n);
            return { atteso: { ...c, intBonusSkills: { ...c.intBonusSkills, [lv]: nomi.map(normalizeIntBonusPick) } },
                applica: pg => applyIntBonusSkills(pg, { ...pg.intBonusSkills, [lv]: nomi }) };
        }
        case 'lingue': return lingue(c);
    }
}

// La prima risposta specifica un solo ID nuovo. Quell'ID diventa vincolante
// già per il secondo ricalcolo, prima di registrare il legame nella sessione.
function legaCompagno(prima: Character, dopo: Character, scelta: Compagno, attesi: Campi, risposte: Risposte) {
    const nuovi = dopo.pets?.filter(p => !prima.pets?.some(v => v.id === p.id)) ?? [];
    const id = scelta.precedente ?? nuovi[0]?.id;
    richiedi(dopo, 'compagno', scelta.nome, !!id && nuovi.length === (scelta.precedente ? 0 : 1));
    registra(attesi, 'compagno.' + id, { type: 'animal-companion', name: scelta.nome, companionType: scelta.tipo });
    risposte.set(scelta.chiave, id);
}

// Player Core e Impossible Magic. Nel copione si riempie il libro senza cambiare la preparazione iniziale.
export function libroDellaDedizione(fonte?: string) {
    switch (fonte?.replace(/ (Dedication|Archetype)$/, '')) {
        case 'Wizard':
        case 'Spellshot':
        case 'Magus': return { noti: 4, posti: 2, automatici: true };
        case 'Witch': return { noti: 2, posti: 1, automatici: true };
        case 'Necromancer': return { noti: 4, posti: 2, automatici: false };
    }
}

export class Sessione {
    private risposte: Risposte = new Map();
    private corrente?: Character;
    private libro: readonly string[] = [];

    get libroDedizione() { return this.libro; }

    /** Riparte dalla scheda prima di una scelta aperta indipendente. Anche la variante passa
     * per l'offerta, il confronto con l'atteso, il commit e la verifica del salvataggio. */
    static provaVariante(prima: Character, azione: Extract<Azione, { a: 'scelta' }>) {
        const sessione = new Sessione();
        sessione.corrente = prima;
        const scelta = { ...azione.scelta, variante: azione.scelta.variante + 1 };
        sessione.esegui({ ...azione, scelta });
    }

    /** Un solo noto per grado nel repertorio di archetipo. Per firmare un'altra
     * magia occorre prima cambiarla davvero nel browser degli incantesimi. */
    static varianteFirma(prima: Character, azione: Extract<Azione, { a: 'firma' }>, id: string) {
        const sessione = new Sessione();
        const sc = prima.spellcasting!;
        sessione.corrente = { ...prima, spellcasting: { ...sc, ...withoutRepertoireBase(prima, id) } };
        const rango = getSpellByStoredId(id)!.rank;
        const altra = impara(sessione.corrente, rango, 'repertorio', 1);
        const base = sessione.esegui({ a: 'incantesimo', livello: prima.level, rango, nome: altra.nomeScelto });
        sessione.esegui(azione);
        return base;
    }

    get personaggio() {
        if (!this.corrente) throw new Error('Il copione deve iniziare con un personaggio nuovo');
        return this.corrente;
    }

    // Il copione del browser registra le risposte nell'ordine effettivo, anche se una ne apre un'altra.
    esegui(azione: Azione, caselle?: RispostaPiano[]): Character {
        const nuovo = azione.a === 'nuovo';
        const c = nuovo ? createEmptyCharacter() : this.personaggio;
        if (azione.a !== 'livello' && c.level !== azione.livello) throw new NonOfferta(c, azione.a, 'livello ' + azione.livello);
        const risposte: Risposte = nuovo ? new Map() : new Map(this.risposte);
        // Ogni alternativa parte dalla stessa scheda, senza occupare il posto della scelta definitiva.
        if (azione.a === 'talento' || azione.a === 'privilegio') for (const opzione of azione.alternative ?? []) {
            const prova = azione.a === 'talento' ? talento(c, azione.posto, opzione) : privilegio(c, { ...azione, valore: opzione });
            const esito = prova.applica(c);
            confronta(esito, campiSalvati(prova.atteso), inArrivo(prova));
            verificaPiano(esito);
        }
        const passo = impronta(c, azione, risposte);
        const attesi = campiSalvati(passo.atteso);
        const aggiornato = passo.applica(c);
        if (passo.compagno) legaCompagno(c, aggiornato, passo.compagno, attesi, risposte);
        // Il cambio di livello è una scrittura diretta. Le concessioni scattano al primo ricalcolo, nel commit.
        if (azione.a !== 'livello') confronta(aggiornato, attesi, inArrivo(passo));
        if (aggiornato === c && azione.a !== 'salva') {
            verificaPiano(c);
            verificaSalvataggio(c);
        } else this.corrente = conferma(aggiornato, attesi);
        if (passo.caselle) caselle?.push(...passo.caselle);
        this.risposte = risposte;
        if (nuovo || passo.libroDedizione) this.libro = passo.libroDedizione ?? [];
        return this.personaggio;
    }
}

export function esegui(copione: Copione): Character {
    const sessione = new Sessione();
    for (const a of copione) sessione.esegui(a);
    return sessione.personaggio;
}
