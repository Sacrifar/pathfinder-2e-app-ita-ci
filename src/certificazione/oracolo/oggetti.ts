/**
 * Oggetti indossati e impugnati (oracolo.md §1 «Oggetti»): penalità dell'armatura, rune fondamentali e di proprietà.
 * Fonti, lette senza il codice dell'app:
 * - Player Core (PC) p. 271 «Armor» (righe 20842-20906 del .txt): penalità di prova, di Velocità, Forza, tratto bulwark;
 *   p. 272 (righe 20942-20959): tabella dei materiali (metallo), tratti flexible e noisy; p. 282-283 tratti delle armi.
 * - GM Core (GMC) p. 224-227 rune dell'armatura, p. 236-239 rune delle armi (righe ~12735-12900 e 13665-13940).
 * - Treasure Vault Remastered (TV) p. 8: tratti ponderous e hindering.
 * - Archives of Nethys (GM Core con le errata), dove il .txt e il JSON divergono: Fortification (ID 2789), Shadow (2793),
 *   Holy (2842), Unholy (2851), Shockwave (2848), Vitalizing (2852). Regola dell'utente: decide AoN.
 * Statistiche di armi e armature, livello e uso delle rune: JSON grezzi di `equipment/` (via datiGrezzi.ts), salvo gli usi in
 * `USO_GMC`. Gli effetti delle rune di proprietà sono scritti qui dal GM Core: nei JSON le rune non hanno `system.rules`.
 */
import { caratteristicaAbilita } from './abilita';
import { grezzo } from './datiGrezzi';
import { copre, schemiColpo, type Schema } from './maschera';
import type { Arma, Armatura, Esito, RunaScelta } from './tipi';

export { schemiColpo };

// ---------------------------------------------------------------------------------------------------------------------
// Rune di proprietà

/** Effetto di una runa di proprietà sulle misure del PG a riposo */
interface Effetto {
    /** termine di danno aggiunto a ogni Colpo a segno */
    danno?: { dadi: number; facce: number; tipo: string };
    /** resistenza al tipo scelto per la runa */
    resistenza?: number;
    /** bonus d'oggetto fisso a un'abilità */
    abilita?: Record<string, number>;
    /** aumento della Forza che riduce le penalità dell'armatura */
    forzaRichiesta?: number;
}

interface DefRuna {
    effetto: Effetto;
    regola: string;
    /** l'effetto tocca le misure in un modo che l'oracolo non sa scrivere: le misure dell'oggetto non si giudicano */
    ignoto?: string;
    /**
     * Solo la forma del danno aggiunto è ignota (persistente, schizzo): non si giudicano i termini del danno, mentre
     * attacco, dadi, facce, modificatore e penalità per attacchi multipli restano giudicati (correttivo 1 della #823, R11).
     */
    ignotoDanno?: string;
    /**
     * Danno situazionale nel testo (contro immondi, non morti, empi, sacri): l'app può scriverlo come un termine in più
     * sulla riga, quindi la posizione dei termini del Colpo non è certa.
     */
    situazionale?: boolean;
}

const situ = (d: DefRuna): DefRuna => ({ ...d, situazionale: true });
const nulla = (regola: string): DefRuna => ({ effetto: {}, regola });
const danno = (dadi: number, facce: number, tipo: string, regola: string): DefRuna => ({ effetto: { danno: { dadi, facce, tipo } }, regola });
const ignota = (regola: string, ignoto: string): DefRuna => ({ effetto: {}, regola, ignoto });
const dannoIgnoto = (regola: string, ignotoDanno: string): DefRuna => ({ effetto: {}, regola, ignotoDanno });

/**
 * Rune di proprietà del GM Core, per slug del file JSON. Le rune di altri manuali non sono modellate: le misure
 * dell'oggetto che le porta non si giudicano (fuori dominio con motivo).
 */
export const RUNE: Record<string, DefRuna> = {
    // Armatura (GMC p. 226-227)
    antimagic: nulla('Antimagic (GMC p. 226): +1 di stato ai TS solo contro effetti magici, situazionale'),
    'energy-resistant': { effetto: { resistenza: 5 }, regola: 'Energy-Resistant (GMC p. 226): resistenza 5 al tipo scelto' },
    'energy-resistant-greater': { effetto: { resistenza: 10 }, regola: 'Greater Energy-Resistant (GMC p. 226): resistenza 10 al tipo scelto' },
    // Il .txt (GMC p. 226, riga 12846, prima stampa) dice 2; AoN ID 2789, con le errata, dice 1: vale AoN.
    fortification: { effetto: { forzaRichiesta: 1 }, regola: 'Fortification (GMC p. 226, errata su AoN ID 2789): la Forza che riduce le penalità sale di 1; la prova contro i critici è situazionale' },
    'fortification-greater': { effetto: { forzaRichiesta: 1 }, regola: 'Greater Fortification (GMC p. 226, AoN ID 2789): come Fortification, prova contro i critici a CD 14' },
    invisibility: nulla('Invisibility (GMC p. 226): solo un’attivazione'),
    'invisibility-greater': nulla('Greater Invisibility (GMC p. 226): solo un’attivazione'),
    raiment: nulla('Raiment (GMC p. 226): solo l’aspetto'),
    ready: nulla('Ready (GMC p. 226): tempo per indossare'),
    'ready-greater': nulla('Greater Ready (GMC p. 227): tempo per indossare'),
    shadow: { effetto: { abilita: { stealth: 1 } }, regola: 'Shadow (GMC p. 227): +1 d’oggetto a Furtività' },
    'shadow-greater': { effetto: { abilita: { stealth: 2 } }, regola: 'Greater Shadow (GMC p. 227): +2 d’oggetto a Furtività' },
    'shadow-major': { effetto: { abilita: { stealth: 3 } }, regola: 'Major Shadow (GMC p. 227): +3 d’oggetto a Furtività' },
    slick: nulla('Slick (GMC p. 227): +1 d’oggetto ad Acrobazia solo per Sfuggire e Stringersi, situazionale'),
    'slick-greater': nulla('Greater Slick (GMC p. 227): +2 solo per Sfuggire e Stringersi, situazionale'),
    'slick-major': nulla('Major Slick (GMC p. 227): +3 solo per Sfuggire e Stringersi, situazionale'),
    'size-changing': nulla('Size-Changing (GMC p. 227): solo un’attivazione'),
    winged: nulla('Winged (GMC p. 227): Velocità di volo da un’attivazione, non la Velocità a terra'),
    'winged-greater': nulla('Greater Winged (GMC p. 227): Velocità di volo, non la Velocità a terra'),
    'forgefathers-seal': ignota('Forgefather’s Seal (GMC, artefatti)', 'artefatto non modellato (resistenza al fuoco 40, penalità ignorate, +1 alla CA)'),
    // Armi (GMC p. 236-239)
    animated: nulla('Animated (GMC p. 236): solo un’attivazione'),
    astral: danno(1, 6, 'spirit', 'Astral (GMC p. 236): 1d6 spirituali in più a ogni Colpo'),
    'astral-greater': danno(1, 6, 'spirit', 'Greater Astral (GMC p. 236): 1d6 spirituali in più a ogni Colpo'),
    brilliant: situ(danno(1, 4, 'fire', 'Brilliant (GMC p. 236): 1d4 di fuoco a segno; spirituali e vitali solo contro immondi e non morti')),
    'brilliant-greater': situ(danno(1, 4, 'fire', 'Greater Brilliant (GMC p. 236): 1d4 di fuoco a segno')),
    corrosive: danno(1, 6, 'acid', 'Corrosive (GMC p. 237): 1d6 di acido a segno'),
    'corrosive-greater': danno(1, 6, 'acid', 'Greater Corrosive (GMC p. 237): 1d6 di acido a segno'),
    decaying: danno(1, 4, 'void', 'Decaying (GMC p. 237): 1d4 di vuoto a segno'),
    'decaying-greater': danno(1, 4, 'void', 'Greater Decaying (GMC p. 237): 1d4 di vuoto a segno'),
    extending: nulla('Extending (GMC p. 237): solo un’attivazione'),
    'extending-greater': nulla('Greater Extending (GMC p. 237): solo un’attivazione'),
    fearsome: nulla('Fearsome (GMC p. 237): solo sul critico'),
    'fearsome-greater': nulla('Greater Fearsome (GMC p. 237): solo sul critico'),
    flaming: danno(1, 6, 'fire', 'Flaming (GMC p. 237): 1d6 di fuoco a segno (il persistente solo sul critico)'),
    'flaming-greater': danno(1, 6, 'fire', 'Greater Flaming (GMC p. 237): 1d6 di fuoco a segno'),
    frost: danno(1, 6, 'cold', 'Frost (GMC p. 237): 1d6 di freddo a segno'),
    'frost-greater': danno(1, 6, 'cold', 'Greater Frost (GMC p. 238): 1d6 di freddo a segno'),
    'ghost-touch': nulla('Ghost Touch (GMC p. 238): solo contro gli incorporei'),
    grievous: nulla('Grievous (GMC p. 238): solo sul critico'),
    holy: situ(danno(1, 4, 'spirit', 'Holy (GMC p. 238): 1d4 spirituali a segno (2d4 contro un bersaglio empio, situazionale)')),
    keen: nulla('Keen (GMC p. 238): solo sul critico'),
    quickstrike: nulla('Quickstrike (GMC p. 238): un’azione in più, nessun numero misurato'),
    returning: nulla('Returning (GMC p. 238): l’arma torna in mano'),
    shifting: nulla('Shifting (GMC p. 238): solo un’attivazione'),
    shock: danno(1, 6, 'electricity', 'Shock (GMC p. 238-239): 1d6 di elettricità a segno'),
    'shock-greater': danno(1, 6, 'electricity', 'Greater Shock (GMC p. 239): 1d6 di elettricità a segno'),
    unholy: situ(danno(1, 4, 'spirit', 'Unholy (GMC p. 239): 1d4 spirituali a segno (2d4 contro un bersaglio sacro, situazionale)')),
    shockwave: dannoIgnoto('Shockwave (GMC p. 239)', 'danni da schizzo pari ai dadi dell’arma: la forma della riga non è definita dal banco'),
    'spell-reservoir': nulla('Spell Reservoir (GMC p. 239): solo un’attivazione'),
    thundering: danno(1, 6, 'sonic', 'Thundering (GMC p. 239): 1d6 sonori a segno'),
    'thundering-greater': danno(1, 6, 'sonic', 'Greater Thundering (GMC p. 239): 1d6 sonori a segno'),
    vitalizing: situ(nulla('Vitalizing (GMC p. 239): solo contro i non morti, situazionale')),
    'vitalizing-greater': situ(nulla('Greater Vitalizing (GMC p. 239): solo contro i non morti, situazionale')),
    vorpal: nulla('Vorpal (GMC p. 239): solo sul critico'),
    wounding: dannoIgnoto('Wounding (GMC p. 239)', '1d6 sanguinamento persistente a segno: la forma della riga non è definita dal banco'),
};

/**
 * Usi del GM Core dove il JSON di Foundry dice altro (correttivo 1 della #823, R2, R4, R9), per famiglia della runa.
 * Ogni voce è verificata sul .txt e su AoN (GM Core con le errata):
 * - Shadow (GMC p. 227, riga 12988; AoN ID 2793): armatura leggera o media; il «non di metallo» del JSON è del vecchio
 *   Core Rulebook (AoN ID 288).
 * - Holy (GMC p. 238; AoN ID 2842): arma che non è unholy; Unholy (GMC p. 239; AoN ID 2851): arma che non è holy. Il JSON
 *   scrive `weapon-wo-holy-rune` sulla runa holy stessa, che così si escluderebbe da sola.
 * - Shockwave (GMC p. 239; AoN ID 2848): arma contundente da mischia (il JSON non dice «da mischia»).
 * - Vitalizing (GMC p. 239; AoN ID 2852): qualsiasi arma, una sola riga d'uso per i due gradi (il JSON dà al grado
 *   superiore solo le armi da mischia).
 */
const USO_GMC: Record<string, string> = {
    shadow: 'lm-armor',
    holy: 'weapon-not-unholy',
    unholy: 'weapon-not-holy',
    shockwave: 'bludgeoning-melee-weapon',
    vitalizing: 'a-weapon',
};

const GRADI = ['lesser', 'minor', 'moderate', 'greater', 'major', 'true', 'supreme'];
const ENERGIE = ['acid', 'cold', 'electricity', 'fire'];

/**
 * Slug della runa nella forma del nome di file del JSON (`flaming-greater`). Accetta anche la forma delle rune di Foundry
 * (`greaterFlaming`, `greaterFireResistant`), con il tipo dell'energia per energy-resistant.
 */
export function normalizzaRuna(r: string | RunaScelta): RunaScelta {
    const { slug, tipo } = typeof r === 'string' ? { slug: r, tipo: undefined } : r;
    const parole = slug.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().split(/[-_\s]+/).filter(Boolean);
    const grado = GRADI.includes(parole[0]) ? parole.shift()! : undefined;
    let nome = parole.join('-');
    let energia = tipo;
    const resistente = /^(acid|cold|electricity|fire)-resistant$/.exec(nome);
    if (resistente) { nome = 'energy-resistant'; energia = resistente[1]; }
    const tutto = grado ? `${nome}-${grado}` : nome;
    return energia ? { slug: tutto, tipo: energia } : { slug: tutto };
}

const famiglia = (slug: string) => slug.replace(new RegExp(`-(${GRADI.join('|')})$`), '');

const haTratto = (tratti: string[], nome: string) => tratti.some(t => t === nome || t.startsWith(nome + '-'));

/** Metallo dell'armatura (PC p. 272, tabella dei materiali); `undefined` se il gruppo non lo dice */
const METALLO_PC = ['breastplate', 'chain-mail', 'chain-shirt', 'full-plate', 'half-plate', 'scale-mail', 'splint-mail'];
function metallo(a: Armatura): boolean | undefined {
    if (a.slug && METALLO_PC.includes(a.slug)) return true;
    if (a.gruppo === 'chain' || a.gruppo === 'plate') return true;
    if (a.gruppo === 'leather' || a.gruppo === 'cloth') return false;
    return undefined;
}

/** Armi da mischia: un Colpo in mischia o un'arma da mischia lanciata (tratto thrown con l'incremento, PC p. 283) */
const mischia = (a: Arma) => !a.distanza || a.tratti.some(t => /^thrown-\d+/.test(t));

function tipiDanno(a: Arma): string[] {
    const versatili: Record<string, string> = { b: 'bludgeoning', p: 'piercing', s: 'slashing' };
    const alt = a.tratti.flatMap(t => { const m = /^versatile-([bps])$/.exec(t); return m ? [versatili[m[1]]] : []; });
    return [...(a.tipoDanno ? [a.tipoDanno] : []), ...alt];
}

type Oggetto = { arma: Arma; rune: RunaScelta[] } | { armatura: Armatura; rune: RunaScelta[] };

/**
 * La runa si può incidere sull'oggetto? Dall'uso del JSON (`etched-onto-…`) o da `USO_GMC`, come il testo del GM Core.
 * `undefined` se l'uso non è fra quelli che l'oracolo sa leggere.
 */
function applicabile(uso: string, o: Oggetto): boolean | undefined {
    const u = uso.replace(/^etched-onto-/, '');
    if ('arma' in o) {
        const a = o.arma;
        const tipi = tipiDanno(a);
        const altra = (s: string) => o.rune.some(r => normalizzaRuna(r).slug === s);
        switch (u) {
            case 'a-weapon': return true;
            case 'melee-weapon': return mischia(a);
            case 'thrown-weapon': return haTratto(a.tratti, 'thrown');
            case 'piercing-or-slashing-melee-weapon': return mischia(a) && (tipi.includes('piercing') || tipi.includes('slashing'));
            case 'piercing-or-slashing-weapon': return tipi.includes('piercing') || tipi.includes('slashing');
            case 'slashing-melee-weapon': return mischia(a) && tipi.includes('slashing');
            case 'bludgeoning-weapon': return tipi.includes('bludgeoning');
            case 'bludgeoning-melee-weapon': return mischia(a) && tipi.includes('bludgeoning');
            case 'weapon-not-unholy': return !altra('unholy');
            case 'weapon-not-holy': return !altra('holy');
            default: return /armor|shield/.test(u) ? false : undefined;
        }
    }
    const c = o.armatura.categoria;
    switch (u) {
        case 'armor': return true;
        case 'light-armor': return c === 'light';
        case 'heavy-armor': return c === 'heavy';
        case 'lm-armor': return c === 'light' || c === 'medium';
        case 'med-heavy-armor': return c === 'medium' || c === 'heavy';
        case 'lm-nonmetal-armor': {
            if (c !== 'light' && c !== 'medium') return false;
            const m = metallo(o.armatura);
            return m === undefined ? undefined : !m;
        }
        default: return /weapon|shield/.test(u) ? false : undefined;
    }
}

interface Valutata {
    indice: number;
    scelta: RunaScelta;
    /** chiave del «vale solo la più alta»: famiglia (e tipo per energy-resistant) */
    famiglia: string;
    livello: number;
    def?: DefRuna;
    /** perché l'oracolo non sa giudicarne l'effetto */
    ignoto?: string;
    /** perché l'oracolo non sa scriverne il danno aggiunto (il resto del Colpo resta giudicato) */
    ignotoDanno?: string;
    /** perché non agisce mai su questo oggetto */
    inapplicabile?: string;
}

function valuta(o: Oggetto): Valutata[] {
    const slugs = o.rune.map(r => normalizzaRuna(r).slug);
    return o.rune.map((grezza, indice) => {
        const scelta = normalizzaRuna(grezza);
        const j = grezzo('equipment', scelta.slug);
        const fam = famiglia(scelta.slug);
        const base = { indice, scelta, famiglia: fam + (scelta.tipo ? ':' + scelta.tipo : ''), livello: j?.system.level?.value ?? 0 };
        if (!j) return { ...base, ignoto: `runa ${scelta.slug} senza JSON` };
        // Holy e unholy insieme: il GM Core non permette di incidere l'una sull'arma che ha l'altra, e non dice quale agisce.
        if ((fam === 'holy' || fam === 'unholy') && slugs.includes('holy') && slugs.includes('unholy')) {
            return { ...base, ignoto: 'holy e unholy sulla stessa arma: il GM Core (p. 238-239) non permette di inciderle insieme' };
        }
        const uso = USO_GMC[fam] ?? (j.system.usage as { value?: string } | undefined)?.value ?? '';
        const ok = applicabile(uso, o);
        if (ok === undefined) return { ...base, ignoto: `uso della runa ${scelta.slug} non leggibile (${uso})` };
        if (!ok) return { ...base, inapplicabile: `${scelta.slug} non si incide su questo oggetto (${uso})` };
        const def = RUNE[scelta.slug];
        if (!def) return { ...base, ignoto: `runa ${scelta.slug} non modellata (non è del GM Core)` };
        if (def.ignoto) return { ...base, def, ignoto: `${scelta.slug}: ${def.ignoto}` };
        if (def.ignotoDanno) return { ...base, def, ignotoDanno: `${scelta.slug}: ${def.ignotoDanno}` };
        if (def.effetto.resistenza && !(scelta.tipo && ENERGIE.includes(scelta.tipo))) return { ...base, def, ignoto: `${scelta.slug} senza il tipo d’energia scelto` };
        return { ...base, def };
    });
}

function combinazioni<T>(lista: T[], k: number): T[][] {
    if (k === 0) return [[]];
    if (k >= lista.length) return [lista];
    const [primo, ...resto] = lista;
    return [...combinazioni(resto, k - 1).map(c => [primo, ...c]), ...combinazioni(resto, k)];
}

/**
 * Gli insiemi di rune che possono essere attive (GMC p. 224: tante rune di proprietà quanto il valore del potenziamento; p. 225:
 * oltre il limite le rune restano dormienti, e di più incisioni della stessa runa vale solo quella di livello più alto).
 * Entro il limite l'insieme è uno solo; oltre, il manuale non dice quali restano attive: un insieme per ogni scelta.
 * Contano tutte le rune incise, anche quelle che su questo oggetto non agiscono.
 */
function insiemiAttivi(valutate: Valutata[], potenza: number): Valutata[][] {
    const scelte = valutate.length <= potenza ? [valutate] : combinazioni(valutate, Math.max(0, potenza));
    return scelte.map(s => {
        const vive = s.filter(v => !v.inapplicabile);
        const migliore = new Map<string, Valutata>();
        for (const v of vive) {
            const m = migliore.get(v.famiglia);
            if (!m || v.livello > m.livello) migliore.set(v.famiglia, v);
        }
        return [...migliore.values()].sort((a, b) => a.indice - b.indice);
    });
}

// ---------------------------------------------------------------------------------------------------------------------
// Penalità dell'armatura (PC p. 271)

/** La Forza del PG basta: modificatore pari o superiore a quello dell'armatura (più l'aumento di Fortification) */
export const forzaSufficiente = (a: Armatura, forza: number, aumento = 0) => a.forza !== null && forza >= a.forza + aumento;

/**
 * Penalità di prova su una prova di abilità (PC p. 271, righe 20842-20849): sulle prove di abilità di Forza e Destrezza,
 * non su quelle con il tratto attacco; la Forza sufficiente la toglie. Flexible: non su Acrobazia e Atletica; Noisy: su
 * Furtività anche con la Forza sufficiente (PC p. 272, righe 20954-20959).
 */
export function penalitaProva(a: Armatura, abilita: string, forza: number, o: { attacco?: boolean; aumentoForza?: number } = {}): number {
    const car = caratteristicaAbilita(abilita);
    if (!a.penalitaProva || (car !== 'str' && car !== 'dex') || o.attacco) return 0;
    if (a.tratti.includes('flexible') && (abilita === 'acrobatics' || abilita === 'athletics')) return 0;
    if (forzaSufficiente(a, forza, o.aumentoForza) && !(a.tratti.includes('noisy') && abilita === 'stealth')) return 0;
    return a.penalitaProva;
}

/**
 * Penalità di Velocità (PC p. 271, «Speed Penalty» e «Strength»): con la Forza sufficiente cala di 5 piedi (−10 → −5,
 * −5 → nessuna). La Velocità non scende sotto 5 piedi.
 */
export function penalitaVelocita(a: Armatura, forza: number, aumento = 0): number {
    const p = a.penalitaVelocita;
    const ridotta = p < 0 && forzaSufficiente(a, forza, aumento) ? Math.min(0, p + 5) : p;
    // Hindering (TV Remastered p. 8, righe 396-397 e seguito a 353-357): −5 piedi a tutte le Velocità, in più della penalità
    // dell'armatura, anche quando la Forza la riduce.
    return ridotta + (a.tratti.includes('hindering') ? -5 : 0);
}

/** Ponderous (TV p. 8): −1 all'iniziativa; senza la Forza richiesta, la penalità di prova se è peggiore */
export function penalitaIniziativa(a: Armatura, forza: number, aumento = 0): number {
    if (!a.tratti.includes('ponderous')) return 0;
    return forzaSufficiente(a, forza, aumento) ? -1 : Math.min(-1, a.penalitaProva);
}

// ---------------------------------------------------------------------------------------------------------------------
// Effetti sulle misure

export interface Ritocco { valore: number; regola: string }
export interface Ignote { schemi: Schema[]; motivo: string }

/** Effetto di un insieme di rune attive */
export interface Insieme {
    /** variazioni di chiavi già calcolate (abilità, Velocità, iniziativa) */
    ritocchi: Record<string, Ritocco>;
    /** chiavi nuove con il loro valore (resistenze, termini di danno) */
    nuove: Record<string, Ritocco>;
    ignote?: Ignote;
}

/**
 * Chiave che, se l'app la produce, vale 0: l'effetto di una runa incisa che non agisce mai. Con `daIndice`, solo i termini
 * `<prefisso><n><suffisso>` con n da quell'indice in su (un secondo grado della stessa runa, che non si somma).
 */
export interface Dormiente { chiave?: string; prefisso?: string; suffisso?: string; daIndice?: number; regola: string }

export interface Strato { insiemi: Insieme[]; dormienti: Dormiente[] }

export const SCHEMI_ARMATURA: Schema[] = ['ac', 'fortitude', 'reflex', 'will', 'perception', 'initiative', 'speed', 'skill:*', 'resistance:*'];
/** Chiavi del danno aggiunto di un Colpo: i termini e le chiavi che dipendono da come la riga li scrive */
export const schemiDannoAggiunto = (id: string): Schema[] =>
    [`componente:${id}:*`, `tipo:${id}:*`, `soloExtra:${id}`, `precisione:${id}`, `primaDelMinimo:${id}`];

const OLTRE = 'oltre il limite delle rune di proprietà il GM Core (p. 224-225) non dice quale resta attiva';

/**
 * Strato dell'armatura sulle misure: penalità (con la Forza e Fortification), Shadow, resistenze. `abilita` sono gli slug
 * delle abilità misurate; `velocita` la Velocità senza armatura.
 */
export function stratoArmatura(a: Armatura, forza: number, abilita: string[], velocita: number): Strato {
    const o: Oggetto = { armatura: a, rune: a.rune ?? [] };
    const valutate = valuta(o);
    const insiemi = insiemiAttivi(valutate, a.potenza ?? 0).map((attive): Insieme => {
        const ritocchi: Record<string, Ritocco> = {};
        const nuove: Record<string, Ritocco> = {};
        const aumento = attive.reduce((n, v) => n + (v.def?.effetto.forzaRichiesta ?? 0), 0);
        const conFort = aumento ? ` (Forza richiesta +${aumento} da Fortification, AoN ID 2789)` : '';
        for (const ab of abilita) {
            const p = penalitaProva(a, ab, forza, { aumentoForza: aumento });
            if (p) ritocchi['skill:' + ab] = { valore: p, regola: `penalità di prova dell’armatura ${p} (PC p. 271)${conFort}` };
        }
        const pv = penalitaVelocita(a, forza, aumento);
        if (pv) {
            const dopo = Math.max(5, velocita + pv);
            ritocchi.speed = { valore: dopo - velocita, regola: `penalità di Velocità ${pv} piedi, minimo 5 (PC p. 271${a.tratti.includes('hindering') ? '; hindering TV p. 8' : ''})${conFort}` };
        }
        const pi = penalitaIniziativa(a, forza, aumento);
        if (pi) ritocchi.initiative = { valore: pi, regola: `Ponderous ${pi} all’iniziativa (TV p. 8)` };
        for (const v of attive) {
            const e = v.def?.effetto;
            for (const [ab, n] of Object.entries(e?.abilita ?? {})) {
                const prima = ritocchi['skill:' + ab];
                ritocchi['skill:' + ab] = { valore: (prima?.valore ?? 0) + n, regola: [prima?.regola, v.def!.regola].filter(Boolean).join('; ') };
            }
            if (e?.resistenza && v.scelta.tipo) {
                const k = 'resistance:' + v.scelta.tipo;
                if ((nuove[k]?.valore ?? 0) < e.resistenza) nuove[k] = { valore: e.resistenza, regola: v.def!.regola };
            }
        }
        const motivi = [a.ignoto, ...attive.map(v => v.ignoto)].filter((x): x is string => !!x);
        return { ritocchi, nuove, ignote: motivi.length ? { schemi: SCHEMI_ARMATURA, motivo: motivi.join('; ') } : undefined };
    });
    const dormienti: Dormiente[] = [];
    // Con un effetto sconosciuto possibile nessuna resistenza si può dire assente.
    if (insiemi.some(s => s.ignote?.schemi === SCHEMI_ARMATURA)) return { insiemi, dormienti };
    const prodotte = new Set(insiemi.flatMap(s => Object.keys(s.nuove)));
    for (const v of valutate) {
        if (!v.def?.effetto.resistenza || !v.scelta.tipo || v.ignoto) continue;
        const k = 'resistance:' + v.scelta.tipo;
        if (!prodotte.has(k)) dormienti.push({ chiave: k, regola: `${v.scelta.slug} non agisce: ${v.inapplicabile ?? 'oltre il limite delle rune di proprietà (GMC p. 224-225), dormiente'}` });
    }
    return { insiemi, dormienti };
}

/** Termine di danno come lo scrive la riga del Colpo nella misura del banco (`+1d6fire`) */
export const termine = (d: { dadi: number; facce: number; tipo: string }) => `+${d.dadi}d${d.facce}${d.tipo}`;

const DORME = 'oltre il limite delle rune di proprietà (GMC p. 224-225), dormiente';

/**
 * Strato di un'arma: termini di danno delle rune di proprietà attive. Il termine di una runa si giudica all'indice 0 solo
 * quando è l'unico termine aggiunto della riga; `arma.altriTermini` (danno extra personalizzato, precisione) toglie i
 * termini dal confronto, perché sposterebbero l'indice (correttivo 1 della #823, B1).
 */
export function stratoArma(id: string, arma: Arma): Strato {
    const altri = arma.altriTermini ? { schemi: [`componente:${id}:*`], motivo: `altri termini di danno sul Colpo: ${arma.altriTermini}` } : undefined;
    if (!arma.rune) return { insiemi: [{ ritocchi: {}, nuove: {}, ignote: arma.ignoto ? { schemi: schemiColpo(id), motivo: arma.ignoto } : altri }], dormienti: [] };
    const valutate = valuta({ arma, rune: arma.rune });
    const attiviTermini = new Set<string>();
    let sconosciuto = false;
    const insiemi = insiemiAttivi(valutate, arma.potenza ?? 0).map((attive): Insieme => {
        const nuove: Record<string, Ritocco> = {};
        const termini = attive.flatMap(v => v.def?.effetto.danno && !v.ignoto ? [{ t: termine(v.def.effetto.danno), regola: v.def.regola }] : []);
        for (const x of termini) attiviTermini.add(x.t);
        const motivi = [arma.ignoto, ...attive.map(v => v.ignoto)].filter((x): x is string => !!x);
        if (motivi.length) {
            sconosciuto = true;
            return { ritocchi: {}, nuove, ignote: { schemi: schemiColpo(id), motivo: motivi.join('; ') } };
        }
        // Wounding, shockwave: si sa che aggiungono danno, non come la riga lo scrive. Attacco, dadi e modificatore restano.
        const motiviDanno = attive.flatMap(v => v.ignotoDanno ? [v.ignotoDanno] : []);
        if (motiviDanno.length) {
            sconosciuto = true;
            return { ritocchi: {}, nuove, ignote: { schemi: schemiDannoAggiunto(id), motivo: motiviDanno.join('; ') } };
        }
        if (altri) return { ritocchi: {}, nuove, ignote: altri };
        // Un danno situazionale possibile (holy, brilliant, vitalizing) può aggiungere un termine: posizioni non certe.
        const situazionale = attive.some(v => v.def?.situazionale);
        if (termini.length === 1 && !situazionale) nuove[`componente:${id}:0:${termini[0].t}`] = { valore: 1, regola: termini[0].regola };
        const ignote = termini.length > 1 || situazionale
            ? { schemi: [`componente:${id}:*`], motivo: situazionale
                ? 'runa con danno situazionale: la posizione dei termini sulla riga è dell’app'
                : 'più termini di danno aggiunti: il loro ordine sulla riga è dell’app' }
            : undefined;
        return { ritocchi: {}, nuove, ignote };
    });
    // Con un effetto sconosciuto possibile nessun termine si può dire assente. Neppure con `altriTermini`: un termine uguale
    // a quello di una runa dormiente può venire dal danno personalizzato (correttivo 2 della #823, B1 di Codex).
    const dormienti: Dormiente[] = [];
    if (sconosciuto || altri) return { insiemi, dormienti };
    for (const v of valutate) {
        const d = v.def?.effetto.danno;
        if (!d || v.ignoto || attiviTermini.has(termine(d))) continue;
        dormienti.push({ prefisso: `componente:${id}:`, suffisso: ':' + termine(d), regola: `${v.scelta.slug} non agisce: ${v.inapplicabile ?? DORME}` });
    }
    // Due incisioni con lo stesso termine (flaming e flaming greater): ne agisce una sola (GMC p. 225, «vale la più alta»).
    // Quando ogni insieme dà proprio quel termine come unico, un secondo termine uguale più avanti nella riga è uno scarto
    // (R10); se gli insiemi non concordano, l'ordine è incerto e non si dice nulla.
    const unico = insiemi.map(s => s.ignote ? undefined : Object.keys(s.nuove).find(k => k.startsWith(`componente:${id}:0:`)));
    const k0 = unico[0];
    if (k0 && unico.every(k => k === k0)) {
        const t = k0.slice(`componente:${id}:0:`.length);
        const stesse = valutate.filter(v => v.def?.effetto.danno && !v.ignoto && termine(v.def.effetto.danno) === t);
        if (stesse.length > 1) {
            dormienti.push({ prefisso: `componente:${id}:`, suffisso: ':' + t, daIndice: 1,
                regola: `${stesse.map(v => v.scelta.slug).join(' e ')}: agisce solo la più alta (GMC p. 225), il secondo termine è uno scarto` });
        }
    }
    return { insiemi, dormienti };
}

/**
 * Applica uno strato agli esiti: una chiave vale se tutti gli insiemi possibili danno lo stesso numero, altrimenti è fuori
 * dominio (non si sa quale runa agisce). Le chiavi ignote di qualsiasi insieme sono fuori dominio.
 */
export function applicaStrato(e: Record<string, Esito>, s: Strato): Ignote[] {
    const chiavi = new Set(s.insiemi.flatMap(x => [...Object.keys(x.ritocchi), ...Object.keys(x.nuove)]));
    for (const k of chiavi) {
        const base = e[k];
        if (base && base.tipo !== 'giudicata') continue;
        const valori = s.insiemi.map(x => {
            const r = x.ritocchi[k];
            if (r) return base ? { valore: base.valore + r.valore, regola: `${base.regola}; ${r.regola}` } : undefined;
            const n = x.nuove[k];
            if (n) return { valore: n.valore, regola: n.regola };
            return base ? { valore: base.valore, regola: base.regola } : null;
        });
        if (valori.every(v => v === null)) continue;
        const primo = valori[0];
        e[k] = primo && valori.every(v => v && v.valore === primo.valore)
            ? { tipo: 'giudicata', valore: primo.valore, regola: primo.regola }
            : { tipo: 'fuori dominio', motivo: valori.includes(undefined) ? 'misura senza base' : OLTRE };
    }
    const ignote = s.insiemi.flatMap(x => x.ignote ? [x.ignote] : []);
    for (const ig of ignote) for (const k of Object.keys(e)) if (copre(ig.schemi, k)) e[k] = { tipo: 'fuori dominio', motivo: ig.motivo };
    return ignote;
}

export function dormienteCopre(d: Dormiente, k: string): boolean {
    if (d.chiave !== undefined) return d.chiave === k;
    const p = d.prefisso ?? '';
    const s = d.suffisso ?? '';
    if (!k.startsWith(p) || !k.endsWith(s) || k.length < p.length + s.length) return false;
    if (d.daIndice === undefined) return true;
    const mezzo = k.slice(p.length, k.length - s.length);
    return /^\d+$/.test(mezzo) && Number(mezzo) >= d.daIndice;
}

// ---------------------------------------------------------------------------------------------------------------------
// Costruttori dai JSON grezzi: l'adattatore passa lo slug dell'oggetto e le rune scelte, l'oracolo legge il resto.

const TRATTI_ARMATURA = ['flexible', 'noisy', 'ponderous', 'hindering', 'bulwark', 'comfort', 'laminar', 'entrench-melee',
    'entrench-ranged', 'aquadynamic', 'adjusted'];

/** Armatura dal JSON di `equipment/<slug>.json`, con le rune scelte dal giocatore */
export function armaturaDaiDati(slug: string, r: { potenza?: number; resilienza?: number; rune?: Array<string | RunaScelta> } = {}): Armatura {
    const j = grezzo('equipment', slug);
    if (!j || j.type !== 'armor') throw new Error(`armatura ${slug} assente dai JSON grezzi`);
    const s = j.system as Record<string, unknown>;
    const categoria = s.category as Armatura['categoria'];
    const tratti = j.system.traits?.value ?? [];
    const strane = tratti.filter(t => !TRATTI_ARMATURA.includes(t));
    const motivi = [
        !['unarmored', 'light', 'medium', 'heavy'].includes(categoria) ? `categoria ${String(s.category)} non modellata` : undefined,
        j.system.rules?.length ? 'armatura con regole proprie (system.rules)' : undefined,
        strane.length ? 'tratti non modellati: ' + strane.join(', ') : undefined,
    ].filter(Boolean);
    return {
        slug, categoria, bonus: Number(s.acBonus ?? 0), limiteDes: Number(s.dexCap ?? 99),
        penalitaProva: Number(s.checkPenalty ?? 0), penalitaVelocita: Number(s.speedPenalty ?? 0),
        forza: s.strength === null || s.strength === undefined ? null : Number(s.strength),
        tratti, gruppo: (s.group as string | null) ?? undefined,
        potenza: r.potenza ?? 0, resilienza: r.resilienza ?? 0, rune: (r.rune ?? []).map(normalizzaRuna),
        ...(motivi.length ? { ignoto: motivi.join('; ') } : {}),
    };
}

/** PC 272 e Treasure Vault 8. La soglia è nella tabella della classe, non nel livello del file Foundry. */
export function specializzazioneArmatura(a: Armatura, livello: number, situazioni: readonly { source: string; from: number }[]) {
    if (a.categoria !== 'medium' && a.categoria !== 'heavy') return;
    if (!situazioni.some(s => s.source === 'armor-expertise' && livello >= s.from)) return;
    const gruppi: Record<string, [string, number, number]> = {
        chain: ['critical-hits', 4, 6], composite: ['piercing', 1, 2], leather: ['bludgeoning', 1, 2],
        plate: ['slashing', 1, 2], skeletal: ['precision', 3, 5],
    };
    const effetto = gruppi[a.gruppo ?? ''];
    if (!effetto) return;
    const [tipo, media, pesante] = effetto;
    return { chiave: 'resistance:' + tipo, valore: (a.categoria === 'medium' ? media : pesante) + (a.potenza ?? 0) };
}

/** Tratti delle armi letti dall'oracolo: modellati (agile, finesse, thrown, propulsive, two-hand) o senza effetto a riposo */
const TRATTI_ARMA = ['agile', 'finesse', 'thrown', 'propulsive', 'two-hand', 'deadly', 'fatal', 'volley', 'backstabber', 'backswing',
    'forceful', 'sweep', 'twin', 'parry', 'reach', 'trip', 'disarm', 'shove', 'grapple', 'ranged-trip', 'versatile', 'nonlethal',
    'unarmed', 'free-hand', 'attached', 'concealable', 'monk', 'jousting'];

/** Arma dal JSON di `equipment/<slug>.json`. `distanza` per il Colpo lanciato di un'arma da mischia con thrown. */
export function armaDaiDati(slug: string, r: { potenza?: number; colpo?: number; rune?: Array<string | RunaScelta>; dueMani?: boolean; distanza?: boolean } = {}): Arma {
    const j = grezzo('equipment', slug);
    if (!j || j.type !== 'weapon') throw new Error(`arma ${slug} assente dai JSON grezzi`);
    const s = j.system as Record<string, unknown>;
    const d = s.damage as { dice?: number; die?: string; damageType?: string } | undefined;
    const tratti = j.system.traits?.value ?? [];
    const strani = tratti.filter(t => !TRATTI_ARMA.some(n => t === n || t.startsWith(n + '-')));
    const motivi = [
        !['simple', 'martial', 'advanced', 'unarmed'].includes(String(s.category)) ? `categoria ${String(s.category)} non modellata` : undefined,
        j.system.rules?.length ? 'arma con regole proprie (system.rules)' : undefined,
        (d?.dice ?? 1) !== 1 ? 'più di un dado di base' : undefined,
        strani.length ? 'tratti non modellati: ' + strani.join(', ') : undefined,
    ].filter(Boolean);
    const daMischiaLanciata = tratti.some(t => /^thrown-\d+/.test(t));
    // Danno senza dado (cerbottana, 1 perforante: PC p. 281, riga 21551, tabella delle armi a distanza): il JSON lo scrive come
    // `dice: 1` con `die` vuoto. È una base fissa, non l'assenza di danno (correttivo 1 della #823, R3).
    const facce = /^d(\d+)$/.exec(d?.die ?? '')?.[1];
    const fisso = !facce && d?.dice ? d.dice : undefined;
    return {
        nome: slug, categoria: s.category as Arma['categoria'], dado: Number(facce ?? 0), ...(fisso ? { fisso } : {}),
        tratti, tipoDanno: d?.damageType, distanza: r.distanza ?? (s.range !== null && s.range !== undefined && !daMischiaLanciata),
        potenza: r.potenza ?? 0, colpo: r.colpo ?? 0, dueMani: r.dueMani, rune: (r.rune ?? []).map(normalizzaRuna),
        ...(typeof s.group === 'string' ? { gruppo: s.group } : {}),
        ...(typeof s.baseItem === 'string' && s.baseItem ? { base: s.baseItem } : {}),
        ...(motivi.length ? { ignoto: motivi.join('; ') } : {}),
    };
}

/**
 * Runa holy o unholy che può agire sull'arma (incisa, incidibile, con potenziamento almeno 1). Chi ha la santificazione
 * opposta è Indebolito 2 mentre porta o impugna l'arma (GMC p. 238-239, righe 13822 e 13876; AoN ID 2842 e 2851).
 */
export function runeSantificate(arma: Arma): string[] {
    if (!arma.rune?.length || (arma.potenza ?? 0) < 1) return [];
    return valuta({ arma, rune: arma.rune }).flatMap(v => {
        const fam = famiglia(v.scelta.slug);
        return (fam === 'holy' || fam === 'unholy') && !v.inapplicabile ? [fam] : [];
    });
}

/** Dado a due mani del tratto two-hand (PC p. 283): vale per tutti i dadi dell'arma */
export function dadoDueMani(a: Arma): number | undefined {
    const m = a.tratti.map(t => /^two-hand-d(\d+)$/.exec(t)).find(Boolean);
    return m ? Number(m[1]) : undefined;
}

/** PC 113, 276 e 283. Deadly Simplicity migliora il dado base una volta.
 * La presa a due mani lo sostituisce col valore del tratto. */
export function facceConPresa(a: Arma, semplicita: boolean, predilette: readonly string[] = []) {
    const presa = a.dueMani && dadoDueMani(a);
    if (presa) return presa;
    if (!semplicita || !a.dado || !predilette.includes(a.base ?? a.nome)) return a.dado;
    if (a.categoria === 'unarmed') return Math.max(6, a.dado);
    return a.categoria === 'simple' ? Math.min(12, a.dado + 2) : a.dado;
}
