# QA archetipi v4 — Area A2 (continuazione di A) — regola dei due talenti, Dedizione manuale, L1 Avenger/Vindicator, rimozione Battle Creed, EN

Data: 2026-11-08. Worktree `integrazione-fix` (branch `integrazione/fix-classi`, modifiche non committate). Dev server Vite porta 5244 (avviato da me, fermato a fine lavoro). Playwright/Chromium 1366x768, un solo browser. SOLO REPORT: nessuna modifica a `src/`.

## Metodo
Seed dichiarato: personaggio vuoto L4 con classe/caratteristiche via `make()` (nessun talento/archetipo; Ladro con divinita' Abadar). Tutto il resto con clic reali nella scheda `/sheet/<id>`: carta di scelta di Livello 1 (modale -> opzione -> Accetta), scelte figlie, ricerca e selezione nel selettore talenti, bottoni −/+ del livello. Stato letto da `localStorage` (`pf2e-characters`). Il difetto dello script di A e' corretto: nel `textContent` delle righe del selettore non c'e' spazio tra nome e "Liv", quindi ora confronto il nome esatto della prima riga (senza ⚠️). Script: scratchpad `qa/` (`ded2.mjs`, `ded3.mjs`, `l1*.mjs`, `bc*.mjs`, `en*.mjs`).

## 1. Regola dei due talenti dopo la Dedizione concessa — OK (nessun bug)
Palatine Detective (Investigatore, Metodologia Esoterica) e Bloodrager (Barbaro, Sangue Furioso), L4 -> L12, seconda Dedizione "Dedizione del Guerriero", terza "Dedizione del Ladro", talenti del Guerriero "Manovra di Base" (L6) e "Resilienza del Guerriero" (L8). Identici in entrambi.

| Passo | Atteso | Ottenuto |
|---|---|---|
| Dedizione concessa al L2 (bloccata) | non conta nel vincolo | `archetypeDedications = {}` |
| Seconda Dedizione (Guerriero) a L4, subito dopo la concessa | libera, nessun avviso | riga abilitata, nessun avviso; `dd.fighter = {dedicationLevel:4, featsCount:1}` |
| Terza (Ladro) a L6 con 0 talenti del Guerriero | avviso/blocco | **avviso non bloccante** arancione "⚠ Dedizione irregolare (regola dei due talenti). Puoi prenderla comunque. fighter richiede ancora 2 talento/i." — Seleziona abilitato |
| Terza a L8 con 1 talento | idem | stesso avviso, "ancora 1 talento/i" |
| Terza a L10 con 2 talenti | nessun avviso | solo "Prerequisiti: Destrezza +2"; presa: `dd.rogue = {dedicationLevel:10, featsCount:1}`, `dd.fighter.featsCount = 3` |

Quindi la regola e' un avviso non bloccante coerente con `feats.dedicationIrregular` ("Puoi prenderla comunque"). Il messaggio e' chiaro. Console: 0 errori.

- **L-1 [LOW]** Nell'avviso IT l'archetipo e' mostrato come slug inglese minuscolo: "fighter richiede ancora 2 talento/i" (atteso "Guerriero"). Probabilmente `c.archetypeName` usato grezzo in `feats.dedicationIrregularItem` (`FeatBrowser.tsx:710`).
- Non verificato: Barbaro Bloodrager "Furiasangue" con la scelta tradizione (Arcano/Divino) non e' stata ripresa in questo giro oltre al setup di A.

## 2. Dedizione class archetype scelta a mano (Guerriero L4 senza class archetype) — nessun crash
Guerriero L4 "Guerriero standard", slot di classe L2, ricerca per nome IT del solo risultato esatto.

| Dedizione | Selezionabile | Avviso | Dopo la presa |
|---|---|---|---|
| Dedizione del Detective Palatino | si' | **nessun avviso** (il talento non ha riga "Prerequisiti") | riga L2 "Dedizione del Detective Palatino" + riga read-only "Egida Mistica"; `dd["palatine detective"] = {dedicationLevel:2, featsCount:1}` |
| Dedizione del Vendicatore (Avenger) | si' | "Prerequisiti: Vendicatore (Ladro)" + "⚠ Non verificabile in automatico, controlla tu" | `dd.avenger` registrato |
| Dedizione del Furiasangue | si' | "Prerequisiti: Bloodrager" + stesso ⚠ | riga figlia "Scelta" (tradizione) incompleta + "Raccogliere il Sangue"; `dd.bloodrager` |
| Dedizione del Giustiziere (Vindicator) | si' | "Prerequisiti: Giustiziere (Cacciatore)" + ⚠ | `dd.vindicator` |

Comportamento osservato (nessuna spec certa, solo cosa fa):
- La Dedizione presa a mano **resta rimovibile** (riclic sullo slot: modale con Annulla/Svuota/Seleziona), a differenza di quella concessa che e' bloccata 🔒.
- Viene **registrata in `archetypeDedications`** ma **non apre il vincolo dei due talenti**: subito dopo (L4) "Dedizione del Ladro" ha solo "Prerequisiti: Destrezza +2", nessun avviso di irregolarita'. Coerente con `CLASS_ARCHETYPE_DEDICATION_COUNTS_IN_RULE = false` (`archetypeDedication.ts:201`, "decisione provvisoria 2026-11-08"): vale per qualunque Dedizione class archetype, concessa o presa a mano.
- Console: 0 errori in tutti e 4 i casi.
- **L-2 [LOW/osservazione]** La Dedizione del Detective Palatino manuale non mostra nessun avviso, mentre le altre tre si': il suo prerequisito (metodologia Esoterica) non e' nel testo del talento. Non e' un difetto di per se' (nessun crash, non bloccante), ma e' incoerente tra i class archetype.

## 3. L1 Avenger e Vindicator (L4 -> L3 -> L2 -> L1 -> L4) — OK
Avenger (Ladro, Specializzazione Vendicatore, divinita' Abadar) e Vindicator (Ranger, Vantaggio del Cacciatore Giustiziere). Confronto diff del testo completo della scheda (tab Azioni/Talenti/Difesa/Abilita'/Risorse/Dettagli) tra livelli consecutivi:
- L1: nessuna riga "Dedizione" ne' effetto della Dedizione (il talento e' del L2): sparisce correttamente il "+2 Circostanza – Religione (… Bersaglio marcato: Preda cacciata, Il bersaglio venera la tua divinita')" del Vindicator e il "+1 Stato – Tutti i tiri salvezza (Effetto con tratto: Divino)" dell'Avenger.
- L2: compaiono la riga 🔒 "Dedizione del Vendicatore / del Giustiziere" nello slot di classe e gli effetti sopra; talenti `avenger-dedication@2` / `vindicator-dedication@2` restano in `feats` a ogni livello (abbassare non cancella), ripristinati identici tornando a L4.
- Abilita' addestrate identiche a L1 e a L4 (Avenger: Intimidazione dalla specializzazione, Religione dal background, Furtivita'; Vindicator idem salvo Intimidazione): la Dedizione non concede training oltre la scelta, quindi nulla manca a L1.
- Planner a L1-L3: solo gli slot normali (Talento di stirpe/classe/abilita'/libero) incompleti perche' il personaggio di seed e' vuoto; nessuno slot vuoto anomalo, nessuna riga duplicata, nessun orfano. Console: 0 errori.
- Non verificato: che "Traccia/Costringere con Religione" dell'Avenger Dedication (alternativa di statistica, non un bonus) sia mostrata a L2+ (il tab Azioni non e' stato letto riga per riga); l'etichetta dell'effetto +1 Stato dell'Avenger riporta solo "Divino" (il testo del talento dice "incantesimi ed effetti divini che infliggono danni spirituali").

## 4. Rimozione del class archetype Battle Creed (Chierico) — **FALLISCE: orfano Robustezza**
- **H-1 [HIGH] Cambiando Dottrina da "Credo della Battaglia" a "Guerriero Sacro" (o "Chierico Chiuso") la Dedizione e Reactive Strike spariscono, ma Robustezza (Toughness) concessa dalla Dedizione RESTA.**
  Passi: Chierico L4 (divinita' Abadar) -> carta "Dottrina — Scelta" -> Credo della Battaglia -> Accetta -> scelta figlia Acrobazia/Atletica -> carta "Dottrina — Scelta" -> Guerriero Sacro -> Accetta.
  Atteso: spariscono Dedizione del Presagio di Battaglia, Robustezza concessa e relativa scelta (come per Warrior of Legend: Dedizione + Tenace spariscono).
  Ottenuto: in `feats` resta `{"featId":"toughness","level":2,"source":"bonus","slotType":"class","grantedBy":"battle-harbinger-dedication","choiceParentId":"battle-harbinger-dedication:class:2:1"}` (padre rimosso). Nel planner: "L2 Talento di classe = Robustezza" **e** "L2 Talento libero = Robustezza" (due righe, 2 occorrenze nel testo della scheda); lo slot di classe L2 risulta occupato (modale con Annulla/Svuota/Seleziona). Persiste dopo ricarica. Console: 0 errori.
  Con Chierico Chiuso: stesso orfano (`toughness` con `grantedBy: battle-harbinger-dedication`).
  Controllo di contrasto: Warrior of Legend -> "Guerriero standard" rimuove Dedizione e Diehard (nessun orfano), quindi il difetto e' specifico del grant a catena (`grantedBy` = talento invece di `class-archetype:…`/`class-feature:…`).
- **H-1b [HIGH, conseguenza]** Ripetendo la scelta Credo della Battaglia dopo l'orfano, la Dedizione e' in `feats` (`battle-harbinger-dedication@2`) ma lo slot di classe L2 mostra "Robustezza" (l'orfano lo occupa): **la riga 🔒 "Dedizione del Presagio di Battaglia" non e' piu' visibile** nel planner (resta solo la riga figlia "Dedizione del Presagio di Battaglia — Scelta = Acrobazia"), e Robustezza compare due volte.
- Con Credo della Battaglia attivo tutto il resto e' corretto: 🔒 Dedizione al L2, scelta Acrobazia/Atletica, Robustezza "Talento libero" L2, Semplicita' Mortale L1, Colpo Reattivo (L9 concesso).

## 5. EN, scheda Palatine L4 — OK
Cambio lingua EN con lo stesso personaggio (storage copiato nel contesto EN). Testo completo della scheda e modali di "Mystic Aegis", "On the Case", "Esoterica Methodology", "Pursue a Lead", "Clue In", riga "Palatine Detective Dedication" nel selettore talenti: **nessuna stringa italiana, nessuna chiave grezza**. Righe viste: "🔒 Palatine Detective Dedication", "MYSTIC AEGIS", "+1 Status – All saves (Palatine Detective Dedication: Effect with trait: Mental)", "Esoterica Methodology", "Methodology — Choice = Esoterica". Console: 0 errori.
- **L-3 [LOW]** "+4 proficiency – All skills" resta con "proficiency" minuscolo (come in IT, gia' L-2 di A).
- Il modale di "Clue In" termina con "Effect: Clue In" (testo del JSON). Non verificato se sia fedele al dato Foundry.
- La riga di sola lettura "Mystic Aegis" non mostra tratti/azione nel modale oltre trigger/requisiti/effetto (nessun bug certo).

## Riepilogo severita'
- HIGH: 2 (H-1 orfano Robustezza dopo cambio Dottrina; H-1b conseguenza sul re-pick, stessa causa)
- MEDIUM: 0
- LOW: 3 (L-1 slug "fighter" nell'avviso IT; L-2 Dedizione Palatine manuale senza avviso; L-3 "proficiency" non tradotto)

## NON verificato / non eseguito
- Mobile (non richiesto in A2).
- Ripetizione di 4 e 1 per le altre combinazioni (Bloodrager con la scelta tradizione; altre Dottrine oltre Guerriero Sacro/Chierico Chiuso).
- Nel giro EN il click sullo slot "Free Feat = Quick Identification" ha impiegato oltre 1 minuto per aprire il selettore (richiesta enorme: tutti i talenti); in un primo tentativo il browser e' andato in "Target crashed" con tutta la sequenza di clic. Non riprodotto in modo isolato: attribuito a carico del browser, non a un difetto confermato.
- Effetti del tab Azioni dell'Avenger Dedication (Religione per Costringere/Raccogliere Informazioni/Tracciare) non letti riga per riga.
