# Revisione #728: seguiti degli innati, ottavo giro (claude/fix-innati-8, punta 443eefce9)

## Ricontrollo dei commit a4a088531 + 2b1ddaf76 e 6647b5d24 (punta 160511862)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.** `merge-tree` con `origin/lavoro/migliorie-6` è pulito (9ba625425).

### a4a088531 + 2b1ddaf76: le spunte legate a un'azione escono dall'iniziativa
- **Come decide `requiresAction`.** Legge il predicato a tre valori:
  - ogni atomo `action:…` è falso;
  - gli altri atomi restano aperti;
  - `and`, `or` e `not` seguono le regole normali.

  Esce dall'iniziativa solo una spunta il cui predicato è sicuramente falso senza azione. Se un `or` contiene anche un atomo d'iniziativa, il predicato non è falso e la spunta resta.
- **Spunte scritte a mano.** Si giudicano dalle condizioni, tutte di azione, più quattro fonti nominate.
- **Spunte che riguardano l'iniziativa stessa.** Una spunta che modifica proprio l'iniziativa non viene mai esclusa (guardia su `initiative*`): Scout e gli effetti dell'iniziativa restano.
- **Copertura.** Il filtro esclude `action:avoid-notice` (`ACTION_ATOM`). Evitare di Farsi Notare è l'attività che si tira come iniziativa con Furtività, e la Copertura («Hide, Sneak, or Avoid Notice») vale proprio lì: il suo `or` resta aperto e la spunta resta. 2b1ddaf76 corregge giustamente il caso che a4a088531 da solo rendeva inerte.
- **Controllo a campione.** Ho cercato con uno script ogni fonte che ha una regola con `action:` e nomina «initiative» nel testo: sono 7.

| fonte | testo | regola | dopo i commit |
|---|---|---|---|
| Whispering Veil | «+1 item bonus to Perception checks for initiative and to Seek, Sense Motive» | `or[check:type:initiative, action:seek, action:sense-motive]` | resta sull'iniziativa, giusto |
| Medium's Awareness | «…Seek and when using Perception for your initiative roll» | `or[action:seek, check:type:initiative]` | resta, giusto |
| Ant Kholo | +1 al Mentire; l'iniziativa è una regola a parte | `action:lie` | esce; l'iniziativa con Inganno ha il suo +1 automatico, giusto |
| Kanchil | idem | vedi 6647b5d24 | esce la metà del Mentire, l'iniziativa è automatica, giusto |
| Smile at Failure | +2 a Fare Impressione; il +1 all'iniziativa successiva non è in questa regola | `action:make-an-impression` | esce, giusto (Fare Impressione non è un tiro d'iniziativa) |
| Aurochs-Headed | +1 a Fare Impressione/Costringere contro gli orchi; la penalità all'iniziativa è dei nemici | azioni | esce, giusto |
| Cinder Gaze | RollTwice sul Ricordare; il +2 all'iniziativa è un'altra regola | `action:recall-knowledge` | esce, giusto |

  Non è uscita nessuna spunta che valga davvero sull'iniziativa. Nella baseline `situationalNoChange` si aggiunge solo `needsAction` a Bilanciarsi, Arrampicarsi, Cercare e Ricordare, nessuna delle quali è un tiro d'iniziativa.

### 6647b5d24: Kanchil
- **Testo:** «+1 circumstance bonus to Deception checks to Lie when specifically attempting to avoid danger or punishment …, to Deception DCs against Sense Motive …, and to initiative rolls when you roll Deception for initiative».
- **Divisione della regola.** Foundry ha una sola regola: `or[and[or[lie, sense-motive], to-avoid-danger], initiative]`. `splitKanchilInitiative` la divide in due:
  - una spunta di Inganno con `[or[lie, sense-motive], to-avoid-danger]`, che è il ramo `and` appiattito, quindi uguale;
  - una regola sull'iniziativa con predicato `['deception']`, aggiunta in fondo perché gli id delle altre regole non si spostino.
- **Applicazione.** `heritage:kanchil` è in `ALWAYS_WITH_STATISTIC`, quindi con Inganno il +1 si applica da solo, come per Ant Kholo. Il tipo circostanza è già nella regola Foundry.

Non ho lanciato test.

---

## Prima revisione

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Ho rivisto in sola lettura il diff `31391cb82..443eefce9`. Fonti delle regole:
- le description JSON di Zerk, Ant Kholo, Deafened e Field of Roots;
- il Player Core 1, sulle condizioni delle afflizioni (riga ~33097).

Non ho lanciato test né `tsc`. `merge-tree` con `origin/lavoro/migliorie-6` è pulito (e0d76c992).

## 1. Tipo di danno sui tasti persistente e critico delle forme
- `rollExtra` dà ai tasti la stessa etichetta del tiro normale (`weaponDamageLabelParts`).
- Il tipo è quello del danno extra, oppure quello del Colpo se l'extra non ne ha uno. I danni persistenti diventano «persistent <tipo>» e la precisione è tra parentesi. La formula non cambia.
- Le frasi citate nel report corrispondono ai casi: corno della Forma di Dinosauro, viticcio di Element Embodied, pungiglione della Forma di Insetto.
- A schermo resta `extraNode`, con le icone. Il vecchio `extraText` era usato solo per l'etichetta ed è stato tolto.

## 2-3. Zerk: l'effetto resta senza la dose, e gli stadi
- **Testo** (`zerk.json`):
  - stadio 1: «+2 item bonus to Perception rolls for initiative, and if you have an addiction to zerk … extra 2 damage during the first round … (1 minute)»;
  - stadio 2: «Drained 1 (1 hour)»;
  - durata massima: 1 ora.
- **Stadio 1:** ha un contatore di 10 round. Il +2 di oggetto all'iniziativa con la Percezione è automatico, perché l'effetto è acceso solo se si è a quello stadio (`effect:zerk-stage-1` in `ALWAYS_WITH_STATISTIC`, via `processEffectBonuses`). Con un'altra abilità non vale. Il +2 ai danni in mischia della dipendenza resta una spunta, perché dipende da una condizione che la scheda non conosce.
- **Stadio 2:** sostituisce la carta dello stadio 1 (`affliction: 'Zerk'`, una carta per afflizione), come vuole la regola degli stadi.
  - Prosciugato 1 è scritto tra le condizioni e non scende mai sotto un valore già presente.
  - Il Player Core conferma che resta dopo la fine: «if you were drained for an affliction with a maximum duration of 5 minutes, you remain drained after the affliction ends, as normal for the drained condition».
  - `getItemGrantedConditions` non lo ricava una seconda volta dall'effetto (`isLastingConditionGrant`), quindi non c'è doppio conteggio e, tolto a mano, non ricompare.
- **Dose finita:** con l'ultima dose fuori dall'inventario, l'effetto acceso resta. L'oggetto da solo non dà più spunte.
- **Cannocchiale della Vedetta:** resta legato all'oggetto, giustamente: il testo dice «if you're still carrying the lookout's spyglass».

## 4. Assordato −2 all'iniziativa
- **Testo:** «You take a –2 status penalty to Perception checks for initiative». È automatico con la Percezione e non vale con le abilità.
- **Cumulo:** nel calcolo d'iniziativa vale la penalità di stato peggiore tra Assordato e le condizioni già dentro la Percezione. Con Spaventato 1 e Assordato il totale è −2, non −3. Il −2 compare anche negli `existingBonuses` per il cumulo con le spunte.
- **Spunte:** quella d'iniziativa è stata tolta. Restano le spunte uditive su abilità e Percezione, che dipendono dalla situazione.

## 5. Kholo Formica
- **Testo:** il +1 di circostanza «to initiative checks when you roll Deception for initiative» è già automatico. La spunta «to Lie» ora esclude il selettore `initiative`. È corretto, e in ogni caso due +1 di circostanza non si sarebbero sommati.

## 6. Fixture I8a-I8d
- Coprono Proximity Alert, Elven Instincts, Harmlessly Cute ed Eye of Ozem, Operatic Adventurer.
- I7a è aggiornata: lo Zerk ora è un effetto e non più una spunta.

## Note, non rilievi
- **Altre spunte «per Mentire»:** V ha notato che le altre spunte di Inganno «per Mentire» (maschere Razmiri e del Custode dei Segreti, Liar's Lexicon, Unmemorable Mantle, Impossible Cake, Political Acumen e altre, circa 30 fonti con `action:lie`) compaiono ancora su un'iniziativa con Inganno.
  - Non lo segno come rilievo: è una spunta che il giocatore conferma, e un'iniziativa con Inganno può nascere proprio mentre si mente.
  - Se si vuole la stessa scelta di Kholo Formica ovunque, `decorateAntKholoLieTick` va generalizzata a ogni spunta con `action:lie`.
- **Test rossi sulla base:** V segnala due test che falliscono su file che il ramo non tocca: `condizioniMaiuscole.altri` (`itemSpells/consumables.ts`, `talismans.ts`) ed `equipmentSpellNamesCase` («volo»). Da controllare nel giro completo.

## Non verificato
- **Controlli:** test, `tsc`, lint e guardie non li ho lanciati io. V non ha lanciato `check:delegato` né `test:guardie`.
- **Browser:** etichette nel registro dei tiri, carte dello Zerk e Prosciugato 1 restano al QA.
