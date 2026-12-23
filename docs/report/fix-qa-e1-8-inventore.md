# Fix QA E1-8: Potenziamento Offensivo dell'Inventore e «Copia blocco statistiche»

Rilievi di `docs/report/qa-e1-8.md` (branch `claude/qa-e1-8`): percorso 6 «Modale dell'Inventore» e «Fuori lista» 4 e 5. Base: `origin/lavoro/migliorie-6`.

## Esito

Fatte tutte e due le parti, sul branch `claude/fix-qa-e1-8-inventore` (PR in bozza verso `lavoro/migliorie-6`). Verificate con test, `tsc -b`, lint e guardie; **niente prova nel browser** (vedi «Non verificato»).

## File e comportamento

### Parte 1: il Potenziamento Offensivo dell'innovazione d'armatura (difetto che c'era già)

**Regola** (description di *Offensive Boost*, `class-features/offensive-boost.json`): «If your innovation is armor, the boost applies to your melee unarmed Strikes and to your melee Strikes with one weapon you choose during daily preparations».

**Causa:** la scelta salvava il nome sulla voce dello zaino; il Colpo veniva confrontato con il nome di catalogo. Con un nome composto, vecchio o scelto a mano il +1d6 non c'era, mentre la riga dell'«Esplosione Distraente» elencava l'arma. Al contrario, due copie con il nome di catalogo ricevevano il potenziamento tutte e due.

**Ora la scelta è la voce dello zaino** (`instanceId`), come per l'«arma designata» (`designatedItems.ts`):
- `getArmorBoostWeaponEntry` (`inventorWeapon.ts`) è l'unico lettore: Colpo, riga dell'«Esplosione Distraente» e tendina.
- Il Colpo porta la voce da cui è fatto in tutti i punti che calcolano i danni: dadi sempre attivi (`strikeRuleDice.ts`), parti del danno (`pf2e-math.ts`), spunta del Potenziamento Persistente (`weaponOptionalModifiers.ts`). Carta, finestra dei dadi, anteprima delle opzioni e stampa passano da lì.
- `getBoostedMeleeStrikeNames` è diventata `getBoostedMeleeStrikeEntries`: restituisce le voci, non i nomi.
- **Tendina:** il valore è la voce; l'etichetta è il nome ricomposto. Offre le armi **da mischia** in mano (prima anche quelle a distanza, che non ricevevano niente), più quella scelta anche se riposta. Due copie con lo stesso nome sono numerate «(1)», «(2)». Se l'arma scelta non c'è più mostra «Nessuna arma designata» (testo già esistente) invece di «—».

**Schede salvate col nome** (migrazione al ricalcolo, `migrateArmorBoostWeaponChoice`, accanto a quella dell'arma designata; non si ripete). Regola scelta con l'advisor:
1. candidate sono le armi da mischia il cui nome salvato (o scelto a mano) è quello, o il cui nome di catalogo lo è, in inglese o in italiano;
2. con più candidate vince quella **in mano** (è quella che la scheda di prima poteva potenziare), poi il nome salvato esatto, poi l'ordine nello zaino;
3. **senza candidate la scelta resta com'è** (nessuna scelta si cancella): non potenzia niente e la riga non la elenca.

L'advisor proponeva «prima il nome esatto, poi la mano»: ho invertito, perché una copia riposta col nome esatto avrebbe tolto il potenziamento alla carta che prima lo aveva. Da ora anche una scheda con due copie impugnate dello stesso nome ne potenzia **una sola**, come dice la regola.

**Altri lettori controllati:** `classFeatureStrikes.ts` (unico uso di `armorBoostApplies`), `InventorModal.tsx` (tendina ed «Esplosione Distraente»), `inventorConstruct.ts` e mortaio (usano solo il tipo di danno, non l'arma), `MagusModal.tsx` (passa un Colpo finto senza arma), fixture `Q17c` (aggiornato il solo JSON salvato: la specifica tiene il nome «Longsword», così continua a provare la migrazione).

### Parte 2: «Copia blocco statistiche» (media, difetto che c'era già)

**Causa:** `generateStatBlock` aveva formule proprie, rimaste quelle del commit iniziale `21c1b0af18` (2026-01-12): CA = 10 + Des, PF massimi = stirpe + classe + Cos, Percezione e tiri salvezza calcolati a mano (la Percezione «non addestrata» contata come addestrata). Niente armatura, rune, condizioni o talenti.

**Ora** il testo sta in `src/utils/statBlock.ts` e non ha formule proprie: CA, Percezione e tiri salvezza vengono dalle funzioni che chiama la scheda viva (`getAC`, `getPerceptionMod`, `calculateSavingThrow`, con le penalità delle condizioni attive); PF massimi e Velocità sono quelli della scheda ricalcolata. `copyStatBlockToClipboard` lo carica con `import()`, così quei calcoli non entrano nel pacchetto d'avvio (ragione scritta in `gameDataModuleScan.test.ts`: la copia parte solo dal menu della scheda).

**Taglio ai primi 10 oggetti: tolto.** La riga `slice(0, 10)` è del commit iniziale `21c1b0af18`, **senza commento** né un motivo scritto altrove; il testo non diceva che mancava qualcosa. Ora elenca tutti gli oggetti.

### Parte 2: le rune di serie sulle carte delle armi specifiche (bassa)

**Regola già scritta nel codice:** `getEquippedWeaponDisplayName` (`weaponName.ts`, provata in `baseRunes.test.ts`): le rune di serie fanno parte del nome dell'arma specifica, come per armature e scudi.

**Ora** la carta del Colpo (`getStrikeLine`, quindi anche stampa) e il titolo delle «Opzioni arma» scrivono solo le rune **oltre quelle di serie** (`weaponRunesBeyondBase`): «Tagliaincantesimi», «Callooh Callay»; con una runa aggiunta, la runa si legge. La carta parte sempre dalle rune **finali** del Colpo (Bendaggi, rune virtuali, Blessed Armament restano nel nome se superano quelle di serie).

Il rapporto del QA E1-8 aveva trascritto «+2 Colpitore (Superiore) Tagliaincantesimi» e «+3 Colpitore (Maggiore) Vorpal Callooh Callay» da carte e stampa: **il brief ha deciso il contrario**, quindi al prossimo QA quelle carte devono mostrare il solo nome. Nel repo nessun test o script si aspetta le stringhe vecchie (cercate).

**Cambiato oltre la richiesta:** le tre scritture del nome salvato in `WeaponsPanel` («Riponi», salvataggio delle opzioni, acquisto di rune) ora usano la stessa `getEquippedWeaponDisplayName`, per non salvare più il nome con le rune di serie.

**Altri lettori controllati:** cercati tutti i chiamanti di `getEnhancedWeaponName` in `src` (`git grep`): carta (`strikeData.ts`), titolo delle opzioni, le tre scritture di `WeaponsPanel` e `getEquippedWeaponDisplayName`; nessun altro in pagine, hook o servizi. La stampa prende il nome da `getStrikeLine` (`printStrikes.ts`); il titolo del tiro usa il nome base, senza rune. `generateStatBlock` ha un solo chiamante (`copyStatBlockToClipboard`, usata da `useCharacterMenuActions` e quindi solo da `DesktopCharacterLayout`).

**`docs/MAPPA-APP.md`:** aggiunte le righe sull'arma del Potenziamento Offensivo e sul blocco statistiche; completata quella delle rune incorporate.

## Test visti rossi prima del fix

- `inventorArmorBoostWeapon.test.ts`: **12 rossi su 12** prima della correzione (i casi guardano `damageText` della carta, il danno della finestra e le spunte). Due casi aggiunti con il codice, quindi non visti rossi: arco al posto della scelta e voci offerte dalla tendina.
- I tre casi nuovi della tendina in `InventorModal.oldWeaponName.dom.test.tsx` (voce riposta selezionata, due copie numerate, arma che non c'è più) sono stati scritti **dopo** il codice: non visti rossi.
- Un caso (Potenziamento Persistente) è rimasto rosso anche dopo la correzione per un errore del test, che cercava l'identificativo senza il prefisso della carta.
- **Test riscritti perché è cambiato il requisito** («abbinare per voce», dal brief): `inventorOffensiveBoost.test.ts` (due casi che passavano il solo nome) e `InventorModal.oldWeaponName.dom.test.tsx` (diceva «il valore resta il nome salvato»; aggiunti i casi della tendina).
- `statBlock.test.ts`: **9 rossi su 9** (cinque fixture di `scripts/qa/fixtures`, CA e PF alti, condizione Spaventato, due fixture con più di 10 oggetti). Il valore atteso viene dalle funzioni che chiama il layout della scheda.
- `specificWeaponCardName.test.ts`: **6 rossi su 7** (il settimo è il controllo: nome scelto a mano e arma comune).
- `WeaponOptionsModalName.test.tsx` (titolo delle opzioni): **2 rossi su 2**.
- `WeaponsPanel.savedName.dom.test.tsx` (nome scritto da «Riponi» e dal salvataggio delle opzioni): scritto **dopo** il codice, non visto rosso. L'acquisto di rune usa la stessa riga del salvataggio ma **non ha un test suo**.
- `oldSavedItemName.test.ts`: cambiata solo la riga dell'import (`./statBlock`), nessuna aspettativa.
- `gameDataModuleScan.test.ts`: rosso dopo la parte 2 per il nuovo `import()`; aggiunta la voce con la ragione, come chiede il test.

## Comandi eseguiti

Vitest sempre con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta e dopo aver controllato che non girasse altro.

| Comando | Risultato |
|---|---|
| Parte 1: `inventorArmorBoostWeapon`, `inventorOffensiveBoost`, `Inventor*`/`inventor*`, `classFeatureStrikes`, `lottoG0DadiCarta`, `qaFixtures`, `importCycles`, `designated` | 20 file, 2011 passati, 11 saltati |
| Parte 2: `statBlock`, `specificWeaponCardName`, `WeaponOptionsModal`, `oldSavedItemName`, `baseRunes`, `printSheet`/`printStrikes`/`printLayout`, `strikeData`, `WeaponsPanel`, `runeGradeNamesIt`, `armedTickSync`, `weaponFlatModifiers`, `weaponOwnRules`, `feybound`, `sellItems`, `qaFixtures`, `importCycles`, `shareLink`, `customPack`, `weaponName` e gli altri file presi da quei filtri | 49 file, 2251 passati, 11 saltati |
| `WeaponsPanel.savedName` (aggiunto dopo) | 2 passati |
| `vitest.isolated.config.ts`: `gameDataModuleScan`, `App.gameDataGate` | prima 1 rosso su 11 (vedi sopra), poi 11 passati |
| `npx tsc -b` | 0 errori (dopo la parte 1 e dopo la parte 2) |
| ESLint sui file toccati | 0 errori (un avviso `exhaustive-deps` in `WeaponOptionsModal.tsx`, sulla dipendenza `weapon` che la riga di prima già usava) |
| `npm run lint` | 0 errori, 62 avvisi (il limite è 62) |
| `npm run test:guardie` | **test:guardie: esito** tutto verde in 191 s (63 file, 3693 passati e 11 saltati; audit 9 file, 78; isolati 1 file, 2) |
| `npm run check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`) | VERDE sul commit `a24f5de8c`: 24 file cambiati, `tsc -b` 0, ESLint 0 su 21 file, fixture QA e test dei file cambiati verdi (21 file, più 1 isolato). Non rilanciato dopo i due commit seguenti (ingombro «L» e due spazi) |

Non eseguiti in locale, come da brief: suite completa, audit degli effetti, build.

## Checklist

1. **Test rosso prima del fix:** sì, con le eccezioni scritte in «Test visti rossi prima del fix» (3 casi della tendina, 2 casi dell'abbinamento, nome salvato di `WeaponsPanel`).
2. **Stringhe in entrambe le lingue:** sì. Nessun testo nuovo nell'interfaccia: la tendina riusa `designated.none`. Carte e nome ricomposto provati in italiano e in inglese; il blocco statistiche è in inglese, com'era.
3. **Nomi inglesi nell'interfaccia italiana:** sì. La tendina e la riga dell'«Esplosione Distraente» usano il nome ricomposto italiano.
4. **Slug e `_id`:** non applicabile. Le scelte sono voci dello zaino (`instanceId`); non ho aggiunto rilevatori di talenti.
5. **Livello:** sì per il Potenziamento (9° e 8° in `inventorOffensiveBoost.test.ts`); la migrazione non cancella la scelta a nessun livello.
6. **Righe inerti nel pannello situazionale:** non applicabile (nessuna riga toccata).
7. **Dati calcolati non salvati nell'inventario:** sì. Nella scheda si salva solo la scelta (`instanceId`); il nome salvato dell'arma non contiene più le rune di serie.
8. **Desktop e mobile:** stessi componenti e stessi calcoli (il layout passa i pannelli a `MobileCharacterSheet`); nessuna riga nuova. Schermate in «Da ricontrollare nel browser».
9. **Doppia applicazione:** sì. Il +1d6 passa dal solo `getClassFeatureStrikeDamage`; con due copie lo riceve una sola.
10. **Il report dice quello che fa il codice:** sì, elenchi e conteggi presi dai test e da `git grep`.
11. **Regola dal manuale:** frase della `description` di *Offensive Boost* (*Pathfinder Guns & Gears*, voce remaster; la pagina non è nel JSON e non l'ho cercata sul manuale). Per il nome delle armi specifiche vale la regola già scritta nel codice.
12. **Advisor:** sì, due volte (vedi «Advisor»).
13. **Estensione ad altri oggetti:** sì. La correzione del nome vale per ogni arma con rune di serie (`weaponRunesBeyondBase`); provate Spellcutter, Callooh Callay, Aerekostes e Blood Red Bludgeon. Cambia solo il nome: attacco e dadi usano le stesse rune di prima.
14. **Test di tutta l'area:** sì, vedi «Comandi eseguiti».
15. **Tutte le strade dello stesso dato:** sì. Arma scelta: carta, finestra dei dadi, spunta del Persistente, anteprima delle opzioni, stampa, tendina, «Esplosione Distraente». Nome: carta, stampa, titolo delle opzioni, nome salvato, blocco statistiche.
16. **Collisioni e doppioni:** sì. Le spunte restano legate alla voce (`weapon:<voce>|…`); due voci con lo stesso nome nella tendina sono numerate. La carta di un'arma specifica può ora avere lo stesso nome dell'attivazione, com'è voluto.

## Da ricontrollare nel browser

A 1440 e a 375:
1. Inventore con innovazione d'armatura, finestra dell'Inventore: la tendina mostra l'arma scelta col nome italiano; due copie della stessa arma sono «(1)» e «(2)»; il +1d6 sta solo sulla carta di quella scelta e segue la tendina.
2. Aggiungere una runa all'arma già scelta: la tendina resta sull'arma e il +1d6 resta sulla carta.
3. Scheda salvata prima con un nome composto (`+2 Colpitore Maggiore Spada Lunga`): si apre con l'arma già scelta.
4. «Copia blocco statistiche», **subito dopo aver ricaricato la pagina** (il modulo si scarica prima di scrivere negli appunti: controllare che il testo arrivi davvero): CA, PF, Percezione e tiri salvezza uguali a quelli della scheda; tutti gli oggetti. Anche senza rete nell'app installata.
5. Tagliaincantesimi e Callooh Callay: carta, stampa e titolo delle «Opzioni arma» col solo nome; aggiungendo una runa di proprietà la si legge.

## Non verificato

- Nessuna prova nel browser (il brief non la chiede; DELEGA la esclude senza richiesta e l'anteprima di questa sessione servirebbe un altro worktree).
- Appunti veri dopo l'`import()`: nei test si prova il testo, non la scrittura negli appunti.
- Acquisto di rune su un'arma specifica: il nome salvato non ha un test suo.
- Suite completa, audit degli effetti e build: da lanciare nei controlli del coordinatore.

## Decisioni richieste

Nessuna in sospeso. Due scelte fatte da me, con il motivo scritto sopra: nelle schede salvate col nome vince l'arma in mano sul nome esatto; il blocco statistiche elenca tutti gli oggetti.

## Aggiunta chiesta dal coordinatore: l'ingombro nel blocco statistiche

Il blocco scriveva il numero salvato («Bulk 0.1», difetto che c'era già). Ora usa `formatBulk(item.bulk, '-')`, come la riga dell'inventario della scheda (`GearPanel`): «L», «2 L», «1; 1 L», «-» per nessun ingombro. In `statBlock.test.ts`, **3 rossi** prima della correzione (le due fixture con tutti gli oggetti, la cui riga attesa ora passa da `formatBulk`, e il caso nuovo con le stringhe scritte per esteso); dopo, `statBlock` e `oldSavedItemName` 13 passati; `tsc -b` 0 errori, ESLint sui due file 0.

## Advisor

Consultato **due volte** da quando è arrivato questo brief.
1. **Prima di scrivere codice** (tutte e due le parti): un solo lettore per l'arma scelta e `instanceId` passato dai punti che calcolano i danni; migrazione al ricalcolo; prove su carta, finestra, due copie e spunta del Persistente; niente passo nel browser. Per la parte 2: prendere ogni numero dalle fonti della scheda (non solo CA e PF), caricare il blocco con `import()` e ripassare il controllo d'avvio, non tagliare gli oggetti di nascosto, togliere le rune di serie dalle rune **finali** della carta. Ho invertito la sua regola per le schede col nome vecchio (prima l'arma in mano), con il motivo scritto sopra.
2. **A lavoro committato:** lanciare il controllo d'avvio (era rosso: aggiunta la voce con la ragione), contare gli avvisi del lint, cercare i chiamanti con una ricerca completa, coprire o dichiarare le scritture del nome in `WeaponsPanel` (aggiunto il test per due su tre), dire nel report che il brief rovescia quanto trascritto dal QA.
