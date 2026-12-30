# Difetti dello Stregone

## B1915, firma del dono dopo 3047aa326

### Test visti rossi prima del fix

In `spellsPanelState.repertoire.test.ts` quattro rossi su 15. Sia firmando il dono prima di imparare la base sia firmandolo dopo, alla rimozione della base e riapertura del JSON il posto si liberava ma la firma spariva. La stampa mostrava solo il 4° per Cleanse Affliction della Fenice e solo il 10° per Fireball di Greater Crossblooded Evolution.

La pulizia comune in `spellsPanelState.ts` elimina la firma solo quando non resta neppure un grado donato, verificato con `sorcererGiftRanks` dopo l’ultimo grado pagato. Riferimenti in PC2 righe 9027–32 e 9052, JSON signature-spells e bloodline-phoenix. Nessun intervento sul seguito 1.

### Checklist della firma del dono

- Dopo la riapertura un posto pagato libero in più, entrambe le firme conservate (compresa Dispel Magic) e stampa di Cleanse Affliction dal 2° al 5° e di Fireball dal 3° al 10°. Verificati entrambi gli ordini. Se nessun grado resta noto si libera ancora la firma, anche nella Dedizione principale del Bardo.
- Verdi le 15 prove del repertorio e le 17 di `spellsPanelState.test.ts`. Ripetuta la matrice su 127 schede sintetiche delle cinque classi, delle dodici Dedizioni spontanee e delle seconde classi. 535 firme su 535 attive alla riapertura e alla risalita dopo il 2° e l’export/import JSON in memoria.
- Vitest senza cache, massimo due fork. Nessuna modifica di interfaccia o di formato dei salvataggi. Come richiesto, saltati `test:guardie`, suite completa, build, `tsc -b` e audit.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` senza audit, quattro percorsi. Fixture QA e due file verdi, ESLint senza errori o nuovi avvisi. Riga finale `ESITO: VERDE`. Rimossi i temporanei propri.

## B1915 semplificato dopo bb3d84c5e

Resta lo scambio di un singolo grado. In `spellsPanelState.withoutRepertoireBase` il grado pagato più basso rimasto passa in `spellRanks` e l’ID resta in `knownSpells`. Le ulteriori versioni restano in `heightenedSpells`. Si ordinano solo le versioni candidate, escludendo il preparativo del Bardo. Eliminata l’eccezione per Deep Lore. Quando non resta alcun grado pagato si riusa `withoutDedicationSpell` anche per le classi. Nessun campo nuovo e nessuna migrazione delle schede con sole versioni.

### Test visti rossi prima del fix

Su `bb3d84c5e` dieci rossi in `spellsPanelState.repertoire.test.ts`, verde il controllo con ordine inverso. Dopo la semplificazione, 11 verdi. Con i test del pannello, delle offerte, del cambio di classe e dello stato del pannello, 180 prove verdi.

- **B1923, bloccante 1**. Guerriero 10 con Dedizione Bardo. Tolti il 1° e poi il 3° di Fear, riaprire e impararla di nuovo sottraeva la firma a Dispel Magic. Ora entrambe le sequenze liberano la firma solo all’ultimo grado. Dopo il riacquisto la stampa mostra Fear di 1° e Dispel Magic di 2° e 3°. La riga in `SpellRow` e il gestore dei gradi in `SpellsPanel` riconoscono già la collocazione. JSON signature-spells e basic-bard-spellcasting, PC2 righe 10673–74 e [benefici della Dedizione](https://2e.aonprd.com/Rules.aspx?ID=2132).
- **B1924, bloccante 2**. Bardo Enigma 17, Soothe di 1°, 3°, 2°. Dopo lo scambio il 2° è la collocazione anche se acquistato per ultimo. Al 18° [Deep Lore](https://2e.aonprd.com/Feats.aspx?ID=4633) «add one spell … of each spell rank» lasciava sparire dalla stampa entrambi i gradi. Ora restano 2° e 3° e togliendo il 2° rimane il 3°. PC1 righe 8554–61.
- **B1924, bloccante 3**. Bardo 8, Fear rimasta al 3° mancava nel libro. Ora [Esoteric Polymath](https://2e.aonprd.com/Feats.aspx?ID=4583) la riconosce in repertorio e la preparazione offre in stampa i gradi 1–4. PC1 righe 8083–8101, «additional signature spell that day».
- **B1924, bloccante 4**. Stregone Imperiale 8. [Arcane Evolution](https://2e.aonprd.com/Feats.aspx?ID=6094) trattava Fear al 3° come prestito. Ora è distintiva per il giorno ai gradi 1–4, con due posti occupati su quattro al 3°. PC2 riga 9319.
- **B1924, seguito 1**. Stregone Aberrante 8. [Occult Evolution](https://2e.aonprd.com/Feats.aspx?ID=6096) offriva Fear con un grado pagato. Ora ricompare solo dopo l’ultima rimozione. PC2 riga 9368, «one mental occult spell you don’t know».
- **B1925, banco 4**. Il lettore `buildSpellRollData` di `ade88cbb1`, caricato temporaneamente da `git show` con le dipendenze del ramo corrente, dava +1 al 20° e al 9° per Barbed Spear (Aesir), Elemental Toss (Elementale), Rejuvenating Flames (Fenice) e Sepulchral Mask (Psicopompo). Quattro rossi. Le stesse prove sul lettore corrente danno un’unica spunta da +10 e +5. Nove verdi in `buildSpellRollData.bloodMagic.test.ts`. Dal commit `5ce82a290` sia Elemental Fury sia gli altri modificatori usano già `getSpellDamageRank`. Aggiunte solo prove. PC2 righe 9120, 9131 e JSON delle linee. Sei linee con danno incluse Diabolica e Non Morta, quattro focalizzati iniziali di danno provati.
- **B1926, banco 5 e 10**. Tre rossi in `featPlanChoices.offerta.test.ts`, poi 23 prove verdi. Un talento, due dipendenze. PC2 righe 9588–91 e JSON bloodline-mutation «choose one of the following». Per questo solo talento `setFeatPlanChoice` conserva la posizione della domanda sul secondo tratto anche se nascosta, distinta dal beneficio con lo stesso flag. Con l’ID Foundry su Aberrante, dopo riapertura `amphibious` compare solo all’indice 4. Con lo slug su Angelica, passando da resistenza al fuoco ad anfibio si cancella `damageType`, rinunciando al secondo tratto si cancella `traitTwo`. Verificati mappa, array, ritorno alle domande, conservazione del senso e tratto anfibio effettivo. Il beneficio scelto prima del senso conserva gli stessi indici vuoti nel JSON.

### Checklist della semplificazione

- Scambio di Fear su Bardo, Oracolo, Psichico, Stregone ed Evocatore, anche come seconde classi del Guerriero. Verifiche 5 → 2 → 5, riapertura, stampa al 3°, riacquisto del 1° e rimozione dell’ultima firma. Per Dedizione principale provati entrambi gli ordini. Lettori seguiti fino a `repertoireView`, `mainSpellRepertoire`, libro, Evoluzioni e `getSpellPrintData`. I lettori restano invariati.
- Ripetuta la matrice del ritocco 2 su 127 schede sintetiche (50 di classe, 72 delle 12 Dedizioni spontanee nel blocco principale e cinque seconde classi). Tutte le 535 firme previste attive alla riapertura e alla risalita dopo passaggio al 2° ed export/import JSON in memoria. Controllati posti, elenco attivo, `isSignatureSpell`, presenza nella mappa delle righe e scelte sospese. La verifica riguarda i posti per le firme, senza certificare i personaggi completi.
- Prove per import, nomi, ID e slug, inclusi i lettori delle scelte e i test DOM. 90 file con 1.782 prove, 90 con 3.166, 86 con 2.463 e il solo `foundryCreatureToGMMonster.test.ts` con 30 nella sua configurazione isolata. Totale 7.441 verdi su 267 file. Diagnostica TypeScript mirata senza errori sui cinque file TS. Nessun motivo emerso per ritirare B1915.
- Nessun testo, stile, controllo situazionale o oggetto d’inventario nuovo. Nessuna modifica a Energy Ward o alla certificazione. Nessun browser reale, dati di utenti o servizio remoto. Nessuna suite completa, build, `tsc -b`, fase audit, giro del banco, installazione o commit. Comandi in sequenza, Vitest senza cache con massimo due fork, anche tramite precaricamento temporaneo per gli script npm. Rimossi i temporanei propri.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` senza audit, sette percorsi. Fixture QA e 24 file verdi, chiavi EN/IT allineate, ESLint senza errori o nuovi avvisi. Riga finale `ESITO: VERDE`.
- `npm run test:guardie -- --skip-audit` una volta. 106 file principali, 6.368 prove superate e 33 saltate. Tre file isolati, 15 prove superate. La parte principale include alcune guardie di `src/utils` con suffisso `.audit.test.ts`. Esclusa la fase di `src/audit`. Riga finale `test:guardie — tutto verde in 468 s`.

## Ritocco 2 dopo 681ba61c9

Sei correzioni nel ramo di avvio. Nessun campo salvato nuovo. Restano al coordinatore il bloccante 3 (Dedizione in sezione separata) e il seguito 2 (slug della firma), insieme a B1912. Nessun intervento su Furia, istinti, certificazione o audit.

### Test visti rossi prima del fix

1. **B1914, bloccante 1**. Tre rossi in `signatureSpellRules.test.ts`. Fear dimenticata con firma salvata, ripresa per un giorno, toglieva il posto a Soothe o Force Barrage. Ora `candidatesOf` esclude il solo prestito, conservando la scelta e gli eventuali gradi appresi separatamente. Verificati posto al 1°, nessun conflitto e righe al 2° e 3° tramite `mainSpellRepertoire`. 78 prove verdi. [Arcane Evolution](https://2e.aonprd.com/Feats.aspx?ID=6094) «instead of making it a signature spell», Occult Evolution «temporary spell», [Esoteric Polymath](https://2e.aonprd.com/Feats.aspx?ID=4583) «if it isn’t in your repertoire». PC2 righe 9032, 9052, 9319, PC1 da 8083 e decisione sul libro del Bardo del 25 dicembre.
2. **B1915, bloccante 6**. Otto rossi nei due file DOM `SpellsPanel.spellModification` e `SpellsPanel.offerte`. Rimuovere il 2° cancellava il 3° e dal solo 4° mancava il selettore. Ora `SpellsPanel` e `spellsPanelState` separano la versione rimossa dalle altre, `SpellRow` offre i gradi mancanti sulla prima versione rimasta. Cleanse Affliction della Fenice riaperto dal JSON conserva 3° e 4°. Dal dono di 4° si compra e si toglie il solo 3°. Provato anche Dispel Magic su Bardo, Oracolo, Psichico ed Evocatore. 162 prove verdi. [PC2, repertorio e scambi](https://2e.aonprd.com/Classes.aspx?ID=62), righe 9027–32 «different spell of the same rank», JSON bloodline-phoenix e cleanse-affliction.
3. **B1916, bloccante 4**. In `sorcererGrants.test.ts` il limite di 1° era 4 anziché 6, i posti liberi 1 anziché 3. Ora `spellListData` conta una volta le concessioni effettive di [Ancestral Mage](https://2e.aonprd.com/Feats.aspx?ID=1820) «add any innate spells … to your spell repertoire», anche sui trucchetti. Provati sovrapposizione con dono, retaggio e Apprentice Sea Witch, due scelte ordinarie, discesa al 9° e quattro slot invariati. 63 prove verdi. PC2 righe 9026–29 e Howl of the Wild 2448–53.
4. **B1917, bloccante 5**. In `buildSpellRollData.bloodMagic.test.ts` Hydraulic Push da slot non offriva il +1 di Elemental Fury. Ora `buildSpellRollData` e `sorcererEvolutions` verificano la concessione e la fonte ancestrale anche da slot. Una sola opzione sul tiro come per il lancio innato. Esclusi trucchetti, oggetti e la sola conoscenza manuale. 5 prove verdi. [Ancestral Blood Magic](https://2e.aonprd.com/Feats.aspx?ID=1810) «non-cantrip spell you gained from a heritage or an ancestry feat», APG pp. 139–140, PC2 riga 9131.
5. **B1918, seguito 1**. Due rossi in `SpellsPanel.spellModification.dom.test.tsx`. Al 2° Fear era senza indicazione e al dono Heal mancava la casella. Ora `SpellRow` mostra «Distintivo sospeso» o «Inactive signature» anche nel nome accessibile, senza stella. La casella permette di togliere la scelta. 106 prove verdi. JSON signature-spells, PC2 riga 9052, privilegio al 3°.
6. **B1919, bloccante 2**. Due rossi in `signatureSpellRules.test.ts`. Con Dedizione dello Stregone o dello Psichico nel blocco principale risultavano tre posti anziché cinque. Bastava il lettore comune. Ora ai tre posti ordinari si sommano due per incantesimi di rango base fino al 3°. Provati rifiuto del quarto di rango alto, righe all’8° e passaggio 20 → 19 → 20. 110 prove verdi. [Signature Spell Expansion](https://2e.aonprd.com/Feats.aspx?ID=6109) e variante dello Psichico «two additional signature spells», Advanced Blood Potency e Advanced Thoughtform. PC2 righe 9454–56, 10673–76, 11196–99 e Dark Archive Remastered da 1876 e 3492.

### Checklist del ritocco 2

- **Scambio e compatibilità**. In R22 l’attesa di cancellare entrambe le versioni di Soothe contraddiceva lo scambio per grado. Ora si controllano riapertura, stampa e riacquisto della base prima di togliere il 2° esplicitamente. Per Deep Lore un grado pagato rimasto diventa il grado noto in `spellRanks`, perché il lettore nasconde versioni senza base nota. Le prove sul cambio di classe hanno poi trovato una firma rimasta dopo la rimozione dell’ultimo grado nella Dedizione del Bardo. Ripristinata in quel caso la pulizia con `withoutDedicationSpell`. Prova originale invariata e verde.
- **Confronto sulle firme**. Ripetuta la matrice della revisione con dati sintetici e attese sui posti, senza certificare tutti i requisiti del personaggio. 50 schede delle cinque classi ai livelli 3, 5, 9, 10, 12, 16, 17, 18, 19 e 20 (361 firme), 72 delle dodici Dedizioni spontanee nel blocco principale a 6, 11, 12, 17, 18 e 20 (144), cinque seconde classi del Guerriero al 12° (30). Su 127 schede tutte le 535 firme risultano attive alla riapertura e alla risalita. Altre quattro schede con espansione per ID e slug su Psichico e Stregone seconda classe al 10°, altre 28 su 28. Verificati contatore, assegnazione e `isSignatureSpell`. Discesa al 2° con `prepareCharacterUpdate`, JSON tramite `withUsedCustomDefinitions`, `readBundledCharacter`, `migrateCharacter`, `prepareImportedCharacter` e `prepareStoredCharacter`, poi risalita. Al 2° verificate anche le scelte in `dormantArchetypeEntries` quando il blocco scompare. Nessun dato di utenti o servizio remoto.
- **Prove per import e identificatori**. Cercati lettori, nomi, slug, ID e campi del repertorio. Dizionari limitati alle prove pertinenti. Vitest senza cache, da uno a due fork. Dopo la correzione sul cambio di classe, 70 file con 2.395 prove verdi e una saltata in `classFeatureDescriptionsIt.test.ts`, 89 con 2.691 verdi e il solo `foundryCreatureToGMMonster.test.ts` con 30 verdi nella sua configurazione isolata. Totale 160 file e 5.116 prove superate. Diagnostica TypeScript mirata senza errori sui 14 file TS e TSX.
- **Da ricontrollare nel browser** a 1440 e 375 px sulla scheda desktop e mobile, righe del repertorio con selettore e firma sospesa e tiro di Hydraulic Push. Prove DOM in entrambe le lingue per la casella, nessuna misura visiva. Chiave `spell.signatureInactive` in entrambi i dizionari. Nessun CSS o dato d’inventario nuovo.
- Nessuna suite completa, build, `tsc -b`, fase audit, giro del banco, installazione o commit. Per gli script npm precaricamento temporaneo di `--no-cache` e da uno a due fork per Vitest. Rimossi i due script e la prova temporanea di confronto.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` senza audit, 16 percorsi. Fixture QA e 32 file verdi, chiavi EN/IT allineate, ESLint senza errori o nuovi avvisi. Riga finale `ESITO: VERDE`.
- `npm run test:guardie -- --skip-audit` una volta. 106 file principali, 6.368 prove superate e 33 saltate. Tre file isolati, 15 prove superate. La parte principale include guardie di `src/utils` con suffisso `.audit.test.ts`. Esclusa la fase di `src/audit`. Riga finale `test:guardie — tutto verde in 551 s`.

## Ritocco 1 dopo 5ce82a290

Sei correzioni e un difetto confermato aperto. Ramo `claude/codex-difetti-stregone`, nessun commit per il ritocco. I seguiti 2, 4 e 5 restano al coordinatore. Nessun intervento su Furia, istinti o certificazione.

### Test visti rossi prima del fix

- **B1907, bloccante 1**. In `buildSpellRollData.bloodMagic.test.ts`, «Ancestral Blood Magic segue la singola riga innata», mancava il +1 di Elemental Fury sia per Hydraulic Push di Apprentice Sea Witch sia per il retaggio. Ora `InnateSpellsTab` passa la riga a `buildSpellRollData` e `sorcererEvolutions` controlla il talento e la fonte. La spunta resta facoltativa. Nessuna su trucchetto, oggetto, background, talento di classe o senza Ancestral Blood Magic. [Advanced Player’s Guide p. 139](https://2e.aonprd.com/Feats.aspx?ID=1810), «non-cantrip spell you gained from a heritage or an ancestry feat», Howl of the Wild righe 2448–53.
- **B1908, bloccante 2**. In `sorcererGrants.test.ts`, «imparare … prima o dopo il dono», la scelta successiva lasciava soltanto il 4° di Cleanse Affliction o il 10° di Fireball e nessun grado scendendo. `spellsPanelState.addBrowserSpellTo` toglie la marca di sola concessione se tutti i gradi donati superano quello acquistato. Nei due ordini risultano 2° e 4° per Fenice, 3° e 10° per il secondo lignaggio Elementale. Alla discesa 7 → 6 o 19 → 17, anche riaprendo il JSON, resta il grado comprato. Un solo ID alla risalita. PC2 pp. 147–149 «at the rank you want to cast it», [p. 157](https://2e.aonprd.com/Feats.aspx?ID=6122) «heightened to the highest rank».
- **B1909, bloccante 3**. In `sorcererGrants.test.ts`, «Ancestral Mage aggiunge Hydraulic Push», mancava il 1° nel repertorio con fonte bilingue. Ora le due capacità usano lo stesso controllo su `sourceKey` tramite `getFeatById`, anche per slug, conservando l’uso innato. Una chiave di classe prevale anche se il nome indica un talento di ascendenza. Solo per i salvataggi senza chiave si prova anche lo slug del vecchio nome inglese. [Advanced Player’s Guide p. 140](https://2e.aonprd.com/Feats.aspx?ID=1820), «add any innate spells … to your spell repertoire».
- **B1910, bloccante 5**. In `signatureSpellRules.test.ts` sono falliti i 19 nuovi casi o controlli su cinque classi, dodici Dedizioni spontanee e due espansioni. Ora `signatureSpellRules` assegna i posti già previsti usando l’ordine salvato. Una firma con più gradi può spostarsi per lasciare posto a un’altra. `spellHeightening` riusa la stessa selezione per le stelle, i gradi offerti e la stampa. Le funzioni di conteggio sono state spostate e riesportate per evitare un import circolare. La casella permette di togliere anche una scelta salvata. Restano separati i distintivi concessi dai talenti e quelli del giorno.
  - Il Furiosangue con Arcana e Religione aveva tre firme anche al 17° e all’11°. Ora 20 → 17 → 11 → 20 dà 3 → 2 → 1 → 3 sia nel contatore sia nelle righe aggiuntive, senza avvisi o perdita delle tre scelte. Stessa prova su tutte le voci spontanee di `DEDICATION_SPELLCASTING` che occupano il blocco principale. Benefici base, esperto e maestro in PC2 p. 173, righe 10673–76, e [War of Immortals p. 61](https://2e.aonprd.com/Archetypes.aspx?ID=283).
  - Bardo, Oracolo, Psichico, Stregone ed Evocatore conservano tre firme valide anche con due incantesimi dello stesso grado base se uno è stato appreso anche al 3°. Tolto quel grado si sospende soltanto il contendente in più. Verificate anche le due firme supplementari di Signature Spell Expansion per Stregone e Psichico. PC2 p. 148, «for each spell rank you have access to». Per l’Evocatore valgono il JSON di classe Remaster e Impossible Magic righe 4546–52. Unlimited Signature Spells appartiene alla versione precedente.
- **B1911, seguito 1**. In `sorcererEvolutions.test.ts`, «seconda classe Angelica con Sarenrae», il piano mostrava 1/0/0 opzioni. `featurePlanChoices` legge opzioni e scelte nella vista dello Stregone. Ora 3/2/2 con Breathe Fire salvato, Fireball e Wall of Fire ancora disponibili. Nessuna aggiunta automatica al repertorio. Gods & Magic p. 104, «add up to three … to your spell list».
- **B1913, seguito 3**. In `buildSpellRollData.bloodMagic.test.ts` Tempest Touch dell’Oracolo della Tempesta 16 con Dedizione e Crossblooded Evolution dava una spunta +8. Il filtro del tiro distingue ora le rivelazioni dalle magie di linea. Il controllo separato dei focalizzati da Dedizione resta invariato. PC2 righe 8455 e 9131, «bloodline spell using a Focus Point».

### B1912 aperto, bloccante 4

Otto casi rossi nella prova temporanea rimossa. Guerriero e Bardo 8 con Dedizione, Basic Sorcerer Spellcasting, Basic Blood Potency e Advanced Blood Potency. In entrambe le voci i requisiti passano ed esiste lo slot ordinario di 3°. Con Non Morta o Fatata manca lo slot riservato. Con Aberrante mancano Fear e l’uso giornaliero. Con Imperiale manca il prestito di Grease al 2°. PC2 pp. 153–154 e righe 11135–40, 11199. I talenti sono stati acquistati separatamente.

La voce separata `ArchetypeSpellcastingEntry` non ha slot riservati né memoria delle loro spese. `recalcSpells` ricostruisce e sposta le voci, `ArchetypeSpellEntry` usa solo gli slot ordinari. Occorre conservare le spese per Dedizione quando cambia posizione o va fuori livello, collegare consumo e riposo, applicare le concessioni e le firme giornaliere alla sola voce interessata e adattare piano, limiti, lancio e stampa. Supera il limite di poche decine di righe. Lasciate invariate tutte e quattro le Evoluzioni da Dedizione.

### Altri lettori e verifiche del ritocco

La ricerca per nome nelle fonti innate ha trovato in `elementalWrath` i controlli di Elemental Wrath, Dokkaebi Fire e Dragon Prince. Queste tre voci del registro non producono il nome bilingue. `innateRows` usa il nome soltanto come ripiego senza chiave, `innateSourceLabel` risolve per ID e `summonRules` estrae l’elemento dal testo. Nessun altro caso riprodotto dello scarto tra nome bilingue e categoria del talento.

- **CI**. Lanciato da solo `src/audit/prerequisites.audit.test.ts` con `vitest.audit.config.ts`. Prima segnalava le cinque frasi ora riconosciute, compresa «bloodline the grants occult spells». Rimosse solo quelle cinque righe da `prerequisites.baseline.json`, da 336 a 331 voci. Dopo 7 prove verdi. Nessun intervento su K9.
- **Prove per import, nomi e identificatori**. 199 file, senza cache e con 1–2 fork. Primo gruppo di 100 file, 97 verdi, 3 prove rosse e una saltata. Rilancio dei 3 file con 51 prove verdi. Secondo gruppo di 98 file con 1.867 prove verdi. Il solo `foundryCreatureToGMMonster.test.ts` con la sua configurazione isolata ha passato 30 prove.
- **Tre prove precedenti**. `SpellsPanel.signatureBadge.test.tsx` si aspettava 5 firme attive su 3 per FD2, in conflitto con il requisito. Ora mostra 3/3 e le cinque scelte restano modificabili, con gli stessi avvisi. `SpellRow.focusRank.test.tsx` provava l’accessibilità con Heal Animal, un focalizzato, senza posti né repertorio sul personaggio. La prova usa Heal noto e uno slot di 1°. `SpellsPanel.summonerSignature.dom.test.tsx` assegnava due firme di 1° a un solo posto. Ora Force Barrage è appreso anche al 2° e restano le stesse attese sulle righe del 3° e del 4°.
- **Diagnostica mirata**. Zero errori TypeScript sui 14 file TS e TSX. Nessuna installazione. Nessuna suite completa, build, `tsc -b`, corsa audit generale o giro del banco. Nessun browser. Da ricontrollare a 1440 e 375 px il tiro innato, il piano della seconda classe e il contatore dei distintivi.
- **Checklist del ritocco**. Restano valide le voci comuni sotto. Nessun nuovo testo, nessun accesso all’inventario, nessuna nuova riserva. Prove ID e slug, livello giù e su, casi limite e lettori sono indicati per rilievo. L’unico intervento sospeso è B1912.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` senza audit, 17 percorsi espliciti. Fixture QA e 13 file verdi, chiavi EN/IT allineate, 0 errori ESLint e nessun nuovo avviso. Riga finale `ESITO: VERDE`.
- `npm run test:guardie -- --skip-audit` una volta. 106 file principali, 6.368 prove passate e 33 saltate. Tre file isolati, 15 prove passate. Lo script include nella parte principale anche guardie di `src/utils` con suffisso `.audit.test.ts`. Esclusa la fase di `src/audit`. Riga finale `test:guardie — tutto verde in 533 s`.
- Gli script npm hanno usato un precaricamento temporaneo per imporre a Vitest `--no-cache` e da uno a due fork. Rimossi i temporanei propri. `git diff --check` senza errori.

## Intervento iniziale a 5ce82a290
## Esito
Casi del [banco](banco-barbaro-stregone-codex.md) a 396000114.
## File e comportamento
- B1900 · n. 5. Player Core 2 pp. 147, 149, 157, #168 e JSON Fenice «4th: Cleanse Affliction», Greater Crossblooded Evolution «heightened to the highest rank of spells you can cast». `sorcererCrossblood` deriva i gradi senza scrivere nelle scelte. `spellHeightening` e `signatureSpellRules` tengono anche il grado appreso manualmente. `spellListData` conta il trucchetto secondario a parte. Il 10° può ospitare il dono, che non concede slot.
- B1901 · n. 6. [War of Immortals p. 61 con errata](https://2e.aonprd.com/Archetypes.aspx?ID=283), PC2 righe 10673–76. Exultant «by 1 for each spell rank», Rising «a spell slot of a new rank». `dedicationSpellcasting` aggiunge uno slot per grado al solo Bloodrager maestro, `spellListData` conserva un posto per grado. Gli altri 10 JSON con «spell slots you gain from» escludono i due gradi superiori (7 Breadth di classe, Frozen Breadth, Prolific Prophet Spellcasting e Vernai Training). Nessuna modifica a Ira, istinti o attacchi.
- B1902 · n. 7. PC2 pp. 149–153, Bloodline Spells «a bloodline spell using a Focus Point or a sorcerous gift spell using a spell slot». `buildSpellRollData` filtra entrambe le spunte per fonte e usa il grado di lancio, anche dopo la spesa dell’ultimo punto. Le 6 linee con danno su 18 sono Aesir, Diabolica, Elementale, Fenice, Psicopompo e Non Morta. Nessuna seconda spunta nel pannello.
- B1903 · n. 11. [PC2 pp. 153–154](https://2e.aonprd.com/Feats.aspx?ID=6096), Occult Evolution «add it to your spell repertoire». `spellListData` conta il prestito solo se concesso e distinto da un dono. La scelta salvata resta nel piano.
- B1904 · n. 10. PC2 pp. 153–154. Arcane, Divine, Occult e Primal Evolution richiedono «bloodline that grants … spells» ([refuso Occult](https://2e.aonprd.com/Feats.aspx?ID=6096)). `bloodlineSkills` risolve linea ed esemplare, anche da Dedizione. `prereqValidator` verifica la frase e `sorcererEvolutions` sospende slot, scelte del giorno e uso occulto. Blessed Blood (Gods & Magic, riga 5966) «bloodline that grants divine spells», Soulsight (Advanced Player’s Guide) «bloodline that grants divine or occult spells». Per quest’ultimo anche `recalcMovementSenses` legge `subfeatures.senses`. Le fixture prima senza linea idonea hanno ora la tradizione richiesta, a parità di asserzioni.
- B1905 · n. 12. `classSpellExtras` limita il massimo per gli slot aggiuntivi. Bloodline Paragon e Oracular Clarity (PC2 pp. 149 e 134) ed Epitaph (Impossible Magic, righe 2006–13) escludono «abilities that give you more spell slots». Divine Evolution e Primal Evolution «additional spell slot», Gifted Power «extra spell slot», Conjurer of Corpses e Unholy Resurrection «additional spell slot each day». Chierico escluso dalla modifica, perché l’asterisco nella [tabella specifica](https://2e.aonprd.com/Classes.aspx?ID=33) di PC p. 111, righe 8795–8800 e B1803 confermano il 10° della Fonte Divina.
- B1906 · n. 17. `classSpecializations.ts`, solo i 19 campi `source` discordanti dalla pubblicazione caricata, comprese le ristampe. Per Wyrmblessed solo la fonte, nessun intervento sugli esemplari.

### Estensioni del n. 12

Entrambi i talenti passano dallo stesso calcolo degli slot riservati. In `sorcererGrants.test.ts` la prova «il decimo resta ordinario» controlla i due slot al 18°, 19° e 20°, anche riaprendo una scheda con entrambi già spesi.

- Conjurer of Corpses (`conjurer-of-corpses`, Impossible Magic p. 36) concede «additional spell slot each day». Si ferma al 9° per Epitaph, p. 32.
- Unholy Resurrection (`unholy-resurrection`, Impossible Magic p. 39) concede «additional spell slot each day». Anche questo slot si ferma al 9° per Epitaph.

## Test visti rossi prima del fix
- `sorcererGrants.test.ts` › Fenice, Greater Crossblooded, un dono non sovrascrive una versione già imparata. Prima 2 invece di 4, 1 invece di 9 e solo 3 invece di 3 e 4. Poi 3 verdi.
- `dedicationSpellcasting.exultant.test.ts` › Exultant. Prima 7×1, poi 6 → 14 → 16 → 6 → 14 slot, Arcana con slug e Religione con ID, 2/3 firme.
- `buildSpellRollData.bloodMagic.test.ts` › Magia del sangue, una sola spunta. Prima +3 su Ignition ed Electric Arc e +1 su Elemental Toss, poi zero proposte sui trucchetti e una da +3 sia su Fireball da slot sia sul focalizzato. Esclusi oggetto, Lightning Bolt e Fire Ray.
- `sorcererGrants.test.ts` › Occult Evolution (2 prove). Fear lasciava 2 posti, ora 3 anche dopo ricalcolo e cambio di livello. Con Message il limite passa da 5 a 6.
- `sorcererGrants.test.ts` › sedici coppie, cambiare esemplare, Blessed Blood e Soulsight. Prima 12 combinazioni indebite su 16, slot persistente, lista e senso indebiti. Dopo, solo le 4 combinazioni valide e ripristino dell’esemplare. Sei requisiti nel catalogo.
- `sorcererGrants.test.ts` › il decimo resta ordinario. Prima cinque slot aggiuntivi al 10° sia al 19° sia al 20°, poi al 9°. Verificati anche 18°, slot ordinario, spesa salvata e Chierico.
- `classSpecializations.sources.test.ts` › fonti di linee, misteri e studi. Prima 8 + 3 + 8 discordanti, dopo nessuna. Controllo di catalogo già verde, una differenza dal rango minimo su 18 linee, zero su 44 doni di 11 misteri.
## Altri lettori controllati

Altri lettori controllati: `mainSpellRepertoire`, `offersRepertoireRank`, limiti dei noti, distintivi e posti liberi di pannello e stampa. Nel ricalcolo `classSpellExtras` ritira le concessioni precedenti e `applySorcererEvolutionSpells` riapplica la scelta attiva. Le Dedizioni passano per `getDedicationSpellcastingList` e `processDedicationSpellcasting`. Nella finestra dei dadi `getElementalFuryModifier` copre l’Elementale primario, `getBloodMagicDamageModifiers` gli altri e l’Elementale secondario. Il ricalcolo dei sensi legge sia i dati del talento sia la concessione dedicata. `ClassSpecializationBrowser` legge `source` nella lista e nel dettaglio.

## Fuori intervento

- N. 4. Elementalist e Wellspring Mage richiedono percorsi di archetipo di classe, con le sostituzioni alle magie e la Dedizione al 2°. Restano da costruire.
- N. 13. Draconica e scelta secondaria conservano le quattro tradizioni. Gli esemplari specifici richiedono consenso del GM. Per Wyrmblessed resta da rappresentare la scelta del drago per area e tipo del soffio.

## Checklist

1. Sì, prove di regressione rosse prima del codice. I controlli delle classi invariate erano già verdi.
2. N.a. Nessuna nuova frase dell’interfaccia. Le fonti sono titoli bibliografici del catalogo.
3. Sì, nessuno slug o atomo nuovo a schermo.
4. Sì, ID e slug nelle prove delle Evoluzioni e di Exultant.
5. Sì, sospensione e ritorno di scelte, gradi e slot.
6. Sì, il danno resta opzionale nel tiro.
7. N.a. Nessuna scrittura nell’inventario.
8. Non verificato a schermo. Pannello e finestra dei dadi comuni, controlli DOM sul repertorio.
9. Sì, una sola spunta Elementale e una sola voce per grado appreso.
10. Conteggi ripresi dal catalogo e dai risultati delle prove.
11. Fonti e casi limite nelle singole voci.
12. Verificati anche la riapertura di Fenice, il grado già noto, Fear già presente, il trucchetto in prestito, il cambio di esemplare e il contatore speso.
13. Sì, estensioni motivate singolarmente nella voce n. 12.
14. Ricerca degli import, dei nomi e degli identificatori, esclusi i gruppi vietati dal brief.
15. Percorsi indicati in «Altri lettori controllati».
16. Il grado appreso e quello concesso condividono un insieme di gradi, senza scrivere il dono fra le scelte del giocatore.

## Non verificato

Nessuna suite completa, build, `tsc -b`, corsa audit separata, certificazione o giro del banco. Nessun QA visivo, nessuna modifica CSS. Nessun commit.

## Da ricontrollare nel browser

A 1440 e 375 px restano da vedere le righe del repertorio di Fenice, la spunta nel tiro di Elemental Toss e le fonti nella lista e nel dettaglio delle specializzazioni. Nessun browser aperto.

## Decisioni richieste

Nessuna per gli interventi eseguiti.

## Comandi eseguiti
- Vitest mirati con 1–2 fork, senza cache.
- Ricerca per import dei moduli toccati e per nomi e identificatori. Primo gruppo di 142 file, 138 verdi e 5 prove rosse in 4 file. Dopo `npm run generate:pf2e-data` e correzioni dei test, rilancio su 6 file con 337 prove verdi. `fuseStance.test.ts` (Cielo e Paradiso e Tigre) è tornato verde senza toccare il Monaco né il test.
- In `classArchetypeDedication.test.ts` la precedente attesa di uno slot al 7° contraddiceva Exultant, ora 2 sia al 6° sia al 7°. In `classResources.test.ts` la seconda classe ha la linea Aberrante, anche nei due casi prima rossi. Il controllo DOM del prestito arcano cerca Fireball fra le righe del 4°, perché la prima riga del personaggio Imperiale contiene Translocate. Controlli supplementari sul pannello di Fenice, distintivi e 18 linee dopo la correzione.
- In questo worktree mancavano `fast-check@5.0.1` e `pure-rand@8.4.2`. Installate offline le versioni del lockfile dalle dipendenze locali già disponibili, senza cambiare i manifest. Per gli script npm un precaricamento nello scratchpad passa alle invocazioni Vitest interne `--no-cache` e i limiti di 1–2 fork.
- Secondo gruppo di 141 file, 2.432 prove verdi. Totale di 283 file selezionati nei due gruppi.
- Diagnostica TypeScript mirata ai 23 file TS e TSX cambiati, zero errori.
- `npm run check:delegato -- --base HEAD --no-tsc --allow …` sui 26 percorsi espliciti, senza `--audit`. ESLint senza errori o avvisi nuovi, chiavi EN/IT allineate, fixture QA e 18 file di test verdi. Nessun test del banco o dell’emulatore fra i file cambiati. Riga finale `ESITO: VERDE`.
- `npm run test:guardie -- --skip-audit` una sola volta. Gruppo principale con 106 file verdi, 6.368 prove passate e 33 saltate. Gruppo isolato con 3 file verdi e 15 prove passate. Avvisi su `localStorage` assente in Node durante i test del pacchetto personalizzato. Riga finale `test:guardie — tutto verde in 636 s`.
- `git diff --check` senza errori. Rimossi i due script temporanei dello scratchpad.
