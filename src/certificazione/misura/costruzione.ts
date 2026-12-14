/**
 * Lotto L0 (misura): costruisce un Ladro o un Bardo fino al 20° con tutti i posti di talento e le scelte riempiti, con le funzioni
 * dell'app e la sequenza di salvataggio della scheda, e ne prende i tempi. NON è il banco: non controlla valori attesi e replica alla
 * buona la logica che sta ancora nei componenti (aumenti, abilità, elenco dei talenti, rimozione); i lotti L1-L3 la estraggono.
 * Progetto: docs/certificazione/progetto-banco.md.
 */
import { createEmptyCharacter, type Character } from '../../types/character';
import { ancestries, backgrounds, classes } from '../../data';
import { getFeats, getSpells, type LoadedFeat } from '../../data/pf2e-loader';
import { en } from '../../i18n/en';
import { it as italiano } from '../../i18n/it';
import { buildLevelSections, type LevelSectionsContext } from '../../components/desktop/levelSections';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection } from '../../utils/characterSelections';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { updateSpellSlotsForLevel } from '../../utils/spellcastingInitializer';
import { reconcileDedicationTracking } from '../../utils/archetypeDedication';
import { applyFeatSelection, findOpenSlotFeatIndex } from '../../utils/featSelection';
import { isArchetypeFeat, isFeatAvailableForCharacter } from '../../utils/featAvailability';
import {
    isArchetypeDedication, isArchetypeEntryFeat, removeDedicationAndArchetypeFeats, removeSingleDedicationEntry, updateDedicationTrackingOnRemove,
} from '../../utils/archetypeDedication';
import { hasOnlyGrantedCopies, isGrantedFeatEntry, withoutRemovedFeat } from '../../utils/backgroundItemFeats';
import { checkPrerequisites } from '../../utils/prereqValidator';
import { characterAtLevel } from '../../utils/characterAtLevel';
import { getEffectiveFeatLevel } from '../../utils/rogueEldritchTrickster';
import { getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { isGeneralSlotFeat } from '../../utils/generalSlotFeat';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';

export type Lingua = 'en' | 'it';
export type NomeClasse = 'Rogue' | 'Bard';
export type TipoPosto = 'ancestry' | 'class' | 'skill' | 'general';

// ---------------------------------------------------------------------------------------------
// Cronometro
// ---------------------------------------------------------------------------------------------

export class Cronometro {
    readonly voci = new Map<string, number[]>();

    misura<T>(voce: string, fn: () => T): T {
        const inizio = performance.now();
        const esito = fn();
        this.aggiungi(voce, performance.now() - inizio);
        return esito;
    }

    async misuraAsync<T>(voce: string, fn: () => Promise<T>): Promise<T> {
        const inizio = performance.now();
        const esito = await fn();
        this.aggiungi(voce, performance.now() - inizio);
        return esito;
    }

    aggiungi(voce: string, ms: number): void {
        const elenco = this.voci.get(voce);
        if (elenco) elenco.push(ms);
        else this.voci.set(voce, [ms]);
    }

    riepilogo(): Array<{ voce: string; n: number; totaleMs: number; medianaMs: number; massimoMs: number }> {
        return [...this.voci].map(([voce, t]) => {
            const ordinati = [...t].sort((a, b) => a - b);
            return {
                voce, n: t.length, totaleMs: Math.round(t.reduce((s, x) => s + x, 0)),
                medianaMs: Math.round(ordinati[Math.floor(ordinati.length / 2)] * 10) / 10,
                massimoMs: Math.round(ordinati[ordinati.length - 1]),
            };
        });
    }
}

// ---------------------------------------------------------------------------------------------
// Salvataggio, piano, elenchi
// ---------------------------------------------------------------------------------------------

/** La sequenza di `handleCharacterUpdate` (CharacterSheetPage), senza la scrittura in localStorage (qui solo la serializzazione) */
export function salva(character: Character, crono: Cronometro): Character {
    return crono.misura('salvataggio', () => {
        const salvato = updateSpellSlotsForLevel(recalculateCharacter(reconcileDedicationTracking(character)));
        JSON.stringify(salvato);
        return salvato;
    });
}

const traduci = (lingua: Lingua) => (chiave: string) => (lingua === 'it' ? italiano : en)[chiave] || chiave;
const nome = (lingua: Lingua) => (e: { name: string; nameIt?: string }) => (lingua === 'it' && e.nameIt ? e.nameIt : e.name);
export const etichette = (lingua: Lingua): PlanChoiceLabels => ({ t: traduci(lingua), getName: nome(lingua), language: lingua });

export interface Posto { tipo: TipoPosto; livello: number; indice: number }

/** Le righe del piano dei livelli, come le costruisce la scheda; `posti` raccoglie i posti di talento vuoti fino al livello del PG */
export function piano(character: Character, lingua: Lingua = 'en') {
    const posti: Posto[] = [];
    let aperto: { tipo: string; livello?: number; indice?: number } | null = null;
    const righe = buildLevelSections({
        character, t: traduci(lingua), language: lingua, getName: nome(lingua),
        choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: ancestries.find(a => a.id === character.ancestryId),
        selectedBackground: backgrounds.find(b => b.id === character.backgroundId),
        selectedClass: classes.find(c => c.id === character.classId),
        onOpenSelection: (tipo: string, livello?: number, indice?: number) => { aperto = { tipo, livello, indice }; },
        openChoiceModal: () => undefined,
    } as unknown as LevelSectionsContext);
    for (const sezione of righe) {
        if (sezione.level > character.level) continue;
        for (const riga of sezione.choices) {
            const m = /^(ancestry|class|skill|general)Feat$/.exec(riga.type);
            if (!m || riga.featEntryIndex !== -1) continue;
            aperto = null;
            riga.onClick();
            const scelto = aperto as { livello?: number; indice?: number } | null;
            if (scelto) posti.push({ tipo: m[1] as TipoPosto, livello: scelto.livello ?? sezione.level, indice: scelto.indice ?? 0 });
        }
    }
    return { righe, posti };
}

/**
 * L'elenco dei talenti offerti per un posto: copia dei filtri di FeatBrowser (finché L3 non li estrae), poi i prerequisiti di ogni
 * voce al livello del posto. Il posto di classe offre anche i talenti d'archetipo; nei posti di classe e di abilità quelli
 * d'archetipo restano solo se disponibili. La stirpe è scritta fissa (`human`), come il personaggio di `base`.
 */
export function elencoOfferto(character: Character, posto: Posto, nomeClasse: NomeClasse): Array<{ feat: LoadedFeat; ok: boolean }> {
    const tratto = (f: LoadedFeat, t: string) => f.traits.some(x => x.toLowerCase() === t);
    const candidati = getFeats().filter(f => {
        if (getEffectiveFeatLevel(character, f) > posto.livello) return false;
        if (posto.tipo === 'general') return isGeneralSlotFeat(f);
        if (posto.tipo === 'ancestry') return f.category === 'ancestry' && tratto(f, 'human');
        if (f.category !== posto.tipo) return false;
        const archetipo = isArchetypeFeat(f);
        if (posto.tipo === 'class' && !archetipo && !tratto(f, nomeClasse.toLowerCase())) return false;
        if (!archetipo) return true;
        const disponibile = isFeatAvailableForCharacter(character, f, posto.livello);
        return disponibile.available || disponibile.reason === 'taken';
    });
    const alLivello = characterAtLevel(character, posto.livello);
    return candidati.map(feat => ({ feat, ok: checkPrerequisites(feat, alLivello).met }));
}

/** Prima i talenti con una scelta, poi quelli con regole, poi gli altri; a parità per nome. Deterministico. */
const peso = (f: LoadedFeat) => (f.rules?.some(r => r.key === 'ChoiceSet') ? 0 : f.rules?.length ? 1 : 2);

export function scegliTalento(character: Character, offerti: Array<{ feat: LoadedFeat; ok: boolean }>): LoadedFeat | undefined {
    const posseduti = getOwnedFeatIds(character.feats);
    return offerti.filter(o => o.ok && (isRepeatableFeat(o.feat) || (!posseduti.has(o.feat.id) && !posseduti.has(o.feat.rawId ?? o.feat.id))))
        .map(o => o.feat)
        .sort((a, b) => peso(a) - peso(b) || a.name.localeCompare(b.name))[0];
}

// ---------------------------------------------------------------------------------------------
// Azioni
// ---------------------------------------------------------------------------------------------

export type Azione =
    | { a: 'talento'; livello: number; posto: Posto; featId: string }
    | { a: 'scelta'; livello: number; casella: string; valore: string }
    | { a: 'aumento'; livello: 5 | 10 | 15 | 20; caratteristiche: string[] }
    | { a: 'abilita'; livello: number; abilita: string }
    | { a: 'incantesimi'; livello: number; ids: string[] };

export function caselle(character: Character, lingua: Lingua = 'en'): PlanChoice[] {
    return [...getFeaturePlanChoices(character, etichette(lingua)), ...getFeatPlanChoices(character, etichette(lingua))];
}

/**
 * Il nome di una casella che non dipende dall'ordine delle scelte: l'id delle caselle di un talento porta la posizione della voce in
 * `feats` (`feat-6-assurance`), che cambia permutando le azioni. Qui al posto della posizione stanno talento e livello.
 */
export function chiaveCasella(character: Character, casella: PlanChoice): string {
    const m = /^feat-(\d+)-(.*)$/.exec(casella.id);
    const voce = m ? character.feats[Number(m[1])] : undefined;
    return m && voce ? `${voce.featId}@${voce.level}:${m[2]}` : casella.id;
}

/** Le caselle «Scelta N» dell'addestramento iniziale: intercambiabili, e l'app le compatta verso la prima vuota */
export const ADDESTRAMENTO = /^class-training-\d+$/;

/**
 * Applica un'azione come farebbe l'utente. Restituisce `null` se non è (ancora) possibile: il talento o la casella non ci sono, o il
 * posto è già pieno con altro (mai sovrascritto); restituisce lo stesso oggetto se la scelta c'è già. Se la «Scelta N»
 * dell'addestramento è già piena, si sceglie nella prima vuota a schermo. `altrove` riceve il caso in cui il valore scelto in una
 * casella non compare in quella casella (difetto dell'app, non del copione).
 */
export function applica(character: Character, azione: Azione, crono: Cronometro, altrove?: (scelta: string, mostrataIn: string) => void): Character | null {
    switch (azione.a) {
        case 'talento': {
            const feat = getFeats().find(f => f.id === azione.featId);
            if (!feat) return null;
            const occupato = findOpenSlotFeatIndex(character, azione.posto.tipo, azione.posto.livello, azione.posto.indice);
            if (occupato !== undefined) {
                const id = character.feats[occupato].featId;
                return id === feat.id || id === feat.rawId ? character : null;
            }
            const scelto = crono.misura('talento (applyFeatSelection)', () => applyFeatSelection(character,
                { feat, source: azione.posto.tipo, slotType: azione.posto.tipo, level: azione.posto.livello }, azione.posto.indice));
            return scelto ? salva(scelto, crono) : null;
        }
        case 'scelta': {
            const tutte = crono.misura('scelte (caselle del piano)', () => caselle(character));
            let casella = tutte.find(c => chiaveCasella(character, c) === azione.casella);
            if (casella?.value === azione.valore) return character;
            if (casella?.value && ADDESTRAMENTO.test(casella.id)) casella = tutte.find(c => ADDESTRAMENTO.test(c.id) && !c.value);
            if (!casella || casella.value || !casella.options.some(o => o.value === azione.valore)) return null;
            const dopo = salva(casella.select(character, azione.valore), crono);
            if (altrove && ADDESTRAMENTO.test(casella.id)) {
                const mostrate = caselle(dopo);
                if (mostrate.find(c => c.id === casella.id)?.value !== azione.valore) {
                    altrove(casella.id, mostrate.find(c => ADDESTRAMENTO.test(c.id) && c.value === azione.valore)?.id ?? 'nessuna');
                }
            }
            return dopo;
        }
        case 'aumento':
            return salva({
                ...character,
                abilityBoosts: { ...character.abilityBoosts, levelUp: { ...character.abilityBoosts.levelUp, [azione.livello]: azione.caratteristiche } },
            } as Character, crono);
        case 'abilita':
            return salva({ ...character, skillIncreases: { ...character.skillIncreases, [azione.livello]: azione.abilita } }, crono);
        case 'incantesimi': {
            if (!character.spellcasting) return null;
            const known = character.spellcasting.knownSpells ?? [];
            return salva({ ...character, spellcasting: { ...character.spellcasting, knownSpells: [...new Set([...known, ...azione.ids])] } }, crono);
        }
    }
}

// ---------------------------------------------------------------------------------------------
// Rimozione
// ---------------------------------------------------------------------------------------------

/**
 * «Rimuovi» di un talento: copia di `handleRemoveFeat` (CharacterSheetPage) con le stesse funzioni, finché L1 non la estrae.
 * `null` se l'app non lascia rimuovere (solo copie concesse).
 */
export function rimuovi(character: Character, indice: number, crono: Cronometro): Character | null {
    const voce = character.feats[indice];
    const feat = getFeats().find(f => f.id === voce.featId || f.rawId === voce.featId);
    if (!feat || hasOnlyGrantedCopies(character, feat)) return null;
    const scelto = isGrantedFeatEntry(character, voce) ? -1 : indice;
    let senza: Character;
    if (isArchetypeDedication(feat) || isArchetypeEntryFeat(feat)) {
        const singola = removeSingleDedicationEntry(character, feat.id, scelto >= 0 ? scelto : undefined);
        senza = recalculateCharacter(singola ?? removeDedicationAndArchetypeFeats(character, feat.id).character);
    } else {
        const tolto = { ...character, feats: withoutRemovedFeat(character, feat.id, feat, scelto) };
        senza = recalculateCharacter(reconcileDedicationTracking(updateDedicationTrackingOnRemove(tolto, feat.id)));
    }
    return salva(senza, crono);
}

/** Dopo una rimozione, rifà dal copione tutto ciò che risulta di nuovo vuoto (il talento, le sue scelte, i talenti spariti con lui) */
export function rimetti(character: Character, azioni: Azione[], crono: Cronometro): Character {
    let p = character;
    for (let giro = 0; giro < 200; giro++) {
        const vuote = caselle(p).filter(c => !c.value);
        const chiavi = new Set(vuote.map(c => chiaveCasella(p, c)));
        const addestramento = vuote.some(c => ADDESTRAMENTO.test(c.id));
        let avanzato = false;
        for (const azione of azioni) {
            if (azione.a !== 'talento' && azione.a !== 'scelta') continue;
            if (azione.a === 'scelta' && !chiavi.has(azione.casella) && !(addestramento && ADDESTRAMENTO.test(azione.casella))) continue;
            const dopo = applica(p, azione, crono);
            if (dopo && dopo !== p) { p = dopo; avanzato = true; break; }
        }
        if (!avanzato) break;
    }
    return p;
}

// ---------------------------------------------------------------------------------------------
// Costruzione
// ---------------------------------------------------------------------------------------------

/** Il personaggio al 1° livello, prima di talenti e scelte */
export function base(nomeClasse: NomeClasse, crono: Cronometro): Character {
    const human = ancestries.find(a => a.name === 'Human')!;
    const classe = classes.find(c => c.name === nomeClasse)!;
    const background = backgrounds.find(b => b.name === 'Field Medic')!;
    // come nell'app: il personaggio nuovo si salva e la scheda lo apre con `prepareStoredCharacter`
    let c: Character = prepareStoredCharacter(JSON.parse(JSON.stringify({ ...createEmptyCharacter(), id: `misura-${nomeClasse}`, name: `Misura ${nomeClasse}` })));
    c = applyAncestrySelection(c, human.id);
    c = applyBackgroundSelection(c, background.id, undefined, 'medicine') ?? c;
    c = applyClassSelection(c, classe.id);
    const chiave = nomeClasse === 'Rogue' ? 'dex' : 'cha';
    c = {
        ...c,
        abilityBoosts: { ...c.abilityBoosts, ancestry: ['dex', 'con'], background: ['wis', 'int'], class: chiave, free: [chiave, 'con', 'wis', 'int'] },
    } as Character;
    c = salva(c, crono);
    // abilità iniziali: le prime sei non addestrate, come le salva la finestra delle abilità
    const libere = c.skills.filter(s => s.proficiency === 'untrained').slice(0, 6).map(s => s.name);
    return salva({ ...c, skills: c.skills.map(s => (libere.includes(s.name) ? { ...s, proficiency: 'trained' as const } : s)), manualSkillTraining: libere }, crono);
}

/** Valori preferiti per le caselle che decidono la strada: racket e musa */
const PREFERITI = ['eldritch-trickster', 'Eldritch Trickster', 'sorcerer-dedication', 'Sorcerer Dedication', 'maestro', 'Maestro'];

function scegliValore(casella: PlanChoice): string | undefined {
    const preferita = casella.options.find(o => PREFERITI.includes(o.value) || PREFERITI.includes(o.label));
    return (preferita ?? casella.options[0])?.value;
}

export interface Costruito {
    personaggio: Character;
    azioni: Azione[];
    /** Il personaggio com'era appena finito il livello L (scelte del livello fatte) */
    perLivello: Map<number, Character>;
    irrisolte: string[];
}

export function costruisci(nomeClasse: NomeClasse, crono: Cronometro): Costruito {
    let c = base(nomeClasse, crono);
    const azioni: Azione[] = [];
    const perLivello = new Map<number, Character>();
    const irrisolte: string[] = [];
    const fai = (azione: Azione): boolean => {
        const dopo = applica(c, azione, crono);
        if (!dopo) return false;
        c = dopo;
        azioni.push(azione);
        return true;
    };

    for (let livello = 1; livello <= 20; livello++) {
        if (livello > 1) c = salva({ ...c, level: livello }, crono);

        if (livello === 5 || livello === 10 || livello === 15 || livello === 20) {
            fai({ a: 'aumento', livello, caratteristiche: ['dex', 'con', 'wis', nomeClasse === 'Rogue' ? 'int' : 'cha'] });
        }

        // Talenti e scelte del livello: un talento concede caselle, una scelta può concedere talenti e posti
        // `provati` evita di ripetere all'infinito un'azione che non riempie la casella o il posto
        const provati = new Set<string>();
        const falliti = new Set<string>();
        for (let giro = 0; giro < 40; giro++) {
            let fatto = false;
            const casella = crono.misura('scelte (caselle del piano)', () => caselle(c))
                .find(x => x.level <= livello && !x.value && !x.optional && !x.text && x.options.length > 0 && !provati.has(x.id));
            if (casella) {
                const valore = scegliValore(casella)!;
                provati.add(casella.id);
                if (!fai({ a: 'scelta', livello, casella: chiaveCasella(c, casella), valore })) falliti.add(casella.id);
                continue;
            }
            const { posti } = crono.misura('piano (buildLevelSections)', () => piano(c));
            for (const posto of posti) {
                const chiave = `${posto.tipo}-${posto.livello}-${posto.indice}`;
                if (provati.has(chiave)) continue;
                provati.add(chiave);
                const offerti = crono.misura(`elenco offerto (${posto.tipo})`, () => elencoOfferto(c, posto, nomeClasse));
                const feat = scegliTalento(c, offerti);
                if (!feat || !fai({ a: 'talento', livello, posto, featId: feat.id })) { falliti.add(chiave); continue; }
                fatto = true;
                break;
            }
            if (!fatto) break;
        }
        irrisolte.push(...[...falliti].map(f => `${livello}: ${f}`));

        // aumento di abilità del livello (Ladro ogni livello dal 2°, Bardo nei dispari dal 3°)
        if (nomeClasse === 'Rogue' ? livello >= 2 : livello >= 3 && livello % 2 === 1) {
            const tetto = livello >= 15 ? 'legendary' : livello >= 7 ? 'master' : 'expert';
            const gradi = ['untrained', 'trained', 'expert', 'master', 'legendary'];
            const abilita = c.skills.find(s => gradi.indexOf(s.proficiency) < gradi.indexOf(tetto) && gradi.indexOf(s.proficiency) >= 0);
            if (abilita) fai({ a: 'abilita', livello, abilita: abilita.name });
        }

        // repertorio: tre incantesimi occulti per ogni rango nuovo del Bardo
        if (nomeClasse === 'Bard' && livello % 2 === 1 && livello <= 19) {
            const rango = (livello + 1) / 2;
            const ids = crono.misura('elenco offerto (incantesimi)', () => getSpells()
                .filter(s => s.rank === rango && s.traditions.includes('occult') && !s.traits.includes('focus'))
                .sort((a, b) => a.name.localeCompare(b.name)).slice(0, 3).map(s => s.id));
            fai({ a: 'incantesimi', livello, ids });
        }
        perLivello.set(livello, c);
    }
    return { personaggio: c, azioni, perLivello, irrisolte };
}

/** Campi che cambiano a ogni creazione o scrittura: fuori dal confronto */
const VOLATILI = new Set(['createdAt', 'updatedAt']);

/** Confronto di due salvataggi senza i campi volatili */
export function impronta(character: Character): string {
    const ordina = (v: unknown): unknown => Array.isArray(v) ? v.map(ordina) : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([k, x]) => !VOLATILI.has(k) && x !== undefined)
            .sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, ordina(x)]))
        : v;
    return JSON.stringify(ordina(character));
}

/** I campi di primo livello in cui due salvataggi differiscono (voci dei talenti confrontate senza ordine) */
export function differenze(a: Character, b: Character): string[] {
    const perOrdine = (c: Character) => ({ ...c, feats: [...c.feats].sort((x, y) => impronta(x as never).localeCompare(impronta(y as never))) });
    const [x, y] = [perOrdine(a), perOrdine(b)] as unknown as Array<Record<string, unknown>>;
    return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => !VOLATILI.has(k) && impronta({ v: x[k] } as never) !== impronta({ v: y[k] } as never)).sort();
}
