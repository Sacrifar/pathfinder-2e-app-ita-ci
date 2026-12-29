/**
 * Talenti che ne concedono altri: sequenze casuali di prese, sostituzioni, rimozioni, «Svuota», cambi di livello e riaperture coi
 * comandi veri. L'atteso viene dalla tabella FAMIGLIE, letta dalle descrizioni, e dai posti occupati: mai da grantOwnership.
 */
import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { provaSequenze } from './__fixtures__/sequenzeCasuali';
import { recalculateCharacter } from './characterRecalculator';
import { removeFeat } from './featActions';
import { parseGrantedItems } from './featChoiceParsing';
import { setFeatPlanChoice } from './featPlanChoices';
import { applyFeatSelection, clearFeatSlotType, openedFeatTarget } from './featSelection';
import { getEffectiveFeats } from './featSlotUsage';
import { prepareStoredCharacter } from './prepareStoredCharacter';

interface Talento {
    /** Talenti concessi, uno per copia */
    concede?: string[];
    /** Le risposte che la descrizione fissa, una per copia */
    fisse?: string[];
    /** Dà il grado di addestrato nell'abilità della famiglia */
    addestra?: boolean;
    /** Concede solo a chi è addestrato, senza contare l'addestramento che dà lui stesso */
    condizionata?: boolean;
    scelte?: Record<string, string>;
    /** Un discendente della voce concessa. */
    figlia?: string;
}
interface Famiglia { abilita?: string; talenti: Record<string, Talento> }

const SAPIENZA = 'additional-lore', SPECIALITA = 'specialty-crafting';
const estraneo = { fleet: {} };
const allena = (skill: string) => ({ 'skill-training': { addestra: true, scelte: { skill } } });
const FAMIGLIE: Record<string, Famiglia> = {
    scudo: { talenti: { ...estraneo, 'viking-shieldbearer': { concede: ['shield-block'] }, 'viking-weapon-familiarity': { concede: ['shield-block'] }, 'shield-block': {} } },
    respiro: { talenti: { ...estraneo, 'water-nagaji': { concede: ['breath-control'] }, grimspawn: { concede: ['diehard'] },
        'three-clear-breaths': { concede: ['breath-control', 'diehard', 'fast-recovery'] }, diehard: {} } },
    societa: { abilita: 'society', talenti: { ...estraneo, ...allena('society'), gildedsoul: { concede: ['courtly-graces'], condizionata: true },
        beastbrood: { concede: ['courtly-graces'], addestra: true }, 'shieldmarshal-dedication': { concede: ['courtly-graces', 'streetwise'], addestra: true } } },
    intimidire: { abilita: 'intimidation', talenti: { ...estraneo, ...allena('intimidation'), 'raging-intimidation': { concede: ['intimidating-glare'], condizionata: true },
        'sinister-appearance': { concede: ['intimidating-glare'], addestra: true }, battleblooded: { concede: ['intimidating-glare'], addestra: true } } },
    atletica: { abilita: 'athletics', talenti: { ...estraneo, ...allena('athletics'), 'student-of-water': { concede: ['underwater-marauder'], condizionata: true },
        'undersea-privateer-dedication': { concede: ['underwater-marauder'], addestra: true }, 'marine-marauder-dedication': { concede: ['underwater-marauder'] } } },
    artigianato: { abilita: 'crafting', talenti: { ...estraneo, "stonemason's-eye": { concede: [SPECIALITA], fisse: ['stonemasonry'], condizionata: true, addestra: true },
        'elemental-trade': { concede: [SPECIALITA, SPECIALITA], fisse: ['stonemasonry', 'blacksmithing'], addestra: true },
        'web-weaver': { concede: [SPECIALITA], fisse: ['weaving'] }, woodworker: { concede: [SPECIALITA], fisse: ['woodworking'], addestra: true },
        [SPECIALITA]: { scelte: { specialtyCrafting: 'pottery' } } } },
    catena: { talenti: { ...estraneo, 'ancestral-paragon': { concede: ['dwarven-lore'], scelte: { ancestralParagon: 'dwarven-lore' }, figlia: 'dwarven-lore' },
        'dwarven-lore': { concede: [SAPIENZA], fisse: ['Dwarf'] }, 'elven-lore': { concede: [SAPIENZA], fisse: ['Elf'] } } },
    sapienze: { talenti: { ...estraneo, 'wisdom-from-another-life': { concede: [SAPIENZA] }, 'past-life': { concede: [SAPIENZA] }, 'nephilim-lore': { concede: [SAPIENZA] },
        'hellbreaker-dedication': { concede: [SAPIENZA, SAPIENZA], fisse: ['Devil', 'Hellknight'] }, [SAPIENZA]: { scelte: { lore: 'Devil' } } } },
};

const POSTI = [['ancestry', 1], ['ancestry', 5], ['ancestry', 9], ['class', 2], ['class', 6], ['class', 10], ['skill', 3], ['skill', 12]] as const;
type Posto = typeof POSTI[number];
type Gesto = { fai: 'prendi'; talento: string; posto: Posto } | { fai: 'togli'; quale: number; riga: boolean } | { fai: 'svuota'; tipo: Posto[0] }
    | { fai: 'livello'; a: number } | { fai: 'riapri' } | { fai: 'rispondi'; quale: number; con: string };
interface Caso { famiglia: string; aumento: boolean; gesti: Gesto[] }
/** Un talento scelto dal giocatore. `da`: il livello da cui concede; Infinity quando manca la competenza */
interface Presa { talento: string; livello: number; tipo: Posto[0]; da: number; risposta?: string }

const AUMENTO = 7;
const testo = (x: unknown) => JSON.stringify(x);
const slug = (id = '') => getFeatById(id)?.id ?? id;
const dello = (p: Presa) => (f: CharacterFeat) => slug(f.featId) === p.talento && !f.grantedBy && f.level === p.livello && f.slotType === p.tipo;
const risposteDi = (f: CharacterFeat) => (f.choices ?? []).filter(Boolean);
const concesse = (c: Character, p: Presa) => c.feats.filter(f => !!f.grantedBy && slug(f.grantedBy) === p.talento
    && (p.talento !== 'dwarven-lore' || f.level === p.livello && f.slotType === p.tipo))
    .map(f => ({ talento: slug(f.featId), livello: f.level, tipo: f.slotType, risposte: risposteDi(f) }));
/** Ogni voce della scheda in breve: «courtly-graces 9 ancestry da beastbrood» */
const voce = (f: CharacterFeat) => [slug(f.featId), ...risposteDi(f), f.level, f.slotType, ...(f.grantedBy ? ['da', slug(f.grantedBy)] : [])].join(' ');
const voci = (c: Character) => c.feats.map(voce).sort().join(', ');
const riaperta = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

function togli(c: Character, p: Presa, riga: boolean) {
    const entryIndex = c.feats.findIndex(dello(p));
    const posto = openedFeatTarget(c, entryIndex)!;
    return removeFeat(c, { entryIndex: riga ? entryIndex : null, selectionType: posto.pickerType ?? null, selectionLevel: p.livello, selectionSlotIndex: posto.slotIndex }, p.talento)!;
}

function esegui({ famiglia, aumento, gesti }: Caso, diario: string[]) {
    const { abilita, talenti } = FAMIGLIE[famiglia];
    let prese: Presa[] = [];
    const vuota = createEmptyCharacter();
    let c = recalculateCharacter({ ...vuota, classId: getClassIdByName('Rogue')!, level: 20, variantRules: { ...vuota.variantRules, freeArchetype: true },
        ...(aumento ? { skillIncreases: { [AUMENTO]: abilita } } : {}) } as Character);
    if (aumento) diario.push(`aumento in ${abilita} al ${AUMENTO}°`);

    /** Dal modello: il livello da cui c'è il requisito della fonte. L'addestramento che dà lei stessa non conta */
    const requisito = (p: Presa, senza?: Presa) => !talenti[p.talento].condizionata ? 0
        : Math.min(aumento ? AUMENTO : Infinity, ...prese.filter(x => x !== p && x !== senza && talenti[x.talento].addestra).map(x => x.livello));
    const effettivo = (p: Presa) => Math.max(p.livello, requisito(p));
    // Neither family buys the Dedication. Only real archetype picks in class/skill slots depend on it.
    const sospesa = (p: Presa) => p.tipo !== 'ancestry'
        && (p.talento === 'viking-weapon-familiarity' || p.talento === 'three-clear-breaths');
    const daLivello = (x: Character) => {
        const livelli = x.feats.map(f => ({ id: slug(f.featId), da: f.level }));
        return livelli.map(({ id }) => `${id} dal ${Math.min(...livelli.filter(y => y.id === id).map(y => y.da))}°`)
            .filter((y, i, tutti) => y.startsWith(SAPIENZA) || tutti.indexOf(y) === i).sort().join(', ');
    };
    const prendi = (x: Character, talento: string, [tipo, level]: Posto) => {
        const feat = getFeatById(talento)!;
        const preso = applyFeatSelection(x, { feat, source: tipo, slotType: tipo, level, grantedItems: parseGrantedItems(feat) }, 0)!;
        // Le risposte si danno dopo, dalle caselle del piano
        return Object.entries(talenti[talento].scelte ?? {}).reduce((y, [casella, valore]) =>
            setFeatPlanChoice(y, y.feats.findIndex(f => slug(f.featId) === talento && !f.grantedBy), casella, valore), preso);
    };

    for (const g of gesti) {
        const prima = c, presePrima = prese;
        const scelta = 'quale' in g ? prese[g.quale % prese.length] : undefined;
        let nuova: Presa | undefined;
        const deve = (giusto: boolean, che: string) => { if (!giusto) throw new Error(`${che}. Sulla scheda: ${voci(c)}`); };
        if (g.fai === 'prendi') {
            // «Seleziona» è spento per un talento già sulla scheda, anche concesso, se non si può prendere più volte
            if (prese.some(p => p.talento === g.talento) || g.talento !== SAPIENZA && c.feats.some(f => slug(f.featId) === g.talento)) continue;
            const [tipo, livello] = g.posto;
            const vecchia = prese.find(p => p.tipo === tipo && p.livello === livello);
            diario.push(`prendi ${g.talento} (${tipo} ${livello}${vecchia ? `, al posto di ${vecchia.talento}` : ''})`);
            c = prendi(c, g.talento, g.posto);
            nuova = { talento: g.talento, tipo, livello, da: 0 };
            prese = [...prese.filter(p => p !== vecchia), nuova];
            if (vecchia) {
                const passaggio = togli(prima, vecchia, true), svuotata = prendi(passaggio, g.talento, g.posto);
                // Il trasferimento intermedio può cambiare il titolare, mai il livello effettivo.
                const passati = passaggio.feats.filter(f => f.grantedBy && !prima.feats.some(x => voce(x) === voce(f))).map(f => slug(f.featId));
                const senza = (x: Character, via: readonly string[]) => ({ ...x, feats: x.feats.filter(f => !f.grantedBy || !via.includes(slug(f.featId))) });
                for (const [vista, via] of [[daLivello, []], [voci, passati]] as const) {
                    const [una, due] = [svuotata, c].map(x => vista(senza(x, via)));
                    deve(una === due, `togliere e poi prendere darebbe ${una}`);
                }
            }
        } else if (g.fai === 'togli') {
            if (!scelta) continue;
            diario.push(`togli ${scelta.talento} dalla ${g.riga ? 'riga' : 'casella'}`);
            c = togli(c, scelta, g.riga);
            prese = prese.filter(p => p !== scelta);
        } else if (g.fai === 'svuota') {
            diario.push(`svuota ${g.tipo}`);
            c = clearFeatSlotType(c, g.tipo) ?? c;
            prese = prese.filter(p => p.tipo !== g.tipo);
        } else if (g.fai === 'rispondi') {
            const riga = scelta && !talenti[scelta.talento].fisse ? c.feats.findIndex(f => slug(f.featId) === SAPIENZA && slug(f.grantedBy) === scelta.talento) : -1;
            if (riga < 0) continue;
            diario.push(`rispondi ${g.con} per ${scelta!.talento}`);
            c = setFeatPlanChoice(c, riga, 'lore', g.con);
            scelta!.risposta = g.con;
        } else {
            diario.push(g.fai === 'livello' ? `livello ${g.a}` : g.fai);
            c = g.fai === 'livello' ? recalculateCharacter({ ...c, level: g.a }) : riaperta(c);
            deve(voci(prima) === voci(c), `le voci non cambiano da sole: erano ${voci(prima)}`);
        }
        for (const p of prese) p.da = effettivo(p);
        const fonti = [...prese];
        for (const p of prese) {
            const figlia = talenti[p.talento].figlia;
            if (figlia) fonti.push({ ...p, talento: figlia });
        }

        // Le scelte del giocatore: tutte e sole, a qualunque livello. Ogni voce concessa ha una fonte
        const righe = fonti.map(p => ({ p, sue: concesse(c, p), gia: presePrima.includes(p) ? concesse(prima, p) : [] }));
        deve(c.feats.filter(f => !f.grantedBy).length === prese.length && prese.every(p => c.feats.some(dello(p))), `presi: ${prese.map(p => p.talento)}`);
        for (const p of prese) {
            const date = risposteDi(c.feats.find(dello(p))!), attese = Object.values(talenti[p.talento].scelte ?? {});
            deve(testo(date) === testo(attese), `la risposta a ${p.talento} è ${attese.join() || 'nessuna'}, non ${date.join() || 'vuota'}`);
        }
        deve(righe.reduce((n, r) => n + r.sue.length, prese.length) === c.feats.length, 'una voce concessa è senza la sua fonte');
        for (const { p, sue, gia } of righe) {
            const { concede = [], fisse, condizionata } = talenti[p.talento];
            const sprint = p.talento === 'student-of-water' && aumento && prese.some(x => x.talento === 'undersea-privateer-dedication' && x.livello <= AUMENTO);
            if (p.talento === 'student-of-water') deve(sue.filter(s => s.talento === 'water-sprint').length === Number(sprint), 'Water Sprint richiede Atletica maestro');
            deve(sue.every(s => s.tipo === p.tipo && (sprint && s.talento === 'water-sprint'
                ? s.livello === Math.max(AUMENTO, p.livello) : s.livello === p.da && concede.includes(s.talento))),`${p.talento} concede solo ${concede} al suo posto`);
            for (const figlio of new Set(concede)) {
                const attese = concede.filter(x => x === figlio).length;
                const copie = sue.filter(s => s.talento === figlio), giaCopie = gia.filter(s => s.talento === figlio);
                const risposte = copie.flatMap(s => s.risposte);
                if (p.talento === 'dwarven-lore') {
                    deve(copie.length === 1, 'ogni copia deve avere la sua Sapienza del Nano');
                    const da = Math.min(...fonti.filter(q => q.talento === p.talento).map(q => q.da));
                    const attive = getEffectiveFeats({ ...c, level: 20 }).filter(f => slug(f.grantedBy) === p.talento);
                    deve(attive.length === 1 && attive[0].level === da, 'una sola Sapienza del Nano efficace dalla prima fonte');
                }
                if (!condizionata && giaCopie.length && !(g.fai === 'rispondi' && p === scelta)) {
                    deve(testo(giaCopie.map(testo).sort()) === testo(copie.slice(0, giaCopie.length).map(testo).sort()) || figlio === SAPIENZA && giaCopie.every(x => copie.some(y => testo(x) === testo(y))),
                        `la voce ${figlio} di ${p.talento} non si doveva toccare: era ${testo(giaCopie)}`);
                }
                if (fisse) deve(new Set(risposte).size === copie.length && risposte.every(r => fisse.includes(r)), `${p.talento} fissa ${fisse}`);
                if (figlio === SAPIENZA) {
                    if (!fisse) deve(copie.length === 1 && testo(risposte) === testo(p.risposta ? [p.risposta] : []), `la Sapienza di ${p.talento} è una: ${p.risposta ?? 'da scegliere'}`);
                    continue;
                }
                deve(!copie.length || copie.length === attese, `${p.talento} concede ${attese} ${figlio}`);
                if (!copie.length || giaCopie.length) continue;
                // Una copia nuova deve avere il requisito nel piano.
                deve(requisito(p) < Infinity && (p !== nuova || p.da < Infinity),`${p.talento} non ha il requisito per ${figlio}`);
                // …e solo alla fonte che la dà prima, a parità a quella più in alto
                const migliore = righe.find(({ p: q, sue: altre }) => q !== p && !sospesa(q) && prese.includes(q) && q.da < Infinity && (q.talento === figlio || talenti[q.talento].concede?.includes(figlio))
                    && (effettivo(q) < effettivo(p) || effettivo(q) === effettivo(p) && (q.livello > p.livello || q.talento === figlio || altre.some(s => s.talento === figlio))));
                if (figlio === 'dwarven-lore') deve(copie.length === 1, 'Paragon conserva Dwarven Lore anche con la presa manuale');
                else deve(!migliore, `${figlio} spettava a ${migliore?.p.talento}, non a ${p.talento}`);
            }
        }
        // Il talento concesso vale dal livello della prima fonte in poi
        for (const figlio of new Set(fonti.flatMap(p => talenti[p.talento].concede ?? []))) {
            const da = Math.min(...fonti.filter(p => !sospesa(p) && (p.talento === figlio || talenti[p.talento].concede?.includes(figlio))).map(p => p.da));
            const prima = Math.min(20, da - 1);
            if (prima > 0) deve(!getEffectiveFeats({ ...c, level: prima }).some(f => slug(f.featId) === figlio), `al ${prima}° era presto per ${figlio}`);
            if (da <= 20) deve(getEffectiveFeats({ ...c, level: da }).some(f => slug(f.featId) === figlio), `al ${da}° doveva esserci ${figlio}`);
        }
        // Le Sapienze fissate ci sono tutte, anche se una la copre la copia presa a mano
        const sapienze = c.feats.filter(f => slug(f.featId) === SAPIENZA).flatMap(risposteDi);
        if (famiglia === 'sapienze' || famiglia === 'catena') deve(fonti.every(p => (talenti[p.talento].fisse ?? []).every(s => sapienze.includes(s))), 'manca una Sapienza fissata');
    }
}

const gesto = (famiglia: string): fc.Arbitrary<Gesto> => {
    const quale = fc.nat({ max: 11 });
    return fc.oneof(
        { weight: 6, arbitrary: fc.record({ fai: fc.constant('prendi' as const), talento: fc.constantFrom(...Object.keys(FAMIGLIE[famiglia].talenti)), posto: fc.constantFrom(...POSTI) }) },
        { weight: 3, arbitrary: fc.record({ fai: fc.constant('togli' as const), quale, riga: fc.boolean() }) },
        { weight: 1, arbitrary: fc.record({ fai: fc.constant('svuota' as const), tipo: fc.constantFrom('ancestry' as const, 'class' as const, 'skill' as const) }) },
        { weight: 1, arbitrary: fc.record({ fai: fc.constant('livello' as const), a: fc.constantFrom(1, 5, 8, 20) }) },
        { weight: 1, arbitrary: fc.constant({ fai: 'riapri' as const }) },
        ...(famiglia === 'sapienze' ? [{ weight: 2, arbitrary: fc.record({ fai: fc.constant('rispondi' as const), quale, con: fc.constantFrom('Mining', 'Sailing') }) }] : []),
    );
};

describe('concessioni dei talenti in sequenze casuali', () => {
    // Il registro delle scelte scrive a ogni presa
    beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); });
    afterEach(() => { vi.restoreAllMocks(); });

    it('Dedizione comprata, sostituita o rimossa e ripresa con i talenti che concedono altre voci', async () => {
        await provaSequenze(fc.record({
            famiglia: fc.constantFrom('scudo', 'respiro'), rimuovi: fc.boolean(), riga: fc.boolean(),
            altraFonte: fc.boolean(), prima: fc.boolean(), basso: fc.constantFrom(1, 2, 5), riapri: fc.boolean(),
        }), { casi: 50, seme: 1 }, ({ famiglia, rimuovi, riga, altraFonte, prima, basso, riapri }, diario) => {
            const scudo = famiglia === 'scudo';
            const ded = scudo ? 'viking-dedication' : 'cultivator-dedication';
            const fonte = scudo ? 'viking-weapon-familiarity' : 'three-clear-breaths';
            const altra = scudo ? 'viking-shieldbearer' : 'water-nagaji';
            const figli = FAMIGLIE[famiglia].talenti[fonte].concede!;
            let c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 20 });
            const compra = (id: string, level: number, tipo: 'class' | 'ancestry' = 'class') => {
                diario.push(`${id} al ${level}`);
                const feat = getFeatById(id)!;
                c = applyFeatSelection(c, { feat, source: tipo, slotType: tipo, level, grantedItems: parseGrantedItems(feat) }, 0)!;
            };
            const verifica = (dedicazione: boolean, presa: boolean) => {
                const attive = getEffectiveFeats(c).map(f => slug(f.featId));
                const verificaVoce = (id: string, attesa: boolean) => {
                    if (attive.filter(x => x === id).length !== Number(attesa)) {
                        throw new Error(`${id} al ${c.level}°, attese ${Number(attesa)} copie attive. ${voci(c)}`);
                    }
                };
                verificaVoce(ded, dedicazione && c.level >= 2);
                verificaVoce(fonte, dedicazione && presa && c.level >= 6);
                for (const id of figli) verificaVoce(id, (altraFonte && id === figli[0]) || (dedicazione && presa && c.level >= 6));
                if (c.feats.some(f => slug(f.featId) === fonte) !== presa || c.feats.some(f => f.grantedBy && !c.feats.some(p => slug(p.featId) === slug(f.grantedBy)))) {
                    throw new Error(`presa persa o figlia orfana: ${voci(c)}`);
                }
            };
            if (altraFonte && prima) compra(altra, 1, 'ancestry');
            compra(ded, 2);
            compra(fonte, 6);
            if (altraFonte && !prima) compra(altra, 1, 'ancestry');
            verifica(true, true);
            if (riapri) c = riaperta(c);
            if (rimuovi) {
                diario.push(`togli ${ded} dalla ${riga ? 'riga' : 'casella'}`);
                c = togli(c, { talento: ded, tipo: 'class', livello: 2, da: 2 }, riga);
            } else compra('wizard-dedication', 2);
            verifica(false, !rimuovi);
            c = riaperta(recalculateCharacter({ ...c, level: basso }));
            verifica(false, !rimuovi);
            compra(ded, 2);
            verifica(true, !rimuovi);
            c = recalculateCharacter({ ...c, level: 20 });
            if (rimuovi) compra(fonte, 6);
            verifica(true, true);
            c = riaperta(c);
            verifica(true, true);
        });
    }, 600_000);

    it.each(Object.keys(FAMIGLIE))('%s: ogni voce segue le sue fonti', async famiglia => {
        await provaSequenze(fc.record({
            famiglia: fc.constant(famiglia), aumento: FAMIGLIE[famiglia].abilita ? fc.boolean() : fc.constant(false),
            gesti: fc.array(gesto(famiglia), { minLength: 1, maxLength: 10, size: 'max' }),
        }), { casi: 50, seme: 1 }, esegui);
    }, 600_000);
});
