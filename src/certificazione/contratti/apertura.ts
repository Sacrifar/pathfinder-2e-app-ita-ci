/**
 * Contratto K3, l'apertura commuta (docs/certificazione/contratti.md, §3): chiudere e riaprire la scheda non cambia ciò che un gesto fa.
 * - `passi`: ogni gesto si ripete sulla scheda riaperta prima, dopo e in entrambi i momenti, e il risultato è quello di chi non ha mai chiuso.
 * - `minimo`: un salvataggio senza le voci che la scheda rigenera da sola torna intero alla riapertura.
 */
import { isDeepStrictEqual } from 'node:util';
import { getFeatById } from '../../data';
import type { Character, CharacterFeat } from '../../types';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { removeExtraFeatSlot } from '../../utils/customSlotRemoval';
import { isRepeatableFeat } from '../../utils/repeatableFeat';
import { apri, derivati, differenze, esegui, livello, posto, rimettili, rispondi, slug, togli } from '../strati/proprieta';
import type { Costruito, Passo } from '../strati/scelte';
import { perApertura } from '../strati/volatiliJson';
import { comandiDelTurno, conFonte, eLaCopia, fonteChiusa, fonteDi, momento, passoDellaFonte, prendiCopia, talentoPerMusa, VENTI } from './copie';
import { campo, confronta, grezzo, radiceDi, rimuovi, type EsitoContratto } from './rimozione';
import { tipoDiVoce } from './tipiDiVoce';

type Gesto = (c: Character) => Character | null;

/** La scheda salvata, senza i segni della sola migrazione: slug al posto degli _id e contenitori facoltativi ancora vuoti */
function forma(c: Character) {
    const pg = perApertura(c, slug);
    if (!Object.keys(pg.archetypeDedications ?? {}).length) delete pg.archetypeDedications;
    return pg;
}
const viste = new WeakMap<Character, { salvata: unknown; derivati: unknown }>();
function vista(c: Character) {
    let v = viste.get(c);
    if (!v) viste.set(c, v = { salvata: forma(c), derivati: derivati(c) });
    return v;
}
function diverse(trovata: Character, attesa: Character): string[] {
    const [a, b] = [vista(trovata), vista(attesa)];
    return [...differenze(a.salvata, b.salvata), ...differenze(a.derivati, b.derivati, 'derivati')];
}

/**
 * La base che l'archetipo ricorda (recalcSpells.ts, «Remember what the entry was before the dedication took it over») tiene la tradizione
 * dell'innato che c'era quando la Dedizione è arrivata, anche se poi l'innato se ne va. Riaprendo, un blocco di magia rimasto vuoto si
 * scarta (spellcastingInitializer.ts, `keep`) e la base rinasce neutra. Nessuno la legge finché la Dedizione c'è, e senza Dedizione il
 * ricalcolo la riscrive: qui si prova che, tolte le Dedizioni, le due schede sono la stessa.
 */
function baseSuperata(pg: Character, a: Character, b: Character, diff: string[]): boolean {
    if (!diff.length || diff.some(d => d !== 'spellcasting.archetypeBaseline.tradition')) return false;
    const basi = [a, b].map(c => c.spellcasting!.archetypeBaseline!.tradition);
    if (!basi.includes('arcane') || !pg.spellcasting?.innateSpells?.some(s => s.tradition !== 'arcane' && basi.includes(s.tradition!))) return false;
    const [x, y] = [a, b].map(c => salva({ ...c, feats: c.feats.filter(f => !slug(f.featId).endsWith('-dedication')) }));
    return !x.spellcasting?.archetypeCasting && !diverse(x, y).length;
}

// ---------- Voci che la scheda rigenera ----------

const stessa = (a: CharacterFeat, b: CharacterFeat) => slug(a.featId) === slug(b.featId) && a.level === b.level;
/**
 * La voce di un talento che la riapertura promette di ridare (featSelection.ts, addMissingRepeatableGrants: «Only where another copy is on
 * the sheet … and for feats the player picked»): un'altra copia, se il talento è ripetibile, o una a mano presa più in alto.
 */
function siRecupera(c: Character, f: CharacterFeat): boolean {
    const ripetibile = isRepeatableFeat(getFeatById(f.featId)!);
    const delGiocatore = c.feats.some(x => slug(x.featId) === slug(f.grantedBy!) && x.level === f.level && (!x.grantedBy || x.grantedBy === c.heritageId));
    return delGiocatore && c.feats.some(x => slug(x.featId) === slug(f.featId) && x.grantedBy !== f.grantedBy
        && (ripetibile || (!x.grantedBy && x.level > f.level)));
}
/** Nella chiave la voce rigenerata è «voce»: il suo tipo la dice già. Il danno a un altro talento ne porta il nome. */
const diSe = (diff: string[], voci: CharacterFeat[]) => diff.map(d => d.replace(/feats\[([^\]]+)\]/, (intero, id) => voci.some(f => slug(f.featId) === id) ? 'voce' : intero));
const senzaVoci = (c: Character, voci: CharacterFeat[]) => ({ ...c, feats: c.feats.filter(f => !voci.includes(f)) });

// ---------- Contratto ----------

/** `copieAl`: i livelli della copia a mano, tutti nel giro; le prove coi difetti inventati ne scelgono pochi */
export function apertura({ livelli, passi }: Costruito, copieAl = VENTI): EsitoContratto {
    const errori = new Set<string>();
    const provati = { passi: 0, minimo: 0 };
    const nonProvati: Record<string, number> = {};
    const dettagli: string[] = [];
    const salta = (motivo: string) => { nonProvati[motivo] = (nonProvati[motivo] ?? 0) + 1; };
    function nota(chiave: 'passi' | 'minimo', voce: string, dove: string, diff: string[]) {
        if (!diff.length) return;
        const errore = [chiave, voce, [...new Set(diff.map(campo))].sort().join(',')].join(' ');
        if (errori.has(errore)) return;
        errori.add(errore);
        dettagli.push(dove + ' ' + errore + ': ' + diff.slice(0, 12).join(' | ') + (diff.length > 12 ? ' … ' + diff.length : ''));
    }

    /** Confronta la scheda riaperta con quella mai chiusa. Le cause dichiarate hanno un nome loro: lo stesso sintomo per altra via resta un campo */
    function segnala(voce: string, dove: string, riaperta: Character, mai: Character) {
        const diff = diverse(riaperta, mai);
        if (talentoPerMusa(riaperta, mai, diff)) nota('passi', 'copia', dove, ['talento preso per la musa']);
        else if (baseSuperata(livelli[19], riaperta, mai, diff)) nota('passi', 'base dell’archetipo', dove, ['tradizione di un innato tolto']);
        else nota('passi', voce, dove, diff);
    }

    /** Il gesto da una scheda mai chiusa e, accanto, da e verso la scheda riaperta. Torna la scheda mai chiusa. */
    function commuta(voce: string, dove: string, da: Character, gesto: Gesto, giudicate?: Set<string>): Character | null {
        const riaperta = apri(da);
        const [subito, poi] = [gesto(da), gesto(riaperta)];
        // Due comandi che lasciano le stesse schede si confrontano una volta
        const coppia = giudicate && subito && poi && grezzo(subito) + grezzo(poi);
        if (coppia && giudicate.has(coppia)) return subito;
        if (coppia) giudicate.add(coppia);
        const [mai, prima] = [subito && salva(subito), poi && salva(poi)];
        provati.passi++;
        if (!mai || !prima) {
            if (!!mai !== !!prima) nota('passi', voce, dove, ['comando rifiutato ' + (mai ? 'dopo la riapertura' : 'prima della riapertura')]);
            else salta('gesto rifiutato con e senza riapertura: ' + voce);
            return null;
        }
        const dopo = apri(mai), entrambe = apri(prima);
        segnala(voce, dove + ' riaperta prima', prima, mai);
        segnala(voce, dove + ' riaperta dopo', dopo, mai);
        // Due schede identiche per intero danno lo stesso confronto
        if (grezzo(entrambe) !== grezzo(dopo)) segnala(voce, dove + ' riaperta prima e dopo', entrambe, mai);
        return mai;
    }

    const tipo = (c: Character, f: CharacterFeat) => {
        const t = tipoDiVoce(f);
        return t === 'talento' && siRecupera(c, f) ? 'talento con un’altra copia' : t;
    };

    // Prendere e scegliere: ogni passo del copione, dalla scheda che aveva davanti il giocatore
    for (const passo of passi) commuta(passo.azione.a, 'L' + passo.azione.livello, passo.prima, c => esegui(c, passo));

    // Livello su e giù, uno alla volta: una scheda si riapre a ogni passo, l'altra mai
    const pg = livelli[19];
    let [mai, sempre] = [pg, apri(pg)];
    for (const l of [...Array.from({ length: 19 }, (_, i) => 19 - i), ...Array.from({ length: 19 }, (_, i) => i + 2)]) {
        const verso = l < mai.level ? 'scendere' : 'salire';
        mai = commuta('livello ' + verso, 'a L' + l, mai, c => ({ ...c, level: l }))!;
        sempre = apri(livello(sempre, l));
        nota('passi', 'livello ' + verso, 'riaperta a ogni livello fino a L' + l, diverse(sempre, mai));
    }
    // I salti: giù di colpo e poi di nuovo al 20°
    for (let l = 1; l < 20; l++) {
        const basso = commuta('livello salto', 'L20-L' + l, pg, c => ({ ...c, level: l }))!;
        commuta('livello salto', 'L' + l + '-L20', basso, c => ({ ...c, level: 20 }));
    }

    // Togliere e rimettere ogni voce che ha un comando suo
    const aperta = apri(pg);
    for (const f of pg.feats) {
        if (radiceDi(pg, f) !== f) continue;
        const nome = posto(f);
        if (!commuta('togliere', nome, pg, c => togli(c, f))) continue;
        const ripresa = (da: Character, chiusa: boolean) => {
            const via = salva(togli(da, f)!);
            try { return { c: rimettili(da, f, chiusa ? apri(via) : via, []) }; }
            catch (e) { return { errore: String(e) }; }
        };
        // `rimettili` finisce sempre con una riapertura: qui conta quella fra i due gesti, e quella di partenza
        const base = ripresa(pg, false);
        if (base.errore) salta('voce che non si riprende neppure senza chiudere');
        else provati.passi++;
        for (const [quando, da, chiusa] of [['fra i due gesti', pg, true], ['prima', aperta, false], ['prima e fra i due gesti', aperta, true]] as const) {
            const altra = ripresa(da, chiusa);
            if (base.c && altra.c) segnala('rimettere', nome + ' riaperta ' + quando, altra.c, base.c);
            else if (!isDeepStrictEqual(base.errore, altra.errore)) nota('passi', 'rimettere', nome + ' riaperta ' + quando, ['esito diverso ' + (base.errore ? 'senza' : 'con') + ' riapertura']);
        }
    }

    // Copie a mano: presa la copia, arriva la fonte, se ne va l'una o l'altra
    for (const f of pg.feats.filter(x => x.grantedBy)) {
        const passo = passoDellaFonte(passi, pg, f);
        if (!passo) {
            nota('passi', 'copia', posto(f), ['fonte assente nel copione']);
            continue;
        }
        for (const k of copieAl) copia(f, passo, k);
    }

    function copia(f: CharacterFeat, passo: Passo, k: number) {
        const feat = getFeatById(f.featId)!;
        const dove = posto(f) + ' copia al ' + k;
        const quando = ' ' + momento(k, f.level);
        const [presa, dopo] = [passo.prima, apri(passo.prima)].map(c => prendiCopia(c, feat, k));
        if (typeof presa === 'string' || typeof dopo === 'string') {
            if (presa !== dopo) nota('passi', 'copia offerta' + quando, dove, ['offerta diversa dopo la riapertura']);
            else salta('copia a mano, ' + presa);
            return;
        }
        const [chiusa, chiusaDopo] = [presa.con, dopo.con].map(c => fonteChiusa(c, passo, f));
        if (chiusa !== chiusaDopo) return nota('passi', 'fonte offerta' + quando, dove, ['offerta diversa dopo la riapertura']);
        provati.passi++;
        for (const c of [dopo.con, apri(presa.con), apri(dopo.con)]) segnala('copia' + quando, dove, c, presa.con);
        if (chiusa) return salta('fonte dopo la copia a mano, ' + chiusa);
        const con = commuta('copia e fonte' + quando, dove, presa.con, c => conFonte(c, passo, presa.posto));
        const mia = con?.feats.find(x => eLaCopia(x, feat, presa.posto));
        if (!con || !mia) return nota('passi', 'copia' + quando, dove, ['copia a mano persa']);
        const giudicate = new Set<string>();
        for (const via of [(c: Character) => rimuovi(c, mia, true), (c: Character) => rimuovi(c, mia, false), (c: Character) => removeExtraFeatSlot(c, c.extraFeatSlots!.length - 1)])
            commuta('copia tolta' + quando, dove, con, via, giudicate);
        const { comandi } = fonteDi(passo, f);
        for (const { nome, esegui: togliFonte } of comandiDelTurno(comandi, k)) commuta('fonte tolta' + quando, dove + ' ' + nome, con, togliFonte, giudicate);
        if (!comandi.length) salta('fonte senza comando di rimozione');
    }

    // Salvataggio minimo, a ogni livello
    for (const l of VENTI) minimo(apri(livello(pg, l)));

    function minimo(intera: Character) {
        // Si contano: un talento ripetibile può stare due volte allo stesso livello, e l'altra copia non è la voce che manca
        const quante = (c: Character, f: CharacterFeat) => c.feats.filter(x => stessa(x, f)).length;
        const cEra = (c: Character, f: CharacterFeat) => quante(c, f) >= quante(intera, f);
        // Le risposte date dentro la voce sono del giocatore: le ridà dalle sue caselle. Una risposta che la scheda tiene anche altrove (la
        // mente cosciente) si vede già: con la mappa di prima `rispondi` ripete il gesto lo stesso, e la voce la ritrova
        const ridai = (c: Character, f: CharacterFeat, da: Character) => {
            const nuova = c.feats.find(x => stessa(x, f));
            return nuova && (f.choices || f.choiceMap) ? apri(salva(rispondi(c, { ...nuova, choiceMap: f.choiceMap }, da, undefined, undefined, undefined, f))) : c;
        };
        const rigenerate: CharacterFeat[] = [];
        for (const f of intera.feats.filter(x => tipo(intera, x))) {
            const senza = senzaVoci(intera, [f]);
            // Riaprire fa più del ricalcolo: solo lì tornano le concessioni ripetibili (addMissingRepeatableGrants)
            const riaperta = apri(senza);
            if (cEra(riaperta, f)) rigenerate.push(f);
            else {
                // Una voce di un livello futuro può aspettare quel livello: allora si confronta lì
                const su = f.level > intera.level ? apri(livello(riaperta, f.level)) : senza;
                if (cEra(su, f)) {
                    provati.minimo++;
                    // `ridai` riapre la scheda solo se la voce ha risposte: si aprono entrambe, o si vedrebbero i segni della sola apertura
                    const attesa = apri(livello(intera, f.level));
                    nota('minimo', tipo(intera, f)!, 'risalendo da L' + intera.level + ' ' + posto(f), diSe(confronta(apri(ridai(su, f, attesa)), attesa), [f]));
                // Si dichiara nel registro, per tipo: un tipo che oggi si rigenera e domani no è un rilievo nuovo
                } else nota('minimo', 'tipo ' + tipo(intera, f) + ' senza rigenerazione', posto(f), ['voce persa']);
            }
        }
        // Tutte insieme, poi una alla volta: una voce non deve contare su un'altra che manca
        for (const via of [rigenerate, ...rigenerate.length > 1 ? rigenerate.map(f => [f]) : []]) {
            if (!via.length) continue;
            let c = apri(senzaVoci(intera, via));
            for (const f of via) {
                provati.minimo++;
                const nome = tipo(intera, f)!;
                const copie = quante(c, f), attese = quante(intera, f);
                if (copie !== attese) nota('minimo', nome, posto(f), ['voci ' + (copie < attese ? 'mancanti' : 'in più')]);
                c = ridai(c, f, intera);
            }
            let diff = diSe(confronta(c, intera), via);
            // Una voce di un livello futuro può tornare senza ciò che il ricalcolo le scrive solo quando è attiva (l'abilità di Quah Bond):
            // se manca soltanto quello, si confronta al suo livello
            const alto = Math.max(...via.map(f => f.level));
            if (alto > intera.level && diff.length && diff.every(d => /^(riaperta )?voce\./.test(d))) diff = diSe(confronta(livello(c, alto), livello(intera, alto)), via);
            nota('minimo', [...new Set(via.map(f => tipo(intera, f)))].sort().join('+'), 'L' + intera.level + ' ' + via.map(posto).join(' '), diff);
        }
    }

    return { errori: [...errori].sort(), provati, nonProvati, dettagli };
}
