# SF2 basse L-i (rilievi bassi del reviewer su H2 + test instabile)

## Esito
Fatto (3 punti). Branch `lavoro/sf2-basse-li` (da `lavoro/seguiti-finali-2`). Punti 1-2: commit `2e75d0763`; punto 3 e report: vedi `git log`.

## File e comportamento
1. `src/utils/fighterCombatFlexibility.ts`: eliminata `getTemporaryFeatsAsCharacterFeats` (Grep su `src` e `docs`: nessun chiamante, nessun test; l'unico riferimento era in `docs/HANDOFF.md`). Dava alle voci il livello del talento scelto (`tf.level`) invece di quello dello slot e ignorava quanti slot il livello permette; la sincronizzazione vera resta `syncTemporaryFeats` (`getCombatFlexibilitySlotLevel`). Import `CharacterFeat` e costante `COMBAT_FLEXIBILITY_SOURCE` restano usati altrove nel file.
2. `src/components/desktop/EffectLibraryPickerDuration.dom.test.tsx`: `openByRawDuration` non clicca più `rows[0]`: cerca la riga per nome esatto mostrato (`effectNameIt(def) ?? def.name` in it, `def.name` in en, come `displayName` del selettore) e, se manca, fallisce con «riga «X» (durata Y) tra le N trovate: …» con l'elenco delle righe presenti.
3. `src/pages/CharacterListPage.import.dom.test.tsx`: causa dell'instabilità = `chooseFile` aspettava un `setTimeout` fisso di 50 ms perché `importCharacterFileAsNew` (lettura del file + migrazione + salvataggio, tutto asincrono) finisse; sotto carico (suite con altri file DOM pesanti) 50 ms non bastano, l'asserzione `messageText()` arriva prima dell'esito e vede `undefined`. Non c'era stato condiviso né promesse perse: i `beforeEach`/`afterEach` azzerano già storage e DOM. Fix: `chooseFile` ora (1) applica il «change» in un `act` (azzera il messaggio precedente, utile al caso «stesso file due volte») e (2) attende con il nuovo helper `settleUntil` (polling con un `act` breve da 20 ms a ogni giro, timeout 10 s) la comparsa del messaggio di esito, che ogni percorso produce (ok, errore, memoria piena). Il caso «conferma semplice sparisce da sola dopo 3 s» usa lo stesso helper per attendere la scomparsa del messaggio invece di un'attesa fissa di 3300 ms (appena sopra la soglia). Nota: un primo tentativo con `vi.waitFor` dentro un unico `act` era sbagliato (React non pubblica i render finché l'`act` non esce: 7 test rossi per timeout); per questo il polling esce dall'`act` a ogni giro. Il caso «persistente» (avviso che resta dopo 3,3 s) resta a tempo fisso perché prova proprio un'assenza di cambiamento. Nessun codice di produzione toccato.

## Comandi eseguiti (con risultato)
- `npx vitest run EffectLibraryPickerDuration.dom + fighterCombatFlexibility`: 3 file, 21 test verdi.
- `npx tsc -b`: pulito (dopo punti 1-2).
- Stress punto 3: `CharacterListPage.import.dom.test.tsx` 5 volte di fila: 8/8 verdi ogni volta. Poi `npx vitest run src/pages src/components/desktop/SpellsPanel src/components/desktop/EffectLibraryPickerDuration.dom.test.tsx` (9 file in parallelo): 9 file, 41 test verdi.
- `npx tsc -b`, `npx eslint` sui file toccati, `check:delegato`: vedi esito in coda.

## Misure CSS
nessun CSS toccato

## Da ricontrollare nel browser
Niente: modifiche solo a test e a una funzione inutilizzata.

## Non verificato
Il comportamento «fallisce con messaggio chiaro» del punto 2 non è stato provato rompendo apposta il nome (il messaggio è nell'`expect`, leggibile nel codice).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: test DOM con attese `setTimeout` a tempo fisso dopo un evento asincrono → un grep/lint sui `*.dom.test.tsx` per `new Promise(r => setTimeout(r, N))` dentro `act` segnalerebbe le attese a soglia fissa (instabili sotto carico).
