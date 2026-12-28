# Revisione PR #763: seguiti delle scelte (fix-scelte-seguiti)

- **Punta:** 2fe843d8a, ramo `claude/fix-scelte-seguiti`.
- **Diff:** dalla base comune 6683ca2bf, cinque commit.
- **Report del delegato:** `docs/report/fix-scelte-seguiti.md`.

## Esito
**1 media (M1), da correggere prima dell'unione.** 0 bloccanti, 0 alte, 0 basse. Il resto è giusto.

## M1 (media): Linea Aggrovigliante non si offre più al 15°
- **Dove:** `inventorModificationSlots.ts`, `getInventorSlotChoices` e `getInventorSlotOptions`.
- **La causa:** la ChoiceSet di `revolutionary-innovation.json` scrive per Tangle Line `["feature:weapon-innovation","weapon-innovation:thrown","feature:tangle-line"]`. Cioè chiede di **avere già** Tangle Line: è lo stesso errore di battitura del doppione di Speed Boosters, perché tutte le altre voci hanno `{"not":"feature:<sé>"}`.
- **Come lo legge l'app:** `feature:tangle-line` diventa `takenSlugs.has('tangle-line')`.
  - Se Tangle Line non è stata presa, l'atomo è falso e la voce viene tolta.
  - Se è stata presa, la voce viene tolta comunque come «già presa».
  - Quindi al 15° non compare mai.
- **Prima di questa PR** compariva (lista dell'app, `level <= 15`).
- **La regola** (description di `revolutionary-innovation` e G&G riga 1382) dice «You can also choose an initial or breakthrough modification of the same type instead». Un Inventore con un'arma da lancio che non ha preso Linea Aggrovigliante al 7° deve poterla scegliere al 15°.
- **Fix:** nello stesso punto in cui si aggiunge Hyper Boosters, sostituire al 15° la voce di Tangle Line con quella del 7° (`["weapon-innovation:thrown"]`), oppure leggere `feature:tangle-line` come `not`. Serve anche un test: arma da lancio al 15° senza Tangle Line al 7°, e la voce c'è.

## 1. I due scostamenti da Foundry
- **«Da lancio» anche per `thrown-N` sulle armi da mischia:** è giusto.
  - G&G: «Tangle Line (thrown only)», «Rope Shot (ranged only)», «Blunt Shot (ranged only)». Un pugnale o una lancia con il tratto *thrown 10 ft* è un'arma da lancio.
  - L'effetto pratico è uno solo: Linea Aggrovigliante si offre anche per un'arma da mischia con lancio.
  - Rope Shot, Blunt Shot e Advanced Rangefinder chiedono `ranged`, e il pugnale non lo è (`range == null`). Il giavellotto è `ranged` e `thrown`, quindi è escluso come in Foundry.
- **Hyper Boosters al 15° al posto del doppione:** è giusto.
  - Il secondo Speed Boosters del dato ha `{"not":"feature:hyper-boosters"}`: chiaramente doveva essere Hyper Boosters.
  - La regola ammette le modifiche del 7°, e la voce aggiunta prende il predicato del 7°, che chiede Speed Boosters già presa.
  - Il doppione resta nella `Map` per slug con il predicato più recente («not hyper-boosters»), quindi Speed Boosters si offre solo se non c'è già Hyper Boosters ed è filtrata se già presa. Nessun effetto collaterale.
- **Armi «1+ mani» fuori da `usage:hands:1`:** coerente con il dato (`usage:hands:1+`). Gli archi non prendono il Guanto Integrato.
- **`holds` a tre esiti:** «non si sa» non toglie nessuna voce. Gestisce anche più operatori nello stesso oggetto (Blunt Shot del 15°: `nor` + `not`).

## 2. Regole degli altri punti
- **Sprite's Spark** («most sprite heritages not presented in this book also use luminous spark»):
  - con un retaggio fuori elenco o senza retaggio, la predefinita è la scintilla luminosa (fuoco). È il testo.
  - Il menu con un tipo di danno per voce è una scelta in più del giocatore, coerente con «most» (non «all»). Lo documenta la decisione del 2026-12-13.
  - Con un retaggio elencato vale il suo. Con l'Adopted Ancestry (folletto) il retaggio è di un'altra stirpe, quindi luminosa.
- **Spadaccino:** «trained in Acrobatics or the skill associated with your style». Intrattenere per Battledancer e Furto per Rascal sono le abilità dello stile (PC2). La correzione va in `errataSystem` e non tocca il JSON.
- **Seconda Benedizione** («different from your first one»): il predicato `feature:blessed-*` vale solo per la prima benedizione della finestra. Nei dati usa questi atomi solo `second-blessing.json` (grep), quindi non tocca altri talenti.
- **Discepolo del Drago** («if you are a sorcerer with the draconic bloodline, this must be the same type as your bloodline»):
  - la scheda salva solo la tradizione dell'esemplare, quindi il limite «draghi della tradizione» è l'approssimazione possibile. La decisione è documentata.
  - Benedetto dal Wyrm: i suoi 20 draghi.
  - Esemplare di un'altra stirpe (un elemento) o non scelto: nessun limite.
  - Gli slug del dato (`bloodline-draconic`: 55 voci, compresi i quattro segnaposto di tradizione) coincidono con le chiavi di `DRAGON_TYPES`. Uno slug di tradizione non è un drago e non viene mai offerto.
  - Il limite vale con la stirpe dello stregone, non con l'archetipo, come dice il testo.
- **Advanced Design:** è nella ChoiceSet iniziale (predicato vuoto). Non è nelle ChoiceSet del 7°, del 15° e di Modifiche Multiple, e la PR segue il dato.

## 3. Le scelte salvate prima non si rompono
- **Seconda Benedizione:** `blessingOfPick` legge sia lo slug (schede vecchie) sia il riferimento di compendio (casella). `slice(0, getBlessingSlots)` taglia solo le benedizioni in più dei posti.
- **Spadaccino:** l'abilità di un altro stile resta in `choices`, con la nota «non valido per questo stile», e non viene addestrata. Tornando allo stile, torna. Gli stili sono salvati come slug (`SWASHBUCKLER_STYLES`), come li confronta `pickOutOfStyle`.
- **Modifiche Multiple:** la finestra salvava già in `inventorModifications` al livello 8, e la casella prima era vuota, quindi non c'è nessun valore vecchio nel talento. Il valore mostrato è ricavato dal nome (`valueOf`). Una modifica salvata e non più in elenco resta mostrata (`o.name === current`) e applicata.
- **Discepolo del Drago:** il drago resta in `choiceMap.dragonType`. Uno fuori dalla stirpe resta salvato, con la nota, e non dà resistenza: `getActiveRules` non legge le selezioni, e lo stesso vale per `getDragonDiscipleResistance` e `getDragonDiscipleType`. Lo dice la regola. Uno stregone senza esemplare salvato non ha limiti, quindi le schede vecchie non cambiano.
- **Sprite's Spark:** una scelta salvata di un tipo che il menu raggruppa (per esempio Draxie, mentale) resta riconosciuta (`known`) e vale.

## 4. I test riscritti di Sprite
- `featChoicePending.test.ts`: i due casi «senza tipo» erano marcati come decisione aperta. Diventano «scintilla luminosa di fuoco», con il riferimento alla description e alla decisione. È una decisione, non un verde forzato.
- `sf2Qa1eTestiIt.test.ts`: la scelta Draxie salvata su un retaggio fuori elenco prima si ignorava, ora vale (mentale), e senza scelta il tipo è fuoco. È coerente con la decisione.
- Il test sulle 7 voci del menu è in `featChoiceHeritage.test.ts`. Quello rimosso controllava la casella vuota, cioè il comportamento vecchio.

## Seguito (non è un rilievo della PR)
Nella linguetta Talenti, Modifiche Multiple non mostra la modifica scelta, perché la casella scrive in `inventorModifications` e non nel talento. Era vuota anche prima. Il report lo dichiara come non verificato; va messo nella lista del QA.

## Da ricontrollare nel browser
Le sette ricette del report, più:
- un Inventore 15 con lancia (arma da lancio) senza Linea Aggrovigliante al 7°: la voce compare nella Rivoluzionaria (dopo M1).

## Non verificato
- Niente suite, niente guardia e niente browser. Ho letto il diff, le ChoiceSet di innovazione (1°, 7°, 15°), le description di Sprite's Spark, del Discepolo del Drago e delle innovazioni, G&G .txt (righe 1022, 1297, 1305, 1382) e gli slug delle stirpi draconiche.
- Advanced Design su AoN non l'ho riletto: il report lo cita.

---

## Ricontrollo alla punta f4629a7e6 (diff da 2fe843d8a, sette commit)

**Esito: approvabile dopo 2 basse (B1, B2).** M1 è chiusa, i sette punti di Gemini sono chiusi, 0 alte e 0 medie. C'è 1 cosmetica.

### M1 e la linguetta Talenti
- **M1:** al 15° `getInventorSlotChoices` sostituisce la voce di Tangle Line del dato (con il predicato positivo, un refuso) con quella del 7° (`weapon-innovation:thrown`), e aggiunge Hyper Boosters solo se manca.
  - Il test copre giavellotto sì, spada lunga no, già presa al 7° no.
  - C'è anche il controllo generale «nessuna voce letta chiede di avere già sé stessa», che fermerebbe un terzo refuso dello stesso tipo.
- **Linguetta Talenti:** `hasShownFeatChoices` conta anche Manifold Modifications con lo slot 8 pieno, e l'etichetta viene dalla casella `-modification` del piano, quindi con il nome italiano e non con la stringa Compendium. Il test c'è.

### I sette punti di Gemini
1. **Seconda Benedizione:** svuota solo la voce che `getSelectedBlessings` legge (`getEffectiveFeats`). Una copia pianificata o inattiva tiene la sua scelta.
2. **two-handed:** l'atomo `trait:two-handed` riconosce `two-hand-dN`. Il test copre l'arco corto (1+ mani) e il two-hand di Dynamic Weighting.
3. **Benedizione doppia:** se la scelta della casella è diventata la prima, viene segnata «già scelta come prima», tolta dalle opzioni e non conta.
4. **Compendium in Manifold:** l'etichetta passa da `modificationLabel`.
5. **Stile dello Spadaccino svuotato:** `style` diventa '' (non `undefined`) quando il talento chiede uno stile non ancora scelto, quindi l'abilità salvata per lo stile vecchio non si legge. `activeRules` legge anche il `choiceMap`.
6. **takenSlugs degli slot inattivi:** contano solo gli slot raggiunti (`reached`), e prerequisiti e `feature:` guardano solo le modifiche attive più in basso.
7. **Modifica doppia:** `getActiveInventorModifications` le giudica in ordine di slot e la seconda copia non passa `takenSlugs`. C'è il test.

### Modifiche «non valide»
- **Cosa fa la PR:** `getActiveInventorModifications` tiene attiva una modifica solo se oggi potrebbe stare nel suo slot (arma, tuta, innovazione, prerequisito attivo più in basso, non già presa). Il controllo usa la lista del **rango della modifica**, così cambiare arma non sposta lo slot. Tutto resta salvato, e torna quando la modifica torna adatta: è la regola del builder.
- **Lettori:** ho cercato con grep tutti quelli di `character.inventorModifications`. Quelli che contano per gli effetti (`getChosenClassFeatures`, `getClassChoiceFacts`, la tendina del mortaio) passano tutti dalla funzione nuova. Gli altri leggono il valore salvato per mostrarlo, e va bene così.
- **Q17d e `inventorArmor.test`:** ora Heavy Construction nello slot 8 è «non valida». È giusto per le regole: Manifold Modifications dà «an additional **initial** modification» (description del talento), e Heavy Construction è una modifica di passaggio (breakthrough). Le attese vecchie davano per buono un caso impossibile. Il percorso del ricalcolo ora si prova con Speed Boosters, e c'è un test per il caso non valido. È una decisione motivata, non un verde forzato.
- **`k16OccorrenzeSources.ts`:** la scheda di prova riceve innovazione, tuta e prerequisiti, e il confronto «senza» usa la stessa scheda senza la modifica. Prima, con la regola nuova, la modifica sarebbe risultata spenta e la prova non avrebbe provato niente. Non nasconde casi, ma l'audit va lanciato in CI.

### B1 (bassa): slot 1 e 7 con una modifica di rango più alto (JSON importato)
- **Dove:** `inventorModificationSlots.ts`, in `getActiveInventorModifications`. Il controllo sul rango c'è solo per lo slot 8: `(m.level !== 8 || option.level === 1)`.
- **Scenario:** un JSON importato o modificato a mano con Heavy Construction (rango 7) nello slot 1. Viene giudicata con la lista del 7° e risulta **attiva** già al 1° livello. Il menu non lo permette (`fitsSlotLevel`), ma il valore salvato sì. Allo slot 15 invece un rango 7 è legittimo (Rivoluzionaria).
- **Gravità:** è un caso teorico, perché né l'esportazione dell'app né le versioni precedenti producevano questo stato.
- **Fix:** usare la stessa regola del menu per tutti gli slot, cioè `fitsSlotLevel(option, m.level)` al posto della condizione sul solo 8. La nota nella finestra arriva da sola con `getUnfitModification`. Aggiungere un test con Heavy Construction nello slot 1.

### B2 (bassa): testo della nota per i motivi che non sono l'innovazione
- **Dove:** `featChoice.staleInnovation`, che dice «non valido con l'innovazione attuale». Si usa per **ogni** motivo: arma, tuta, prerequisito spento, modifica ripetuta e rango sbagliato nello slot 8 (Q17d).
- **Il problema:** per Heavy Construction nello slot 8, o per un prerequisito spento, il testo indica la causa sbagliata.
- **Fix:** un testo che vada bene per tutti i motivi, per esempio «Salvato: {name}, non valido in questo slot con le scelte attuali», oppure due chiavi (innovazione e arma; slot).

### C1 (cosmetica)
`featChoice.staleChosen` dice «Salvato: {name}, già scelta come prima»: il genere non concorda. Meglio «Salvato: {name}, già scelto come prima benedizione».

### Da ricontrollare nel browser
- Inventore con innovazione d'arma e spada lunga, poi cambiata in giavellotto: Tangle Line al 15° compare, e una modifica da mischia già salvata mostra la nota ed è spenta.
- Manifold Modifications con lo slot 8 pieno: nella linguetta Talenti, accanto al talento, compare il nome italiano della modifica.

### Non verificato
- Niente suite, niente test delle guardie, niente audit K16 e niente browser. Ho letto il diff, i test nuovi, la description di Manifold Modifications e l'elenco dei lettori.
- Ciclo di import: `inventorModificationSlots` non importa più `classFeatureChoices`, mentre `classFeatureChoices` ora importa `inventorModificationSlots`. Ho letto solo gli import diretti, quindi `importCycles` va lanciato in CI.
