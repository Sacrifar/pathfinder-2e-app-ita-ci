// Action rows for the print sheet (/sheet/:id/print). No list of its own: it filters utils/characterActions.ts, the same
// getCharacterActions the Actions panel renders, so paper and screen cannot disagree (traits through the same getActionTraits as the panel).
import type { Character } from '../types';
import { stripHtml } from '../data/pf2e-loader';
import { actionNameTranslations } from '../data/translations';
import { getCharacterActions, type ActionCost } from './characterActions';
import { getActionTraits } from './actionAlterations';
import { getTacticLines } from './tacticDC';
import { en } from '../i18n/en';
import { it } from '../i18n/it';

/** One printed action box: name, cost, traits, trigger and the effect text trimmed to the box. */
export interface PrintActionRow {
    id: string;
    name: string;
    cost: ActionCost;
    /** "1", "2", "3" or the localized word for free action / reaction; empty for a passive ability */
    costLabel: string;
    passive?: boolean;
    traits: string[];
    trigger?: string;
    /** Plain text (the loader already strips HTML and Foundry tags), without the Trigger line, cut at `maxChars` with "…" */
    descriptionPlain: string;
}

const TRIGGER_LINE = /(?:^|\n)\s*(?:Trigger|Innesco)\s+([^\n]+)/;

/** "Trigger ..." (EN) / "Innesco ..." (IT) line of an action text, if the text has one. */
export function extractActionTrigger(text: string): string | undefined {
    const m = TRIGGER_LINE.exec(text);
    return m ? m[1].trim() : undefined;
}

const COST_LABELS: Record<'en' | 'it', Record<ActionCost, string>> = {
    en: { '1': '1', '2': '2', '3': '3', free: 'Free', reaction: 'Reaction' },
    it: { '1': '1', '2': '2', '3': '3', free: 'Gratuita', reaction: 'Reazione' },
};

/** Cuts a text to `max` characters at a word boundary, adding "…" when it was cut. */
export function truncateText(text: string, max: number): string {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const space = cut.lastIndexOf(' ');
    return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/**
 * Actions for the printed sheet: the class, feat-granted and pet actions of the character (basic actions and skill actions
 * are left out: the paper sheet has its own reminder for them), sorted by name. Each carries its trigger when the text has one.
 */
export function getPrintActions(character: Character, language: 'en' | 'it', maxChars = 280): PrintActionRow[] {
    return getCharacterActions(character, language)
        .filter(a => a.source !== 'basic' && a.source !== 'skill')
        .map(a => {
            const name = language === 'it' ? (actionNameTranslations[a.name] || a.nameIt || a.name) : a.name;
            // The loader flattens </p><hr /><p>. Restore only the boundary of the
            // matching trigger paragraph, keeping the already localized action body.
            const paragraph = a.rawDescription?.match(/<p>\s*<strong>(?:Trigger|Innesco)<\/strong>[^]*?<\/p>/i)?.[0];
            const line = paragraph && stripHtml(paragraph, language === 'it', character.level).trim();
            const description = line ? a.description.replace(line, () => '\n' + line + '\n') : a.description;
            const trigger = extractActionTrigger(description);
            const text = (trigger ? description.replace(TRIGGER_LINE, ' ') : description).replace(/\s+/g, ' ').trim();
            // A Commander tactic: the DC the enemy faces and the numbers of this character come before the rules text
            const numbers = a.traits.includes('tactic') ? getTacticLines(character, a.name, key => (language === 'it' ? it : en)[key] ?? key) : [];
            const body = [...numbers.map(line => `${line}.`), text].join(' ');
            return {
                id: a.id,
                name,
                cost: a.cost,
                costLabel: a.passive ? '' : COST_LABELS[language][a.cost],
                ...(a.passive ? { passive: true } : {}),
                // + the traits a rule gives the action (Beastkin: primal on Change Shape), as in the panel's detail
                traits: getActionTraits(character, a),
                ...(trigger ? { trigger } : {}),
                descriptionPlain: truncateText(body, maxChars),
            };
        })
        .sort((x, y) => x.name.localeCompare(y.name));
}
