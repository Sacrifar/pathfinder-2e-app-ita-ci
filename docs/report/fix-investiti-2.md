# fix-investiti-2: oggetti investiti, secondo giro

## Esito

Fatto, tutti e sette i punti (il 3 senza il Trovastrada Splendente, motivo nelle Decisioni). Branch `claude/fix-investiti-2` da `origin/lavoro/migliorie-6` (`1973dde7c`); commit `e1dbd60ff` (1-2), `e0225dccc` (3), `3426eb3d7` (6), `b89d933de` e `fd98d1bb7` (4), `ed5d21b6e` (5), `ab8efd485` (7), più i commit del report. `test:guardie` e `check:delegato` non lanciati: il brief li vuole al via del coordinatore, dopo la revisione.

| punto | stato |
|---|---|
| 1. Frequenze nuove (minuto, round, 30 minuti) e riserva di 9 ranghi | fatto |
| 2. «Una volta sola» | fatto |
| 3. Luce del Trovastrada sulle varianti | fatto (non il Splendente: vedi Decisioni) |
| 4. Effetti costanti | fatto (sensi + righe «Costante»; censimento sotto) |
| 5. Pietra dell'eone nel Trovastrada | fatto (menu sul Trovastrada, potere risonante, interferenza, investitura) |
| 6. Testi | fatto (le tre descrizioni c'erano già: vedi sotto) |
| 7. Carapace Litico nella linguetta Forma | fatto (forma scritta a mano, fonte «oggetto», rotore con interruttore) |

## File e comportamento

### Punti 1 e 2: frequenze

- `data/spellGrantingItems.ts`: `ItemFrequency` ha `30min`, `minute`, `round` (periodi brevi: «Disponibile di nuovo» e riposo) e `once` (un uso solo, che il riposo non ridà mai, nemmeno con «è passata una settimana»). `isRestoredByHand` (brevi + `once`) decide il pulsante «Disponibile di nuovo»; `itemFrequencyLabelKey` dà la chiave dell'etichetta (sostituisce la catena di ternari della riga). `ItemSpellUse.rankPool`: una riserva di ranghi al posto dei lanci.
- `data/itemSpells/define.ts`: `CastSpellDef.rankPool`, passato a `spellUses`.
- `data/itemSpells/activationText.ts`: il lettore della guardia legge «once per minute», «once per round», «once every 30 minutes».
- `data/itemSpells/invested.ts`: Piede Esplosivo (Superiore) al minuto, Pietra dell'Eone (Piramide Perlacea) al minuto, Amuleto degli Aluum per round, Filatterio della Fedeltà (Superiore) ogni 30 minuti; Anello dei Desideri Recalcitranti e Sussurro della Prima Menzogna `once`; Anello della Deviazione degli Incantesimi giornaliero con `rankPool: 9`. Le quattro voci a periodo breve escono da `checkedByHand` (il lettore ora concorda) ed entrano in `noRankInText` (il rango non è scritto: il più basso).
- `utils/itemGrantedSpellList.ts`: la riga ha `rankPool: true`, `maxCasts` = 9 e `castsLeft` = ranghi rimasti; `spendItemGrantedSpell(…, ranks)` spende il rango dell'incantesimo deviato e, oltre i ranghi rimasti, non spende niente (il tentativo fallisce e non conta); `restoreItemGrantedSpell` vale anche per `once`; `resetItemGrantedSpellsOnRest` tiene gli usi `once` spesi; `countSpentWeeklyItemUses` non li conta.
- `components/desktop/spells/InnateSpellsTab.tsx`: etichetta del periodo accanto al nome anche per minuto, round, 30 minuti, «Una volta sola» e «9 ranghi di incantesimi al giorno»; «Disponibile di nuovo» anche per `once`; sulla riga con la riserva un menu «rango N» (da 1 a quelli rimasti, massimo 10) che «Lancia» spende.
- `utils/printSpells.ts`, `utils/printSpellPage.ts`: in stampa «1/min», «1/round», «1/30 min», «una volta sola» / «once only», «ranghi/giorno» / «ranks/day» accanto alle caselle.
- `i18n/it.ts`, `en.ts`: 7 chiavi `itemSpell.frequency.*` e `itemSpell.rankPool*`.

Frasi delle description implementate:
- Ring of Spell Turning: «The ring can reflect no more than 9 total ranks of spells per day. If you activate the ring to reflect a spell that would exceed this limit, the attempt fails, but the attempted usage of the ring does not count toward the daily limit.»
- Ring of Recalcitrant Wishes: «Once the wish is cast, the Ring of Recalcitrant Wishes has no powers».
- Whisper of the First Lie: «The vial is emptied and can never be activated again.»
- Blast Foot (Greater), Aeon Stone (Pearlescent Pyramid): «Frequency once per minute»; Aluum Charm: «once per round»; Phylactery of Faithfulness (Greater): «once every 30 minutes».

### Punto 3: Luce del Trovastrada sulle varianti

- `data/itemSpells/invested.ts`: `WAYFINDER_VARIANTS` + `withWayfinderLight`. La riga Luce delle varianti è presa dalla voce del Trovastrada base (rango, frequenza e nota), senza toccarne la riga: se T porta la Luce al rango scritto, le varianti lo seguono. Alle voci già registrate si aggiungono la Luce e la nota del Trovastrada; Bi-Resonant, Chronicler, Fashionable e Homeward, che non lanciavano nulla, diventano voci con la sola Luce. `checkedByHand` ha una voce nuova (`Elemental Wayfinder (Air) → Light`: il lettore trova «Light» dentro «Lightning Bolt»).

Una riga per oggetto (checklist 13), con la frase della description; test: `invested.test.ts` › «%s: ha la riga Luce del Trovastrada base».

| oggetto | frase | prima | dopo |
|---|---|---|---|
| Hummingbird Wayfinder | «In addition to the effects of a Wayfinder» | Occhio Esploratore | + Luce |
| Vanishing Wayfinder | «It has the usual functions of a Wayfinder» | Invisibilità | + Luce |
| Wayfinder of Rescue | «As a standard Wayfinder» | Guarigione | + Luce |
| Elemental Wayfinder (Air) | «In addition to the effects of a Wayfinder» | Fulmine, Atterraggio Dolce | + Luce |
| Elemental Wayfinder (Earth) | idem | Resilienza della Montagna | + Luce |
| Elemental Wayfinder (Fire) | idem | Palla di Fuoco | + Luce |
| Elemental Wayfinder (Water) | idem | Torrente Idraulico | + Luce |
| Bi-Resonant Wayfinder | «works just like a regular Wayfinder» | nessuna riga | Luce |
| Chronicler Wayfinder | «In addition to the effects of a Wayfinder» | nessuna riga | Luce |
| Fashionable Wayfinder | idem | nessuna riga | Luce |
| Homeward Wayfinder | idem | nessuna riga | Luce |
| Shining Wayfinder | «except instead of an activation to cast light» | Guida, Benedire | invariato (test) |
| Archaic Wayfinder | «functions as a compass and acts as a repository for one cantrip» | nessuna riga | invariato (test) |

### Punto 4: effetti costanti

Due modi, secondo dove la scheda li mostra già:
- **sensi** (barra in alto, stampa, con la fonte): `data/itemConstantSenses.ts` (registro nuovo, chiave `_id`) letto da `recalculateSenses` (`utils/recalcMovementSenses.ts`) per gli oggetti investiti e attivi. Solo i sensi senza limiti: Veste degli Occhi → «Vedere l'Invisibile», Vesti Perfezionate → «Visione del Vero».
- **riga «Costante»** negli Innati e in stampa: frequenza nuova `constant` (`ItemFrequency`, helper `constant()` in `invested.ts`). La riga ha «Costante» al posto del contatore, niente «Lancia», niente «Disponibile di nuovo»; la stampa scrive «Costante» senza caselle; la striscia «attacco / CD» degli oggetti non la conta (non si lancia). Si clicca come le altre per il dettaglio dell'incantesimo. Il limite dell'effetto è nella nota della riga.
- `ItemSpellUse.onlyWith` (nuovo): la riga esiste solo se un altro oggetto è investito. Lo usano gli Stivali Elfici superiori (Tracce Svanite solo con un Mantello Elfico, normale o superiore).
- Guardia: `activationText.readCast` legge «constant(ly)» e «continuous(ly)» nella frase che nomina l'incantesimo → `constant` (nessun'altra voce del censimento è cambiata). Maschera Nutrianime e Guscio Dimenticato non hanno la parola: `checkedByHand` con la frase.

Censimento degli oggetti investiti con incantesimi costanti (description Foundry; checklist 13):

| oggetto | frase | esito |
|---|---|---|
| Robe of Eyes (Veste degli Occhi) | «you constantly benefit from the effects of a 2nd-rank See the Unseen» | senso «Vedere l'Invisibile» (fonte: Veste degli Occhi) |
| Perfected Robes (Vesti Perfezionate, artefatto) | «The robes bless you with constant Truesight (+32 counteract bonus)» | senso «Visione del Vero» |
| Third Eye (Terzo Occhio) | «You continuously see magic auras, as a 9th-rank Detect Magic» | riga Costante: Individuazione del Magico (accanto a Vista Verace 1/giorno) |
| Elemental Wayfinder (Water) | «you gain the constant effect of Water Breathing» | riga Costante: Respirare sott'Acqua |
| Forgotten Shell (Guscio Dimenticato) | «While wearing the armor, you gain the benefits of a Veil of Privacy spell» | riga Costante: Velo di Riservatezza |
| Soulfeeding Mask (Maschera Nutrianime) | «see others' souls … within 60 feet, as if under the effects of See the Unseen and Truesight (but only against living or undead creatures)» | due righe Costante, limite nella nota; la CD 36 stampata resta solo su Duplicare il Nemico |
| Boots of Elvenkind (Greater) | «If you're wearing a cloak of elvenkind … constantly grant the effects of Vanishing Tracks (DC 30) in forest environments» | riga Costante solo col Mantello Elfico investito, CD 30, «solo nelle foreste» nella nota |
| Affinity Stones (Pietre d'Affinità, artefatto) | «You are always aware of each other and permanently gain the effects of the Status spell» | **non fatto**: l'effetto è sull'altro portatore (sai come sta), non un senso o un incantesimo che la scheda usa; le pietre non sono nel registro e la guardia non le chiede. Da decidere se serve una riga |
| Pathfinder's Pouch, Bloodknuckles | «constantly under the effects of … Disguise Magic» | escluso (`excluded`): l'effetto è sull'oggetto |
| Barding of the Zephyr | «it gains the effects of Gentle Landing» | escluso: sul compagno |
| Grave Gown (tutte) | Peaceful Rest sul cadavere | escluso: sul cadavere |
| Spotless Spats | «as if by Prestidigitation» ogni 10 minuti | escluso: estetico |

Lettori delle righe controllati: `InnateSpellsTab` (unico disegnatore delle righe degli oggetti, desktop e mobile passano da `SpellsPanel`), stampa (`printSpells`/`printSpellPage`), `effectSuggestions` (suggerisce l'effetto dell'incantesimo anche per una riga costante: va bene, è attivo), `summonSources` (solo evocazioni), `itemBattleForms` (nessuna famiglia di forma tra i costanti), `recalcSpells.processSpellGrantingItems` (gli oggetti del registro per categoria sono `listOnly`: niente incantesimi conosciuti), `showSpellsTab` (la riga basta per mostrare la linguetta anche a chi non incanta: test col Guerriero).

### Punto 5: pietra dell'eone nel Trovastrada

Regole (description del Wayfinder, frasi in `data/wayfinders.ts`): una pietra per Trovastrada; Trovastrada e pietra si investono insieme e «count as only one item toward your investiture limit»; il potere risonante vale solo con la pietra investita in un Trovastrada investito; più di un Trovastrada con una pietra investita: nessun beneficio da nessuno. Trovastrada Birisonante: due posti senza interferenza fra loro, «count as two items». Trovastrada Arcaico: tiene una pietra e conta per il limite. Trovatrovastrada: non tiene pietre. Trovastrada Razmiri: falso (non investito, nessun posto nel testo), escluso.

- `data/wayfinders.ts` (nuovo, foglia senza import): ospiti con il numero di posti (base, le 11 varianti, Splendente, Arcaico = 1; Birisonante = 2).
- `utils/wayfinderSlots.ts` (nuovo): `stonesIn` (le prime pietre dell'inventario che puntano all'ospite, quanti i posti), `wayfinderOf`, `resonatingWayfinders`, `resonanceOf` (`not-slotted` / `no-room` / `not-invested` / `interference` / `active`), `setWayfinderStone`. Il legame sta sulla pietra in `EquippedItem.affixedTo` (lo stesso campo dei cuori incantati: `spellheartAffix.ts` lo legge solo per i cuori, quindi niente campo nuovo, niente migrazione; commento del campo aggiornato in `types/character.ts`).
- Marcatore per incantesimo `ItemSpellUse.resonant` (`CastSpellDef.resonant`; `resonant()` di `invested.ts` lo mette; `spellGrantingItemsFixed.ts` ha `resonant: [...]`). Classificazione dalla frase «The resonant power allows you to cast …» di ogni pietra:

| pietra | risonante (serve il Trovastrada) | resta senza Trovastrada |
|---|---|---|
| tutte le `resonant()` (Clear Quartz, Crescent, Cymophane, Delaying, Envisioning, Formulating, Mottled, Nourishing, Pink Rhomboid, Preserving, Repairing, Smoothing, Sprouting, Azure Briolette, Pearlescent Pyramid) | il loro incantesimo | — |
| Amber Sphere | Maschera del Terrore («The resonant power … grants you a special activation») | — |
| Lavender and Green Ellipsoid | Individuazione del Magico, Leggere l'Aura | Dissolvi Magia (reazione della pietra) |
| Pale Lavender Ellipsoid | Leggere l'Aura | Dissolvi Magia |
| Polished Pebble, Gold Nodule, Black Pearl | Unto, Tradurre, Trasmissione | — |
| Dusty Rose Prism, Agate Ellipsoid | — (il potere risonante migliora l'incantesimo) | Scudo, Augurio |
| Rainbow Prism, Western Star | — | Travestimento Illusorio |

- Filtro nei due percorsi: `getItemGrantedSpellEntries` (righe degli Innati, stampa, forme, effetti suggeriti) e `recalcSpells.processSpellGrantingItems` (le pietre «Fixed» non sono `listOnly`: Unto, Tradurre, Trasmissione, Leggere l'Aura entrano fra i conosciuti solo dal Trovastrada, ed escono quando la pietra esce).
- Investitura: `countInvestedItems` (`grantedItemsActive.ts`, unica funzione che conta: barra dell'inventario e limite) toglie 1 per ogni Trovastrada investito con almeno una pietra investita nei posti (1+1 = 1, Birisonante 1+2 = 2). `InvestToggleLogic` conta dopo il cambio: al limite di 10 la pietra si investe ancora se va nel Trovastrada investito.
- UI: `components/desktop/gear/WayfinderStoneSelect.tsx`, nelle opzioni dell'oggetto dell'inventario (`GearPanel`, sotto «Opzioni incantesimi») di ogni Trovastrada: un menu per posto («Pietra dell'eone incastonata», due menu «posto 1/2» per il Birisonante) con le pietre dell'inventario (accanto: «in un altro Trovastrada», «non investita»); sotto la pietra scelta lo stato (attivo, da investire, interferenza); una riga che spiega la regola. Scegliere ricalcola la scheda.
- Test e fixture cambiati per regola: `invested.test.ts` (Mezzaluna + Quarzo: senza Trovastrada niente righe, nel Birisonante le due righe), `itemSpells.spellhearts.test.ts` (Ellissoide Lavanda Pallido: senza Trovastrada solo Dissolvi Magia). La fixture `O3S2-mago-risorse-L10` (Briolette Azzurra senza Trovastrada) non cambia: la sua ricetta e il suo `check` non leggono la riga della pietra, solo le attivazioni.

### Punto 7: Carapace Litico del Mantello Monolito

Foundry non ha un effetto per questa attivazione (il JSON del mantello ha `rules: []`), quindi la forma è scritta a mano nello stesso formato di un effetto Foundry con la regola `BattleForm` e letta dallo stesso parser.

- `data/itemBattleFormDefs.ts` (nuovo, foglia): due forme, «Lithic Carapace» (mantello, livello 17) e «Greater Lithic Carapace» (Superiore, livello 20). Due famiglie senza parentesi: con «(Greater)» come variante, il mantello normale avrebbe offerto anche la Superiore (`itemGrantCovers` senza varianti copre tutta la famiglia).
- `data/battleForms.ts`: la costruzione di una forma è ora `toDef` (comune). `getItemBattleForms()` legge le forme degli oggetti e le tiene **fuori da `getBattleForms()`**, perché gli audit (`compagniFormeLib`, `k16`) confrontano quel catalogo con i testi degli incantesimi. `getBattleFormById` e `getBattleFormsByFamily` cercano anche lì. `BattleFormSource` ha anche `'item'`. Due campi nuovi, usati solo da queste forme: `toggles` (velocità accese a mano) e `noteKeys` (righe di avviso proprie). `NAME_IT`: «Carapace Litico», «Carapace Litico Superiore».
- `utils/itemBattleForms.ts`: `ITEM_ACTIVATION_FORMS` (`_id` → famiglia). `getItemFormGrants` dà la concessione per il mantello investito e attivo (non personalizzato). La forma è al proprio rango, `oncePerDay`, `spellId` vuoto (non si lancia niente; `consumed` è falso, quindi `spendItemGrantedSpell` non viene mai chiamato).
- `utils/battleFormTab.ts`:
  - `getBattleFormFamilyOptions` scorre anche le forme degli oggetti; l'elenco di ripiego (`fallbackAll`, per chi non ha fonti) no;
  - `getBattleFormFrequency` per la fonte `'item'` risponde «una volta al giorno» quando la concessione è `oncePerDay`. È un promemoria senza contatore, come per i talenti;
  - `STRIKE_NAME_IT`: `crystal-shard` = «Scheggia di Cristallo».
- `components/desktop/BattleFormTab.tsx`:
  - sotto le velocità, un interruttore per ogni `toggle` («Rotore attivo (Attivare il Rotore, 1 azione): volo 12 m; aura di 1,5 m, 4d10 taglienti con TS base su Tempra CD 35…»). Acceso, aggiunge il volo alle velocità. Usa gli stessi interruttori dei dadi extra (`switchState`), quindi a ogni nuova attivazione riparte spento: il rotore si accende con un'azione durante il minuto;
  - le `noteKeys` diventano righe tra gli avvisi: «Puoi parlare normalmente e lanciare incantesimi; per Lanciare un Incantesimo con il tratto Manipolare devi prima superare una prova semplice con CD 5…».
- `data/itemSpells/invested.ts`: la nota del mantello ora dice «il Carapace Litico è nella linguetta Forma» (prima: «è una forma da battaglia, non un incantesimo»).
- `i18n`: `battleForm.toggle.rotor`, `battleForm.warn.lithicCarapaceCasting` (EN e IT).

Dati (description di `monolith-mantle.json` e `monolith-mantle-greater.json`, frasi copiate):

| campo | frase | mantello | Superiore |
|---|---|---|---|
| azioni, frequenza | «Activate—Lithic Carapace 3 (concentrate, polymorph) Frequency once per day» | 3 azioni, 1/giorno | uguale |
| durata | «lasts for 1 minute or until you Dismiss the effect» | 1 minuto | uguale |
| taglia, tratto | «Large battle form»; «you gain the construct trait» | Grande, costrutto | uguale |
| CA | «AC = 20 + your level. Ignore your armor's check penalty and Speed reduction» | 20 + livello | uguale |
| PF temporanei | «30 temporary Hit Points» / «50 temporary Hit Points» | 30 | 50 |
| Velocità | «Speed 30 feet, fly 40 feet (when rotor is active)» / «fly 50 feet» | 9 m, volo 12 m col rotore | 9 m, volo 15 m col rotore |
| sensi | «Tremorsense 60 feet» | percezione tellurica 18 m (impreciso) | uguale |
| mani, lancio | «You have hands … speak normally. You can cast spells … DC 5 flat check» | `hasHands`, `canCast` + avviso | uguale |
| attacco, danno | «Your attack modifier is +27 and your damage bonus is +17» / «+29» | +27, +17 | +29, +17 |
| artiglio | «claw (magical, reach 10 feet), Damage 4d10 slashing» / «5d10» | 4d10+17 taglienti, portata 3 m | 5d10+17 |
| scheggia | «crystal shard (earth, magical, range increment 100 feet), Damage 3d8 piercing» / «4d8» | 3d8+17 perforanti, incremento 30 m | 4d8+17 |
| proprio se più alto | «If your corresponding unarmed attack modifier or damage bonus is higher, you can use it instead» | `ownIfHigher` di default delle forme | uguale |

Rango: 9 per il mantello e 10 per il Superiore (metà del livello dell'oggetto, arrotondata per eccesso). La linguetta lo mostra come «Rango 9».

### Punto 6: testi

- `data/i18n/equipment.it.json`: «Orientatore» → «Trovastrada» in tutti e cinque i nomi che lo avevano (Arcaico, Birisonante, alla Moda, del Ritorno, del Colibrì) e nelle loro descrizioni (più quella del Trovatrovastrada, che diceva «il orientatore»); «I trovastrada …» al plurale (invariabile), «il / del / un trovastrada». Attivazione del Terzo Occhio: «Vista Vera» → «Vista Verace», come l'incantesimo.
- `data/itemSpells/invested.ts`: la nota italiana del Terzo Occhio comincia con «Vista Verace (2 azioni)», ora che i due nomi coincidono; la Protezione del Pozzo dice «il contratto lancia Manto Diabolico».
- Fungal Armor, Highhelm Stronghold Plate, Prismatic Plate: le descrizioni italiane **esistono già** in `data/i18n/equipment-combat.it.json` (righe dei loro `_id`: `TJsmB2aHk9Yogqup`, `SMruq5revpHcKDdt`, `630xJ5zceXFXiTi2`); il report di prima aveva cercato solo in `equipment.it.json`. Quella della Piastra Prismatica aveva «dawnsilver» in inglese e «pettorale»: ora «corazza di argento dell'alba +2 resiliente d'inganno» (Breastplate = Corazza, Dawnsilver = Argento dell'Alba, Glamered = Inganno come in `armorRunes.ts`) e «1.600 mo di argento dell'alba».
- Diabolical Mantle: il nome italiano c'è già, `spellTranslations['Diabolical Mantle'] = 'Manto Diabolico'` in `data/translations.ts` (come Manto di Legno, Manto del Cuore Gelato): usato nella nota.

## Comandi eseguiti (con risultato)

- `npx vitest run` (tutti con `--poolOptions.forks.maxForks=2`), area dei punti 1-2: 17 file (registro, censimento, frequenze, righe DOM, `SpellsPanel.innateSources`, riposo, bacchette, bastoni, forme), 266 verdi.
- `printSpellPage.test.ts`, `printSpells.test.ts`: 62 verdi.
- `npx tsc -b`: pulito. `eslint` sui file toccati: pulito.
- Punto 4: area delle frequenze, del censimento, delle righe DOM e della stampa, verde (numeri nella sezione del punto 4 e nei commit).
- Punto 5: `wayfinderSlots.test.ts` 10 verdi; area (`components/desktop/gear`, `itemSpells*`, censimento, `spellGrantingItemsFixed`, `components/desktop/spells`, `InvestToggle*`, `grantedItems*`, fixture O3S2): 56 file, 608 verdi; `importCycles`, `chunkCycles`, `startupClosure`: 3 file, 23 verdi.
- Punto 7: `BattleFormTab*`, `SituationalBattleForm`, `utils/battleForm*`, `itemBattleForms*`, `data/battleForm*`, censimento delle forme, `itemSpells`, cicli di import: 37 file, 499 verdi. `src/i18n` (parità, glossario, «prova semplice», metri): 25 file, 175 verdi dopo due correzioni («prova secca» → «prova semplice», «tratto manipolazione» → «tratto Manipolare»).
- Checklist 14, tutti i test che nominano gli oggetti e le funzioni toccate (grep di `Monolith Mantle|Wayfinder|Aeon Stone|countInvestedItems|toggleItemInvestment|getItemFormGrants|getBattleFormById|getBattleFormsByFamily|affixedTo`, più spells, stampa e sensi): 87 file, 1247 verdi.
- `npx tsc --noEmit -p tsconfig.json`: pulito dopo i punti 5 e 7. `eslint` sui file toccati: pulito.
- Controlli completi, al via del coordinatore, sulla punta `0bfd85028`: base unita fino a `d31de5b83`, con la correzione della stampa degli investiti.
  - `npx tsc -b`: 0 errori.
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6`: **verde**, ma alla seconda corsa.
    - **Prima corsa, rossa** su un controllo solo: `qaFixtures.test.ts`, casi SC1 e SC3, effetti suggeriti degli scudi.
    - **Causa:** il blob dei dati di gioco generati era vecchio, rimasto da prima delle unioni.
    - **Verifiche:** sulla base, in un worktree temporaneo con i dati rigenerati, gli stessi casi erano verdi. Qui, rigenerato il blob con `node scripts/generate-pf2e-data.mjs`, sono verdi anche loro.
    - **Seconda corsa, completa: verde.** tsc 0 errori, eslint 0 problemi su 42 file, fixture QA verdi, 37 file di test cambiati verdi, i18n allineato, `src/data/pf2e/` intatto.
  - `npm run test:guardie` (con l'audit): **tutto verde** in 540 s.
    - Corsa principale: 94 file, 5338 test (32 saltati).
    - Altre corse: 13 file e 185 test; poi 3 file e 14 test due volte; isolati verdi in 102 s.
- Correzione B1 del ricontrollo: `printInventory.getInventoryGroups` conta gli investiti con `countInvestedItems`, come lo schermo. Il nuovo test di `printInventory.test.ts` (un Trovastrada con la sua pietra conta 1) l'ho visto rosso prima del fix: «expected 2 to be 1».

## Checklist

1. **Test rosso prima del fix**: sì. I punti 1, 2 e 4 sono in «Test visti rossi». I test dei punti 5 e 7 sono stati scritti dopo il codice: li ho visti rossi spegnendo per un momento le quattro righe che li fanno passare (10 rossi su 19, elenco sotto), poi le righe sono state rimesse.
2. **Stringhe in entrambe le lingue**: sì. `wayfinder.*` (13 chiavi), `battleForm.toggle.rotor`, `battleForm.warn.lithicCarapaceCasting` e le chiavi dei punti 1-4 sono in `en.ts` e `it.ts`. Le righe italiane sono provate dai test DOM (menu della pietra, linguetta Forma).
3. **Nomi inglesi nell'interfaccia italiana**: sì. Forma, Colpo, stato della pietra e interruttore sono in italiano (Scheggia di Cristallo è in `STRIKE_NAME_IT`); le distanze sono in metri (`formatDistance`: volo 12 m, aura 1,5 m).
4. **Slug e `_id`**: sì. I registri nuovi (`WAYFINDER_SLOTS`, `ITEM_ACTIVATION_FORMS`, `ITEM_CONSTANT_SENSES`) sono per `_id` Foundry di oggetto: l'inventario salva sempre quello, gli slug dei talenti qui non entrano.
5. **Livello**: n.a. Nessun effetto dipende dal livello oltre alla CA della forma (20 + livello, provata a 17 e a 20).
6. **Righe inerti nel pannello situazionale**: n.a., il pannello situazionale non è toccato. L'interruttore del rotore sta nella linguetta Forma e cambia davvero le velocità mostrate (test).
7. **Dati calcolati non salvati nell'inventario**: sì. L'unico campo salvato è `affixedTo` sulla pietra (una scelta del giocatore, non un valore derivato); stato di risonanza e conteggio si calcolano ogni volta.
8. **Desktop e mobile**: sì. Il menu della pietra sta in `GearPanel`, l'unico posto dove è montato `SpellGrantingConfig` (grep), e il mobile usa lo stesso pannello. La linguetta Forma è la stessa `BattleFormTab`. Le schermate sono in «Da ricontrollare nel browser» a 1440 e 375.
9. **Doppia applicazione**: sì. `affixedTo` lo legge anche `spellheartAffix.ts`, ma solo per i cuori incantati (`affixRuleOf`): una pietra con `affixedTo` non è un cuore. Il conteggio dell'investitura è solo in `countInvestedItems`, che usano sia la barra sia il limite.
10. **Il report dice quello che fa il codice**: sì. Conteggi e file vengono da grep e dai test; i tagli sono in Decisioni e in «Non verificato».
11. **Regola dal manuale**: in parte. Le frasi delle description Foundry sono copiate nelle sezioni dei punti (Wayfinder, pietre, mantello). Il Mantello Monolito non è nei manuali .txt (grep di «Monolith Mantle» senza risultati), quindi resta solo la description. Per il Trovastrada le frasi sono quelle della description, senza pagina del libro.
12. **Advisor**: sì, quattro consultazioni (sotto), l'ultima con questa checklist prima di dichiarare finito.
13. **Estensione ad altri oggetti**: sì. Ci sono una riga per oggetto per la Luce del Trovastrada (punto 3), una per gli effetti costanti (punto 4), una per pietra risonante (punto 5) e una per Trovastrada con i posti (`data/wayfinders.ts`).
14. **Test di tutta l'area**: sì, 87 file e 1247 test. Due test aggiornati per regola (`invested.test.ts`, `itemSpells.spellhearts.test.ts`, punto 5) e uno nel punto 4 (`invested.test.ts`, Terzo Occhio), dichiarati nelle sezioni.
15. **Tutte le strade dello stesso dato**: sì. Le righe risonanti sono filtrate nei due percorsi (`getItemGrantedSpellEntries`, da cui leggono Innati, stampa, forme ed effetti suggeriti, e `processSpellGrantingItems`, per gli incantesimi conosciuti). Le righe costanti sono seguite fino a Innati, stampa e striscia. La forma è seguita da concessione, famiglie, ranghi, vista, frequenza, attivazione e linguetta.
16. **Collisioni e doppioni**: sì.
    - La chiave della concessione della forma è `castItemKey|''|…`: due mantelli danno due voci distinte, lo stesso mantello una sola.
    - Le chiavi React dei menu della pietra usano `itemKey`.
    - Gli id degli interruttori sono `toggle-<id>`, quindi non si scontrano con quelli dei dadi extra (`<strike>-<n>`) né con quelli della CA.
    - Due Trovastrada che indicano la stessa pietra non possono esistere, perché `setWayfinderStone` sposta la pietra.

## Test visti rossi prima del fix

- `src/utils/itemSpells.frequencies.test.ts` › «frequenze brevi, una volta sola e riserva di ranghi» (6 test): rossi prima del codice (`unlimited 999` / `daily` dove ora c'è il periodo).
- `src/utils/printSpellPage.test.ts` › «riserva di ranghi»: rosso con la riga `rankPool` di `periodOf` spenta per un momento.
- `src/components/desktop/spells/itemSpellFrequency.dom.test.tsx` (blocco nuovo): scritto dopo il codice, non visto rosso; prova il disegno della riga sopra i dati già visti rossi.
- Punto 4: `itemSpells.frequencies.test.ts` › «effetti costanti degli oggetti investiti» (8 test: 2 sensi, 6 righe) rossi prima del codice; `itemSpellFrequency.dom.test.tsx` › Terzo Occhio rosso («∞» al posto di «Costante»); › Guscio Dimenticato rosso con il filtro della striscia spento per un momento.
- Punti 5 e 7: test scritti dopo il codice e visti rossi spegnendo per un momento quattro righe:
  - il filtro risonante di `getItemGrantedSpellEntries`;
  - quello di `processSpellGrantingItems`;
  - la sottrazione di `countInvestedItems`;
  - la concessione di `ITEM_ACTIVATION_FORMS`.

  Rossi 10 su 19:
  - `wayfinderSlots.test.ts` › «senza Trovastrada la pietra non ha il potere risonante…», «un Trovastrada tiene una pietra sola…», «due Trovastrada … interferenza», «incantesimi conosciuti: Unto della Pietra…», «Trovastrada + pietra = 1…», «al limite di 10 la pietra si investe ancora…»;
  - `WayfinderStoneSelect.dom.test.tsx` › «Trovastrada: un posto…»;
  - `BattleFormTab.lithicCarapace.dom.test.tsx` › «Mantello Monolito investito…», «una volta al giorno…», «attivando: forma dall'oggetto…».

  Dopo la quarta consultazione dell'advisor, `BattleFormTab.lithicCarapace.dom.test.tsx` › «attivando…» (assenza del suggerimento «Lancia») è stato visto rosso con la condizione nuova spenta, poi verde.

  I 9 rimasti verdi provano parti che quelle righe non toccano: stato `resonanceOf`, `setWayfinderStone`, statistiche della forma calcolate dalla definizione, forme fuori dal catalogo e dall'elenco di ripiego, menu del Birisonante e menu assente fuori dal Trovastrada. Le righe sono state rimesse, e dopo i 19 test sono verdi.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Ogni ricetta va fatta a 1440 e a 375, in IT e in EN. Le fixture sono in `scripts/qa/fixtures`.

1. **Frequenze brevi e «una volta sola» (punti 1-2).**
   - **Preparazione:** importa `O3S2-mago-risorse-L10.json`. In Equipaggiamento aggiungi e investi «Piede Esplosivo (Superiore)», «Anello dei Desideri Recalcitranti» e «Anello della Deviazione degli Incantesimi».
   - **Passi:** apri Incantesimi → Innati.
   - **Atteso:**
     - Piede Esplosivo: «1/min» accanto al nome. Dopo «Lancia», «Disponibile di nuovo».
     - Anello dei Desideri: «Una volta sola». Dopo «Lancia» e un riposo, la riga resta spesa e torna disponibile solo con «Disponibile di nuovo».
     - Anello della Deviazione: «9 ranghi di incantesimi al giorno» e un menu «rango N». Con rango 5 e poi «Lancia», restano 4.
     - In stampa: «1/min», «una volta sola», «ranghi/giorno».
2. **Luce del Trovastrada sulle varianti (punto 3).**
   - **Preparazione:** stessa fixture. Aggiungi e investi «Trovastrada Birisonante» e «Cercavia Splendente» (Shining Wayfinder).
   - **Atteso negli Innati:**
     - una riga «Luce» dal Birisonante;
     - nessuna riga «Luce» dal Cercavia Splendente, che ha solo Guida e Benedire.
3. **Effetti costanti (punto 4).**
   - **Preparazione:** stessa fixture. Aggiungi e investi «Terzo Occhio», «Guscio Dimenticato» e «Veste degli Occhi».
   - **Atteso:**
     - Innati: «Individuazione del Magico» con «Costante» al posto del contatore e senza «Lancia».
     - Innati: «Velo di Riservatezza» «Costante».
     - Nella barra in alto, tra i sensi: «Vedere l'Invisibile (Veste degli Occhi)».
     - Le righe costanti non accendono la striscia «attacco / CD» degli oggetti.
     - «Stivali Elfici (Superiori)» senza «Mantello Elfico» investito: nessuna riga «Tracce Svanite». Con il mantello investito, la riga c'è.
4. **Pietra dell'eone nel Trovastrada (punto 5).**
   - **Preparazione:** stessa fixture (ha la Pietra dell'Eone «Briolette Azzurra» investita). Aggiungi e investi un «Trovastrada».
   - **Passi:** in Equipaggiamento seleziona il Trovastrada.
   - **Atteso:**
     - Nel dettaglio dell'oggetto c'è il menu «Pietra dell'eone incastonata» con «Nessuna» e «Pietra dell'Eone (Briolette Azzurro)» (nome del catalogo).
     - Scelta la pietra, sotto compare «Potere risonante attivo: …».
     - Negli Innati compare la riga risonante della pietra.
     - Il conteggio degli investiti scende di 1.
     - Togli l'investitura al Trovastrada: la riga diventa «Investi il Trovastrada e la pietra…» e la riga risonante sparisce dagli Innati.
     - Con un secondo Trovastrada e una seconda pietra investita incastonata: «Più di un Trovastrada con una pietra investita: l'interferenza…», nessuna riga risonante.
     - Trovastrada Birisonante: due menu «Pietra dell'eone, posto 1/2».
     - Guardare a 375 che i due menu non escano dal pannello.
5. **Carapace Litico (punto 7).**
   - **Preparazione:** importa `FT1-kitsune-rampaging-form-L17.json`. Aggiungi, indossa e investi «Mantello Monolito».
   - **Passi:** apri la linguetta Forma e scegli «Carapace Litico» nel menu «Forma» (di partenza è selezionata la prima famiglia).
   - **Atteso prima di attivare:**
     - Nel menu «Forma» c'è «Carapace Litico» accanto alla Forma Furiosa. Fonte «Oggetto», «Rango 9», riga «una volta al giorno».
     - Nessun suggerimento «Segna l'uso con «Lancia»…»: non c'è un incantesimo da segnare.
     - CA della forma «20 + livello» = 37, più gli eventuali bonus di stato o circostanza del personaggio, scritti accanto. PF temporanei 30, Grande, Velocità 9 m senza volo, percezione tellurica 18 m (impreciso), tratto costrutto.
     - «Artiglio» 4d10+17 taglienti (portata 3 m) e «Scheggia di Cristallo» 3d8+17 perforanti (incremento 30 m). L'attacco è +27, oppure il bonus proprio del personaggio se è più alto: la riga del Colpo dice quale usa. Lo stesso vale per il danno.
     - Avviso «Puoi parlare normalmente e lanciare incantesimi; … prova semplice con CD 5…».
   - **Passi:** «Attiva», poi spunta «Rotore attivo (Attivare il Rotore, 1 azione): volo 12 m…».
   - **Atteso dopo:** PF temporanei del personaggio a 30. Tra le velocità compare «Volo 12 m»; togliendo la spunta sparisce.
   - **Mantello Monolito (Superiore)**, con il livello portato a 20: CA della forma 40, PF temporanei 50, attacco +29 (o il proprio se più alto), 5d10+17 / 4d8+17, volo 15 m col rotore.
   - **Mantello non investito:** il Carapace Litico non compare.
   - **Personaggio senza fonti di forme** (elenco di tutte le forme): il Carapace Litico non c'è.
   - **Innati:** la nota del Mantello Monolito dice «il Carapace Litico è nella linguetta Forma».

## Non verificato

- Nulla visto nel browser (il brief non lo chiede dopo il fix): tutte le ricette sopra sono per il QA.
- `test:guardie`, `check:delegato`, suite completa e audit degli effetti non lanciati (al via del coordinatore / in CI). In particolare non so se l'audit delle forme (`compagniFormeLib`) o `k16` contino `BattleFormSource` in modo esaustivo: le forme del mantello non sono in `getBattleForms()`, quindi non dovrebbero vederle.
- Rotore: il volo è solo a schermo nella linguetta Forma. Se un'altra parte dell'app (barra in alto, pannello delle velocità) legge le velocità della forma attiva da `resolved.speeds`, lì il volo del rotore non c'è. L'aura del rotore (4d10 taglienti, TS base su Tempra CD 35) è solo testo nell'interruttore: niente pulsante di tiro, perché il danno è ad altri.
- Carapace Litico: niente contatore dell'uso giornaliero, solo il promemoria «una volta al giorno», come per le forme dei talenti.
- Pietre dell'eone: il Trovastrada Colibrì e gli altri ospiti funzionano come il base (un posto). Le schede salvate con la pietra «dentro» un oggetto che non è più un Trovastrada (non succede oggi) non vengono ripulite.
- Pietre d'Affinità (punto 4): non fatte, motivo nella tabella.
- Il nome del Superiore «Carapace Litico Superiore» non è nel testo italiano dell'oggetto, che dice solo «Carapace Litico»: è una proposta (Decisioni).

## Unione con la base (conflitti segnalati dalla #710)

Unito `origin/lavoro/migliorie-6` (`cd7aa28f4`, con il lavoro di T sui trucchetti e il lotto «altri»). Conflitti risolti tenendo le due parti:

- **Frequenze.** `ItemFrequency` ha le mie (`30min`, `minute`, `round`, `once`, `constant`) e la `recharge` della base. `recharge` sta in `isShortFrequency` e quindi ha «Disponibile di nuovo». `itemFrequencyLabelKey` ha anche `recharge` e «5 al giorno». La stampa ha anche «ricarica».
- **`spendItemGrantedSpell(character, castItemKey, spellId, rowKey?, ranks = 1)`.**
  - Dalla base viene la chiave della riga, che ho anteposto al rango della riserva.
  - Il pulsante «Lancia» passa entrambi; il test della riserva passa `undefined` come chiave.
  - `restoreItemGrantedSpell` ha la chiave della riga e vale per `isRestoredByHand`.
- **Righe degli oggetti.** Resta il ciclo della base, con `moreRows`, rango per riga ed elementi delle evocazioni. Dentro ci sono i miei filtri `onlyWith` e `resonant` e la riserva di ranghi. La funzione `use()` di `define.ts` copia anche `rankPool`, `onlyWith` e `resonant`, quindi valgono anche per le righe ripetute.
- **Riga negli Innati.** Il rango dei trucchetti della base è insieme alla mia etichetta del periodo e al menu del rango della riserva.
- **Prisma Rosa Polveroso.** Rango 1, dalla base.
- **`checkedByHand` di `invested.ts`.**
  - Tenute: la voce della Ruota Solare (base) e la mia dell'Anello dei Desideri (`once`).
  - Tolte, come aveva già fatto la base: le voci di Razmiri e Shadow Shroud.
- **Luce delle varianti del Trovastrada.** Dopo il lavoro di T la Luce del Trovastrada sta al rango scritto (1), e le varianti la copiano. La guardia leggeva però il testo della variante, che non scrive il rango, e chiedeva 0. Ora ogni riga copiata ha `textFromItem` (campo nuovo di `CastSpellDef`) con il Trovastrada base, e `rankAndFrequencyProblems` la legge nella description di quello. Così cade anche l'eccezione «Elemental Wayfinder (Air) → Light» (il lettore trovava «Light» dentro «Lightning Bolt»).

Dopo l'unione:
- `tsc --noEmit`: pulito.
- Test dell'area: 104 file, 1074 verdi (oggetti con incantesimi, censimento, Innati, inventario, forme, stampa, sensi, `src/i18n`, cicli di import).

## Revisione della #710 (M1, B1)

- **M1, unione di `origin/lavoro/migliorie-6` (`6565b367f`, con #706 e #708).** Un solo conflitto, in `BattleFormTab.tsx`. Ho tenuto sia le mie note della forma (`noteKeys`) sia il soffio e le condizioni d'innato della base. La `recharge` della #706 era già al suo posto in `isShortFrequency`, `isRestoredByHand`, `itemFrequencyLabelKey` e `periodOf`.
- **Terzo Occhio.** Individuazione del Magico ora sta a rango 9 («as a 9th-rank Detect Magic»). Prima il lettore di `activationText.ts` si fermava alla parola «constant» senza leggere il rango; ora legge il rango scritto anche per un effetto costante (regola unica dei ranghi scritti). Di conseguenza la Veste degli Occhi legge rango 2 per Vedere l'Invisibile, che era già il suo valore.
- **B1, interferenza dei Trovastrada.** Testo di riferimento, GM Core: «prevents you from gaining benefits from any of them».
  - `grantedItemsActive.ruleEquipment()` è l'inventario attivo senza i Trovastrada in interferenza e senza le pietre nei loro posti.
  - La usano tutti i lettori di benefici: regole Foundry (`activeRules`, `equipmentRules`, `recalcModifiers`, `itemToggleStats`), righe degli Innati, incantesimi conosciuti (`recalcSpells`), sensi costanti e forme degli oggetti.
  - Ingombro, mani e limite degli investiti continuano a leggere `activeEquipment`: i due Trovastrada con la loro pietra contano ancora 2.
  - Il test è stato visto rosso prima del fix: `wayfinderSlots.test.ts`, «interferenza: nessun beneficio…». Con la Stella d'Oriente e il Prisma Rosa Polveroso controlla: niente Luce, niente incantesimi della variante, niente Scudo, niente +1 a Diplomazia, investiti = 2.
  - Il test controlla anche i bonus della scheda (`buffs`: senza interferenza il bonus della Stella d'Oriente c'è) e gli incantesimi conosciuti (il Ciottolo Levigato in interferenza non dà Unto).
  - Ho passato a `ruleEquipment` anche `allyOffers` (oggetti che offrono qualcosa agli alleati).
  - Ricerca degli altri lettori di `invested` e `character.equipment`: tutti restano su `activeEquipment` di proposito. Le attivazioni (`acts`) passano dalle righe degli Innati, mentre inventario, vendita, regali, colpi e stampa dell'inventario non danno benefici.
  - Ho aggiornato il testo dello stato nell'inventario (it/en).
- **Unione con la #707 (`d31de5b83`).** Sette conflitti, risolti tenendo le due parti:
  - Una sola `'minute'` in `ItemFrequency`, `isShortFrequency`, `PERIODS` e `periodOf`.
  - Una sola chiave di etichetta, `customItem.spellFrequency.once-per-minute` della #707, coerente con quella dell'ora. Ho tolto la mia `itemSpell.frequency.minute` da it/en e dal test che la usava.
  - Nella riga degli Innati c'è l'etichetta della funzione unica `itemFrequencyLabelKey` e il `noRolls` della #707.
  - Le righe hanno insieme i miei filtri `onlyWith`/`resonant` e la causa del campione (`spellCauses`) della #707.
  - Nel lettore dei testi c'è la regex nuova della #707 («cast … from the sword as a 7th-rank spell») e, insieme, il mio rango scritto sugli effetti costanti.
  - `activeRules` e `recalcModifiers` hanno `getSpellheartRules` e restano su `ruleEquipment`.
  - Dopo l'unione: tsc pulito; test dell'area 116 file, 1227 test verdi.

Controlli dopo queste modifiche:
- `tsc --noEmit`: pulito.
- Test dell'area: 110 file, 1160 verdi.

## Sovrapposizioni

- T (trucchetti degli investiti al rango scritto): non toccata la riga Luce di nessun mantello o Trovastrada, né Scaltrezza del Mercante. I test nuovi filtrano la riga «Light» per non dipendere dal rango che T sceglierà. Possibili conflitti di unione in `data/itemSpells/invested.ts` (righe vicine), `define.ts`, `spellGrantingItems.ts` e `itemGrantedSpellList.ts` (campi nuovi `onlyWith`, `resonant`, `rankPool`, frequenze `constant` / brevi / `once`).

## Altri lettori controllati

- Righe degli oggetti: `InnateSpellsTab` (unico disegnatore), stampa, `effectSuggestions`, `summonSources`, `itemBattleForms`, `showSpellsTab`; più `processSpellGrantingItems` per i conosciuti (punto 5).
- `affixedTo`: `spellheartAffix.ts` (solo cuori), `WayfinderStoneSelect`, `wayfinderSlots`.
- Investitura: `countInvestedItems`, usato da `GearPanel` (barra) e da `InvestToggleLogic` (limite).
- Forme: `getBattleForms()` lo leggono gli audit e `battleFormMinRank` (catalogo proprio), che le forme del mantello non toccano. `getBattleFormById` lo legge `computeBattleFormView`, `getBattleFormsByFamily` lo leggono la linguetta e i test.

## Visto di passaggio

- «dawnsilver» ancora in inglese in altre descrizioni: `equipment-combat.it.json` righe ~290 e ~963, `equipment.it.json` riga ~9612. Non toccate (fuori dai tre oggetti del brief).
- I nomi italiani delle quattro Elemental Wayfinder sono «Bussola Elementale (…)», non «Trovastrada Elementale»: stesso problema dell'«Orientatore», ma è un nome da approvare. Non toccati. Lo stesso vale per «Cercavia Splendente» (Shining Wayfinder), «Wayfinder del Cronista» (Chronicler Wayfinder, ancora in inglese) e «Bussola di Razmiri» (Razmiri Wayfinder).
- `senses.truesight` = «Visione del Vero» contro l'incantesimo «Vista Verace» (anche `situational.senseType.truesight`): due nomi per la stessa cosa.
- `docs/translation-review/schede-terminologia.html` dice ancora «orientatore».
- Mantello Monolito (Superiore): le statistiche dicono «fly 50 feet (when rotor is active)», mentre l'attivazione «Activate Rotor», copiata dal mantello normale, dice «gaining a fly Speed of 40 feet». L'oggetto non è nei manuali .txt, quindi la contraddizione non si scioglie lì. Ho usato 50 (le statistiche sono la parte cambiata apposta, come i PF temporanei 30 → 50); la description italiana va controllata allo stesso modo.
- Il report del giro precedente dava come mancanti le descrizioni di Fungal Armor, Highhelm Stronghold Plate e Prismatic Plate, che invece c'erano in `equipment-combat.it.json`.

## Decisioni (opzione consigliata, da confermare)

Nomi italiani (da confermare):
- Wayfinder = **Trovastrada** anche nei cinque nomi composti: Trovastrada Arcaico, Trovastrada Birisonante, Trovastrada alla Moda, Trovastrada del Ritorno, Trovastrada del Colibrì (prima «Orientatore …»). Il brief chiedeva il Colibrì; gli altri quattro avevano lo stesso problema.
- Diabolical Mantle = **Manto Diabolico**: non è nuovo, è già in `translations.ts` e si vede già nel catalogo degli incantesimi; confermare che va bene anche nella nota della Protezione del Pozzo.
- Glamered nella descrizione della Piastra Prismatica = «d'inganno» (dalla runa Inganno di `armorRunes.ts`).
- Lithic Carapace = **Carapace Litico** (già nel testo italiano dell'oggetto, «Attivazione—Carapace Litico»). Per il Superiore: **Carapace Litico Superiore** (nuovo).
- Crystal shard (Colpo della forma) = **Scheggia di Cristallo**: il testo italiano dell'oggetto dice «scheggia di cristallo», ed è il nome usato anche per un Colpo delle evocazioni.
- Activate Rotor = «Attivare il Rotore», come nel testo italiano dell'oggetto. Slotted aeon stone = «Pietra dell'eone incastonata».

1. «Una volta sola» ha anche «Disponibile di nuovo» a mano: un clic sbagliato non deve bruciare un Desiderio, e l'anello «si ricarica» per la diceria del sacrificio.
2. Anello della Deviazione: il menu del rango parte da 1 e arriva a quelli rimasti (massimo 10); un rango oltre i rimasti non si può scegliere, e la funzione lo rifiuta comunque (non spende niente).
4. Effetti costanti: senso solo dove la scheda ha già il tipo e l'effetto non ha limiti (Veste degli Occhi, Vesti Perfezionate); tutto il resto riga «Costante» negli Innati, col limite nella nota (Maschera: solo contro viventi e non morti; Stivali: solo nelle foreste). La nota è nel `title` della riga: al tocco non si vede, si legge nel dettaglio dell'oggetto.
5. Individuazione del Magico del Terzo Occhio registrata a rango 0 (è un trucchetto: la riga lo intensifica al livello), anche se il testo dice «as a 9th-rank»; la nota scrive il rango 9.
6. Stivali Elfici superiori: la riga c'è solo con un Mantello Elfico investito (il testo lo chiede); se il mantello non è investito non compare.
7. «Visione del Vero» (chiave dei sensi `senses.truesight`) e «Vista Verace» (incantesimo) sono due nomi per la stessa cosa: il senso delle Vesti Perfezionate compare come «Visione del Vero». Non toccato (vedi Visto di passaggio).
8. Pietra dell'eone: il menu sta sul Trovastrada (l'ospite), non sulla pietra: così ce l'hanno tutte le pietre, anche quelle senza riga di incantesimo, e il Trovastrada Arcaico, che non è nel registro. Il legame riusa `affixedTo`.
9. Interferenza: spegne solo le righe risonanti, non i benefici di base delle pietre (che sono regole Foundry e la scheda non distingue) né quelli dei Trovastrada.
10. I bonus del potere risonante che non sono incantesimi (Scudo della Prisma Rosa Polveroso da 5 a 10, Augurio sempre riuscito, 5 immagini del Prisma Arcobaleno, +1 a Inganno della Stella d'Occidente) restano come sono: non c'è un posto dove la scheda li applichi.
11. Le schede esistenti con una pietra risonante perdono la riga finché il giocatore non la incastona nel Trovastrada (prima la riga c'era sempre, con la nota «solo con la pietra in un Trovastrada»).
12. Carapace Litico: forma scritta a mano e tenuta fuori dal catalogo Foundry (`getBattleForms`), così gli audit che confrontano le forme con i testi degli incantesimi non la vedono. La linguetta la legge da `getItemBattleForms`.
13. Rango della forma: metà del livello dell'oggetto arrotondata per eccesso (9 e 10), come il rango di contrasto di un oggetto. Il testo non dà un rango.
14. Rotore: interruttore nella linguetta, spento a ogni attivazione (si accende con un'azione durante il minuto). Non è una scelta da fare prima di attivare: le scelte della linguetta si bloccano all'attivazione. Volo del Superiore a 15 m (50 piedi): vedi «Visto di passaggio».
3. Trovastrada Splendente senza Luce, anche se il brief lo elenca fra le varianti: la description dice «It has the usual functions of a Wayfinder, except instead of an activation to cast light, the shining wayfinder has the following two activations». In più, oltre all'elenco del brief, hanno la Luce anche Bi-Resonant, Chronicler, Fashionable e Homeward Wayfinder (stessa frase «effects of a Wayfinder»).

## Advisor

1. Prima del lavoro: ordine dei punti, Trovastrada Splendente senza Luce, nome già esistente del Manto Diabolico, «Orientatore» in cinque nomi, pietra dell'eone per incantesimo, «Disponibile di nuovo» anche per «una volta sola».
2. Punti 4 e 5. Consigli seguiti:
   - Stivali Elfici superiori solo col Mantello;
   - righe costanti fuori dalla striscia «attacco / CD»;
   - controllati gli altri lettori delle righe;
   - per il punto 5, «il minimo consegnabile è marcatore, helper, menu e filtro insieme».
3. Punto 7, prima di scrivere. Consigli seguiti:
   - rotore come interruttore e non come scelta (le scelte si bloccano all'attivazione);
   - due famiglie senza parentesi, così il mantello normale non offre la Superiore;
   - forma esclusa dall'elenco di ripiego;
   - frequenza per la fonte `'item'`;
   - `spellId` vuoto senza consumo;
   - nota del mantello aggiornata.

4. Prima di dichiarare finito. Seguiti i quattro controlli:
   - lettori di `getBattleForms()` fuori dagli audit: solo talenti, forme morfiche, famiglie degli incantesimi degli oggetti e una fixture; nessuno risolve la forma attiva;
   - il suggerimento «Segna l'uso con «Lancia»» compariva anche per il mantello: ora è legato a un incantesimo presente, con un test visto rosso;
   - `GearPanel` è montato sia nel layout desktop sia in `SheetTabContent`, quindi il menu della pietra c'è anche a 375;
   - ricetta 5 corretta: passo di scelta nel menu, numeri che dipendono dal personaggio.

   Aggiunto al test DOM il controllo dei PF temporanei del personaggio dopo «Attiva».

   Fatti anche i due controlli chiesti sul punto 5:
   - `SpellGrantingConfig` è montato solo in `GearPanel`;
   - «Aeon Stone» compare solo nella fixture O3S2, che legge le attivazioni.
