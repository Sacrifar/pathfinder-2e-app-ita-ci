# Triage 3D-2: V01 (campi di forma) e V03 (spunte accese di partenza)

Branch `claude/triage-3d-v01-v03`, base `lavoro/migliorie-6` (9f5c11bfb). Solo analisi: nessuna modifica al codice né agli elenchi noti.

## Esito

| Causa | Righe | Difetto vero | Voluto / innocuo | Da decidere |
|---|---|---|---|---|
| V01 | 47 | 0 | 47 | 0 |
| V03 | 35 | 4 (2 medie, 2 basse) | 27 | 4 (una sola domanda) |

Le righe di V01 sono le 47 voci «bassa» di `UNREAD_FIELDS`; quelle di V03 le 35 di `DEFAULT_ON_KNOWN` ([ruleFields.known.ts](../../src/audit/ruleFields.known.ts)). Le righe «media» di `UNREAD_FIELDS` sono V02 e non le ho guardate.

## Come ho verificato

- **S** = scheda di prova (livello 20) con la fonte, passata per `recalculateCharacter`, `collectSituationalEffects` e dove serve `listFeatDailyPicks` / `getCharacterReach`. Test temporanei, lanciati e poi cancellati.
- **C** = codice del lettore letto o cercato.
- **D** = giudizio sui valori nei dati e sul tipo di campo, **senza** prova per singola fonte.
- La colonna «in Foundry» viene dalla forma dei dati e dalla mia conoscenza del sistema pf2e: **non** l'ho verificata sul codice di Foundry.
- Manuali .txt letti: Eternal Blessing (Player Core), Champion's Aura e Draconic / Spirit Rage (Player Core 2), stendardo (Battlecry!, solo le righe trovate), Warding Jewel (Tian Xia Character Guide). Per le altre righe ho letto la description del JSON (le prime 1500 battute per le fonti di V03), non il manuale. In Secrets of Magic non ho trovato il testo dell'oggetto The Brass Dwarf.
- L'advisor non era disponibile (limite di richieste): la classificazione non ha avuto un secondo parere.

---

## V03: spunte `value: true` che l'app tiene spente

### Come funziona oggi

- L'app accende di partenza solo due cose, entrambe per gli **oggetti** ([itemToggleStats.ts](../../src/utils/itemToggleStats.ts)): le spunte che cambiano i numeri dell'oggetto e l'elenco scritto a mano `DEFAULT_ON_BY_DESCRIPTION` (le due sedie). Lo «spento» scelto dal giocatore è salvato come `off:<spunta>` in `activeToggles`.
- Conseguenza per le **schede già salvate**, se un domani una spunta partisse accesa con lo stesso meccanismo: chi non l'ha mai toccata la troverebbe accesa alla riapertura; chi l'aveva accesa la tiene accesa. Chi l'aveva accesa e poi spenta non ha un `off:` salvato (oggi lo scrivono solo le spunte accese di partenza), quindi la ritroverebbe accesa.
- Oggi, per tutte le righe qui sotto, una scheda salvata vede esattamente quello che vede una nuova: spento, salvo ciò che il giocatore ha acceso.

### Difetti veri

**D1. `equipment/Head Gem|has-sarangay-head-gem` (media).** Prova S.
- Dati: RollOption `toggleable`, `value: true`, `requiresEquipped: false`. Foundry: la gemma c'è finché non si toglie la spunta. La leggono Warding Jewel (2 Resistance), Deflecting Jewel (`disabledIf`) e Convocation of Earth and Moon (Aura).
- App: con Warding Jewel **senza** l'oggetto in inventario compaiono perforanti 5 e taglienti 4, segnate «condizionali». Mettendo **addosso** Head Gem le due resistenze **spariscono**; tornano (non più condizionali) solo accendendo la riga nel pannello.
- Al tavolo: un sarangay che registra la sua gemma perde le resistenze del talento. Il testo (Tian Xia Character Guide: «While you possess your head gem, you gain resistance 2 to piercing damage and resistance 1 to slashing») chiede solo di possederla.
- Fix proposto: partire accesa (voce in `DEFAULT_ON_BY_DESCRIPTION`, [itemToggleStats.ts](../../src/utils/itemToggleStats.ts)). Da controllare nel fix: quel meccanismo richiede `isItemActive`, mentre i dati dicono che vale anche non indossata; e se senza oggetto un sarangay deve avere la resistenza piena invece che «condizionale».
- Scheda salvata: con la gemma addosso e mai toccata la riga, le resistenze riappaiono.

**D2. `equipment/The Brass Dwarf|brass-dwarf-resistance` (media).** Prova S.
- Dati: RollOption `alwaysActive`, `selection: "fire"`, 7 sotto-opzioni; Resistance con tipo preso dalla scelta, valore = livello.
- App: oggetto investito senza scelta → **nessuna resistenza**. Scegliendo «fuoco» nel dettaglio dell'oggetto (`ItemRuleChoices`) compare fuoco 20: la regola funziona, manca solo il valore di partenza.
- Testo (description): «When you invest The Brass Dwarf, you gain resistance to fire equal to your level».
- Fix proposto: partire con `selection` quando il giocatore non ha scelto, in `getItemSelections` ([itemRuleChoices.ts](../../src/utils/itemRuleChoices.ts)) e nel select di `ItemRuleChoices.tsx`. È lo stesso campo della riga V02 `RollOption.selection`: farlo in un solo lotto. Applicare `selection` in generale tocca anche Rowan Rifle (fuoco, uguale al danno base) e Cry Havoc!: controllarli.
- Scheda salvata: chi non ha scelto vede comparire fuoco = livello; chi ha scelto non cambia.

**D3. `actions/Cry Havoc!|cry-havoc` (bassa).** Prova C; schermata non provata.
- Dati: sotto-opzione 1-9 (compagni di squadra che partecipano), di partenza 1; `DamageAlteration` aggiunge `2 × scelta` dadi al contundente e al sonoro.
- App: `src/utils`, `src/components`, `src/hooks` e `src/data/*.ts` non nominano `cry-havoc`, e la categoria `actions` non è letta dalle regole. Restano il testo e il tiro di base scritto nel testo (2d6 + 2d6).
- Testo: «plus an additional 2d6 bludgeoning and 2d6 sonic damage for every squadmate participating».
- Fix proposto: scelta del numero di partecipanti sul tiro dell'azione (stessa famiglia di [featInlineDamage.ts](../../src/utils/featInlineDamage.ts)). Scheda salvata: parte da 1, niente da migrare.

**D4. `feats/Versatile Mutation|versatile-mutation-damage` (bassa).** Prova C; **non** provata su una scheda.
- Dati: scelta del tipo di danno di Spit Ambient Magic (contundente, tagliente, perforante; dall'8° anche l'energia scelta), `DamageAlteration` su `spit-ambient-magic-inline-damage`.
- App: nessun file di `src/utils`, `src/components` o `src/data/*.ts` nomina `spit-ambient-magic`; il tiro nel testo dell'azione è `[piercing]` e il rilevatore delle alterazioni in linea (`ruleCoverage.ts`) accetta solo selettori che corrispondono a un talento. Non ho controllato se il pannello offre la scelta come «scelta del giorno».
- Al tavolo: il tiro esce sempre perforante anche quando il giocatore sceglie un altro tipo.
- Fix proposto: far arrivare la scelta al tiro dell'azione. Scheda salvata: perforante resta il valore di partenza.

### Da decidere (4 righe, una sola domanda)

**Domanda per l'utente:** «Alcune aure, per il testo, sono sempre accese finché non le sospendi tu (aura del Campione, stendardo del Comandante, Benedizione eterna). Oggi nell'app vanno accese a mano. Vuoi che partano accese, lasciando la spunta per spegnerle?» **Consiglio: sì.** Si spegne con un tocco; la regola «mai sempre attivi» resta rispettata perché resta un interruttore. Se la risposta è no, le quattro righe diventano eccezioni.

| Riga | Cosa fa l'app oggi | Cosa cambia al tavolo | Testo |
|---|---|---|---|
| `classfeature/Champion's Aura\|champions-aura` | S: la classe da sola non ha riga; con Aura of Determination c'è `self:effect:champions-aura`, spenta | chi non la accende non vede il bonus del talento d'aura | si può sospendere con un'azione; finisce se si è privi di sensi |
| `classfeature/Commander's Banner\|commanders-banner` | S: riga `commanders-banner`, spenta; C: l'offerta agli alleati (`allyBuffCatalog.ts`, `requiresToggle`) nasce solo con la spunta | manca la spunta del +1 contro paura sul tiro Volontà, e gli alleati non ricevono lo stendardo | vale finché lo stendardo è visibile e in tuo possesso; si può sospendere |
| `feats/Commander Dedication\|commanders-banner` | S: nessuna riga propria; con Blazing Banner c'è la riga dell'oggetto (`self:effect:blazing-banner`) | poco: il testo non dà il bonus a Volontà; la spunta conta per le offerte e gli oggetti stendardo che la leggono (non provati uno per uno) | stendardo di 9 m per le tattiche |
| `feats/Eternal Blessing\|eternal-blessing-active` | S: riga `self:effect:eternal-blessing`, spenta | il +1 al tiro per colpire manca finché non si accende | «You're continuously surrounded by a bless spell» (Player Core) |

Effetto su schede salvate se si risponde sì: vedi «Come funziona oggi». Serve un acceso di partenza anche fuori dagli oggetti (oggi non c'è).

### Voluto o innocuo (27 righe): proposta di eccezione dell'audit

**Solo luce o icona del segnalino (9).** La spunta è letta solo da `TokenLight` / `TokenEffectIcon`; l'app non ha segnalini. Motivo proposto: «eccezione: accende solo luce e icona del segnalino di Foundry». Prova S (nessuna riga, nessun campo cambiato) più D sui dati.

| Riga | Nota |
|---|---|
| `equipment/Ghost Scarf\|ghost-scarf-light` | il +1 alla Percezione contro le infestazioni è un'altra regola ed è offerto sul tiro |
| `equipment/Golden Blade of Mzali\|lit-golden-blade` | la riga `used-elemental-form` è un'altra spunta |
| `equipment/Life-Saver Mail (Greater)\|lit-life-saver-mail` | |
| `equipment/Life-Saver Mail\|lit-life-saver-mail` | |
| `equipment/Mechanical Torch\|lit-mechanical-torch` | anche la forma (cono o emanazione) è solo luce |
| `equipment/Monarch\|lit-monarch` | |
| `equipment/Serithtial\|lit-serithtial` | la resistenza al vuoto è condizionata al nemico, non a questa spunta |
| `feats/Halo\|halo-active` | |
| `heritages/Ancient Scale Azarketi\|phosphorescent-spots` | la scurovisione è un'altra regola |

**Spente è giusto: il testo chiede una condizione o un'azione (6).**

| Riga | App (prova) | Motivo proposto |
|---|---|---|
| `equipment/Splithead Bow\|splithead-bow-healing` | S: riga di guarigione rapida, spenta | vale solo in combattimento e si ferma dopo le attivazioni |
| `feats/Interrogate\|interrogate` | S: riga +2, spenta | il +2 vale solo contro la stessa religione o chi la finge: acceso sarebbe sempre sommato |
| `feats/Wings of Bone and Sinew\|wings-of-bone-and-sinew` | S: riga volare 9 m, spenta | serve un'azione che distrugge un servitore e dura 1 minuto (illimitata dal 16°) |
| `feats/Triangulate\|triangulate` | C: spunta sul tiro a distanza (`weaponOptionalModifiers.ts`) | serve che tu e l'osservatore vediate il bersaglio |
| `effects/Spell Effect: Bit of Luck\|bit-of-luck` | S: spunta «tira due volte» sul tiro salvezza con l'effetto acceso | l'errata toglie la condizione: accendere l'effetto basta |
| `feats/Jotun's Heart\|jotuns-heart-reach` | S: portata 3 m senza posa, 4,5 m con la posa | la spunta della posa accende anche questa (`strikeReach.ts`) |

**Gestite da comandi propri (6).**

| Riga | App (prova) | Motivo proposto |
|---|---|---|
| `classfeature/Dragon Instinct\|draconic-rage` | C: casella dell'ira (`RageToggle`, `instinctEmpowered`), spenta | testo «While raging, you **can** increase»: è una scelta |
| `classfeature/Spirit Instinct\|spirit-rage` | C: stessa casella; con essa anche Tocco Spettrale | come sopra |
| `feats/Elemental Evolution\|evolution-damage` | C: scelta del tipo nel modale del Barbaro (`activeRage.elementalEvolution`) | si sceglie a ogni ira |
| `feats/Forcible Energy\|spellshape` | C: barra Plasmaggio e promemoria del Mago | il plasmaggio si arma prima del lancio |
| `feats/Seneschal Spell\|spellshape` | C: barra Plasmaggio | come sopra, una volta all'ora |
| `feats/Spiritual Secret\|spellshape` | C: barra Plasmaggio (`spellshapeEffects.ts`) | come sopra |

**Scelta di un tipo di danno o di resistenza (4).**

| Riga | App (prova) | Motivo proposto |
|---|---|---|
| `equipment/Rowan Rifle\|rowan-rifle-damage` | S + C: il Colpo è già `fire`; il cambio si sceglie nelle opzioni dell'arma (componente letto, non provato a schermo) | il valore di partenza coincide col danno base |
| `equipment/Wand of Chromatic Burst (4th-rank)\|chromatic-burst` | C: scelta nel dettaglio dell'oggetto | tipo del tiro nel testo, deciso quando si usa lo scoppio (con Armatura Cromatica attiva) |
| `equipment/Wand of Chromatic Burst (7th-rank)\|chromatic-burst` | come sopra | come sopra |
| `feats/Proteankin\|proteankinResistance` | S: scelta del giorno offerta (acido, elettricità, sonoro), vuota di partenza | il testo chiede di tirare a caso ogni giorno: nessun valore giusto da preimpostare |

**Non tocca la scheda del giocatore (2).**

| Riga | Motivo proposto |
|---|---|
| `auraEffects/Effect: Glorious Banner\|glorious-banner` | −2 a Volontà per chi **subisce** lo stendardo altrui (i nemici); non è nella libreria degli effetti (S) |
| `battleForms/Spell Effect: Monstrosity Form\|shrouded` | accende un'aura senza effetti (solo raggio e tratti) della forma fenice (D) |

---

## V01: campi di forma o di Foundry

**Nessun difetto trovato.** Tutte e 47 le righe possono diventare «eccezione: …». Quasi tutto è giudizio sui dati (D): dove un campo poteva toccare un numero ho controllato il lettore (C o S). Non ho provato fonte per fonte.

I conteggi sono quelli di `KNOWN_CASES` (tutte le categorie); gli esempi vengono dalle categorie lette, dove a volte sono di meno.

| # | Campo (casi) | Valori ed esempi | In Foundry | Nell'app | Al tavolo / motivo dell'eccezione | Prova |
|---|---|---|---|---|---|---|
| 1 | `ActiveEffectLike.phase` (42) | `beforeDerived` / `afterDerived`: Ageless Spirit, Lunge, Jotun's Heart | fase di calcolo | ordine proprio del ricalcolo | niente: l'ordine è dell'app | D |
| 2 | `AdjustDegreeOfSuccess.type` (73) | `skill`, `save`, `saves`, `skills`: Cold Minded, Steady Balance | genere di prova | decide dal `selector` | il `selector` dice già il tiro | C, D |
| 3 | `AdjustStrike.itemType` (1) | `weapon`: Shield Augmentation | tipo di oggetto bersaglio | tratta lo scudo designato | già coperto da codice dedicato | C |
| 4 | `AdjustStrike.priority` (1) | 150: Sanctified Soul | ordine | ordine proprio | una sola regola | D |
| 5 | `Aura.radius` (133) | 30, 15, 60, formula del campione: Marshal Dedication, Eternal Blessing | raggio del cerchio in gioco | portate scritte a mano nelle offerte agli alleati; nessuna mappa | nessun numero della scheda ne dipende. Non ho confrontato i raggi scritti a mano con questi | D |
| 6 | `Aura.traits` (43) | `[]`, emotion/mental, auditory/visual | tratti dell'aura | non li legge | chi è immune lo decide il tavolo | D |
| 7 | `ChoiceSet.actorFlag` (19) | `true`: Draconic Aspect, Gird Champion | copia la scelta sull'attore | usa la scelta salvata | ho cercato i flag di 11 fonti nelle regole delle categorie lette: nessuna regola li legge per quella via (nome del flag ricavato da `flag` o `rollOption`) | C |
| 8 | `ChoiceSet.allowNoSelection` (2) | Bloodline Mutation, Core Cannon | scelta facoltativa | scelta non fatta = nessun effetto | stesso risultato (Core Cannon citato in `coreCannonRune.ts`) | C, D |
| 9 | `ChoiceSet.allowedDrops` (15) | Pitborn, Basic / Greater / Major Lesson, Devout Blessing | cosa si può trascinare | selettori propri, nessun trascinamento | riguarda solo il trascinamento. Non ho confrontato le opzioni dei selettori con questi filtri | D |
| 10 | `ChoiceSet.priority` (10) | 1, 30, 90, 95: Versatile Mutation, Gildedsoul | ordine delle domande | ordine proprio | nessun numero | D |
| 11 | `CraftingAbility.batchSizes` (1) | Munitions Crafter: 4 per dose di polvere | pezzi per lotto | gli slot dell'app non lo modellano; il testo c'è | il conto si fa dal testo | C, D |
| 12 | `CraftingAbility.craftableItems` (23) | `item:trait:snare`, `talisman` | filtro degli oggetti fabbricabili | nessun filtro: `craftingSlots.ts` conta solo trappole, congegni ed erbe | l'app non impone limiti: scelta del tavolo | C |
| 13 | `CraftingAbility.isPrepared` (3) | `true`: Snarecrafter, Snare Specialist / Genius | preparati ogni giorno | le trappole preparate hanno codice proprio | stesso risultato | C |
| 14 | `CraftingAbility.label` (10) | nomi delle capacità | titolo del riquadro | titoli propri | solo testo di Foundry | D |
| 15 | `CraftingAbility.maxItemLevel` (3) | `floor(livello/2)`: Talisman Dabbler / Esoterica, Snare Genius (Gremlin) | livello massimo fabbricabile | non lo impone | limite scritto nel talento | C, D |
| 16 | `CraftingAbility.priority` (7) | 60 | ordine | ordine proprio | nessun numero | D |
| 17 | `CreatureSize.resizeEquipment` (10) | `true`: Dire Growth, Jotun's Heart | ridimensiona l'equipaggiamento | nessun lettore di Ingombro o armi usa `getCharacterSize` (cercato) | l'app non cambia né limiti né Ingombro con la taglia, quindi non si sbilancia | C |
| 18 | `DamageAlteration.priority` (2) | 110 Energized Spark, 150 Ceremony of Sun's Gift | quale sostituzione vince | ordine proprio | conterebbe solo con due sostituzioni insieme; non provato | D |
| 19 | `DamageDice.tags` (5) | `["exemplar"]` | etichetta scelta da altre regole | nessuna regola trovata che cerchi quell'etichetta nei dadi (i filtri `item:tag:exemplar-*` guardano gli oggetti) | etichetta senza lettori | C |
| 20 | `EphemeralEffect.affects` (12) | `origin`: Cringe, Flashy Dodge | su chi cade l'effetto | tipo senza lettore generico; K16 registra le forme con motivo | effetto sul bersaglio o su chi attacca | C |
| 21 | `EphemeralEffect.alterations` (5) | note «fallimento», CD: Elegant Buckler, Perfect Protection | annotazioni sull'effetto | non lette | come 20 | D |
| 22 | `EphemeralEffect.predicate` (27) | copertura, primo round, bersaglio spaventato | quando si applica | il fuori guardia è una spunta sul tiro (`strikeActionTicks.ts`) | come 20 | C |
| 23 | `EphemeralEffect.selectors` (30) | tiri a cui si applica | idem | idem | come 20 | C |
| 24 | `EphemeralEffect.uuid` (30) | Off-Guard, Effect: Cringe… | quale effetto | idem | come 20; non ho rivisto qui le forme ignorate di K16 | D |
| 25 | `FastHealing.details` (1) | stringa vuota: Effect: Repair Module | testo aggiunto | non mostrato | è vuoto | D |
| 26 | `FlatModifier.ac` (1) | `shield-paragon-ac` | nome interno | usa il `selector` | etichetta interna | D |
| 27 | `FlatModifier.fromEquipment` (3) | `false`: Scales of the Dragon, Animal Skin | non conta come bonus da oggetto per chi lo cerca | decide la sovrapposizione dal tipo di bonus | il tipo basta | D |
| 28 | `FlatModifier.tags` (12) | `mighty-bulwark`, `curse-marked` | altre regole li scelgono | C: `bonus:tag:` è letto (`adjustModifierRules.ts`, Marchiato dalla Maledizione); Baluardo Possente: stesso tipo di bonus, vale il più alto (non provato) | già coperto | C, D |
| 29 | `GrantItem.onDeleteActions` (15) | `grantee: restrict` | cosa succede togliendo la concessione | ricalcolo da zero | non esiste il caso | D |
| 30 | `GrantItem.priority` (1) | 99: Gildedsoul | ordine | ordine proprio | una regola | D |
| 31 | `Immunity.definition` (1) | `fall-damage`: Angelic Opera Cloak | definisce l'immunità personalizzata | le immunità `custom` prendono il testo da `label` o `definition` (`customLabelText` / `definitionText`); il commento del known dice che il ramo delle immunità non passa `definition` | l'etichetta «FallDamage» basta a dare il testo; riga non provata a schermo | C |
| 32 | `ItemAlteration.definition` (1) | umbone o punte: Agile Shield Grip | quali armi | codice dedicato (`agileShieldGrip.ts`) | già coperto | C |
| 33 | `ItemAlteration.label` (72) | titoli della riga aggiunta: Blood Magic, Mindshift, Unstable | titolo nella descrizione | non aggiunge righe con quel titolo | solo presentazione; le alterazioni `description` in sé non sono oggetto di questa riga | D |
| 34 | `ItemAlteration.phase` (1) | `afterDerived`: Poison Weapon | fase | ordine proprio | nessun numero | D |
| 35 | `ItemAlteration.priority` (155) | 121, 119, 160, 19, 151 | ordine | letta solo per il recupero dai persistenti | negli esempi visti aggiungono tratti o allargano aree; non ho controllato tutte le 155 | D |
| 36 | `ItemAlteration.selector` (1) | `{item\|_id}`: Irezoko Tattoo | il proprio oggetto | codice sul proprio oggetto | equivalente | D |
| 37 | `MartialProficiency.label` (104) | nomi dei gruppi di familiarità | nome della competenza | usa `definition` | solo nome | D |
| 38 | `MartialProficiency.priority` (5) | 50 e 15: Advanced Shooter | ordine | grado calcolato dall'app | le due regole di Advanced Shooter hanno condizioni diverse (classe / dedica) | D |
| 39 | `Resistance.priority` (2) | 110: The Devil Inside | ordine | ordine proprio | la sostituzione è `override`, riga V02 | D |
| 40 | `RollOption.count` (8) | Versatile Mutation, dediche da Ranger, Tactical Excellence, Sea Gremlin, Fully Flighted | conta quante volte c'è l'opzione (`:1`, `:2`) | codice a mano per Versatile Mutation (`featPlanChoices.ts`, `repeatableChoiceCopies.ts`) e Tactical Excellence (`repeatableChoiceCopies.ts`) | non ho provato che la seconda scelta tattica si apra alla seconda presa, né Sea Gremlin e Fully Flighted. Nessun lettore di `grants-hunt-prey:N` trovato nei dati | C parziale |
| 41 | `RollOption.phase` (21) | `beforeDerived`, `afterDerived`, `beforeRoll` | fase | ordine proprio | nessun numero | D |
| 42 | `RollOption.priority` (69) | 51, 40, 49, 99… | ordine delle spunte | ordine proprio | solo ordine | D |
| 43 | `Strike.acuity` (1) | `melee`: Fleshgem (Combat) | campo estraneo | ignorato | dato spurio | D |
| 44 | `Strike.options` (1) | `shisk-quills`: Spine Stabber | opzione del Colpo letta da Piercing Quills | il danno di Piercing Quills sul Colpo è provato dall'audit (`STRIKE_SLUG_DICE_PROVEN`, `h1ColpiNaturali.test.ts`) | già coperto | C |
| 45 | `SubstituteRoll.effectType` (3) | `fortune`: Chronoskimmer Dedication | non si somma con altre fortune | non letto | il divieto di due fortune resta al tavolo; non ho provato se l'app lascia combinarle | D |
| 46 | `SubstituteRoll.label` (4) | Assurance, Stabilize… | nome della sostituzione | nomi propri | solo testo | D |
| 47 | `SubstituteRoll.slug` (4) | `assurance`, `fortunes-coin` | identificativo | non serve | identificativo interno | D |

Motivo proposto per l'audit: il testo della colonna «Al tavolo / motivo», preceduto da «eccezione: ». Per le righe 5, 9, 18, 35, 40 e 45 il «nessun effetto» poggia su un controllo non fatto (scritto nella riga): chi le trasforma in eccezioni lo chiuda, oppure le lasci «da verificare (bassa)».

---

## Proposta di lotto

| Lotto | Righe | Contenuto | File | Attese |
|---|---|---|---|---|
| **3D-fix A** (numeri) | D1, D2 | gemma sarangay accesa di partenza; valore di partenza della scelta di Brass Dwarf | `utils/itemToggleStats.ts`, `utils/itemRuleChoices.ts`, `components/desktop/gear/ItemRuleChoices.tsx` | D2 insieme alla riga V02 `RollOption.selection` |
| **3D-fix B** (tiri delle azioni) | D3, D4 | numero di partecipanti per Cry Havoc!; tipo di danno di Spit Ambient Magic | `utils/featInlineDamage.ts` e pannello Azioni | D4: prima una prova su scheda |
| **3D-fix C** (solo se l'utente dice sì) | 4 aure | acceso di partenza fuori dagli oggetti, con `off:` salvato | `utils/situationalToggles.ts`, `utils/itemToggleStats.ts` | risposta dell'utente |
| **3D-eccezioni** (solo `src/audit`) | 27 di V03 e 47 di V01 | motivi «eccezione: …» in `ruleFields.known.ts` | `ruleFields.known.ts` | lascia i numeri di `KNOWN_CASES` come sono |

Il controllo «ogni motivo è scritto» di `ruleFields.audit.test.ts` accetta già `eccezione: …`.

## File, comandi, limiti

- File cambiati: solo questo report.
- Comandi: `npm ci` (il worktree non aveva `node_modules`; senza, `npx vitest` prende una copia in cache e fallisce), `npm run generate:pf2e-data`, tre test temporanei con `vitest.audit.config.ts` e `maxForks=2` (circa 20 s l'uno), poi cancellati; ricerche nei dati con uno script nello scratchpad.
- Non lanciati: test:guardie, audit:effects, suite, `tsc`, lint (nessun codice cambiato).
- Non verificato: niente nel browser; il codice di Foundry; i manuali per le righe non elencate in «Come ho verificato».

## Da ricontrollare nel browser

- Scheda sarangay con Warding Jewel: resistenze prima e dopo aver messo addosso Head Gem (D1).
- The Brass Dwarf investito, senza scelta: pannello difese (D2).
- Azione Cry Havoc! e Spit Ambient Magic: quale tiro offre il testo (D3, D4).

## Decisioni richieste

1. La domanda sulle aure (sezione «Da decidere»).

## Checklist

Analisi senza modifiche al codice: le voci su test rosso, stringhe, i18n, builder-mode, CSS e doppia applicazione non si applicano. Advisor: tentato prima della classificazione, non disponibile. Il report distingue prove su scheda, lettura del codice e giudizio sui dati.
