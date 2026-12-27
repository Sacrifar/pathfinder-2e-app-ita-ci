# QA fisso dei percorsi principali

40 righe **sempre uguali**, da rifare a ogni giro (decisione utente 2026-12-14). Ambiente, porte, helper e scala delle gravità: [QA-PLAYBOOK.md](QA-PLAYBOOK.md). Solo report, nessuna correzione.

- **Soglia «finito»:** zero rilievi bloccanti, alti e medi per **due giri di fila**; i bassi e i cosmetici vanno nel registro, a lotti. Per questo QA la soglia sostituisce lo «zero rilievi di ogni gravità» del playbook.
- **Sessioni:** un blocco per sessione (A = 18 righe, B = 16, C = 6). Supera il limite di 8 percorsi del playbook perché le righe sono brevi e fisse.
- **Numeri delle righe:** non si riusano e non si rinumerano. Una riga tolta resta vuota; una nuova prende il primo numero libero in fondo.
- **Esito di una riga:** `OK` / `KO (gravità)` / `NP (motivo)` / `ricetta errata`. Se l'app è giusta e la ricetta no, correggi la ricetta e dillo nel report.
- **Attesi:** vengono dalle regole e dai dati della fixture, non da ciò che l'app mostra oggi. Nessun totale dei dadi fisso: si controlla titolo, formula, modificatore e «dado + modificatore = totale». I tipi di danno sono icone: si leggono da `aria-label`/`title`.

## Copertura

| Area | Righe | A 375 | In EN |
|---|---|---|---|
| Creazione e salvataggio | 01-05, 11-14 | 02, 03, 05, 12 | 02, 05, 12 |
| Salita di livello | 06-10 | 07, 09 | 07, 10 |
| Tiri e incantesimi | 19-24 | 20, 24 | 20, 22, 24 |
| Combattimento | 25-30 | 25, 27, 29 | 27, 29 |
| Stampa | 15-18 | 16 | 16, 17 |
| GM e sessione | 31-40 | 32, 33, 35-39 (giocatore) | 32, 34, 35-39 (giocatore) |

Vista: `1440` = 1440×900, `375` = 375×812 con `mobile:true`. IT/EN = lingua dell'interfaccia.

A 375 le righe usano la scheda «Nuova», quella predefinita: barra Colpi, Azioni, Magia (solo con incantesimi), Stato, Altro (EN Strikes, Actions, Magic, Status, More). Creazione e livelli, Talenti e i «−»/«+» del livello stanno in Altro (EN Creation and levels, Feats). La «Classica», con le linguette, si sceglie dal Menu e qui non si prova.

## Fixture

| Sigla | File in `scripts/qa/fixtures/` |
|---|---|
| **G5** | `qf/QF-guerriero-L5.json`: «QF Guerriero», Guerriero Umano 5, Cotta di Maglia, Scudo d'Acciaio, Spada d'Arme, 15 mo. Creato dalla UI ed esportato. |
| **CH** | `stampa-incantesimi-L9.json`: chierico preparato 9. |
| **MR** | `stampa-molte-righe-L5.json` |

G5 sta in `qf/` perché le fixture alla radice entrano nella foto del danno (`strikeDamageCaratterizzazione.test.ts`): non spostarla. «Semina G5» = `seed()` di `lib.mjs` e apri `/sheet/qf-guerriero-l5`. Ogni riga con fixture parte da un seme nuovo (sessione B: `seed(page, file, {replace:true})`). Il bonus dell'armatura sta salvato nel file e non si ricalcola né all'apertura né cambiando livello: se cambia il formato del personaggio, rigenera G5 dalla UI.

Stampa: «Menu → Stampa / Salva come PDF» apre la vista `/print` in una scheda nuova col dialogo di stampa (chiudilo); le pagine e i testi si controllano lì, o con `PRINT_MODE=route` di `print-pdf.mjs`.

G5 ha scelte volutamente non fatte (lignaggio, talenti di classe, abilità e generali, aumenti di abilità): l'avviso «scelte da fare» è atteso, non è un rilievo. **Al 5° non scegliere il gruppo della Maestria con le Armi da Guerriero**: con le Spade la Spada d'Arme passa da +13 a +15 e le righe sotto non tornano.

Il test `src/utils/qaFissoFixture.test.ts` controlla i numeri di G5: se fallisce, aggiorna fixture e ricette insieme.

Numeri di G5 a riposo (usati sotto): CA 22, PF 78/78, Tempra +13, Riflessi +11, Volontà +10, Percezione +10, Atletica +11, Intimidazione +8, Spada d'Arme +13/+8/+3 e 1d8+4, Pugno +13/+9/+5 e 1d4+4.

## Blocco A: creazione, livello, salvataggio, stampa (senza login)

| Riga | Vista | Stato | Passi dalla UI | Atteso |
|---|---|---|---|---|
| QF-01 | 1440 IT | da zero | Home → Crea personaggio. Stirpe Umano, Background Combattente, Classe Guerriero; abilità di classe Atletica; Aumenti: stirpe For e Cos, background For e Cos, classe For, liberi Des, Cos, Int, Car | For 16, Des 12, Cos 16, Int 12, Sag 10, Car 12; PF 21; CA 14; Tempra +8, Riflessi +6, Volontà +3; Percezione +5; Atletica +6, Intimidazione +4; Pugno +8 |
| QF-02 | 375 EN | da zero | Come QF-01 (Create Character, Human, Warrior, Fighter, Athletics; stessi aumenti), da «Creation and levels»: un PG vuoto si apre lì | Stessi numeri di QF-01; nessun testo italiano; nessuno scorrimento orizzontale |
| QF-03 | 375 IT | PG di QF-01 | Ricarica la pagina; apri Altro → Creazione e livelli, poi Stato | Scelte e numeri identici a QF-01 |
| QF-04 | 1440 IT | PG di QF-01 | Talento di classe del 1° livello → «Carica Improvvisa» | Nome nel piano e nella scheda Talenti; il contatore «scelte da fare» scende di 1 |
| QF-05 | 375 EN | PG di QF-02 | Scegli il talento di classe «Sudden Charge», poi cambialo con «Vicious Swing» | Resta solo «Vicious Swing», nel piano e in More → Feats |
| QF-06 | 1440 IT | PG di QF-04 | «+» fino al 5°; aumenti del 5°: For, Des, Cos, Sag. Non scegliere il gruppo della Maestria con le Armi da Guerriero | For 18, Des 14, Cos 18, Sag 12; PF 78; CA 19; Tempra +13, Riflessi +11, Volontà +10; Percezione +10; Atletica +11, Intimidazione +8 |
| QF-07 | 375 EN | PG di QF-05 | More: «+» dal 1° al 2° | Level 2; HP 34; AC 15; Fort +9, Ref +7, Will +4 |
| QF-08 | 1440 IT | PG di QF-06 | «−» fino al 1°, poi «+» fino al 5° | Talento e aumenti tornano uguali senza rifarli; stessi numeri di QF-06 |
| QF-09 | 375 IT | G5 | Altro: «−» una volta, poi «+» | Al 4°: PF 60/60, CA 21, Tempra +11, Riflessi +9, Volontà +8. Al 5° tornano i numeri di G5 |
| QF-10 | 1440 EN | G5 | «+» fino al 20°, poi «−» fino al 5° | Nessun errore a schermo o in console; al 5° di nuovo CA 22, HP 78/78, Fort +13 |
| QF-11 | 1440 IT | G5 | Menu → Esporta come JSON; elenco personaggi → Importa da file con quel file | File scaricato; una sola copia in più, con gli stessi numeri ed equipaggiamento; l'originale è invariato |
| QF-12 | 375 EN | G5 | Menu → Import from JSON, scegli il file `qf/QF-guerriero-L5.json` | Si apre una copia nuova (due «QF Guerriero» in elenco): AC 22, HP 78, Longsword, Chain Mail, Steel Shield |
| QF-13 | 1440 IT | G5 | Cambia lingua IT → EN → IT | In EN «Longsword», «Athletics», «Warfare Lore»; in IT «Spada d'Arme», «Atletica», «Sapienza (Guerra)»; numeri identici |
| QF-14 | 1440 IT | G5 | Armi → Aggiungi arma → Spada d'Arme → «Compra (1 mo)»; apri Equipaggiamento | In Armi una Spada d'Arme in più (le armi in mano non compaiono in Equipaggiamento); in Equipaggiamento monete 14 mo e Volume 5/14; CA e tiri invariati |
| QF-15 | 1440 IT | G5 | Menu → Stampa / Salva come PDF | 3 pagine (le tre fisse della stampa: la 4ª c'è solo con incantesimi, la 5ª solo con compagni), nessuna vuota; «QF Guerriero», CA 22, PF 78, Tempra +13, Cotta di Maglia, Spada d'Arme +13 |
| QF-16 | 375 EN | G5 | Apri `/sheet/qf-guerriero-l5/print` | Testi inglesi (ARMOR CLASS 22, Fortitude +13); nessuno scorrimento orizzontale; pulsante «Print / Save as PDF» |
| QF-17 | 1440 EN | CH | Menu → Print / Save as PDF | 4 pagine (le tre fisse più quella degli incantesimi), nessuna vuota; DC 24, attacco +14 |
| QF-18 | 1440 IT | MR | Menu → Stampa / Salva come PDF | In pagina 1 il riquadro dei Colpi, che non li contiene tutti, chiude con la riga «+N altri» (N > 0). In ogni riquadro l'ultima riga è intera, dentro il bordo |

## Blocco B: tiri, combattimento, GM senza login

| Riga | Vista | Stato | Passi dalla UI | Atteso |
|---|---|---|---|---|
| QF-19 | 1440 IT | G5 | Armi → dado della Spada d'Arme → Attacco, poi Attacco -5 | Titolo con «Spada d'Arme»; modificatore +13 poi +8; dado + modificatore = totale |
| QF-20 | 375 EN | G5 | Strikes → dado della Longsword → Damage, poi Crit | 1d8+4, tipo tagliente (slashing); il critico mostra «(1d8+4) ×2» e il totale doppio |
| QF-21 | 1440 IT | G5 | Dado accanto ad Atletica | «Prova di Atletica», +11 |
| QF-22 | 1440 EN | G5 | Clic sul valore del tiro salvezza Tempra in testa alla scheda | Titolo con «Fortitude», +13 |
| QF-23 | 1440 IT | CH | Incantesimi: leggi i trucchetti; «Lancia» Benedizione | CD 24, attacco +14; Deformazione del Vuoto 6d4; «Grado incantesimo 1» da 2/3 a 1/3 |
| QF-24 | 375 EN | CH | Magic → Cast «Bless»; poi «Restore All Spell Slots» | Spell Rank 1 da 2/3 a 1/3, poi 3/3 |
| QF-25 | 375 IT | G5 | Stato → Aggiungi condizione → Spaventato; poi «+»; poi «×» (Rimuovi effetto). A 1 il «−» è disattivato | Con 1: CA 21, Tempra +12, Riflessi +10, Volontà +9, Spada d'Arme +12/+7/+2, danno invariato. Con 2: CA 20, Tempra +11, Riflessi +9, Volontà +8, Spada d'Arme +11/+6/+1. Tolta: numeri di G5 |
| QF-26 | 1440 IT | G5 | Difesa → Alzare lo Scudo, poi abbassalo | CA 24 con «Scudo alzato (+2 CA)», poi 22; tiri per colpire invariati |
| QF-27 | 375 EN | G5 | Status → Raise Shield | AC 24, «Shield Raised (+2 AC)»; scudo Hardness 5, HP 20/20 |
| QF-28 | 1440 IT | G5 | Barra PF → PF personalizzati −12 → Applica; ricarica; poi +20 | 66/78, resta dopo la ricarica; poi 78/78 (mai oltre il massimo) |
| QF-29 | 375 EN | G5 | HP bar → Temp HP 5 (Invio); poi custom −8 → Apply | Temp 5; poi HP 75/78 e temp 0 |
| QF-30 | 1440 IT | G5 | Togli 12 PF come in QF-28 → Riposo → Riposo lungo → conferma | Anteprima 66 → 78; dopo il riposo 78/78 |
| QF-31 | 1440 IT | da zero | `/gm/monsters?tab=archive`, cerca «goblin warrior», apri il primo | «Guerriero Goblin», livello -1, CA 16, PF 6, Tempra +5, Riflessi +7, Volontà +3, Affettacani +7 per 1d6 |
| QF-32 | 375 EN | da zero | Come QF-31 | «Goblin Warrior», AC 16, HP 6, +5/+7/+3, Dogslicer +7; nessuno scorrimento orizzontale |
| QF-33 | 375 IT | da zero | `/gm/monsters` → vista «Cerca» → Promemoria | Promemoria del GM aperto, con «Penalità per attacchi multipli» (0, −5, −10) e «Morte e Morente»; si chiude |
| QF-34 | 1440 EN | da zero | `?tab=editor` → Crea mostro; nome «QF Ogre», AC 18, HP 30 → salva; ricarica; elimina | «QF Ogre» resta dopo la ricarica con AC 18 e HP 30; l'eliminazione chiede conferma, poi non c'è più |

## Blocco C: sessione GM (con login)

**Cosa fa l'utente: solo il login**, con due account diversi, nei due pannelli: «Accedi con Google» su `localhost:5181` (GM) e su `localhost:5182` (giocatore). Il QA non chiede e non scrive credenziali. Senza login tutte le righe sono `NP (login non fatto)`.

Regole del blocco:

- GM a 1440 in italiano, giocatore a 375 in inglese.
- Il giocatore importa G5 con «Importa da file» (nuovo id: un id fisso cancellato in passato sparisce dal cloud).
- Dopo un tiro aspetta almeno 15 s e non ricaricare prima che compaia nel registro.
- Non aspettarti «Codice copiato!»: il browser può negare gli appunti. Nessuna riga richiede un terzo account.
- Alla fine elenca nel report i PG «QF …» e la sessione creati; la cancellazione dal cloud la decide il coordinatore.

| Riga | Vista | Stato | Passi dalla UI | Atteso |
|---|---|---|---|---|
| QF-35 | GM 1440 IT, giocatore 375 EN | G5 sul 5182 | GM: `/gm/monsters` → Crea sessione. Giocatore: `/join` → codice → scegli «QF Guerriero» → Join session → apri la scheda | Il giocatore vede «Connected as»; il GM vede il giocatore con «QF Guerriero» |
| QF-36 | come QF-35 | continua | GM: se non c'è già, Archivio creature → «goblin warrior» → «Copia nel mio bestiario». Nel tracker: «Creatura» → «Cerca nel Bestiario» (cerca solo fra le tue creature) «goblin» → aggiungi; iniziativa 10 alla creatura e 20 al giocatore | Ordine uguale sui due schermi: QF Guerriero 20, poi il goblin 10. Il GM (IT) legge «Guerriero Goblin», il giocatore (EN) «Goblin Warrior»; PF 6 e CA 16 sul tracker del GM |
| QF-37 | come QF-35 | continua | GM: «Passa al successivo» finché tocca a QF Guerriero (round 1); da lì premilo ancora due volte; poi «Turno precedente» | Dopo la prima di queste due pressioni: il goblin, round 1; dopo la seconda: QF Guerriero, round 2; il precedente rimette il goblin al round 1. Il giocatore vede lo stesso turno senza ricaricare |
| QF-38 | come QF-35 | continua | GM: condizione Spaventato 1 al giocatore, poi toglila | La condizione compare e sparisce nei due tracker. Sulla scheda del giocatore i numeri non cambiano (le condizioni del tracker sui PG sono informative) |
| QF-39 | come QF-35 | continua | Giocatore: tira l'attacco della Longsword | Nel registro «Tiri della sessione» del GM un tiro di QF Guerriero con Spada d'Arme/Longsword, stesso dado e totale visti dal giocatore, +13 |
| QF-40 | come QF-35 | continua | Ricarica i due schermi; poi GM «Chiudi sessione»; il giocatore tira di nuovo l'attacco | Dopo la ricarica stessi tracker, turno e PF. Dopo la chiusura il giocatore, senza ricaricare, legge «The GM closed the session. You can leave; if the GM reopens it you will see it running again.»; il tiro avvisa che resta sul dispositivo; la scheda resta intatta |

## Riga di HANDOFF per ogni giro

Una sola riga nel Diario di [HANDOFF.md](HANDOFF.md) (max 300 caratteri), scritta dal coordinatore:

```
AAAA-MM-GG hh:mm — QA fisso giro N (<sha>): 40 righe, OK n, KO n (bloccanti/alti/medi/bassi+cosmetici a/b/c/d; preesistenti p, introdotti i), NP n, ricette errate n. Giri puliti di fila: 0|1|2.
```

- **Preesistente:** KO sulla stessa riga nel giro prima, o difetto già in [BUG-REGISTRO.md](BUG-REGISTRO.md) o in «Coda» di HANDOFF.
- **Introdotto:** ogni altro KO.
- **Giro pulito:** nessun KO bloccante, alto o medio.
- Un giro con righe NP (per esempio il blocco C senza login) è incompleto e non conta.
- I rilievi fuori lista si scrivono nel report, una riga l'uno, con la gravità; non entrano nel conto delle 40 righe, ma un fuori lista medio o più alto azzera i giri puliti.
- Queste due regole sono decisione del coordinatore (2026-12-14).
