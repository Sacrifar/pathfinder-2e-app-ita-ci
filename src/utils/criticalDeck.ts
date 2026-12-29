/**
 * Critical Hit Deck / Critical Fumble Deck (optional table rule, `variantRules.criticalDeck`).
 *
 * 53 cards per deck, four rows each: on a critical hit the row of the attack (bludgeoning / piercing / slashing / bomb or spell),
 * on a critical fumble the row of the attack (melee / ranged / unarmed / spell). The card says what happens (also when the damage
 * is normal or triple): the sheet shows it, the player applies it with the usual buttons.
 *
 * English text: the Foundry journal entries of the game-data blob (category `criticaldeck`). Italian text (unofficial):
 * `data/i18n/criticaldeck.it.json`, loaded on demand. Leaf module (game-data store and the pure rollBanner only): the blob is read INSIDE the functions.
 */
import { GameDataNotReadyError, getGameData } from '../data/gameDataStore';
import type { CriticalDeckState } from '../types/character';
import type { DegreeIndex } from './degreeOfSuccess';
import { naturalD20, rollBanner, type BannerRoll } from './rollBanner';

export type DeckKind = 'hit' | 'fumble';
export const DECK_SIZE = 53;
export const HIT_COLUMNS = ['bludgeoning', 'piercing', 'slashing', 'bombSpell'] as const;
export const FUMBLE_COLUMNS = ['melee', 'ranged', 'unarmed', 'spell'] as const;
export type HitColumn = typeof HIT_COLUMNS[number];
export type FumbleColumn = typeof FUMBLE_COLUMNS[number];
export type DeckColumn = HitColumn | FumbleColumn;

export interface DeckRow {
    column: DeckColumn;
    title: string;
    /** Raw Foundry text of the row (`<strong>` and annotations); show it through `cardTextForDisplay` */
    body: string;
}

export const deckColumns = (kind: DeckKind): readonly DeckColumn[] => (kind === 'hit' ? HIT_COLUMNS : FUMBLE_COLUMNS);

/**
 * The deck whose card the dice window offers for an attack roll (the highlighted button), or undefined. Table decision of the user (2026-12-02):
 * the cards come out only on the natural die KEPT (`results`; with «roll twice» the discarded one never counts):
 * - critical hit: EVERY natural 20, also when against the typed AC the degree is only a success or worse (user decision 2026-12-03);
 *   a widened threshold (`critOnNatural`: 19 with the Keen rune, Keen Flair, Savage Critical…) offers it only when that 19 is really a
 *   critical success (with the AC typed: degree 3; a Keen 19 that misses: no card);
 * - critical fumble: 1, also when against the typed AC it is only a failure (user decision 2026-12-03); a 1 that still hits offers none.
 * The degree and the banner stay the rules' ones (a 20 that is only a success says «Success»); a critical by 10 over the AC without the
 * natural die doubles the damage but offers no card. Without an AC the die alone decides. The two small buttons still draw by hand.
 * «Deadly Variant» (`deadly`, table option of the card «The Rules»): any critical success / failure offers the card (the degree, as the banner).
 *
 * GM (`pcLevels`: the levels of the PCs at the table, given only by the GM's host): «The GM draws for a monster… only if the creature's level
 * is equal to or greater than the target's level». The app does not know which PC a monster attacks, so a monster's critical hit AND
 * critical fumble (user decision 2026-12-02) offer the card only when its level is at least the level of every PC at the table; no PC, a PC
 * without a level or a monster without one → only the manual draw. The Deadly Variant skips this check. On a sheet (summons, companions of
 * the player) there is no list: no level rule.
 */
export function deckCardForRoll(
    roll: BannerRoll & { outcomeDegree?: DegreeIndex | null; critOnNatural?: number; deckAttacker?: { level?: number } },
    options: { deadly?: boolean; pcLevels?: ReadonlyArray<number | undefined> } = {},
): DeckKind | undefined {
    const die = naturalD20(roll);
    if (die === undefined) return undefined;
    const banner = rollBanner(roll, roll.outcomeDegree ?? null);
    // Decisione utente 2026-12-03: l'1 naturale tenuto fa uscire la carta del fallimento anche quando contro la CA il grado è solo «fallimento»
    // (il grado mostrato resta quello delle regole); un 1 che colpisce comunque (successo per +10 abbassato di un grado) no
    const naturalOne = die === 1 && (roll.outcomeDegree === null || roll.outcomeDegree === undefined || roll.outcomeDegree <= 1);
    // Decisione utente 2026-12-03: ogni 20 naturale tenuto fa uscire la carta del colpo critico, qualunque sia il grado; la soglia allargata (19) solo se critica
    const kind: DeckKind | undefined = die === 20 || (banner.crit && (options.deadly || die >= (roll.critOnNatural ?? 20))) ? 'hit'
        : naturalOne || (banner.fail && options.deadly) ? 'fumble' : undefined;
    if (!kind) return undefined;
    return options.deadly || !roll.deckAttacker || !options.pcLevels || creatureOutranksTable(roll.deckAttacker.level, options.pcLevels) ? kind : undefined;
}

/** The creature's level is known and at least the level of every PC at the table (all known, at least one) */
function creatureOutranksTable(level: number | undefined, pcLevels: ReadonlyArray<number | undefined>): boolean {
    if (level === undefined || pcLevels.length === 0) return false;
    return pcLevels.every(pc => pc !== undefined && level >= pc);
}

// ── Card text ────────────────────────────────────────────────────────────────

const COLUMN_OF_LABEL: Record<string, DeckColumn> = {
    'Bludgeoning': 'bludgeoning', 'Piercing': 'piercing', 'Slashing': 'slashing', 'Bomb or Spell': 'bombSpell',
    'Melee': 'melee', 'Ranged': 'ranged', 'Unarmed': 'unarmed', 'Spell': 'spell',
};

const ROW_RE = /<h1>([\s\S]*?)<\/h1>\s*<blockquote>([\s\S]*?)<\/blockquote>\s*<p><code>([\s\S]*?)<\/code><\/p>/g;

function parseCardRows(html: string): DeckRow[] {
    return [...html.matchAll(ROW_RE)].map(match => ({
        column: COLUMN_OF_LABEL[match[3].trim()],
        title: match[1].trim(),
        body: match[2].replace(/<\/p>\s*<p>/g, ' ').replace(/<\/?p>/g, '').trim(),
    }));
}

type CardEntry = { pages?: Array<{ text?: { content?: string } }> };

/** The four English rows of card `number` (1-53); undefined for a number outside the deck */
export function getDeckCard(kind: DeckKind, number: number): DeckRow[] | undefined {
    const files = getGameData('getDeckCard').criticaldeck;
    // A blob without the category is an old or broken one: never answer with an empty deck
    if (!files) throw new GameDataNotReadyError('getDeckCard');
    const entry = files[`./pf2e/criticaldeck/critical-${kind}-deck-${number}.json`]?.default as CardEntry | undefined;
    const html = entry?.pages?.[0]?.text?.content;
    return html ? parseCardRows(html) : undefined;
}

type ItalianDecks = Record<DeckKind, Record<string, string[][]>>;
let italian: ItalianDecks | undefined;
let italianLoad: Promise<void> | undefined;

/** Loads the Italian cards (own chunk, only when a card is shown in Italian) */
export function loadCriticalDeckIt(): Promise<void> {
    italianLoad ??= import('../data/i18n/criticaldeck.it.json')
        .then(module => { italian = module.default as unknown as ItalianDecks; })
        .catch(error => { italianLoad = undefined; throw error; });
    return italianLoad;
}

/** The four Italian rows of a card; undefined until `loadCriticalDeckIt()` has resolved */
export function getDeckCardIt(kind: DeckKind, number: number): DeckRow[] | undefined {
    const rows = italian?.[kind]?.[String(number)];
    return rows?.map(([title, body], index) => ({ column: deckColumns(kind)[index], title, body }));
}

const BLEED_1 = /@Localize\[PF2E\.PersistentDamage\.Bleed1\.success\]/g;
const UNLABELED_EFFECT = /@UUID\[[^\]]*\.Item\.(?:Spell Effect|Effect): ([^\]]+)\](?!\{)/g;
const TRAILING_EFFECT = /(?<=[.!?])\s*@UUID\[[^\]]*\.Item\.(?:Spell Effect|Effect): [^\]]+\]\s*$/;
const BLEED_DAMAGE = /@Damage\[\s*((?:[^[\]])+)\[(persistent,\s*)?bleed(,\s*persistent)?\]\]/g;
const DAMAGE_WORD = /^\s*(?:damage|danni|danno)(?![a-z])/;

/**
 * The raw row text made readable for `parsePF2EAnnotations` / `RichDescription`, in both languages:
 *  - the Foundry localization key of «1 persistent bleed damage» becomes the damage annotation;
 *  - bleed damage is always persistent (Player Core, persistent damage): the annotation says it, followed by the word «damage»
 *    (the Italian parser turns the pair into «N danni persistenti da sanguinamento»);
 *  - the effect item at the end of a row (to drag onto a token in Foundry) is dropped; an unlabeled effect inside a sentence shows its name.
 */
export function cardTextForDisplay(body: string): string {
    return body
        .replace(BLEED_1, '@Damage[1[bleed]]')
        .replace(BLEED_DAMAGE, (match: string, formula: string, _before: string, _after: string, offset: number, text: string) =>
            `@Damage[${formula.trim()}[persistent,bleed]]${DAMAGE_WORD.test(text.slice(offset + match.length)) ? '' : ' damage'}`)
        .replace(TRAILING_EFFECT, '')
        .replace(UNLABELED_EFFECT, (match, name: string) => `${match}{${name.trim()}}`);
}

/**
 * The DC of the card's effects (card «The Rules»: «If an effect inflicted by a PC requires a DC, use their class DC. For creatures and
 * hazards, use a hard DC for their level»): written into every `@Check` of the row that has no DC of its own (a flat check 5 or the
 * Athletics 20 of «Unlodge Weapon» keep theirs). Shown only, never saved. undefined = no DC known: the text stays as it is.
 */
export function cardTextWithDc(body: string, dc: number | undefined): string {
    if (dc === undefined) return body;
    return body.replace(/@Check\[([^\]]*)\]/g, (match, inner: string) => {
        const parts = inner.split('|').map(part => part.trim());
        if (parts.some(part => /^dc:/i.test(part))) return match;
        return `@Check[${[parts[0], `dc:${dc}`, ...parts.slice(1)].join('|')}]`;
    });
}

export interface CardRoll {
    /** Dice to throw («1d6») */
    formula: string;
    /** Damage type of a damage roll; undefined for an untyped one or a plain die */
    damageType?: string;
    persistent: boolean;
    /** The card multiplies the die (`[[/r 1d4*5]]`: distance in feet): the player applies it to the result */
    times?: number;
}

const ROLL_TOKEN = /@Damage\[((?:[^[\]]|\[[^\]]*\])*)\]|\[\[\/r\s+([^\]#]+)(?:#[^\]]*)?\]\]/g;

/** What a row asks to roll, in reading order (a flat amount has nothing to throw) */
export function cardRolls(body: string): CardRoll[] {
    const rolls: CardRoll[] = [];
    for (const match of body.matchAll(ROLL_TOKEN)) {
        if (match[1] !== undefined) {
            const damage = /^\s*([^[|]+?)\s*(?:\[([^\]]*)\])?\s*(?:\|.*)?$/.exec(match[1]);
            if (!damage || !/\d+d\d+/.test(damage[1])) continue;
            const types = (damage[2] ?? '').split(',').map(type => type.trim()).filter(Boolean);
            rolls.push({
                formula: damage[1],
                damageType: types.find(type => type !== 'persistent'),
                persistent: types.includes('persistent') || types.includes('bleed'),
            });
        } else {
            const die = /^\s*(\d+d\d+)(?:\s*\*\s*(\d+))?\s*$/.exec(match[2]);
            if (die) rolls.push({ formula: die[1], persistent: false, ...(die[2] ? { times: Number(die[2]) } : {}) });
        }
    }
    return rolls;
}

// ── Which row ────────────────────────────────────────────────────────────────

export interface AttackColumns {
    /** Row of the critical hit deck; undefined when the attack has none (a weapon that deals energy damage): all rows are shown */
    hit?: HitColumn;
    fumble: FumbleColumn;
}

const physicalColumn = (damageType: string): HitColumn | undefined => {
    const type = damageType.toLowerCase();
    return type === 'bludgeoning' || type === 'piercing' || type === 'slashing' ? type : undefined;
};

/** What the deck needs to know of a weapon besides its damage type and range: alchemical bomb, unarmed attack */
export function deckWeaponKind(weapon: { category: string; group: string; traits: string[] }): { bomb?: true; unarmed?: true } {
    return {
        ...(weapon.group === 'bomb' || weapon.traits.includes('bomb') ? { bomb: true as const } : {}),
        ...(weapon.category === 'unarmed' || weapon.traits.includes('unarmed') ? { unarmed: true as const } : {}),
    };
}

export function weaponColumns(attack: { damageType: string; bomb?: boolean; unarmed?: boolean; isRanged?: boolean }): AttackColumns {
    return {
        hit: attack.bomb ? 'bombSpell' : physicalColumn(attack.damageType),
        fumble: attack.unarmed ? 'unarmed' : attack.isRanged ? 'ranged' : 'melee',
    };
}

export const spellColumns = (): AttackColumns => ({ hit: 'bombSpell', fumble: 'spell' });

/** An impulse is magic but not a spell: physical damage takes its own hit row, energy damage «bomb or spell»; the fumble row follows how it was made */
export function impulseColumns(attack: { damageType: string; isMelee: boolean }): AttackColumns {
    return { hit: physicalColumn(attack.damageType) ?? 'bombSpell', fumble: attack.isMelee ? 'melee' : 'ranged' };
}

/**
 * A Strike of a monster stat block: damage type of its first hit and the trait slugs («unarmed, range-increment-30»). A melee weapon that
 * can also be thrown («thrown-10») stays melee: the archive lists the thrown Strike apart, with its range.
 */
export function monsterColumns(damageType: string, traits: string): AttackColumns {
    const list = traits.split(',').map(trait => trait.trim().toLowerCase());
    return weaponColumns({
        damageType,
        bomb: list.includes('bomb'),
        unarmed: list.includes('unarmed'),
        isRanged: list.some(trait => /^(ranged|range-increment|range|reload)\b/.test(trait)),
    });
}

// ── The deck ─────────────────────────────────────────────────────────────────

/** Message of the error of a draw from the table deck of a session the GM has closed */
export const TABLE_CLOSED = 'table-closed';

/** Card numbers already out, cleaned: a hand-edited or old save cannot break the draw */
function drawnCards(state: CriticalDeckState | undefined, kind: DeckKind): number[] {
    const list: unknown = state?.[kind];
    if (!Array.isArray(list)) return [];
    return [...new Set(list.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= DECK_SIZE))];
}

export const remainingCards = (state: CriticalDeckState | undefined, kind: DeckKind): number => DECK_SIZE - drawnCards(state, kind).length;

export interface CardDraw {
    number: number;
    /** The deck was empty: it was shuffled again before this draw */
    reshuffled: boolean;
    state: CriticalDeckState;
}

/** Draws without repeating until the deck is empty, then shuffles it again; returns the new state (the old one is not changed) */
export function drawCard(state: CriticalDeckState | undefined, kind: DeckKind, rng: () => number = Math.random, column?: DeckColumn): CardDraw {
    let drawn = drawnCards(state, kind);
    const reshuffled = drawn.length >= DECK_SIZE;
    if (reshuffled) drawn = [];
    const pool = Array.from({ length: DECK_SIZE }, (_, i) => i + 1).filter(n => !drawn.includes(n));
    const number = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
    return {
        number,
        reshuffled,
        state: { ...(state ?? {}), [kind]: [...drawn, number], last: { kind, number, ...(column ? { column } : {}) } },
    };
}

/** Puts all the cards back (both decks); the last card drawn stays readable */
export function shuffleDeck(state: CriticalDeckState | undefined): CriticalDeckState {
    return { ...(state ?? {}), hit: [], fumble: [] };
}
