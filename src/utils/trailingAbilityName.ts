/**
 * Nei dati Foundry le abilità del glossario chiudono con `@Localize[PF2E.NPC.Abilities.Glossary.X]`, che nei testi importati
 * diventa il solo nome («…della sua congrega. Congrega», «…su Volontà CD 43 Presenza Spaventosa»); i rimandi agli effetti
 * lasciano l'etichetta «Effect: <Nome>». Li toglie dal testo a schermo, dove il nome è già l'intestazione della capacità:
 * risultato vuoto = niente testo. Il nome in coda cade solo se è tutto il testo o segue la fine di una frase o un numero
 * (con l'eventuale unità), così «il mostro usa Afferrare» resta.
 */

/**
 * Etichette degli effetti di Foundry in coda, anche più d'una: brevi, dopo la fine di una frase, senza punto finale (un «!» può far
 * parte del nome: «Effetto: Nessuna Pietà!»). Una frase vera dopo «Effetto:» finisce col punto e resta.
 */
const EFFECT_LABELS_TAIL = /(^|[.!?)…\d])\s*(?:(?:Spell Effect|Effetto dell'incantesimo|Effect|Effetto):\s*\p{Lu}[^.:;]{0,90})+$/u;

/** In mezzo al testo si toglie solo l'etichetta col nome della capacità (con l'eventuale «(Successo)»), isolata dopo una frase. */
function stripOwnEffectLabels(text: string, names: ReadonlyArray<string | undefined>): string {
    let result = text;
    for (const name of names) {
        if (!name) continue;
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        result = result.replace(new RegExp(`(?<=^|[.!?)…])\\s*(?:Effect|Effetto):\\s*${escaped}(?:\\s*\\([^)]*\\))?(?=\\s+\\p{Lu}|\\s*$)`, 'gu'), '');
        // In coda l'etichetta col proprio nome cade anche senza punto prima
        result = result.replace(new RegExp(`\\s+(?:Effect|Effetto):\\s*${escaped}$`, 'u'), '');
    }
    return result.trim();
}

/**
 * Capacità del glossario il cui nome chiude la riga di statistiche anche senza punteggiatura («…da veleno Cambiare Forma»). Dopo un
 * articolo o una preposizione il nome fa invece parte della frase («solo per un Attacco di Opportunità»).
 */
const STAT_LINE_NAMES = new Set([
    'stritolare', 'constrict', 'calpestare', 'trample', 'inghiottire intero', 'swallow whole', 'cambiare forma', 'change shape',
    'attacco di opportunità', 'attack of opportunity',
]);
const SENTENCE_LINK = /(?:^|[\s'’])(?:un|uno|una|il|lo|la|l['’]|i|gli|le|di|del|della|per|con|a|e|o|usa|usare|usando|capacità|come|suo|sua|reazione|azione|the|an|use|uses|using|of|its|with)$/i;

/** Intestazioni del glossario accodate a una capacità con un altro nome: cadono solo dopo un punto o una parentesi. */
const FOREIGN_TAILS = /(?<=[.)])\s+(?:Colpo Reattivo|Reactive Strike|Difese della Truppa|Troop Defenses)$/;

/** Nome con cui il glossario chiude il testo quando la capacità è stata rinominata dal Remaster. */
const OLD_NAMES: Record<string, string> = { 'void healing': 'negative healing' };

/** Intestazioni del glossario che si accodano anche senza punteggiatura. */
const ALWAYS_NOISE = new Set(['golem antimagic', 'antimagia del golem']);

/** «Telepatia 30 m» → «telepatia», «Tirare di 3 m» → «tirare»: il valore resta nell'intestazione, il testo ha solo il nome. */
const TRAILING_VALUE = /\s+(?:di\s+)?\d[\d.,]*(?:\s*(?:m|km|feet|foot|miles?))?$/;

const flat = (value: string) => value.toLowerCase().replace(/-/g, ' ').trim();

/**
 * Nomi italiani del glossario che i dati incollano in coda a una capacità con un altro nome («…entro 18 m. Rigenerazione»). Cadono
 * solo senza punteggiatura finale e dopo la fine di una frase, una parentesi, un «;» o un numero: «…più Afferrare» resta.
 * Sono nomi italiani: il testo inglese non cambia.
 */
const GLOSSARY_TAIL = new RegExp(`(?<=(?:[.!?)\\]…;]|\\d(?:\\s*(?:m|km))?))\\s+(?:${[
    'Percezione Tellurica', 'Rigenerazione', 'Calpestare', 'Presenza Spaventosa', 'Attacco di Opportunità', 'Guarigione Rapida',
    'Afferrare', 'Spingere', 'Cambiare Forma', 'Telepatia', 'Ferocia', 'Alzare uno Scudo', 'Difese della Truppa', 'Fiuto',
    'Stritolare', 'Inghiottire Intero', 'Lancio di Roccia', 'Colpo Reattivo',
].join('|')})$`);

export function stripTrailingAbilityName(text: string, names: ReadonlyArray<string | undefined>): string {
    return stripOwnName(text, names).replace(GLOSSARY_TAIL, '').replace(/;$/, '');
}

function stripOwnName(text: string, names: ReadonlyArray<string | undefined>): string {
    const trimmed = stripOwnEffectLabels(text.trimEnd().replace(EFFECT_LABELS_TAIL, '$1'), names).replace(FOREIGN_TAILS, '');
    const lower = flat(trimmed);
    // Il nome intero, parentesi comprese: «Attacco di Opportunità (solo fauci)» come unico testo
    if (names.some(name => name && lower === flat(name))) return '';
    for (const name of names) {
        if (!name) continue;
        const full = flat(name.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' '));
        const qualifiers = [...name.matchAll(/\(([^)]*)\)/g)].map(m => flat(m[1]));
        for (const base of [full, full.replace(TRAILING_VALUE, ''), OLD_NAMES[full]]) {
            if (!base || !lower.endsWith(base)) continue;
            const rest = trimmed.slice(0, trimmed.length - base.length).trimEnd();
            if (!rest || qualifiers.includes(flat(rest))) return '';
            if (ALWAYS_NOISE.has(base) || /(?:[.!?)\]]|\d(?:\s*(?:m|km|feet|foot|miles?))?)$/.test(rest)) return rest;
            if (STAT_LINE_NAMES.has(base) && !SENTENCE_LINK.test(rest)) return rest;
        }
    }
    return trimmed;
}
