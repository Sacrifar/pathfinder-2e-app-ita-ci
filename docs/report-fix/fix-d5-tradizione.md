# Fix D5: tradizione cambiata dopo la scelta del trucchetto (Magia Minore, Ladro)

## Esito
Corretto. Con il cambio di tradizione il valore salvato RESTA in `choiceMap` (invariante del builder), ma se l'incantesimo non è della tradizione corrente: la riga del Plan lo tratta come non risposto ("Scelta richiesta", tendina su "Seleziona…", nota "Salvato: X, non valido per la tradizione scelta") e il ricalcolo non lo concede. Tornando alla tradizione vecchia lo stesso valore torna valido e concesso.

## File
- `src/data/innateSpellSources.ts`: in `getInnateSpellsFromSource`, per le fonti con `spellsFollowTradition` i grant scelti dal giocatore (non i `fixedSpells`) la cui tradizione non include quella risolta vengono scartati. Aggiunto import `getSpellById`.
- `src/utils/featPlanChoices.ts`: nello slot innato, se il valore salvato è fuori tradizione lo slot ha `value: ''`, niente più `options.unshift(saved)` per quel caso, e `staleLabel` col nome del salvato. Gli altri casi (valore salvato fuori filtro per altri motivi) restano invariati.
- `src/utils/planChoiceTypes.ts`: campo `staleLabel?` su `PlanChoice`.
- `src/components/desktop/levelSections.ts`: `staleNote` sulla riga se c'è `staleLabel`. `choiceRequired` scatta da solo (`value` vuoto con opzioni).
- `src/components/desktop/LevelSidebar.tsx`: campo `staleNote` su `BuildChoice`, resa come nota piccola sotto la riga.
- `src/components/mobile/MobileCharacterSheet.tsx`: stessa nota sotto la riga (mobile).
- `src/i18n/en.ts`, `src/i18n/it.ts`: `featChoice.staleSpell` (IT non ufficiale).
- Test: `src/utils/featPlanChoices.traditionStale.test.ts`.

## Giro 2 (revisione opus)
- **Modale `FeatInnateSpellModal.tsx`**: un pick salvato fuori tradizione conta come "non scelto" (`validPick`): Applica disabilitato finché manca un pick valido, niente anteprima/selezione per quel valore, valore non cancellato dallo stato. Cambiando tradizione il modale non cancella più i pick (`withInnateTradition`), come il Plan: Arcano → Divino → Arcano e Applica rende Spruzzo Acido di nuovo valido.
- **`innateSpellSources.ts`**: nuovi `isPickOnTradition` (regola unica usata da ricalcolo, Plan e modale) e `withInnateTradition`; il filtro del ricalcolo colpisce solo i pick del giocatore (`isPlayerPick`: `spellSelection(s)` o `spells` a funzione), mai la lista fissa `spells` né `fixedSpells`.
- **`featPlanChoices.ts`**: la tradizione del Plan usa `resolveSourceTradition` (tradizione salvata fuori dalle opzioni → `options[0]`), come il ricalcolo.
- **Test aggiunti**: (b) stesso personaggio arcano → divino → arcano; due trucchetti con uno solo non valido (l'altro concesso); tradizione salvata fuori dalle opzioni; Otherworldly Acumen (pick singolo in `choices[0]`, `choiceMap` con la sola tradizione); concessioni fisse non filtrate; `withInnateTradition` conserva i pick; modale (markup statico): divino + Spruzzo Acido → Applica disabilitato, arcano valido → abilitato, divino con pick validi → abilitato. Nuovo file `src/components/desktop/FeatInnateSpellModal.test.tsx`.
- Comandi giro 2: 5 file di test (traditionStale, modale, Rogue, Ancestry, innateSlugResolution): 40 verdi. Il passaggio Arcano → Divino → Arcano nel modale è coperto a livello di funzione pura (`withInnateTradition`) e di stato iniziale del markup, non con un click reale (niente jsdom nel progetto): da vedere nel browser.

## Prova (test)
- (a) Ladro L2, Magia Minore, arcano + Spruzzo Acido: valido, concesso. Passando a divino: `value` vuoto, `staleLabel` "Acid Splash", Spruzzo Acido non tra le opzioni, `isPlanChoiceRequired` true, assente dagli innati (anche dopo `recalculateCharacter`).
- (b) Ritorno ad arcano: valido, nessuna `staleLabel`, concesso di nuovo dopo il ricalcolo.
- (c) `choiceMap.cantrip1` e tradizione intatti dopo `recalculateCharacter`.
- Chiavi i18n in entrambe le lingue con `{name}`.

## Comandi
- `npm test -- --run` su: traditionStale, innateSpellSourcesRogue, innateSpellSourcesAncestry, LevelSidebar, levelSections, mobile: 6 file, 86 test verdi.
- `npm run check:delegato -- --base lavoro/fase3-chiusura`: VERDE (tsc, eslint, i18n; area saltata, manca `--allow`).

## NON verificato
- Browser (desktop e mobile): non provato.
- Suite completa: non lanciata.
- `FeatInnateSpellModal.tsx` (modale vecchio dall'elenco talenti, non dal Plan) non toccato: può ancora mostrare il valore salvato fuori tradizione; il ricalcolo però non lo concede più.
- Altra fonte con `spellsFollowTradition` (Otherworldly Acumen, antenati): stesso codice, ma nessun test dedicato.

## Da ricontrollare nel browser
1. Ladro L2 con Magia Minore: tradizione Arcano + Spruzzo Acido, poi tradizione Divino: la riga "Trucchetto 1" deve mostrare "Seleziona…", "⚠ Scelta richiesta" e la nota "Salvato: Spruzzo Acido, non valido…"; Spruzzo Acido non tra gli incantesimi innati nella scheda.
2. Ritorno ad Arcano: Spruzzo Acido di nuovo selezionato, nessuna nota, di nuovo tra gli innati.
3. Stesso a 375 px (mobile): nota e stato "richiesta" sulla riga.
4. Ricarica pagina: stato invariato.

## Note giro 2
- `check:delegato`: VERDE, con un avviso di stile inline nuovo in `LevelSidebar.tsx` (la nota `staleNote` copia lo stile inline di `lockedNote`, per cui non esiste una classe CSS; creare la classe è fuori dai file assegnati).
- Aspetto toccato (nota nel Plan desktop e mobile): da controllare a 1440 e 375 px.
- Da ricontrollare nel browser, in più: dal modale "scelta incantesimi" del talento (Magia Minore, non dal Plan), con Divino + Spruzzo Acido salvato, Applica deve essere disabilitato; Arcano → Divino → Arcano e Applica deve lasciare Spruzzo Acido valido e concesso.
