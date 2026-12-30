## Ricontrollo di bafc698ac (unioni con la base, che ora contiene #706, #708 e #707): 0 alte, 0 medie, 1 bassa. Da correggere prima del merge.

### B1 nuovo: la stampa conta gli investiti senza la regola Trovastrada + pietra
- **Il problema:** `printInventory.getInventoryGroups` scrive `invested.count` con `equipment.filter(i => i.invested).length`, non con `countInvestedItems`. A schermo un Trovastrada con la pietra conta 1 (`GearPanel`, `InvestToggleLogic`), in stampa 2.
- **Cosa succede al tavolo:** con 10 investiti, che sono il limite giusto, la stampa dice «11/10».
- **Correzione:** `invested: { count: countInvestedItems(character.equipment), … }`, più un caso nel test della stampa.
- È l'ultima strada del dato che manca. Sono gli unici tre lettori di `investitureMax`.

### M1, risolto
**`--remerge-diff` delle tre unioni del ramo:**
- **fa6ec9dee**, base cd7aa28f4 con la #706:
  - `ItemFrequency` ha tutte le frequenze della #710 più `'recharge'`;
  - `isShortFrequency`, `isRestoredByHand`, `itemFrequencyLabelKey` e `periodOf` la comprendono;
  - il ciclo per riga della #706 (`moreRows`, il rango per riga, `officialEntry`/`useKey`) ha dentro i filtri `onlyWith` e `resonant`;
  - `spendItemGrantedSpell(…, rowKey, ranks)` tiene sia la chiave di riga sia la riserva di ranghi, con il test aggiornato;
  - `use()` di `define.ts` porta `rankPool`, `onlyWith` e `resonant` anche nelle `moreRows`;
  - la Pietra Eonica prisma rosa resta a `rank: 1`, come nella #706;
  - Ruota Solare in `checkedByHand`;
  - la Luce delle varianti è letta nel testo del Trovastrada (`textFromItem`), quindi la voce a mano dell'Elemental (Air) non serve più.
- **43059504e** (#708): in `BattleFormTab` restano tutte e due le aggiunte: le `noteKeys` del Carapace Litico, e il soffio del Drago delle Nuvole con le condizioni innate.
- **bafc698ac** (#707):
  - una sola `'minute'`, con la chiave `customItem.spellFrequency.once-per-minute`; `itemSpell.frequency.minute` è tolta da EN, IT e test;
  - `PERIODS` tiene 30 minuti e round;
  - la regex «from …» della #707 sta insieme al ramo `constant`;
  - i filtri `onlyWith` e `resonant` stanno insieme alla causa del campione;
  - `noRolls` è nella riga;
  - in `activeRules` e `recalcModifiers` resta `getSpellheartRules` accanto a `ruleEquipment`.

Non si è persa nessuna modifica della #706, della #707 o della #708.

**Terzo Occhio:** `constant(S.detectMagic, 9)`, nota «di rango 9». Il lettore dà `{ rank, frequency: 'constant' }` anche sugli effetti costanti.

### B1 di prima (interferenza), risolto
- **`ruleEquipment()`:** è `activeEquipment` senza i Trovastrada in interferenza e le loro pietre. Con un solo Trovastrada in risonanza restituisce l'inventario attivo così com'è.
- **Lo usano:**
  - regole: `activeRules`, `equipmentRules` (due funzioni), `recalcModifiers`;
  - righe degli incantesimi: `getItemGrantedSpellEntries`;
  - incantesimi conosciuti: `recalcSpells`;
  - sensi: `recalcMovementSenses`;
  - forme: `itemBattleForms`;
  - offerte agli alleati: `allyOffers`;
  - interruttori degli oggetti: `itemToggleStats`.
- **Gli altri lettori di `activeEquipment`** non danno benefici da un Trovastrada o da una pietra: ingombro, mani, stampa dell'inventario, armi impugnate, bastoni, cuori incantati, bacchette rotte, alterazioni delle armature, menu della pietra. Quindi restano giusti così.

---

# Revisione #710: investiti, secondo giro (claude/fix-investiti-2, punta 7a24a61c6)

- **Base:** `lavoro/migliorie-6`. Il ramo parte da 1973dde7c; la base adesso è cd7aa28f4, con dentro la #706 e la #703.
- **Come:** revisione in sola lettura (diff, `merge-tree`, description JSON, GM Core e Lost Omens Character Guide e World Guide). Nessun test lanciato.

## Esito: 0 alte, 1 media, 1 bassa. Da correggere prima del merge.

### M1. Il ramo va unito con la base: 7 conflitti e una regola della #706 che la #710 non segue
1. **Conflitti** (`merge-tree` con la base cd7aa28f4) in `InnateSpellsTab.tsx`, `itemSpells/define.ts`, `itemSpells/invested.ts`, `spellGrantingItems.ts`, `spellGrantingItemsFixed.ts`, `itemGrantedSpellList.ts` e `printSpellPage.ts`. Sono gli stessi punti toccati dalla #706: frequenza `'recharge'`, regola unica dei trucchetti, `moreRows`, `rune`.
2. **Frequenze.** La #710 usa il tipo della #700 (`ItemFrequency`), ed è giusto. Nell'unione:
   - va tenuta `'recharge'` della #706;
   - `isShortFrequency` e `isRestoredByHand` devono comprenderla;
   - va aggiunto il suo caso in `itemFrequencyLabelKey`, che sostituisce la catena di ternari su cui la #706 aveva appoggiato l'etichetta «Si ricarica dopo l'uso»;
   - in stampa va aggiunto il suo periodo in `periodOf`.
3. **La #707 aggiunge anche lei `'minute'`**, con una sua chiave di etichetta. Chi unisce per secondo deve lasciarne una sola, insieme alla sua stringa EN e IT.
4. **Terzo Occhio.** Individuazione del Magico è registrata a rango 0 (Decisione 5), ma il testo dice «as a 9th-rank Detect Magic spell». Per la regola unica della #706, un trucchetto con il rango scritto va a `rank: 9`, e la guardia della base (`readCast` capisce «as a Nth-rank») lo metterà nei problemi anche con una voce in `checkedByHand`. Dopo l'unione la riga va a 9, con la nota coerente.
5. **Le quattro voci a periodo breve aggiunte a `noRankInText`** (Piede Esplosivo, Piramide Perlacea, Amuleto degli Aluum, Filatterio): con la #706 l'elenco è chiuso nei due sensi, quindi la guardia dirà se il rango c'è davvero.

Dopo l'unione la rivedo come ricontrollo, con `--remerge-diff`.

### B1. L'interferenza dei Trovastrada spegne solo le righe risonanti, la regola toglie tutti i benefici
- **GM Core, Wayfinder:** «If you have more than one wayfinder with an invested aeon stone on your person at a given time, destructive interference from their resonance prevents you from gaining benefits from any of them».
- **Cosa fa il codice** (Decisione 9): con l'interferenza restano:
  - i benefici normali delle pietre incastonate (regole Foundry della pietra);
  - la riga Luce dei Trovastrada;
  - gli incantesimi delle varianti.
- **Correzione proposta:** con `resonanceOf === 'interference'`:
  - i Trovastrada in risonanza e le pietre nei loro posti escono da `activeEquipment` per le regole e per le righe, ma restano contati per il limite degli investiti;
  - l'avviso sotto il menu dice che non danno nessun beneficio.
- **Perché è un rilievo:** è un caso raro, ma il testo è esplicito e il punto di aggancio esiste già (`resonatingWayfinders`).

## Punto 5 sul manuale: il resto è giusto
- **GM Core:** «You invest a wayfinder and the aeon stone within it simultaneously, and they count as only one item toward your investiture limit. An invested aeon stone slotted in a wayfinder also grants its resonant power». `countInvestedItems` toglie 1 per ogni Trovastrada investito con almeno una pietra investita.
- **Trovastrada Birisonante** (Lost Omens Character Guide): «two aeon stone slots … without interfering with each other … count as two items». Con 2 pietre il conto fa 3 − 1 = 2, ed è giusto. Un Birisonante e un altro Trovastrada con pietra fanno interferenza, ed è giusto anche questo: il Birisonante «works just like a regular wayfinder».
- **Trovastrada Arcaico** (World Guide): «can hold an aeon stone and activate its resonant power … counts against the limit of one wayfinder»; nel codice ha 1 posto.
- **`InvestToggleLogic`:** il controllo «dopo il cambio, `> limit`» equivale al vecchio «prima, `>= limit`», più il caso della pietra nel Trovastrada.
- **Classificazione risonante / non risonante** delle pietre: a campione corrisponde alla frase «The resonant power allows you to cast…».

## Punti 1-4, 6, 7
1. **Frequenze nuove.**
   - Le frasi corrispondono: «once per minute», «once per round», «once every 30 minutes».
   - La riserva dell'Anello della Deviazione: «no more than 9 total ranks … the attempt fails, but … does not count». Lancio oltre i ranghi rimasti: non spende nulla.
   - «Disponibile di nuovo» passa da `isRestoredByHand` e la stampa ha i suoi periodi. A parte M1, va bene.
2. **«Una volta sola»:** il riposo e la settimana non ridanno l'uso; ridarlo a mano è una scelta ragionevole (Decisione 1).
3. **Luce del Trovastrada sulle varianti:** la riga è presa dalla voce base, quindi segue il rango scritto («1st-rank light»). Il Trovastrada Splendente è escluso a ragione: «instead of an activation to cast light».
4. **Effetti costanti:** le frasi corrispondono. Gli Stivali Elfici Superiori hanno la riga solo col Mantello Elfico. Le righe «Costante» non si lanciano e non contano nella striscia di attacco e CD.
6. **Testi:** Trovastrada al posto di Orientatore, Vista Verace, Manto Diabolico (già in `translations.ts`), argento dell'alba.
7. **Carapace Litico:**
   - le statistiche corrispondono alla description del Mantello Monolito: CA 20 + livello, 30 PF temporanei, 9 m e volo 12 m col rotore, percezione tellurica 18 m, CD 5 per gli incantesimi con Manipolare;
   - rango 9 e 10 (metà del livello per eccesso): ragionevole;
   - la forma sta fuori da `getBattleForms()`, quindi gli audit non la confrontano con i testi degli incantesimi.

## Nomi da confermare
- «Carapace Litico Superiore»: coerente con il nome base già nel testo IT dell'oggetto.
- «Scheggia di Cristallo»: è già il nome del Colpo delle evocazioni.
- «Pietra dell'eone incastonata».
- I cinque «Trovastrada …» al posto di «Orientatore …»: Arcaico, Birisonante, alla Moda, del Ritorno, del Colibrì.
- «d'inganno» per Glamered.

Consigliato: confermarli tutti.

## Visto di passaggio (di S)
Sono d'accordo con l'elenco. Il più utile da decidere: «Visione del Vero» (senso) contro «Vista Verace» (incantesimo), e «Bussola Elementale» / «Cercavia Splendente» contro «Trovastrada».
