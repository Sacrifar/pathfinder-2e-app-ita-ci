# Report S3: dadi degli impulsi (B008, B304, B305)

Delegato: riserva-b3 (worktree `riserva-b3-7fee79`, branch `claude/s3-dadi-8fb26e`, base `lavoro/seguiti` 211c967d). Coordinatore: Coord-A.

## Esito
Tutti e tre i punti sono fatti e coperti da test. `check:delegato --base lavoro/seguiti` è VERDE.

## Punti
- **B008, tipo di danno nel `title` dei bottoni Danno/Critico/Cura degli impulsi.** Il `title` dice ora «Tiro del danno: 2d6 fuoco» (EN «Damage Roll: 2d6 fire»), con un tipo per ogni termine: «2d6 fuoco + 1d4 fuoco persistente». Formato allineato al bottone delle armi (`<formula> <tipo>`); il critico resta «Danno critico: 2× …». Per l'Esplosione il tipo è quello effettivo già passato da `ImpulsePanel` (`effectiveType`); per gli altri impulsi è il tipo del tag `@Damage[…[fire]]`. Una cura non mostra il tipo, perché il bottone dice già «Cura».
- **B304, titolo della finestra dadi localizzato.** `.weapon-actions-title` usa `impulseWindowTitle()`, che passa per `nameParts` (nameIt / chiavi i18n dell'Esplosione) e non per `impulseName`, che è inglese. In italiano esce il `nameIt` dell'impulso, non «DASH OF HERBS».
- **B305, spunte armate nel `title`.** Il titolo è un'anteprima della stessa formula di `armImpulseDamage`: suffisso dadi + bonus cumulato per tipo, extra del critico, solo sul termine iniziale, solo con le spunte dello scope della finestra. L'anteprima NON consuma le spunte. `GlobalDiceDisplay` si iscrive allo store delle spunte (`useSyncExternalStore`), così il titolo si ridisegna quando si spunta o si toglie la spunta. Con l'Inno armato il titolo diventa «9d10+1 + 7d4 …», uguale al tiro.

## File cambiati
- `src/utils/impulseRollModifiers.ts`:
  - `ImpulseDamagePart.damageType?`
  - nuovo `extractTypedImpulseDamageParts`: `extractImpulseDamageParts` lo chiama e toglie il tipo, quindi forma e test invariati
  - `impulseDamageTypeLabel`
  - `splitImpulseDamage` aggiunge `damageType`/`otherDamageTypes` solo se le parti sono tipizzate
  - `getImpulseSecondaryDamage` aggiunge `damageType` sui tiri a parte che non sono cure
- `src/utils/impulseDamageTitle.ts` (nuovo): `formatImpulseDamageTitle`, `impulseWindowTitle`, e l'anteprima non consumante delle spunte (`previewArmedDamage`).
- `src/utils/impulseDamageTitle.test.ts` (nuovo, 12 test).
- `src/types/dice.ts`: `ImpulseRollData.otherDamageTypes?`; documentazione di `damageType` estesa a tutti gli impulsi.
- `src/components/common/GlobalDiceDisplay.tsx`: titolo della finestra, `title` dei bottoni danno/cura/critico, iscrizione alle spunte armate.
- `src/components/desktop/ImpulsePanel.tsx`: le parti di danno sono tipizzate (`extractTypedImpulseDamageParts`) e il tiro a parte passa `damageType`. Formule e tiri invariati.

Stringhe i18n nuove: nessuna. «persistente» viene da `localizeSpellDamage`, l'ordine «fuoco persistente» è come `invAct.type.persistent fire`.

## Prove (test)
- Impulso 2d6 fuoco: IT «2d6 fuoco», EN «2d6 fire», critico «2× 2d6 fuoco».
- Con l'Inno armato (+1 status): «2d6+1 fuoco» (critico «2× 2d6+1 fuoco»). La spunta resta armata dopo il titolo; dopo il tiro (`armImpulseDamage` → «2d6+1») il titolo torna «2d6 fuoco».
- 9d10 + 7d4 persistente con Inno: titolo «9d10+1 + 7d4» = formula del tiro.
- Spunta di un'altra finestra (altro scope): non entra né nel titolo né nel tiro.
- Retch Rust reale, Bardo 18 con Inno armato: i termini del titolo coincidono con quelli del tiro, ognuno seguito dal suo tipo.
- Nome della finestra: `nameParts` {en:'Dash of Herbs', it:<nameIt di prova>} → in IT il nameIt; Esplosione dalle chiavi i18n, mai «Elemental Blast» in IT.

## Comandi eseguiti
- `npm install`: ok.
- `npx vitest run src/utils/impulseDamageTitle.test.ts src/utils/impulseRollModifiers.test.ts`: 98 passati.
- `npx vitest run GlobalDiceDisplay.typedDice, courageousAnthem, impulseDamageTitle, impulseRollModifiers, penaltyStacking, strikeAttackSelector, __reference__/progressions, __reference__/specialistsExtras`: 220 passati, 3 saltati. Gli `it.skip` non sono nei miei file: check:delegato non trova residui.
- `npx vitest run src/audit/formulas.audit.test.ts --config vitest.audit.config.ts`: 14 passati.
- `npx tsc -b`: 0 errori. `npx eslint <6 file>`: 0 errori. Restano 3 warning, già presenti prima delle mie modifiche (react-refresh in GlobalDiceDisplay righe 107/203, useMemo in ImpulsePanel riga 298).
- `npm run check:delegato -- --base lavoro/seguiti --allow "…"`: VERDE.

## Cosa NON è verificato
- Nessun browser: il JSX della finestra (titolo e `title` dei bottoni) è verificato solo leggendo il codice e con i test delle funzioni che lo producono.
- Suite completa non lanciata (la lancia il coordinatore).
- Il `title` delle armi non mostra le spunte armate (es. Inno su un Colpo): stesso difetto di B305 ma lato armi, fuori dal brief e non toccato.
- L'anteprima delle spunte duplica la logica di `applyArmedToFormula` (`optionalRollStore.ts`, fuori area). Ignora le spunte `sharedAcross`, che oggi esistono solo per gli incantesimi. Se si preferisce un'unica fonte, aggiungere un'opzione "senza consumo" in `optionalRollStore.ts`.

## Da ricontrollare nel browser (1440 e 375 px)
- Cineticista in italiano, tab Impulsi, card di un impulso con danno (es. Dash of Herbs o Retch Rust): aprire la finestra dadi. Atteso: titolo della finestra col nome italiano, non «DASH OF HERBS».
- Stessa finestra, hover su «Danno»: atteso «Tiro del danno: <formula> <tipo>», con «fuoco persistente» per il persistente. Hover su «Critico»: atteso «Danno critico: 2× …».
- Bardo con Dedica del Cineticista e Inno attivo: nella finestra di un impulso spuntare l'Inno. Atteso: il `title` di «Danno» passa subito a «…+1 …»; togliendo la spunta torna senza +1; dopo il tiro la spunta è spesa e il titolo torna senza +1.
- Esplosione Elementale (fuoco, e aria con tipo elettricità): atteso `title` di «Danno» = «Tiro del danno: 2d6+N fuoco» / «… elettricità».
