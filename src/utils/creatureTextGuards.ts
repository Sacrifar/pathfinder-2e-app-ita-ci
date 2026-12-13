/**
 * Controlli sui testi italiani delle creature (descrizioni e capacità): il controllo di dadi e CD non basta, qui ci sono quelli che ai traduttori
 * sfuggono più spesso. Li usa `creatureTextGuards.test.ts` su tutti i file `creatures-*-texts/` e `creatures-descriptions/`; NON è importato dall'app.
 * Ogni funzione ritorna le violazioni come frasi brevi (vuoto = a posto).
 */

/**
 * Misure in unità imperiali scritte nel testo italiano: «30 ft», «4-foot», «2 pounds», «10 piedi», «5 libbre», «3 pollici», «4 once», «2 galloni»,
 * «1 pinta», «3 iarde», «70° F» (decisione utente 2026-12-06: in italiano ogni misura è metrica).
 */
const IMPERIAL_IN_ITALIAN = /\d[\d.,]*\s*[-–]?\s*(?:ft|feet|foot|piedi|piede|libbre|libbra|lbs?|pounds?|miglia|miglio|pollici|pollice|inch(?:es)?|once|oncia|ounces?|oz|galloni|gallone|gallons?|pinte|pinta|pints?|iarde|iarda|yards?)\b|\b(?:feet|foot|pounds?|lbs?)\b|\d\s?°\s?F\b|\bFahrenheit\b/giu;
/** Misure inglesi nel testo originale: se ci sono, nell'italiano deve comparire una misura in unità metriche. */
const FEET_IN_ENGLISH = /\d[\d.,]*\s*[-–]?\s*(?:feet|foot|ft)\b/iu;
const POUNDS_IN_ENGLISH = /\d[\d.,]*\s*[-–]?\s*(?:pounds?|lbs?)\b/iu;
const MILES_IN_ENGLISH = /\d[\d.,]*\s*[-–]?\s*miles?\b/iu;
const METRIC_LENGTH = /\d[\d.,]*\s*(?:m|metri|metro|km|cm)\b/iu;
const METRIC_WEIGHT = /\d[\d.,]*\s*(?:kg|g|chili|chilogrammi|grammi|tonnellate|t)\b/iu;
const METRIC_DISTANCE = /\d[\d.,]*\s*(?:km|m|metri|metro)\b/iu;
/** Resti di annotazioni Foundry e di HTML. */
const ANNOTATION_LEFTOVER = /@[A-Za-z]+\[|\[\[|<\/?[a-z][^>]*>|&nbsp;|&[a-z]+;|\{[A-Za-z_]+\}/u;
/** Articolo attaccato al nome dopo l'etichetta dell'esito («Successo: lacreatura», «Fallimento critico: ilbersaglio»): resto di una sostituzione automatica (QA della PR #470, T4). */
const GLUED_ARTICLE_AFTER_OUTCOME = /(?:Successo|Fallimento)(?: critico)?: (?:il|la|lo)[a-zà-ù]/u;
/**
 * Maiuscola dopo l'etichetta dell'esito («Successo: La creatura…»): si scrive in minuscolo, come nei lotti MC ed E (decisione del coordinatore,
 * 2026-12-04, docs/report/trad-evocati.md). Restano maiuscoli i nomi propri e le condizioni («Fallimento: Nauseata 2»): qui si guardano solo
 * articoli e parole comuni che aprono la frase.
 */
const CAPITAL_AFTER_OUTCOME = /(?:Successo|Fallimento)(?: critico)?: (?:(?:Il|Lo|La|I|Gli|Le|Un|Uno|Una|Come|Nessun|Nessuna|Non|Per|Se|Quando|Questa|Questo|Ottiene|Subisce|Diventa|Viene|Deve|Può|È)(?=\s)|L'|Un')/u;

/**
 * Lista di tratti fra parentesi («(Divino, Malvagio)», «(Aura, Divino, Buono, Guarigione)») con un tratto di allineamento: nel Remaster
 * l'allineamento non c'è e l'app non mostra questi tratti (GLOSSARIO-IT, riga del QA n241; QA n242, Bone Ship). Si guarda solo una lista di
 * parole maiuscole separate da virgole, così la prosa («una creatura buona») e «Manipolare la Fortuna (Buona)» restano fuori; Sacro ed Empio
 * (holy/unholy) sono tratti Remaster e restano.
 */
const TRAIT_LIST = /\(([^()]*)\)/gu;
const ALIGNMENT_TRAIT = /^(?:Buono|Malvagio|Legale|Caotico|Neutrale|Male|Bene)$/u;
// forme femminili e plurali: solo nelle liste di almeno due voci, così «Manipolare la Fortuna (Buona)» resta buona
// («Legge» da solo no: c'è «Conoscenza (Legge)»)
const ALIGNMENT_TRAIT_INFLECTED = /^(?:Buon[aie]|Malvagi[ae]?|Legali|Caotic(?:a|i|he)|Neutrali)$/u;
const TRAIT_WORD = /^\p{Lu}[\p{L}' -]*$/u;

// Niente \b in testa: nell'inglese di alcune creature il dado è attaccato al verbo («deals4d6+13», Hana's Hundreds, tranche 2 l35)
const DICE = /(?<!\d)\d+d\d+\b/gu;
const sorted = (items: string[] | null) => [...(items ?? [])].sort().join(',');

/** Violazioni di una voce tradotta (`it` non vuoto): unità imperiali, misure non convertite, resti di annotazioni, articoli attaccati dopo l'esito, dadi che non tornano. */
export function creatureTextIssues(en: string, it: string): string[] {
    const issues: string[] = [];
    if (!it.trim()) return issues;
    const imperial = it.match(IMPERIAL_IN_ITALIAN);
    if (imperial) issues.push(`unità non metriche nell'italiano: ${[...new Set(imperial)].slice(0, 3).join(' · ')}`);
    if (FEET_IN_ENGLISH.test(en) && !METRIC_LENGTH.test(it)) issues.push('misura in piedi nell\'originale senza una misura in metri nell\'italiano');
    if (POUNDS_IN_ENGLISH.test(en) && !METRIC_WEIGHT.test(it)) issues.push('peso in libbre nell\'originale senza un peso in chili nell\'italiano');
    if (MILES_IN_ENGLISH.test(en) && !METRIC_DISTANCE.test(it)) issues.push('miglia nell\'originale senza una distanza in chilometri nell\'italiano');
    const leftover = ANNOTATION_LEFTOVER.exec(it);
    if (leftover) issues.push(`resto di annotazione o HTML: ${leftover[0]}`);
    const glued = GLUED_ARTICLE_AFTER_OUTCOME.exec(it);
    if (glued) issues.push(`articolo attaccato dopo l'esito: ${glued[0]}…`);
    const capital = CAPITAL_AFTER_OUTCOME.exec(it);
    if (capital) issues.push(`maiuscola dopo l'esito: ${capital[0]}…`);
    // Retributive Strike = «Colpo Punitivo» ovunque (decisione utente 2026-12-04, PR #483): la resa con «Retributivo» è vietata
    // (scritta come classe di caratteri, così il divieto di formeTestiIt sui moduli non trova questa riga)
    if (/Colpo Retributiv[oi]/i.test(it)) issues.push('resa vietata di Retributive Strike: si scrive «Colpo Punitivo»');
    else if (/Retributive Strike/.test(en) && !/Colpo Punitivo/.test(it)) issues.push('Retributive Strike senza «Colpo Punitivo»');
    for (const [list, inner] of it.matchAll(TRAIT_LIST)) {
        const items = inner.split(',').map(item => item.trim());
        const alignment = items.some(item => ALIGNMENT_TRAIT.test(item) || (items.length >= 2 && ALIGNMENT_TRAIT_INFLECTED.test(item)));
        if (items.every(item => TRAIT_WORD.test(item)) && alignment) {
            issues.push(`tratto di allineamento nella lista dei tratti: ${list}`);
        }
    }
    if (sorted(en.match(DICE)) !== sorted(it.match(DICE))) issues.push('i dadi non sono gli stessi dell\'originale');
    return issues;
}

/** Voci che il traduttore ha lasciato con il testo identico all'originale (copia incollata): sospette, salvo i testi senza parole (solo numeri e simboli). */
export function copiedFromEnglish(en: string, it: string): boolean {
    return !!it.trim() && it.trim() === en.trim() && /\p{L}{3,}/u.test(en);
}
