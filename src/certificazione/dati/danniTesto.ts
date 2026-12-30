/**
 * Danni che non stanno in `system.damage`: quelli scritti solo nel testo dell'incantesimo (`@Damage[...]`) e le versioni a più azioni
 * (`system.overlays`). Oracolo per `danniTesto.test.ts`, dal solo JSON grezzo: nessuna funzione dell'app.
 */
import { formula, rangoBase, valuta, type Parte } from './danni';
import { descrizione, type Grezzo } from './grezzi';
import { separa } from './testi';

/** Le parti di un'annotazione, separate dalle virgole fuori dalle parentesi e senza le opzioni dopo «|» */
function pezzi(contenuto: string): string[] {
    const parti = [''];
    let livello = 0;
    for (const c of contenuto.split('|')[0]) {
        if (c === '[' || c === '(') livello++;
        else if (c === ']' || c === ')') livello--;
        if (c === ',' && livello === 0) parti.push('');
        else parti[parti.length - 1] += c;
    }
    return parti.map(p => p.trim()).filter(Boolean);
}

/** «(ceil(@item.rank/2))d6[persistent,fire]» al rango; `undefined` se dipende dal personaggio o non è una formula semplice */
export function parteAnnotata(testo: string, rango: number): Parte | undefined {
    const m = /^(.*)\[([a-z, -]+)\]$/.exec(testo);
    if (!m) return undefined;
    const categorie = m[2].split(',').map(s => s.trim());
    const tipo = categorie.find(c => !/^(?:persistent|healing|splash|precision|untyped)$/.test(c)) ?? '';
    const dado = /^(.*?)d(\d+)(.*)$/.exec(m[1].replace(/\s+/g, '').replace(/^\((\d+d\d+.*)\)$/, '$1'));
    const dadi = dado ? valuta(dado[1] || '1', rango) : 0;
    const fisso = dado ? (dado[3] ? valuta(`0${dado[3]}`, rango) : 0) : valuta(m[1], rango);
    if (dadi === undefined || fisso === undefined) return undefined;
    return { dadi, facce: dado ? Number(dado[2]) : 0, fisso, tipo, persistente: categorie.includes('persistent') || tipo === 'bleed', spruzzo: categorie.includes('splash') };
}

const annotate = (html: string, rango: number): (Parte | undefined)[] =>
    separa(html).annotazioni.filter(a => a.tag === 'Damage').flatMap(a => pezzi(a.contenuto)).map(p => parteAnnotata(p, rango));

const POTENZIATO = /<strong>\s*Heightened\s*\(/;

/**
 * I danni che il testo dà al rango: quelli prima di «Heightened», sostituiti dal paragrafo del rango fisso più alto raggiunto se ne scrive
 * altrettanti. Se il testo base non fa danni, ogni rango fisso raggiunto aggiunge i suoi («Forceful Hand» 8° e 9°). `undefined` se una formula
 * dipende dal personaggio: non si confronta.
 */
export function danniNelTesto(voce: Grezzo, rango: number): Parte[] | undefined {
    const html = descrizione(voce);
    const [base, ...paragrafi] = html.split(new RegExp(`(?=${POTENZIATO.source})`));
    let parti = annotate(base, rango);
    const quante = parti.length;
    for (const p of paragrafi) {
        const da = Number(/^<strong>\s*Heightened\s*\((\d+)(?:st|nd|rd|th)\)/.exec(p)?.[1]);
        const nuove = da && da <= rango ? annotate(p, rango) : [];
        if (!quante) parti = [...parti, ...nuove];
        else if (nuove.length === quante) parti = nuove;
    }
    return parti.some(p => !p) ? undefined : parti as Parte[];
}

/** «Heightened (+1) The damage increases by 2d6»: il testo aumenta il danno, ma i suoi dadi sono scritti fermi (senza `@item.rank`) */
export function aumentoDelDannoFermo(voce: Grezzo): { intervallo: number; aumento: string } | undefined {
    const html = descrizione(voce);
    if (/@item\.(?:rank|level)/.test(html)) return undefined;
    const m = /<strong>\s*Heightened\s*\(\+(\d+)\)\s*<\/strong>([\s\S]*?)(?:<\/p>|<strong>|$)/.exec(html);
    const aumento = m && /(?:damage[^.]*? increases? by|increase the [\w ]*damage[\w ]* by) (?:@Damage\[|\[\[\/r )?(\d+d\d+)/i.exec(m[2]);
    return aumento ? { intervallo: Number(m[1]), aumento: aumento[1] } : undefined;
}

// ---- Versioni a più azioni (`system.overlays`) ----

interface Variante { system?: { time?: { value?: string }; damage?: Record<string, { formula?: string } | null>; heightening?: { interval?: number; damage?: Record<string, string> } } }

/** Il fisso che la versione a 2 azioni aggiunge ai dadi al rango («1d8+8», +8 a ogni rango), dai dati della variante */
export function fissoDueAzioni(voce: Grezzo, rango: number): number | undefined {
    for (const v of Object.values((voce.system.overlays ?? {}) as Record<string, Variante>)) {
        const f = Object.values(v.system?.damage ?? {}).map(d => formula(d?.formula ?? '')).find(d => d && d.dadi > 0 && d.fisso > 0);
        if (!f) continue;
        const aumento = Object.values(v.system?.heightening?.damage ?? {}).map(formula).find(Boolean);
        return f.fisso + (aumento?.fisso ?? 0) * Math.floor((rango - rangoBase(voce)) / (v.system?.heightening?.interval ?? 1));
    }
    return undefined;
}
