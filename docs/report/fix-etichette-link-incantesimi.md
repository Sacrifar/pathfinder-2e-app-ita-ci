# Etichette dei link agli incantesimi in talenti e oggetti

## Esito

Delle 11 etichette del brief ne sono corrette 8; tre restano com'erano: un plurale voluto, Ray of Frost (l'avevo cambiata, la revisione l'ha segnalata, è tornata «Morso Gelido») e Mighty Wings («Artigli di Drago», decisione dell'utente). In più 3 etichette e 10 descrizioni trovate dopo, più i due seguiti chiesti dal coordinatore (Wholeness of Body e Mighty Wings, vedi sotto). Branch `claude/fix-etichette-link-incantesimi` da `origin/lavoro/migliorie-6` (`52dbf14ec`). Nessun nome nuovo. Guardie e `check:delegato`: verdi.

**La #646 era incompleta.** Il suo test leggeva i nomi solo da `names` di `spells.it.json`; l'app legge prima la mappa a mano `spellTranslations` di `translations.ts`, che ha 197 incantesimi non presenti nell'altra. Ora il test usa `getContentNameIt`, come l'app.

## Trovato oltre il brief

- Etichette: Draw Blood «Prelievo di Sangue» → «Far Scorrere il Sangue»; Incarnate Shadow Minuet «Minuetto d'Ombra Incarnato» → «Minuetto Incarnato d'Ombra» (2 link).
- Incantesimi che nella propria descrizione si chiamavano in modo diverso dal titolo: Bone Shield (lo scudo d'osso), Still Life Storage, Beckon the Blasphemous Brethren, Invent Code (anche «Dissolvi Magia» maiuscolo), Cloudborne Haven, Timely Reminder (era in inglese), Ghost Rush (era in inglese), Call of the Quenching, Bone Moth's Kiss.
- Bone Moth's Kiss aveva due nomi: «Bacio della Falena Ossea» (`translations.ts`, quello che l'app mostra) e «Bacio della Falena d'Ossa» (`names`, che la #646 aveva messo nella descrizione). Tutto allineato al primo.
- Borrow Time: nessuna modifica, l'originale usa «borrow time» come verbo (eccezione in prosa).

## Etichette cambiate

| Dove | Incantesimo | Prima | Dopo |
|---|---|---|---|
| Ringmaster's Staff, anche Greater (`equipment-combat`) | Carryall | Disco Fluttuante | Portatutto |
| Staff of Sieges (`equipment-combat`) | Confusing Colors | Schema Scintillante | Colori Confondenti |
| Wyrm Drinker (`equipment-combat`) | Illusory Creature | Creatura Illusoria (solo draghi) | Creatura Illusoria, con «(solo draghi)» fuori dal link |
| Boreal Staff (Greater) (`equipment-combat`), Dragon Spit e Rampaging Form (`feats`) | Ray of Frost | nessuna etichetta (l'app mostrava «Raggio di Gelo») | Morso Gelido |
| Thaumaturge's Demesne (`feats`) | Phantasmal Custodians | Custodi Invisibili | Custodi Fantasmatici |
| Endurance of the Rooted Tree (`feats`) | Harmonize Self | Integrità del Corpo | Armonizzare Sé Stessi |
| Heaven's Thunder (`feats`) | Qi Blast | Esplosione di Ki | Esplosione di Qi (anche la seconda citazione in corsivo, che era in chiaro) |
| Disk Rider (`feats`) | Carryall | Disco Fluttuante | Portatutto |
| Mighty Wings (`feats`) | Flurry of Claws | Artigli di Drago | Artigli di Drago (invariata: è il vecchio incantesimo, vedi «I due seguiti») |

**Lasciata:** Pocket Gala (`equipment.it.json`), «Servitori Fantasmatici» per Phantasmal Minion: è un plurale voluto, la frase è «uno stuolo di … si occupa» e anche l'originale usa il plurale. Nell'elenco chiuso `LABEL_AS_WRITTEN` ci sono questa voce e quella di Mighty Wings.

Per cinque di questi incantesimi l'originale inglese usa ancora il nome vecchio come etichetta (Floating Disk, Scintillating Pattern, Unseen Custodians, Wholeness of Body, Ki Blast): in italiano c'è il nome dell'incantesimo collegato.

## Rilievo della revisione: incantesimi Legacy rinominati

Il glossario («Incantesimi legacy», PR #525) vuole nei testi il nome del successore Remaster: Ray of Frost = «Morso Gelido»; «Raggio di Gelo» è solo la voce a sé. La guardia ora ha l'elenco chiuso `LEGACY_LABEL` e un test che chiede l'etichetta a ogni link, anche dove l'originale non ne ha.

Gli altri Legacy sostituiti che hanno link nei testi italiani:

- Faerie Fire: la voce a sé si chiama già «Luce Rivelatrice», etichette a posto.
- Acid Splash: il glossario dice che resta «Spruzzo Acido».
- Cone of Cold: resta «Cono di Freddo». Il Remaster non l'ha rinominato nel journal, Howling Blizzard è un incantesimo diverso (10d6 invece di 12d6) e il glossario non lo elenca.
- Acid Arrow: nessun link.

## I due seguiti

**«Integrità del Corpo».** È Harmonize Self, non un privilegio a parte: nei dati non esiste nessuna voce «Wholeness of Body» (ci sono il talento e l'incantesimo Harmonize Self), il nome vecchio compare solo come prerequisito di Endurance of the Rooted Tree. Che cosa non andava: traduceva quel nome Legacy, mentre l'app mostra l'incantesimo col nome Remaster (anche nell'elenco incantesimi delle creature). Decisione dell'utente (2026-12-08): nei testi si usa il successore Remaster, «Armonizzare Sé Stessi», con l'accento; «Integrità del Corpo» resta nel glossario come resa del nome Legacy. Lo usano il prerequisito di Endurance of the Rooted Tree (`prerequisiteFixedIt.ts`), le due posizioni «Falling Sal Stance» (`creatures-tranche-texts/l36.it.json`), il talento, il link e l'incantesimo (`spells.it.json` lo scriveva senza accento già prima di questa PR). Anche l'etichetta dell'icona in `src/icons/names.ts` (icona dell'incantesimo ki, con lo slug Legacy) dice ora «Armonizzare Sé Stessi»; è un catalogo interno, nessun componente la mostra.

**Mighty Wings, testo.** L'originale dice «you gain the effects of Dragon Claws», l'incantesimo Legacy che faceva crescere gli artigli. Nel Remaster il bersaglio del link è Flurry of Claws, un attacco con incantesimo contro due bersagli (Player Core 2) che non dà artigli: la mia etichetta «Raffica di Artigli» faceva dire al testo italiano una cosa diversa dall'inglese. Ora è tornata «Artigli di Drago» (decisione dell'utente 2026-12-08), distinta dal talento Claws of the Dragon = «Artigli del Drago»; anche l'errata italiana di quel talento chiama così il vecchio incantesimo, e il glossario lo registra. Mighty Wings non è nei manuali txt (è di Pathfinder #171).

**Mighty Wings, meccanica.** L'app dava solo il volo permanente pari alla Velocità: lanciando Ali di Drago restavano 18 m (60 piedi) invece di 27 m (90 piedi, «unless your Speed is faster»). Correzione in `EFFECT_RULE_FIXES` (`errataSystem.ts`): sull'effetto Dragon Wings, con il talento il volo è il maggiore tra 90 piedi e la Velocità, senza talento resta quello dell'incantesimo. Sta sull'effetto dell'incantesimo per non creare un secondo interruttore nel pannello situazionale. La parte «effetti di Dragon Claws» non è applicata: nei dati Remaster non esiste un effetto con quegli artigli.

## File e comportamento

- `src/data/i18n/equipment-combat.it.json`, `feats.it.json`, `spells.it.json`: solo testo (più il nome di Bone Moth's Kiss in `names`).
- `src/data/nomiIncantesimiNelleDescrizioni.test.ts`: i nomi si risolvono come nell'app; il confronto delle etichette ora vale anche per le maiuscole; il controllo, prima limitato a `spells.it.json`, ora legge tutti i `.json` di `src/data/i18n` e i testi di `classFeatureDescriptionsIt`. Eccezioni in elenco chiuso; un'eccezione che non serve più è rossa; sotto 500 link controllati è rosso (la scansione non può passare a vuoto).
- `scripts/test-guardie.mjs`: il file entra nelle guardie.
- Per i due seguiti: `src/data/errataSystem.ts`, `src/utils/prerequisiteFixedIt.ts`, `src/data/i18n/creatures-tranche-texts/l36.it.json`, `docs/GLOSSARIO-IT.md`, il test nuovo `src/utils/mightyWingsFly.test.ts`, `src/utils/prerequisitesT2It.test.ts` e `src/utils/r1Regole.test.ts` (nomi attesi cambiati per le decisioni dell'utente).

## Comandi eseguiti

- Test esteso prima delle correzioni: rosso con 10 etichette; con la risoluzione dei nomi dell'app, di nuovo rosso con 3 etichette e 10 descrizioni.
- `npm test -- --run` su questo test, `src/data/i18n`, `src/data/translations`, `glossarioVietati`, `formeTestiIt`, `scansioneIt`, `scansioneArticoliIt`, `preposizioniNomiIt`, `staves` (`maxForks=2`): 30 file, 559 test verdi.
- `eslint` sul test: pulito.
- Dopo i due seguiti: stesso test, `src/utils/prerequisites*`, `r1Regole`, `src/i18n`, `src/data/i18n`, `src/data/translations`, i test `nomi*`, `creatureTexts*`, `mightyWingsFly`, `activeEffects` (`maxForks=2`): 62 file, 964 test verdi. `eslint` sui file `.ts` cambiati: 0 errori (un avviso preesistente in `errataSystem.ts`).
- Dopo il rilievo della revisione: il test delle etichette, visto rosso (l'etichetta del bastone e tre link senza etichetta), poi `src/data/i18n`, `src/data/translations`, `src/i18n`, `staves`, `spellGrantingItems`, `r1Regole`, `seguiti3ItalianResidue`, `qaN261Testi`, `mightyWingsFly` (`maxForks=2`): 56 file, 736 test verdi. `eslint` sul test: pulito.
- Dopo le decisioni dell'utente sui nomi: test aggiornati e visti rossi (5), poi questo test, `prerequisites*`, `r1Regole`, `src/data/i18n`, `src/data/translations`, `nomi*`, `src/i18n`, `useLanguage*`, `creatureTexts*`, `mightyWingsFly`, `dragonDiscipleLabels`, `seguiti3ItalianResidue`, `qaN261Testi` (`maxForks=2`): 70 file, 1067 test verdi. `eslint` sui `.ts` cambiati: pulito.
- test:guardie, su `origin/lavoro/migliorie-6` (`1672f3965`) unita nel branch (`82045d055`): verde (83 file / 4746 test con 30 saltati, 12 / 160, 2 / 7).
- `check:delegato` senza `--audit`: ESITO VERDE (`tsc -b` 0 errori, eslint 0 problemi, 5 file di test cambiati verdi).

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | Sì |
| 2 | Stringhe in entrambe le lingue | Nessuna stringa di interfaccia nuova |
| 3 | Nomi inglesi nell'interfaccia italiana | Nessuno aggiunto |
| 4 | Slug e `_id` | I link puntano agli stessi bersagli; Mighty Wings provato con `_id` e con slug |
| 5 | Livello | Mighty Wings: sotto il 18 Ali di Drago torna a 60 piedi, il talento resta |
| 6 | Righe inerti nel pannello situazionale | Nessuna riga nuova (provato) |
| 7 | Dati calcolati salvati | Nessuno: la regola si rilegge dall'effetto a ogni ricalcolo |
| 8 | Desktop e mobile | Non provato nel browser |
| 9 | Doppia applicazione | Le due regole del volo si escludono; il riquadro dell'effetto ne scrive una |
| 10 | Il report dice quello che fa il codice | Sì |
| 11 | Regola dal manuale | Description completa del JSON; Flurry of Claws su Player Core 2; Mighty Wings non è nei txt |
| 12 | Advisor | Consultato prima della PR |
| 13 | Estensione ad altri oggetti | La guardia copre tutti i testi italiani |
| 14 | Test di tutta l'area | 30 file di traduzioni e testi |
| 15 | Tutte le strade dello stesso dato | L'elenco dei bastoni si legge dall'originale inglese (`staves.ts`, `rawDescription`), non da queste etichette |
| 16 | Collisioni e doppioni | Trovato il doppio nome di Bone Moth's Kiss, allineato. Vecchio incantesimo «Artigli di Drago», talento «Artigli del Drago»: distinti (decisione dell'utente, provato) |

## Test visti rossi prima del fix

- `src/data/nomiIncantesimiNelleDescrizioni.test.ts` › «in tutti i testi italiani l'etichetta di un link a un incantesimo è il suo nome»: 10 etichette, poi altre 3.
- Stesso file › «un incantesimo che l'originale nomina se stesso usa il proprio nome italiano»: 10 incantesimi (uno è prosa).
- Stesso file › «Wholeness of Body…» (nome del talento; la scansione dei testi, provata a parte rimettendo il vecchio nome in `l36.it.json`: rossa) e «Mighty Wings dice quello che dice l'originale…»; `prerequisitesT2It` › «Wholeness of Body».
- `src/utils/mightyWingsFly.test.ts`: con Ali di Drago il volo restava quello dell'incantesimo.

## Da ricontrollare nel browser

- Discepolo del Drago di livello 18 con Mighty Wings: con Ali di Drago attivo il volo è 27 m e il riquadro dell'effetto scrive una sola Velocità di volo.
- Abbot Tsujon, posizione del fiore di sal: il testo nomina «Armonizzare Sé Stessi», come l'elenco incantesimi.
- Mighty Wings: «gli effetti di Artigli di Drago»; Artigli del Drago (talento): «il vecchio Artigli di Drago (Dragon Claws)».
- Bastone Boreale (Superiore e Maggiore): nella descrizione il trucchetto si chiama «Morso Gelido».
- In italiano, descrizione di Heaven's Thunder: «Esplosione di Qi» due volte.
- Bacio della Falena Ossea: titolo e descrizione dicono lo stesso nome.
- Descrizione di Wyrm Drinker, rango 2: «Creatura Illusoria» in corsivo, «(solo draghi)» no.

## Non verificato

- Nessuna prova nel browser.
- Citazioni in chiaro (senza link) di nomi vecchi in altri testi: cercate solo per i nomi di questa tabella.
