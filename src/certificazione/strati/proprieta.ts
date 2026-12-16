/** Proprietà del §2.5. Non si applicano patch di stato ricavate dalla differenza fra due schede. */
import { isDeepStrictEqual } from 'node:util';
import { createAnimalCompanion, getFeatById } from '../../data';
import type { Character, CharacterFeat } from '../../types';
import { migrateCharacter } from '../../types/character';
import { readSheet } from '../../utils/__reference__/readSheet';
import { resolveCompanion } from '../../utils/animalCompanion';
import { confirmAlchemicalCraftingFormula, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { applyAbilityBoosts, applyLevelUpBoosts, previewBoostScores } from '../../utils/boostActions';
import { importCharacterFileAsNew, withUsedCustomDefinitions } from '../../utils/characterExport';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection, applyClassSpecializationSelection } from '../../utils/characterSelections';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { getCharacter } from '../../utils/characterStorage';
import { applyCharacterChoice } from '../../utils/choiceActions';
import { isClassArchetypeDedicationGrant } from '../../utils/classArchetypeDedication';
import { isSpecializationGrantTag } from '../../utils/grantTags';
import { markCompanionsSeparate } from '../../utils/classCompanionPets';
import { COMPANION_SOURCES } from '../../utils/companionIds';
import { confirmFormulaBookChoice } from '../../utils/craftingFormulaBook';
import { pickFeat, pickHeritageFeat, removeFeat, selectHeritage } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { applyFeatSelection } from '../../utils/featSelection';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { getPickedFeatSource, isSlotFeatSelectable } from '../../utils/featOffers';
import { getOwnedFeatIds, removeHeritageFeat } from '../../utils/heritageFeatChoices';
import { applyIntBonusSkills } from '../../utils/intBonusSkills';
import { isAnimalCompanionPet } from '../../utils/petStats';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { buildPrintPage1 } from '../../utils/printSheet';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { chooseEldritchArchetype, chooseMastermindSkill } from '../../utils/rogueChoices';
import { applySkillIncrease, applySkillTraining, buildSkillTraining, getSkillTrainingOffer } from '../../utils/skillActions';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { addBrowserSpellTo, toggleSignatureSpellOf } from '../../utils/spellsPanelState';
import { mulberry32 } from '../banco/seme';
import { enLabels, type Costruito, type Passo } from './scelte';
import { senzaVolatili } from './volatili';

const json = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const apri = (c: Character) => prepareStoredCharacter(json(c));
const livello = (c: Character, level: number) => salva({ ...c, level });
const slug = (id: string) => getFeatById(id)?.id ?? id;
const chiave = (f: CharacterFeat) => [slug(f.featId), f.level, f.slotType, f.source, slug(f.grantedBy ?? '')].join('/');
const indice = (c: Character, f: CharacterFeat) => c.feats.findIndex(x => chiave(x) === chiave(f));
const nuove = (prima: string[] = [], dopo: string[] = []) => dopo.filter(x => !prima.includes(x));

function derivati(c: Character) {
    return json({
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
function rispondi(c: Character, f: CharacterFeat, riferimento: Character, prima?: Character) {
    const leggi = (pg: Character) => getFeatPlanChoices(pg, enLabels, indice(pg, f));
    const precedenti = prima && indice(prima, f) >= 0 ? leggi(prima) : [];
    const nome = (x: typeof precedenti[number]) => x.id.slice(x.parentId.length);
    for (const b of leggi(riferimento)) {
        if (!b.value || precedenti.some(p => nome(p) === nome(b) && p.value === b.value)) continue;
        const attuale = leggi(c).find(x => nome(x) === nome(b));
        if (!attuale || (!attuale.text && !attuale.options.some(o => o.value === b.value))) {
            // Se la risposta non è più disponibile, distingui una casella funzionante da
            // una che non accetta neppure un'alternativa. La prova non cambia la scheda.
            if (!attuale?.options.length) throw new Error(chiave(f) + nome(b) + ' senza opzioni');
            const alternativa = attuale.options[0].value;
            const prova = attuale.select(c, alternativa);
            if (!leggi(prova).some(x => nome(x) === nome(b) && x.value === alternativa)) {
                throw new Error(chiave(f) + nome(b) + ' alternativa rifiutata');
            }
            throw new Error(chiave(f) + nome(b) + ' non offerta ' + b.value);
        }
        if (attuale.value !== b.value) c = attuale.select(c, b.value);
    }
    return c;
}

function incantesimi(c: Character, { prima, dopo }: Passo) {
    for (const id of nuove(prima.spellcasting?.knownSpells, dopo.spellcasting?.knownSpells)) {
        c = addBrowserSpellTo(c, getSpellByStoredId(id)!, { activeSubTab: 'spells', browserTarget: 'class',
            browserArchetypeSlug: null, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false,
            browserMiraculous: false, slotMode: false, altMode: null });
    }
    return c;
}

function esegui(c: Character, passo: Passo): Character {
    const { azione: a, prima, dopo } = passo;
    const lv = a.livello;
    switch (a.a) {
        case 'nuovo': throw new Error('Il punto di partenza è la scheda appena creata');
        case 'salva': return c;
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
                if (indice(c, preso) < 0) throw new Error('Concessione persa ' + chiave(preso));
                return c;
            }
            return prendi(c, preso);
        }
        case 'aumenti iniziali': {
            const regole = { alternateAncestryBoosts: false, voluntaryFlaws: [] };
            const boosts = { ...dopo.abilityBoosts, levelUp: c.abilityBoosts.levelUp };
            return applyAbilityBoosts(c, previewBoostScores(c, boosts, regole), boosts, regole);
        }
        case 'aumenti': return applyLevelUpBoosts(c, lv, a.nomi);
        case 'abilità': return applySkillIncrease(c, lv, dopo.skillIncreases[lv]);
        case 'addestramento': {
            const d = buildSkillTraining(getSkillTrainingOffer(c), dopo.manualSkillTraining!);
            return applySkillTraining(c, d.skills, d.manualSkillTraining, d.classSkillChoice);
        }
        case 'intelligenza': return dopo.intBonusSkills?.[lv] ? applyIntBonusSkills(c, { ...c.intBonusSkills, [lv]: dopo.intBonusSkills[lv] }) : c;
        case 'lingue': return applyCharacterChoice(c, 'languages', undefined, dopo.chosenLanguages ?? []);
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
                switch (a.scelta.flag) {
                    case 'mastermind': return chooseMastermindSkill(c, dopo.mastermindSkill!);
                    case 'eldritchTrickster': return chooseEldritchArchetype(c, dopo.eldritchTricksterArchetype!);
                    case 'deity': return { ...c, deityId: dopo.deityId };
                    case 'testo:lingua': return applyCharacterChoice(c, 'languages', undefined, dopo.chosenLanguages!);
                }
                const pet = dopo.pets?.find(p => !prima.pets?.some(v => v.id === p.id));
                if (pet && isAnimalCompanionPet(pet)) return { ...markCompanionsSeparate(c),
                    pets: [...c.pets ?? [], createAnimalCompanion(pet.name, pet.data.companionType, c.level)] };
                if (a.scelta.flag.startsWith('testo:formula')) {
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
            return rispondi(c, f, dopo, prima);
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

function dallaSottoclasse(f: CharacterFeat) {
    return isSpecializationGrantTag(f.grantedBy) || isClassArchetypeDedicationGrant(f.grantedBy);
}

function togli(c: Character, f: CharacterFeat) {
    if (f.source === 'heritage') return removeHeritageFeat(c, c.heritageId!);
    if (f.grantedBy === 'eldritch-trickster') return chooseEldritchArchetype(c, '');
    if (dallaSottoclasse(f)) {
        return applyClassSpecializationSelection(c, '');
    }
    return removeFeat(c, { entryIndex: indice(c, f), selectionLevel: f.level,
        selectionType: f.slotType + 'Feat', selectionSlotIndex: 0 }, f.featId);
}

function ripristina(c: Character, f: CharacterFeat, originale: Character) {
    if (f.grantedBy === 'eldritch-trickster') return chooseEldritchArchetype(c, originale.eldritchTricksterArchetype!);
    if (dallaSottoclasse(f)) {
        return applyClassSpecializationSelection(c, originale.classSpecializationId!);
    }
    return prendi(c, f);
}

// Il selettore accoda il talento ripreso. Confronta tutte le voci per posto, incluse copie e scelte.
// L'ordine originale, che può influire sulla scheda, resta intatto nel confronto dei derivati.
function perPosto(c: Character) {
    const pg = senzaVolatili(c);
    pg.feats.sort((a,b) => chiave(a) < chiave(b) ? -1 : chiave(a) > chiave(b) ? 1 : 0);
    return pg;
}

function rimettili(pg: Character, f: CharacterFeat, via: Character) {
    const rimossi = pg.feats.filter(x => indice(via, x) < 0);
    let c = salva(ripristina(via, f, pg));
    for (const x of rimossi) {
        if (indice(c, x) < 0 && !x.grantedBy) c = salva(prendi(c, x));
        if (indice(c, x) >= 0 && (x.choiceMap || x.choices)) c = salva(rispondi(c, x, pg));
    }
    return apri(c);
}

// Si prova la via della scheda in entrambi i sensi. Se il secondo comando è disabilitato
// per un non ripetibile, si verifica il blocco e la riapertura del comando tolta la prima copia.
// Le concessioni automatiche invece devono funzionare anche con una copia manuale futura.
function copie(passo: Passo, f: CharacterFeat) {
    const feat = getFeatById(f.featId)!;
    const ripetibile = isRepeatableFeat(feat);
    const stesso = (x: CharacterFeat) => slug(x.featId) === feat.id;
    const source = getPickedFeatSource(feat, undefined);
    const slotType = source === 'skill' || source === 'general' || source === 'ancestry' ? source : 'class';
    const target = slotType === 'general' ? 19 : slotType === 'ancestry' ? 17 : 20;
    const manuale = (x: CharacterFeat) => stesso(x) && !x.grantedBy && x.level === target;
    const disponibile = (c: Character) => isSlotFeatSelectable(feat, {
        ownedFeatIds: getOwnedFeatIds(c.feats), aboveSlotLevel: false, prerequisitesMet: true,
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
    if (!ripetibile && (passo.azione.a === 'talento retaggio' || (passo.azione.a === 'scelta' && getFeatById(f.grantedBy)))) {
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
    const prima = salva(esegui(manualePrima, passo));
    // Ricarica di due copie salvate: il browser blocca il secondo acquisto dei non ripetibili.
    const dopo = aggiungi(fontePrima);
    const controlla = (pg: Character, ordine: string) => {
        if (pg.feats.filter(manuale).length !== 1) throw new Error(ordine + ' copia manuale persa');
        const anticipata = getEffectiveFeats(livello(pg, f.level)).filter(stesso);
        const c = livello(pg, 20);
        const senza = eliminaManuale(c);
        return {
            presente: anticipata.length > 0,
            attive: getEffectiveFeats(c).filter(stesso).map(x => [slug(x.featId), x.level, x.choices]).sort(),
            derivati: derivati(apri(c)), senza: derivati(apri(senza)),
            ripristinata: getEffectiveFeats(senza).some(stesso),
        };
    };
    const x = controlla(prima, 'manuale prima');
    const y = controlla(dopo, 'fonte prima');
    const diff = differenze(x, y);
    // Test positivo anche quando la copia manuale presa prima ha soppresso la concessione.
    if (!y.presente || !y.ripristinata) diff.push('concessione persa con fonte prima');
    return diff;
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
    nota('ritorno', differenze(base, senzaVolatili(c)));
    c = json(pg);
    for (const l of [7,14,20]) {
        c = livello(c, l);
        nota('salto L' + l, differenze(costruiti[l - 1], derivati(c)));
    }
    nota('salti', differenze(base, senzaVolatili(c)));
    const una = apri(pg);
    nota('ricarica', differenze(base, senzaVolatili(una)));
    nota('seconda apertura', differenze(senzaVolatili(una), senzaVolatili(apri(una))));
    const migrato = migrateCharacter(json(pg));
    nota('migrazione', differenze(senzaVolatili(migrato), senzaVolatili(migrateCharacter(json(migrato)))));
    const file = new File([JSON.stringify(withUsedCustomDefinitions(pg))], 'pg.json', { type: 'application/json' });
    const importato = await importCharacterFileAsNew(file);
    if (!importato.saved.ok || importato.character.id === pg.id || importato.missingCustom.length) errori.push('importazione fallita');
    const salvato = getCharacter(importato.character.id);
    if (!salvato) throw new Error('Importazione assente in archivio');
    nota('importazione', differenze(base, senzaVolatili(apri(salvato))));
    prova('permutato', () => differenze(costruiti[19], derivati(rigioca(permuta(passi, 1), false))));
    prova('prima L20', () => differenze(costruiti[19], derivati(rigioca(passi, true))));

    const inizioRimozioni = performance.now();
    let nCopie = 0;
    const tolti = new Set<string>();
    const atteso = perPosto(pg);
    // Una sola voce per PG elenca esattamente le operazioni (indici iniziali, base zero)
    // che cambiano l'ordine di feats. Il confronto per posto rimane una prova positiva separata.
    const riordini: number[] = [];
    for (const f of pg.feats) {
        const nome = chiave(f);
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
            const ripreso = rimettili(pg, f, via);
            const inOrdine = senzaVolatili(ripreso);
            const nuovo = perPosto(ripreso);
            if (!isDeepStrictEqual(base.feats, inOrdine.feats) && isDeepStrictEqual(atteso.feats, nuovo.feats)) {
                riordini.push(indice(pg, f));
            }
            const diff = differenze(atteso, nuovo);
            const focus = ['focusSpells','archetypeFocusSpells'] as const;
            for (const k of focus) {
                if (!isDeepStrictEqual(atteso.spellcasting?.[k]?.slice().sort(), nuovo.spellcasting?.[k]?.slice().sort())) {
                    diff.push('contenuto ' + k);
                }
            }
            return [...diff, ...differenze(costruiti[19], derivati(ripreso), 'derivati')];
        });
    }
    nota('ripresa ordine feats agli indici', riordini.map(String));
    const fineRimozioni = performance.now();
    for (const f of pg.feats) {
        if (!tolti.has(chiave(f))) errori.push('mai tolto ' + chiave(f));
        if (f.grantedBy) prova('copie ' + chiave(f), () => {
            const fonte = passi.find(p => indice(p.prima, f) < 0 && indice(p.dopo, f) >= 0);
            if (!fonte) throw new Error('fonte assente');
            nCopie++;
            return copie(fonte, f);
        });
    }
    return { errori, tolti: tolti.size, nCopie, rimozioniMs: Math.round(fineRimozioni - inizioRimozioni),
        totaleMs: Math.round(performance.now() - inizio) };
}
