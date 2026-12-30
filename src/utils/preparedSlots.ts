/**
 * Slot-by-slot preparation for prepared casters (Wizard, Cleric, Druid, Witch, Magus, Necromancer).
 * Pure and immutable: every function returns a new Character.
 * Slot arrays may be longer than the current slot max (level went down): never truncated, the UI shows the first `max`.
 */
import type { Character, PreparedSlot } from '../types/character';
import { getClassNameById } from '../data/classSpecializations';
import { getBookSpellIds, resolveSpell } from './wizardSpellbook';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getGameData } from '../data/gameDataStore';
// Entrambi i moduli tornano qui via secondaryClassView. Il chiamante passa le regole di classe.
import type { getSecondSpellMode } from './wizardBond';
import type { getDeityClericSpellNames } from './classSpellExtras';
import { getEffectiveFeats } from './featSlotUsage';
import { getSacredListSpellIds, getSacredPreparableIds } from './sacredSpells';

export type PreparationSource = 'book' | 'list';

const BOOK_CLASSES = new Set(['Wizard', 'Magus', 'Witch', 'Necromancer']);

export function isPreparedCaster(character: Character): boolean {
    const sc = character.spellcasting;
    return !!sc && sc.spellcastingType === 'prepared' && !sc.archetypeCasting;
}

/** 'book': prepares from a collection (spellbook / familiar / grimoire); 'list': the whole tradition list (+ deity spells) */
export function getPreparationSource(character: Pick<Character, 'classId'>): PreparationSource {
    const name = getClassNameById(character.classId);
    return name && BOOK_CLASSES.has(name) ? 'book' : 'list';
}

/** Spell ids a 'book' caster can prepare from: known spells plus the wizard spellbook. Empty for 'list' casters. */
export function getPreparableSpellIds(character: Character): string[] {
    if (getPreparationSource(character) !== 'book') return [];
    // Sacred Spells: in 10 minuti uno slot preparato passa a un sacro dello stesso rango, anche se non è nel libro
    return [...getBookSpellIds(character), ...getSacredPreparableIds(character)];
}

/** The first `max` slots of a rank, padded with empty slots */
export function getVisiblePreparedSlots(character: Character, rank: number): PreparedSlot[] {
    const max = character.spellcasting?.spellSlots?.[rank]?.max ?? 0;
    const stored = character.spellcasting?.preparedSlots?.[rank] ?? [];
    return Array.from({ length: max }, (_, i) => stored[i] ?? { spellId: null });
}

function withSlots(character: Character, rank: number, slots: PreparedSlot[]): Character {
    const sc = character.spellcasting!;
    return { ...character, spellcasting: { ...sc, preparedSlots: { ...(sc.preparedSlots ?? {}), [rank]: slots } } };
}

function paddedSlots(character: Character, rank: number, upTo: number): PreparedSlot[] {
    const slots = [...(character.spellcasting?.preparedSlots?.[rank] ?? [])];
    while (slots.length <= upTo) slots.push({ spellId: null });
    return slots;
}

export function prepareSpellInSlot(character: Character, rank: number, index: number, spellId: string, spellRank: number): Character {
    if (!character.spellcasting || rank < 1 || index < 0 || spellRank < 1 || spellRank > rank) return character;
    const slots = paddedSlots(character, rank, index);
    slots[index] = { spellId };
    return withSlots(character, rank, slots);
}

/**
 * Temporary substitution of a prepared spell (Reanimator): the slot remembers the spell chosen at daily preparations, which is
 * what `lastPreparedSlots` saves and what returns at the next rest. The current preparation is saved first, so Repeat undoes it.
 */
export function substitutePreparedSpell(character: Character, rank: number, index: number, spellId: string): Character {
    const slot = character.spellcasting?.preparedSlots?.[rank]?.[index];
    if (!slot?.spellId || slot.expended) return character;
    const next = snapshotPreparationOnFirstUse(character);
    const slots = [...next.spellcasting!.preparedSlots![rank]];
    slots[index] = { spellId, swappedFrom: slot.swappedFrom ?? slot.spellId };
    return withSlots(next, rank, slots);
}

// LoadedSpell conserva area e TS ma non system.target. Indicizza il dato originale
// una volta per caricamento, senza confondere l'assenza di area con un bersaglio singolo.
let targets: { source: object; byId: Map<string, string> } | undefined;
function spellTarget(id: string): string {
    const source = getGameData('spellTarget').spells;
    if (targets?.source !== source) {
        const byId = new Map<string, string>();
        for (const module of Object.values(source)) {
            const raw = (module.default ?? module) as { _id: string; system?: { target?: { value?: string } } };
            const target = raw.system?.target?.value;
            if (target) byId.set(raw._id, target);
        }
        targets = { source, byId };
    }
    return targets.byId.get(id) ?? '';
}

// Player Core p. 205: ogni alternativa ha restrizioni proprie. Per esempio, un
// oggetto incustodito e una creatura sono due alternative di Hydraulic Push.
interface TargetForm {
    kind: 'creature' | 'object';
    qualifiers: ReadonlySet<string>;
}
type CombinationTarget = TargetForm[] | 'none' | 'unknown' | 'missing';

const creatureNouns = new Set([
    'creature', 'enemy', 'ally', 'self', 'animal', 'beast', 'humanoid', 'undead', 'zombie', 'minion',
    'familiar', 'companion', 'eidolon', 'prey', 'thrall', 'construct', 'fey', 'fungus', 'plant',
]);
const objectNouns = new Set([
    'object', 'weapon', 'armor', 'shield', 'door', 'doorway', 'container', 'corpse', 'vehicle', 'fruit',
    'club', 'staff', 'lock', 'rope', 'snare', 'clothing', 'tool', 'hinge', 'latch', 'trap', 'device',
    'stone', 'bullet', 'chest', 'surface', 'wall', 'structure', 'document', 'gemstone', 'page', 'ship',
    'building', 'opening', 'parchment', 'frame', 'material', 'artwork',
]);
const modifiers = new Set([
    'living', 'willing', 'undead', 'metal', 'flying', 'corporeal', 'intelligent', 'humanoid', 'dying',
    'falling', 'unholy', 'sleeping', 'unconscious', 'non-hostile', 'domesticated', 'mindless', 'ally',
    'non-magical', 'unattended', 'held', 'broken', 'touched', 'specific', 'wooden', 'slashing', 'magic',
    'your', 'hunted', 'animal', 'triggering', 'dead', 'destroyed', 'extraplanar', 'sentient', 'petrified',
    'inanimate', 'rope-like', 'sling', 'piercing', 'stone', 'human-size', 'flat', 'physical', 'blank',
    'force', 'cave', 'other', 'similar', 'freestanding', 'mounted', 'siege', 'solid', 'immobile',
]);

// Rendi atomici i limiti numerici e le quantità prima di separare le alternative:
// "or lower" qualifica il livello, "or more" può permettere un solo bersaglio.
function normalizeTarget(text: string): string {
    return text.toLowerCase().trim().replace(/\s+/g, ' ').replace(/\.$/, '')
        .replace(/, (?:plus any number of|including yourself).*$/, '')
        .replace(/ and (?:up to \d+|any number of) (?:other |willing |allies|targets).*$/, '')
        .replace(/^(?:you|yourself)\b/, 'self')
        .replace(/^(?:1 or (?:2|more)|1 to \d+|any number of)\b/, '1')
        .replace(/\b(?:of level (\d+) or lower|of (\d+)(?:st|nd|rd|th) level or lower|of up to (\d+)(?:st|nd|rd|th) level)\b/g,
            (_, a, b, c) => 'level<=' + (a || b || c))
        .replace(/\b(?:(?:of bulk|with a total bulk of) (\d+) or less|of (\d+|light) bulk or less|(?:of )?up to (\d+) bulk)(?: of)?\b/g,
            (_, a, b, c) => 'bulk<=' + (a || b || c))
        .replace(/of light bulk\b/g, 'bulk<=light')
        .replace(/up to (\d+) feet of /g, 'length<=$1 ')
        .replace(/^up to (?:\d+|seven) /, '1 ')
        .replace(/\b(large|medium|gargantuan) or smaller/g, 'size<=$1')
        .replace(/\bcreature with the minion trait\b/g, 'minion')
        .replace(/\bwork of art\b/g, 'artwork')
        .replace(/\bthat is (?:either )?unattended or (?:is )?wielded by\b/g, 'that is unattended or wielded by')
        .replace(/\b(?:piece|sheet|suit) of /g, '').replace(/\bof your /g, 'your ')
        .replace(/\b(creature|object|item|weapon|stone|bullet|animal|companion|thrall)s\b/g, '$1')
        .replace(/\balli(?:ed|es)\b/g, 'ally').replace(/\bfoe\b/g, 'enemy')
        .replace(/\bitem\b/g, 'object').replace(/\bmetallic\b/g, 'metal').replace(/\bnonliving\b/g, 'inanimate')
        .replace(/\bundattended\b/g, 'unattended').replace(/\bunder your control\b/g, 'you control')
        .replace(/\b(unattended|freestanding|solid), /g, '$1 ')
        .replace(/, each /, ' ').replace(/ and bulk<=/, ' bulk<=');
}

function targetForm(part: string): TargetForm | undefined {
    const qualifiers = new Set<string>();
    const subject = part.replace(/\b(level|bulk|length|size)<=([\w-]+)\b/g, (_, key, value) => {
        qualifiers.add(key + ' <= ' + value + (key === 'length' ? ' feet' : ''));
        return '';
    }).trim().replace(/\s+/g, ' ');
    const words = subject.replace(/^(?:1|one|an?|the) /, '').split(' ');
    for (const [index, word] of words.entries()) {
        // "undead" è sia un nome sia un modificatore ("undead minion").
        const next = words[index + 1];
        if (modifiers.has(word) && (modifiers.has(next) || creatureNouns.has(next) || objectNouns.has(next))) {
            qualifiers.add(word);
            continue;
        }
        const kind = creatureNouns.has(word) ? 'creature' : objectNouns.has(word) ? 'object' : undefined;
        if (!kind) return undefined;
        if (word !== kind) qualifiers.add(word);
        // Il complemento rimane una restrizione intera, mai un nuovo bersaglio.
        const tail = words.slice(index + 1).join(' ');
        if (tail) qualifiers.add(tail);
        // Player Core p. 411: il corpo è un oggetto. "Undead" da solo resta una creatura.
        if (kind === 'creature') {
            if (qualifiers.delete('dead')) qualifiers.add('corpse');
            if (qualifiers.has('corpse') || qualifiers.has('destroyed')) return { kind: 'object', qualifiers };
        }
        return { kind, qualifiers };
    }
}

// "or" in una relativa (es. "worn by you or an ally") non introduce un
// bersaglio. Le alternative con lo stesso sostantivo lo ereditano entrambe.
function targetAlternatives(text: string): string[] {
    const shared = /^(?:1 |one )?([\w-]+) or ([\w-]+) (.+)$/.exec(text);
    if (shared && modifiers.has(shared[1]) && modifiers.has(shared[2])) {
        return [shared[1] + ' ' + shared[3], shared[2] + ' ' + shared[3]];
    }
    const suffix = text.search(/ (?:made of\b|that\b|which\b|whose\b|currently\b|with\b|without\b|you\b|held by\b|touching\b|\(|on the ground|tracked)/);
    const parts = (suffix < 0 ? text : text.slice(0, suffix)).split(/, (?:or )?| or (?!more\b)/);
    const prefix = /^(?:1 )?(your|metal|non-magical|size<=\w+) /.exec(parts[0]);
    if (prefix) {
        for (let i = 1; i < parts.length && !/^(?:1|one|an?) /.test(parts[i]); i++) {
            if (!parts[i].startsWith(prefix[1] + ' ')) parts[i] = prefix[1] + ' ' + parts[i];
        }
    }
    if (suffix >= 0) {
        // "club or staff you hold" condivide la condizione, "1 creature or 1
        // corpse that died ..." introduce un nuovo soggetto con il suo numero.
        const last = parts.length - 1;
        // Il materiale vale per tutta la lista. "Stone or earth" è un vincolo unico.
        let from = text.startsWith(' made of ', suffix) ? 0 : last;
        while (from > 0 && !parts[from].includes(' ')) from--;
        for (let i = from; i <= last; i++) parts[i] += text.slice(suffix);
    }
    return parts;
}

export function combinationTarget(spell: LoadedSpell): CombinationTarget {
    const raw = spellTarget(spell.id);
    if (!raw.trim()) return spell.area ? 'none' : 'missing';
    // Un secondo bersaglio obbligatorio esclude anche liste con alternative al loro interno.
    if (/^(?:[2-9]|[1-9]\d+|two|all|each|enemies|allies|\d+-(?:foot|mile))\b/i.test(raw)
        || /\band (?:\d+ (?!feet )|the |either |its |all |allies )/i.test(raw)) return 'none';
    const forms: TargetForm[] = [];
    for (const part of targetAlternatives(normalizeTarget(raw))) {
        // Scarta le alternative non singole (Locate ammette anche un tipo di oggetto).
        // Un frammento ignoto può invece essere parte di una restrizione condivisa.
        if (/\b(?:area|spell effect|hazard|type of object)(?: made of .+)?$/.test(part)) continue;
        const form = targetForm(part);
        if (!form) return 'unknown';
        forms.push(form);
    }
    return forms.length ? forms : 'none';
}

function compatibleTargets(a: TargetForm, b: TargetForm): boolean {
    if (a.kind !== b.kind) return false;
    const [less, more] = a.qualifiers.size <= b.qualifiers.size ? [a, b] : [b, a];
    for (const q of less.qualifiers) if (!more.qualifiers.has(q)) return false;
    return true;
}

function combinationResolution(spell: LoadedSpell | undefined, rank: number): string | undefined {
    if (!spell || spell.isRitual || spell.rank < 1 || spell.rank > rank - 2) return undefined;
    if (spell.traits.includes('attack')) {
        // Blazing Bolt dice solo “spell attack roll”, la distanza sta in range.
        const ranged = /ranged spell attack/i.test(spell.description)
            || (/^\d+/.test(spell.range) && !/melee spell attack/i.test(spell.description));
        return ranged ? 'ranged' : undefined;
    }
    return spell.save?.replace(/^basic /, '') ?? 'automatic';
}

/** Un primo incantesimo non idoneo può restare preparato da solo. */
export function combinationPartner(firstId: string, rank: number): (spell: LoadedSpell) => boolean {
    const first = resolveSpell(firstId);
    const resolution = combinationResolution(first, rank);
    if (!first || !resolution) return () => false;
    const forms = combinationTarget(first);
    if (typeof forms === 'string') return () => false;
    return spell => {
        if (combinationResolution(spell, rank) !== resolution) return false;
        const other = combinationTarget(spell);
        return typeof other !== 'string' && forms.some(a => other.some(b => compatibleTargets(a, b)));
    };
}

/** Wizard (Split Slot / Spell Combination): prepares the second spell of a slot. `combined` = Spell Combination. */
export function prepareAltSpellInSlot(
    character: Character, rank: number, index: number, spellId: string, spellRank: number, combined: boolean,
    secondSpellMode: typeof getSecondSpellMode,
): Character {
    const slot = character.spellcasting?.preparedSlots?.[rank]?.[index];
    if (!character.spellcasting || !slot?.spellId || slot.expended || spellRank < 1 || spellRank > (combined ? rank - 2 : rank)) return character;
    if (secondSpellMode(character, rank, index) !== (combined ? 'combination' : 'split')) return character;
    if (combined) {
        const second = resolveSpell(spellId);
        if (!second || !combinationPartner(slot.spellId, rank)(second)) return character;
    }
    const slots = paddedSlots(character, rank, index);
    slots[index] = { ...slot, altSpellId: spellId, combined: combined || undefined };
    return withSlots(character, rank, slots);
}

export function clearAltSpellInSlot(character: Character, rank: number, index: number): Character {
    const slot = character.spellcasting?.preparedSlots?.[rank]?.[index];
    if (!slot?.altSpellId) return character;
    const { altSpellId: _alt, combined: _combined, ...rest } = slot;
    const slots = [...character.spellcasting!.preparedSlots![rank]];
    slots[index] = rest;
    return withSlots(character, rank, slots);
}

export function clearPreparedSlot(character: Character, rank: number, index: number): Character {
    const existing = character.spellcasting?.preparedSlots?.[rank];
    if (!existing || !existing[index]) return character;
    const slots = [...existing];
    const wasExpended = !!slots[index].expended;
    slots[index] = { spellId: null }; // also drops the Miraculous Possibility designation
    const out = withSlots(character, rank, slots);
    return wasExpended ? adjustUsed(out, rank, -1) : out;
}

function adjustUsed(character: Character, rank: number, delta: number): Character {
    const sc = character.spellcasting!;
    const slot = sc.spellSlots?.[rank];
    if (!slot) return character;
    const used = Math.max(0, Math.min(slot.max, slot.used + delta));
    return { ...character, spellcasting: { ...sc, spellSlots: { ...sc.spellSlots, [rank]: { ...slot, used } } } };
}

/**
 * Casts a prepared slot. Wizard Split Slot: `choice: 'alt'` casts the second spell; either way the unused one dissipates
 * (the slot keeps only the cast spell). Spell Combination slots keep both spells.
 */
export function castPreparedSlot(character: Character, rank: number, index: number, choice: 'main' | 'alt' = 'main'): Character {
    const slot = character.spellcasting?.preparedSlots?.[rank]?.[index];
    if (!slot || !slot.spellId || slot.expended) return character;
    character = snapshotPreparationOnFirstUse(character);
    const slots = [...character.spellcasting!.preparedSlots![rank]];
    if (slot.altSpellId && !slot.combined) {
        slots[index] = { spellId: choice === 'alt' ? slot.altSpellId : slot.spellId, expended: true };
    } else {
        slots[index] = { ...slot, expended: true };
    }
    return adjustUsed(withSlots(character, rank, slots), rank, 1);
}

export function restorePreparedSlot(character: Character, rank: number, index: number): Character {
    const slot = character.spellcasting?.preparedSlots?.[rank]?.[index];
    if (!slot || !slot.expended) return character;
    const slots = [...character.spellcasting!.preparedSlots![rank]];
    const { expended: _expended, ...rest } = slot;
    slots[index] = slot.miraculous ? { spellId: null, miraculous: true } : rest;
    return adjustUsed(withSlots(character, rank, slots), rank, -1);
}

// ============================================
// REPEAT LAST PREPARATION
// ============================================

function copyVisibleSlots(character: Character): { [rank: number]: PreparedSlot[] } {
    const out: { [rank: number]: PreparedSlot[] } = {};
    for (const rank of Object.keys(character.spellcasting?.preparedSlots ?? {}).map(Number)) {
        const visible = getVisiblePreparedSlots(character, rank).map(s => {
            const { expended: _expended, swappedFrom, ...rest } = s;
            return swappedFrom ? { ...rest, spellId: swappedFrom } : rest;
        });
        if (visible.some(s => s.spellId || s.miraculous)) out[rank] = visible;
    }
    return out;
}

/**
 * Saves the current preparation as `lastPreparedSlots` when the first slot of the day is about to be spent
 * (no slot expended yet): at that moment the preparation is still complete (a Split Slot loses its other spell on cast).
 */
export function snapshotPreparationOnFirstUse(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc?.preparedSlots) return character;
    const anyExpended = Object.values(sc.preparedSlots).some(slots => slots.some(s => s.expended));
    if (anyExpended) return character;
    const snapshot = copyVisibleSlots(character);
    if (Object.keys(snapshot).length === 0) return character;
    return { ...character, spellcasting: { ...sc, lastPreparedSlots: snapshot } };
}

function samePreparation(a: PreparedSlot, b: PreparedSlot | undefined): boolean {
    return (a.spellId ?? null) === (b?.spellId ?? null) && (a.altSpellId ?? null) === (b?.altSpellId ?? null)
        && !!a.combined === !!b?.combined && !!a.miraculous === !!b?.miraculous;
}

/** True when a saved preparation exists and differs from the current one (the "Repeat" button is only useful then) */
export function canRepeatLastPreparation(character: Character): boolean {
    const last = character.spellcasting?.lastPreparedSlots;
    if (!last || !isPreparedCaster(character)) return false;
    return Object.entries(last).some(([rank, slots]) => {
        const current = getVisiblePreparedSlots(character, Number(rank));
        return slots.slice(0, current.length).some((s, i) => !samePreparation(s, current[i]));
    });
}

/** A 'book' caster has the spell in the repertoire: by id, id with dashes or name slug (the same test as the spell browser) */
export function isSpellInPreparationBook(character: Character, spell: { id: string; name: string }): boolean {
    const keys = new Set(getPreparableSpellIds(character).map(x => x.toLowerCase()));
    const nameSlug = spell.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return keys.has(spell.id.toLowerCase().replace(/\s+/g, '-')) || keys.has(nameSlug);
}

/** Wizard curriculum rule, passed in (wizardCurriculumSlot imports this module) */
export interface RepeatPreparationOptions {
    hasCurriculumSlot?: (rank: number) => boolean;
    isCurriculumSpell?: (spellId: string) => boolean;
}

export interface RepeatPreparationResult {
    character: Character;
    /** Spells that could not be restored (no longer in the book / unknown, or the slot no longer exists) */
    skipped: { spellId: string; rank: number }[];
}

/**
 * Reapplies `lastPreparedSlots` to the slots that exist now. Keeps each slot's `expended` flag and never truncates arrays.
 * `isAvailable` tells whether a spell can still be prepared (book / list); a skipped main spell leaves the slot as it is.
 */
export function repeatLastPreparation(character: Character, isAvailable: (spellId: string) => boolean, options: RepeatPreparationOptions = {}): RepeatPreparationResult {
    const sc = character.spellcasting;
    const last = sc?.lastPreparedSlots;
    if (!sc || !last || !isPreparedCaster(character)) return { character, skipped: [] };
    const skipped: { spellId: string; rank: number }[] = [];
    let next = character;
    for (const [rankKey, saved] of Object.entries(last)) {
        const rank = Number(rankKey);
        const max = sc.spellSlots?.[rank]?.max ?? 0;
        const slots = paddedSlots(next, rank, Math.max(0, saved.length - 1));
        let freed = 0;
        saved.forEach((s, i) => {
            if (i >= max) {
                if (s.spellId) skipped.push({ spellId: s.spellId, rank });
                return;
            }
            const current = slots[i];
            const wasExpended = !!current.expended;
            let candidate: PreparedSlot = { spellId: null };
            if (s.miraculous && hasMiraculousPossibility(character) && rank >= 3) candidate.miraculous = true;
            else if (s.miraculous && s.spellId === null) { /* designation no longer allowed: stays empty */ }
            if (s.spellId) {
                // a main spell still in its slot is restored, even if it can no longer be prepared anew (the second one is still handled)
                if (isAvailable(s.spellId) || current.spellId === s.spellId) {
                    candidate.spellId = s.spellId;
                    if (s.altSpellId) {
                        // still in its slot counts as restored, even if it can no longer be prepared anew
                        if (isAvailable(s.altSpellId) || (current.spellId === s.spellId && current.altSpellId === s.altSpellId)) {
                            candidate.altSpellId = s.altSpellId; if (s.combined) candidate.combined = true;
                        } else skipped.push({ spellId: s.altSpellId, rank });
                    }
                } else {
                    skipped.push({ spellId: s.spellId, rank });
                    candidate = current;
                }
            }
            // An empty slot is never "spent": its expended flag goes with the spell, and so does the use it counted
            if (wasExpended && candidate !== current && !candidate.spellId) freed++;
            slots[i] = wasExpended && candidate !== current && candidate.spellId ? { ...candidate, expended: true } : candidate;
        });
        // Wizard curriculum slot: the rank must keep a curriculum spell if the saved preparation had one that fits
        if (options.hasCurriculumSlot?.(rank) && options.isCurriculumSpell && max > 0) {
            const visible = slots.slice(0, max);
            const filled = visible.every(s => s.spellId);
            if (filled && !visible.some(s => s.spellId && options.isCurriculumSpell!(s.spellId))) {
                const fromIndex = saved.findIndex((s, i) => s.spellId && options.isCurriculumSpell!(s.spellId) && isAvailable(s.spellId)
                    && (i >= max || slots[i]?.spellId !== s.spellId));
                if (fromIndex >= 0) {
                    const cur = saved[fromIndex];
                    const idx = max - 1;
                    const replaced = slots[idx];
                    if (replaced.spellId) skipped.push({ spellId: replaced.spellId, rank });
                    const wasSkipped = skipped.findIndex(k => k.spellId === cur.spellId && k.rank === rank);
                    if (wasSkipped >= 0) skipped.splice(wasSkipped, 1);
                    slots[idx] = { spellId: cur.spellId, ...(replaced.expended ? { expended: true } : {}) };
                }
            }
        }
        next = withSlots(next, rank, slots);
        if (freed > 0) next = adjustUsed(next, rank, -freed);
    }
    return { character: next, skipped };
}

/** Long rest: clears every expended flag (spellSlots.used is reset by the caller) and undoes temporary substitutions */
export function resetPreparedSlots(character: Character): Character {
    const prepared = character.spellcasting?.preparedSlots;
    if (!prepared) return character;
    const { withdrawnCurriculum, ...sc } = character.spellcasting!;
    const lost = new Set(withdrawnCurriculum);
    if (lost.size) {
        const available = new Set([...getPreparableSpellIds(character), ...Object.values(character.wizardSpellbook?.curriculum?.picks ?? {})]
            .map(id => resolveSpell(id)?.id ?? id));
        for (const id of lost) if (available.has(resolveSpell(id)?.id ?? id)) lost.delete(id);
    }
    const next: { [rank: number]: PreparedSlot[] } = {};
    for (const [rank, slots] of Object.entries(prepared)) {
        next[Number(rank)] = slots.map(s => {
            const primary = s.swappedFrom ?? s.spellId;
            const alternative = s.altSpellId;
            if (primary && lost.has(primary)) return { spellId: alternative && !lost.has(alternative) ? alternative : null };
            if (alternative && lost.has(alternative)) return { spellId: primary };
            if (!s.expended && !s.swappedFrom) return s;
            if (s.miraculous) return { spellId: null, miraculous: true };
            const { expended: _expended, swappedFrom, ...rest } = s;
            return swappedFrom ? { ...rest, spellId: swappedFrom } : rest;
        });
    }
    return { ...character, spellcasting: { ...sc, preparedSlots: next } };
}

/**
 * One-time migration of pre-2.2 characters: heightenedSpells entries go to the slot of their heightened rank,
 * then known spells of rank >= 1 fill the free slots of their rank in order. knownSpells is left untouched.
 * Idempotent: only runs for prepared casters whose preparedSlots is still undefined.
 */
export function migratePreparedSlots(character: Character, getRank: (spellId: string) => number | undefined): Character {
    const sc = character.spellcasting;
    if (!sc || sc.preparedSlots !== undefined || !isPreparedCaster(character)) return character;

    const prepared: { [rank: number]: PreparedSlot[] } = {};
    const place = (rank: number, spellId: string): boolean => {
        const max = sc.spellSlots?.[rank]?.max ?? 0;
        const arr = prepared[rank] ?? (prepared[rank] = []);
        const free = arr.findIndex(s => !s.spellId);
        if (free >= 0) { arr[free] = { spellId }; return true; }
        if (arr.length < max) { arr.push({ spellId }); return true; }
        return false;
    };

    const keptHeightened = [];
    for (const h of sc.heightenedSpells ?? []) {
        if (h._esotericPolymath || h.heightenedLevel < 1 || !place(h.heightenedLevel, h.spellId)) keptHeightened.push(h);
    }
    for (const id of sc.knownSpells ?? []) {
        const rank = getRank(id);
        if (rank && rank >= 1) place(rank, id);
    }
    return {
        ...character,
        spellcasting: { ...sc, preparedSlots: prepared, heightenedSpells: keptHeightened },
    };
}

// ============================================
// MIRACULOUS POSSIBILITY (Cleric 18)
// ============================================

const MIRACULOUS_POSSIBILITY_IDS = ['miraculous-possibility', '7mGMHb7irGKZ0eQo']; // slug, Foundry _id

export function hasMiraculousPossibility(character: Character): boolean {
    const lvl = character.level || 1;
    return getEffectiveFeats(character).some(f => f.level <= lvl && (MIRACULOUS_POSSIBILITY_IDS.includes(f.featId)));
}

/** The spell is cast as if it were 2 ranks lower than the slot; the slot must be rank 3 or higher. */
export function miraculousSpellRank(slotRank: number): number {
    return slotRank - 2;
}

/** Designated slot, if any (only one: it happens once during daily preparations). */
export function getMiraculousSlot(character: Character): { rank: number; index: number } | undefined {
    const prepared = character.spellcasting?.preparedSlots;
    if (!prepared) return undefined;
    for (const [rank, slots] of Object.entries(prepared)) {
        const index = slots.findIndex(s => s.miraculous);
        if (index >= 0) return { rank: Number(rank), index };
    }
    return undefined;
}

/** Designate a slot (rank >= 3) as divine potential, removing any previous designation. */
export function setMiraculousSlot(character: Character, rank: number, index: number): Character {
    if (!character.spellcasting || !hasMiraculousPossibility(character) || rank < 3 || index < 0) return character;
    const max = character.spellcasting.spellSlots?.[rank]?.max ?? 0;
    if (index >= max) return character;
    const prev = getMiraculousSlot(character);
    let next = prev ? clearPreparedSlot(character, prev.rank, prev.index) : character;
    next = clearPreparedSlot(next, rank, index);
    const slots = paddedSlots(next, rank, index);
    slots[index] = { spellId: null, miraculous: true };
    return withSlots(next, rank, slots);
}

export function clearMiraculousSlot(character: Character): Character {
    const prev = getMiraculousSlot(character);
    return prev ? clearPreparedSlot(character, prev.rank, prev.index) : character;
}

/** Il Chierico conosce i comuni divini, i doni della divinità e gli incantesimi cui ha acquisito accesso. */
export function miraculousSpellFilter(
    character: Character, rank: number, index: number, deitySpellNames: typeof getDeityClericSpellNames,
): (spell: LoadedSpell) => boolean {
    const sc = character.spellcasting;
    const slot = sc?.preparedSlots?.[rank]?.[index];
    if (!slot?.miraculous || slot.expended || !hasMiraculousPossibility(character)
        || index >= (sc?.spellSlots[rank]?.max ?? 0)) return () => false;
    const deity = new Set(deitySpellNames(character));
    const sacred = new Set(getSacredListSpellIds(character));
    const known = new Set(sc?.knownSpells?.map(id => resolveSpell(id)?.id));
    return s => !s.isRitual && s.rank >= 1 && s.rank <= miraculousSpellRank(rank)
        && (deity.has(s.name) || sacred.has(s.id) || (s.traditions.includes('divine') && (s.rarity === 'common' || known.has(s.id))));
}

/** Cast any known divine spell of rank <= slot rank - 2 from the designated slot: the slot is expended. */
export function castMiraculousSlot(
    character: Character, rank: number, index: number, spellId: string, spellRank: number,
    deitySpellNames: typeof getDeityClericSpellNames,
): Character {
    const spell = resolveSpell(spellId);
    if (!spell || spellRank !== spell.rank || !miraculousSpellFilter(character, rank, index, deitySpellNames)(spell)) return character;
    character = snapshotPreparationOnFirstUse(character);
    const slots = [...character.spellcasting!.preparedSlots![rank]];
    slots[index] = { spellId, miraculous: true, expended: true };
    return adjustUsed(withSlots(character, rank, slots), rank, 1);
}
