# Revisione #703: effetti degli scudi e scadenza delle offerte (claude/fix-scudi-effetti)

## Ricontrollo dell'unione con la base (dcc448667)

Commit di merge dcc448667 = 0f4a1d569 + `lavoro/migliorie-6` 1973dde7c (con #702, #704, #705). Ho letto il merge con `git show --remerge-diff`, in sola lettura e senza lanciare test. Gli esiti dei test sono quelli che W riporta nel suo report.

### Esito: 0 alte, 0 medie, 0 basse. Approvabile.

### I tre conflitti
- **`turnEffects.ts`:**
  - `applyCombatResetEffects` = `endOneRoundActiveEffects(endOneRoundBuffs(endOneRoundAllyOffers(clearRageTempHpLock(resetEverReady(c)))))`: tiene `clearRageTempHpLock` della #702 e le tre scadenze a un round di questa PR.
  - `applyEncounterEndEffects` della #702 è intatta: chiama `stopRaging` e poi il reset.
  - A fine turno: `tickBuffsAtTurnEnd`, `markActiveEffects`, `tickRageTempHpLock` prima di `tickRage`.
  - `tickBuffs` e `tickActiveEffects` della base sono tolti dalla fine turno, giustamente: ora calano all'inizio del turno (`applyTurnStartEffects`). Nel tree unito nessuno chiama più `tickBuffs`.
- **`useTurnEffects.ts`:**
  - conflitto solo nel commento, risolto unendo i due testi;
  - il corpo della #702 è rimasto com'era: inizio turno, poi reset (`applyEncounterEndEffects` se c'è `initiativeClearedAt`, altrimenti `applyCombatResetEffects`), poi fine turno a partire dalla scheda già azzerata.
- **`MAPPA-APP.md`:** ci sono le righe delle due parti (Furia della #702, offerte e durate di questa PR). La riga vecchia «Offerte pubblicate» è tolta: resta solo quella più completa.

### Reset dell'iniziativa insieme alla fine dell'incontro della #702: va bene
- Una sola chiamata per transizione: `encounterEnded ? applyEncounterEndEffects : applyCombatResetEffects`. La fine incontro passa dal reset, quindi le scadenze a un round valgono in tutti e due i casi.
- Le tre funzioni `endOneRound*` tolgono solo ciò che ha 1 round rimasto e non scalano nulla, quindi una doppia chiamata non accorcerebbe niente.
- È coerente con la regola: senza un prossimo inizio turno, «fino all'inizio del tuo prossimo turno» finisce con l'incontro. Quello che dura di più (Benedire 10 round, Persistente a 3 round) resta e cala al turno successivo, come per un minuto fuori combattimento.
- Se l'iniziativa si azzera durante il proprio turno, `endedTurnKey` restituisce null (`isInitiativeResetTransition`), quindi niente fine turno in più dopo il reset. `endOneRoundBuffs` toglie anche i bonus a un round `turn-end`, come Finale Furioso, che con l'incontro finito non hanno più senso.
- Rage della #702: `stopRaging`, poi `clearRageTempHpLock` nel reset, nell'ordine giusto: l'attesa che la fine della Furia avvierebbe viene tolta subito.

---

## Ricontrollo del delta (0f4a1d569)

Delta da b7634fe27: 93678c6e3, 7f18718e9, 20e6d425d, 0f4a1d569. Revisione in sola lettura; nessun test lanciato.

### Esito: 0 alte, 0 medie, 0 basse. Approvabile.

### 1. Composizioni accese dalla libreria
- **Durate verificate sulle description:**
  - Courageous Anthem: «1 round».
  - Lingering Composition: «cantrip composition with a duration of 1 round», 3 round con successo, 4 con successo critico, 1 con fallimento. Corrisponde al suggerimento e al tetto 4 (`maxOfferRounds`).
  - Inspire Heroics (Fortissimo): resta a 1, giusto. Fortissimo e Persistente chiedono tutte e due «la tua prossima azione», quindi non si sommano.
- **Conteggio:** il contatore cala all'inizio del turno, ma solo dopo una fine turno che l'ha visto (`ownTurnEnded`, come per i bonus).
  - Il bardo lo accende nel suo turno: dura fino al suo inizio turno successivo, cioè 1 round. Con 3 round dura fino al terzo inizio turno.
  - Nessuna durata si accorcia: chi lo accende prima del proprio turno lo tiene per tutto il turno.
- **Chi ha il contatore:**
  - solo `activateLibraryEffect`, cioè l'accensione dalla libreria (desktop e telefono passano da `DesktopCharacterLayout`);
  - `activateEffect` per i doni del GM e le offerte accettate resta senza contatore;
  - gli effetti ricevuti (`fromAlly`) continuano a calare come prima;
  - gli effetti già salvati non hanno `roundsRemaining`, quindi restano come sono.
  - `migrateCharacter` conserva `ownTurnEnded`.
- **Iniziativa azzerata:** cadono solo le carte proprie con 1 round rimasto, come `endOneRoundBuffs`. Nessuno scontro con `initiativeClearedAt`, che è la stessa via di `applyCombatResetEffects`.
- **Riaccendere** una composizione rinnova la carta invece di duplicarla; gli altri effetti di libreria restano come prima.

### 2. Voci preimpostate di «+Bonus»
- **Durate e bonus verificati sui JSON degli incantesimi:**
  - Bless: «1 minute» = 10 round, +1 di stato ai tiri per colpire.
  - Heroism: «10 minutes» = 100 round, +1 di stato.
  - Mystic Armor: «until your next daily preparations» = `expiry: 'daily'`, +1 di oggetto alla CA.
  - `buffPresets.test.ts` legge durata, bonus e nome dai dati, quindi resta legato all'incantesimo.
- **`expiry: 'daily'`:**
  - i contatori dei turni la ignorano, perché agiscono solo con `duration` definita o con `'turn-end'` esplicito; nessun lettore tratta `expiry` come «c'è un valore, quindi fine turno»;
  - cade col riposo (`expireTemporaryBuffs`, unica via del riposo: `RestModal`);
  - `normalizeBuffs` la conserva (spread).
- **Bonus già salvati:** non cambiano. Il nome si scrive tradotto al momento dell'aggiunta e `getBuffDisplayName` non lo rilegge, quindi una vecchia «Benedizione» resta «Benedizione» con i suoi 3 round. `expireTemporaryBuffs` cambia solo per `expiry: 'daily'`, che nessun bonus vecchio ha.
- **Nomi:** «Benedire» e «Armatura Mistica» sono i nomi dell'app (il test li confronta con `getContentNameIt`).

### Fuori lista (preesistente, non della PR)
- I bonus messi in pausa (`pausedBuffs`) non passano da `expireTemporaryBuffs` al riposo. Un'Armatura Mistica o un Benedire in pausa sopravvivono al riposo. Vale già per tutti i bonus a tempo in pausa.

---

## Ricontrollo del delta (b7634fe27)

Delta da 7a47c5972: f8d306ac4, 04034363d, b7634fe27. Solo lettura.

### Esito: 0 alte, 0 medie, 0 basse. Approvabile, ma prima va unita la base (vedi «Unione con la base»)

### B1: risolto
- **Cosa cambia:** `shieldOnlyToOffer: true` su Recupero Schermato. `stillMeetsOfferRequirements` toglie la condizione dello scudo, sia nella pubblicazione (`getAllyOffers`) sia in `dropAllyOffersWithoutShield`.
- **Creazione invariata:** `meetsOfferRequirements` resta, quindi senza scudo, o con lo scudo rotto, l'offerta non si crea, come vuole «while wielding a shield».
- **Dopo, scudo riposto o rotto:** l'offerta resta, con `rounds: 1`, e cade all'inizio del prossimo turno del Comandante. È la regola: «until the start of your next turn or until they are no longer adjacent». L'adiacenza la toglie a mano chi riceve.
- **Il test tolto** («stays with the shield lowered and goes with a broken one»): **toglierlo era giusto.** Chiedeva che lo scudo rotto facesse cadere l'offerta, cioè il contrario della description. Lo sostituisce il test nuovo:
  - scudo riposto e scudo rotto, l'offerta resta con 1 round e il ricevente ha +1;
  - all'inizio del turno del Comandante l'offerta cade.
- **Ricetta 17:** corretta.
- Le altre voci con lo scudo non cambiano: Difesa a Tappeto, Scudi dello Spirito, Scudo dalle Frecce, Sicurezza Superiore.

### Durate all'inizio del turno: corrette, nessuna durata «fino alla fine del tuo prossimo turno» accorciata
- **Cosa cala all'inizio del turno:** i bonus (`buffs`), gli effetti ricevuti (`activeEffects.roundsRemaining`), le composizioni e le offerte. Restano alla fine del turno le condizioni, la Furia e gli altri timer di classe, come dice il censimento.
- **Chi crea bonus a tempo** (grep `duration:` nel codice): psichico (Calcolare le Minacce, «until the beginning of your next turn»), druido (Current Spell, «until the start of your next turn»), amp psichici (Inertial Barrier, «until the start of your next turn»), Finale Furioso, bonus messi a mano.
  - **Nessuno è «fino alla fine del tuo prossimo turno».** Quelli a 1 round, creati nel proprio turno, ora finiscono all'inizio del turno dopo, cioè dove dice il testo. Prima finivano alla fine dello stesso turno: erano troppo corti.
  - Gli unici `roundsRemaining` degli effetti attivi li scrive `allyEffects` (offerte ricevute).
- **Finale Furioso:** `expiry: 'turn-end'` e cala alla fine del turno. Il bonus vale per il solo Colpo del turno, quindi è giusto.
- **`ownTurnEnded`:** un bonus a tempo comincia a calare all'inizio del turno solo dopo che una fine del proprio turno lo ha segnato.
  - Creato nel proprio turno: dura fino all'inizio del turno seguente, giusto.
  - Messo da un alleato che agisce prima: copre tutto il proprio turno e finisce all'inizio del turno dopo. Dura qualcosa in più del «1 round» dell'alleato, mai meno. È un'approssimazione accettabile, perché la scheda non sa chi l'ha lanciato (Decisione 13 di W).
- **Combattimento finito:** `endOneRoundBuffs` toglie i bonus con 1 round rimasto. I più lunghi, i permanenti e quelli in pausa restano. Coerente con le offerte.
- **Fuori lista, non introdotto qui:** le voci preimpostate di `BuffBrowser.tsx` hanno durate che non sono quelle delle regole. Benedire 3 round invece di 1 minuto, Armatura Magica 1 round invece di fino ai preparativi giornalieri. Il cambio di questa PR le sposta di qualche turno, nella direzione più lunga. Da correggere a parte.

### Iniziativa azzerata e `initiativeClearedAt` della #702
- **Cosa cambia:** `endedTurnKey` ora restituisce null quando `isInitiativeResetTransition` è vero. Prima, al 1° round, azzerare l'iniziativa nel proprio turno contava come fine del turno; dal 2° round no, perché il round tornava indietro. Ora il comportamento è lo stesso a ogni round.
- **Nessun contrasto con la #702.** `clearInitiativeFields` scrive nello stesso aggiornamento `currentTurn: ''`, `round: 1` e `initiativeClearedAt`, quindi la fine dell'incontro (`isEncounterEndTransition`) è sempre anche `isInitiativeResetTransition`.
  - In quell'istantanea della sessione la #702 fa `applyEncounterEndEffects`, che chiude la Furia e chiama `applyCombatResetEffects`. Con la #703 la reimpostazione toglie anche le offerte e i bonus a 1 round.
  - Il conto di fine turno non parte più. Il codice della #702 che lo faceva partire dalla scheda reimpostata (`current = reset`) diventa solo una precauzione, ma resta corretto.

### Unione con la base (`lavoro/migliorie-6` d6d338eae, con la #702)
Il branch non ha ancora unito la base. `merge-tree` dà **conflitto** in tre file:
- **`src/hooks/useTurnEffects.ts`:** tenere `initiativeClearedAt` nell'istantanea, `encounterEnded` e la scelta tra `applyEncounterEndEffects` e `applyCombatResetEffects`, `current = reset`, e il commento nuovo della #703.
- **`src/utils/turnEffects.ts`:**
  - `TurnSnapshot` con `initiativeClearedAt` e `isEncounterEndTransition`;
  - `applyCombatResetEffects` = `endOneRoundBuffs(endOneRoundAllyOffers(clearRageTempHpLock(resetEverReady(c))))`, con `applyEncounterEndEffects` che la chiama;
  - in `tickTurnEffects`: `tickBuffsAtTurnEnd` al posto di `tickBuffs`, niente `tickActiveEffects` né `tickCompositions`, e `tickRageTempHpLock` prima di `tickRage`;
  - l'`endedTurnKey` della #703.
- **`docs/MAPPA-APP.md`:** tenere tutte e due le parti.

Dopo l'unione vanno rilanciati `turnEffects.test.ts`, `allyOffersManual.test.ts`, `allyEffects.test.ts`, `allyShieldOffers.test.ts` e i test della Furia della #702 (`rageTempHp`, `barbarianRage`). Va ricontrollato anche il diff dell'unione.

---

## Prima lettura (punta 7a47c5972)

- **Base:** `lavoro/migliorie-6` = merge-base cad54a4fd.
- **Metodo:** solo lettura (diff, description JSON, manuali). Nessun test lanciato.

## Esito: 0 alte, 0 medie, 1 bassa

Non si approva finché non è risolto B1.

## Rilievi

### B1 (bassa): Recupero Schermato cade se il Comandante toglie lo scudo o se lo scudo si rompe
- **Dove:** `allyBuffCatalog.ts`, voce `ability:commander:shielded-recovery`. Ha `requiresShield: 'held'` senza `pausesWithoutShield`, quindi `dropAllyOffersWithoutShield` la cancella appena lo scudo non è più imbracciato o è rotto. La ricetta 17 del report lo dà per voluto: «tolto lo scudo, tornano CA 20 e Riflessi di prima».
- **Regola** (description del talento, Comandante 4):
  - l'uso: «When you use Battle Medicine on an ally **while wielding a shield**»;
  - la durata: «they gain a +1 circumstance bonus to AC and Reflex saves that lasts until the start of your next turn or until they are no longer adjacent to you, whichever comes first».
  - Lo scudo è una condizione del momento in cui si usa Medicina da Battaglia, non della durata. La fine la danno solo l'inizio del tuo prossimo turno e la perdita dell'adiacenza.
- **Effetto al tavolo:** il Comandante blocca con lo scudo, lo scudo si rompe (oppure lo ripone) prima del suo turno, e l'alleato perde +1 a CA e Riflessi che la regola gli lascia.
- **Correzione:**
  - `requiresShield: 'held'` deve servire solo a creare e pubblicare l'offerta (`meetsOfferRequirements`), non a farla cadere dopo;
  - quindi `dropAllyOffersWithoutShield` deve saltare questa voce: per esempio un campo come «solo all'offerta», oppure l'esclusione delle voci `'held'`;
  - la ricetta 17 va corretta: tolto lo scudo, il bonus resta fino all'inizio del turno del Comandante.
- **Le altre voci con lo scudo sono giuste:**
  - Difesa a Tappeto e Scudi dello Spirito: «until … you no longer have your shield raised» / «until you're no longer raising your shield»;
  - Scudo dalle Frecce: un solo attacco, con la spunta;
  - Sicurezza Superiore: «if your shield is raised», si ferma e torna;
  - paragone dello Scudo: «When you have your shield implement raised».

## Punto 4: la scadenza delle offerte (controllato con attenzione)
- **Regola:** Player Core, «Durations»: in round, «decreases by 1 at the start of each of the spellcaster's turns».
- **Cosa fa ora il codice:**
  - `tickManualAllyOffers` passa da `tickTurnEffects` (fine turno) ad `applyTurnStartEffects` (inizio turno);
  - `useTurnEffects` chiama una sola volta per turno sia l'inizio sia la fine (`claimTurnMark`).
- **Nessuna durata si accorcia né si allunga senza ragione.** Le voci del catalogo con `rounds: 1` sono tutte «for 1 round» oppure «until the start of your next turn»:
  - Inno Coraggioso, Tripla Velocità, Benedizione della Sfida;
  - Difesa a Tappeto, Scudo dalle Frecce, Recupero Schermato, Scudi dello Spirito e le composizioni a un round.
  - **Prima:** un'offerta creata nel proprio turno, che scalava alla fine di quel turno, scadeva subito. L'alleato la perdeva nei turni dei nemici: era troppo corta.
  - **Ora:** dura fino all'inizio del prossimo turno di chi offre, come dice la regola.
  - **Durate lunghe** (10 o 100 round, cioè 1 o 10 minuti): ora sono N inizi di turno esatti; prima erano un turno in meno.
  - **«Fino alla fine del tuo prossimo turno»:** nel catalogo non c'è nessuna voce così (grep). Non c'è quindi una durata che, contata all'inizio del turno, durerebbe un giro in più.
- **Iniziativa azzerata:** `endOneRoundAllyOffers` toglie le offerte con 1 round rimasto. Chi offre non avrà un altro inizio di turno in quel combattimento, quindi è giusto. Le offerte di minuti restano, come prima.
- **Test:** quello nuovo «ogni voce del catalogo con una durata dura quanto dice» copre tutte le voci: nessun tick a fine turno, N−1 inizi lasciano 1 round, l'N-esimo la toglie. Il test vecchio sui 3 round è riscritto sulla regola, non per avere il verde.
- **Limite che resta, non nuovo:** senza sessione del GM i round non calano, né all'inizio né alla fine, perché `useTurnEffects` gira solo dentro una sessione.

## Punti 1-3
1. **Blasonare l'Energia, effetto di libreria.** Description del talento: scudo «circumstance bonus to saving throws against that damage type … Shield Block … resistance … half your level if you have a domain spell»; arma «extra 1d4 … 1d6 with a domain spell».
   - La correzione dà 1d4 o 1d6 con il predicato del dominio, solo sull'arma blasonata. Prima l'interruttore dava i dadi a tutti i Colpi.
   - `ShieldResistance` = `floor(@item.level/2)`, letta solo con `matchingDomain === 'yes'` (`emblazonShield.ts:54`).
   - Togliere gli interruttori della #699 elimina la doppia applicazione. Le ricette S1-S3 sostituiscono le tre vecchie.
2. **Rinforziatore Scintillante (Sparkling Targe):** la Durezza dello scudo cresce della resistenza di Cascata Arcana.
   - Azione Arcane Cascade: resistenza 1, 2 con Weapon Specialization (7°), 3 con Greater (15°). È la progressione `arcane-cascade-damage`, solo con la posizione accesa e lo scudo non rotto.
3. **Scudi magici e offerte.**
   - Scudo: Durezza 5, +5 ogni 2 ranghi.
   - Scudo di Vetro: Durezza 2/4/7/10/12, 1d4, poi 3d4…6d4.
   - Scudo di Fuoco: Durezza 10, 40 PF +10 e +1d6 ogni 2 ranghi, resistenza al freddo.
   - Paragone dello Scudo, TS di stato (decisione 10 di W): d'accordo. Il bonus ai TS che il paragone estende è quello dell'adepto, che Battlecry! dà come «status bonus to your saves against spells».

## Conflitti di unione
- **Con la #702 (claude/fix-true-shapeshifter):** conflitto in `src/utils/turnEffects.ts` e in `docs/MAPPA-APP.md`. Chi unisce per secondo deve tenere:
  - `applyEncounterEndEffects` della #702;
  - `endOneRoundAllyOffers` e il tick all'inizio del turno della #703.
- **Con la #704 e la #705:** unione pulita.

## Fuori lista
- Implemento Scudo del Taumaturgo rotto: per il manuale dà ancora il suo bonus meno 1. La scheda non lo modella, né per il Taumaturgo né per il paragone. È preesistente, non di questa PR.
