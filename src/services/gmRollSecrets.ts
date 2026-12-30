import type { InitiativeEntry, SessionRoll } from './gmSessionLogic';
import { sanitizeCooldowns, type CombatantStats } from './gmCombatantStats';
import { skills } from '../data/skills';
import { getLoreSpellings } from '../data/translations';

/* B296. Other players read `gmSessions/{code}/rolls`: the initiative skill a player chose (Stealth, ...) and the label that names it
 * go to a GM-only document (`rollSecrets/{id}`) instead. Kept free of heavy imports (the session service is loaded eagerly): the
 * skill-name and label-part stripping mirror `getInitiativeSkillName` / `withoutSkillParts` / `withoutSkillText` in utils. */

/** GM-only half of a player's public initiative roll: the skill and the original label. */
export interface RollSecret { id: string; uid: string; initiativeSkill: string; label: string; labelParts?: SessionRoll['labelParts'] }
type Parts = NonNullable<SessionRoll['labelParts']>;

function skillNames(id: string): string[] {
    if (id === 'perception') return ['Perception', 'Percezione'];
    const definition = skills.find(s => s.id === id || s.id === id.toLowerCase());
    if (definition) return [definition.name, definition.nameIt];
    return getLoreSpellings(id);
}
function labelWithoutSkill(label: string, skill: string): string {
    let text = label;
    for (const name of new Set(skillNames(skill))) text = text.split(` (${name})`).join('').split(` · ${name}`).join('');
    return text;
}
/** The skill part goes with its wrapper: " (skill)" or " · skill". */
function partsWithoutSkill(parts: Parts): Parts {
    const out: Parts = [];
    parts.forEach((part, i) => {
        if (!('skill' in part)) {
            const prevPart = parts[i - 1];
            if ('s' in part && i > 0 && prevPart && 'skill' in prevPart && out.length > 0) {
                const prev = out[out.length - 1];
                if (part.s.startsWith(')') && 's' in prev && prev.s.endsWith(' (')) {
                    out[out.length - 1] = { s: prev.s.slice(0, -2) };
                    out.push({ s: part.s.slice(1) });
                    return;
                }
            }
            out.push(part);
            return;
        }
        const prev = out[out.length - 1];
        if (prev && 's' in prev && prev.s.endsWith(' · ')) out[out.length - 1] = { s: prev.s.slice(0, -3) };
    });
    return out.filter(part => !('s' in part) || part.s !== '');
}

/** Every public initiative roll with a skill: a player's, and (BF5b) the GM's monster and group rolls. */
export function splitRollSecret(roll: SessionRoll): { publicRoll: SessionRoll; secret?: RollSecret } {
    if (roll.kind !== 'initiative' || roll.visibility !== 'public' || !roll.initiativeSkill) return { publicRoll: roll };
    const { initiativeSkill, labelParts, ...rest } = roll;
    const publicRoll: SessionRoll = { ...rest, label: labelWithoutSkill(roll.label, initiativeSkill), ...(labelParts ? { labelParts: partsWithoutSkill(labelParts) } : {}) };
    return { publicRoll, secret: { id: roll.id, uid: roll.uid, initiativeSkill, label: roll.label, ...(labelParts ? { labelParts } : {}) } };
}

/* BF5b. The shared table (`session.monsters`) is read by every player: the initiative skill of its monsters lives in the GM-only
 * document `gmState/monsterSkills` ({ skills: { [entryId]: skill } }). The GM client keeps entries WITH their skill in memory
 * (merge on read) and every write of `monsters` goes through `splitMonsterSkills`. */

/** Entries without the skill, and the skills by entry id. Written together: the map always covers all the entries written. */
export function splitMonsterSkills(monsters: readonly InitiativeEntry[]): { monsters: InitiativeEntry[]; skills: Record<string, string> } {
    const skills: Record<string, string> = {};
    const stripped = monsters.map(entry => {
        if (!entry.initiativeSkill) return entry;
        const { initiativeSkill, ...rest } = entry;
        skills[entry.id] = initiativeSkill;
        return rest;
    });
    return { monsters: stripped, skills };
}

/** GM view of the table. A skill already on the entry (a session written before BF5b) wins; the next write of `monsters` migrates it. */
export function mergeMonsterSkills(monsters: readonly InitiativeEntry[], skills: Readonly<Record<string, string>> | undefined): InitiativeEntry[] {
    if (!skills) return [...monsters];
    return monsters.map(entry => (entry.initiativeSkill || !skills[entry.id] ? entry : { ...entry, initiativeSkill: skills[entry.id] }));
}

/* F6 L2. Same strategy for hit points, AC and the comment of a combatant: GM-only document `gmState/monsterStats`
 * ({ stats: { [entryId]: { hp?, ac?, note? } } }). */

/** Entries without hp/ac/note/cooldowns (F6 L17-5), and those values by entry id (only entries that have at least one). The recharge counters are cleaned on the way out. */
export function splitMonsterStats(monsters: readonly InitiativeEntry[]): { monsters: InitiativeEntry[]; stats: Record<string, CombatantStats> } {
    const stats: Record<string, CombatantStats> = {};
    const stripped = monsters.map(entry => {
        if (entry.hp === undefined && entry.ac === undefined && entry.note === undefined && entry.cooldowns === undefined) return entry;
        const { hp, ac, note, cooldowns, ...rest } = entry;
        const cleanCooldowns = sanitizeCooldowns(cooldowns);
        const own: CombatantStats = { ...(hp ? { hp } : {}), ...(ac !== undefined ? { ac } : {}), ...(note !== undefined ? { note } : {}), ...(cleanCooldowns ? { cooldowns: cleanCooldowns } : {}) };
        if (Object.keys(own).length > 0) stats[entry.id] = own;
        return rest;
    });
    return { monsters: stripped, stats };
}

/** GM view of the table. Values already on the entry win (nothing is overwritten), EXCEPT `cooldowns` (F6 L17-5): they live only in the GM document,
 *  so that one wins and whatever the public entry carries under that name is ignored (it can only be left-over or written by someone else). The counters
 *  read from the document are cleaned; a corrupt map means no counters. */
export function mergeMonsterStats(monsters: readonly InitiativeEntry[], stats: Readonly<Record<string, CombatantStats>> | undefined): InitiativeEntry[] {
    if (!stats) return [...monsters];
    return monsters.map(entry => {
        const own = Object.hasOwn(stats, entry.id) ? stats[entry.id] : undefined;
        if (!own) {
            if (entry.cooldowns === undefined) return entry;
            const { cooldowns: ignored, ...withoutCooldowns } = entry;
            void ignored;
            return withoutCooldowns;
        }
        const { cooldowns, ...rest } = own;
        const { cooldowns: publicCooldowns, ...entryRest } = entry;
        void publicCooldowns;
        const cleanCooldowns = sanitizeCooldowns(cooldowns);
        return { ...rest, ...entryRest, ...(cleanCooldowns ? { cooldowns: cleanCooldowns } : {}) };
    });
}

/** GM view: gives each public roll its skill and original label back. A secret only applies to its own roller's roll with that ID,
 * and never overrides a skill already on the roll (rolls written before this split). */
export function mergeRollSecrets(rolls: SessionRoll[], secrets: readonly RollSecret[]): SessionRoll[] {
    if (!secrets.length) return rolls;
    const byId = new Map(secrets.map(s => [s.id, s]));
    return rolls.map(r => {
        const s = byId.get(r.id);
        if (!s || s.uid !== r.uid || r.initiativeSkill) return r;
        return { ...r, initiativeSkill: s.initiativeSkill, label: s.label, ...(s.labelParts ? { labelParts: s.labelParts } : {}) };
    });
}
