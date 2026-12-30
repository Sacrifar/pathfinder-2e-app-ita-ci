# Monaco, Colpi senz’armi in posizione

## Esito

Corretti B1465 e B1466 su `claude/codex-seguiti-monaco`, base `c4a0550f3`. Modifiche locali senza commit, push o PR. Nessuna voce del brief rimasta aperta. In `seguiti-in-attesa.md` non ho trovato una riga corrispondente. Fuse Stance è una richiesta distinta e resta aperta.

## File e comportamento

- B1465. Il ritorno anticipato in `getEquippedStrikeItems` saltava i privilegi. In `src/utils/strikeData.ts` ogni Colpo sostitutivo passa da `applyMonkStrikeAlterations` anche senza regole attive. Il ramo normale continua a gestire il Pugno, i Colpi concessi e le posizioni aggiuntive. Magico dal 3°, Ferro freddo e Argento dal 9°, Adamantio dal 17°. I privilegi sono permanenti al livello raggiunto, non danno bonus al tiro né dadi extra e non dipendono dal grado di successo.
- B1466. Lo stesso ritorno saltava il passo del dado di Pugni di Diamante. Il lettore dedicato ora valuta il Colpo prima di `AdjustStrike` e `ItemAlteration`. Così un tratto aggiunto dallo stesso talento non fa crescere il dado della Tigre. Aumenta una volta quello della Montagna (Impeto) e quello del Cobra (Micidiale d10). La deduplica esistente conserva un solo Micidiale, col dado più grande.
- `src/utils/strikeData.monkStances.test.ts` copre le 23 voci di `STANCE_STRIKES` (21 esclusive e due aggiuntive), Sky and Heaven da carta effetto e i controlli di confine. Registro in `docs/BUG-REGISTRO.md`. Nessun campo di Character, dato salvato, testo dell’interfaccia o CSS nuovo.
- In `docs/MAPPA-APP.md` §2.1 ho distinto i due percorsi delle posizioni, indicato l’ordine dei lettori e allineato la riga sulle rune al comportamento già presente da D6.

## Regole e casi limite

Player Core 2, pp. 116–117, progressione e privilegi. Frammenti delle description Foundry e conseguenze verificate.

| Fonte | Frammento | Prova |
|---|---|---|
| Mystic Strikes, p. 116 | “Your unarmed attacks become magical” | Tigre e Pugno a 2 e 3 |
| Metal Strikes, p. 117 | “Your unarmed attacks are treated as cold iron and silver.” | 8 e 9 |
| Adamantine Strikes, p. 117 | “Your unarmed attacks are treated as adamantine.” | 16 e 17, discesa e risalita |
| Diamond Fists, p. 127 | “Any that already had one or both of these traits increase their weapon damage dice by one step.” | Montagna a 17 e 18, Cobra e Tigre col critico |
| Effortless Reach | “Your unarmed attacks gain the reach trait.” | Una sola Portata, 10 piedi |
| Deadly Strikes | “Your unarmed attacks gain the deadly d10 trait” | In combinazione con Golden Body rimane il d12 |
| Golden Body | “Your unarmed Strikes gain the deadly d12 trait” | Un solo +1d12 sul critico |

Altri lettori controllati: `getGrantedUnarmedStrikes`, `getActiveStrikeStance`, `monkStrikeAlterations`, `grantedStrikeAlterations`, `getStrikeTraits`, `getStrikeLine` e `WeaponsPanel` condiviso dalle due schede, `buildWeaponStrikeViews`, `getStrikeRows` in IT ed EN, `battleFormView`. La forma dell’orso usa i propri Colpi. L’anteprima delle opzioni dell’arma riguarda lo zaino. Le rune dei Bendaggi e quelle virtuali continuano a essere risolte una volta.

Il Barbaro in Furia bestiale passa dallo stesso ramo e mantiene i due dadi dell’orso senza materiali del Monaco. Il Guerriero con Clawdancer mantiene l’Artiglio ordinario. La presa agile del Campione e del Guerriero dentro il lettore dedicato controlla solo umbone e punte. Le modifiche dell’Inventore e dell’arma favorita di Chierico, Campione e Vendicatore sono a monte per armi impugnate o Pugno. I tratti di Esemplare, Magus e santificazione del Campione passano da `getStrikeTraits` dopo entrambi i rami. Nessuna estensione delle regole delle armi o degli effetti con scelta di un oggetto. Resta l’eccezione esistente di Armamento Monastico per le armi da Monaco (Player Core 2, pp. 118–119 e predicato Foundry `item:trait:monk` con `feat:monastic-weaponry`). La spada lunga ordinaria non riceve i privilegi neanche con quel talento. Nessun cambiamento alle varianti.

## Test visti rossi prima del fix

`src/utils/strikeData.monkStances.test.ts` sulla base con le sole prove nuove, 29 rossi su 33. Al primo giro ho corretto l’ordine atteso nel nuovo test delle due posizioni aggiuntive (Pugno prima del Colpo aggiuntivo) e aggiunto la sequenza 17/18.

- B1465, «Tigre e Pugno seguono le soglie anche scendendo di livello e risalendo», 21 casi «conserva i tratti propri e applica una sola volta i privilegi», stampa Sky and Heaven, Tigre dalla finestra del Monaco, riapertura con arma e seconda classe attiva. Al 3° la Tigre non mostrava Magico. In stampa Taglio Celeste aveva solo Versatile P, Disarmato e Non letale.
- B1466, «Montagna con talenti salvati come slug» e casi Montagna e Cobra dalla finestra del Monaco. Risultati iniziali 1d8 anziché 1d10 e 1d4 anziché 1d6.
- Già verdi le due posizioni aggiuntive, il controllo Guerriero/Barbaro e la forma. Dopo la correzione 33 verdi. Nessuna aspettativa preesistente cambiata.

## Comandi eseguiti

- Generatore del worktree con uscita nello scratchpad `qa-codex/seguiti-monaco`, 17.905 JSON e 543 effetti. Il modulo già presente nel worktree era diverso. `one.cjs` nello scratchpad fa leggere a Vitest il modulo rigenerato e impone `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1` anche nei sottocomandi.
- Vitest sui nuovi casi, `strikeStanceRunes` e `strikeDamageCaratterizzazione`, 39/39. Fotografia `strikeDamage.json` invariata, zero righe da elencare.
- Vitest con un fork e `--testTimeout=120000` sui 31 file dell’area, 716/716 in 146,90 s. Compresi `importCycles`, `bugRegistryAreas`, stampa, forme, rune, Barbaro e talenti. I conteggi dei giri si sovrappongono.
- TypeScript mirato con configurazione del progetto e diagnostica per i due file TS, zero errori anche dopo l’aggiunta della prova sulla Dinamo. `git diff --check` verde e nessuno spazio finale nei nuovi file.
- `npm.cmd run check:delegato -- --base c4a0550f3 --no-tsc --allow "src/utils/strikeData.ts,src/utils/strikeData.monkStances.test.ts,docs/BUG-REGISTRO.md,docs/MAPPA-APP.md,docs/report/seguiti-monaco-codex.md"` senza audit. Verdi area, residui, sezioni, parità, fixture QA e tre file vicini, incluso il nuovo file ora con 34 casi. ESLint su due file, zero errori e nessun nuovo avviso. TypeScript verificato separatamente per evitare il controllo globale. Nessuna prova del banco o dell’emulatore segnalata come saltata. Riga finale integrale `ESITO: VERDE`.
- test:guardie: non eseguito, nessuna PR in questo lotto.

## Checklist

1. Sì, riprodotti entrambi i difetti prima del fix. I controlli di non regressione sono separati.
2. N.a. per testi nuovi. Stampa provata in italiano e inglese.
3. Sì, controllate le quattro etichette italiane su Taglio Celeste.
4. Sì, id Foundry da `talento` e slug salvati di Tigre e Pugni di Diamante. Forest’s Heart copre l’apostrofo.
5. Sì, 2/3, 8/9, 16/17, 17/18 e ritorno.
6. N.a. per il pannello situazionale.
7. Sì, solo copie dei Colpi, nessuna scrittura nello zaino.
8. Sì per il lettore comune delle schede, prova visiva da fare.
9. Sì, `monkStrikeAlterations` prima di `grantedStrikeAlterations`, verifica del dado e del critico.
10. Sì, file e risultati ricontrollati sul diff e sulle uscite dei comandi.
11. Sì, soglie, cumulo, permanenza e critico nei casi sopra.
12. Sì, riapertura, spegnimento, cambio di livello, combinazione dei quattro talenti e seconda classe attiva e spenta. Nel giro di critica ho aggiunto il controllo dell’Argento già presente sulla Dinamo dopo la Gru.
13. N.a. per nuovi oggetti. La medesima regola di classe vale su tutti i Colpi senz’armi.
14. Sì, ricerca di nomi e slug, test dei lettori e di caratterizzazione.
15. Sì, carta, formula, critico, stampa e confronto con la forma separata.
16. Sì, le chiavi dei tratti e dei materiali compaiono una volta, anche con Magico già sulla Pietra.

## Da ricontrollare nel browser

- B1465, fixture `Q05-monaco-posizioni-L14.json`, a 1440 nella scheda Armi e a 375 in Attacco (Colpi nella nuova interfaccia telefono). Premere Posizione della Tigre. Rimane Artiglio della Tigre con Magico, Ferro freddo e Argento una volta ciascuno, senza Adamantio. Passare alla Posizione del Drago. Stessi tre tratti su Coda del Drago. Premere ancora per uscire. Li hanno il Pugno e anche il Bastone, che ha il tratto monaco: la scheda ha Armamento Monastico. Alzare il livello a 17 e rientrare nella Tigre. Si aggiunge Adamantio. In EN verificare Tiger Claw, Magical, Cold Iron, Silver, Adamantine.
- B1466, stessa fixture e larghezze. Portare il livello a 18. In Creazione scegliere Posizione della Montagna nello spazio talento di classe di livello 16 e Pugni di Diamante in quello di livello 18. In Armi o Attacco premere Posizione della Montagna. Pietra Cadente usa 1d10, ha Impeto e Micidiale d10 una volta ciascuno. Passare alla Tigre, Artiglio della Tigre usa 1d8 con gli stessi due tratti. In EN controllare Falling Stone, Tiger Claw, Forceful e Deadly d10.

## Non verificato

Browser escluso dal brief. Suite completa, audit, banco, build e tsc globale riservati alla CI.

## Decisioni richieste

Nessuna.

## Candidato strumento

Per il banco, confrontare su ogni classe i tratti e i materiali permanenti del Pugno con quelli di ciascun Colpo senz’armi sostitutivo, distinguendo i tratti propri e le proprietà non trasferibili. Il confronto delle sole formule di danno lascia passare B1465.

## Secondo lotto del 28 dicembre 2026 · Tratti dei Colpi

### Esito e comportamento

Ramo `claude/codex-seguiti-monaco`, base `a12888dc0`. Modifiche locali senza commit, push o PR. Le tre osservazioni a–c vengono dalla revisione del primo lotto. Non ci sono voci corrispondenti da togliere da `seguiti-in-attesa.md`.

- **B1467**. In `weaponIsRanged.ts` il lettore condiviso `fixedReachFt` riconosce anche lo zero. In `strikeReach.ts` la portata numerica di un Colpo in mischia è la distanza totale. Il controllo sulle armi a distanza resta prioritario. `monkStrikeAlterations.ts` e `grantedStrikeAlterations.ts` gestiscono entrambi Portata Senza Sforzo, il secondo per la regola ItemAlteration. Entrambi rispettano la portata esplicita. `traitLabel.ts` usa le unità della lingua anche per `reach-N`. La definizione delle Radici in `grantedUnarmedStrikes.ts` era corretta.
- **B1468**. Aggiunto `venomous` ai dizionari EN e IT e alla tabella `TRAIT_IT` per chi non passa il traduttore. «Velenoso» è già approvato in `GLOSSARIO-IT.md`, riga 133. Nessun altro tratto ha quel nome.
- **B1469**. In `monkStrikeAlterations.ts` il passo del dado richiede Impeto o Micidiale d10 prima delle aggiunte di Pugni di Diamante. Il confronto fra le taglie di Micidiale rimane separato. Per il becco del Tengu Dentecanino il danno resta 1d6 e il dado aggiuntivo sul critico passa da d8 a d10.
- **B1470**. Il caso del catalogo, Lancio di Roccia, era già corretto. La selezione di classe ammette anche compagni del Pacchetto personalizzato. I loro attacchi conservano i parametri definiti dal giocatore. `ClassCompanionPanel.tsx`, `PetsPanel.tsx` e `printCompanions.ts` passano ora `strikeTraitText` a `customTraitLabel` per gli attacchi, conservando il testo libero. Registro e mappa aggiornati. Nessun campo nuovo in Character, nessuna modifica a CSS, dati Foundry o varianti.

### Test visti rossi prima del fix

In `src/utils/strikeData.monkStances.test.ts` tre rossi su 37, con i 34 casi preesistenti verdi.

- «Radici e Rampicanti hanno una sola portata di 9 m anche con Portata Senza Sforzo» dava 5 o 10 piedi, «Portata 30» senza unità e con il talento anche «Portata».
- «Zanna di Cobra mostra Velenoso in italiano e Venomous in inglese» falliva nella stampa italiana.
- «Pugni di Diamante migliora il critico del becco del Tengu Dentecanino senza alzare il d6» dava 1d8 in carta e nel tiro al 18°, anche risalendo dal 17°.

In `src/components/desktop/ClassCompanionPanel.apocalypse.test.tsx`, «Pacchetto personalizzato: portata e lancio con unità in finestra, carta e stampa» dava «Portata 15» e «Lancio 20» in tutte e tre le viste, anche in inglese mancavano le unità. Già verde «Lancio di Roccia del Virgulto Arboreo ha già la gittata con unità», con DCP11 in entrambe le lingue.

### Regole e altri lettori

| Fonte | Riscontro nelle description Foundry e nei manuali |
|---|---|
| Forest’s Heart, War of Immortals p. 26 | «reach 30 feet» fissa la distanza delle Radici mentre la posizione è attiva. Restano i 4d8 anche con le rune dei Bendaggi. |
| Effortless Reach, Pathfinder #167, JSON del talento. Portata ordinaria in Player Core p. 283 | «gain the reach trait» concede il tratto semplice. Il Pugno di un PG Medio arriva a 10 piedi. Le Radici hanno già la loro portata. |
| Cobra Stance, Player Core 2 pp. 119 e 121 | «deadly d10, finesse, unarmed, and venomous» identifica i tratti di Zanna di Cobra. Cambia soltanto l’etichetta di Velenoso. |
| Sharp Beak e Dogtooth Tengu, Player Core 2 p. 33 | «1d6 piercing damage» e «gains the deadly d8 trait» distinguono il dado del Colpo dal dado extra sul critico. |
| Diamond Fists, Player Core 2 p. 127 | «forceful and deadly d10» e «already had one or both» corrispondono all’alternativa esatta nel predicato Foundry. Il dado sale al massimo una volta, anche con entrambi i tratti. |
| Virgulto Arboreo, Player Core p. 207 | La manovra avanzata lancia una roccia con incremento di gittata di 30 piedi. Il dato della manovra è in `pets.ts`. |

Altri lettori controllati: `getAvailableStrikeStances`, `getEquippedStrikeItems` nei due rami, `getStrikeTraits`, `getStrikeLine`, `WeaponsPanel` su entrambe le schede, `getStrikeRows`, `buildWeaponStrikeViews` e `deadlyCriticalDice`. Il percorso del compagno personalizzato passa dall’editor dei tratti, `customTraitId`, `getSelectableCompanionTypes`, `resolveCompanion` e `classCompanionPets`. I tiri dei compagni mantengono le stesse formule. Il tratto `venomous` usa lo stesso dizionario anche per Pungiglione dello scorpione e della vespa e Zanne del ragno dell’istinto animale.

Ricerca di `reach-N` nei JSON Foundry, da 0 a 1.000 piedi, comprese 68 occorrenze di `reach-30`. Le creature e le forme, fra cui la Forma di Verme e l’arma della Forma Sacra, hanno già la conversione in `monsterTraitLabels` / `monsterTraitLabel`. Nessun cambio a quel percorso. I compagni del catalogo usano `range-increment-30` per Roccia e per l’attacco a distanza dell’eidolon, gestito da `localizeTrait`.

### Da ricontrollare nel browser

Ripetere a 1440 e 375 px in IT ed EN. Per i Colpi usare Armi su desktop e Attacco o Colpi sul telefono.

1. **B1467**. Aprire `Q15-animista-forest-heart-L16.json`. In Animista → Apparizioni legare Custode di Boschi e Giardini e salvare per rispettare il requisito di Conoscenze Erboristiche. Premere Cuore della Foresta nella barra delle posizioni. Su Radici e Rampicanti verificare 4d8, riga «Portata 9 m» e un solo tratto di portata «Portata 9 m». In EN «Roots and Vines», «Reach 30 ft». In stampa controllare lo stesso tratto. Spegnere e riaccendere la posizione. La combinazione con il talento del Monaco è coperta dal test con entrambi i talenti sulla scheda.
2. **B1468**. Aprire `Q05-monaco-posizioni-L14.json`, salire al 16° e scegliere Posizione del Cobra nel nuovo spazio di classe. Attivarla tra i Colpi. Zanna di Cobra deve mostrare «Velenoso» anche in stampa. In EN controllare «Cobra Fang» e «Venomous».
3. **B1469**. Riaprire Q05, in Creazione scegliere stirpe Tengu ed eredità «Tengu Dente di Cane» (nome in `translations.ts`, Dogtooth Tengu). Senza posizione, salire al 18° e scegliere Pugni di Diamante nello spazio di classe di quel livello. Becco mostra 1d6, Impeto e Micidiale d10. Sul critico il dado extra è +1d10. Scendere al 17° e verificare 1d6 e Micidiale d8 senza Impeto, poi risalire al 18°. In EN controllare «Beak», «Forceful» e «Deadly d10».
4. **B1470**. Aprire `DCP11-druido-alberello-agile-L8.json`. In Druido → Compagno verificare Roccia con «Incremento di gittata 9 m» o «Range Increment 30 ft». Dal menu aprire Pacchetto personalizzato → Compagni → Compagni animali → Nuovo. Chiamarlo Albero, inserire l’attacco Ramo con tratti `reach-15, Ramo vivo`, aggiungere Seme con tratto `thrown-20` e salvare. In Creazione scegliere Albero al posto del Virgulto sotto Compagno Animale. Controllare in Druido → Compagno, nella carta Compagni e in stampa. Su Ramo devono comparire «Portata 4,5 m» e «Ramo vivo», su Seme «Lancio 6 m». In EN «Reach 15 ft», «Ramo vivo» e «Thrown 20 ft».

### Comandi eseguiti ed esito

- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --testTimeout=120000`. Riutilizzati il modulo dati del primo lotto nello scratchpad e `seguiti-monaco/one.cjs` anche per limitare a un fork i sottocomandi. Il modulo già presente nel worktree è di dimensione diversa e non è stato riscritto.
- Dopo le prove rosse, 134/134 in 6 file (85,70 s) e 831/831 in altri 25 file (128,26 s). Totale 965/965. Inclusi `importCycles`, `bugRegistryAreas`, `strikeDamageCaratterizzazione` con istantanea invariata, tratti, posizioni, stirpi, critici, compagni, creature, forme e stampa.
- TypeScript 5.6.3 con `seguiti-l1-fix/types.cjs` nello scratchpad e configurazione del progetto, 12 file TS/TSX, zero diagnostiche. `git diff --check` verde.
- `npm.cmd run check:delegato -- --base a12888dc0 --no-tsc --allow "docs/BUG-REGISTRO.md,docs/MAPPA-APP.md,docs/report/seguiti-monaco-codex.md,src/components/desktop/ClassCompanionPanel.apocalypse.test.tsx,src/components/desktop/ClassCompanionPanel.tsx,src/components/desktop/PetsPanel.tsx,src/i18n/en.ts,src/i18n/it.ts,src/utils/grantedStrikeAlterations.ts,src/utils/monkStrikeAlterations.ts,src/utils/printCompanions.ts,src/utils/strikeData.monkStances.test.ts,src/utils/strikeReach.ts,src/utils/traitLabel.ts,src/utils/weaponIsRanged.ts"` senza audit. Area, parità EN/IT, fixture QA e 13 file vicini verdi. ESLint su 12 file, zero errori e nessun nuovo avviso. TypeScript mirato eseguito separatamente. Nessuna prova del banco o dell’emulatore segnalata come saltata. Riga finale integrale `ESITO: VERDE`.
- test:guardie: non eseguito, il brief esclude PR e richiede un solo fork.

### Checklist

1. Sì, riprodotti i quattro difetti sui risultati prima delle correzioni.
2. Sì, dizionari EN e IT allineati e verificati in stampa.
3. Sì, Velenoso e unità in italiano, comprese le distanze frazionarie.
4. Sì, percorsi esistenti con id Foundry e slug. Nessun rilevatore nuovo di talenti.
5. Sì, Radici a 16/18/17, becco a 17/18/17/18.
6. Non applicabile, nessuna nuova opzione situazionale.
7. Sì, dati derivati sulle copie dei Colpi.
8. Sì per i componenti condivisi, verifica visiva esclusa.
9. Sì, una sola Portata e un solo Micidiale, controllati il modulo del Monaco e le alterazioni comuni.
10. Sì, confrontati diff e uscite dei comandi.
11. Sì, fonti e casi limite sopra. Il requisito di apparizione non è oggetto del fix.
12. Sì, controllati discesa e risalita di livello, uscita dalla posizione, sovrapposizione delle due fonti di Portata, forma separata e testo libero. Il giro sui compagni ha riprodotto il problema anche su carta e stampa.
13. Non applicabile, nessuna nuova regola specifica di oggetto o talento.
14. Sì, cercati nomi, slug e identificatori nei test dell’area. Nessuna aspettativa preesistente cambiata.
15. Sì, carta, tiro, critico, finestra di classe e stampa, con controlli su creature e forme.
16. Sì, verificata l’unicità di etichette e chiavi dei tratti. Nessun cambiamento ai salvataggi.

### Non verificato e decisioni richieste

Browser escluso dal brief. Suite completa, audit, banco, build e TypeScript globale riservati alla CI. Nessuna decisione richiesta. Tutte e quattro le voci sono chiuse, B1471 resta libero.

### Candidato strumento

Confrontare automaticamente le etichette degli attacchi di un compagno personalizzato tra finestra, carta e stampa, includendo distanze parametrizzate e un tratto libero. Il solo catalogo ufficiale non faceva emergere B1470.
