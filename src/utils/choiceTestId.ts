// Free-form Lore and option values can differ only in punctuation or case.
// Escape each non-slug character, including the escape marker itself.
export function choiceTestId(value: string): string {
    return value.replace(/[^a-z0-9-]/g, ch => '_' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
}
