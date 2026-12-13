# Triage 3D-1: causa V02 (campi che cambiano quando o quanto vale una regola)

## Esito

Fatto, **solo analisi**. Branch `claude/triage-3d-v02`, base `origin/lavoro/migliorie-6` (`9f5c11bfb`). Nessun codice e nessun elenco noto modificato.

Le 26 righe sono le righe `media(...)` di `UNREAD_FIELDS` in `src/audit/ruleFields.known.ts` (7 `requiresEquipped` con un motivo comune, più 19 con un motivo proprio: 20 note). Per ogni riga il numero di regole trovate coincide con `KNOWN_CASES`.

| Classe | Righe | Quali |
|---|---|---|
| **Difetto vero** | **7** (1 alta, 4 medie, 2 basse) | `MartialProficiency.kind`, `FlatModifier.removeAfterRoll`, `Resistance.doubleVs`, `AdjustModifier.damageType`, `GrantItem.preselectCoices`, `RollOption.selection`, `Strike.otherTags` |
| **Voluto / innocuo** | **19** | le altre |
| **Da decidere** | 0 righe | una sola domanda, sulla **forma del fix** di `removeAfterRoll` (in fondo): il difetto c'è comunque |

**Sovrapposizione con la sessione V01/V03** (branch `claude/triage-3d-v01-v03`, letto dopo la mia analisi): più fonti di queste righe sono anche chiavi di `DEFAULT_ON_KNOWN`: The Brass Dwarf, Rowan Rifle e Cry Havoc! (riga 23); le stesse tre più Elemental Evolution, Proteankin, Versatile Mutation e le due Wand of Chromatic Burst (riga 20); Head Gem (riga 7). **The Brass Dwarf è lo stesso difetto del loro D2** (stessa prova, gravità media): va in un lotto solo, il loro «3D-fix A». Il loro D3 (Cry Havoc!, numero di partecipanti) è un difetto basso che il mio «innocuo» della riga 23 non copre: lì giudico solo il valore di partenza letto dalle regole.

## Come ho verificato

- **Dati:** uno script nello scratchpad raccoglie le regole come fa `ruleFields.audit.test.ts` ed elenca ogni occorrenza dei 26 campi.
- **«Cosa fa in Foundry»:** letto nel sorgente Foundry che sta nel repo (`src/data/module/rules/rule-element/`), non nelle note dell'elenco. **Limite:** non ho controllato che quel sorgente sia della stessa versione dei dati (8.6.1).
- **«Cosa fa l'app»:** dove una riga dice **[provato]** ho costruito il personaggio e chiamato le funzioni dell'app (`recalculateCharacter`, `getStrikeLine`, `collectSituationalEffects`, `getArmorClassBreakdown`) con script `vite-node` nello scratchpad. Dove dice **[codice]** ho solo letto il lettore. Niente browser. Nelle prove le caratteristiche tornano ai valori di base dopo il ricalcolo: i numeri assoluti non contano, conta la differenza.
- **Manuali:** citati dove ho letto il passo. «Solo description» = non ho trovato o non ho letto il passo nei .txt.

## Tabella riassuntiva

«Casi» = numero di regole. La colonna «Motivo proposto» è per le righe innocue: testo da usare come `eccezione: …` quando si aggiornerà l'elenco (qui non l'ho toccato).

| # | Riga | Casi | Classe | Motivo proposto o difetto |
|---|---|---|---|---|
| 1 | `AdjustModifier.requiresEquipped` | 20 | innocuo | toglie la penalità «senza bussola», che la scheda non applica |
| 2 | `ChoiceSet.requiresEquipped` | 2 | innocuo | scelta del drago sulle scaglie: nessun numero della scheda |
| 3 | `DamageAlteration.requiresEquipped` | 5 | innocuo | tocca il tiro scritto nella description dell'oggetto, non un numero della scheda |
| 4 | `FlatModifier.requiresEquipped` | 8 | innocuo (residuo basso) | l'app conta gli oggetti segnati in uso |
| 5 | `GrantItem.requiresEquipped` | 2 | innocuo | Perforaombre in uso dà già le condizioni |
| 6 | `ItemAlteration.requiresEquipped` | 2 | innocuo | etichette (`other-tags`) delle scaglie |
| 7 | `RollOption.requiresEquipped` | 5 | innocuo | gli unici lettori che contano sono codice dedicato o la riga V03 |
| 8 | `AdjustModifier.requiresInvested` | 2 | innocuo | nome che non è nello schema di Foundry (`requiresInvestment`) |
| 9 | `AdjustModifier.damageType` | 7 | **difetto basso** (1 caso su 7) | Sovraccarico dell'Innovazione Arma: manca la scelta «fuoco» |
| 10 | `CraftingAbility.predicate` | 1 | innocuo | l'app non modella le dosi di quel talento |
| 11 | `DamageDice.toggleable` | 3 | innocuo | l'interruttore è già la `RollOption` dello stesso talento |
| 12 | `FlatModifier.ability` | 7 | innocuo | tutte e 7 le fonti hanno codice scritto a mano |
| 13 | `FlatModifier.requireInvestment` | 3 | innocuo | nome che non è nello schema di Foundry |
| 14 | `FlatModifier.removeAfterRoll` | 14 | **difetto medio** (forma del fix da decidere) | bonus da un solo tiro che restano nei numeri della scheda |
| 15 | `GrantItem.allowDuplicate` | 201 | innocuo | ogni destinazione evita già i doppioni |
| 16 | `GrantItem.preselectCoices` | 1 | **difetto medio** | Adozione di Stirpe arriva senza «oread», che a mano non si può scegliere |
| 17 | `MartialProficiency.kind` | 3 | **difetto alto** (2 casi su 3) | Protezione dell'Armigero: CA da non addestrato |
| 18 | `Resistance.doubleVs` | 2 | **difetto medio** | la resistenza doppia non è né calcolata né scritta |
| 19 | `Resistance.override` | 1 | innocuo | vale il più alto: stesso risultato |
| 20 | `RollOption.alwaysActive` | 109 | innocuo | l'app chiede la scelta; l'unico valore iniziale scritto nel testo è nella riga 23 |
| 21 | `RollOption.disabledValue` | 57 | innocuo | conta solo con l'interruttore bloccato da `disabledIf` |
| 22 | `RollOption.domain` | 194 | innocuo | nessun oggetto usa la propria opzione fuori dal dominio |
| 23 | `RollOption.selection` | 3 | **difetto medio** (1 caso su 3; = D2 di V03) | Il Nano d'Ottone investito non dà la resistenza al fuoco |
| 24 | `Strike.otherTags` | 2 | **difetto basso** | la Torcia non ha proprio un Colpo |
| 25 | `SubstituteRoll.required` | 5 | innocuo | scelta fatta = sostituzione applicata |
| 26 | `SubstituteRoll.selectors` | 2 | innocuo | reazione a moneta dopo un tiro fallito |

## Difetti veri

### Riga 17: `MartialProficiency.kind` — ALTA

- **Fonti e dati:** Armiger's Protection (Protezione dell'Armigero), 2 regole `kind: "defense"` con `definition: item:slug:hellknight-breastplate` oppure mezza piastra / piastre, `value` = grado calcolato. Terza regola: privilegio Heavy Construction (`sameAs: medium`).
- **Foundry:** `martial-proficiency.ts` scrive in `proficiencies.defenses` (non `attacks`) una competenza per le sole armature che la `definition` riconosce.
- **App [provato]:** nessun lettore usa le competenze di difesa per singola armatura (`weaponFamiliarity.ts` legge il tipo per le armi). L'`ActiveEffectLike` della stessa fonte dà la leggera (Mago: compare `light: trained`), ma l'armatura Hellknight indossata resta **non addestrata**:

| Personaggio (livello 4) | Armatura | Grado mostrato | CA mostrata | CA attesa |
|---|---|---|---|---|
| Mago | Hellknight Breastplate | untrained | 14 | 20 |
| Ladro | Hellknight Breastplate | untrained | 14 | 20 |
| Ranger | Hellknight Half Plate | untrained | 15 | 21 |
| Ranger | Hellknight Plate | untrained | 16 | 22 |

- **Al tavolo:** CA sbagliata di livello + 2 (di più con il grado esperto), sempre, per chi prende il talento proprio per portare quell'armatura. Non tocca chi ha già la categoria dalla classe (Guerriero, Campione).
- **Regola:** Hellfire Dispatches, «Armiger's Protection»: si diventa addestrati nella corazza (categoria media), oppure in mezza piastra e piastre se si hanno già leggere e medie; segue i gradi esperti della classe, e dal 13° quello della difesa senz'armatura. Il manuale concorda con la description e con la formula.
- **Fix:** in `utils/recalcDefenses.ts` (`initializeArmorProficiency` e `syncArmorClassProficiency`) leggere le `MartialProficiency` con `kind: 'defense'` la cui `definition` riconosce l'armatura indossata e prendere il grado più alto. Controllare gli altri posti che mostrano il grado di un'armatura (pannello difese, catalogo, stampa, CA pubblicata al GM: **non controllati**).
- **Terzo caso (Heavy Construction), innocuo [codice]:** `inventorArmor.ts` (`applyHeavyConstruction`) lo applica a mano e per la competenza usa la categoria media. La mia prova non ha attivato la modifica, quindi non l'ho verificato sul risultato (ci sono i test di `inventorArmor`).

### Riga 14: `FlatModifier.removeAfterRoll` — MEDIA

- **Fonti e dati:** 14 regole in 13 effetti della libreria. `true`: Aid, Tempt Fate, Saoc Astrology, You're an Embarrassment. `"if-enabled"`: Cutting Eye, Mythic Allies, Hand Chords, Vanguard's Shield, Treat Poison, Treat Disease, Vision of Weakness (2 regole), Ride Them Down! Predicato `check:type:initiative`: Scout.
- **Foundry:** `flat-modifier.ts`, `afterRoll`: cancella l'effetto dopo il tiro (`true`), solo se il bonus è stato usato (`if-enabled`) o se il predicato riconosce il tiro.
- **App [provato]:** il campo è letto solo su `RollTwice` (`situationalEffects.ts`, `endsEffect`). Tutti i 13 effetti sono in libreria. **9 diventano buff sempre attivi** (Aid, Tempt Fate, Saoc Astrology, You're an Embarrassment, Cutting Eye, Mythic Allies, Hand Chords, Vanguard's Shield, Scout); 4, che hanno un predicato (Treat Poison, Treat Disease, Vision of Weakness, Ride Them Down!), sono spunte sul tiro che però non spengono l'effetto.
- **Al tavolo:** Guerriero con Aid +2 acceso: la colonna del Colpo passa da +13/+8/+3 a +15/+10/+5. Aid vale per **un** tiro, la scheda lo dà anche al secondo e al terzo attacco e alle abilità, finché il giocatore non lo toglie. Lo stesso con Mythic Allies (+4 al prossimo attacco) e Hand Chords (un solo tiro fra attacco, Percezione, tiro salvezza, abilità). Scout è quasi innocuo (tocca solo l'iniziativa). Gli effetti con durata di 1 round hanno anche la scadenza a fine turno (`roundsRemaining`, **non provata**).
- **Regola:** Player Core, «Tempt Fate»: bonus al tiro salvezza che ha innescato la reazione. Per gli altri vale la description («the triggering…», «your next…»). Saoc Astrology: solo description, che non dice «un tiro»: lì ci si appoggia al dato `true`.
- **Fix:** il meccanismo esiste già (Sure Strike, Bless Ally: spunta con `endsEffect`, spenta da `spentEffects.ts` / `useSpentEffects.ts`). Per un `FlatModifier` con `removeAfterRoll` di un effetto acceso: non farne un buff (`recalcEffects.ts`) ma una spunta con `endsEffect` (`situationalEffects.ts`). Anche le 4 spunte esistenti ricevono `endsEffect`. Vedi la domanda in fondo.

### Riga 18: `Resistance.doubleVs` — MEDIA

- **Fonti e dati:** Ghostly Resistance (`["non-magical"]`, `all-damage` 1 o 2, livello < 16) e Spell Effect: Ancestral Form (`["non-magical","precision"]`, 10 + 5 ogni 2 ranghi sopra il 6°).
- **Foundry:** `iwr/resistance.ts` porta `doubleVs` nella resistenza: raddoppia contro quei danni.
- **App [provato]:** mostra solo il valore base e le eccezioni. Ghostly Resistance al 10°: «all-damage 2 (tranne forza, vitalità, tocco spettrale)». Ancestral Form rango 6: «all-damage 10 (tranne forza, tocco spettrale)». Nessun campo né riga sul doppio. Dal 16° Ghostly Resistance è giusta (due regole separate, mostrate come «situazionali»).
- **Al tavolo:** un fantasma di 10° colpito da una spada non magica sottrae 2 invece di 4; con Ancestral Form si sottrae 10 invece di 20 contro non magico e precisione.
- **Regola:** Book of the Dead, «Ghostly Resistance»: resistenza raddoppiata se la fonte è non magica (2, poi 4, poi 3 o 5 dal 16°; il manuale pre-Remaster dice «positive» dove i dati dicono «vitality»). Ancestral Form: solo description.
- **Fix:** non applicare da sola il doppio (dipende dal danno ricevuto). `recalcDefenses.ts` (`recalculateResistances`) conserva `doubleVs` nella voce; `DefensePanel.tsx` (`renderEntryMeta`) scrive «doppia contro: …» accanto alle eccezioni, e lo stesso nella stampa. Servono le chiavi i18n e le etichette italiane di «non magico» e «precisione» (non cercate).

### Riga 24: `Strike.otherTags` — BASSA

- **Fonti e dati:** Torch (Torcia), 2 regole `Strike` (accesa e spenta) con `otherTags: ["improvised"]`.
- **Foundry:** `strike.ts` mette le etichette sull'arma concessa. Non ho cercato nel sorgente chi applica poi il −2.
- **App [provato]:** il difetto è più grosso del campo: **la Torcia impugnata non ha nessun Colpo**, né accesa né spenta. `getActiveRules` vede le due regole, ma `ruleToWeapon` (`grantedUnarmedStrikes.ts`) restituisce `null`: la regola non ha `slug`, `baseType`, `label` né gittata, quindi la chiave resta vuota. Nel catalogo delle armi non c'è una «torch». Nei dati sono le uniche 2 regole `Strike` fatte così.
- **Al tavolo:** chi attacca con la torcia non trova la riga (1d4 contundente, +1 fuoco se accesa).
- **Regola:** Player Core p. 275, armi improvvisate: sono semplici e hanno −2 di oggetto al tiro per colpire.
- **Fix:** in `grantedUnarmedStrikes.ts` usare lo slug della fonte come chiave anche senza gittata per le fonti oggetto, e con `otherTags: improvised` applicare il −2.

### Riga 9: `AdjustModifier.damageType` — BASSA (1 caso su 7)

- **Fonti e dati:** Elemental Evolution (`rulesSelections.evolutionDamage`), Effect: Aquatic Combat (`fire`), Decay (`poison`), Dragon (drago scelto), Elemental (elemento), Spirit Instinct (`spirit`), Weapon Innovation (`fire`).
- **Foundry:** `adjust-modifier.ts`, `getDamageType`: cambia il tipo di danno del modificatore con quello slug.
- **Innocui (6):** i quattro istinti ed Elemental Evolution sono in `barbarianRage.ts` → `getRageDamageType` (Evolution con la scelta propria `barbarianInstinctChoice.elementalEvolution`) **[codice]**. Manuale: Rage of Elements, «Elemental Evolution», concorda. Aquatic Combat: la regola ha `suppress: true`, che spegne i modificatori da fuoco: il tipo non cambia nessun numero. Se la scheda tolga il danno da fuoco sott'acqua è un'altra domanda, **non verificata**.
- **Difetto, Weapon Innovation [provato]:** con Overdrive riuscito il Colpo mostra `1d8+5 tagliente`; il pannello offre solo i due esiti di Overdrive e **non compare l'interruttore «danno da fuoco»** (`overdrive-fire-damage`), perché il suo unico lettore è una `AdjustModifier` che il pannello non raccoglie.
- **Al tavolo:** contro un bersaglio con resistenza o debolezza il tipo del bonus di Overdrive conta; il totale no.
- **Regola:** Guns & Gears (Remastered), innovazione arma: quando usi Overdrive puoi scegliere di rendere da fuoco il danno aggiuntivo.
- **Fix:** riga con interruttore per `overdrive-fire-damage` (`situationalEffects.ts`) che in `classFeatureStrikes.ts` sposta il bonus di Overdrive nel tipo fuoco.

### Riga 16: `GrantItem.preselectCoices` — MEDIA

- **Fonte e dati:** Elemental Existence, concessione di Adopted Ancestry con `preselectCoices: {ancestry: "oread"}` (refuso).
- **Foundry:** il campo letto è `preselectChoices` (`grant-item/rule-element.ts`): col refuso non preseleziona nemmeno Foundry.
- **App [provato]:** `parseGrantedItems` non vede la preselezione e la voce concessa di Adopted Ancestry arriva **senza scelta**. La scelta offre 54 stirpi e **«oread» non c'è** (nei dati è un retaggio, non una stirpe). Con la scelta `ancestry: oread` scritta a mano nella prova, `getCountedAncestrySlugs` restituisce `oread` (è la lista che `FeatBrowser.tsx` usa per offrire i talenti di stirpe); senza, è vuota.
- **Al tavolo:** i talenti di stirpe oread non sono offerti negli slot successivi, e dalla scelta di Adopted Ancestry non c'è modo di rimediare; si può invece scegliere una stirpe sbagliata. Non ho controllato se il catalogo talenti abbia un'altra via per prenderli.
- **Regola:** solo description (il talento dà Adopted Ancestry e un talento oread, e permette di prendere talenti oread in seguito): la stirpe è oread. Talento non trovato nei .txt.
- **Fix:** errata in `data/errataSystem.ts` (`fixKnownFeatRules`) che rinomina il campo in `preselectChoices`. Il conteggio della stirpe allora funziona; **da controllare** che la casella della scelta non segni «oread» come non valida o in sospeso (non è fra le opzioni) e che le schede già salvate si aggiornino (la voce concessa viene riusata con le sue scelte).

### Riga 23: `RollOption.selection` — MEDIA (1 caso su 3; stesso difetto del D2 di V03)

- **Fonti e dati:** The Brass Dwarf (`fire`), Rowan Rifle (`fire`), Cry Havoc! (`"1"`).
- **Foundry:** la sotto-opzione scelta di partenza (`roll-option/rule-element.ts`); se non è valida, la prima.
- **App:** gli oggetti non hanno un valore di partenza (`itemRuleChoices.ts` → `getItemSelections` legge solo le scelte salvate).
- **Difetto, The Brass Dwarf [provato]:** investito, senza scelta: **nessuna resistenza**; scegliendo «fire» compare «fire 20».
- **Al tavolo:** chi lo investe e non apre le scelte dell'oggetto non vede la resistenza al fuoco pari al livello.
- **Regola:** solo description: quando lo investi hai resistenza al fuoco pari al tuo livello. Nei .txt c'è solo la carta citata in Secrets of Magic.
- **Innocui per il valore di partenza:** Rowan Rifle (il danno di base è già fuoco; vedi però «Fuori dalle 26 righe»); Cry Havoc! è un'azione, categoria che i lettori generici non leggono (il numero di partecipanti è il D3 di V03).
- **Fix:** in `getItemSelections` usare `rule.selection` come valore di partenza per le `RollOption` `alwaysActive` senza scelta (la funzione oggi esce subito se non c'è nessuna scelta salvata), e mostrarlo come selezionato anche in `ItemRuleChoices.tsx` (indicato da V03). Un solo lotto per questa riga e per la loro D2.
- **Chiavi anche in V03:** `equipment/The Brass Dwarf|brass-dwarf-resistance`, `equipment/Rowan Rifle|rowan-rifle-damage`, `actions/Cry Havoc!|cry-havoc`: il fix cambia anche `DEFAULT_ON_KNOWN`.

## Voluti / innocui

### Righe 1-7: `requiresEquipped: false`

Foundry (`base.ts`): per un oggetto fisico vale `true` se manca. Con `false` la regola vale anche se l'oggetto non è indossato o impugnato (non se è lasciato a terra), e senza altra indicazione non chiede nemmeno l'investitura. L'app conta un oggetto se è segnato indossato o investito (`isItemActive`, `ruleValues.ts`); per le eccezioni esiste `GEAR_CARRY_RULES` (`errataSystem.ts`, 6 oggetti).

- **1, `AdjustModifier` (20):** bussole, wayfinder, Nomad's Shawl, Pathfinder's Mentor. Tolgono la penalità `no-compass` (−2 senza bussola, description di Compass). L'app non la applica mai (nessun `no-compass` nel codice; **[provato]** nessun buff di Sopravvivenza con o senza bussola): non c'è niente da togliere.
- **2 e 6, `ChoiceSet` (2) e `ItemAlteration` (2):** Dragon Breath Scale e Dragon Throat Scale: la scelta del drago e un'etichetta dell'oggetto **[codice]**.
- **3, `DamageAlteration` (5):** Pact of the Herald and Host, Chimera Flail, Four-Ways Dogslicer (3). Selettore `{item|id}-inline-damage`: cambiano il tiro scritto dentro la description.
- **4, `FlatModifier` (8):** Marvelous Medicines e Greater, Spurned Lute, Vile e Whispering Remnant (2 ciascuno), Lumber Lord's Axe. **[provato]**, un oggetto per famiglia (non Marvelous Medicines Greater né Whispering Remnant): in uso contano; né indossati né investiti non contano, tranne la penalità dell'ascia (spunta presente anche così). È la convenzione dell'app. Manuali: Marvelous Medicines (GM Core) e Spurned Lute (Treasure Vault) si usano impugnati. Le description dei due Remnant **non parlano affatto** del bonus ai tiri salvezza contro le maledizioni (sta solo nelle regole) e il loro passo sul manuale non l'ho letto: per loro «innocuo» si appoggia alla sola convenzione dell'app. **Residuo facoltativo:** il liuto «si fonde» con chi lo suona e la penalità vale quando si usa un **altro** strumento: se il giocatore gli toglie «in uso», la penalità sparisce. Si può aggiungere a `GEAR_CARRY_RULES`.
- **5, `GrantItem` (2):** Shadowpiercer, per un fedele di Zon-Kuthon. **[provato]** in uso compaiono prosciugato 4 e indebolito 4. Chi lo porta senza segnarlo in uso non li vede: artefatto mitico, caso estremo (description: «carrying or wielding»).
- **7, `RollOption` (5):** Religious Symbol (2) e Pilgrim's Token: le legge solo il pareggio d'iniziativa di Pilgrim's Token, che `initiativeTiebreak.ts` decide guardando l'inventario per nome, anche non indossato **[codice]**. Head Gem: la sua spunta sta già nella causa V03 (`DEFAULT_ON_KNOWN`). Flawless Celestial Shawl: nessuna regola legge la sua opzione.

### Riga 8: `AdjustModifier.requiresInvested` (2)

Power Suit e Subterfuge Suit, `false`. Nello schema di Foundry il campo si chiama `requiresInvestment`; `requiresInvested` non è letto. Il campo quindi non cambia niente. (La regola che lo contiene è un'altra faccenda: vedi «Fuori dalle 26 righe».)

### Riga 10: `CraftingAbility.predicate` (1)

Lethargy Poisoner, `gte skill:crafting:rank 3`. È il predicato comune delle regole; nel `crafting-ability.ts` del repo `onApplyActiveEffects` però non chiama `test()`, e non ho trovato dove Foundry lo valuti per questo tipo. In ogni caso l'app non modella le dosi del talento (`craftingSlots.ts` copre erbalista, trappole, gadget; nessun riferimento a lethargy), quindi il predicato non ha effetto. Nota per il futuro: il dato chiede il grado 3 (maestro), mentre description e Battlecry! dicono **esperto** per il veleno dello stupore.

### Riga 11: `DamageDice.toggleable` (3)

Clobber, Demolish Defenses (2). `toggleable` non è nello schema di `damage-dice.ts`. L'app usa l'interruttore della `RollOption` dello stesso talento **[provato]**: Clobber +1 dado; Demolish Defenses +1 dado, e **+2 (non +3)** con anche «bersaglio provocato». Non ho guardato come il pannello scrive l'etichetta del secondo interruttore (`target:effect:taunt:{actor|signature}`): in «Da ricontrollare nel browser».

### Riga 12: `FlatModifier.ability` (7)

Foundry: il valore è il modificatore di quella caratteristica. Nessun lettore generico, ma ogni fonte ha il suo codice:

| Fonte | Dove | Prova |
|---|---|---|
| Officer's Medical Training | `recalcAbilitiesSkills.ts` (Int se è più alta della Sag) | [provato]: Medicina passa a `int` |
| Takedown Expert | `investigatorDeviseStratagem.ts` | [provato]: la spunta compare sul Colpo |
| Athletic Strategist | `situationalEffects.ts` (spunta su Atletica) | [codice] |
| Devise a Stratagem | `investigatorDeviseStratagem.ts` | [codice] |
| Elemental Blast | `kineticistBlast.ts` (`getBlastStrengthDamage`) | [codice] |
| Thief | `pf2e-math.ts` (`usesThiefDexDamage`) | [codice] |
| Way of the Spellshot | `recalcDefenses.ts` (Int per la CD di classe) | [codice] |

Ho controllato che il lettore esista, non ho rifatto i conti di ogni privilegio.

### Riga 13: `FlatModifier.requireInvestment` (3)

Thunder Helm (2), Containment Contraption, `false`. Nome non presente nello schema di Foundry (`requiresInvestment`). I due oggetti hanno il tratto `invested` e l'app chiede l'investitura **[codice]**. Solo description; non trovati nei .txt.

### Riga 15: `GrantItem.allowDuplicate` (201, tutte `false`)

Foundry: se il personaggio ha già un oggetto con quella origine non ne crea un altro. È quello che fa ogni destinazione dell'app:

| Destinazione concessa | Casi | Dove si evita il doppione |
|---|---|---|
| azioni (`actionspf2e`, avventure, bestiario) | 56 + 7 + 1 | `characterActions.ts` (`includedActionIds`) [codice] |
| scelta dinamica | 46 | segue la destinazione scelta |
| privilegi di classe e di stirpe | 35 + 7 | insieme di privilegi per nome [non verificato uno per uno] |
| talenti | 23 | `featSelection.ts` (`applyGrantedFeats` salta un talento già posseduto); `originGrants.ts` per retaggio e background (N19, già sulla base) [codice] |
| oggetti | 13 | `grantedItems.ts` (registro fonte e oggetto; niente seconda copia di un oggetto avuto a mano) [codice] |
| condizioni | 12 | condizioni derivate (`grantedConditions.ts`) [non verificato il cumulo di due fonti] |
| incantesimi | 1 | Read the Land → Commune [non verificato] |

Metodo: raggruppamento per categoria e pacchetto, non ho aperto le 201 fonti. 90 stanno in privilegi di classe (`dedicated`). La riga resta legata a N19: nessun difetto nuovo trovato.

### Riga 19: `Resistance.override` (1)

The Devil Inside, `10 + floor(livello/2)` con `override`. In Foundry sostituisce la resistenza dello stesso tipo anche se più alta. **[provato]** al 12° la scheda mostra «fuoco 6» e «fuoco 16 [situazionale]»: le resistenze non si sommano e il 16 è sempre il più alto, quindi la sostituzione non cambia il risultato. Cheliax, Infernal Inheritance, «The Devil Inside» (stesso testo della description): la resistenza della dedica si somma a quella dell'incantesimo, cioè 16.

### Riga 20: `RollOption.alwaysActive` (109)

Foundry (`resolveValue`): l'opzione è sempre vera e l'interruttore serve solo a scegliere la sotto-opzione (di partenza la `selection`, altrimenti la prima). Serve `toggleable` con sotto-opzioni.

- Per categoria: 60 in categorie lette (talenti 34, retaggi 3, ascendenze 4, oggetti 19), 43 in privilegi di classe (dedicati), 6 in azioni (non lette).
- **«Sempre vera» conta solo per chi legge l'opzione nuda** (senza `:valore`): in tutti i dati sono **2** regole, Godling Dedication (flag del tipo di danno, serve la scelta) e Cry Havoc! (azione).
- Il resto è «quale sotto-opzione di partenza». L'app non sceglie per il giocatore (`featDailyPicks.ts`, salvo l'elenco `DEFAULT_OPTION_PICKS`): per scelte di preparazione o del momento è giusto così. Per il valore iniziale **non ho letto le description una per una**: ho fatto una ricerca per parole chiave («default», «initially», «when you invest», «returns to»…) su quelle delle fonti lette, saltando `change-shape` e `blood-magic`. Valori iniziali veri: solo The Brass Dwarf (riga 23) e Rowan Rifle. Che la scelta mancante sia **visibile** al giocatore (cioè che l'app la chieda davvero) non l'ho verificato.
- `change-shape` e `blood-magic` hanno comandi propri dell'app.
- **Non controllati uno per uno:** i 43 dei privilegi (epiteti, stirpi, debilitazioni) e le interfacce di scelta delle singole fonti.
- **Chiavi anche in V03:** The Brass Dwarf, Rowan Rifle, Cry Havoc!, Elemental Evolution, Proteankin, Versatile Mutation (loro D4), Wand of Chromatic Burst (4 e 7).

### Riga 21: `RollOption.disabledValue` (57: 55 `false`, 2 `true`)

Foundry: vale **solo** quando `disabledIf` blocca l'interruttore (e non c'è `alwaysActive`); non è «il valore a interruttore spento». Es.: finisher senza panache, posture non attive, ampliamenti psichici senza l'amp.

- **55 `false`:** nell'app, per le fonti che non sono privilegi di classe, la lettura generica salta le opzioni con `disabledIf` (`activeRules.ts`, `applyRollOptionRules`; eccezione: gli interruttori di oggetto che compaiono dopo la scelta di un modo, come Shawl of Seasons): quella lettura non le accende da sola. Per i privilegi di classe l'opzione segue `disabledIf`. Non ho controllato uno per uno i moduli dedicati che offrono un interruttore proprio (finisher, posture, ampliamenti).
- **2 `true`:** Ascended Celestial Dedication (nimbo forzato con Channel Divine Spark): l'aura ha `includesSelf: false`, quindi sulla scheda di chi la emana non cambia niente; agli alleati arriva dal catalogo delle offerte [codice, non provato]. Dragon Instinct (`draconic-rage`): l'ira del drago è codice a mano (riga 9).

### Riga 22: `RollOption.domain` (194, nessuna `all`)

Foundry: l'opzione è visibile solo ai tiri di quel dominio. L'app la rende globale (`effectInstances.ts` la usa solo per riconoscere un'opzione semplice).

- Script su tutti i dati: **0 casi** in cui una regola **dello stesso oggetto** usa l'opzione con un selettore fuori dal dominio. Dentro un oggetto, quindi, ignorare il dominio non applica niente di più.
- Fra oggetti diversi l'unica cosa in comune sono i **nomi condivisi**: `playing` (28 famiglie di strumenti) e `terrain:forest` (Root Boots, Wildwood Ink). Nell'app è un interruttore solo: con due strumenti **entrambi** in uso, «sto suonando» accende i bonus di tutti e due (per esempio il +1 ai Riflessi del Fiddle of the Maestro mentre si suona l'altro). Caso di confine, non lo conto come difetto del campo.
- Fra oggetti diversi lo script trova anche **Spirit-Singer** (4 versioni), che legge `playing` **senza definirlo**: tutte le segnalazioni «fra oggetti» sono sue. **[provato]** da solo non ha una riga nel pannello; i suoi due bonus sono spunte sul tiro con la condizione scritta.
- Limiti dello script: ha guardato solo le regole con un selettore (quelle senza, come `Aura`, `Note` senza selettore o `RollOption` a catena, non sono state confrontate); il confronto «selettore dentro il dominio» è un raggruppamento per famiglie (danno, attacco, CA, salvezze, abilità, Percezione) scritto per questo triage, non la logica di Foundry.

### Riga 25: `SubstituteRoll.required` (5)

Foundry: la sostituzione è già selezionata quando il predicato passa. Chronoskimmer Dedication (3): **[provato]** scelta «stabilizza», `getInitiativeSubstitution` restituisce 10; senza scelta si tira normale. Equivale. Dark Archive (Remastered): le tre opzioni sono una scelta quando tiri iniziativa. Le 2 regole di Fortune's Coin: riga 26.

### Riga 26: `SubstituteRoll.selectors` (2)

Fortune's Coin e versione di platino, `["attack","check"]`. Nello schema di `substitute-roll.ts` c'è `selector` (singolare, predefinito `check`), non `selectors`. L'app legge le sostituzioni solo per l'iniziativa: **[provato]** nessuna riga né spunta per la moneta. Treasure Vault: reazione dopo un tiro o attacco fallito, si lancia la moneta e col serafino il dado vale 12 (14 il platino). È un valore che il giocatore sostituisce a mano dopo il tiro: la description basta.

## Fuori dalle 26 righe (visti durante le prove, non corretti)

1. **Rowan Rifle:** la scelta del tipo c'è nelle opzioni dell'arma (`WeaponOptionsModal.tsx` la salva in `ruleChoices`, come dice anche V03), ma con «freddo» o «sonico» salvati il Colpo calcolato resta «fuoco» **[provato]** su `getEquippedStrikeItems` / `getStrikeLine`. `applyWeaponOwnDamageType` applica solo le `DamageDice` con `override.damageType`, e qui la regola è una `DamageAlteration` **[codice]** (K16 la dà coperta). Da confermare nel browser; description: Season's Cycle cambia il tipo fino all'alba.
2. **Power Suit / Subterfuge Suit su chi non è l'inventore:** il Guerriero risulta **addestrato** **[provato]**; Guns & Gears (Remastered): tutti tranne l'inventore sono non addestrati nell'armatura innovazione. È la regola `AdjustModifier` della riga 8, che la scheda non applica. Basso (serve indossare l'armatura di un altro).
3. **`disabledIf` rispettato solo per i privilegi di classe** (`activeRules.ts`): per talenti e oggetti l'opzione non diventa interruttore. Solo letto nel codice: non so quali talenti ne risentano (es. Armored Resistance).
4. **Interruttore `playing` condiviso** fra strumenti (riga 22).

## Proposta di lotti (7 difetti)

Sei difetti in tre sessioni mie (nomi `V02-…`: «3F» nel piano è già un altro lotto); il settimo, Il Nano d'Ottone, sta nel lotto «3D-fix A» di V03. I file dell'app dei lotti sono disgiunti fra loro e da quelli di «3D-fix A» (`itemToggleStats.ts`, `itemRuleChoices.ts`, `ItemRuleChoices.tsx`) e «3D-fix B» (`featInlineDamage.ts`, pannello Azioni).

| Lotto | Punti (gravità) | File probabili | Nota |
|---|---|---|---|
| **V02-a difese** | Protezione dell'Armigero (alta); resistenza doppia (media) | `utils/recalcDefenses.ts`, `components/desktop/DefensePanel.tsx`, stampa, tipi, i18n | fare per primo; prima del codice cercare tutti i lettori del grado d'armatura |
| **V02-b bonus da un tiro** | `removeAfterRoll` (media); Overdrive da fuoco (bassa) | `utils/recalcEffects.ts`, `utils/situationalEffects.ts`, `utils/spentEffects.ts`, `utils/classFeatureStrikes.ts` | tocca il pannello: lanciare `situationalNoChange`; aspetta la risposta alla domanda |
| **V02-c piccoli** | Adozione di Stirpe (media); Torcia (bassa) | `data/errataSystem.ts`, `utils/grantedUnarmedStrikes.ts` | possono cambiare fixture QA e la base K16 |
| *(3D-fix A di V03)* | Il Nano d'Ottone (media) = loro D2 | `utils/itemRuleChoices.ts`, `components/desktop/gear/ItemRuleChoices.tsx` | cambia anche chiavi di `DEFAULT_ON_KNOWN`; controllare Rowan Rifle e Cry Havoc! |

- **Elenco noto:** tutti i lotti toccano `ruleFields.known.ts` (righe diverse). Per la regola del piano (CR come CMP) unirli uno alla volta e rilanciare l'audit sullo stato unito. Una riga va tolta solo se il fix fa leggere il campo (o se l'errata lo fa sparire, riga 16); se il fix passa da codice dedicato la riga resta e cambia motivo.
- **Righe innocue (19):** si possono riscrivere come `eccezione: …` con il motivo della tabella, in un passaggio solo di soli commenti e motivi. Le righe con un caso difettoso su più casi (9, 17, 23) non diventano eccezioni finché il caso non è chiuso.

## Decisioni richieste

1. **Bonus che valgono per un tiro solo** (Aid, Mythic Allies, Hand Chords e simili): quando li accendi, li vuoi come **spunta sul tiro che si spegne da sola dopo quel tiro**, come funziona già oggi Sure Strike, invece che sommati ai numeri della scheda finché non li togli a mano? **Consiglio: sì.** Conseguenze da sapere: la colonna dell'attacco non includerebbe più il bonus (lo si vede spuntandolo nel tiro), e con i dadi veri, senza tirare dall'app, l'effetto si spegne a mano come oggi.

## File e comportamento

Solo questo report. Il comportamento dell'app non cambia.

Altri lettori controllati: per ogni riga il lettore del campo o il codice dedicato citato sopra. Per i dati che un fix cambierebbe **non** ho fatto il giro completo di tutti i lettori (stampa, sessione GM, mobile): va fatto nel lotto, soprattutto per il grado d'armatura (riga 17).

## Comandi eseguiti (con risultato)

- `git fetch` e `git checkout -B claude/triage-3d-v02 origin/lavoro/migliorie-6`: ok.
- `npm run generate:pf2e-data`: ok, dati invariati.
- Script di raccolta e prove con `vite-node` e `node`, tutti nello scratchpad (non nel repo): le uscite sono riportate sopra.
- **Non lanciati** (brief: niente comandi pesanti, non servono): test, `tsc -b`, lint, audit, `check:delegato`. **test:guardie: non lanciato**, il diff è solo un documento.

## Checklist (DELEGA)

1 test rosso: n.a. (nessun fix). 2-3 stringhe e nomi inglesi: n.a. (nessun testo dell'app). 4 slug e `_id`: n.a. 5 livello: n.a. 6 righe inerti: n.a. (nessuna riga aggiunta). 7 dati calcolati salvati: n.a. 8 desktop e mobile: n.a. 9 doppia applicazione: n.a.; per i lotti vedi i moduli dedicati citati (righe 9, 12, 17). 10 il report dice quello che fa il codice: sì, con [provato] / [codice] e i non verificati dichiarati. 11 regola dal manuale: sì dove indicato; «solo description» dove manca. 12 advisor: sì. 13 estensioni in blocco: no; le fonti delle righe piccole sono elencate una per una, le quattro grandi per gruppi. 14 test dell'area: n.a. 15 tutte le strade del dato: no, restano da cercare per i fix (riga 17 in particolare). 16 collisioni: vedi nomi di opzione condivisi (riga 22).

## Test visti rossi prima del fix

Nessuno: nessuna correzione.

## Da ricontrollare nel browser

Niente da questo lavoro. Utile prima dei fix (1440 e 375):

- Personaggio, Difesa: Mago con Protezione dell'Armigero e Hellknight Breastplate: CA mostrata (attesa dal manuale: +6 rispetto a oggi al 4°).
- Rowan Rifle nell'inventario: cambiare il tipo di danno e guardare la carta del Colpo.
- Guardiano con Demolish Defenses: etichetta del secondo interruttore nel pannello situazionale (deve essere leggibile, non l'atomo grezzo).
- Inventario: investire Entertainer's Cincture (e un Broadleaf Shield impugnato) **senza** fare la scelta: si capisce che c'è una scelta da fare? (riga 20)
- Personaggio con Elemental Existence: la casella di Adozione di Stirpe e il catalogo dei talenti di stirpe (riga 16).

## Non verificato

- Versione del sorgente Foundry nel repo rispetto ai dati 8.6.1.
- Righe 15, 20, 21, 22: per gruppi, non fonte per fonte.
- Riga 17: gli altri lettori del grado d'armatura (pannelli, stampa, sessione GM); Heavy Construction non provata sul risultato.
- Riga 14: scadenza a fine turno degli effetti da 1 round.
- Righe 20: description cercate per parole chiave; visibilità di una scelta mancante.
- Manuali non letti per: Ancestral Form, Mythic Allies, Hand Chords, Vanguard's Shield, Cutting Eye, Saoc Astrology, Shadowpiercer, Brass Dwarf, Vile e Whispering Remnant, Elemental Existence, Thunder Helm, Containment Contraption, fonti della riga 12.

## Advisor

Due consultazioni.
1. Prima dell'analisi: mi ha fatto leggere DELEGA e MAPPA, prendere il comportamento di Foundry dal sorgente e non dalle note (da lì `disabledValue`, `alwaysActive` e i nomi di campo che Foundry non legge), e cercare il codice dedicato prima di chiamare qualcosa difetto.
2. Dopo il primo commit: classificazione confermata. Ha fatto aggiungere la sovrapposizione con V03 (da lì Il Nano d'Ottone allineato a «media» e spostato nel loro lotto), verificare se «oread» è fra le scelte (non c'è: riga 16 da bassa a media), rinominare i lotti, restringere le affermazioni sul metodo delle righe 4, 20 e 22, segnare la riga 14 e completare le sezioni di DELEGA.

## Candidato strumento e hook

- Candidato strumento: ogni regola `Strike` dei dati deve produrre un'arma o stare in un elenco di eccezioni (oggi `ruleToWeapon` restituisce `null` in silenzio: la Torcia).
- Candidato strumento: K16 conta il tipo come gestito anche se un campo discriminante (`MartialProficiency.kind`) manda la regola in un ramo che nessuno legge; per i campi di quel genere serve un controllo sul valore, non solo sul nome del campo.
- Candidato hook: `cd <cartella> && cmd` che sposta la cartella di lavoro → subshell (ripetuto una volta in questa sessione, lezione già scritta).
- Candidato hook: `sed -i` su un file di prova nello scratchpad → Edit (ripetuto una volta; l'hook esistente l'ha bloccato).
