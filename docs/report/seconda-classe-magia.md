# Seconda classe: incantesimi (Dual Class), PR 1: calcolo

## Esito
Fatto il calcolo (PR 1 di 2). Branch `claude/seconda-classe-magia`, base `lavoro/migliorie-6`, commit `eb69c4903` più il commit del report.
La UI (sotto-linguetta della seconda classe nel pannello Incantesimi) è la PR 2, da fare dopo. Divisione comunicata al coordinatore prima di scrivere codice.

## Regola
Gamemastery Guide pp. 192-193, «Dual-Class PCs». La variante non c'è nel GM Core remaster: il testo è stato letto dal PDF legacy, convertito con pdftotext nello scratchpad.
- Si prende tutto da entrambe le classi, tranne PF e abilità iniziali; per ogni statistica vale il grado più alto.
- «Dual-class spellcasters get full access to all the spells of any spellcasting classes they have. [...] They keep these spells entirely separate and get the full benefits of both spellcasting class features, even if both classes use the same tradition.»
- «Classes with focus pools get all the Focus Points granted by all of them. These share one focus pool as normal, with the standard cap of 3 maximum Focus Points.»

Casi limite coperti da test:
- stessa tradizione (Mago + Magus): due blocchi, slot non fusi;
- Riserva: somma delle classi con tetto 3 (Psichico 5 + Bardo);
- grado: il più alto tra le due classi (modello «una statistica base unica» già in uso);
- livello giù e su;
- variante spenta e riaccesa;
- cambio della seconda classe.

## Cosa c'era prima
La Dual Class era quasi solo un'etichetta. La seconda classe dava il nome, i PF (`calculateMaxHP`, che non guarda nemmeno l'interruttore della variante), le finestre di classe (`ClassModalHost`), le schede e l'iniziativa. Il ricalcolo non leggeva `secondaryClassId`: niente incantesimi, slot, CD, focus. Non esistono nemmeno privilegi, talenti o specializzazione della seconda classe nel piano dei livelli.

## File e comportamento
- `src/utils/secondaryClassView.ts` (nuovo, modulo foglia):
  - cancello unico `getActiveSecondaryClassId` / `getSecondaryCasterClassId` (`dualClass` acceso, seconda classe diversa dalla prima, incantatrice);
  - tabella `KEY_OWNER`: un `Record` su tutte le chiavi del blocco incantesimi, ognuna «di classe» o «condivisa»; una chiave nuova senza proprietario non compila;
  - proiezione `secondaryClassView`: il personaggio con la seconda classe come classe e la sua specializzazione; chiavi condivise dal blocco principale, chiavi di classe dal blocco della seconda;
  - `mergeSecondaryClassView`, che rimette ogni chiave al suo blocco;
  - `restoreSecondarySpellSlots` per il riposo.
- `src/utils/secondaryClassSpellcasting.ts` (nuovo), `processSecondaryClassSpellcasting`. Nel ricalcolo gira dopo `migratePreparedSlotsStep` e prima degli innati. Sulla proiezione esegue gli stessi passi di classe della prima classe:
  - `initializeSpellcastingForClass` più `carryDormantSlotUses` (slot del livello; quelli spesi dei ranghi persi sono parcheggiati);
  - `processClassSpellExtras` (scuola, Fonte Divina, incantesimi di dominio, stirpe e legame, apparizioni dell'Animista);
  - `migratePreparedSlotsStep`, `applySorcererEvolutionSpells`;
  - `recalculateSpellcastingProficiency`, con la progressione della seconda classe e la sua specializzazione;
  - `applyPsychicMindKeyAbility`.

  Poi divide il risultato. La seconda classe può solo AGGIUNGERE incantesimi di focalizzazione alla lista condivisa, mai toglierli; quelli aggiunti sono ricordati in `classFocusSpells` e tolti a ogni passata prima di ricostruirli. Con la variante spenta il blocco resta salvato e non conta (invariante del builder). Se la seconda classe cambia, il blocco riparte, come fa la prima classe. Torna al ricalcolo solo `spellcasting`: classe, talenti e risorse restano quelli del personaggio.
- `src/types/character.ts`:
  - campi nuovi `secondaryClassSpecializationId` e `secondarySpellcasting`, più `classFocusSpells` nel blocco;
  - `migrateCharacter` ripulisce il blocco della seconda classe con lo stesso passaggio del principale (funzione `sanitizeCasting`) e ne toglie le liste condivise;
  - una specializzazione non valida viene scartata.
- `src/utils/characterRecalculator.ts`: il passo nuovo.
- `src/utils/spellSources.ts`:
  - fonte `secondary-class` (tipo nuovo), con tradizione, caratteristica e grado propri;
  - i `focusSpellIds` sono gli incantesimi di focalizzazione della seconda classe;
  - c'è anche l'apparizione, se l'Animista è la seconda classe;
  - «stessa tradizione dei tuoi incantesimi» segue la prima classe, poi la seconda, poi la dedica (`followedSourceOf`);
  - `getFocusSpellSource` ripiega anche sulla seconda classe.
- `src/utils/focusCalculator.ts`: il contributo di una classe sta in `classFocusContribution` (Negromante e Magus compresi). Si somma per la prima classe e per la proiezione della seconda, con tetto 3. Lingering Composition non conta due volte anche quando il Bardo è la seconda classe.
- `src/utils/casterFacts.ts`: la tradizione della seconda classe entra nei fatti `self:caster:tradition:*`.
- `src/utils/spellcastingInitializer.ts`: `characterHasAnySpells` vale vero con una seconda classe incantatrice; `resetSpellSlotUsage` (ripristino degli slot dal telefono) ripristina anche la seconda classe.
- `src/components/desktop/RestModal.tsx`: il riposo lungo ripristina gli slot e le preparazioni della seconda classe.
- `docs/MAPPA-APP.md`: riga nuova nella tabella 2.2 (produttore, lettori, chi non lo legge ancora).

Altri lettori controllati:
- `spellPanelStats` (`getFocusSpellSource`), `dragonetBreath`, `familiarEffects`, `petStats`, `prereqValidator`: leggono `getSpellSources`, quindi la fonte nuova arriva da sola;
- `spellStats.getSpellcastingStats`: per la proiezione legge il blocco della seconda classe come `class`;
- `calculateMaxHP` è da sistemare (non guarda `dualClass`), ma è fuori area e non l'ho toccato.

## Comandi eseguiti (con risultato)
- `npx tsc -b`: pulito.
- `npx vitest run src/utils/secondaryClassSpellcasting.test.ts`: 18/18 verdi. Senza il passo nel ricalcolo: 13 rossi (vedi sotto).
- 19 file di test dell'area, `maxForks=2`: 236/236 verdi:
  - `characterExport.campiNuovi.dom`, `characterExport`, `characterExport.variantRules` (ha già un Guerriero/Mago in Dual Class);
  - `dormantSlots`, `focusCalculator`, `focusOnlyCastingRank`, `focusPoolFirstSource`, `focusPoolLevelChange`, `focusPoolReload`, `focusProficiency`;
  - `mobileSheetUpdates`, `spellSources`, `spellSourcesResidui`, `spellStats`, `spellcastingInitializer`;
  - `RestModal`, `types/character`, `initiativeSkill`, più il file nuovo.
- `npx eslint` sui 10 file toccati: pulito.
- test:guardie: vedi la riga in fondo, aggiornata a fine giro.

### Correzione dopo l'apertura della PR (commit `fix: blocco della seconda classe con signatureSpells`)
La fixture Dual Class della PR 2 ha mostrato che un personaggio salvato non si ricaricava uguale: `migrateCharacter` aggiunge `signatureSpells: []` a ogni blocco, il ricalcolo lo creava senza. Ora il blocco della seconda classe nasce con `signatureSpells: []` (anche quello adottato da un file). Test nuovo «un personaggio salvato si ricarica identico»: Mago + Chierico, Guerriero + Mago, Mago + Bardo, Animista + Stregone, confronto sul personaggio intero come in `qaFixtures.test.ts`.

### Seconda correzione (commit `fix: blocco della seconda classe con tutte le liste di migrateCharacter`)
Il test sopra passa prima da `migrateCharacter` e poi salva: le liste aggiunte al caricamento restano nel blocco riusato, quindi il test non vedeva il difetto. Un confronto diretto (blocco salvato subito dopo il ricalcolo, poi ricaricato) ha mostrato che a Bardo, Oracolo, Psichico, Stregone ed Evocatore come seconda classe mancava `heightenedSpells`.

Ora il blocco esce sempre con `knownSpells`, `signatureSpells` e `heightenedSpells`, normalizzati in un solo punto alla fine del passo; sostituisce la prima correzione, che metteva solo `signatureSpells` all'inizio. Test nuovo: «ogni classe incantatrice come seconda classe (sotto un Guerriero)…», con confronto diretto. È rosso senza la normalizzazione (Bardo). `secondaryClassSpellcasting.test.ts`: 20/20 verdi.

### Rilievi della revisione (revisione-seconda-classe-1.md)
**M1, la mente dello Psichico** (commit `fix: la mente dello Psichico decide solo il blocco dello Psichico`).
- Il difetto: `applyPsychicMindKeyAbility` non guardava la classe. La proiezione eredita `psychicSubconsciousMind`, quindi in Psichico + Druido il Druido prendeva la caratteristica della mente.
- Contaminava anche la CD di classe: `resolveClassKeyAbility` e `calculateClassDC` leggevano la mente senza guardare la classe. Un Mago + Psichico (mente su Carisma) aveva la CD di classe su Carisma.
- La correzione: `getPsychicClassKeyAbility` (in `characterChoices.ts`) restituisce la caratteristica della mente solo se la classe del personaggio, o della proiezione, è lo Psichico. La usano `applyPsychicMindKeyAbility` e i due punti di `classProficiency.ts`.
- Il campo della mente appartiene sempre allo Psichico, prima o seconda classe che sia: una Doppia Classe non ha due classi uguali (`getActiveSecondaryClassId` lo esclude).
- Test nuovi, entrambi con una mente impostata davvero:
  - Psichico (mente su Intelligenza) + Druido: il Druido resta su Saggezza;
  - Mago + Psichico (mente su Carisma): la seconda classe va su Carisma; incantesimi e CD di classe del Mago restano su Intelligenza; il ricalcolo è stabile.
- Prova rossa: con la guardia tolta, i due test falliscono (`expected 'int' to be 'wis'`, `expected 'cha' to be 'int'`).

**B1, il rituale del Negromante** (commit `fix: i rituali della seconda classe si tolgono quando non valgono più`).
- Il difetto: il flag `necromancerData.undeadCreatorRitual` restava sulla proiezione e non tornava al personaggio. Così il rituale Create Undead, aggiunto alla lista condivisa `rituals`, non si toglieva più.
- La correzione:
  - i rituali aggiunti dalla seconda classe sono tracciati in `secondarySpellcasting.classRituals`, come `classFocusSpells`;
  - a ogni passata escono dalla lista condivisa e tornano solo se valgono ancora;
  - sulla proiezione il flag è azzerato, quindi il passo del Negromante aggiunge soltanto;
  - la lista condivisa riceve solo aggiunte e i rituali del giocatore restano;
  - `migrateCharacter` ripulisce `classRituals` come `classFocusSpells`. Una lista vuota non si salva: oggi le liste vuote non si scrivono, quindi il ricaricamento resta identico.
- Test nuovo «Negromante come seconda classe…»: un rituale del giocatore più Undead Creator al 2.
  - Al 4 ci sono tutti e due.
  - All'1 resta solo quello del giocatore, poi si risale al 4.
  - Con la variante spenta resta solo quello del giocatore.
  - Il ricalcolo è stabile e il blocco si ricarica identico.
- Prova rossa: senza la rimozione dei rituali tracciati, il test fallisce (il rituale resta al livello 1).

Comandi:
- `npx tsc -p tsconfig.json --noEmit`: pulito;
- eslint sui file toccati: pulito;
- `secondaryClassSpellcasting.test.ts`: 23/23 verdi;
- con `maxForks=2`, 2527 verdi su 9 file: `necromancerThralls`, `spellcastingInitializer`, `types/character`, `characterRecalculatorInactiveOrder`, `spellSources*`, `focusCalculator`, `qaFixtures`;
- per M1, 260 verdi su 15 file: `classProficiency*`, `psychic*`, `recalcDefenses`, `characterChoices`.

## Checklist
1. Test rosso prima del fix: sì. 13 test su 18 rossi togliendo il passo dal ricalcolo. I 5 verdi provano altro codice nuovo che restava attivo (somma della Riserva, migrazione) o casi senza Dual Class.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova (la UI è la PR 2).
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: n.a., nessun registro di talenti. Gli incantesimi del Bardo sono provati con i loro `_id`.
5. Livello: sì, slot spesi del 3° rango con il livello che scende a 4 e risale a 5.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: sì. Il blocco salva solo le chiavi di classe; le liste condivise stanno solo nel blocco principale (test della migrazione).
8. Desktop e mobile: in parte. Il riposo è coperto su entrambi (`RestModal`, `resetSpellSlotUsage`); il pannello è la PR 2.
9. Doppia applicazione: sì. La seconda classe solo aggiunge focus; Lingering Composition non conta due volte; il ricalcolo è stabile (test su tre coppie).
10. Il report dice quello che fa il codice: sì, i casi non coperti sono in «Non verificato».
11. Regola dal manuale: sì, GMG pp. 192-193 citate sopra.
12. Advisor: sì, consultato prima di implementare (vedi sotto). La seconda consultazione è prima della chiusura.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, 19 file (elenco sopra).
15. Tutte le strade dello stesso dato: sì per fonti, Riserva, fatti di tradizione, riposo e migrazione. La stampa e il pannello non lo leggono ancora (PR 2).
16. Collisioni: la fonte ha l'id `secondary-class`; l'apparizione della seconda classe non duplica quella della prima (`!sources.some(id === 'apparition')`).

## Test visti rossi prima del fix
Tutti in `src/utils/secondaryClassSpellcasting.test.ts`, con il passo del ricalcolo disattivato:
- `Dual Class: due incantatori diversi` (Mago + Chierico; Animista + Stregone; stessa tradizione; CD e attacco);
- `Dual Class: non incantatore + incantatore` (Guerriero + Mago);
- `focalizzazione` (Mago + Bardo; variante spenta e riaccesa);
- `invariante del builder` (livello giù e su; variante spenta e riaccesa; cambio classe; riposo);
- `proiezione e salvataggi` (proiezione; personaggio vecchio).

Nati verdi, perché provano codice nuovo che resta attivo anche senza il passo:
- Strega + Bardo, punti 2: somma in `focusCalculator`;
- Psichico + Bardo, tetto 3;
- «senza Dual Class nessun blocco»;
- stabilità del ricalcolo;
- pulizia della migrazione.

## Da ricontrollare nel browser
Niente da vedere a schermo prima della PR 2: il pannello non mostra ancora la seconda classe. Le righe del QA arrivano con la PR 2, che aggiunge una fixture Dual Class.

## Non verificato / limiti noti (decisioni richieste)
- **Specializzazione della seconda classe: nessun selettore.** Il campo `secondaryClassSpecializationId` esiste e la proiezione lo legge, ma non si sceglie dall'interfaccia. Finché manca:
  - lo Stregone come seconda classe usa la tradizione di base;
  - il Chierico non ha la dottrina (la progressione del grado segue la tabella senza dottrina);
  - la Strega non ha il patrono;
  - il Mago non ha la scuola, ma la scuola è un campo in cima al personaggio (`wizardArcaneSchool`), impostabile dalla finestra del Mago, che `ClassModalHost` apre già per la seconda classe.

  Serve un lavoro a parte (selettore e privilegi della seconda classe nel piano), da assegnare.
- Privilegi, talenti e gradi della seconda classe (armature, TS, abilità) restano non modellati, come prima: fuori da questo compito.
- Classi con soli incantesimi di focalizzazione come seconda classe (Campione, Monaco qi, Ranger guardiano): non trattate. Il cancello vale solo per le classi con slot. Un Guerriero/Campione non riceve Lay on Hands dalla seconda classe.
- Risorse in cima al personaggio scritte dai passi di classe (lanci gratuiti di Stregone e Oracolo, talenti concessi da `ensureWarpriestFeats`…): non tornano dalla proiezione, quindi non ci sono per la seconda classe.
- Animista come seconda classe: il passo usa `processApparitionSpellcasting` sulla proiezione, ma non l'ho provato con apparizioni scelte. Nessun file dell'Animista toccato (la PR #621 ci lavora).
- Cambio della seconda classe da Mago ad altro: i campi del Mago in cima al personaggio (`wizardSpellbook`…) restano, come oggi resta tutto ciò che la seconda classe lascia.
- `printSpells` e la UI non leggono ancora il blocco (PR 2).

## Advisor
2 consultazioni previste.
1. Prima di implementare. Cambiato:
   - blocco di classe completo invece di una voce d'archetipo (che non ha preparati né tiro);
   - campo della specializzazione propria;
   - tabella `KEY_OWNER` esaustiva;
   - cancello unico;
   - fonte con `focusSpellIds` e `followedSourceOf`;
   - Riserva per contributo di classe;
   - test di stabilità e di variante spenta/riaccesa;
   - prudenza sull'Animista.
2. Prima della chiusura, insieme alla PR 2. Cambiato: il test di ricaricamento è allargato a quattro coppie e al personaggio intero. Stampa e finestre di classe sono poste come decisione nel report della PR 2.
3. Dopo M1 e B1. Cambiato:
   - controllati tutti i lettori della mente. La dedica dello Psichico usa solo la mente cosciente (`psychicArchetype`), quindi la guardia non le toglie niente; `psychicKeyBoost` aveva già la sua guardia sulla classe;
   - aggiunto al test di B1 il cambio della seconda classe (Negromante → Druido e → Monaco);
   - rilanciati i test dell'esportazione: `characterExport*`, 43 verdi insieme al file della Doppia Classe.

test:guardie: (da aggiornare a fine giro)
