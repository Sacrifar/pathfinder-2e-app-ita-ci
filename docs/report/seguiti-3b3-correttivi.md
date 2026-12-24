# Seguiti 3b-3 correttivi (banner critico che segue l'esito; nota Desperate Swing)

## Esito
Fatto, entrambi i punti. Commit sul branch del worktree (hash nel messaggio al coordinatore). Nessun push.

## File e comportamento
(i) Banner «Naturale 20 / Successo critico» (media)
- Prima: `isCritSuccess` / `isCritFailure` dipendevano solo dal d20 (`d20 >= critOnNatural`), quindi con Savage Critical / Piercing Critical / Keen Flair (19) un 19 che con la CA digitata dà «Fallimento» mostrava comunque il banner critico.
- Ora: nuova funzione pura `rollBanner(roll, outcomeDegree)` in [src/utils/rollBanner.ts](../../src/utils/rollBanner.ts). Senza esito (nessuna CA/CD digitata) restituisce i flag di prima (solo d20); con l'esito calcolato (`resolveDegree`/`checkRollOutcome`/`saveRollOutcome`) il banner critico è `grado === 3` e quello di fallimento critico `grado === 0`.
- [RollOutcome.tsx](../../src/components/common/RollOutcome.tsx): nuova prop opzionale `onOutcome(rollId, degree|null)`, chiamata da un `useEffect` quando il grado cambia (null finché non c'è la CA/CD). Lo stato del CD resta nel componente.
- [GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx): tiene `{id, degree}` dell'ultimo tiro (legato all'id: un tiro nuovo riparte senza esito), calcola `banner = rollBanner(...)` e lo usa per i due banner e per la classe `crit-success`/`crit-failure` del totale. Il titolo del banner è «NATURALE 20!» + «SUCCESSO CRITICO» solo se il d20 è davvero 20; con un 19 (o un critico per +10) c'è solo «SUCCESSO CRITICO» (idem «NATURALE 1!» / «FALLIMENTO CRITICO»). Nessuna stringa nuova.
- [WeaponsPanel.tsx](../../src/components/desktop/WeaponsPanel.tsx): la soglia dell'ikon Esemplare (Branched Tree of Pain, 19 su perforante/tagliente) non era tra le `degreeStatics`, quindi con la CA digitata il banner che ora segue l'esito non l'avrebbe più mostrata. Ora è una regola di grado (`success → to-critical-success`, `when.natural` = soglia) in `degreeStatics`, e `critOnNatural` si ricava da `criticalNaturalOf` sulle stesse regole (una sola fonte).
- Il tiro pubblicato/in cronologia (`isCritSuccess` nel DiceRoll, storico, pannello sessione) non cambia: segue ancora il d20; vedi «Non verificato».

(ii) Nota Desperate Swing (bassa)
- [errataSystem.ts](../../src/data/errataSystem.ts) `EFFECT_EXTRA_NOTES['Desperate Swing']`, `en.ts` e `it.ts` (`effects.note.desperateSwingOneStrike`): tolta la frase sul MAP (già nella description), resta «un solo Colpo». EN: «Only for one Strike: switch the effect off after that Strike»; IT: «Vale per un solo Colpo: spegni l'effetto dopo quel Colpo».

## Comandi eseguiti (con risultato)
- `git merge lavoro/k16-3b` (ff/merge pulito), `npm install`, `npm run generate:pf2e-data` (serviva: dati generati vecchi nel worktree facevano fallire `getEffectByName('Desperate Swing')`).
- `npx vitest run` su rollBanner.test.ts, RollOutcome.test.tsx, attackRollDegree.test.ts, effectSuggestions.test.ts, rollFrom3DResults.test.ts: 5 file, 47 test verdi.
- `npx tsc -b`: 0 errori.
- `npx eslint` sui file toccati: 0 errori (3 warning `react-refresh` già presenti in GlobalDiceDisplay.tsx, non miei).
- `npm run check:delegato -- --base lavoro/k16-3b ...`: vedi messaggio al coordinatore.

Test nuovi: [src/utils/rollBanner.test.ts](../../src/utils/rollBanner.test.ts):
- senza CA: d20 19 con soglia 19 → banner critico, 1 → fallimento critico, 12 → nessuno (come oggi);
- 19 con Savage Critical e totale che non raggiunge la CA (15 vs 20) → fallimento, nessun banner;
- 19 con Savage Critical e totale 21 vs CA 20 → successo critico (grado alzato) → banner; senza la regola → successo, niente banner;
- 20 naturale che non basta e 1 naturale che resta successo → nessun banner;
- grado 3/0 accende i banner anche con d20 diverso da 20/1; tiro con due d20 senza d20 singolo.

## Da ricontrollare nel browser
- Scheda → arma con Savage/Piercing Critical o Keen Flair (19) → tira l'attacco, nella finestra dadi digita una CA che il totale NON raggiunge con un 19 naturale: il banner critico sparisce e compare «Fallimento»; digita una CA che il totale raggiunge: «Successo critico» e banner critico (titolo solo «SUCCESSO CRITICO», non «NATURALE 20!»), a 1440 e 375 px.
- Stesso tiro prima di digitare la CA: banner come prima (19 → critico). Poi svuota il campo: il banner torna a seguire il solo dado.
- Un 20 naturale con CA molto alta (totale sotto di 10+): niente banner critico; un tiro salvezza/abilità con CD digitata: banner coerente con il grado mostrato.
- Ikon Esemplare con Branched Tree of Pain (L18+): 19 con arma perforante/tagliente legata, CA digitata raggiunta → «Successo critico».
- Effetti attivi → Desperate Swing: nota breve «Vale per un solo Colpo…» senza ripetere il MAP.

## Non verificato
- Nessun browser aperto (come da regole): l'effetto visivo del banner e il comportamento del `useEffect`/stato in `GlobalDiceDisplay` non sono provati a schermo, solo la logica pura con test e `tsc`.
- Il DiceRoll pubblicato in sessione (`isCritSuccess`) e lo storico dei tiri restano legati al d20: un 19 con Savage Critical che manca la CA può comparire «critico» nello storico/GM. Non toccato (SessionPanel, rollPublishing, esclusi dal brief).
- Il titolo «NATURALE 20!»/«NATURALE 1!» ora compare solo con d20 = 20/1 anche senza CA (con un 19 prima si leggeva «NATURALE 20!»): scelta mia, da confermare.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un worktree con dati generati vecchi fa fallire test che citano effetti nuovi (`getEffectByName('Desperate Swing')` undefined → 2 test rossi) → `check:delegato` (o un pre-test) potrebbe avvisare quando `src/data/generated/*` è più vecchio di `src/data/custom-items`/`effect-library.json` e suggerire `npm run generate:pf2e-data`.

---

# Secondo giro (correttivo dopo la revisione): i flag del tiro salvato/pubblicato seguono il grado

## Esito
Fatto, entrambi i punti. Commit sul branch del worktree (hash nel messaggio al coordinatore); prima `git merge lavoro/k16-3b`. Nessun push.

## File e comportamento
1. (media) `isCritSuccess`/`isCritFailure` del DiceRoll seguono il grado contro la CA/CD, non solo il d20.
   - Il problema: il tiro viene creato e pubblicato PRIMA che il giocatore digiti la CA, quindi i flag nascono dal solo d20; la CA arriva dopo, dentro `RollOutcome`.
   - [rollBanner.ts](../../src/utils/rollBanner.ts): nuova `flagsForOutcome(roll, base, grado)`, che riusa `rollBanner` (una sola regola per banner e tiro): con grado → flag del grado (3 critico, 0 fallimento critico); con `null` → flag `base` del solo dado.
   - [useDiceRoller.tsx](../../src/hooks/useDiceRoller.tsx): nuovo `setRollOutcomeDegree(id, grado|null)` nel contesto. Ricalcola i flag, aggiorna lo stato (storico) e, se cambiano, ripubblica il tiro alla sessione con lo stesso id (il documento è a id deterministico: la correzione sostituisce, non duplica; stessa via di `shareSessionRoll(withoutLanded(...))` di prima). Se i flag non cambiano non ripubblica. I flag originali del solo dado si ricordano in un ref (per ripristinarli se il campo CA viene svuotato) e si scartano quando i dadi 3D atterrano (`updateLastRollWith3DResults` ricalcola dal dado). Un tiro ancora in attesa dei dadi 3D non è pubblicato: non si ripubblica, uscirà finale all'atterraggio.
   - [GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx): `onOutcome` chiama anche `setRollOutcomeDegree`, quindi storico, tiro pubblicato e pannello GM leggono i flag corretti. Banner invariato (stessa funzione).
   - Dichiarato: ho toccato il punto in cui il DiceRoll viene aggiornato/pubblicato (`useDiceRoller.tsx`), come autorizzato; `rollFrom3DResults.ts:164` NON toccato: al landing ricalcola dal dado come prima (l'esito riparte da zero perché `RollOutcome` si rimonta col campo vuoto).
2. (bassa) [errataSystem.ts](../../src/data/errataSystem.ts) `EFFECT_EXTRA_NOTES['Desperate Swing'].text` ora identico a `effects.note.desperateSwingOneStrike` di `en.ts`: «Only for one Strike: switch the effect off after that Strike» (senza punto finale).

## Comandi eseguiti (con risultato)
- `git merge lavoro/k16-3b`: pulito.
- Nuovo test [useDiceRollerOutcome.test.tsx](../../src/hooks/useDiceRollerOutcome.test.tsx) (provider vero montato con `fakeReactRoot`, `shareSessionRoll` simulato): 19 con soglia 19 che manca la CA (grado 1) → `isCritSuccess` false nello stato E nel tiro ripubblicato (`shared[1]`); 19 che colpisce (grado 3) → resta true, nessuna ripubblicazione; senza CA (`null`) → flag del dado come oggi, svuotare il campo li ripristina e ripubblica; critico per +10 senza 20 naturale e 1 naturale che resta successo; id sconosciuto → nulla.
- `npx vitest run` su useDiceRollerOutcome.test.tsx, rollBanner.test.ts, RollOutcome.test.tsx: 3 file, 12 test verdi. `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 errori (4 warning `react-refresh` già presenti).
- `npm run check:delegato -- --base lavoro/k16-3b`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
- Collegato a una sessione GM (con 2 browser: giocatore e GM): tira un attacco con arma a soglia 19 (Savage/Piercing Critical, Keen Flair) uscendo un 19, digita una CA che il totale NON raggiunge: nel registro tiri del GM (pannello sessione) e nello storico della finestra dadi il tiro non è più segnato come critico; svuota il campo: torna critico; digita una CA raggiunta: critico.
- Una nuova prova dopo i dadi 3D (atterraggio): il campo CA riparte vuoto e i flag sono quelli del dado.

## Non verificato
- Nessun browser e nessuna sessione Firestore reale: la ripubblicazione è provata con `shareSessionRoll` simulato; che il documento a id deterministico sia sostituito (e non duplicato) in Firestore si basa sul commento esistente in `gmSession.ts` («Deterministic document ID means retries replace the same roll»).
- Altre note di `EFFECT_EXTRA_NOTES` hanno testo di riserva diverso dalla stringa di `en.ts` (es. Orchestral Brooch: «Applies to one Performance check…» vs «Only for one Performance check…»): non toccate (fuori dal brief).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: test che confronti, per ogni voce di `EFFECT_EXTRA_NOTES`, `text` con `en[key]` (le due copie divergono: Desperate Swing, Orchestral Brooch…) → un test in `errataSystem` o `effectSuggestions` lo vedrebbe.
