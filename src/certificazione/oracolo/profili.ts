/**
 * Che cosa misura ogni chiave della `misura()` del banco: una prova, una CD, un tiro di danno, un valore speciale, un valore
 * che nessuna condizione cambia, oppure una chiave che l'oracolo non sa classificare (fuori dominio).
 * Le chiavi sono quelle di `src/certificazione/strati/numeri.ts` (lette come nomi, non come regole).
 */
import { conOracolo, TABELLE } from './classi';
import { caratteristicaAbilita } from './abilita';
import type { Arma, Caratteristica, ClasseScelta } from './tipi';

export interface Contesto {
    classe: ClasseScelta;
    sottoclasse: string;
    livello: number;
    mod: Record<Caratteristica, number>;
    /** caratteristica chiave (aumento di classe) */
    chiave: Caratteristica;
    colpi: Record<string, Arma>;
    velocita: number;
    /** valori di base giudicati dall'oracolo (per le condizioni che fissano un valore) */
    base?: Record<string, number>;
    /** slug dei talenti presi fino al livello (per i talenti che cambiano l'effetto di una condizione) */
    talenti?: string[];
    /**
     * Motivo per cui il PG può essere già Indebolito 2 (runa holy o unholy e santificazione opposta o non data, GMC
     * p. 238-239): le variazioni delle condizioni che cambiano con quella penalità non si giudicano (correttivo 3 della #823).
     */
    infiacchitoRune?: string;
}

export type Etichetta = 'ac' | 'save' | 'fortitude' | 'reflex' | 'will' | 'perception' | 'initiative' | 'skill' | 'classDC'
    | 'spellAttack' | 'spellDC' | 'strike' | 'attack';

export type Profilo =
    | { genere: 'prova' | 'cd' | 'danno'; opzioni: Caratteristica[]; etichette: Etichetta[]; regola: string }
    | { genere: 'speciale'; nome: 'maxHP' | 'speed' }
    | { genere: 'invariante'; regola: string }
    | { genere: 'ignoto'; motivo: string };

const INVARIANTI: Array<[RegExp, string]> = [
    [/^(temporaryHP|focusPoints|cantrips|language|sense|bulk|sneakAttack)$/, 'nessuna condizione (PC p. 442-447) cambia PF temporanei, Focus, trucchetti, lingue, sensi, Ingombro o dadi furtivi'],
    [/^(spellSlots|repertoire):\d+$/, 'nessuna condizione cambia slot o repertorio'],
    [/^resistance:/, 'nessuna condizione del PC dà o toglie resistenze'],
    [/^(proficiency|training):/, 'le condizioni danno penalità, non cambiano i gradi di competenza'],
];

const COLPO = /^(attack|damage|dice|faces|map|tipo|componente):(.+)$/;

/** Opzioni di caratteristica di un Colpo: accurata (finesse) lascia scegliere Des all'attacco (PC p. 282, tratto finesse). */
export function opzioniAttacco(arma: Arma): Caratteristica[] {
    if (arma.distanza) return ['dex'];
    return arma.tratti.includes('finesse') ? ['str', 'dex'] : ['str'];
}

/** PC 292, 409. La precisione può aumentare un danno già presente. */
export function dannoASegno(arma: Arma) {
    const extra = arma.extraASegno;
    if (arma.dado || arma.fisso || !extra?.tipo || extra.tipo === 'precision') return;
    if ((extra.fisso ?? 0) > 0 || ((extra.dadi ?? 0) > 0 && (extra.facce ?? 0) > 1)) return extra;
}

export function senzaDannoDiretto(arma: Arma): boolean {
    return arma.dado === 0 && !arma.fisso && !dannoASegno(arma);
}

/** Tratto con o senza valore (`thrown` e `thrown-10`, `two-hand-d10`) */
export const haTratto = (arma: Arma, nome: string) => arma.tratti.some(t => t === nome || t.startsWith(nome + '-'));

/** Propulsiva (PC p. 282): conta solo sul Colpo a distanza; un'arma da lancio usa già la For intera */
export const propulsiva = (arma: Arma) => !!arma.distanza && haTratto(arma, 'propulsive') && !haTratto(arma, 'thrown');

/**
 * Al danno: For in mischia (PC p. 406); il Thief (p. 166) può usare Des con un Colpo in mischia accurato o senz'armi accurato.
 * A distanza: For con un'arma da lancio (thrown, PC p. 283) e con una propulsiva (PC p. 282), altrimenti nessuna.
 */
export function opzioniDanno(arma: Arma, c: Contesto): Caratteristica[] {
    if (arma.distanza) return haTratto(arma, 'thrown') || propulsiva(arma) ? ['str'] : [];
    const thief = c.classe === 'rogue' && c.sottoclasse === 'Thief' && arma.tratti.includes('finesse');
    return thief ? ['str', 'dex'] : ['str'];
}

/**
 * Caratteristica sommata al danno: la migliore delle opzioni. Propulsiva: metà For se positiva (arrotondata per difetto,
 * PC p. 282 e regola generale dell'arrotondamento), For intera se negativa. Il tiro resta basato sulla For: Indebolito
 * (PC p. 443, «Strength-based damage rolls») vi toglie l'intero valore, come calcola situazioni.ts.
 */
export function modificatoreDanno(arma: Arma, c: Contesto, mod: Record<Caratteristica, number>): number {
    const opz = opzioniDanno(arma, c);
    if (!opz.length) return 0;
    if (propulsiva(arma)) return mod.str > 0 ? Math.floor(mod.str / 2) : mod.str;
    return Math.max(...opz.map(x => mod[x]));
}

export function profilo(chiave: string, c: Contesto): Profilo {
    for (const [re, regola] of INVARIANTI) if (re.test(chiave)) return { genere: 'invariante', regola };
    if (chiave === 'maxHP' || chiave === 'speed') return { genere: 'speciale', nome: chiave };
    switch (chiave) {
        case 'ac': return { genere: 'cd', opzioni: ['dex'], etichette: ['ac'], regola: 'CA = 10 + Des + competenza (PC p. 404)' };
        case 'fortitude': return { genere: 'prova', opzioni: ['con'], etichette: ['save', 'fortitude'], regola: 'Tempra usa Cos (PC p. 404)' };
        case 'reflex': return { genere: 'prova', opzioni: ['dex'], etichette: ['save', 'reflex'], regola: 'Riflessi usa Des (PC p. 404)' };
        case 'will': return { genere: 'prova', opzioni: ['wis'], etichette: ['save', 'will'], regola: 'Volontà usa Sag (PC p. 404)' };
        case 'perception': return { genere: 'prova', opzioni: ['wis'], etichette: ['perception'], regola: 'Percezione usa Sag (PC p. 404)' };
        // L'iniziativa ordinaria è una prova di Percezione (PC p. 435).
        case 'initiative': return { genere: 'prova', opzioni: ['wis'], etichette: ['perception', 'initiative'], regola: 'iniziativa con Percezione (PC p. 435)' };
        case 'classDC': return { genere: 'cd', opzioni: [c.chiave], etichette: ['classDC'], regola: 'CD di classe = 10 + chiave + competenza' };
        case 'spellAttack': case 'spellDC':
            if (!conOracolo(c.classe) || !TABELLE[c.classe].magia) return { genere: 'ignoto', motivo: 'magia da dedizione: caratteristica non modellata' };
            return chiave === 'spellAttack'
                ? { genere: 'prova', opzioni: ['cha'], etichette: ['spellAttack', 'attack'], regola: 'attacco con incantesimi con Car (PC e PC2)' }
                : { genere: 'cd', opzioni: ['cha'], etichette: ['spellDC'], regola: 'CD degli incantesimi con Car (PC e PC2)' };
    }
    const abilita = /^skill:(.+)$/.exec(chiave);
    if (abilita) {
        const car = caratteristicaAbilita(abilita[1]);
        if (!car) return { genere: 'ignoto', motivo: 'abilità sconosciuta ' + abilita[1] };
        return { genere: 'prova', opzioni: [car], etichette: ['skill'], regola: abilita[1] + ' usa ' + car };
    }
    const colpo = COLPO.exec(chiave);
    if (colpo) {
        const [, parte, resto] = colpo;
        const id = parte === 'map' ? resto.replace(/:\d+$/, '') : parte === 'tipo' || parte === 'componente' ? resto.split(':')[0] : resto;
        const arma = c.colpi[id];
        if (!arma) return { genere: 'ignoto', motivo: 'Colpo non modellato ' + id };
        if (parte === 'attack') return { genere: 'prova', opzioni: opzioniAttacco(arma), etichette: ['strike', 'attack'], regola: 'attacco del Colpo (PC p. 402)' };
        if (parte === 'damage' && senzaDannoDiretto(arma)) return { genere: 'invariante', regola: 'nessun tiro di danno diretto' };
        if (parte === 'damage') return { genere: 'danno', opzioni: opzioniDanno(arma, c), etichette: ['strike'], regola: 'danno del Colpo (PC p. 406)' };
        return { genere: 'invariante', regola: 'dadi, tipi e penalità per attacchi multipli non dipendono dalle condizioni' };
    }
    return { genere: 'ignoto', motivo: 'chiave non classificata' };
}
