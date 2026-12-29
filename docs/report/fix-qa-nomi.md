# Fix QA nomi: moduli e modali

Branch `claude/fix-qa-nomi` da `origin/lavoro/migliorie-6` (6b29e5e16). Anomalie del QA `docs/report/qa-nomi-descrizioni.md` (PR #286) nell'area moduli e modali. I nomi sono decisi dal coordinatore su autorizzazione notturna.

## 1. Oracolo
- Le 11 descrizioni italiane dei misteri (`classSpecializations.ts`) dicevano «Maledizione: Ceneri Striscianti (Creeping Ashes)»: ora «Hai la Maledizione delle Ceneri Striscianti.», con il nome di `classFeatureNamesIt` e senza l'inglese, per tutte e 11 (Ingerenza Ancestrale, Ceneri Striscianti, Guerriero Mortale, **Putrefazione Inevitabile** al posto di «Marciume Inevitabile», Morte Vivente, Richiamo del Cielo, Fiamme Avvolgenti, Vita Traboccante, Conoscenza Torrenziale, Venti Contrari Inclementi, Momenti Turbolenti). Il piano e l'opzione del mistero leggono questa descrizione.
- `OracleModal.tsx`: «Maggiore (Liv. 12)» → «Superiore (Liv. 12)» negli Incantesimi di Rivelazione.
- Guardia: `nomiModaliParita.test.ts` verifica che ognuno degli 11 misteri nomini la maledizione con il nome del privilegio e non abbia l'inglese fra parentesi (11 trovati: il test non è vuoto).

## 2. Strega
- `it.ts`: «Malefici di concentrazione» → «Malefici (incantesimi di focalizzazione)» (con il suggerimento «Costo 1 Punto Focalizzazione» già presente), «Maleficio di concentrazione» → «Maleficio (incantesimo di focalizzazione)», «Nessun maleficio (incantesimo di focalizzazione) conosciuto». «Concentrazione» non è più usata per i focus.
- «Momento Restaurativo» → «Momento Ristoratore» (`witchLessons.ts`, come il nome in `spells.it.json`).
- Resta «hex» in minuscolo nel testo delle descrizioni del familiare/famiglio di `witchPatron.ts` («Quando Lanci o Mantieni un hex»): fuori dal perimetro dato, da portare al coordinatore.

## 3. Esemplare
- «Icona Aggiuntiva» → «Ikon Aggiuntivo» (`feats.it.json`, `it.ts` ×2, commenti e test del modale e dei talenti, 5 file). Grep di «icona/icone»: nessun altro nome di ikon la usa.

## 4. Animista, Panoramica
- **Non è un bug di conteggio**: la scelta nella scheda Apparizioni è una bozza (`selectedApparitions`) che diventa legata solo con «Salva» (`setAttunedApparitions`); la Panoramica legge le apparizioni salvate (`boundCount`). Senza salvare diceva «Nessuna apparizione legata» e sembrava un errore. Non serve la Pratica animistica.
- Ora, con scelte non salvate, dice «Hai scelto 2 apparizioni, ma non sono ancora legate: nella scheda Apparizioni premi «Salva» per legarle.» (anche in inglese); senza scelte il messaggio resta uguale.
- «manifestando la loro magica distinta» → «Ti leghi agli spiriti, manifestando la loro magia distintiva e lasciando che le loro conoscenze fluiscano attraverso di te.»
- Test: `AnimistModal.bozza.dom.test.tsx` (nuovo, in italiano: senza scelte, dopo due scelte non salvate, frase corretta).

## Correzioni dopo la revisione di #287
- **M1**: la griglia «Apparizioni Legate» della Panoramica legge `character.animistApparitions.boundApparitions` (il salvato), non la bozza; se la bozza è diversa dal salvato compare l'avviso «Hai modifiche non salvate (…): nella scheda Apparizioni premi «Salva»… Chiudendo senza salvare la bozza viene scartata.» (IT e EN). Test: caso «già legate A e B, poi bozza A e C» (la griglia resta A e B) in `AnimistModal.bozza.dom.test.tsx`.
- **B1**: `witchLessons.ts`, 19 «il tuo familiare» → «il tuo famiglio»; fatto il merge della base con #288 e la guardia sui famigli di `descrizioniInglesiConNomeIt.test.ts` è estesa alle Lezioni della Strega (`getAllWitchLessons`: mai «familiare» né «hex»).
- **B2**: testo inglese «…apparitions picked, but they aren't bound yet» e, al singolare, «apparition picked, but it isn't bound yet».
- **B3**: «Nessun maleficio conosciuto» (senza parentesi).

## Checklist
- **15 Tutte le strade dello stesso dato**: «Ikon Aggiuntivo» è nel nome del talento (`feats.it.json`), nei motivi di blocco dell'ikon (`it.ts`), nei test; i nomi delle maledizioni nelle descrizioni dei misteri, nella tabella dei nomi e nelle schermate (piano e modale leggono la stessa descrizione); la bozza dell'Animista è visibile in Panoramica e nella scheda Apparizioni.
- **16 Collisioni e doppioni**: nessuna chiave nuova; `tsc -b` pulito.

## Verifiche
`tsc -b` pulito; 71 file pertinenti (3.511 test, scansioni dei `*.it.json` comprese) verdi; `test:guardie`: vedi il messaggio. Non verificato nel browser: opzione e piano dell'Oracolo con i nomi delle maledizioni, Incantesimi di Rivelazione «Superiore», sezione Malefici del modale della Strega, talento «Ikon Aggiuntivo», Panoramica dell'Animista dopo la scelta (1440 e 375 non c'è il modale a 375).
