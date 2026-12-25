# Revisione #659 — Ladro e Barbaro: F-2, F-8, F-15 (BRIEF W)

Branch `claude/fix-qa-ladro` (8c88d0e43), base `lavoro/migliorie-6` a 7c9d8e523. Un commit, 10 file (5 di codice, 4 di test, en/it).

## Esito

**Da correggere: 0 alte, 0 medie, 1 bassa (B1).** F-2 e F-15 sono corretti.

## Rilievi

### B1 (bassa) — F-8: in inglese la CD resta «CD»

`rogueDebilitations.ts`, `getDebilitatingStrikeModifiers`: `suffix = ' (CD ${dc})'` vale per tutte e due le lingue. `source`, il testo mostrato in inglese, diventa quindi «Debilitating Strike: Slowed 1 (CD 28)». In inglese l'abbreviazione è «DC». Il test nuovo `rogueDebilitationsLabel.test.ts` conferma l'errore: si aspetta `(CD ${dc})` nella stringa inglese.
- Ricetta: interfaccia in EN, Ladro 12° con Critical Debilitation e debilitazione «critical» scelta → arma → spunta Colpo Debilitante: compare «(CD 28)».
- Rimedio: `' (DC n)'` in `source` e `name`, `' (CD n)'` in `sourceIt`. Correggere l'attesa del test.
- Il `name` aveva la stessa forma già prima. È preesistente, ma ora finisce nel testo visibile in EN.

## Punto per punto

### F-2 — prerequisito «Debilitating Strike»

- Causa: nell'elenco della classe il privilegio si chiama «Debilitating Strikes» (Ladro 9°), il file Foundry «Debilitating Strike». `reachedOfClass` non lo trovava, quindi il `GrantItem` dell'azione non arrivava al controllo dei prerequisiti (`prereqValidator` ~383 legge i `GrantItem` dei privilegi).
- Fix stretto: l'alias via `sourceName` (nome dall'uuid, già calcolato dal loader) vale solo per il nome in `CLASS_FEATURES_BY_SOURCE_NAME`. Gli altri alias restano esclusi: il delegato li elenca come fuori lotto, per non contare due volte regole già scritte a mano. Scelta prudente, la condivido.
- Effetti collaterali dell'arrivo del privilegio nelle regole attive, controllati:
  - `RollOption debilitation` e le 15 `Note` del file: le `RollOption` dei privilegi passano solo da `getAppliedClassFeatureRules` (elenco consentito `APPLIED_CLASS_FEATURES`), le `Note` nessun lettore le chiede ai privilegi. Niente righe nuove nel pannello situazionale e niente doppioni con il sistema delle debilitazioni.
  - Nuovo fatto `feature:debilitating-strike` nei predicati: corretto, il privilegio c'è davvero.
  - `featGrantedActions`: l'elenco consentito non lo include, quindi l'azione non compare due volte.
  - `effectSuggestions` (nomi dei privilegi posseduti): aggiunge «debilitating strike», innocuo.
  - L'audit K16 (`k16Occorrenze*`) usa `getReachedClassFeatures`: l'esito può cambiare. L'audit non è stato lanciato.
- Classe Doppia: test con il Ladro come seconda classe, variante accesa e spenta. Livello: Ladro 8° → manca, 12° → c'è. Builder ok.
- Nota (non rilievo): il cast `as Array<{ name; level; sourceName? }>` serve solo perché `getChosenClassFeatures` non dichiara `sourceName`. Si può tipizzare alla fonte.

### F-15 — scelta dell'animale dell'Istinto Animale

- Nel piano la scelta compare sotto l'istinto (`classSpecialization`, oppure `secondaryClassSpecialization` se il Barbaro è la seconda classe), vuota e obbligatoria (`isPlanChoiceRequired`). Nessun animale di partenza (test: `getAnimalChoice` resta `undefined`). Scegliendo, il valore viene scritto in `barbarianInstinctChoice.animal`, dove lo legge la Furia.
- In Furia senza animale, `RageToggle` mostra un avviso (`role="alert"`) con un pulsante che apre lo stesso `PlanChoiceModal` del piano: una sola scelta, in due punti di accesso. Non è una riga del pannello situazionale, quindi la regola del pannello non c'entra.
- Stringhe nuove `barbarian.animalMissing` e `barbarian.animalChoose` presenti in en e it. Termini: «Istinto Animale» e «Furia» sono già in uso.

## Test

Significativi. Prerequisiti su tutti i talenti che chiedono «Debilitating Strike» (Ladro 12°, Ladro 8°, seconda classe con variante accesa e spenta, Guerriero puro); etichetta EN e IT; piano dell'animale in prima e seconda classe e con altri istinti; DOM dell'avviso e della scelta. L'unico test sbagliato è l'attesa «CD» in inglese (B1). Il delegato non ha lanciato `tsc -b` né `check:delegato`; io non ho lanciato test.

## Comandi eseguiti

`git fetch`, `git diff 7c9d8e523...origin/claude/fix-qa-ladro`, `git show`/`git grep` su activeRules (getClassFeatureRules, reachedOfClass, getAppliedClassFeatureRules, fatti), featGrantedActions, effectSuggestions, prereqValidator, `class-features/debilitating-strike.json` (regole).

## Da ricontrollare nel browser

- Ladro 12° → classFeat12-0 → cerca «Debilitante»: i 7 talenti sono selezionabili; al 8° restano bloccati con «Manca: Colpo Debilitante». 1440 IT.
- Guerriero + Ladro (seconda classe) 12°, Classe Doppia accesa: stessi talenti selezionabili.
- Interfaccia EN, Ladro con debilitazione scelta → arma → spunta: «Debilitating Strike: Enfeebled 1»; con Critical Debilitation la CD deve leggersi «DC», non «CD» (B1). IT: «Colpo Debilitante: Infiacchito 1».
- Barbaro (Istinto Animale) senza animale → piano: riga «Animale» sotto l'istinto, da scegliere. In Furia: avviso e pulsante «Scegli l'animale»; scegliendo «Orso» compaiono gli attacchi dell'orso. 1440 e 375 IT.
- Pannello situazionale di un Ladro 12°: nessuna riga nuova legata a «debilitation».

## Delta 8c88d0e43..e65aa5cd5 (1 commit)

**B1 risolto. Approvata: 0 alte, 0 medie, 0 basse.**
- `rogueDebilitations.ts`: `suffix = ' (DC n)'` per `name` e `source` (inglese), `suffixIt = ' (CD n)'` per `sourceIt`.
- Test: in inglese contiene `(DC n)` e non contiene `(CD `; in italiano contiene `(CD n)` e non contiene `(DC `. Le attese ora sono quelle giuste.
- Nient'altro cambiato nel delta.
