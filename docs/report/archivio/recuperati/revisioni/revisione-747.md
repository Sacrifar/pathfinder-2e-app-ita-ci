# Revisione PR #747: fix QA n264, Inventore e rune

Punta `33cff9f4a`, base `lavoro/migliorie-6` (83dc09f3f). Diff di 25 file, +829 −49; letto anche il report `docs/report/fix-qa-n264-inventore.md` (decisioni 1-12, ricette 1-16). Gravità secondo la «Scala delle gravità» di `docs/QA-PLAYBOOK.md`.

## Esito

**Approvabile: 0 bloccanti, 0 alte, 0 medie, 0 basse.** Ci sono solo due note cosmetiche, che non sono errori.

## Rune contro la description del JSON

Ho letto la `description` di `src/data/pf2e/equipment/<runa>.json`. Per Infuocata superiore e Vitalizzante superiore ho controllato anche il .txt di GM Core.

| Runa | Description | Nel codice | Esito |
|---|---|---|---|
| Infuocata | 1d6 fuoco a colpo, «plus 1d10 persistent fire damage on a critical hit» | `damage` 1d6 + `criticalPersistent` 1d10 | corretto |
| Infuocata (Superiore) | 1d6 + «2d10 persistent fire … on a critical hit» | 1d6 + 2d10 | corretto |
| Flaming Burst (legacy, `unsupported`) | come Infuocata | 1d6 + 1d10 | corretto |
| Decadimento | 1d4 vuoto a colpo; «on a critical hit, the target takes 2d4 persistent void damage» | `damage` 1d4 + `criticalPersistent` 2d4 | corretto |
| Decadimento (Superiore) | 1d4 + 4d4 sul critico | 1d4 + 4d4 | corretto |
| Ferente | «extra 1d6 persistent bleed damage» a ogni colpo, nessun danno immediato | solo `persistentDamage` 1d6 | corretto |
| Cenerina / Superiore | `@Damage[1d4[persistent,fire]]` / `1d8` | `persistentDamage` 1d4 / 1d8 | corretto |
| Vitalizzante / Superiore | «extra 1d6 / 2d6 persistent vitality damage to undead» | `persistentDamage` + «solo se: il bersaglio è un non morto» | corretto. La Superiore prima non aveva nessun danno |
| Demolitrice | `1d6[persistent,force]`; «On a critical hit … 1d12 … instead»; solo contro costrutti | 1d6 `nonCriticalOnly` + 1d12 `criticalOnly`, con la condizione sul costrutto | corretto |
| Misericordiosa | «Any persistent damage the weapon would deal is negated» | `negatesPersistentDamage` → `dealtByWeapon` | corretto |
| Straziante | testo Remaster per gruppo d'arma | solo testo IT/EN; Flagelli «non puoi allontanarlo da te» = «can't move it away from you» | corretto |
| Tremolante | «…attempts to Disarm or Steal it» | riferimento grezzo `Compendium.…` tolto | corretto |
| Conduzione | crit 1d8 persistente dello stesso tipo | invariato nel comportamento (lo fa l'effetto «Condurre l'Energia»); aggiunta la frase al testo EN | corretto |

## Raddoppio sul critico e conteggio doppio

**Persistente solo sul critico non raddoppiato.** Riguarda Infuocata, Decadimento e l'1d12 della Demolitrice. In `runePersistentModifiers` c'è `multiplies: !criticalOnly && !onCritical`, e in `persistentStrikeButtons` il ramo `criticalOnly` produce un solo tasto (`crit-only`), senza ×2 né ×3. Corretto: quel danno è già l'effetto del critico (decisione 3).

**Persistente a ogni colpo raddoppiato** (Ferente, Cenerina, Vitalizzante): ha i tasti ×2 e ×3. È coerente con Player Core p. 407 («Doubling and Halving Damage»: su un critico si raddoppia il danno del Colpo) e con Foundry, che raddoppia il persistente dei Colpi critici. Un dubbio sul messaggio: se «mai raddoppiato» voleva dire anche queste rune, la regola dice il contrario. Il raddoppio qui è giusto, ed è lo stesso degli altri persistenti dei Colpi già presenti nell'app.

**Demolitrice.** Il tasto da 1d6 è `nonCriticalOnly`, quindi senza ×2; l'1d12 lo sostituisce sul critico. Se al tavolo si tirassero entrambi, per regola vale il più alto dello stesso tipo (decisione 8).

**Nessun conteggio doppio fra totale e tiro a parte.**
- Ferente, Cenerina, Vitalizzante e Demolitrice non hanno più `damage`, quindi nessun lettore dei dadi del Colpo li somma: carta, finestra, critico, stampa (`strikeData`) e costrutto (`a.damage += held.damage`).
- Infuocata e Decadimento tengono il dado immediato in `damage` e il persistente solo in `criticalPersistent`.
- Il campo `damage.persistent`, che nessuno leggeva, è stato tolto: `tsc` segnalerebbe un lettore rimasto.
- Per Misericordiosa, `dealtByWeapon` filtra prima dell'unione dei promemoria (`mergePersistentReminders`), quindi non resta nemmeno un promemoria senza numero. Il +1d6 immediato dell'Infuocata resta, come dice la regola: si annulla solo il persistente.
- Restano lo schizzo, il danno del compagno in supporto e il fuoco di Fiamme Funerarie (`notFromStrike`), che non sono danno persistente dell'arma.

## Spunte già salvate (decisione 7)

- Le rune senza `damage` non hanno più l'interruttore: `runePersistentModifiers` le include sempre (`rune.damage && !switchedOn.includes(id)` vale solo per le rune con dadi propri).
- Una voce `"<arma>|wounding"` rimasta in `character.activeConditionalDamage` viene letta solo da `activeRunesOf`. Per quelle rune nessun lettore usa più la lista, perché non hanno `damage` da sommare né `getElementalRuneDisplays` da mostrare. La voce resta inerte, non si perdono dati e non c'è bisogno di una migrazione.
- Infuocata e Decadimento: il tasto del critico segue la spunta del `+1d6` già salvata (decisione 1). Runa spenta, nessun tasto: coerente.
- Nel costrutto, `active` richiede `held.damage`. Per la Ferente è falso, ma il persistente arriva comunque, perché la runa non ha `damage`. Uno `state.runicDamage: true` salvato con la Ferente non aggiunge più nulla al danno dei Colpi: prima aggiungeva un «+ 1d6 bleed» immediato, che era sbagliato.

## Costrutto dell'Inventore

- `runeStrikeModifiers` si calcola solo con la Chiave di Volta Runica e una runa d'arma (`held.kind === 'weapon'`).
- I tasti compaiono sotto ogni Colpo con `PersistentStrikeButtons compact`; in forma a muro no (`!constructStats.wall?.active`), come i tiri del Colpo.
- Il CSS della riga `.optional-ticks` è importato dal componente, perché il costrutto lo usa senza altre spunte.
- Il costrutto non riceve il +1 di «Burn It!», che è un talento del personaggio (decisione 4).
- Lo spazio in «CA 22 · Percezione» è corretto (`InventorModal.tsx`).

## Stampa

- `printStrikes.ts`: note `runePersistentNotes` (solo i tasti senza `multiply`: base e «solo su colpo critico», con la condizione). Le spunte vengono lette con `activeRunesOf(…, itemKey(item))`, la stessa chiave di `strikeData.ts:439` per il danno stampato. La nota dell'Infuocata compare solo con la runa accesa, come sulla carta.
- `printCompanions.ts`: le stesse note sotto ogni Colpo del costrutto, accanto a quella della torretta.
- Le note entrano nel calcolo dell'altezza (lo dice il report). Con molte armi può comparire un «+N altri»: è un effetto voluto, non un errore. Va guardato nel browser (ricetta 12).

## Altri punti

- **Caselle a 375** (`inventor-modal.css`): `:where(.inventor-modal-content) .inventor-mod-slot > input[type="checkbox"] + .inventor-mod-slot-label` ha specificità 0,3,1 e batte il `min-width: 220px` di `.inventor-mod-slot-label`. Le misure del delegato (311×78 → 311×48) sono coerenti. Le righe con un menu (`select`) non vengono toccate.
- **«[Estinzione]»** (`ruleSourceName.ts`):
  - gli id `…#rune:…` passano da `armorRuneNameIt`, quelli `ancestry-feature:…` da `localizeSourceByKind('ancestry')`, `aquatic-combat` da `localizeSourceByKind('effect')`;
  - il ramo per id di entità resta com'era;
  - stirpe e Combattimento Acquatico oggi non producono fonti, quindi sono coperti solo dal test del risolutore, come dichiarato.
- **Scelta delle rune:** «• 1d6 Sanguinamento (danno persistente)» usa la chiave esistente `spell.persistentDamage` in minuscolo. Nessuna chiave nuova.

## Note cosmetiche (non sono rilievi)

- **C1:** la nuova `descriptionIt` di Straziante usa il segno meno tipografico («−4», «−1,5 m»), mentre l'oggetto Straziante in `equipment.it.json` e gran parte dell'app usano «-4». Va uniformato solo se esiste già una regola.
- **C2:** Straziante, runa e oggetto, usa nomi di gruppo diversi («Randelli» / «Clava», «Armi in Asta» / «Asta»). Il delegato lo ha già segnalato in «Visto di passaggio»; è preesistente e fuori ambito.

## Preesistenti fuori ambito (dal report, confermati)

- Tremolante IT ha la frase del colpo critico, l'EN no; l'attivazione manca in entrambe.
- Misericordioso è al maschile, mentre le altre rune sono al femminile. Il testo EN non ha la frase sul bersaglio Affascinato.
- Decadimento: lo scudo sollevato che subisce lo stesso persistente è solo nel testo.

## Non verificato

Non ho lanciato test né suite e non ho aperto il browser. Le ricette 3-16 restano al QA, in particolare i tasti a 375 e la pagina stampata.
