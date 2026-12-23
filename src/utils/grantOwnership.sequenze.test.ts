/**
 * Talenti che ne concedono altri: sequenze casuali di prese, sostituzioni, rimozioni, «Svuota», cambi di livello e riaperture coi
 * comandi veri. L'atteso viene dalla tabella FAMIGLIE, letta dalle descrizioni, e dai posti occupati: mai da grantOwnership.
 *
 * Fuori di proposito, perché già in lista (gruppo 4 di docs/HANDOFF.md):
 * - «concessioni di secondo grado non scritte»: fonti che ne concedono un'altra (Ancestral Paragon e simili);
 * - «voci condizionate valide dal livello effettivo»: se l'addestramento di una fonte condizionata («se sei addestrato…») arriva dopo
 *   la presa, cade o cambia livello, la voce si pretende solo dal livello più alto che ha avuto (`da`), mai se è mancato. Le altre
 *   fonti si controllano sempre.
 * Trovato qui e segnalato (docs/report/fast-check.md): Woodworker, che nei dati non fissa la lavorazione del legno, tiene la risposta
 * della voce che sostituisce o copre. Le risposte delle voci concesse si controllano una per una, tranne la sua.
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
    /** Concesso solo con un grado più alto, che qui non si segue */
    forse?: string;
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
    atletica: { abilita: 'athletics', talenti: { ...estraneo, ...allena('athletics'), 'student-of-water': { concede: ['underwater-marauder'], condizionata: true, forse: 'water-sprint' },
        'undersea-privateer-dedication': { concede: ['underwater-marauder'], addestra: true }, 'marine-marauder-dedication': { concede: ['underwater-marauder'] } } },
    artigianato: { abilita: 'crafting', talenti: { ...estraneo, "stonemason's-eye": { concede: [SPECIALITA], fisse: ['stonemasonry'], condizionata: true, addestra: true },
        'elemental-trade': { concede: [SPECIALITA, SPECIALITA], fisse: ['stonemasonry', 'blacksmithing'], addestra: true },
        'web-weaver': { concede: [SPECIALITA], fisse: ['weaving'] }, woodworker: { concede: [SPECIALITA], addestra: true },
        [SPECIALITA]: { scelte: { specialtyCrafting: 'pottery' } } } },
    // Le prime tre lasciano la materia al giocatore; Dwarven Lore e simili la fissano, e qui non ci sono
    sapienze: { talenti: { ...estraneo, 'wisdom-from-another-life': { concede: [SAPIENZA] }, 'past-life': { concede: [SAPIENZA] }, 'nephilim-lore': { concede: [SAPIENZA] },
        'hellbreaker-dedication': { concede: [SAPIENZA, SAPIENZA], fisse: ['Devil', 'Hellknight'] }, [SAPIENZA]: { scelte: { lore: 'Devil' } } } },
};

const POSTI = [['ancestry', 1], ['ancestry', 5], ['ancestry', 9], ['class', 2], ['class', 6], ['class', 10], ['skill', 3], ['skill', 12]] as const;
type Posto = typeof POSTI[number];
type Gesto = { fai: 'prendi'; talento: string; posto: Posto } | { fai: 'togli'; quale: number; riga: boolean } | { fai: 'svuota'; tipo: Posto[0] }
    | { fai: 'livello'; a: number } | { fai: 'riapri' } | { fai: 'rispondi'; quale: number; con: string };
interface Caso { famiglia: string; aumento: boolean; gesti: Gesto[] }
/** Un talento scelto dal giocatore. `da`: il livello da cui concede; Infinity se non aveva l'addestramento alla presa o lo ha perso */
interface Presa { talento: string; livello: number; tipo: Posto[0]; da: number; risposta?: string }

const AUMENTO = 7;
const testo = (x: unknown) => JSON.stringify(x);
const slug = (id = '') => getFeatById(id)?.id ?? id;
const dello = (p: Presa) => (f: CharacterFeat) => slug(f.featId) === p.talento && !f.grantedBy && f.level === p.livello && f.slotType === p.tipo;
const risposteDi = (f: CharacterFeat) => (f.choices ?? []).filter(Boolean);
const concesse = (c: Character, p: Presa) => c.feats.filter(f => !!f.grantedBy && slug(f.grantedBy) === p.talento)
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
    /** Quali talenti valgono, e da che livello: una copia in più di un'altra fonte non conta. La riga di una fonte condizionata porta il
     *  livello della fonte, non quello del requisito (in lista, gruppo 4): qui vale il secondo */
    const daLivello = (x: Character) => {
        const livelli = x.feats.map(f => ({ id: slug(f.featId), da: Math.max(f.level, ...prese.filter(p => f.grantedBy && p.talento === slug(f.grantedBy)).map(effettivo)) }));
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
            if (requisito(nuova) > c.level) nuova.da = Infinity;
            // Passando dal posto vuoto una fonte condizionata può perdere per un momento l'addestramento (competenza che cade e risale)
            const cadute = prese.filter(p => requisito(p, nuova) === Infinity);
            if (talenti[g.talento].scelte) for (const p of cadute) p.da = Infinity;
            if (vecchia) {
                const passaggio = togli(prima, vecchia, true), svuotata = prendi(passaggio, g.talento, g.posto);
                // Mentre il posto è vuoto un talento può passare a una fonte rimasta, e la voce già presa resta a lei: chi lo concede e con
                // quale risposta non si confronta. Non si confronta affatto se lo dava una fonte caduta o se passa a una condizionata,
                // che lo copre dal livello della riga e non da quello del requisito (in lista, gruppo 4)
                const passate = passaggio.feats.filter(f => f.grantedBy && !prima.feats.some(x => voce(x) === voce(f)));
                const passati = passate.map(f => slug(f.featId));
                const persi = [...cadute.flatMap(p => talenti[p.talento].concede ?? []),
                    ...passate.filter(f => talenti[slug(f.grantedBy)].condizionata).map(f => slug(f.featId))];
                const senza = (x: Character, via: readonly string[]) => ({ ...x, feats: x.feats.filter(f => !f.grantedBy || !via.includes(slug(f.featId)))
                    .map(f => f.grantedBy && slug(f.grantedBy) === 'woodworker' ? { ...f, choices: [] } : f) });
                for (const [vista, via] of [[daLivello, persi], [voci, [...persi, ...passati]]] as const) {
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
        // Un addestramento che cade o arriva più tardi sposta `da` in avanti; se poi arriva prima, la voce già data resta dov'è
        for (const p of prese) p.da = Math.max(p.da, effettivo(p));

        // Le scelte del giocatore: tutte e sole, a qualunque livello. Ogni voce concessa ha una fonte
        const righe = prese.map(p => ({ p, sue: concesse(c, p), gia: presePrima.includes(p) ? concesse(prima, p) : [] }));
        deve(c.feats.filter(f => !f.grantedBy).length === prese.length && prese.every(p => c.feats.some(dello(p))), `presi: ${prese.map(p => p.talento)}`);
        for (const p of prese) {
            const date = risposteDi(c.feats.find(dello(p))!), attese = Object.values(talenti[p.talento].scelte ?? {});
            deve(testo(date) === testo(attese), `la risposta a ${p.talento} è ${attese.join() || 'nessuna'}, non ${date.join() || 'vuota'}`);
        }
        deve(righe.reduce((n, r) => n + r.sue.length, prese.length) === c.feats.length, 'una voce concessa è senza la sua fonte');
        for (const { p, sue, gia } of righe) {
            const { concede = [], fisse, forse } = talenti[p.talento];
            deve(sue.every(s => s.livello === p.livello && s.tipo === p.tipo && (s.talento === forse || concede.includes(s.talento))),`${p.talento} concede solo ${concede} al suo posto`);
            for (const figlio of new Set(concede)) {
                const attese = concede.filter(x => x === figlio).length;
                const copie = sue.filter(s => s.talento === figlio), giaCopie = gia.filter(s => s.talento === figlio);
                const risposte = copie.flatMap(s => s.risposte);
                if (giaCopie.length && !(g.fai === 'rispondi' && p === scelta)) {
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
                // Copia nuova: solo a chi ha il requisito (una fonte appena presa lo legge sulla scheda di adesso)…
                deve(requisito(p) < Infinity && (p !== nuova || p.da < Infinity),`${p.talento} non ha il requisito per ${figlio}`);
                // …e solo alla fonte che la dà prima, a parità a quella più in alto
                const migliore = righe.find(({ p: q, sue: altre }) => q !== p && q.da < Infinity && (q.talento === figlio || talenti[q.talento].concede?.includes(figlio))
                    && (effettivo(q) < effettivo(p) || effettivo(q) === effettivo(p) && (q.livello > p.livello || q.talento === figlio || altre.some(s => s.talento === figlio))));
                deve(!migliore, `${figlio} spettava a ${migliore?.p.talento}, non a ${p.talento}`);
            }
        }
        // Il talento concesso vale dal livello della prima fonte in poi
        for (const figlio of new Set(prese.flatMap(p => talenti[p.talento].concede ?? []))) {
            const da = Math.min(...prese.filter(p => p.talento === figlio || talenti[p.talento].concede?.includes(figlio)).map(p => p.da));
            if (da <= 20) deve(getEffectiveFeats({ ...c, level: da }).some(f => slug(f.featId) === figlio), `al ${da}° doveva esserci ${figlio}`);
        }
        // Le Sapienze fissate ci sono tutte, anche se una la copre la copia presa a mano
        const sapienze = c.feats.filter(f => slug(f.featId) === SAPIENZA).flatMap(risposteDi);
        if (famiglia === 'sapienze') deve(prese.every(p => (talenti[p.talento].fisse ?? []).every(s => sapienze.includes(s))), 'manca una Sapienza fissata');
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

    it.each(Object.keys(FAMIGLIE))('%s: ogni voce segue le sue fonti', async famiglia => {
        await provaSequenze(fc.record({
            famiglia: fc.constant(famiglia), aumento: FAMIGLIE[famiglia].abilita ? fc.boolean() : fc.constant(false),
            gesti: fc.array(gesto(famiglia), { minLength: 1, maxLength: 10, size: 'max' }),
        }), { casi: 50, seme: 1 }, esegui);
    }, 600_000);
});
