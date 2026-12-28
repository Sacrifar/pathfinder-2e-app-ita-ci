/**
 * The one name of a Lore, however it is written. Apart from ancestryBackgroundEffects.ts, which gives it to everybody else:
 * characterChoices.ts reads it too, and importing that module there closes an import cycle (importCycles.test.ts).
 */
import { englishLoreSubject, getLoreNameFromId } from '../data/translations';

/** A Lore written as an id («wild-mimic-lore»): no spaces, «-lore» at the end */
const LORE_ID = /^[^\s:]+-lore$/i;

/**
 * The skill's own name in front of the subject: «Lore: Warfare» (as the Kineticist's junction saves it), «Lore (Warfare)»,
 * «Sapienza: Guerra», «Sapienza (Guerra)» (the label the sheet shows: the brackets hold the subject, not a note to drop).
 * «Conoscenza» is the label older versions showed: a sheet that saved it still means the same Lore
 */
const LABELLED_LORE = /^\s*(?:lore|sapienza|conoscenza)\s*(?::(.*)|\(([^()]*)\)(?:\s*lore)?\s*)$/i;

/** «Warfare Lore», whatever the language, the label in front, the spaces, the apostrophes and the accents */
export function normalizeLoreName(name: string): string {
    return loreNameOf(name.normalize('NFC').replace(/[‘’]/g, '\'').replace(/\*+/g, ''), false);
}

function loreNameOf(name: string, labelledItalian: boolean): string {
    // «Sapienza» (or the former «Conoscenza») in front says the subject is Italian, also for a word that is English too («Fate»)
    const italian = labelledItalian || /^\s*(?:sapienza|conoscenza)\b/i.test(name);
    const labelled = LABELLED_LORE.exec(name);
    if (labelled) return loreNameOf(labelled[1] ?? labelled[2], italian);
    // «gossip-lore», the id of the data: read back as the name
    const written = LORE_ID.test(name) ? getLoreNameFromId(name) : name;
    const clean = written.replace(/\(.*?\)/g, '').replace(/^\s*or\s+/i, '').trim().replace(/\s+/g, ' ');
    if (!clean) return '';
    // A name the app knows as a whole («Sapienza Esoterica»), else without the skill's own name in front of the subject
    // ("Lore of the Sea" / "Lore del Gelato" / "Sapienza dell'Inferno")
    const bare = englishLoreSubject(clean, italian) ? clean
        : clean.replace(/^(?:lore|sapienza|conoscenza)\s+(?:(?:of|della|dello|delle|degli|del|dei|di)\s+|d(?:ell)?['’]\s*)?(?:the\s+)?(?=\S)/i, '').trim() || clean;
    // Written in Italian («Spionaggio»): the same skill as its English name
    const subject = englishLoreSubject(bare, italian) ?? bare;
    const titled = subject.replace(/\b\w/g, c => c.toUpperCase());
    return /\blore$/i.test(titled) ? titled.replace(/\blore$/i, 'Lore') : `${titled} Lore`;
}

/**
 * A skill name as a sheet may have saved it: a Lore written in Italian («Spionaggio Lore», «Sapienza (Spionaggio)», «Tradizione
 * Bardica», the name of Bardic Lore in older versions), as an id («espionage-lore») or as «Lore: Espionage Lore» is the skill of its English name.
 * Other names stay as they are: base skills, and «Lore: X» without the final «Lore», which as an increase raises the Lore X the
 * character has but never trained a new one (recalculateSkills). Its label is `savedLoreLabel`.
 */
export function savedSkillName(name: string): string {
    if (!/\slore$|^\s*(?:sapienza|conoscenza)\s*[\s(]\S|^\s*tradizione\s+bardica\s*$/i.test(name) && !LORE_ID.test(name)) return name;
    const lore = normalizeLoreName(name);
    // Only the capitals differ («Plane of Earth Lore»): an English name, shown as it was saved
    return lore.toLowerCase() === name.toLowerCase() ? name : lore;
}
