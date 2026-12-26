# Quarto giro di QA del lotto E1: il fix #321

Base: `lavoro/migliorie-6` a 9ef07891e. Branch `claude/qa-e1-4`. Dati rigenerati, server 5181 e 5182 riavviati. Login visti su entrambi all'avvio (5182 «Sacrifar», 5181 «Fabio Gatti»); nessuna credenziale inserita; nessun dato cancellato dal cloud. Larghezze emulate 1440×900 e 375×812, italiano salvo dove detto. Passaggi guidati in gran parte da script, con letture del testo a schermo e alcuni screenshot. Solo report: nessun fix al codice.

## Esito

**I sette punti passano nelle prove fatte.** Fuori dai punti ho trovato **un difetto da correggere (M)**: con certi ordini di scelta il Dendrologo non riceve il suo talento. C'è anche un residuo di inglese nelle condizioni dei modificatori (N).

| Punto | Esito |
|---|---|
| 1. G, nomi delle fonti in italiano | **OK**, 1440 e 375 |
| 2. H, scelte fisse | **OK**, IT a 1440 e 375, EN a 1440 |
| 3. Pulsanti «abilità (talento)» | **OK**, IT a 1440 e 375, EN a 1440 |
| 4. Contatore oltre il limite in oro | **OK**, 1440 e 375 |
| 5. «Abilità del background» accanto al background | **OK**, 1440 e 375 |
| 6. Esperimento Magico | **OK**, 1440 e 375 |
| 7. Ricontrollo del giro 3 | **OK** per i casi rifatti (elenco sotto) |

## M. Difetto fuori lista: il Dendrologo può restare senza il suo talento (da correggere)

**Un Nano con background Dendrologo può trovarsi senza nessuna «Esperienza del Terreno»**, senza avvisi. Riprodotto a 1440 da script, leggendo i dati dopo ogni passo:

| Passi | Talenti «Esperienza del Terreno» |
|---|---|
| A. Nano, background Dendrologo | Foresta (del background) |
| B. poi Orco delle Profondità | Foresta e Sotterraneo: giusto |
| C1. Orco delle Profondità, background Pagliaccio | Sotterraneo (del retaggio) |
| C2. poi background Dendrologo | **solo Sotterraneo: manca Foresta** |
| C3. poi di nuovo Nano | **nessuna**: il background Dendrologo resta senza talento |

- **Effetto:** l'esito dipende dall'ordine delle scelte. La descrizione di Esperienza del Terreno dice che si può prendere più volte con un terreno diverso, quindi in C2 dovrebbero esserci Foresta e Sotterraneo.
- **Causa (letta nel codice e nei dati):** il Dendrologo ha il talento sia in `featIds` sia in una regola `GrantItem`.
  - `characterSelections.ts` (riga 76) non aggiunge il talento di `featIds` se il personaggio ha già un talento con lo stesso id, anche se viene da un'altra fonte.
  - `originGrants.ts` (righe 91-99, `getBackgroundGrantedFeatIds`) esclude di proposito dalle concessioni via `GrantItem` i talenti presenti in `featIds`, perché li considera aggiunti alla scelta del background.
- Nella regola c'è anche `allowDuplicate: false`; con una ricerca in `src` l'ho trovato solo nei moduli ereditati di Foundry (`src/data/module`), che l'app non usa.
- **Non viene da #321:** la riga 76 è uguale su `origin/main` e `originGrants.ts` non è tra i file di #321. Il sito online non l'ho provato.
- **Portata:** dal codice può toccare i background con `featIds` il cui talento sia già presente; ho provato solo il Dendrologo. **Bracciante**, che ha `featIds` vuoto e solo la regola `GrantItem`, aggiunge la sua Assicurazione (Atletica) anche con un'altra Assicurazione già presente.

## 1. Nomi delle fonti

| Fonte | Riga del pannello (1440 e 375) | Titolo del tiro (1440 e 375) |
|---|---|---|
| Ricercatore di Deformazioni | «Ricercatore di Deformazioni; solo se: Azione: Prestare Primo Soccorso, …» | «Prova di Medicina (+1 Ricercatore di Deformazioni)»; a 375 «Medicina (+1 Ricercatore di Deformazioni)» |
| Navigatore Notturno | «Navigatore Notturno; solo se: Azione: Orientarsi, Stelle ben visibili» | «Sopravvivenza (Navigatore Notturno: fallimento critico → un grado migliore; …)» |
| retaggio Nano Guardiano della Morte | «Nano Guardiano della Morte; solo se: Tratto origine: Non morto, Vuoto» | Tempra (1440) e Volontà (375): «(Nano Guardiano della Morte: successo → un grado migliore)» |

Per questi tre modificatori le superfici viste sono la riga del pannello e il titolo del tiro. Le spunte dentro la finestra dei dadi (`OptionalModifierTicks`), dal codice, compaiono per armi, impulsi, incantesimi e CA: **non le ho provate nel browser**.

## 2. Scelte fisse

Nella scheda «Talenti», senza casella di scelta nel piano:

| Origine | IT 1440 | IT 375 | EN 1440 |
|---|---|---|---|
| Dendrologo | Esperienza del Terreno (Foresta) | sì | (Forest) |
| Pagliaccio | Esecutore Virtuoso (Commedia) | sì | (Comedy) |
| Fabbro di Leghe | Artigianato Specialistico (Forgiatura) | sì | (Blacksmithing) |
| Seguace di Witchlight | Esperienza del Terreno (Palude) | sì | (Swamp) |
| retaggio Orco delle Profondità (con Pagliaccio) | Esperienza del Terreno (Sotterraneo) | sì | (Underground) |
| Conservatore con Furto | Assicurazione (Furto) | sì | (Thievery) |

- **Conservatore:** dopo la scelta di Furto non compare nessuna casella per l'abilità dell'Assicurazione.
- **Controllo positivo:** un'Assicurazione presa nel posto «Talento di abilità» di 2° livello fa comparire «Assicurazione — abilità, Scelta richiesta» (1440, casella `feat-1-assurance`). A 375, con gli altri background provati, la casella compare per quella di 2° livello; con il Conservatore ho letto il livello 1 del piano e non c'è nessuna casella per l'Assicurazione concessa dal background.

## 3. Pulsanti

- Conservatore: «Artigianato (Riparazione Veloce)», «Furto (Assicurazione)» (1440 e 375). La casella del piano riporta «Furto (Assicurazione)».
- Cercatore di Bestie: «Atletica (Lottatore dei Titani)», «Furto (Colpo Sporco)» (1440 e 375). Scelto Furto a 1440: abilità addestrata (dato salvato) e Colpo Sporco dato.
- EN 1440: «Crafting (Quick Repair)», «Thievery (Assurance)», «Athletics (Titan Wrestler)», «Thievery (Dirty Trick)».

## 4. Contatore oltre il limite

Alchimista, Conservatore su Artigianato, speso lo slot in più, poi Conservatore su Furto.

- **5/4:** classe `over`, colore letto `rgb(212, 175, 55)`, avviso «Uno slot oltre il limite: togli un'abilità.» nella finestra e nel piano (1440 e 375). A 375 nessuno scorrimento orizzontale.
- **Entro il limite, prima di superarlo:** verde `rgb(76, 175, 80)` a «5/5» a 1440, senza avviso.
- **Ritorno nel limite («4/4», avviso sparito):** subito dopo aver tolto un'abilità la lettura dava ancora l'oro, a 1440 e a 375, con la classe `over` già tolta. A 375 la transizione del colore risultava ferma a 0 ms anche 1,5 s dopo, probabilmente perché il pannello del browser era nascosto (lo segnalavano gli strumenti). Disattivando la transizione si leggeva il verde, e lo screenshot successivo era verde. **Non ho visto la transizione completarsi da sola.** Non lo considero un difetto.

## 5. «Abilità del background» del Sabotatore Anti-Trono

- Ordine a 1440 e 375: Background, sotto-scelta della Conoscenza (rientrata), «Abilità del background», Classe.
- A 375 scelto Furto dal menu (offre Inganno e Furto): Furto addestrato (dato salvato) e Colpo Sporco dato.

## 6. Esperimento Magico

Scelto «Sensi Potenziati» compaiono «Esperimento Magico — **Beneficio**» ed «Esperimento Magico — **Senso**». Prima della prima scelta c'è una sola casella, «— Scelta». A 1440 ho scelto Fiuto, a 375 sono passato a Percezione dei Pensieri: «Sensi Potenziati» resta, e il senso scelto è tra i sensi salvati.

## 7. Ricontrollo del giro 3

- **Abitante della Periferia, 1440:** Esperienza del Terreno **(Foresta)** senza domanda con nessuna scelta, Famiglia, Nella norma e Nessuna modifica, anche dopo essere stata tolta. Tolta con Litigiosa, Molto unita, Trovatello senza secondo valore ed Estroverso. Rancoroso dà Sguardo Intimidatorio, Misterioso Scaltro di Strada.
- **Monello di Willowshore:** Bugiardo Affascinante senza scelta e con Nella norma, tolto con Litigiosa (1440). A 375 percorso Famiglia → Litigiosa: titoli «Origine» e «La tua famiglia», talento tolto.
- **Famiglia Litigiosa:** l'interruttore c'è con Litigiosa e sparisce con le altre voci provate. Abitante della Periferia, 1440: tiri salvezza +7/+6/+5 spento, +8/+7/+6 acceso. Monello, 375: stessi valori.
- **Abilità del background:** Conservatore (slot 5 su Artigianato, 4 su Furto), Cercatore di Bestie, Sabotatore Anti-Trono (punti 3-5). Simbionte Meccanico con Natura: interruttore in italiano, Natura +5 → +6 (1440) e +6 → +5 spegnendolo (375).
- Non rifatti: gli altri interruttori del punto 3 del giro 3, l'elenco dei talenti, Abitante della Periferia a 375.

## Altre cose fuori lista

### N. Condizioni dei modificatori ancora in inglese

Nel pannello in italiano, a 1440: «solo se: Terreno: **Underground**», «Terreno: **Swamp**», «Azione: Fabbricare e **Blacksmithing**». La scheda «Talenti» dice invece Sotterraneo, Palude, Forgiatura. Il nome della fonte è in italiano: il residuo è nella condizione. In `it.ts` le chiavi `situational.terrain.*` che ho letto sono arena, crowd, foliage, forest, snow, stage e wilderness (mancano underground e swamp); `rollAtomLabel.ts` è uguale su `origin/main`.

### O. Nomi di Conoscenza in inglese

Nelle opzioni dell'Assicurazione presa al 2° livello si leggono, per esempio, «Conoscenza (**Plane Of Wood**)» con il Dendrologo, «Conoscenza (**Plane Of Metal**)» con il Fabbro di Leghe e «Conoscenza (**Clown**)» con il Pagliaccio. Non ho cercato la causa.

## Console

Letta dopo i punti 1 e 3, a 375 durante il punto 6 e alla fine: nessun errore tra i messaggi rimasti nel buffer. La copertura è debole, perché il pannello ne aveva scartati senza che li leggessi (89, 115 e 76 alle prime tre letture). Nessun errore nei log del server 5182. Sul 5181 ho solo aperto la pagina e visto il login.

## Dati di prova

Nessun personaggio nuovo in questo giro. Ho riusato «**QA-E1c Sfondi**» (`00b73e18-ca0d-419a-abe2-6dc61009ee33`) e **non l'ho cancellato**: l'account è sincronizzato e la regola è di non cancellare dati dal cloud (cloud non controllato).

Stato finale: Nano senza retaggio, Alchimista di 2° livello, background Bracciante; due Assicurazioni (quella del background, Atletica, e quella di prova del 2° livello senza abilità, che il mio tentativo da script di rimuoverla non ha tolto); addestramento salvato durante le prove del punto 4. Il report [qa-e1-3.md](qa-e1-3.md) descrive uno stato precedente.

Restano sul 5182 anche i personaggi dei giri precedenti: «QA-E1b Scelte», «QA-E1b Pannello», «QA-E1b Import Kijimuna», «QA-E1 Eredita», `qa0k-mago`, `qa0u-bespell`, `qa1a-oracolo`, `qa312-inventore`. Lingua rimessa in italiano e larghezza del pannello ripristinata.

## Non verificato

- Telefono vero; interfaccia inglese a 375 e, in inglese, i punti 4-7.
- Schede salvate prima del fix (compresa una scelta fatta a mano su un talento che ora è fisso).
- Le altre origini con scelta fissa elencate in [fix-qa-e1-3.md](fix-qa-e1-3.md), compreso Woodstalker Lizardfolk; nessun modificatore facoltativo da stirpe o da oggetto.
- Lo slot in più del Sabotatore Anti-Trono con una classe che addestra già la sua abilità.
- Nessun test né `check:delegato`: solo QA nel browser.
