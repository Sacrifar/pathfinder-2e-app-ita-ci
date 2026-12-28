# Revisione PR #756: rune, terzo giro

Punta dda505256, ramo `claude/fix-rune-3`, diff contro origin/lavoro/migliorie-6 (merge-base 24d5b7fe9).

Commit esaminati:
- a4ca82716, 312c462cd, 4d8ae4cd5, 1a7b7c688: correzioni delle rune;
- 1ba66f9ad: report;
- fbc204a46, dbb6a7b89: arma mentale e Dedizione del Campione;
- dda505256: aggiunte del coordinatore al report.

Fonti:
- description Foundry di `holy.json`, `unholy.json`, `impactful*.json` e `champion-dedication.json`;
- Player Core .txt (tratto Minion);
- traduzioni in `equipment.it.json` e `GLOSSARIO-IT.md`.

## Esito
**Approvabile dopo 2 basse.** 0 bloccanti, 0 alte, 0 medie, 2 basse (B1, B2), 0 cosmetiche.

## 1. Guarigione Sacra: regola corretta
- **Testo Foundry:** «Activate—Holy Healing R (concentrate, healing, vitality) **Frequency** once per day **Trigger** You critically succeed at a Strike against an unholy creature with the weapon **Effect** You regain HP equal to double the unholy creature's level».
  - Si cura il **doppio del livello della creatura empia**, non del portatore. `holyHealingAmount` fa `2 × floor(livello)` e non scende sotto 0: una creatura di livello −1 o 0 dà 0 e il tasto resta spento.
- **Frequenza:** è la frequenza dell'attivazione di un oggetto, quindi vale **per arma**, non per portatore.
  - L'uso si salva sulla voce che porta la runa (`grantedSpellCasts['holy-healing']`): due armi sacre danno due usi.
  - Per i Colpi senz'armi si salva sulle Fasce, che sono un oggetto solo: un uso, qualunque sia il Colpo. È corretto.
- **Salvataggio:** `grantedSpellCasts` lo ripulisce già `migrateCharacter` (`character.ts:2660`, chiavi e valori numerici) e lo azzera il riposo lungo (`resetItemGrantedSpellsOnRest`, chiamata da `RestModal.tsx:180`).
  - Le altre letture di `grantedSpellCasts` filtrano per le proprie chiavi (`weeklyUseKeys`, `keep`): la chiave `holy-healing` non si confonde con gli incantesimi.
- **`mindWeaponHealingUsed`:**
  - è un booleano facoltativo sul personaggio;
  - `resetItemGrantedSpellsOnRest` lo toglie (ricorsione su una copia senza il campo);
  - `restoreHolyHealing` lo toglie, non lo mette a `false`.
  - `migrateCharacter` non lo normalizza. Non serve: è un booleano facoltativo e un valore assente vale «non usato». Si potrebbe forzarlo a boolean all'import come per altri campi, ma senza conseguenze pratiche.
- **Cura:** passa da `applyHpChange(…, 'healing')` e non supera i PF massimi. «Ripristina l'uso» restituisce l'uso e lascia i PF al giocatore: è giusto, perché un tasto per annullare un clic sbagliato non deve indovinare la cura.
- **Dove compare il tasto:** sulla carta dell'arma, se `propertyRunes` contiene `holy` (comprese le rune risolte, per esempio l'Armamento Benedetto) e l'arma non è inattiva. Il costrutto non ce l'ha (vedi punto 4).
- **Testi nuovi** (`holy`/`unholy`, `weaponRunes.ts`): corrispondono a GM Core e Foundry: tratto, 1d4 e 2d4, Infiacchito 2 «mentre porti o impugni», attivazione con tratti, frequenza e innesco. I nomi «Guarigione Sacra» e «Spargimento di Sangue Empio» coincidono con `equipment.it.json`.

## 2. Infiacchito 2: corretto, derivato, non salvato
- **Regola:** «If you are unholy, you are Enfeebled 2 while carrying or wielding this weapon», e il rovescio per la runa empia.
  - `addSanctifiedRuneConditions` (`grantedConditions.ts`) controlla ogni voce non `grantedInactive` con la runa e il tratto opposto della scheda (`buildSheetFacts().ancestryTraits`).
  - Se trova un caso, aggiunge `enfeebled 2` con la fonte «Sacro (Spada Lunga)».
  - Non scende sotto un Infiacchito più alto già concesso e sostituisce quello più basso.
- **Derivato:** si ricalcola dalla scheda (cache per oggetto `Character`) e nessun campo lo salva.
  - Togliere l'arma o la runa, o cambiare santificazione o divinità, lo fa sparire al ricalcolo.
  - Non tocca l'invariante del builder: nessun talento o scelta viene cancellato.
- **A chi si applica:** a chi ha il tratto `self:trait:holy/unholy`: Campione, Chierico e ora anche la sola Dedizione del Campione (punto 3). Un Guerriero devoto a una divinità empia senza dedizione non è «empio» per le regole: corretto.
- **«Carrying»:** conta anche l'arma nello zaino. È giusto: l'app non ha uno stato «lasciata a casa» e il report lo dichiara.

### B1 (bassa): l'arma mentale con la runa della santificazione opposta non dà l'Infiacchito 2
- **Dove:** `grantedConditions.ts`, `addSanctifiedRuneConditions`. Legge solo `character.equipment`, mentre l'arma del Fabbro della Mente non è una voce d'inventario.
- **Scenario:** un Fabbro della Mente con la Dedizione del Campione empia incide la runa sacra sull'arma mentale. Al tavolo dovrebbe essere Infiacchito 2 mentre l'arma è manifestata, ma la scheda non lo mostra e i tiri di Forza restano senza −2. Il report lo dichiara come «non verificato», ma è un difetto, non una verifica mancata. Caso raro.
- **Fix consigliato:** prendere anche le rune dell'arma mentale (`isMindWeapon` / le sue `propertyRunes`). Siccome «esiste solo quando manifestata» e l'app non lo segue, ci sono due strade:
  - considerarla portata sempre, come si fa già per i suoi Colpi;
  - oppure un interruttore «arma mentale manifestata», per la regola degli effetti situazionali (mai sempre attivo se dipende dal tavolo).
  - Consiglio la prima: i Colpi dell'arma mentale sono già sempre sulla scheda.

## 3. `self:trait` dalla Dedizione del Campione: corretto
- **Dati:** la description della Dedizione dice «gain the champion's aura and sanctification as described in the champion class», come cita il report (AoN Feats 6196).
- **Codice:** per chi non è Campione né Chierico, `applyActorTraitRules` ora aggiunge `getStrikeSanctificationTrait(character)`. Questa funzione:
  - restituisce un valore solo con la classe Campione o con la Dedizione **attiva** (`getEffectiveFeats`: una dedizione sopra il livello o in uno slot inattivo non conta, rispettando l'invariante del builder);
  - poi passa a `getChampionSanctificationTrait`, cioè a `resolveSanctification`.
- **Santificazione:** resta una scelta. Con divinità `can` vale il campo esplicito, altrimenti `none`, e quindi nessun tratto. Con `must` vale il valore imposto.
- **Nessun doppione:**
  - il Campione e il Chierico (anche con la Dedizione) passano dal ramo di classe;
  - gli altri dal ramo nuovo;
  - in tutti i casi c'è un solo `passing.push`.
- **Effetto sui predicati:** chi ha la Dedizione ora soddisfa `self:trait:holy/unholy`. Quindi:
  - Divine Castigation e Rebuttal;
  - Holy Chain e Infiacchito delle rune;
  - ogni altra regola che legge il tratto.
  È ciò che la regola chiede, perché la Dedizione dà la santificazione. Il tratto dei Colpi (B501) c'era già, quindi i Colpi non cambiano.
- **Visto di passaggio:** il report segnala che la Dedizione dà anche l'aura del Campione. Non l'ho controllato, è fuori ambito.

## 4. Reazione sul costrutto: decisione corretta
- **Player Core, tratto Minion (`PF 2e - Player Core.txt:23093`):** «A minion has only 2 actions and 0 reactions per turn», con l'eccezione di condizioni o capacità che diano una reazione. La Chiave di Volta Runica non ne dà.
- Spargimento di Sangue Empio è una reazione (R): sul costrutto non si può usare. La Guarigione Sacra è una reazione anch'essa, e infatti non ha il tasto sul costrutto.
- **Codice:** `runePersistentModifiers([...], [...])` senza i dadi dell'arma, quindi `activation = undefined`. Il danno dell'interruttore e le note restano. `dice` è ancora usato dagli attacchi (`inventorConstruct.ts:266-291`), quindi non resta nessuna variabile inutile.
- **Test:** la prova della #753 che chiedeva il tiro è stata sostituita per questa decisione, dichiarata nel report (punto 6), non per avere verde a forza.

## 5. Incisiva, IT/EN, tasti
- **Incisiva:** la description Foundry dice «On a critical hit, you can choose to force the target to succeed at a DC 27 Fortitude save or be pushed 5 feet away from you», 37 e 10 ft per la Superiore.
  - Le `outcomeNotes` sul critico (CD 27 / 1,5 m, CD 37 / 3 m) e la variante «lontano dal costrutto» sono corrette.
  - La runa non ha un'attivazione con frequenza: niente tasto.
- **IT/EN:** le 6 chiavi `holyHealing.*` ci sono in entrambi i dizionari. «Infiacchito» segue il glossario (riga 144). «Recupera {n} PF», «Già usata oggi», «Ripristina l'uso» e «Livello della creatura» vanno bene.

### B2 (bassa, da confermare nel browser): i tasti della Guarigione Sacra sono probabilmente sotto 44 px a 375
- **Dove:** `HolyHealingControl.tsx`. I tasti «Recupera N PF» e «Ripristina l'uso» usano `.weapon-action-btn`:
  - `desktop.css:3185`: `padding: 4px 8px; font-size: 11px`;
  - `components.css:3138`: `padding: 10px 8px`.
- Nel CSS del telefono non c'è nessuna regola 44 px per i tasti delle carte delle armi: `mobile-character-sheet.css:577` vale solo nella finestra dei dadi, `:571` solo per le etichette `.optional-tick`.
- Anche il campo numerico non ha altezza minima e ha `font-size` sotto 16 px: su iOS fa zoom al tocco.
- **Scenario:** al tavolo, al telefono, dopo un critico: tasto piccolo accanto ad altri tasti della carta. Si usa lo stesso, quindi è bassa e non media.
- **Fix consigliato:** in `situational-effects.css`, dentro `@media (max-width: 767.98px)`, aggiungere:
  - `[data-testid] …` oppure una classe propria `.holy-healing button { min-height: 44px }`;
  - `input { min-height: 44px; font-size: 16px }`.
- Il report del delegato dice «aspetto a 375 non verificato». Va nella ricetta 3 del QA.

## Da ricontrollare nel browser
- Ricetta 3 del report, a 375: altezza dei tasti e del campo, e la riga che non deve sforare la carta.
- Infiacchito 2: «Sacro (Spada Lunga)» nella barra delle condizioni, −2 ai Colpi di Forza; togliendo l'arma sparisce.

## Non verificato
- Nessun test e nessuna suite: per mandato ho letto solo diff, codice, dati e manuali.
- AoN non consultata: Foundry e i .txt coincidono.
- L'aura del Campione con la sola Dedizione è fuori ambito.
