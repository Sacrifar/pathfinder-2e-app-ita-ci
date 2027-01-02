/** Proprietà del §2.5. Non si applicano patch di stato ricavate dalla differenza fra due schede. */
import { FORMULA_METODOLOGIA } from '../banco/azioni';
import { sceltaFinestra } from '../banco/istinto';
import { formulaNelLibro } from '../banco/scelteTesto';
import { isDeepStrictEqual } from 'node:util';
import { ancestries, createAnimalCompanion, getBackgrounds, getClasses, getFeatById, getHeritagesForAncestry } from '../../data';
import type { Character, CharacterFeat } from '../../types';
import { migrateCharacter } from '../../types/character';
import { readSheet } from '../../utils/__reference__/readSheet';
import { setSpellMasteryChoice } from '../../utils/wizardSpellbook';
import { resolveCompanion, toggleClassCompanionSpecialization } from '../../utils/animalCompanion';
import { confirmAlchemicalCraftingFormula, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { applyAbilityBoosts, applyLevelUpBoosts, previewBoostScores } from '../../utils/boostActions';
import { importCharacterFileAsNew, withUsedCustomDefinitions } from '../../utils/characterExport';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection, applyClassSpecializationSelection } from '../../utils/characterSelections';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { setStylishTricksIncrease, STYLISH_TRICKS_LEVELS } from '../../utils/swashbucklerStylishTricks';
import { resolveCompanionStage } from '../../utils/companionStage';
import { hasChorusCompanion } from '../../utils/bardSimpleFeats';
import { CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { applyCharacterChoice, getChoiceSlots } from '../../utils/choiceActions';
import { isClassArchetypeDedicationGrant } from '../../utils/classArchetypeDedication';
import { isSpecializationGrantTag, WARRIOR_OF_LEGEND_GRANT } from '../../utils/grantTags';
import { WARRIOR_OF_LEGEND_DEDICATION_GRANT } from '../../utils/fighterWarriorOfLegend';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX } from '../../utils/classFeatureGrantedFeats';
import { COMBAT_FLEXIBILITY_SOURCE, setTemporaryFeat } from '../../utils/fighterCombatFlexibility';
import { markCompanionsSeparate } from '../../utils/classCompanionPets';
import { COMPANION_SOURCES } from '../../utils/companionIds';
import { confirmFormulaBookChoice } from '../../utils/craftingFormulaBook';
import { pickFeat, pickHeritageFeat, removeFeat, selectHeritage } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { applyFeatSelection } from '../../utils/featSelection';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { getPickedFeatSource, isSlotFeatSelectable } from '../../utils/featOffers';
import { getOwnedFeatIds, removeHeritageFeat } from '../../utils/heritageFeatChoices';
import { applyIntBonusSkills } from '../../utils/intBonusSkills';
import { isBackgroundOwnEntry } from '../../utils/backgroundOwnEntry';
import { BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX, HERITAGE_GRANT_PREFIX } from '../../utils/redundantFeatCopies';
import { calculateCompanionStats, isAnimalCompanionPet } from '../../utils/petStats';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { buildPrintPage1 } from '../../utils/printSheet';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { chooseEldritchArchetype, chooseMastermindSkill } from '../../utils/rogueChoices';
import { applySkillIncrease, applySkillTraining, buildSkillTraining, getSkillTrainingOffer } from '../../utils/skillActions';
import { setBookCantrip } from '../../utils/spellListData';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { addBrowserSpellTo, toggleSignatureSpellOf } from '../../utils/spellsPanelState';
import { mulberry32 } from '../banco/seme';
import { equipaggia } from '../contratti/equipaggia';
import { spendi } from '../contratti/spendi';
import { enLabels, nuoviIncantesimi, slotPreparati, type Costruito, type Passo } from './scelte';
import { senzaVolatili } from './volatili';

export const json = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export const apri = (c: Character) => prepareStoredCharacter(json(c));
export const livello = (c: Character, level: number) => salva({ ...c, level });
export const slug = (id: string) => getFeatById(id)?.id ?? id;
export const posto = (f: CharacterFeat) => [slug(f.featId), f.level, f.slotType, f.source, slug(f.grantedBy ?? '')].join('/');
export const chiave = (f: CharacterFeat) => posto(f) + (f.choiceParentId ? '@' + f.choiceParentId : '')
    + (f.planChoiceId ? '#' + f.planChoiceId : '');
export function indice(c: Pick<Character, 'feats'>, f: CharacterFeat) {
    const esatto = c.feats.findIndex(x => chiave(x) === chiave(f));
    if (esatto >= 0) return esatto;
    // Alla prima risposta il genitore riceve un ID. Prima non lo ha ancora.
    const candidati = c.feats.flatMap((x,i) => posto(x) === posto(f) && x.choiceParentId === f.choiceParentId ? [i] : []);
    return candidati.length === 1 && (!c.feats[candidati[0]].planChoiceId || !f.planChoiceId) ? candidati[0] : -1;
}
// Tra due esecuzioni del copione il suffisso posizionale può cambiare. Trasporta
// il legame tramite il posto del genitore, mai tramite il solo nome del figlio.
function nellaReplica(c: Character, riferimento: Character, f: CharacterFeat) {
    // La permutazione sposta anche il suffisso del planChoiceId del genitore.
    if (!f.choiceParentId) {
        const candidati = c.feats.filter(x => posto(x) === posto(f) && !x.choiceParentId);
        return candidati.length === 1 ? candidati[0] : f;
    }
    const padre = riferimento.feats.find(x => x.planChoiceId === f.choiceParentId);
    if (!padre) throw new Error('Genitore assente ' + chiave(f));
    const candidati = c.feats.filter(x => posto(x) === posto(padre));
    const replica = candidati.length === 1 ? candidati[0] : candidati.find(x => x.planChoiceId === padre.planChoiceId);
    if (!replica?.planChoiceId) throw new Error('Genitore non risolto ' + chiave(f));
    return { ...f, choiceParentId: replica.planChoiceId };
}
const nuove = (prima: string[] = [], dopo: string[] = []) => dopo.filter(x => !prima.includes(x));

export function derivati(c: Character) {
    return json({
        // Nel pilota i compagni aggiunti dal giocatore nascono con la Dedizione.
        animali: (c.pets ?? []).filter(isAnimalCompanionPet).filter(p => p.data.classSource ||
            !c.feats.some(f => slug(f.featId) === 'beastmaster-dedication' && f.level > c.level))
            .map(p => {
                const stats = calculateCompanionStats(p, c);
                if (!stats) throw new Error('Compagno senza statistiche ' + p.data.companionType);
                return { ...stats, tipo: p.data.companionType, stage: resolveCompanionStage(c, p.data.stage, p.data),
                    coro: hasChorusCompanion(c), esibizione: stats.skills?.find(s => s.id === 'performance')?.rank ?? 'untrained' };
            }),
        scheda: readSheet(c), pagina: buildPrintPage1(c, 'en'),
        compagni: COMPANION_SOURCES.map(s => resolveCompanion(c, s)),
    });
}

/** Diagnosi per percorso, comprese chiavi assenti e lunghezze. Non dipende dall'ordine delle proprietà JSON. */
export function differenze(a: unknown, b: unknown, via = ''): string[] {
    if (isDeepStrictEqual(a, b)) return [];
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return [via];
    const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
    return [...new Set([...Object.keys(x), ...Object.keys(y)])].flatMap(k => {
        const path = via ? via + '.' + k : k;
        return Object.hasOwn(x,k) && Object.hasOwn(y,k) ? differenze(x[k], y[k], path) : [path];
    });
}

function prendi(c: Character, f: CharacterFeat) {
    const feat = getFeatById(f.featId)!;
    const pick = { feat, source: f.source, grantedItems: parseGrantedItems(feat) };
    const pg = f.source === 'heritage' ? pickHeritageFeat(c, feat.id, pick) : pickFeat(c, {
        selectionType: f.slotType + 'Feat', selectionLevel: f.level, selectionSlotIndex: 0, entryIndex: null,
    }, pick);
    if (!pg) throw new Error('Presa rifiutata ' + chiave(f));
    return pg;
}

// Una scelta può aprirne altre. Ritrova il genitore dal posto e la casella dal suffisso,
// mai dall'indice del primo copione. Ogni risposta usa la casella della nuova scheda.
export function rispondi(c: Character, f: CharacterFeat, riferimento: Character, prima?: Character, segnalazioni?: string[], lettore = getFeatPlanChoices, origine = f) {
    const posizione = indice(c, f);
    if (!prima && slug(f.featId) === 'spell-mastery' && origine.choices?.length) {
        return origine.choices.reduce(setSpellMasteryChoice, c);
    }
    if (!prima && origine.choiceMap?.dailySpell && ['occult-evolution', 'arcane-evolution'].includes(slug(f.featId))) {
        const id = slug(f.featId) + '-spell-' + posizione;
        const box = getFeaturePlanChoices(c, enLabels).find(b => b.id === id);
        const valore = origine.choiceMap.dailySpell;
        if (!box?.options.some(o => o.value === valore)) throw new Error(id + ' magia quotidiana non offerta ' + valore);
        c = box.select(c, valore);
    }
    // Anche i tre doni sono righe di privilegio, con indice del talento
    // ricalcolato dopo la ripresa. Ogni risposta restringe il menu successivo.
    if (!prima && origine.choiceMap) {
        const talento = slug(f.featId);
        const prefisso = talento === 'blessed-blood-sorcerer' ? 'blessed-blood'
            : talento === 'greater-crossblooded-evolution' ? 'greater-crossblooded-gift' : undefined;
        if (prefisso) for (let i = 0; i < 3; i++) {
            const valore = origine.choiceMap[(prefisso === 'blessed-blood' ? 'blessed' : 'crossGift') + i];
            if (!valore) continue;
            const id = prefisso + '-' + posizione + '-' + i;
            const box = getFeaturePlanChoices(c, enLabels).find(b => b.id === id);
            if (!box?.options.some(o => o.value === valore)) throw new Error(id + ' dono non offerto ' + valore);
            c = box.select(c, valore);
        }
    }
    // Una selezione può assegnare un nuovo planChoiceId alla voce appena ripresa.
    const leggi = (pg: Character) => lettore(pg, enLabels, pg === riferimento ? indice(pg, origine)
        : pg === prima ? indice(pg, f) : posizione);
    const precedenti = prima && indice(prima, f) >= 0 ? leggi(prima) : [];
    const nome = (x: typeof precedenti[number]) => x.id.slice(x.parentId.length);
    for (const b of leggi(riferimento)) {
        if (!b.value || precedenti.some(p => nome(p) === nome(b) && p.value === b.value)) continue;
        const attuale = leggi(c).find(x => nome(x) === nome(b));
        if (!attuale || (!attuale.text && !attuale.options.some(o => o.value === b.value))) {
            // La prova alternativa verrà confrontata anche con la stessa modifica sull’originale.
            if (!attuale?.options.length) throw new Error(chiave(f) + nome(b) + ' senza opzioni');
            const alternativa = attuale.options[0].value;
            const prova = attuale.select(json(c), alternativa);
            for (const [i, x] of c.feats.entries()) {
                const valore = prova.feats[i];
                if (!valore || x.featId !== valore.featId || (i !== posizione && !isDeepStrictEqual(json(x), json(valore)))) {
                    throw new Error('alternativa altera altra voce ' + chiave(x));
                }
            }
            if (!leggi(prova).some(x => nome(x) === nome(b) && x.value === alternativa)) {
                throw new Error(chiave(f) + nome(b) + ' alternativa rifiutata');
            }
            const messaggio = chiave(f) + nome(b) + ' non offerta ' + b.value;
            if (!segnalazioni) throw new Error(messaggio);
            segnalazioni.push('Error: ' + messaggio);
            c = prova;
            continue;
        }
        // Anche una risposta già visibile può provenire dalla migrazione di un
        // vecchio campo (mente cosciente). Ripeti il gesto con la chiave del piano.
        if (attuale.value !== b.value || (!prima && f.choiceMap && b.choiceIndex !== undefined
            && Object.hasOwn(f.choiceMap, slug(f.featId) + '_' + nome(b).slice(1) + '_' + b.choiceIndex))) {
            c = attuale.select(c, b.value);
        }
    }
    return c;
}

export function incantesimi(c: Character, { prima, dopo }: Passo) {
    const { selettore, piano } = nuoviIncantesimi(prima, dopo);
    for (const id of selettore) {
        c = addBrowserSpellTo(c, getSpellByStoredId(id)!, { activeSubTab: 'spells', browserTarget: 'class',
            browserArchetypeSlug: null, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false,
            browserMiraculous: false, slotMode: false, altMode: null });
    }
    for (const [rango, id] of piano) {
        const box = getFeaturePlanChoices(c, enLabels).find(b => b.id === 'deep-lore-' + rango && b.level <= c.level);
        if (!box?.options.some(o => o.value === id)) throw new Error('Deep Lore non offerta al rango ' + rango);
        c = box.select(c, id);
    }
    return c;
}

/** Una risposta per casella: la lista salvata tiene anche le lingue conservate e quelle oggi automatiche */
function lingue(c: Character, dopo: Character) {
    return applyCharacterChoice(c, 'languages', undefined, getChoiceSlots(dopo, 'languages').map(p => p.value));
}

function aumentiIniziali(c: Character, dopo: Character) {
    const regole = { alternateAncestryBoosts: false, voluntaryFlaws: [] };
    const boosts = { ...dopo.abilityBoosts, levelUp: c.abilityBoosts.levelUp };
    return applyAbilityBoosts(c, previewBoostScores(c, boosts, regole), boosts, regole);
}

/** Le caselle di retaggio e background date dal passo, nell'ordine in cui il piano le apre */
function caselleOrigine(c: Character, prima: Character, dopo: Character) {
    const leggi = (pg: Character) => getFeaturePlanChoices(pg, enLabels).filter(b => b.parentId === 'heritage' || b.parentId === 'background');
    if (dopo.backgroundSkillChoice !== prima.backgroundSkillChoice) c = applyCharacterChoice(c, 'backgroundSkill', undefined, [dopo.backgroundSkillChoice!]);
    const date = leggi(dopo).filter(b => b.value && leggi(prima).find(x => x.id === b.id)?.value !== b.value);
    for (const { id, value } of date) {
        const box = leggi(c).find(b => b.id === id);
        if (!box?.options.some(o => o.value === value)) throw new Error(id + ' non offerta ' + value);
        if (box.value !== value) c = box.select(c, value);
    }
    return c;
}

/** La casella di Stylish Tricks di quel livello (3°, 7° o 15°) */
export function postoExtra(livello: number) {
    const i = STYLISH_TRICKS_LEVELS.findIndex(l => l === livello);
    if (i < 0) throw new Error('Nessun aumento di abilità in più al ' + livello);
    return i as 0 | 1 | 2;
}

/** La casella della finestra del Rodomonte (SwashbucklerModal): una delle abilità ammesse, o «Nessuno» */
export const aumentoExtra = (c: Character, posto: 0 | 1 | 2, nome: string | undefined) => recalculateCharacter(setStylishTricksIncrease(c, posto, nome));

export function esegui(c: Character, passo: Passo): Character {
    const { azione: a, prima, dopo } = passo;
    const lv = a.livello;
    switch (a.a) {
        case 'nuovo': throw new Error('Il punto di partenza è la scheda appena creata');
        case 'salva': return c;
        case 'spendi': return spendi(c, a.seme);
        case 'equipaggia': return equipaggia(c, a.tipo, a.nome);
        case 'livello': return { ...c, level: lv };
        case 'stirpe': return applyAncestrySelection(c, dopo.ancestryId);
        case 'background': return applyBackgroundSelection(c, dopo.backgroundId, undefined, undefined)!;
        case 'classe': return applyClassSelection(c, dopo.classId);
        case 'retaggio': return selectHeritage(c, dopo.heritageId!);
        case 'specializzazione': return applyClassSpecializationSelection(c, dopo.classSpecializationId!);
        case 'talento':
        case 'talento retaggio':
        case 'concessione': {
            const f = dopo.feats.filter(x => getFeatById(x.featId)?.name === a.nome && x.level <= lv)[a.a === 'concessione' ? a.copia : 0];
            const preso = a.a === 'concessione' ? f : dopo.feats.find(x => x.level === lv && getFeatById(x.featId)?.name === a.nome
                && (a.a === 'talento' ? x.slotType === a.posto : x.source === 'heritage'))!;
            if (preso.grantedBy && preso.source !== 'heritage') {
                if (indice(c, nellaReplica(c, dopo, preso)) < 0) throw new Error('Concessione persa ' + chiave(preso));
                return c;
            }
            return prendi(c, preso);
        }
        case 'origine': return caselleOrigine(c, prima, dopo);
        case 'aumenti iniziali': return aumentiIniziali(c, dopo);
        case 'aumenti': return applyLevelUpBoosts(c, lv, a.nomi);
        case 'abilità': return applySkillIncrease(c, lv, dopo.skillIncreases[lv]);
        case 'abilità extra': {
            const posto = postoExtra(lv);
            return aumentoExtra(c, posto, dopo.swashbucklerStylishTricks?.[posto]);
        }
        case 'addestramento': {
            const d = buildSkillTraining(getSkillTrainingOffer(c), dopo.manualSkillTraining!);
            return applySkillTraining(c, d.skills, d.manualSkillTraining, d.classSkillChoice);
        }
        case 'intelligenza': return dopo.intBonusSkills?.[lv] ? applyIntBonusSkills(c, { ...c.intBonusSkills, [lv]: dopo.intBonusSkills[lv] }) : c;
        case 'lingue': return lingue(c, dopo);
        case 'divinità': return { ...c, deityId: dopo.deityId };
        case 'santità': return { ...c, sanctification: dopo.sanctification };
        case 'privilegio': {
            const modale = sceltaFinestra(c, a.casella, a.casella === FORMULA_METODOLOGIA
                ? dopo.investigatorFormulas?.find(id => !prima.investigatorFormulas?.includes(id)) : a.valore);
            if (modale) return modale;
            const id = (pg: Character) => a.casella.replace('#', String(pg.feats.findIndex(f => getFeatById(f.featId)?.name === a.fonte)));
            const casella = (pg: Character) => getFeaturePlanChoices(pg, enLabels).find(b => b.id === id(pg) && b.level <= pg.level);
            const [valore, box] = [casella(dopo)?.value, casella(c)];
            if (!valore || !box?.options.some(o => o.value === valore)) throw new Error(a.casella + ' non offerta ' + valore);
            return box.select(c, valore);
        }
        case 'scelta classe': return applyCharacterChoice(c, a.tipo, lv, [a.valore]);
        case 'preparati': {
            c = incantesimi(c, passo);
            for (const s of slotPreparati(prima, dopo, 'gesti')) {
                if (!s.rango) {
                    c = setBookCantrip(c, s.indice, s.id);
                    continue;
                }
                c = addBrowserSpellTo(c, getSpellByStoredId(s.id)!, { activeSubTab: 'spells', browserTarget: 'class',
                    browserArchetypeSlug: null, browserSlotRank: s.rango, browserSlotIndex: s.indice, browserSlotAlt: false,
                    browserMiraculous: false, slotMode: true, altMode: null });
            }
            return c;
        }
        case 'repertorio':
        case 'incantesimo': return incantesimi(c, passo);
        case 'firma':
            for (const id of nuove(prima.spellcasting?.signatureSpells, dopo.spellcasting?.signatureSpells)) {
                const pg = toggleSignatureSpellOf(c, id);
                if (!pg) throw new Error('Firma rifiutata ' + id);
                c = pg;
            }
            return c;
        case 'scelta':
        case 'sostituzioni': {
            if (a.a === 'scelta') {
                if (a.scelta.fonte === 'Spell Mastery') {
                    const scelte = dopo.feats.find(f => slug(f.featId) === 'spell-mastery')?.choices;
                    if (scelte?.length !== 4) throw new Error('Spell Mastery senza quattro scelte');
                    return scelte.reduce(setSpellMasteryChoice, c);
                }
                if (a.scelta.fonte === 'Specialized Companion (Ranger)') {
                    const id = dopo.rangerCompanion?.specializations?.find(x => !prima.rangerCompanion?.specializations?.includes(x));
                    if (!id) throw new Error('Specializzazione del compagno assente');
                    return { ...c, ...toggleClassCompanionSpecialization(c, 'ranger', id) };
                }
                switch (a.scelta.flag) {
                    case 'branch': return { ...c, wizardRootedBranch: dopo.wizardRootedBranch };
                    case 'mastermind': return chooseMastermindSkill(c, dopo.mastermindSkill!);
                    case 'eldritchTrickster': return chooseEldritchArchetype(c, dopo.eldritchTricksterArchetype!);
                    case 'deity': return { ...c, deityId: dopo.deityId };
                    case 'testo:lingua': return lingue(c, dopo);
                }
                const pet = dopo.pets?.find(p => !prima.pets?.some(v => v.id === p.id));
                if (pet && isAnimalCompanionPet(pet)) return { ...markCompanionsSeparate(c),
                    pets: [...c.pets ?? [], createAnimalCompanion(pet.name, pet.data.companionType, c.level)] };
                if (formulaNelLibro(a.scelta)) {
                    for (const [i, id] of nuove(prima.formulas, dopo.formulas).entries()) {
                        c = a.scelta.fonte === 'Alchemical Crafting' ? confirmAlchemicalCraftingFormula(c, i, id)
                            : confirmFormulaBookChoice(c, id, getCraftingFormulaItems());
                    }
                    return c;
                }
                if (a.scelta.flag === 'testo:incantesimo' && a.scelta.fonte.endsWith(' Dedication')
                    && a.scelta.fonte !== 'Psychic Dedication') return incantesimi(c, passo);
            }
            const fonte = a.a === 'scelta' ? a.scelta.fonte : a.nome;
            const f = dopo.feats.filter(x => x.level <= lv && getFeatById(x.featId)?.name === fonte)[a.copia];
            return rispondi(c, nellaReplica(c, dopo, f), dopo, prima, undefined, getFeatPlanChoices, f);
        }
    }
}

// Le risposte restano dietro la propria fonte. A parità di livello il seme cambia
// l'ordine dei posti. Gli aumenti precedono i talenti che possono richiederli.
function permuta(passi: Passo[], seme: number) {
    const sorte = mulberry32(seme);
    const risultato: Passo[] = [];
    for (let l = 1; l <= 20; l++) {
        const gruppi: Passo[][] = [];
        for (const p of passi.filter(x => x.azione.livello === l)) {
            const a = p.azione.a;
            if (a === 'talento' || a === 'talento retaggio') gruppi.push([]);
            if (gruppi.length && ['talento','talento retaggio','scelta','concessione','sostituzioni'].includes(a)) {
                const az = p.azione;
                // La verifica di un talento concesso può trovarsi in coda al livello.
                const concesso = az.a === 'concessione' ? p.dopo.feats.filter(x => getFeatById(x.featId)?.name === az.nome)[az.copia] : undefined;
                const gruppo = concesso && gruppi.find(g => g.some(s => indice(s.prima, concesso) < 0 && indice(s.dopo, concesso) >= 0));
                (gruppo ?? gruppi[gruppi.length - 1]).push(p);
            } else {
                risultato.push(...gruppi.splice(0).map(g => ({ g, k: sorte() })).sort((x,y) => x.k - y.k).flatMap(x => x.g), p);
            }
        }
        risultato.push(...gruppi.flat());
    }
    // Le tre selezioni anagrafiche sono indipendenti. Il retaggio segue la stirpe.
    const iniziali = risultato.splice(0, 3);
    return [...iniziali.map(p => ({ p, k: sorte() })).sort((x, y) => x.k - y.k).map(x => x.p), ...risultato];
}

function rigioca(passi: Passo[], alVenti: boolean) {
    let c = json(passi[0].prima);
    if (alVenti) c = livello(c, 20);
    for (const passo of passi) {
        if (alVenti && passo.azione.a === 'livello') continue;
        const pg = esegui(c, passo);
        if (pg !== c || passo.azione.a === 'salva') c = salva(pg);
    }
    return apri(c);
}

export function dallaSottoclasse(f: CharacterFeat) {
    return !!f.grantedBy?.startsWith('doctrine:') || f.grantedBy === 'edge:vindication:deadly-simplicity'
        || isSpecializationGrantTag(f.grantedBy) || isClassArchetypeDedicationGrant(f.grantedBy);
}

/** La voce data da retaggio o background: la sua riga è bloccata, quindi se ne va solo cambiando l'origine che la dà */
export function origineDellaVoce(c: Character, f: CharacterFeat): 'retaggio' | 'background' | undefined {
    if (f.grantedBy?.startsWith(HERITAGE_GRANT_PREFIX)) return 'retaggio';
    if (isBackgroundOwnEntry(c.backgroundId, f) || [BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX].some(x => f.grantedBy?.startsWith(x))) return 'background';
    return undefined;
}

/** Un'origine dello stesso tipo che non dà talenti e non chiede altro */
const altraOrigine = <T extends { id: string; rules?: unknown[] }>(offerte: readonly T[], attuale: string | undefined) => {
    const candidate = offerte.filter(x => x.id !== attuale && !(x as { featId?: string }).featId);
    // Nessun retaggio umano è privo di regole. Wintertouched Human dà solo una resistenza passiva, senza scelte né concessioni.
    const altra = candidate.find(x => !x.rules?.length)
        ?? candidate.find(x => x.rules?.every(r => r && typeof r === 'object' && 'key' in r && r.key === 'Resistance'));
    if (!altra) throw new Error('nessuna origine semplice con cui sostituire ' + attuale);
    return altra.id;
};

/** Le fonti che hanno un proprio comando, diverso dal selettore dei talenti. */
export function cambioFonte(dopo: Character, f: CharacterFeat) {
    const tag = f.grantedBy;
    if (tag === 'instinct:fury') {
        const imposta = (c: Character, furyFeat?: string) => ({ ...c, barbarianInstinctChoice: { ...c.barbarianInstinctChoice, furyFeat } });
        return { nome: 'classe' as const, via: (c: Character) => imposta(c), torna: (c: Character) => imposta(c, dopo.barbarianInstinctChoice?.furyFeat) };
    }
    if (tag === 'improved-familiar-attunement') {
        const tesi = (c: Character, id: string) => getFeaturePlanChoices(c, enLabels).find(b => b.id === 'wizard-thesis')!.select(c, id);
        return { nome: 'classe' as const, via: (c: Character) => tesi(c, 'spell-blending'), torna: (c: Character) => tesi(c, tag) };
    }
    if (tag === 'ancestry-feature:aquatic-adaptation') {
        const umana = ancestries.find(a => a.name === 'Human')!;
        return {
            nome: 'stirpe' as const,
            via: (c: Character) => applyAncestrySelection(c, umana.id),
            torna: (c: Character) => {
                let pg = applyAncestrySelection(c, dopo.ancestryId);
                if (dopo.heritageId) pg = selectHeritage(pg, dopo.heritageId);
                return caselleOrigine(aumentiIniziali(pg, dopo), pg, dopo);
            },
        };
    }
    if (f.planChoiceId && f.grantedBy && f.source === 'bonus') {
        // La risposta del giocatore è una voce nel posto del privilegio, come per una scelta di talento.
        const casella = (c: Character) => getFeaturePlanChoices(c, enLabels).find(b => b.id === f.planChoiceId);
        const box = casella(dopo);
        // La scelta del 1° può precedere una copia acquistata più tardi. Se
        // non c'è un'opzione libera nel piano intero, provarla alla sua soglia.
        const diverse = box?.options.filter(o => slug(o.value) !== slug(f.featId)) ?? [];
        const altra = diverse.find(o => !dopo.feats.some(t => slug(t.featId) === slug(o.value)))
            ?? diverse.find(o => !dopo.feats.some(t => t.level <= f.level && slug(t.featId) === slug(o.value)));
        if (box?.value && slug(box.value) === slug(f.featId) && altra) {
            const scegli = (c: Character, id: string) => {
                const prima = c.feats.some(t => t.level > f.level && slug(t.featId) === slug(id)) ? livello(c, f.level) : c;
                const offerta = casella(prima);
                const valore = offerta?.options.find(o => slug(o.value) === slug(id))?.value;
                if (!offerta || !valore) return null;
                const nuovo = offerta.select(prima, valore);
                return prima === c ? nuovo : livello(nuovo, c.level);
            };
            return {
                nome: 'classe' as const,
                via: (c: Character) => scegli(c, altra.value),
                torna: (c: Character) => scegli(c, box.value!)!,
            };
        }
    }
    if (tag === COMBAT_FLEXIBILITY_SOURCE) {
        const box = getFeaturePlanChoices(dopo, enLabels).find(b => b.id.startsWith('fighter-flexibility-') && b.value && slug(b.value) === slug(f.featId));
        if (!box) return;
        const posizione = Number(box.id.split('-').at(-1));
        return {
            nome: 'flessibilità' as const,
            // Sotto la soglia la casella non è disponibile. Si svuota al livello di acquisizione e si torna indietro.
            via: (c: Character) => c.level < f.level
                ? livello(setTemporaryFeat(livello(c, f.level), posizione, null), c.level)
                : setTemporaryFeat(c, posizione, null),
            torna: (c: Character) => setTemporaryFeat(c, posizione, box.value!),
        };
    }
    if (tag === WARRIOR_OF_LEGEND_GRANT || tag === WARRIOR_OF_LEGEND_DEDICATION_GRANT) {
        return {
            nome: 'archetipo di classe' as const,
            via: (c: Character) => applyCharacterChoice(c, 'fighterWarriorOfLegend', undefined, ['none']),
            torna: (c: Character) => applyCharacterChoice(c, 'fighterWarriorOfLegend', undefined, [dopo.fighterWarriorOfLegend!]),
        };
    }
    if (tag?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX)) {
        const altra = getClasses().find(x => x.id !== dopo.classId && x.name === 'Rogue') ?? getClasses().find(x => x.id !== dopo.classId)!;
        return {
            nome: 'classe' as const,
            via: (c: Character) => applyClassSelection(c, altra.id),
            torna: (c: Character) => {
                const tornato = applyClassSelection(c, dopo.classId);
                // La classe intermedia può imporre un'altra chiave che resta legale anche al ritorno.
                if (tornato.abilityBoosts.class === dopo.abilityBoosts.class) return tornato;
                const boosts = { ...tornato.abilityBoosts, class: dopo.abilityBoosts.class };
                const regole = { alternateAncestryBoosts: !!tornato.alternateAncestryBoosts, voluntaryFlaws: tornato.voluntaryFlaws ?? [] };
                return applyAbilityBoosts(tornato, previewBoostScores(tornato, boosts, regole), boosts);
            },
        };
    }
}

export function togli(c: Character, f: CharacterFeat) {
    const cambio = cambioFonte(c, f);
    if (cambio) return cambio.via(c);
    if (f.grantedBy?.startsWith('doctrine:')) {
        const box = getFeaturePlanChoices(c, enLabels).find(b => b.id === 'classSpecialization');
        const altra = box?.options.find(o => o.value !== box.value);
        return altra && box ? box.select(c, altra.value) : null;
    }
    const origine = origineDellaVoce(c, f);
    // Il talento scelto dal giocatore nel posto del retaggio (Versatile Human) si toglie; quello dato dal retaggio (Battle-Ready Orc) no
    if (f.source === 'heritage' && !origine) return removeHeritageFeat(c, c.heritageId!);
    if (origine === 'retaggio') return selectHeritage(c, altraOrigine(getHeritagesForAncestry(c.ancestryId), c.heritageId));
    if (origine) return applyBackgroundSelection(c, altraOrigine(getBackgrounds(), c.backgroundId), undefined, undefined);
    if (f.grantedBy === 'eldritch-trickster') return chooseEldritchArchetype(c, '');
    if (dallaSottoclasse(f)) {
        return applyClassSpecializationSelection(c, '');
    }
    return removeFeat(c, { entryIndex: indice(c, f), selectionLevel: f.level,
        selectionType: f.slotType + 'Feat', selectionSlotIndex: 0 }, f.featId);
}

function ripristina(c: Character, f: CharacterFeat, originale: Character) {
    const cambio = cambioFonte(originale, f);
    if (cambio) return cambio.torna(c);
    if (f.grantedBy === 'eldritch-trickster') return chooseEldritchArchetype(c, originale.eldritchTricksterArchetype!);
    if (dallaSottoclasse(f)) {
        return applyClassSpecializationSelection(c, originale.classSpecializationId!);
    }
    const origine = origineDellaVoce(originale, f);
    if (origine) {
        // L'origine di prima, poi le sue risposte; il background si porta via anche i propri aumenti
        c = salva(origine === 'retaggio' ? selectHeritage(c, originale.heritageId!) : applyBackgroundSelection(c, originale.backgroundId, undefined, undefined)!);
        if (origine === 'background') c = salva(aumentiIniziali(c, originale));
        return caselleOrigine(c, c, originale);
    }
    return prendi(c, f);
}

// Il selettore accoda il talento ripreso. Confronta tutte le voci per posto, incluse copie e scelte.
// L'ordine originale, che può influire sulla scheda, resta intatto nel confronto dei derivati.
export function perPosto(c: Character) {
    const pg = senzaVolatili(c);
    pg.feats.sort((a,b) => chiave(a) < chiave(b) ? -1 : chiave(a) > chiave(b) ? 1 : 0);
    return pg;
}

// Una risorsa ricreata in coda torna al suo posto per il confronto.
// Restano vincolanti i campi della risorsa e l'ordine di tutti i superstiti.
type Risorse = Character['customResources'];
export function risorsaRipresa(prima: Risorse, via: Risorse, dopo: Risorse) {
    if (prima.length !== via.length + 1 || prima.length !== dopo.length) return dopo;
    const ultima = dopo[dopo.length - 1];
    if (via.some(x => x.id === ultima.id) || !via.every((x, i) => dopo[i].id === x.id)) return dopo;
    const i = prima.findIndex(x => x.id === ultima.id);
    if (i < 0 || !isDeepStrictEqual(ultima, prima[i])) return dopo;
    const risultato = dopo.slice(0, -1);
    risultato.splice(i, 0, ultima);
    return risultato;
}

export function talentoSospeso(pg: Character, via: Character, x: CharacterFeat) {
    const posti = pg.fighterFlexibility?.temporaryFeats;
    if (!posti?.some(t => slug(t.featId) === slug(x.featId))
        || !isDeepStrictEqual(posti, via.fighterFlexibility?.temporaryFeats)) return false;
    return getFeatById(x.featId)?.prerequisites.some(requisito => {
        const nome = /^trained in (Acrobatics|Athletics)$/i.exec(requisito)?.[1];
        if (!nome) return false;
        const grado = (c: Character) => c.skills.find(s => s.name.toLowerCase() === nome.toLowerCase())?.proficiency;
        return !!grado(pg) && grado(pg) !== 'untrained' && grado(via) === 'untrained';
    }) ?? false;
}

export function rimettili(pg: Character, f: CharacterFeat, via: Character, segnalazioni: string[] = []) {
    const rimossi = pg.feats.filter(x => indice(via, x) < 0);
    // Una Dedizione trascina i talenti del proprio archetipo. Non riparare altre perdite.
    const radice = getFeatById(f.featId);
    for (const x of rimossi) {
        if (chiave(x) === chiave(f)) continue;
        // Entrambe le voci obbligatorie dipendono dalla medesima scelta della maledizione.
        const leggendario = (t: CharacterFeat) => t.grantedBy === WARRIOR_OF_LEGEND_GRANT || t.grantedBy === WARRIOR_OF_LEGEND_DEDICATION_GRANT;
        if (leggendario(f) && leggendario(x)) continue;
        // La maledizione dà Acrobazia e Atletica. Senza il requisito si spegne solo la copia attiva.
        if (leggendario(f) && x.grantedBy === COMBAT_FLEXIBILITY_SOURCE && talentoSospeso(pg, via, x)) continue;
        // Un talento dato dalla classe si toglie cambiando classe: se ne vanno insieme tutti quelli dei suoi privilegi (Guardiano: Shield Block, Diehard).
        if ([f, x].every(t => t.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX))) continue;
        // Cambiando classe o perdendo il terzo posto lo specchio sparisce. La decisione deve restare.
        if ((f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX) || slug(f.featId) === 'ultimate-flexibility' && x.level === 20)
            && x.grantedBy === COMBAT_FLEXIBILITY_SOURCE
            && via.fighterFlexibility?.temporaryFeats.some(t => slug(t.featId) === slug(x.featId))) continue;
        if (x.grantedBy && (x.choiceParentId
            ? rimossi.some(p => p.planChoiceId === x.choiceParentId)
            : rimossi.some(p => slug(p.featId) === slug(x.grantedBy!)) || (dallaSottoclasse(f) && dallaSottoclasse(x)))) continue;
        // Anche una maschera con due dedizioni alternative segue l'ultima fonte rimossa.
        const figlia = getFeatById(x.featId);
        if (radice?.name.endsWith(' Dedication') && figlia?.traits.includes('archetype') && !x.customSlot
            && figlia.prerequisites.some(req => {
                const alternative = req.split(/ or /i);
                return alternative.includes(radice.name) && alternative.every(nome => nome.endsWith(' Dedication')
                    && !via.feats.some(t => getFeatById(t.featId)?.name === nome));
            })) continue;
        if (radice?.archetypeFolder && radice.name.endsWith(' Dedication')
            && getFeatById(x.featId)?.archetypeFolder === radice.archetypeFolder) continue;
        throw new Error('perdita collaterale ' + chiave(x));
    }
    let c = salva(ripristina(via, f, pg));
    const nuoviId = new Map<string,string>();
    for (const x of rimossi) {
        const voce = x.choiceParentId && nuoviId.has(x.choiceParentId) ? { ...x, choiceParentId: nuoviId.get(x.choiceParentId) } : x;
        if (indice(c, voce) < 0 && !voce.grantedBy) c = salva(prendi(c, voce));
        const i = indice(c, voce);
        if (i < 0) continue;
        if (x.choiceMap || x.choices) c = salva(rispondi(c, voce, pg, undefined, segnalazioni, getFeatPlanChoices, x));
        if (slug(x.featId) === 'alchemical-crafting') {
            for (const [k, id] of Object.entries(x.choiceMap ?? {})) {
                if (/^alchemicalCraftingFormula[1-4]$/.test(k)) {
                    c = salva(confirmAlchemicalCraftingFormula(c, Number(k.slice(-1)) - 1, id));
                }
            }
        }
        const nuovo = c.feats[i]?.planChoiceId;
        if (x.planChoiceId && nuovo) nuoviId.set(x.planChoiceId, nuovo);
    }
    return apri(c);
}

// Si prova la via della scheda in entrambi i sensi. Se il secondo comando è disabilitato
// per un non ripetibile, si verifica il blocco e la riapertura del comando tolta la prima copia.
// Le concessioni automatiche invece devono funzionare anche con una copia manuale futura.
export function copie(passo: Passo, f: CharacterFeat, info: string[]) {
    const feat = getFeatById(f.featId)!;
    const ripetibile = isRepeatableFeat(feat);
    const stesso = (x: CharacterFeat) => slug(x.featId) === feat.id;
    const source = getPickedFeatSource(feat, undefined);
    const slotType = source === 'skill' || source === 'general' || source === 'ancestry' ? source : 'class';
    const target = slotType === 'general' ? 19 : slotType === 'ancestry' ? 17 : 20;
    const manuale = (x: CharacterFeat) => stesso(x) && !x.grantedBy && x.level === target;
    const disponibile = (c: Character) => isSlotFeatSelectable(feat, {
        ownedFeatIds: getOwnedFeatIds(c), aboveSlotLevel: false, prerequisitesMet: true,
    });
    const aggiungi = (c: Character) => salva(applyFeatSelection(c, {
        feat, source, slotType, level: target, grantedItems: parseGrantedItems(feat),
    }, c.feats.length)!);
    const eliminaManuale = (c: Character) => {
        const copia = c.feats.find(manuale);
        if (!copia) throw new Error('copia manuale persa');
        const via = togli(c, copia);
        if (!via || via.feats.some(manuale)) throw new Error('rimozione manuale fallita');
        return salva(via);
    };
    const manualePrima = aggiungi(passo.prima);
    const fontePrima = passo.dopo;
    if (disponibile(fontePrima) !== ripetibile) throw new Error('selettore non coerente con la ripetibilità');
    // Musa Molteplice valuta la scelta al livello del genitore. La copia futura
    // rimane nel piano e va provata in entrambi gli ordini come i GrantItem.
    const musaPrima = slug(f.grantedBy ?? '') === 'multifarious-muse' && f.level < target;
    // La risposta dà la voce solo se chi la concede c'era già: Alchemical Crafting non è un'opzione di Multitalented, la dà la Dedizione
    // appena arrivata con la risposta, e vale come ogni GrantItem.
    const dallaRisposta = passo.azione.a === 'scelta' && !!getFeatById(f.grantedBy)
        && passo.prima.feats.some(x => x.level === f.level && slug(x.featId) === slug(f.grantedBy!));
    if (musaPrima) {
        const genitore = f.choiceParentId && passo.dopo.feats.find(p => p.planChoiceId === f.choiceParentId);
        const offerta = (pg: Character) => genitore && getFeatPlanChoices(pg, enLabels, indice(pg, genitore))
            .some(b => b.grantsFeat && b.options.some(o => slug(o.value) === feat.id));
        if (!offerta(passo.prima) || !offerta(manualePrima)) throw new Error('scelta della musa assente');
    } else if (!ripetibile && f.grantedBy === COMBAT_FLEXIBILITY_SOURCE && f.level >= target) {
        const box = getFeaturePlanChoices(fontePrima, enLabels).find(b => b.id.startsWith('fighter-flexibility-') && b.value && slug(b.value) === feat.id);
        if (!box) throw new Error('posto di flessibilità assente');
        const offerta = (pg: Character) => getFeaturePlanChoices(pg, enLabels).find(b => b.id === box.id)?.options.some(o => slug(o.value) === feat.id);
        if (!offerta(passo.prima) || offerta(manualePrima) !== false) throw new Error('flessibilità doppia o assente');
        const ripresa = salva(esegui(eliminaManuale(manualePrima), passo));
        if (indice(ripresa, f) < 0) throw new Error('flessibilità non ripristinata');
        return differenze(derivati(apri(fontePrima)), derivati(apri(ripresa)));
    } else if (!ripetibile && (passo.azione.a === 'talento retaggio' || dallaRisposta)) {
        if (passo.azione.a === 'talento retaggio') {
            if (disponibile(manualePrima)) throw new Error('retaggio accetta doppione');
        } else {
            const parent = getFeatById(f.grantedBy)!;
            const offerta = (pg: Character) => getFeatPlanChoices(pg, enLabels).some(b =>
                b.grantsFeat && b.parentId.startsWith('feat-') && slug(pg.feats[Number(b.parentId.slice(5))].featId) === parent.id
                && b.options.some(o => slug(o.value) === feat.id));
            if (!offerta(passo.prima) || offerta(manualePrima)) throw new Error('scelta doppia o assente');
        }
        const ripresa = salva(esegui(eliminaManuale(manualePrima), passo));
        if (indice(ripresa, f) < 0) throw new Error('concessione non ripristinata');
        return differenze(derivati(apri(fontePrima)), derivati(apri(ripresa)));
    }
    // Nel campione importato la copia può occupare proprio il posto della
    // fonte. Accodare anche la fonte, come nell'ordine inverso. La via con
    // posto extra creato dalla UI e il relativo customSlot è provata in K4.
    const a = passo.azione;
    const comune = a.a === 'talento' && a.livello === target && a.posto === slotType
        && passo.dopo.feats.find(x => !x.grantedBy && x.level === target && x.slotType === slotType && getFeatById(x.featId)?.name === a.nome);
    const padre = comune && getFeatById(comune.featId);
    const prima = salva(comune && padre ? applyFeatSelection(manualePrima, {
        feat: padre, source: comune.source, slotType, level: target, grantedItems: parseGrantedItems(padre),
    }, manualePrima.feats.length)! : esegui(manualePrima, passo));
    // Ricarica di due copie salvate: il browser blocca il secondo acquisto dei non ripetibili.
    const dopo = aggiungi(fontePrima);
    const controlla = (pg: Character, ordine: string) => {
        // La Dedizione di un archetipo di classe assorbe la copia importata.
        // Verifica che sia rimasta proprio la voce bloccata al livello originario.
        const assorbita = isClassArchetypeDedicationGrant(f.grantedBy) && !pg.feats.some(manuale)
            && pg.feats.filter(stesso).length === 1 && indice(pg, f) >= 0;
        if (!assorbita && pg.feats.filter(manuale).length !== 1) throw new Error(ordine + ' copia manuale persa');
        const anticipata = getEffectiveFeats(livello(pg, f.level)).filter(stesso);
        const c = livello(pg, 20);
        const senza = assorbita ? c : eliminaManuale(c);
        const attive = getEffectiveFeats(c).filter(stesso);
        if (musaPrima && [anticipata, attive, getEffectiveFeats(senza).filter(stesso)]
            .some(voci => voci.length !== 1 || indice({ feats: voci }, f) < 0)) {
            throw new Error(ordine + ' concessione della musa persa o duplicata');
        }
        return {
            presente: anticipata.length > 0,
            attive: attive.map(x => [slug(x.featId), x.level, x.choices]).sort(),
            derivati: derivati(apri(c)), senza: derivati(apri(senza)),
            ripristinata: getEffectiveFeats(senza).some(stesso),
        };
    };
    const x = controlla(prima, 'manuale prima');
    const y = controlla(dopo, 'fonte prima');
    const base = derivati(apri(livello(fontePrima, 20)));
    const precedenti = ripetibile ? getEffectiveFeats(livello(passo.prima, 20)).filter(stesso).length : 0;
    const diff = confrontoCopie(x, y, ripetibile, base, info, precedenti);
    if (ripetibile) diff.push(...differenze(x, y));
    // Anche a parità di effetto al 20° la fonte deve valere prima della copia
    // futura e sopravvivere alla sua rimozione. Il secondo ordine fa da controllo.
    if (!y.presente || !y.ripristinata) diff.push('concessione persa con fonte prima');
    diff.push(...differenze(base, y.senza, 'fonte prima senza'));
    if (!x.presente) diff.push('fonte assente al suo livello');
    if (!x.ripristinata) diff.push('fonte persa dopo rimozione');
    diff.push(...differenze(base, x.senza, 'manuale prima senza'));
    return diff;
}

export function leggiArchivio(id: string) {
    const elenco: Character[] = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) ?? '[]');
    return elenco.find(c => c.id === id);
}

type EsitoCopia = { attive: unknown[]; derivati: unknown };
export function confrontoCopie(x: EsitoCopia, y: EsitoCopia, ripetibile: boolean, base: unknown, info: string[] = [], precedenti = 0) {
    const diff: string[] = [];
    for (const [i, esito] of [x,y].entries()) {
        const ordine = i ? 'fonte prima' : 'manuale prima';
        if (!ripetibile && esito.attive.length > 1) info.push(ordine + ' attive ' + esito.attive.length);
        else if (esito.attive.length !== (ripetibile ? precedenti + 2 : 1)) diff.push(ordine + ' attive ' + esito.attive.length);
        if (!ripetibile) diff.push(...differenze(base, esito.derivati, ordine + ' effetto'));
    }
    return diff;
}

// La ripresa può accodare le sole voci tolte. Il resto deve conservare l’ordine originale.
export function confrontoOrdine(prima: Character, dopo: Character, via: Character) {
    // Le voci date dal retaggio e dal background si riscrivono in fondo a ogni cambio di origine: che ci siano, e con gli stessi effetti,
    // lo dicono il confronto per posto e quello dei derivati
    const daOrigine = (f: CharacterFeat) => [HERITAGE_GRANT_PREFIX, BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX].some(x => f.grantedBy?.startsWith(x));
    const chiavi = (c: Character) => c.feats.filter(f => !daOrigine(f)).map(chiave);
    const iniziali = chiavi(prima), finali = chiavi(dopo);
    const presenti = new Set(chiavi(via));
    const rimaste = iniziali.filter(k => presenti.has(k));
    const attuali = finali.filter(k => presenti.has(k));
    const diff = differenze(rimaste, attuali, 'ordine superstiti');
    const manuali = (c: Character) => c.feats.filter(x => !x.grantedBy).map(posto);
    const vecchie = manuali(prima), nuove = manuali(dopo), conservate = manuali(via);
    const accodate = vecchie.filter(v => !conservate.includes(v));
    if (!isDeepStrictEqual(vecchie, nuove) && !isDeepStrictEqual([...conservate, ...accodate], nuove)) diff.push('ordine di ripresa');
    return diff;
}

export function confrontoIncantesimi(prima: string[], dopo: string[], via: string[]) {
    const diff = differenze(prima, dopo);
    const restanti = [...via];
    const superstiti: string[] = [];
    const rimossi = prima.filter(id => {
        const i = restanti.indexOf(id);
        if (i < 0) return true;
        restanti.splice(i,1);
        superstiti.push(id);
        return false;
    });
    if (diff.length && !isDeepStrictEqual(via, superstiti)) diff.push('permutazione durante rimozione');
    if (diff.length && !isDeepStrictEqual(dopo, [...via, ...rimossi])) diff.push('permutazione inattesa ' + dopo.join('/'));
    return diff;
}

// La lista complessiva mantiene i blocchi classe, devozione, archetipo.
// L'accodamento avviene nel blocco di provenienza, non in fondo a tutti e tre.
type Magia = Pick<Character, 'spellcasting'>;
export function verificaOrdineMagia(prima: Magia, dopo: Magia, via: Magia) {
    const diff: string[] = [];
    for (const k of ['devotionFocusSpells','archetypeFocusSpells'] as const) {
        const serie = (c: Magia) => c.spellcasting?.[k] ?? [];
        const ordine = confrontoIncantesimi(serie(prima), serie(dopo), serie(via));
        diff.push(...ordine.filter(x => x.startsWith('permutazione')).map(x => k + ' ' + x));
    }
    const focus = (c: Magia) => c.spellcasting?.focusSpells ?? [];
    const blocchi = (c: Magia) => [...c.spellcasting?.devotionFocusSpells ?? [], ...c.spellcasting?.archetypeFocusSpells ?? []];
    if (!isDeepStrictEqual(focus(prima), focus(dopo)) || !isDeepStrictEqual(blocchi(prima), blocchi(dopo))) {
        const classe = focus(prima).filter(id => !blocchi(prima).includes(id));
        for (const c of [prima, via, dopo]) {
            if (!isDeepStrictEqual(focus(c), [...classe, ...blocchi(c)])) diff.push('ordine blocchi di focalizzazione');
        }
    }
    return diff;
}

/** Senza le chiavi `undefined` e gli elenchi vuoti, che valgono quanto una chiave assente. Le voci degli elenchi restano tutte. */
function senzaVuoti(x: unknown): unknown {
    if (Array.isArray(x)) return x.map(senzaVuoti);
    if (!x || typeof x !== 'object') return x;
    return Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length)).map(([k, v]) => [k, senzaVuoti(v)]));
}

/** Verifica comune a L8 e L10 su una copia già riaperta. */
export async function verificaRiapertura(pg: Character) {
    const base = senzaVolatili(pg);
    const errori: string[] = [];
    const nota = (nome: string, diff: string[]) => {
        if (diff.length) errori.push(nome + ' ' + diff.join(','));
    };
    const una = apri(pg);
    nota('ricarica', differenze(base, senzaVolatili(una)));
    nota('seconda apertura', differenze(senzaVolatili(una), senzaVolatili(apri(una))));
    const migrato = migrateCharacter(json(pg));
    nota('migrazione', differenze(senzaVolatili(migrato), senzaVolatili(migrateCharacter(json(migrato)))));
    const file = new File([JSON.stringify(withUsedCustomDefinitions(pg))], 'pg.json', { type: 'application/json' });
    const importato = await importCharacterFileAsNew(file);
    if (!importato.saved.ok || importato.character.id === pg.id || importato.missingCustom.length) errori.push('importazione fallita');
    const originale = leggiArchivio(pg.id);
    if (!originale) throw new Error('Originale perso in archivio');
    nota('originale', differenze(base, senzaVolatili(apri(originale))));
    const salvato = leggiArchivio(importato.character.id);
    if (!salvato) throw new Error('Importazione assente in archivio');
    // La vendita in sospeso resta sull'originale: in una copia pagherebbe due volte.
    const copia = senzaVolatili({ ...pg, pendingSale: undefined });
    nota('importazione', differenze(copia, senzaVolatili(apri(salvato))));
    // Se la scrittura in archivio fallisce il PG importato è solo questo oggetto. La migrazione gli aggiunge elenchi vuoti.
    nota('importazione restituita', differenze(senzaVuoti(copia), senzaVuoti(senzaVolatili(importato.character))));
    return errori;
}

/** Sotto il livello della Dedizione il suo blocco di incantesimi sparisce, e risalendo rinasce. Distintivi e versioni potenziate
 * sono liste facoltative: vuota o assente vuol dire «nessuna scelta», e la riapertura rimette quella vuota (`perApertura`).
 * Una lista con almeno una scelta resta nel confronto. */
export function cambiDopoIlLivello(prima: Character, dopo: Character) {
    const dati = (c: Character) => {
        const dato = senzaVolatili(c);
        for (const k of ['signatureSpells', 'heightenedSpells'] as const) {
            if (!dato.spellcasting?.[k]?.length) delete dato.spellcasting?.[k];
        }
        return dato;
    };
    return differenze(dati(prima), dati(dopo));
}

export async function proprieta({ livelli, passi }: Costruito) {
    const inizio = performance.now();
    const pg = apri(livelli[19]);
    const base = senzaVolatili(pg);
    const errori: string[] = [];
    const nota = (nome: string, diff: string[]) => {
        if (diff.length) errori.push(nome + ' ' + diff.join(','));
    };
    const prova = (nome: string, op: () => string[]) => {
        try { nota(nome, op()); }
        catch (e) { errori.push(nome + ' ' + String(e)); }
    };
    const costruiti = livelli.map(x => derivati(apri(x)));
    let c = json(pg);
    for (let l = 19; l > 0; l--) {
        c = livello(c, l);
        nota('sceso L' + l, differenze(costruiti[l - 1], derivati(c)));
    }
    for (let l = 2; l <= 20; l++) {
        c = livello(c, l);
        nota('risalito L' + l, differenze(costruiti[l - 1], derivati(c)));
    }
    nota('ritorno', cambiDopoIlLivello(pg, c));
    c = json(pg);
    for (const l of [7,14,20]) {
        c = livello(c, l);
        nota('salto L' + l, differenze(costruiti[l - 1], derivati(c)));
    }
    nota('salti', cambiDopoIlLivello(pg, c));
    errori.push(...await verificaRiapertura(pg));
    prova('permutato', () => differenze(costruiti[19], derivati(rigioca(permuta(passi, 1), false))));
    prova('prima L20', () => differenze(costruiti[19], derivati(rigioca(passi, true))));

    const inizioRimozioni = performance.now();
    let nCopie = 0;
    const tolti = new Set<string>();
    const atteso = perPosto(pg);
    // Diagnostica per occorrenza. I confronti strutturali restano bloccanti.
    const copieInEccesso: string[] = [];
    const riordini: number[] = [];
    for (const f of pg.feats) {
        const nome = posto(f);
        const padre = f.grantedBy && pg.feats.some(x => slug(x.featId) === slug(f.grantedBy!));
        if (!padre) prova('ripresa ' + nome, () => {
            const rimosso = togli(json(pg), f);
            if (!rimosso) throw new Error('rimozione rifiutata');
            const via = salva(rimosso);
            if (indice(via, f) >= 0) throw new Error('ancora presente');
            for (const x of pg.feats) {
                if (indice(via, x) >= 0) continue;
                tolti.add(chiave(x));
                if (x.choiceParentId && via.feats.some(p => p.planChoiceId === x.choiceParentId)) {
                    errori.push('rimozione ' + nome + ' persa concessione di un altro genitore ' + chiave(x));
                }
            }
            const segnalazioni: string[] = [];
            const ripreso = rimettili(pg, f, via, segnalazioni);
            for (const messaggio of segnalazioni) errori.push('ripresa ' + nome + ' ' + messaggio);
            // Confronta con la stessa risposta alternativa applicata all’originale, senza copiare
            // dal risultato le altre scelte né alcun derivato.
            let riferimento = pg;
            if (segnalazioni.length) {
                const nuoveCaselle = getFeatPlanChoices(ripreso, enLabels, indice(ripreso, nellaReplica(ripreso, pg, f)));
                for (const b of getFeatPlanChoices(pg, enLabels, indice(pg, f))) {
                    const k = b.id.slice(b.parentId.length);
                    if (!segnalazioni.includes('Error: ' + chiave(f) + k + ' non offerta ' + b.value)) continue;
                    const scelta = nuoveCaselle.find(x => x.id.slice(x.parentId.length) === k);
                    if (!scelta?.value) throw new Error('alternativa persa');
                    riferimento = apri(salva(b.select(riferimento, scelta.value)));
                }
            }
            const previsto = riferimento === pg ? atteso : perPosto(riferimento);
            const inOrdine = senzaVolatili(ripreso);
            const nuovo = perPosto(ripreso);
            nuovo.customResources = risorsaRipresa(previsto.customResources, via.customResources, nuovo.customResources);
            if (!isDeepStrictEqual(base.feats, inOrdine.feats) && isDeepStrictEqual(atteso.feats, nuovo.feats)) {
                riordini.push(indice(pg, f));
            }
            const diff = [...differenze(previsto, nuovo), ...confrontoOrdine(pg, ripreso, via)];
            diff.push(...verificaOrdineMagia(previsto, nuovo, via));
            if (slug(f.featId) === 'alchemical-crafting') {
                const i = indice(previsto, f);
                const mappa = previsto.feats[i]?.choiceMap;
                const chiavi = Object.keys(mappa ?? {});
                if (mappa && chiavi.length === 4 && chiavi.every(k => /^alchemicalCraftingFormula[1-4]$/.test(k)
                    && nuovo.formulas?.includes(mappa[k])) && !nuovo.feats[i]?.choiceMap && diff.includes('feats.' + i + '.choiceMap')) {
                    diff[diff.indexOf('feats.' + i + '.choiceMap')] = 'formule note non riconfermabili';
                }
            }
            if (diff.includes('spellcasting.tradition') && [previsto, nuovo].every(c =>
                c.spellcasting?.tradition && c.spellcasting.tradition === c.spellcasting.innateSpells?.find(s => s.tradition)?.tradition)) {
                diff[diff.indexOf('spellcasting.tradition')] = 'tradizione del primo innato';
            }
            // Gli indici da soli non dimostrano un cambio d'ordine. Ogni elemento
            // deve riapparire identico e i superstiti conservare la sequenza.
            const sequenze = (c: Pick<Character, 'spellcasting' | 'spellcastingFromFeats' | 'buffs'>) => ({
                spellcastingFromFeats: c.spellcastingFromFeats,
                'spellcasting.innateSpells': c.spellcasting?.innateSpells?.map(x => JSON.stringify(x)),
                buffs: c.buffs?.map(x => JSON.stringify(x)),
            });
            for (const k of ['spellcastingFromFeats','spellcasting.innateSpells','buffs'] as const) {
                if (!diff.some(d => d.startsWith(k + '.'))) continue;
                const serie = (c: Parameters<typeof sequenze>[0]) => sequenze(c)[k] ?? [];
                const ordine = confrontoIncantesimi(serie(previsto), serie(nuovo), serie(via));
                diff.push(...ordine.filter(x => x.startsWith('permutazione')).map(x => k + ' ' + x));
            }
            return [...diff, ...differenze(riferimento === pg ? costruiti[19] : derivati(riferimento), derivati(ripreso), 'derivati')];
        });
    }

    const fineRimozioni = performance.now();
    for (const f of pg.feats) {
        if (!tolti.has(chiave(f))) errori.push('mai tolto ' + chiave(f));
        const etichetta = pg.feats.filter(x => posto(f) === posto(x)).length > 1 ? chiave(f) : posto(f);
        if (f.grantedBy) prova('copie ' + etichetta, () => {
            // Un GrantItem automatico può ricevere choiceParentId solo alla risposta
            // successiva. La nascita della concessione precede il collegamento.
            const esiste = (c: Character) => indice(c, f) >= 0 || (f.choiceParentId &&
                pg.feats.filter(x => posto(x) === posto(f)).length === 1 &&
                c.feats.some(x => !x.choiceParentId && posto(x) === posto(f)));
            const fonte = passi.find(p => !esiste(p.prima) && esiste(p.dopo));
            if (!fonte) throw new Error('fonte assente');
            nCopie++;
            const info: string[] = [];
            const diff = copie(fonte, f, info);
            if (info.length) copieInEccesso.push(etichetta + ' ' + info.join(','));
            return diff;
        });
    }
    return { errori, riordini, copieInEccesso, tolti: tolti.size, nCopie, rimozioniMs: Math.round(fineRimozioni - inizioRimozioni),
        totaleMs: Math.round(performance.now() - inizio) };
}
