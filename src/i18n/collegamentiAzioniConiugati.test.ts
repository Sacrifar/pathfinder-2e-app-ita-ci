import { describe, it, expect } from 'vitest';
import { loadJsonStrings } from './glossarioLib';

/**
 * QA n246: un collegamento a un'azione senza etichetta (`@UUID[…actionspf2e.Item.Tumble Through]`) a schermo diventa il nome
 * italiano dell'azione, all'infinito («Rotolare Attraverso»). Dopo «Quando», «Ogni volta che», «Mentre», «finché non»… la frase
 * vuole il verbo coniugato: «Quando Rotoli Attraverso con successo». Il collegamento deve allora avere l'etichetta
 * (`@UUID[…]{Rotoli Attraverso}`).
 *
 * Solo le azioni (`actionspf2e`): un talento o un incantesimo dopo «Quando» può essere il soggetto della frase
 * («Quando Blocco col Ventaglio impedisce…», «Finché Resilienza della Quercia dura…»). «se» minuscolo resta fuori:
 * «scegli se Spingere o Sbilanciare» vuole l'infinito; «Se» maiuscolo in testa alla frase no.
 * La guardia guarda solo il primo collegamento dopo la congiunzione (una catena «A, B o C» va controllata a occhio).
 */
const AZIONE_ALL_INFINITO =
    /(?<![\p{L}'])(?:Quando|quando|Ogni volta che|ogni volta che|ogni round che|Mentre|mentre|Se|Finché non|finché non|Dopo che|dopo che)\s+(?:ti\s+)?@UUID\[Compendium\.pf2e\.actionspf2e\.Item\.[^\]]+\](?!\{)/u;

function hasUnlabeledActionAfterConjunction(text: string): boolean {
    return AZIONE_ALL_INFINITO.test(text);
}

describe('azioni collegate dopo una congiunzione (QA n246)', () => {
    it('la regola riconosce i collegamenti senza etichetta e lascia stare quelli giusti', () => {
        const link = (name: string) => `@UUID[Compendium.pf2e.actionspf2e.Item.${name}]`;
        expect(hasUnlabeledActionAfterConjunction(`Quando ${link('Tumble Through')} con successo`)).toBe(true);
        expect(hasUnlabeledActionAfterConjunction(`quando ti ${link('Take Cover')} dietro di esso`)).toBe(true);
        expect(hasUnlabeledActionAfterConjunction(`Ogni volta che ${link('Refocus')}, riempi`)).toBe(true);
        expect(hasUnlabeledActionAfterConjunction(`finché non ${link('Dismiss')} l'effetto`)).toBe(true);
        expect(hasUnlabeledActionAfterConjunction(`Quando ${link('Tumble Through')}{Rotoli Attraverso} con successo`)).toBe(false);
        expect(hasUnlabeledActionAfterConjunction(`scegli se ${link('Shove')} o ${link('Trip')} tutti e tre`)).toBe(false);
        expect(hasUnlabeledActionAfterConjunction(`puoi ${link('Stride')} due volte`)).toBe(false);
        expect(hasUnlabeledActionAfterConjunction('Quando @UUID[Compendium.pf2e.feats-srd.Item.Sweeping Fan Block] impedisce')).toBe(false);
    });

    // Revisione PR #529: una sostituzione aveva perso lo spazio dopo l'etichetta («{Fabbrichi} unoggetto», «{Monti}.Considera»).
    // Un collegamento è sempre una parola a sé: niente lettera attaccata prima di «@UUID» o subito dopo l'etichetta,
    // niente punteggiatura seguita da una lettera senza spazio. Vale per tutti i collegamenti, non solo per le azioni.
    const PAROLA_ATTACCATA = [
        { nome: 'lettera dopo l\'etichetta', re: /@UUID\[[^\]]*\]\{[^}]*\}\p{L}/u },
        { nome: 'punteggiatura e lettera senza spazio', re: /@UUID\[[^\]]*\](?:\{[^}]*\})?[.,;:]\p{L}/u },
        { nome: 'lettera prima del collegamento', re: /\p{L}@UUID\[/u },
    ];
    const parolaAttaccata = (text: string) => PAROLA_ATTACCATA.find(r => r.re.test(text));

    it('la regola delle parole attaccate riconosce i difetti e lascia stare le frasi giuste', () => {
        const link = '@UUID[Compendium.pf2e.actionspf2e.Item.Craft]';
        // limite: due parole fuse DOPO lo spazio («un oggetto» → «unoggetto») non si vedono senza il testo di prima;
        // per quelle serve il confronto con la base (metodo in docs/report/fix-qa-n246.md, «Revisione della PR #529»)
        expect(parolaAttaccata(`Quando ${link}{Fabbrichi} unoggetto`)).toBeUndefined();
        expect(parolaAttaccata(`Quando ${link}{Fabbrichi}un oggetto`)?.nome).toBe('lettera dopo l\'etichetta');
        expect(parolaAttaccata(`la ${link}{Monti}.Considera la caduta`)?.nome).toBe('punteggiatura e lettera senza spazio');
        expect(parolaAttaccata(`un ${link}.Devi prima`)?.nome).toBe('punteggiatura e lettera senza spazio');
        expect(parolaAttaccata(`Quando${link}{Fabbrichi} un oggetto`)?.nome).toBe('lettera prima del collegamento');
        expect(parolaAttaccata(`Quando ${link}{Fabbrichi} un oggetto. Poi ${link}, e ${link}{Fabbrichi}: fine`)).toBeUndefined();
    });

    it('nei testi italiani nessun collegamento ha una parola attaccata', () => {
        const offenders = loadJsonStrings()
            .map(s => ({ s, r: parolaAttaccata(s.text) }))
            .filter(x => x.r)
            .map(({ s, r }) => {
                const m = r!.re.exec(s.text)!;
                return `${s.file} :: ${s.key} -> [${r!.nome}] ${s.text.slice(Math.max(0, m.index - 20), m.index + m[0].length + 20)}`;
            });
        expect(offenders).toEqual([]);
    });

    it('nei testi italiani nessuna azione collegata resta all\'infinito dopo una congiunzione', () => {
        const offenders = loadJsonStrings()
            .filter(s => hasUnlabeledActionAfterConjunction(s.text))
            .map(s => {
                const m = AZIONE_ALL_INFINITO.exec(s.text)!;
                return `${s.file} :: ${s.key} -> ${m[0]}`;
            });
        expect(offenders).toEqual([]);
    });
});
