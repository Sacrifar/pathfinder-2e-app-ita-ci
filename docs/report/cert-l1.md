# cert-l1: estrazione dalla pagina della scheda

## Esito

Fatto: le tre voci di L1 sono funzioni e la pagina le chiama. È una rifattorizzazione: il comportamento non cambia. La tabella «regole e casi limite» non si applica (nessuna regola o numero toccato).

Ramo `claude/cert-l1`, base `origin/lavoro/migliorie-6` (`215829230`). La PR #794 non era ancora unita alla consegna della bozza: va fusa qui prima dell'unione.

## File cambiati e comportamento

| File | Cosa fa |
|---|---|
| `src/utils/characterUpdate.ts` (nuovo) | `prepareCharacterUpdate` (dedizioni, ricalcolo, slot; senza memoria) e `commitCharacterUpdate` (salta il personaggio nuovo ancora vuoto, salva, restituisce la scheda da mostrare) |
| `src/utils/featActions.ts` (nuovo) | `pickFeat`, `removeFeat`, `selectHeritage`, `pickHeritageFeat`: prendono un `Character` e ne restituiscono uno nuovo; `null` = non cambia nulla (o, per `pickFeat`, voce non sostituibile) |
| `src/pages/CharacterSheetPage.tsx` | Chiama le funzioni. Restano nella pagina: blocco della voce chiusa, avviso, chiusura delle finestre |
| `src/pages/CharacterSheetPage.featActions.dom.test.tsx` (nuovo) | Pagina e funzioni danno la stessa scheda, mostrata e salvata, su 5 fixture (schede diverse per funzione: `pickFeat` 3, `removeFeat` 3, `selectHeritage` 3, `pickHeritageFeat` 3; il salvataggio su tutte) |
| `src/utils/characterUpdate.test.ts`, `src/utils/featActions.test.ts` (nuovi) | Test delle funzioni |

## Le due guardie fuori riga (permesso del coordinatore: spostare, non allargare)

Elencano i file per percorso. Nessun atteso di comportamento cambiato.

**`grantedFeatLevels.audit.test.ts`, `WRITER_FILES`** (la pagina non scrive più `grantedBy`):

| Prima | Dopo |
|---|---|
| `pages/CharacterSheetPage.tsx` | tolta |
| (assente) | `featActions.ts`, stesso motivo (nome della funzione aggiornato) |

L'autocontrollo che cerca `pages/CharacterSheetPage.tsx` fra i file scanditi è invariato; ne ho aggiornato solo il commento, che diceva che la pagina scrive `grantedBy`.

**`rawFeatsReads.audit.test.ts`** (dopo la revisione: nessuna riga `ALLOWED` per `featActions.ts`):

| Voce | Prima | Dopo |
|---|---|---|
| `ALLOWED`, `pages/CharacterSheetPage.tsx` | 9 letture | resta, 5 letture: apertura da una riga (3), voce aperta (1), impulsi del Cineta (1) |
| `ALLOWED`, `utils/featActions.ts` | assente | assente: `rawFeatsReads.audit.test.ts` è identico alla base |
| righe `// feats-grezzo:` in `featActions.ts` | assenti | 5, una per lettura: le 4 di `handleRemoveFeat` (indici del posto, riga cliccata, candidata, voce concessa) e la voce aperta per indice |

Prova: una lettura grezza nuova e non marcata aggiunta a `featActions.ts` rende rossa la guardia (`utils/featActions.ts (1 letture, …)`); poi tolta.

## Correttivo dopo la revisione della #795

| Rilievo | Esito |
|---|---|
| Basso: `ALLOWED` valeva per tutto `featActions.ts` | tolta la riga; le 5 letture sono marcate una per una (sopra) |
| Basso: `HeritagePick` duplicava `HeritageFeatPick` | un tipo solo, importato con `import type` dal componente (sparisce alla compilazione; la guardia dei cicli non lo conta) |
| Cosmetico: spazio mancante in `WRITER_FILES` | aggiunto |
| Cosmetico: condizione sempre vera in `pickHeritageFeat` | tolta nei due punti; `heritageChoices` arriva già dalla scheda (`removeHeritagePickFeats` la copia). Provata rimettendo per un giro nella pagina il vecchio comando con la condizione doppia: test di equivalenza 16 su 16; poi ripristinata |

## Come è stata provata l'equivalenza

1. Commit `32cc9d559`: funzioni scritte, pagina **intatta**, test di equivalenza verde (14 casi). È il confronto col codice vecchio.
2. Commit `0e101b1ef`: la pagina chiama le funzioni; stesso test verde, i quattro `CharacterSheetPage.*.dom.test.tsx` esistenti verdi senza modifiche.
3. Il caso «dalla riga di un talento preso» è stato rafforzato dopo (`5777ed8f2`): con il vecchio `handleSelectFeat` rimesso per prova nella pagina è verde anche quello (14 su 14).

Guasti di prova, poi tolti: posto aggiunto non segnato in `pickFeat`, scelte del retaggio sempre tenute, personaggio vuoto salvato, riga d'origine non passata dalla pagina. L'ultimo all'inizio **non si vedeva** (il posto bastava a ritrovare la voce): da qui il caso rafforzato.

Il confronto pagina-funzioni non vede un errore che stia **dentro** una funzione usata da tutte e due: per quello ci sono i test delle funzioni. I casi aggiunti dopo il passaggio (scheda con archetipo libero, retaggio su altre due schede) provano solo il collegamento, non il confronto col codice vecchio.

Il posto aggiunto a mano usa la fixture `Q19b` con `extraFeatSlots` aggiunto nel test: nessuna fixture ne ha.

## Comandi eseguiti

- `npx vitest run` su `characterUpdate.test.ts`, `featActions.test.ts` e `src/pages/CharacterSheetPage*`: 7 file, 53 test verdi.
- `npm run test:guardie`, primo giro (prima di aggiornare le due guardie): 3 rossi, quelli attesi (`WRITER_FILES`, `ALLOWED`).
- `npm run test:guardie`, secondo giro: verde (95 file e 5872 test, audit 14 file, isolati 3 file con `gameDataModuleScan`).
- `npx tsc -b`: pulito. `npm run lint`: 0 errori, 60 avvisi (nessuno nuovo nei miei file).
- Gli altri test che citano la pagina o i suoi comandi (10 file): 138 verdi.
- test:guardie: esito verde (corsa principale 335 s, audit 237 s, isolati 101 s).
- `npm run check:delegato -- --base lavoro/migliorie-6` (senza `--audit`, chiesto dal coordinatore): primo giro rosso su un solo controllo, le sezioni di consegna mancanti in questo report; `tsc`, eslint sui file cambiati, fixture QA e test dei file cambiati verdi; «area» saltata (manca `--allow`). Secondo giro, con le sezioni aggiunte: **verde**.
- Dopo la revisione: test collegati 10 file, 272 verdi; `tsc -b` pulito; lint 0 errori; `test:guardie` verde (principale 95 file in 329 s, audit 14 in 208 s, isolati 3 in 73 s); `check:delegato` verde (10 file, `rawFeatsReads.audit.test.ts` non è più fra i cambiati).
- Advisor: tre consultazioni. Prima del codice: ordine del lavoro (funzioni, prova sulla pagina intatta, poi il passaggio) e le due guardie. Prima di consegnare: casi su `pickFeat` che torna `null` e su più schede, ricette e note per L6. Sul correttivo: provare la condizione semplificata contro il vecchio codice e dichiarare la differenza sulla chiave `heritageChoices`.

## Checklist

1. Test rosso prima del fix: **n.a.** Nessuna correzione; i test sono di equivalenza e nascono verdi. Alcuni visti rossi con guasti di prova (sotto), gli altri mai.
2. Stringhe EN e IT: **n.a.** Nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: **n.a.** Nessun testo a schermo cambiato.
4. Slug e `_id`: **n.a.** Il confronto su `id` e `rawId` è spostato com'era; i test nuovi usano lo slug.
5. Livello: **n.a.** Nessuna logica di livello cambiata.
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati salvati nell'inventario: **n.a.**
8. Desktop e mobile: **sì** per il codice (stessi comandi di pagina per le due schede); **non** visto nel browser.
9. Doppia applicazione: **n.a.**
10. Il report dice quello che fa il codice: **sì**, conteggi presi dai giri.
11. Regola dal manuale: **n.a.** Nessuna regola.
12. Advisor: **sì**, tre consultazioni; questa lista è stata scritta dopo la seconda, che non l'aveva davanti.
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì**, tutti i file di test che citano la pagina o i suoi comandi sono stati lanciati (qui sopra).
15. Tutte le strade dello stesso dato: **n.a.** Nessun valore cambiato.
16. Collisioni e doppioni: **n.a.**

## Test visti rossi prima del fix

Non c'è un fix. Visti rossi guastando apposta il codice, poi ripristinato:

- `CharacterSheetPage.featActions.dom.test.tsx › posto aggiunto a mano (Custom Feat Choice): la voce lo ricorda`
- `CharacterSheetPage.featActions.dom.test.tsx › talento scelto dalla riga di un talento preso: prende il posto di quella voce`
- `characterUpdate.test.ts › un personaggio nuovo ancora vuoto si vede ma non si salva`
- `featActions.test.ts › pickFeat oltre i posti standard segna la voce come posto aggiunto`
- `featActions.test.ts › selectHeritage tiene le scelte solo se il retaggio è lo stesso`

Gli altri test nuovi non sono mai stati rossi. Le tre guardie sui file per percorso sono state rosse finché non ho spostato le voci. Dopo la revisione, `rawFeatsReads.audit.test.ts` è stata vista rossa con una lettura grezza non marcata aggiunta a `featActions.ts`.

## Cosa NON è verificato

- Nessuna prova nel browser (la fa il QA).
- Suite completa, build e audit: li fa la CI.
- La fusione con la PR #794: cambia le funzioni chiamate (`grantOwnership`, `archetypeDedication`, `featSelection`, `customSlotRemoval`), non i punti di chiamata; dopo la fusione vanno rilanciati `tsc -b`, questi test e `test:guardie`.

## Da ricontrollare nel browser

Da importare in `#/characters`. A 1440 e 375, in IT ed EN; il risultato deve essere quello di prima del lotto.

1. `Q19b-investigatore-L9`: nel piano, sulla riga del talento generale di 3° scegli un altro talento. Atteso: la riga cambia, niente doppioni; ricaricando la pagina resta.
2. Stessa scheda: «Rimuovi» su Multitalented. Atteso: spariscono anche i talenti che porta con sé; il resto resta.
3. `QFA-06-ladro-eldritch-trickster-L10`: «Rimuovi» sulla Dedizione da Mago scelta a mano. Atteso: resta quella concessa dall'Eldritch Trickster.
4. `Q19b`: cambia retaggio e poi rimetti il precedente. Atteso: col retaggio diverso il talento del retaggio sparisce.
5. `Q19b`: dalla riga del talento del retaggio scegline un altro (la finestra del retaggio). Atteso: la riga cambia e il talento di prima non c'è più; riscegliendo lo stesso non cambia nulla.
6. `Q19b`: aggiungi un posto talento di abilità al 2° dagli slot personalizzati e riempilo. Atteso: compare nel posto aggiunto; togliendo il posto sparisce anche il talento.
7. `DC2-guerriero-mago-L5`: riempi e poi svuota con «Rimuovi» il talento di classe di 2° del Mago. Atteso: compare e sparisce solo da quel posto.
8. Nuovo personaggio, non scegliere nulla, torna all'elenco. Atteso: non compare. Scegli una classe: compare e resta.

## Visto di passaggio

- L'avviso «questo talento è stato concesso e non si può cambiare» (`CharacterSheetPage.tsx`, ramo `!updatedCharacter`) sembra irraggiungibile: le voci concesse dalla specializzazione non occupano posti (`occupiesFeatSlot`, `featSlotUsage.ts`) e la riga di una voce concessa è già bloccata prima. Non toccato.
- `src/certificazione/misura/costruzione.ts` ha ancora la sua copia di `handleRemoveFeat` e il suo `salva`: ora può usare `removeFeat` e `prepareCharacterUpdate` (L6).
- Riferimenti ai vecchi nomi, non toccati (fuori riga): `docs/MAPPA-APP.md:505` (`handleSelectFeat` → ora `pickFeat`; il file lo cambia anche la #794), e i commenti in `featChoices.ts`, `backgroundHeritageLib.ts`, `costruzione.ts`.

## Per chi usa le funzioni (L6)

- `commitCharacterUpdate` vuole `localStorage`: in ambiente Node senza DOM fallisce. Il banco usi un ambiente DOM, oppure `prepareCharacterUpdate`.
- `pickFeat` **non** applica il blocco della voce: chi chiama controlli `isLockedFeatEntry` prima, altrimenti può sostituire la voce del retaggio o un impulso.

## Decisioni

- `commitCharacterUpdate` non è pura: scrive in memoria, come la sequenza della pagina. La parte pura è `prepareCharacterUpdate`, esportata a parte.
- Niente funzioni per «svuota posto» (già pura: `clearFeatSlotType`), per la riga da cui si apre il browser (`handleOpenFeatBrowser`) e per il titolo: sono stato della finestra.
- Nomi senza `apply`: l'audit dei talenti concessi tratta le funzioni `apply*` come meccanismi da mettere in tabella.
- Il tipo del talento di retaggio è `HeritageFeatPick` del componente, importato solo come tipo (dopo la revisione). Altri file di `src/utils` importano già da `../components` (`printLevels`, `printCompanions`, `printSpellPage`, `actionIcons`). La direzione opposta (tipo in `utils`, il componente lo importa) toccherebbe `HeritageFeatModal.tsx`, fuori dalla mia riga.
- Una differenza invisibile nel salvato: una scheda senza `heritageChoices`, scegliendo il talento del retaggio, prima riceveva la chiave con valore `undefined`, ora non la riceve. In JSON non cambia nulla.
