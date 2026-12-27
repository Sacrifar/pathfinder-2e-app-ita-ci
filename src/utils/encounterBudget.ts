/**
 * Difficolta' e XP degli incontri (fase 6 L10). Regole: GM Core, «Encounter Budget» (budget e aggiustamento per PG),
 * «Creature XP and Role» (XP per differenza di livello) e «Hazard XP». Una sola modalita': budget ufficiale per 4 PG,
 * aggiustato per ogni PG in piu' o in meno. Niente tesoro.
 */

export type Threat = 'trivial' | 'low' | 'moderate' | 'severe' | 'extreme';

export const THREATS: readonly Threat[] = ['trivial', 'low', 'moderate', 'severe', 'extreme'];

/** Budget per 4 PG e aggiustamento per ogni PG di differenza (GM Core, tabella «Encounter Budget»; «Trivial» e' «40 o meno»). */
const THREAT_TABLE: Record<Threat, { budget: number; perCharacter: number }> = {
    trivial: { budget: 40, perCharacter: 10 },
    low: { budget: 60, perCharacter: 20 },
    moderate: { budget: 80, perCharacter: 20 },
    severe: { budget: 120, perCharacter: 30 },
    extreme: { budget: 160, perCharacter: 40 },
};

/** XP per differenza di livello (creatura - gruppo) da -4 a +4 (GM Core, «Creature XP and Role»). */
const CREATURE_XP: Record<number, number> = { [-4]: 10, [-3]: 15, [-2]: 20, [-1]: 30, 0: 40, 1: 60, 2: 80, 3: 120, 4: 160 };
/** Pericoli (GM Core, «Hazard XP»): semplice, complesso. Il complesso a +4 e' 150 nella tabella (non 160 come un mostro). */
const HAZARD_XP: Record<number, { simple: number; complex: number }> = {
    [-4]: { simple: 2, complex: 10 },
    [-3]: { simple: 3, complex: 15 },
    [-2]: { simple: 4, complex: 20 },
    [-1]: { simple: 6, complex: 30 },
    0: { simple: 8, complex: 40 },
    1: { simple: 12, complex: 60 },
    2: { simple: 16, complex: 80 },
    3: { simple: 24, complex: 120 },
    4: { simple: 30, complex: 150 },
};

/** Livelli ammessi per un pericolo inserito a mano. */
export const MIN_HAZARD_LEVEL = -1;
export const MAX_HAZARD_LEVEL = 30;
export const MIN_PARTY_LEVEL = 1;
export const MAX_PARTY_LEVEL = 20;
/** Fascia di livelli (rispetto al gruppo) per cui il manuale da un valore di XP. */
export const MAX_LEVEL_GAP = 4;

/** Esito del confronto fra il livello di una creatura (o pericolo) e quello del gruppo. */
export type XpStatus = 'ok' | 'too-strong' | 'too-weak' | 'invalid';

function assertFinite(value: number, what: string): void {
    if (!Number.isFinite(value)) throw new RangeError(`${what} non valido: ${value}`);
}

/**
 * Mai un'eccezione: un livello non intero (es. 2.5 da un backup importato) e' «non valido», cosi' il pannello non si rompe
 * ma la voce non si conta e viene segnalata.
 */
export function creatureXpStatus(partyLevel: number, level: number): XpStatus {
    if (!Number.isInteger(partyLevel) || !Number.isInteger(level)) return 'invalid';
    const diff = level - partyLevel;
    if (diff > MAX_LEVEL_GAP) return 'too-strong';
    if (diff < -MAX_LEVEL_GAP) return 'too-weak';
    return 'ok';
}

/**
 * XP di una creatura per un gruppo del livello dato. `null` se la differenza esce da -4..+4: il manuale non da
 * un valore (la tabella senza livello copre fino a +7, ma e' un'altra regola) e non e' «0 XP»; chi chiama deve avvisare.
 */
export function creatureXp(partyLevel: number, level: number): number | null {
    if (creatureXpStatus(partyLevel, level) !== 'ok') return null;
    return CREATURE_XP[level - partyLevel];
}

/** XP di un pericolo (semplice o complesso). `null` fuori da -4..+4, come per le creature. */
export function hazardXp(partyLevel: number, level: number, complex: boolean): number | null {
    if (creatureXpStatus(partyLevel, level) !== 'ok') return null;
    const row = HAZARD_XP[level - partyLevel];
    return complex ? row.complex : row.simple;
}

function assertPartySize(partySize: number): void {
    if (!Number.isInteger(partySize) || partySize < 1) throw new RangeError(`Numero di PG non valido: ${partySize}`);
}

/** Budget di ogni fascia, aggiustato per il numero di PG (±aggiustamento per ogni PG oltre o sotto il quarto). */
export function adjustedBudgets(partySize: number): Record<Threat, number> {
    assertPartySize(partySize);
    const budgets = {} as Record<Threat, number>;
    for (const threat of THREATS) {
        const { budget, perCharacter } = THREAT_TABLE[threat];
        budgets[threat] = Math.max(0, budget + perCharacter * (partySize - 4));
    }
    return budgets;
}

/**
 * Le fasce con spazio proprio per quel numero di PG. Con 1-2 PG il budget aggiustato di una fascia puo' arrivare a 0 o
 * uguagliare quello della precedente (es. con 1 PG «Basso» = 0, sotto «Banale» = 10): la fascia di larghezza nulla si salta.
 */
export function visibleThreats(partySize: number): Threat[] {
    const budgets = adjustedBudgets(partySize);
    const shown: Threat[] = [];
    for (const threat of THREATS) {
        const previous = shown[shown.length - 1];
        if (previous === undefined || budgets[threat] > budgets[previous]) shown.push(threat);
    }
    return shown;
}

/**
 * Fascia dell'incontro come in Foundry: la piu' alta il cui budget (aggiustato) e' raggiunto dagli XP; sotto il budget
 * della fascia «Basso» e' «Banale». 61 XP con 4 PG sono «Basso» (60 raggiunto), 80 «Moderato», 59 «Banale».
 * Oltre il budget estremo resta «estremo» (chi mostra il risultato confronta con `adjustedBudgets` per dire che lo supera).
 */
export function encounterRating(xp: number, partySize: number): Threat {
    assertFinite(xp, 'XP');
    if (xp < 0) throw new RangeError(`Gli XP non possono essere negativi: ${xp}`);
    const budgets = adjustedBudgets(partySize);
    let rating: Threat = 'trivial';
    for (const threat of visibleThreats(partySize)) {
        if (xp >= budgets[threat]) rating = threat;
    }
    return rating;
}

export interface EncounterCreature { level: number; name?: string }
export interface EncounterHazard { level: number; complex: boolean; name?: string }

export interface EncounterIssue {
    kind: 'creature' | 'hazard';
    /** Posizione nell'elenco passato (creature o pericoli, separatamente). */
    index: number;
    name?: string;
    level: number;
    status: Exclude<XpStatus, 'ok'>;
}

export interface EncounterTotal {
    xp: number;
    threat: Threat;
    /** Creature o pericoli fuori fascia: non entrano nel totale e vanno mostrati all'utente. */
    issues: EncounterIssue[];
}

/** Totale XP dell'incontro e fascia. Le voci fuori da -4..+4 non si sommano ma compaiono in `issues`. */
export function encounterTotal(
    partyLevel: number,
    partySize: number,
    creatures: readonly EncounterCreature[],
    hazards: readonly EncounterHazard[] = [],
): EncounterTotal {
    let xp = 0;
    const issues: EncounterIssue[] = [];
    creatures.forEach((creature, index) => {
        const value = creatureXp(partyLevel, creature.level);
        if (value === null) {
            issues.push({ kind: 'creature', index, ...(creature.name ? { name: creature.name } : {}), level: creature.level, status: creatureXpStatus(partyLevel, creature.level) as Exclude<XpStatus, 'ok'> });
        } else xp += value;
    });
    hazards.forEach((hazard, index) => {
        const value = hazardXp(partyLevel, hazard.level, hazard.complex);
        if (value === null) {
            issues.push({ kind: 'hazard', index, ...(hazard.name ? { name: hazard.name } : {}), level: hazard.level, status: creatureXpStatus(partyLevel, hazard.level) as Exclude<XpStatus, 'ok'> });
        } else xp += value;
    });
    return { xp, threat: encounterRating(xp, partySize), issues };
}

/** Esito della lettura di un campo numerico: vuoto (nessun valore), valido, oppure non valido (da mostrare, mai da ignorare). */
export type WholeNumberInput = { kind: 'empty' } | { kind: 'valid'; value: number } | { kind: 'invalid' };

export function validateBoundedInteger(text: string, min: number, max: number): WholeNumberInput {
    if (text.trim() === '') return { kind: 'empty' };
    const value = Number(text);
    return Number.isInteger(value) && value >= min && value <= max ? { kind: 'valid', value } : { kind: 'invalid' };
}

/** Come `validateBoundedInteger` ma senza distinguere vuoto e non valido (`undefined`): solo per chi non deve mostrare l'errore. */
export function parseBoundedInteger(text: string, min: number, max: number): number | undefined {
    const input = validateBoundedInteger(text, min, max);
    return input.kind === 'valid' ? input.value : undefined;
}

export interface TableEntry { name: string; isMonster: boolean; monsterId?: string }

/**
 * Le creature della tabella dell'incontro con il loro livello (dal bestiario). I combattenti veloci o con un mostro
 * non piu' nel bestiario non hanno livello: non si contano, ma si dice quanti sono. I giocatori non sono creature.
 */
export function creaturesFromTable(
    entries: readonly TableEntry[],
    levelOf: (monsterId: string) => number | undefined,
): { creatures: EncounterCreature[]; untracked: number } {
    const creatures: EncounterCreature[] = [];
    let untracked = 0;
    for (const entry of entries) {
        if (!entry.isMonster) continue;
        const level = entry.monsterId ? levelOf(entry.monsterId) : undefined;
        if (typeof level === 'number' && Number.isFinite(level)) creatures.push({ level, name: entry.name });
        else untracked += 1;
    }
    return { creatures, untracked };
}

export interface PartyOverride { level?: number; size?: number }
export interface Party {
    /** `null` finche' nessun livello e' noto (nessun PG con livello e nessuna correzione): niente calcolo, non un livello 0. */
    level: number | null;
    size: number;
}

const isValidLevel = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= MIN_PARTY_LEVEL && value <= MAX_PARTY_LEVEL;
const isValidSize = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12;

/**
 * Livello e numero dei PG: derivati dai membri collegati (livello medio arrotondato; i membri senza `level`, pubblicati da
 * versioni vecchie, contano come PG ma non per il livello), con la correzione a mano che vince. Una correzione non valida si ignora.
 */
export function deriveParty(memberLevels: readonly (number | undefined)[], override: PartyOverride = {}): Party {
    const known = memberLevels.filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
    const derivedLevel = known.length > 0
        ? Math.min(MAX_PARTY_LEVEL, Math.max(MIN_PARTY_LEVEL, Math.round(known.reduce((sum, value) => sum + value, 0) / known.length)))
        : null;
    return {
        level: isValidLevel(override.level) ? override.level : derivedLevel,
        size: isValidSize(override.size) ? override.size : memberLevels.length,
    };
}

/** Colore dell'archivio: livello della creatura rispetto al gruppo. Il numero si mostra sempre accanto al colore. */
export type RelativeLevelBand = 'too-weak' | 'below' | 'even' | 'above' | 'too-strong';

/** `null` se il livello non e' un intero valido: nessun colore (e nessuna eccezione). */
export function relativeLevelBand(partyLevel: number, level: number): RelativeLevelBand | null {
    const status = creatureXpStatus(partyLevel, level);
    if (status === 'invalid') return null;
    if (status === 'too-strong') return 'too-strong';
    if (status === 'too-weak') return 'too-weak';
    const diff = level - partyLevel;
    return diff === 0 ? 'even' : diff > 0 ? 'above' : 'below';
}
