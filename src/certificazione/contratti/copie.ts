/**
 * Contratto K4, copia a mano a ogni livello (docs/certificazione/contratti.md, §3). Per ogni voce concessa del PG il giocatore prende la
 * stessa voce in un posto suo, a ogni livello da 1 a 20, prima che arrivi la fonte: è l'ordine che il selettore permette anche a un
 * talento non ripetibile. Poi arriva la fonte, col passo del copione. A ogni livello del PG:
 * - la voce c'è dal più basso dei due livelli, e gli effetti sono quelli della fonte, contati una volta;
 * - prima del proprio livello la copia non dà niente;
 * - una voce che la scheda ridà da sola torna anche se la copia sta più in alto;
 * - tolta la copia, con ogni comando, la scheda è quella di chi non l'ha mai presa;
 * - tolta la fonte, con ogni comando, resta la copia, dal suo livello.
 */
import { isDeepStrictEqual } from 'node:util';
import { getFeatById } from '../../data';
import type { LoadedFeat } from '../../data/pf2e-loader';
import type { Character, CharacterFeat } from '../../types';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { removeExtraFeatSlot } from '../../utils/customSlotRemoval';
import type { ExtraFeatSlot } from '../../utils/customSlots';
import { pickFeat } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { checkSlotFeatPrerequisites, featLevelFor, getPickedFeatSource, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable } from '../../utils/featOffers';
import { findOpenSlotFeatIndex } from '../../utils/featSelection';
import { getFeatSlotRows } from '../../utils/featSlotRows';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { chiave, derivati, differenze, esegui, indice, livello, posto, slug } from '../strati/proprieta';
import { enLabels, type Costruito, type Passo } from '../strati/scelte';
import { campo, catena, comandiDiRimozione, confronta, grezzo, istantaneaVuota, radiceDi, rimuovi, salvata, type Dormiente, type EsitoContratto,
    type Rimozione } from './rimozione';
import { concessa, siRigenera, tipoDiVoce } from './tipiDiVoce';

type Chiave = 'prima' | 'soglia' | 'dopo' | 'venti';
/** Il momento della copia rispetto alla fonte. Al 20° sta per conto suo, salvo che la fonte sia proprio lì. */
export const momento = (copia: number, fonte: number): Chiave => copia === fonte ? 'soglia' : copia === 20 ? 'venti' : copia < fonte ? 'prima' : 'dopo';

/** I tipi di posto Custom, dal più naturale per un talento concesso (CustomSlotsModal.tsx, SLOT_TYPES) */
const TIPI: ExtraFeatSlot['type'][] = ['skill', 'general', 'ancestry', 'class'];
type Posto = { tipo: ExtraFeatSlot['type']; livello: number; n: number };
type Presa = { con: Character; senza: Character; posto: Posto };

/**
 * La copia presa in un posto Custom di quel livello, il solo che un PG ha sempre libero. `senza` è la stessa scheda col posto ancora
 * vuoto. Se mancano solo i prerequisiti la copia si mette lo stesso, com'è in una scheda importata: la Dedizione del Truffatore Mistico
 * e il talento della musa si concedono proprio a chi non li ha. Se la UI la rifiuta per altro in ogni tipo di posto torna il motivo.
 */
export function prendiCopia(c: Character, feat: LoadedFeat, l: number): Presa | string {
    let motivo = 'talento non offerto a quel livello';
    let importata: (() => Presa) | undefined;
    for (const tipo of TIPI) {
        // CustomSlotsModal.tsx, «Aggiungi»: scrive il solo elenco dei posti
        const senza = salva({ ...c, extraFeatSlots: [...c.extraFeatSlots ?? [], { type: tipo, level: l }] });
        const righe = getFeatSlotRows(senza, l).filter(r => r.slot.type === tipo);
        const n = righe.length - 1;
        if (n < 0 || righe[n].feat) throw new Error('Posto Custom assente ' + tipo + ' ' + l);
        const offerto = getSlotFeats([feat], { character: senza, category: tipo, slotCategory: tipo, level: l,
            ancestryId: tipo === 'ancestry' ? c.ancestryId : undefined, heritageId: tipo === 'ancestry' ? c.heritageId : undefined,
            classId: tipo === 'class' ? c.classId : undefined })[0];
        if (!offerto) continue;
        const stato = { ownedFeatIds: getOwnedFeatIds(senza), aboveSlotLevel: featLevelFor(senza, offerto) > l, prerequisitesMet: true };
        if (!isSlotFeatSelectable(offerto, stato)) {
            motivo = 'talento già preso: il selettore blocca la copia';
            continue;
        }
        const prendi = (): Presa => {
            const con = pickFeat(senza, { selectionType: tipo + 'Feat', selectionLevel: l, selectionSlotIndex: n, entryIndex: null },
                { feat: offerto, source: getPickedFeatSource(offerto, tipo), grantedItems: parseGrantedItems(offerto) });
            if (!con) throw new Error('Copia rifiutata ' + feat.id + ' ' + tipo + ' ' + l);
            return { con: salva(con), senza, posto: { tipo, livello: l, n } };
        };
        const vista = getPrerequisiteCharacter(senza, l, undefined, findOpenSlotFeatIndex(senza, tipo, l, n))!;
        if (isSlotFeatSelectable(offerto, { ...stato, prerequisitesMet: checkSlotFeatPrerequisites(offerto, senza, vista).met })) return prendi();
        importata ??= prendi;
    }
    return importata?.() ?? motivo;
}

/** La copia sta nel posto Custom: di un talento ripetibile il PG può averne un'altra sua, dello stesso tipo e allo stesso livello */
export const eLaCopia = (f: CharacterFeat, feat: LoadedFeat, p: Posto) =>
    slug(f.featId) === feat.id && !f.grantedBy && !!f.customSlot && f.level === p.livello && f.slotType === p.tipo;

/** Il passo della fonte. Se il talento va nello stesso livello e tipo di posto della copia, si apre il posto rimasto vuoto. */
export function conFonte(c: Character, passo: Passo, p: Posto): Character {
    const { azione, dopo } = passo;
    if (azione.a !== 'talento' || azione.posto !== p.tipo || azione.livello !== p.livello) return salva(esegui(c, passo));
    const f = dopo.feats.find(x => x.level === p.livello && x.slotType === p.tipo && getFeatById(x.featId)?.name === azione.nome)!;
    const feat = getFeatById(f.featId)!;
    const libera = getFeatSlotRows(c, p.livello).find(r => r.slot.type === p.tipo && !r.feat);
    if (!libera) throw new Error('Nessun posto libero per la fonte ' + azione.nome);
    const preso = pickFeat(c, { selectionType: p.tipo + 'Feat', selectionLevel: p.livello, selectionSlotIndex: libera.slotIndex, entryIndex: null },
        { feat, source: f.source, grantedItems: parseGrantedItems(feat) });
    if (!preso) throw new Error('Fonte rifiutata ' + azione.nome);
    return salva(preso);
}

/** La prima scheda del copione in cui la voce c'è. Un legame col genitore può nascere solo alla risposta successiva. */
export function passoDellaFonte(passi: Passo[], finale: Character, f: CharacterFeat): Passo | undefined {
    const unica = finale.feats.filter(x => posto(x) === posto(f)).length === 1;
    const esiste = (c: Character) => indice(c, f) >= 0 || (unica && c.feats.some(x => posto(x) === posto(f)));
    return passi.find(p => !esiste(p.prima) && esiste(p.dopo));
}

/**
 * La fonte della voce e i comandi che la tolgono, dalla scheda del suo passo. La voce si cerca lì per posto: il legame col genitore che ha
 * al 20° (choiceParentId) può nascere solo quando il giocatore risponde al genitore, e prima la catena si fermerebbe alla voce stessa.
 */
export function fonteDi(passo: Passo, f: CharacterFeat): { radice: CharacterFeat; comandi: Rimozione[] } {
    const radice = radiceDi(passo.dopo, voceNel(passo, f));
    return { radice, comandi: comandiDiRimozione(passo.dopo, radice) };
}
const voceNel = ({ dopo }: Passo, f: CharacterFeat) => dopo.feats[indice(dopo, f)] ?? dopo.feats.find(x => posto(x) === posto(f))!;

/**
 * La fonte non può più arrivare a chi ha già la voce, e il motivo. Il selettore del retaggio (HeritageFeatModal.tsx) è lo stesso FeatBrowser,
 * che blocca un talento non ripetibile già preso; la casella del genitore c'è ma non offre più la voce: il giocatore non può dare quella
 * risposta. Una casella sparita, o un talento ripetibile che non si offre, non sono scuse: il passo si esegue e fa rumore.
 */
export function fonteChiusa(con: Character, passo: Passo, f: CharacterFeat): string | undefined {
    if (isRepeatableFeat(getFeatById(f.featId)!)) return undefined;
    if (passo.azione.a === 'talento retaggio') return 'il selettore del retaggio non offre la voce già presa';
    return caselleDellaFonte(con, passo, f).some(b => !b.options.some(o => slug(o.value) === slug(f.featId)))
        ? 'la casella della fonte non offre la voce già presa' : undefined;
}

/** Le caselle con cui il passo ha dato la voce, come le vede chi ha già la copia. Nessuna se la voce non viene da una risposta. */
function caselleDellaFonte(con: Character, passo: Passo, f: CharacterFeat): PlanChoice[] {
    if (passo.azione.a === 'privilegio') {
        const { casella } = passo.azione;
        return getFeaturePlanChoices(con, enLabels).filter(b => b.id === casella);
    }
    if (passo.azione.a !== 'scelta') return [];
    const nome = (b: PlanChoice) => b.id.slice(b.parentId.length);
    return catena(passo.dopo, voceNel(passo, f)).slice(1).flatMap(p => {
        const data = getFeatPlanChoices(passo.dopo, enLabels, indice(passo.dopo, p)).find(b => b.grantsFeat && slug(b.value) === slug(f.featId));
        return data ? getFeatPlanChoices(con, enLabels, indice(con, p)).filter(b => nome(b) === nome(data)).slice(0, 1) : [];
    });
}

/**
 * La casella che dava la voce c'è ancora ma è rimasta vuota: la fonte non dà più niente. Una copia presa più in alto non può spegnerla
 * così. Dove resta altro da scegliere (General Training, Natural Ambition, Multitalented) l'app rifiuta di proposito un talento già
 * preso, a qualunque livello (featAvailability.ts, isFeatTaken), e il giocatore ne prende un altro.
 */
export const casellaVuota = (con: Character, passo: Passo, f: CharacterFeat) => caselleDellaFonte(con, passo, f).some(b => !b.options.length);

export const VENTI = Array.from({ length: 20 }, (_, i) => i + 1);

/**
 * I comandi della fonte per una copia e un livello: tutti. Fanno eccezione retaggio e background, dove il comando è uno solo e cambia la
 * sola destinazione (fino a qualche centinaio): qui le destinazioni si danno il turno, e quelle mai raggiunte si contano fra i non provati.
 */
export function comandiDelTurno(comandi: Rimozione[], turno: number): Rimozione[] {
    const uno = (nome: Rimozione['nome']) => comandi.filter(x => x.nome === nome).filter((_, i, da) => i === turno % da.length);
    return [...comandi.filter(x => x.nome !== 'retaggio' && x.nome !== 'background'), ...uno('retaggio'), ...uno('background')];
}

/** `copieAl`: i livelli della copia. Il giro li prova tutti; le prove coi difetti inventati ne scelgono uno per momento. */
export function copieAMano({ livelli, passi }: Costruito, copieAl = VENTI): EsitoContratto {
    const errori = new Set<string>();
    const provati: Record<Chiave, number> = { prima: 0, soglia: 0, dopo: 0, venti: 0 };
    const nonProvati: Record<string, number> = {};
    const dettagli: string[] = [];
    const salta = (motivo: string) => { nonProvati[motivo] = (nonProvati[motivo] ?? 0) + 1; };
    const finale = livelli[19];

    for (const f of finale.feats.filter(concessa)) {
        const passo = passoDellaFonte(passi, finale, f);
        if (!passo) {
            errori.add('fonte assente nel copione');
            dettagli.push('fonte assente ' + chiave(f));
            continue;
        }
        voce(f, passo);
    }

    function voce(f: CharacterFeat, passo: Passo) {
        const feat = getFeatById(f.featId)!;
        const ripetibile = isRepeatableFeat(feat);
        const tipo = tipoDiVoce(f);
        const stessa = (x: CharacterFeat) => slug(x.featId) === feat.id;
        const attive = (c: Character) => getEffectiveFeats(c).filter(stessa).length;
        const nuda = (c: Character) => ({ ...c, feats: c.feats.filter(x => !(stessa(x) && concessa(x))) });
        // Chi non ha mai preso la copia, a ogni livello: è lo stesso per tutte le copie
        const base = salva(esegui(passo.prima, passo));
        const fonti = VENTI.map(l => {
            const c = livello(base, l);
            return { c, derivati: derivati(c), attive: attive(c) };
        });
        const senzaFonte = VENTI.map(l => derivati(livello(passo.prima, l)));
        // Lo dice il tipo, non una prova: con l'app già rotta la prova spegnerebbe il controllo. Un'altra fonte può dare la stessa voce
        const tornaDaSola = [f, ...base.feats.filter(x => stessa(x) && concessa(x))].every(siRigenera);
        const { radice, comandi } = fonteDi(passo, f);
        const nuova = indice(passo.prima, radice) < 0;
        const eseguiti = new Set<Rimozione>();
        for (const k of copieAl) copia(k);
        // Le destinazioni a cui il turno non è arrivato. Senza nemmeno una copia provata il motivo è già nel conto delle copie
        if (eseguiti.size) for (const { nome } of comandi.filter(x => !eseguiti.has(x))) salta(nome + ', destinazione che il turno non raggiunge');

        function copia(k: number) {
            const quando = momento(k, f.level);
            // La chiave dice la natura della fonte, non il comando né il talento: la causa è di chi concede. L'uno e l'altro stanno nel dettaglio
            const nota = (gesto: string, l: number, diff: string[], comando = '') => {
                if (!diff.length) return;
                const errore = [quando, tipo, gesto, [...new Set(diff.map(d => campo(d.replace('feats[' + feat.id + ']', 'voce'))))].sort().join(',')].join(' ');
                if (errori.has(errore)) return;
                errori.add(errore);
                dettagli.push(posto(f) + ' copia al ' + k + ', PG al ' + l + (comando && ', ' + comando) + ': ' + errore + ': ' + diff.slice(0, 12).join(' | ') + (diff.length > 12 ? ' … ' + diff.length : ''));
            };

            const presa = prendiCopia(passo.prima, feat, k);
            if (typeof presa === 'string') return salta(quando + ', ' + presa);
            const chiusa = fonteChiusa(presa.con, passo, f);
            if (chiusa && k > f.level && casellaVuota(presa.con, passo, f)) return nota('casella della fonte', passo.azione.livello, ['svuotata dalla copia più in alto']);
            if (chiusa) return salta(quando + ', ' + chiusa);
            const con = conFonte(presa.con, passo, presa.posto);
            const aMano = con.feats.filter(x => eLaCopia(x, feat, presa.posto));
            if (aMano.length !== 1) return nota('copia', passo.azione.livello, ['copie a mano ' + aMano.length]);
            const [mia] = aMano;
            if (!comandi.length) salta('fonte senza comando di rimozione');
            /**
             * La causa dichiarata: applyGrantedFeats non scrive la concessione se la copia c'è già a un livello non più alto, e i dati sono la
             * sola fonte che la ridà. Una voce scritta e poi persa, o una che doveva tornare da sola, è un altro rilievo.
             */
            const nonScritta = k <= f.level && !tornaDaSola && !con.feats.some(x => stessa(x) && concessa(x));

            // Il posto Custom vuoto non cambia niente: chi ha tolto la copia si confronta con chi non ha neppure quello, a parte l'elenco dei posti
            const vuoti = passo.prima.extraFeatSlots ?? [];
            const senzaPosto = (c: Character): Character => ({ ...c, extraFeatSlots: passo.prima.extraFeatSlots });
            const conVuoto = conFonte(presa.senza, passo, presa.posto);
            // Con dottrina iniziale automatica il menu appare solo dopo aver scelto la classe.
            // Percorso indipendente: cambiare dottrina a scheda vuota, poi aggiungere la copia.
            const alternative = new Map<Rimozione, Character | null>();
            if (passo.azione.a === 'classe') for (const r of comandi) {
                if (r.nome !== 'sottoclasse') continue;
                const altra = r.esegui(base);
                const diretta = altra && prendiCopia(salva(altra), feat, k);
                alternative.set(r, diretta && typeof diretta !== 'string' ? diretta.con : null);
            }
            nota('posto vuoto', 20, confronta(senzaPosto(livello(conVuoto, 20)), fonti[19].c));

            for (const l of VENTI) {
                const [tutte, sola] = [con, presa.con].map(c => livello(c, l));
                const fonte = fonti[l - 1];
                const trovate = attive(tutte);
                const attese = ripetibile ? fonte.attive + Number(l >= k) : Number(l >= Math.min(k, f.level));
                if (trovate !== attese) nota('voci attive', l, [trovate < attese ? 'mancanti' : 'in più']);
                // Dal livello della fonte contano i suoi effetti, prima quelli della sola copia
                const dellaSola = l < k || l < f.level ? derivati(sola) : undefined;
                // Un privilegio oltre il 1° (Tough to Kill, 3° del Guardiano) arriva col passo della classe: la scheda della sola copia è di chi
                // non ha ancora la classe, e sotto quel livello vale la scheda con la classe, con la copia dal suo livello
                const primaDellaFonte = passo.azione.a !== 'classe' ? dellaSola : l < k ? fonte.derivati : l < f.level ? derivati(livello(nuda(con), l)) : undefined;
                if (!ripetibile || l < k) nota('effetti', l, differenze(l < f.level ? primaDellaFonte : fonte.derivati, derivati(tutte), 'derivati'));
                // Prima del proprio livello la copia non dà niente
                if (l < k) nota('copia futura', l, differenze(dellaSola, senzaFonte[l - 1], 'derivati'));
                // Le due vie si coprono: la voce scritta alla presa nasconde un ricalcolo che, vista la copia più in alto, non la dà più
                if (tornaDaSola && k > f.level && l >= f.level && attive(livello(nuda(con), l)) !== trovate) nota('voce che torna da sola', l, ['mancante']);

                // Ogni comando a ogni livello. Due comandi che lasciano la stessa scheda si confrontano una volta
                const giudicate: { trovata: string; attesa: string; dormiente?: Dormiente }[] = [];
                const giudica = (gesto: string, trovata: Character | null, attesa: Character | null, come: string, dormiente?: Dormiente) => {
                    if (!trovata || !attesa) return nota(gesto, l, ['comando rifiutato'], come);
                    const coppia = { trovata: grezzo(trovata), attesa: grezzo(attesa), dormiente };
                    if (giudicate.some(x => x.trovata === coppia.trovata && x.attesa === coppia.attesa && x.dormiente === dormiente)) return;
                    giudicate.push(coppia);
                    nota(gesto, l, scarti(trovata, attesa, gesto === 'tolta la copia' && nonScritta ? 'concessione non scritta' : 'voce persa', dormiente), come);
                };

                const viaPosto = removeExtraFeatSlot(tutte, tutte.extraFeatSlots!.length - 1);
                for (const [come, trovata, posti] of [
                    ['riga', rimuovi(tutte, mia, true), [...vuoti, { type: presa.posto.tipo, level: k }]],
                    ['posto', rimuovi(tutte, mia, false), [...vuoti, { type: presa.posto.tipo, level: k }]],
                    ['posto Custom', viaPosto, vuoti],
                ] as const) {
                    if (trovata && !isDeepStrictEqual(trovata.extraFeatSlots ?? [], posti)) nota('tolta la copia', l, ['extraFeatSlots'], come);
                    giudica('tolta la copia', trovata && senzaPosto(trovata), fonte.c, come);
                }
                for (const rimozione of comandiDelTurno(comandi, k * 20 + l)) {
                    eseguiti.add(rimozione);
                    const { nome, esegui: comando, dormiente = l < k && nome === 'archetipo del racket' ? istantaneaVuota(passo.dopo.eldritchTricksterArchetype) : undefined } = rimozione;
                    const diretta = alternative.get(rimozione);
                    const resta = diretta !== undefined ? diretta && livello(diretta, l)
                        : nuova && ['riga', 'posto'].includes(nome) ? sola : comando(sola) ?? (nome === 'svuota' ? sola : null);
                    giudica('tolta la fonte', comando(tutte), resta, nome, dormiente);
                }

                /**
                 * Una voce che manca sposta tutte le altre: si dice quella, e il resto della scheda si confronta con chi non ha la voce. Sotto
                 * il livello della fonte una voce assente non è ancora persa: conta se c'è, e com'è, quando il PG arriva a quel livello.
                 */
                function scarti(trovata: Character, attesa: Character, persa: string, dormiente?: Dormiente): string[] {
                    const conta = (c: Character) => salvata(c).feats.filter(stessa).length;
                    if (conta(trovata) >= conta(attesa)) return confronta(trovata, attesa, dormiente);
                    // Con la voce se ne vanno i suoi effetti: ogni altro danno si vede da chi quella voce non ce l'ha
                    const altro = confronta(trovata, salva({ ...attesa, feats: attesa.feats.filter(x => !stessa(x)) }), dormiente);
                    if (l >= f.level) return [persa, ...altro];
                    const [su, attesaSu] = [livello(trovata, f.level), livello(attesa, f.level)];
                    return [...conta(su) < conta(attesaSu) ? [persa] : confronta(su, attesaSu, dormiente), ...altro];
                }
            }
            provati[quando]++;
        }
    }

    return { errori: [...errori].sort(), provati, nonProvati, dettagli };
}
