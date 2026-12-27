/**
 * Shared class features (Weapon Expertise, Expert Spellcaster, Armor Mastery...) are one Foundry item whose description
 * holds one paragraph per class: `<p><strong>Fighter</strong> text…</p>` or `<p><strong>Bard, Commander</strong> …</p>`,
 * paragraphs separated by newlines or `<hr />`. A character only needs the paragraph of their own class(es), so
 * `filterSharedClassParagraphs` keeps the common intro (text before the first class heading) plus the matching
 * paragraphs, in English or Italian (`<strong>Guerriero</strong>`).
 *
 * Pure string function with no game-data imports (it must stay out of the class-data import cycle): the caller passes the
 * English class names of the character (from `getClassNameById(character.classId)`). Without per-class headings the HTML is
 * returned unchanged; when the character's class is not among the headings the full text is kept (labels on their own line).
 */

/** Italian class names as they appear in our translated headings (src/data/translations.ts), plus accepted spellings. */
const CLASS_NAMES_IT: Record<string, readonly string[]> = {
    Alchemist: ['Alchimista'],
    Animist: ['Animista'],
    Barbarian: ['Barbaro'],
    Bard: ['Bardo'],
    Champion: ['Campione'],
    Cleric: ['Chierico'],
    Commander: ['Comandante'],
    Druid: ['Druido'],
    Exemplar: ['Esemplare'],
    Fighter: ['Guerriero'],
    Guardian: ['Guardiano'],
    Gunslinger: ['Tiratore'],
    Inventor: ['Inventore'],
    Investigator: ['Investigatore'],
    Kineticist: ['Cineticista'],
    Magus: ['Magus'],
    Monk: ['Monaco'],
    Necromancer: ['Necromante', 'Negromante'],
    Oracle: ['Oracolo'],
    Psychic: ['Psichico'],
    Ranger: ['Ranger'],
    Rogue: ['Canaglia'],
    Runesmith: ['Fabbro delle Rune'],
    Sorcerer: ['Stregone'],
    Summoner: ['Convocatore'],
    Swashbuckler: ['Spadaccino'],
    Thaumaturge: ['Taumaturgo'],
    Witch: ['Fattucchiere'],
    Wizard: ['Mago'],
};

/** Lower-case heading label (EN or IT) -> English class name. */
const HEADING_TO_CLASS: ReadonlyMap<string, string> = (() => {
    const map = new Map<string, string>();
    for (const [en, itNames] of Object.entries(CLASS_NAMES_IT)) {
        map.set(en.toLowerCase(), en);
        for (const it of itNames) map.set(it.toLowerCase(), en);
    }
    return map;
})();

/** `<p><strong>…</strong>` or `<h3><strong>…</strong>` heading at the start of a block (the label is group 2). */
const HEADING = /<(p|h[1-6])>\s*<strong>([^<]{2,100}?)<\/strong>/g;
const TRAILING_HR = /(?:\s*<hr\s*\/?>\s*)+$/i;

/** English class names listed by a heading label ("Bard, Commander", "Bardo e Comandante"), or null if any part is not a class. */
function classesOfHeading(label: string): string[] | null {
    const parts = label.replace(/[:.\s]+$/, '').split(/\s*(?:,|&|\band\b|\be\b)\s*/i).map(p => p.trim()).filter(Boolean);
    if (parts.length === 0) return null;
    const classes: string[] = [];
    for (const part of parts) {
        const en = HEADING_TO_CLASS.get(part.toLowerCase());
        if (!en) return null;
        classes.push(en);
    }
    return classes;
}

interface ClassSegment { start: number; classes: string[] }

/** Positions of the class-list headings of `html`, in document order. */
function findClassSegments(html: string): ClassSegment[] {
    const segments: ClassSegment[] = [];
    HEADING.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = HEADING.exec(html))) {
        const classes = classesOfHeading(match[2]);
        if (classes) segments.push({ start: match.index, classes });
    }
    return segments;
}

/** True if `html` has a non-empty common intro before its first class heading (text a class paragraph is added to). */
function hasCommonIntro(html: string, segments: ClassSegment[]): boolean {
    if (segments.length === 0) return false;
    const intro = html.slice(0, segments[0].start).replace(/<[^>]*>/g, '').trim();
    return intro.length > 0;
}

/** True if `html` is organised as one paragraph group per class (at least two class headings, no common intro). */
export function hasPerClassParagraphs(html: string): boolean {
    const segments = findClassSegments(html);
    return segments.length >= 2 && !hasCommonIntro(html, segments);
}

/** True if `html` is a common text followed by exception paragraphs of single classes (Reflex Expertise + "Guardian", Medium Armor Expertise + "Inventor"). */
export function hasClassExceptionParagraphs(html: string): boolean {
    const segments = findClassSegments(html);
    return segments.length >= 1 && hasCommonIntro(html, segments);
}

/**
 * Puts the class label of a group on a line of its own: `<p><strong>Witch, Wizard</strong> Through sheer…</p>` becomes
 * `<p><strong>Witch, Wizard</strong></p><p>Through sheer…</p>` (the label would otherwise run into the text).
 */
function separateLabel(group: string): string {
    return group.replace(/^(<(?:p|h[1-6])>\s*<strong>[^<]+<\/strong>)[ \t]*(?=[^<\s])/, (_m, label: string) => `${label}</p><p>`);
}

/** Intro + groups joined with `<hr />`, each group's label on its own line. */
function assemble(html: string, segments: ClassSegment[], pick: (segment: ClassSegment) => boolean): string {
    const groups: string[] = [];
    segments.forEach((segment, i) => {
        if (!pick(segment)) return;
        const end = i + 1 < segments.length ? segments[i + 1].start : html.length;
        groups.push(separateLabel(html.slice(segment.start, end).replace(TRAILING_HR, '').trim()));
    });
    const intro = html.slice(0, segments[0].start).replace(TRAILING_HR, '').trim();
    return [intro, groups.join('<hr />')].filter(Boolean).join('\n');
}

/**
 * Two formats of shared class features:
 * 1. one paragraph group per class (no common text): keeps only the groups listing one of `classNames` (English names,
 *    e.g. `['Fighter']`); when none matches (or no class is given) the whole text is kept, but still with each group's
 *    label on its own line and the groups separated by `<hr />`.
 * 2. a common text followed by exception paragraphs of single classes (Reflex Expertise, Medium Armor Expertise): the common
 *    text plus only the exception paragraphs of the character's classes; a class without an exception gets the common text.
 *    Without a known class the whole text is kept.
 * Text without class headings is returned unchanged.
 */
export function filterSharedClassParagraphs(html: string, classNames: ReadonlyArray<string | undefined | null>): string {
    if (!html) return html;
    const segments = findClassSegments(html);
    const exceptions = hasCommonIntro(html, segments);
    if (segments.length < (exceptions ? 1 : 2)) return html;
    const wanted = new Set(classNames.filter((n): n is string => !!n).map(n => HEADING_TO_CLASS.get(n.trim().toLowerCase()) ?? n.trim()));
    const own = (segment: ClassSegment) => segment.classes.some(c => wanted.has(c));
    if (exceptions) return wanted.size === 0 ? html : assemble(html, segments, own);
    return assemble(html, segments, segments.some(own) ? own : () => true);
}
