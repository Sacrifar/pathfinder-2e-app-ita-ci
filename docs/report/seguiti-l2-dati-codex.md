# Seguiti L2 — dati, contenuti personali e inventario

## Esito
28 dicembre 2026, ramo `claude/codex-seguiti-l2`. Riprodotte e corrette tutte le voci da L2.1 a L2.12. Nessuna voce non riprodotta o rinviata. Registro B1420–B1433, inclusi Returned e la quantità instabile degli oggetti concessi. Aggiornata la mappa. Nessun commit, push o PR.

## File e comportamento
L2.1–2.2 passano da `migrateCharacter` in types/character.ts. Prima del calcolo dei talenti tronco il livello e lo limito a 1–20. Per una quantità negativa uso la quantità predefinita 1, senza buttare l'oggetto. Zero, frazioni e pile grandi restano. Altri lettori controllati: importCharacterFromJSON, prepareStoredCharacter (anche confronto cloud), openStoredSheet, migrateInventory.

L2.3 in encumbrance.ts risale i contenitori effettivi anche attraverso un sacco, con protezione dai cicli. GM Core p. 329, tratto extradimensionale: lo spazio interno si sospende finché è dentro. Spacious Pouch (Type I), «The Bulk held inside the bag doesn't change the Bulk of the spacious pouch itself.» L'esterno continua ad alleggerire, ma la capienza usata include il carico della borsa interna. Altri lettori controllati: getBulkStatus e getInventoryBulk.used.

L2.4–5 I tre OptionsModal confrontavano il nuovo grado solo con quello salvato. Ora runePrice.ts detrae il maggiore fra il valore già inciso e quello compreso. Il ripristino delle proprietà incluse è gratuito. In sellItems.ts il listino perde le rune di base e riceve quelle effettive dopo withBaseRunes. La vendita non va sotto zero. GM Core p. 223, potenziamento per differenza, Player Core p. 267, vendita ordinaria a metà. Il ripristino gratis segue il brief. Altri lettori controllati: WeaponsPanel.handleBuyRunes, baseRunes, quoteSale, applySale, getItemLevel (invariato).
- Handwraps of Mighty Blows, «You can upgrade, add, and transfer runes to and from the handwraps just as you would for a weapon». Il +1 vale le intere 35 mo. RuneDowngradeCost e prepareStoredCharacter.inventory.
- Tulgey Wood Breastplate (Greater), «+2 resilient wooden breastplate», e Dragon Shield, «moderate reinforcing steel shield». RuneDowngradeCost e sellItemsConfigured.

L2.6 In defenseEquip.ts keepEquippedDefenseItem usciva se mancava il catalogo. Conservo la voce fisica e il nome se esiste, altrimenti creo la voce con il solo identificativo salvato anche come nome e Volume 0. Lo slot da solo non registra nome né Volume. Esclusi gli scudi temporanei. Altri lettori controllati: DefensePanel, equipArmorFromInventory, equipShieldFromInventory, syncCustomDefenses.

L2.7 Un bonus senza provenienza non dimostra che lo abbia assegnato un pacchetto. backgroundOwnEntry e backgroundItemFeats riconoscono le concessioni personali da customBackgroundGrant. Una copia manuale di primo livello copre un talento non ripetibile. Una voce già marcata e identica a una vera concessione non è distinguibile retroattivamente. Altri lettori controllati: applyBackgroundSelection, playerCopiesAtLevelOne, featSlotRows, printLevels.

L2.8 Le liste di abilità dei pacchetti passavano solo dal dizionario delle abilità standard. customTerms riconosce le Sapienze con soggetto e i due editor le ammettono. loreSources legge anche le liste originali del pacchetto, ancestryBackgroundEffects unifica nomi e gradi. Restano distinti il campo Sapienza del background e la lista di scelte. Altri lettori controllati: customClassLoaded, customPackLoaded, customPets, CustomPetEditor (invariato), recalcAbilitiesSkills.

L2.12 La scansione di tutti i JSON dei background per nome e ID di Additional Lore trova otto casi. Il talento richiede «Each time you must select a new subcategory of Lore». Vietata la doppia attribuzione della stessa Sapienza. Il vecchio valore coincidente viene svuotato conservando la voce, una scelta diversa viene conservata. La Sapienza propria resta addestrata. Prove parametrizzate in prepareStoredCharacter.inventory, livello 1 e 7.
- Archaeologist, «Architecture Lore skill», Pathfinder Society Guide p. 7.
- Kartaji Epicurean, «Cooking Lore skill».
- Library Dweller, «Library Lore skill or a Lore skill associated with your school». Provato il valore di catalogo Library.
- Newcomer, «Library Lore skill».
- Pathfinder Hopeful, «Pathfinder Society Lore skill».
- Pillar, «Labor Lore skill».
- Northridge Scholar, «Academia Lore skill», concessione tramite regola (variante none). Già conservava la propria, accettava il doppione.
- Returned, «feat for Boneyard Lore», Player Core 2 p. 53. originFeatPresets impedisce la modifica e ripristina Boneyard anche se cambiata in precedenza. Nessuna seconda Sapienza da questo background.

Altri lettori controllati: featPlanChoices (lettura), featurePlanChoices, featChoiceMigration, originFeatPresets, resolveLoreSkills, loresFromElsewhere. rimozioneConcessi R5 sceglie già Mining. backgroundHeritageChecks controlla già la presenza della Sapienza propria. Banco S2.7 lasciato al suo lotto.

L2.9–10 Ho scelto +7 come limite del modificatore di Forza e 20 come limite finito delle ripetizioni, dato che si può scegliere 0 per illimitato. Sono limiti dell'editor. Player Core p. 271 esprime la soglia dell'armatura in modificatori. CustomGearModal e CustomPackModal usano le stesse costanti di customGear e customPack. Le vecchie definizioni si aprono con i valori limitati, senza interpretare arbitrariamente 18 come un punteggio. Il test di customGear con ingresso 18 ora controlla il massimo 7. Altri lettori controllati: CustomDraftInput, customGearLoaded e armorPenalties.

L2.11 In grantedItems le armi riattivate aspettano il ripristino degli slot di Difesa e riprendono la presa una alla volta se resta spazio, contando anche l'oggetto dichiarato. La copia e le rune rimangono. Quantità 1 esplicita per l'oggetto ricostruito alla prima lettura. Spectral Dagger (Shining Kingdoms pp. 124–125), «you conjure a […] Spectral Dagger into your hand». Player Core p. 276, mani richieste dalla presa. Altri lettori controllati: seedFitsHands, getEffectiveWieldedHands, wieldedWeapons, getHandsFree, activeEquipment.

Oltre ai file indicati per nome nel triage, il percorso comune comprende i modali analoghi ArmorOptionsModal e ShieldOptionsModal, runePrice, CustomClassEditor, customGear per la lettura, originFeatPresets per il valore bloccato, test adiacenti, dizionari, mappa e registro. Nessun file degli altri lotti.

## Test visti rossi prima del fix
- CustomEditors.dom › limite Forza (30, etichetta generica) e limite ripetizioni (9999, nessun max), IT ed EN. prepareStoredCharacter.inventory › riattiva spectral-dagger / ZbK0WZRDjm1sfOKD (impugnato anche con spadone o spada e oggetto), concessione recuperata (quantità assente la prima volta).
- prepareStoredCharacter.inventory › il bonus manuale (slug e ID marcati, poi rimossi), Sapienze EN e IT (solo Labor), Sapienza propria (vecchio valore precompilato, poi perso o salito a maestro), Returned (casella visibile e Boneyard persa). Al primo giro la creazione a mano senza ricalcolo evidenziava anche differenze alla seconda apertura. Ripetuto su schede calcolate prima del salvataggio per isolare il difetto.
- RuneDowngradeCost.test.tsx › Fasciature abbassate (35/935 contro 0/900), armatura abbassata (900 contro 0), scudo abbassato (825 contro 0). prepareStoredCharacter.inventory.test.ts › Fasciature (35 contro 0 senza runa, sia comprate che gratuite), difesa senza voce né definizione (zaino vuoto per entrambi).
- prepareStoredCharacter.inventory.test.ts › livello letto da disco e copia remota (99, −3, 2,5), corregge solo quantità negative (−4), una borsa in uno spazio extradimensionale (1 invece di 4, anche tramite sacco). Il sacco del test è poi stato limitato a un pezzo anziché al lotto da cinque.

## Comandi eseguiti
Chiusura verde su 29 file con `npm.cmd run check:delegato -- --base HEAD --no-tsc --allow …` senza audit, 15 file di test vicini verdi e qaFixtures verde. `fork.cjs` nello scratchpad imposta un solo fork e disattiva la cache anche per i processi Vitest avviati dallo script. Nessuna modifica agli script del repo.

TypeScript 5.6.3 tramite `tipi.cjs` nello scratchpad, configurazione e sorgenti del progetto, diagnostica sintattica e semantica sui 26 file TS/TSX del diff, zero errori. Una prima sonda con le sole dipendenze dirette non riconosceva replaceAll nel test preesistente CustomEditors.dom. ESLint sui 26 file, zero errori, un avviso preesistente su weapon nelle dipendenze di useMemo in WeaponOptionsModal. `git diff --check` pulito.

Verificati anche characterExport, characterStorage e bugRegistryAreas. I 26 casi di prepareStoredCharacter.inventory comprendono la lettura del file JSON con FileReader simulato, la scrittura immediata del personaggio ricalcolato e il confronto di tutti i campi JSON alle riaperture. Il controllo finale comprende questa versione delle prove.

L2.9–11, 176 verdi in 7 file inclusi CustomEditors.dom, grantedItems, customGear, customPack e importCycles. qaFixtures, prepareStoredCharacter.stability, grantedFeatLevels.audit in un solo processo, 3684 verdi e 32 salti di qaFixtures, 163 s. Nessuna fixture del repo è cambiata.

L2.7–8 e 12, 413 verdi in 10 file inclusi rimozioneConcessi e importCycles.

L2.4–6, RuneDowngradeCost, prepareStoredCharacter.inventory, sellItems, sellItemsConfigured, baseRunes, defenseEquip, 130 verdi dopo 7 rossi.

Vitest con --no-cache, minForks=maxForks=1. prepareStoredCharacter.inventory + containerBulk + encumbrance, 43 verdi dopo 6 rossi e un controllo valido.

## Checklist
1. Sì, riproduzioni prima della correzione sopra. Controlli di conservazione aggiunti anche dopo.
2. Sì, etichetta in IT ed EN verificata nel DOM.
3. Sì, nessun nuovo nome di catalogo mostrato. Senza nome disponibile resta l'ID salvato.
4. Sì, Robustezza e Pugnale con slug e ID, concessioni di origine risolte dal catalogo.
5. Sì, passaggio 2 → 1 → 2 e 5 → 1 → 5.
6. Non applicabile, nessuna nuova riga situazionale.
7. Sì, prezzi e Volume derivati non vengono scritti.
8. Sì, stessi editor a 1440 e 375, vedi misure.
9. Sì, un solo addestramento anche da più fonti, ripristino incluso senza doppia spesa.
10. Sì, comandi e limiti di copertura riportati.
11. Sì per le regole applicate. Le soglie dell'editor e il ripristino gratuito sono decisioni applicative.
12. Sì, il giro di critica ha trovato la quantità inizializzata tardi e la lettura intermedia dell'import. Il parser completa le liste di incantesimi facoltative prima del ricalcolo. Confronto di tutti i campi JSON allo stesso punto del ciclo.
13. Sì, casi di catalogo e relative prove indicati sopra.
14. Mirati per area. Nessuna PR prevista, controlli completi riservati alla CI.
15. Sì per i percorsi indicati nei lettori. Cloud simulato a livello della copia.
16. Sì, più copie delle borse, talenti personali, Sapienze duplicate e alias.

## Misure nel browser
Sessione finta su 5194 con richieste esterne bloccate. 16 schermate prima e dopo in `SP/qa-codex/seguiti-l2/shots`, sonda `editor.mjs` e log nella cartella superiore. Nessuna modifica CSS. A 1440 px ciascun campo misura 201 × 44 px, a 375 px misura 301 × 44 px. Nessuna eccedenza orizzontale né nei campi né nella pagina in IT ed EN. Prima si potevano inserire 30 e 9999. Dopo, il campo del modificatore si ferma a 7 e quello delle ripetizioni a 20. In console compare un caricamento fallito con le richieste esterne bloccate e un avviso sul meta tag Apple già prima della modifica. Gli altri percorsi sotto sono ricette per il coordinatore, verificati tramite test.

## Da ricontrollare nel browser
Usare una sessione finta su 5194. Base A-guerriero-rune-incorporate-L5.json, salvo indicazioni diverse. Ingressi già pronti in SP/qa-codex/seguiti-l2, derivati dalla base per le prove di importazione. Caricarli da Menu → Importa JSON.
- L2.1–2.2 livello-99.json, livello--3.json, livello-2.5.json. L2.4–5 acquisto.json, 35 mo iniziali. L2.6 difesa.json. L2.7 bonus.json. L2.12 archeologo.json per la riapertura con Azlanti.
- L2.9 Home → Pacchetto personalizzato → Armatura personalizzata. Modificatore di Forza, scrivere 30 e spostare il fuoco, deve restare 7. In EN Strength modifier.
- L2.10 Stesso pacchetto → Talenti → Nuovo. Volte selezionabile, scrivere 9999 e spostare il fuoco, atteso 20. Scrivere 0, resta 0. In EN Times selectable.
- L2.11 pugnale.json, Armi → impugnare Pugnale Spettrale. Scendere a 1, aggiungere e impugnare Greatsword, risalire a 2. Un solo pugnale, non impugnato, spadone ancora in due mani. Ripetendo da capo con Longsword in una mano, anche il pugnale torna impugnato.
- L2.1–2.2 Menu → Importa JSON. Per gli ingressi non producibili dalla UI usare copie di prova con livelli 99, -3, 2.5 e quantità -4 sulla prima voce, poi aprire e ricaricare due volte. Attesi livelli 20, 1, 2 e quantità 1. Con la fixture originale livello 5 e quantità intatte.
- L2.3 In EN, Gear → aggiungere gratis due Spacious Pouch (Type I) e una Ladder (10-foot). Riporre la scala nella seconda, la seconda nella prima. Attesi 4/25 nella prima, 3/25 nella seconda. Estrarre la seconda, attesi 0/25 e 3/25.
- L2.4–5 In EN, Gear → aggiungere gratis Handwraps of Mighty Blows. Weapons → opzioni delle Fasciature → togliere +1 e salvare gratis. Valore 0, invendibili. Riaprire, scegliere +2 (900 gp) poi +1 (0 gp), salvare gratis e vendere al 50%. Da 35 mo a 52 mo 5 ma. Ripetere da capo acquistando a 35 mo, saldo finale 17 mo 5 ma. Nessuno sconto percentuale nei tre modali.
- L2.6 Importare copia di prova con equippedArmor = custom:perduta e senza la relativa voce in equipment. Difesa → togliere armatura → Zaino. Una sola custom:perduta anche dopo ricarica. Reimportare la definizione con lo stesso ID, indossarla e toglierla di nuovo. Deve restare una copia.
- L2.7 Importare la base con un bonus libero Robustezza di livello 1, senza concedente. Pacchetto personalizzato → Background → Nuovo → Keeper, talento Robustezza. Selezionare Keeper, poi Accolito, scendere al livello 1, tornare al 5 e riprendere Keeper. Sempre una sola Robustezza attiva.
- L2.8 Nello stesso editor aggiungere a Keeper «Lore: Mining, Sapienza: Architettura» e nel campo Sapienza «Labor Lore». Creare una classe Pilot con abilità «Sailing Lore, Sapienza (Architettura)». Con entrambe selezionate, in EN leggere Architecture, Labor, Mining e Sailing Lore una volta ciascuna, trained. Ricaricare due volte.
- L2.12 Creazione → livello 1 → Archaeologist. Additional Lore vuota. Inserire Architecture, deve restare da scegliere. Inserire Azlanti, chiudere e riaprire. Architecture e Azlanti trained, al 7° solo Azlanti master. Ripetere con le altre sei materie della lista. Con Returned nessuna casella, solo Boneyard, expert al 3°.

## Non verificato
Nessun login o Firebase reale, nessun deploy. Suite completa, build e tsc -b completo riservati alla CI. Nessuna PR prevista dal brief, quindi test:guardie non eseguito.

## Decisioni richieste
Nessuna. Il coordinatore può rimuovere le voci chiuse da seguiti-in-attesa e procedere con S2.7.

## Candidato strumento
Verificare automaticamente la distinzione tra Sapienza del background e quella del talento sul personaggio ricalcolato a livello 7. Un controllo della sola presenza non scopre la promozione della Sapienza sbagliata.
