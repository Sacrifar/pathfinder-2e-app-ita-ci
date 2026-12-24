# Revisione #711: consumabili e talismani (claude/fix-oggetti-consumabili)

## Ricontrollo del delta f1315e362 → 753f6cf5a (7 commit)

**Esito: 0 alte, 0 medie, 1 bassa. Da correggere prima dell'unione (una riga).**

Revisione in sola lettura del diff, confrontato con GM Core e Player Core. Non ho lanciato test né `tsc -b`.

### B1 (bassa): il controllo «chi non può lanciare» guarda l'oggetto del catalogo, non la copia
- **Dove:** `summonSources.ts`, `getSummonItemSources`.
- **Cosa fa:** `entries.some(entry => entry.itemId === item.id && entry.access && !entry.access.canCast)` confronta per `itemId`.
- **Problema:** con due copie dello stesso oggetto, se una sola ha il successo di Ingannare un Oggetto Magico, la riga dell'altra copia (`canCast: false`) spegne anche quella ingannata.
- **Caso:** un non incantatore con due Bacchette del Burattino di Cenere. Ne inganna una e lancia Disintegrare, ma lo Zombi Sulfureo non si può aggiungere dal selettore.
- **Correzione:** confrontare per copia, con `entry.castItemKey === itemKey(item)`, come fa già la riga `row` subito sotto.
- T stesso lo ha scritto nelle note «da decidere». Il caso è raro, ma la correzione è di una riga e il limite non serve a niente.

### Punti del delta, controllati
- **Linguetta Compagni** (`sheetTabs.ts`, `hasItemSummonSource`): ora compare anche con le sole fonti da oggetto (Frammenti, bulbi, Gemma, pergamene, bacchette, Sacco di Gatti, Stella Cava, Viper Arrow) e con Fearsome Familiar attivo. Usa la stessa funzione del selettore (`getExtraSummonSources` con i talenti attivi) e le righe incantesimo degli oggetti, quindi la linguetta c'è solo quando il selettore ha davvero qualcosa da offrire. Anche `PetsPanel.canSummon` passa a `getActiveExtraSummonSources`, coerente.
- **«Evoca» spende come la riga** (`consumeSummonSourceItem` con `spend`):
  - usa `spendItemGrantedSpell`, cioè la stessa strada del tasto della riga: toglie un esemplare e azzera il successo di Ingannare;
  - consuma la modifica armata (`consumeArmedSpellshape`, fonte `item`, rango della fonte);
  - se la riga non c'è più (oggetto usato o tolto nel frattempo), `applySummon` rifiuta e non aggiunge la creatura.

  Nota senza rilievo: in quel caso il selettore mostra «Impossibile caricare la creatura», un messaggio un po' generico per una corsa che si vede di rado (il selettore ricalcola già le fonti a ogni cambio del personaggio).
- **Il selettore legge il personaggio intero:** `useMemo` su `[character]` al posto di un elenco di campi a mano. Serve perché l'accesso alle pergamene dipende da classe, incantesimi e successo di Ingannare. Sono gli stessi dati che leggono le righe, quindi non c'è più una lista di campi che può restare indietro.
- **Pergamene:**
  - si consumano solo con «Evoca» (`useFromSummonPicker` anche per `entry.scroll`);
  - la fonte porta il nome dell'incantesimo tra parentesi, in EN e IT;
  - restano le note dell'incantesimo, e per Evoca Elementale il menu «Elemento», che parte da «Qualsiasi» e si azzera cambiando fonte;
  - chi non può leggerle non le vede.

  Il test che fissava il comportamento vecchio è tolto, perché il requisito è cambiato.
- **Bacchette:**
  - la spesa resta sulla riga;
  - il selettore non offre la bacchetta a chi non può lanciarla (`access.canCast`);
  - una bacchetta sovraccaricata, rotta o distrutta resta tra le evocazioni fino al riposo, perché il lancio c'è stato. Lo fa una copia locale dell'equipaggiamento con `broken`/`destroyed` falsi, solo per la lettura delle righe: il personaggio non cambia.
- **Bastoni:** «Evoca…» compare solo con lo stato `ok` o `no-charges`, quindi non per un bastone non preparato, fuori lista o senza Ingannare.

### Decisioni da giudicare sulla regola
- **(a) Cuori incantati e Bacchetta del Burattino di Cenere non evocano per chi non può lanciarli: giusto.**
  - **Cuori incantati:** il GM Core, alla voce «Cast a Spell» delle attivazioni, dice «You must have a spellcasting class feature to Activate an Item with this activation». Il Sigillo del Domatore e l'Artiglio di Wyrm hanno «Activate Cast a Spell».
  - **Bacchetta del Burattino di Cenere:** è una bacchetta, che richiede l'incantesimo nella propria lista oppure Ingannare.
  - **Test:** hanno cambiato solo il personaggio, non le asserzioni. Il Druido per i cuori e il Mago per la bacchetta (Disintegrare è arcano) sono i personaggi che la regola richiede, quindi è giusto.
- **(b) I «due ordini persi» sono giusti per la regola, non una regressione.**
  - **Bastone non preparato:** il GM Core dice «A staff gains charges when someone prepares it for the day. The person who prepared a staff can expend the charges to cast spells from it». Senza preparazione non si lancia, quindi non si evoca: prima era un difetto.
  - **Lancio ingannato, poi «Fine turno», poi la creatura:** il successo di Ingannare un Oggetto Magico vale «for the rest of the current turn» (Player Core). Il lancio e la creatura avvengono in quel turno, e nell'app la creatura si aggiunge prima di «Fine turno», come al tavolo. Dopo, cosa si è lanciato non è più registrato da nessuna parte; per la bacchetta sovraccaricata invece lo è (la rottura), e infatti T l'ha tenuto.
- **(c) Far spendere al selettore gli oggetti che restano: non serve in questa PR.** In tutta l'app «Lancia» spende e il selettore aggiunge la creatura: incantesimi preparati, spontanei, innati, bacchette e bastoni. Cambiarlo solo per gli oggetti renderebbe le strade incoerenti, e ci sarebbe da disegnare il sovraccarico. Se mai, è una decisione di design per tutte le evocazioni, non un rilievo.

### Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati.
- **Ricette 17-22:** restano al QA nel browser.

---

## Revisione della punta f1315e362

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto alla base 68b4d7653, `--remerge-diff` delle due unioni, description JSON e GM Core. Non ho lanciato test né `tsc -b`: li dichiara T sull'albero unito, e restano nel controllo completo del coordinatore. L'estensione del punto 4 a pergamene, bacchette e bastoni non è in questa punta: arriva a parte.

## Unioni, verificate con `--remerge-diff`

### 79e926ee3 (#707 e #708)
Cinque conflitti, tutti con entrambe le parti tenute.
- **`itemGrantedSpellList.ts`:**
  - gli import tengono `affixRuleOf`/`lacksNeededAffixed` di T e `isItemInUse`, `getChampionCause` e `getAutoHeightenRank` della #707;
  - nel ciclo restano `needsAffixed`, poi `inUse` e `pair`;
  - la pila dei talismani è stata rinominata `stack`, perché la #707 usa già `copies`;
  - la deduplicazione usa `castRank` (della #707) insieme a `itemName` (di T).
- **`spellGrantingItems.ts`:** `needsAffixed` accanto a `inUse` e `pair`.
- **`InnateSpellsTab.tsx`:** nella riga ci sono `consumed`, `useFromSummonPicker` e `noRolls`.
- **`qaFixtures.ts`:** ci sono sia `QA_SPECS_INNATI3` sia `QA_SPECS_OGGETTI_CONSUMABILI`.
- **`MAPPA-APP.md`:** la riga del registro unisce i talismani e i consumabili di T con il lotto 4 e i benefici dei cuori della #707.

**Fuori dai conflitti:**
- l'unione corregge `spellheartPassives.ts`: gli ospiti nuovi, scudo e «gear», non danno benefici da cuore incantato, ed è giusto, perché solo armi e armature li hanno;
- l'istantanea del danno aggiunge solo le fixture I3a-I3d.

### baeee5c83 (#710)
Tre conflitti, tutti con entrambe le parti tenute.
- **`itemGrantedSpellList.ts`:** `ruleEquipment` della #710, più gli import di T.
- **`InnateSpellsTab.tsx`:** `rankPool` e la riga costante (`isConstantRow`) della #710 insieme al rimando al selettore di T.
- **`character.ts`:** il commento di `affixedTo` dice cuore, talismano e pietra eonica.

**Nel ciclo finale ci sono ancora:**
- l'inventario delle regole (`const equipment = ruleEquipment(...)`);
- `onlyWith`, `resonant`, `spellCauses`, `rankPool`;
- `isUncountedFrequency` per `maxCasts` e `castsLeft`.

Nessuna modifica della #706, #707, #708 o #710 si è persa.

## Punti del brief

### 1. Consumabili e talismani
- **Conti:** 31 voci «cast» più 42 «effect» danno 73. Sono 59 registrati (45 consumabili e 14 talismani) più 14 esclusi. Tutti e due i `pending` sono a 0.
- **Esclusi controllati sulla description:**
  - **Frozen Lava**, otto voci: «detonates as a Fireball», ma con dadi e CD propri (da 5d6 CD 21 a 15d6 CD 36), non quelli di un rango;
  - **Anathema Fulu:** riguarda un Esilio lanciato da te;
  - **Blooming Lotus Seed Pod:** Incubo compare solo come immunità;
  - gli altri hanno motivi coerenti con il testo.
- **`notRows` giusti:**
  - Rigenerare della Brace: vale una volta sola, entrando nello stadio 1;
  - Purificare Afflizione della Pesca e Mente Nascosta della pozione: stessa attivazione della riga principale;
  - Atterraggio Dolce di Piuma di Tempesta e Snapleaf.
- **Ranghi confrontati con il testo:**
  - Pesca Celeste (Vita): Resuscitare Morti di 10° rango;
  - Pozione della Vista Verace: 7°, controbilanciamento +25;
  - Polvere della Scomparsa e Pozione di Inosservabilità: Invisibilità di 4° rango;
  - Pietre di Scambio: Translocate, senza rango, al più basso;
  - Ruggito minore: Megafono senza rango, quindi trucchetto a 0;
  - Tasso Ringhiante: Eroismo a 3, 6 e 9;
  - Pacificatore: Santuario a 1, CD 20.

  Tornano tutti.
- **Doni che non si consumano** (Seme Antico, Brace della Fenice): non sono `consumed` e restano con i loro usi. Nella nota c'è scritto quando valgono.

### 2. Talismani applicati
- **Ospiti:** vengono dall'`usage`, attraverso `TALISMAN_HOSTS`. Le bombe sono escluse, e un talismano da tenere in mano (Three Bird Pinion) non si applica.
- **«In uso»:** l'armatura indossata, lo scudo imbracciato, l'arma impugnata e non riposta, il copricapo indossato. Il Pacificatore vale anche con l'arma riposta, come dice il testo.
- **Limite:** un cuore o un talismano per oggetto, con lo stesso `affixedTo` dei cuori. Il secondo non si può applicare, e il menu lo dice (`spellheart.taken`).
- **Consumo:**
  - un talismano senza incantesimo si consuma con «Usa il talismano», solo se è attivo;
  - uno con incantesimo si consuma dalla sua riga negli Innati (`consumeCopy`);
  - in tutti e due i casi va via un esemplare, e il resto della pila non è più applicato.
- **Scudetto Artiglio di Drago:** il Soffio c'è solo con il cammeo e il trofeo applicati (`needsAffixed`). Senza, lo Scudetto si consuma come un talismano senza incantesimo.
- **Testi:** le chiavi EN e IT nuove sono le stesse nelle due lingue, e non c'è nessun termine di gioco nuovo.

### 3. I tre punti della #706
- **Due Frammenti di elementi diversi:** danno righe distinte, con l'elemento nel nome (`picked.label`/`labelIt`). La deduplicazione distingue anche per `itemName`.
- **Pietra runica sciolta:** `SpellGrantingConfig` non mostra nulla se c'è `rune`.
- **Artiglio di Wyrm:**
  - il Superiore offre solo draghi metallici giovani al rango 7 (ottone 7, rame 8, bronzo 9, anche incantatori), entro il livello 9 di Evoca Drago di rango 7;
  - il base ha `creatures: []` e una nota che spiega perché;
  - il Fuso del Wyrm resta invariato, perché il suo testo non pone restrizioni.

### 4. Frammenti e bulbi si consumano dal selettore
- La riga che evoca non ha il tasto (`useFromSummonPicker`).
- `getConsumableSpellSources` crea una fonte per ogni riga, con `consumes` legato all'esemplare (`instanceId`) e il livello massimo dell'incantesimo a quel rango.
- `summonPickerLogic` dà la creatura dell'incantesimo, e la fonte serve solo a consumare l'oggetto.
- L'incantesimo libero dello stesso oggetto non compare più tra gli «Incantesimi» del selettore, quindi non si evoca più senza consumare.
- Il limite dichiarato (inventari vecchi senza `instanceId`) è lo stesso ripiego di `itemKey` che le righe usano già.

## Altre cose verificate
- **Oggetto con un solo incantesimo:** niente menu. Una scelta vuota salvata vale come non fatta: nel registro, nel ricalcolo e nella configurazione si passa da `??` a `||`, coerente.
- **`affixRuleOf`** restituisce `'talisman'` per i talismani non registrati, così il menu dell'ospite compare anche per loro. Per i cuori incantati non cambia nulla.

## Non verificato
- **Controlli:** `tsc -b`, lint, suite, `test:guardie` e build non li ho lanciati io.
- **Browser:** le 16 righe «Da ricontrollare nel browser» del report di T restano al QA.
- **Estensione a pergamene, bacchette e bastoni:** arriva in un pezzo a parte, da rivedere quando arriva.
