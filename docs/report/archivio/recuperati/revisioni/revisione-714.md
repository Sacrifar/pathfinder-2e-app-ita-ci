# Revisione #714: innati, quarto giro (claude/fix-innati-4, punta 78208043b)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff rispetto a d31de5b83 (la base unita da V), `git merge-tree` con la base attuale, description JSON e manuali in txt (Player Core 2, War of Immortals). Non ho lanciato test né `tsc -b`.

## Unione con la base attuale (68b4d7653, con la #710)

- **Stato del ramo:** contiene la base fino alla #707 e alla #708 (d31de5b83), ma non la #710.
- **`git merge-tree --write-tree origin/lavoro/migliorie-6 78208043b`:** l'unione è pulita, senza conflitti.
- **File toccati da tutti e due i lati:** `i18n/en.ts`, `i18n/it.ts`, `types/character.ts`, `utils/battleFormTab.ts`. In nessuno le modifiche si sovrappongono:
  - **`battleFormTab.ts`:** la #710 aggiunge le forme degli oggetti (`getItemBattleForms`, la Scheggia di Cristallo e la frequenza «item»), V aggiunge `innateFormKeys`. Sono parti diverse del file e non usano gli stessi nomi;
  - **`character.ts`:** la #710 cambia il commento di `affixedTo`, V aggiunge `soulConsumed`;
  - **i18n:** solo chiavi nuove da tutte e due le parti.
- **Punto 1 e frequenze:** il punto 1 riguarda gli oggetti e i materiali del giocatore (`CustomActivationFrequencyPer`, `once-per-hour`), non le frequenze degli oggetti ufficiali della #710. Non c'è nessun legame da conciliare.

Dopo l'unione restano da lanciare `tsc -b` e i test pertinenti, nel controllo del coordinatore.

## Gli 8 punti

### 1. Attivazioni orarie degli oggetti del giocatore
- Il riposo lungo tiene solo gli usi settimanali, e solo se la settimana non è passata. Vale per le attivazioni e gli incantesimi degli oggetti, e per le attivazioni dei materiali. È coerente con gli oggetti ufficiali: una notte dura più di un'ora.
- Il tasto «Disponibile di nuovo» (`spells.shape.restore`, presente in EN e IT) compare sulle sole righe orarie, sia degli oggetti sia dei materiali.
- I test che fissavano il comportamento vecchio sono riscritti, e il requisito cambiato è dichiarato.

### 2. StatsHeader
- `StatsHeader.tsx` e `StatTooltip.tsx` sono tolti, insieme all'export e alle voci dell'audit del testo e dello script di layout.
- Nessun riferimento resta nel codice. Restano gli stili dei due componenti tolti:
  - `.stats-header`, `.stats-header-right` e le varianti di `.stat-box` per PF, CA, TS e caratteristiche in `desktop.css`;
  - `.stats-header` nella regola di stampa di `index.css`.

  Sono regole senza effetto, e non le conto come rilievo. Attenzione per un'eventuale pulizia: `.stat-box` semplice e `.header-btn` li usano ancora `EquipmentBrowser` e `DefensePanel`.

### 3. Trance e Vortice della Maledizione nella libreria
- **Daydream Trance:**
  - il +2 contro i mentali diventa +3 con Occultismo leggendario, con un solo interruttore;
  - l'`AdjustModifier` è tolto;
  - il −1 a Percezione e iniziativa conta una volta: `initiativeSkill` scarta la copia «:initiative:» quando la stessa voce c'è già sulla statistica del tiro. Con un'iniziativa su un'abilità il −1 resta, come deve;
  - Dream Magic ora aspetta l'effetto e non ha più la sua spunta.
- **Enter Spirit Trance:** «melee Strikes deal 1 additional spirit damage» diventa un danno a parte, solo sui Colpi in mischia: non sul lancio (`isRangedWeapon`) e non come numero sommato.
- **Curse Maelstrom State:** è un effetto ricevuto, con −1 di stato a tiri salvezza e abilità senza il predicato di chi genera lo stato. Le note dicono come si congeda la trance e la distanza di 3 m.
- **Mutageno del Colosso:** con lo stesso conteggio unico il −2 sull'iniziativa non è più doppio, come dice il testo («-2 penalty to Will saves, Perception checks and initiative rolls»).

### 4. Soul Vessel Mount
Verificato sul War of Immortals (riga 4807 del txt):
- **Afferrare l'Anima:** costa 1 Punto Mitico (`castCost: 'mythicPoint'`);
- **consumare l'anima:**
  - la cavalcatura recupera il doppio del livello del personaggio in PF;
  - per un minuto ha +6 m di stato alla Velocità, che non si somma al bonus del Corridore;
  - per un minuto i suoi Colpi senz'armi usano la competenza mitica (`mythicProficiencyBonus`);
- **dopo il minuto:** si chiude a mano o col riposo lungo, e i PF restano.

È giusto anche il percorso per i compagni di classe (`updateClassCompanion` più `healCompanion`). Decisione dichiarata: il tasto compare su ogni compagno animale, perché la scheda non sa quale sia la cavalcatura.

### 5. Form of the Dragon e Pest Form
- **Form of the Dragon:** il Player Core 2 dice «you must transform into your draconic exemplar. However, if you have the Arcane Dragonblood, Divine Dragonblood, Occult Dragonkin, or Primal Dragonblood lineage feat, you can instead choose any dragon of that tradition».
  - `innateFormKeys` offre l'esemplare più i draghi delle tradizioni dei talenti di stirpe presi;
  - nei dati il talento occulto si chiama «Occult Dragonblood», quindi il controllo per nome è giusto;
  - senza un esemplare scelto la forma resta aperta;
  - Shape of the Dragon del Discepolo continua a funzionare come prima.
- **Pest Form:** non cambia, ed era già corretta.

### 6. Kirakor e Fey Cantrips
- Fey Cantrips dice «If you have the kirakor sprite heritage, … can use figment to create sounds or visions».
- `liftedByFeat` toglie la condizione «solo suoni» quando il talento è attivo al livello attuale.
- Il nome mostrato della fonte viene dal retaggio per `_id` (`getInnateSourceName`), quindi il «Grig» interno del registro non arriva a schermo.

### 7. Commandeer Hellmouth
- Il testo dice «You can cast a 6th-rank Teleport once per day… you can instead cast Interplanar Teleport but can only travel to Hell (and not back)».
- **Nel codice:**
  - seconda riga, Teletrasporto Interplanare di rango 7, cioè il suo rango più basso;
  - un solo uso al giorno per le due righe (`sharedUse`);
  - la condizione (8 ore sui contratti, solo verso l'Inferno) è passata sulla riga giusta, con testo IT ed EN.

### 8. Kitsune Spell Familiarity
- Offre Figment al posto di Ghost Sound, che nel Remaster è stato rinominato.
- `renamedPicks` fa valere le scelte salvate con l'`_id` o lo slug vecchio, sia nel ricalcolo sia in `featPlanChoices`.
- Il testo del talento è allineato in EN (`fixKnownTypos`) e in IT (`feats.it.json`).

## Non verificato
- **Controlli:** `tsc -b`, lint, suite, audit completo (le baseline potrebbero fissare la vecchia iniziativa del Mutageno del Colosso), `test:guardie` e build.
- **Browser:** le 11 righe «Da ricontrollare nel browser» di V restano al QA.

## Da assegnare (preesistente, non di questa PR)
- **Apocalypse Rider Dedication:** il talento dice che la cavalcatura è un compagno animale maturo, agile o selvaggio, ma la scheda la lascia «giovane». È una funzione mancante segnalata da V nel «Visto di passaggio».
