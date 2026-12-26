import type { Character, EquippedItem } from '../types';

/**
 * Attivazioni degli oggetti Foundry lette dalla description raw («Activate—Nome» / «Attivazione—Nome»).
 * Funzione pura: dal testo HTML (EN, con l'IT opzionale per i testi) alla lista di attivazioni con costo in azioni,
 * tratti, frequenza, innesco, requisiti, effetto, danni `@Damage` e prove `@Check`.
 */

export type ActionOption = '1' | '2' | '3' | 'free' | 'reaction';
export type ActivationCost = '1' | '2' | '3' | 'free' | 'reaction' | 'variable' | 'time' | 'none';

export interface ActivationDamage {
    /** Formula tirabile dei dadi, senza tipo («6d6») */
    formula: string;
    /** Tipo di danno in inglese («piercing», «persistent fire»…), '' se senza tipo */
    type: string;
    /** Costo in azioni a cui il danno si riferisce (Anello dell'Ariete: 1/2/3 azioni), se il paragrafo lo indica */
    forActions?: '1' | '2' | '3';
}

export interface ActivationCheck {
    /** reflex | fortitude | will | perception | flat | nome di abilità… (minuscolo, inglese) */
    type: string;
    dc?: number;
    basic: boolean;
    /** La prova la fa un'altra creatura (non chi usa l'oggetto): solo informazione, come i tiri salvezza */
    other?: boolean;
}

export interface ItemActivation {
    /** Posizione nell'oggetto (0, 1, …) */
    index: number;
    /** Nome dopo «Activate—»; assente se l'oggetto ha una sola attivazione senza nome */
    name?: string;
    cost: ActivationCost;
    /** Solo per cost 'time': «1 minute», «10 minutes», «1 hour»… */
    time?: string;
    /** «A or more»: le azioni spese cambiano l'effetto (1-3) */
    orMore?: boolean;
    /** Più glifi nell'intestazione (cost 'variable'): i costi indicati, nell'ordine; con `costRange` è un intervallo («1 to 3»), altrimenti una scelta («1 or 2») */
    costOptions?: ActionOption[];
    costRange?: boolean;
    /** Tratti in minuscolo, come scritti (inglesi se la sorgente è l'EN) */
    traits: string[];
    /** HTML raw (con @Check/@UUID…) di frequenza, innesco e requisiti */
    frequency?: string;
    trigger?: string;
    requirements?: string;
    /** HTML raw dell'effetto (label «Effect» esclusa; senza Craft Requirements) */
    effectHtml: string;
    damages: ActivationDamage[];
    checks: ActivationCheck[];
    /** L'effetto comincia con un Colpo: i danni extra si tirano solo «se colpisci» */
    requiresStrike: boolean;
    /** «Cast a Spell»: l'attivazione lancia un incantesimo dell'oggetto (non ha danni propri) */
    castSpell: boolean;
}

const ACTIVATE_RE = /<strong>\s*((?:Activate|Attivazione|Attivare)\b[^<]*?)\s*<\/strong>/gi;
const LABELS: Record<'frequency' | 'trigger' | 'requirements' | 'effect', string> = {
    frequency: 'Frequency|Frequenza',
    trigger: 'Trigger|Innesco',
    requirements: 'Requirements|Requisiti',
    effect: 'Effect|Effetto',
};
/** Sezioni che chiudono l'ultima attivazione */
const END_RE = /<strong>\s*(?:Craft Requirements|Requisiti di Creazione|Requisiti di Costruzione)\s*<\/strong>/i;

function labelRe(key: keyof typeof LABELS): RegExp {
    return new RegExp(`<strong>\\s*(?:${LABELS[key]})\\s*<\\/strong>`, 'i');
}

/** Testo dopo l'etichetta, fino alla fine del paragrafo (o a `<hr`) */
function paragraphAfter(html: string, key: 'frequency' | 'trigger' | 'requirements'): string | undefined {
    const m = labelRe(key).exec(html);
    if (!m) return undefined;
    const rest = html.slice(m.index + m[0].length);
    const end = rest.search(/<\/p>|<hr|<br/i);
    const value = (end === -1 ? rest : rest.slice(0, end)).replace(/<[^>]*>/g, m2 => (/^<\/?(em|i|b|strong|span|a)\b/i.test(m2) ? m2 : '')).trim();
    return value || undefined;
}

const GLYPH_COST: Record<string, ActionOption> = { '1': '1', a: '1', '2': '2', '3': '3', f: 'free', r: 'reaction' };

function parseCost(headerRest: string): { cost: ActivationCost; time?: string; orMore?: boolean; costOptions?: ActionOption[]; costRange?: boolean } {
    const glyphs = [...headerRest.matchAll(/action-glyph[^>]*>\s*([^<]*?)\s*</gi)].map(m => GLYPH_COST[m[1].toLowerCase()]).filter(Boolean);
    const text = headerRest.replace(/<[^>]*>/g, ' ');
    const orMore = /\bor more\b|\bo più\b/i.test(text) ? true : undefined;
    const options = [...new Set(glyphs)];
    if (options.length > 1) {
        // «1 to 3» / «1 a 3»: un intervallo di azioni; «1 or 2», «r or a», «F or 1»: scelta fra costi
        const range = /\d\s*(?:to|a)\s*\d/i.test(text.replace(/\s+/g, ' ')) || /<\/span>\s*(?:to|a)\s*<span/i.test(headerRest);
        return { cost: 'variable', ...(range ? { costRange: true } : {}), costOptions: options };
    }
    if (options.length === 1) {
        const only = options[0];
        if (only === '1' && orMore) return { cost: 'variable', orMore };
        return { cost: only };
    }
    if (/action-glyph/i.test(headerRest)) return { cost: 'variable' }; // glifo sconosciuto
    const time = /(\d+)\s*(minutes?|hours?|days?|minuti?|ore|ora|giorni?|giorno)\b/i.exec(text);
    if (time) return { cost: 'time', time: `${time[1]} ${time[2].toLowerCase()}` };
    return { cost: 'none' };
}

function parseTraits(headerRest: string): { traits: string[]; strike: boolean } {
    const text = headerRest
        .replace(/<[^>]*>/g, ' ')
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
        .replace(/@UUID\[[^\]]*\]/g, ' ');
    const inner = /\(([^()]*)\)/.exec(text)?.[1] ?? text;
    // Senza parentesi il testo è «1 Interact», «2 command, Interact», «A Strike»: i tratti sono le parole dopo la cifra
    const tokens = inner.split(/[,;]/).map(s => s.replace(/^\s*(?:\d+|A|F|R)\b\s*/i, '').trim()).filter(Boolean);
    let strike = false;
    const traits: string[] = [];
    for (const tok of tokens) {
        const lower = tok.toLowerCase();
        if (lower === 'strike' || lower === 'colpo') { strike = true; continue; }
        // Un tratto è una sola parola (o con trattino); il resto («Cast a Spell», «1 minute», «add 1 action») no
        if (/^[a-zà-ÿ'-]+$/i.test(lower)) traits.push(lower);
    }
    return { traits, strike };
}

function parseChecks(html: string): ActivationCheck[] {
    const out: ActivationCheck[] = [];
    for (const m of html.matchAll(/@Check\[([^\]]*)\]/g)) {
        const parts = m[1].split('|').map(s => s.trim());
        const head = parts[0].replace(/^type:/, '').toLowerCase();
        const dc = parts.map(p => /^dc:(\d+)$/.exec(p)?.[1]).find(Boolean);
        // I tiri salvezza sono già sempre del bersaglio: la lettura del soggetto serve solo alle altre prove
        const other = !['reflex', 'fortitude', 'will'].includes(head) && checkIsOfOthers(html.slice(0, m.index));
        out.push({ type: head, dc: dc ? Number(dc) : undefined, basic: parts.includes('basic'), ...(other ? { other: true } : {}) });
    }
    return out;
}

/**
 * La prova la fa un'ALTRA creatura (Spider Gun «a creature in the webbing … must attempt», Sage's Lash «A creature can attempt»)? Si legge la frase
 * che precede il tag: un soggetto altrui («a creature», «the target», «each enemy»…, anche in italiano) rende la prova informativa, salvo che il
 * portatore sia il soggetto («you must succeed»). Nel dubbio (soggetto altrui presente) resta informativa; senza soggetto altrui è del portatore.
 */
function checkIsOfOthers(before: string): boolean {
    const text = before.replace(/<[^>]*>/g, ' ').replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1').replace(/@\w+\[[^\]]*\](?:\{[^}]*\})?/g, ' ');
    const sentence = text.split(/[.;:!?]\s/).pop() ?? text;
    const others = /\b(creatures?|targets?|enem(?:y|ies)|allies|ally|opponents?|foes?|creatur[ae]|bersagli?o?|nemic[oi]|alleat[oi]|avversari[oa]?)\b/i;
    let lastOther = -1;
    for (const m of sentence.matchAll(new RegExp(others.source, 'gi'))) lastOther = m.index ?? lastOther;
    if (lastOther < 0) return false;
    // «you must succeed» after the other subject: the bearer is the one who rolls
    // (in italiano il soggetto di solito manca: «devi effettuare una prova»)
    return !/\b(?:you|tu)\s+(?:must|need|attempt|have to)\b|\b(?:devi|dovrai|puoi|tenti|effettui|effettua|provi)\b/i.test(sentence.slice(lastOther));
}

/** Contenuti dei tag `@Damage[...]` (parentesi quadre annidate gestite per profondità) */
function damageTagContents(html: string): string[] {
    const out: string[] = [];
    const start = /@Damage\[/g;
    for (let m = start.exec(html); m; m = start.exec(html)) {
        let depth = 1;
        let i = m.index + m[0].length;
        const from = i;
        for (; i < html.length && depth > 0; i++) {
            if (html[i] === '[') depth++;
            else if (html[i] === ']') depth--;
        }
        if (depth === 0) out.push(html.slice(from, i - 1));
        start.lastIndex = i;
    }
    return out;
}

/** Un contenuto «6d6[piercing]», «2d6[persistent,fire],1d6[fire]|options:…» in termini (formula + tipo) */
/**
 * Chi tira la prova: i tiri salvezza (Riflessi/Tempra/Volontà) li tira il BERSAGLIO e il GM ne applica l'esito (il giocatore tira solo
 * il danno); le altre prove (semplice, di abilità, Percezione) le fa chi usa l'oggetto.
 */
export function checkRoller(check: Pick<ActivationCheck, 'type' | 'other'>): 'target' | 'bearer' {
    return check.other || ['reflex', 'fortitude', 'will'].includes(check.type) ? 'target' : 'bearer';
}

function splitDamage(content: string): { formula: string; type: string }[] {
    const parts: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of content.split('|')[0]) {
        if (ch === '[' || ch === '(') depth++;
        else if (ch === ']' || ch === ')') depth--;
        if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    if (cur.trim()) parts.push(cur);
    const out: { formula: string; type: string }[] = [];
    for (const part of parts) {
        const m = /^(.*?)\[([^\]]*)\]\s*$/.exec(part.trim());
        const formula = (m ? m[1] : part).trim();
        // Solo formule con numeri veri: le formule che dipendono dal personaggio («@actor.level») restano testo
        if (!/\d/.test(formula) || /[@a-ce-zA-CE-Z]/.test(formula.replace(/d(?=\d)/gi, ''))) continue;
        out.push({ formula, type: (m ? m[2] : '').split(',').map(s => s.trim()).filter(Boolean).join(' ') });
    }
    return out;
}

function parseDamages(effectHtml: string): ActivationDamage[] {
    const out: ActivationDamage[] = [];
    for (const chunk of effectHtml.split(/<\/p>|<\/li>|<hr\s*\/?>/i)) {
        const glyph = /^\s*(?:<p>|<li>)?\s*<span[^>]*action-glyph[^>]*>\s*([123])\s*<\/span>/i.exec(chunk)?.[1] as '1' | '2' | '3' | undefined;
        for (const { formula, type } of damageTagContents(chunk).flatMap(splitDamage)) {
            out.push({ formula, type, ...(glyph ? { forActions: glyph } : {}) });
        }
    }
    return out;
}

function parseSegment(segment: string, index: number): ItemActivation {
    const header = ACTIVATE_RE.exec(segment);
    ACTIVATE_RE.lastIndex = 0;
    const strongText = (header?.[1] ?? '').trim();
    const afterHeader = segment.slice((header?.index ?? 0) + (header?.[0].length ?? 0));
    const headerEnd = afterHeader.search(/<\/p>|<hr|<br/i);
    const headerRest = headerEnd === -1 ? afterHeader : afterHeader.slice(0, headerEnd);
    const body = headerEnd === -1 ? '' : afterHeader.slice(headerEnd);

    const nameMatch = /^(?:Activate|Attivazione)\s*[—–-]+\s*(.+)$/i.exec(strongText);
    const bareName = /^(?:Activate|Attivazione)$/i.test(strongText) ? undefined : strongText;
    const name = nameMatch ? nameMatch[1].trim() : bareName;

    const { cost, time, orMore, costOptions, costRange } = parseCost(headerRest);
    const { traits, strike: headerStrike } = parseTraits(headerRest);
    const castSpell = /Cast a Spell|Lanciare un Incantesimo|Lancia un Incantesimo/i.test(headerRest.replace(/<[^>]*>/g, ' ').replace(/@UUID\[[^\]]*\]/g, 'Cast a Spell'));

    const effectLabel = labelRe('effect').exec(body);
    let effectHtml: string;
    if (effectLabel) {
        effectHtml = body.slice(effectLabel.index + effectLabel[0].length);
    } else {
        // Nessuna etichetta «Effect»: il testo dopo i campi (frequenza, innesco, requisiti) e il separatore
        effectHtml = body.replace(/^<\/p>/i, '').replace(/<p>\s*<strong>\s*(?:Frequency|Frequenza|Trigger|Innesco|Requirements|Requisiti)\s*<\/strong>[^]*?<\/p>/gi, '');
    }
    effectHtml = effectHtml.replace(/^[\s]*(?:<\/p>)?\s*(?:<hr\s*\/?>)?\s*/i, '').replace(/^<p>\s*/i, '').trim();

    const text = effectHtml.replace(/<[^>]*>/g, ' ').replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1');
    const firstSentence = text.trim().slice(0, 140);
    const damages = parseDamages(effectHtml);
    const strikeInEffect = /\bStrike\b|\bColpo\b/.test(firstSentence) && !/Raise a Shield/i.test(firstSentence);

    return {
        index,
        ...(name ? { name } : {}),
        cost, ...(time ? { time } : {}), ...(orMore ? { orMore } : {}), ...(costOptions ? { costOptions } : {}), ...(costRange ? { costRange } : {}),
        traits,
        frequency: paragraphAfter(body, 'frequency'),
        trigger: paragraphAfter(body, 'trigger'),
        requirements: paragraphAfter(body, 'requirements'),
        effectHtml,
        damages,
        checks: parseChecks(effectHtml),
        requiresStrike: damages.length > 0 && (headerStrike || strikeInEffect),
        castSpell,
    };
}

function splitSegments(html: string): string[] {
    const starts: number[] = [];
    ACTIVATE_RE.lastIndex = 0;
    for (let m = ACTIVATE_RE.exec(html); m; m = ACTIVATE_RE.exec(html)) starts.push(m.index);
    ACTIVATE_RE.lastIndex = 0;
    return starts.map((s, i) => {
        let seg = html.slice(s, starts[i + 1] ?? html.length);
        const end = END_RE.exec(seg);
        if (end) seg = seg.slice(0, end.index);
        return seg;
    });
}

/**
 * Attivazioni di un oggetto dalla description raw inglese. Con `rawIt` (description italiana dello stesso oggetto)
 * i testi (nome, frequenza, innesco, requisiti, effetto) vengono dall'italiano se ha lo stesso numero di attivazioni;
 * costo, tratti, danni, prove e Colpo restano quelli dell'originale.
 */
export function parseItemActivations(rawEn: string | undefined, rawIt?: string): ItemActivation[] {
    if (!rawEn || !/<strong>\s*Activate/i.test(rawEn)) return [];
    const en = splitSegments(rawEn).map((seg, i) => parseSegment(seg, i));
    if (!rawIt) return en;
    const it = splitSegments(rawIt).map((seg, i) => parseSegment(seg, i));
    if (it.length !== en.length) return en;
    return en.map((a, i) => {
        const b = it[i];
        return {
            ...a,
            ...(b.name ? { name: b.name } : {}),
            frequency: b.frequency ?? a.frequency,
            trigger: b.trigger ?? a.trigger,
            requirements: b.requirements ?? a.requirements,
            effectHtml: b.effectHtml || a.effectHtml,
        };
    });
}

/** Parti di formula (senza tipo) del tipo di danno ripetuto: «(2d6) piercing» → «2d6» */
export function activationDamageFormula(d: ActivationDamage): string {
    return d.formula.replace(/^\((.*)\)$/, '$1');
}

/** Formula localizzata da mostrare/passare a `DamageFormula`: «6d6 piercing» (tipo in inglese: il componente lo traduce in icona) */
export function activationDamageText(d: ActivationDamage): string {
    return d.type ? `${activationDamageFormula(d)} ${d.type}` : activationDamageFormula(d);
}

/** Danni dell'attivazione che valgono per `actions` azioni spese (se i danni sono divisi per azioni; altrimenti tutti) */
export function damagesForActions(a: ItemActivation, actions?: '1' | '2' | '3'): ActivationDamage[] {
    if (!actions || !a.damages.some(d => d.forActions)) return a.damages;
    return a.damages.filter(d => d.forActions === actions);
}

/** Dati dell'oggetto di gioco che servono per leggere le attivazioni (da `getGear()`/`getArmor()`/…) */
export interface ActivationSourceData {
    name: string;
    nameIt?: string;
    traits: string[];
    rawDescription?: string;
    rawDescriptionIt?: string;
}

export interface ActiveItemActivations {
    /** Chiave dell'oggetto nell'inventario (`itemKey`) */
    key: string;
    entry: EquippedItem;
    source: ActivationSourceData;
    activations: ItemActivation[];
}

function isEquippedAs(character: Character, entry: EquippedItem, slot: 'armor' | 'shield'): boolean {
    const id = slot === 'armor' ? character.equippedArmor : character.equippedShield;
    const instanceId = slot === 'armor' ? character.equippedArmorInstanceId : character.equippedShieldInstanceId;
    if (!id || id !== entry.id) return false;
    if (instanceId) return entry.instanceId === instanceId;
    return (character.equipment ?? []).find(e => e.id === id) === entry;
}

/**
 * L'oggetto si può attivare adesso? Con il tratto «invested» solo se è investito; senza, se è indossato, impugnato o
 * è l'armatura/lo scudo in uso. Gli oggetti nello zaino o a portata di mano non si attivano da qui.
 */
export function canActivateItem(character: Character, entry: EquippedItem, traits: string[]): boolean {
    if (traits.some(t => t.toLowerCase() === 'invested')) return !!entry.invested;
    return !!entry.worn || !!entry.wielded || !!entry.invested || isEquippedAs(character, entry, 'armor') || isEquippedAs(character, entry, 'shield');
}

/** Attivazioni degli oggetti ufficiali in uso del personaggio (gli oggetti personalizzati hanno le loro, strutturate) */
export function collectActiveItemActivations(character: Character, lookup: (id: string) => ActivationSourceData | undefined, language: 'en' | 'it' = 'en'): ActiveItemActivations[] {
    const out: ActiveItemActivations[] = [];
    for (const entry of character.equipment ?? []) {
        if (entry.custom || entry.grantedInactive || entry.temporaryOf) continue;
        const source = lookup(entry.id);
        if (!source?.rawDescription || !canActivateItem(character, entry, source.traits ?? [])) continue;
        const activations = parseItemActivations(source.rawDescription, language === 'it' ? source.rawDescriptionIt : undefined).filter(isDisplayableActivation);
        if (activations.length === 0) continue;
        out.push({ key: entry.instanceId || entry.id, entry, source, activations });
    }
    return out;
}

/** Il parser legge qualcosa di utile oltre al testo? (per l'interfaccia: nasconde «Cast a Spell» dei bastoni, già gestiti altrove) */
export function isDisplayableActivation(a: ItemActivation): boolean {
    return !a.castSpell || a.damages.length > 0;
}
