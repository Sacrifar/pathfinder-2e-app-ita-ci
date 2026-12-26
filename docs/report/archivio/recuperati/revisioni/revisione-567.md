# Revisione #567: residui di traduzione delle creature

Branch `claude/residui-creature-fac954` (`2292d69e8`), PR in bozza verso `lavoro/migliorie-6`. La revisione è in sola lettura.

## Esito: 0 alte, 0 medie, 2 basse

## Base e merge
- **Base del branch:** parte da `b8224df8e`, la #565 prima delle correzioni.
- **Confronto con il tip delle note (`757c6e56d`):** sembra annullare le correzioni della #565 (Forma Selvaggia, Congedare, nomi minuscoli, articoli dei piani). Ma è solo un effetto del confronto a due punti.
- **Diff rispetto alla base comune:** non tocca quelle righe.
- **Merge:** `git merge-tree` con `origin/lavoro/migliorie-6` è pulito e tiene le correzioni.
- Il diff vero è di 10 file, +230/-16.

## Controlli puliti
- **Miglia** (`formatDistance.ts`):
  - 1 mile = 1,5 km è la regola di `lotti-testi-creature.md` (r. 113), scritta abbreviata («1,5 km»), come chiede la r. 163;
  - formato italiano: «1,5», «7,5», «1.500»;
  - nessun testo `it` di `src/data/i18n` contiene ancora «N mile(s)», quindi non ci sono doppioni tipo «1,5 km (1 mile)»;
  - «per miglia» → «per chilometri» nelle due descrizioni (`n3b-02`, `n4c-02`).
- **Conoscenze:**
  - `Settlement`, `Woodland` e `Baking` sono nuove in `loreSubtypeTranslations`;
  - «Alcolici» ed «Economia Domestica» erano già presenti;
  - la forma «Conoscenza (X) (nota)» segue la regola del glossario (r. 132);
  - `craft` = «Artigianato» come in `skills.ts`.
- **Note dei TS:**
  - con il nome del tiro escono «ai tiri salvezza su Riflessi / Tempra / Volontà», con «su» giusto;
  - la regola libera traduce solo se il bersaglio è nella tabella, altrimenti la voce resta invariata;
  - non scatta su «+2 to AC vs. …», perché dopo «to» vuole un TS oppure direttamente «vs.»;
  - l'etichetta «Will: / Fortitude: / Reflex:» è tradotta e il resto passa dalla stessa funzione.
- **Lingue:**
  - `resolveExternalLanguage` usa solo il registro, gli alias e i nomi italiani, senza ricerca approssimata;
  - le frasi con numero tornano `undefined` se c'è un aggettivo ignoto;
  - gli elenchi sono tradotti solo se tutti i nomi sono noti.
- **Sensi:**
  - le note con il bonus funzionano anche senza parentesi;
  - `convertFeetInItalianText` sull'uscita è idempotente sui metri.
- **Draghi:** nessun nome di tipo di drago nuovo (solo «drago» nella nota di Settlement Lore), quindi `dragonKinds` non è in gioco.
- **Liste a cricchetto:**
  - `KNOWN_RESIDUE` di `monsterRowsItScan.test.ts` scende da 4 a 2 voci, con 2 righe tolte e nessuna aggiunta;
  - le due voci restano mortasheen e cacodaemonia (tabella C);
  - la soglia `> 1100` creature non è cambiata.
- **Catalogo 470 → 351:** è un conteggio del report, fatto con uno script temporaneo non committato. Non è un cricchetto del repo e non è verificabile dalla PR.

## Rilievi

**B1: «di solito il» davanti alle lingue con la vocale** (`src/utils/monsterTextIt.ts`, `languageNotePieceIt`, ramo `withLead`, circa r. 566)
- **Cosa:** `typically|usually` + lingua dà sempre `di solito il ${leadLanguage}`. Con Elfico, Aklo o Empireo uscirebbe «di solito il Elfico».
- **Correzione:** `l'` davanti a vocale, cioè «di solito l'Elfico». Per ora può darsi che nessun dato ci arrivi, ma la regola è generale.

**B2: «legata al bisogno del Guardiano»** (`src/utils/monsterRowsIt.ts`, `LORE_NOTES_IT`, chiave `"associated with the guardian's need"`, circa r. 273)
- **Cosa:** è un nome comune di creatura con la maiuscola. È lo stesso caso del B2 della #565, già corretto in quel lotto («mietitori sluagh», «augure»).
- **Correzione:** «legata al bisogno del guardiano».

## Note
- In `SAVE_AGAINST_FREE_IT` `'evocation and necromancy'` → «evocazione e negromanzia» è l'unica voce senza articolo («contro evocazione e negromanzia»). Volendo: «l'evocazione e la negromanzia».
- **Termini nuovi** proposti dal delegato e non ancora approvati dall'utente: Insediamento, Bosco, Panificazione, Tutte le Conoscenze, Memorie dei Ghoran, «tre a scelta», Muan. Le rese sono coerenti; per l'ok segui il giro dei termini.

## Comandi eseguiti
Leggono soltanto:
- `git fetch`, `git log`, `git diff`, `git show`, `git grep`, `git merge-base`;
- `git merge-tree --write-tree`, che non scrive nel worktree.

## Non verificato
- Nessun test eseguito.
- Le regole nuove le ho controllate per lettura del codice, non su tutte le creature caricate.
- Nessuna prova nel browser.
