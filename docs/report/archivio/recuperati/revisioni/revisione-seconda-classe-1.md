# Revisione «seconda classe: magia», PR 1 (calcolo)

Branch `origin/claude/seconda-classe-magia`, commit a193f3840 (codice in eb69c4903), merge-base con `origin/lavoro/migliorie-6` 779a6e4c9.
Letti: `secondaryClassView.ts`, `secondaryClassSpellcasting.ts` e il suo test, `focusCalculator.ts`, `spellSources.ts`, `casterFacts.ts`, `spellcastingInitializer.ts`, `RestModal.tsx`, `types/character.ts` (migrazione). Ho letto anche il codice che il passo nuovo esegue sulla proiezione: `classSpellExtras.ts`, `recalcSpells.ts`, `characterChoices.ts`, `preparedSlots.ts`, `dormantSlots.ts`.

## Esito
0 alte, 1 media, 1 bassa.

## Rilievi

### M1 (media): la mente subconscia dello Psichico passa da una classe all'altra
`applyPsychicMindKeyAbility` (`src/utils/characterChoices.ts:118`) non controlla la classe. Mette in `spellcasting.keyAbility` la caratteristica della mente scelta ogni volta che `psychicSubconsciousMind` è impostato. Il campo sta in cima al personaggio, quindi la proiezione `secondaryClassView` lo eredita.

La funzione gira sulla proiezione tre volte: `secondaryClassSpellcasting.ts:61`, dentro `initializeSpellcastingForClass` (`spellcastingInitializer.ts:270`) e dentro `recalculateSpellcastingProficiency` (`recalcDefenses.ts:458`). Gira anche sul blocco principale, in `characterRecalculator.ts:234`.

- **Psichico principale + altro incantatore come seconda (nuovo con questa PR).** Esempio: Psichico (mente con Intelligenza o Carisma) + Druido. Il blocco del Druido prende la caratteristica della mente invece di Saggezza, quindi CD e attacco della seconda classe sono sbagliati. Si vede già oggi negli incantesimi di focalizzazione della seconda classe (`getFocusSpellSource` → fonte `secondary-class`) e nei fatti di tradizione.
- **Altro incantatore principale + Psichico come seconda.** La finestra dello Psichico si apre per la seconda classe (`ClassModalHost`) e scrive `psychicSubconsciousMind`. Da quel momento `characterRecalculator.ts:234` cambia la caratteristica del blocco **principale** (Mago con Carisma, per esempio).
  - Il meccanismo c'era già prima, ma questa PR rende lo Psichico seconda classe un incantatore a tutti gli effetti, quindi la combinazione diventa d'uso normale.
  - È proprio la contaminazione della principale chiesta nel brief.
- Il test «Psichico 5 + Bardo» non imposta una mente, per questo non lo vede.

**Proposta.**
- Applicare la mente solo quando la classe del blocco è lo Psichico: in `applyPsychicMindKeyAbility`, controllare che `classId === getClassIdByName('Psychic')` (il tipo deve includere `classId`).
- La proiezione ha già la seconda classe come `classId`, quindi la stessa guardia serve a entrambe le direzioni.
- Test: Psichico (mente con Intelligenza) + Druido, con la seconda che resta su Saggezza; Mago + Psichico (mente con Carisma), con il Mago che resta su Intelligenza.

### B1 (bassa): il rituale Create Undead del Negromante come seconda classe non si toglie più
In `classSpellExtras.ts:434-448` il ramo del Negromante aggiunge Create Undead a `rituals`, che è una chiave condivisa e torna sul blocco principale. Ricorda di averlo aggiunto in `necromancerData.undeadCreatorRitual`, un campo in cima al personaggio. La proiezione restituisce solo `spellcasting`, quindi quel campo si perde.

Alla passata successiva il flag non c'è più. Quando il talento Undead Creator sparisce (rimosso, livello che scende, Dual Class spenta, cambio di seconda classe), il ramo `!has && undeadCreatorRitual` non scatta e il rituale resta per sempre fra i rituali del personaggio. Così si rompe l'invariante del builder per una chiave condivisa.

Oggi si raggiunge poco, perché i talenti della seconda classe non si scelgono dal piano (limite dichiarato). Il report lo prevede in generale («Risorse in cima al personaggio … non tornano»), ma non dice che qui il danno resta sul blocco principale.

**Proposta.** Due strade:
- riportare dalla proiezione anche `necromancerData.undeadCreatorRitual`;
- oppure tracciare i rituali aggiunti dalla seconda classe come già si fa con `classFocusSpells`. Questa è più generale e vale per ogni futura chiave condivisa che non sia di sola aggiunta.

## Cosa ho controllato senza trovare problemi

### La proiezione non contamina la principale (a parte M1)
- `mergeSecondaryClassView` e il passo finale prendono le chiavi di classe dal blocco principale (`base`) e dalla proiezione solo quelle condivise.
- `focusSpells` è di sola aggiunta: si parte da `focusBefore` e si aggiunge `added`. Anche se i rami di `classSpellExtras` filtrano i propri incantesimi gestiti (`managed`), non possono togliere quelli della principale.
- Nessuna cache legata al personaggio nei passi eseguiti sulla proiezione. Le uniche mappe sono la cache dei talenti per id (`focusCalculator`), che non dipende dalla classe, e mappe locali.
- Le modifiche sul posto (`splice` e `push` in `classSpellExtras`, `knownSpells =` in `recalcSpells`) agiscono su copie.
- Guerriero + Mago: `processSpellGrantingItems` (`recalcSpells.ts:47`) crea sempre il blocco principale completo prima del passo nuovo, quindi il blocco principale non resta mai con le sole chiavi condivise. Non c'è rischio di `knownSpells` mancante.
- La `focusPool` iniziale `{1,1}` creata dall'inizializzatore sulla proiezione viene poi ricalcolata da `updateFocusPool`.

### Doppio conteggio di focalizzazione, innati e devozione
- La Riserva somma il contributo di classe della principale e della proiezione, con tetto 3, come dice la regola.
- I talenti si contano una volta sola, nel ciclo del personaggio. Lingering Composition è esclusa anche per il Bardo come seconda classe.
- I talenti di conflux e grave non sono in `FOCUS_FEAT_NAMES` né in `DEVOTION_SPELL_SOURCES`, quindi Magus o Negromante come seconda classe non contano doppio.
- Innati e devozione girano dopo il passo, una volta sola, sul personaggio vero.
- L'apparizione dell'Animista come seconda classe non si duplica (`!sources.some(id === 'apparition')`).

### Fonti e grado
- La fonte `secondary-class` entra in `getSpellSources`, quindi la statistica unica prende il grado più alto, come in GMG p. 192 («use the highest proficiency»).
- Sulla proiezione la fonte `secondary-class` può ricomparire (lì la «seconda» è la principale, quando è incantatrice), ma punta allo stesso blocco: nessun effetto sui numeri.

### Invariante del builder e migrazione
- Con la variante spenta il blocco resta e gli incantesimi di focalizzazione aggiunti escono. Gli slot spesi dei ranghi persi sono parcheggiati (`carryDormantSlotUses`). Un cambio di classe riparte da zero, come per la principale.
- `migrateCharacter` ripulisce il blocco e toglie le liste condivise. La migrazione dell'id di classe copre già `secondaryClassId` (`character.ts:2716`).
- Slug e `_id`: nessun registro nuovo.
- Riposo: `restoreSecondarySpellSlots` non dipende dalla classe (`resetPreparedSlots` legge solo `preparedSlots`). Che giri due volte, da `RestModal` e da `resetSpellSlotUsage`, non fa danni: il risultato è lo stesso.

### Costo
Sei passi in più per ricalcolo, solo con una seconda classe incantatrice e la variante accesa. Altrimenti `getSecondaryCasterClassId` esce subito.

### Regola Dual Class
GMG pp. 192-193: incantesimi tenuti separati anche con la stessa tradizione, una sola Riserva con tetto 3, grado più alto. Tutto rispettato. Le classi con soli incantesimi di focalizzazione come seconda classe (Campione, Monaco) restano fuori: è un limite dichiarato nel report, non un errore di questa PR.

## Note sul report del delegato
- È incompleto: la «seconda consultazione» dell'advisor e la riga di `test:guardie` dicono ancora «da aggiornare».
- Dice che il passo usa `processApparitionSpellcasting` sulla proiezione. È vero, ma passando da `processClassSpellExtras` (`classSpellExtras.ts:259`), non come passo a sé.

## Si può unire da sola?
Dopo la correzione di M1, sì: il pannello non mostra ancora la seconda classe (PR 2) e il blocco principale non cambia. Senza M1 corretta, un personaggio esistente con Psichico come seconda classe e mente scelta ha già oggi la caratteristica principale sbagliata, e questa PR lo rende un caso d'uso normale.

## Da ricontrollare nel browser
Niente finché non c'è la PR 2. Con la PR 2: Psichico + Druido e Mago + Psichico, con la mente scelta. Controllare CD e attacco di entrambi i blocchi.

## Non verificato
Ho fatto solo letture del codice al commit a193f3840: nessun test, nessuna prova nel browser. Le copie fatte dai passi della proiezione le ho controllate nei punti indicati, non in ogni funzione chiamata.
