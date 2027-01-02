/**
 * Solo per i test: il testo di una formula di danno quando i tipi sono icone (DamageFormula).
 * L'icona vale la sua parola (aria-label), come per un lettore di schermo.
 */
export function damageElementText(el: Element): string {
    let out = '';
    const walk = (n: Node) => {
        if (n.nodeType === 3) { out += n.textContent ?? ''; return; }
        if (n.nodeType !== 1) return;
        const e = n as Element;
        if (e.tagName.toLowerCase() === 'svg') { out += e.getAttribute('aria-label') ?? ''; return; }
        e.childNodes.forEach(walk);
    };
    el.childNodes.forEach(walk);
    return out;
}

/** Come sopra, su markup statico (renderToStaticMarkup): le icone diventano la loro parola. */
export function damageMarkupText(html: string): string {
    return html
        .replace(/<svg\b[^>]*?aria-label="([^"]*)"[^>]*>[\s\S]*?<\/svg>/g, '$1')
        .replace(/<span class="damage-type-icon"[^>]*>([^<]*)<\/span>/g, '$1')
        .replace(/<!-- -->/g, '');
}
