/** Testo che Sfoglia passa a `RichDescription`: l'HTML originale quando c'è (capoversi, elenchi), altrimenti il testo. */
export function browseHtml(
    entity: { description: string; descriptionIt?: string; rawDescription?: string; rawDescriptionIt?: string },
    language: string,
): string {
    const english = entity.rawDescription || entity.description;
    return language === 'it' ? entity.rawDescriptionIt || entity.descriptionIt || english : english;
}
