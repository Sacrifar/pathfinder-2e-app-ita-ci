# Fix QA n255: testi di gioco e parser

## Esito
Fatto. Branch `claude/fix-qa-n255-testi` (base `9e87d0223`).

## File e comportamento
1. Parser: `ITALIAN_SAVE_HEAD` e il pattern gemello dei tiri non di salvezza riconoscono «sui» e «sulle» (Traboccare dell'Essenza non raddoppia più le parole).
2. Salvezze «su»: corretti i 17 casi del QA (10 specializzazioni, 2 retaggi, Aesir, 3 Fucile Ragno, 1 Mutageno Cuore di Drake) e le righe con «sul/sulla/sui @Check» (12 talenti, compreso Traboccare; 4 oggetti). Nel Mutageno tolto il «Ricordare Conoscenza» doppio.
   - In più, 5 oggetti in `equipment.it.json` con «una prova (di Tempra) @Check[salvezza]» o «su Volontà di @Check», diventati «un tiro salvezza …».
   - La guardia `salvezzaSu.test.ts` copre ora tutti i `classFeatureDescriptionsIt/*.ts`, i `.ts` già elencati, «su… @Check» di salvezza e «di».
3. Chiave Universale (Superiore): «chiave scheletro» → «Chiave Universale».
4. Tolto «Effetto: » / «Effetto dell'incantesimo: » da 5 etichette di privilegi (Tomo, Bacchetta, 2 Finalizzatore Esemplare, Panache) e 3 di incantesimi. La causa Dissacratore non aveva un collegamento ma testo semplice: tolta l'intera frase finale «Effetto: Reazione Esaltata (Dissacratore).».
5. Parser: un collegamento a un effetto che chiude il paragrafo (o la voce di elenco) dopo `.` `!` `?` viene tolto. Solo nei percorsi italiani (stessa funzione `dropEffectOnlyParagraphs`).
6. Testi:
   - «Interdizione del Protettore» (nome già in `actions.it.json`), come etichetta del collegamento in `feats.it.json`.
   - Invocare il Sangue Antico: «al tiro salvezza innescante e agli altri tiri salvezza…».
   - 97 «+N oggetto/circostanza/stato» in `equipment.it.json` riscritti «di oggetto/circostanza/stato +N». Le forme «+N di stato» (con «di») sono rimaste.

Altri lettori controllati: `dropEffectOnlyParagraphs` è chiamata da `processAnnotations`, `cleanAndParseDescription`, `richDescription` e dal loader, sempre solo in italiano; `ITALIAN_SAVE_HEAD` è usata da `processAnnotations` e `parseCheckAnnotation`.

## Comandi eseguiti
- vitest (parser, richDescription, salvezzaSu): 454 verdi.
- vitest (8 file che citano le voci toccate): 1174 verdi, 1 saltato.
- `npx tsc -b`: pulito. `npx eslint` sui `.ts` toccati: pulito.
- test:guardie: 1 file rosso su 89 (6 test di `originChoiceVariants.test.ts`), il resto verde, orphans comprese (chiavi inglesi delle creature invariate). Il test pretendeva «Famiglia Litigiosa» nei 6 background di Season of Ghosts: era proprio un nome appeso dopo il punto. Aggiornata l'asserzione (ora non deve esserci); il file è verde (42 test). Guardie non rilanciate per intero.
- `check:delegato --base origin/lavoro/migliorie-6`: VERDE.
- test:guardie dopo la revisione #586 (`f104a0abe`): tutto verde (75 + 12 + 2 file; 4533 test, 30 saltati).

## Checklist
1. Test rosso prima del fix: sì (7 su 8, rimettendo il parser senza correzione).
2. Stringhe in entrambe le lingue: n.a., solo testi italiani.
3. Nomi inglesi a schermo: sì, tradotta la reazione.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: sì, stessi testi; da ricontrollare.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; i conteggi vengono da grep.
11. Regola dal manuale: n.a., solo forma dei testi (decisioni dell'utente).
12. Advisor: vedi sotto.
13. Estensione ad altri oggetti: sì, sostituzione di sola forma, nessun cambio di regola.
14. Test di tutta l'area: sì, quelli trovati con grep.
15. Tutte le strade dello stesso dato: sì, vedi «Altri lettori».
16. Collisioni: n.a.

## Test visti rossi prima del fix
`src/utils/pf2eAnnotationParser.qaN255.test.ts`: «sui»/«sulle» (2), effetto dopo «.», «!», «?» (3), etichetta in elenco, resa italiana. Il caso «dentro una frase resta» è verde anche prima: è la protezione. I casi nuovi della guardia non sono stati lanciati sui testi vecchi.

## Da ricontrollare nel browser
Tutte in italiano, a 1440 e 375, da «Sfoglia» (nessun personaggio richiesto).
| dove | atteso |
|---|---|
| Talento «Traboccare dell'Essenza» | «con un tiro salvezza base su Riflessi», una volta sola |
| Oggetto «Fucile Ragno» | «o un tiro salvezza su Riflessi contro CD 20» |
| Oggetto «Mutageno Cuore di Drake (Maggiore)» | «tiri salvezza su Volontà e su Riflessi»; «prove di abilità per Ricordare Conoscenza.» una volta sola; nessun nome di effetto in coda |
| Oggetto «Chiave Universale (Superiore)» | «Se la Chiave Universale diventa Rotta» |
| Incantesimo «Presa Acida» | nessun «Presa Acida» appeso dopo «Velocità.» |
| Talento della Maschera dello Spirito Protettivo | «la reazione Interdizione del Protettore»; nessun nome di effetto in coda |
| Azione «Invocare il Sangue Antico» | «+1 al tiro salvezza innescante e agli altri tiri salvezza» |
| Oggetto «Mutageno Braccio Flessibile (Moderato)» | «un bonus di oggetto +2» |
| Oggetti «Brillante», «Benda del Terrore», «Lava Ghiacciata di Barrowsiege», «Occhio di Basilisco», «Bastone della Potenza Arcana (Maggiore)» | «tiro salvezza (base) su … CD N» detto una volta sola, senza «prova di» davanti |

| Background «Legami Stretti» (Season of Ghosts), voce «Litigiosa» | la frase finisce con «del loro insuccesso.», senza «Famiglia Litigiosa» dopo |

| Psichico, Mente Cosciente «L'Onda Oscillante», descrizione | «Mutamento Mentale: quando usi un'azione con il tratto Mutamento Mentale» |

Aggiunta del coordinatore: «Mindshift» → «Mutamento Mentale» (2 occorrenze in `classSpecializationDescriptionsIt.ts`; nessun'altra nei file del brief).

## Revisione #586
- B1 («Mindshift»): già corretto nel commit successivo a quello rivisto; il grep nei file del brief non trova altro.
- B2: due testi di creature («o su Volontà», «su Tempra … o su Volontà»). I «modificatore di Tempra/Volontà» restano: non sono tiri salvezza né CD.
- Fuori lista: incantesimo con la mano di forza, 2 occorrenze «ai tiri salvezza su Riflessi e alle prove di Furtività».

## Casi dubbi
- La regola nuova vale per tutti i testi italiani, anche fuori dai file del brief (per esempio i background di Season of Ghosts).
- Causa Dissacratore: tolta la frase intera «Effetto: Reazione Esaltata (Dissacratore).» (era testo semplice, non un collegamento).
- «+N di stato» (con «di») lasciati come sono.
- I 5 oggetti qui sopra erano fuori elenco: «una prova di @Check» di salvezza diventava «una prova di tiro salvezza».

## Controlli sui dati veri
- Collegamenti in coda tolti dalla regola nuova: 13 incantesimi, 8 talenti, 5 oggetti (QA: 13, 7, 4), tutti dopo un punto. Restano quelli dentro una frase o tra parentesi (Panache, Weapon Tampered With, Drake Rifle).
- Guardia nuova sui file della base `9e87d0223`: 10 + 2 + 1 con articolo, 12 + 4 + 3 «su… @Check», 1 con «di».
- `qaN255Testi.test.ts` (6 test), `sorcererCrossblood`, `allyEffects`, `allyBuffCatalog*`: 99 verdi.
- Altre copie dell'elenco di preposizioni in `src/utils` e nel loader: solo le due del parser, corrette entrambe.

## Non verificato
- Nulla provato nel browser.
- Un collegamento in coda tra parentesi, o dopo `:`, resta.

## Advisor
1 consultazione: ha fatto aggiungere le prove sui dati veri, i nomi dei 5 oggetti extra e il conteggio della guardia sulla base.
