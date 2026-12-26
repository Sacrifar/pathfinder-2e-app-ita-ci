# Prove automatiche: condizioni e bonus, difesa, risorse e fabbricazione, compagni

## Esito

Fatto. Ramo `claude/test-zone-3b`, da `4670a35bc`. Solo file di prova: nessun file dell'app cambiato, nessun push.

Trovati 5 difetti dell'app, tutti nell'uso normale: nessuno ha bisogno di un guasto di rete.

Una revisione indipendente ha confermato i 5 difetti e trovato quattro gesti che si potevano rompere senza prove rosse: ora sono coperti (sezione «Rinforzo dopo la revisione»).

| Zona | File | Prove |
|---|---|---|
| Condizioni e bonus pronti | `CharacterSheetPage.condizioni.dom.test.tsx` | 19 |
| Bonus scritti a mano, libreria, raccolta | `CharacterSheetPage.bonus.dom.test.tsx` | 27 |
| Scudo, armatura, monete, resistenze | `CharacterSheetPage.difesa.dom.test.tsx` | 14 |
| Risorse e fabbricazione | `CharacterSheetPage.risorseFabbricazione.dom.test.tsx` | 8 |
| Compagni, famiglio, eidolon | `CharacterSheetPage.compagni.dom.test.tsx` | 10 |

## File e comportamento

Le prove aprono la scheda vera, premono i pulsanti e leggono quello che vede il giocatore. Di finto c'è solo la rete. `src/pages/numeriSchedaTestUtils.tsx` è l'aiuto comune dei due file su condizioni e bonus: legge dodici numeri (CA, tiri salvezza, Percezione, due abilità, CD di classe, attacco, danni, Velocità, PF) e contiene quelli di partenza, calcolati a mano.

- **Condizioni e bonus.** Nove condizioni, quattro bonus pronti, quindici bonus scritti a mano (uno per campo o segno), un modello di libreria salvato, applicato, copiato, cambiato ed eliminato, Eroismo e Vitalità Falsa dalla raccolta. I numeri si leggono prima, durante, dopo una ricarica e dopo la rimozione: tolto tutto tornano quelli di partenza, tranne i PF persi con Risucchiato, che per regola non tornano.
- **Difesa.** Scudo alzato e abbassato, rotto a 10 PF, riparato, distrutto, posato e ripreso con il suo danno. Armatura comprata, tolta, riposta e rimessa. Una moneta di rame in meno del prezzo spegne «Compra». Resistenze e immunità tolte una alla volta; resistenza scelta dal background ai livelli 1, 6 e 7.
- **Risorse e fabbricazione.** Spesa fino a zero e recupero fino al massimo, azzeramento al giorno e all'incontro, cestino. Un progetto dal primo giorno alla raccolta, due progetti insieme, formule, oggetti giornalieri dell'Erborista.
- **Compagni.** Danno e cura sul secondo di due, limiti a zero e al massimo, due creature con lo stesso nome, cancellazione di quella giusta, famiglio. Eidolon: quattro aumenti, il quinto spento, uno tolto e sostituito, mezzo punto sopra +4, PF condivisi con l'evocatore.

Regole usate per gli attesi (Player Core, dove non è scritto altro):

- Condizioni con valore: «If you're affected by a condition with a value multiple times, you apply only the highest value».
- Riparare: «You can't Repair a destroyed item».
- Creare: «You must supply raw materials worth at least half the item's Price» e «You always expend at least that amount of raw materials when you Craft successfully».
- Compagno animale: PF di ascendenza, più 6 + Costituzione per livello. Lupo 30 e Orso 32 al 3° livello.
- Bestia Brutale (Secrets of Magic): For 18, Des 14, Cos 16, Int 8, Sag 12, Car 10.

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice dell'app.

### Rinforzo dopo la revisione

Ogni guasto descritto dal revisore ora fa diventare rossa almeno una prova.

| Rilievo | Che cosa si prova ora | Guasto visto |
|---|---|---|
| R1 | Benedizione ed Eroismo insieme: + e - cambiano la durata di uno solo | durata scritta su tutti i bonus |
| R2 | Due modelli in libreria, su CA e Volontà: si applica il secondo e si toglie il secondo applicato | «Applica» sempre il primo; «Rimuovi» sempre il primo |
| R3 | Tre bonus a mano dello stesso tipo (status, oggetto, circostanza): vale il più alto, e tolto lui il secondo | status e oggetto salvati senza tipo |
| R4 | Dopo «Raccogli oggetto» la quantità è 1 | quantità 2 |
| Nota | Il famiglio ferito si cura | il famiglio non si cura |

Restano fuori dal ramo, in `zzZone3bBis.dom.test.tsx`, le prove per quello che l'app deve ancora cambiare: fine dell'incontro (bonus fino a 1 minuto, risorse «Per incontro») e riposo lungo (Spaventato, PF di compagni e famiglio).

## Difetti trovati

Dal più grave. Le prove rosse sono in `zzZone3bDifetti.dom.test.tsx`, fuori dal ramo. Cercati prima in DECISIONI-UTENTE, seguiti-in-attesa e BUG-REGISTRO: non ci sono.

1. **F1, medio: una condizione più grave viene ignorata senza avviso.**
   - Passi: «+Condiz.», Spaventato 1; di nuovo «+Condiz.», Spaventato 3.
   - Atteso: Spaventato 3, CA 11.
   - Ottenuto: la finestra si chiude come se fosse andata, ma resta Spaventato 1, CA 13.
   - `sheetCharacterActions.ts:40`: se la condizione c'è già, `addConditionToCharacter` non fa niente.
2. **F5, medio: fabbricare non costa niente.**
   - Passi: 10 mo, formula della Pozione Guaritrice (Minore), progetto da 4 mo, venti giorni di lavoro, «Raccogli».
   - Atteso: almeno 2 mo di materiali spesi.
   - Ottenuto: la pozione è nello zaino e le monete sono ancora 10.
   - `CraftingPanel.tsx:242` (inizio) e `sheetCharacterActions.ts:129` (raccolta). Il commento lì dice che l'oro è stato speso nei giorni di lavoro, ma nessun passaggio lo toglie e nessun testo lo dice al giocatore.
3. **F4, basso: uno scudo distrutto si ripara.**
   - Passi: scudo a 0 PF, «Distrutto».
   - Atteso: pulsanti di riparazione spenti.
   - Ottenuto: «+5» e «Pieno» sono accesi e lo rimettono a posto. Spegnerli toglie però il modo di annullare un clic sbagliato.
   - `DefensePanel.tsx:451`, `:776` e `:784`.
4. **F2, basso: il modello perde la durata.**
   - Passi: bonus personalizzato con durata 3, «Salva come modello», «Applica».
   - Atteso: la carta dice «3 round», come quando lo stesso modulo si aggiunge direttamente.
   - Ottenuto: nessuna durata.
   - `customBuffLibrary.ts:56`: `applyCustomBuffDef` non copia `duration`, che è salvata nel modello.
5. **F3, basso: resistenze a zero o negative.**
   - Passi: «Aggiungi resistenza», Fuoco, valore 0 oppure -3.
   - Atteso: non si aggiunge, come fa già il modulo dei bonus.
   - Ottenuto: «Fuoco 0» e «Fuoco -3» nell'elenco.
   - `DefensePanel.tsx:507` e `:1002`: il minimo è scritto solo nell'attributo HTML.

Non contato: un progetto cominciato per errore non si può annullare, perché manca il pulsante.

## Comandi eseguiti (con risultato)

- Prove nuove: 73 verdi su 73, ogni file sotto il minuto.
- Difetti, lanciati da fuori dal repo: 6 prove rosse su 6 (F3 ne ha due).
- Con i file vicini, 51 file in due ordini casuali: 579 prove verdi su 579 col seme 31 e col seme 72. Un file vicino, `ResourcesPanel.usiRicordati.dom.test.tsx`, non parte: in questo worktree manca il pacchetto `fast-check`, che è in `package.json`.
- test:guardie: verde, una volta sola, in 838 s (principale 6072, audit 195, isolati 15).
- `check:delegato` con base `4670a35bc`: **rosso solo su `tsc -b`**, verdi gli altri undici controlli (area, eslint, prove dei file cambiati e così via). Le 25 righe di errore stampate sono tutte in file non miei e nascono da `fast-check` che manca. L'elenco può essere tagliato, quindi i tipi dei miei sei file sono stati controllati a parte: nessun errore. Il `tsc -b` intero va confermato in CI.
- Dopo quel giro sono cambiate due righe della prova dei compagni (`.at(-1)` in `.pop()`): rilanciata, 10 verdi su 10.
- Suite completa e suite isolata: non lanciate, vanno in CI.
- Dopo il rinforzo: 78 prove, tutte verdi, ogni file sotto il minuto. Con i file vicini, a gruppi di dieci, 584 verdi su 584 col seme 47 e col seme 83. ESLint pulito, nessun errore di tipo nei miei file. `test:guardie` e `check:delegato` non rilanciati: i numeri sopra sono di prima del rinforzo.

Una regola non rispettata: una corsa delle prove è partita nello stesso secondo di quella di un'altra sessione, perché tutte e due avevano visto il PC libero. Dopo, lo script ricontrolla dopo una pausa casuale.

## Checklist

1. Test rosso prima del fix: sì, con i guasti elencati sotto (qui non ci sono fix).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo nell'app.
3. Nomi inglesi nell'interfaccia italiana: n.a.; le prove leggono i testi italiani.
4. Slug e `_id`: n.a.
5. Livello: sì, background ai livelli 1, 6 e 7 ed eidolon ai livelli 4, 5 e 10; non provato il livello che scende e risale.
6. Righe inerti: in parte, il bonus con condizione compare come spunta e sparisce con lui; il tiro con la spunta accesa non è provato.
7. Dati calcolati non salvati: sì, ogni zona rilegge dopo una ricarica.
8. Desktop e mobile: solo la scheda desktop, vedi «Non verificato».
9. Doppia applicazione: sì, due bonus o due penalità di status non si sommano.
10. Il report dice quello che fa il codice: sì, conteggi presi dall'uscita dei comandi.
11. Regola dal manuale: sì, vedi «File e comportamento».
12. Giro di critica: sì, quattro guasti sfuggiti al primo giro hanno fatto rinforzare due prove (formula tolta, armatura riposta) e trovare una seconda difesa sui PF dei compagni.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, prove vicine più guardie.
15. Tutte le strade dello stesso dato: in parte, i tre modi di mettere un bonus (pronto, a mano, libreria) più la raccolta.
16. Collisioni e doppioni: sì, due creature con lo stesso nome e la stessa specie.

## Test visti rossi prima del fix

I 5 difetti: 6 prove rosse su 6 sul codice del ramo.

Guasti messi solo in memoria, uno per volta: 59, tutti visti. Con i 6 del revisore («Rinforzo dopo la revisione») sono 65.

- **Condizioni e bonus** (16): condizione che non si toglie, che cancella le altre, valore fermo, condizioni concesse perse al risveglio; bonus che non si toglie, tolti tutti insieme, durata ferma; penalità col segno sbagliato, condizione, durata o fonte perse, tipo di resistenza sbagliato, «Aggiungi» sempre acceso; PF temporanei che non scendono; modello che non si toglie o senza effetti.
- **Difesa** (14): scudo che non si abbassa, rotto ma alzato, riparato oltre il massimo, danno ignorato, danno perso posandolo o riponendolo; armatura che non si toglie, gratis, persa riponendola; scudo gratis; resistenze tolte tutte o sostituite, immunità che non si toglie, scelta del background che non cambia.
- **Risorse e fabbricazione** (16): spesa su tutte, recupero al massimo, risorsa che nasce vuota, azzeramento del giorno su tutte, dell'incontro spento, cestino sbagliato, creata annullando, massimo a zero; formula sbagliata tolta, giorno che vale doppio, giorni non contati, lavoro su tutti i progetti, progetto raccolto che resta, costo sbagliato, «Inizia» sempre acceso, oggetto giornaliero tolto per intero.
- **Compagni** (13): cancellato il primo, feriti tutti, ferito il primo, senza massimo, senza minimo, aggiunta che sostituisce, famiglio che non si ferisce, «Aggiungi» sempre acceso; quinto aumento acceso, aumento che non si toglie, riga di livello sbagliata, punto intero sopra +4, PF dell'eidolon fermi.

I limiti dei PF dei compagni hanno due difese, il pulsante (`PetsPanel.tsx:173`) e la lettura (`companionHp.ts:10`): le prove diventano rosse solo se mancano tutte e due.

## Da ricontrollare nel browser

Niente.

## Non verificato

- La scheda mobile.
- Il totale di un tiro con la spunta di un bonus condizionato accesa: si controlla che la spunta ci sia, si accenda e sparisca.
- La durata che scende con «Fine turno» e gli azzeramenti delle risorse con «Riposo» e «Fine incontro».
- Il compagno animale concesso dalla classe, che ha una carta sua.

## Decisioni richieste

Nessuna aperta. Decise dal coordinatore:

- F5: metà del prezzo in materiali all'inizio, il resto si paga o lo copre il lavoro.
- F4: i pulsanti di riparazione restano accesi anche su uno scudo distrutto, per correggere un clic sbagliato. Non è più un difetto da correggere.

## Lezione nuova

- Una prova che sta fuori dal repo si lancia senza copiarla dentro: una configurazione di vitest con `include` sulla cartella esterna e un plugin `resolveId` che fa partire i suoi import relativi da `src/pages`.
- «Il PC è libero» visto da due sessioni nello stesso momento le fa partire insieme: dopo il primo controllo serve una pausa casuale e un secondo controllo.
