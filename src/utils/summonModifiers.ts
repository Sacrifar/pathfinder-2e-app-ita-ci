/**
 * Modificatori manuali di una creatura evocata (lotto E6): interruttori sulla scheda che la potenziano e che cambiano davvero i dati
 * della creatura (PF temporanei, statblock), mai solo un'etichetta e mai accesi da soli. Funzioni pure.
 *
 * Fonti (descrizioni complete dei dati):
 * - Staff of Summoning / Staff of the Dead: «Creatures summoned using this staff gain a number of temporary Hit Points equal to the
 *   rank of the spell used to summon them.» (anche le versioni Greater e Major).
 * - Summoning Handscroll: «If your next action is to Cast a prepared summon spell, you infuse one of the summoned creatures with the
 *   spell's energies, causing it to arrive with 10 temporary Hit Points that last for up to 1 minute.» (una volta al giorno).
 * - Primal Summons (talento druido 12, incantesimo d'ordine): «If your next action is to cast either Summon Animal or Summon Plant or
 *   Fungus, choose air, earth, fire, metal, water or wood; the creature you summon gains the corresponding abilities.»
 *   Air: fly 60 ft. Earth: burrow 20 ft, land Speed -10 ft (min 5 ft), resistance 5 physical. Fire: Strikes +1d6 fire, resistance 10
 *   fire, weakness 5 cold and water. Metal: Strikes +1d6 electricity, resistance 5 electricity. Water: swim 60 ft, 1 action Shove after
 *   a melee attack, resistance 5 fire. Wood: climb 30 ft, resistance 2 bludgeoning and piercing.
 * - Thoughtform Summoning (talento psichico 4): «Whenever you summon a creature, you can choose to instead create a psychic construct
 *   of that creature. This grants it resistance to physical damage equal to half its level, weakness 5 to force and mental damage,
 *   and the ability to pass through enemies' spaces without needing to Tumble Through (though it can't end its turn in an occupied space).»
 *
 * I PF temporanei non si sommano: vale il valore piu' alto (Player Core). Lo statblock modificato si ricalcola sempre dalla copia
 * originale (`baseStatblock`), quindi spegnere un interruttore ripristina i valori di partenza.
 * Questo modulo non importa `summonedCreatures` a runtime (che importa la sanificazione da qui): niente cicli.
 */
import type { Character, SummonData } from '../types/character';
import type { GMMonster, MonsterAction } from '../data/gmMonsters';
import type { SummonPet } from './summonedCreatures';
import { getEffectiveFeats } from './featSlotUsage';

// ------------------------------------------------------------------ tipi

export const SUMMON_ELEMENTS = ['air', 'earth', 'fire', 'metal', 'water', 'wood'] as const;
export type SummonElement = typeof SUMMON_ELEMENTS[number];

export const SUMMON_TEMP_HP_SOURCES = ['staff-of-summoning', 'staff-of-the-dead', 'summoning-handscroll'] as const;
export type SummonTempHpSourceId = typeof SUMMON_TEMP_HP_SOURCES[number];

/** Stato degli interruttori, salvato accanto ai dati della creatura (`SummonData.modifiers`, campo opzionale non tipato in `types/`). */
export interface SummonModifierState {
    /** Statblock com'era prima di Primal Summons / Thoughtform; presente solo mentre almeno uno dei due e' attivo. */
    baseStatblock?: GMMonster;
    primalElement?: SummonElement;
    thoughtform?: boolean;
    /** Reanimator Dedication: resti intatti usati come bersaglio, +1 di status. */
    remains?: boolean;
    /** Interruttori dei PF temporanei accesi. */
    tempHpSources?: SummonTempHpSourceId[];
    /** PF temporanei che la creatura aveva prima del primo interruttore acceso (tornano allo spegnimento). */
    tempHpBase?: number;
    /** PF temporanei che gli interruttori hanno lasciato alla creatura: se allo spegnimento sono ancora questi, tornano al valore di prima; se il giocatore li ha cambiati, restano. */
    tempHpApplied?: number;
}

type SummonDataWithModifiers = SummonData & { modifiers?: SummonModifierState };

export function getSummonModifiers(pet: Pick<SummonPet, 'data'>): SummonModifierState {
    return (pet.data as SummonDataWithModifiers).modifiers ?? {};
}

function withModifiers(pet: SummonPet, modifiers: SummonModifierState): SummonPet {
    const { modifiers: _old, ...rest } = pet.data as SummonDataWithModifiers;
    const empty = !modifiers.baseStatblock && !modifiers.primalElement && !modifiers.thoughtform && !modifiers.remains && !(modifiers.tempHpSources?.length);
    const data = (empty ? rest : { ...rest, modifiers }) as SummonData;
    return { ...pet, data };
}

function whole(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

// ------------------------------------------------------------------ testo dello statblock

const NONE_TEXT = new Set(['', '-', '—', '–']);

/** Spezza a virgole fuori dalle parentesi ("physical 5 (except silver, adamantine), fire 10" -> 2 voci). */
function splitTopLevel(text: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let current = '';
    for (const ch of text) {
        if (ch === '(') depth += 1;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        if (ch === ',' && depth === 0) { parts.push(current.trim()); current = ''; } else current += ch;
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
}

/** Porta a `value` (almeno) il numero della voce di tipo `type` ("fire 5"), oppure la aggiunge. Resistenze e debolezze non si sommano: vale la piu' alta. */
export function raiseTypedValue(text: string, type: string, value: number): string {
    const wanted = type.toLowerCase();
    const parts = NONE_TEXT.has(text.trim()) ? [] : splitTopLevel(text);
    let found = false;
    const next = parts.map(part => {
        const match = /^([A-Za-z][A-Za-z -]*?)\s+(\d+)(.*)$/.exec(part);
        if (!match || match[1].trim().toLowerCase() !== wanted) return part;
        found = true;
        return Number(match[2]) >= value ? part : `${match[1].trim()} ${value}${match[3]}`;
    });
    if (!found) next.push(`${type} ${value}`);
    return next.join(', ');
}

/** Indice della prima parentesi fuori da altre (i dettagli in coda alle velocita'), o la lunghezza del testo. */
function detailsStart(text: string): number {
    const index = text.indexOf('(');
    return index < 0 ? text.length : index;
}

/** Porta a `feet` (almeno) la velocita' di tipo `type` ("fly 60 ft"), oppure la aggiunge prima degli eventuali dettagli. */
export function raiseSpeed(speeds: string, type: string, feet: number): string {
    const trimmed = speeds.trim();
    if (NONE_TEXT.has(trimmed)) return `${type} ${feet} ft`;
    const existing = new RegExp(`(^|,\\s*)(${type})\\s+(\\d+)(\\s*(?:ft|feet))`, 'i').exec(trimmed);
    if (existing) {
        if (Number(existing[3]) >= feet) return speeds;
        return trimmed.replace(existing[0], `${existing[1]}${existing[2]} ${feet}${existing[4]}`);
    }
    const cut = detailsStart(trimmed);
    const head = trimmed.slice(0, cut).trimEnd().replace(/,$/, '');
    const tail = trimmed.slice(cut);
    return `${head}, ${type} ${feet} ft${tail ? ` ${tail}` : ''}`;
}

/** Riduce la velocita' a terra (la prima, senza tipo) di `feet`, mai sotto `min`. Senza velocita' a terra non cambia nulla. */
export function reduceLandSpeed(speeds: string, feet: number, min: number): string {
    const match = /^(\s*)(\d+)(\s*(?:ft|feet))/i.exec(speeds);
    if (!match) return speeds;
    const current = Number(match[2]);
    if (current <= 0) return speeds;
    return `${match[1]}${Math.max(min, current - feet)}${match[3]}${speeds.slice(match[0].length)}`;
}

function addStrikeDamage(monster: GMMonster, extra: string): GMMonster {
    // Il danno extra va subito dopo il danno base, prima degli effetti aggiuntivi ("plus 1d6 fire plus Grab"): sposta i "plus ..." gia' presenti dopo
    const insertDamage = (damage: string): string => {
        const trimmed = damage.trim();
        if (!trimmed) return extra;
        const at = trimmed.search(/\s+plus\s/i);
        return at < 0 ? `${trimmed} plus ${extra}` : `${trimmed.slice(0, at)} plus ${extra}${trimmed.slice(at)}`;
    };
    return { ...monster, attacks: monster.attacks.map(attack => ({ ...attack, damage: insertDamage(attack.damage) })) };
}

function addAction(monster: GMMonster, action: MonsterAction): GMMonster {
    return { ...monster, actions: [...monster.actions, action] };
}

/** Abilita' di Primal Summons per l'elemento scelto, applicate a una copia dello statblock. */
export function applyPrimalElement(monster: GMMonster, element: SummonElement): GMMonster {
    const tag = (name: string) => `${name} (Primal Summons)`;
    switch (element) {
        case 'air':
            return { ...monster, speeds: raiseSpeed(monster.speeds, 'fly', 60) };
        case 'earth':
            return {
                ...monster,
                speeds: raiseSpeed(reduceLandSpeed(monster.speeds, 10, 5), 'burrow', 20),
                resistances: raiseTypedValue(monster.resistances, 'physical', 5),
            };
        case 'fire':
            return addStrikeDamage({
                ...monster,
                resistances: raiseTypedValue(monster.resistances, 'fire', 10),
                weaknesses: raiseTypedValue(raiseTypedValue(monster.weaknesses, 'cold', 5), 'water', 5),
            }, '1d6 fire');
        case 'metal':
            return addStrikeDamage({ ...monster, resistances: raiseTypedValue(monster.resistances, 'electricity', 5) }, '1d6 electricity');
        case 'water':
            return addAction({
                ...monster,
                speeds: raiseSpeed(monster.speeds, 'swim', 60),
                resistances: raiseTypedValue(monster.resistances, 'fire', 5),
            }, { name: tag('Shove'), cost: 'one', text: 'After a melee attack, the creature can spend 1 action to Shove, ignoring its multiple attack penalty.' });
        case 'wood':
            return {
                ...monster,
                speeds: raiseSpeed(monster.speeds, 'climb', 30),
                resistances: raiseTypedValue(raiseTypedValue(monster.resistances, 'bludgeoning', 2), 'piercing', 2),
            };
    }
}

/** Resistenza fisica pari a meta' del livello della creatura (arrotondata per difetto): la resistenza di Thoughtform Summoning. */
export function thoughtformPhysicalResistance(level: number): number {
    return Math.max(0, Math.floor(level / 2));
}

/** Costrutto psichico di Thoughtform Summoning, applicato a una copia dello statblock. */
export function applyThoughtform(monster: GMMonster): GMMonster {
    const resistance = thoughtformPhysicalResistance(monster.level);
    const resistances = resistance > 0 ? raiseTypedValue(monster.resistances, 'physical', resistance) : monster.resistances;
    const weaknesses = raiseTypedValue(raiseTypedValue(monster.weaknesses, 'force', 5), 'mental', 5);
    return addAction({ ...monster, resistances, weaknesses }, {
        name: 'Psychic Construct (Thoughtform Summoning)',
        cost: 'passive',
        text: "The creature can pass through enemies' spaces without needing to Tumble Through, though it can't end its turn in an occupied space.",
    });
}

/**
 * Reanimator Dedication: «the undead you animate gains a +1 status bonus to attack rolls, AC, saving throws, and skill checks».
 * Percezione e CD non cambiano. Il testo delle abilita' tiene i suoi modificatori ("Athletics +7 (+9 to Climb)"): salgono tutti.
 */
export function applyIntactRemains(monster: GMMonster): GMMonster {
    const signed = (n: number) => (n < 0 ? `${n}` : `+${n}`);
    return {
        ...monster,
        ac: monster.ac + 1,
        fortitude: monster.fortitude + 1,
        reflex: monster.reflex + 1,
        will: monster.will + 1,
        skills: monster.skills.replace(/(?<![\w])[+-]\d+/g, value => signed(Number(value) + 1)),
        attacks: monster.attacks.map(attack => ({ ...attack, bonus: attack.bonus + 1 })),
        ...(monster.spellcasting ? {
            spellcasting: monster.spellcasting.map(entry => (entry.attack === undefined ? entry : { ...entry, attack: entry.attack + 1 })),
        } : {}),
    };
}

/** Statblock finale: la copia originale con Thoughtform, poi l'elemento di Primal Summons e il +1 dei resti intatti. */
export function computeModifiedStatblock(base: GMMonster, state: Pick<SummonModifierState, 'primalElement' | 'thoughtform' | 'remains'>): GMMonster {
    let monster = structuredClone(base);
    if (state.thoughtform) monster = applyThoughtform(monster);
    if (state.primalElement) monster = applyPrimalElement(monster, state.primalElement);
    if (state.remains) monster = applyIntactRemains(monster);
    return monster;
}

function withStatblockState(pet: SummonPet, patch: Pick<SummonModifierState, 'primalElement' | 'thoughtform' | 'remains'>): SummonPet {
    const state = getSummonModifiers(pet);
    const next: SummonModifierState = { ...state, ...patch };
    if (!next.primalElement) delete next.primalElement;
    if (!next.thoughtform) delete next.thoughtform;
    if (!next.remains) delete next.remains;
    const active = !!next.primalElement || !!next.thoughtform || !!next.remains;
    const base = state.baseStatblock ?? pet.data.statblock;
    if (active) next.baseStatblock = base; else delete next.baseStatblock;
    const statblock = active ? computeModifiedStatblock(base, next) : base;
    const updated = withModifiers(pet, next);
    return { ...updated, data: { ...updated.data, statblock } };
}

/** Sceglie l'elemento di Primal Summons (`null` lo toglie). Cambia davvero velocita', resistenze, debolezze e colpi dello statblock. */
export function setSummonPrimalElement(pet: SummonPet, element: SummonElement | null): SummonPet {
    const current = getSummonModifiers(pet).primalElement ?? null;
    if (current === element) return pet;
    return withStatblockState(pet, { primalElement: element ?? undefined });
}

/** Costrutto psichico di Thoughtform Summoning: acceso, spento. */
export function toggleSummonThoughtform(pet: SummonPet): SummonPet {
    return withStatblockState(pet, { thoughtform: !getSummonModifiers(pet).thoughtform });
}

/** +1 di status del Rianimatore (resti intatti): acceso, spento. */
export function toggleSummonRemains(pet: SummonPet): SummonPet {
    return withStatblockState(pet, { remains: !getSummonModifiers(pet).remains });
}

// ------------------------------------------------------------------ PF temporanei

/** PF temporanei che una fonte dichiara: pari al rango dell'incantesimo per i bastoni, 10 per il Summoning Handscroll. */
export function summonTempHpAmount(source: SummonTempHpSourceId, castRank: number): number {
    return source === 'summoning-handscroll' ? 10 : Math.max(0, Math.floor(castRank));
}

function highestTempHp(base: number, sources: readonly SummonTempHpSourceId[], castRank: number): number {
    return sources.reduce((max, source) => Math.max(max, summonTempHpAmount(source, castRank)), base);
}

/**
 * Interruttore di una fonte di PF temporanei. Acceso: la creatura ha almeno quei PF temporanei (non si sommano: vale il piu' alto
 * tra il valore che aveva e le fonti accese). Spento: tornano al piu' alto tra il valore di partenza e le fonti ancora accese,
 * senza mai superare i PF temporanei rimasti (il danno gia' subito non si recupera).
 */
export function toggleSummonTempHpSource(pet: SummonPet, source: SummonTempHpSourceId): SummonPet {
    const state = getSummonModifiers(pet);
    const sources = state.tempHpSources ?? [];
    const current = whole(pet.data.tempHp);
    const rank = pet.data.castRank;
    const setTemp = (p: SummonPet, value: number): SummonPet => {
        const { tempHp: _t, ...rest } = p.data;
        return { ...p, data: { ...rest, ...(value > 0 ? { tempHp: value } : {}) } };
    };
    const applied = state.tempHpApplied;
    if (sources.includes(source)) {
        const remaining = sources.filter(s => s !== source);
        const target = highestTempHp(whole(state.tempHpBase), remaining, rank);
        const next: SummonModifierState = { ...state, tempHpSources: remaining };
        if (!remaining.length) { delete next.tempHpBase; delete next.tempHpApplied; } else next.tempHpApplied = target;
        // Se i PF temporanei sono ancora quelli lasciati dagli interruttori tornano al valore di prima; se sono di piu' li ha scritti
        // il giocatore e restano; se sono meno e' danno gia' subito (non si recupera: mai sopra quanto rimane).
        const value = applied === undefined ? Math.min(current, target) : current > applied ? current : current === applied ? target : Math.min(current, target);
        return setTemp(withModifiers(pet, next), value);
    }
    // PF temporanei scritti a mano mentre una fonte era accesa: diventano il nuovo valore di partenza
    const manual = sources.length > 0 && applied !== undefined && current > applied;
    const value = Math.max(current, summonTempHpAmount(source, rank));
    const next: SummonModifierState = {
        ...state,
        tempHpSources: [...sources, source],
        tempHpBase: sources.length && !manual ? state.tempHpBase : current,
        tempHpApplied: value,
    };
    return setTemp(withModifiers(pet, next), value);
}

// ------------------------------------------------------------------ fonti del personaggio

const ITEM_IDS: Readonly<Record<'staff-of-summoning' | 'staff-of-the-dead' | 'summoning-handscroll', readonly string[]>> = {
    'staff-of-summoning': ['v0IrX97Pf96jPvxP', 'GeAz02cQMU4X9nYp', '027hHaJojFz1qJBG', 'staff-of-summoning', 'staff-of-summoning-greater', 'staff-of-summoning-major'],
    'staff-of-the-dead': ['1uWytZ76MwVQYIO9', 'Ab5EjJyoRSec5YrW', 'E30OrRp0StKLQwbQ', 'staff-of-the-dead', 'staff-of-the-dead-greater', 'staff-of-the-dead-major'],
    'summoning-handscroll': ['ImokJgCMIb0dFyKH', 'summoning-handscroll'],
};

/** Nomi inglesi degli oggetti (la versione italiana si legge con `getContentNameIt('equipment', name)` al momento del rendering). */
export const SUMMON_TEMP_HP_SOURCE_NAMES: Readonly<Record<SummonTempHpSourceId, string>> = {
    'staff-of-summoning': 'Staff of Summoning',
    'staff-of-the-dead': 'Staff of the Dead',
    'summoning-handscroll': 'Summoning Handscroll',
};

export const PRIMAL_SUMMONS_FEAT = { slug: 'primal-summons', rawId: 'I00uuseTfPypVgLQ' } as const;
export const THOUGHTFORM_SUMMONING_FEAT = { slug: 'thoughtform-summoning', rawId: 'pqVG9mRKcXg5Rsjc' } as const;
const REANIMATOR_FEAT = { slug: 'reanimator-dedication', rawId: '5Cm2TYHzoO2DbQNM' } as const;

function hasFeat(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>, ids: { slug: string; rawId: string }): boolean {
    return getEffectiveFeats(character).some(f => f.level <= character.level && (f.featId === ids.slug || f.featId === ids.rawId));
}

/** Oggetti del personaggio che danno PF temporanei alle creature evocate (un interruttore per tipo, anche con piu' versioni). */
export function getSummonTempHpSources(character: Pick<Character, 'equipment'>): SummonTempHpSourceId[] {
    const items = (character.equipment ?? []).filter(item => !item.custom && !item.id.startsWith('custom-'));
    return SUMMON_TEMP_HP_SOURCES.filter(source => items.some(item => ITEM_IDS[source].includes(item.id)));
}

/** Primal Summons agisce solo su Summon Animal e Summon Plant or Fungus (anche lanciati dal Beastmaster's Sigil). */
export function isPrimalSummonsTarget(data: Pick<SummonData, 'sourceKind' | 'sourceId'>): boolean {
    if (data.sourceKind === 'spell') return data.sourceId === 'summon-animal' || data.sourceId === 'summon-plant-or-fungus';
    return data.sourceKind === 'item' && !!data.sourceId && data.sourceId.startsWith('beastmasters-sigil');
}

/** Incantesimi della lista di ogni versione del bastone (descrizioni dei dati). Il Major di Summoning aggiunge Summon Dragon. */
const STAFF_SPELLS: Readonly<Record<'staff-of-summoning' | 'staff-of-the-dead', readonly string[]>> = {
    'staff-of-summoning': ['summon-animal', 'summon-elemental'],
    'staff-of-the-dead': ['summon-undead'],
};
const MAJOR_SUMMONING_STAFF_IDS = ['027hHaJojFz1qJBG', 'staff-of-summoning-major'] as const;

/**
 * Se la fonte puo' valere per questa creatura. I bastoni solo per le evocazioni lanciate dai loro incantesimi (Staff of the Dead: Summon
 * Undead; Staff of Summoning: Summon Animal e Elemental, il Major anche Dragon); il Summoning Handscroll solo per un incantesimo
 * (non per oggetti o talenti). Una creatura da oggetto o talento (Beastmaster's Sigil, Viper Arrow, Fearsome Familiar) non e' evocata col bastone.
 */
export function summonSourceApplies(source: SummonTempHpSourceId, data: Pick<SummonData, 'sourceKind' | 'sourceId' | 'castRank'>, ownedItemIds: ReadonlySet<string>): boolean {
    if (data.sourceKind !== 'spell') return false;
    if (source === 'summoning-handscroll') return true;
    const spells = [...STAFF_SPELLS[source]];
    if (source === 'staff-of-summoning' && MAJOR_SUMMONING_STAFF_IDS.some(id => ownedItemIds.has(id))) spells.push('summon-dragon');
    return !!data.sourceId && spells.includes(data.sourceId);
}

export interface AvailableSummonModifiers {
    /** Fonti di PF temporanei che il PG possiede e che hanno un effetto su questa creatura (bastoni: serve un rango). */
    tempHp: { source: SummonTempHpSourceId; amount: number }[];
    primalSummons: boolean;
    thoughtform: boolean;
    /** Reanimator Dedication su una creatura di Summon Undead. */
    remains: boolean;
}

/**
 * Interruttori da mostrare sulla scheda di una creatura: solo quelli la cui fonte il personaggio possiede (oggetto in inventario,
 * talento al livello corrente). Ritorna sempre quelli gia' attivi sulla creatura, cosi' si possono spegnere anche se la fonte e' sparita.
 */
export function getAvailableSummonModifiers(character: Pick<Character, 'equipment' | 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>, pet: Pick<SummonPet, 'data'>): AvailableSummonModifiers {
    const state = getSummonModifiers(pet);
    const active = state.tempHpSources ?? [];
    const owned = new Set<SummonTempHpSourceId>([...getSummonTempHpSources(character), ...active]);
    const itemIds = new Set((character.equipment ?? []).filter(item => !item.custom && !item.id.startsWith('custom-')).map(item => item.id));
    const tempHp = SUMMON_TEMP_HP_SOURCES
        .filter(source => owned.has(source))
        // un interruttore gia' acceso resta sempre offerto (si deve poter spegnere); gli altri solo se la fonte vale per questa creatura
        .filter(source => active.includes(source) || summonSourceApplies(source, pet.data, itemIds))
        .map(source => ({ source, amount: summonTempHpAmount(source, pet.data.castRank) }))
        .filter(entry => entry.amount > 0 || (state.tempHpSources ?? []).includes(entry.source));
    return {
        tempHp,
        primalSummons: !!state.primalElement || (hasFeat(character, PRIMAL_SUMMONS_FEAT) && isPrimalSummonsTarget(pet.data)),
        thoughtform: !!state.thoughtform || hasFeat(character, THOUGHTFORM_SUMMONING_FEAT),
        remains: !!state.remains || (hasFeat(character, REANIMATOR_FEAT) && pet.data.sourceKind === 'spell' && pet.data.sourceId === 'summon-undead'),
    };
}

// ------------------------------------------------------------------ dati salvati

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Stessi campi con gli stessi valori, qualunque sia l'ordine delle chiavi di primo livello (il resto e' lo stesso oggetto). */
export function sameSummonModifiers(a: unknown, b: unknown): boolean {
    if (!isRecord(a) || !isRecord(b)) return false;
    const keys = Object.keys(a).sort();
    if (JSON.stringify(keys) !== JSON.stringify(Object.keys(b).sort())) return false;
    return keys.every(key => JSON.stringify(a[key]) === JSON.stringify(b[key]));
}

/** Sanifica gli interruttori letti da un salvataggio: campi non riconosciuti o malformati vengono scartati; `undefined` se non resta nulla. */
export function sanitizeSummonModifiers(raw: unknown): SummonModifierState | undefined {
    if (!isRecord(raw)) return undefined;
    const out: SummonModifierState = {};
    if (isRecord(raw.baseStatblock) && Array.isArray(raw.baseStatblock.attacks) && Array.isArray(raw.baseStatblock.actions)) {
        out.baseStatblock = raw.baseStatblock as unknown as GMMonster;
    }
    if ((SUMMON_ELEMENTS as readonly unknown[]).includes(raw.primalElement)) out.primalElement = raw.primalElement as SummonElement;
    if (raw.thoughtform === true) out.thoughtform = true;
    if (raw.remains === true) out.remains = true;
    if (Array.isArray(raw.tempHpSources)) {
        const sources = SUMMON_TEMP_HP_SOURCES.filter(source => (raw.tempHpSources as unknown[]).includes(source));
        if (sources.length) {
            out.tempHpSources = [...sources];
            out.tempHpBase = whole(raw.tempHpBase);
            if (typeof raw.tempHpApplied === 'number' && Number.isFinite(raw.tempHpApplied)) out.tempHpApplied = whole(raw.tempHpApplied);
        }
    }
    // Statblock modificato senza copia originale: non si puo' piu' ripristinare, l'interruttore si scarta (lo statblock resta com'e')
    if (!out.baseStatblock) { delete out.primalElement; delete out.thoughtform; delete out.remains; }
    // Copia originale senza nessun interruttore attivo: lo statblock va ripristinato (`orphanBaseStatblock`) e la copia non serve piu'
    if (out.baseStatblock && !out.primalElement && !out.thoughtform && !out.remains) delete out.baseStatblock;
    return out.baseStatblock || out.tempHpSources ? out : undefined;
}

/** Copia originale dello statblock rimasta in un salvataggio senza interruttori attivi: lo statblock mostrato va rimesso a quella. */
export function orphanBaseStatblock(raw: unknown): GMMonster | undefined {
    if (!isRecord(raw)) return undefined;
    const base = raw.baseStatblock;
    if (!isRecord(base) || !Array.isArray(base.attacks) || !Array.isArray(base.actions)) return undefined;
    const active = (SUMMON_ELEMENTS as readonly unknown[]).includes(raw.primalElement) || raw.thoughtform === true || raw.remains === true;
    return active ? undefined : base as unknown as GMMonster;
}
