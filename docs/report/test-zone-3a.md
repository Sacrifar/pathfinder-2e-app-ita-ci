# Prove automatiche: strumenti del GM (sessione, incontri, bestiario)

## Esito

Prove scritte e verdi sul ramo `claude/test-zone-3a` (parte da `4670a35bc`, `claude/unione-z2a`). Nessun file dell'app cambiato, nessun push. I difetti trovati non sono corretti: le prove con l'atteso giusto, rosse, stanno fuori dal ramo e sono descritte più sotto.

| Zona | File | Prove | Commit |
|---|---|---|---|
| Pannello di sessione del GM | `src/pages/GMSessionPage.comandiGm.dom.test.tsx` | 22 | `58a75f679`, rinforzo |
| Raccolta incontri e copia di sicurezza | `src/pages/GMSessionPage.incontri.dom.test.tsx` | 24 | `af592e73c`, rinforzo |
| Bestiario, editor, scheda al tavolo | `src/pages/GMMonstersPage.bestiario.dom.test.tsx` | 15 | `3dfb4dd4a`, rinforzo |

Il rinforzo segue la revisione indipendente (vedi «Rinforzo dopo la revisione»). In più `9f9e0e94d` corregge `GMMonsterEditor.nameLabel.dom.test.tsx`, che falliva se la sua seconda prova partiva per prima.

Tutte montano l'app intera, premono i pulsanti veri e leggono quello che si vede. Di finto c'è solo la rete (più i dadi 3D, che in happy-dom non partono).

## File e comportamento

- **Sessione**: ogni comando della riga con due copie della stessa creatura, turni e round, ordine a mano, iniziativa di gruppo e segreta, combattente rapido, tiri nascosti, condizioni, doni, creazione, chiusura e uscita. Dopo ogni gesto si legge anche che cosa vede il giocatore.
- **Incontri**: creare, modificare, duplicare, rinominare ed eliminare anche tra omonimi; avvio con creature mancanti o rifiutato dal server; esportare e importare con e senza sovrascrittura; file rovinati, spazio finito, limite di 200.
- **Bestiario**: ogni campo dell'editor riletto dopo la ricarica e da un altro computer; attacchi, danno a mano, azioni; copia Élite e dall'archivio; scheda che segue il turno con due copie; tiri segreti e pubblici nella sessione giusta.

Attesi scritti a mano. I numeri del Guerriero Goblin vengono dal suo JSON (Monster Core).

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice dell'app.

## Difetti trovati

Dieci. Nessuno vuole la rete guasta. Fra parentesi il numero della prova rossa.

Nell'uso normale, in ordine di gravità:

1. **«Modalità guidata» su un danno scritto a mano: al primo campo toccato il testo sparisce** (`zzZone3aBestiario`, 8). `GMMonsterEditor.tsx:219` (`handleUpdatePrimary`) riscrive tutto da quello che ha capito del testo.
2. **Un effetto speciale di più parole non si scrive**: «Afferrare e Trascinare» diventa «AfferrareeTrascinare» (5). `GMMonsterEditor.tsx:186` toglie lo spazio finale a ogni tasto.
3. **Un effetto senza dadi non si può aggiungere**: tolta la spunta «Dadi danno extra», la riga intera sparisce (6). `GMMonsterEditor.tsx:193`, `filter(Boolean)`.
4. **Un numero negativo non si può scrivere cominciando dal meno**: il campo torna subito a 0 (10). `GMMonsterEditor.tsx:585`. Conta per i modificatori di caratteristica e il livello -1.
5. **La condizione messa dal GM a un giocatore non si vede nella tabella dei giocatori in `/join`** (`zzZone3aSessione`, 1), mentre si vede accanto alla scheda. `SharedInitiativeTable.tsx:78` non passa `playerConditions`; contro la decisione D12 (`docs/gm-dashboard/analisi-cheatsheet-ricariche.md:237`).
6. **Tolto un attacco, quello che ne prende il posto eredita il modo «guidato» o «a mano» dell'altro** (7). `GMMonsterEditor.tsx:614`, `key={index}`. I dati restano giusti.
7. **Un incontro col nome che contiene `$&` si copia col nome sbagliato** («Bottino 50{name} oro (copia)») (`zzZone3aIncontri`, 3). `GMEncounterLibrary.tsx:169` e `:255`.

Solo con lo spazio del browser finito o un archivio locale rovinato:

8. **«Crea mostro» sovrascrive un bestiario illeggibile** (9): il contenuto vecchio si perde, mentre «Salva mostro» lo protegge. `GMMonstersPage.tsx:172` (`persist`) non guarda `storageReadable`.
9. **Importazione dichiarata fallita ma bestiario già sovrascritto** (2), se non c'è spazio per gli incontri. `GMEncounterLibraryBackup.tsx:82` salva i mostri prima degli incontri (`:87`).
10. **Incontri illeggibili: elenco vuoto senza avviso, e il primo salvataggio cancella il contenuto vecchio** (4). `gmEncounterLibrary.ts:139`.

Trovati dalla revisione, non contati fra i dieci (prove rosse in `zzZone3aBis`):

- **R4, media: il danno persistente si somma al colpo** se è scritto con «più», «persistente» o «sanguinamento», e anche con «bleed» da solo; manca pure il suo pulsante. «1d8+4 tagliente più 1d6 sanguinamento» tira 13 invece di 9, coi dadi a metà. `src/utils/monsterDisplay.ts:15` (`attackDamageRolls`). Rosso in 10 casi su 13, in italiano e in inglese; con «plus … persistent» funziona.
- **I1**: rinominare un incontro aperto nell'editor e poi salvare l'editor rimette il nome vecchio. `GMEncounterLibrary.tsx:104`.
- **I2**: eliminare un incontro aperto nell'editor e poi premere «Salva»: non succede niente e non lo dice. Stesso punto.

La revisione allarga anche due difetti: il 4 vale pure per il bonus dell'attacco, l'8 pure per «Copia nel mio bestiario».

Già noto e non contato (`seguiti-in-attesa.md:19`): cambiando il modificatore il danno persistente delle copie dell'archivio si rovina («2d6+5 slashing plus 1d6 persistent bleed» diventa «2d6+7 tagliente più 1d6 e bleed»).

Passi, atteso e ottenuto di ciascuno sono nel file di consegna.

## Comandi eseguiti

- I tre file insieme, ordine casuale (seme 11): 55 su 55, prima di aggiungere la prova dell'archivio (poi 14 su 14 nel suo file).
- I tre file con i 22 vicini, seme 77: 406 su 407. L'unica rossa era `GMMonsterEditor.nameLabel.dom.test.tsx`, poi corretta: 407 su 407.
- Gli stessi 25 file, seme 2026: 407 su 407.
- eslint sui tre file: pulito.
- test:guardie: tutto verde in 824 s, una volta sola.
- `check:delegato -- --base 4670a35bc`: VERDE (tsc 0 errori, eslint 0 problemi), una volta sola; dopo è cambiata solo questa sezione del report.

## Checklist

1. Test rosso prima del fix: non applicabile, nessun fix; ogni prova è stata vista rossa con un guasto.
2. Stringhe in entrambe le lingue: non applicabile, nessuna stringa dell'app.
3. Nomi inglesi nell'interfaccia italiana: non applicabile.
4. Slug e `_id`: non applicabile, nessun rilevatore.
5. Livello: non applicabile, nessun effetto di personaggio.
6. Righe inerti nel pannello situazionale: non applicabile.
7. Dati calcolati non salvati nell'inventario: non applicabile.
8. Desktop e mobile: no, provato solo il desktop.
9. Doppia applicazione: non applicabile.
10. Il report dice quello che fa il codice: sì, righe e conteggi riletti sui file consegnati.
11. Regola dal manuale: sì per l'aggiustamento Élite; il resto sono gesti dell'app, non regole.
12. Giro di critica: sì, cinque guasti non visti al primo giro, prove rafforzate (sotto).
13. Estensione ad altri oggetti: non applicabile.
14. Test di tutta l'area: sì, i file vicini del GM in due ordini casuali.
15. Tutte le strade dello stesso dato: sì, dopo ogni gesto si rilegge dalla ricarica, da un altro computer o dal giocatore.
16. Collisioni e doppioni: sì, due copie della stessa creatura, omonimi nel bestiario e negli incontri.

## Test visti rossi prima del fix

Nessun fix in questo lavoro. Ogni prova è stata vista rossa con almeno un guasto messo in una copia fuori dal repo: 126 guasti diversi (45 + 45 + 36), tutti visti alla fine. L'elenco è nel file di consegna.

Al primo giro cinque non erano stati visti e le prove sono state rafforzate: quantità del dono, bestiario non salvato durante l'importazione, incontro mai mandato al cloud, incontro tenuto solo nella pagina, incontro eliminato senza avvisare il cloud.

## Rinforzo dopo la revisione

Prove aggiunte o allungate, ognuna vista rossa col guasto descritto dal revisore (13 guasti nuovi):

- fra tre incontri, due omonimi, parte quello scelto;
- la copia scelta a mano sulla scheda del mostro, nei due versi, con CA e «In tabella»;
- «Dai il turno» al secondo round resta al secondo round;
- «Duplica» del secondo fra due incontri omonimi;
- «PNG» sulla riga giusta fra due copie;
- l'uscita di un giocatore lascia agli altri iniziativa a mano e condizioni.

La prova sul bestiario illeggibile ora accetta tutte e due le frasi dell'avviso, quella di oggi e quella della correzione `5fa864fdc`. I suoi due guasti sono stati rivisti rossi.

Controlli: i 25 file vicini in due ordini casuali (semi 77 e 2026), 412 su 412, prima di quest'ultimo ritocco; poi il solo file del bestiario, 15 su 15 sul ramo e 15 su 15 col codice di `5fa864fdc`. Anche gli altri due file sono verdi col codice della correzione. eslint pulito, tipi controllati sui tre file. Guardie e suite completa non ripetute: vanno in CI.

## Da ricontrollare nel browser

Il difetto 4 (segno meno): la prova imita il browser, che per «-» da solo dà un campo vuoto, e il codice di React ci riscrive 0. Non è stato provato in un browser vero.

## Non verificato

- Firestore vero, rete vera, scheda mobile, trascinamento delle righe.
- Suite completa e suite isolata: vanno in CI.

## Decisioni richieste

- «Mostra tiri» spento per un giocatore toglie i suoi tiri pubblici anche dal registro del GM (`gmSessionLogic.ts:123`): voluto?
- La nota scritta su una creatura dell'incontro non arriva sulla sua riga in tabella all'avvio: voluto?

## Lezione nuova

In happy-dom `select.selectedOptions` non si aggiorna quando è React a cambiare la scelta: resta l'opzione di partenza e la prova accusa l'app a torto. Leggere `select.options[select.selectedIndex]`.
