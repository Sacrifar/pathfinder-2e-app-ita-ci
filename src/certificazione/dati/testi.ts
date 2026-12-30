/**
 * Confronto fra la descrizione inglese di Foundry e la sua traduzione italiana: stessi numeri, dadi, distanze, durate, CD, gradi di
 * successo, annotazioni e struttura. Solo funzioni pure sul testo: niente loader, niente funzioni dell'app. Le conversioni (5 ft = 1,5 m,
 * 1 miglio = 1,5 km) sono riscritte qui dal glossario, così un errore dell'app non si ripete nel controllo.
 */

/** Un'annotazione di Foundry nel testo: `@Tag[contenuto]{etichetta}` oppure `[[/comando]]{etichetta}` */
export interface Annotazione { tag: string; contenuto: string; etichetta?: string }

/** Separa il testo dalle annotazioni (parentesi per profondità: `@Damage[(1[splash])[cold]]`). L'etichetta di un collegamento resta nel testo: è ciò che si legge */
export function separa(html: string): { testo: string; annotazioni: Annotazione[] } {
    const annotazioni: Annotazione[] = [];
    let testo = '';
    let i = 0;
    while (i < html.length) {
        const apre = /@(\w+)\[|\[\[/.exec(html.slice(i));
        if (!apre) { testo += html.slice(i); break; }
        testo += html.slice(i, i + apre.index);
        i += apre.index;
        let livello = apre[1] ? 1 : 2;
        i += apre[0].length;
        const da = i;
        for (; i < html.length && livello > 0; i++) {
            if (html[i] === '[') livello++;
            else if (html[i] === ']') livello--;
        }
        const contenuto = html.slice(da, i - (apre[1] ? 1 : 2));
        const etichetta = /^\{([^}]*)\}/.exec(html.slice(i));
        if (etichetta) i += etichetta[0].length;
        annotazioni.push({ tag: apre[1] ?? 'tiro', contenuto, ...(etichetta ? { etichetta: etichetta[1] } : {}) });
        testo += apre[1] === 'UUID' && etichetta ? etichetta[1] : ' ¤ ';
    }
    return { testo, annotazioni };
}

/** Testo senza tag HTML né entità, con gli spazi normalizzati */
export function pulisci(html: string): string {
    return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0|\u202f/g, ' ').replace(/&ndash;|&minus;|[–−]/g, '-').replace(/&times;/g, '×')
        .replace(/&(?:rsquo|lsquo);|[’‘]/g, "'").replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();
}

// ---- Numeri con la loro unità ----

const PAROLE_EN: Record<string, number> = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5, 'half a': 0.5, 'half an': 0.5, 'a quarter': 0.25, quarter: 0.25 };
const PAROLE_IT: Record<string, number> = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, mezzo: 0.5, mezza: 0.5 };

const frazione = (s: string): number | undefined => {
    const m = /^(?:(\d+)[- ])?(\d+)\/(\d+)$/.exec(s);
    return m ? Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]) : undefined;
};
/** Inglese: la virgola è delle migliaia, il punto dei decimali */
const valoreEn = (s: string): number => PAROLE_EN[s.toLowerCase()] ?? frazione(s) ?? Number(s.replace(/,/g, ''));
/** Italiano: la virgola è dei decimali, il punto delle migliaia (solo davanti a tre cifre) */
const valoreIt = (s: string): number => PAROLE_IT[s.toLowerCase()] ?? frazione(s) ?? Number(s.replace(/\.(?=\d{3}(?!\d))/g, '').replace(',', '.'));
const tondo = (n: number): string => String(Math.round(n * 1000) / 1000);

const CIFRE_EN = String.raw`(?:\d+[- ])?\d+\/\d+|\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const CIFRE_IT = String.raw`(?:\d+[- ])?\d+\/\d+|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?`;
const alternative = (parole: Record<string, number>) => Object.keys(parole).sort((a, b) => b.length - a.length).join('|');

const SEP = '[- ]*(?:additional |consecutive |full |extra |more )?';

/** `spia`: la sola unità, veloce da cercare; se nel testo non c'è, l'espressione intera non serve */
interface Unita { re: RegExp; spia: RegExp; fattore: number; nome: string }
/** Una misura: uno o più numeri prima dell'unità («5, 10 o 15 feet», «10 to 20 feet») */
function misura(lingua: 'en' | 'it', dopo: string, fattore: number, nome: string, flag = 'gi'): Unita {
    const cifre = lingua === 'en' ? CIFRE_EN : CIFRE_IT;
    const congiunzioni = lingua === 'en' ? '(?:, (?:or |and )?| or | and | to |-to-| by |/|-)' : '(?:, (?:o |e )?| o | e | a |/|-| per )';
    const parole = alternative(lingua === 'en' ? PAROLE_EN : PAROLE_IT);
    return { re: new RegExp(`(?<![\\w.,/])((?:(?:${cifre})${congiunzioni})*(?:${cifre})|\\b(?:${parole}))${dopo}`, flag), spia: new RegExp(dopo.replace(SEP, '').replace(/^(?: \?|\[- \]\*|\[- \]\??| )(?:\(\?:alt[^)]*\)\?)?/, ''), flag.replace('g', '')), fattore, nome };
}

/** L'ordine conta: superfici e volumi prima delle lunghezze */
const UNITA_EN: Unita[] = [
    misura('en', '[- ]*square[- ](?:feet|foot)\\b', 0.09, 'm2'),
    misura('en', '[- ]*square[- ]inch(?:es)?\\b', 0.000625, 'm2'),
    misura('en', '[- ](?:foot|feet)[- ]square\\b', 0.3, 'lato'),
    misura('en', '[- ]*cubic[- ](?:feet|foot)\\b', 27.5, 'L'),
    misura('en', `${SEP}(?:foot|feet|ft\\b\\.?)`, 0.3, 'm'),
    misura('en', `${SEP}yards?\\b`, 0.9, 'm'),
    misura('en', `${SEP}miles?\\b`, 1500, 'm'),
    misura('en', `${SEP}inch(?:es)?\\b`, 0.025, 'm'),
    misura('en', `${SEP}(?:pounds?|lbs?)\\b`, 0.5, 'kg'),
    misura('en', `${SEP}ounces?\\b`, 0.03, 'kg'),
    misura('en', `${SEP}gallons?\\b`, 4, 'L'),
    misura('en', `${SEP}pints?\\b`, 0.5, 'L'),
    misura('en', `${SEP}rounds?\\b`, 1, 'round'),
    misura('en', `${SEP}minutes?\\b`, 1, 'min'),
    misura('en', `${SEP}hours?\\b`, 1, 'ora'),
    misura('en', `${SEP}days?\\b`, 1, 'giorno'),
    misura('en', `${SEP}weeks?\\b`, 1, 'settimana'),
    misura('en', `${SEP}months?\\b`, 1, 'mese'),
    misura('en', `${SEP}years?\\b`, 1, 'anno'),
];
const UNITA_IT: Unita[] = [
    misura('it', ' ?(?:cm²|cm2|centimetr[oi] quadrat[oi])', 0.0001, 'm2'),
    misura('it', ' ?(?:m²|m2|metr[oi] quadrat[oi])', 1, 'm2'),
    misura('it', ' ?(?:m³|m3|metr[oi] cub[oi])', 1000, 'L'),
    misura('it', ' ?(?:km|chilometr[oi])\\b', 1000, 'm'),
    misura('it', ' ?(?:cm|centimetr[oi])\\b', 0.01, 'm'),
    misura('it', ' ?(?:mm|millimetr[oi])\\b', 0.001, 'm'),
    misura('it', ' ?(?:m|metr[oi])(?![\\wàèéìòù²³])', 1, 'm'),
    // Un'unità inglese rimasta («10 ft») non si riconosce apposta: resta un numero senza unità, cioè uno scarto
    misura('it', '[- ]?(?:piedi|piede)', 0.3, 'm'),
    misura('it', ' (?:migli[ao])\\b', 1500, 'm'),
    misura('it', ' (?:pollic[ei]|di pollice)\\b', 0.025, 'm'),
    misura('it', ' ?(?:kg|chil[oi]|chilogramm[oi])\\b', 1, 'kg'),
    misura('it', ' ?(?:g|gramm[oi])\\b', 0.001, 'kg'),
    // Solo «L» maiuscola e senza apostrofo: «una L'incantesimo» non è una misura
    misura('it', " ?(?:L(?!['\\w])|litr[oi]\\b)", 1, 'L', 'g'),
    misura('it', ' (?:altri |ulteriori )?rounds?\\b', 1, 'round'),
    misura('it', ' (?:altri |ulteriori )?minut[oi]\\b', 1, 'min'),
    misura('it', ' (?:altre |ulteriori )?or[ae]\\b', 1, 'ora'),
    misura('it', ' (?:altri |ulteriori )?giorn[oi]\\b', 1, 'giorno'),
    misura('it', ' (?:altre |ulteriori )?settiman[ae]\\b', 1, 'settimana'),
    misura('it', ' (?:altri |ulteriori )?mes[ei]\\b', 1, 'mese'),
    misura('it', ' (?:altri |ulteriori )?ann[oi]\\b', 1, 'anno'),
];

// Espressioni compilate una volta sola: il confronto passa su trentamila testi
const CD_EN = new RegExp(`\\bDCs?(?: of)? (${CIFRE_EN})`, 'g');
const CD_IT = new RegExp(`\\bCD(?: di| è| pari a| base)? (${CIFRE_IT})`, 'g');
const SOLO_CIFRE = { en: new RegExp(CIFRE_EN, 'g'), it: new RegExp(CIFRE_IT, 'g') };
const nudi = (cifre: string, parole: Record<string, number>) => new RegExp(`${cifre}|(?<!\\p{L})(?:${alternative(parole)})(?!\\p{L})`, 'giu');
const NUDI = { en: nudi(CIFRE_EN, PAROLE_EN), it: nudi(CIFRE_IT, PAROLE_IT) };

/** Un numero del testo. `parola`: era scritto in lettere o faceva parte di «un/una»: serve solo a coprire una cifra dell'altra lingua */
export interface Numero { valore: number; unita: string; parola?: true }

/** I numeri del testo pulito, ognuno con la sua unità («m», «round», «CD», «dN» per i dadi, «» se nudo) */
export function numeri(testo: string, lingua: 'en' | 'it'): Numero[] {
    const fuori: Numero[] = [];
    const valore = lingua === 'en' ? valoreEn : valoreIt;
    // «(metà del tuo livello)d8»: il numero di dadi è una formula, non «1d8»
    let resto = testo.replace(/\)d\d+/g, ') ¤ ').replace(/(?<![\p{L}\d])(\d*)d(\d+|%)/giu, (_m, n: string, f: string) => { fuori.push({ valore: Number(n || 1), unita: `d${f === '%' ? 100 : f}` }); return ' ¤ '; });
    // Le temperature: il testo inglese le dà in Fahrenheit (a volte con i Celsius), l'italiano solo in Celsius
    resto = resto.replace(/(-?\d+) ?[°º] ?(?:F\b|Fahrenheit)(?: ?\(-?\d+ ?[°º] ?C\))?/g, (_m, n: string) => { fuori.push({ valore: Math.round((Number(n) - 32) * 5 / 9), unita: '°C' }); return ' ¤ '; })
        .replace(/(-?\d+) ?[°º] ?C\b/g, (_m, n: string) => { fuori.push({ valore: Number(n), unita: '°C' }); return ' ¤ '; });
    resto = resto.replace(lingua === 'en' ? CD_EN : CD_IT, (_m, n: string) => { fuori.push({ valore: valore(n), unita: 'CD' }); return ' ¤ '; });
    for (const { re, spia, fattore, nome } of lingua === 'en' ? UNITA_EN : UNITA_IT) {
        if (!spia.test(resto)) continue;
        resto = resto.replace(re, (_m, gruppo: string) => {
            const trovate = gruppo.match(SOLO_CIFRE[lingua]);
            if (trovate) for (const n of trovate) fuori.push({ valore: valore(n) * fattore, unita: nome });
            else fuori.push({ valore: valore(gruppo.trim()) * fattore, unita: nome, parola: true });
            return ' ¤ ';
        });
    }
    for (const m of resto.matchAll(NUDI[lingua])) {
        fuori.push({ valore: valore(m[0]), unita: '', ...(/\d/.test(m[0]) ? {} : { parola: true as const }) });
    }
    return fuori;
}

const mostra = (n: Numero): string => (/^d\d/.test(n.unita) ? `${n.valore}${n.unita}` : n.unita === 'CD' ? `CD ${tondo(n.valore)}` : `${tondo(n.valore)} ${n.unita}`.trim());
/** Uguali a meno degli errori di calcolo; solo volumi e pesi ammettono il 2%, perché il glossario li arrotonda (piede cubo = 27-28 L) */
const vicini = (a: number, b: number, unita = ''): boolean => Math.abs(a - b) <= (unita === 'L' || unita === 'kg' ? 0.02 : 1e-6) * Math.max(Math.abs(a), Math.abs(b));
/** Fattori fra un numero inglese lasciato senza unità («10 [foot]» lontano dal numero) e la misura italiana */
const FATTORI: Record<string, number[]> = { lato: [], m: [0.3, 1500, 0.025], kg: [0.5], L: [4, 0.5, 27.5], m2: [0.09] };

function stesso(en: Numero, it: Numero): boolean {
    if (en.unita === it.unita) return vicini(en.valore, it.valore, it.unita);
    // Un dado si legge solo come dado: «un» non copre un «1d4» perso
    if (/^d\d/.test(en.unita) || /^d\d/.test(it.unita)) return false;
    // «10-foot-square» è un quadrato di 3 m di lato: in italiano si legge il lato oppure la superficie
    if (en.unita === 'lato') return it.unita === 'm' ? vicini(en.valore, it.valore) : it.unita === 'm2' && vicini(en.valore ** 2, it.valore);
    // Un'unità lontana dal numero («a 5- or 10-foot», «CD di contrasto 46»): basta che l'altra lingua non dica un'unità diversa
    if (en.unita === '') return (vicini(en.valore, it.valore) && !(it.unita in FATTORI)) || (FATTORI[it.unita] ?? []).some(f => vicini(en.valore * f, it.valore, it.unita));
    return it.unita === '' && !(en.unita in FATTORI) && vicini(en.valore, it.valore);
}

/** Ciò che resta di due elenchi di numeri: prima gli uguali, poi quelli a cui manca l'unità, infine quelli scritti in lettere */
export function numeriDiversi(en: readonly Numero[], it: readonly Numero[]): { en: string[]; it: string[] } {
    const E = [...en];
    const I = [...it];
    const passata = (ok: (e: Numero, i: Numero) => boolean) => {
        for (let x = E.length - 1; x >= 0; x--) {
            const y = I.findIndex(i => ok(E[x], i));
            if (y >= 0) { E.splice(x, 1); I.splice(y, 1); }
        }
    };
    passata((e, i) => !e.parola && !i.parola && e.unita === i.unita && vicini(e.valore, i.valore, e.unita));
    passata((e, i) => !e.parola && !i.parola && stesso(e, i));
    passata((e, i) => !(e.parola && i.parola) && stesso(e, i));
    return { en: E.filter(n => !n.parola).map(mostra).sort(), it: I.filter(n => !n.parola).map(mostra).sort() };
}

// ---- Gradi di successo e struttura ----

const GRADI: Array<{ segno: string; en: RegExp; it: RegExp }> = [
    { segno: 'SC', en: /^critical success\b/i, it: /^successo critico\b/i },
    { segno: 'FC', en: /^critical failure\b/i, it: /^fallimento critico\b/i },
    { segno: 'S', en: /^success\b/i, it: /^successo\b/i },
    { segno: 'F', en: /^failure\b/i, it: /^fallimento\b/i },
];

/** Le etichette in grassetto dei gradi di successo, nell'ordine del testo */
export function gradi(html: string, lingua: 'en' | 'it'): string[] {
    return [...html.matchAll(/<strong>([\s\S]*?)<\/strong>/gi)].flatMap(m => {
        const t = pulisci(m[1]);
        const g = GRADI.find(x => x[lingua].test(t));
        return g ? [g.segno] : [];
    });
}

const BLOCCHI = ['li', 'table', 'tr', 'td', 'th'] as const;

// ---- Annotazioni ----

/** Opzioni che non cambiano né il tiro né ciò che si legge (servono a Foundry per i suoi effetti) */
const OPZIONI_MUTE = /^(?:options|traits|showDC|name|overrideTraits|rollerRole|immutable)[:=]/;

/** Forma confrontabile di un'annotazione; `undefined` per quelle che il confronto non guarda (i collegamenti: punto 4 del banco) */
export function chiave(a: Annotazione): string | undefined {
    if (a.tag === 'UUID' || a.tag === 'Embed' || a.tag === 'Localize') return undefined;
    if (a.tag === 'tiro') {
        const c = a.contenuto.trim();
        if (/^\/act\b/.test(c)) return undefined; // collegamento a un'azione, non un numero
        return `tiro ${c.replace(/^\/\w+\s*/, '').replace(/\s*#.*$/, '').replace(/\{.*$/, '').replace(/\s+/g, '')}`;
    }
    const [testa, ...opzioni] = a.contenuto.split('|').map(s => s.trim());
    return `${a.tag} ${[testa.replace(/\s+/g, ''), ...opzioni.filter(o => !OPZIONI_MUTE.test(o)).sort()].join('|')}`;
}

/** I numeri che si leggono in un'annotazione semplice, per quando l'altra lingua la scrive a parole («@Damage[2d6[spirit]]» contro «2d6 danni spirituali») */
function numeriDi(k: string): Numero[] {
    const m = /^Template (?:type:)?\w+\|distance:(\d+)$/.exec(k);
    if (m) return [{ valore: Number(m[1]) * 0.3, unita: 'm' }];
    const cd = /^Check [\w-]+(?:\|basic)?\|dc:(\d+)(?:\|basic)?$/.exec(k);
    if (cd) return [{ valore: Number(cd[1]), unita: 'CD' }];
    const d = /^(?:Damage|tiro) (\d+)d(\d+)(?:\[[\w,]*\])?$/.exec(k);
    return d ? [{ valore: Number(d[1]), unita: `d${d[2]}` }] : [];
}

const dadi = (testo: string): string => [...testo.matchAll(/\d*d\d+/g)].map(m => m[0].replace(/^d/, '1d')).sort().join(' ');

/**
 * Etichette scritte a mano su aree, danni e tiri: il numero italiano dev'essere quello dell'etichetta inglese oppure quello del contenuto
 * («@Template[cone|distance:30]{cono di 6 metri}» direbbe 6 m e disegnerebbe 9 m). Le annotazioni si accoppiano per contenuto, nell'ordine.
 */
export function etichetteDiverse(en: readonly Annotazione[], it: readonly Annotazione[]): string[] {
    const libere = en.map(a => ({ a, k: chiave(a) }));
    return it.flatMap(a => {
        const k = chiave(a);
        if (!k) return [];
        const x = libere.findIndex(l => l.k === k);
        const inglese = x >= 0 ? libere.splice(x, 1)[0].a : undefined;
        const lette = numeri(pulisci(a.etichetta ?? ''), 'it').filter(n => !n.parola);
        if (!lette.length) return [];
        const uguali = (altri: Numero[]) => { const d = numeriDiversi(altri, lette); return !d.en.length && !d.it.length; };
        if (inglese?.etichetta && uguali(numeri(pulisci(inglese.etichetta), 'en'))) return [];
        // Un tiro con la formula («[[/r 1d6*5]]{1d6 × 1,5 m}»): contano i dadi, il resto dell'etichetta spiega il tiro
        if (a.tag === 'tiro' && dadi(a.etichetta ?? '') && dadi(a.etichetta ?? '') === dadi(k)) return [];
        const cd = /^Check .*\|dc:(\d+)\b/.exec(k);
        if (uguali(cd ? [{ valore: Number(cd[1]), unita: '' }] : numeriDi(k))) return [];
        return [`${k} {${a.etichetta}}`];
    });
}

// ---- Termini di regola ----

/**
 * Tipi di danno, tiri salvezza e abilità: se l'inglese li nomina, l'italiano deve dirli almeno una volta (nel testo o in un'annotazione).
 * Fuori perché danno solo falsi allarmi: Arcana e Crafting (in italiano anche aggettivo e verbo), gradi di competenza (usati anche nel
 * racconto), attributi. «da taglio» ed «emorragia» sono accettati qui: la loro coerenza col glossario è materia del punto 2 del banco.
 */
const TERMINI: Array<{ nome: string; en: RegExp; it: RegExp }> = [
    ...([['fire', 'fuoco'], ['cold', 'freddo'], ['acid', 'acid[oiae]'], ['electricity', 'elettric'], ['sonic', 'sonor'], ['bludgeoning', 'contundent'], ['piercing', 'perforant|da perforazione'],
        ['slashing', 'taglient|da taglio'], ['mental', 'mental'], ['poison', 'velen'], ['force', 'forza'], ['spirit', 'spirit'], ['vitality', 'vitalità'], ['void', 'vuoto'], ['bleed', 'sanguina|emorragi']] as const)
        .map(([en, it]) => ({ nome: `danno ${en}`, en: new RegExp(`\\b${en}(?: splash| persistent)? damage`, 'i'), it: new RegExp(it, 'i') })),
    ...([['Fortitude', 'Tempra'], ['Reflex', 'Riflessi'], ['Will(?= save| DC)', 'Volontà'], ['Acrobatics', 'Acrobazia'], ['Athletics', 'Atletica'], ['Deception', 'Inganno'], ['Diplomacy', 'Diplomazia'],
        ['Intimidation', 'Intimidazione'], ['Medicine', 'Medicina'], ['Nature(?= check| skill| DC)', 'Natura'], ['Occultism', 'Occultismo'], ['Performance', 'Esibizione'], ['Religion(?= check| skill| DC)', 'Religione'],
        ['Society(?= check| skill| DC)', 'Società'], ['Stealth', 'Furtività'], ['Survival', 'Sopravvivenza'], ['Thievery', 'Furto|Ladrocinio'], ['Perception', 'Percezione']] as const)
        .map(([en, it]) => ({ nome: en.replace(/\(.*/, ''), en: new RegExp(`\\b${en}\\b`), it: new RegExp(`(?<!\\p{L})(?:${it})`, 'iu') })),
];

/** Il testo che si legge più ciò che sta nelle annotazioni («@Check[fortitude|dc:20]» dice già Tempra) */
export function terminiMancanti(en: string, it: string): string[] {
    const inglese = separa(en);
    // Il tipo scritto in un'annotazione («@Damage[2d6[fire]]») vale come «fire damage» nel testo
    const tipi = inglese.annotazioni.filter(a => a.tag === 'Damage').flatMap(a => [...a.contenuto.matchAll(/\[([a-z, ]+)\]/g)].flatMap(m => m[1].split(',').map(t => `${t.trim()} damage`)));
    const E = `${pulisci(inglese.testo)} ${tipi.join(' ')}`;
    const { testo, annotazioni } = separa(it);
    const I = `${pulisci(testo)} ${annotazioni.map(a => a.etichetta ?? '').join(' ')}`;
    const contenuti = annotazioni.filter(a => a.tag !== 'UUID').map(a => a.contenuto).join(' ');
    return TERMINI.filter(t => t.en.test(E) && !t.it.test(I) && !new RegExp(`\\b${t.nome.replace('danno ', '')}\\b`, 'i').test(contenuti)).map(t => t.nome);
}

// ---- Confronto ----

/** Differenza fra due elenchi con ripetizioni: ciò che sta solo in uno dei due */
export function differenza(a: readonly string[], b: readonly string[]): { soloA: string[]; soloB: string[] } {
    const soloB = [...b];
    const soloA = a.filter(x => { const i = soloB.indexOf(x); if (i >= 0) soloB.splice(i, 1); return i < 0; });
    return { soloA, soloB };
}

const riga = (cosa: string, en: readonly string[], it: readonly string[]): string[] => {
    const { soloA, soloB } = differenza(en, it);
    return soloA.length || soloB.length ? [`${cosa}: EN [${soloA.join(', ')}] IT [${soloB.join(', ')}]`] : [];
};

/**
 * Retaggi e abilità del famiglio: l'italiano è un testo semplice riscritto su una riga, senza elenchi né annotazioni. Si confrontano solo
 * numeri e termini di regola; le annotazioni inglesi valgono per i numeri che mostrano.
 */
export function confrontaProsa(en: string, it: string): string[] {
    const E = separa(en);
    // Di un'annotazione con una formula si legge l'etichetta («{1d8 times half your level}»); quelle dei collegamenti sono già nel testo
    const letti = E.annotazioni.flatMap(a => {
        const semplici = numeriDi(chiave(a) ?? '');
        return semplici.length || a.tag === 'UUID' ? semplici : numeri(pulisci(a.etichetta ?? ''), 'en');
    });
    const num = numeriDiversi([...numeri(pulisci(E.testo), 'en'), ...letti], numeri(pulisci(it), 'it'));
    const termini = terminiMancanti(en, it);
    return [...(termini.length ? [`termini assenti in italiano: ${termini.join(', ')}`] : []), ...riga('numeri', num.en, num.it)];
}

/** Gli scarti fra la descrizione inglese e quella italiana, uno per tipo di controllo; vuoto se coincidono */
export function confrontaTesti(en: string, it: string): string[] {
    const E = separa(en);
    const I = separa(it);
    const chiavi = (l: Annotazione[]) => l.flatMap(a => chiave(a) ?? []).sort();
    const ann = differenza(chiavi(E.annotazioni), chiavi(I.annotazioni));
    const num = numeriDiversi(
        [...numeri(pulisci(E.testo), 'en'), ...ann.soloA.flatMap(numeriDi)],
        [...numeri(pulisci(I.testo), 'it'), ...ann.soloB.flatMap(numeriDi)],
    );
    const senzaNumeri = (l: string[]) => l.filter(k => numeriDi(k).length === 0);
    const gE = gradi(en, 'en').join(' ');
    const gI = gradi(it, 'it').join(' ');
    const etichette = etichetteDiverse(E.annotazioni, I.annotazioni);
    const termini = terminiMancanti(en, it);
    return [
        ...(termini.length ? [`termini assenti in italiano: ${termini.join(', ')}`] : []),
        ...riga('annotazioni', senzaNumeri(ann.soloA), senzaNumeri(ann.soloB)),
        ...(etichette.length ? [`etichette: ${etichette.join(', ')}`] : []),
        ...riga('numeri', num.en, num.it),
        ...(gE === gI ? [] : [`gradi di successo: EN [${gE}] IT [${gI}]`]),
        ...BLOCCHI.flatMap(b => {
            const conta = (s: string) => (s.match(new RegExp(`<${b}[\\s>]`, 'gi')) ?? []).length;
            return conta(en) === conta(it) ? [] : [`<${b}>: EN ${conta(en)} IT ${conta(it)}`];
        }),
    ];
}
