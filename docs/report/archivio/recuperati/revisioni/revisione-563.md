# Revisione #563: campo PNG nell'iniziativa del GM

PR in bozza #563, branch `claude/png-iniziativa-649b54` (head `cee964916`), verso `lavoro/migliorie-6`. La revisione è in sola lettura.

## Esito: 0 alte, 0 medie, 0 basse. Pronta per il merge

## 1. `firestore.rules` (invariato): nessuna modifica serve
- **Documento sessione:**
  - l'update del GM (r. 42) non limita le chiavi;
  - l'update gmless (r. 44) limita solo le chiavi di primo livello (`monsters` compreso), non i campi delle voci dentro l'array.
- **Tiri:** `rolls/{id}` e `gmRolls/{id}` (r. 116-121, 168-173) controllano `uid`, `id`, `visibility`, `kind` e i timestamp, senza `hasOnly`. Quindi `monsterIsNpc` è permesso.
- **Archivio dei mostri:** `users/{uid}/**` è libero per il proprietario.
- **Documenti con elenco di chiavi:** gli unici sono `shares`, `gifts`, `gmState` (`monsterStats` con `stats`, `notes`), `order` e `decks`. Nessuno di questi riceve `isNpc`.

## 2. Documenti vecchi e niente `undefined`
- **Valore scritto:** `npcField()` dà `{ isNpc: true }` oppure `{}`, mai `false` o `undefined`. Lo usano:
  - `addSessionMonster`;
  - `addMonsterCopies` (template `isNpc: m.isNpc`, anche se `undefined`);
  - `monsterInitiativeEntry`;
  - `syncMonsterInitiative`.
- **Spegnimento:** `setCombatantNpc` toglie la chiave invece di scrivere `false`, e restituisce lo stesso array se non cambia nulla, così non avviene nessuna scrittura.
- **Altri percorsi:**
  - `prepareMonsterRoll` aggiunge `monsterIsNpc` solo se è `true`;
  - `sessionRollPayload` salta già i campi `undefined` e passa da `JSON.stringify`;
  - l'editor cancella la chiave quando si toglie la spunta;
  - `cleanGMMonster` tiene solo `true`;
  - il cloud dei mostri ripulisce con `JSON.parse(JSON.stringify())`.
- **Documenti vecchi:** si leggono come prima. Tutti i lettori usano `e.isMonster && e.isNpc`, e `undefined` vale «non PNG».
- **Il segno non si perde:**
  - `splitMonsterStats` / `mergeMonsterStats` tolgono solo `hp`, `ac`, `note` e `cooldowns`;
  - `updateSessionMonsterInitiative`, `applyGroupInitiative` e `syncMonsterInitiative` spargono la voce esistente. Il terzo tiene apposta la scelta attuale del GM quando il tiro viene corretto.

## 3. Ordinamento
`sortInitiative`, `appendCombatant` e l'ordine manuale non sono toccati. `isNpc` non entra in nessun confronto.

## 4. Stringhe
Le 5 chiavi (`gm.npcTag`, `npcField`, `npcFieldHint`, `npcToggle`, `npcToggleHint`) ci sono sia in `en.ts` sia in `it.ts`, alla stessa riga. «PNG / personaggio non giocante» è il termine italiano corrente.

## 5. CSS (secondo `docs/CSS-MAPPA.md`)
Nessuna regola globale: tutte le classi sono nuove e restano nel proprio file.
- **`gm-session.css`:**
  - `.gm-combatant-kind.npc`;
  - `.gm-combatant-row.gm-combatant-npc:not(.gm-combatant-current)`: il bordo non copre quello del turno corrente;
  - `.gm-combatant-npc .gm-combatant-name`: specificità pari a `.gm-combatant-main .gm-combatant-name` e dichiarata dopo, quindi vince; resta sotto il colore oro del turno corrente (0,3,0);
  - `.gm-npc-tag`, `.gm-npc-toggle`;
  - `.gm-add-creature .gm-add-creature-quick-npc`.
- **`sheet-initiative.css`:** `.sheet-initiative-row-npc` cambia solo il colore del bordo di `-row-monster`. A parità di specificità viene dopo, quindi vince.
- **`mobile-character-sheet.css`:** dentro il blocco mobile già esistente.
- **`gm-monsters.css`:** `.gm-panel .gm-npc-field` batte `.gm-panel label` (che è flex in colonna) e `.gm-panel input`.
- Niente `!important` e niente stili inline.

## 6. Builder e scheda
Il builder e le pagine non sono toccati. I componenti del giocatore cambiati sono solo le viste dell'iniziativa condivisa:
- `SheetInitiativePanel`: l'etichetta «PNG» al posto di «Mostro» e il colore;
- `MobileInitiativePanel`: classe `npc` e piccolo «· PNG»;
- `SharedInitiativeTable`: l'interruttore solo con `manage`, cioè gmless o GM, attraverso `gm={manage}`.

## Note (non rilievi)
- In `SessionPanel` lo span `gm-combatant-kind npc` ha ancora `title` e testo nascosto «Mostro»: chi usa un lettore di schermo sente «Mostro … PNG». È coerente con il dato (il PNG è una voce del lato mostri, e la PR lo dice esplicitamente), ma volendo il title potrebbe dire «PNG».
- Il bordo sinistro di 4 px sulla riga PNG del tracciato (le altre righe hanno il bordo normale) sposta il contenuto di qualche pixel. Da guardare nel browser, a 1440 e nel GM mobile.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view`;
- `git fetch`, `git diff`, `git show`, `git grep`.

## Non verificato
- Nessun test eseguito (`gmSessionNpc.test.ts`, `IniziativaPng.dom.test.tsx`, guardie).
- Nessuna prova contro Firestore reale né nel browser. Il rifiuto dalle regole è escluso leggendo `firestore.rules`.
- Da ricontrollare nel browser:
  - colore e bordo della riga PNG nel tracciato del GM (desktop e GM mobile);
  - etichetta «PNG» nella scheda del giocatore e nel pannello mobile a 375.
