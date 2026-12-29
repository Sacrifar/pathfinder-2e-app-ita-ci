# Quinto giro di QA del lotto E1: il fix #323

Base: `lavoro/migliorie-6` a 2df4be800. Branch `claude/qa-e1-5`. Dati rigenerati, server 5181 e 5182 riavviati. Login visti su entrambi all'avvio (5182 «Sacrifar», 5181 «Fabio Gatti»); nessuna credenziale inserita; nessun dato cancellato dal cloud. Larghezze emulate 1440×900 e 375×812, in italiano. Passaggi guidati in gran parte da script, passando dalle finestre dell'app, con letture del testo a schermo, dei dati salvati e alcuni screenshot. Solo report: nessun fix al codice.

## Esito

**I punti 1-4, 6 e 7 passano nelle prove fatte. Del punto 5 passano le righe; la condizione «solo se» di Luna piena e Chiaro di luna non l'ho vista a schermo.** Fuori lista c'è un difetto: **il +1 del Bastone dei Regni del Sogno non si applica**, anche con la riga accesa (P).

| Punto | 1440 | 375 |
|---|---|---|
| 1. M, sequenza delle Esperienze del Terreno | **OK** | **OK** |
| 2. Terreno già preso e avviso sul doppione | **OK** | **OK** |
| 3. Condizioni «solo se» in italiano | **OK** | **OK** |
| 4. Conoscenze dei background | **OK** | **OK** (Pagliacci, Piano del Legno e del Metallo, Oltretomba) |
| 5. Nomi delle righe «Nelle Terre dei Sogni», «Foresta», «Chiaro di luna» | **OK** | **OK** |
| 5. «solo se: Luna piena / Chiaro di luna» senza «Terreno:» | **Non visto a schermo** | **Non visto a schermo** |
| 6. Scheda salvata senza il talento del background | **OK** (QA1a Oracolo) | **OK** (QA-K Mago) |
| 7. Ricontrollo dei giri 3-4 | **OK** per i casi rifatti | **OK** per i casi rifatti |

## 1. M

| Passo | Talenti «Esperienza del Terreno» (scheda «Talenti» e dati salvati), 1440 e 375 |
|---|---|
| Orco delle Profondità + Pagliaccio | solo Sotterraneo (retaggio) |
| poi Dendrologo | Foresta (background) e Sotterraneo (retaggio) |
| poi Nano | solo Foresta |

Al secondo passo il piano ha due righe «Esperienza del Terreno» e il pannello due condizioni, «Terreno: Sotterraneo» e «Terreno: Foresta».

## 2. Terreno preso a mano

Nel brief il talento è «Competenza nel Terreno»; nell'app si chiama **«Esperienza del Terreno»**.

- **Tendina, 1440:** con il Dendrologo la scelta del 2° livello non offre Foresta; con anche Orco delle Profondità non offre né Foresta né Sotterraneo.
- **Elenco, 375:** con il Dendrologo non offre Foresta; alla fine delle prove, con Foresta e Sotterraneo presi dalle origini, non offre nessuno dei due.
- **Doppione, 1440:** Foresta scelta a mano con il Pagliaccio, poi Dendrologo: sotto la riga compare «Già scelto in un'altra copia di questo talento», il valore resta e Foresta resta tra le opzioni di quella riga. **L'avviso c'è anche dopo avere riaperto la scheda.** Scelto Artico, sparisce, e Foresta non è più offerta. Con il doppione il pannello ha due righe uguali «Terreno: Foresta» (il caso è nelle decisioni di [fix-qa-e1-4.md](fix-qa-e1-4.md)).
- **Doppione, 375:** Sotterraneo scelto a mano, poi Orco delle Profondità: l'avviso compare nella scheda «Creazione» (visto in uno screenshot). Scelto Palude, sparisce.
- Come «scheda vecchia» ho usato un doppione costruito dall'interfaccia e riaperto: **non ho una scheda salvata davvero prima del fix** con quel doppione.

## 3. Condizioni «solo se»

| Letto nel pannello | Fonte usata | Larghezze |
|---|---|---|
| Terreno: Sotterraneo | retaggio Orco delle Profondità | 1440, 375 |
| Terreno: Foresta | Dendrologo | 1440, 375 |
| Terreno: Palude | Seguace di Witchlight a 1440, scelta a mano a 375 | 1440, 375 |
| Terreno: Urbano | retaggio Bugbear Cacciatore di Ardesia | 1440, 375 |
| Terreno: Acqua | Pelle d'Anguilla Elettrica equipaggiata dalla Difesa | 1440, 375 |
| Terreno: Artico | scelta a mano | 1440 |
| Azione: Fabbricare e Forgiatura | Fabbro di Leghe | 1440, 375 |

Nelle righe lette non ho trovato «Blacksmithing», «Underground» o «Swamp». La riga della Pelle d'Anguilla, che chi ha fatto il fix non era riuscito a far comparire, **compare** se l'armatura è equipaggiata dalla Difesa.

## 4. Conoscenze

- **Dendrologo:** «Conoscenza (Piano del Legno)» tra le abilità (1440, 375) e tra le opzioni dell'Assicurazione di 2° livello (1440).
- **Pagliaccio:** «Conoscenza (Pagliacci)» tra le opzioni dell'Assicurazione (1440) e tra le abilità (375).
- **Reietto Evocatore d'Ombre** (Shadowcaller Outcast): «Conoscenza (Oltretomba)» tra le abilità (1440, 375) e tra le opzioni dell'Assicurazione (1440).
- In più, Fabbro di Leghe: «Conoscenza (Piano del Metallo)» (1440, 375).

## 5. Pannello situazionale

- **Righe:** «Nelle Terre dei Sogni» (Bastone dei Regni del Sogno impugnato), «Foresta» (Stivali di Radici indossati e investiti), «Chiaro di luna» (Catena Lunare equipaggiata e investita), a 1440 e 375. Spuntate, passano ad «ATTIVO» (1440). Con «Foresta» la Furtività passa da -1 a +0.
- **Condizioni senza «Terreno:»:** la Catena Lunare dà solo la riga con «Senso: Visione crepuscolare», senza un «solo se». Per Luna piena l'unica fonte che ho trovato nei dati usati dalla scheda è l'effetto Frenesia Lunare (`spell-effect-moon-frenzy`); nelle preimpostazioni di «+Bonus» non l'ho visto (ho letto solo l'inizio dell'elenco, e non ho aperto la «Libreria», che segnava 0), e [fix-qa-e1-4.md](fix-qa-e1-4.md) dice che non è nella libreria. **Non ho trovato una superficie a schermo.** Chiamando dal browser la funzione dell'etichetta (`formatRollAtom`, con il dizionario italiano) si ottiene «Luna piena» e «Chiaro di luna»; per sotterraneo, foresta e acqua, «Terreno: …». È una chiamata di funzione, non una lettura a schermo.
- La stranezza di «Nelle Terre dei Sogni» è in P.

## 6. Scheda senza il talento del background

Prima di aprirle ho letto i dati salvati: quattro schede di prova dei giri precedenti, con background Accolito, non avevano «Allievo del Canone» (né `student-of-the-canon` né altre voci del background): QA1a Oracolo, QA-K Mago, QA-U Mago Bespell e QA312 Inventore. Sono schede di prova; non so dire se una versione vecchia dell'app le avrebbe salvate così.

- **QA1a Oracolo, 1440:** all'apertura nel piano c'è «Talento libero: Allievo del Canone», nel pannello la sua riga; nei dati una sola voce, `source: bonus`, senza `grantedBy`. Dopo la riapertura resta una sola.
- **QA-K Mago, 375:** stesso risultato nel piano, in «Talenti» e nei dati; dopo la riapertura una sola copia.
- In QA1a Oracolo la voce risultava nei dati locali mentre `updatedAt` era ancora quello di prima. La sincronizzazione nel cloud non l'ho controllata.
- Le altre due (`qa0u-bespell` e `qa312-inventore`) non le ho aperte: al momento della lettura non avevano il talento, quindi possono servire per un ricontrollo.

## 7. Ricontrollo dei giri 3-4

- **Conservatore (1440, 375):** pulsanti «Artigianato (Riparazione Veloce)» e «Furto (Assicurazione)»; con Furto il talento è «Assicurazione (Furto)» senza chiedere l'abilità. La casella che resta da compilare è quella dell'Assicurazione presa a mano al 2° livello (1440).
- **Nomi delle fonti nel tiro:** Ricercatore di Deformazioni, riga del pannello e titolo «Medicina (+1 Ricercatore di Deformazioni)» (1440, 375); Navigatore Notturno, riga e titolo in italiano (1440).
- **Season of Ghosts, 1440:** Abitante della Periferia dà Esperienza del Terreno (Foresta) senza domande. Con Famiglia → Litigiosa il talento sparisce e **dopo la riapertura non torna**. L'interruttore della Famiglia Litigiosa porta i tiri salvezza da +7/+7/+5 a +8/+8/+6 e indietro. Monello di Willowshore dà Bugiardo Affascinante.
- **Season of Ghosts, 375:** Monello, Famiglia → Litigiosa: Bugiardo Affascinante tolto, tiri salvezza +7/+7/+5 → +8/+8/+6 e indietro. Abitante della Periferia: Foresta presente, poi tolta con Litigiosa.
- **Non rifatti:** Molto unita, Trovatello, il retaggio Nano Guardiano della Morte, il contatore oltre il limite (ho solo visto il suo avviso nel piano), Sabotatore Anti-Trono ed Esperimento Magico.

## Fuori lista

### P. Il +1 del Bastone dei Regni del Sogno non si applica (da correggere)

**Con il bastone impugnato e «Nelle Terre dei Sogni» attivo, Sopravvivenza resta +0**, anche se la riga promette «Modificatore +1 Circostanza – Sopravvivenza».

- **Visto a 1440:** il valore non cambia accendendo e spegnendo la riga, anche dopo una riapertura. Il tiro con la riga accesa dà un totale di 10 senza alcun modificatore. Nella stessa scheda «Foresta» cambia davvero la Furtività.
- **Causa probabile (lettura parziale del codice):** in `src/utils/recalcModifiers.ts` ho letto le righe 420-534: il giro sugli oggetti salta quelli né indossati né investiti, e cerca le regole solo tra l'equipaggiamento generico (`getGear`). Con la ricerca ho visto che i due passaggi successivi (circa righe 536-556) prendono solo armature, scudi e aure. Le regole dell'arma impugnata arrivano a `getActiveRules` (slot `weapon`) e la condizione del +1 risulta soddisfatta. Non ho letto tutti gli altri lettori di `FlatModifier` (la ricerca su `src` si è fermata per tempo).
- **Non viene da #323:** `recalcModifiers.ts` e `activeRules.ts` non sono tra i file cambiati da `f7a186f11` alla base di questo giro. Anche in `origin/main` ci sono il salto degli oggetti né indossati né investiti e il limite ad armature e scudi; il file però ha altre differenze. Non l'ho provato sul sito online.
- **Portata:** ho provato solo la versione base del Bastone. Se la causa è questa, può toccare altre armi impugnate con un modificatore su un'abilità o un tiro salvezza: non l'ho verificato.

### Q. Moneta in inglese nel browser delle armi

Nella finestra «Aggiungi arma» il pulsante dice «Compra (250 **gp**)»; in quella delle armature «Compra (360 mo)». Non ho cercato la causa.

## Console

A 1440, dopo l'apertura di QA1a Oracolo, e a 375, dopo quella di QA-K Mago, nessun errore tra i messaggi rimasti nel buffer; alla seconda lettura il pannello ne aveva già scartati 1568, quindi **la copertura è debole**. Alla lettura dopo l'ultima riapertura nessun errore. Nessun errore nei log del server 5182. Sul 5181 ho solo aperto la pagina e visto il login.

## Dati di prova

Nessun personaggio nuovo. **Niente cancellato:** l'account è sincronizzato e la regola è di non cancellare dati dal cloud (cloud non controllato).

- «**QA-E1c Sfondi**» (`00b73e18-ca0d-419a-abe2-6dc61009ee33`), stato finale: Orco, Orco delle Profondità, Alchimista di 2° livello, Abitante della Periferia (Famiglia → Litigiosa); al 2° livello Esperienza del Terreno (Palude). Inventario di prova: Catena Lunare (equipaggiata e investita), Stivali di Radici (indossati e investiti), Bastone dei Regni del Sogno (impugnato), Pelle d'Anguilla Elettrica (investita, non indossata), aggiunti gratis. Restano salvate due spunte (`fleshwarp-researcher`, `can-clearly-identify-the-stars`) e l'addestramento delle prove.
- `qa1a-oracolo` e `qa0k-mago`: aprendole hanno ricevuto «Allievo del Canone».
- Restano sul 5182 anche i personaggi dei giri precedenti: «QA-E1b Scelte», «QA-E1b Pannello», «QA-E1b Import Kijimuna», «QA-E1 Eredita», `qa0u-bespell`, `qa312-inventore`.

Lingua in italiano e larghezza del pannello ripristinata.

## Non verificato

- Telefono vero; interfaccia inglese.
- «Rimuovi» sul talento del background quando c'è anche una copia del giocatore.
- Conoscenza Aggiuntiva scritta due volte, e le spunte nella finestra dei dadi.
- Una scheda davvero salvata prima del fix nello stato C3 (Dendrologo senza Foresta).
- Nessun test né `check:delegato`: solo QA nel browser.
