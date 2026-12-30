# Fix dei rilievi del QA E1-4

Base: `lavoro/migliorie-6` a f7a186f11. Branch `claude/fix-qa-e1-4`. Rilievi in [qa-e1-4.md](qa-e1-4.md): M, N e O, tutti corretti. La revisione di #323 (0 alte, 1 media, 2 basse) è corretta: vedi la sezione qui sotto.

## Revisione di #323

### M1. «Conoscenza (Netherworld)» in inglese (Reietto Evocaombre)

- In tabella `Netherworld` = **Oltretomba** (qualificatore già in glossario); corretta la descrizione italiana. In `backgrounds.it.json` la parola compariva **una volta sola**.
- **La guardia non si fida più della descrizione italiana.** Ogni Conoscenza di un background deve avere una voce in `loreSubtypeTranslations`, oppure stare nell'elenco dei **43 nomi propri** scritto nel test (luoghi, divinità e signori dei demoni, popoli, fazioni, scuole, Harrow). L'elenco non può invecchiare: è rossa anche una voce che nessun background usa o che ha ormai una traduzione. Ho riletto tutti i nomi senza voce con la loro descrizione. Oltre a Netherworld c'erano **Goblin** e **Kaiju**, che non sono nomi propri: stanno in tabella, uguali in italiano. **Firebrand** resta in inglese per decisione dell'utente.

### B1. Due copie di un talento ripetibile con la stessa scelta

Modulo nuovo `repeatableChoiceCopies.ts`, usato **solo dal piano** (`getFeatPlanChoices`, che serve computer e telefono). Il ricalcolo non lo legge.
- Una riga non offre i valori che le altre copie dello stesso talento ripetibile hanno già: copie scelte a mano, del background, del retaggio e del cancello del Cineteico (il suo terreno non è scritto sulla voce: si legge dalla regola). Contano anche le copie sopra il livello, come già facevano Consultare gli Spiriti e Sovrapposizione Elementale.
- Un valore uguale **già salvato** resta, anche tra le opzioni della sua riga, e sotto la riga compare «**Già scelto** in un'altra copia di questo talento» (`featChoice.alreadyChosen`, nelle due lingue). Se le due copie sono entrambe modificabili, l'avviso è su tutte e due. Cambiando scelta sparisce.
- Vale anche per il testo libero (Conoscenza Aggiuntiva: «Warfare» e «warfare Lore» sono la stessa) e per gli incantesimi a scelta dei talenti innati ripetibili.
- Il caso speciale dell'Assicurazione è stato tolto: ora passa dalla regola generale.

**Regola decisa leggendo il testo di ogni talento ripetibile con una scelta:**

| Caso | Regola |
|---|---|
| Tutti gli altri | ogni copia prende una cosa diversa |
| «Conoscenza» generica tra le abilità (Addestramento nelle Abilità, Istruzione da Ufficiale) | si può ripetere: è una famiglia, ogni copia può prendere una Conoscenza diversa |
| Mutazione Versatile | contano solo le posizioni che quella copia chiede (una la prima volta, due la seconda), con la stessa funzione che usa il piano |
| Luminescenza di Cristallo (colore) | si può ripetere: «la luce può essere di qualsiasi colore», la seconda presa allarga l'area |
| Scelta di un talento | esclude solo dove il testo dice «un talento diverso ogni volta»: Addestramento Generale, il Generale Avanzato e Sovrapposizione Elementale. Gli altri («ottieni un altro talento da…») escludono già ciò che è preso e non è ripetibile; uno ripetibile si può riprendere |
| Scelte che pescano dallo stesso elenco | Corno da Combattimento (due tratti), le due famiglie di tattiche del Comandante (due tattiche), Istruzione da Ufficiale (le due abilità addestrate): contano insieme |

**Guardia** (`repeatableChoiceCopies.test.ts`, ora in `test:guardie`): un talento ripetibile con una scelta passa solo se il suo testo «Special» dice che si prende qualcosa di diverso, se è tra i 9 letti a mano o se è tra le eccezioni. Un talento nuovo senza una di queste tre la fa fallire.

**Limiti:**
- **Due copie fisse** con lo stesso terreno (due origini) non hanno una riga modificabile, quindi non hanno avviso: vedi la decisione 1.
- L'avviso sta solo nelle righe del piano, non nel pannello «Talenti» né nella finestra di scelta. Nel testo libero un doppione si può ancora digitare: l'avviso compare dopo.
- **Incantesimi del Qi:** la scheda offre solo i due incantesimi nominati, mentre il testo ammette anche «un altro incantesimo qi di quel rango». Una **terza** copia ora non ha opzioni e resta «da scegliere» (prima poteva doppiarne uno, contro la regola). L'elenco corto c'era già.

### B2

Tolta la riga di commento ripetuta in `choiceLabel.ts`.

### Terreni approvati

I **venti** nomi approvati (i primi sette e poi gli altri tredici) sono nelle due lingue: sedici in `situational.terrain.*` e i quattro che si leggono senza prefisso in `situational.situation.terrain:*` (vedi «Righe degli interruttori»). **Guardia N allargata** (`rollAtomChoiceNames.test.tsx`): ogni atomo `terrain:` deve avere una voce italiana, senza eccezioni. La guardia legge **il file dei dati che l'app carica** (29 terreni), le cartelle dei dati sorgente, anche con gli effetti che in quel file non entrano (e `ancestry-features`, caricata a parte e senza terreni), i dati aggiunti a mano e le regole scritte nel codice. Gli unici atomi composti da una scelta (Esperienza del Terreno e un retaggio dei Centauri) prendono valori che hanno tutti un nome. Non sono comprese le cartelle che l'app non carica: lì esiste `terrain:boat`, tra i doni e le maledizioni. Il glossario riporta i nomi approvati il 2026-11-26.

I tredici controllati uno per uno sulla regola e sul testo della fonte:

| Terreno | Fonte | Che cosa indica lì |
|---|---|---|
| Acqua | Pelle di Anguilla Elettrica, effetto Forma Acquosa | Furtività in acqua |
| Oceano | Violin of the Waves (interruttore) | suonare vicino all'oceano |
| Ghiaccio, Sabbia, Macerie | Adattamento Rapido | Equilibrio su neve o ghiaccio, sabbia, macerie |
| All'aperto | The Big Sky | in volo all'aperto di giorno |
| Terre selvagge all'aperto | Ring of the Tiger (due versioni) | Furtività e Percezione in natura |
| Chiaro di luna | Moonlit Chain (interruttore) | visione crepuscolare al chiaro di luna |
| Luna piena | Frenesia Lunare (interruttore) | il bersaglio è alla luce della luna piena |
| Sala grande | effetto Megafono | Intrattenere in una grande sala |
| Riparazione Comunitaria | effetto di Riparazione Comunitaria (interruttore) | i bonus dell'effetto; il nome è quello che l'app dà all'incantesimo |
| Terre dei Sogni | Staff of the Dreamlands (tre versioni) | Sopravvivenza nelle Terre dei Sogni |
| Terre Tombali | Speak for the Gravelands | la sintonia vale in quella regione |

**Altri nomi dell'app per le stesse cose** (i nomi approvati restano):
- **Differenza, lasciata come seguito dal coordinatore:** l'oggetto Staff of the Dreamlands si chiama «Bastone dei **Regni del Sogno**» (tre versioni), mentre le descrizioni degli oggetti, la Conoscenza e il terreno dicono «Terre dei Sogni».
- «Riparazione Comunitaria» coincide con il nome dell'incantesimo.

### Righe degli interruttori e prefisso «Terreno:»

**Prefisso.** Luna piena, Chiaro di luna, Sala grande e Riparazione Comunitaria non sono terreni: ora si legge **solo il nome**, nelle condizioni e nella riga dell'interruttore (voci `situational.situation.terrain:…`, nelle due lingue; anche in inglese il prefisso sparisce). Nell'app non c'è un prefisso generico per le altre condizioni. Gli altri sedici terreni approvati restano «Terreno: …».

**Interruttori.** «Chiaro di luna», «Luna piena», «**Vicino all'oceano**», «**Nelle Terre dei Sogni**». Per oceano e Terre dei Sogni il nome vale solo per la riga dell'interruttore (tabella di `rollOptionToggleName.ts`): come condizione restano «Terreno: Oceano» e «Terreno: Terre dei Sogni». Oggi nel pannello compaiono come righe solo chiaro di luna e Terre dei Sogni: la prova su tutte le fonti non trova mai una riga per l'oceano (dal Violin of the Waves nasce una condizione) né per la luna piena (l'effetto non è nella libreria). I loro due nomi sono provati chiamando la funzione del pannello.

**Guardia estesa** (`situationalRowNames.test.ts`, in `test:guardie`, poco meno di un minuto). La funzione che dà il nome alla riga è uscita dal pannello (`situationalRowName.ts`), così pannello e guardia usano la stessa. La guardia costruisce una scheda per ogni fonte che può portare una riga (talenti, oggetti, armi, armature, scudi, effetti della libreria, retaggi, stirpi, background e classi con le specializzazioni; più di 5000), accende le spunte trovate per vedere quelle che compaiono dopo, e segnala le righe con **lo stesso testo in italiano e in inglese**. Trova 477 righe. Una scheda che non si costruisce la fa fallire.

**Scelte dei talenti (ricontrollo, B1).** All'inizio le schede dei talenti non avevano scelte. Ora ogni talento si prova senza scelte e poi una volta per ciascuna delle **prime 12 opzioni di ogni sua scelta** (come gli effetti), con le altre scelte sulla loro prima opzione; le opzioni oltre la dodicesima e le altre combinazioni non si provano. Hanno ricevuto schede con scelte 104 talenti, con 681 schede in più. **Nessuna riga nuova**: nella misura le righe erano 477 con e senza scelte, e nessuna scelta fa comparire una riga che quel talento non mostri già senza. Che le scelte arrivino davvero alle regole lo prova un caso in `situationalRowNames.test.ts`: in Animal Swiftness, scegliendo il movimento a terra la riga `change-shape:hybrid` sparisce (rosso con le scelte scollegate).

**Scelte non provate:** 17 scelte in 12 talenti sulla scheda di prova non offrono nessuna opzione, anche ricalcolata, perché chiedono armi possedute, gradi di competenza, divinità o altro: Assurance, Aristocratic Arms, Bloodline Mutation, Greater e Lesser Augmentation, Mortal Herald Dedication, Mortal Possibility, Psi Development, Signature Weapon, Skill Mastery, Tactical Excellence, Verdant Weapon. Quei talenti sono comunque provati senza scelta (o con le altre loro scelte).

**Retaggi** (stesso buco, trovato nel mio ultimo controllo): le loro schede non provavano le scelte. Ora, come i background, provano tutte le combinazioni (8 retaggi con righe possibili hanno scelte): nessuna riga inglese nuova. **Non si provano** invece le scelte degli oggetti e dei privilegi di classe, a parte le specializzazioni.

**Tempo:** con un solo processo, senza scelte dei talenti 42 s; con 12 opzioni 55 s in una corsa e 40 s in un'altra; con 6 opzioni 42 s e le stesse righe. L'aumento sta quindi dentro la variabilità tra le corse, sotto il limite di 30 s. Una corsa precedente era durata 112 s: poco dopo ho trovato un altro comando pesante in esecuzione, quindi **deduco** che il PC fosse occupato.

**«Foresta».** La riga `terrain:forest` (Stivali di Radici, Inchiostro del Bosco Selvaggio) si chiama «Foresta», come la condizione, che resta «Terreno: Foresta». A schermo (1440, Stivali di Radici indossati): riga «Foresta», nessun errore in console alla lettura.

**Che cosa non copre** (oltre alle scelte non provate qui sopra): solo le righe con l'interruttore; non le condizioni dei modificatori, le scelte del giorno o le righe da confermare. Un nome inglese **solo in parte** le sfugge: cercando per parole inglesi ne ho trovato uno, «Song of Glorious Invocation attivo (…)». Le spunte che compaiono solo con uno stato che la prova non crea (un'altra capacità, un'arma particolare in mano) possono non essere viste.

**Verifica a schermo** (1440): con la Catena Lunare indossata e il Bastone dei Regni del Sogno impugnato si leggono le righe «Nelle Terre dei Sogni» e «Chiaro di luna». In console, alla lettura, nessun errore (i messaggi più vecchi erano già stati scartati dal pannello). **La condizione «solo se» senza prefisso non l'ho vista a schermo:** è provata solo dai test. A 375 non ho riprovato.

**Telefono:** la scheda del telefono monta lo stesso `SituationalEffectsPanel` (in `DesktopCharacterLayout.tsx`, tra le sue schede), quindi nomi e guardia valgono anche lì; l'ho letto nel codice, non provato.

**Un difetto del mio spostamento, corretto:** il pannello rifaceva a ogni apertura l'indice dei talenti; la funzione spostata lo teneva per sempre, e un talento personalizzato aggiunto dopo avrebbe avuto il nome ricavato dallo slug. Ora si ricostruisce quando cambia l'elenco dei talenti (test visto rosso prima).

### Proposte: righe ancora in inglese (57, in attesa)

Nessun nome di questa tabella è stato applicato.

La colonna «Proposta» è compilata solo dove l'app ha già le parole (nome dell'oggetto, del talento, dell'effetto o di un tratto); **da controllare una per una**, perché il nome della fonte non dice che cosa fa l'interruttore. «aperta» = serve una resa nuova. La colonna «Fonte» dice **una** delle fonti della riga. Sei righe mostrano **solo un numero**: lì manca il nome in tutte e due le lingue. «Panache» e «Suplex» non sono in attesa: sono i loro nomi italiani (nella guardia, tra quelli uguali per scelta).

| Atomo | Oggi si legge | Fonte | Proposta |
|---|---|---|---|
| `alchemist-goggles-failure` | Alchemist Goggles | oggetto: Occhiali dell'Alchimista | Occhiali dell'Alchimista |
| `blast-resistance-adjustment` | Blast Resistance | talento: Resistenza alle Esplosioni | Resistenza alle Esplosioni |
| `bomb-attached` | Bomb attached to Dragon's Crest | oggetto: Cresta di Drago | aperta |
| `change-shape:humanoid` | Humanoid | retaggio: Nato dall'Animale | Umanoide (tratto) |
| `change-shape:spider` | Spider | talento: Passo sui Fili | aperta |
| `change-shape:yaoguai` | Yaoguai | retaggio: Nato da un Oggetto | aperta (forse resta «Yaoguai») |
| `coiling-chain` | Coiling Chain | oggetto: Meteora Costrittiva | aperta |
| `confabulator-instrument` | Confabulator | oggetto: Confabulatore | Confabulatore |
| `crimson-fulcrum-lens-strike` | Strike | oggetto: Lente Focale Cremisi | aperta |
| `crushing-embrace` | Crushing Embrace | oggetto: Abbraccio della Mantide | aperta |
| `digging-wedge-active` | Digging Wedge Active | retaggio: Surki Frantumatore | Cuneo da scavo attivo («cuneo da scavo» è già approvato) |
| `fey-dragonet-wing-color` | Fey Dragonet Wing Color | retaggio: Draghetto Fatato | aperta |
| `headbands-of-translocation` | Headbands Of Translocation | oggetto: Fasce della Traslocazione | Fasce della Traslocazione |
| `heart-of-earth-tremorsense` | Heart Of Earth | talento: Cuore della Terra | Cuore della Terra |
| `hunker-down` | Hunker Down | oggetto: Elmo Fidato | aperta |
| `ideaform` | Ideaform | talento: Non Puoi Uccidere un'Idea | aperta |
| `illusory-thrash` | Illusory Thrash | oggetto: Mantello del Tikbalang | aperta |
| `in-the-chair` | Chair | oggetto: Sedia dello Scavatore | aperta |
| `lieutenants-sash` | Lieutenants Sash | oggetto: Sciarpa del Luogotenente | Sciarpa del Luogotenente |
| `lightning-rod-resistance` | Lightning Rod Resistance | oggetto: Zanna Fulminante | aperta |
| `lit-torch` | Lit Torch | oggetto: Torcia | aperta |
| `looking-through-sight` | Looking through sight into dim light | oggetto: Mirino della Scurovisione | aperta |
| `observe-mirror` | Is astronomically observing the mirror | oggetto: Specchio del Vuoto | aperta |
| `observe-sky` | Is astronomically observing the sky | oggetto: Mirino Senza Stelle | aperta |
| `on-all-fours` | On All Fours | retaggio: Nato dall'Animale | aperta |
| `reaction:movement` | Attack from Enemy Reaction due to Movement | oggetto: Mantello Mercuriale | aperta |
| `recharging-flurry-reduced-map` | Recharging Flurry | talento: Raffica di Ricarica | Raffica di Ricarica |
| `resolute-mind-wrap-shield-thoughts` | Shield Thoughts | oggetto: Avvolgimento della Mente Risoluta | aperta |
| `ring-of-torag` | Fire Spell | oggetto: Anello di Torag | aperta |
| `same-action` | Fiend | oggetto: Il Demone | Immondo (tratto) |
| `scapular-crit-immunity` | Critical Immunity | oggetto: Scapolare degli Scudi | aperta |
| `scapular-resist-all` | Resist All | oggetto: Scapolare degli Scudi | aperta |
| `screaming-pinion-transcendent-shot` | Transcendent Shot | oggetto: Pinna Urlante | aperta |
| `seeking-through-scope` | Seeking Through Scope | oggetto: Mirino Ingrandente | aperta |
| `self:condition:doomed:2` | 2 | talento: Richiamo della Linfa Vitale | nome della condizione e valore |
| `self:condition:wounded:2` | 2 | talento: Richiamo della Linfa Vitale | nome della condizione e valore |
| `self:effect:aloof-firmament-leap` | Aloof Firmament Leap | classe: Magus (studio «Firmamento Aloof») | aperta |
| `self:effect:bestial-mutagen-greater` | Bestial Mutagen Greater | talento: Fisico Mutante | Mutageno Bestiale (Superiore) |
| `self:effect:bestial-mutagen-lesser` | Bestial Mutagen Lesser | talento: Fisico Mutante | Mutageno Bestiale (Inferiore) |
| `self:effect:bestial-mutagen-major` | Bestial Mutagen Major | talento: Fisico Mutante | Mutageno Bestiale (Maggiore) |
| `self:effect:bestial-mutagen-moderate` | Bestial Mutagen Moderate | talento: Fisico Mutante | Mutageno Bestiale (Moderato) |
| `self:effect:champions-extra-damage` | Champions Extra Damage | classe: Campione | aperta |
| `self:effect:juggernaut-mutagen-greater` | Juggernaut Mutagen Greater | talento: Fisico Mutante | Mutageno Juggernaut (Superiore) |
| `self:effect:juggernaut-mutagen-major` | Juggernaut Mutagen Major | talento: Fisico Mutante | Mutageno Juggernaut (Maggiore) |
| `self:effect:touch-of-the-moon:2` | 2 | effetto: Tocco della Luna | Tocco della Luna e valore |
| `self:effect:touch-of-the-moon:3` | 3 | effetto: Tocco della Luna | Tocco della Luna e valore |
| `self:effect:touch-of-the-moon:4` | 4 | effetto: Tocco della Luna | Tocco della Luna e valore |
| `self:effect:twofold-tine-intensified` | Twofold Tine Intensified | classe: Magus (studio «Doppia Punta») | aperta |
| `self:flanking` | Flanking | oggetto: Medaglia Magica (Branco di Lupi) | aperta (il verbo nel foglio del GM è «Fiancheggiare») |
| `serpents-kiss` | Serpents Kiss | oggetto: Carezza del Grande Serpente | aperta |
| `splithead-bow-healing` | Healing | oggetto: Arco Spaccatesta | Guarigione (tratto) |
| `target-bears-rune` | Target Bears Rune | talento: Forgiare le Armi | aperta |
| `target:forebear` | Apply Entreat with Forebears | talento: Implorare gli Antenati | aperta |
| `target:necromancer` | Necromancer | oggetto: Athame a Spirale | Necromante (classe) |
| `twin-venom-strike` | Twin Venom Strike | oggetto: Fasce alle Mani dell'Anfisbena | aperta |
| `vernais-ire` | Vernais Ire | oggetto: Maschera della Mantide | aperta |
| `web-hunter-same-object` | Web Hunter | talento: Cacciatore di Ragnatele | Cacciatore di Ragnatele |

### Verifiche di questa parte

- **Test visti rossi prima del fix:** `situationalRowNames.test.ts` 5 rossi su 5 (la guardia con le due righe di chiaro di luna e Terre dei Sogni oltre a quelle in attesa, e i quattro nomi); `rollAtomChoiceNames.test.tsx` 4 rossi (i quattro senza prefisso); il caso del talento personalizzato aggiunto dopo, 1 rosso. Ricontrollo: 2 rossi prima del fix di «Foresta» (la guardia, con `terrain:forest` fuori dall'attesa, e il nome); il caso di Animal Swiftness è rosso con le scelte scollegate. **B1 non ha dato un rosso suo:** con le scelte la guardia non trova righe nuove.
- 73 file pertinenti verdi (865 test), prima dell'aggiunta delle scelte dei retaggi, che tocca solo il file della guardia (poi 8 test su 8).
- **Sul codice finale del ricontrollo:** **check:delegato** verde senza `--audit` (`tsc -b` 0 errori, eslint 0 problemi su 26 file, 37 file di test); **test:guardie** verde in 142 s (principale 59 file, 3609 passati e 11 saltati; audit 9 file, 78 test; isolati 2 test). Suite completa, build, audit completo e `test:isolated` per intero: non lanciati.
- 73 file pertinenti verdi (862 test), prima dell'ultima correzione all'indice dei talenti; dopo, i 22 file che usano il pannello e le sue righe, di nuovo verdi (161 test).
- **Prima del ricontrollo** (a `abfd7d4c7`): **check:delegato** verde senza `--audit` (`tsc -b` 0 errori, eslint 0 problemi su 26 file, 37 file di test); **test:guardie** verde (principale 59 file, 3607 passati e 11 saltati; audit 9 file, 78 test; isolati 2 test). Con la guardia nuova l'intero comando impiega circa 3 minuti. Suite completa, build, audit completo e `test:isolated` per intero: non lanciati.

## M. «Esperienza del Terreno» che sparisce

**Causa, confermata con una sonda sulla sequenza del QA.** Il talento che un background dà direttamente (`featIds`) veniva aggiunto solo al momento della scelta, e solo se il personaggio non aveva già un talento con lo stesso id, da qualunque fonte. Le regole `GrantItem` poi saltano di proposito quei talenti. Quindi con il retaggio che dà già Esperienza del Terreno il Dendrologo non ne riceveva nessuna.

La stessa sonda ha trovato altri due difetti:
- nel **piano dei livelli**, con Orco delle Profondità e Dendrologo, la riga del talento del retaggio era nascosta, perché il suo id era tra quelli del background;
- cambiando background veniva tolta **ogni** voce «bonus» con quell'id, anche se concessa da un'altra fonte (per esempio uno svincolo del Cineteico).

La riparazione delle schede salvate avviene **all'apertura**: `CharacterSheetPage` (anche quando adotta una copia dal cloud) e la stampa preparano ogni scheda con `prepareStoredCharacter`, la funzione provata nei test. L'ho verificato leggendo il codice, non aprendo nel browser una scheda rotta.

**Correzione.** Modulo nuovo `backgroundItemFeats.ts`.
- La copia del background è la voce «bonus» **senza** `grantedBy` (è già la definizione che l'app usava). La garantisce il ricalcolo (`ensureBackgroundItemFeats`), dopo che le concessioni di retaggio e background sono state ricostruite.
- Un talento **ripetibile** riceve la sua copia anche se un'altra c'è già. Uno **non ripetibile** non si raddoppia, e il background lo ridà quando l'altra copia se ne va.
- Cambiando background se ne vanno solo le copie sue.
- Piano: le righe del background sono solo le sue copie; le concessioni di altre fonti hanno la loro riga, con id distinti anche quando il talento è lo stesso.
- «Rimuovi» non si offre se ci sono solo copie che tornano da sole (background, retaggio, regole e abilità scelta del background). Se c'è anche una copia presa dal giocatore si offre; senza un posto identificato se ne vanno solo le copie del giocatore, e quelle dell'origine restano **con le loro scelte**. Prima la rimozione le cancellava tutte.

**Ricerca degli altri casi** (letta dal caricamento dei dati):
- `featIds` ripetibili: **46 coppie background/talento**, di cui Assurance, Additional Lore, Multilingual, Skill Training, Terrain Expertise e Terrain Stalker. Per tutte valeva lo stesso difetto, anche contro una copia presa dal giocatore in un posto di talento.
- `featIds` non ripetibili: 372, nessuno irrisolto. Il difetto li toccava solo quando l'altra copia se ne andava dopo.
- `backgroundSkillFeat.ts` ha un controllo simile («salta se il talento c'è già»), ma nessuno dei 28 talenti dati in base all'abilità è ripetibile, e il suo controllo si ripete a ogni ricalcolo: non l'ho cambiato. Una guardia (`backgroundRepeatableFeats.test.ts`, ora in `test:guardie`) diventa rossa se un giorno uno di quelli fosse ripetibile.

**Il comportamento cambia anche oltre M.** La garanzia sta nel ricalcolo, quindi vale per ogni scheda a cui manca il talento del suo background: al caricamento lo riceve. Una scheda nello stato C3 del QA si ripara così. Di conseguenza:
- chi aveva Multilinguismo, Assicurazione e simili in un posto di talento **e** un background che li dà, ora ha **due** copie (con Multilinguismo anche il doppio delle lingue in più, provato nei test);
- un talento **non** ripetibile salvato **sopra il livello attuale** continua a bloccare la copia del background, come prima.

**Le 158 fixture di QA erano incomplete.** `qaFixtureBuilder` imposta `backgroundId` senza passare dalla scelta del background. Nell'app l'unico punto che imposta un background è `applyBackgroundSelection` (da `handleSelectBackground`; `/builder` rimanda alla scheda; non ho trovato altri scrittori in importazione, sincronizzazione o strumenti del GM, che conservano quello che c'è nel file). Una scheda senza quel talento poteva nascere solo dal difetto qui sopra, da un JSON modificato a mano o, forse, da versioni vecchie dell'app (non verificato). Ho rigenerato le fixture con il comando previsto dal test (`QA_FIXTURES_WRITE=1`): **158 file**, ognuno con in più solo la voce `student-of-the-canon` (il talento dell'Accolito, background di default). Confrontando prima del fix le 196 schede di `scripts/qa/fixtures`, talenti, abilità e lingue non cambiano in altro. Le schede di riferimento e le soglie sono invariate.

La voce nasce con `slotType: 'bonus'`, quello che `migrateCharacter` scrive al caricamento: così migrazione e ricalcolo danno la stessa scheda (come B723).

**Test riscritti, dichiarati:**
- `qaFixturesE.ts`, fixture QU («Guerriero senza talenti scelti»): il conteggio dei talenti scelti ora esclude `source: 'bonus'`, cioè la copia del background, che non è una scelta del giocatore. Il numero atteso resta 0.
- `backgroundToggleNames.test.tsx`: il test contava i titoli di tutti i riquadri del pannello. Prima non lo mostrava, perché saltava i background senza interruttori; ora che il talento del background c'è (Prodigio della Guardia Erudita) conta anche «Modificatori opzionali per un tiro». Ora legge solo le righe con l'interruttore, tutte, in italiano e in inglese, senza escludere nessun background.
- `grantedFeatLevels.audit.test.ts`: `ensureBackgroundItemFeats` è in `UNCOVERED`, con il motivo (livello 1 per costruzione) e il test che la copre.

## N. Condizioni dei modificatori in inglese

**Limite, in breve:** sono corretti e protetti da guardia i **valori delle scelte dei talenti** e, dopo la revisione, tutti i terreni (`terrain:…`). Altre condizioni di forma diversa restano in inglese.

**Causa.** I valori delle scelte nelle condizioni si cercano in tabelle diverse da quelle delle opzioni dei talenti. Mancavano i terreni (tranne la foresta), le specialità di Artigianato Specialistico e i quattro marchi di Hold Mark: 23 condizioni.

**Correzione.** Stessi nomi delle opzioni, quindi nessun nome nuovo: i terreni vengono da `ranger.terrain.*` (come nella scheda «Talenti»; i dati scrivono `plain`, la tabella `plains`), specialità e marchi dalle chiavi già in `translations.ts`.

**Guardia** (`rollAtomChoiceNames.test.tsx`, in `test:guardie`, circa 3 s): per ogni opzione di talento che l'app traduce, ogni condizione che la nomina deve contenere lo stesso nome italiano.

**Le guardie coprono i valori delle scelte e i terreni.** Prima del primo fix, sui talenti, background e retaggi con regole, **204** condizioni erano identiche in italiano e in inglese. Dentro ci sono le 23 corrette allora e alcune parole giuste in entrambe le lingue (Arena, Opera); molte altre sono slug mai tradotti (per esempio «Tratto bersaglio: Demon», «Tratto bersaglio: Stone», «Contact In Settlement»). Sono un seguito a parte.

## O. Nomi delle Conoscenze

**Causa.** La scheda scrive la Conoscenza con tutte le iniziali maiuscole («Plane Of Wood Lore»), mentre la tabella italiana la cercava con le maiuscole esatte («Plane of Wood»). Per «Clown» il nome mancava.

**Correzione.** La ricerca ignora le maiuscole. Ho aggiunto in tabella i nomi comuni che le **descrizioni italiane degli stessi background usano già**:

| Inglese | Italiano (già nella descrizione) |
|---|---|
| Basket Weaving | Cesteria |
| Clown | Pagliacci |
| Driving | Guida |
| First World | Primo Mondo |
| Herbology | Erboristeria |
| Tapestry | Arazzi |
| Textile | Tessitura |

**Guardia** (`backgroundLoreNames.test.ts`, in `test:guardie`): la prima versione si fidava della descrizione italiana (prima del fix segnava 26 casi) e non vedeva «Netherworld»; ora si basa sull'elenco dei nomi propri (revisione, M1).

## Proposte di nomi

**Approvati dall'utente il 2026-11-26** (riferiti dal coordinatore), applicati e in glossario: le Conoscenze della tabella in O, i venti terreni, i nomi degli interruttori e «Firebrand» lasciato in inglese. **Restano aperte** le 57 righe di interruttore ancora in inglese (tabella «Proposte: righe ancora in inglese» nella sezione della revisione).

## Misure CSS

Nessun CSS toccato.

## Test visti rossi prima del fix

- `src/utils/backgroundRepeatableFeats.test.ts`: alla prima corsa **11 rossi su 17**: «la sequenza del QA» (C2 e C3), «una scheda già salvata nello stato C2 / C3 si ripara al caricamento», «talento ripetibile…» (Driver, Printer, Miner), «un talento non ripetibile già posseduto…», «cambiando background non si tocca la copia concessa da un'altra fonte», e le due prove del «piano dei livelli» (rilanciate dopo avere corretto un errore del test: rosse per la riga nascosta e per l'id doppio). A, B, C1, la scelta del giocatore, Returned e la guardia sui talenti per abilità erano verdi già prima.
- **Aggiunti dopo la correzione, non visti rossi:** «Rimuovi» con più copie (3 casi, su funzioni nate con il fix), «due origini che fissano lo stesso terreno» (con il bonus sul tiro) e «Multilinguismo due volte».
- `src/components/desktop/rollAtomChoiceNames.test.tsx`: 4 rossi senza la correzione (la guardia con 23 casi e le tre origini del QA).
- `src/utils/backgroundLoreNames.test.ts`: 10 rossi su 10.
- **Revisione:** `backgroundLoreNames.test.ts` 2 rossi (Reietto Evocaombre e la guardia nuova, con 56 coppie background/nome prima di scrivere l'elenco); `repeatableChoiceCopies.test.ts` 10 rossi su 15 alla prima corsa (erano già verdi l'Assicurazione, l'intero caso del Corno da Combattimento, l'eccezione del colore, la copia singola e il controllo sull'elenco); `rollAtomChoiceNames.test.tsx` 8 rossi (guardia dei terreni e i sette nomi). Il Corno era verde perché le sue opzioni hanno già condizioni nei dati: **la regola dell'elenco comune non ha una prova rossa**. Il caso degli incantesimi innati, aggiunto dopo la correzione, non è stato visto rosso.
- **Altri tredici terreni:** `rollAtomChoiceNames.test.tsx` 14 rossi prima delle voci (la guardia senza eccezioni e i tredici nomi).
- **Dall'ultimo controllo:** altri due casi visti rossi sul mio primo codice di B1 e poi corretti. La seconda copia di Addestramento nelle Abilità perdeva «Conoscenza». Mutazione Versatile mostrava «già scelto» senza doppioni, perché leggeva una posizione che la seconda copia non chiede e dove il ricalcolo, già prima di questo lavoro, ricopia il primo tipo scelto.

## Verifiche

- **Test pertinenti** (462 file trovati con grep sui moduli toccati, comprese le schede costruite senza la scelta del background; a gruppi di 60, `maxForks=2`): 461 eseguiti, uno è escluso dalla configurazione principale. 9026 test passati, 12 saltati, **1 rosso**: la guardia dei livelli delle concessioni, risolta come detto sopra e poi verde in `test:guardie`.
- **test:guardie: esito** verde in 151 s (principale 56 file, 3539 passati e 11 saltati; audit 9 file, 78 test; isolati 2 test). Dopo questa corsa e `check:delegato` ho aggiunto due casi a `backgroundRepeatableFeats.test.ts` (stesso terreno con il bonus sul tiro, Multilinguismo), rilanciato da solo: 22 su 22. Ho poi messo quel file nell'elenco delle guardie, senza rilanciare l'intero comando.
- **check:delegato** `--base origin/lavoro/migliorie-6` (senza `--audit`): verde, `tsc -b` 0 errori, eslint 0 problemi su 16 file, 10 file di test verdi.
- Suite completa, `test:isolated` per intero, audit completo e build: non lanciati in locale.
- **Browser** (server di sviluppo di questo worktree, italiano; dati di prova poi cancellati):

| Prova | Larghezza | Esito |
|---|---|---|
| M, Orco delle Profondità + Dendrologo: due righe nel piano, (Foresta) e (Sotterraneo) in «Talenti», due condizioni in italiano | 1440 | sì |
| M, dalle finestre di scelta: Pagliaccio, di nuovo Dendrologo, poi Nano | 1440 | sì: solo Sotterraneo, poi Foresta e Sotterraneo, poi solo Foresta |
| «Rimuovi» sul talento del background (stato finale, nessun'altra copia) | 1440 | non offerto |
| N, Fabbro di Leghe: «Azione: Fabbricare e Forgiatura» | 375 | sì |
| O, Assicurazione di 2° livello: «Conoscenza (Piano del Metallo)» | 375 | sì |

In console non c'erano errori alla lettura finale; il pannello aveva scartato i messaggi più vecchi senza che li leggessi.

### Verifiche della revisione

- **Test pertinenti** (97 file che toccano i moduli cambiati; a due gruppi, `maxForks=2`): tutti verdi, 2309 passati e 1 saltato. Dopo le due ultime correzioni al piano ho rilanciato i 68 file che lo usano: 1908 passati e 1 saltato.
- **Sul codice finale** (con gli altri tredici terreni), in sequenza: 43 file pertinenti verdi (450 test: traduzioni, etichette delle condizioni e i due file nuovi o allargati), **check:delegato** verde senza `--audit` (`tsc -b` 0 errori, eslint 0 problemi su 22 file, 25 file di test) e **test:guardie** verde (principale 58 file, 3601 passati e 11 saltati; audit 9 file, 78 test; isolati 2 test). Una corsa precedente di `check:delegato` era rossa per due errori di tipo nel file di test nuovo, corretti.
- Degli altri tredici terreni, nel browser (800 di larghezza, il riquadro dell'app) ho visto solo l'Anello della Tigre: «solo se: Terreno: Terre selvagge all'aperto». Gli altri dodici sono coperti dai test. Nella stessa scheda di prova avevo messo anche la Pelle di Anguilla Elettrica e la sua riga non è comparsa: l'avevo creata a mano, come oggetto indossato, e **non ho indagato** il motivo.
- Suite completa, `test:isolated` per intero, audit completo e build: non lanciati in locale.
- **Browser** (italiano; tre schede di prova create e poi cancellate):

| Prova | Larghezza | Esito |
|---|---|---|
| Dendrologo + Esperienza del Terreno (Foresta) salvata al 2° livello: «Già scelto in un’altra copia di questo talento»; il menu del 4° livello non ha Foresta | 1440 | sì |
| Cambiando il 2° livello in Artico: avviso sparito, il 4° livello non offre né Foresta né Artico, i valori salvati sono giusti | 1440 | sì |
| L'avviso sotto la riga nella scheda «Creazione» | 375 | sì |
| Bugbear Cacciatore di Ardesia: «Terreno: Urbano» | 1440 | sì |
| Reietto Evocaombre: «Conoscenza (Oltretomba)» tra le abilità e tra le opzioni dell'Assicurazione | 1440 | sì |

In console, alla lettura finale, non c'erano errori (i messaggi più vecchi erano già stati scartati dal pannello). Le due ultime correzioni al piano («Conoscenza» generica e Mutazione Versatile) sono successive a questa prova: sono coperte dai test, non dal browser.

## Checklist

1. **Test rosso prima del fix:** sì, salvo i casi dichiarati sopra.
2. **Stringhe in entrambe le lingue:** le chiavi nuove (`featChoice.alreadyChosen`, sedici `situational.terrain.*` e quattro `situational.situation.terrain:*`) sono in `it.ts` ed `en.ts`; i nomi delle Conoscenze sono voci italiane di nomi inglesi già nei dati.
3. **Nomi inglesi nell'interfaccia italiana:** sì per i valori delle scelte, tutti i terreni e tutte le Conoscenze dei background che non sono nomi propri, con tre guardie. Il resto è il seguito di N.
4. **Slug e `_id`:** la copia del background si riconosce con entrambe le forme (confronto sull'id canonico); le prove con il `_id` sono in `originPresetChoices.test.ts`.
5. **Livello:** i talenti del background sono di 1° livello; nessun talento o scelta si cancella per il livello. Il caso non ripetibile sopra il livello è descritto in M.
6. **Righe inerti nel pannello:** nessuna riga nuova di tipo nuovo; vedi la decisione 1 sulle due righe uguali.
7. **Dati calcolati nell'inventario:** non applicabile.
8. **Desktop e mobile:** il piano è lo stesso modulo (`levelSections`); nel primo giro M è provato nel browser solo a 1440, N e O solo a 375; nella revisione l'avviso «già scelto» a 1440 e 375, terreno e Oltretomba a 1440.
9. **Doppia applicazione:** una sola copia per fonte; con due copie sullo stesso terreno e tutte e due le righe spuntate il tiro aggiunge +1 una volta sola (provato con `applyArmedModifiers`).
10. **Il report dice quello che fa il codice:** sì.
11. **Regola dal manuale:** la descrizione di Esperienza del Terreno (Player Core): si può prendere più volte, ogni volta con un terreno diverso.
12. **Advisor:** primo giro: prima del codice di M e prima di rigenerare le fixture. Revisione: prima del codice di B1 e prima del push; il secondo parere ha portato alle due correzioni su «Conoscenza» e Mutazione Versatile e al nome in attesa.
13. **Estensione ad altri oggetti:** gli altri talenti ripetibili passano dalla stessa funzione; provati Assurance, Multilingual, Terrain Expertise e Additional Lore, e nella revisione anche Addestramento Generale, Corno da Combattimento, Luminescenza di Cristallo e Supplica del Reclamante. Skill Training e Terrain Stalker dati da `featIds` non hanno un caso proprio; le tattiche del Comandante e Istruzione da Ufficiale hanno la regola dell'elenco comune ma non un caso proprio.
14. **Test di tutta l'area:** sì, vedi sopra.
15. **Tutte le strade dello stesso dato:** M: scelta del background, ricalcolo, caricamento, piano, navigatore dei talenti, rimozione, scelta fissa (`originFeatPresets`). N: riga del pannello e ogni lettore di `choiceLabelIt` (selettori degli oggetti compresi). O: tutti i lettori di `getLoreNameIt`.
16. **Collisioni e doppioni:** id delle righe del piano resi unici; nel pannello vedi la decisione 1.

## Non verificato e seguiti

- Telefono vero; interfaccia inglese nel browser; «Rimuovi» nel browser con anche una copia del giocatore (coperto dai test sulle funzioni, non cliccato).
- `handleRemoveFeat` della pagina ora chiama `withoutRemovedFeat`: è provata la funzione, non la pagina.
- **Seguito di N:** le condizioni ancora in inglese fuori dalle scelte dei talenti e dai terreni (per esempio «Tratto bersaglio: Stone», o il «Natural» di Musical Shift, che è il segno musicale e non un terreno). Anche `terrain-attunement:gravelands`, `attunement-shift:gravelands` e `terrain-stalker:snow` o `rubble` si leggerebbero in inglese: nei dati stanno nelle condizioni di una descrizione d'incantesimo (`ItemAlteration`) e di un menu (`ChoiceSet`), non di un modificatore sul tiro.
- **Seguito:** l'app considera ripetibili quattro talenti da «solo al 1° livello» (`bestial-manifestation`, `draconic-aspect`, `made-for-combat`, `elf-atavism`), perché `isRepeatableFeat` riconosce la riga «Special You can…». Non l'ho cambiato.
- **Seguito:** nella seconda Mutazione Versatile il ricalcolo salva il primo tipo scelto anche nella posizione non usata. Il piano ora la ignora; non ho cambiato il ricalcolo né controllato chi altro la legge.
- **Voci «bonus» senza etichetta:** il fix considera del background ogni copia «bonus» senza `grantedBy` di un suo talento. Dal codice, nell'app un giocatore non può crearne una a mano (`onAddFeat` di `FeatsPanel` non è passato da nessuno; le altre strade mettono `grantedBy`). Un JSON modificato a mano potrebbe: non provato.

## Decisioni richieste

1. **Stesso terreno da due origini** (Orco delle Profondità + Delver con Sopravvivenza; non ha l'avviso «già scelto», perché nessuna delle due righe è modificabile): restano due voci, una per fonte, e nel pannello due righe uguali. Il bonus non si somma; dal codice, però, spuntandole entrambe l'etichetta del tiro cita il talento due volte. Succedeva già prima, perché le due concessioni passano dalle regole. Proposta: tenere le due voci e, in un lavoro a parte, unire nel pannello le righe identiche con bonus di tipo.
2. **Copia in più nelle schede salvate** (applicata): chi aveva in un posto di talento un talento ripetibile che il suo background dà, ora ne ha due, come vogliono le regole.
3. **Conoscenza (Firebrand)** (decisa): resta **Firebrand**, nome della fazione, tra i nomi propri. Il background «Seguace del Tizzone» e la «Dedizione dello Smargiasso Incendiario» tengono i loro nomi.

## Da ricontrollare nel browser

- A 375: la sequenza di M (Orco delle Profondità + Dendrologo, Pagliaccio, Dendrologo, Nano), con le righe del piano nella scheda «Creazione».
- A 1440 e 375: un Miner con anche Esperienza del Terreno presa al 2° livello: «Rimuovi» c'è, toglie la copia del 2° livello e lascia quella del background col suo terreno.
- A 1440: N con Orco delle Profondità e Seguace di Witchlight; O con Dendrologo e Pagliaccio.
- Una scheda salvata prima del fix nello stato C3: aprendola torna «Esperienza del Terreno (Foresta)».
- A 1440 e 375: ordine «prima il talento (Foresta), poi il background Dendrologo» dalle finestre di scelta: compare l'avviso e il valore resta.
- A 375: scegliere un altro terreno dalla finestra della riga con l'avviso, e vedere che l'avviso sparisce.
- A 1440: Conoscenza Aggiuntiva due volte con lo stesso nome scritto a mano: avviso su tutte e due le righe.
