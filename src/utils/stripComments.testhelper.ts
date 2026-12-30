/**
 * Il codice senza commenti, per le prove che cercano un testo nei sorgenti TypeScript. L'unico posto: un'espressione regolare scritta nella
 * prova scambia `// src/data/**` o `'image/*'` per l'inizio di un commento, e il codice dopo sparisce dalla scansione senza avvisi.
 *
 * Ogni commento diventa spazi, quindi righe e colonne restano quelle del file. Nel dubbio il testo resta: un commento di troppo fa diventare
 * rossa una guardia, una riga nascosta no. stripComments.scan.test.ts lo confronta col parser di TypeScript su tutto `src`.
 * Per i fogli CSS non serve: li' `//` non e' un commento.
 */
export function stripComments(source: string): string {
    const parts: string[] = []; // a pezzi e non carattere per carattere: con mille file in memoria una stringa fatta di `+=` costa cara
    const openBraces: number[] = []; // un numero per ogni `${` aperto: le graffe aperte li' dentro
    let kept = 0; // fin dove il testo e' gia' in `parts`
    let last = -1; // l'ultimo carattere di codice, per distinguere una divisione da un'espressione regolare
    let i = 0;
    const blank = (end: number) => {
        parts.push(source.slice(kept, i), source.slice(i, end).replace(/[^\n]/g, ' '));
        kept = i = end;
    };
    const code = (end: number) => { last = end - 1; i = end; };
    while (i < source.length) {
        const c = source[i];
        const next = source[i + 1];
        if (/\s/.test(c)) i++;
        else if (c === '\'' || c === '"') code(endOfString(source, i));
        else if (c === '`' || (c === '}' && openBraces.at(-1) === 0)) {
            if (c === '}') openBraces.pop();
            const end = endOfTemplate(source, i + 1);
            if (source[end - 1] === '{') openBraces.push(0);
            code(end);
        } else if (c === '/' && next === '*') {
            const end = source.indexOf('*/', i + 2);
            blank(end < 0 ? source.length : end + 2);
        } else if (c === '/' && next === '/' && source[i - 1] !== ':') { // `https://` nel testo di un componente
            const end = source.indexOf('\n', i);
            blank(end < 0 ? source.length : end);
        } else if (c === '/' && startsRegex(source, last)) code(endOfRegex(source, i));
        else {
            if (openBraces.length > 0 && (c === '{' || c === '}')) openBraces[openBraces.length - 1] += c === '{' ? 1 : -1;
            code(i + 1);
        }
    }
    parts.push(source.slice(kept));
    return parts.join('');
}

/** Una stringa finisce con la riga: l'apostrofo nel testo di un componente («l'utente») non apre una stringa infinita. */
function endOfString(source: string, start: number): number {
    let i = start + 1;
    while (i < source.length && source[i] !== source[start] && source[i] !== '\n') i += source[i] === '\\' ? 2 : 1;
    return Math.min(source[i] === '\n' ? i : i + 1, source.length);
}

/** Dopo l'apice inverso che chiude, o dopo un `${`. */
function endOfTemplate(source: string, start: number): number {
    let i = start;
    while (i < source.length && source[i] !== '`') {
        if (source[i] === '$' && source[i + 1] === '{') return i + 2;
        i += source[i] === '\\' ? 2 : 1;
    }
    return Math.min(i + 1, source.length);
}

/** Dopo un valore `/` divide (o chiude un elemento JSX); dopo un operatore, una parentesi aperta o `return` apre un'espressione regolare. */
function startsRegex(source: string, last: number): boolean {
    if (last < 0 || /[(,=:[!&|?{;+*%~^-]/.test(source[last])) return true;
    if (source[last] === '>') return source[last - 1] === '=';
    return /\b(?:return|typeof|case|in|of|else|do|void)$/.test(source.slice(Math.max(0, last - 10), last + 1));
}

/** Se non si chiude sulla riga non era un'espressione regolare: solo il primo `/`. */
function endOfRegex(source: string, start: number): number {
    let inClass = false;
    for (let i = start + 1; i < source.length && source[i] !== '\n'; i++) {
        if (source[i] === '\\') i++;
        else if (source[i] === '[') inClass = true;
        else if (source[i] === ']') inClass = false;
        else if (source[i] === '/' && !inClass) return i + 1;
    }
    return start + 1;
}
