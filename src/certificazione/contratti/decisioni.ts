/**
 * Contratto K1, le decisioni che non sono voci di talento: origine, aumenti, addestramenti, Intelligenza, lingue, formule, divinità,
 * incantesimi e compagni. Ogni decisione del passo si toglie o si cambia con il comando della sua finestra, e la scheda deve essere
 * quella di chi, senza averla mai presa, ha dato subito la risposta nuova.
 */
import { isDeepStrictEqual } from 'node:util';
import { ancestries, backgrounds, classes, getHeritagesForAncestry, getVersatileHeritages, skills } from '../../data';
import { getDeities } from '../../data/deities';
import type { AbilityName, Character } from '../../types';
import { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaChoices, getAlchemicalCraftingFormulaOptions,
    getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, canApplyLevelUpBoosts, getBoostSources, getLevelUpBoostRules,
    previewBoostScores, toggleBoostSource, toggleLevelUpBoost, type BoostSource } from '../../utils/boostActions';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection } from '../../utils/characterSelections';
import { applyCharacterChoice, getChoiceSlots, narrowChoiceOptions } from '../../utils/choiceActions';
import { isClassArchetypeDedicationGrant } from '../../utils/classArchetypeDedication';
import { markCompanionsSeparate } from '../../utils/classCompanionPets';
import { confirmFormulaBookChoice } from '../../utils/craftingFormulaBook';
import { selectHeritage } from '../../utils/featActions';
import { applyIntBonusSkills, getIntBonusUnavailableSkills, normalizeIntBonusPick } from '../../utils/intBonusSkills';
import { getKnownLoreNames } from '../../utils/knownLore';
import { removeMinionState } from '../../utils/minionStates';
import { applySkillTraining, buildSkillTraining, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick } from '../../utils/skillActions';
import { bookCantrips, setBookCantrip } from '../../utils/spellListData';
import { withoutDedicationSpell } from '../../utils/spellsPanelState';
import { getSanctificationOptions } from '../../utils/championSanctification';
import { clearPreparedSlot } from '../../utils/preparedSlots';
import { isSpellcasterClass } from '../../data/spellSlotProgression';
import { formulaNelLibro } from '../banco/scelteTesto';
import { doniDovuti } from '../banco/sessione';
import { incantesimi, posto, slug } from '../strati/proprieta';
import { nuoviIncantesimi, slotPreparati, type Passo } from '../strati/scelte';
import type { Dormiente } from './rimozione';

export interface Cambio {
    chiave: 'togli' | 'scelta';
    voce: string;
    trovata: Character | null;
    attesa: Character | null;
    /** Il comando ha davvero messo la risposta nuova e tolto la vecchia: senza, due schede sbagliate allo stesso modo sarebbero uguali */
    eseguito: (c: Character) => boolean;
    dormiente?: Dormiente;
}
type Cambi = Generator<Cambio>;
const ATTRIBUTI: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

/** I passi che questo modulo sa cambiare. Gli altri restano a rimozione.ts, che conta quelli senza comando. */
export function cambi(passo: Passo, salta: (motivo: string) => void): Iterable<Cambio> | undefined {
    const { azione: a, prima, dopo } = passo;
    switch (a.a) {
        case 'stirpe': return origine('stirpe', prima, dopo, ancestries.map(x => x.id), c => c.ancestryId, applyAncestrySelection);
        case 'background': return origine('background', prima, dopo, backgrounds.map(x => x.id), c => c.backgroundId,
            (c, id) => applyBackgroundSelection(c, id, undefined, undefined));
        // La chiave della classe lasciata resta, se la nuova la offre: classKeyAbility.ts, sanitizeClassBoost «the saved one while it is
        // still an option». Si confronta con chi aveva già quella chiave
        case 'classe': return origine('classe', { ...prima, abilityBoosts: { ...prima.abilityBoosts, class: dopo.abilityBoosts.class } }, dopo,
            classes.map(x => x.id), c => c.classId, applyClassSelection, (base, id) => {
                // stripClassSpellcasting marca con la classe di arrivo il blocco
                // degli innati conservato. Non è il libro della classe lasciata.
                const sc = base.spellcasting;
                return sc?.innateSpells?.length && !sc.builtForClassId && isSpellcasterClass(dopo.classId) && !isSpellcasterClass(id)
                    ? { ...base, spellcasting: { ...sc, builtForClassId: id, rituals: sc.rituals ?? [] } } : base;
            });
        case 'retaggio': return origine('retaggio', prima, dopo, [...getHeritagesForAncestry(dopo.ancestryId), ...getVersatileHeritages()].map(x => x.id),
            c => c.heritageId, selectHeritage);
        // La Dedizione bloccata di un archetipo di classe arriva al 2° e resta salvata sotto: classArchetypeDedication.ts, «a lower level
        // keeps it: builder mode, recalculation ignores effects above the level». I derivati si confrontano con lei ancora sulla scheda
        case 'livello': {
            const nuove = dopo.feats.filter(f => f.level > prima.level && !prima.feats.some(p => posto(p) === posto(f)));
            const dedizioni = nuove.filter(f => isClassArchetypeDedicationGrant(f.grantedBy));
            const dormienti = nuove.filter(f => dedizioni.includes(f) || dedizioni.some(d => f.level === d.level
                && f.grantedBy && slug(f.grantedBy) === slug(d.featId) && f.choiceParentId === d.planChoiceId));
            // Come per la Dedizione, il dono resta al ritorno sotto soglia. Lo prescrive la tabella del banco:
            // una copia diversa, mancante o di troppo deve ancora fallire, anche sul PG speso.
            dormienti.push(...doniDovuti(dopo).filter(d => prima.level < d.level && d.level <= dopo.level
                && !prima.feats.some(f => posto(f) === posto(d))));
            const identiche = (c: Character) => dormienti.every(f => {
                const copie = c.feats.filter(p => posto(p) === posto(f));
                return copie.length === 1 && isDeepStrictEqual(copie[0], f);
            });
            return [{ chiave: 'togli', voce: 'livello', trovata: { ...dopo, level: prima.level }, attesa: prima,
                eseguito: c => c.level === prima.level && identiche(c),
                // Solo sul lato atteso del confronto dei dati. I derivati restano quelli di prima della concessione.
                dormiente: (c, trovata) => {
                    if (!trovata) for (const f of dormienti) {
                        const copia = { ...f };
                        if (!copia.choices?.length) delete copia.choices;
                        c.feats.push(copia);
                    }
                } }];
        }
        // L'abilità a scelta del background, col talento che ne dipende (Martial Disciple). Le altre caselle le prova rimozione.ts, «risposte»
        case 'origine': return dopo.backgroundSkillChoice === prima.backgroundSkillChoice ? undefined
            : origine('abilità del background', prima, dopo, getChoiceSlots(dopo, 'backgroundSkill')[0].options, c => c.backgroundSkillChoice,
                (c, abilita) => applyCharacterChoice(c, 'backgroundSkill', undefined, [abilita]));
        case 'divinità': return origine('divinità', prima, dopo, getDeities().map(d => d.id), c => c.deityId, (c, deityId) => ({ ...c, deityId }));
        case 'santità': {
            const opzioni = getSanctificationOptions(dopo);
            return origine('santità', prima, dopo, opzioni, c => c.sanctification,
                (c, id) => ({ ...c, sanctification: opzioni.find(x => x === id) }));
        }
        case 'scelta classe': {
            const leggi = (c: Character) => getChoiceSlots(c, a.tipo, a.livello)[0];
            return origine(a.tipo, prima, dopo, leggi(dopo).options, c => leggi(c)?.value,
                (c, id) => applyCharacterChoice(c, a.tipo, a.livello, [id]));
        }
        case 'preparati': return preparati(passo);
        case 'aumenti iniziali': return aumentiIniziali(prima, dopo);
        case 'aumenti': return aumenti(prima, dopo, a.livello);
        case 'addestramento': return addestramento(prima, dopo);
        case 'intelligenza': return intelligenza(prima, dopo, a.livello);
        case 'lingue': return lingue(prima, dopo);
        case 'repertorio':
        case 'incantesimo': return imparati(passo, salta);
        case 'scelta': {
            const { flag, fonte } = a.scelta;
            // La finestra della divinità scrive il solo campo: DesktopCharacterLayout.tsx, handleSelectDeity
            if (flag === 'deity') return origine('divinità', prima, dopo, getDeities().map(d => d.id), c => c.deityId, (c, deityId) => ({ ...c, deityId }));
            if (flag === 'testo:lingua') return lingue(prima, dopo);
            if (formulaNelLibro(a.scelta)) return fonte === 'Alchemical Crafting' ? formuleAlchemiche(prima, dopo) : formuleDelLibro(prima, dopo);
            if (dopo.pets?.some(p => !prima.pets?.some(v => v.id === p.id))) return compagni(prima, dopo);
            if (flag === 'testo:incantesimo' && nuoviIncantesimi(prima, dopo).selettore.length) return imparati(passo, salta);
        }
    }
    return undefined;
}

/** Svuotare uno slot conserva tutto il resto, compresi quelli non più visibili. */
function* preparati({ prima, dopo }: Passo): Cambi {
    const sc = dopo.spellcasting!;
    for (const { rango, indice } of slotPreparati(prima, dopo, 'tutti')) {
        const slots = sc.preparedSlots![rango].map((s, i) => i === indice ? { spellId: null } : s);
        const attesa = { ...dopo, spellcasting: { ...sc, preparedSlots: { ...sc.preparedSlots, [rango]: slots } } };
        const trovata = rango ? clearPreparedSlot(dopo, rango, indice) : setBookCantrip(dopo, indice, null);
        yield { chiave: 'togli', voce: 'preparato', trovata, attesa,
            eseguito: c => c.spellcasting?.preparedSlots?.[rango]?.[indice]?.spellId === null };
    }
}

function* origine(voce: string, prima: Character, dopo: Character, offerte: string[], leggi: (c: Character) => string | undefined,
    scegli: (c: Character, id: string) => Character | null, base: (c: Character, id: string) => Character = c => c): Cambi {
    for (const id of new Set(offerte)) {
        if (id !== leggi(dopo)) yield { chiave: 'scelta', voce, trovata: scegli(dopo, id), attesa: scegli(base(prima, id), id), eseguito: c => leggi(c) === id };
    }
}

/** Una caratteristica per volta: ogni altra che la sua fonte offre, e nessuna dove la finestra si conferma anche incompleta */
function* aumentiIniziali(prima: Character, dopo: Character): Cambi {
    const fonti = getBoostSources(dopo);
    const applica = (c: Character, nuove: BoostSource[]) => {
        const regole = { alternateAncestryBoosts: false, voluntaryFlaws: [] };
        const boosts = boostsFromSources(nuove, c.abilityBoosts.levelUp);
        return applyAbilityBoosts(c, previewBoostScores(c, boosts, regole), boosts, regole);
    };
    for (const [n, fonte] of fonti.entries()) {
        const scelte = fonte.selected;
        const varianti: BoostSource[] = [];
        for (const [i, vecchia] of scelte.entries()) {
            const senza = fonte.backgroundOptions ? fonte : toggleBoostSource(fonte, vecchia);
            if (!fonte.backgroundOptions && senza !== fonte) varianti.push(senza);
            for (const nuova of ATTRIBUTI) {
                if (scelte.includes(nuova)) continue;
                const con = toggleBoostSource(senza, nuova, i);
                if (con !== senza && con.selected.includes(nuova) && !con.selected.includes(vecchia)) varianti.push(con);
            }
        }
        for (const variante of varianti) {
            const nuove = fonti.map((f, m) => m === n ? variante : f);
            yield { chiave: variante.selected.length < scelte.length ? 'togli' : 'scelta', voce: 'aumenti iniziali ' + fonte.id,
                trovata: applica(dopo, nuove), attesa: applica(prima, nuove),
                // Dai campi salvati: la finestra ripropone da sé una chiave alla classe che non l'ha (boostActions.ts, «Propose the same key as the sheet»)
                eseguito: ({ abilityBoosts: b }) => isDeepStrictEqual([b.ancestry, b.background, b.class, b.free],
                    [boostsFromSources(nuove, {})].flatMap(x => [x.ancestry, x.background, x.class, x.free])) };
        }
    }
}

function* aumenti(prima: Character, dopo: Character, livello: number): Cambi {
    const scelti = dopo.abilityBoosts.levelUp[livello] ?? [];
    const { required, usedInBlock } = getLevelUpBoostRules(dopo.variantRules, dopo.abilityBoosts.levelUp, livello);
    for (const vecchia of scelti) for (const nuova of ATTRIBUTI) {
        if (scelti.includes(nuova)) continue;
        const nomi = toggleLevelUpBoost(toggleLevelUpBoost(scelti, vecchia, required, usedInBlock), nuova, required, usedInBlock);
        if (canApplyLevelUpBoosts(nomi, required, usedInBlock)) yield { chiave: 'scelta', voce: 'aumenti di livello',
            trovata: applyLevelUpBoosts(dopo, livello, nomi), attesa: applyLevelUpBoosts(prima, livello, nomi),
            eseguito: c => c.abilityBoosts.levelUp[livello]?.join() === nomi.join() };
    }
}

function* addestramento(prima: Character, dopo: Character): Cambi {
    const [da, a] = [getSkillTrainingOffer(prima), getSkillTrainingOffer(dopo)];
    const nuove = a.initialPicks.filter(s => s && !da.initialPicks.includes(s));
    const applica = (c: Character, caselle: string[]) => {
        const d = buildSkillTraining(getSkillTrainingOffer(c), caselle);
        return applySkillTraining(c, d.skills, d.manualSkillTraining, d.classSkillChoice);
    };
    const daCapo = (nomi: string[]) => applica(prima, nomi.reduce((caselle, s) => toggleSkillPick(da, caselle, s), da.initialPicks));
    const ha = (c: Character, s: string) => (c.manualSkillTraining ?? []).includes(s);
    // La casella svuotata resta al suo posto, vuota: skillActions.ts, toggleSkillPick «next[index] = … ?? ''». Chi non l'ha mai riempita non ha il buco
    const senzaBuchi: Dormiente = c => {
        c.manualSkillTraining = c.manualSkillTraining?.filter(Boolean);
        if (!c.manualSkillTraining?.length) delete c.manualSkillTraining;
    };
    for (const vecchia of nuove) {
        const senza = toggleSkillPick(a, a.initialPicks, vecchia);
        const tolta = applica(dopo, senza);
        yield { chiave: 'togli', voce: 'addestramento', trovata: tolta, attesa: daCapo(nuove.filter(s => s !== vecchia)), eseguito: c => !ha(c, vecchia),
            dormiente: senzaBuchi };
        const libere = getSkillTrainingOffer(tolta);
        for (const s of skills) {
            if (s.id === 'lore' || s.name === vecchia || senza.includes(s.name) || isSkillAlreadyTrained(libere, s.name, false)) continue;
            yield { chiave: 'scelta', voce: 'addestramento', trovata: applica(dopo, toggleSkillPick(a, senza, s.name)),
                attesa: daCapo(nuove.map(x => x === vecchia ? s.name : x)), eseguito: c => ha(c, s.name) && !ha(c, vecchia) };
        }
    }
}

/** La finestra si conferma solo piena (IntBonusSkillModal.tsx, canApply): ogni scelta si può cambiare, non togliere */
function* intelligenza(prima: Character, dopo: Character, livello: number): Cambi {
    const scelte = dopo.intBonusSkills?.[livello] ?? [];
    const vietate = getIntBonusUnavailableSkills(dopo, livello);
    const offerte = [...new Set([...skills.map(s => s.name), ...getKnownLoreNames()].map(normalizeIntBonusPick))]
        .filter(s => s && !vietate.has(s.toLowerCase()) && !scelte.includes(s));
    for (const i of scelte.keys()) for (const nuova of offerte) {
        const nomi = scelte.map((s, j) => j === i ? nuova : s);
        const applica = (c: Character) => applyIntBonusSkills(c, { ...c.intBonusSkills, [livello]: nomi });
        yield { chiave: 'scelta', voce: 'abilità di Intelligenza', trovata: applica(dopo), attesa: applica(prima),
            eseguito: c => c.intBonusSkills?.[livello]?.join() === nomi.join() };
    }
}

function* lingue(prima: Character, dopo: Character): Cambi {
    const posti = getChoiceSlots(dopo, 'languages');
    const valori = posti.map(p => p.value);
    const vecchie = getChoiceSlots(prima, 'languages').map(p => p.value);
    for (const [i, { value, options }] of posti.entries()) {
        if (!value || vecchie.includes(value)) continue;
        // La casella ha anche la riga vuota (CharacterChoiceModal.tsx, «choice.select»), e le lingue si confermano anche incomplete
        for (const nuova of ['', ...narrowChoiceOptions(dopo, 'languages', undefined, valori, i, options)]) {
            if (nuova === value) continue;
            const altre = valori.map((v, j) => j === i ? nuova : v);
            const applica = (c: Character) => applyCharacterChoice(c, 'languages', undefined, altre);
            yield { chiave: nuova ? 'scelta' : 'togli', voce: 'lingua', trovata: applica(dopo), attesa: applica(prima), eseguito: c => {
                const adesso = getChoiceSlots(c, 'languages').map(p => p.value);
                return !adesso.includes(value) && (!nuova || adesso.includes(nuova));
            }, dormiente: nuova ? undefined : (c, trovata) => {
                // chosenLanguages.ts: «'∅3': the third slot was emptied and stays empty», così le altre lingue non cambiano casella
                const segno = trovata ? c.chosenLanguages?.indexOf('∅' + (i + 1)) ?? -1 : -1;
                if (segno >= 0) c.chosenLanguages!.splice(segno, 1);
                if (!c.chosenLanguages?.length) delete c.chosenLanguages;
            } };
        }
    }
}

function* formuleAlchemiche(prima: Character, dopo: Character): Cambi {
    const vecchie = getAlchemicalCraftingFormulaChoices(prima), posti = getAlchemicalCraftingFormulaChoices(dopo);
    const nuovi = posti.flatMap((id, i) => id && id !== vecchie[i] ? [i] : []);
    for (const i of nuovi) {
        // Le altre risposte del passo, e questa per ultima: il libro tiene l'ordine delle conferme
        const senza = nuovi.reduce((c, j) => j === i ? c : confirmAlchemicalCraftingFormula(c, j, posti[j]), prima);
        for (const { id } of getAlchemicalCraftingFormulaOptions(dopo, i)) {
            if (dopo.formulas?.includes(id)) continue;
            yield { chiave: 'scelta', voce: 'formula', trovata: confirmAlchemicalCraftingFormula(dopo, i, id), attesa: confirmAlchemicalCraftingFormula(senza, i, id),
                eseguito: c => !!c.formulas?.includes(id) && !c.formulas.includes(posti[i]) && getAlchemicalCraftingFormulaChoices(c)[i] === id };
        }
    }
}

/** Dal libro una formula si toglie, non si cambia: CraftingPanel.tsx, handleRemoveFormula scrive il solo elenco */
function* formuleDelLibro(prima: Character, dopo: Character): Cambi {
    const catalogo = getCraftingFormulaItems();
    const nuove = (dopo.formulas ?? []).filter(id => !prima.formulas?.includes(id));
    // Un libro svuotato e uno mai aperto sono lo stesso libro
    const vuoto: Dormiente = c => { if (!c.formulas?.length) delete c.formulas; };
    for (const id of nuove) yield { chiave: 'togli', voce: 'formula del libro', trovata: { ...dopo, formulas: dopo.formulas!.filter(x => x !== id) },
        attesa: nuove.reduce((c, x) => x === id ? c : confirmFormulaBookChoice(c, x, catalogo), prima), eseguito: c => !c.formulas?.includes(id), dormiente: vuoto };
}

/**
 * SpellsPanel.tsx, handleRemoveSpell. Togliere una magia dal libro lascia vuoto il suo posto di oggi.
 * Le versioni intensificate senza comando dedicato restano dichiarate non provate.
 */
function* imparati(passo: Passo, salta: (motivo: string) => void): Cambi {
    const { prima, dopo } = passo;
    const sc = dopo.spellcasting;
    for (const id of nuoviIncantesimi(prima, dopo).selettore) {
        if (!sc || (!sc.archetypeCasting && sc.heightenedSpells?.some(h => h.spellId === id))) {
            salta('incantesimo tolto da un comando scritto solo nel componente');
            continue;
        }
        const libro = bookCantrips(dopo);
        const i = libro?.slots.findIndex(s => s?.id === id) ?? -1;
        const libera = i < 0 ? dopo : setBookCantrip(dopo, i, null);
        const rimasti = sc.archetypeCasting ? withoutDedicationSpell(sc, id) : { knownSpells: sc.knownSpells.filter(x => x !== id) };
        const senza = { ...libera, spellcasting: { ...libera.spellcasting!, ...rimasti } };
        const voluti = { ...dopo, spellcasting: { ...sc, knownSpells: sc.knownSpells.filter(x => x !== id) } };
        let attesa = incantesimi(prima, { ...passo, dopo: voluti });
        if (libro && i >= 0) {
            const pronti = sc.preparedSlots?.[0]?.length ? sc.preparedSlots[0] : libro.slots.map(s => ({ spellId: s?.id ?? null }));
            const slots = pronti.map((s, j) => i === j ? { spellId: null } : s);
            attesa = { ...attesa, spellcasting: { ...attesa.spellcasting!, preparedSlots: { ...attesa.spellcasting?.preparedSlots, 0: slots } } };
        }
        yield { chiave: 'togli', voce: 'incantesimo', trovata: senza, attesa,
            eseguito: c => !c.spellcasting?.knownSpells.includes(id) };
    }
}

/** PetsPanel.tsx, handleDeletePet. Aggiungere un compagno separa per sempre quelli di classe: classCompanionPets.ts, markCompanionsSeparate */
function* compagni(prima: Character, dopo: Character): Cambi {
    for (const { id } of dopo.pets ?? []) {
        if (prima.pets?.some(p => p.id === id)) continue;
        yield { chiave: 'togli', voce: 'compagno', trovata: removeMinionState({ ...dopo, pets: dopo.pets!.filter(p => p.id !== id) }, id),
            attesa: markCompanionsSeparate(prima), eseguito: c => !c.pets?.some(p => p.id === id),
            dormiente: c => { if (!c.pets?.length) delete (c as Partial<Character>).pets; } };
    }
}
