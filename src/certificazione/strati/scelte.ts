/** Strato 2. Il verbale conserva le risposte vere, per rigiocarle anche se cambia l'ordine dei menu. */
import { magiaArchetipo } from '../banco/magiaArchetipo';
import { grezzo } from '../oracolo/datiGrezzi';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useChoiceSummary } from '../../components/desktop/CharacterChoiceModal';
import { EidolonOptions } from '../../components/desktop/EidolonOptions';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getActiveLanguage, setActiveLanguage } from '../../utils/defaultLanguage';
import { getDedicationEidolon } from '../../utils/summonerDedication';
import { createEidolon } from '../../data/pets';
import { getDeityById } from '../../data/deities';
import { isEidolonPet } from '../../utils/petStats';
import { it } from '../../i18n/it';
import { buildLevelSections, isChoicePending } from '../../components/desktop/levelSections';
import { ancestries, backgrounds, classes, getFeatById, getFeats, getHeritages, getSpells } from '../../data';
import { en } from '../../i18n/en';
import type { Character } from '../../types';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { addTacticToFolio, getFolioTacticIds, getTacticsByTier } from '../../utils/commanderTactics';
import { getBoostSources } from '../../utils/boostActions';
import { getChoiceSlots, narrowChoiceOptions } from '../../utils/choiceActions';
import { findOpenSlotFeatIndex } from '../../utils/featSelection';
import { isSpecializationGrantTag } from '../../utils/grantTags';
import { HERITAGE_GRANT_PREFIX } from '../../utils/redundantFeatCopies';
import { checkSlotFeatPrerequisites, getPrerequisiteCharacter, featLevelFor, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { getFeatChoiceValue, parseFeatChoices, pickBelowLevel } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { foundrySlug } from '../../utils/foundrySlug';
import { COMBAT_FLEXIBILITY_SOURCE } from '../../utils/fighterCombatFlexibility';
import { getHeritageFeatChoices, getHeritageFeatOptions, getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { getSkillTrainingSlots } from '../../utils/skillTrainingSlots';
import { DEFAULT_SPELL_BROWSER_FILTERS, getOfferedSpells } from '../../utils/spellOffers';
import { getCharacterArcaneSchool } from '../../utils/wizardArcaneSchool';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { repertoireSpellRanks } from '../../utils/spellHeightening';
import { ABILITA, type Atteso, type ClasseAttesa as Classe, type VoceTalento } from '../atteso.schema';
import { copione, type Azione } from '../banco/azioni';
import { leggiPrerequisitoDiClasse } from '../banco/assi';
import { tabellaDelPG } from '../banco/classi';
import type { Inventario } from '../banco/inventario';
import { getSuggestedEffects } from '../../utils/effectSuggestions';
import { listFeatDailyPicks } from '../../utils/featDailyPicks';
import { dailyPickOptions } from '../../utils/dailyPickOptionLabel';
import { effectChoiceOptions } from '../../utils/effectChoiceLabels';
import { visibleEffectChoices } from '../../utils/effectInstances';
import { effectChoiceFacts } from '../../utils/effectChoiceFacts';
import { CARATTERISTICHE, CON_DEDIZIONE_EQUIVALENTE, DEDIZIONI_EQUIVALENTI, GRADI, leggiPrerequisito, type Requisito } from '../banco/prerequisiti';
import type { Personaggio, Piano } from '../banco/piano';
import { getAlchemicalCraftingFormulaOptions, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { getAvailableDebilitations, getMaxDebilitations } from '../../utils/rogueDebilitations';
import { getIncreasableSkills, getSkillRank } from '../../utils/skillActions';
import { canMakeSignatureSpell } from '../../utils/spellsPanelState';
import { formulaNelLibro } from '../banco/scelteTesto';
import { formuleCompatibili, Sessione } from '../banco/sessione';

export const enLabels: PlanChoiceLabels = { language: 'en', t: k => en[k] || k, getName: e => e.name };
export interface Passo { azione: Azione; prima: Character; dopo: Character }
export interface Costruito { livelli: Character[]; passi: Passo[]; caselle: number; errori: string[]; mancanti: string[] }

export function stessaLista(a: string[], b: string[]) {
    return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
}

export function verificaPiano(p: Piano) {
    const errori = [...p.scoperti, ...p.aperteScoperte, ...p.opzioniScoperte];
    const aperte = new Map<string, Set<string>>();
    // I due valori per elenco aperto sono la promessa del piano sulle voci della classe; un'origine sta su un PG solo
    for (const s of p.personaggi.filter(x => !x.origine).flatMap(x => x.scelte)) {
        const k = s.fonte + '|' + s.flag;
        if (!aperte.has(k)) aperte.set(k, new Set());
        aperte.get(k)!.add(s.valore ?? '#' + s.variante);
    }
    for (const [k, valori] of aperte) {
        if ([...valori].some(v => v.startsWith('#')) && valori.size < 2) errori.push(k);
    }
    return errori;
}

const firmeAggiunte = (prima: Character, dopo: Character) =>
    (dopo.spellcasting?.signatureSpells ?? []).filter(id => !prima.spellcasting?.signatureSpells?.includes(id));

/** Signature Spells (Player Core): un distintivo per ogni rango accessibile, fra gli incantesimi del repertorio.
 * Muses: quello della musa è aggiunto al repertorio, anche se non sta fra i conosciuti salvati. `musa` viene dalla
 * tabella: finché il suo rango è senza distintivo l'app deve offrirlo. */
export function firmeRegolari(prima: Character, dopo: Character, previste: number | undefined, musa: string[]) {
    const firme = dopo.spellcasting?.signatureSpells ?? [];
    const appresi = repertoireSpellRanks(prima);
    const rango = (id: string) => appresi.get(getSpellByStoredId(id)!.id)?.placed ?? getSpellByStoredId(id)!.rank;
    const extra = prima.feats.some(f => f.level <= prima.level && getFeatById(f.featId)?.id === 'signature-spell-expansion') ? 2 : 0;
    const occupati = new Set((prima.spellcasting?.signatureSpells ?? []).map(rango));
    const offerte = [...prima.spellcasting?.knownSpells ?? [], ...musa].filter(id => canMakeSignatureSpell(prima, id));
    // Un posto ordinario per rango, i due aggiuntivi solo per magie di base fino al 3°.
    if (extra) {
        const alti = firme.filter(id => getSpellByStoredId(id)!.rank > 3);
        if (new Set(alti.map(rango)).size !== alti.length || new Set(firme.map(rango)).size !== previste) return false;
    }
    return previste !== undefined && firme.length === previste + extra && new Set(firme).size === firme.length
        && offerte.every(id => rango(id) <= Math.ceil(dopo.level / 2))
        && firmeAggiunte(prima, dopo).every(id => offerte.includes(id))
        && musa.every(id => occupati.has(rango(id)) || offerte.includes(id));
}

/** Ogni indice di variante è solo una richiesta. Le risposte effettive possono coincidere
 * anche con indici diversi. Per una verifica globale servono tutte le occorrenze della casella. */
export function valoriAperti(passi: Passo[]) {
    const valori: { chiave: string; valore: string }[] = [];
    for (const { azione: a, prima, dopo } of passi) {
        if (a.a === 'firma') {
            const firme = dopo.spellcasting?.signatureSpells ?? [];
            const appresi = repertoireSpellRanks(dopo);
            for (const id of firme.filter(v => !prima.spellcasting?.signatureSpells?.includes(v))) {
                valori.push({ chiave: 'Signature Spells|' + (appresi.get(id)?.placed ?? getSpellByStoredId(id)!.rank), valore: id });
            }
        }
        if (a.a !== 'scelta' || a.scelta.valore !== null) continue;
        const { fonte, flag } = a.scelta;
        const voce = (pg: Character) => pg.feats.filter(x => getFeatById(x.featId)?.name === fonte)[a.copia];
        const f = voce(dopo);
        const vecchia = voce(prima);
        // Gods & Magic, Syncretism. Il beneficio marziale è l'arma della seconda divinità.
        // Due divinità con le stesse armi contano sempre come un solo beneficio.
        if (fonte === 'Syncretism' && flag === 'testo:dominio' && f?.choices?.[1] === 'favored-weapon') {
            const armi = getDeityById(f.choices[0])?.favoredWeapons.map(w => w.id).sort();
            if (!armi?.length || vecchia?.choices?.[1] === 'favored-weapon') throw new Error(dopo.name + ' Syncretism senza nuova arma');
            valori.push({ chiave: fonte + '|' + flag, valore: 'favored-weapon/' + armi.join('/') });
            continue;
        }
        const cambiati = Object.entries(f?.choiceMap ?? {}).filter(([k, v]) => v && v !== vecchia?.choiceMap?.[k])
            .sort(([x],[y]) => x < y ? -1 : x > y ? 1 : 0).map(([,v]) => v);
        // Con la sostitutiva restano anche i due controlli per posizione. Sulla chiave
        // comune conta l'abilità che riceve Assurance, come nel caso senza sostituzione.
        if (fonte === 'Quah Bond' && flag === 'testo:abilita' && cambiati.length > 1) {
            const abilita = f?.choices?.[0];
            if (!abilita) throw new Error(dopo.name + ' Quah Bond senza abilità sostitutiva');
            valori.push({ chiave: fonte + '|' + flag, valore: abilita.toLowerCase() });
        }
        const multiple = fonte === 'Pet' && flag === 'testo:elenco' ? ['petAbility1','petAbility2']
            : fonte === 'Minor Magic' && flag === 'testo:incantesimo' ? ['cantrip1','cantrip2']
            : fonte === "Kreighton's Cognitive Crossover" && flag === 'testo:abilita' ? ['crossoverSkill1','crossoverSkill2'] : [];
        if (multiple.length) {
            for (const k of multiple) {
                const v = f?.choiceMap?.[k];
                if (!v) throw new Error(dopo.name + ' senza risposta ' + fonte + '/' + k);
                valori.push({ chiave: [fonte,flag,k].join('|'), valore: v });
            }
            continue;
        }
        const aggiunte = (a: string[] = [], b: string[] = []) => b.filter(x => !a.includes(x));
        const dati = flag === 'testo:lingua' ? aggiunte(prima.chosenLanguages, dopo.chosenLanguages)
            : formulaNelLibro(a.scelta) ? aggiunte(prima.formulas, dopo.formulas)
            : fonte === 'Specialized Companion (Ranger)' ? aggiunte(prima.rangerCompanion?.specializations, dopo.rangerCompanion?.specializations)
            : flag === 'companionType' && dopo.pets?.length ? dopo.pets.filter(x => !prima.pets?.some(p => p.id === x.id)).map(x => x.name)
            : fonte === 'Spell Mastery' ? f?.choices
            : flag === 'testo:incantesimo' && !cambiati.length ? aggiunte(prima.spellcasting?.knownSpells, dopo.spellcasting?.knownSpells)
            : cambiati.length ? cambiati : f?.choices;
        if (!dati?.some(Boolean)) throw new Error(dopo.name + ' senza risposta misurabile ' + fonte + '/' + flag);
        dati.forEach((v,i) => {
            if (!v) throw new Error(fonte + '/' + flag + ' risposta vuota ' + i);
            valori.push({ chiave: fonte + '|' + flag + (dati.length > 1 ? '|' + (i + 1) : ''), valore: v });
        });
    }
    return valori;
}

/** Il testo delle caselle senza talento (gruppo d'armi, Warrior of Legend…), dallo stesso hook del foglio: vuoto vuol dire da scegliere. */
let riassunto: ReturnType<typeof useChoiceSummary> | undefined;
function riassuntoDelleScelte() {
    if (!riassunto) {
        const Lettore = () => {
            riassunto = useChoiceSummary();
            return null;
        };
        renderToStaticMarkup(createElement(LanguageProvider, null, createElement(Lettore)));
    }
    return riassunto!;
}

export function righe(c: Character) {
    const selectedClass = classes.find(x => x.id === c.classId)!;
    const selectedAncestry = ancestries.find(x => x.id === c.ancestryId)!;
    const selectedBackground = backgrounds.find(x => x.id === c.backgroundId)!;
    return buildLevelSections({
        ...enLabels, character: c, selectedClass, selectedAncestry, selectedBackground,
        ancestryName: selectedAncestry.name, className: selectedClass.name, secondaryClassName: null,
        backgroundName: selectedBackground.name, heritageName: getHeritages().find(x => x.id === c.heritageId)!.name,
        choiceSummary: riassuntoDelleScelte(), onOpenSelection: () => {}, openChoiceModal: () => {},
    });
}

function requisito(c: Character, r: Requisito): boolean {
    switch (r.tipo) {
        case 'caratteristica': return r.alternative.some(x => Math.floor((c.abilityScores[x.car as keyof Character['abilityScores']] - 10) / 2) >= x.minimo);
        case 'oppure': return r.alternative.some(x => requisito(c, x));
        default: throw new Error('Prerequisito di dedizione non classificato: ' + JSON.stringify(r));
    }
}

type Opzione = { label: string; value: string };
export function elencoChiuso(fonte: string, attese: string[], offerte: Opzione[], escluse: string[] = []) {
    // Bloodrager sceglie la tradizione tramite l'abilità. La sostituzione di
    // un addestramento già posseduto ha un menu a parte.
    if (fonte === 'bloodrager-dedication') {
        const coppie = new Map([['arcana', 'arcane and Arcana'], ['religion', 'divine and Religion']]);
        return stessaLista(offerte.map(o => coppie.get(o.value) ?? ''), attese);
    }
    const normalizza = (testo: string) => {
        if (fonte === 'druid-dedication' || fonte === 'oracle-dedication') testo = testo.replace(/ \([^()]+\)$/, '');
        if (fonte === 'druid-dedication') testo = testo.replace(/ order$/i, '');
        if (fonte === 'psychic-dedication') testo = testo.replace(/^the /i, '');
        if (fonte === 'favored-prey') testo = ({ animals: 'animal', beasts: 'beast', dragons: 'dragon',
            'fungi-plants': 'fungus and plant' } as Record<string, string>)[testo] ?? testo;
        return foundrySlug(testo);
    };
    const previste = attese.map(normalizza).filter(x => !escluse.includes(x));
    return stessaLista(offerte.map(o => normalizza(o.label)), previste)
        || stessaLista(offerte.map(o => normalizza(o.value)), previste);
}

/**
 * La casella di chi è già addestrato in tutto l'elenco: ogni abilità non addestrata e quella già scelta, nessuna dell'elenco. Ci restano
 * anche quelle addestrate dopo la Dedizione, con un aumento di abilità o di Intelligenza.
 */
export function altreAbilita(c: Pick<Character, 'skills' | 'skillIncreases' | 'intBonusSkills'>, elenco: string[], casella: Pick<PlanChoice, 'options'> & Partial<Pick<PlanChoice, 'value'>>, conLore = false) {
    const addestrate = c.skills.filter(s => s.proficiency !== 'untrained').map(s => foundrySlug(s.name));
    const dopo = [...Object.values(c.skillIncreases ?? {}), ...Object.values(c.intBonusSkills ?? {}).flat()].map(n => foundrySlug(n));
    const [offerte, scelta] = [casella.options.map(o => foundrySlug(o.value)), foundrySlug(casella.value ?? '')];
    return new Set(offerte).size === offerte.length && offerte.includes(scelta) && !offerte.some(a => elenco.includes(a))
        && ABILITA.every(a => addestrate.includes(a) || offerte.includes(a))
        && (!conLore || offerte.includes('lore') && offerte.every(a => a === 'lore' || ABILITA.some(x => x === a)))
        && offerte.every(a => a === scelta || dopo.includes(a) || (conLore && a === 'lore') || (ABILITA.some(x => x === a) && !addestrate.includes(a)));
}

// La caratteristica della Dedizione concessa si sceglie fra gli aumenti di classe.
// La sua offerta completa (compresa Des) è confrontata in controllaRighe.
export function sceltaDiChiave(atteso: Atteso, slug: string, opzioni: string[]) {
    const ded = atteso.classi.rogue.choiceLists.eldritchDedications?.find(d => d.slug === slug);
    return !!ded && stessaLista(ded.ability, opzioni.map(v => CARATTERISTICHE[v.toLowerCase()] ?? v.toLowerCase()));
}

// La Dedizione sceglie il tipo. La caratteristica si sceglie sulla carta
// dell'eidolon, in un selettore distinto da quello del talento.
export function caratteristicheEidolon(character: Character): Opzione[] {
    const templateId = getDedicationEidolon(character)?.template?.id;
    if (!templateId) return [];
    const pet = createEidolon('Eidolon', templateId, character.level);
    if (!isEidolonPet(pet)) throw new Error('Eidolon non creato');
    const lingua = getActiveLanguage();
    try {
        const contenitore = document.createElement('div');
        contenitore.innerHTML = renderToStaticMarkup(createElement(LanguageProvider, null, createElement(EidolonOptions, {
            character, data: pet.data, templateId, shrinkSizes: [], weightyEligible: [], onChange: () => {},
        })));
        const etichetta = (getActiveLanguage() === 'it' ? it : en)['eidolon.keyAttribute'];
        const menu = Array.from(contenitore.querySelectorAll('label')).filter(l => l.querySelector('span')?.textContent === etichetta);
        return menu.flatMap(l => Array.from(l.querySelectorAll('option'), o => ({ value: o.value, label: Object.keys(CARATTERISTICHE).find(k => CARATTERISTICHE[k] === o.value) ?? o.value })));
    } finally { setActiveLanguage(lingua); }
}

export function talentiDellaMusa(atteso: Atteso, musa: string, offerte: string[]) {
    const sub = atteso.classi.bard.subclasses.find(s => s.slug === musa);
    if (!sub) throw new Error('Musa non riconosciuta ' + musa);
    const validi = sub.classFeats.filter(v => v.level === 1);
    return offerte.filter(id => !validi.some(v => v.id === id || v.slug === id || getFeatById(id)?.rawId === v.id));
}

// FeatBrowser mostra warnings quando met è vero. Un altro avviso sulla stessa
// riga non giustifica il requisito mancante. Il formato del testo è quello del talento.
export function verificaAvviso(testo: string, esito: ReturnType<typeof checkSlotFeatPrerequisites>, disponibile: boolean, talento?: string) {
    if (!disponibile) return;
    if (!esito.met) return 'blocco aggirato';
    const r = leggiPrerequisito(testo);
    const blocca = r.tipo === 'abilita' || r.tipo === 'percezione' || r.tipo === 'caratteristica'
        || r.tipo === 'oppure' || / muse$/i.test(testo) || (r.tipo === 'nome' && !!getFeatById(foundrySlug(testo)));
    if (blocca && !(talento === 'nimble-strike' && /^Nimble Roll$/i.test(testo))) return 'blocco assente';
    if (!esito.warnings?.some(w => w.trim().toLowerCase() === testo.trim().toLowerCase())) return 'avviso assente';
}

// Tre esiti: non trasformare un requisito senza interprete in un sì.
export function prerequisitiAttesi(c: Character, v: VoceTalento, atteso: Atteso, classe: Classe, sottoclasse?: string,
    mancanti: string[] = [], tabella = atteso.classi[classe]) {
    const posseduti = c.feats.filter(f => f.level <= c.level);
    const preso = (nome: string) => posseduti.some(f => getFeatById(f.featId)?.name.toLowerCase() === nome.toLowerCase());
    const equivalenti = CON_DEDIZIONE_EQUIVALENTE[classe]?.includes(v.slug) ? Object.entries(DEDIZIONI_EQUIVALENTI[classe]) : [];
    const ha = (nome: string) => preso(nome) || equivalenti.some(([chiesta, altra]) => chiesta.toLowerCase() === nome.toLowerCase() && preso(altra));
    const stato = tabella.levels[c.level - 1].state;
    const sub = tabella.subclasses.find(s => s.name === sottoclasse);
    const privilegi = tabella.levels.slice(0,c.level).flatMap(l => l.gains.features)
        .filter(f => !sub?.suppresses?.includes(f.slug));
    const valuta = (r: Requisito): boolean | undefined => {
        switch (r.tipo) {
            case 'nome': {
                if (privilegi.some(p => p.name.toLowerCase() === r.nome) || sub?.grants.some(g =>
                    g.level <= c.level && g.name.toLowerCase() === r.nome) || ha(r.nome)) return true;
                const nome = foundrySlug(r.nome);
                if (nome === 'curriculum-spells') return !!sub?.curriculum?.length;
                if (nome === 'counterspell') return posseduti.some(f => /^Counterspell \(/.test(getFeatById(f.featId)?.name ?? ''));
                if (nome === 'mature-animal-companion' && v.slug === 'incredible-companion-ranger')
                    return ha('Mature Animal Companion (Ranger)') || ha('Mature Animal Companion (Druid)');
                if (nome === 'a-familiar') return ha('Familiar') || c.wizardArcaneThesis === 'improved-familiar-attunement';
                if (nome === 'an-animal-companion') return ha('Animal Companion (Ranger)') || ha('Beastmaster Dedication');
                if (nome === 'horse-animal-companion') return c.rangerCompanion?.companionTypeId === 'horse';
                if (nome === 'warden-spells') return sub?.slug === 'vindicator' || ha('Initiate Warden')
                    || !!tabella.choiceLists.focusSpellFeats?.some(x => posseduti.some(f => getFeatById(f.featId)?.rawId === x.featId));
                if (nome === 'animal-feature-warden-spell') return posseduti.some(f => {
                    const feat = getFeatById(f.featId);
                    return feat && getFeatChoiceValue(f, feat, 'wardenSpell') === 'Animal Feature';
                });
                if (nome === 'focus-pool') return (stato.focusPoints ?? 0) > 0;
                if (nome === 'ruffian-rogue') return sub?.slug === 'ruffian';
                if (nome === 'avenger' || nome === 'wellspring-magic') return sub?.slug === nome;
                if (tabella.base.focus?.classSpells.some(x => x.slug === nome && x.level <= c.level)) return true;
                if (atteso.talenti.has(nome + '-' + classe)) return posseduti.some(f =>
                    foundrySlug(getFeatById(f.featId)!.name) === nome + '-' + classe);
                if (atteso.talenti.has(nome) || tabella.levels.some(l =>
                    l.gains.features.some(f => f.name.toLowerCase() === r.nome))) return false;
                return undefined;
            }
            case 'tradizione': return r.ammesse.includes(tabella.base.spellcasting?.tradition ?? '');
            case 'culto': return !!c.deityId;
            case 'privilegio': return r.nome === 'expert fortitude' ? stato.ranks.fortitude >= 2
                : privilegi.some(f => f.name.toLowerCase() === r.nome);
            case 'talento': return ha(r.nome);
            case 'sottoclasse': return sottoclasse?.toLowerCase() === r.nome ||
                posseduti.some(f => getFeatById(f.featId)?.id === 'multifarious-muse' && getFeatChoiceValue(f, getFeatById(f.featId)!, 'muse') === foundrySlug(r.nome));
            case 'caratteristica': return requisito(c,r);
            case 'dadi': return r.nome === 'sneak attack' ? parseInt(stato.sneakAttack ?? '0') >= r.dadi : undefined;
            case 'percezione': return stato.ranks.perception >= GRADI.indexOf(r.grado) + 1;
            case 'archetipo': return r.talenti.every(ha);
            case 'abilita': {
                const nomi = [...r.abilita];
                if (ha('Versatile Performance') && nomi.some(n => ['deception','diplomacy','intimidation'].includes(n))
                    && v.slug !== 'versatile-performance' && getFeatById(v.id)?.category === 'skill') nomi.push('performance');
                return c.skills.some(s => nomi.includes(s.name.toLowerCase()) && s.proficiency !== 'untrained'
                    && GRADI.indexOf(s.proficiency) >= GRADI.indexOf(r.grado));
            }
            case 'oppure': {
                const esiti = r.alternative.map(valuta);
                return esiti.includes(true) || (esiti.includes(undefined) ? undefined : false);
            }
            default: return undefined;
        }
    };
    const esiti = (v.expectedPrerequisites ?? v.prerequisites).map(t => {
        // Solo predicati con equivalenza completa. Per costruire il piano basta a volte
        // una via sufficiente (es. Imperiale per Dispel Magic), che non è un vincolo.
        const dellaClasse = leggiPrerequisitoDiClasse(classe, t);
        const esito = /^bloodline spell$/i.test(t) ? !!sub?.grants.some(g => g.type === 'focusSpell' && !g.when && g.level <= c.level)
            : /^dispel magic in your spell repertoire$/i.test(t) ? !!c.spellcasting?.knownSpells.some(id => getSpellByStoredId(id)?.name === 'Dispel Magic')
            // Le otto famiglie pianificate non esauriscono le creature ammesse dal GM.
            : /^a bloodline /i.test(t) && dellaClasse ? valuta(dellaClasse) || undefined
            : dellaClasse && (dellaClasse.tipo === 'tradizione' || /^\w+ instinct$|^an instinct that /i.test(t) ||
                /^you follow a deity$| Evolution or /i.test(t)) ? valuta(dellaClasse)
            : /^Druid Dedication or Wizard Dedication$/i.test(t) ? ha('Druid Dedication') || ha('Wizard Dedication')
            : /^trained in Acrobatics and medium armor$/i.test(t) ? stato.ranks.medium > 0 && valuta(leggiPrerequisito('trained in Acrobatics'))
            : valuta(leggiPrerequisito(t));
        if (esito === false) mancanti.push(t);
        return esito;
    });
    return esiti.includes(false) ? false : esiti.includes(undefined) ? undefined : true;
}

export function verificaRiempimento(inv: Inventario, nome: string, caselle: PlanChoice[], sottoclasse?: string, c?: Character, indice?: number) {
    const voce = Object.values(inv.riempimento).flat().find(x => x.nome === nome);
    const errori: string[] = [];
    for (const scelta of voce?.scelte ?? []) {
        if (!scelta.opzioni) continue;
        const armature = [...inv.difeseClasse, ...inv.sottoclassi.find(s => s.nome === sottoclasse)?.armature ?? []];
        const altre = c?.feats.filter((f,i) => i !== indice && getFeatById(f.featId)?.name === nome) ?? [];
        const escluse = altre.flatMap(f => f.choices ?? []);
        const previste = scelta.difese ? ['light','medium','heavy'].filter(x => !armature.includes(x)).slice(0,1) : scelta.opzioni.filter(o => !escluse.includes(o));
        const box = caselle.filter(b => b.id === b.parentId + '-' + scelta.flag || 'scelta' + b.choiceIndex === scelta.flag);
        if (box.length !== 1 || !elencoChiuso(foundrySlug(nome), previste, box[0].options)) {
            errori.push(nome + ' elenco chiuso ' + scelta.flag + ' attese ' + previste.join(',') + ' offerte ' +
                box.flatMap(b => b.options.map(o => o.value)).sort().join(','));
        }
    }
    return errori;
}

export function nuoviIncantesimi(prima: Character, dopo: Character) {
    // Il ricalcolo include in knownSpells anche le scelte fatte sul piano.
    const piano = Object.entries(dopo.spellbook?.deepLore?.extraSpells ?? {})
        .filter(([rango, id]) => id !== prima.spellbook?.deepLore?.extraSpells?.[Number(rango)]);
    const selettore = dopo.spellcasting?.knownSpells.filter(id =>
        !prima.spellcasting?.knownSpells.includes(id) && !dopo.spellcasting?.grantedSpells?.includes(id) && !piano.some(([, scelto]) => scelto === id)) ?? [];
    return { selettore, piano };
}

/** Il primo salvataggio dei pronti è implicito nell'apprendimento. I posti
 * aggiunti dopo (Cantrip Expansion) richiedono invece una scelta esplicita. */
export function slotPreparati(prima: Character, dopo: Character, modo: 'gesti' | 'tutti') {
    return Object.entries(dopo.spellcasting?.preparedSlots ?? {}).flatMap(([rango, slot]) => slot.flatMap((s, indice) =>
        ((modo === 'tutti' || Number(rango) > 0 || prima.spellcasting?.preparedSlots?.[0]?.length) && s.spellId && s.spellId !== prima.spellcasting?.preparedSlots?.[Number(rango)]?.[indice]?.spellId
            ? [{ rango: Number(rango), indice, id: s.spellId }] : [])));
}

export function verificaInnati(caselle: PlanChoice[], tradizione: string, numero: number) {
    const errori: string[] = [];
    if (caselle.length !== numero) errori.push('numero trucchetti ' + caselle.length);
    for (const b of caselle) {
        if (b.options.some(o => {
            const inc = getSpellByStoredId(o.value);
            return !inc || inc.rank !== 0 || inc.rarity !== 'common' || inc.isRitual || !inc.traditions.some(t => t === tradizione);
        })) errori.push(b.id + ' trucchetto fuori lista ' + tradizione);
    }
    return errori;
}

export const debolezza = (id: string, fonte?: string) => id === 'weakness' && fonte === 'vicious-debilitations' ? 'weakness-vicious' : id;

export function righeAggiuntive(c: Character, righeOra: { id: string; featEntryIndex?: number; maxValue?: number }[], caselle: PlanChoice[], precedente?: Character) {
    const l = c.level;
    const errori: string[] = [];
    const registrate = c.intBonusSkills?.[l]?.length ?? 0;
    const int = precedente ? Math.max(0, Math.floor(c.abilityScores.int / 2) - Math.floor(precedente.abilityScores.int / 2)) : registrate;
    const righeInt = righeOra.filter(r => r.id.startsWith('intBonusSkills'));
    if (int !== registrate || righeInt.length !== Number(int > 0) || (int && (righeInt[0]?.id !== 'intBonusSkills' + l
        || righeInt[0].maxValue !== int))) errori.push('intBonusSkills' + l);
    const gratuite = c.feats.flatMap((f,i) => {
        // Dati da soli, senza posto: dalla classe, da un altro talento o dal retaggio (Battle-Ready Orc; non quello che Versatile Human fa scegliere)
        if (f.level !== l || !f.grantedBy
            || (f.source !== 'bonus' && !f.grantedBy.startsWith(HERITAGE_GRANT_PREFIX) && !isSpecializationGrantTag(f.grantedBy))) return [];
        const figlia = caselle.some(b => b.level === l && b.parentId.startsWith('feat-') && b.value &&
            getFeatById(b.value)?.id === getFeatById(f.featId)?.id &&
            getFeatById(c.feats[Number(b.parentId.slice(5))]?.featId)?.id === getFeatById(f.grantedBy)?.id);
        // I talenti di Combat Flexibility stanno nella loro casella del piano, non fra i gratuiti: senza quella casella mancano
        const flessibile = f.grantedBy === COMBAT_FLEXIBILITY_SOURCE && caselle.some(b => b.level === l
            && b.id.startsWith('fighter-flexibility-') && b.value && getFeatById(b.value)?.id === getFeatById(f.featId)?.id);
        return figlia || flessibile ? [] : [String(i)];
    });
    const viste = righeOra.filter(r => r.id.startsWith('freeFeat-')).map(r => String(r.featEntryIndex));
    if (!stessaLista(gratuite, viste)) errori.push('freeFeat attese ' + gratuite + ' presenti ' + viste);
    return errori;
}

export function occupante(c: Character, indice: number, tipo: string, nome: string) {
    const f = c.feats[indice];
    return !!f && f.level === c.level && (f.slotType ?? f.source) + 'Feat' === tipo
        && f.source !== 'heritage' && f.source !== 'bonus' && !isSpecializationGrantTag(f.grantedBy)
        && getFeatById(f.featId)?.name === nome;
}

export function figlie(livello: number, righe: string[], caselle: PlanChoice[]) {
    return stessaLista(righe, caselle.filter(b => b.level <= livello && b.parentId !== 'class-skill-training').map(b => b.level + '/' + b.id));
}

/**
 * La casella detta dal suo talento, non dalla posizione nella lista: rispondere all'Alchemist Dedication riscrive in fondo l'Alchemical
 * Crafting che concede, e i talenti che lo seguivano salgono di un posto con le loro risposte.
 */
function casellaStabile(c: Character, id: string): string {
    const [, i, resto] = /^feat-(\d+)(-.*)$/.exec(id) ?? [];
    if (!resto) return id;
    const posto = (f: Character['feats'][number]) => [getFeatById(f.featId)?.id, f.level, f.slotType, f.source, f.grantedBy].join('/');
    const suo = posto(c.feats[Number(i)]);
    return suo + '#' + c.feats.slice(0, Number(i)).filter(f => posto(f) === suo).length + resto;
}

// I talenti ricevuti da un menu libero possono aprire domande che il copione
// non conosce. Si completano sulla copia di prova, senza cambiare la base di L6
// usata per la riproduzione. Una risposta prevista o già data non si ripara.
export function completaExtra(c: Character, caselle: PlanChoice[], pendenti: ReturnType<typeof righe>, pg: Pick<Personaggio, 'scelte'>) {
    const risposte = new Map<string,string>();
    for (const b of caselle) if (b.value) risposte.set(casellaStabile(c, b.id), b.value);
    const usate = new Set<string>();
    const errori: string[] = [];
    const leggi = () => [...getFeaturePlanChoices(c, enLabels), ...getFeatPlanChoices(c, enLabels)];
    const aperte = (sezioni: typeof pendenti) => sezioni.flatMap(s =>
        s.choices.filter(isChoicePending).map(r => ({ r, livello: s.level, casella: casellaStabile(c, r.id) })));
    const coda = aperte(pendenti);
    const viste = new Set(coda.map(x => x.casella));
    for (const { r, livello, casella } of coda) {
        if (r.type === 'tactics' && r.maxValue && r.currentCount === 0) {
            for (const tattica of getTacticsByTier('basic').slice(0, r.maxValue)) {
                c = prepareCharacterUpdate(addTacticToFolio(c, tattica.id, livello));
                if (!getFolioTacticIds(c, livello).includes(tattica.id)) errori.push(r.id + ' tattica rifiutata');
            }
            continue;
        }
        const b = caselle.find(x => casellaStabile(c, x.id) === casella);
        if (!b || risposte.has(casella) || b.value || b.stalePick || b.duplicate || !b.parentId.startsWith('feat-')) continue;
        const entry = c.feats[Number(b.parentId.slice(5))];
        const f = getFeatById(entry.featId)!;
        const flag = b.id.slice(b.parentId.length + 1);
        // Il piano specifica già le risposte delle Dedizioni del racket. La
        // casella di sostituzione generata dalla Dedizione stessa resta un rilievo.
        if (entry.grantedBy === 'eldritch-trickster') continue;
        if (pg.scelte.some(s => s.fonte === f.name && (s.flag === flag || s.flag === 'scelta' + b.choiceIndex))) continue;
        const testo = (f.id === 'natural-skill' && /^naturalLore(One|Two)$/.test(flag))
            || (f.id === 'additional-lore' && flag === 'lore');
        // Un talento di stirpe concesso (es. Android Lore da Ancestral Paragon) può richiedere un addestramento sostitutivo.
        const sostitutiva = entry.grantedBy && f.category === 'ancestry' && /^grantPick_\d+$/.test(flag) && !b.text;
        const concessione = sostitutiva || entry.grantedBy && (f.traits.includes('dedication') || f.id === 'adopted-ancestry' || f.id === 'ancestral-paragon');
        if (!testo && !concessione && !(f.id === 'deep-lore' && /^deep-lore-\d+$/.test(b.id))) continue;
        const opzioni = sostitutiva ? b.options.filter(o => c.skills.some(s => s.name === o.value && s.proficiency === 'untrained')) : b.options;
        const valore = opzioni.find(o => !usate.has(o.value))?.value ?? opzioni[0]?.value;
        if (!valore) continue;
        c = prepareCharacterUpdate(b.select(c, valore));
        if (sostitutiva && !c.skills.some(s => s.name === valore && s.proficiency === 'trained')) errori.push(casella + ' mancato addestramento ' + valore);
        risposte.set(casella, valore);
        usate.add(valore);
        caselle = leggi();
        // La via del Pistolero, per esempio, può aprire una sostituzione.
        // Ogni casella entra in coda una volta. Una risposta persa resta rossa.
        if (concessione) for (const x of aperte(righe(c))) {
            if (viste.has(x.casella)) continue;
            viste.add(x.casella);
            coda.push(x);
        }
    }
    const finali = leggi();
    for (const [casella, valore] of risposte) {
        if (!finali.some(b => casellaStabile(c, b.id) === casella && b.value === valore)) errori.push(casella + ' risposta non conservata');
    }
    for (const r of righe(c).flatMap(x => x.choices).filter(isChoicePending)) {
        const b = finali.find(x => x.id === r.id);
        const entry = b && c.feats[Number(b.parentId.slice(5))];
        const racket = entry?.grantedBy === 'eldritch-trickster' && /^feat-\d+-(conditionalSkill|grantPick)_\d+$/.test(r.id);
        errori.push((racket ? 'sostituzione racket ' : 'in sospeso ') + r.id + ' ' + r.label);
    }
    return errori;
}

export function costruisci(pg: Personaggio, inv: Inventario, atteso: Atteso, classe: Classe): Costruito {
    const risultato: Costruito = { livelli: [], passi: [], caselle: 0, errori: [], mancanti: [] };
    const t = tabellaDelPG(atteso, classe, pg);
    const trovata = t.subclasses.find(x => x.name === pg.sottoclasse);
    if (!trovata) throw new Error(pg.sottoclasse + ' assente dalla tabella di ' + classe);
    const sub = trovata;
    const minimi = inv.sottoclassi.find(x => x.nome === pg.sottoclasse)!.livelliRidotti;
    const sessione = new Sessione();
    const perId = new Map([...atteso.talenti.values()].map(v => [v.id,v]));
    const manca = (k: string) => {
        if (!risultato.mancanti.includes(k)) risultato.mancanti.push(k);
    };
    const errore = (voce: string) => risultato.errori.push(voce);
    const lista = (id: string, offerta: string[], prevista: string[]) => {
        if (!stessaLista(offerta, prevista)) errore(id + ' offerta ' + offerta.length +
            ' differente, non riconosciute ' + offerta.filter(x => !prevista.includes(x)).join(','));
    };

    function controllaRighe(c: Character) {
        const sezioni = righe(c);
        const l = c.level;
        const righeOra = sezioni.filter(x => x.level === l).flatMap(x => x.choices);
        const { gains } = t.levels[l - 1];
        const pref = 'L' + l + ' ';
        const ids = righeOra.map(x => x.id);
        if (new Set(ids).size !== ids.length) errore(pref + 'righe duplicate');
        const posti = righeOra.filter(r => /^(class|ancestry|skill|general)Feat\d+-\d+$/.test(r.id));
        lista(pref + 'posti', posti.map(x => x.type), Object.entries(gains.feats).flatMap(([k,n]) => Array<string>(n).fill(k + 'Feat')));
        for (const r of posti) {
            const tipo = r.type.replace(/Feat$/, '');
            const attesoPosto = pg.posti.find(x => x.livello === l && x.tipo === tipo && !x.origine);
            if (!attesoPosto || !occupante(c, r.featEntryIndex ?? -1, r.type, attesoPosto.talento)) errore(pref + r.id + ' occupante');
        }
        const presenti = righeOra.filter(x => x.id.startsWith('classFeature-')).map(x =>
            classes.find(k => k.id === c.classId)?.classFeatures.find(r => r.name === x.label)?.sourceName ?? x.label);
        // La riga «Methodology» porta il nome di quella scelta. Palatine Detective ha l'Esoterica (Divine Mysteries p. 288)
        const metodologia = sub.slug === 'palatine-detective' ? 'Esoterica Methodology' : sub.name;
        const previsti = gains.features.filter(x => !sub.suppresses?.includes(x.slug)).map(x => x.slug === 'methodology' ? metodologia : x.name);
        for (const x of gains.features.filter(x => sub.suppresses?.includes(x.slug) && presenti.includes(x.name))) {
            errore(pref + 'privilegio sostituito ancora visibile ' + x.slug);
            previsti.push(x.name); // contalo una volta, senza perdere le altre differenze
        }
        lista(pref + 'privilegi', presenti, previsti);
        // Solo l'Umano versatile sceglie un talento generale col retaggio; negli altri la riga sarebbe un posto di troppo
        const attese = l === 1 ? ['class','ancestry','background','heritage',...pg.origine || pg.assi ? [] : ['heritageFeat'],
            ...t.choiceLists.arcaneSchools ? ['wizard-school', ...pg.assi?.scuola?.tesi ? ['wizard-thesis'] : []]
                : t.subclassTag ? ['classSpecialization'] : [],'skillTraining','boosts'] : [];
        if (l === 1 && (pg.origine || pg.assi) && ids.includes('heritageFeat')) errore(pref + 'heritageFeat di troppo');
        if (gains.skillIncreases) attese.push('skillIncrease' + l);
        if (l > 1 && gains.attributeBoosts) attese.push('boosts' + l);
        for (const id of attese) if (!ids.includes(id)) errore(pref + id + ' assente');
        if (l > 1 && (Number(ids.includes('skillIncrease' + l)) !== gains.skillIncreases
            || (righeOra.find(r => r.id === 'boosts' + l)?.maxValue ?? 0) !== gains.attributeBoosts)) errore(pref + 'aumenti');
        if (l === 1) {
            const training = getSkillTrainingSlots(c);
            const base = sub.trainedSkills?.additionalBeforeInt ?? t.base.trainedSkills.additionalBeforeInt;
            if (righeOra.find(x => x.id === 'skillTraining')?.maxValue !== base + training.intMod + training.overlapSlots) errore('addestramento');
            const opzioni = (id: string) => getFeaturePlanChoices(c, enLabels).find(b => b.id === id)?.options ?? [];
            if (t.choiceLists.arcaneSchools) {
                const scuole = opzioni('wizard-school').map(o => foundrySlug(o.label));
                // Al primo livello le due scuole d'archetipo richiedono già la rispettiva Dedizione.
                const dedica = (slug: string) => c.feats.some(f => f.level <= l && getFeatById(f.featId)?.id === slug);
                const attese = t.choiceLists.arcaneSchools.filter(s => s !== 'runelord' || dedica('runelord-dedication'))
                    .map(s => s === 'runelord' ? 'school-of-thassilonian-rune-magic' : s);
                if (dedica('elementalist-dedication')) attese.push('elemental-school');
                lista('scuole', scuole, attese);
                lista('tesi', opzioni('wizard-thesis').map(o => o.value), pg.assi?.scuola?.tesi ? t.choiceLists.arcaneTheses!.map(x => x.slug) : []);
                const scuola = getCharacterArcaneSchool(c);
                const nome = (id: string) => foundrySlug(getSpellByStoredId(id)?.name ?? id);
                if (!scuola || scuola.id !== pg.assi?.scuola?.id) errore('scuola non conservata');
                else {
                    if (sub.curriculum?.length) Object.values(scuola.curriculumSpells).forEach((v: string[], i) =>
                        lista('curriculum ' + i, v.map(nome), sub.curriculum![i]));
                    if (sub.advancedSpell && nome(scuola.schoolSpells.advanced) !== sub.advancedSpell.slug) errore('magia avanzata della scuola');
                    const base = sub.grants.find(g => g.type === 'focusSpell' && !g.when);
                    if (base && nome(scuola.schoolSpells.initial) !== base.slug) errore('magia iniziale della scuola');
                }
            } else lista('sottoclassi', opzioni('classSpecialization').map(o => foundrySlug(o.label)),
                t.choiceLists.rackets ?? t.choiceLists.muses ?? t.choiceLists.doctrines ?? t.choiceLists.huntersEdges ??
                    t.choiceLists.instincts ?? t.choiceLists.styles ?? t.choiceLists.ways ??
                    t.choiceLists.methodologies?.map(n => n === 'palatine-detective' ? 'esoterica' : n.replace(/-methodology$/, '')) ??
                    t.choiceLists.bloodlines?.map(n => n.replace(/^bloodline-/, '')) ?? []);
            if (sub.variants) {
                const valori = sub.tradition === 'exemplar' ? ['arcane', 'divine', 'occult', 'primal'] : Object.keys(sub.variants);
                lista('esemplari', opzioni('sorcerer-exemplar').map(o => o.value), valori);
            }
            if (sub.slug === 'animal-instinct') lista('animali', opzioni('barbarian-animal').map(o => o.value), Object.keys(t.choiceLists.animals!));
            const chiave = getBoostSources(c).find(x => x.id === 'class')!;
            const ded = t.choiceLists.eldritchDedications?.find(d => d.slug === c.eldritchTricksterArchetype + '-dedication');
            lista('chiave', chiave.choices ?? chiave.boosts, [...new Set([...t.base.keyAbility, ...ded?.ability ?? sub.keyAbilityOptions ?? []])]);
            const daSottoclasse = classe === 'investigator' ? [...opzioni('empiricism-skill'), ...opzioni('esoterica-skill')].map(o => o.value)
                : getMastermindSkillOptions(c) ?? [];
            // Il menu del Pistolero sta solo nella finestra della classe: lo usa il gesto del browser, e il valore lo giudica `numeri`.
            if (sub.slug !== 'way-of-the-pistolero') lista('abilità racket', daSottoclasse.map(x => x.toLowerCase()), sub.trainedSkills?.chooseOne ?? []);
        }
        const debilitazioni = t.choiceLists.debilitations;
        if (debilitazioni) {
            const quanti = t.levels.slice(0, l).flatMap(x => x.gains.choices)
                .reduce((n, x) => x.what === 'debilitation (in play)' ? Number(x.count) : n, 0);
            const posseduti = new Set(c.feats.flatMap(f => {
                const feat = getFeatById(f.featId)!;
                return [feat.rawId, foundrySlug(feat.name)];
            }));
            const opzioni = debilitazioni.filter(({ requires: r }) => quanti && (!r || (l >= r.level &&
                (!r.slug || posseduti.has(r.slug)) && (!r.id || posseduti.has(r.id))
                && (!r.anyOf || r.anyOf.some(x => posseduti.has(x))))));
            const offerte = getAvailableDebilitations(c);
            if (quanti && getMaxDebilitations(c) !== quanti) errore(pref + 'numero debilitazioni');
            if (quanti !== 0 && gains.choices.some(x => x.what === 'debilitation (in play)')) risultato.caselle += quanti;
            lista(pref + 'debilitazioni', offerte.map(o => o.id),
                opzioni.map(o => debolezza(o.key, o.requires?.slug ?? getFeatById(o.requires?.id)?.id)));
        }
        const caselle = [...getFeaturePlanChoices(c, enLabels), ...getFeatPlanChoices(c, enLabels)];
        if (sub.curriculum) {
            const ramo = sub.branches?.find(x => x.id === c.wizardRootedBranch);
            const delCorso = caselle.filter(b => b.id.startsWith('wizard-curriculum-'));
            const previste: string[] = [];
            for (let r = 0; sub.curriculum.length && r <= Math.min(9, Math.ceil(l / 2)); r++) {
                const ammesse = new Set([...sub.curriculum[r], ...ramo?.curriculum[r] ?? []]);
                const prefisso = 'wizard-curriculum-' + r + '-';
                for (let i = 0; i < (r === 1 ? 2 : 1); i++) {
                    const id = prefisso + i;
                    previste.push(id);
                    const box = delCorso.find(b => b.id === id);
                    if (!box?.value || box.level !== Math.max(1, r * 2 - 1)) errore(pref + id + ' risposta o livello');
                    const altro = delCorso.find(b => b.id === prefisso + (1 - i))?.value;
                    const offerte = box?.options ?? [];
                    const nome = (valore: string) => foundrySlug(getSpellByStoredId(valore)?.name ?? valore);
                    lista(pref + id, offerte.map(o => nome(o.value)), [...ammesse].filter(x => !altro || x !== nome(altro)));
                }
            }
            lista(pref + 'caselle curriculum', delCorso.map(b => b.id), previste);
        }
        if (pg.sottoclasse === 'Vindicator' && gains.features.some(x => x.slug === 'trackless-journey')) {
            const terreni = caselle.filter(b => b.id.endsWith('-tracklessTerrain'));
            const terreno = terreni[0];
            lista(pref + 'terreni di Trackless Journey', terreno?.options.map(o => o.value) ?? [], ['natural', 'urban']);
            if (terreni.length !== 1 || terreno.level !== l || !['natural', 'urban'].includes(terreno.value))
                errore(pref + 'Trackless Journey senza scelta fra terreno naturale e urbano');
        }
        const righeFiglie = sezioni.filter(x => x.level <= l).flatMap(x => x.choices.filter(r => r.parentId).map(r => x.level + '/' + r.id));
        if (!figlie(l, righeFiglie, caselle)) errore(pref + 'figlie');
        for (const e of righeAggiuntive(c, righeOra, caselle, risultato.livelli[l-2])) errore(pref + e);
        risultato.caselle += c.intBonusSkills?.[l]?.length ?? 0;
        if (l === 20) {
            if (sezioni.some(s => s.choices.some(isChoicePending))) {
                completaExtra(c, caselle, sezioni, pg).forEach(errore);
            }
            verificaCaselle(c, caselle);
        }
    }

    function verificaCaselle(c: Character, caselle: PlanChoice[]) {
        risultato.caselle += caselle.length;
        for (const b of caselle) {
            const valori = b.options.map(x => x.value);
            if (new Set(valori).size !== valori.length || b.duplicate) errore(b.id + ' doppione');
            if (!b.text && (!valori.length || (b.value && !valori.includes(b.value)))) errore(b.id + ' valore fuori elenco');
            const entry = b.parentId.startsWith('feat-') ? c.feats[Number(b.parentId.slice(5))] : undefined;
            const domanda = entry && b.choiceIndex !== undefined ? parseFeatChoices(getFeatById(entry.featId)!)[b.choiceIndex] : undefined;
            for (const v of valori) {
                if (pickBelowLevel(domanda, v, b.level)) errore(b.id + ' predicato di livello ' + v);
                if (domanda?.type === 'spell') {
                    const inc = getSpellByStoredId(v);
                    if (inc && inc.rank > Math.ceil(b.level / 2)) errore(b.id + ' rango ' + v);
                }
                if (!b.grantsFeat && domanda?.type !== 'feat') continue;
                const f = getFeatById(v);
                if (!f || (minimi[f.name] ?? f.level) > b.level) errore(b.id + ' livello ' + v);
                if (f && !isRepeatableFeat(f) && getFeatById(b.value)?.id !== f.id
                    && c.feats.some(x => getFeatById(x.featId)?.id === f.id)) errore(b.id + ' già posseduto ' + v);
            }
        }
        const effetti = getSuggestedEffects(c);
        const opzioni = listFeatDailyPicks(c).filter(p => p.kind === 'option');
        const visti = new Set<string>();
        for (const [i, voce] of c.feats.entries()) {
            const f = getFeatById(voce.featId)!;
            if (visti.has(f.id) && !isRepeatableFeat(f)) errore(f.name + ' doppio');
            visti.add(f.id);
            const delTalento = caselle.filter(b => b.parentId === 'feat-' + i);
            if (f.id === 'syncretism' && ['Warpriest', 'Battle Creed'].includes(pg.sottoclasse)) {
                const beneficio = delTalento.find(b => b.id.endsWith('-syncretismBenefit'));
                lista('Syncretism beneficio', beneficio?.options.map(o => o.value) ?? [], ['favored-weapon']);
                if (voce.choices?.[1] !== 'favored-weapon') errore('Syncretism arma preferita non salvata');
            }
            const voceAttesa = perId.get(f.rawId ?? '') ?? atteso.talenti.get(foundrySlug(f.name));
            if (!voceAttesa) {
                for (const e of verificaRiempimento(inv, f.name, delTalento, pg.sottoclasse, c, i)) errore(e);
            }
            const escluse: string[] = [];
            if (voceAttesa?.slug === 'multifarious-muse') {
                escluse.push(sub.slug);
                for (const altra of c.feats) {
                    if (altra === voce || getFeatById(altra.featId)?.id !== f.id) continue;
                    const scelta = getFeatChoiceValue(altra, f, 'muse');
                    if (scelta) escluse.push(scelta);
                }
                const musa = getFeatChoiceValue(voce, f, 'muse');
                const concessione = delTalento.find(b => b.id === b.parentId + '-feat');
                if (!musa || !concessione || escluse.includes(musa)) errore(f.name + ' musa o concessione assente o duplicata');
                else if (!voceAttesa.choices.some(s => s.filter)) manca(f.id + '/filtro talento');
                else {
                    const errati = talentiDellaMusa(atteso, musa, concessione.options.map(o => o.value));
                    if (errati.length) errore(f.name + ' talenti senza requisito ' + musa + ' ' + errati.sort().join(','));
                }
            }
            if (voceAttesa?.slug === 'psychic-dedication') {
                const psi = delTalento.find(b => b.id === b.parentId + '-psiCantrip');
                if (!psi) errore(f.name + ' trucchetto psi assente');
                else {
                    const incantesimi = getSpells();
                    for (const o of psi.options) {
                        const inc = getSpellByStoredId(o.value) ?? incantesimi.find(s => s.name === o.value);
                        if (!inc || inc.rank !== 0 || inc.isRitual) errore(psi.id + ' trucchetto ' + o.value);
                    }
                    // La tabella descrive il filtro ma non associa i nomi dei due
                    // trucchetti standard a ciascuna mente cosciente.
                    const mente = getFeatChoiceValue(voce, f, 'consciousMind')?.replace(/^the-/, '');
                    const lista = mente && voceAttesa.choices.find(x => x.options && foundrySlug(x.what).includes(mente));
                    if (!lista || !lista.options) manca(f.id + '/trucchetti standard per mente');
                    else if (!elencoChiuso(f.id, lista.options, psi.options)) errore(psi.id + ' trucchetti della mente');
                }
            }
            if (voceAttesa?.slug === 'minor-magic') {
                const filtro = voceAttesa.choices.find(s => s.filter && s.count === 2);
                if (!filtro) manca(f.id + '/trucchetti');
                else {
                    const innati = delTalento.filter(b => /-cantrip\d+$/.test(b.id));
                    for (const e of verificaInnati(innati, voce.choiceMap?.tradition ?? '', filtro.count!)) errore(e);
                }
            }
            for (const scelta of voceAttesa?.choices ?? []) {
                if (!scelta.options) continue;
                if (voceAttesa!.slug === c.eldritchTricksterArchetype + '-dedication'
                    && sceltaDiChiave(atteso, voceAttesa!.slug, scelta.options)) continue;
                const alTavolo = effetti.filter(e => e.sourceNames.includes(f.name)).flatMap(e =>
                    visibleEffectChoices(e.def, undefined, effectChoiceFacts(c)).map(x => ({ options: effectChoiceOptions(x, enLabels.t, 'en') })));
                risultato.caselle += alTavolo.length;
                const eidolon = f.id === 'summoner-dedication' && /eidolon/i.test(scelta.what) && /attribute|ability/i.test(scelta.what);
                // Il pannello situazionale offre anche opzioni del talento che si scelgono solo all'uso.
                const nelPannello = scelta.when === 'use' ? opzioni.filter(p => p.featId === voce.featId).map(p => ({
                    options: dailyPickOptions(p, 'en', enLabels.t),
                })) : [];
                risultato.caselle += nelPannello.length;
                const menu = eidolon ? [{ options: caratteristicheEidolon(c) }] : [...delTalento, ...alTavolo, ...nelPannello];
                // Chi è già addestrato in tutte le abilità dell'elenco ne sceglie un'altra: una qualsiasi in cui non lo è
                const sostituibile = scelta.what !== 'tradition and training'
                    && voceAttesa!.trainedSkills.some(t => t.skill === 'choice' && t.alreadyTrained === 'another skill of your choice');
                // Anche una concessione automatica può incontrare entrambe le abilità già addestrate.
                // Leggere la scheda prima della presa, mai le competenze ottenute rispondendo.
                const prima = sostituibile && risultato.passi.find(p => p.dopo.feats.some(x => getFeatById(x.featId)?.id === f.id))?.prima;
                const entrambe = !!prima && scelta.options.length > 0 && scelta.options.every(a =>
                    prima.skills.some(s => foundrySlug(s.name) === a && s.proficiency !== 'untrained'));
                const altra = sostituibile && (pg.giaAddestrato?.fonte === f.name || entrambe);
                const compatibili = menu.filter(b => (altra ? altreAbilita(c, scelta.options!, b, entrambe && /any other skill/i.test(scelta.what))
                    : elencoChiuso(voceAttesa!.slug, scelta.options!, b.options, escluse)));
                const progressione = Object.entries(scelta.countByLevel ?? {}).filter(([l]) => Number(l) <= c.level);
                const n = progressione.length ? progressione[progressione.length - 1][1] : scelta.count ?? 1;
                if (compatibili.length !== n) errore(f.name + ' elenco chiuso ' + compatibili.length + '/' + n
                    + ' menu ' + (menu.map(b => b.options.length).join(',') || 'assente'));
            }
        }
    }

    for (const passo of copione(inv.classe, pg)) {
        // Le prime quattro formule note cambiano tra Bardi. Per le quattro da maestro
        // distanzia le varianti di un gruppo intero nell'offerta residua.
        const azione = classe === 'bard' && passo.a === 'scelta' && passo.scelta.fonte === 'Tattoo Artist'
            && passo.scelta.flag === 'testo:formula:7' && passo.scelta.valore === null
            ? { ...passo, scelta: { ...passo.scelta, variante: passo.scelta.variante * 4 } } : passo;
        const prima = azione.a === 'nuovo' ? undefined : sessione.personaggio;
        const dopo = sessione.esegui(azione);
        if (!prima) continue;
        risultato.passi.push({ azione, prima, dopo });
        const l = azione.livello;
        if (azione.a === 'salva') {
            risultato.livelli.push(dopo);
            controllaRighe(dopo);
        }
        if (azione.a === 'talento' || azione.a === 'talento retaggio') {
            const tipo = azione.a === 'talento' ? azione.posto : undefined;
            const allowedFeatIds = tipo ? undefined : getHeritageFeatOptions(getHeritageFeatChoices(prima.heritageId!)[0], prima).map(f => f.id);
            const offerti = getSlotFeats(getFeats(), {
                character: prima, level: l, category: tipo ?? 'all', slotCategory: tipo, allowedFeatIds,
                ancestryId: tipo === 'ancestry' ? prima.ancestryId : undefined,
                heritageId: tipo === 'ancestry' ? prima.heritageId : undefined,
                classId: tipo === 'class' ? prima.classId : undefined,
            });
            risultato.caselle++;
            const ownedFeatIds = getOwnedFeatIds(prima);
            const aperto = tipo && findOpenSlotFeatIndex(prima, tipo, l, 0);
            const alPosto = getPrerequisiteCharacter(prima, l, allowedFeatIds, aperto)!;
            for (const f of offerti) {
                // Il browser rende visibili anche voci disabilitate (vincolo di dedizione).
                const v = perId.get(f.rawId ?? '') ?? atteso.talenti.get(foundrySlug(f.name));
                const sopra = featLevelFor(prima, f) > l;
                // Per le voci fuori tabella restano gli invarianti di livello e di unicità.
                // La verifica completa dell'app serve solo per le possibili violazioni.
                const oltre = (minimi[f.name] ?? f.level) > l;
                const duplicato = ownedFeatIds.has(f.id) && !isRepeatableFeat(f);
                if (!v && !oltre && !duplicato) continue;
                const esito = checkSlotFeatPrerequisites(f, prima, alPosto);
                const disponibile = isSlotFeatSelectable(f, { ownedFeatIds, aboveSlotLevel: sopra, prerequisitesMet: esito.met });
                // Il copione registra anche la conferma di una concessione bloccata
                // già presente nel posto. Solo una nuova presa usa Seleziona.
                const preso = f.name === azione.nome && !prima.feats.some(x => x.grantedBy
                    && x.level === l && x.slotType === tipo && getFeatById(x.featId)?.id === f.id);
                if (preso && !disponibile) errore('L' + l + ' ' + f.name + ' presa non consentita');
                if ((disponibile || preso) && v) {
                    const assenti: string[] = [];
                    const validi = prerequisitiAttesi(alPosto, v, atteso, classe, pg.sottoclasse, assenti, t);
                    for (const testo of assenti) {
                        const scarto = verificaAvviso(testo, esito, disponibile || preso, v.slug);
                        if (scarto) errore('L' + l + ' ' + v.slug + ' ' + scarto + ' ' + testo);
                    }
                    if (validi === undefined) manca(v.slug + '/prerequisiti');
                }
                if (disponibile && (oltre || duplicato)) {
                    errore('L' + l + ' ' + tipo + ' ' + f.name + ' illegale');
                }
            }
            const scelto = getFeats().find(f => f.name === azione.nome)!;
            if ((minimi[scelto.name] ?? scelto.level) > l) errore('L' + l + ' ' + scelto.name + ' sopra livello');
        }
        if (azione.a === 'scelta' && azione.scelta.flag === 'eldritchTrickster') {
            risultato.caselle++;
            const valide = t.choiceLists.eldritchDedications!.filter(d => {
                const voce = perId.get(d.id);
                if (!voce) {
                    manca(d.slug + '/prerequisiti');
                    return false;
                }
                return (voce.expectedPrerequisites ?? voce.prerequisites).every(r => requisito(prima, leggiPrerequisito(r)));
            });
            const offerte = getEldritchArchetypeOptions(prima).map(o => o.id + '-dedication');
            for (const d of valide) if (!offerte.includes(d.slug)) errore('dedizione assente ' + d.slug);
            for (const nome of offerte) if (!valide.some(d => d.slug === nome)
                && !risultato.mancanti.includes(nome + '/prerequisiti')) errore('dedizione inattesa ' + nome);
        }
        if (azione.a === 'lingue' || (azione.a === 'scelta' && azione.scelta.flag === 'testo:lingua')) {
            const posti = getChoiceSlots(prima, 'languages');
            const valori = posti.map(p => p.value);
            // per casella: la lista salvata tiene anche le lingue oggi automatiche, che non ne occupano
            const scelte = getChoiceSlots(dopo, 'languages').map(p => p.value);
            for (const [i, p] of posti.entries()) if (!p.value) {
                risultato.caselle++;
                const opzioni = narrowChoiceOptions(prima, 'languages', undefined, valori, i, p.options);
                if (opzioni.some(o => valori.includes(o)) || !opzioni.includes(scelte[i])) errore('L' + l + ' lingua ' + i);
                valori[i] = scelte[i];
            }
        }
        if (azione.a === 'abilità') {
            risultato.caselle++;
            const primaDelPosto = getSkillProficienciesBeforeIncrease(prima, l);
            const offerta = getIncreasableSkills(primaDelPosto, l);
            const gradi = ['untrained', 'trained', 'expert', 'master', 'legendary'];
            const max = t.levels[l - 1].state.maxSkillRank;
            for (const s of offerta) {
                if (gradi.indexOf(getSkillRank(primaDelPosto, s.name)) >= max) errore('L' + l + ' grado ' + s.name);
            }
            if (!offerta.some(s => s.name === dopo.skillIncreases[l])) errore('L' + l + ' incremento fuori elenco');
        }
        if (azione.a === 'firma') {
            risultato.caselle += firmeAggiunte(prima, dopo).length;
            const musa = sub.grants.filter(g => g.type === 'repertoireSpell' && g.rank && g.level <= l).map(g => g.id!);
            if (!firmeRegolari(prima, dopo, azione.limite ?? t.levels[l - 1].state.signatureSpells, musa)) errore('L' + l + ' firma');
        }
        if (azione.a === 'aumenti iniziali' || azione.a === 'aumenti') {
            const fonti = azione.a === 'aumenti' ? [azione.nomi]
                : [azione.stirpe, azione.background, [azione.chiave], azione.liberi];
            for (const valori of fonti) {
                risultato.caselle += valori.length;
                if (new Set(valori).size !== valori.length) errore('L' + l + ' aumento doppio');
            }
            const n = azione.a === 'aumenti' ? t.levels[l - 1].gains.attributeBoosts : t.base.firstLevelBoosts.free;
            if (fonti[fonti.length - 1].length !== n) errore('L' + l + ' aumenti liberi');
        }
        if (azione.a === 'scelta' && azione.scelta.flag.startsWith('testo:formula')) {
            const s = azione.scelta;
            const catalogo = getCraftingFormulaItems();
            const voce = dopo.feats.filter(f => getFeatById(f.featId)?.name === s.fonte)[azione.copia];
            const selezione = formulaNelLibro(s) ? dopo.formulas?.filter(id => !prima.formulas?.includes(id)) ?? []
                : Object.entries(voce?.choiceMap ?? {}).flatMap(([k, v]) => k.startsWith('munitionsFormula') && v ? [v] : []);
            if (!formulaNelLibro(s) && selezione.length !== 4) errore('L' + l + ' formule ' + s.fonte + ' ' + selezione.length);
            risultato.caselle += selezione.length;
            const opzioni = s.fonte === 'Alchemical Crafting' ? getAlchemicalCraftingFormulaOptions(prima, 0)
                : formuleCompatibili(s.fonte, s.flag, catalogo);
            if (selezione.some(id => !opzioni.some(o => o.id === id)) || new Set(selezione).size !== selezione.length) {
                errore('L' + l + ' formule ' + s.fonte);
            }
        }
        if (azione.a === 'repertorio' || (azione.a === 'scelta' && azione.scelta.flag === 'testo:incantesimo')) {
            const { selettore: nuovi, piano } = nuoviIncantesimi(prima, dopo);
            risultato.caselle += nuovi.length + piano.length;
            if (piano.length) {
                const caselle = getFeaturePlanChoices(prima, enLabels);
                for (const [rango, id] of piano) {
                    const box = caselle.find(b => b.id === 'deep-lore-' + rango && b.level <= l);
                    if (!box?.options.some(o => o.value === id) || !dopo.spellcasting?.knownSpells.includes(id)
                        || box.options.some(o => {
                            const inc = getSpellByStoredId(o.value);
                            return !inc || inc.rank !== Number(rango) || inc.isRitual || !inc.traditions.includes('occult');
                        })) errore('L' + l + ' Deep Lore rango ' + rango);
                }
            }
            const fonte = azione.a === 'scelta' ? foundrySlug(azione.scelta.fonte) : undefined;
            const previsti = t.levels[l - 1].gains.repertoire;
            const ranghi = new Set(nuovi.map(id => getSpellByStoredId(id)!.rank));
            // Anche se il copione non aggiunge nulla, apri il menu del rango atteso.
            // Le scelte innate e psi hanno caselle proprie, esterne al repertorio.
            if (!fonte && previsti) {
                ranghi.add(previsti.rank);
                if (previsti.cantrips) ranghi.add(0);
            }
            if (fonte?.endsWith('-dedication') && fonte !== 'psychic-dedication') ranghi.add(0);
            for (const rango of ranghi) {
                const opzioni = getOfferedSpells(getSpells(), { character: prima, activeSubTab: 'spells', browserTarget: 'class',
                    browserArchetypeSlug: null, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, browserMiraculous: false },
                { ...DEFAULT_SPELL_BROWSER_FILTERS, rankFilter: rango });
                if (opzioni.some(o => o.rank !== rango || o.rank > Math.ceil(l / 2))) errore('L' + l + ' rango ' + rango);
                if (!opzioni.length) errore('L' + l + ' repertorio vuoto rango ' + rango);
                const filtro = fonte && atteso.talenti.get(fonte)?.choices.map(x => x.filter).join(' ');
                const tradizioni = new Set((filtro || '').toLowerCase().match(/\b(arcane|divine|occult|primal)\b/g));
                const scelta = pg.scelte.find(x => x.flag === 'skill' && sub.forcedFeats?.some(f => f.name === x.fonte));
                const progressione = magiaArchetipo(l, pg.posti, scelta?.valore ?? undefined);
                const tradizione = progressione?.tradizione ?? (fonte ? (tradizioni.size === 1 ? [...tradizioni][0] : undefined)
                    : t.base.spellcasting?.tradition);
                if (!tradizione) manca((fonte ?? classe) + '/tradizione repertorio');
                else {
                    // Blessed Blood rende accessibili solo i tre incantesimi scelti fra quelli della divinità.
                    const benedetti = prima.feats.find(f => f.level <= l && getFeatById(f.featId)?.id === 'blessed-blood-sorcerer');
                    const delDio = pg.assi?.culto ? grezzo('deities', foundrySlug(pg.assi.culto))?.system.spells : undefined;
                    const concessi = Object.values(delDio ?? {}).map(v => String(v).split('.Item.').pop());
                    const extra = benedetti ? [0, 1, 2].map(i => benedetti.choiceMap?.['blessed' + i]) : [];
                    if (extra.some(n => !n || !concessi.includes(n)) || new Set(extra).size !== extra.length) errore('L' + l + ' doni della divinità');
                    if (opzioni.some(o => !o.traditions.includes(tradizione) && !extra.includes(o.name))) errore('L' + l + ' tradizione ' + tradizione + ' rango ' + rango);
                }
            }
        }
    }

    return risultato;
}
