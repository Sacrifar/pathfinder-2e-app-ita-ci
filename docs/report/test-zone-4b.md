# Prove automatiche: scelte principali, zaino, menu iniziale, mazzo del tavolo

> **Dopo l'unione con le correzioni dello zaino:** i difetti Z1–Z4 sono corretti nello stesso ramo (B1008–B1011) e i contenitori uno dentro l'altro ora sono provati da `CharacterSheetPage.stirpeZaino.dom.test.tsx`. Le prove sulle scelte passano da 26 a 28 (cambiare la stirpe non tocca gli aumenti del background, e viceversa) e quella sull'importazione ha uno zaino con un oggetto dentro. Il resto del report descrive l'app di prima.

## Esito

Prove scritte e verdi. Ramo `claude/test-zone-4b`, da `4d88f89c2`. Cambiati solo file di prova, il workflow della CI e la documentazione: nessun file dell'app, nessun push.

Trovati 4 difetti dell'app, tutti nell'uso normale: nessuno ha bisogno di un guasto di rete.

Il lavoro della CI con l'emulatore è verde nella CI di `398a9d7bc` (run 51946494742): 23 prove in 2 minuti e 21 secondi. La cache dell'emulatore, aggiunta dopo, non è ancora stata eseguita.

Le prove sono state rinforzate dopo una revisione indipendente: vedi «Rinforzo dopo la revisione».

| Zona | File | Prove |
|---|---|---|
| Scelte principali della scheda | `src/pages/CharacterSheetPage.scelte.dom.test.tsx` | 28 |
| Zaino | `src/pages/CharacterSheetPage.zaino.dom.test.tsx` | 15 |
| Menu iniziale | `src/components/desktop/MainMenu.ingresso.dom.test.tsx` | 16 |
| Mazzo del tavolo | `.github/workflows/ci.yml`, lavoro `emulatore` | le 23 dell'emulatore, già esistenti |

## File e comportamento

Le prove aprono la scheda vera (per il menu, l'app intera), premono i pulsanti e leggono quello che vede il giocatore. Di finto c'è solo la rete. Dopo ogni scelta si ricarica la pagina e i valori devono essere gli stessi.

- **Scelte principali.** Stirpe scelta, cambiata e annullata. Background cambiato e riconfermato. Classe cambiata e riconfermata, seconda classe scelta e cambiata. Abilità dall'aumento di Intelligenza del 5° livello, scelta e sostituita. «Svuota» rifiutato e accettato, «Rimuovi» su una sola casella. Sei regole varianti. Folio del Comandante con cinque tattiche, tre preparate, una tolta. Copia sincronizzata che arriva con la finestra della stirpe aperta: restano la scelta e le monete arrivate.
- **Zaino.** Acquisto, «+» e «−», dieci oggetti L che fanno 1, ingombrato oltre 9 e sovraccarico oltre 14 con Forza +4. Roba dentro e fuori dallo zaino indossato, capienza superata, contenitore eliminato con la roba dentro, due zaini uguali, oggetto indossato e tolto.
- **Menu.** Codice giusto (anche minuscolo), incompleto, sbagliato, senza accesso e senza rete; «Disconnetti». Importazione da file e da testo incollato: personaggio nuovo, personaggio già presente, tre contenuti rovinati.

Regole usate per gli attesi, calcolati a mano: Player Core (stirpi, background, classi, competenze, volume e ingombro al cap. 6), GM Core (regole varianti), Battlecry! (folio e tattiche preparate). Per zaino e sacco il manuale coincide con la `description` completa del JSON.

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice dell'app.

### Mazzo del tavolo in CI

`ci.yml` ha un lavoro in più, `emulatore` («Regole e mazzo sull'emulatore Firestore»), e il controllo finale lo aspetta: se è rosso, la CI è rossa.

- Comando: `firebase-tools@16.0.1 emulators:exec --only firestore --project demo-pf2e-mazzo "npx vitest run -c vitest.emulator.config.ts"`.
- Esegue tutti i `*.emulator.test.ts`: `tableDeck` (12 prove) e `gmSessionDelete` (11), che prima non girava in CI nemmeno lui.
- Usa le regole vere di `firestore.rules`. Il progetto `demo-…` esiste solo nell'emulatore: nessuna credenziale, nessun accesso al cloud.
- Vuole Java 25, perché firebase-tools 16 rifiuta le versioni precedenti e il runner usa la 17 se non si dice altro. Lo installa `actions/setup-java@v6`.
- L'emulatore scaricato (circa 140 MB) resta nella cache di GitHub, con la versione di firebase-tools nella chiave. La cache vale per lo stesso ramo; per gli altri rami solo se l'ha salvata un giro di `ci/lavoro`, che è il ramo predefinito del repo della CI. Finché quel giro non c'è, un ramo con un nome nuovo riscarica l'emulatore.
- Non usa i dati di gioco generati: controllato sul grafo degli import dei due file.
- Solo nella CI, non nella nightly.

**Tempo aggiunto:** 2 minuti e 21 secondi nella prima CI verde, in parallelo a lavori più lunghi. Aggiunge minuti di macchina, non attesa.

Per provarlo prima dell'unione, `CI_BASE` deve indicare questo ramo, perché i workflow si prendono da lì:

`CI_BASE=claude/test-zone-4b ATTENDI=1 bash scripts/ci-pubblica.sh claude/test-zone-4b zone-4b`

## Difetti trovati

Dal più grave. Le prove rosse sono in `zzZone4b.dom.test.tsx`, fuori dal ramo. Cercati prima in DECISIONI-UTENTE, seguiti-in-attesa e BUG-REGISTRO: non ci sono.

1. **Z1, medio: riconfermare la stessa stirpe cancella il lignaggio.**
   - Passi: umano con lignaggio Umano Abile, riga «Stirpe», «Seleziona» sulla stirpe già scelta.
   - Atteso: non cambia niente, come per background e classe.
   - Ottenuto: il lignaggio torna «Non selezionato» e si perdono le sue scelte, senza avviso.
   - `CharacterSheetPage.tsx:244` non controlla se la scelta è la stessa (background e classe lo fanno, `:266` e `:274`); `characterSelections.ts:42-45` azzera sempre.
2. **Z2, medio: il sacco non è un contenitore.**
   - Passi: «+ Aggiungi equip.», Sacco, «Compra».
   - Atteso: un contenitore da 8 di volume dove riporre la roba.
   - Ottenuto: un oggetto qualsiasi, senza capienza.
   - `pf2e-loader.ts:1973` vuole `stowing: true`, ma il Sacco di Foundry ha `stowing: false` con capienza 8.
3. **Z3, basso: lo zaino portato e non indossato non pesa.**
   - Passi: zaino vuoto tra gli oggetti pronti, non indossato.
   - Atteso: volume L.
   - Ottenuto: 0.
   - `pf2e-loader.ts:2014` legge solo `bulk.value`; il peso da portato sta in `bulk.heldOrStowed`. Vicino a B295 (zaino in Pronto e Riposto), ma non è lo stesso caso.
4. **Z4, basso: domanda in inglese eliminando un contenitore.**
   - Passi: app in italiano, «Elimina contenitore», pieno o vuoto.
   - Atteso: domanda in italiano.
   - Ottenuto: «This container contains 1 item(s)…» oppure «Delete this container?».
   - `GearPanel.tsx:266` e `:285`: i due testi sono scritti nel codice.

## Comandi eseguiti (con risultato)

- Prove nuove: 48 verdi su 48, ogni file sotto il minuto (16, 7 e 6 secondi).
- Difetti, lanciati da fuori dal repo: 5 prove rosse su 5.
- Con i file vicini, in due ordini casuali (semi 4207 e 91, un solo processo): 401 prove verdi su 401 in entrambi, otto file. Il nono, `GearSellSection.divisa.dom.test.tsx`, non parte: in questo worktree manca il pacchetto `fast-check`, che è in `package.json`.
- Prove sintetiche dei workflow (`finale.test.mjs` e `pubblicazione.test.mjs`): 56 verdi su 56.
- test:guardie: verde, una volta sola, in 782 s (principale 6092, audit 195, isolati 15).
- ESLint sui tre file nuovi: pulito.
- `check:delegato` con base `origin/lavoro/migliorie-6`: **rosso solo su `tsc -b`**, verdi gli altri undici controlli. Gli errori di tipo sono tutti in file non miei e nascono da `fast-check` che manca; nei tre file nuovi non ce ne sono. Il `tsc -b` intero va confermato in CI.
- Emulatore, suite completa e suite isolata: non lanciati, vanno in CI.

## Rinforzo dopo la revisione

La revisione indipendente ha giudicato giusti gli attesi, ma 21 dei suoi guasti su gesti dichiarati coperti restavano invisibili (9 rilievi). Ora le prove li vedono tutti e 21. Le prove passano da 48 a 57 e restano verdi sull'app di oggi.

| Rilievo | Cosa si prova ora | Guasti presi |
|---|---|---|
| 1. Stirpe cambiata | Da Umano con aumenti scelti a Nano (6 m) e poi Halfling (Piccolo): PF, Velocità, taglia e tutti i punteggi | 3 |
| 2. Importazione | Classe, talento, PF, oggetti con quantità, volume e monete, riletti sul personaggio importato dopo la ricarica | 2 |
| 3. Due righe dello stesso oggetto | «+», «−», ultimo pezzo, «Riponi» e «Pronto» toccano solo la riga scelta | 3 |
| 4. Regole varianti insieme | Tre regole accese, una spenta: le altre restano. La Competenza Senza Livello tocca anche la CA | 2 |
| 5. Background cambiato | Sapienza nuova al posto di quella di prima, aumenti di prima tolti da punteggi e PF | 2 |
| 6. Uscire e riporre | Una pila di 3 entra ed esce intera con «Pronto» e con «Indossato»; contenitore vuoto eliminato solo dopo la conferma | 4 |
| 7. Zaino non indossato | Nessuno sconto prima di indossarlo e dopo averlo tolto | 1 |
| 8. Soglie del volume | 9 e 9 L non ingombra, 10 sì; 14 e 14 con 9 L non sovraccaricano, 15 sì | 2 |
| 9. Ingresso al tavolo | Il tavolo riceve il personaggio giusto; dopo «Disconnetti» l'errore del primo codice non ricompare | 2 |

- **Guasti rilanciati.** Dei 32 del revisore, 26 sono rossi: i 21 dei rilievi e i 5 che le prove vedevano già. Gli altri 6 sono quelli che la revisione non conta: 2 non cambiano niente, 4 toccano casi non dichiarati coperti (capienza dei contenitori diversi dallo zaino, abilità da Intelligenza del 10°, specializzazione della classe di prima e della seconda). I miei 54 sono ancora tutti rossi.
- **Difetti noti.** Nessuna prova del ramo ne fissa il valore sbagliato. Lo zaino in Pronto con la roba dentro tocca Z3: qui si leggono solo gli interi del volume, l'atteso esatto (3 e L) è una prova rossa in più in `zzZone4b.dom.test.tsx`, che ora ne ha 6.
- **Con le correzioni di Codex.** Le 57 prove e le 6 rosse sono tutte verdi con il codice di `claude/codex-z4b` (`42f41e22c`), sostituito solo in memoria.
- **Ordine casuale** (seme 4207, un solo processo): 593 prove verdi su 593 in 34 file, con le altre prove della scheda, del menu e dell'equipaggiamento.
- **Emulatore.** Cache aggiunta in `ci.yml`; prove sintetiche dei workflow 56 verdi su 56. Vedi «Mazzo del tavolo in CI» per quando serve davvero.
- **`check:delegato`:** come prima, rosso solo su `tsc -b` per `fast-check` che manca in questo worktree (32 errori in 12 file non miei, nessuno nei tre file di prova); verdi gli altri undici controlli.
- **Non rilanciati:** `test:guardie`, suite completa e isolata. Il giro cambia solo prove, `ci.yml` e questo report.

## Checklist

1. Test rosso prima del fix: sì, con i guasti elencati sotto (qui non ci sono fix).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo nell'app; una mancanza trovata (Z4).
3. Nomi inglesi nell'interfaccia italiana: n.a.; le prove leggono i testi italiani.
4. Slug e `_id`: n.a.
5. Livello: in parte, caselle delle regole varianti e aumento del 5°; non provato il livello che scende e risale.
6. Righe inerti: n.a., nessuna riga situazionale.
7. Dati calcolati non salvati: sì, ogni zona rilegge dopo una ricarica.
8. Desktop e mobile: solo la scheda desktop, vedi «Non verificato».
9. Doppia applicazione: sì, con la Classe Doppia vale il dado migliore e non la somma.
10. Il report dice quello che fa il codice: sì, conteggi presi dall'uscita dei comandi.
11. Regola dal manuale: sì, vedi «File e comportamento».
12. Giro di critica: sì, un guasto sfuggito al primo giro ha fatto rinforzare la prova sul talento del background.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, prove vicine più guardie.
15. Tutte le strade dello stesso dato: in parte, importazione da file e da testo; non provate le altre entrate al tavolo.
16. Collisioni e doppioni: sì, due zaini uguali e personaggio importato già presente.

## Test visti rossi prima del fix

I 4 difetti: 5 prove rosse su 5 sul codice del ramo (Z4 ne ha due).

Guasti messi solo in memoria, uno per volta: 54, tutti visti da almeno una prova.

- **Scelte principali** (25): stirpe che non cambia, lignaggio che resta, scelta fatta senza confermare; talento del background di prima che resta, aumenti persi riconfermando; classe che non cambia, talenti persi riconfermando, prima classe offerta come seconda, seconda classe che non cambia; abilità da Intelligenza persa o non sostituita, «Applica» sempre acceso; «Svuota» senza chiedere, su ogni tipo, su un solo talento, «Rimuovi» che li toglie tutti; regola che non si spegne, non si accende, fa dimenticare le scelte; sesta tattica nel folio, tattica nuova non preparata, quarta che scaccia la prima, tattica che non si toglie; copia sincronizzata ignorata; scelta non salvata.
- **Zaino** (16): quantità sbagliata, acquisto gratis, ultimo pezzo che resta, volume di un pezzo solo, ingombrato e sovraccarico mai segnati, zaino che non alleggerisce, roba che non esce, capienza muta; contenitore eliminato senza chiedere, con la roba, insieme agli altri; oggetto che non si indossa, non si toglie, non entra; modifica non salvata.
- **Menu** (13): giocatore non scritto al tavolo, «Disconnetti» che non fa uscire o lascia presente, codice qualsiasi accettato, errore non mostrato, codice perso dopo l'errore, tavolo inesistente accettato, campo mostrato senza accesso; importazione che copre il personaggio, non salva, non apre; file rovinato senza avviso o accettato.

Il talento del background ha due difese, la scelta (`characterSelections.ts`) e il ricalcolo (`backgroundItemFeats.ts`). La prova guardava solo la riga del background e non vedeva il talento rimasto altrove: ora guarda tutto il piano.

## Da ricontrollare nel browser

Niente.

## Non verificato

- La cache dell'emulatore: controllata solo la sintassi e le prove sintetiche dei workflow, mai eseguita.
- La scheda mobile.
- Il trascinamento degli oggetti nello zaino: si usano i pulsanti e la finestra del dettaglio.
- Contenitori diversi dallo zaino e contenitori uno dentro l'altro.
- La finestra della prima classe con la Classe Doppia accesa: non è controllato se offre anche la classe già scelta come seconda.

## Decisioni richieste

Nessuna.

## Lezione nuova

- firebase-tools 16 vuole Java 25: con la 17 predefinita del runner, o con la 21, l'emulatore di Firestore non parte.
