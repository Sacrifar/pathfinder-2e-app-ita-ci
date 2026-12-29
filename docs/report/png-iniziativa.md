# PNG nell'iniziativa del GM

## Esito
Fatto. Branch `claude/png-iniziativa-649b54`, PR in bozza verso `lavoro/migliorie-6`. Due commit: logica e test; UI, stringhe, CSS e mappa.

## File e comportamento
- **Dato**: `InitiativeEntry.isNpc?: boolean` ([gmSessionLogic.ts](../../src/services/gmSessionLogic.ts)). Sta SOLO sulle voci mostro (`isMonster: true`): il PNG resta un nemico per regole, ordinamento, PF/CA, condizioni, selezione, `gmStealthDetection` e `encounterBudget`. Nel documento è `true` oppure assente, mai `false` né `undefined` (`npcField`); un documento vecchio senza il campo si legge come prima.
- **Tre modi per segnarlo** (predefinito spento, mai dedotto dalla rarità):
  1. casella «PNG (personaggio non giocante)» nell'editor dei mostri (`GMMonster.isNpc`, tenuta da `cleanGMMonster`: importazione e cloud); le copie aggiunte dal bestiario (`addMonsterCopies`, `addMonsterBatch`, incontri preparati) e il tiro dell'iniziativa (`prepareMonsterRoll` → `monsterIsNpc` in `SESSION_ROLL_FIELDS` → `monsterInitiativeEntry`) nascono già PNG;
  2. casella «PNG» del combattente rapido nel popover «+ Creatura» (`addSessionMonster(code, name, total, isNpc)`);
  3. interruttore sulla riga del tracciato (`setSessionCombatantNpc` → `setCombatantNpc`): pulsante «PNG» con `aria-pressed` accanto all'icona del tipo, solo per il GM (anche nel tracciato condiviso di una sessione senza GM).
- **`syncMonsterInitiative`**: una voce già in tabella tiene la scelta attuale del GM (una correzione dei dadi 3D non la ripristina né la cancella); una voce nuova parte come la creatura.
- **Viste**: `SessionPanel` (riga `gm-combatant-npc`, bordo sinistro e nome verdi, icona `.npc`, pulsante `gm-npc-toggle` per il GM o etichetta `gm-npc-tag` per gli altri), `SheetInitiativePanel` (riga `sheet-initiative-row-npc`, etichetta «PNG» al posto di «Mostro»), `MobileInitiativePanel` (riga `.npc`, «· PNG»). Verde (`#34d399`): i mostri sono rossi, i PG blu, il turno corrente oro. La scritta «PNG» c'è sempre: il colore è solo un aiuto per chi non distingue i colori.
- **Stringhe**: `gm.npcTag` (PNG/NPC), `gm.npcField`, `gm.npcFieldHint`, `gm.npcToggle`, `gm.npcToggleHint`, in `en.ts` e `it.ts`.
- **Firestore**: nessuna modifica a `firestore.rules`. Le regole non elencano i campi di `monsters` (la regola gmless limita solo le chiavi del documento sessione) né quelli dei tiri. Niente da pubblicare, nessuna cancellazione di dati nel cloud.
- **Altri lettori controllati**: `initiativeOrder` e `sortInitiative` (ordine invariato, test), `splitMonsterSkills`/`splitMonsterStats` (il flag resta nel documento pubblico), `applyGroupInitiative`/`syncGroupInitiative` (spread, conserva), `showMonsterRoll` (tiro segreto mostrato dal GM), `withStatblockDefaults`, `updateSessionMonsterInitiative` (spread di `existing`), `GMEncounterLibrary.start`, `GMSessionManager.handleAddCopies`/`handleAddQuickCombatant`, `normalizeGMMonster`/`cleanGMMonster`. Non toccati di proposito: `gmStealthDetection`, `encounterBudget` (vedi Decisioni).

## Comandi eseguiti (con risultato)
- `npx vitest run` su `gmSessionNpc.test.ts`, `IniziativaPng.dom.test.tsx`, `GMMonsterEditor.png.dom.test.tsx`, `GMAddCreaturePopover.test.tsx` (maxForks=2): 4 file, 35 test verdi.
- `npx tsc -b`: pulito.
- `npx eslint` sui file toccati: 0 errori (3 avvisi `react-refresh` già presenti in `GMMonsterEditor.tsx`).
- `test:guardie: esito` — verde, exit 0, circa 8 minuti (principale 74 file, audit 12 file, isolata 2 file; `maxForks=2`, da solo sul PC).
- `npm run check:delegato -- --base lavoro/migliorie-6 --allow "<file del diff>"` senza `--audit`: vedi sotto.

## Checklist
1. Test rosso prima del fix: sì per mutazione (i test sono nati con il codice); `npcField` ridotto a `{}` → 4 rossi in `gmSessionNpc.test.ts`; classe della riga tolta da `SessionPanel` → 2 rossi in `IniziativaPng.dom.test.tsx`; poi ripristinati.
2. Stringhe in entrambe le lingue: sì (cinque chiavi in `en.ts` e `it.ts`); provata la riga in italiano («PNG») e in inglese («NPC») nel test del tracciato.
3. Nomi inglesi nell'interfaccia italiana: nessuno nuovo («PNG»).
4. Slug e `_id`: n.a. (nessun talento/oggetto).
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, tracciato GM, scheda del giocatore e telefono; schermate in «Da ricontrollare nel browser» a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, controllato con grep sul codice consegnato.
11. Regola dal manuale: n.a. (funzione dell'app, non una regola di gioco).
12. Advisor: consultato una volta prima di scrivere (vedi «Advisor»); non ripetuto alla fine.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: lanciati i test dei file toccati e `GMAddCreaturePopover.test.tsx` (`onAddQuick` senza terzo argomento quando la casella è spenta, per non rompere l'attesa esistente); `test:guardie` per il resto.
15. Tutte le strade dello stesso dato: elencate sopra («Altri lettori controllati»): editor → archivio/cloud, copie, batch, tiro (anche segreto), correzione dei dadi, gruppo, interruttore, tre viste.
16. Collisioni e doppioni: `SESSION_ROLL_FIELDS` ha un campo in più (`monsterIsNpc`), tipizzato in `SessionRoll`; nessuna chiave React nuova.

## Test visti rossi prima del fix
Nessuno rosso «prima del codice» (i test sono nati insieme al codice). Visti rossi con mutante, poi ripristinato:
- `src/services/gmSessionNpc.test.ts` › npcField / addMonsterCopies e addMonsterBatch / il tiro dell'iniziativa porta il PNG / syncMonsterInitiative (4 test) con `npcField` che non scrive mai `isNpc`.
- `src/components/desktop/IniziativaPng.dom.test.tsx` › «il GM: la riga del PNG…» e «senza il gestore…» con la classe `gm-combatant-npc` tolta.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole messe in `gm-session.css` (tracciato del GM: stesso file di `.gm-combatant-kind` e `.gm-add-creature-quick-*`), `sheet-initiative.css` (scheda del giocatore, accanto a `.sheet-initiative-row-monster`, che la nuova classe batte per ordine a pari specificità), `mobile-character-sheet.css` (dentro `@media (max-width: 767px)`, accanto a `.mobile-initiative-row`), `gm-monsters.css` (casella dell'editor; batte `.gm-panel label` e `.gm-panel input` per specificità). Niente `!important`, niente `style={{}}`.
- Elementi toccati: `.gm-combatant-row.gm-combatant-npc`, `.gm-combatant-kind.npc`, `.gm-npc-toggle`, `.gm-npc-tag` (tracciato del GM, sessione GM), `.gm-add-creature-quick-npc` (popover «+ Creatura»), `.gm-npc-field` (editor), `.sheet-initiative-row-npc`, `.sheet-initiative-npc-tag` (scheda), `.mobile-initiative-row.npc`, `.mobile-initiative-npc-tag` (telefono).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gm-combatant-row (PNG) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| .gm-npc-toggle | nuovo (assente prima) | non misurato: nessun browser | nuovo (assente prima) | non misurato: nessun browser |
| .sheet-initiative-row (PNG) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| .mobile-initiative-row (PNG) | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

Il brief non autorizza il browser: le misure le copre il QA con le ricette qui sotto. Rischio da guardare a 375: il pulsante «PNG» (circa 36×24 px) si aggiunge in `gm-combatant-id`, che va già a capo (`flex-wrap`).

## Da ricontrollare nel browser
Ricette per il QA con login: GM sulla porta 5181, giocatore sulla porta 5182, stessa sessione. Per ogni riga vanno controllate le due larghezze (1440 e 375) dove indicato.
1. **Editor**: GM, «Bestiario dei mostri» (`/gm/monsters`), scegli o crea una creatura «Oste» (rarità comune). Nell'editor la casella «PNG (personaggio non giocante)» è spenta; accendila: il salvataggio non perde la spunta (ricarica la pagina: resta accesa). Sulla creatura «Re Goblin» con rarità «Unico»: la casella resta spenta (non si deduce dalla rarità). Atteso a 375: la casella sta su una riga con la sua scritta, non a campo pieno.
2. **Aggiungere dal bestiario**: GM, sessione attiva, tracciato, «+ Creatura», «Oste», `× 2`, «Aggiungi». Atteso: due righe «Oste 1» e «Oste 2» con bordo e nome verdi e il pulsante «PNG» premuto (accanto all'icona del mostro). Con «Lupo» (casella spenta) le righe restano rosse e il pulsante «PNG» è tratteggiato e spento.
3. **Tirare l'iniziativa**: stesso popover, «Oste» → «Tira iniziativa». Atteso: la riga nasce PNG. Poi dalla riga accendi/spegni «PNG» e tira ancora (correzione dei dadi): la scelta resta quella dell'interruttore.
4. **Combattente rapido**: nel popover, nome «Guardia», casella «PNG» accesa, «Aggiungi combattente». Atteso: riga PNG; la casella torna spenta; senza la spunta la riga è un mostro rosso.
5. **Interruttore**: sulla riga di «Lupo 1» clic su «PNG»: diventa verde e pieno; clic di nuovo: torna rosso. Nel giocatore (5182) la riga cambia colore da sola, senza ricaricare. Il turno corrente (oro) resta riconoscibile su una riga PNG.
6. **Giocatore, scheda** (5182, scheda aperta, pannello iniziativa): le righe PNG hanno bordo e nome verdi e l'etichetta «PNG» (non «Mostro»); le righe dei mostri restano rosse con «Mostro»; la propria riga resta blu. 1440 e 375.
7. **Giocatore, telefono** (5182 a 375 px): riga PNG con bordo verde e «· PNG» dopo il nome; il tocco sui pulsanti di spostamento non cambia.
8. **Ordine**: accendere/spegnere «PNG» non cambia la posizione di nessuna riga.
9. **Inglese**: cambia lingua: etichetta «NPC», casella «NPC (non-player character)», pulsante «Mark as NPC».

## Non verificato
- Nessun browser aperto: colori, ingombro a 375 px e comportamento in tempo reale sul giocatore sono da QA (righe sopra).
- Nessun test su Firestore reale (la scrittura passa per `changeSession` come le altre del tracciato).
- `gmStealthDetection` e `encounterBudget` trattano il PNG come nemico (dipendono solo da `isMonster`).

## Decisioni richieste
Nessuna bloccante. Scelta fatta: un PNG resta `isMonster` (nemico per rilevamento furtività e budget dell'incontro). Se per il tavolo un PNG alleato non dovesse contare nel budget, è un lavoro a parte (`encounterBudget.ts`).

## Advisor
Una consultazione prima di scrivere. Ha cambiato: il flag deve viaggiare anche nel tiro dell'iniziativa (`monsterIsNpc`) e in `syncMonsterInitiative`; mai `false`/`undefined` nel documento; l'interruttore sulla riga e non dietro la freccia; tre viste, non due; `cleanGMMonster` va aggiornata.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un nuovo campo di `InitiativeEntry` può sparire in silenzio dove una voce viene ricostruita (`syncMonsterInitiative` riparte da `monsterInitiativeEntry`) → un test che, per ogni campo facoltativo pubblico di `InitiativeEntry`, verifichi che sopravviva a `syncMonsterInitiative`, `applyGroupInitiative` e `splitMonsterStats`.
