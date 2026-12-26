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
- Scheda dell'eidolon: il menu «Tratto attacco primario» mostra Disarmo, Spinta, Sgambetto, Non letale.
- Un talento che fa scegliere un gruppo d'arma: la voce brawling è «Rissa».

## Seguiti chiesti dopo la revisione (`revisione-737.md`)

- Fused Staff: «runa striking» è «runa di Colpo Potente», e così la «*striking*» della stessa frase.
- Tangled Forest Stance: «finezza» è il tratto «Accurata»; per le maiuscole tutta la lista di quella frase segue `TRAIT_IT`
  («Agile, Accurata, Non letale e Senz'armi», forma già usata in altri talenti).
- Le altre «finezza»: corrette le **18** che indicavano il tratto finesse (13 in `feats.it.json`, 1 in `actions.it.json`, 3 in
  `classSpecializations.ts`, 1 in `monkStances.ts`; il conto precedente di 15 guardava solo `src/data/i18n`). Nelle frasi il nome del tratto segue
  la minuscola del resto della lista e il genere del nome a cui si riferisce («agile o accurata», «attacco senz'armi accurato», «armi accurate»).
- **Lasciate 4 «finezza» parola comune:** vishkanya («naturale finezza», `ancestryDescriptionsIt.ts`), Red Mantis («richiede finezza e astuzia»,
  `classFeatureDescriptionsIt/wizard.ts` e `classSpecializationDescriptionsIt.ts`), «finezza fisica» (`creatures-descriptions/n1c-02.it.json`).
- Regola `finezza-tratto` nella guardia: vede solo le forme del tratto («a finezza», «agile, finezza», «tratto finezza»), non la parola comune.
  Visto rosso prima del fix (tutte le voci, nessuna delle 4).
- Maiuscole: nella prosa le liste dei tratti sono quasi sempre minuscole (789 contro 7 in `feats.it.json`). La frase di Tangled Forest Stance,
  riscritta al punto sopra con le maiuscole, è l'eccezione: se preferisci la minuscola è una riga.
- Fused Staff: la runa «*spell reservoir*» è «*Serbatoio Magico*», il nome che l'app usa già (`weaponRunes.ts`, `equipment.it.json`).
- «attaccare alle spalle» è «pugnalata alle spalle» e «disarmare» nella Posizione dell'Onda Riflessa è «disarmo». In tutti e due i casi
  l'inglese è un **tratto** (backstabber, disarm), in una lista di tratti: vale il nome di `TRAIT_IT`, non quello di flanking o dell'azione Disarm.
- Glossario: riga per summon = Convocazione, summoned = Evocato, incarnate = Incarnato.

## Tratti scritti col verbo dell'azione (chiusi)

- Corretti **37** testi (quelli segnalati dalla regola, visti rossi prima del fix) in `feats.it.json`, `spells.it.json`, `equipment.it.json`,
  `equipment-combat.it.json`, `actions.it.json`, `creatures-tranche-texts/l23.it.json`, più le tre etichette `eidolon.trait.*` di `it.ts`
  (Disarmare, Spingere, Sgambettare → Disarmo, Spinta, Sgambetto).
- Rese prese da `TRAIT_IT`: disarmo, lotta (grapple), spinta, sgambetto, spazzata, parata. Ogni voce di talenti, incantesimi, oggetti e azioni è
  stata confrontata con la descrizione inglese; la capacità di creature (l23) con il testo «en» del file.
- **Lasciati i verbi** dove è l'azione: «tentativo di Spingere», «puoi Spingere o Demoralizzare», «manovre come afferrare o sgambettare»,
  «può usare Afferrare» (capacità Grab) e il «tratto di catena», che non è un tratto di gioco.
- Regola `tratto-col-verbo`: vede «tratto/tratti (anche arma) + verbo», anche dopo altri nomi in lista, e le liste tra parentesi. Non vede una lista
  senza la parola «tratto» e senza parentesi.
- Glossario: riga sui tratti che hanno il nome di un'azione.
- Test di questo giro: `vitest src/i18n src/data/i18n` più `PetsPanel` e `SummonerModal` (63 file, 734 verdi), `testoIt` e `testoItLib`
  (76 verdi, 3 saltati), eslint pulito.

## Gruppo «Rissa», backswing e forceful (B1 di `revisione-737.md` e seguito)

- **B1:** `characterChoices.ts`, gruppo d'arma brawling: «Lotta» → «Rissa», come il glossario e i testi. Nessun test fissava «Lotta».
- **backswing** = «colpo di ritorno», **forceful** = «vigorosa» (`TRAIT_IT`), confrontando con l'inglese le voci che hanno i due termini. Le rese di prima
  erano controcolpo, contraccolpo, parata all'indietro, poderoso, impetuoso, forzante, potente, oppure le parole inglesi.
- Nelle stesse frasi: «ampio» → «spazzata» (sweep) e «devastante» → «demolizione» (razing), da `TRAIT_IT`.
- **Restano** «contraccolpo» dove è kickback (armi da fuoco) e le parole nella prosa («colpi poderosi», «attacco poderoso», «Mano Potente»,
  «bracciale di quarzo vigoroso»).
- Regola `tratto-colpo-di-ritorno-vigorosa`, vista rossa prima del fix. Non vede «contraccolpo» usato per backswing, perché è anche il nome di kickback.
- Glossario: riga sui due tratti. Test: 78 file, 852 verdi; `testoIt` e `testoItLib` 76 verdi, 3 saltati; eslint pulito.

## Glosse volute rimesse (rosso della CI in `r1Regole.test.ts`)

- «sostituisce il vecchio Artigli di Drago **(Dragon Claws)**»: decisione dell'utente del 2026-12-08, tolta per errore. Rimessa, con la coppia in
  `GLOSSE_VOLUTE` (`testoIt.eccezioni.ts`) e un caso nella guardia. La regola non la vede (il termine non è nel suo elenco), quindi la whitelist non
  serve.
- «uno yo-yo **(bandalore)**»: forma dichiarata voluta in `nomiOggettiInDescrizione.test.ts`, rimessa anche questa.
- Controllate tutte le parentesi sparite rispetto a `lavoro/migliorie-6` contro glossario, test e audit: non ho trovato altre glosse decise
  dall'utente.

## Decisioni richieste

Il criterio del 2026-11-27 (`testoIt.eccezioni.ts`: certe glosse sono volute) e il compito di oggi si sovrappongono. Scelte consigliate, applicate:

1. «(Stride)», «(Quickened)», «(Outwit)», le altre di `GLOSSE_VOLUTE` e «Conoscenza (Lore)» nelle etichette **restano**. Toglierle chiede di ritirare
   quel criterio e aggiornare le eccezioni.
2. «evocazione (summon)» e «incarnazione (incarnate)», pure in quell'elenco, **sono state cambiate**: la parola italiana era sbagliata (evocazione è
   la scuola conjuration; il tratto summon è «Convocazione», incarnate «Incarnato»). Dopo la revisione (B1) le due righe sono uscite da
   `GLOSSE_VOLUTE` e i due termini sono entrati nella regola: chiuso, niente da decidere.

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

- Lifesense ha tre rese: «Senso Vitale», «Percezione della vita», «Percezione vitale».
- Due collegamenti senza etichetta in `equipment.it.json` e `feats.it.json` puntano a effetti col nome inglese
  («Effect: Nosoi Charm (Lifesense)», «Effect: Roll the Bones of Fate (Good)»): non ho controllato come si vedono a schermo.
