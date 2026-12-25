# QA n238: creature T4 (testi delle capacità MC di livello 4-7, da Abrikandilu a Dero Magister) e correzioni di nomi

Base `lavoro/migliorie-6` a `37c9fdef5`, worktree `qa-login-k-435400` (branch locale `claude/qa-creature-n234`, fast-forward, nessun commit). Server 5181 e 5182 riavviati su quella testa.
- Archivio del GM (`/gm/monsters?tab=archive`) su 5181, in italiano, a 1440×900 e a 375×812.
- L'ultima riga di FL-4 è sulla scheda di Horatio (5182), dalla finestra «Aggiungi equip.»: ho solo aperto il dettaglio e chiuso la finestra, senza aggiungere nulla.

## Esito

**0 DIF, 0 NP.** Righe fatte: 14 su 14 (7 di A, 5 di B, più le 2 righe in più di FL-4), tutte a 1440 e a 375.

A ogni larghezza:
- `document.scrollWidth` è uguale alla viewport (1432 o 375);
- nessun elemento della scheda va oltre il bordo destro;
- nessun `scrollWidth > clientWidth` con overflow non visibile.

### A. `creature-t04.md`, «Da ricontrollare nel browser»

| # | Ricetta | 1440 | 375 | Esito |
|---|---|---|---|---|
| A1 | **Abrikandilu** (riga MC2, liv. 4; la riga 0 è «Half-Formed Abrikandilu», PFS). Devastare inizia con «L'abrikandilu esegue due Colpi di artiglio contro un oggetto incustodito o uno specchio impugnato.» e prosegue con «Gli specchi impugnati usano la CA del personaggio che li tiene…»: la frase attesa è la prima del testo. Morso Ripugnante contiene «tiro salvezza di Volontà CD 21» e «penalità di stato di –1 alle prove basate sul Carisma», e finisce con «Effetto: Morso Ripugnante» | OK | OK | OK |
| A2 | **Cacciatore Caligni** (MC). Comando Circondante: «(Uditivo) Ogni furtivo caligni entro un'emanazione di 9 m dal cacciatore può fare un Passo. Ogni furtivo può beneficiare di Comando Circondante solo una volta per round.» (identico) | OK | OK | OK |
| A3 | **Orso Mannaro** (MC). Cambiare Forma inizia con «(Concentrazione, Polimorfismo, Primordiale) Umano Taglia Media Mischia pugno +13 Danni 1d4+7 contundenti Orso Grizzly Velocità 10,5 m Il licantropo assume…». Il dado 1d4+7 è cliccabile (42×18 px a 1440, 54×40 px a 375): apre la finestra «Orso Mannaro: Cambiare Forma - 1d4+7» con un totale | OK | OK | OK |
| A4 | **Leone di Pietra** (MC2, riga 1; la riga 0 è il Cucciolo). Abitare un Recipiente contiene «Resistenze fisiche 5 (tranne contundenti), Velocità 9 m» e «Distanza palla di pietra +13 (incremento di gittata 9 m), Danni 2d4+7 contundenti». Recipiente Vincolato contiene «un oggetto con 50 Punti Ferita (Soglia di Rottura 25)» | OK | OK | OK |
| A5 | **Folletto** (MC). Spargere Polvere di Folletto contiene tutte e quattro le frasi attese: «Ammaliamento (Emozione, Incapacitazione, Mentale)», «Perdita di Memoria (Mentale)», «incantesimo Sonno di 3° rango», «Sottomissione (Mentale, Non letale) Il bersaglio subisce 4d6 danni mentali» | OK | OK | OK |
| A6 | **Magister Dero** (MC). Medicina Dero finisce con «…curando sé stesso o un alleato a portata per 2d8+10 Punti Ferita. Per 1 ora il bersaglio ha debolezza ai danni taglienti 2 ed è immune a Medicina Dero. Effetto: Medicina Dero» | OK | OK | OK |
| A7 | **FL-4, soulbound.** Ho fatto tutte e tre le parti, con i risultati qui sotto | OK | OK | OK |

Risultati di A7:
- **Homunculus.** Cerca «Homunculus»: la riga 2 è «Homunculus Vincolato all'Anima» (MC) e il titolo della scheda è identico. Anche la variante PFS è «Homunculus Vincolato all'Anima Debole». «Legato» non compare.
- **Death Coach.** La creatura c'è (Book of the Dead, liv. 14). La capacità si intitola «Galoppo Vincolato all'Anima · Passiva».
- **Bambola della Guardia Candida.** Su 5182, scheda di Horatio → Equipaggiamento → «+ Aggiungi equip.» → cerca «Bambola della Guardia Candida» → clic sulla riga: si apre il dettaglio. «Legata» compare **0 volte**. «Bambola vincolata all'anima» compare **4 volte, non 3**:
  - 1 nel paragrafo sul creatore;
  - 3 nell'ultima attivazione: «come una bambola vincolata all'anima», «al posto di quelli della bambola vincolata all'anima», «La bambola vincolata all'anima può Lanciare…».

  Anche l'inglese dei dati (`bleachguard-doll.json`) ha 4 «soulbound doll», con 3 nell'ultima attivazione. Il conteggio «tre» della ricetta è quindi sbagliato e la resa è fedele, per questo non lo conto come DIF.
- Finestra chiusa senza aggiungere: l'inventario di Horatio non contiene la bambola, controllato in localStorage. Dettaglio senza tagli a 375.

### B. Controlli in più

| # | Ricetta | 1440 | 375 | Esito |
|---|---|---|---|---|
| B1 | **Shriezyx** (MC2). Capacità «Ragnatela di Carne · 2 azioni»: «Lo shriezyx spara una ragnatela carnosa contro un bersaglio entro 9 m…» | OK | OK | OK |
| B2 | **Satiro** (MC). Capacità «Suonare il Flauto · 3 azioni». Nella scheda «cornamus*» non compare. Anche Artista Veloce dice «Quando il satiro Suona il Flauto…», e si parla di «flauto di Pan» | OK | OK | OK |
| B3 | **Orso Mannaro**, Cacciare la Preda: «…oppure una che sta seguendo con Seguire Tracce… alle prove di Sopravvivenza per Seguire Tracce della preda». Senza articolo | OK | OK | OK |
| B4 | **Sahkil con Saltare Altrove**. Cerca «sahkil». **Esipil** (MC2, riga 0): Saltare Altrove finisce con «Un sahkil convocato non può usare Saltare Altrove.». **Thundering Wihsaak** (PFS 3-13, riga 2): «…Un sahkil evocato non può usare Saltare Altrove.». «Passare Oltre» non compare in nessuna delle due schede | OK | OK | OK |
| B5 | **Campione T4**: Abrikandilu, Leone di Pietra, Magister Dero, Shriezyx, Satiro, Orso Mannaro, Folletto, Cacciatore Caligni (8 schede). Su tutti i `p.gm-action-text` ho controllato cinque cose. (a) Nessuna parola incollata: «lacreatura», «ilbersaglio», «labersaglio», «ilcreatura». (b) Nessuna parola inglese: Trigger, Effect, Requirements, the, and, feet, damage, save, DC, Strike… (c) Nessuna distanza in ft, feet o piedi. (d) Nessun taglio. (e) Condizioni minuscole, 36 forme: solo due occorrenze, entrambe nel Leone di Pietra, «Se il recipiente è rotto» (Recipiente Vincolato e Ricostituzione). Sono participi descrittivi riferiti all'oggetto, come «broken», minuscolo, nell'inglese | OK | OK | OK |

## Fuori lista (bassi, da valutare)

- FL-1: **Sahkil «convocato» ed «evocato».** Passi: cerca «sahkil», apri Esipil (riga 0) e poi Thundering Wihsaak (riga 2), capacità Saltare Altrove. Atteso: una sola resa di «summoned», cioè «evocato», come in Evocare e nel Wihsaak. A schermo l'Esipil (e gli altri sahkil di `lotto-1`, riga 4331) dice «Un sahkil convocato…», il Wihsaak dice «Un sahkil evocato…».
- FL-2: **Death Coach, testo in inglese.** Passi: cerca «Death Coach», apri la scheda. Atteso: testi italiani. A schermo Galoppo Vincolato all'Anima ha il titolo italiano ma il testo «When a death coach has Collected a Soul, its Speeds double.». Book of the Dead, non Monster Core: probabilmente lotti successivi.
- FL-3: **Leone di Pietra, Abitare un Recipiente.** Passi: cerca «Leone di Pietra», riga 1. Atteso: frase scorrevole («ottiene immunità a guarigione e non letale, resistenza fisica 5…»). A schermo: «ottiene Immunità guarigione, non letale Resistenze fisiche 5 (tranne contundenti), Velocità 9 m, e ottiene…». È la struttura del blocco statistiche inglese: si legge, ma è meno pulita.
- FL-4: **Ricetta della Bambola della Guardia Candida.** Va corretto il conteggio della ricetta in `creature-t04.md` (riga 181 e intorno): 4 occorrenze (1 + 3), non 3 (1 + 2). Non è un difetto dell'app.

## Dati e pulizia

- Nessun dato creato o cancellato. Su Horatio ho solo aperto e chiuso la finestra «Aggiungi equip.»: nessun oggetto aggiunto. Nessuna sessione, nessuna scrittura volontaria nel cloud.
- Filtri dell'archivio azzerati, viewport tornate «desktop» su entrambe le schede, lingua italiana. Nessun codice modificato; questo report non è committato.
