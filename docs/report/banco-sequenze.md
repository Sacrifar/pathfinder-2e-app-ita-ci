# Banco, passo 3: sequenze con i comandi veri

## Esito

Completo: le sette famiglie del brief e le sequenze a sorte. Ramo `claude/banco-sequenze` da `cc2509d85`, nessun push. Nessuna correzione all'app.

**Errori veri trovati: due.** I loro scenari restano rossi, senza eccezioni: finché l'app non è corretta il gruppo `sequenze` è rosso in due parti su sei (rogue-01 al 6° e bard-01 al 5°).

### Errori veri

| # | errore | gravità | probabilità nel gioco normale | caso minimo |
|---|---|---|---|---|
| 1 | Lo scudo alzato resta alzato dopo l'inizio del turno: +2 alla CA che non finisce più | media: CA sbagliata per tutto il combattimento, senza avviso | alta per chi usa lo scudo e i pulsanti del turno | Difesa: imbraccia lo Scudo d'acciaio, «Alza scudo»; «Fine turno», «Inizio turno». La CA resta 23 e deve tornare 21 (rogue-01 al 6°); 21 invece di 19 (bard-01 al 5°) |
| 2 | Il Bastone semplice non si trova nel catalogo delle armi, nemmeno scrivendo il suo nome intero | media: un'arma comune non si può aggiungere da lì | alta per chi vuole un bastone (incantatori) | Armi, aggiungi arma, cerca «Bastone» (o «Staff»): la riga con quel nome non compare |

1. Regola: chi Alza lo Scudo ha il bonus fino all'inizio del proprio turno dopo (PC p. 419, r. 32248-32253). Nel codice `applyTurnStartEffects` (`src/utils/turnEffects.ts`) non tocca `shieldState.raised`; lo abbassano solo il riposo, il cambio di scudo e la rottura. Letto nel codice, non provato: neppure «Fine incontro» lo abbassa. In `DECISIONI-UTENTE.md` non c'è una scelta contraria; B914 riguardava solo il mattino.
2. `WeaponsPanel.tsx` taglia l'elenco ai primi 50 risultati senza mettere davanti il nome uguale a quello cercato. Per «staff» le voci con la parola nel nome o nei tratti sono 186 e il bastone è l'88ª; col filtro «semplici» è l'82ª di 178.

## File e comportamento

- `src/certificazione/strati/sequenze.ts`: la guida. Monta la `App` intera e fa solo ciò che farebbe chi gioca: clic e campi, mai le funzioni che cambiano il personaggio. Legge i valori mostrati.
- `src/certificazione/strati/sequenzeAtteso.ts`: l'atteso, uno stato tenuto con le regole del manuale. Parte dai valori che l'oracolo ricalcola da solo, anche a un altro livello o con altro addosso, e non legge mai l'app.
- `src/certificazione/strati/sequenzeScenari.ts`: famiglie 1-3 e il giocatore di scenari. Dopo ogni passo si confrontano tutti i numeri (CA, PF, tiri salvezza, Percezione, CD di classe, abilità, attacco, dadi e danno dei Colpi, penalità per attacchi multipli), le condizioni, quelle portate, i bonus con la durata e gli effetti. Dove tutto si spegne si confronta anche il testo della scheda con quello di partenza.
- `src/certificazione/strati/sequenzeGiornata.ts`: famiglie 4-7 e sequenze a sorte. Dove serve si leggono dopo ogni passo anche slot, punti focalizzazione, risorse, zaino e stato dello scudo.
- `src/certificazione/strati/sequenze.cert.test.ts`: la prova sui personaggi e le prove con l'errore inserito.
- `scripts/giro-banco/matrice.mjs`, `prove.json`, `finale.test.mjs`: gruppo nuovo `sequenze`, 6 parti, una per riga di `PARTITE`.

| famiglia | scenari |
|---|---|
| 1. effetti | 6 |
| 2. condizioni | 7 |
| 3. PF e difese | 8 |
| 4. risorse: slot, punti focalizzazione, usi al giorno e per incontro, frecce e pozioni, Curare Ferite | 5 |
| 5. durate: round, fine turno, fine incontro, notte | 5 |
| 6. equipaggiamento: armatura, una e due mani, riporre, scudo alzato e rotto, oggetti investiti | 6 |
| 7. livello su e giù, ricarica della pagina | 5 |
| a sorte, semi fissi | 16 (8 per personaggio) |

Una sequenza a sorte ha 9 gesti (bonus, condizioni, danno, cura, livello, ricarica), poi si spegne tutto in ordine sparso. Oltre ai numeri a ogni passo valgono due proprietà: alla fine la scheda è quella di partenza, parola per parola, e una ricarica non cambia niente.

`CERT_SEQUENZE_PG` (per esempio `rogue-01@6`) e `CERT_SEQUENZE` restringono a mano personaggi e scenari.

### Valori attesi nuovi, da controllare (Codex)

Player Core, righe del .txt.

| regola | valore atteso | fonte |
|---|---|---|
| bonus dello stesso tipo | vale il più alto; quelli senza tipo si sommano; bonus e penalità dello stesso tipo valgono entrambi | p. 10 e 400-401, r. 612-618 |
| PF temporanei | si perdono per primi, una fonte sola, la cura non li tocca, finiscono con l'effetto che li dà | p. 410, r. 31530-31546 |
| Morente preso da Ferito | si aggiunge il valore di Ferito solo quando si diventa Morente | p. 411-412, r. 31620-31720; `conditions/dying.json`, `wounded.json` |
| Morente tolto | Ferito +1; a 0 PF resta Privo di Sensi; chi si sveglia resta Prono | come sopra; `unconscious.json` |
| morte | Morente 4, meno il valore di Condannato | p. 411; `doomed.json` |
| Risucchiato | livello × aumento, dai PF attuali e massimi; quando scende i PF persi non tornano | p. 443, r. 33996-34012 |
| stessa condizione due volte | vale una volta, al valore più alto | p. 442 |
| resistenze dello stesso tipo | vale la più alta | p. 408, r. 31415 |
| Eroismo di rango 6 | +2 di stato ad attacchi, Percezione, tiri salvezza, abilità | `heroism.json` |
| Mutageno del colosso minore | +1 di oggetto a Tempra, 5 PF temporanei, −2 a Volontà e Percezione | `juggernaut-mutagen-lesser.json` |
| Mutageno dell'energia minore, fuoco | resistenza 5 al fuoco, debolezza 5 ad acido, freddo, elettricità | `energy-mutagen-lesser.json` |
| slot del Bardo | 3 per rango, 2 per il rango appena arrivato, 1 di 10° dal 19° | p. 97, r. 7742-7775 |
| punti focalizzazione | massimo uno per incantesimo di focalizzazione che non è un trucchetto, fino a 3; Rifocalizzare ne rende 1 | p. 298, r. 22836-22848 |
| inizio del turno | le durate in round calano di 1, a 0 l'effetto finisce | p. 435, r. 33452-33475 |
| fine del turno | Spaventato cala di 1 | p. 436, r. 33490-33515 |
| riposo | PF pari a Cos (minimo 1) × livello; tornano slot, punti focalizzazione e usi al giorno; Risucchiato e Condannato −1, Affaticato finisce | p. 439, r. 33755-33775; Condannato p. 412, r. 31697 |
| Recupero Rapido (bard-01 e rogue-01) | PF del riposo raddoppiati, Risucchiato −2 | `feats/general/level-1/fast-recovery.json` |
| Curare Ferite, CD 15 riuscita | 2d8 PF, Ferito finisce | p. 242; `actions/treat-wounds.json` |
| frecce | confezione da 10; la notte non le rende | `arrows.json` |
| bonus di oggetto alla CA | quello dell'armatura e un altro bonus di oggetto non si sommano, vale il più alto | p. 10 e 271 |
| Corpetto di cuoio, Giaco di maglia | +1 con Des massima 4; +2 con Des massima 3 | `leather-armor.json`, `chain-shirt.json` |
| Spada bastarda | d8 a una mano, d12 a due | `bastard-sword.json`; p. 283 |
| Scudo d'acciaio | +2 di circostanza da alzato, 20 PF, soglia 10 | p. 274; `steel-shield.json` |
| Colpo di scudo | arma da guerra, 1d4 contundenti | p. 274 e 278, r. 21093 e 21414 |
| scudo rotto | con PF pari o sotto la soglia; smette di essere alzato e, riparato, non si rialza da solo | p. 269, r. 20721-20728 |
| Bracciale dello slancio, Stivali elfici | +1 di oggetto ad Acrobazia se investiti; insieme valgono uno | `bracelet-of-dashing.json`, `boots-of-elvenkind.json` |

Due punti in cui il manuale non decide da solo:

- Soglia di rottura: la regola a p. 269 dice «pari o sotto», la voce della condizione a p. 270 (r. 20760) dice solo «sotto». Vale la prima, ed è ciò che fa l'app.
- Risucchiato che cala nella stessa notte della cura: non è detto se la cura si ferma al massimo di prima o a quello di dopo. Lo scenario usa un danno per cui i due modi danno lo stesso numero, quindi quel caso non è giudicato.

## Comandi eseguiti

- `eslint` sui file di `strati/sequenze*.ts`: verde. `scripts/giro-banco` è escluso dalle regole di lint del progetto.
- `tsc -b`: 0 errori (dentro `check:delegato`).
- `sequenze.cert.test.ts`, prove con l'errore inserito: 10 verdi.
- `sequenze.cert.test.ts`, personaggi: vedi sotto.
- `node --test scripts/giro-banco/*.test.mjs`: 170 verdi su 170.
- `npm run test:guardie`: verde, 100 file, 6233 prove (33 saltate).
- `npm run check:delegato`: «ESITO: VERDE, NON lanciate: 1 del banco». È `sequenze.cert.test.ts`, lanciata a mano sui personaggi come sotto.

### Prove sui personaggi

| personaggio | scenari | passi | comandi | scenari rossi | secondi |
|---|---|---|---|---|---|
| rogue-01 5° it, famiglie 1-3 | 21 | 137 | 323 | 0 | 64 |
| bard-01 1° it, famiglie 1-3 | 21 | 137 | 323 | 0 | 29 |
| rogue-04 20° en, famiglie 1-3 e Curare Ferite | 22 | 141 | 335 | 0 | 71 |
| bard-04 13° en, famiglie 1-3 | 21 | 137 | 323 | 0 | 63 |
| rogue-01 6° it, famiglie 4-7 e a sorte | 25 | 251 | 559 | 2 (errori 1 e 2) | 107 |
| bard-01 5° en, famiglie 4-7 e a sorte | 28 | 268 | 642 | 2 (errori 1 e 2) | 95 |

Ogni parte sta sotto i due minuti più l'avvio, e le parti girano insieme: il giro in CI non si allunga in modo sensibile. Il tempo in CI non è misurato.

## Checklist

1. Test rosso prima del fix: sì, vedi la sezione sotto (qui non ci sono correzioni: ogni famiglia ha il suo errore inserito).
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app. Le sequenze girano in italiano e in inglese.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a., nessun rilevatore.
5. Livello: personaggi al 1°, 5°, 6°, 13° e 20°; il cambio di livello è la famiglia 7.
6. Righe inerti: n.a.
7. Dati calcolati non salvati: la ricarica della pagina confronta il testo intero della scheda.
8. Desktop e mobile: solo desktop a 1440; la vista da telefono non è provata.
9. Doppia applicazione: è ciò che cercano le famiglie 1, 3, 6 e 7.
10. Il report dice quello che fa il codice: sì, scenari e passi sono quelli stampati dalla prova.
11. Regola dal manuale: sì, tabella sopra con pagina e riga; il testo del manuale non è copiato.
12. Giro di critica: sì. Tre attesi erano sbagliati e l'app aveva ragione: mancavano Recupero Rapido, il colpo di scudo e il bonus di oggetto dell'armatura che non si somma. Corretti con la fonte, non copiando il numero mostrato.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, prove di registro e matrice del giro.
15. Tutte le strade dello stesso dato: la vista legge testata, colonna di combattimento, carte attive, scheda delle armi, Difesa, Incantesimi, Risorse e zaino.
16. Collisioni e doppioni: una condizione mostrata due volte è un errore della lettura.

Altri lettori controllati: nessun valore dell'app cambia.

## Test visti rossi prima del fix

Nessuna correzione. Errori inseriti in `sequenze.cert.test.ts`, ognuno rosso nel passo giusto e verde senza:

- minimo effetti: due bonus dello stesso tipo che si sommano sono rossi al secondo passo
- minimo effetti: un bonus che resta dopo averlo spento è rosso
- minimo condizioni: Morente tolto senza dare Ferito è rosso
- minimo PF e difese: il danno che salta i PF temporanei è rosso
- minimo risorse: un uso per incontro che non torna a fine incontro è rosso
- minimo durate: un bonus a round che non cala a inizio turno è rosso
- minimo equipaggiamento: uno scudo rotto che torna alzato appena riparato è rosso
- minimo livello e ricarica: i PF temporanei persi ricaricando sono rossi
- minimo a sorte: un bonus raddoppiato dalla ricarica è rosso
- minimo: un pezzo di testo rimasto a effetti spenti è rosso anche se i numeri tornano

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: nessuna schermata è cambiata.

## Non verificato

- Il giro intero in CI: lo lancia il coordinatore.
- La vista da telefono (375).
- I numeri che l'oracolo non sa ricalcolare (le abilità dei due personaggi di alto livello, le Sapienze di bard-01): con un bonus di tipo addosso non si giudicano, e la prova li elenca con `NON GIUDICATA`.
- I PF attuali a un livello diverso da quello di partenza: si controlla solo che non superino il massimo; tornati al livello di partenza devono essere quelli di prima.
- Il cambio di livello provato con il solo giù e poi su. Salire oltre il livello di partenza chiederebbe di fare le scelte del livello nuovo.
- L'errore inserito della famiglia 7 riguarda la ricarica, non il cambio di livello.
- Le munizioni si contano dallo zaino con − e +: il Colpo a distanza che ne consuma una non è provato.
- A 0 PF l'app non mette Morente da sola: le sequenze lo mettono a mano. Non è contato come errore.
- Le debolezze si provano solo da un effetto della libreria.

## Decisioni richieste

Nessuna.

## Lezione nuova

Un errore inserito con una spia va provato rosso prima di fidarsene: la spia non agisce sulle chiamate interne allo stesso modulo (`isShieldRaised` usa il `cannotRaiseHeldShield` vero) e `getBuffBonus` esiste ma la CA passa da `combineSelectedBuffs`.
