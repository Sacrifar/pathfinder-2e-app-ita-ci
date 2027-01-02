# QA 28, blocco 7: con login (G1-G19)

Commit `88f0fb8ed722a56623c81626a1f9bc0c53261412`, ramo `claude/qa-28-login`. GM su 5181, giocatore su 5182, due account di prova diversi, browser integrato. Viewport emulati 1440×900 e 375×812.

Esiti: 15 OK, 1 DIF (G19), 3 NP (G11, G12, G17), 0 ricette errate.

## Righe

| Riga | Dove | Esito | Osservato |
|---|---|---|---|
| G1 | GM 1440 IT, giocatore 375 EN | OK | Tavolo con due combattenti, tiro d'iniziativa, ordine a mano, una carta dei critici, 3 mo non ancora ritirate. Avviso «Sessione … eliminata.», nessuna sessione recente; giocatore «The session was deleted: you are no longer connected.»; personaggio identico |
| G2 | GM 375 IT, giocatore 1440 IT | OK | Annulla: tutti i conteggi del tavolo uguali. Poi stesso avviso sulla scheda. Testata e conferma: 375 px su 375 |
| G3 | GM 1440 IT | OK | «Usa codice» riempie il campo, «Sessione … eliminata.», campo svuotato, niente sessione recente. Il giocatore col vecchio codice non entra (messaggio generico: vedi Fuori lista) |
| G4 | GM 1440 EN | OK | Rete della pagina staccata appena il server ha segnato l'eliminazione. «This session is being deleted: it cannot be reopened…», nessun «Reopen»; dopo 20 s «The server has not confirmed the deletion yet…». Ricaricata la pagina (la rete torna con la ricarica), «Resume deletion» riesce |
| G5 | GM 1440 IT | OK | Con la rete staccata da 8 s: messaggio atteso dopo 0,6 s, tavolo uguale a schermo e sul server. Staccando nello stesso istante della conferma, dopo 20,1 s arriva invece «Il server non ha ancora confermato l'eliminazione…»; tavolo comunque intatto |
| G6 | 1440 IT, 375 IT | OK | I due messaggi attesi, a entrambe le larghezze. Tavolo senza GM: nessun «Elimina sessione» a 1440 e a 375 |
| G7 | 1440 IT | OK | Secondo dispositivo simulato: seconda scheda con archivio locale isolato (stesso account e stessa cache di Firestore). Passa per «in eliminazione» (1 s) e arriva a «La sessione è stata eliminata: non sei più collegato.», nessun rosso |
| G8 | Giocatore 1440 IT, compagno 375 IT | OK | Tavolo senza GM: chi è GM non può accettare, quindi il compagno era il secondo account. Voci: le tre attese. «Sostituisce Inno di Coraggio». Compagno: CA 20→21, Tempra +11→+12, Riflessi +12→+13, Volontà +11→+12, «Resistenza: Fisico 1» |
| G9 | Giocatore 375 IT | OK | Ritirata l'offerta il compagno torna a CA 20, +11/+12/+11. Bardo di 10°: durate 1, 3, 4; con 4 «4 round rimasti» e «Ritira», l'offerta arriva al compagno e sparisce col ritiro |
| G10 | 1440 e 375 IT | OK | Al 3° restano Inno di Coraggio e Benedizione, modulo chiuso. A 375 il modulo si chiude già passando ad «Altro», dove si cambia il livello |
| G11 | 1440 IT, 375 IT | NP | Quote 16/16/18 non provabili: servono tre personaggi collegati, cioè tre account (uno per membro), e gli accessi sono due. Provato con un compagno, a entrambe le larghezze: 50 mr in tutto, 25 al compagno e 25 al venditore, una sola spada tolta |
| G12 | 1440 IT, 375 IT | NP | Quote 16/16/18: come G11. Con un compagno, a entrambe le larghezze: «Vendita in sospeso», spada ×1, quote leggibili; dopo «Riprova» (0,8 s e 1,0 s) 50 mr, una spada tolta, una sola quota arrivata. Regge anche alla ricarica della pagina a vendita sospesa |
| G13 | 1440 IT, 375 IT | OK | Con un compagno invece di due. «Non sei più nella sessione. Nessun oggetto venduto…», spada in lista, monete invariate |
| G14 | 1440 IT | OK | Partenza con un compagno invece di due. L'avviso atteso compare da solo al cambio di tavolo e la scelta torna su «Solo io»; scegliendo Cassa comune, 25 mr per ciascuno |
| G15 | GM 1440 e 375 IT | OK | Dopo i tre passaggi: Valeros round 1, Goblin round 2, Kyra round 2. Righe leggibili a 375 |
| G16 | GM 1440 IT, 375 IT | OK | Spaventato 2→1 a ogni fine turno, dalla pagina del GM e dalla scheda (a 375 il comando è nel pannello in fondo a «Colpi»). Promemoria con «Tira 1d6», «Prova semplice CD 15», «Aiuto adatto (CD 10)»; spinge in basso la lista, non copre niente. Impaginazione del pannello sulla scheda: vedi Fuori lista |
| G17 | GM 1440 IT, 375 IT | NP | «Due membri» non provabile: un solo account giocatore oltre al GM. Provato con un membro: 3 mo a 1440 e 3 mo a 375, registro 3 e poi 6 mo, monete arrivate una volta sola (15→18→21 mo). Seconda scheda del GM: «Invio in corso in un'altra scheda del browser…», poi campo svuotato anche se aveva già scritto lo stesso importo; niente seconda proposta |
| G18 | Giocatore 1440 e 375 IT | OK | «Hai un invito per un altro tavolo (FF001122). Per usarlo, disconnettiti prima da questo tavolo.» Dopo «Disconnetti» il campo contiene FF001122, nessun ingresso |
| G19 | 1440 IT, 375 IT | DIF | L'uscita è bloccata e i dati restano, ma l'avviso non nomina il personaggio e mancano «Esporta i personaggi» ed «Esci senza salvare». Vedi sotto |

## DIF

### G19: con la modifica ancora in volo l'avviso di uscita è generico

- **Passi** (ripetuti da capo a 1440 e a 375, IT): scheda di «QA28 Guerriero», rete della pagina staccata, livello cambiato, 4 s di attesa, Menu → Esci → Esci.
- **Atteso**: l'avviso nomina il personaggio; «Annulla», «Esporta i personaggi», «Esci senza salvare».
- **Osservato**: dopo 10,1 s «Salvataggio nel cloud non riuscito: logout annullato, i dati locali sono intatti. Riprova.», con i soli «Annulla» ed «Esci». Nessuna modifica persa: tornata la rete, il salvataggio si completa.
- **Quando compare l'avviso atteso**: se la modifica è in coda ma non in volo in quella scheda. Provato da una seconda scheda dello stesso account, con la rete staccata: subito «Uscita annullata. Le ultime modifiche a QA28 Guerriero sono solo su questo dispositivo…» con «Annulla», «Esporta i personaggi», «Esci senza salvare», «Esci». Leggibile e raggiungibile a 1440 e a 375, pulsanti da 44 px.
- **Punto probabile**: `assertNoUnsettledCloudSave` in `src/services/firebaseSync.ts:145`. Il primo ramo (salvataggi in volo) lancia `LogoutCloudSaveError` senza nomi; `useLogoutConfirm.tsx` mostra nomi e pulsanti solo se `retryable` o `divergent` non sono vuoti.
- **Da decidere**: il blocco con un salvataggio in volo è voluto (B643), ma non ho trovato una decisione che escluda nome ed esportazione in questo caso. Se è voluto, è da correggere la ricetta.

## Fuori lista

Viste durante il giro, non indagate.

1. `/join` a 375: il pulsante «Sei il Game Master? Crea una sessione o rientra come GM» non va a capo; pagina larga 510 px in IT e 520 in EN, testo tagliato.
2. Creando un tavolo senza GM compare «Il GM ti ha rimosso dalla sessione.» pur restando collegati: 2 volte su 2, con entrambi gli account. In console «Session character update failed Missing or insufficient permissions.»
3. Pannello iniziativa sulla scheda del GM a 375: «Minimizza» copre «Svuota iniziativa» per 35 px dei suoi 44; il titolo e «Round 6» vanno a capo a metà parola.
4. Stesso pannello a 1440: contenuto di 311 px su 298, scorrimento orizzontale interno e «Minimizza» tagliato.
5. Scheda a 375, Altro → Iniziativa: con condizioni sulla riga il totale «17» va a capo in due cifre.
6. Uscendo o cambiando tavolo da un'altra scheda del browser, la testata della scheda tiene il codice del tavolo vecchio e il riquadro del round (visto in G13 e G14).
7. Elenco personaggi già aperto in un'altra scheda del browser: dopo una modifica al livello 8 mostrava ancora il 7.
8. Codice di un tavolo eliminato: solo «Operazione fallita. Verifica connessione, accesso e regole Firestore…».
9. Dopo un'eliminazione mai partita (G5) il pulsante dice «Riprendi eliminazione», accanto a «Chiudi sessione».
10. Pannello GM a 1440: il segnaposto «Codice 8 caratteri» / «8-character code» è tagliato.
11. Il pannello GM propone come «Sessione recente» un tavolo senza GM in cui l'account era giocatore.
12. Offerta con Composizione Prolungata: scelti 4 round, la riga sotto dice ancora «Durata: 1 round»; l'offerta creata è giusta.
13. Vendita a 375: «Solo io», «Cassa comune» e la casella del compagno alte 40 px; segnaposto «Aggiungi un oggetto da v…» tagliato. A 1440 «Vendi» e «Riprova» senza margine interno.
14. Avviso delle monete ricevute a 375: «Close» di 16×19 px.
15. Finestra di uscita: la «×» misura 24×32 px a 1440.
16. Dopo l'eliminazione di un tavolo, errori di permesso solo in console sugli altri dispositivi («Session character update failed», «Session listener error», «Members watch failed»).

## Non verificato

- Le quote 16/16/18 (G11, G12) e la consegna a due membri (G17): serve un terzo account.
- G7 su un dispositivo davvero separato: usata una seconda scheda con archivio isolato.
- La rete interrotta è simulata nella pagina (richieste bloccate ed evento `offline`), non è quella del computer.
- G19: «Esporta i personaggi» ed «Esci senza salvare» visti ma non premuti, per non perdere l'accesso.

## Pulizia

Cancellati dall'app tutti i personaggi «QA28» e i tavoli con GM creati nel giro. I personaggi preesistenti hanno le stesse date di modifica di prima.

Restano:
- due tavoli senza GM creati nel giro: l'app non permette di eliminarli;
- una copia di «Guerriero Goblin» nel bestiario dell'account GM: «Elimina mostro» chiede una conferma del browser che il browser integrato annulla sempre.
