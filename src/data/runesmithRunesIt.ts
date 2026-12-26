/**
 * Italiano (non ufficiale) delle invocazioni delle rune del Fabbro delle Rune mostrate nel modale.
 * Completo (B212 + B422): una voce per ogni runa con invocazione; il ripiego sull'inglese di `RunesmithRune.invocation`
 * resta solo per rune future non ancora tradotte. Chiave = id della runa (`RunesmithRune.id`).
 * Distanze in metri (5 ft = 1,5 m; decisione utente 2026-11-15); tratto subtle = «celato».
 */
import type { RunesmithRune } from './runesmithRunes';

export const RUNE_INVOCATION_IT: Record<string, string> = {
    atryl: '1d8 danni da fuoco, Tempra base; Abbagliato per 1 round con un fallimento critico.',
    camonica: '1d4 danni mentali, Volontà base; Sbigottito 1 (2 con un fallimento critico) per 1 round.',
    esvadir: '1d8 danni taglienti a una creatura adiacente al portatore, Riflessi base.',
    lyskel: '1d4 danni da freddo, Tempra base; il terreno vicino diventa terreno difficile per 1 round.',
    ranshu: '1d8 danni da elettricità, Tempra base.',
    thullax: '1d6 danni da acido, Tempra base; 1 danno persistente da acido con un fallimento critico.',
    // ---- 1° livello (B422) ----
    baruiel: "Gli alleati in un'emanazione di 3 m riducono Spaventato di 2.",
    holtrik: "Il portatore usa Alzare lo Scudo con lo scudo che porta la runa; il bonus di status dura fino all'inizio del prossimo turno del portatore.",
    ledria: 'Le creature entro 9 m possono fare un Passo verso il portatore come azione gratuita.',
    marssyl: "Il prossimo Colpo a segno con l'arma prima della fine del prossimo turno di chi impugna l'arma infligge un dado extra; Tempra contro la CD di classe o il bersaglio viene spinto di 3 m (6 m con un fallimento critico).",
    oljinex: "Le creature adiacenti non possono allontanarsi volontariamente per 1 round (illusione; l'azione Individuare la termina).",
    pluuna: 'Creature nella luce: Tempra contro la CD di classe o Abbagliato per 1 round.',
    rehgog: "Passo gratuito; il prossimo Colpo senz'armi prima del tuo prossimo turno infligge un dado extra.",
    sertum: 'Il portatore può fare fino a 3 Passi come azione gratuita.',
    tilus: 'Supera automaticamente le prove semplici che interrompono le azioni uditive per 1 round; può parlare liberamente contro una compulsione.',
    zohk: 'Teletrasporta il portatore in una casella libera adiacente a te (se non consenziente: tiro salvezza su Volontà).',
    // ---- Rune diacritiche di 5° livello (B422) ----
    av: "Azione gratuita: invoca una runa su un portatore diverso entro 4,5 m da quello originale.",
    en: "La runa base influenza anche le creature in un'emanazione di 4,5 m attorno al portatore (una volta ciascuna).",
    fob: "Puoi essere influenzato anche dall'invocazione della runa base.",
    kit: 'La runa base ottiene il tratto non letale; il portatore subisce una penalità di status di -1 ai tiri salvezza.',
    per: "Dopo l'invocazione, la runa base si traccia su un altro bersaglio entro 4,5 m.",
    sun: "Dopo l'invocazione, la runa base si traccia di nuovo sullo stesso bersaglio.",
    ti: "Cambia il tipo di danno dell'invocazione in acido, freddo, elettricità o fuoco.",
    ur: "L'invocazione ottiene un bonus di status ai danni pari a 2 + metà del tuo livello.",
    // ---- 9° livello (B422) ----
    astillu: 'Nuota fino a 18 m come azione gratuita senza provocare reazioni.',
    cruonign: "Cono di 9 m, 4d10 danni da vuoto, Tempra base; chi impugna l'arma recupera 12 Punti Ferita se danneggia almeno una creatura.",
    feikris: "Creature in un'emanazione di 4,5 m: Tempra o attirate di 1,5 m (3 m con un fallimento critico).",
    germantria: 'Tu e il portatore recuperate 20 Punti Ferita; il legame si spezza.',
    ichelsu: "Degli occhi si attaccano alle creature in un'emanazione di 6 m: gli Invisibili diventano Occultati, gli Occultati non lo sono più (2 round).",
    jurroz: "Azione gratuita: il portatore vola fino a 18 m verso un nemico che nell'ultimo minuto ha danneggiato o derubato il portatore; se termina adiacente, il nemico è Impreparato fino alla fine del prossimo turno del portatore.",
    kojastri: 'Una creatura che tiene il portatore inghiottito, Afferrato, Trattenuto o ingoiato subisce 8d4 danni del tipo scelto, Riflessi base contro la CD di classe; con un fallimento rilascia anche il portatore.',
    oraloq: 'Tiro salvezza su Volontà o 20 danni mentali (il doppio con un fallimento critico) la prima volta che il portatore usa il linguaggio o lancia un incantesimo senza il tratto inavvertibile.',
    piteregrin: "Il portatore e le creature adiacenti di taglia Grande o inferiore vengono teletrasportati entro un'emanazione di 4,5 m (se non consenzienti: Volontà contro la CD di classe).",
    trolistri: "I nemici in un'emanazione di 4,5 m: Volontà o Rallentato 1 (2 con un fallimento critico) per 1 round; poi immuni per 1 ora.",
    ulgatus: 'Resistenza 10 ai colpi critici per 1 minuto.',
    yudici: "Lo scudo recupera 40 Punti Ferita; gli alleati nell'aura ottengono un bonus di status di +1 ai tiri per colpire e alle prove di abilità per 1 round.",
    // ---- Rune diacritiche di 13° livello (B422) ----
    eck: 'I danni base diventano spirituali; i nemici adiacenti al portatore subiscono 1d8 danni spirituali persistenti.',
    inth: 'Anche il bersaglio subisce 2d4 danni persistenti da fuoco.',
    nesh: 'Scegli un innesco (come Preparare); quando si verifica, invoca la runa base come reazione.',
    sar: 'Anche il bersaglio è Risucchiato 1.',
    // ---- 17° livello (B422) ----
    aiuen: 'Teletrasporta il portatore adiacente a una qualsiasi delle tue altre rune sullo stesso piano (se non consenziente: massimo 18 m, Volontà contro la CD di classe).',
    ochygholl: "Un meteorite cade sul portatore: 3d10 danni contundenti in un'esplosione di 3 m centrata su un angolo della sua casella (Riflessi base), poi 8d6 danni da fuoco in un'esplosione di 12 m dallo stesso angolo (Riflessi base). Ha il tratto morte contro le creature Condannate.",
    rovan: 'Incapacitazione: terreno difficile permanente entro 3 m; tiro salvezza su Tempra: con un successo Rallentato 1 per 1 round, con un fallimento Rallentato 2 per 1 round, con un fallimento critico Trattenuto e Accecato in una sfera di terra (mentre è Trattenuto è anche Rallentato 2; Pietrificato se non ne esce entro 3 round); il portatore è poi immune alle tue rune di Rovan per 24 ore.',
    xinsala: 'Cura le creature nell\'area per 70 Punti Ferita in totale (li dividi tu); tu e gli alleati ottenete +6 m di bonus di status alle Velocità e Accelerato per 1 round (solo Avanzare o Colpire).',
};

/** Damage type of an invocation ("fire") as the UI dictionary names it ("Fuoco"); the id itself when the key is missing. */
export function runeDamageTypeLabel(type: string, t: (key: string) => string): string {
    const key = `damage.${type}`;
    const text = t(key);
    return text !== key ? text : type;
}

/** Invocation text of a rune in `language`; English (the catalogue text) when there is no Italian yet. */
export function getRuneInvocation(rune: Pick<RunesmithRune, 'id' | 'invocation'>, language: string): string | undefined {
    if (language === 'it') return RUNE_INVOCATION_IT[rune.id] ?? rune.invocation;
    return rune.invocation;
}
