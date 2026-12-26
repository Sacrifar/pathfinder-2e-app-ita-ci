# Terzo giro

## Esito
Corretti B986–B989 e verificato B990 sul ramo `claude/codex-z3sch`, base `18165f873`. Nessun commit, push o PR.

## File e comportamento
- B986. `customEffects` e `turnEffects` usano la stessa verifica sulle carte del modello al livello corrente. L'ultima spunta ferma gli effetti e il tempo. Senza carte il modello prosegue. Il piano conserva le spese.
- B987. `applyLongRestToConditions` toglie il danno persistente (Player Core p. 445, di solito un minuto). Sopra 4800 round espliciti rimane la differenza.
- B988. `addBuffToCharacter` in `customBuff`, riesportata da `sheetCharacterActions`, registra la durata anche nei quattro punti di creazione diretta trovati in `src`. Le carte derivate dei modelli copiano già il contatore dell'istanza. Le forme del Druido hanno il proprio contatore.
  - `psychicAmps`, Dark Archive Remastered pp. 24, 18 e 25. Mental Balm «against emotion effects for 1 minute», Detect Magic «from that enemy or hazard for 3 rounds», Inertial Barrier «until the start of your next turn».
  - `psychicActions`, Calculate Threats «until the beginning of your next turn» (stesso libro p. 16).
  - `druidGaps`, Current Spell «until the start of your next turn» (Player Core p. 131).
  - `barbarianFeatEffects`, Furious Finish «After this Strike, your Rage immediately ends» (Player Core 2 p. 77). Resta il termine di fine turno della scheda.
- B989. `restCompanions` include 0 PF nel riepilogo e nella cura. Player Core pp. 410 e 439, a terra e recupero naturale. Invariati eidolon ed evocazioni.
- B990. Già risolto da B984 sulla base. `useTurnEffects` e `TurnControls` chiamano entrambi `applyEncounterEndEffects`. La prova sulla scheda del giocatore è verde già prima delle modifiche, anche spendendo di nuovo fra due notifiche dello stesso svuotamento.

Altri lettori controllati: `ActiveConditions`, `MobileSheetControls`, `recalcMovementSenses`, `recalcSpells`, `customTempHp`, `getOptionalRollModifiers`, `RestModal`, `getSessionMinions`, `ResourcesPanel`.

## Test visti rossi prima del fix
- `CharacterSheetPage.gestiScheda.dom` su computer e telefono, ultima carta, condizioni al riposo e recupero da zero. `customBuffLibrary` per Velocità, livello e seconda copia. `conditionModifiers` per 4800 e 4801 round.
- `psychicAmps` per i due bonus rimasti sul tiro e la barriera, `psychicActions` per Calculate Threats, `druidGaps` per Current Spell e `barbarianFeatEffects` per Furious Finish. Su quelli da un round mancava la durata iniziale.
- Cambiate le attese del secondo giro su resistenza, persistente e famiglio a zero secondo il nuovo brief.
- Giro di critica, prima rosso e poi verde. `customBuffLibrary` ha trovato un punto focalizzazione restituito alla ripresa, ora `resourceSourcePlan` conserva la fonte. `psychicAmps` ha trovato la vecchia Barriera Inerziale in pausa dopo il rinnovo, ora resta una sola carta per id.

## Comandi eseguiti
- Vitest senza cache, massimo due fork. 4.347 prove verdi e 34 escluse in 30 file. Un altro file non partiva per `fast-check` assente. Rieseguito insieme ad altri 12 file vicini tramite `startVitest` con gli stessi limiti, 271 verdi. Alias nello scratchpad verso `doppio-6-codex` in sola lettura, `fast-check` 5.0.1 e `pure-rand` 8.4.2 come da lockfile.
- TypeScript mirato sui 19 file e dipendenze (ES2022, DOM, DOM.Iterable e dichiarazioni dei dadi), ESLint sui 19 file e `git diff --check` verdi.
- Chromium locale a 1440 e 375 px, fixture A-guerriero-rune-incorporate-L5 con modello di prova. CA 22 → 20 → 22, Fuoco 5 spento e riacceso, ricarica, livelli 5 → 6 → 5, contatore 3 → 3 → 2.

## Checklist
1. Sì, rossi sopra salvo B990 già verde.
2. N.a., nessun nuovo testo UI.
3. Sì, comandi italiani verificati.
4. Sì, persistente con id e slug.
5. Sì, discesa e risalita.
6. N.a., nessuna nuova riga situazionale.
7. Sì, inventario invariato.
8. Sì, entrambe le schede.
9. Sì, rinnovo e notifica ripetuta.
10. Sì, verificati diff e conteggi.
11. Sì, fonti e durate sopra.
12. Sì, due casi aggiuntivi corretti.
13. Sì, quattro percorsi elencati.
14. Sì, 43 file mirati con fixture QA.
15. Sì, lettori elencati sopra.
16. Sì, due copie e rinnovo con carta in pausa.

## Non verificato
`test:guardie` non eseguito, include il banco escluso dal brief. `check:delegato` non passa `--no-cache`, controlli mirati eseguiti separatamente. Nessuna suite completa, build o CI. Nessun audit linguistico perché non ci sono testi nuovi. Sessione GM con Firestore simulato, nessun accesso all'app pubblicata.

## Lezione nuova
`docs/lezioni/test-tipi-lint.md` — alias temporaneo con `startVitest` se esbuild non legge la configurazione nello scratchpad.

Candidato strumento: una guardia sulle scritture di bonus a tempo fuori da `addBuffToCharacter`.
