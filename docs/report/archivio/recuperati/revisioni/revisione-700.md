# Revisione PR #700 — `claude/fix-oggetti-incantesimi` (17d35f8be)

## Ricontrollo del delta (a30700cfa)

Il delta da 17d35f8be sono due commit: 7783bd939 (codice) e a30700cfa (documentazione), in tutto 25 file.

La base è nel frattempo avanzata a 418d094b0, con la #698 unita. `merge-tree` dà unione pulita con la base, con la #701 e con la #699.

**Verdetto: approvabile, 0 alte, 0 medie, 0 basse.**

Resta una condizione: prima di unire va lanciato `tsc -b`, insieme ai controlli sullo stato unito con la #698.

### F1: Field of Life del Primeval Mistletoe (Greater) — risolto
- È in `acts` con rango 6, una volta al giorno. Field of Life è di rango 6 nei dati.
- La nota dice «Sustain up to 1 minute».
- La versione base del Vischio non ha «Cultivate» ed è rimasta senza: giusto.

### F2: frequenza nella stampa — risolto
- **`periodOf`** scrive il periodo accanto alle caselle solo quando gli usi non sono al giorno:
  - «1/ora» e «1/hour»;
  - «1/10 min»;
  - «1/settimana» e «2/settimana»;
  - le giornaliere restano caselle senza testo.
- **Dove vale:** per gli oggetti ufficiali e, tramite `PrintInnateRow.frequency`, anche per gli oggetti personalizzati.
- **Due al giorno:** due caselle (Amuleto del Passaggio).
- **Test** in `printSpellPage.itemFrequency.test.ts`: righe e HTML della pagina 4, in IT ed EN.

### In più: i 4 Mantelli e gli Stivali Elfici
- **Testo.** Non si tratta di un trucchetto, ma di Invisibilità. Le description dicono «Activate … Frequency once per day … gain the effects of (a 4th-rank) Invisibility».
- **Cloak of Elvenkind** aggiunge «If you're also wearing Boots of Elvenkind you can activate this ability twice per day».
- **Registrazioni:** sono corrette.
  - Rango 2 per la versione base, 4 per la Greater, una volta al giorno.
  - `usesWith` 2 solo sui due Cloak of Elvenkind, con gli `_id` di Boots of Elvenkind e della versione Greater (verificati).
  - I Cloak of Illusions non hanno la clausola: giusto.
- **`itemGrantedSpellList`:** gli usi salgono a 2 solo se uno degli stivali è nell'equipaggiamento attivo, ufficiale e investito. Gli stivali sono oggetti investiti, quindi «investito» vuol dire «indossato» con la magia attiva.
- **La guardia legge la clausola:**
  - `WITH_ANOTHER_ITEM` la toglie dal conteggio della frequenza e la confronta con `usesWith`;
  - il controllo è chiuso nei due sensi, perché un `usesWith` in più o in meno è un problema;
  - il caso è testato in `activationText.test`.

### Le due attese di test cambiate: giustificate
- **`spellGrantingItems.test.ts`:** il Vischio (Greater) ora ha anche `'Field of Life': 6`. È la conseguenza diretta di F1, e il rango è giusto.
- **`qaFixturesO3S3.ts`:** l'elenco dei controlli della scheda O3S3 aggiunge «P:Campo di Vita». La scheda ha il Vischio Primevo (Superiore) investito, quindi la riga nuova deve comparire.
- Nessuna delle due attese è stata allentata: tutte e due aggiungono una voce.

### Punto 1: i 176 oggetti «effect» sono davvero fermi?
**Sì.** Per ogni categoria, il file `pending/<cat>.json` ora ha due elenchi, `cast` ed `effect`. Per tutti e due la guardia controlla:
- **elenco chiuso nei due sensi:**
  - un oggetto trovato che non è in elenco fa fallire «ogni oggetto … nell'elenco da fare»;
  - una voce in elenco che non è più da fare (registrata, esclusa o sparita) fa fallire «chiusi e possono solo calare»;
- **`items.length === max`** per ogni file;
- **un tetto per tutte le categorie insieme scritto nel test**, non nei file dei lotti: `ceiling` 407 per `cast` e 176 per `effect`. Un lotto che cancella e rigenera un file non può alzare il totale.
- **`ITEM_SPELLS_PENDING_WRITE`** prende `min(max vecchio, trovati)`, quindi non alza nulla.
- **L'unico modo per far crescere l'elenco** è cambiare il `ceiling` nel test: è una modifica visibile in revisione.

Altri controlli:
- **Le formule nuove** (`EFFECT_FORMULA`): «effects/benefits of», «affected/targeted by», «subject to», «as / as if by / as though by». «such as» è escluso, con un test.
- **Il censimento** ha un minimo di 180 oggetti `effect` (176 da fare più 4 registrati), così non può smettere di vederli.
- **Gli incantesimi di un oggetto registrato:** la guardia ora li confronta su tutti gli oggetti, sia le frasi «cast» sia quelle «effect».
- **Le eccezioni `notRows`:** 6 in `held.ts` e 3 in `weapons.ts`, ognuna con il motivo. L'elenco è chiuso nei due sensi, e ogni coppia deve stare nel file della categoria del suo oggetto. Ho letto i motivi:
  - Brightbloom Posy: il beneficio dell'armatura è sempre attivo;
  - Enigma Mirror: l'effetto lo subisci;
  - Golden Blade of Mzali: la luce è sempre accesa, e Calm e Paralyze sono effetti del fallimento critico.
  Sono plausibili.
- **Sulla mancanza di un motivo per ogni oggetto** dei 176: va bene così, perché è un elenco da smaltire nei lotti come quello `cast`, non un elenco di esclusioni.

### Punto 2: `pending/*.json` riscritti con node
Non ho usato `git diff -w`, che vedrebbe il formato cambiato come righe diverse: ho fatto un confronto più stretto. Uno script Python nello scratchpad carica i 7 file prima e dopo e confronta i dati.
- **`cast`:** per tutte e 7 le categorie, `max` e `items` sono identici, nello stesso ordine, al vecchio `{max, items}`.
- **`effect`:** 4 + 39 + 1 + 44 + 76 + 3 + 9 = 176 voci, ordinate. Nessuna è anche nell'elenco `cast` della stessa categoria. In ogni file `max` è uguale al numero delle voci.
- **Formato:** è quello di `JSON.stringify(…, null, 4)` più a capo, lo stesso che scrive `ITEM_SPELLS_PENDING_WRITE`. Sono quindi file generati, come prevede la guardia.
- **La regola:** il fatto che li abbia scritti uno script node e non Edit/Write è una violazione del modo di lavorare, non dei dati. La riporto senza farne un rilievo.

### Da ricontrollare nel browser (in più)
- Cloak of Elvenkind investito, senza stivali: Invisibilità 1/1. Con Boots of Elvenkind investiti: 2/2. Cloak of Illusions: sempre 1/1.
- O3S3, Vischio Primevo (Superiore): la riga Campo di Vita, rango 6, 1/1.
- Stampa della pagina 4 con Troubadour's Cap e Vischio: «1/ora» e «1/10 min» accanto alla casella, e nulla sulle giornaliere.

### Comandi eseguiti (ricontrollo)
- `git fetch`, `git log` e `git diff --stat`.
- Diff completo di guardia, `activationText`, `define`, `spellGrantingItemsFixed`, `itemGrantedSpellList`, stampa, `held.ts`, `weapons.ts` e dei due test aggiornati.
- Script `pend.py` nello scratchpad per i 7 `pending`.
- `eqdesc.py` per le description dei 4 Mantelli e dei 2 Stivali.
- Rango di Field of Life nel JSON dell'incantesimo.
- `merge-tree` con la base 418d094b0, la #701 e la #699.
- Nessun test lanciato e nessun `tsc`.

---

Merge-base 4a7592481, uguale alla base attuale. `git merge-tree` con `origin/lavoro/migliorie-6` è pulito, e lo è anche con le PR aperte #698, #699 e #701 (nessun conflitto di testo). 59 file.

## Verdetto
**Approvabile: 0 alte, 0 medie, 0 basse.**

Ci sono però tre condizioni prima dell'unione:
1. **`tsc -b`.** Non è mai girato dopo l'allargamento di `ItemFrequency` e di `PrintedItemSpellStats.dc`. Il mio controllo statico non trova punti rotti (sotto), ma va lanciato prima di unire.
2. **Istantanea del danno.** Quando entra anche la #701 (schede FT7 e FT8), `strikeDamageCaratterizzazione` torna rossa, come è successo con FT1-FT6: serve un `-u` con sole righe aggiunte.
3. **Fuori lista** da assegnare subito: F1 e F2.

## Rilievi

### Alti
Nessuno.

### Medi
Nessuno.

### Bassi
Nessuno.

## Controllato

### Le 6 frequenze corrette, più il Messaggero
- **Troubadour's Cap → Hypnotize: «Frequency once per hour».** Corretto.
  - La description dice così, e il Treasure Vault txt (riga 7051 circa) riporta «Frequency once per hour; Effect You cast hypnotic pattern (DC 37)».
  - Prismatic Spray resta una volta al giorno, con CD 35.
  - Ranghi 3 e 7.
- **Primeval Mistletoe e (Greater) → Runic Weapon / Runic Body: un'attivazione sola («Anoint»), «Frequency once per 10 minutes».** Corretto.
  - Il testo è «to cast Runic Weapon on it, or … Runic Body on it» (GM Core txt, riga 17915). L'uso in comune è giusto: lo stesso `useKey` per i due incantesimi.
  - Rango 6 per la versione Greater; One with Plants una volta al giorno.
- **Passage Charm → Darkness: «you can cast Darkness as an innate occult spell twice per day».** Corretto.
  - L'avventura (Pathfinder #202) non è fra i manuali txt: verificato solo sul JSON, che è esplicito.
  - Wall of Stone di 5° rango, una volta al giorno, come attivazione.
- **Messenger's Ring (Greater) → Sending: «Activate—Sending … Frequency once per hour».** Corretto: prima era «a volontà», quindi sbagliato.
  - Message resta a volontà e Animal Messenger una volta al giorno.
  - La versione base non ha Sending.

### Interfaccia delle frequenze orarie e da 10 minuti
- **Accanto al nome**, solo per ora e 10 minuti (`isShortFrequency`), compaiono «· Una volta all'ora» o «· Una volta ogni 10 minuti». In inglese «Once per hour», «Once per 10 minutes». Le chiavi esistevano già: `customItem.spellFrequency.once-per-hour` e `spells.shape.frequency.10min`.
- **Etichetta della frequenza giornaliera:** con `maxCasts` 2 o 3 dice «Due/Tre volte al giorno» (Passage Charm).
- **«Disponibile di nuovo».** Compare solo quando gli usi sono finiti e c'è la chiave della copia. `restoreItemGrantedSpell` agisce solo sulle frequenze brevi e toglie il conteggio dell'`useKey`. Effetti:
  - per il Vischio, una pressione restituisce l'uso comune a tutte e due le righe;
  - il riposo azzera comunque `grantedSpellCasts`.
- **Valutazione.** È la stessa rappresentazione dei plasmaggi: un uso, segnato da «Lancia» e restituito a mano quando al tavolo il tempo è passato. Per una scheda da tavolo senza orologio è la scelta giusta. «Senza limite» sarebbe falso; «una volta al giorno» sarebbe troppo stretto.

### Cambio di tipo senza `tsc -b` (controllo statico)
- **`ItemFrequency`** (`'daily' | 'week' | 'unlimited' | 'hour' | '10min'`). Nel codice non resta nessuna unione vecchia (`'daily' | 'week' …`, grep). I lettori di `frequency` sono:
  - `InnateSpellsTab`: gestisce tutti i casi;
  - `SpellGrantingConfig`: confronta solo con `'daily'`;
  - `printSpells`: tipo `string`;
  - `itemGrantedSpellList`: entrambi i rami.
- **`PrintedItemSpellStats.dc`**, ora opzionale. L'unico lettore è `getItemRowStats`, che gestisce `undefined`. `printSpellPage` e `InnateSpellsTab` leggono `ItemRowStats.dc`, che resta un numero.
- **Conclusione:** non vedo punti che il compilatore rifiuterebbe, ma resta da lanciare `tsc -b`.

### Istantanea `strikeDamage.json`
- Solo righe aggiunte: 364 `+` e 0 `-`, in due blocchi.
- Sono le 306 righe delle schede FT1-FT6 della #695 (il test era già rosso sulla base) e le 58 della scheda OF3.

### Altro
- **Rango e frequenza nella guardia.** Il lettore comune `activationText.ts` copre anche le registrazioni scritte a mano. Le liste `noRankInText` e `checkedByHand` sono chiuse nei due sensi. Gli elenchi `pending/*.json` possono solo calare, con il `max` nel file della categoria.
- **`listOnlySpells`.** Le attivazioni dell'Anello del Messaggero e degli altri oggetti restano fuori da `knownSpells`.
- **Il limite di forma** ora vale solo sull'incantesimo di forma dell'oggetto, non sugli altri suoi incantesimi.
- **`affixedTo`.** È salvato e ripulito in `migrateCharacter` (stringa, al massimo 60 caratteri).

## Fuori lista (da assegnare)
- **F1 — Primeval Mistletoe (Greater), attivazione «Cultivate».** Il testo: «Frequency once per day … replicating the effects of a Field of Life spell», con mantenimento fino a 1 minuto.
  - Manca la riga di Field of Life, e mancava già sulla base.
  - La guardia non la vede perché cerca solo le frasi «You cast X» / «it casts X». Va estesa anche a «replicating the effects of a X spell».
- **F2 — Stampa.** `PrintItemSpellRow.frequency` viene passato, ma nessuna pagina di stampa lo scrive. Una riga oraria o da 10 minuti, come già una settimanale, esce con la casella di una giornaliera e senza frequenza. Il delegato l'ha dichiarato tra i punti non verificati; c'era già per le settimanali. È una funzione mancante.

## Da ricontrollare nel browser
- Le ricette 1-10 del report del delegato, a 1440 e 375, in IT ed EN, in particolare:
  - **ricetta 9:** «Disponibile di nuovo» a 375 sta nella riga, accanto a «Lancia»;
  - **ricetta 10:** il Vischio azzera tutti e due gli usi, e One with Plants resta.
- **Anello del Messaggero (Superiore)** investito: Trasmissione con «· Una volta all'ora», 1/1, e «Disponibile di nuovo» dopo il lancio.
- **Amuleto del Passaggio:** Oscurità «Due volte al giorno», 2/2.

## Comandi eseguiti
- `git fetch`, `git log --first-parent` e `git diff --stat`.
- `git merge-tree` con la base, la #698, la #699 e la #701.
- Lettura del report del delegato e del diff di `InnateSpellsTab`, `spellGrantingItems`, `itemGrantedSpellList`, `recalcSpells`, `spellPanelStats`, `types/character`, i18n e `SpellGrantingConfig`.
- `git show` di `spellGrantingItemsFixed.ts`, sulla base e sulla punta.
- Script nello scratchpad sulle description di Troubadour's Cap, Primeval Mistletoe (anche Greater), Passage Charm e Messenger's Ring (anche Greater).
- Treasure Vault e GM Core txt.
- `git grep` sui lettori di `frequency` e `printedStats`.
- Conteggio delle righe dell'istantanea.
- Nessun test lanciato e nessun `tsc`.
