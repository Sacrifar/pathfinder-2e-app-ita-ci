/** The summary adds its own ": " after the heading: a title written as a sentence ("Choose your companion:", "...advances.") must not end with one. */
export const stripTrailingPunctuation = (text: string): string => text.replace(/[\s:.]+$/, '');

/**
 * Row heading of a plan slot in a read-only summary. A generic prompt ("Choice", "Choice 2") says nothing, and two slots
 * with it look identical: use the slot's own label (the name of the choice), keeping the "2". A specific prompt is kept.
 * The result has no trailing ":" or "." (the caller appends ": ").
 */
export function summaryPromptLabel(slot: { prompt: string; label: string }, genericPrompt: string): string {
    if (!slot.label) return stripTrailingPunctuation(slot.prompt);
    if (slot.prompt === genericPrompt) return stripTrailingPunctuation(slot.label);
    const numbered = slot.prompt.startsWith(`${genericPrompt} `) ? slot.prompt.slice(genericPrompt.length + 1) : '';
    return /^\d+$/.test(numbered) ? `${stripTrailingPunctuation(slot.label)} ${numbered}` : stripTrailingPunctuation(slot.prompt);
}

/** First words of the feminine Italian headings the plan slots use */
const FEMININE_HEAD = new RegExp('^(?:Abilità|Arma|Armatura|Benedizione|Causa|Configurazione|Conoscenza|Divinità|Dottrina|Empatia|Fascinazione|Fonte|Forma'
    + '|Innovazione|Lingua|Mente|Metodologia|Musa|Pratica|Sapienza|Scelta|Scuola|Seconda|Soglia|Sottocategoria|Specialità|Specializzazione'
    + '|Stirpe|Tesi|Tradizione|Via|Voce)(?![a-zà-ù])', 'i');

/** Italian agreement of «Non scelto/a» with a summary heading. */
export function notChosenKey(label: string): 'choice.notChosen' | 'choice.notChosenFeminine' {
    // «Scuola Elementale: elemento» agrees with what follows the colon; «Abilità: da addestrato a esperto» does not
    const parts = label.split(': ');
    const head = parts.length > 1 && !parts[1].startsWith('da ') ? parts[parts.length - 1].replace(/^./, c => c.toUpperCase()) : label;
    return FEMININE_HEAD.test(head) ? 'choice.notChosenFeminine' : 'choice.notChosen';
}
