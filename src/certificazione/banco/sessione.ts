/** Esecuzione del copione sulla scheda. Solo le trasformazioni della UI scrivono le scelte. */
import { createElement as h } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { CraftingPanel } from '../../components/desktop/CraftingPanel';
import { LanguageProvider } from '../../hooks/useLanguage';
import { peekDictionary } from '../../i18n/dictionaries';
import { ancestries, backgrounds, classes, getFeatById, getFeats, getHeritagesForAncestry, getSpells, getVersatileHeritages, skills } from '../../data';
import { getDeities } from '../../data/deities';
import { en } from '../../i18n/en';
import type { AbilityName, Character } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaOptions, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { isClassArchetypeDedicationGrant } from '../../utils/classArchetypeDedication';
import { applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, getBoostSources, getLevelUpBoostRules, previewBoostScores, toggleBoostSource, toggleLevelUpBoost } from '../../utils/boostActions';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection } from '../../utils/characterSelections';
import { commitCharacterUpdate } from '../../utils/characterUpdate';
import { applyCharacterChoice, getChoiceSlots, narrowChoiceOptions } from '../../utils/choiceActions';
import { pickFeat, pickHeritageFeat, selectHeritage } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { checkSlotFeatPrerequisites, featLevelFor, getPickedFeatSource, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { findOpenSlotFeatIndex } from '../../utils/featSelection';
import { getFeatSlotRows } from '../../utils/featSlotRows';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { foundrySlug } from '../../utils/foundrySlug';
import { getHeritageFeatChoices, getHeritageFeatOptions, getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import { applyIntBonusSkills, getIntBonusUnavailableSkills } from '../../utils/intBonusSkills';
import { getKnownLoreNames } from '../../utils/knownLore';
import { getCharacterSkillIncreaseLevels, hasAbilityBoostAtLevel } from '../../utils/levelingSchedule';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getIntBonusSkillSlots } from '../../utils/recalcAbilitiesSkills';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getNextProficiency, getSkillRank, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick } from '../../utils/skillActions';
import { getSignatureSpellLimit, isSignatureSpell } from '../../utils/spellHeightening';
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

function talento(c: Character, posto: TipoPosto | 'retaggio', nome: string): Character {
    const level = c.level;
    const slotCategory = posto === 'retaggio' ? undefined : posto;
    let allowedFeatIds: string[] | undefined;
    if (posto === 'retaggio') {
        const scelta = richiedi(c, posto, nome, c.heritageId && getHeritageFeatChoices(c.heritageId)[0] || undefined);
        allowedFeatIds = getHeritageFeatOptions(scelta, c).map(f => f.id);
    } else {
        const riga = richiedi(c, posto, nome, getFeatSlotRows(c, level).find(r => r.slot.type === posto));
        if (riga.feat && isClassArchetypeDedicationGrant(riga.feat.grantedBy) && getFeatById(riga.feat.featId)?.name === nome) return c;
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
    const aggiornato = posto === 'retaggio' ? pickHeritageFeat(c, feat.id, { feat, grantedItems })
        : pickFeat(c, { selectionType: posto + 'Feat', selectionLevel: level, selectionSlotIndex: 0, entryIndex: null },
            { feat, source: getPickedFeatSource(feat, posto), grantedItems });
    return richiedi(c, posto, nome, aggiornato);
}

function aumenti(c: Character, azione: Extract<Azione, { a: 'aumenti iniziali' }>) {
    const fonti = getBoostSources(c).map(fonte => {
        const scelte = { class: [azione.chiave], ancestry: azione.stirpe, background: azione.background, free: azione.liberi }[fonte.id];
        const posto = fonte.id === 'class' ? 'chiave' : 'aumenti ' + fonte.id;
        let corrente = fonte;
        for (const [i, nome] of scelte.entries()) {
            if (!corrente.selected.includes(nome)) corrente = toggleBoostSource(corrente, nome, i);
            richiedi(c, posto, nome, corrente.selected.includes(nome), fonte.boosts.join(','));
        }
        richiedi(c, posto, scelte.join(','), scelte.length === fonte.required && new Set(scelte).size === fonte.required);
        return corrente;
    });
    richiedi(c, 'aumenti', 'quattro fonti', fonti.length === 4);
    const boosts = boostsFromSources(fonti, c.abilityBoosts.levelUp);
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
    const valori = posti.map(p => p.value);
    if (valori.every(Boolean)) return c;
    for (const [i, p] of posti.entries()) {
        if (p.value) continue;
        const offerte = narrowChoiceOptions(c, 'languages', undefined, valori, i, p.options);
        valori[i] = richiedi(c, 'lingue', String(i + 1), offerte[variante % offerte.length]);
    }
    return applyCharacterChoice(c, 'languages', undefined, valori);
}

function opzione(c: Character, casella: PlanChoice, s: SceltaPiano, risposte: Map<string, string>, riservati: string[]): Character {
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
    const nuovo = casella.select(c, opzione.value);
    risposte.set(s.fonte + '|' + s.flag, opzione.value);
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
export function dalPannello(c: Character, scegli: (visibili: Catalogo) => Catalogo[number]): Character {
    const nodo = document.createElement('div');
    const root = createRoot(nodo);
    const lang = document.documentElement.lang;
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
        const scelta = scegli(visibili);
        const riga = righe[visibili.indexOf(scelta)];
        if (!riga) throw new NonOfferta(c, 'formule', scelta.name);
        flushSync(() => riga.click());
        if (!risultato?.formulas?.includes(scelta.id)) throw new Error('Formula non aggiunta: ' + scelta.name);
        return risultato;
    } finally {
        root.unmount();
        document.documentElement.lang = lang;
    }
}

function formule(c: Character, s: SceltaPiano) {
    for (let i = 0; i < 4; i++) {
        const scegli = (opzioni: Catalogo) => richiedi(c, s.fonte + '/' + s.flag,
            'variante ' + s.variante + ', formula ' + (i + 1), opzioni[s.variante % opzioni.length]);
        const nuovo = s.fonte === 'Alchemical Crafting'
            ? confirmAlchemicalCraftingFormula(c, i, scegli(getAlchemicalCraftingFormulaOptions(c, i).filter(f => !c.formulas?.includes(f.id))).id)
            : dalPannello(c, visibili => scegli(formuleCompatibili(s.fonte, s.flag, visibili)));
        c = i < 3 ? commitCharacterUpdate(nuovo) : nuovo;
    }
    return c;
}

function scelta(c: Character, azione: Extract<Azione, { a: 'scelta' }>, risposte: Map<string, string>): Character {
    const { scelta: s, copia, riservati } = azione;
    const { fonte, flag, valore } = s;
    const posto = fonte + '/' + flag;
    const nome = valore ?? 'variante ' + s.variante;
    if (flag === 'mastermind') {
        const skill = richiedi(c, posto, nome, getMastermindSkillOptions(c)?.find(x => x.toLowerCase() === nome));
        return chooseMastermindSkill(c, skill);
    }
    if (flag === 'eldritchTrickster') {
        const archetipo = richiedi(c, posto, nome, getEldritchArchetypeOptions(c).find(x => x.en + ' Dedication' === nome));
        return chooseEldritchArchetype(c, archetipo.id);
    }
    if (flag === 'deity') return { ...c, deityId: perNome(c, posto, nome, getDeities()).id };
    const indice = c.feats.map((f, i) => getFeatById(f.featId)?.name === fonte ? i : -1).filter(i => i >= 0)[copia];
    richiedi(c, posto, nome, indice, 'fonte assente');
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
            c = i + 1 < n ? commitCharacterUpdate(nuovo) : nuovo;
        }
        return c;
    }
    if (flag === 'testo:incantesimo' && fonte === 'Minor Magic') {
        for (const chiave of ['cantrip1', 'cantrip2']) {
            const box = getFeatPlanChoices(c, etichette, indice).find(b => b.level <= c.level && b.id === b.parentId + '-' + chiave);
            const nuovo = opzione(c, richiedi(c, posto, chiave, box), s, risposte, riservati);
            c = chiave === 'cantrip1' ? commitCharacterUpdate(nuovo) : nuovo;
        }
        return c;
    }
    const caselle = getFeatPlanChoices(c, etichette, indice).filter(b => b.level <= c.level);
    const chiavi: Record<string, string> = {
        'testo:tradizione': 'tradition', 'testo:scuola': 'school', 'testo:arma': 'advancedWeapon',
        'testo:abilita': fonte === 'Additional Lore' ? 'lore' : flag, 'testo:incantesimo': fonte === 'Psychic Dedication' ? 'psiCantrip' : flag, eidolon: 'eidolonType',
    };
    const chiave = chiavi[flag] ?? flag;
    const corrisponde = (b: PlanChoice) => b.id === b.parentId + '-' + chiave
        || (b.choiceIndex !== undefined && flag === 'scelta' + b.choiceIndex);
    const casella = richiedi(c, posto, nome, caselle.find(corrisponde),
        'caselle: ' + caselle.map(b => b.id.slice(b.parentId.length + 1)).join(','));
    const vincolo = s.stessaDi && risposte.get(s.stessaDi);
    if (s.stessaDi && !vincolo) throw new NonOfferta(c, posto, s.stessaDi);
    return opzione(c, casella, vincolo ? { ...s, valore: vincolo } : s, risposte, riservati);
}

function noti(c: Character) {
    return groupSpellsByRank(getValidKnownSpellIds(c, getSpells()), getSpellByStoredId);
}

function impara(c: Character, rango: number, posto: string, variante: number, nome?: string) {
    const sc = richiedi(c, posto, nome ?? 'incantesimi', c.spellcasting);
    const query = { character: c, activeSubTab: 'spells', browserTarget: 'class' as const, browserArchetypeSlug: null,
        browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, browserMiraculous: false };
    const offerti = getOfferedSpells(getSpells(), query, { ...DEFAULT_SPELL_BROWSER_FILTERS, rankFilter: rango })
        .filter(s => !s.isRitual && !sc.knownSpells.includes(s.id) && (nome || s.rarity === 'common'));
    const preso = nome ? perNome(c, posto, nome, offerti) : richiedi(c, posto, 'incantesimo', offerti[variante % offerti.length]);
    return addBrowserSpellTo(c, preso, { ...query, slotMode: false, altMode: null });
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
            c = commitCharacterUpdate(impara(c, rango, posto, 0, richiesto?.nome));
        }
    }
    return c;
}

function firma(c: Character, variante: number) {
    for (const gruppo of Object.values(noti(c))) {
        if (!gruppo.length || gruppo[0].rank === 0) continue;
        const offerte = gruppo.filter(s => !isSignatureSpell(c, s.id) && canMakeSignatureSpell(c, s.id));
        if (!offerte.length) continue;
        const selezione = offerte[variante % offerte.length];
        c = commitCharacterUpdate(richiedi(c, 'firma', selezione.name, toggleSignatureSpellOf(c, selezione.id)));
    }
    richiedi(c, 'firma', 'un incantesimo per rango', (c.spellcasting?.signatureSpells?.length ?? 0) >= getSignatureSpellLimit(c));
    return c;
}

/** Una sessione conserva le risposte fra azioni, anche se il livello cambia. */
export class Sessione {
    private risposte = new Map<string, string>();
    private corrente?: Character;

    get personaggio() {
        if (!this.corrente) throw new Error('Il copione deve iniziare con un personaggio nuovo');
        return this.corrente;
    }

    esegui(azione: Azione): Character {
        if (azione.a === 'nuovo') {
            this.risposte.clear();
            this.corrente = commitCharacterUpdate(prepareStoredCharacter({ ...createEmptyCharacter(), name: azione.nome }));
        } else {
            const c = this.personaggio;
            if (azione.a !== 'livello' && c.level !== azione.livello) throw new NonOfferta(c, azione.a, 'livello ' + azione.livello);
            if (azione.a === 'repertorio') this.corrente = repertorio(c);
            else if (azione.a === 'incantesimo') this.corrente = repertorio(c, azione);
            else if (azione.a === 'firma') this.corrente = firma(c, azione.variante);
            else {
                const aggiornato = this.trasforma(c, azione);
                this.corrente = aggiornato === c && azione.a !== 'salva' ? c : commitCharacterUpdate(aggiornato);
            }
        }
        return this.corrente;
    }

    private trasforma(c: Character, a: Azione): Character {
        const lv = a.livello;
        switch (a.a) {
            case 'livello':
                richiedi(c, 'livello', String(lv), Number.isInteger(lv) && lv >= 1 && lv <= 20);
                return { ...c, level: lv };
            case 'salva': return c;
            case 'stirpe': return applyAncestrySelection(c, perNome(c, a.a, a.nome, ancestries).id);
            case 'background': {
                const bg = perNome(c, a.a, a.nome, backgrounds);
                return richiedi(c, a.a, a.nome, applyBackgroundSelection(c, bg.id, undefined, undefined));
            }
            case 'classe': return applyClassSelection(c, perNome(c, a.a, a.nome, classes).id);
            case 'retaggio': return selectHeritage(c, perNome(c, a.a, a.nome, [...getHeritagesForAncestry(c.ancestryId), ...getVersatileHeritages()]).id);
            case 'talento retaggio': return talento(c, 'retaggio', a.nome);
            case 'talento': return talento(c, a.posto, a.nome);
            case 'specializzazione': {
                const box = richiedi(c, a.a, a.nome, getFeaturePlanChoices(c, etichette).find(b => b.id === 'classSpecialization'));
                return box.select(c, richiedi(c, a.a, a.nome, box.options.find(o => o.label === a.nome)).value);
            }
            case 'scelta': return scelta(c, a, this.risposte);
            case 'aumenti iniziali': return aumenti(c, a);
            case 'aumenti': {
                const { required, usedInBlock } = getLevelUpBoostRules(c.variantRules, c.abilityBoosts.levelUp, lv);
                const scelti = a.nomi.reduce<AbilityName[]>((v, nome) => toggleLevelUpBoost(v, nome, required, usedInBlock), []);
                richiedi(c, a.a, a.nomi.join(','), hasAbilityBoostAtLevel(lv) && scelti.length === required && a.nomi.length === required);
                return applyLevelUpBoosts(c, lv, scelti);
            }
            case 'addestramento': return addestramento(c, a);
            case 'abilità': {
                const prima = getSkillProficienciesBeforeIncrease(c, lv);
                const opzioni = getIncreasableSkills(prima, lv);
                const abilita = opzioni.find(s => a.nome ? s.name.toLowerCase() === a.nome : !a.riservate.includes(s.name.toLowerCase()));
                const presa = richiedi(c, a.a, a.nome ?? 'libera', getCharacterSkillIncreaseLevels(c).includes(lv) && abilita);
                if (a.grado) richiedi(c, a.a, presa.name + ' ' + a.grado, getNextProficiency(getSkillRank(prima, presa.name)) === a.grado);
                return applySkillIncrease(c, lv, presa.name);
            }
            case 'intelligenza': {
                const n = getIntBonusSkillSlots(c, lv);
                if (!n) return c;
                const vietate = getIntBonusUnavailableSkills(c, lv);
                const nomi = getKnownLoreNames().filter(nome => !vietate.has(nome.toLowerCase())).slice(0, n);
                richiedi(c, a.a, 'Conoscenze', nomi.length === n);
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
