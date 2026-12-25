# Prove automatiche: doni della sessione, vendita divisa, rune delle armi

## Esito

Fatto. Ramo `claude/test-zone-1` da `claude/contratti-unione`, un commit per zona, nessun push. 45 prove verdi, tre difetti dell'app trovati (tutti nella vendita divisa) e non corretti.

| Zona | Commit | Prove |
|---|---|---|
| Doni della sessione (più gli aiuti) | `a05373d9e` | 10 |
| Vendita divisa | `eb4654f37` | 11 |
| Rune e campi manuali delle armi | `12106a274` | 24 |

## File e comportamento

Nessun file dell'app è cambiato. File nuovi:

- `src/services/firestoreFintoTestUtils.ts`: Firestore finto in memoria. `gmSession.ts` resta quello vero. Il server può rifiutare, scrivere senza rispondere o restare appeso.
- `src/pages/schedaVeraTestUtils.tsx`: monta la scheda vera con la coda della sessione accanto. `riapri()` rilegge tutto da localStorage, come una ricarica della pagina.
- `SessionQueue.doni.dom.test.tsx`: oggetto, monete ed effetto; avviso e sua chiusura; conferma rifiutata una e più volte, anche con una ricarica in mezzo; stesso dono rimandato dal GM; archivio del browser pieno.
- `GearSellSection.divisa.dom.test.tsx`: quantità parziali, «Tutti», «Prezzo pieno», «Svuota»; 125 mr in tre (41 + 41 + 43) e in due; compagno scollegato; quota sotto 1 mr; invio rifiutato, riuscito senza risposta, appeso; seconda vendita.
- `WeaponOptionsModal.rune.dom.test.tsx`: acquisto e potenziamento di rune, posti per le rune di proprietà, un mr in meno del dovuto, monete contate, «Annulla», «Salva senza pagare», due copie uguali. Poi una prova per ogni campo manuale: salvato, riletto dopo la ricarica, riaperto, svuotato.

Regole usate per gli attesi:

- Player Core: un oggetto si vende a metà del Prezzo; arma Grande in mano a un Medio: Prezzo e Volume doppi, maldestro 1, nessun altro vantaggio (p. 270).
- Prezzi e dadi delle rune dai dati di Foundry: potenziamento +1 35 mo e +2 935 mo, poderosa 65 mo e superiore 1065 mo, infuocata e gelida 500 mo («deals an additional 1d6 fire damage on a successful Strike»).
- GM Core: potenziare una runa costa la differenza di Prezzo.

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice.

## Difetti trovati

Le prove con l'atteso giusto stanno fuori dal ramo, in `confronto/zzZone1.dom.test.tsx` dello scratchpad del coordinatore: 7 prove, tutte rosse oggi. Per lanciarle si copia il file in `src/components/desktop/`.

Situazione comune: Valeros vende 2 spade e una corda (125 mr) in cassa comune con Kyra e Merisiel. Quote giuste: 41, 41 e 43.

**1. Dopo una conferma persa, cambiare la divisione paga due volte i compagni.** [GearSellSection.tsx:174](../../src/components/desktop/GearSellSection.tsx)
- Passi: «Vendi»; le monete arrivano ai compagni ma la risposta del server si perde. La scheda dice «Non è stato venduto né pagato nulla». Poi Merisiel si scollega, oppure si toglie la sua spunta, oppure si sceglie di tenere tutto per sé. Di nuovo «Vendi».
- Atteso: 125 mr in tutto. Ottenuto: 207 mr.
- Causa: l'identificativo della vendita dipende dalle quote. Se cambiano, la seconda vendita ne prende uno nuovo; la vendita da soli non guarda nemmeno se c'è un invio in sospeso. Anche il messaggio promette più di quanto la scheda sappia.

**2. Dopo una conferma persa, cambiare scheda o ricaricare paga due volte i compagni.** [GearSellSection.tsx:82](../../src/components/desktop/GearSellSection.tsx)
- Passi: come sopra fino al messaggio di errore; poi si apre la scheda Armi e si torna, oppure si ricarica la pagina. Si ricompone la stessa vendita.
- Atteso: 125 mr. Ottenuto: 207 mr.
- Causa: l'identificativo vive solo nella memoria del pannello, che si smonta quando si cambia scheda.

**3. Una vendita che finisce mentre si è in un'altra scheda cancella quello che è successo nel frattempo.** [GearSellSection.tsx:194](../../src/components/desktop/GearSellSection.tsx)
- Passi: «Vendi» con la rete lenta (l'attesa può durare fino a 20 secondi); si apre la scheda Armi; il GM manda 5 mo, che arrivano. La vendita si conclude.
- Atteso: 5 mo del GM più 43 mr. Ottenuto: solo 43 mr. Il dono è già stato tolto dal server, quindi è perso.
- Stesso difetto con un'arma eliminata durante l'attesa: ricompare.
- Causa: a pannello smontato `characterRef` resta fermo al personaggio di prima, e la vendita salva quella copia vecchia.

## Comandi eseguiti (con risultato)

- `npx vitest run` sui tre file nuovi: 45 su 45, 51 s in tutto; il più lento 26 s di prove.
- `npx eslint` sui cinque file nuovi: pulito.
- Stessi file con i guasti accesi uno per volta: 75 esecuzioni, 72 rosse come voluto, 3 verdi spiegate sotto (52 s). Quelli dei doni sono stati ripetuti dopo la correzione della prova dei due doni: 18 esecuzioni, 17 rosse e la stessa verde. Lì ho tolto «ricevuta ignorata» sui due doni, che ora gira a vuoto fino al tempo limite; la coprono altre tre prove.
- 27 file di prove vicini (sessione, doni, vendita, modale delle armi, pagina della scheda) in un solo processo: 252 verdi su 253, 93 s. La rossa c'era già senza i miei file, vedi «Lezione nuova».
- test:guardie: verde in 568 s (6072 + 195 + 14 prove), ripetuto sullo stato finale delle prove. Il primo giro era rosso su `storageWritesScan.test.ts`: gli aiuti scrivevano la sessione direttamente in localStorage; ora passano dallo slot.- `SessionQueue.gameData` e poi `sessionGiftDelivery` nello stesso processo: prima 1 rossa su 15, dopo il ritocco tutte verdi (con `sessionGiftOldSheet`, 26 su 26).
- `npm run check:delegato -- --base claude/contratti-unione --allow …`: verde, ripetuto dopo il ritocco.

## Checklist

1. Test rosso prima del fix: sì, con i guasti elencati sotto (qui non ci sono fix).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo nell'app.
3. Nomi inglesi nell'interfaccia italiana: n.a.; le prove leggono i testi italiani.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: solo la scheda desktop, vedi «Non verificato».
9. Doppia applicazione: sì per i doni e per le monete.
10. Il report dice quello che fa il codice: sì, conteggi presi dall'uscita dei comandi.
11. Regola dal manuale: sì, vedi «File e comportamento».
12. Giro di critica: sì; ha portato a leggere la CA dell'arma Grande anche prima della ricarica.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, prove vicine più guardie.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

54 guasti messi da me in una copia dei file dell'app fuori dal repo, ciascuno provato contro le prove del suo gesto: 52 fanno diventare rossa almeno una prova.

- **Doni** (12): dono impugnato, quantità persa, monete sostituite invece che sommate, effetto non acceso, avviso mancante, X che non chiude, ricevuta ignorata, dono non cancellato dal server, mai riprovato, errore muto, errore che resta, archivio pieno ma confermato.
- **Vendita** (11): venduta tutta la pila, «Prezzo pieno» ignorato, «Svuota» che vende, resto perso, spunta ignorata, quota zero inviata, venduto anche se l'invio fallisce, identificativo nuovo a ogni tentativo, identificativo mai rinnovato, doppio clic (due varianti).
- **Rune** (12): runa gratis, prezzo intero invece della differenza (potenziamento e poderosa), «Compra» sempre acceso, una moneta in più richiesta, «Annulla» che salva, «Salva senza pagare» che paga, runa su tutte le copie, potenziamento perso, runa di proprietà persa, posti illimitati, ricalcolo saltato.
- **Campi** (19): ognuno dei 14 campi perso al salvataggio, campo non riletto, campo che non si svuota, campi cancellati dall'acquisto di una runa, spunta della runa persa, rune perse riponendo l'arma.

Guasti che da soli non bastano, perché l'app ha una seconda protezione:

- Doppio clic senza il blocco interno: il pulsante è comunque spento. Tolti entrambi, la prova diventa rossa.
- Ricalcolo saltato dopo l'acquisto: la pagina ricalcola comunque a ogni modifica.
- Ricevuta ignorata, nel solo caso dell'effetto: un effetto uguale già attivo non si raddoppia. Con oggetti e monete lo stesso guasto è rosso.

## Da ricontrollare nel browser

Niente.

## Non verificato

- Le regole di accesso di Firestore e la rete vera: il server è finto per regola dell'incarico.
- La scheda mobile.
- Il tiro dei dadi: le prove leggono attacco e danni sulla carta, non la finestra dei dadi (compreso il danno persistente dell'infuocata al critico).
- I materiali speciali nel modale delle armi, fuori dall'incarico.
- «Arma improvvisata»: provata col magus del Maelstrom Resurgente, dove la spunta ha effetto. Il -2 non applicato alle altre armi è dichiarato nel suggerimento del campo, quindi non l'ho contato come difetto.
- Gli oggetti diminuiti a mano nello zaino durante un invio appeso.

## Decisioni richieste

Nessuna.

## Lezione nuova

Difetto preesistente delle prove, corretto con un commit a parte su richiesta del coordinatore: `src/services/sessionGiftDelivery.test.ts` diventava rossa se nello stesso processo girava prima `src/components/desktop/SessionQueue.gameData.test.tsx`. Quest'ultima sostituisce `data/effectLibrary` con una versione che ha solo `effectNameIt`, ma lasciava veri `TacticSignalNotices` e `utils/inventoryData`: questi caricavano `utils/effectActivation.ts`, che restava in memoria legato alla versione finta («No "getEffectById" export»). Ora anche quei due sono sostituiti.

Una mia prova aveva un difetto simile, trovato da `check:delegato` e corretto: «due doni in coda» era rossa se il file girava per primo nel suo processo. Contava su una sola conferma rifiutata, ma la scheda ritenta da sola e a volte l'errore spariva prima della lettura. Ora il server finto rifiuta quel dono finché la prova non lo accetta (`rete.rifiuta` / `rete.accetta`). Verificata con il file da solo, a due e a tre processi, e ogni prova dei doni lanciata da sola.

Regola: `src/testSetup.ts` rilegge componenti e servizi fra un file e l'altro, non le utils. Chi sostituisce un modulo di `data/` o `utils/` deve sostituire anche gli import che caricano utils vere legate a quello.
