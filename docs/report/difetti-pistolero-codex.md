# Difetti del Tiratore · B2020–B2039

Ramo `claude/codex-difetti-pistolero`, base `52f152b5d9655eacd273896330f6a94633b30050`. Nessun commit. T3 fuori lotto, T16 e R1 già in seguito.

## Secondo ritocco su 84116117 · B2037 T13

Con la finestra dei dadi aperta, la pulizia del turno confondeva il consumo per un solo Colpo con una scadenza temporale. `expireTurnStrikeTicks` ora richiede anche `expiresAtTurnEnd`. Firme e nomi esistenti invariati.

### Tutte le voci singleStrike presenti nel ramo

- **Crossbow Crack Shot** (`window`, `crossbow-crack-shot.json`, GG Remastered p. 111, righe 7571–7577). La prima ricarica del round concede gittata e danno al prossimo Colpo con quella balestra, anche nel turno successivo. La spunta resta nella finestra aperta fino al Colpo.
- **Fulminating Shot** (`next-eligible`, `fulminating-shot.json`, GG Remastered p. 141, righe 9897–9902). Il prossimo tiro per colpire con arma da fuoco o balestra deve avvenire entro fine turno. Il tentativo consuma l’effetto anche se manca. Tutti e quattro gli elementi hanno `expiresAtTurnEnd`.

### Verifiche del secondo ritocco

Rosso prima su Tiratore, Guerriero e Ranger al 5° con due balestre a mano. Spunta attivata nei dadi di A +1 poderosa, cambio turno prima del tiro per colpire e tra attacco e danno. In entrambi i casi la gittata rimaneva 70 piedi ma mancava il +2. Controlli anche su B semplice, consumo dopo i danni e scadenza di Colpo Fulminante.

Dopo la correzione, 2d6+2+2 per il Tiratore e 2d6+2 per Guerriero e Ranger. Verdi tutte le 77 prove di `gunslingerStrikes`, `optionalRollStore`, `armedTickSync` e `importCycles`. Verificata la funzione comune chiamata dal turno manuale e dal GM, senza sessione dal vivo. `check:delegato --base 84116117 --no-tsc` verde sui sette file, fixture QA e sei file di test verdi, ESLint senza errori o nuovi avvisi. Vitest con massimo due fork e senza cache. Precaricamento temporaneo nello scratchpad rimosso. `git diff --check` pulito. Nessuna suite completa, build, `tsc -b`, audit o banco.

## Primo ritocco sulla revisione di 04e2e5e0d

Il resoconto originale segue più sotto. Numeri di questa sezione riferiti alla revisione, distinti dai codici T del banco. Tutti i rilievi assegnati sono stati riprodotti in rosso prima delle modifiche.

| Revisione | Prima | Intervento e controlli |
| --- | --- | --- |
| 1–2 · B2020 | La pistola manteneva critico a 19 e sanguinamento della spada. Arco in mischia con una mano libera. | `sharedRunes` filtra una volta per uso prima dei lettori di carta, tiro, critico e stampa. Triggerbrand A +2 poderosa con Keen e Wounding, B semplice, cambio d’uso e riapertura, IT ed EN, Tiratore, Guerriero e Ranger. Rune conservate nell’inventario. Bow Staff e Mikazuki occupano entrambe le mani in mischia, anche su Guerriero e Monaco. Controlli con Triggerbrand e Gun Sword. |
| 3–4 · B2024 | CA 16 anziché 17 con Parata concessa. Fine incontro manteneva la CA del primo turno. | La scelta legge anche i tratti conferiti da Defensive Armaments. Il filtro finale di `applyEncounterEndEffects` eliminava solo la durata `encounter`. Ora copre tutte le durate `turn`. Verificati entrambi i bonus e anche Hunter’s Aim e Incredible Aim, lasciando intatte forma e spunta sconosciuta. |
| 5 · B2037 | Il ricalcolo toglieva la spunta della carta e lasciava 2d6+2. | La spunta della balestra A resta associata al Colpo aperto. Danno 2d6+2+2, gittata 70 piedi poi 60. B resta indipendente. |
| 6–7 · B2029, B2022 | Il mancato lasciava 2d6 al tiro successivo. La Mira manteneva +14. | Colpo Fulminante segue il prossimo attacco idoneo anche cambiando arma. Il ramo di attacco del consumo condiviso riserva i dadi al danno del Colpo. Verificati mancato, chiusura, secondo attacco e fine turno. Mira si spegne con il consumo delle azioni singole. Anche nella stessa finestra l’attacco successivo torna a +10, prima della PAM. |
| 9 · B2024 | Manovra acquisita ma CA invariata. | Pannello e ricalcolo leggono anche la manovra concessa da Slinger’s Readiness. Guerriero e Alchimista riaperti, 7 → 5 → 7. |
| 10 · B2035 | Una sola dose all’ultimo posto. | Il selettore dell’Alchimista e i pulsanti usano il lotto di Fabbricazione. Sette bombe più quattro dosi occupano 8/8 dopo riapertura. Le quantità esplicite restano in unità. |
| 8 · B2033 | Arcane Breadth lasciava 1/1/1. | Una voce nella tabella delle Dedizioni. Spellshot ottiene 2/1/1 all’8° nel calcolo e sulla scheda. Verificato 8 → 7 → 8. |
| Seguiti 1 e 3 · B2037, B2028 | Ricarica a mani vuote trasferibile alla prima balestra. Nome italiano discordante. | Spunta disponibile solo con una balestra in mano. Il ricalcolo elimina l’attivazione se manca la copia scelta. Aggiornata la premessa di `rangeSeguiti`, che prima richiedeva la spunta anche senza armi. Nota e tiro ora usano «Colpo di Energia». |

Fonti lette insieme alle description Foundry e alle regole strutturate. Guns & Gears Remastered, righe 7442–7451, 7552–7577, 7603–7607, 8791–8821, 9819–9821, 9897–9902, 10491–10499 e 11201–11211. GM Core 13825 e 13919. Treasure Vault Remastered 1941–1943 e 1960–1963 per le mani omesse da `meleeUsage`. Player Core 17309–17312 e 17388, Player Core 2 10758. Nessuna discordanza da dirimere. Per Fine incontro vale anche la decisione utente sulla durata.

### Seguiti lasciati aperti su B2035

- **11, preesistente**. Il libro confronta gli ID esatti. La formula della bomba minore non abilita automaticamente i potenziamenti dello stesso oggetto.
- **12, preesistente**. Il selettore delle preparazioni del Tiratore non espone l’elisir della Dedizione dell’Alchimista anche se il calcolo ammette i posti condivisi.
- **Seguito 2**. Il Bombardiere può occupare una scelta di campo con una formula già acquisita tramite Fabbricante di Munizioni. Fuori da questo ritocco.

### Verifiche del ritocco

- Vitest con massimo due fork e `--no-cache`. Prima 4 rossi (1–4), poi 4 (5–7 e 9), poi 4 (10, 8, seguiti 1 e 3). La prova aggiuntiva di Mira nella stessa finestra ha riprodotto il +14 anche dopo la prima correzione.
- 221 prove mirate verdi su 11 file. Dopo la correzione nella stessa finestra, 79 prove verdi in `gunslingerStrikes`, `rangeSeguiti`, `thrownStrike` e `importCycles`, incluse le nove sui cicli. Conteggi parzialmente sovrapposti.
- Guardie pertinenti verdi, 184 prove in `situationalRowNames`, `weaponFlatModifiers`, `weaponNotes`, `italianLiteralPropsScan`, `i18nParity` e `bugRegistryAreas`. Diagnostica TypeScript limitata ai file cambiati senza emissione, nessun errore. `git diff --check` pulito.
- `npm.cmd run check:delegato -- --base 04e2e5e0d --no-tsc --allow …` sui 33 file, senza audit. **ESITO VERDE**, fixture QA e 67 file verdi. ESLint su 30 file, zero errori e nessun nuovo avviso, tre già alla base. Limite dei fork e cache applicati anche al Vitest interno con un precaricamento nello scratchpad, poi eliminato.

Prove sul codice e sui dati della stampa. Nessuna verifica manuale in browser o su carta. Nessuna suite completa, build, `tsc -b`, audit o banco. Nessun git add o commit nel ritocco.


## Esito

Intervenuto sulle 20 voci assegnate. Rimangono manuali in particolare la somma dei due tiri T17 prima delle resistenze e il consumo con le conseguenze del fallimento T11. Per A1 distinguere le due offerte interpretative dal requisito esplicitamente sostituito. `check:delegato` verde. Unico giro delle guardie rosso, tre rilievi corretti, due controlli ripetuti direttamente e il terzo verificato sul comportamento di T7. Nessun commit.

## Matrice prima delle prove

Ogni riga è un obiettivo di prova. Gli esiti effettivi sono riportati sotto. IT ed EN, prima senza rune, poi con +1 e Poderosa dove pertinenti. Confrontare ID Foundry e slug dopo la riapertura. La discesa sospende gli effetti e la risalita recupera le scelte.

| Percorso | Mani e cambio | Livelli di andata e ritorno | Riscontro |
|---|---|---|---|
| T1 T2 T4 | Triggerbrand e pistola, spada e ritorno, poi Archibugio a due mani, balestra e ripetizione | 1, 5, 6, 13 | carta, attacco, dadi, gruppo, critico e stampa, For +0/+2 |
| T14 T17 | pistola A e balestra B, invertire la precisione, riporre B | 4, 5, 13 | separare le due precisioni, confrontare con stampa e Colpo ordinario |
| T5 T6 T7 T8 | pistola, arma con Parata, balestra e arma estranea | 1, 6, 9, 12, 15 | CA, danno a segno, fallimento, critico e persistente, esclusione dei doppioni |
| T9 A3 | stessa coppia e cambio d’elemento | 1, 6, 12, 18 | una scelta per fonte e per Colpo, danni con e senza runa |
| T11 T12 T13 T18 | pistola e balestra, poi due balestre identiche, una sola ricaricata | 1, 2, 4, 5 | attacco, incremento, danno e persistente, senza spunte residue sull’altra copia |
| A1 B1 | cambio via o metodologia, Dedizione automatica e assente | posto 1, 2, 4, 6, 20 | piano e selettore, vincoli originali residui e alternative |
| T10 T15 L1 | cambio abilità, riapertura con scelte salvate | 1, 7 | piano, risorsa e Panoramica IT/EN |

## Regole e fonti

- **B2035 T10**. GG 111–112, PC2 174. «4 + half your level (rounded up)», «four 1st-level types of common or uncommon alchemical ammunition or bombs», «in batches of 4». Quattro scelte aggiuntive distinte nel piano, dose di polvere nera automatica, lettura del libro attivo senza cancellare formule al cambio livello. Restano separati i posti di Alchemical Crafting. Le dosi e le munizioni alchemiche conosciute costano un posto per quattro pezzi, le bombe un posto ciascuna. Le formule delle singole cartucce si possono aggiungere dal libro. Il tetto è unico anche con l’Alchimista. Verificati 5 posti al 1°, 8 al 7°, 20 dosi in 5 preparazioni e ritorno a 16 in 4, nessun accesso all’elisir per il solo Tiratore.
- **B2036 T11**. GG 112–113, «an alchemical bomb worn or in one hand», «1d6 persistent damage of the same type as the bomb». Una scelta per arma fra bombe indossate, impugnate o preparate (per queste ultime il giocatore conferma di averle a portata). Tipo del danno e pulsante persistente corrispondente, 1/2/3d6 secondo il livello della bomba. Il testo dei requisiti include la balestra, il corpo nomina solo l’arma da fuoco. Ho seguito i requisiti. Consumo della bomba, 1d6 al tiratore e inceppamento sul fallimento restano manuali.
- **B2037 T13**. GG 111, «your next Strike with that weapon». La spunta situazionale seleziona la prima balestra in mano e consente di cambiarla. Con due identiche, A poderosa 70 piedi e +2, B semplice 60 e nessuna spunta. Scegliendo B i valori passano a 60 e 70 con +1 su B. Il Colpo con l’altra arma non consuma l’attivazione. Il consumo avviene aprendo il tiro con la copia scelta, come per gli altri effetti del prossimo Colpo. Il giocatore identifica la prima ricarica del round. R1 escluso.
- **B2038 T15**. GG 109, «choose Deception or Intimidation». La Panoramica legge la scelta effettiva, in sua assenza invita a scegliere. Verificati i nomi e le abilità in inglese per le sei vie.
- **B2039 L1**. GG 105, «or snap of the cable and telltale thunk of your crossbow». Introduzione riscritta in entrambe le lingue con riferimento anche alla balestra. Titolo, descrizione e schede delle vie rispettano la lingua.

- **B2033 A1**. GG 140–141, DM 288–289, [PC 215](https://2e.aonprd.com/Rules.aspx?ID=2130), [Detective palatino](https://2e.aonprd.com/Archetypes.aspx?ID=306). Spellshot Dedication vale espressamente per Basic Wizard Spellcasting. Per Basic Arcana e Cast Out ho interpretato l’offerta aggiuntiva come alternativa alla sola Dedizione dell’archetipo di provenienza, come nel controllo delle Dedizioni mancanti. Il testo generale non lo esplicita. Restano grado, livello dell’offerta, talenti precedenti e requisiti estranei. Prove anche negli slot archetipo.
- **B2034 B1**. GG 109, 114–117, Impossible Lands 108–109 e PC2 107–112. Verificati i testi dei prerequisiti dei talenti nel JSON. Il controllo comune risolve il nome della via o della metodologia tra le specializzazioni e accetta le alternative espresse con “or”. Provati 54 incroci sulle vie e 45 sulle metodologie, oltre alle Dedizioni su altre classi.

### Azioni · B2024–B2032

`gunslingerStrikes.test.ts` ha riprodotto nove rossi e poi 13/13 verdi. Le scelte per bersaglio, carica, esito esterno e frequenza sono dichiarazioni del giocatore.

- B2024 T5. GG 110 e [AoN, Avanguardia](https://2e.aonprd.com/Ways.aspx). «until the end of your first turn» nell'azione, a differenza dell'effetto abbreviato. `livingFortification` offre +1 o +2 secondo le armi impugnate, due alternative se diverse. CA di circostanza nel ricalcolo, scadenza a fine turno. Il Crescent Cross inizialmente considerato è del gruppo arco. Usata la Gauntlet Bow, balestra con Parata.
- B2025 T6. GG 110, «an extra die of weapon damage» e «persistent bleed damage equal to the amount of precision damage». Un dado facoltativo contro Impreparato, con Fatale, e pulsante separato 2d6 o 3d6.
- B2026 T7. GG 117, «one die of damage plus any damage from your weapon specialization». `fullOnMiss` e `onFailureOnly` nel tiro, escluso il toggle generico. Nessun dado accessorio in 1d6+3.
- B2027 T8. GG 114, «Both you and the opponent gain a +2 status bonus to damage rolls with Strikes made against each other.» Spunta sul proprio danno, +3/+4 secondo l'abilità usata, alternative se diverse. Il GM gestisce l'altro lato della sfida e l'immunità.
- B2028 T9. GG 140, «You choose which damage type to deal as part of making each Strike.» Gruppo esclusivo per arma. Nessun contatore dei tre Colpi.
- B2029 A3. GG 141, «Choose acid, cold, electricity, or fire.» Gruppo indipendente, progressione di 1/2/3d6 al 6°/12°/18°.
- B2030 T12. GG 112, «with the same weapon since the start of your last turn». +1 di circostanza ad Aiutare.
- B2031 T18. GG 111, «If the target chooses not to duck» +1 di circostanza sul tiro per colpire.
- B2032 T17. GG 113, «You add any precision damage, only once, to the attack of your choice.» Spunta sul Colpo da cui togliere il contributo di Precisione del Tiratore, dado o fisso. I due tiri restano separati. Somma prima delle resistenze e altre fonti facoltative di precisione sono a carico del giocatore.

### Armi · B2020–B2023

- B2020 T1, Impossible Lands 108–109 e Guns & Gears Remastered (GG) 106. «a wielder can transform it between ranged and melee modes as an Interact action» e «you use your proficiency with firearms and crossbows for attacks made with the melee configuration». `pf2e-loader` conserva `meleeUsage`, `wieldedWeapons` proietta il profilo e `weaponFamiliarity` porta il grado al Colpo. `WeaponsPanel` e `weaponInventory` cambiano solo la presa della copia. In prova Triggerbrand, due copie e riapertura, anche Guerriero e Monaco. La trasformazione è guidata dai dati, non ho verificato individualmente le altre combinazioni o gli effetti speciali delle armi uniche.
- B2021 T2, GG 107. «You gain access to the critical specialization effects for firearms and crossbows.» `grantedCritSpec` verifica il privilegio raggiunto. Valido anche per le due armi a ripetizione, dal 5°, escluso il pugnale.
- B2022 T4, GG tratto Contraccolpo (txt 10491–10499), 114 e 182. «If you're using a kickback firearm, you don't take the normal circumstance penalty on this Strike» e Treppiede «you don't take the -2 penalty». `pf2e-math` aggiunge 1 al danno e include −2 nel confronto delle penalità di circostanza con For inferiore a +2. Stabilizzazione dichiarata sulla singola carta, come la presa. Mira del Cecchino conserva il suo +2. Provati anche Guerriero e Ranger. Non modellati accessori speciali come Large Bore Modifications.
- B2023 T14, GG 106. «an extra 1d4 precision damage on Strikes using non-repeating firearms». `classFeatureStrikes` identifica il dado anche dopo il passaggio a d6. Stessa formula per il bersaglio normale.

I quattro casi di `gunslingerStrikes.test.ts` sono passati dopo un primo rosso di tutti e quattro. Nella verifica successiva ho tenuto conto del modificatore di Forza del Guerriero e degli spazi nella formula.

## File e comportamento

- Armi e inventario in `pf2e-loader`, `character`, `wieldedWeapons`, `weaponInventory`, `WeaponsPanel`, `weaponFamiliarity`, `grantedCritSpec`, `pf2e-math` e `damageBreakdown`.
- Colpi in `classFeatureStrikes`, `classAbilityProgressions`, `gunslingerStrikeModifiers`, `ownStrikeTickFeats`, `weaponOptionalModifiers`, `GlobalDiceDisplay`, `gunslingerDeeds`, `recalcModifiers`, `crossbowCrackShot`, `strikeTraitSpend`, `weaponRange`, `situationalDuration`, `situationalEffects`, `situationalToggles` e `SituationalEffectsPanel`.
- Piano e preparativi in `prereqValidator`, `featPlanChoices`, `alchemicalCraftingFormulas`, `alchemistQuickAlchemy`, `craftingFormulaBook`, `craftingSlots` e `CraftingPanel`. Lingue in `GunslingerModal`, `en.ts` e `it.ts`.
- Prove in `gunslingerOffers.test.ts`, `gunslingerStrikes.test.ts`, `munitionsCrafter.test.ts`, `CraftingPanel.test.tsx` e `GunslingerModal.test.tsx`. Mappa e registro aggiornati. Nessun CSS toccato.

### Altri lettori controllati

`getEquippedStrikeItems` → `getStrikeLine` e `getStrikeRows` per carta e stampa, `buildWeaponStrikeViews` per finestra e gittata. Il dado di precisione segue `extraTypedDice`, il valore fisso passa da `labelTypedDamage` e `formatTypedDamageNote`. Controllati anche `optionalRollStore`, `OptionalModifierTicks`, `PersistentStrikeButtons`, i titoli del tiro normale e critico, il ramo da fallimento, `getAC`, fine turno, `getSlotFeats`, `checkSlotFeatPrerequisites`, libro e slot di Dedizione. `SheetTabContent` e `DesktopCharacterLayout` usano gli stessi pannelli anche nel percorso telefono. La stampa statica non simula esiti, bersagli, spunte del singolo tiro o consumo di risorse.

## Test visti rossi prima del fix

| File e prova | Rosso osservato |
|---|---|
| `gunslingerStrikes.test.ts` › T1 melee usage, T2 mastery, T4 kickback, T14 names the precision die | Profilo a distanza, critico assente, nessuna penalità e dado classificato come danno dell’arma. |
| Stesso file › T5 chosen weapon, T6 Vital Shot, T7 Flesh Wound, T8 challenge | Mancano alternative di CA, dado e persistente, danno da fallimento e bonus alla sfida. |
| Stesso file › T9 Energy Shot, A3 Fulminating Shot, T12/T18 Fake Out e Cover Fire, T17 Paired Shots | Quattro tipi sommabili, dado mancante, due bonus assenti e nessuna esclusione della precisione. Secondo rosso T17 sull’etichetta +2 o +4 rimasta dopo l’esclusione. |
| Stesso file › T11 uses bomb level, T13 only the reloaded crossbow | Persistente assente con tutte e tre le bombe. La seconda balestra sale a 70 e riceve +1 anche cambiando arma. |
| `gunslingerOffers.test.ts` › A1 Spellshot, A1 the same route, B1 compares each feat, a chosen way, reads the same legacy choices | Dedizione del Mago o dell’Esorcista richiesta, via o metodologia sbagliata ammessa, due vecchi formati validi respinti. La Dedizione del Mago ordinaria è un controllo già verde. |
| `munitionsCrafter.test.ts` › T10 four additional formulas, advanced alchemy | Zero scelte, 4 invece di 5 e 8, nessuna dose, elisir ammesso e 14 posti invece di 5. |
| `CraftingPanel.test.tsx` › T10 prepares powder | Nessun contatore in entrambe le lingue prima di collegare la scheda. |
| `GunslingerModal.test.tsx` › T15 shows the actual learned skill, L1/T15 introduces both weapon families | Due volte Intimidazione, introduzione errata e nome della via in italiano nella resa EN. |

`CraftingPanel.test.tsx` › T10 offers the physical formula book ha mostrato anche la mancanza del pulsante per ottenere la copia fisica. Aggiunto lo stesso gesto usato dall’Alchimista, senza inserimento automatico durante il ricalcolo. La verifica aggiuntiva della progressione T11 ha rilevato una soglia 0 fuori intervallo eseguendo direttamente `validateProgressions()`. Ora parte da 1 e applica il primo valore anche alle bombe di livello 0. La prova di catalogo e il confronto con scudo alzato sono controlli di estensione aggiunti dopo i rossi principali.

### Catalogo delle armi per T1 e T4

`gunslingerStrikes.test.ts` › T1/T4 projects both usages and a removable support controlla il profilo secondario e il ritorno al primo, e confronta il tiro per colpire in stampa con e senza supporto per il tratto `kickback`. Le 27 configurazioni e le 22 armi con Contraccolpo si sovrappongono in 7 casi. La tabella usa i campi del JSON, letti insieme alle descrizioni. La regola comune per il cambio è «transform it between ranged and melee modes as an Interact action» (Triggerbrand), per il supporto «unless a tripod or other stand is used to stabilize it» (Arquebus). I testi delle singole armi spesso non specificano il dado o la penalità. Non ho aggiunto regole per i poteri individuali. Per esempio Wrecker richiede che l’arma sia carica, la verifica resta al giocatore. Per Fulmination Fang e Nightmare’s Lament la descrizione nomina rispettivamente Gun Sword e Rapier Pistol ma il profilo secondario Foundry è di coltello. Il lettore riproduce il dato, senza introdurre errata sulle armi uniche.

| Oggetto | File JSON | Gruppo, dado e tipo in mischia | Contraccolpo |
|---|---|---|---|
| Animate Dreamer | `animate-dreamer` | — | Sì |
| Arquebus | `arquebus` | — | Sì |
| Axe Musket | `axe-musket` | axe d8 slashing | — |
| Barricade Buster | `barricade-buster` | — | Sì |
| Black Powder Knuckle Dusters | `black-powder-knuckle-dusters` | brawling d4 bludgeoning | — |
| Blade of Fallen Stars | `blade-of-fallen-stars` | sword d8 slashing | Sì |
| Bow Staff | `bow-staff` | club d6 bludgeoning | — |
| Cane Pistol | `cane-pistol` | club d6 bludgeoning | — |
| Crescent Cross | `crescent-cross` | knife d4 slashing | — |
| Dagger Pistol | `dagger-pistol` | knife d4 piercing | — |
| Dwarven Scattergun | `dwarven-scattergun` | — | Sì |
| Explosive Dogslicer | `explosive-dogslicer` | sword d6 slashing | — |
| Fulmination Fang | `fulmination-fang` | knife d4 piercing | Sì |
| Ghosthand's Comet | `ghosthands-comet` | — | Sì |
| Gnome Amalgam Musket | `gnome-amalgam-musket` | hammer d8 bludgeoning | — |
| Gun Sword | `gun-sword` | sword d8 slashing | Sì |
| Hammer Gun | `hammer-gun` | hammer d10 bludgeoning | — |
| Harmona Gun | `harmona-gun` | — | Sì |
| Hex Blaster | `hex-blaster` | — | Sì |
| Jax | `jax` | sword d4 slashing | — |
| Lancer | `lancer` | spear d6 piercing | — |
| Long Air Repeater | `long-air-repeater` | — | Sì |
| Mace Multipistol | `mace-multipistol` | club d6 bludgeoning | — |
| Mikazuki | `mikazuki` | flail d6 bludgeoning | — |
| Mindlance | `mindlance` | — | Sì |
| Nightmare's Lament | `nightmares-lament` | knife d4 piercing | — |
| Obsidian Edge | `obsidian-edge` | sword d8 slashing | Sì |
| Obsidian Edge (Greater) | `obsidian-edge-greater` | sword d8 slashing | Sì |
| Obsidian Edge (Major) | `obsidian-edge-major` | sword d8 slashing | Sì |
| Obsidian Edge (True) | `obsidian-edge-true` | sword d8 slashing | Sì |
| Piercing Wind | `piercing-wind` | sword d6 slashing | — |
| Rapier Pistol | `rapier-pistol` | sword d4 piercing | — |
| Reaper's Grasp | `reapers-grasp` | — | Sì |
| Scarlet Queen | `scarlet-queen` | hammer d8 bludgeoning | — |
| Screech Shooter | `screech-shooter` | — | Sì |
| Screech Shooter (Greater) | `screech-shooter-greater` | — | Sì |
| Screech Shooter (Major) | `screech-shooter-major` | — | Sì |
| Shobhad Longrifle | `shobhad-longrifle` | — | Sì |
| Spike Launcher | `spike-launcher` | — | Sì |
| Three-peaked Tree | `three-peaked-tree` | spear d8 piercing | — |
| Triggerbrand | `triggerbrand` | sword d6 piercing | — |
| Wrecker | `wrecker` | flail d8 bludgeoning | — |

## Checklist

1. **Rossi prima delle correzioni**. Sì per i difetti indicati sopra. Le altre asserzioni di controllo sono dichiarate separatamente.
2. **IT ed EN**. Sì. Prove dirette di Panoramica e preparativi nelle due lingue, stampa italiana, verifica dei nomi dei talenti e delle azioni nei dizionari.
3. **Nomi e unità**. Sì per le stringhe inserite. Le prove numeriche della gittata usano i piedi interni, la carta conserva la conversione esistente.
4. **Identificatori**. Parziale. Provati slug e ID, incluse riapertura e Dedizione. Non ogni combinazione di identificatore e talento singolarmente.
5. **Livello**. Sì. Ritorno delle formule future e del critico di gruppo, soglie di specializzazione e progressioni per dado.
6. **Pannello**. Sì. Scelte di Fortificazione esclusive con effetto sulla CA. La ricarica modifica la gittata della copia scelta. Ferita Superficiale non ha una seconda spunta.
7. **Valori derivati**. Sì. Memorizzati presa, supporto, scelta di ricarica e risposte del piano. Le statistiche e le formule conferite sono derivate a lettura.
8. **Desktop e mobile**. Parziale. Verificato il riuso dei pannelli, manca la prova visiva alle due larghezze.
9. **Doppia applicazione**. Sì nei percorsi provati. Confrontati il lettore generico e `gunslingerStrikeModifiers`, le due fonti elementali di Spellshot e la precisione singola con Colpi Abbinati.
10. **Riscontro del report**. Sì. Confrontati diff, file nuovi e risultati dei test.
11. **Manuali e JSON**. Sì per i casi descritti sopra. Controllati anche durata, alternative di bonus, fallimento e critico. Le interpretazioni di A1 e T11 sono dichiarate.
12. **Giro di critica**. Sì. Trovati nome di abilità non pertinente a parità di grado, nome italiano di Colpo di Energia, etichetta della precisione residua, soglia 0 e formati preesistenti di via e metodologia. Ricontrollata la CA con scudo.
13. **Estensioni**. Vedi catalogo. Il test copre i due meccanismi comuni, non i singoli poteri speciali.
14. **Prove di area**. Sì per i test mirati e i lettori collegati riportati sotto. Nessun test esistente riscritto per cambiare l’atteso.
15. **Lettori**. Vedi elenco sopra. Stampa verificata tramite il modello delle righe, senza produrre un PDF.
16. **Collisioni**. Provate due copie identiche, armi diverse, tipi alternativi per fonte, slot normali e archetipo e riapertura JSON. Nessun intervento sulla sincronizzazione.

## Da ricontrollare nel browser

A 1440 e 375 px in IT ed EN, con un Tiratore nuovo e una scheda riaperta.

1. Via del Triggerbrand, due copie di cui una +1 poderosa. Cambiare modalità, riaprire, confrontare attacco, Accurata, gruppo, dadi e PDF. Ripetere con archibugio, For +0 e +2, pulsante di supporto e Mira del Cecchino.
2. Avanguardia con pistola e Gauntlet Bow, scegliere le due CA alternative, alzare lo scudo e terminare il turno. Cecchino al 9° e 15°, Colpo Vitale e sanguinamento. Al 12° confrontare Ferita Superficiale con fallimento, fallimento critico e successo.
3. Vagabondo con pistola e balestra, escludere la precisione prima su A poi su B. Ricaricare una sola delle due balestre identiche, tirare prima con l’altra. Provare due bombe diverse e controllare titolo del tiro e pulsante persistente.
4. Spellshot al 4° e 6°, scegliere dal piano i talenti del Mago, poi un elemento per ogni fonte. Cambiare via e verificare la disponibilità. Pistolero, scegliere Inganno e poi Intimidazione.
5. Fabbricante di Munizioni, quattro risposte, formulario, preparativi, limite, riposo e cambio di livello. Controllare scorrimento e leggibilità dei pulsanti anche con nomi lunghi.

## Non verificato

Nessuna prova interattiva in browser, PDF reale, sessione GM o sincronizzazione fra dispositivi. Nessun giro del banco, build, suite completa, audit o `tsc -b`. Il conteggio delle azioni e dei bersagli, la carica, la frequenza e l’immunità delle creature restano manuali. Nessun intervento su T3, T16 o R1.

## Decisioni richieste

Nessuna per integrare i percorsi verificati. In revisione tenere distinta l’interpretazione di Basic Arcana e Cast Out dalla sostituzione esplicita per Basic Wizard Spellcasting.

## Comandi eseguiti

- `git show 024e8769d:docs/report/banco-gunslinger-investigator-codex.md`, ricerche mirate nei manuali, descrizioni complete dei JSON di regole e armi, confronto con i lettori e `git diff --check`.
- Prove per file con `node node_modules/vitest/vitest.mjs run --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache --no-file-parallelism`. I gruppi si sovrappongono, quindi non sommare i conteggi.
- Armi, `rangeSeguiti` e `weaponFormulaRules` verdi, 77 prove. Panoramica, `gunslingerPrecision` e `sf2Qa1eTestiIt` verdi, 37 prove. Nel giro di critica `classFeatureStrikes`, `grantedCritSpec`, `alchemistFixes`, `weaponRange`, `weaponInventory`, `gunslingerSimpleFeats.featId` e `importCycles` verdi. Dopo i due rossi residui T17 e B1, 30 file verdi con 1.827 prove passate e 4 saltate nei file di riferimento e descrizioni. Compresi selettore di Dedizione, cambio classe, Esoterica, talenti di archetipo, stampa delle azioni e piano.
- Ripetizione finale su `gunslingerStrikes`, `gunslingerOffers`, `GunslingerModal`, `munitionsCrafter`, `CraftingPanel`, `craftingSlots`, `alchemicalCraftingFormulas`, `craftingFormulaBook`, `featOffers`, `bugRegistryAreas` e `importCycles`. Verdi 143/143 in 61,13 s.
- Diagnostica TypeScript senza emissione sui soli 39 file modificati. Dopo aver incluso nel controllo le dichiarazioni locali di `@3d-dice` nessuna diagnostica. ESLint mirato con `--no-cache`, zero errori e sette avvisi su esportazioni React e `any`.
- Gli script dei controlli finali non inoltrano `--no-cache` e quello del delegato imposta tre processi. Un modulo temporaneo nella cartella di lavoro esterna imposta esclusivamente i parametri Vitest richiesti (uno o due processi, senza cache), invariati elenchi e criteri. `Get-CimInstance` negato dalla sandbox e richiesta di autorizzazione non riuscita. Controllo alternativo con `Get-Process` sui processi Node attivi.

- test:guardie: **rosso in 578 s**. Un solo `npm.cmd run test:guardie -- --skip-audit`. Parte principale in 487 s, 103 file verdi su 106, 6.451 test passati, 3 falliti e 33 saltati. Parte isolata in 91 s, 15/15 verdi. Ho corretto i tre rilievi senza ripetere il comando.
  - `italianLiteralPropsScan.test.ts` ha rilevato il letterale inglese nel confronto di `labelIt`. Ora il testo viene da `traitNameIt` in `damageBreakdown`.
  - `__reference__/referenceCharacters.test.ts` ha trovato +34 anziché +36 per l’archibugio senza stabilizzatore del Tiratore 20. L’atteso precedente diceva che Contraccolpo non cambiava i numeri, in contrasto con GG, tratto Kickback, txt 10491–10499. Aggiornati `__reference__/specs/gunslinger.ts`, `referenceSpec.ts` e `oracle.ts` senza importare il calcolo della scheda. Des +5, competenza 28, potenza +3 e penalità −2 danno +34. Specializzazione +8 e Contraccolpo +1 danno 4d8+9, con 1d6 di precisione separato.
  - `situationalToggleCoverage.audit.test.ts`, incluso dallo script nella parte principale, segnala la sola chiave `flesh-wound|flesh-wound`. Registrato in `KNOWN_MISSING` lo spostamento della spunta sul tiro con la motivazione e la prova T7, come per Mira Mortale. La prova T7 controlla l’assenza del gruppo, i due tiri e il fallimento critico. Non ho rilanciato autonomamente il file di audit.
- Dopo questi interventi, `__reference__/oracle.test.ts`, `__reference__/referenceCharacters.test.ts`, `italianLiteralPropsScan.test.ts`, `gunslingerStrikes.test.ts` e `importCycles.test.ts` verdi, 1.037/1.037 in 53,58 s.

- Diagnostica TypeScript mirata ripetuta su tutti i 43 file TS/TSX, senza errori. `npm.cmd run check:delegato -- --base 52f152b5d9655eacd273896330f6a94633b30050 --no-tsc --allow "<46 percorsi del lotto>"`, senza audit. Nessun residuo, chiavi allineate, dati Foundry intatti, ESLint con zero errori e sette avvisi già presenti alla base, fixture QA verde e 103 file di test verdi. Il controllo esclude i file `*.audit.test.ts`. Esito finale di `check:delegato` riportato qui sotto.

```
ESITO: VERDE
```
