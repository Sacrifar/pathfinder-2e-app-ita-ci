/**
 * Glossario delle abilità dei mostri (F6 L17-3).
 *
 * Nei dati Foundry le abilità universali dei mostri (Grab, Constrict, Regeneration...) sono solo un
 * nome: il testo (`@Localize[PF2E.NPC.Abilities.Glossary.Grab]`) non è importato. Qui c'è una voce per
 * ogni abilità del pack `bestiary-ability-glossary-srd`, con una spiegazione breve NOSTRA nelle chiavi
 * `gm.glossary.<slug>` di `en.ts`/`it.ts` (mai copia del manuale; regole verificate sul Monster Core,
 * glossario pp. 358-360).
 *
 * Gli effetti scritti sul Colpo («… plus grab», «plus knockdown») sono un sottoinsieme: `parseAttackEffects`
 * li riconosce nella stringa del danno e `explainAttackEffect` dà la chiave del testo.
 */

import { degreeOfSuccess, type DegreeOfSuccess } from './gmCheatCombat';

/** Che prova serve per l'effetto: `none` = automatico. Per Grab è un solo campo: cambiarlo qui cambia la riga mostrata. */
export type GlossaryCheck = 'none' | 'athletics-fortitude' | 'athletics-reflex';

export type StrikeEffectBase = 'grab' | 'knockdown' | 'push' | 'pull';

export interface GlossaryStrike {
    base: StrikeEffectBase;
    /** «Improved»: azione gratuita subito dopo il Colpo che lo elenca. */
    improved: boolean;
    check: GlossaryCheck;
    /** Mostra la CD per Sfuggire (CD di Atletica del mostro): solo per la presa. */
    escape: boolean;
    /** Termine italiano dell'app per la manovra (Afferrare, Sgambettare, Spingere, Tirare). */
    nameIt: string;
}

export interface GlossaryEntry {
    /** Slug del file nel pack `bestiary-ability-glossary-srd`. */
    slug: string;
    /** Nome inglese come compare nelle azioni delle creature. */
    name: string;
    /** Altri nomi con cui compare (nomi pre-Remaster). */
    aliases?: string[];
    /** Chiave del testo breve in `en.ts` / `it.ts`. */
    textKey: string;
    strike?: GlossaryStrike;
}

const entry = (slug: string, name: string, extra: Partial<GlossaryEntry> = {}): GlossaryEntry =>
    ({ slug, name, textKey: `gm.glossary.${slug}`, ...extra });

const strike = (base: StrikeEffectBase, improved: boolean, check: GlossaryCheck, nameIt: string): GlossaryStrike =>
    ({ base, improved, check, escape: base === 'grab', nameIt });

// Grab (regola Remaster, Monster Core p. 359; decisione coordinatore 2026-11-15, corregge D11): dopo il Colpo il mostro TENTA di
// Afferrare (Atletica contro Tempra, critico = Trattenuto, successo = Afferrato, senza penalità per attacchi multipli); solo il
// rinnovo di una presa già in corso è automatico. «automatically Grabs» è testo pre-Remaster (Book of the Dead).
const GRAB_CHECK: GlossaryCheck = 'athletics-fortitude';

export const GLOSSARY_ENTRIES: readonly GlossaryEntry[] = [
    entry('all-around-vision', 'All-Around Vision'),
    entry('aquatic-ambush', 'Aquatic Ambush'),
    entry('at-will-spells', 'At-Will Spells'),
    entry('attack-of-opportunity', 'Attack of Opportunity'),
    entry('aura', 'Aura'),
    entry('buck', 'Buck'),
    entry('catch-rock', 'Catch Rock'),
    entry('change-formation', 'Change Formation'),
    entry('change-shape', 'Change Shape'),
    entry('constant-spells', 'Constant Spells'),
    entry('constrict', 'Constrict'),
    entry('coven', 'Coven'),
    entry('darkvision', 'Darkvision'),
    entry('disease', 'Disease'),
    entry('engulf', 'Engulf'),
    entry('fast-healing', 'Fast Healing'),
    entry('ferocity', 'Ferocity'),
    entry('form-up', 'Form Up'),
    entry('frightful-presence', 'Frightful Presence'),
    entry('grab', 'Grab', { strike: strike('grab', false, GRAB_CHECK, 'Afferrare') }),
    entry('greater-constrict', 'Greater Constrict'),
    entry('greater-darkvision', 'Greater Darkvision'),
    entry('improved-grab', 'Improved Grab', { strike: strike('grab', true, GRAB_CHECK, 'Afferrare Migliorato') }),
    entry('improved-knockdown', 'Improved Knockdown', { strike: strike('knockdown', true, 'athletics-reflex', 'Sgambettare Migliorato') }),
    entry('improved-push', 'Improved Push', { strike: strike('push', true, 'athletics-fortitude', 'Spingere Migliorato') }),
    entry('knockdown', 'Knockdown', { strike: strike('knockdown', false, 'athletics-reflex', 'Sgambettare') }),
    entry('lifesense', 'Lifesense'),
    entry('light-blindness', 'Light Blindness'),
    entry('low-light-vision', 'Low-Light Vision', { aliases: ['Low Light Vision'] }),
    entry('nimble-dodge', 'Nimble Dodge'),
    entry('poison', 'Poison'),
    entry('power-attack', 'Power Attack'),
    entry('pull', 'Pull', { strike: strike('pull', false, 'athletics-fortitude', 'Tirare') }),
    entry('push', 'Push', { strike: strike('push', false, 'athletics-fortitude', 'Spingere') }),
    entry('reactive-strike', 'Reactive Strike'),
    entry('regeneration', 'Regeneration'),
    entry('rend', 'Rend'),
    entry('retributive-strike', 'Retributive Strike'),
    entry('scent', 'Scent'),
    entry('shield-block', 'Shield Block'),
    entry('sneak-attack', 'Sneak Attack'),
    entry('stench', 'Stench'),
    entry('swallow-whole', 'Swallow Whole'),
    entry('swarm-mind', 'Swarm Mind'),
    entry('telepathy', 'Telepathy'),
    entry('thoughtsense', 'Thoughtsense'),
    entry('throw-rock', 'Throw Rock'),
    entry('trample', 'Trample'),
    entry('tremorsense', 'Tremorsense'),
    entry('troop-defenses', 'Troop Defenses'),
    entry('troop-movement', 'Troop Movement'),
    entry('void-healing', 'Void Healing', { aliases: ['Negative Healing'] }),
    entry('wavesense', 'Wavesense'),
];

/** Voci del pack senza spiegazione, con il motivo: non sono abilità generiche ma voci specifiche di una creatura. */
export const GLOSSARY_EXCLUDED: Readonly<Record<string, string>> = {
    '1-status-to-all-saves-vs-magic': 'bonus fisso della singola creatura, non un\'abilità condivisa',
    'masters-eye': 'azione di scrutamento di una sola famiglia di creature',
};

const normalizeName = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '');

const bySlug = new Map(GLOSSARY_ENTRIES.map(item => [item.slug, item]));
const byName = new Map<string, GlossaryEntry>();
for (const item of GLOSSARY_ENTRIES) {
    for (const name of [item.name, ...(item.aliases ?? [])]) byName.set(normalizeName(name), item);
}

export const getGlossaryEntry = (slug: string): GlossaryEntry | undefined => bySlug.get(slug);

/** Voce del glossario per il nome di un'azione di creatura («Grab», «Regeneration 15», «Frightful Presence (aura)»); `undefined` se non è del glossario. */
export function findGlossaryEntry(actionName: string): GlossaryEntry | undefined {
    // Numeri e parentesi in coda ("Regeneration 20 (deactivated by acid)") non fanno parte del nome
    const base = actionName.replace(/\([^)]*\)/g, ' ').replace(/\s+\d[\d\s+/-]*$/, '').trim();
    return base ? byName.get(normalizeName(base)) : undefined;
}

export interface AttackEffect {
    entry: GlossaryEntry;
    /** Testo come scritto sul Colpo, es. «improved grab» o «push 10 feet». */
    token: string;
}

const EFFECT_PATTERN = /^(improved[\s-]+)?(grab|knockdown|push|pull)\b/i;
// Match the longest Italian label first («Afferrare Migliorato» before «Afferrare»).
const italianStrikes = GLOSSARY_ENTRIES.filter(e => e.strike)
    .map(entry => ({ entry, name: entry.strike!.nameIt.toLowerCase() }))
    .sort((a, b) => b.name.length - a.name.length);

/** Chiave del testo breve per un effetto di Colpo («improved-grab», «Push 10 feet»); `undefined` se non è un effetto del glossario. */
export function explainAttackEffect(effect: string): string | undefined {
    return attackEffectEntry(effect)?.textKey;
}

function attackEffectEntry(effect: string): GlossaryEntry | undefined {
    const match = EFFECT_PATTERN.exec(effect.trim());
    if (!match) {
        const text = effect.trim().toLowerCase();
        return italianStrikes.find(({ name }) => text.startsWith(name) && !/^\p{L}/u.test(text.slice(name.length)))?.entry;
    }
    // «improved pull» non esiste nel glossario: in quel caso nessuna spiegazione, meglio che una sbagliata
    return bySlug.get(`${match[1] ? 'improved-' : ''}${match[2].toLowerCase()}`);
}

/**
 * Effetti del glossario scritti dopo il danno di un Colpo («1d10+4 piercing plus grab», «2d8 bludgeoning plus improved grab, knockdown»).
 * Gli effetti propri della creatura (veleni, malattie) e i dadi di danno vengono ignorati.
 */
export function parseAttackEffects(damage: string): AttackEffect[] {
    const found: AttackEffect[] = [];
    for (const token of damage.split(/\s+(?:plus|più)\s+|,(?!\d)\s*/i)) {
        const trimmed = token.trim();
        // «Push or Pull 5 feet» (B467): due effetti alternativi con la stessa distanza, entrambi riconosciuti (stesso testo)
        const [first, second] = trimmed.split(/\s+(?:or|o)\s+/i, 2);
        const main = attackEffectEntry(first);
        const items = main && second ? [main, attackEffectEntry(second)] : [main];
        for (const item of items) {
            if (item && !found.some(other => other.entry === item)) found.push({ entry: item, token: trimmed });
        }
    }
    return found;
}

// ---------------------------------------------------------------------------
// Esito della manovra tentata dopo il Colpo (F6 L17-8). Player Core pp. 235-236: Grapple, Trip, Shove, Reposition.
//   Grapple: critico Trattenuto, successo Afferrato (fino alla fine del prossimo turno del mostro), fallimento nessuna nuova presa
//            (se c'era già, finisce), fallimento critico: la presa finisce e il bersaglio può Afferrare il mostro o farlo cadere prono.
//   Trip:    critico prono + 1d6 contundente, successo prono, fallimento critico il mostro cade prono.
//   Shove:   critico spinto fino a 3 m (può avanzare dietro), successo 1,5 m, fallimento critico il mostro cade prono.
//   Reposition: critico fino a 3 m, successo 1,5 m, fallimento critico: il bersaglio può spostare il mostro fino a 1,5 m
//               come se lo avesse Riposizionato (Player Core p. 235).
//   Push/Pull che elencano una distanza (Monster Core p. 359): con un successo vale quella distanza.
// ---------------------------------------------------------------------------

export type ManeuverDegree = DegreeOfSuccess;

/** Condizioni (id delle condizioni dell'app) che il bersaglio subisce con quel grado della manovra. */
export function outcomeConditions(effect: StrikeEffectBase, degree: ManeuverDegree): string[] {
    if (effect === 'grab') return degree === 'criticalSuccess' ? ['restrained'] : degree === 'success' ? ['grabbed'] : [];
    if (effect === 'knockdown') return degree === 'criticalSuccess' || degree === 'success' ? ['prone'] : [];
    return [];
}

const NOTES: Readonly<Record<StrikeEffectBase, readonly ManeuverDegree[]>> = {
    grab: ['failure', 'criticalFailure'],
    knockdown: ['criticalSuccess', 'criticalFailure'],
    push: ['criticalSuccess', 'success', 'criticalFailure'],
    pull: ['criticalSuccess', 'success', 'criticalFailure'],
};

/**
 * Distanza in piedi scritta sul Colpo («Push 10 feet», «Pull 5 ft»); `null` se non c'è. Solo per Push e Pull: per gli altri
 * effetti un numero accanto al nome non è una distanza.
 */
export function strikeDistanceFeet(token: string): number | null {
    const metric = /^(?:spingere|tirare)\b.*?\b(\d+(?:[.,]\d+)?)\s*m\b/i.exec(token.trim());
    if (metric) return Number(metric[1].replace(',', '.')) * 5 / 1.5;
    const match = /^(?:improved[\s-]+)?(?:push|pull)\b.*?\b(\d+)[-\s]*(?:feet|foot|ft)\b/i.exec(token.trim());
    return match ? Number(match[1]) : null;
}

/**
 * Chiave della frase che spiega il resto dell'esito (spostamento, danno del critico, conseguenze sul mostro); `null` se non c'è nulla da aggiungere.
 * Con una distanza scritta sul Colpo, il successo di Push e Pull usa la variante `.successDistance` (testo con `{distance}`).
 */
export function outcomeNoteKey(effect: StrikeEffectBase, degree: ManeuverDegree, distanceFeet?: number | null): string | null {
    if (!NOTES[effect].includes(degree)) return null;
    if (degree === 'success' && distanceFeet && (effect === 'push' || effect === 'pull')) return `gm.maneuver.note.${effect}.successDistance`;
    return `gm.maneuver.note.${effect}.${degree}`;
}

export interface ManeuverOutcome {
    degree: ManeuverDegree;
    conditions: string[];
    noteKey: string | null;
    /** Distanza del Colpo da scrivere nella frase `.successDistance`. */
    distanceFeet: number | null;
}

/** Grado e conseguenze della prova di Atletica del mostro contro la CD del bersaglio; `null` se la CD manca o non è valida. */
export function maneuverOutcome({ effect, total, natural, dc, distanceFeet }: { effect: StrikeEffectBase; total: number; natural?: number; dc: number | null; distanceFeet?: number | null }): ManeuverOutcome | null {
    if (dc === null || !Number.isFinite(dc) || !Number.isFinite(total)) return null;
    const degree = degreeOfSuccess({ total, dc, natural });
    return { degree, conditions: outcomeConditions(effect, degree), noteKey: outcomeNoteKey(effect, degree, distanceFeet), distanceFeet: distanceFeet ?? null };
}

/** CD per Sfuggire alla presa di un mostro = 10 + modificatore di Atletica (anche «Atletica» per i mostri creati a mano); `null` se manca. */
export function escapeDcFromSkills(skills: string): number | null {
    const bonus = athleticsBonusFromSkills(skills);
    return bonus === null ? null : 10 + bonus;
}

/** Modificatore di Atletica stampato nell'elenco abilità («Acrobatics +8, Athletics +14» → 14); `null` se manca. Parentesi escluse. */
export function athleticsBonusFromSkills(skills: string): number | null {
    let depth = 0, start = 0;
    const parts: string[] = [];
    for (let i = 0; i <= skills.length; i++) {
        const ch = skills[i];
        if (ch === '(' || ch === '[') depth++;
        else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
        else if (i === skills.length || (depth === 0 && /[,;\n]/.test(ch))) {
            parts.push(skills.slice(start, i));
            start = i + 1;
        }
    }
    for (const part of parts) {
        const match = /^\s*(athletics|atletica)\s+([+\-−–])\s*(\d+)/i.exec(part);
        if (match) return (match[2] === '+' ? 1 : -1) * Number(match[3]);
    }
    return null;
}
