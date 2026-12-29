/**
 * Il danno di un incantesimo a ogni rango, ricavato dal solo JSON grezzo di Foundry (`system.damage`, `system.heightening`, annotazioni
 * della descrizione). È l'oracolo del punto 3 dei controlli sui dati: niente funzioni dell'app, le regole di potenziamento sono riscritte qui.
 */
import { descrizione, type Grezzo } from './grezzi';
import { pulisci, separa } from './testi';

interface DannoGrezzo { formula?: string; type?: string; category?: string | null; kinds?: string[]; applyMod?: boolean }
interface Potenziamento {
    type?: 'interval' | 'fixed';
    interval?: number;
    damage?: Record<string, string>;
    levels?: Record<string, { damage?: Record<string, DannoGrezzo> }>;
}

/** Una parte di danno in forma confrontabile. `spruzzo`: i danni da spargimento, che un critico non raddoppia e che colpiscono anche se manchi */
export interface Parte { dadi: number; facce: number; fisso: number; tipo: string; persistente: boolean; spruzzo?: boolean }

export const mostraParte = (p: Parte): string =>
    `${[p.dadi ? `${p.dadi}d${p.facce}` : '', p.fisso || !p.dadi ? String(p.fisso) : ''].filter(Boolean).join('+')}${p.persistente ? ' persistente' : ''}${p.spruzzo ? ' spargimento' : ''} ${p.tipo}`.trim();

/** «6d6», «1d4+1», «4»; `undefined` se non è una formula semplice */
export function formula(testo: string): { dadi: number; facce: number; fisso: number } | undefined {
    const m = /^(?:(\d*)d(\d+)(?:\s*\+\s*(\d+))?|(\d+))$/.exec(testo.trim());
    if (!m) return undefined;
    return m[4] !== undefined ? { dadi: 0, facce: 0, fisso: Number(m[4]) } : { dadi: Number(m[1] || 1), facce: Number(m[2]), fisso: Number(m[3] ?? 0) };
}

// ---- Espressioni di Foundry («ceil(@item.rank/2)», «ternary(gte(@item.rank,5),2,1)») ----

const FUNZIONI: Record<string, (...n: number[]) => number> = {
    floor: Math.floor, ceil: Math.ceil, round: Math.round, max: Math.max, min: Math.min, abs: Math.abs,
    ternary: (c, a, b) => (c ? a : b), gte: (a, b) => Number(a >= b), gt: (a, b) => Number(a > b), lte: (a, b) => Number(a <= b), lt: (a, b) => Number(a < b), eq: (a, b) => Number(a === b),
};

/** Valore di un'espressione aritmetica col rango al posto di `@item.rank`; `undefined` se dipende da altro (livello, attributi) */
export function valuta(espressione: string, rango: number): number | undefined {
    const simboli = espressione.replace(/@item\.(?:rank|level)/g, String(rango)).match(/\d+(?:\.\d+)?|[a-z]+|[-+*/(),]|\S/gi) ?? [];
    let i = 0;
    const errore = () => { throw new SyntaxError(espressione); };
    const atomo = (): number => {
        const s = simboli[i++];
        if (s === '-') return -atomo();
        if (s === '(') { const v = somma(); if (simboli[i++] !== ')') errore(); return v; }
        if (s && /^\d/.test(s)) return Number(s);
        if (s && s in FUNZIONI && simboli[i++] === '(') {
            const argomenti = [somma()];
            while (simboli[i] === ',') { i++; argomenti.push(somma()); }
            if (simboli[i++] !== ')') errore();
            return FUNZIONI[s](...argomenti);
        }
        return errore() as never;
    };
    const prodotto = (): number => { let v = atomo(); while (simboli[i] === '*' || simboli[i] === '/') v = simboli[i++] === '*' ? v * atomo() : v / atomo(); return v; };
    const somma = (): number => { let v = prodotto(); while (simboli[i] === '+' || simboli[i] === '-') v = simboli[i++] === '+' ? v + prodotto() : v - prodotto(); return v; };
    try {
        const v = somma();
        return i === simboli.length ? v : undefined;
    } catch {
        return undefined;
    }
}

/** Il danno persistente comprende sempre il sanguinamento, anche senza la categoria (Player Core, tipi di danno) */
const persistente = (categoria: string | null | undefined, tipo: string | undefined): boolean => categoria === 'persistent' || tipo === 'bleed';

/** Il rango più basso a cui si lancia: 1 per i trucchetti, il cui potenziamento parte da lì */
export function rangoBase(voce: Grezzo): number {
    const tratti = (voce.system.traits as { value?: string[] } | undefined)?.value ?? [];
    return tratti.includes('cantrip') ? 1 : (voce.system.level as { value: number }).value;
}

const potenziamento = (voce: Grezzo): Potenziamento => (voce.system.heightening as Potenziamento | undefined) ?? {};

/** Le parti di danno al rango dato: a intervalli si sommano gli aumenti, a ranghi fissi ogni livello raggiunto sovrascrive le parti che nomina */
export function dannoAtteso(voce: Grezzo, rango: number): Parte[] {
    const base = (voce.system.damage ?? {}) as Record<string, DannoGrezzo>;
    const p = potenziamento(voce);
    const parti: Record<string, DannoGrezzo> = { ...base };
    if (p.type === 'fixed') {
        for (const livello of Object.keys(p.levels ?? {}).map(Number).filter(l => l <= rango).sort((a, b) => a - b)) {
            for (const [id, d] of Object.entries(p.levels![livello].damage ?? {})) parti[id] = { ...parti[id], ...d };
        }
    }
    const passi = p.type === 'interval' && p.interval ? Math.floor((rango - rangoBase(voce)) / p.interval) : 0;
    return Object.entries(parti).flatMap(([id, d]) => {
        const testo = (d.formula ?? '').replace(/^@item\.(?:rank|level)$/, String(rango));
        const f = formula(testo);
        if (!f) return [];
        const aumento = passi > 0 && p.damage?.[id] ? formula(p.damage[id]) : undefined;
        return [{
            dadi: f.dadi + (aumento?.dadi ?? 0) * passi, facce: f.facce || aumento?.facce || 0, fisso: f.fisso + (aumento?.fisso ?? 0) * passi,
            tipo: d.type ?? '', persistente: persistente(d.category, d.type), spruzzo: d.category === 'splash',
        }];
    });
}

/** Il danno mostrato dall'app («6d6 fire + 1d4 persistent acid») in parti; `tipi` traduce le parole mostrate negli slug di Foundry */
export function leggiDanno(mostrato: string | null | undefined, tipi: Record<string, string> = {}): Parte[] {
    return (mostrato ?? '').split(/\s+\+\s+/).filter(Boolean).map(parte => {
        const [f, ...parole] = parte.trim().split(/\s+/);
        const letta = formula(f) ?? { dadi: 0, facce: 0, fisso: NaN };
        const tipo = parole.join(' ').replace(/\b(?:persistent[ei]?|splash|(?:da )?spargimento)\b/g, '').trim();
        return { ...letta, tipo: tipi[tipo] ?? tipo, persistente: parole.some(w => /^persistent[ei]?$/.test(w)), spruzzo: parole.some(w => /^(?:splash|spargimento)$/.test(w)) };
    });
}

/** Le parti che non coincidono, senza guardare l'ordine; «» se sono uguali */
export function dannoDiverso(atteso: readonly Parte[], mostrato: readonly Parte[]): string {
    const a = atteso.map(mostraParte).sort().join(' + ');
    const m = mostrato.map(mostraParte).sort().join(' + ');
    return a === m ? '' : `atteso «${a}», mostrato «${m}»`;
}

// ---- Danni persistenti scritti solo nella descrizione ----

/** I danni persistenti scritti a parole («1d4 persistent bleed damage») */
function persistentiAParole(voce: Grezzo): Parte[] {
    return [...pulisci(separa(descrizione(voce)).testo).matchAll(/(\d+d\d+|\d+) persistent (\w+)/g)].flatMap(m => {
        const f = formula(m[1]);
        return f ? [{ ...f, tipo: m[2], persistente: true }] : [];
    });
}

/** Il testo dà il danno persistente a ogni rango («(@item.rank)d4»)? Se è un numero fermo vale solo al rango base: l'aumento sta nel paragrafo «Heightened» */
export const persistenteColRango = (voce: Grezzo): boolean =>
    separa(descrizione(voce)).annotazioni.some(a => a.tag === 'Damage' && /\bpersistent\b|\bbleed\b/.test(a.contenuto) && /@item\.(?:rank|level)/.test(a.contenuto));

/** I danni persistenti della descrizione al rango dato: annotazioni, poi quelli scritti a parole */
export function persistentiNelTesto(voce: Grezzo, rango: number): Parte[] {
    return [...persistentiAnnotati(voce, rango), ...persistentiAParole(voce)];
}

function persistentiAnnotati(voce: Grezzo, rango: number): Parte[] {
    return separa(descrizione(voce)).annotazioni.filter(a => a.tag === 'Damage').flatMap(a => {
        const m = /^(.*)\[([a-z, ]+)\]$/.exec(a.contenuto.split('|')[0].trim());
        const categorie = m?.[2].split(',').map(s => s.trim()) ?? [];
        const tipo = categorie.find(c => !/^(?:persistent|healing|splash|precision|untyped)$/.test(c)) ?? '';
        if (!m || !persistente(categorie.includes('persistent') ? 'persistent' : null, tipo)) return [];
        // «(ceil(@item.rank/2))d6», «(@item.rank)d4 + 2», «1d6 + (2*(@item.rank-1))», «3»
        const dado = /^(.*?)d(\d+)(.*)$/.exec(m[1].replace(/\s+/g, '').replace(/^\((\d+d\d+.*)\)$/, '$1'));
        const dadi = dado ? valuta(dado[1] || '1', rango) : 0;
        const fisso = dado ? (dado[3] ? valuta(`0${dado[3]}`, rango) : 0) : valuta(m[1], rango);
        return dadi === undefined || fisso === undefined ? [] : [{ dadi, facce: dado ? Number(dado[2]) : 0, fisso, tipo, persistente: true }];
    });
}

// ---- Il paragrafo «Heightened (+N)» contro i dati di potenziamento ----

/** Dadi e numeri che il testo dice di aggiungere a ogni passo («Heightened (+1) The damage increases by 2d6»); `undefined` se il testo non parla di danni o cure */
export function aumentoNelTesto(voce: Grezzo): { intervallo: number; aumenti: string[] } | undefined {
    const html = descrizione(voce);
    const m = /<strong>\s*Heightened\s*\(\+(\d+)\)\s*<\/strong>([\s\S]*?)(?:<\/p>|<strong>|$)/.exec(html);
    if (!m) return undefined;
    const { testo, annotazioni } = separa(m[2]);
    const frase = `${pulisci(testo)} ${annotazioni.map(a => a.contenuto).join(' ')}`;
    if (!/\b(?:damage|healing|healed|heals?|Hit Points)\b/i.test(frase)) return undefined;
    return { intervallo: Number(m[1]), aumenti: [...frase.matchAll(/\d+d\d+(?:\+\d+)?/g)].map(x => x[0]) };
}

/**
 * Gli aumenti dei dati grezzi che il testo smentisce: intervallo diverso, dadi che il testo non nomina o aumento assente nei dati. Un dado del
 * testo in più non è un errore: spesso riguarda un effetto secondario (un critico, un persistente condizionale), che non è il tiro base.
 */
export function potenziamentoDiverso(voce: Grezzo): string | undefined {
    const testo = aumentoNelTesto(voce);
    const p = potenziamento(voce);
    if (!testo?.aumenti.length || !Object.keys((voce.system.damage as object | undefined) ?? {}).length) return undefined;
    // Un potenziamento a ranghi fissi che ripete i passi («Dehydrate» 3°, 5°, 7°, 9°) aumenta eccome: lo confronta il controllo a ogni rango
    if (p.type === 'fixed') return undefined;
    const dati = Object.values(p.damage ?? {}).filter(f => (formula(f)?.dadi ?? 0) > 0);
    const aumenti = testo.aumenti.join(', +');
    if (!Object.keys(p.damage ?? {}).length) return `il testo dice +${aumenti} ogni ${testo.intervallo}, i dati non aumentano il danno`;
    if (p.interval !== testo.intervallo) return `ogni ${testo.intervallo} nel testo, ogni ${p.interval} nei dati`;
    // «The piercing and cold damage each increase by 1d6»: lo stesso dado vale per più parti
    const ciascuno = /\b(?:each|both)\b|\band [\w ]+ damage increase by/i.test(descrizione(voce).slice(descrizione(voce).search(/Heightened\s*\(\+/)));
    const liberi = [...testo.aumenti];
    const smentiti = dati.filter(d => { const x = liberi.indexOf(d); if (x >= 0 && !ciascuno) liberi.splice(x, 1); return x < 0; });
    return smentiti.length ? `testo +${aumenti}; dati +${dati.join(', +')}` : undefined;
}

/**
 * «Heightened (7th) The damage increases to 9d10»: i dadi che il testo dà a un rango fisso e che i dati a quel rango non hanno. Conta solo il
 * primo «damage increases to» del paragrafo, cioè il danno iniziale: gli altri sono effetti successivi (fiamme che restano, persistente).
 */
export function ranghiFissiDiversi(voce: Grezzo): string[] {
    if (!Object.keys((voce.system.damage as object | undefined) ?? {}).length) return [];
    return [...descrizione(voce).matchAll(/<strong>\s*Heightened\s*\((\d+)(?:st|nd|rd|th)\)\s*<\/strong>([\s\S]*?)(?:<\/p>|<strong>|$)/g)].flatMap(m => {
        const rango = Number(m[1]);
        const attesi = dannoAtteso(voce, rango).map(p => `${p.dadi}d${p.facce}`);
        const mancanti = [...pulisci(separa(m[2]).testo).matchAll(/damage (?:increases|is increased) to (\d+d\d+)/gi)].slice(0, 1).map(x => x[1]).filter(d => !attesi.includes(d));
        return mancanti.length ? [`${rango}° rango: testo ${mancanti.join(', ')}, dati ${attesi.join(', ')}`] : [];
    });
}
