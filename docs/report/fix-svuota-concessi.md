# Fix: «Svuota» toglieva le voci del retaggio e la dedizione imposta

## Esito
È un difetto, corretto. Branch `claude/fix-svuota-concessi` da `lavoro/migliorie-6` (10f0bdc4e).

Prova sul codice di prima (`clearFeatSlotType`, sonda temporanea poi cancellata, e browser):

| Voce | Dopo «Svuota» prima del fix |
|---|---|
| Talento scelto col retaggio (Piè Veloce, Umano Versatile) | sparito per sempre; `heritageChoice` diceva ancora il talento |
| Talento dato dal retaggio (Conoscenza di Sage Jotunborn) | ricreato **senza** la Conoscenza scelta |
| Dedizione imposta dall'archetipo di classe | ricreata **senza** le sue scelte; con il livello sotto il 2° sparita |
| Conferma | elencava queste voci come «Verranno rimossi» |

Trovato nello stesso pulsante e corretto: dal posto della **seconda classe** (Classe Doppia) la conferma elencava gli 11 talenti della **prima** classe e poi toglieva quelli della seconda.

## File e comportamento
- `src/utils/featSelection.ts`: `clearableSlotFeats` (posto di quel tipo e voce che il selettore può cambiare, `isLockedFeatEntry`); la usa `clearFeatSlotType`. Concessione dei talenti ripetibili: vedi «Secondo giro».
- `src/utils/clearFeatSlotConfirm.ts`: il riepilogo usa la stessa regola.
- `src/components/desktop/FeatBrowser.tsx`: «Svuota» spento se non c'è niente da svuotare (prima, a posto vuoto, la conferma sarebbe stata «tutti i 0 talenti»); nuova prop `clearSlotType`.
- `src/pages/CharacterSheetPage.tsx`: il selettore della seconda classe passa `clearSlotType="secondClass"`.
- `docs/MAPPA-APP.md` §2.9.

Scelta mia: resta anche il talento **scelto** col retaggio, non solo quello dato. Non sta nei posti di stirpe (`featSlotRows`) e da quel selettore non si può rimettere. «Rimuovi» sul talento del retaggio resta com'era.

Nessuna stringa nuova.

## Secondo giro: talento ripetibile avuto da un'altra fonte (fuori lista della revisione)
Difetto: prendendo un talento che ne concede uno ripetibile, la concessione saltava se il PG ne aveva già una copia (dal retaggio o da un posto). Con Sage Jotunborn, Jotunborn Lore ed Eagle Knight non davano nessuna Additional Lore; lo stesso per un talento scelto con General Training.

Regola, dalle description JSON («Special You can select this feat more than once», con una scelta diversa ogni volta; manuali non consultati, il testo dei dati basta):
- non ripetibile e già posseduto: niente seconda copia (come prima). «Ripetibile» = `isRepeatableFeat` (vedi «Terzo giro»);
- ripetibile: ogni fonte dà la sua copia;
- eccezioni: la concessione vieta il doppione (`allowDuplicate: false`, Jalmeri e Qi Spells, che dice «se lo hai già scegli un altro talento da monaco»); la concessione fissa una scelta che un'altra copia ha già (Eagle Knight con Politics già presa; Eidetic Ear), niente copia identica;
- Underbrush Trailblazer: il testo dice che chi ha già underbrush sceglie un altro terreno, quindi la copia arriva senza scelta.

File: `featSelection.ts` (`applyGrantedFeats`, `keepSharedGrants`; tolta l'eccezione per il solo retaggio in `featsGrantedBy`), `featChoiceParsing.ts` (`allowDuplicate` nelle concessioni). Retaggio e background seguivano già la regola (`originGrants.ts`); le dedizioni imposte dagli archetipi di classe concedono solo talenti non ripetibili.

Test visti rossi: 9 dei primi 12 di `src/utils/repeatableGrantedFeats.test.ts` (gli altri 3 sono di controllo), più il tredicesimo (Orc Sight), rosso con la prima versione del fix. Cambiato un test: in `clearFeatSlotConfirm.test.ts` (B611) l'attesa «la concessione di Eagle Knight è saltata: la possiede già» era la regola vecchia (2 copie → 3); aggiunto lì il caso della scheda salvata prima.

Verifiche: test dell'area 152 file, 5406 verdi (30 saltati), `maxForks=2`; ESLint pulito. Browser a 1440 IT e 375 EN, selettore vero: Sage Jotunborn prende Jotunborn Lore e ha le due copie concesse, oltre a quella del retaggio e a quella presa a mano; nessun errore in console.

Decisioni confermate dal coordinatore, con la regola che le giustifica:
- Eagle Knight con Politics già presa: «Each time you must select a new subcategory of Lore» (Additional Lore); una seconda copia identica non è ammessa. La parte «se eri già addestrato scegli un'altra Lore» è dell'addestramento della dedizione, già gestita.
- Jalmeri e Qi Spells: «If you already have the Qi Spells feat, you can instead choose a single 1st-level monk feat» (e `allowDuplicate: false` nei dati).
- Underbrush Trailblazer: «if you already have Terrain Stalker for underbrush, you can select a different type of difficult terrain».
- Test B611 da 2 a 3 copie: Additional Lore «You can select this feat more than once».

## Terzo giro: «ripetibile» e schede già salvate

**`isRepeatableFeat`** (`repeatableFeat.ts`). La frase «Special you can take/select» faceva passare per ripetibili 31 talenti che non lo sono (25 «solo al 1° livello», come Orc Sight e Tough Skin, e 6 dedizioni «you can take this dedication even if…»). Ora: `maxTakable`, oppure un testo che dice di riprendere il talento («this feat more than once / multiple times / a second time / up to three times»). Senza `maxTakable` restano ripetibili solo Animist's Power, Listener's Boon, Arcane Shroud, Specialized Companion (Ranger) e, in più rispetto a prima, Holy Bloom e Holy Flower. Vale per tutti i lettori: selettore, scelte del piano, concessioni, retaggio e background. Nessuna voce già sulla scheda viene tolta.

**Migrazione** (`addMissingRepeatableGrants`, chiamata da `prepareStoredCharacter`: apertura della scheda, copia adottata dal cloud, stampa). Aggiunge solo le copie che la regola vecchia saltava: talento scelto dal giocatore (non quelli dati da origine, specializzazione o un altro talento) che concede un ripetibile, di cui c'è un'altra copia. Non tocca voci e scelte, non guarda il livello, la seconda apertura non cambia nulla.
- Non ha un segno «già fatta»: gira a ogni apertura. Una copia può quindi arrivare più tardi se cambia la condizione (la Lore che copriva Eagle Knight viene cambiata; Jotunborn Lore preso prima di diventare Sage Jotunborn).
- Elenco personaggi, import e link condiviso usano solo `migrateCharacter`: la copia arriva quando la scheda viene aperta.

Test visti rossi: 7 dei 10 di `repeatableFeat.test.ts`; 4 dei 9 iniziali di `repeatableGrantsOnOpen.test.ts` (con la chiamata tolta). Test cambiato: la guardia di `repeatableChoiceCopies.test.ts` elencava Bestial Manifestation, Draconic Aspect, Elf Atavism e Made for Combat come eccezioni «contate ripetibili per la riga Special»: tolte.

Verifiche: area allargata 211 file verdi (due comandi, la riga unica supera il limite di Windows), `maxForks=2`; ESLint pulito; le 284 schede di `scripts/qa/fixtures` non guadagnano copie e non crescono alla seconda apertura (sonda poi cancellata). Browser a 1440 e 375: scheda salvata senza la copia → arriva con Politics, ricaricata resta uguale; Twilight Talon Dedication già presa → il selettore la segna «Already selected»; nessun errore in console.

## Comandi eseguiti (con risultato)
- Test dei file che usano `featSelection`, `clearFeatSlotConfirm`, `FeatBrowser`, `classArchetypeDedication`, più i test DOM della scheda, `importCycles` e `rawFeatsReads`: 60 file, 1082 verdi.
- ESLint sui file toccati: pulito. `tsc -b` non lanciato (è dentro `check:delegato`).
- Controlli finali, col via del coordinatore (2026-12-10): `check:delegato -- --base origin/lavoro/migliorie-6` VERDE (`tsc -b` 0 errori, ESLint 0; «area» saltata, manca `--allow`); `test:guardie` completo VERDE (principale 89 file, 4988 test e 30 saltati; audit 12 file, 160; isolati 3 file, 14).
- La prima corsa di `test:guardie` era rossa per 1 test (`archetypeFixtureScan`): tre test di questa PR mettevano voci nel posto d'archetipo senza accendere il Free Archetype (`clearFeatSlotConfirm`, `repeatableGrantedFeats`, `repeatableGrantsOnOpen`). Acceso nelle basi, nessuna attesa cambiata, poi entrambi i controlli ripetuti per intero.
- Browser (dev server 5196, poi fermato), Playwright a 1440 e 375, IT ed EN, prima e dopo: dopo il fix tutto come atteso (16 casi), nessun errore in console.

Candidato hook: script di `scripts/qa` lanciato dalla radice del worktree (screenshot, profili e `console.log` finiscono nel repo) → lanciarlo da una cartella nello scratchpad (`docs/QA-PLAYBOOK.md`: `shot` scrive in `./shots`).

## Test visti rossi prima del fix
- `src/utils/clearFeatSlotConfirm.test.ts`: 5 rossi (dedizione imposta con la scelta, livello sotto la concessione, sola dedizione, talento dato dal retaggio, talento scelto col retaggio).
- `src/components/desktop/FeatBrowserGrantedEntry.test.tsx`: 4 rossi (pulsante spento e conferma della seconda classe, EN e IT).
- L'asserzione su `clearSlotType` in `CharacterSheetPage.secondClassFeat.dom.test.tsx` è scritta dopo il codice.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: n.a. (nessuna nuova).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: sì (la regola passa da `getFeatById`).
5. Livello: sì (PG sotto il livello della concessione).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: sì, 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: secondo giro dalle description JSON (talenti ripetibili).
12. Advisor: consultato due volte prima del codice.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (60 file; 152 nel secondo giro).
15. Tutte le strade dello stesso dato: sì (rimozione, riepilogo, pulsante, seconda classe). I talenti dei privilegi di classe e quelli concessi da altri talenti erano già fuori (`source: 'bonus'`).
16. Collisioni e doppioni: sì (copia del retaggio e copia concessa dello stesso talento).

## Da ricontrollare nel browser
1440 e 375, IT ed EN, fixture `Q19b-investigatore-L9`, Creazione.
1. Prima riga «Talento di stirpe» (a 375 poi «Modifica») → «Svuota»: la conferma **non** nomina Piè Veloce; accettando resta Piè Veloce.
2. Prima riga «Talento di classe» → «Svuota»: la conferma non nomina la Dedizione del Detective Palatino; accettando resta solo quella.
3. Riaprire lo stesso selettore: «Svuota» è spento.
4. Classe Doppia con seconda classe Guerriero e un talento nel suo posto → dal posto «Talento di classe (Guerriero)» → «Svuota»: la conferma nomina solo quel talento.
5. Stirpe Jotunborn con retaggio Sage Jotunborn → «Talento di stirpe» di 1° → «Conoscenza Nata dai Jotun» (Jotunborn Lore) → «Seleziona»: nel piano compaiono due «Conoscenza Aggiuntiva» in più, ognuna con la sua sottocategoria da scrivere.
6. Alla fixture aggiungere a mano la voce `{ featId: 'eagle-knight-dedication', level: 4, source: 'class', slotType: 'archetype' }` (senza la concessione) → aprire: nel piano due «Conoscenza Aggiuntiva»; ricaricare: ancora due.
7. Con `twilight-talon-dedication` al 4° in un posto d'archetipo → posto del 6° → cercarla: è segnata come già scelta.

## Non verificato
- Suite completa, `test:isolated`, audit degli effetti, build.
- Il talento **dato** dal retaggio con la sua scelta (Sage Jotunborn) è provato solo dal test, non nel browser.
- Secondo giro nel browser: solo il caso Jotunborn Lore (Linguist, Terrain Scout, Underbrush Trailblazer e General Training solo dai test).
- A 375 l'avviso «Livello 9: N scelte da fare» copre per un momento i pulsanti in basso del selettore (visto negli screenshot, non misurato quanto dura).
