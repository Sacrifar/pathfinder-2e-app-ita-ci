# Revisione PR #631: tiri di guarigione, seconda parte

Branch `origin/claude/fix-tiri-guarigione-2` (head `431c7c427`), base `origin/lavoro/migliorie-6`. Ho letto codice, dati e manuali. Non ho lanciato test né audit: le guardie e gli audit aspettano il PC.

## Esito

**0 alte, 1 media, 0 basse.**

## M1 (media): k9 smette di controllare i pulsanti di cura in italiano

- `k9Spells.audit.test.ts` monta la scheda in **italiano** (`mount('it', …)`, riga 251).
  - **Prima:** `/^(Cura|Healing)/` non riconosceva «Guarigione:». Per una cura pura con danno nel dato (Lenire, Cornucopia, i rami di cura dei Q13) il primo `.damage-btn` era il pulsante di cura, e passava da tre controlli: «danno riga↔finestra», «danno finestra↔tiro» e «danno titolo↔tiro (con spunte)». Con l'audit verde dopo la #629, questi controlli passavano.
  - **Adesso:** `HEALING_TITLE` riconosce «Guarigione:» e i tre controlli **saltano** i pulsanti di cura (righe 191, 205, 235). Riga, finestra e tiro delle cure non sono più confrontati, nemmeno con le spunte di cura armate (Bastone della Guarigione, Ceremony of Sun's Gift). L'audit è indebolito.
- La proposta della parola dal dizionario nasceva dalla mia osservazione nella revisione #629. Lì però il caso era Faro Vitale, che non ha danno nel dato e quindi non entrava comunque nel confronto (`data.damage`): l'esclusione non serviva.
- **Fix proposto:** riconoscere il pulsante di cura, ma confrontarlo invece di saltarlo.
  - «finestra↔tiro» e «titolo↔tiro (con spunte)» valgono uguali per la cura (numero del titolo = somma tirata): togliere `!isHealingButton` e `!HEALING_TITLE.test(...)` da quei due.
  - «riga↔finestra»: per un pulsante di cura confrontare il ramo **prima** del «·» (o l'intera cella per una cura pura), per un pulsante di danno quello dopo, come già si fa.
  - Poi lanciare k9 e verificare che il numero di controlli `incantesimi:danno …` non scenda rispetto alla base. Il conteggio va scritto nel report.
- `k10Lib.ts` va bene: la parola del dizionario serve solo a trovare il pulsante di cura da tirare, non a escludere controlli. I due punti in più nel titolo li hanno tutti i pulsanti di cura («Guarigione: …», anche Faro e cavalcatura).

## Regole, sulle description complete e sui manuali

- **Guarire Cavalcatura** (Player Core 2, txt riga 6035): «restores 10 Hit Points, plus 10 for each heightened rank». Imposizione delle Mani è di rango 1, quindi 10 per rango è corretto: al rango 7 dà 70, come nella ricetta. Va come pulsante e non come interruttore, perché la cavalcatura è il bersaglio di quel lancio: corretto.
- **Raggio Cromatico** (Secrets of Magic): 30 fuoco, 40 acido, 50 elettricità, 25 veleno; «Heightened (6th) … each increase by 10» sostituisce i valori base dal rango 6 in su. Il test ha 30/40/50/25 senza rango e 40/50/60/35 al 6°: corretto. Prima i colori si sommavano.
- **Alternative non sommate:** un tiro per tag, uniti solo quando il testo dice «damage and / plus». I tag identici contano una volta: per i colori di Raggio Cromatico e per gli esiti che ripetono lo stesso numero il risultato è quello giusto.
- **Bonus:** i bonus ai danni si applicano a ogni tiro di danno; le cure non li prendono e ricevono invece le spunte di guarigione. Potenza Stregonesca resta valida anche sulla cura del testo (`textHealing`).
- **Nota del Faro:** è legata alla riga della tabella (`noteKey`). Il punto della mia revisione #629 è chiuso.

## Cose controllate senza rilievi

- `spellNeedsRoll` (bacchette, pergamene, bastoni): ora la finestra si apre anche per i tiri del testo e per i persistenti. È un'estensione e non toglie niente agli incantesimi con danno nel dato.
- Celle delle cure del testo: `getSpellTextHealingCell` vale solo per `healingOnly` senza danno nel dato; il Faro mostra le quattro formule separate da «/».
- Potenziamento a mano (`SPELL_DESCRIPTION_DAMAGE_HEIGHTENING`): i due incantesimi sono `persistentOnly`, quindi i tag persistenti sono tolti e l'incremento va al solo tiro base.
- `spellDescriptionRank.test.ts` controlla ancora che nessun riferimento `@` resti nel tiro. L'esclusione degli incantesimi con «Heightened (Nth)» dal test «non cambia» è giusta, perché quelli devono cambiare.

## Da tenere d'occhio (non un rilievo)

- Gli incantesimi senza danno nel dato che **non** sono `persistentOnly` ma hanno un tag persistente nel testo ora mostrano quel tag come pulsante separato. Se lo stesso persistente esiste anche in `SPELL_CONDITIONAL_PERSISTENT`, compaiono due pulsanti per lo stesso danno. Non ho trovato un caso concreto leggendo, e la scansione del delegato (97 incantesimi) non lo segnala. Vale una riga nel QA, sotto.

## Da ricontrollare nel browser

Le cinque righe del report del delegato. In più:
- Stessa fixture TG2, «Esercito Empio» a 375: i 16 pulsanti vanno a capo dentro la finestra, senza uscire a destra, e la finestra scorre fino all'ultimo.
- Un incantesimo con danno solo nel testo e un persistente condizionato: non devono comparire due pulsanti per lo stesso persistente.
