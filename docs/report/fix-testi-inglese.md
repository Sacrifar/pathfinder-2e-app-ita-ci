# Fix: l'inglese tra parentesi nei testi italiani

Ramo `claude/fix-testi-inglese`, da `lavoro/migliorie-6` (367af126b).

## Esito

- Friend of the Sea: «robusto (tough)» è ora «robusto» (la capacità del famiglio si chiama già «Robusto»).
- Tolte o tradotte **109 glosse inglesi** in 81 descrizioni: 101 in 74 talenti (`feats.it.json`) e 8 in 7 oggetti (`equipment.it.json`).
  Conto fatto confrontando le parentesi prima e dopo, descrizione per descrizione.
- Nuova regola nella guardia dei testi: `glossa-inglese-tra-parentesi` (`glossario-vietati.json`), con un test.
- `translations.ts`: nelle parentesi ci sono solo italiano e nomi propri, niente da cambiare.

## Glosse che nascondevano una resa sbagliata (corrette)

| Era | Ora |
|---|---|
| linguaggio Silvano (Fey) | lingua Fatato |
| danni ad area (splash) | danni da schizzo |
| sensospirituale (spiritsense) | Percezione degli Spiriti |
| innovazione rivoluzionaria (breakthrough) | innovazione radicale |
| Prendere il Volo (Take Flight) / Spiccare il Volo (Take Wing) | scambiati: Take Flight = Spiccare il Volo, Take Wing = Prendere il Volo |
| Trascinare a Fondo, Emettere Odore Difensivo, Spegni la Luce, doppio dente | Trascinare Giù, Emissione di Odore Difensivo, Spegnere la Luce, Doppia Punta |
| Visione a Tutto Tondo, Nutrirsi della Paura, sovratensione (surge), Danza del Cervo-topo | Visione Totale, Nutrirsi di Paura, Impeto Innato, Danza del Cervo Topo |
| fasce potenziate, evocare non morti, esilio, Nimble Elf, Calculated Splash | Fasciature dei Colpi Potenti, Evoca Non Morto, Esilio, Elfo Agile, Schizzo Calcolato |
| senso del tremore, percezione delle vibrazioni | percezione tellurica |
| tratti evocazione, incarnazione, ira, afferrare, armatura bastione, unstable | convocazione, incarnato, furia, lotta, armatura baluardo, instabile |
| tratti disarmare, spingere, sgambettare, attaccare alle spalle, spazzante, finezza, poderoso, morfismo | disarmo, spinta, sgambetto, pugnalata alle spalle, spazzata, accurato, vigoroso, trasformazione |
| gruppo di lotta (brawling) | gruppo di armi rissa |
| componente immaginare (envision) | componente di visualizzazione |
| infestanti, infestatore (haunt) | infestazioni, infestazione |

I nomi vengono da quelli che l'app usa già (`translations.ts`, `familiarAbilitiesIt.ts`, glossario, `TRAIT_IT`). Nessun termine nuovo.

## Cosa resta tra parentesi, e perché

- **Glosse volute da una decisione precedente** (vedi «Decisioni richieste»):
  - «Muoversi (Stride)», «Ti muovi (Stride)» (`exemplarIkons.ts`, 4 testi), «Veloce (Quickened)», «Superare in Astuzia (Outwit)» e le altre coppie
    di `GLOSSE_VOLUTE` in `src/audit/testoIt.eccezioni.ts` (criterio del coordinatore del 2026-11-27);
  - «Conoscenza (Lore)» nelle due etichette di `it.ts` (`FRASI` nello stesso file e `INGLESE_VOLUTO` in `itDictionaryEnglishScan.test.ts`):
    in whitelist della guardia. Nella prosa di talenti e oggetti invece è tolto, perché lì tra parentesi va il sottotipo.
- Nomi propri e parole italiane: Earthfall, Boneyard, Ouat, Pahmet, Katapesh, Arbiter, «Mercantile», «Moderate», «Discrete», «For» e simili.
- «Scudo del Martire (Hellbreakers)»: è il nome dell'oggetto; altrove Hellbreakers è «Spezzainferno». Cambiare il nome chiede un'approvazione.

## La regola nuova, e i suoi limiti

Vede una parentesi (anche dopo una virgola) che finisce con un termine di gioco inglese di un elenco chiuso. Non vede parole fuori elenco né
glosse fatte di nomi («(Take Flight)»): per quelle serve rileggere i testi.

## Test

- Visto rosso prima del fix: «nessun termine vietato fuori dalla whitelist» (1 fallito, 60 passati) con l'elenco delle glosse.
- `vitest src/i18n src/data/i18n` (maxForks=2): 48 file, 627 test verdi.
- `testoItLib.audit.test.ts` (66 verdi) e `testoIt.audit.test.ts` (10 verdi, 3 saltati).
- eslint su `glossarioVietati.test.ts`: pulito.

## Da ricontrollare nel browser

- Sfoglia in italiano: Friend of the Sea (Amico del Mare), il talento con il senso degli spiriti, Megavolt, un talento con «gruppo di armi rissa».

## Decisioni richieste

Il criterio del 2026-11-27 (`testoIt.eccezioni.ts`: certe glosse sono volute) e il compito di oggi si sovrappongono. Scelte consigliate, applicate:

1. «(Stride)», «(Quickened)», «(Outwit)», le altre di `GLOSSE_VOLUTE` e «Conoscenza (Lore)» nelle etichette **restano**. Toglierle chiede di ritirare
   quel criterio e aggiornare le eccezioni.
2. «evocazione (summon)» e «incarnazione (incarnate)», pure in quell'elenco, **sono state cambiate**: la parola italiana era sbagliata (evocazione è
   la scuola conjuration; il tratto summon è «Convocazione», incarnate «Incarnato»). Le due righe restano in `GLOSSE_VOLUTE` senza più testi che le
   usino; nessun test fallisce per questo.

## Non verificato

- Nessuna prova nel browser.
- `test:guardie`, suite completa, `test:isolated`, `tsc -b`, build: non lanciati (per il brief).

## Advisor

Consultato due volte. Dal primo giro: confronto di ogni parola italiana con le tabelle dell'app prima di togliere la glossa. Dal secondo: controllo di
`traits.*` (solo `traits.manipulate`, coerente), ricerca delle vecchie frasi nel codice (nessun test legato), decisioni rese esplicite.

## Fuori ambito (non toccati)

- Restano, in testi senza glossa, 6 «senso del tremore» e 4 «percezione delle vibrazioni» (il glossario vuole «percezione tellurica»):
  `feats.it.json`, `equipment.it.json`, `spells.it.json`, `classFeatureDescriptionsIt/witch.ts`.
- Nel talento Danza del Cervo Topo la stessa descrizione chiama l'animale «Sorella Cervo-topo».

- `characterChoices.ts`: il gruppo d'arma brawling è «Lotta», altrove «Rissa».
- Lifesense ha tre rese: «Senso Vitale», «Percezione della vita», «Percezione vitale».
- Due collegamenti senza etichetta in `equipment.it.json` e `feats.it.json` puntano a effetti col nome inglese
  («Effect: Nosoi Charm (Lifesense)», «Effect: Roll the Bones of Fate (Good)»): non ho controllato come si vedono a schermo.
