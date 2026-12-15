/** Esecuzione del copione sulla scheda. Solo le trasformazioni della UI scrivono le scelte. */
import { createElement as h } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { CraftingPanel } from '../../components/desktop/CraftingPanel';
import { LanguageProvider } from '../../hooks/useLanguage';
import { peekDictionary } from '../../i18n/dictionaries';
import { ancestries, backgrounds, classes, createAnimalCompanion, getAnimalCompanionTemplates, getFeatById, getFeats, getHeritagesForAncestry, getSpells, getVersatileHeritages, skills } from '../../data';
import { getDeities } from '../../data/deities';
import { en } from '../../i18n/en';
import type { AbilityName, Character } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaOptions, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { getCharacterClassArchetype } from '../../utils/classArchetypeDedication';
import { markCompanionsSeparate } from '../../utils/classCompanionPets';
import { getClassKeyAbilityOptions, sanitizeClassBoost } from '../../utils/classKeyAbility';
import { isCompanionTemplateAvailable } from '../../utils/companionStage';
import { isAnimalCompanionPet } from '../../utils/petStats';
import { hasCompanionSource } from '../../utils/sheetTabs';
import { applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, getBoostSources, getLevelUpBoostRules, previewBoostScores, toggleBoostSource, toggleLevelUpBoost } from '../../utils/boostActions';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection } from '../../utils/characterSelections';
import { commitCharacterUpdate, prepareCharacterUpdate } from '../../utils/characterUpdate';
import { CHARACTERS_STORAGE_KEY, flushCharacterStorage, loadCharacters, sameCharacterContent, saveCharacters } from '../../utils/characterStorage';
import { isBlankCharacter } from '../../utils/blankCharacter';
import { getDedicationBloodlineKey, getDedicationExemplar } from '../../utils/bloodlineSkills';
import { applyCharacterChoice, getChoiceSlots, narrowChoiceOptions } from '../../utils/choiceActions';
import { pickFeat, pickHeritageFeat, selectHeritage } from '../../utils/featActions';
import { getFeatChoiceValue, parseFeatChoices, parseGrantedItems } from '../../utils/featChoiceParsing';
import { checkSlotFeatPrerequisites, featLevelFor, getPickedFeatSource, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { findOpenSlotFeatIndex } from '../../utils/featSelection';
import { getFeatSlotRows } from '../../utils/featSlotRows';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { foundrySlug } from '../../utils/foundrySlug';
import { getHeritageFeatChoices, getHeritageFeatOptions, getOwnedFeatIds, isHeritagePickFeat } from '../../utils/heritageFeatChoices';
import { applyIntBonusSkills, getIntBonusUnavailableSkills, normalizeIntBonusPick } from '../../utils/intBonusSkills';
import { getKnownLoreNames } from '../../utils/knownLore';
import { getCharacterSkillIncreaseLevels, hasAbilityBoostAtLevel } from '../../utils/levelingSchedule';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getIntBonusSkillSlots } from '../../utils/recalcAbilitiesSkills';
import { getLanguageChoices } from '../../utils/recalcMovementSenses';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { ELDRITCH_TRICKSTER_GRANT } from '../../utils/rogueEldritchTrickster';
import { safeSetItem } from '../../utils/safeStorage';
import { specializationGrantTag } from '../../utils/specializationGrantedFeats';
import { applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getNextProficiency, getSkillRank, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick } from '../../utils/skillActions';
import { getSignatureSpellLimit, isSignatureSpell } from '../../utils/spellHeightening';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { getCantripsKnownLimit, getSpellsKnownLimits, getValidKnownSpellIds, groupSpellsByRank } from '../../utils/spellListData';
import { DEFAULT_SPELL_BROWSER_FILTERS, getEmptySpellCount, getOfferedSpells, getRankSpellLimit } from '../../utils/spellOffers';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { addBrowserSpellTo, canMakeSignatureSpell, toggleSignatureSpellOf } from '../../utils/spellsPanelState';
import type { Azione, Copione } from './azioni';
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

function talento(c: Character, posto: TipoPosto | 'retaggio', nome: string, passo: Passo): Character {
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
            return c;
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
        ownedFeatIds: getOwnedFeatIds(c.feats), aboveSlotLevel: featLevelFor(c, feat) > level, prerequisitesMet: prereq.met,
    }), JSON.stringify(prereq));
    const grantedItems = parseGrantedItems(feat);
    if (posto === 'retaggio') passo.attese.heritageChoice = feat.id;
    const aggiornato = posto === 'retaggio' ? pickHeritageFeat(c, feat.id, { feat, grantedItems })
        : pickFeat(c, { selectionType: posto + 'Feat', selectionLevel: level, selectionSlotIndex: 0, entryIndex: null },
            { feat, source: getPickedFeatSource(feat, posto), grantedItems });
    return richiedi(c, posto, nome, aggiornato);
}

function aumenti(c: Character, azione: Extract<Azione, { a: 'aumenti iniziali' }>, passo: Passo) {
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
    registra(passo.attese, 'abilityBoosts', boosts);
    const regole = { alternateAncestryBoosts: false, voluntaryFlaws: [] };
    return applyAbilityBoosts(c, previewBoostScores(c, boosts, regole), boosts, regole);
}

function addestramento(c: Character, azione: Extract<Azione, { a: 'addestramento' }>) {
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
        for (const s of libere) {
            if (scelte.length >= offerta.totalSlots) break;
            if (!azione.riservate.includes(s.name.toLowerCase())) aggiungi(s.name.toLowerCase());
        }
        richiedi(c, 'addestramento', 'posti liberi', scelte.length === offerta.totalSlots);
    }
    const dati = buildSkillTraining(offerta, scelte);
    return applySkillTraining(c, dati.skills, dati.manualSkillTraining, dati.classSkillChoice);
}

function lingue(c: Character, variante = 0) {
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
    if (valori.every(Boolean)) return c;
    for (const [i, p] of posti.entries()) {
        if (p.value) continue;
        const offerte = narrowChoiceOptions(c, 'languages', undefined, valori, i, p.options);
        valori[i] = richiedi(c, 'lingue', String(i + 1), offerte[variante % offerte.length]);
    }
    const nuovo = applyCharacterChoice(c, 'languages', undefined, valori);
    richiedi(c, 'lingue', 'scelte distinte', new Set(valori).size === posti.length
        && valori.every(v => nuovo.chosenLanguages?.includes(v) && nuovo.languages?.includes(v)));
    return nuovo;
}

interface Controllo {
    attese: Record<string, string>;
    concessioniSostituite?: string[];
}

interface Passo extends Controllo {
    risposte: Map<string, string>;
    concessioniSostituite: string[];
}

// La posizione della copia può cambiare alla riapertura. Il suffisso identifica la casella
// del piano anche quando il lettore della scheda usa un altro nome nel salvataggio.
function chiaveRisposta(copia: string, casella: PlanChoice) {
    return copia + '.risposta.' + casella.id.slice(casella.parentId.length + 1);
}

function attendiRisposta(c: Character, i: number, casella: PlanChoice, valore: string, passo: Passo) {
    const chiavi = chiaviTalenti(c);
    passo.attese[chiaveRisposta(chiavi[i], casella)] = valore;
    if (!casella.value || casella.value === valore) return;
    const genitore = c.feats[i].planChoiceId;
    const precedente = casella.grantsFeat && getFeatById(casella.value);
    if (!genitore || !precedente) return;
    c.feats.forEach((f, j) => {
        if (f.choiceParentId === genitore && getFeatById(f.featId)?.id === precedente.id) {
            passo.concessioniSostituite.push(chiavi[j]);
        }
    });
}

function opzione(c: Character, casella: PlanChoice, s: SceltaPiano, passo: Passo, riservati: string[], copia: number): Character {
    const { valore, variante } = s;
    const opzioni = riservati.length ? casella.options.filter(o =>
        !riservati.includes(o.label.toLowerCase()) && !riservati.includes(getFeatById(o.value)?.name ?? o.label)
        && !riservati.some(nome => o.value === 'system.skills.' + nome + '.rank')) : casella.options;
    const richiesta = valore === null ? opzioni[variante % opzioni.length] : opzioni.find(o =>
        o.value === valore || o.label === valore || foundrySlug(o.label) === valore
        || (s.flag === 'bloodline' && o.label === valore.replace(/^Bloodline: /, ''))
        || o.value === 'system.skills.' + valore + '.rank');
    const opzione = richiedi(c, s.fonte + '/' + s.flag, valore ?? 'variante ' + variante, richiesta,
        JSON.stringify(opzioni.slice(0, 5).map(o => [o.label, o.value])));
    attendiRisposta(c, indiceTalento(c, s.fonte, copia), casella, opzione.value, passo);
    const nuovo = casella.select(c, opzione.value);
    passo.risposte.set(s.fonte + '|' + s.flag, opzione.value);
    return nuovo;
}

// Il pannello generico mostra solo le prime 50 formule non possedute, senza ricerca.
// I vincoli del talento si applicano a ciò che il giocatore può effettivamente selezionare.
export function formuleCompatibili(fonte: string, flag: string, catalogo: ReturnType<typeof getCraftingFormulaItems>) {
    return catalogo.filter(item => {
        if (item.rarity !== 'common') return false;
        const ha = (t: string) => item.traits.includes(t);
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

type Catalogo = ReturnType<typeof getCraftingFormulaItems>;

// L'elenco finale e handleAddFormula sono interni a CraftingPanel. Si usa il pannello vero
// per non riprodurre nel banco né il suo limite né la scrittura nel libro delle formule.
export function dalPannello(c: Character, scegli: (visibili: Catalogo, pannello: HTMLElement) => Catalogo[number]): Character {
    const nodo = document.createElement('div');
    const root = createRoot(nodo);
    const lang = document.documentElement.lang;
    const salvata = localStorage.getItem('pf2e-language');
    let risultato: Character | undefined;
    try {
        flushSync(() => root.render(h(LanguageProvider, { children: h(CraftingPanel, {
            character: c, onCharacterUpdate: nuovo => { risultato = nuovo; },
        }) })));
        flushSync(() => nodo.querySelector<HTMLButtonElement>('.crafting-add-btn')!.click());
        const lingua = document.documentElement.lang === 'it' ? 'it' : 'en';
        const titolo = peekDictionary(lingua)!['crafting.addFormula'];
        const griglia = [...nodo.querySelectorAll('h3')].find(x => x.textContent === titolo)?.nextElementSibling;
        if (!griglia) throw new Error('Elenco delle formule non trovato in CraftingPanel');
        const righe = [...griglia.children] as HTMLElement[];
        const catalogo = getCraftingFormulaItems().filter(f => !c.formulas?.includes(f.id));
        const visibili = righe.map(r => {
            const nome = r.firstElementChild?.textContent;
            const indice = catalogo.findIndex(f => (lingua === 'it' && f.nameIt || f.name) === nome);
            if (indice < 0) throw new Error('Formula non riconosciuta nel pannello: ' + nome);
            return catalogo.splice(indice, 1)[0];
        });
        const scelta = scegli(visibili, nodo);
        const riga = righe[visibili.indexOf(scelta)];
        if (!riga) throw new NonOfferta(c, 'formule', scelta.name);
        flushSync(() => riga.click());
        if (!risultato?.formulas?.includes(scelta.id)) throw new Error('Formula non aggiunta: ' + scelta.name);
        return risultato;
    } finally {
        root.unmount();
        document.documentElement.lang = lang;
        if (salvata === null) localStorage.removeItem('pf2e-language');
        else safeSetItem('pf2e-language', salvata);
    }
}

function formule(c: Character, s: SceltaPiano) {
    for (let i = 0; i < 4; i++) {
        const scegli = (opzioni: Catalogo) => richiedi(c, s.fonte + '/' + s.flag,
            'variante ' + s.variante + ', formula ' + (i + 1), opzioni[s.variante % opzioni.length]);
        const nuovo = s.fonte === 'Alchemical Crafting'
            ? confirmAlchemicalCraftingFormula(c, i, scegli(getAlchemicalCraftingFormulaOptions(c, i).filter(f => !c.formulas?.includes(f.id))).id)
            : dalPannello(c, visibili => scegli(formuleCompatibili(s.fonte, s.flag, visibili)));
        c = i < 3 ? prepareCharacterUpdate(nuovo) : nuovo;
    }
    return c;
}

function indiceTalento(c: Character, nome: string, copia: number) {
    const indici = c.feats.flatMap((f, i) => f.level <= c.level && getFeatById(f.featId)?.name === nome ? [i] : []);
    return richiedi(c, 'talento acquisito', nome, indici[copia]);
}

function sostituzioni(c: Character, a: Extract<Azione, { a: 'sostituzioni' }>) {
    const caselle = () => getFeatPlanChoices(c, etichette, indiceTalento(c, a.nome, a.copia))
        .filter(b => b.level <= c.level && /-(conditionalSkill_|grantPick_)/.test(b.id));
    const iniziali = caselle();
    const posto = a.nome + '/addestramenti sostitutivi';
    richiedi(c, posto, String(a.minime), iniziali.length >= a.minime);
    for (const { id } of iniziali) {
        const box = richiedi(c, posto, id, caselle().find(b => b.id === id));
        if (box.value) continue;
        const nuova = richiedi(c, posto, id, box.options.find(o => !a.riservate.includes(o.label.toLowerCase())
            && c.skills.some(s => s.name.toLowerCase() === o.label.toLowerCase() && s.proficiency === 'untrained')));
        c = prepareCharacterUpdate(box.select(c, nuova.value));
        richiedi(c, posto, nuova.label, caselle().some(b => b.id === id && b.value === nuova.value)
            && c.skills.some(s => s.name.toLowerCase() === nuova.label.toLowerCase() && s.proficiency === 'trained'));
    }
    return c;
}

function scelta(c: Character, azione: Extract<Azione, { a: 'scelta' }>, passo: Passo): Character {
    const { scelta: s, copia, riservati } = azione;
    const { fonte, flag, valore } = s;
    const posto = fonte + '/' + flag;
    const nome = valore ?? 'variante ' + s.variante;
    if (flag === 'mastermind') {
        const skill = richiedi(c, posto, nome, getMastermindSkillOptions(c)?.find(x => x.toLowerCase() === nome));
        passo.attese.mastermindSkill = skill;
        return chooseMastermindSkill(c, skill);
    }
    if (flag === 'eldritchTrickster') {
        const archetipo = richiedi(c, posto, nome, getEldritchArchetypeOptions(c).find(x => x.en + ' Dedication' === nome));
        passo.attese.eldritchTricksterArchetype = archetipo.id;
        const nuovo = chooseEldritchArchetype(c, archetipo.id);
        indiceTalento(nuovo, nome, 0);
        return nuovo;
    }
    if (flag === 'deity') {
        passo.attese.deityId = perNome(c, posto, nome, getDeities()).id;
        return { ...c, deityId: passo.attese.deityId };
    }
    const indice = indiceTalento(c, fonte, copia);
    if (flag === 'companionType' && fonte === 'Beastmaster Dedication') {
        // Stessa offerta di PetAddModal e conferma di PetsPanel. Il nome è obbligatorio nella finestra.
        richiedi(c, posto, nome, hasCompanionSource(c, id => getFeatById(id)?.name));
        const disponibili = getAnimalCompanionTemplates().filter(t => (!t.minLevel || c.level >= t.minLevel)
            && isCompanionTemplateAvailable(c, t));
        const tipo = valore === null ? richiedi(c, posto, nome, disponibili[s.variante % disponibili.length])
            : perNome(c, posto, valore, disponibili);
        const animale = createAnimalCompanion(tipo.name, tipo.id, c.level);
        richiedi(c, posto, nome, isAnimalCompanionPet(animale) && animale.data.companionType === tipo.id);
        // Il legame con la copia esiste solo nel copione. Conserva l'id alla sostituzione
        // per lasciare intatti gli eventuali compagni ottenuti da altre fonti.
        const chiave = chiaviTalenti(c)[indice] + '.companionType';
        const precedente = passo.risposte.get(chiave);
        const id = precedente ?? animale.id;
        passo.risposte.set(chiave, id);
        registra(passo.attese, 'compagno.' + id, { nome: tipo.name, tipo: tipo.id });
        const pets = c.pets ?? [];
        return { ...markCompanionsSeparate(c), pets: precedente
            ? pets.map(p => p.id === precedente ? { ...animale, id } : p)
            : [...pets, animale] };
    }
    if (flag === 'testo:lingua') {
        richiedi(c, posto, nome, getChoiceSlots(c, 'languages').some(p => !p.value));
        return lingue(c, s.variante);
    }
    if (flag.startsWith('testo:formula')) return formule(c, s);
    if (flag === 'testo:incantesimo' && fonte.endsWith(' Dedication') && fonte !== 'Psychic Dedication') {
        richiedi(c, posto, nome, c.spellcasting?.archetypeCasting === fonte.replace(/ Dedication$/, ' Archetype'), c.spellcasting?.archetypeCasting);
        const n = ['Magus Dedication', 'Wizard Dedication'].includes(fonte) ? 4 : 2;
        for (let i = 0; i < n; i++) {
            const nuovo = impara(c, 0, posto, s.variante);
            c = i + 1 < n ? prepareCharacterUpdate(nuovo) : nuovo;
        }
        return c;
    }
    if (flag === 'testo:incantesimo' && fonte === 'Minor Magic') {
        for (const chiave of ['cantrip1', 'cantrip2']) {
            const box = getFeatPlanChoices(c, etichette, indice).find(b => b.level <= c.level && b.id === b.parentId + '-' + chiave);
            const nuovo = opzione(c, richiedi(c, posto, chiave, box), s, passo, riservati, copia);
            c = chiave === 'cantrip1' ? prepareCharacterUpdate(nuovo) : nuovo;
        }
        return c;
    }
    const caselle = getFeatPlanChoices(c, etichette, indice).filter(b => b.level <= c.level);
    const chiavi: Record<string, string> = {
        'testo:tradizione': 'tradition', 'testo:scuola': 'school', 'testo:arma': 'advancedWeapon', arma: 'weapon',
        'testo:abilita': fonte === 'Additional Lore' ? 'lore' : flag, 'testo:incantesimo': fonte === 'Psychic Dedication' ? 'psiCantrip' : flag, eidolon: 'eidolonType',
    };
    const chiave = chiavi[flag] ?? flag;
    const corrisponde = (b: PlanChoice) => b.id === b.parentId + '-' + chiave
        || (b.choiceIndex !== undefined && flag === 'scelta' + b.choiceIndex);
    const casella = richiedi(c, posto, nome, caselle.find(corrisponde),
        'caselle: ' + caselle.map(b => b.id.slice(b.parentId.length + 1)).join(','));
    const vincolo = s.stessaDi && passo.risposte.get(s.stessaDi);
    if (s.stessaDi && !vincolo) throw new NonOfferta(c, posto, s.stessaDi);
    return opzione(c, casella, vincolo ? { ...s, valore: vincolo } : s, passo, riservati, copia);
}

function noti(c: Character) {
    return groupSpellsByRank(getValidKnownSpellIds(c, getSpells()), getSpellByStoredId);
}

function impara(c: Character, rango: number, posto: string, variante: number, nome?: string) {
    richiedi(c, posto, nome ?? 'incantesimi', c.spellcasting);
    const presenti = new Set((noti(c)[rango] ?? []).map(s => s.id));
    const query = { character: c, activeSubTab: 'spells', browserTarget: 'class' as const, browserArchetypeSlug: null,
        browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, browserMiraculous: false };
    const offerti = getOfferedSpells(getSpells(), query, { ...DEFAULT_SPELL_BROWSER_FILTERS, rankFilter: rango })
        .filter(s => !s.isRitual && !presenti.has(s.id) && (nome || s.rarity === 'common'));
    const preso = nome ? perNome(c, posto, nome, offerti) : richiedi(c, posto, 'incantesimo', offerti[variante % offerti.length]);
    const nuovo = addBrowserSpellTo(c, preso, { ...query, slotMode: false, altMode: null });
    richiedi(c, posto, preso.name, noti(nuovo)[rango]?.some(s => s.id === preso.id));
    return nuovo;
}

function repertorio(c: Character, richiesto?: { nome: string; rango: number }) {
    const limiti = getSpellsKnownLimits(c, getSpells());
    const gruppi = noti(c);
    const ranghi = richiesto ? [richiesto.rango] : Object.keys(gruppi).map(Number);
    for (const rango of ranghi) {
        const limite = rango === 0 ? getCantripsKnownLimit(c) : getRankSpellLimit(c, rango, limiti);
        const gruppo = gruppi[rango] ?? [];
        const posti = getEmptySpellCount(c, rango, limite, gruppo.length);
        const posto = 'repertorio ' + rango;
        if (richiesto) richiedi(c, posto, richiesto.nome, posti > 0);
        for (let n = 0; n < (richiesto ? 1 : posti); n++) {
            c = prepareCharacterUpdate(impara(c, rango, posto, 0, richiesto?.nome));
        }
    }
    return c;
}

function firma(c: Character, variante: number) {
    const posto = 'Incantesimo Distintivo';
    for (const gruppo of Object.values(noti(c))) {
        if (!gruppo.length || gruppo[0].rank === 0) continue;
        const offerte = gruppo.filter(s => !isSignatureSpell(c, s.id) && canMakeSignatureSpell(c, s.id));
        if (!offerte.length) continue;
        const selezione = offerte[variante % offerte.length];
        c = prepareCharacterUpdate(richiedi(c, posto, selezione.name, toggleSignatureSpellOf(c, selezione.id)));
    }
    const stato = getSignatureSpellState(c);
    if (stato.all) return c;
    // Il copione del Bardo impara solo al rango base. Contano le scelte, escluse le concessioni extra.
    const ranghi = stato.active.map(id => getSpellByStoredId(id)?.rank);
    for (const [rango, slot] of Object.entries(c.spellcasting?.spellSlots ?? {})) {
        if (slot.max > 0) richiedi(c, posto, 'rango ' + rango, ranghi.includes(Number(rango)));
    }
    richiedi(c, posto, 'un incantesimo per rango', stato.active.length === getSignatureSpellLimit(c) && !stato.conflicts.length);
    return c;
}

function chiaviTalenti(c: Pick<Character, 'feats'>) {
    const copie = new Map<string, number>();
    return c.feats.map(f => {
        const nome = getFeatById(f.featId)?.name ?? f.featId;
        const chiave = ['talento', nome, f.level, f.slotType, f.source, f.grantedBy].join('|');
        const copia = copie.get(chiave) ?? 0;
        copie.set(chiave, copia + 1);
        return chiave + '|' + copia;
    });
}

function registra(dati: Record<string, string>, chiave: string, valore: unknown) {
    if (valore == null || (valore === '' && chiave !== 'abilityBoosts.class')) return;
    if (typeof valore === 'object') {
        for (const [k, v] of Object.entries(valore)) registra(dati, chiave + '.' + k, v);
    } else dati[chiave] = String(valore);
}

function leggiRisposta(c: Character, i: number, box: PlanChoice) {
    const voce = c.feats[i];
    const feat = getFeatById(voce.featId)!;
    const casella = box.id.slice(box.parentId.length + 1);
    const indice = box.choiceIndex;
    if (indice !== undefined && voce.choices && voce.choiceMap) {
        // Il piano numera i flag ripetuti e aggiunge in coda le scelte delle Dedizioni.
        const flag = parseFeatChoices(feat)[indice]?.flag ?? casella;
        const array = voce.choices[indice];
        const mappa = getFeatChoiceValue({ choiceMap: voce.choiceMap }, feat, flag, indice);
        if (array != null && mappa != null && array !== mappa) {
            throw new NonOfferta(c, 'risposta incoerente', box.id, `choices: ${array}, choiceMap: ${mappa}`);
        }
    }
    if (feat.id === 'sorcerer-dedication') {
        if (casella === 'bloodline') return getDedicationBloodlineKey(voce);
        if (casella === 'exemplar') return getDedicationExemplar(c, voce);
    }
    return box.value;
}

/** Decisioni del copione. La riapertura può trasformare gli _id in slug e riordinare le concessioni. */
export function decisioni(c: Character) {
    const dati: Record<string, string> = {};
    for (const k of ['id', 'name', 'ancestryId', 'backgroundId', 'classId', 'heritageId', 'heritageChoice', 'heritageChoices',
        'classSpecializationId', 'mastermindSkill', 'eldritchTricksterArchetype', 'deityId', 'abilityBoosts',
        'manualSkillTraining', 'classSkillChoice', 'skillIncreases', 'intBonusSkills', 'chosenLanguages', 'formulas'] as const) {
        registra(dati, k, c[k]);
    }
    registra(dati, 'knownSpells', c.spellcasting?.knownSpells);
    registra(dati, 'signatureSpells', c.spellcasting?.signatureSpells);
    for (const animale of c.pets?.filter(isAnimalCompanionPet) ?? []) {
        registra(dati, 'compagno.' + animale.id, { nome: animale.name, tipo: animale.data.companionType });
    }
    const chiavi = chiaviTalenti(c);
    for (const [i, f] of c.feats.entries()) {
        const nome = getFeatById(f.featId)?.name ?? f.featId;
        // Il primo select può assegnare gli identificativi di parentela a voci già presenti.
        registra(dati, chiavi[i], { nome, planChoiceId: f.planChoiceId, choiceParentId: f.choiceParentId });
        if (f.choices?.length || f.choiceMap) {
            for (const box of getFeatPlanChoices(c, etichette, i)) {
                registra(dati, chiaveRisposta(chiavi[i], box), leggiRisposta(c, i, box));
            }
        }
    }
    return dati;
}

function concessioniSostituite(c: Character, a: Azione, dopo: Character): string[] {
    let concessione: string;
    if (a.a === 'scelta' && a.scelta.flag === 'eldritchTrickster' && c.eldritchTricksterArchetype !== dopo.eldritchTricksterArchetype) {
        concessione = ELDRITCH_TRICKSTER_GRANT;
    } else if (a.a === 'specializzazione' && typeof c.classSpecializationId === 'string' && c.classSpecializationId !== dopo.classSpecializationId) {
        concessione = specializationGrantTag(c.classSpecializationId);
    } else if (a.a === 'talento retaggio' && c.heritageChoice !== dopo.heritageChoice) {
        return chiaviTalenti(c).filter((_, i) => isHeritagePickFeat(c.feats[i]));
    } else return [];
    return chiaviTalenti(c).filter((_, i) => c.feats[i].grantedBy === concessione);
}

function casellaInattiva(c: Character, chiave: string) {
    const separatore = chiave.indexOf('.risposta.');
    if (separatore < 0) return false;
    const copia = chiave.slice(0, separatore);
    const indice = chiaviTalenti(c).indexOf(copia);
    return indice >= 0 && !getFeatPlanChoices(c, etichette, indice).some(box => chiaveRisposta(copia, box) === chiave);
}

// Confrontiamo solo le caselle ancora presenti nel piano dopo l'azione, anche se vuote.
// Una casella diventata inattiva non è una perdita. Per ogni risposta vale il lettore
// dell'app e, se array e mappa la riportano entrambi, devono concordare.
function conserva(c: Character, { attese, concessioniSostituite }: Controllo) {
    const dopo = decisioni(c);
    for (const [chiave, valore] of Object.entries(attese)) {
        if (dopo[chiave] === valore) continue;
        if (concessioniSostituite?.some(k => chiave.startsWith(k + '.'))) continue;
        if (dopo[chiave] === undefined && casellaInattiva(c, chiave)) continue;
        throw new NonOfferta(c, 'decisione persa', chiave + '=' + valore);
    }
    return dopo;
}

function verificaSalvataggio(c: Character) {
    if (isBlankCharacter(c)) return;
    // conserva verifica tutte le scelte salvate. Solo quelle nei posti attuali devono essere attive.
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

function conferma(aggiornato: Character, attese = decisioni(aggiornato)) {
    const prima = loadCharacters();
    try {
        const confermato = commitCharacterUpdate(aggiornato);
        const salvate = conserva(confermato, { attese });
        richiedi(confermato, 'livello', String(aggiornato.level), confermato.level === aggiornato.level);
        verificaSalvataggio(confermato);
        return { personaggio: confermato, salvate };
    } catch (errore) {
        // Il commit ricalcola ancora. Se proprio lì sparisce una risposta, ripristina anche la cache.
        if (!saveCharacters(prima, { immediate: true }).ok) throw new Error(aggiornato.name + ': ripristino fallito');
        throw errore;
    }
}

/** Una sessione conserva le risposte fra azioni, anche se il livello cambia. */
export class Sessione {
    private risposte = new Map<string, string>();
    private corrente?: ReturnType<typeof conferma>;

    private get stato() {
        if (!this.corrente) throw new Error('Il copione deve iniziare con un personaggio nuovo');
        return this.corrente;
    }

    get personaggio() {
        return this.stato.personaggio;
    }

    esegui(azione: Azione): Character {
        if (azione.a === 'nuovo') {
            this.corrente = conferma(prepareStoredCharacter({ ...createEmptyCharacter(), name: azione.nome }));
            this.risposte.clear();
        } else {
            const { personaggio: c, salvate } = this.stato;
            if (azione.a !== 'livello' && c.level !== azione.livello) throw new NonOfferta(c, azione.a, 'livello ' + azione.livello);
            const passo: Passo = {
                // La copia delle decisioni confermate evita di ricostruire due volte gli stessi menu.
                risposte: new Map(this.risposte), attese: { ...salvate },
                concessioniSostituite: [],
            };
            const aggiornato = this.trasforma(c, azione, passo);
            passo.concessioniSostituite.push(...concessioniSostituite(c, azione, aggiornato));
            const selezionate = conserva(aggiornato, passo);
            if (azione.a === 'talento' || azione.a === 'talento retaggio') {
                richiedi(c, 'talento acquisito', azione.nome, aggiornato.feats.some(f => f.level === c.level
                    && getFeatById(f.featId)?.name === azione.nome
                    && (azione.a === 'talento' ? f.slotType === azione.posto : f.source === 'heritage')));
            }
            // Una sola scrittura per azione. Anche le risposte restano provvisorie fino alla conferma.
            if (aggiornato === c && azione.a !== 'salva') verificaSalvataggio(c);
            else this.corrente = conferma(aggiornato, selezionate);
            this.risposte = passo.risposte;
        }
        return this.personaggio;
    }

    private trasforma(c: Character, a: Azione, passo: Passo): Character {
        const lv = a.livello;
        switch (a.a) {
            case 'livello':
                richiedi(c, 'livello', String(lv), Number.isInteger(lv) && lv >= 1 && lv <= 20);
                return { ...c, level: lv };
            case 'salva': return c;
            case 'stirpe': {
                passo.attese.ancestryId = perNome(c, a.a, a.nome, ancestries).id;
                return applyAncestrySelection(c, passo.attese.ancestryId);
            }
            case 'background': {
                const bg = perNome(c, a.a, a.nome, backgrounds);
                passo.attese.backgroundId = bg.id;
                return richiedi(c, a.a, a.nome, applyBackgroundSelection(c, bg.id, undefined, undefined));
            }
            case 'classe': {
                const classe = perNome(c, a.a, a.nome, classes);
                passo.attese.classId = classe.id;
                const opzioni = getClassKeyAbilityOptions(classe.id, classe.keyAbility);
                passo.attese['abilityBoosts.class'] = sanitizeClassBoost(c.abilityBoosts.class, opzioni);
                return applyClassSelection(c, classe.id);
            }
            case 'retaggio': {
                passo.attese.heritageId = perNome(c, a.a, a.nome, [...getHeritagesForAncestry(c.ancestryId), ...getVersatileHeritages()]).id;
                return selectHeritage(c, passo.attese.heritageId);
            }
            case 'talento retaggio': return talento(c, 'retaggio', a.nome, passo);
            case 'talento': return talento(c, a.posto, a.nome, passo);
            case 'specializzazione': {
                const box = richiedi(c, a.a, a.nome, getFeaturePlanChoices(c, etichette).find(b => b.id === 'classSpecialization'));
                const id = richiedi(c, a.a, a.nome, box.options.find(o => o.label === a.nome)).value;
                passo.attese.classSpecializationId = id;
                return box.select(c, id);
            }
            case 'concessione': {
                const voce = c.feats[indiceTalento(c, a.nome, a.copia)];
                richiedi(c, 'concessione', a.nome, voce.level === lv && !!voce.grantedBy);
                return c;
            }
            case 'sostituzioni': return sostituzioni(c, a);
            case 'repertorio': return repertorio(c);
            case 'incantesimo': return repertorio(c, a);
            case 'firma': return firma(c, a.variante);
            case 'scelta': return scelta(c, a, passo);
            case 'aumenti iniziali': return aumenti(c, a, passo);
            case 'aumenti': {
                const { required, usedInBlock } = getLevelUpBoostRules(c.variantRules, c.abilityBoosts.levelUp, lv);
                const scelti = a.nomi.reduce<AbilityName[]>((v, nome) => toggleLevelUpBoost(v, nome, required, usedInBlock), []);
                richiedi(c, a.a, a.nomi.join(','), hasAbilityBoostAtLevel(lv) && scelti.length === required && a.nomi.length === required);
                registra(passo.attese, 'abilityBoosts.levelUp.' + lv, scelti);
                return applyLevelUpBoosts(c, lv, scelti);
            }
            case 'addestramento': return addestramento(c, a);
            case 'abilità': {
                const prima = getSkillProficienciesBeforeIncrease(c, lv);
                const opzioni = getIncreasableSkills(prima, lv);
                const abilita = opzioni.find(s => a.nome ? s.name.toLowerCase() === a.nome : !a.riservate.includes(s.name.toLowerCase()));
                const presa = richiedi(c, a.a, a.nome ?? 'libera', getCharacterSkillIncreaseLevels(c).includes(lv) && abilita);
                if (a.grado) richiedi(c, a.a, presa.name + ' ' + a.grado, getNextProficiency(getSkillRank(prima, presa.name)) === a.grado);
                passo.attese['skillIncreases.' + lv] = presa.name;
                return applySkillIncrease(c, lv, presa.name);
            }
            case 'intelligenza': {
                const n = getIntBonusSkillSlots(c, lv);
                if (!n) return c;
                const vietate = getIntBonusUnavailableSkills(c, lv);
                const nomi = getKnownLoreNames().filter(nome => !vietate.has(nome.toLowerCase())).slice(0, n);
                richiedi(c, a.a, 'Conoscenze', nomi.length === n);
                registra(passo.attese, 'intBonusSkills.' + lv, nomi.map(normalizeIntBonusPick));
                return applyIntBonusSkills(c, { ...c.intBonusSkills, [lv]: nomi });
            }
            case 'lingue': return lingue(c);
            default: throw new Error('Azione sconosciuta: ' + a.a);
        }
    }
}

export function esegui(copione: Copione): Character {
    const sessione = new Sessione();
    for (const a of copione) sessione.esegui(a);
    return sessione.personaggio;
}
