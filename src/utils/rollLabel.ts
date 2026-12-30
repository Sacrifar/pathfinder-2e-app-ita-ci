import { getInitiativeSkillName } from './initiativeSkill';
import { getLoreSpellings } from '../data/translations';
// Testi di `ui.manualRoll` in en.ts / it.ts, copiati qui: i dizionari non devono stare nel chunk di avvio (si caricano su richiesta,
// src/i18n/dictionaries.ts). Un test (rollLabel.test.ts) controlla che restino uguali alle voci dei dizionari.
export const MANUAL_ROLL_TEXT = { en: 'Manual Roll', it: 'Tiro manuale' } as const;

/**
 * Roll labels are shared with other devices (session roll log), so they cannot be stored only as text in the roller's
 * language: the label is also published as parts and every viewer renders it in ITS language. Old rolls only have `label`
 * (text) and stay readable through that fallback.
 * - `k`: i18n key · `s`: literal text (names, punctuation, situational suffixes) · `en`/`it`: bilingual text (skill names)
 * - `skill`: initiative/check skill id (perception, stealth, a lore...)
 */
export type RollLabelPart = { k: string } | { s: string } | { en: string; it: string } | { skill: string };
export type TranslateKey = (key: string) => string;

/** Same target or condition in the session log for the initial roll, its separate parts and rituals. */
export function spellTargetLabelParts(targetKey?: string): RollLabelPart[] {
    return targetKey ? [{ s: ' · ' }, { k: targetKey }] : [];
}

/**
 * Name of a Strike / ability as label parts: bilingual `{en, it}` when an Italian name different from the English one exists
 * (every viewer of the session log then reads it in its own language), otherwise a literal `{s}` with the shown name.
 */
export function nameLabelParts(name: string | undefined, nameIt: string | undefined, shownName: string): RollLabelPart[] {
    return name && nameIt && nameIt !== name ? [{ en: name, it: nameIt }] : [{ s: shownName }];
}

/**
 * `resolveNameIt`: a roller with the English UI has no Italian content names loaded and publishes `{en, it}` with `it === en`;
 * an Italian viewer looks the name up itself.
 */
export function renderRollLabel(parts: readonly RollLabelPart[], t: TranslateKey, language: string, resolveNameIt?: (en: string) => string | undefined): string {
    return parts.map(part => {
        if ('k' in part) return t(part.k);
        if ('s' in part) return part.s;
        if ('skill' in part) return getInitiativeSkillName(part.skill, language);
        if (language !== 'it') return part.en;
        return (part.it === part.en && resolveNameIt?.(part.en)) || part.it;
    }).join('');
}

function validParts(parts: unknown): parts is RollLabelPart[] {
    return Array.isArray(parts) && parts.length > 0 && parts.every(p => p && typeof p === 'object'
        && (typeof (p as { k?: unknown }).k === 'string' || typeof (p as { s?: unknown }).s === 'string' || typeof (p as { skill?: unknown }).skill === 'string'
            || (typeof (p as { en?: unknown }).en === 'string' && typeof (p as { it?: unknown }).it === 'string')));
}

/**
 * The same parts without the initiative skill (what the players see: only the GM needs to know which skill a roll used, since a hidden
 * Stealth roll would give it away). The skill goes with its wrapper: " (skill)" or " · skill".
 */
export function withoutSkillParts(parts: readonly RollLabelPart[]): RollLabelPart[] {
    const out: RollLabelPart[] = [];
    parts.forEach((part, i) => {
        if (!('skill' in part)) {
            if ('s' in part && i > 0 && 'skill' in parts[i - 1] && out.length > 0) {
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

/** Label-only rolls (no parts): drops "(Perception)" / " · Stealth" for the skill the roll carries, in either language. */
function withoutSkillText(label: string, skill: string): string {
    let text = label;
    for (const name of new Set([getInitiativeSkillName(skill, 'en'), getInitiativeSkillName(skill, 'it'), ...(skill.endsWith('-lore') ? getLoreSpellings(skill) : [])])) {
        text = text.split(` (${name})`).join('').split(` · ${name}`).join('');
    }
    return text;
}

/** What a viewer sees: the label rendered in the viewer's language, or the stored text for rolls without parts. `hideSkill`: players' view. */
export function localizedRollLabel(roll: { label: string; labelParts?: unknown; initiativeSkill?: string }, t: TranslateKey, language: string, options: { hideSkill?: boolean; resolveNameIt?: (en: string) => string | undefined } = {}): string {
    if (validParts(roll.labelParts)) return renderRollLabel(options.hideSkill ? withoutSkillParts(roll.labelParts) : roll.labelParts, t, language, options.resolveNameIt);
    return options.hideSkill && roll.initiativeSkill ? withoutSkillText(roll.label, roll.initiativeSkill) : roll.label;
}

/**
 * Quick-roll button of the dice panel (1d4 of a summon's extra damage, a flat die…): "Manual Roll d4" / "Tiro manuale d4", in the roller's language.
 * The title is published as bilingual `{en, it}` text, not as the i18n key: a session member whose PWA is an older build does not know the
 * `ui.manualRoll` key and would read it raw, while `{en, it}` parts are understood by every client.
 */
export function manualRollLabel(sides: number, t: TranslateKey, language: string): { label: string; labelParts: RollLabelPart[] } {
    return rollLabel([{ en: MANUAL_ROLL_TEXT.en, it: MANUAL_ROLL_TEXT.it }, { s: ` d${sides}` }], t, language);
}

/** Same parts, same language as the roller's own `label`: keeps text and parts in sync at the call site. */
export function rollLabel(parts: readonly RollLabelPart[], t: TranslateKey, language: string): { label: string; labelParts: RollLabelPart[] } {
    return { label: renderRollLabel(parts, t, language), labelParts: [...parts] };
}
