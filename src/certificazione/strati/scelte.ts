/** Strato 2. Il verbale conserva le risposte vere, per rigiocarle anche se cambia l'ordine dei menu. */
import { buildLevelSections, isChoicePending } from '../../components/desktop/levelSections';
import { ancestries, backgrounds, classes, getFeatById, getFeats, getHeritages, getSpells } from '../../data';
import { en } from '../../i18n/en';
import type { Character } from '../../types';
import { getBoostSources } from '../../utils/boostActions';
import { getChoiceSlots, narrowChoiceOptions } from '../../utils/choiceActions';
import { featLevelFor, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { parseFeatChoices, pickBelowLevel } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { foundrySlug } from '../../utils/foundrySlug';
import { getHeritageFeatChoices, getHeritageFeatOptions, getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { getSkillTrainingSlots } from '../../utils/skillTrainingSlots';
import { DEFAULT_SPELL_BROWSER_FILTERS, getOfferedSpells } from '../../utils/spellOffers';
import { getSpellByStoredId } from '../../utils/spellSlug';
import type { Atteso, Classe } from '../atteso.schema';
import { copione, type Azione } from '../banco/azioni';
import type { Inventario } from '../banco/inventario';
import { getSuggestedEffects } from '../../utils/effectSuggestions';
import { effectChoiceOptions } from '../../utils/effectChoiceLabels';
import { visibleEffectChoices } from '../../utils/effectInstances';
import { effectChoiceFacts } from '../../utils/effectChoiceFacts';
import { leggiPrerequisito, type Requisito } from '../banco/prerequisiti';
import type { Personaggio, Piano } from '../banco/piano';
import { getAlchemicalCraftingFormulaOptions, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { getSkillProficienciesBeforeIncrease } from '../../utils/characterRecalculator';
import { getAvailableDebilitations, getMaxDebilitations } from '../../utils/rogueDebilitations';
import { getIncreasableSkills, getSkillRank } from '../../utils/skillActions';
import { canMakeSignatureSpell } from '../../utils/spellsPanelState';
import { formuleCompatibili, Sessione } from '../banco/sessione';

export const enLabels: PlanChoiceLabels = { language: 'en', t: k => en[k] || k, getName: e => e.name };
export interface Passo { azione: Azione; prima: Character; dopo: Character }
export interface Costruito { livelli: Character[]; passi: Passo[]; caselle: number; errori: string[] }

export function stessaLista(a: string[], b: string[]) {
    return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
}

export function verificaPiano(p: Piano) {
    const errori = [...p.scoperti, ...p.aperteScoperte, ...p.opzioniScoperte];
    const aperte = new Map<string, Set<string>>();
    for (const s of p.personaggi.flatMap(x => x.scelte)) {
        const k = s.fonte + '|' + s.flag;
        if (!aperte.has(k)) aperte.set(k, new Set());
        aperte.get(k)!.add(s.valore ?? '#' + s.variante);
    }
    for (const [k, valori] of aperte) {
        if ([...valori].some(v => v.startsWith('#')) && valori.size < 2) errori.push(k);
    }
    return errori;
}

/** Ogni indice di variante è solo una richiesta. Le risposte effettive possono coincidere
 * anche con indici diversi. Per una verifica globale servono tutte le occorrenze della casella. */
export function valoriAperti(passi: Passo[]) {
    const valori: { chiave: string; valore: string }[] = [];
    for (const { azione: a, prima, dopo } of passi) {
        if (a.a === 'firma') {
            const firme = dopo.spellcasting?.signatureSpells ?? [];
            if (firme.length && !prima.spellcasting?.signatureSpells?.length) {
                valori.push({ chiave: 'Signature Spells', valore: JSON.stringify(firme) });
            }
        }
        if (a.a !== 'scelta' || a.scelta.valore !== null) continue;
        const { fonte, flag } = a.scelta;
        const voce = (pg: Character) => pg.feats.filter(x => getFeatById(x.featId)?.name === fonte)[a.copia];
        const f = voce(dopo);
        const vecchia = voce(prima);
        const cambiati = Object.entries(f?.choiceMap ?? {}).filter(([k, v]) => v && v !== vecchia?.choiceMap?.[k]).map(([,v]) => v);
        const aggiunte = (a: string[] = [], b: string[] = []) => b.filter(x => !a.includes(x));
        const dati = flag === 'testo:lingua' ? aggiunte(prima.chosenLanguages, dopo.chosenLanguages)
            : flag.startsWith('testo:formula') ? aggiunte(prima.formulas, dopo.formulas)
            : flag === 'companionType' && dopo.pets?.length ? dopo.pets.map(x => x.name)
            : flag === 'testo:incantesimo' && !cambiati.length ? aggiunte(prima.spellcasting?.knownSpells, dopo.spellcasting?.knownSpells)
            : cambiati.length ? cambiati : f?.choices;
        if (!dati?.some(Boolean)) throw new Error(dopo.name + ' senza risposta misurabile ' + fonte + '/' + flag);
        valori.push({ chiave: fonte + '|' + flag, valore: JSON.stringify(dati) });
    }
    return valori;
}

function righe(c: Character) {
    const selectedClass = classes.find(x => x.id === c.classId)!;
    const selectedAncestry = ancestries.find(x => x.id === c.ancestryId)!;
    const selectedBackground = backgrounds.find(x => x.id === c.backgroundId)!;
    return buildLevelSections({
        ...enLabels, character: c, selectedClass, selectedAncestry, selectedBackground,
        ancestryName: selectedAncestry.name, className: selectedClass.name, secondaryClassName: null,
        backgroundName: selectedBackground.name, heritageName: getHeritages().find(x => x.id === c.heritageId)!.name,
        choiceSummary: () => '', onOpenSelection: () => {}, openChoiceModal: () => {},
    });
}

function requisito(c: Character, r: Requisito): boolean {
    switch (r.tipo) {
        case 'caratteristica': return r.alternative.some(x => Math.floor((c.abilityScores[x.car as keyof Character['abilityScores']] - 10) / 2) >= x.minimo);
        case 'oppure': return r.alternative.some(x => requisito(c, x));
        default: throw new Error('Prerequisito di dedizione non classificato: ' + JSON.stringify(r));
    }
}

export function costruisci(pg: Personaggio, inv: Inventario, atteso: Atteso, classe: Classe): Costruito {
    const risultato: Costruito = { livelli: [], passi: [], caselle: 0, errori: [] };
    const t = atteso.classi[classe];
    const sub = t.subclasses.find(x => x.name === pg.sottoclasse)!;
    const minimi = inv.sottoclassi.find(x => x.nome === pg.sottoclasse)!.livelliRidotti;
    const sessione = new Sessione();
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
            const f = c.feats[r.featEntryIndex ?? -1];
            if (!f || f.level !== l || (f.slotType ?? f.source) + 'Feat' !== r.type) errore(pref + r.id + ' occupante');
        }
        lista(pref + 'privilegi', righeOra.filter(x => x.id.startsWith('classFeature-')).map(x =>
            classes.find(k => k.id === c.classId)?.classFeatures.find(r => r.name === x.label)?.sourceName ?? x.label),
            gains.features.filter(x => !sub.suppresses?.includes(x.slug)).map(x => x.name));
        const attese = l === 1 ? ['class','ancestry','background','heritage','heritageFeat','classSpecialization','skillTraining','boosts'] : [];
        if (gains.skillIncreases) attese.push('skillIncrease' + l);
        if (l > 1 && gains.attributeBoosts) attese.push('boosts' + l);
        for (const id of attese) if (!ids.includes(id)) errore(pref + id + ' assente');
        if (l > 1 && (Number(ids.includes('skillIncrease' + l)) !== gains.skillIncreases
            || (righeOra.find(r => r.id === 'boosts' + l)?.maxValue ?? 0) !== gains.attributeBoosts)) errore(pref + 'aumenti');
        if (l === 1) {
            const training = getSkillTrainingSlots(c);
            const base = sub.trainedSkills?.additionalBeforeInt ?? t.base.trainedSkills.additionalBeforeInt;
            if (righeOra.find(x => x.id === 'skillTraining')?.maxValue !== base + training.intMod + training.overlapSlots) errore('addestramento');
            const offerta = getFeaturePlanChoices(c, enLabels).find(b => b.id === 'classSpecialization')!;
            lista('sottoclassi', offerta.options.map(o => foundrySlug(o.label)), t.choiceLists.rackets ?? t.choiceLists.muses ?? []);
            const chiave = getBoostSources(c).find(x => x.id === 'class')!;
            const ded = t.choiceLists.eldritchDedications?.find(d => d.slug === c.eldritchTricksterArchetype + '-dedication');
            lista('chiave', chiave.choices ?? chiave.boosts, [...new Set([...t.base.keyAbility, ...ded?.ability ?? sub.keyAbilityOptions ?? []])]);
            lista('abilità racket', (getMastermindSkillOptions(c) ?? []).map(x => x.toLowerCase()), sub.trainedSkills?.chooseOne ?? []);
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
            // Le chiavi delle debolezze nell'app nominano il talento, la tabella può nominare
            // il danno. L'identità comune è la debolezza più l'ID del talento che la concede.
            const debolezza = (id: string, fonte?: string) => id.includes('weakness') && fonte ? 'weakness/' + fonte : id;
            lista(pref + 'debilitazioni', offerte.map(o => debolezza(o.id, o.feat?.slug)),
                opzioni.map(o => debolezza(o.key, o.requires?.slug ?? getFeatById(o.requires?.id)?.id)));
        }
        if (l === 20) {
            for (const r of sezioni.flatMap(x => x.choices).filter(isChoicePending)) {
                errore('in sospeso ' + r.id + ' ' + r.label);
            }
            const caselle = [...getFeaturePlanChoices(c, enLabels), ...getFeatPlanChoices(c, enLabels)];
            lista('figlie', sezioni.flatMap(x => x.choices.filter(r => r.parentId).map(r => x.level + '/' + r.id)),
                caselle.filter(b => b.parentId !== 'class-skill-training').map(b => b.level + '/' + b.id));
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
        const visti = new Set<string>();
        for (const [i, voce] of c.feats.entries()) {
            const f = getFeatById(voce.featId)!;
            if (visti.has(f.id) && !isRepeatableFeat(f)) errore(f.name + ' doppio');
            visti.add(f.id);
            const delTalento = caselle.filter(b => b.parentId === 'feat-' + i);
            const voceAttesa = atteso.talenti.get(foundrySlug(f.name)) ?? [...atteso.talenti.values()].find(x => x.id === f.rawId);
            for (const scelta of voceAttesa?.choices ?? []) {
                if (!scelta.options) continue;
                const alTavolo = effetti.filter(e => e.sourceNames.includes(f.name)).flatMap(e =>
                    visibleEffectChoices(e.def, undefined, effectChoiceFacts(c)).map(x => ({ options: effectChoiceOptions(x, enLabels.t, 'en') })));
                risultato.caselle += alTavolo.length;
                const compatibili = [...delTalento, ...alTavolo].filter(b => stessaLista(b.options.map(o => foundrySlug(o.label)), scelta.options!.map(foundrySlug))
                    || stessaLista(b.options.map(o => o.value), scelta.options!));
                const progressione = Object.entries(scelta.countByLevel ?? {}).filter(([l]) => Number(l) <= c.level);
                const n = progressione.length ? progressione[progressione.length - 1][1] : scelta.count ?? 1;
                if (compatibili.length !== n) errore(f.name + ' elenco chiuso ' + compatibili.length);
            }
        }
    }

    for (const azione of copione(inv.classe, pg)) {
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
            const ownedFeatIds = getOwnedFeatIds(prima.feats);
            for (const f of offerti) {
                // Il browser rende visibili anche voci disabilitate (vincolo di dedizione).
                const disponibile = isSlotFeatSelectable(f, { ownedFeatIds, aboveSlotLevel: featLevelFor(prima, f) > l, prerequisitesMet: true });
                if (disponibile && ((minimi[f.name] ?? f.level) > l || (ownedFeatIds.has(f.id) && !isRepeatableFeat(f)))) {
                    errore('L' + l + ' ' + tipo + ' ' + f.name + ' illegale');
                }
            }
            const scelto = getFeats().find(f => f.name === azione.nome)!;
            if ((minimi[scelto.name] ?? scelto.level) > l) errore('L' + l + ' ' + scelto.name + ' sopra livello');
        }
        if (azione.a === 'scelta' && azione.scelta.flag === 'eldritchTrickster') {
            risultato.caselle++;
            const valide = t.choiceLists.eldritchDedications!.filter(d => {
                const f = getFeatById(d.id)!;
                return f.prerequisites.every(r => requisito(prima, leggiPrerequisito(r)));
            });
            const offerte = getEldritchArchetypeOptions(prima).map(o => o.id + '-dedication');
            for (const d of valide) if (!offerte.includes(d.slug)) errore('dedizione assente ' + d.slug);
            for (const nome of offerte) if (!valide.some(d => d.slug === nome)) errore('dedizione inattesa ' + nome);
        }
        if (azione.a === 'lingue' || (azione.a === 'scelta' && azione.scelta.flag === 'testo:lingua')) {
            const posti = getChoiceSlots(prima, 'languages');
            const valori = posti.map(p => p.value);
            for (const [i, p] of posti.entries()) if (!p.value) {
                risultato.caselle++;
                const opzioni = narrowChoiceOptions(prima, 'languages', undefined, valori, i, p.options);
                if (opzioni.some(o => valori.includes(o)) || !opzioni.includes(dopo.chosenLanguages![i])) errore('L' + l + ' lingua ' + i);
                valori[i] = dopo.chosenLanguages![i];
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
            const firme = dopo.spellcasting?.signatureSpells ?? [];
            const aggiunte = firme.filter(id => !prima.spellcasting?.signatureSpells?.includes(id));
            risultato.caselle += aggiunte.length;
            const offerte = (prima.spellcasting?.knownSpells ?? []).filter(id => canMakeSignatureSpell(prima, id));
            if (offerte.some(id => getSpellByStoredId(id)!.rank > Math.ceil(l / 2))
                || aggiunte.some(id => !offerte.includes(id)) || new Set(firme).size !== firme.length) errore('L' + l + ' firma');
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
            const selezione = dopo.formulas?.filter(id => !prima.formulas?.includes(id)) ?? [];
            risultato.caselle += selezione.length;
            const opzioni = s.fonte === 'Alchemical Crafting' ? getAlchemicalCraftingFormulaOptions(prima, 0)
                : formuleCompatibili(s.fonte, s.flag, catalogo);
            if (selezione.some(id => !opzioni.some(o => o.id === id)) || new Set(selezione).size !== selezione.length) {
                errore('L' + l + ' formule ' + s.fonte);
            }
        }
        if (azione.a === 'repertorio' || (azione.a === 'scelta' && azione.scelta.flag === 'testo:incantesimo')) {
            const nuovi = dopo.spellcasting?.knownSpells.filter(id => !prima.spellcasting?.knownSpells.includes(id)) ?? [];
            risultato.caselle += nuovi.length;
            for (const rango of new Set(nuovi.map(id => getSpellByStoredId(id)!.rank))) {
                const opzioni = getOfferedSpells(getSpells(), { character: prima, activeSubTab: 'spells', browserTarget: 'class',
                    browserArchetypeSlug: null, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, browserMiraculous: false },
                { ...DEFAULT_SPELL_BROWSER_FILTERS, rankFilter: rango });
                if (opzioni.some(o => o.rank !== rango || o.rank > Math.ceil(l / 2))) errore('L' + l + ' rango ' + rango);
            }
        }
    }
    return risultato;
}
