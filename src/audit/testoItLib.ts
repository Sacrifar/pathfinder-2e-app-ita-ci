/**
 * Scanner del testo italiano A SCHERMO (audit testo-it). Riusa le guardie che esistono già, che leggono i file, e le applica a ciò che
 * l'interfaccia mostra davvero:
 *   - `scripts/qa/lingua-regole.mjs` (parole funzionali inglesi, sigle, chiavi non risolte, `PF2E.…`, graffe, undefined/NaN) con la sua whitelist;
 *   - `i18n/glossarioLib` + `glossario-vietati.json` (termini vietati);
 *   - `i18n/regoleTestoIt` (distanze in piedi, tipi di danno incollati);
 *   - i nomi dei dati che hanno una resa italiana (lo stesso insieme che `data/nomiInglesi.test.ts` tiene a tetto).
 * Aggiunge: vocabolario solo inglese ricavato da `en.ts`, slug grezzi, punto decimale, parole doppie, segnaposto vuoti, e sulle
 * etichette brevi la parola sconosciuta (che non sta in nessun testo italiano). Per l'interfaccia INGLESE `scanTextEn` applica solo
 * «grezzo», «slug» e il «persistent, <tipo>» dei testi dei danni.
 * Nessun montaggio qui: `scanText` è pura, `extractUnits` legge un DOM già montato.
 */
import { analizza, caricaWhitelist } from '../../scripts/qa/lingua-regole.mjs';
import vietati from '../i18n/glossario-vietati.json';
import { findViolations, flattenStrings, loadJsonStrings, stripMarkup, type TextRule } from '../i18n/glossarioLib';
import { LANGUAGE_REGISTRY } from '../data/languages';
import creatureEvocabiliIt from '../data/i18n/creatures-summon.json';
import { CLASS_FEATURE_DESCRIPTIONS_IT } from '../data/classFeatureDescriptionsIt';
import { heritageDescriptionsIt } from '../data/heritageDescriptionsIt';
import { findFeetDistances, GLUED } from '../i18n/regoleTestoIt';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import {
    getFeats, getSpells, getActions, getWeapons, getArmor, getShields, getGear, getAncestries, getHeritages, getBackgrounds, getClasses, getConditions,
} from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { getEffectLibrary, effectNameIt } from '../data/effectLibrary';
import { getClassFeatureFiles } from '../data/classFeatureFiles';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import { getContentNameIt, ancestryTranslations, classTranslations, heritageTranslations } from '../data/translations';
import { formatTraitLabel, traitNameIt } from '../utils/traitLabel';
import { allLeftOriginal } from '../utils/creatureOriginal';
import { CREATURE_NAME_LOT_FILES } from '../utils/creatureNameLots';
import type { ContentCategory } from '../data/i18n';
import { PAROLE_AMMESSE, PAROLE_OMOGRAFE, NOMI_AMMESSI, DOPPIE_AMMESSE, FRASI, SCONOSCIUTE_AMMESSE, type Caso } from './testoIt.eccezioni';

export type Regola = 'inglese' | 'grezzo' | 'slug' | 'piedi' | 'decimale' | 'glossario' | 'doppia' | 'sconosciuta'
    // solo nel giro in inglese
    | 'tratto-slug' | 'persistente-virgola';

export interface Rilievo {
    regola: Regola;
    /** Cosa ha fatto scattare la regola (non entra nella chiave: serve a chi corregge). */
    dettaglio: string;
}

export interface Lessico {
    /** Nome inglese di una voce dei dati che in italiano ha un nome diverso. */
    nomiInglesi: Set<string>;
    /** Nomi italiani: un tratto di testo che è un nome italiano non si legge come inglese. */
    nomiItaliani: Set<string>;
    /** Voci dei dati senza una resa diversa (nomi propri, nomi identici): il loro tetto lo tiene `data/nomiInglesi.test.ts`. */
    senzaResa: Set<string>;
    /** Parole che stanno nei testi inglesi dell'interfaccia e in nessun testo italiano. */
    paroleSoloInglesi: Set<string>;
    vocabolarioItaliano: Set<string>;
    /** Il «dizionario di base» della regola sulla parola sconosciuta: ogni parola di un testo italiano del progetto. */
    paroleItaliane: Set<string>;
    /** Slug e id leggibili dei dati. */
    slug: Set<string>;
}

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
export const paroleDi = (text: string): string[] => text.match(WORD) ?? [];

/** Parole di un testo italiano o inglese, minuscole, senza segnaposto e markup, spezzate agli apostrofi (l'arma → l, arma). */
const vocaboli = (text: string): string[] => stripMarkup(text).replace(/\{[^}]*\}/g, ' ').toLowerCase().match(/\p{L}+/gu) ?? [];

interface Voce { name: string; nameIt?: string; id?: string; description?: string; descriptionIt?: string; traits?: unknown[] }

/** Costruisce il lessico dai dati veri. Richiede le traduzioni già caricate (`loadContentTranslations`). */
export function costruisciLessico(): Lessico {
    const nomiInglesi = new Set<string>();
    const nomiItaliani = new Set<string>();
    const slug = new Set<string>();
    const traits = new Set<string>();
    const senzaResa = new Set<string>();
    const frequenza = new Map<string, number>();
    const add = (en: string | undefined, itName: string | undefined) => {
        if (itName?.trim()) nomiItaliani.add(itName.trim());
        if (!en) return;
        if (itName?.trim() && itName.trim().toLowerCase() !== en.trim().toLowerCase()) nomiInglesi.add(en.trim());
        else senzaResa.add(en.trim());
    };
    const lista = (items: readonly unknown[], category: ContentCategory | null) => {
        for (const x of items as Voce[]) {
            add(x.name, (category ? getContentNameIt(category, x.name) : undefined) ?? x.nameIt);
            if (x.id && /^[a-z0-9']+(-[a-z0-9']+)+$/.test(x.id)) slug.add(x.id);
            for (const t of x.traits ?? []) traits.add(String(t).toLowerCase());
            if (x.descriptionIt && x.descriptionIt !== x.description) {
                for (const w of vocaboli(x.descriptionIt)) frequenza.set(w, (frequenza.get(w) ?? 0) + 1);
            }
        }
    };
    lista(getFeats(), 'feat');
    lista(getSpells(), 'spell');
    lista(getActions(), 'action');
    lista(getWeapons(), 'equipment');
    lista(getArmor(), 'equipment');
    lista(getShields(), 'equipment');
    lista(getGear(), 'equipment');
    lista(getBackgrounds(), 'background');
    lista(getConditions(), 'condition');
    for (const d of getDeities() as Voce[]) add(d.name, d.nameIt);
    for (const e of getEffectLibrary()) add(e.name, effectNameIt(e));
    for (const a of getAncestries() as Voce[]) add(a.name, (ancestryTranslations as Record<string, { nameIt: string }>)[a.name]?.nameIt);
    for (const h of getHeritages() as Voce[]) add(h.name, (heritageTranslations as Record<string, { nameIt: string }>)[h.name]?.nameIt);
    for (const c of getClasses() as Voce[]) add(c.name, (classTranslations as Record<string, { nameIt: string }>)[c.name]?.nameIt);
    for (const file of Object.values(getClassFeatureFiles<{ name?: string }>('testoIt'))) {
        const name = file.default?.name;
        if (name) add(name, getClassFeatureNameIt(name) ?? getContentNameIt('feat', name));
    }
    for (const types of Object.values(CLASS_SPECIALIZATIONS_BY_NAME)) {
        for (const type of types) for (const o of type.options as Array<{ name: string; nameIt?: string }>) add(o.name, o.nameIt);
    }
    for (const t of traits) {
        const itName = traitNameIt(t);
        if (itName) nomiItaliani.add(itName);
    }

    // Una parola è italiana per quanto la usano i testi italiani rispetto a quelli inglesi: una o due presenze in it.ts di una parola
    // frequente in en.ts sono residui («I deed», «Deceptive Tactics»), non prova che la parola sia italiana.
    const conta = (testi: Iterable<string>) => {
        const n = new Map<string, number>();
        for (const text of testi) for (const w of vocaboli(text)) n.set(w, (n.get(w) ?? 0) + 1);
        return n;
    };
    const nelDizionarioIt = conta(Object.values(itDict as Record<string, string>));
    const nelDizionarioEn = conta(Object.values(enDict as Record<string, string>));
    const residuo = (w: string) => (nelDizionarioEn.get(w) ?? 0) >= 3;
    const vocabolarioItaliano = new Set<string>();
    for (const [w, n] of nelDizionarioIt) if (!residuo(w) || n > Math.max(2, nelDizionarioEn.get(w)! * 0.2)) vocabolarioItaliano.add(w);
    // nomi italiani e descrizioni contengono nomi inglesi non tradotti: contano solo per le parole quasi assenti da en.ts
    for (const name of nomiItaliani) for (const w of vocaboli(name)) if (!residuo(w)) vocabolarioItaliano.add(w);
    for (const [w, n] of frequenza) if (n >= 5 && !residuo(w)) vocabolarioItaliano.add(w);

    const paroleSoloInglesi = new Set<string>();
    for (const w of nelDizionarioEn.keys()) if (w.length >= 3 && !vocabolarioItaliano.has(w) && !PAROLE_AMMESSE.has(w)) paroleSoloInglesi.add(w);
    // un nome tradotto in una categoria e non in un'altra resta «da tradurre»
    for (const name of nomiInglesi) senzaResa.delete(name);
    // «resta in originale» (creatures-original.json): nomi di creature, Colpi e tratti DECISI così, non «da tradurre»
    for (const name of allLeftOriginal()) senzaResa.add(name.trim());
    const paroleItaliane = dizionarioDiBase(nomiItaliani, nomiInglesi);
    return { nomiInglesi, nomiItaliani, senzaResa, paroleSoloInglesi, vocabolarioItaliano, paroleItaliane, slug };
}

/**
 * Non c'è un dizionario italiano tra le dipendenze: il «dizionario di base» è tutto il testo italiano del progetto (it.ts, i `*.it.json`,
 * le descrizioni scritte nel codice, i nomi italiani dei dati). Dentro restano nomi inglesi non tradotti: una parola che fa parte di un
 * nome inglese dei dati vale come italiana solo se i testi italiani la usano almeno tre volte.
 */
function dizionarioDiBase(nomiItaliani: ReadonlySet<string>, nomiInglesi: ReadonlySet<string>): Set<string> {
    const volte = new Map<string, number>();
    const leggi = (testi: Iterable<string>) => {
        for (const testo of testi) for (const w of vocaboli(testo)) volte.set(w, (volte.get(w) ?? 0) + 1);
    };
    leggi(Object.values(itDict as Record<string, string>));
    leggi(loadJsonStrings().map(s => s.text));
    leggi(Object.values(CLASS_FEATURE_DESCRIPTIONS_IT));
    leggi(Object.values(heritageDescriptionsIt as Record<string, string>));
    leggi(nomiItaliani);
    // nomi italiani scritti fuori dai `*.it.json`: le lingue e le creature evocabili
    leggi(LANGUAGE_REGISTRY.map(l => l.nameIt));
    leggi(flattenStrings(creatureEvocabiliIt, 'creatures-summon.json').filter(s => s.key !== '_nota').map(s => s.text));
    // lotti dei nomi delle creature: solo le rese italiane (gli elenchi «original» sono nomi inglesi)
    leggi(CREATURE_NAME_LOT_FILES.flatMap(lot => [...Object.values(lot.names), ...Object.values(lot.strikes)]));
    const inNomiInglesi = new Set([...nomiInglesi].flatMap(vocaboli));
    return new Set([...volte].filter(([w, n]) => n >= (inNomiInglesi.has(w) ? 3 : 1)).map(([w]) => w));
}

/** Etichette brevi: al massimo quante parole. */
export const PAROLE_DI_UN_ETICHETTA = 4;
const ATTRIBUTI_ETICHETTA = new Set(['title', 'aria-label', 'placeholder', 'label']);

/**
 * Dove vale la regola sulla parola sconosciuta: le etichette brevi del pannello situazionale e dei pulsanti (schede e voci richiudibili
 * comprese). Provata su tutte le etichette lette dal giro completo (intestazioni, voci dei menu, celle) dava in gran parte falsi: nomi
 * propri e parole italiane rare. Ristretta qui, ciò che segnala è quasi tutto inglese vero.
 */
export function eEtichetta(testo: string, elemento: Element, attributo: string | undefined, componente: string): boolean {
    const parole = testo.match(/\p{L}+/gu)?.length ?? 0;
    if (parole === 0 || parole > PAROLE_DI_UN_ETICHETTA) return false;
    if (attributo && !ATTRIBUTI_ETICHETTA.has(attributo)) return false;
    return componente === 'SituationalEffectsPanel' || !!elemento.closest('button, summary, [role="tab"]');
}

/**
 * Le parole di un'etichetta che non stanno in nessun testo italiano (A23: «Chair», che non è né in it.ts né in en.ts). Un testo già
 * segnalato come inglese o grezzo non si conta due volte: qui restano le parole che nessun'altra regola riconosce.
 */
export function paroleSconosciute(testo: string, lex: Lessico): string[] {
    const letto = senzaVoluti(testo);
    // un nome proprio da solo, che in italiano resta così, non è una parola sconosciuta
    if (lex.senzaResa.has(letto)) return [];
    return [...new Set((letto.match(/\p{L}+(?:['’]\p{L}+)*/gu) ?? []).flatMap(t => t.split(/['’]/)).filter(w => w.length >= 3
        // le sigle tutte maiuscole sono abbreviazioni
        && !(w === w.toUpperCase() && w.length <= 5)
        && !lex.paroleItaliane.has(w.toLowerCase())
        && !PAROLE_AMMESSE.has(w.toLowerCase())
        && !Object.hasOwn(SCONOSCIUTE_AMMESSE, w.toLowerCase())))];
}

/** «2d6 persistent, fire damage»: in inglese si scrive «2d6 persistent fire damage» (C1). Nei due ordini. */
const TIPI_EN = 'acid|bleed|bludgeoning|cold|electricity|fire|force|mental|piercing|poison|slashing|sonic|spirit|untyped|vitality|void';
export const PERSISTENTE_VIRGOLA = new RegExp(`\\bpersistent,\\s*(?:${TIPI_EN})\\b|\\b(?:${TIPI_EN}),\\s*persistent\\b`, 'giu');

/**
 * L'interfaccia INGLESE: solo i valori grezzi e gli slug, più la virgola del danno persistente. In inglese le parole col trattino sono
 * parole vere («off-guard»): uno slug è un atomo, un identificatore con trattino basso o a cammello, oppure un testo che è TUTTO uno
 * slug in minuscolo (un valore in una cella).
 */
export function scanTextEn(raw: string): Rilievo[] {
    const text = raw.replace(/\s+/g, ' ').trim();
    if (text.length < 2 || !/\p{L}/u.test(text)) return [];
    const out: Partial<Record<Regola, string[]>> = {};
    const add = (regola: Regola, ...dettagli: string[]) => { if (dettagli.length) (out[regola] ??= []).push(...dettagli); };
    for (const v of analizza(text, whitelist())) if (v.regola === 'grezzo') add('grezzo', v.dettaglio);
    if (SEGNAPOSTO_VUOTO.test(text)) add('grezzo', 'parentesi vuote');
    add('slug', ...tutte(text, ATOMO), ...tutte(text, SNAKE), ...tutte(text, CAMEL).filter(m => !PAROLE_AMMESSE.has(m.toLowerCase())));
    if (SLUG_INTERO.test(text)) add('slug', text);
    add('persistente-virgola', ...tutte(text, PERSISTENTE_VIRGOLA));
    return (Object.entries(out) as Array<[Regola, string[]]>).map(([regola, dettagli]) => ({ regola, dettaglio: [...new Set(dettagli)].slice(0, 6).join(' · ') }));
}

/**
 * Gli elementi dei tratti il cui CSS scrive il testo con le maiuscole (`text-transform: capitalize` o `uppercase`): happy-dom non carica
 * i fogli di stile, quindi vanno dichiarati qui. `regola` è il selettore del foglio di stile che dà le maiuscole all'`elemento`.
 * testoItLib.audit.test.ts confronta l'elenco con src/styles e con le classi scritte nei componenti.
 * `.badge` da solo non è in elenco: più regole gli tolgono le maiuscole secondo il contesto; vale per i soli distintivi dei tratti.
 * Limite di `.badge.trait`: l'elenco guarda l'elemento, non dove sta. Dentro un contenitore che dà `text-transform: none` a `.badge`
 * (le schede delle finestre di classe e di archetipo, `.focus-bonus`, `.hex-focus-note`) o con `.badge-nocase`, un distintivo di
 * tratto si leggerebbe in minuscolo e qui risulterebbe lo stesso in maiuscolo: uno slug grezzo di una parola passerebbe. Il test
 * dell'elenco non lo vede, perché di quei selettori guarda solo l'ultimo pezzo (`.badge`). Oggi i `badge trait` stanno solo nelle
 * finestre di stirpi, eredità e incantesimi di eredità, fuori da quei contenitori.
 */
export const MAIUSCOLE_SUI_TRATTI: ReadonlyArray<{ elemento: string; regola: string; trasforma: string }> = [
    { elemento: '.trait-tag', regola: '.trait-tag', trasforma: 'capitalize' },
    { elemento: '.badge.trait', regola: '.badge', trasforma: 'capitalize' },
    { elemento: '.ps-act-traits', regola: '.ps-act-traits', trasforma: 'uppercase' },
    { elemento: '.gm-trait-badge', regola: '.gm-trait-badge', trasforma: 'uppercase' },
];
export const SELETTORI_CON_MAIUSCOLE: readonly string[] = MAIUSCOLE_SUI_TRATTI.map(m => m.elemento);

/** Le maiuscole di `capitalize`: la prima lettera di ogni parola, anche dopo un trattino («deadly-d8» → «Deadly-D8»). */
export const conMaiuscoleCss = (testo: string): string => testo.replace(/(^|[\s-])(\p{Ll})/gu, (_, prima: string, lettera: string) => prima + lettera.toUpperCase());

/** Con le maiuscole del CSS lo slug si legge come l'etichetta inglese dell'app. */
export const comeLEtichetta = (slug: string): boolean => conMaiuscoleCss(slug) === formatTraitLabel(slug);

const SLUG_DI_TRATTO = /^[a-z][a-z0-9']*(?:-[a-z0-9']+)*$/;

/** Lo slug sta in un elemento dove il CSS mette le maiuscole (la proprietà si eredita). */
export const conLeMaiuscole = (elemento: Element): boolean => !!elemento.closest(SELETTORI_CON_MAIUSCOLE.join(', '));

const nellElencoDeiTratti = (slug: string, elemento: Element): boolean => SLUG_DI_TRATTO.test(slug) && !!elemento.closest('[class*="trait"]');

/**
 * Uno slug in un elenco di tratti che a schermo si legge come l'etichetta dell'app, perché il CSS mette le maiuscole: «flourish», e
 * anche «off-guard» → «Off-Guard» (revisione di #356). Con una cifra resta un difetto anche quando le due letture coincidono.
 */
export function eTrattoLeggibile(testo: string, elemento: Element): boolean {
    const slug = testo.trim();
    return nellElencoDeiTratti(slug, elemento) && conLeMaiuscole(elemento) && !/\d/.test(slug) && comeLEtichetta(slug);
}

/** Un tratto in un elenco di tratti, mostrato come lo scrivono i dati: in minuscolo, con o senza trattini (C2), e così si legge. */
export function eTrattoGrezzo(testo: string, elemento: Element): boolean {
    return nellElencoDeiTratti(testo.trim(), elemento) && !eTrattoLeggibile(testo, elemento);
}

/** Le regole inglesi su un testo a schermo: un tratto in un elenco di tratti ha la sua, e se si legge bene non lo guarda nessun'altra. */
export function scanSchermoEn(testo: string, elemento: Element): Rilievo[] {
    if (eTrattoGrezzo(testo, elemento)) return [{ regola: 'tratto-slug', dettaglio: testo.trim() }];
    return eTrattoLeggibile(testo, elemento) ? [] : scanTextEn(testo);
}

/** Nomi inglesi dei dati presenti in un testo: a ogni posizione vince il nome più lungo, italiano o inglese. */
export function trovaNomiInglesi(text: string, lex: Lessico): string[] {
    const tokens = [...text.matchAll(WORD)].map(m => ({ start: m.index, end: m.index + m[0].length, word: m[0] }));
    const found: string[] = [];
    for (let i = 0; i < tokens.length;) {
        let step = 1;
        for (let len = Math.min(8, tokens.length - i); len >= 1; len--) {
            // il nome può chiudere con una parentesi: «Longsword (Greater)»
            const plain = text.slice(tokens[i].start, tokens[i + len - 1].end);
            const withParen = text[tokens[i + len - 1].end] === ')' ? `${plain})` : plain;
            if (lex.nomiItaliani.has(withParen) || lex.nomiItaliani.has(plain)) { step = len; break; }
            const en = lex.nomiInglesi.has(withParen) ? withParen : lex.nomiInglesi.has(plain) ? plain : undefined;
            if (!en || NOMI_AMMESSI.has(en)) continue;
            // un nome di una parola sola conta se è scritto con la maiuscola e non è anche una parola italiana
            if (len === 1 && (!/^\p{Lu}/u.test(en) || lex.vocabolarioItaliano.has(en.toLowerCase()) || PAROLE_AMMESSE.has(en.toLowerCase())
                || (PAROLE_OMOGRAFE.has(en.toLowerCase()) && text.trim() !== tokens[i].word))) continue;
            found.push(en);
            step = len;
            break;
        }
        i += step;
    }
    return found;
}

const TERMINI: TextRule[] = (vietati as unknown as { terms: TextRule[]; chars?: TextRule[] }).terms
    .concat((vietati as unknown as { chars?: TextRule[] }).chars ?? [])
    // a schermo non si sa da quale file arriva il testo (file: 'schermo'): le regole con `fileFilter` (solo certi file, es. i testi delle creature)
    // non si possono applicare e si escludono in modo esplicito; le altre valgono ovunque
    .filter(r => !r.fileFilter)
    .map(r => ({ ...r, scope: 'all' as const }));

const SLUG = /(?<![\p{L}\p{N}_@./\\-])[a-z][a-z0-9']*(?:-[a-z0-9']+)+(?![\p{L}\p{N}_\\-])/gu;
const SLUG_INTERO = /^[a-z][a-z0-9']*(?:-[a-z0-9']+)+$/;
const ATOMO =/(?<![\p{L}\p{N}_/.-])(?:self|target|item|origin|parent|feature|feat|spell|effect|action|terrain|weapon|armor|trait|damage|roll)(?::[a-z0-9-]+)+/gu;
const SNAKE = /(?<![\p{L}\p{N}_@./-])[a-z]+(?:_[a-z0-9]+)+(?![\p{L}\p{N}_])/gu;
const CAMEL = /(?<![\p{L}\p{N}_@./-])[a-z]{2,}(?:[A-Z][a-z]+)+(?![\p{L}\p{N}_])/gu;
const FEET_UNIT = /(?<![\p{L}\p{N}])(?:ft|feet)(?![\p{L}\p{N}])/giu;
const DECIMALE = /(?<![\p{L}\p{N}.,])\d+\.\d+(?![\p{N}]|\.\d)/gu;
/** «1.500» e «12.500.000» sono migliaia scritte all'italiana, non decimali. */
const MIGLIAIA = /^[1-9]\d{0,2}(?:\.\d{3})+$/;
/** Una, due o tre parole ripetute subito dopo: «da acido da acido», «il il». */
const DOPPIA = /(?<![\p{L}\p{N}'’+-])(\p{L}{2,}(?:[ '’]\p{L}+){0,2}) +\1(?![\p{L}\p{N}'’-])/giu;
const SPAZIO_MANCANTE = /\p{Ll}{2,}[;!?:](?=\p{L}{2,})|\p{Ll}{3,}\.(?=\p{Lu}\p{Ll}{2,})/gu;
const SEGNAPOSTO_VUOTO = /\(\s*\)|\[\s*\]/u;

const tutte = (text: string, re: RegExp): string[] => [...text.matchAll(re)].map(m => m[0]);

/**
 * Decisione dell'utente: Focus = «Focalizzazione» («Punti Focalizzazione», «incantesimo di focalizzazione»). La whitelist del controllo
 * nel browser lo ammette ancora («Punti Focus»): qui quella voce non vale.
 */
const FOCUS = /(?<![\p{L}])focus(?![\p{L}])/giu;
let senzaFocus: ReturnType<typeof caricaWhitelist> | undefined;
function whitelist() {
    const comune = caricaWhitelist();
    return (senzaFocus ??= { ...comune, parole: new Set([...comune.parole].filter(parola => parola !== 'Focus')) });
}

/** Parole funzionali che in italiano non esistono: quattro o più in un testo vogliono dire che è scritto in inglese. */
const FUNZIONALI = /(?<![\p{L}'’])(?:the|of|and|you|your|with|that|is|are|to)(?![\p{L}'’])/giu;
export const prosaInglese = (text: string): boolean => (text.match(FUNZIONALI)?.length ?? 0) >= 4;

/** Il testo come si legge senza i pezzi voluti (FRASI), con gli spazi normalizzati. */
const senzaVoluti = (raw: string): string =>
    FRASI.reduce((t, [pezzo, senza]) => (typeof pezzo === 'string' ? t.split(pezzo).join(senza) : t.replace(pezzo, senza)), raw.replace(/\s+/g, ' ').trim()).trim();

/** Applica tutte le regole a un testo visibile. Al massimo un rilievo per regola. */
export function scanText(raw: string, lex: Lessico): Rilievo[] {
    const text = senzaVoluti(raw);
    if (text.length < 2 || !/\p{L}|\d\.\d/u.test(text)) return [];
    const out: Partial<Record<Regola, string[]>> = {};
    const add = (regola: Regola, ...dettagli: string[]) => { if (dettagli.length) (out[regola] ??= []).push(...dettagli); };

    for (const v of analizza(text, whitelist())) {
        if (v.regola === 'grezzo') add('grezzo', v.dettaglio);
        else add('inglese', v.dettaglio);
    }
    add('inglese', ...tutte(text, FOCUS));
    add('inglese', ...trovaNomiInglesi(text, lex));
    // parole del vocabolario solo inglese; quelle dentro un nome italiano o un atomo grezzo non si contano due volte
    const senzaAtomi = text.replace(ATOMO, ' ').replace(SLUG, m => (lex.slug.has(m) ? ' ' : m));
    // le sigle maiuscole corte sono abbreviazioni italiane (FOR = Forza), come in lingua-regole; STR/DEX le prende quella lista
    add('inglese', ...(senzaAtomi.match(/\p{L}+/gu) ?? []).filter(w => !(w.length <= 3 && w === w.toUpperCase()) && lex.paroleSoloInglesi.has(w.toLowerCase())
        // una parola che si scrive uguale in italiano conta solo quando è da sola
        && !(PAROLE_OMOGRAFE.has(w.toLowerCase()) && text !== w)));

    // da solo in una cella, un «parola-parola» con nessuna parte italiana è un valore grezzo («entrench-ranged»)
    const soloSlug = SLUG_INTERO.test(text) && text.split('-').every(part => !lex.vocabolarioItaliano.has(part));
    add('slug', ...tutte(text, ATOMO), ...tutte(text, SNAKE), ...tutte(text, CAMEL).filter(m => !PAROLE_AMMESSE.has(m.toLowerCase())),
        ...tutte(text, SLUG).filter(m => soloSlug || lex.slug.has(m) || m.split('-').every(part => lex.paroleSoloInglesi.has(part))));
    add('piedi', ...findFeetDistances(text));
    if (!out.piedi) add('piedi', ...tutte(text, FEET_UNIT));
    add('decimale', ...tutte(text, DECIMALE).filter(m => !MIGLIAIA.test(m)));
    add('glossario', ...findViolations([{ file: 'schermo', key: 'testo', text }], TERMINI).map(v => `${v.rule}: ${v.match}`));
    add('doppia', ...tutte(text, DOPPIA).filter(m => !DOPPIE_AMMESSE.has(m.toLowerCase())));
    for (const re of GLUED) add('doppia', ...tutte(text, new RegExp(re.source, re.flags)));
    add('doppia', ...tutte(text, SPAZIO_MANCANTE));
    if (SEGNAPOSTO_VUOTO.test(text)) add('grezzo', 'parentesi vuote');

    // un nome proprio da solo («The Pandemonia») non è una frase in inglese: i nomi senza resa li conta data/nomiInglesi.test.ts
    if (lex.senzaResa.has(text)) delete out.inglese;
    // un testo rimasto per intero in inglese è UN difetto: piedi, sigle del glossario e parole col trattino ne fanno parte
    if (prosaInglese(text)) { delete out.slug; delete out.piedi; delete out.glossario; }

    return (Object.entries(out) as Array<[Regola, string[]]>).map(([regola, dettagli]) => ({ regola, dettaglio: [...new Set(dettagli)].slice(0, 6).join(' · ') }));
}

/** Date e ore cambiano da un giorno o da un minuto all'altro: non fanno un caso diverso. */
const DATA_O_ORA = /\d{1,2}(?:[/:]\d{1,2})+(?:[/:]\d{2,4})?/g;

/**
 * Un CASO di una riga nota: un'occorrenza distinta, cioè componente, attributo e testo intero con le sue cifre. La chiave riunisce testi
 * che differiscono per le cifre o dopo il taglio: contando i casi, uno nuovo con la forma di una riga nota si vede lo stesso.
 */
export function idCaso(componente: string, attributo: string | undefined, testo: string): string {
    return `${componente}|${attributo ?? ''}|${testo.replace(/\s+/g, ' ').trim().replace(DATA_O_ORA, 'data')}`;
}

/** Vero se il caso voluto copre questo testo in questo punto. */
export function casoCopre(caso: Caso, testo: string, componente: string, element: Element, lex: Lessico): boolean {
    if (caso.componente && caso.componente !== componente) return false;
    if (caso.selettore && !element.matches(caso.selettore)) return false;
    const t = testo.replace(/\s+/g, ' ').trim();
    if (caso.testo === 'nome-dei-dati') return lex.nomiInglesi.has(t) || lex.senzaResa.has(t);
    return !caso.testo || caso.testo.test(t);
}

/** Chiave del difetto: regola e testo, con le cifre normalizzate. La stessa stringa su più schede o superfici è una riga sola. */
export function chiaveDifetto(regola: Regola, text: string): string {
    const norm = text.replace(/\s+/g, ' ').trim().replace(/\d+/g, '#');
    return `${regola}|${norm.length > 110 ? `${norm.slice(0, 110)}…` : norm}`;
}

// ---------------------------------------------------------------------------------------------
// Estrazione dal DOM
// ---------------------------------------------------------------------------------------------

export interface Unita { text: string; element: Element; attributo?: string }

const INLINE = new Set(['B', 'STRONG', 'EM', 'I', 'U', 'A', 'SUP', 'SUB', 'SMALL', 'MARK', 'CODE', 'BR', 'ABBR', 'S']);
const SALTATI = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE']);
export const ATTRIBUTI_VISIBILI = ['title', 'aria-label', 'placeholder', 'alt', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'data-tooltip', 'label'];

const soloInline = (el: Element): boolean => [...el.children].every(c => INLINE.has(c.tagName) && soloInline(c));
const testoCon = (node: Node): string => (node.nodeType === 3 ? node.textContent ?? '' : (node as Element).tagName === 'BR' ? ' ' : [...node.childNodes].map(testoCon).join(''));

/**
 * I testi che l'utente legge sotto `root`: frasi (testo con soli tag in linea), altrimenti ogni gruppo di nodi di testo vicini, e gli
 * attributi letti o annunciati. I `value` dei campi sono dati dell'utente e non si leggono (salvo i pulsanti `input`).
 */
export function extractUnits(root: Element): Unita[] {
    const out: Unita[] = [];
    const push = (text: string, element: Element, attributo?: string) => { if (text.trim()) out.push({ text: text.trim(), element, attributo }); };
    const walk = (el: Element) => {
        if (SALTATI.has(el.tagName)) return;
        for (const name of ATTRIBUTI_VISIBILI) {
            const value = el.getAttribute(name);
            if (value) push(value, el, name);
        }
        if (el.tagName === 'INPUT' && /^(button|submit|reset)$/.test(el.getAttribute('type') ?? '')) push(el.getAttribute('value') ?? '', el, 'value');
        if (el.tagName === 'TEXTAREA') return;
        const nodes = [...el.childNodes];
        const direct = nodes.some(n => n.nodeType === 3 && n.textContent?.trim());
        if (direct && soloInline(el)) {
            push(testoCon(el), el);
            for (const child of el.querySelectorAll('*')) {
                for (const name of ATTRIBUTI_VISIBILI) { const value = child.getAttribute(name); if (value) push(value, child, name); }
            }
            return;
        }
        let run = '';
        for (const node of nodes) {
            if (node.nodeType === 3) { run += node.textContent ?? ''; continue; }
            if (node.nodeType !== 1) continue;
            push(run, el);
            run = '';
            walk(node as Element);
        }
        push(run, el);
    };
    walk(root);
    return out;
}
