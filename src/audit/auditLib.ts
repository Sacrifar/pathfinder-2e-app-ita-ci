// Pure helpers for the text-choice and suboption audits (lotto F1). Unit-tested in auditLib.test.ts.

export type AuditRule = Record<string, unknown>;

/** Strip HTML and Foundry inline tags so patterns run on plain text. */
export function cleanDescription(html: string): string {
    return (html || '')
        .replace(/@UUID\[[^\]]*\](?:\{([^}]*)\})?/g, '$1')
        .replace(/@\w+\[[^\]]*\](?:\{([^}]*)\})?/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

const CHOICE_PATTERNS: Array<{ id: string; re: RegExp }> = [
    { id: 'gain-feat', re: /\byou gain (?:one|a|an|a single|two)\b[^.]{0,80}\bfeats?\b/i },
    { id: 'choose', re: /\b(?:choose|select|pick) (?:one|a|an|two|three)\b/i },
    { id: 'another-skill', re: /\bor another skill\b/i },
    { id: 'different-each-time', re: /\b(?:selecting|choosing|picking) a different\b/i },
    { id: 'of-your-choice', re: /\bof your choice\b/i },
    { id: 'select-the', re: /\b(?:select|choose|pick) (?:the|any|either|from)\b/i },
];

/** Neutralise phrases that look like a choice but are not (re-taking the feat). */
function stripBenign(text: string): string {
    return text.replace(/\byou can (?:select|take|choose) this feat (?:multiple times|more than once)/gi, ' ');
}

/** Pattern id of the first choice expression found in the description, or null. */
export function detectTextChoice(description: string): string | null {
    const text = stripBenign(cleanDescription(description));
    for (const p of CHOICE_PATTERNS) if (p.re.test(text)) return p.id;
    return null;
}

/** True when the rules already express a player choice (ChoiceSet, GrantItem, or a multi-value RollOption). */
export function rulesHaveChoice(rules: unknown): boolean {
    if (!Array.isArray(rules)) return false;
    return (rules as AuditRule[]).some(r => {
        if (r?.key === 'ChoiceSet' || r?.key === 'GrantItem') return true;
        return r?.key === 'RollOption' && (Array.isArray(r.suboptions) ? r.suboptions.length > 0 : !!r.suboptions);
    });
}

export interface TextChoiceInput { description: string; rules?: unknown; handled?: boolean }

/** Gap = the text asks for a choice, no rule expresses it, and nothing of ours handles it. */
export function isTextChoiceGap(i: TextChoiceInput): string | null {
    const hit = detectTextChoice(i.description);
    if (!hit) return null;
    if (rulesHaveChoice(i.rules) || i.handled) return null;
    return hit;
}

export interface SuboptionEntry { option: string; values: string[] }

/** RollOptions with >= 2 distinct suboption values (single value = plain toggle, ignored). */
export function collectSuboptions(rules: unknown): SuboptionEntry[] {
    if (!Array.isArray(rules)) return [];
    const out: SuboptionEntry[] = [];
    for (const r of rules as AuditRule[]) {
        if (r?.key !== 'RollOption' || typeof r.option !== 'string') continue;
        const sub = r.suboptions as unknown;
        let values: string[] = [];
        if (Array.isArray(sub)) {
            values = [...new Set((sub as Array<{ value?: unknown }>).map(s => (typeof s?.value === 'string' ? s.value : '')).filter(Boolean))];
        } else if ((sub as { config?: unknown } | undefined)?.config === 'skills') {
            values = ['<skills config>', '<skills config>2'];
        }
        if (values.length >= 2) out.push({ option: r.option, values });
    }
    return out;
}

/** Camel flag as used by `rulesSelections.<flag>` (mirrors featDailyPicks.camelFlag loosely: any non-alnum -> camel). */
export function camelFlagLoose(option: string): string {
    return option.replace(/[^a-zA-Z0-9]+(.)?/g, (_m, c: string | undefined) => (c ? c.toUpperCase() : ''));
}

export interface SuboptionInput { rules?: unknown; slug: string; rawId?: string }
export interface SuboptionFinding { option: string; count: number; changesNumbers: boolean }

/**
 * Findings for a source: each multi-value RollOption not covered by `rulesSelections.<flag>` and not declared in handlers.
 * changesNumbers = some value appears in a predicate/option string of another rule.
 */
export function suboptionFindings(i: SuboptionInput, handlers: ReadonlySet<string>): SuboptionFinding[] {
    if (handlers.has(i.slug) || (i.rawId && handlers.has(i.rawId))) return [];
    const text = JSON.stringify(i.rules ?? []);
    const out: SuboptionFinding[] = [];
    for (const e of collectSuboptions(i.rules)) {
        if (text.includes(`rulesSelections.${camelFlagLoose(e.option)}}`) || text.includes(`rulesSelections.${e.option}}`)) continue;
        const predicateText = JSON.stringify((i.rules as AuditRule[]).filter(r => r.key !== 'RollOption' || r.option !== e.option).map(r => r.predicate ?? null));
        const changesNumbers = e.values.some(v => v.length > 2 && predicateText.includes(v));
        out.push({ option: e.option, count: e.values.length, changesNumbers });
    }
    return out;
}
