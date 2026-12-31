# Effetti GM, ritocchi dopo la prova con login (L-E5b-2)

Branch `claude/effetti-GM-ritocchi` (base `lavoro/effetti-stampa-forme`, 730867c4b). Esito: i 4 punti sono fatti, con test.

## Punti

1. **Nessuna carta doppia alla consegna** — `applyGiftToCharacter` (`src/utils/sessionGift.ts`) passa da `activateGiftedEffect`: se c'è già un effetto attivo con lo stesso `effectId` e gli stessi grado e scelte non ne aggiunge un secondo (la ricevuta del regalo si registra comunque); con grado o scelte diversi toglie le carte vecchie di quell'effetto e mette la nuova. Il confronto delle scelte non dipende dall'ordine delle chiavi. Vale per qualunque effetto attivo con quell'`effectId`, anche aggiunto a mano dal giocatore.
   Test (`sessionGiftEffect.test.ts`): stessa carta due volte = una sola (`gm:g1`) con ricevute `g1,g2`; scelte diverse = sostituzione (`gm:g3`); effetto diverso = carta in più. Il vecchio test «due regali dello stesso effetto sono due effetti distinti» contraddiceva la nuova decisione del brief ed è stato riscritto.
2. **Etichette del picker GM** — `GMEffectApplyPopover.tsx` aveva una copia locale di titoli/etichette; ora usa `effectChoiceTitle`/`effectChoiceOptions` come il picker del giocatore. Tocco della Tempesta (IT): «Successo: -1,5 m» e «Fallimento / Fallimento critico: -3 m» (due voci, perché la scelta salva solo il valore). Test nel popover (etichette distinte, grado di successo e unità).
3. **Selettori di velocità in parole** — `effectDescribe.ts` (`selectorLabel`): `all-speeds` → «tutte le velocità» / «all speeds» (chiave nuova `buff.selector.allSpeeds`); gli altri `<tipo>-speed` usano `situational.selector.*` (aggiunta `burrow-speed`: «Velocità di scavo» / «Burrow Speed»), con fallback sullo slug in maiuscole iniziali. Test su Tocco della Tempesta (`activeEffects.test.ts`): «-3 m … tutte le velocità», niente `all-speeds`.
4. **Qualificatori dei nomi del catalogo** — `effectLibrary.ts`: `EFFECT_SUFFIX_IT` esteso, `translateEffectSuffix` esportata e capace di tradurre ogni parte separata da `,` o `/`; «Stage N» → «Stadio N». Es.: «Ceneri Incendiarie (Fallimento)», «Polvere di Fata (Fallimento critico)», «Arto Triplice (Ghiaccio)», «Vendetta dell'Arboreo (Penalità alla Velocità)», «Seguire il Proprio Corso (Afflizione, Ostacolo)», «Scudo del Filatore di Seta (Colpo Animato)», «Trappola del Peso Morto (Fallimento/Fallimento critico)». Test su nomi puntuali più una guardia su tutta la libreria (nessun nome IT finisce con un qualificatore inglese noto).

## Termini nuovi (aggiunti a `docs/GLOSSARIO-IT.md`, sezione L-E5)
Successo/Fallimento/Fallimento critico/Successo critico (dal glossario), Afflizione, Aiuto, Ostacolo (Hinder), Stadio N, Colpo Animato, Attaccante, Bonus di circostanza, Scalare, Incantesimo di dominio (già in it.ts), Ghiaccio, Livello inferiore, Resistenza, Penalità alla Velocità, **Sacrificio Saldo** (Stalwart Sacrifice: scelta mia, nessuna traduzione esistente), Usato per fabbricare, Standard (invariato), «tutte le velocità», Velocità di scavo.

## File
`src/utils/sessionGift.ts`, `sessionGiftEffect.test.ts`, `src/components/desktop/GMEffectApplyPopover.tsx` (+ test), `src/utils/effectDescribe.ts`, `src/utils/activeEffects.test.ts`, `src/data/effectLibrary.ts`, `src/i18n/en.ts` e `it.ts` (3 chiavi), `docs/GLOSSARIO-IT.md`, `docs/LEZIONI-AGENTI.md`.
`docs/report-fix/s11-materiali-scudi.md` risultava già modificato nel worktree prima di iniziare: non è mio e non è nel commit.

## Comandi
- `npx vitest run` su `GMEffectApplyPopover.test.tsx`, `sessionGiftEffect.test.ts`, `effectChoiceLabels.test.ts`, `activeEffects.test.ts`, `allyBuffCatalog*.test.ts`, test gift/i18n collegati: verdi (vedi sotto per l'elenco finale).
- `npx tsc -b`: verde. `npx eslint` sui file toccati: pulito.

## Non verificato / da ricontrollare nel browser
- Prova con login: GM applica due volte Tocco della Tempesta (stesse scelte) allo stesso PG → una sola carta; con scelta diversa → una carta con la scelta nuova.
- Menu «Penalità alla Velocità» del picker GM (IT): due voci distinte in metri.
- Carta Tocco della Tempesta sulla scheda: «tutte le velocità».
- Catalogo «Effetti da applicare» in IT: nessun qualificatore inglese tra parentesi.
- Le regole Firestore non sono toccate; la suite completa non è stata lanciata (spetta al coordinatore).
