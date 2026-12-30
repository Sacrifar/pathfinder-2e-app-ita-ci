/**
 * Le scelte di tutti i talenti dei dati, non solo di quelli dei copioni: ogni opzione ha un nome suo e una descrizione sua, in italiano e
 * in inglese, e nessun doppione. Lo strato `comandi` guarda le stesse cose nella finestra vera, ma solo per i talenti che i 57 PG prendono.
 *
 * Le caselle si leggono dal piano, come le legge la finestra. La descrizione attesa viene dalla voce dei dati a cui l'opzione rimanda.
 * Un'opzione che non è una voce dei dati (un'abilità, un tipo di danno, un terreno) non ha un testo proprio: la finestra mostra quello
 * del talento, che deve esserci nelle due lingue. Queste si contano, casella per casella.
 */
import { ancestries, classes, getFeatById, getFeats, getWeapons } from '../../data';
import { getDeities } from '../../data/deities';
import type { LoadedFeat } from '../../data/pf2e-loader';
import { en } from '../../i18n/en';
import { it } from '../../i18n/it';
import type { Character } from '../../types';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { isCustomId } from '../../utils/customPack';
import { parseFeatChoices } from '../../utils/featChoiceParsing';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { foundrySlug } from '../../utils/foundrySlug';
import type { PlanChoice, PlanChoiceLabels } from '../../utils/planChoiceTypes';
import { verificaOpzioni, vociDelleOpzioni } from '../strati/mostrato';
import { conTalento, pgPer, trova } from './offerta';

const LINGUE = ['en', 'it'] as const;
type Lingua = (typeof LINGUE)[number];
const parole: Record<Lingua, Record<string, string>> = { en, it };
export const etichette = (language: Lingua): PlanChoiceLabels => ({
    language, t: k => parole[language][k] || k, getName: e => language === 'it' ? e.nameIt || e.name : e.name,
});

/** Il valore dei dati al posto di un nome: chiave di Foundry o del dizionario, uuid, `_id`, slug con i trattini. */
export const grezzo = (testo: string) => /^(?:PF2E\.|Compendium\.|@UUID)/.test(testo) || /^[a-z][a-zA-Z]*(?:\.[\w-]+)+$/.test(testo)
    || /^(?=.*\d)(?=.*[A-Z])[A-Za-z0-9]{16}$/.test(testo) || /^[a-z0-9]+(?:[-_][a-z0-9]+)+$/.test(testo);

const normale = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
export interface Provati { talenti: number; caselle: number; opzioni: number; conVoce: number }

const lettere = (s?: string) => (s ?? '').normalize('NFC').toLowerCase().replace(/<[^>]*>/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '');
/**
 * Con l'interfaccia italiana il testo è, per intero, quello italiano del catalogo: uno presente ma inglese non basta. Una voce che il
 * catalogo non traduce non si può giudicare: finisce in `senzaItaliano`, che la prova conta e confronta con l'elenco dichiarato.
 */
function giudicaItaliano(casella: PlanChoice, dove: string, senzaItaliano?: Set<string>): string[] {
    const errori: string[] = [];
    for (const [i, voce] of vociDelleOpzioni(casella, 'it').entries()) {
        const o = casella.options[i];
        if (!voce || !o.description?.trim()) continue;
        const inglesi = [voce.rawDescription, voce.description].map(lettere).filter(Boolean);
        const italiani = [voce.rawDescriptionIt, voce.descriptionIt].map(lettere).filter(x => x && !inglesi.includes(x));
        const mostrato = lettere(o.description);
        if (!italiani.length) senzaItaliano?.add(voce.name);
        else if (inglesi.includes(mostrato)) errori.push(dove + ' testo inglese per ' + o.label);
        else if (!italiani.includes(mostrato)) errori.push(dove + ' testo diverso dal catalogo italiano per ' + o.label);
    }
    return errori;
}

/** I rilievi di una casella in una lingua. `dove` porta talento e domanda. */
export function giudicaCasella(casella: PlanChoice, lingua: Lingua, dove: string, provati?: Provati, senzaItaliano?: Set<string>): string[] {
    const errori = new Set<string>();
    if (casella.text) return [];
    const viste = new Map<string, string>(), valori = new Set<string>();
    for (const o of casella.options) {
        const nome = normale(o.label ?? '');
        if (!nome) errori.add(dove + ' opzione senza nome ' + o.value);
        else if (grezzo(o.label.trim())) errori.add(dove + ' nome grezzo ' + o.label);
        if (nome && viste.has(nome)) errori.add(dove + ' doppione ' + o.label);
        if (valori.has(o.value)) errori.add(dove + ' valore ripetuto ' + o.value);
        viste.set(nome, o.value);
        valori.add(o.value);
    }
    verificaOpzioni({ lingua, errori } as Parameters<typeof verificaOpzioni>[0], dove, casella);
    if (lingua === 'it') for (const e of giudicaItaliano(casella, dove, senzaItaliano)) {
        // Un testo inglese non è quello di un'altra voce: un rilievo solo per opzione
        if (e.includes(' testo inglese per ')) errori.delete(e.replace(' testo inglese per ', ' descrizione di un’altra voce '));
        errori.add(e);
    }
    const conVoce = vociDelleOpzioni(casella, lingua).filter(Boolean).length;
    // Senza una voce propria l'opzione mostra il testo del talento: se manca anche quello non c'è niente da leggere
    if (conVoce < casella.options.length && !casella.description?.trim() && casella.options.some(o => !o.description?.trim())) errori.add(dove + ' né opzioni né talento hanno un testo');
    if (provati && lingua === 'en') {
        provati.caselle++;
        provati.opzioni += casella.options.length;
        provati.conVoce += conVoce;
    }
    return [...errori];
}

const flag = (b: PlanChoice) => b.id.replace(/^feat-\d+-/, '');
export type Lettore = typeof getFeatPlanChoices;

/**
 * Le caselle di `f`, in ogni stato che una risposta data a una vicina può aprire: la stirpe fa comparire i trucchetti, la mente cosciente i
 * trucchetti psi. Si prova ogni opzione delle caselle che hanno vicine. `vedi` riceve la scheda e le caselle nelle due lingue.
 */
function statiDi(c: Character, i: number, leggi: Lettore, vedi: (x: Record<Lingua, PlanChoice[]>) => void) {
    const guarda = (pg: Character) => {
        const x = { en: leggi(pg, etichette('en'), i), it: leggi(pg, etichette('it'), i) };
        vedi(x);
        return x.en;
    };
    const base = guarda(c);
    if (base.length < 2) return;
    for (const b of base) {
        if (b.text) continue;
        // Gli elenchi lunghi sono incantesimi, talenti, armi: la risposta non apre altre caselle di questo talento. Bastano la prima e l'ultima
        const daProvare = b.options.length > 30 ? [b.options[0], b.options[b.options.length - 1]] : b.options;
        for (const o of daProvare) if (o.value !== b.value) guarda(salva(b.select(c, o.value)));
    }
}

/** Talenti con una scelta nei dati e nessuna casella nel piano, uno per uno, col motivo. */
export const SENZA_CASELLA: Record<string, string> = {
    'dragonet-breath': 'la regola vale solo se il retaggio non dice già il drago («nor dragonet-heritage»), e la scheda di prova ne ha uno',
    'morphic-strike': 'la regola chiede il tipo di danno solo col retaggio Born of Item',
    'battle-harbinger-dedication': 'chi è già addestrato in Acrobazia e Atletica, come la scheda di prova, non ha niente da scegliere fra le due',
    'dragon-disciple-dedication': 'tipo di drago e resistenza hanno una finestra propria, fuori dalle caselle del talento',
    'tactical-expansion': 'le tattiche si scelgono nella cartella del Comandante, che ha una riga propria nel piano',
    'tactical-excellence': 'come Tactical Expansion',
    'instinct-ability': 'la regola vale solo per l’Istinto della Furia; il testo non fa scegliere niente («the instinct you chose for Barbarian Dedication»)',
    'additional-ikon': 'la quarta icona si sceglie nella riga delle icone dell’Exemplar (B1223)',
    'elemental-evolution': 'il secondo danno è salvato da BarbarianModal in barbarianInstinctChoice.elementalEvolution',
    'intense-implement': 'il terzo implemento adepto si sceglie in ThaumaturgeModal tra quelli non occupati',
    'psi-development': 'il secondo trucchetto è la seconda scelta di PsychicArchetypeModal',
};
/** Talenti con una casella che sulla scheda di prova non ha opzioni, col motivo. Solo ciò che `SERVE` non sa dare. */
export const VUOTE: Record<string, string> = {
    'spell-trickster-dedication': 'chiede di conoscere gli incantesimi che i talenti dell’archetipo modificano; lo prova `offerta`',
};
/**
 * Errori veri dell'app, ancora aperti: domande che il giocatore vede senza risposte. La chiave è talento e casella, come in `vuote`: vale per
 * quella casella sola, e solo finché è vuota. Il numero è quello di docs/BUG-REGISTRO.md.
 */
export const VUOTE_NOTE: Record<string, string> = {
    'awakened-power awakenedPower': 'B1736: mancano le opzioni e lo stato dei risvegli per capacità deviante',
    'greater-awakened-power greaterAwakenedPower': 'B1736: come Awakened Power',
    'ascended-dragonet-heritage heritage': 'B1737: manca il secondo retaggio con i suoi effetti',
};
/**
 * Le domande senza risposte non dichiarate, e le voci di `note` da togliere perché la loro casella non è più vuota. `provato` dice se il giro
 * ha guardato il talento: una parte non giudica le voci delle altre. Un talento che i dati non hanno più lo segnalano tutte.
 */
export function giudicaVuote(vuote: string[], provato: (id: string) => boolean, note = VUOTE_NOTE): string[] {
    const talento = (x: string) => x.split(' ')[0];
    return [
        ...vuote.filter(x => !VUOTE[talento(x)] && !note[x]),
        ...Object.keys(note).filter(x => !vuote.includes(x) && (provato(talento(x)) || !getFeatById(talento(x))))
            .map(x => x + ' non è più una domanda senza risposte: togliere la voce da VUOTE_NOTE (' + note[x] + ')'),
    ];
}

const conTalenti = (c: Character, ...nomi: string[]): Character => ({
    ...c, feats: [...c.feats, ...nomi.map(n => ({ featId: getFeatById(n)!.rawId, level: Math.max(1, getFeatById(n)!.level), source: 'bonus' }) as Character['feats'][number])],
});
/** Due armi per ognuna delle liste delle casate di Aristocratic Arms: la seconda risposta esiste solo se la prima è della lista */
const ARMI = ['Longsword', 'Shortsword', 'Sai', 'Main-Gauche', 'Dagger', 'Kukri', 'Warhammer', 'Light Hammer', 'Pick', 'Light Pick', 'Whip', 'Flail', 'Longbow', 'Shortbow', 'Spear', 'Trident'];
const conArmi = (c: Character): Character => ({
    ...c, equipment: [...(c.equipment ?? []), ...getWeapons().filter(w => ARMI.includes(w.name)).map(w => ({ id: w.id, instanceId: 'prova-' + w.id, name: w.name, bulk: 1 }))],
});
/**
 * Ciò che la casella di un talento legge dalla scheda e che la scheda di prova non ha. Una casella ancora vuota dopo averlo dato non si può
 * riempire: il giocatore vede una domanda senza risposte.
 */
const SERVE: Record<string, (c: Character) => Character> = {
    'aristocratic-arms': conArmi,
    'signature-weapon': conArmi,
    'splinter-faith': c => ({ ...c, deityId: getDeities().find(d => d.name === 'Sarenrae')!.id }),
    'mortal-herald-dedication': c => ({ ...c, deityId: getDeities().find(d => d.name === 'Sarenrae')!.id }),
    'lesser-augmentation': c => conTalenti(c, 'reinforced-chassis', 'hardened-chassis'),
    'greater-augmentation': c => conTalenti(c, 'reinforced-chassis', 'hardened-chassis'),
    'awakened-power': c => conTalenti(c, 'eerie-flicker'),
    'greater-awakened-power': c => conTalenti(c, 'eerie-flicker'),
    'fuse-stance': c => conTalenti(c, 'crane-stance', 'tiger-stance'),
    'elemental-evolution': c => ({ ...c, classSpecializationId: 'instinct_elemental', barbarianInstinctChoice: { elementalElement: 'water' } }),
    'psi-development': c => ({ ...c, psychicArchetype: { ...c.psychicArchetype, selectedConsciousMind: 'the-distant-grasp', selectedPsiCantrips: ['Telekinetic Hand'] } as Character['psychicArchetype'] }),
    'intense-implement': c => ({ ...c, thaumaturgeImplements: { ...c.thaumaturgeImplements, implements: ['amulet', 'bell', 'chalice'] } as Character['thaumaturgeImplements'] }),
};

const nude = new Map<string, Character>();
/**
 * Un talento può avere scelte? Una scheda per ogni coppia di classe e stirpe, costruita una volta, con la voce del talento aggiunta e basta:
 * ricalcolare una scheda su misura per ognuno dei 6486 talenti costa minuti, e quasi tutti non hanno niente da scegliere.
 */
export function puoScegliere(f: LoadedFeat, leggi: Lettore = getFeatPlanChoices): boolean {
    if ((f.rules ?? []).some((r: { key?: string }) => r.key === 'ChoiceSet') || parseFeatChoices(f).length) return true;
    const classe = classes.find(k => f.traits.includes(foundrySlug(k.name)))?.id ?? '', stirpe = ancestries.find(a => f.traits.includes(foundrySlug(a.name)))?.id ?? '';
    let c = nude.get(classe + stirpe);
    if (!c) {
        c = pgPer(f, 20, false);
        nude.set(classe + stirpe, c);
    }
    const feats = [...c.feats, { featId: f.rawId || f.id, level: Math.max(1, f.level), source: 'class', slotType: 'class' } as Character['feats'][number]];
    return leggi({ ...c, feats }, etichette('en'), feats.length - 1).length > 0;
}

export interface EsitoCatalogo { errori: string[]; provati: Provati; nonCostruiti: string[]; senzaCasella: string[]; vuote: string[]; senzaVoce: string[]; senzaItaliano: string[] }
export function scelteDelCatalogo(quali: (f: LoadedFeat) => boolean = () => true, leggi: Lettore = getFeatPlanChoices): EsitoCatalogo {
    const errori = new Set<string>();
    const provati: Provati = { talenti: 0, caselle: 0, opzioni: 0, conVoce: 0 };
    const nonCostruiti: string[] = [], senzaCasella: string[] = [], vuote = new Set<string>(), senzaVoce = new Set<string>(), senzaItaliano = new Set<string>();
    for (const f of getFeats()) {
        if (isCustomId(f.id) || !quali(f) || !puoScegliere(f, leggi)) continue;
        const daiDati = (f.rules ?? []).some((r: { key?: string }) => r.key === 'ChoiceSet');
        let trovate = false, costruito = false;
        const piene = new Set<string>(), viste = new Set<string>();
        for (const l of new Set([Math.max(1, f.level), 20])) {
            let c = conTalento(pgPer(f, l, false), f, l);
            const i = c ? trova(c, f, l) : -1;
            if (!c || i < 0 || getFeatById(c.feats[i].featId)?.id !== f.id) continue;
            costruito = true;
            // Le voci aggiunte stanno in coda: `i` indica ancora il talento
            if (SERVE[f.id]) c = SERVE[f.id](c);
            statiDi(c, i, leggi, x => {
                if (x.en.map(b => b.id).join() !== x.it.map(b => b.id).join()) errori.add('scelte ' + f.id + ' caselle diverse nelle due lingue');
                for (const lingua of LINGUE) for (const b of x[lingua]) {
                    trovate = true;
                    const dove = 'scelte ' + f.id + ' ' + flag(b) + ' ' + lingua;
                    // Lo stesso elenco si giudica una volta: le schede di 20° e quelle con un'altra risposta lo ripetono quasi sempre
                    const chiave = dove + JSON.stringify(b.options.map(o => [o.value, o.label, o.description?.length]));
                    if (viste.has(chiave)) continue;
                    viste.add(chiave);
                    if (b.options.length) piene.add(flag(b));
                    else if (!b.text) vuote.add(f.id + ' ' + flag(b));
                    if (lingua === 'en' && !b.text && b.options.length && !vociDelleOpzioni(b, 'en').some(Boolean)) senzaVoce.add(f.id + ' ' + flag(b));
                    for (const e of giudicaCasella(b, lingua, dove, provati, senzaItaliano)) errori.add(e);
                }
            });
        }
        for (const k of piene) vuote.delete(f.id + ' ' + k);
        if (trovate) provati.talenti++;
        else if (daiDati) (costruito ? senzaCasella : nonCostruiti).push(f.id);
    }
    return { errori: [...errori].sort(), provati, nonCostruiti, senzaCasella, vuote: [...vuote].sort(), senzaVoce: [...senzaVoce].sort(), senzaItaliano: [...senzaItaliano].sort() };
}
