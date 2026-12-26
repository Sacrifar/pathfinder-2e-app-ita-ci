# Revisione PR #761: Dedizioni del Campione e del Chierico, santificazione, «concentrazione»

- **Punta:** 8bed4c255, ramo `claude/fix-dedizioni-santificazione`.
- **Diff:** dalla base comune e9c89f6f1, quattro commit.
- **Report del delegato:** `docs/report/fix-dedizioni-santificazione.md`.

## Esito
**Da decidere: 1 media (M1), da far confermare all'utente**, perché va contro una regola che ha dato lui. 0 bloccanti, 0 alte, 0 basse, 0 cosmetiche. Il resto è giusto.

## 1. Espandere l'Aura: un'azione a tempo, non permanente
Player Core 2, talento di 6° (testo inglese): «Expand Aura [one-action] … Expand the radius of your champion's aura to 30 feet until the start of your next turn. At 10th level, the expansion lasts for 1 minute, and at 16th level, it lasts until you Dismiss it.»

- È un'azione, e il raggio da 9 m vale solo dopo averla usata. Dura fino al prossimo turno, 1 minuto dal 10°, fino al congedo dal 16°.
- La riga nuova dice «Emanazione di 4,5 m intorno a te (9 m con Espandere l'Aura)». Mostra i due raggi e lega il 9 m all'azione, quindi è corretta: non fa credere che il 9 m sia permanente.
- Un interruttore proprio servirebbe solo se qualcosa nell'app leggesse il raggio, e oggi niente lo legge. Basta il testo.
- **Preesistente, fuori da questa PR:** la finestra del Campione mostra 9 m per il solo possesso del talento. Il delegato lo segnala in «Visto di passaggio». È una **bassa preesistente** da passare a un lotto: là il raggio dovrebbe essere 4,5 m, con il 9 m indicato come effetto dell'azione.

## 2. La riga dell'aura: nessun doppione, ma è inerte in molte schede (M1)
**Doppioni: nessuno.**
- C'è un solo atomo (`CHAMPION_AURA_ATOM`) e un solo gruppo.
- Se un talento d'aura ha già creato il gruppo, il raggio va in testa a quel gruppo (`existing.effects.unshift`).
- Il test con Aura della Determinazione lo prova.
- Da privi di sensi la riga sparisce («it ends if you fall unconscious»).
- Sotto il livello della Dedizione non compare (`hasAuraDefaultOn` legge i talenti in gioco).
- È accesa di partenza: la regola delle aure continue (utente 2026-12-01) è rispettata. Il Champion's Aura dice «You can suppress or resume the aura as a single action».

### M1 (media): la riga c'è in ogni scheda di Campione anche quando accenderla non cambia niente
- **Dove:** `situationalEffects.ts:1314-1325` e le attese riscritte in `auraSelfEffects.test.ts`.
- **Cosa fa l'interruttore:** l'atomo è letto da tre posti:
  - gli effetti dei talenti d'aura (gruppo `self:effect:champions-aura`);
  - le offerte ai servitori `aura:champion:*` (`minionModifiers.ts:196`, per esempio il Giuramento del Difensore sul compagno);
  - il pannello stesso.
- **Quando è inerte:** un Campione senza talenti d'aura che toccano la scheda e senza un servitore che riceva qualcosa dall'aura. È il caso di molti Campioni di livello basso e di quasi tutte le Dedizioni senza compagno. Spegnere o accendere la riga non cambia nessun numero né nessuna carta. Il report lo ammette alla voce 6 della checklist: «senza talenti d'aura né compagni non cambia numeri (chiesta così)».
- **Contro quale regola:** la regola dell'utente del 2026-11-13 (AGENTS.md, «Effetti situazionali»). Nel pannello situazionale compaiono solo voci che lì si attivano davvero, e niente righe informative. La riga col solo raggio è informativa.
  - La regola delle aure accese (2026-12-01) chiede l'interruttore per le aure che fanno qualcosa: non chiede una riga per ogni aura.
  - In più la riga accesa fa salire a 1 il contatore del pannello in ogni scheda di Campione.
- **Gravità media:** una riga sempre visibile in tutte le schede di una classe, che non attiva niente.
- **Attese riscritte:** i due casi di `auraSelfEffects.test.ts` («senza il talento l'aura accesa non dà nulla e non c'è la spunta», «l'effetto acceso a mano dalla libreria non si somma») fissavano apposta l'assenza della spunta inerte, cioè applicavano la regola del 2026-11-13. Ora sono cambiati per una richiesta del coordinatore (report, «Decisioni»: «Riga dell'aura (richiesta del coordinatore)»). È una decisione, non verde forzato, ma rovescia una decisione dell'utente. Va confermata dall'utente o riportata indietro.
- **Fix consigliato (se l'utente non conferma la riga sempre presente):**
  - aggiungere la riga del raggio solo quando il gruppo esiste già, cioè quando ci sono effetti dei talenti d'aura, oppure quando un servitore riceve un'offerta `aura:champion:*`;
  - negli altri casi niente riga: l'aura resta accesa di partenza com'è ora, e la finestra del Campione mostra già il raggio;
  - ripristinare le due attese di `auraSelfEffects.test.ts`;
  - mantenere i test nuovi del Guerriero con la Dedizione e il compagno (Giuramento del Difensore), che è il caso in cui la riga serve.

## 3. Santificazione del Chierico, divinità «can» e «must», niente doppioni
- **Fonti:**
  - Player Core (.txt), Dedizione del Chierico: «can receive that deity's divine sanctification»;
  - nei dati Foundry `Deity (Cleric)`, la scelta «nessuna» compare solo se la divinità non ha «must»;
  - Player Core, riquadro Sanctification: «must» la impone, «can» lascia scegliere.
  - Quindi «must» dà la santificazione in automatico e «can» lascia la scelta. Il codice fa così: `getChampionSanctificationTrait` → `getEffectiveSanctification`. I test coprono sacro e empio imposti e la scelta libera.
- **Solo il tratto della creatura, non i Colpi:**
  - `getStrikeSanctificationTrait` resta del Campione: classe, seconda classe con `hasClassFeatureOf` o Dedizione del Campione;
  - il Chierico riceve il tratto (`ActorTraits`) ma non lo dà alle armi (B501). Corretto.
- **Niente doppioni:** in `activeRules.ts:1123` il tratto è aggiunto con **una** sola `push`, sotto una sola condizione (classe Campione o Chierico, oppure una delle Dedizioni). Campione con la Dedizione del Chierico, o Chierico con quella del Campione, aggiungono comunque un solo tratto: l'insieme dei tratti non duplica.
- **Livello:** `hasSanctifyingDedication` usa `getEffectiveFeats`, quindi la Dedizione sopra il livello, o in uno slot inattivo, non conta. Gli `_id` Foundry di tutte e due le Dedizioni sono compresi (c'è un test).
- **Dedizione del Campione:** il .txt del Player Core 2 dice solo «can receive that deity's divine sanctification», senza l'aura. Foundry («gain the champion's aura and sanctification as described in the champion class») e AoN (citato dal delegato, ID 6196) danno l'aura e la santificazione: è l'errata, e AoN decide. Il .txt è precedente.

## 4. Le 69 sostituzioni di «concentrare»: tutte sul tratto
Ho letto il diff parola per parola dei due file JSON. Tutte le 69 sostituzioni stanno:
- dentro l'elenco dei tratti fra parentesi dopo l'attivazione, per esempio «(concentrazione)», «(concentrazione, manipolare)», «(arcana, concentrazione)», «(aura, concentrazione)», «(concentrazione, divino, incapacitazione, …)»;
- oppure in «ha il tratto concentrazione» (una frase).

Nessuna frase in cui «concentrarsi» fosse un verbo della prosa. La regola nuova del glossario (`tratto-concentrare`) colpisce solo gli elenchi fra parentesi e le parole dopo «tratto/tratti», quindi il verbo nella prosa resta valido. Il glossario è aggiornato.

## 5. Attese riscritte
Sono le due di `auraSelfEffects.test.ts` (vedi M1). Sono una decisione dichiarata, non verde forzato. Però la decisione va contro la regola dell'utente sulle righe inerti, quindi va confermata.

## Classe Doppia
`getStrikeSanctificationTrait` ora usa `hasClassFeatureOf(character, 'Champion')`, che vale anche per il Campione come seconda classe. C'è un test che spegne la Classe Doppia e vede sparire il tratto. Il delegato segnala che `getChampionAuraRadius`, `getActiveAuras` e `getChampionCause` guardano solo la prima classe: è preesistente e non l'ho verificato.

## Da ricontrollare nel browser
Ricette 1-6 del report, a 1440 e 375, IT ed EN. La 5 («il pannello compare in ogni scheda di Campione») dipende dalla decisione su M1.

## Non verificato
- Niente suite, niente audit, niente browser. Ho letto il codice e i JSON, e ho controllato Player Core 2 e Player Core .txt.
- Gli audit che leggono le righe del pannello (`sceltaTalenti`, `k16Occorrenze`, le fotografie di `backgroundHeritage`) non sono stati lanciati, come dichiara il delegato. La riga nuova in ogni Campione potrebbe farli diventare rossi in CI.

---

## Ricontrollo alla punta fdc4c1f3d (diff da 8bed4c255, senza le unioni)

Commit propri: 5636ff473 (riga solo dove serve, raggio nella finestra) e fdc4c1f3d (destriero).

**Esito: approvabile.** M1 è chiusa e non ci sono rilievi nuovi: 0 alte, 0 medie, 0 basse. C'è una bassa **preesistente** da passare a un lotto (PE1, sotto).

### M1: la riga compare esattamente quando l'interruttore cambia qualcosa
- **Condizione nuova** (`situationalEffects.ts:1319`): aura attiva (`hasAuraDefaultOn`) **e** almeno una delle due cose seguenti:
  - c'è già il gruppo dei talenti d'aura che toccano la propria scheda;
  - `championAuraReachesAMinion` è vero.
- **Cosa legge l'interruttore:** l'atomo `self:effect:champions-aura` lo leggono solo due lettori:
  - gli effetti dei talenti d'aura sulla scheda: il gruppo, che è il primo ramo;
  - `auraSwitchedOn` in `minionModifiers.ts:196`, per le voci `aura:champion:*` date ai servitori: è il secondo ramo.
  - Non ci sono altri lettori: grep su `champions-aura` e su `CHAMPION_AURA_ATOM`. Quindi i due rami coprono tutto ciò che l'interruttore cambia.
- **`championAuraReachesAMinion` contro la strada vera** (`sharedWithMinions`, che passa da `getAllyOffers` e poi da `auraSwitchedOn`):
  - stesse voci (`aura:champion:*` del catalogo);
  - stesso filtro sulle aure sospese;
  - stesso possesso del talento al livello attuale (`ownsAuraFeat`, ora condiviso);
  - stessa benedizione per Celerità Benedetta;
  - stesse scelte richieste (`offerChoicesFrom`: tratto del Giuramento, santificazione).
  - I filtri di `getAllyOffers` che qui mancano non toccano le voci del Campione. Nessuna di queste voci ha `requiresToggle`, scudo, vantaggio del cacciatore, `grantedByParagon` o `grantedByClass`. L'unica con un rango calcolato, il Giuramento del Difensore, usa il livello, che non è mai nullo. Quindi non resta nessun caso in cui la riga c'è e il servitore non riceve niente.
- **Servitori considerati:**
  - `pets`: compagni da talento, famigli, evocazioni;
  - il costrutto;
  - i compagni di classe, compreso il destriero del Campione, che non sta in `pets` (fdc4c1f3d, con un test).
- **Casi coperti dai test:**
  - Guerriero con la Dedizione, con il Giuramento e il lupo;
  - Campione con il Giuramento e il lupo;
  - destriero;
  - Classe Doppia con il Giuramento: riga presente.
  - Campione senza niente, Campione con un lupo che non riceve nulla, Dedizione con il Giuramento ma senza compagni: nessuna riga e aura accesa (`isToggleOn` vero).
  - Aura della Determinazione: una riga sola, con il raggio.
  - Spenta: la riga resta e si riaccende.
  - Privi di sensi o sotto il livello: niente riga.
- **`auraSelfEffects.test.ts`:** è tornato identico alla base. Ho confrontato il diff del file fra base e punta: le due attese originali sono tornate («non c'è la spunta»).

### Finestra del Campione
- `getChampionAuraRadius` restituisce sempre 15, in tutte e due le copie (`championAuraSystem.ts`, `championReactionSystem.ts`). Il 9 m compare solo come nota «(9 m con Espandere l'Aura)», in tre punti della finestra e nella descrizione. È giusto per la regola: è un'azione a tempo.
- Il test DOM nuovo controlla IT ed EN, e verifica che non compaia mai «emanazione di 9 m» o «30-foot emanation».
- La chiave `champion.auraExpandNote` è in tutti e due i dizionari.
- La bassa preesistente della revisione precedente è chiusa.

### READERS di `featLevelReaders.audit.test.ts`: è uno spostamento vero
- `ownsFeatAtLevel` è uscita da `allyOffers.ts` ed è diventata `ownsAuraFeat` in `championAuraAllies.ts`, con lo stesso corpo: `getActiveFeats(...)` con `f.level <= character.level`.
- `allyOffers.ts` non importa più `getActiveFeats` (import tolto), e chiama `ownsAuraFeat` nei due punti di prima.
- Il conteggio resta 1 e cambia solo il file: è lo stesso lettore spostato, non un'eccezione nascosta.
- **Ciclo di import:** `championAuraAllies.ts` importa da `allyOffers` solo un tipo (`import type`). I suoi moduli (`allyBuffCatalog`, `allyOfferChoices`, `classCompanionPets`, `championBlessingSystem`, `featSlotUsage`, `inventorConstruct`) non importano valori da `situationalEffects` (`inventorConstruct` ne importa solo un tipo). Quindi nessun ciclo.

### PE1 (bassa, preesistente, fuori da questa PR): lo spegnimento dell'aura non ferma le offerte agli alleati della sessione
- **Dove:** `allyOffers.ts:340`. Il filtro `requiresToggle` vale solo per lo stendardo del Comandante (`allyBuffCatalog.ts:588, 607`). Le voci `aura:champion:*` non ce l'hanno.
- **Scenario:** in sessione, un Campione sospende l'aura («You can suppress or resume the aura as a single action»), ma gli altri giocatori continuano a ricevere Giuramento, Aura della Vita e le altre. I servitori invece la perdono (`auraSwitchedOn`).
- **Conseguenza per M1:** anche nella sessione l'interruttore oggi non cambia niente, quindi è giusto che non crei una riga. Se si corregge PE1 (`requiresToggle: 'self:effect:champions-aura'` sulle voci del Campione), allora la riga dovrà comparire anche quando ci sono offerte pubblicate agli alleati della sessione.
- Da passare a un lotto. Non blocca.

### Non verificato
Niente suite, niente audit e niente browser: ho letto il diff, il catalogo e i lettori dell'atomo.

---

## Ricontrollo PE1 alla punta 2641c5bd5 (diff da fdc4c1f3d, senza l'unione 583c33a60)

Commit proprio: 228302039.

**Esito: approvabile dopo 1 bassa (B1, solo il registro).** PE1 è chiusa. Il codice è giusto: 0 alte, 0 medie, 0 basse nel codice.

### Offerte con l'aura spenta
- Le sette voci `aura:champion:*` di `allyBuffCatalog.ts` hanno `requiresToggle: 'self:effect:champions-aura'`. Un test controlla che **ogni** voce `aura:champion:*` del catalogo lo abbia, quindi una voce futura senza il campo fa fallire il test.
- In `allyOffers.ts` il filtro passa da `isToggleOn` a `getEffectiveToggles(...).has` con un solo calcolo per giro. `isToggleOn` è esattamente `getEffectiveToggles(character).has(atom)` (`situationalToggles.ts:191`), quindi non cambia niente nemmeno per lo stendardo.
- `getEffectiveToggles` comprende le aure accese di partenza (`getAuraDefaultOnToggles`) e le toglie da privi di sensi. Il test copre accesa, spenta, riaccesa e priva di sensi.
- **Gli altri giocatori:** `useAllyEffectsReconcile` → `reconcileAllyEffects` toglie le carte `fromAlly` quando l'offerta sparisce da un concedente aggiornato (D3), e `reconcileMinionAllyEffects` fa lo stesso per i loro servitori. Quindi spegnere l'aura toglie le carte a chi le aveva accettate, e riaccenderla le ripubblica.
- **Il GM** vede le offerte pubblicate, cioè la stessa lista: le legge bene. I servitori del Campione stesso le perdevano già (`auraSwitchedOn`), quindi ora i due lati sono coerenti.
- **«Sospendi aura» esce da «Le mie offerte» con l'aura spenta:** è giusto, perché non c'è niente da sospendere. `suspendedAuras` resta salvato, e riaccendendo l'aura le sospensioni fatte una per una valgono ancora.

### La riga, dentro e fuori sessione
- **Condizione:** aura attiva **e** almeno una di queste:
  - il gruppo dei talenti d'aura;
  - un servitore che la riceve;
  - nella sessione da giocatore (`inPlayerSession`, cioè ruolo `self`), un'offerta dell'aura non sospesa (`hasChampionAuraOffers`).
- **`hasChampionAuraOffers`** ignora apposta l'interruttore: altrimenti, spenta l'aura, la riga che serve a riaccenderla sparirebbe. Rispetta invece le sospensioni fatte una per una: con tutte le offerte sospese l'interruttore non cambia niente, e infatti c'è un test «nessuna riga».
- **Fuori sessione** senza gruppo e senza servitori, l'interruttore non cambia niente: le offerte non vanno a nessuno. Nessuna riga, e il test lo prova (contatore assente).
- **In sessione come GM**, o con un altro personaggio dello stesso giocatore (ruolo `other`), le offerte di quella scheda non si pubblicano, quindi nessuna riga. È coerente.
- Non resta quindi nessun caso in cui la riga è inerte, né un caso in cui la riga servirebbe e manca. Unico caso limite, non un rilievo: un giocatore solo in una sessione senza altri giocatori vede la riga anche se nessuno riceve le offerte. L'offerta però è comunque pubblicata, e un alleato che entra dopo la riceve.
- **Componente:** `useSessionCharacterRole` è spostato prima del `useMemo` e `inPlayerSession` è entrato fra le sue dipendenze, quindi la riga segue il cambio di ruolo.

### k16Occorrenze e gli altri lettori
- `collectSituationalEffects` ha un'opzione nuova, falsa per default. Tutti gli altri chiamanti non la passano: `defenseDCs.ts:144`, `situationalEffects.ts:1635, 1647, 2077`, le fixture QA e gli audit. Per loro l'esito è identico a fdc4c1f3d.
- Gli audit (`k16Occorrenze`, `sceltaTalenti`, `backgroundHeritage`) leggono il pannello senza sessione, quindi non vedono differenze. Non li ho lanciati.

### B1 (bassa): B752 nel registro senza i conteggi aggiornati
- **Dove:** `docs/BUG-REGISTRO.md`. La riga B752 è aggiunta (revisione, gm-sessione, fuori, interazione-sistemi), ma la testa del registro dice ancora «Totale: 748 bug (B001-B748)», con fonte revisione 305, gm-sessione 17, audit fuori 655 e interazione-sistemi 58.
  - Il mio conteggio su questa punta: 749 righe; revisione 306, gm-sessione 18, fuori 656, interazione-sistemi 59.
- B749-B751 sono nella #762, non ancora unita. Fino all'unione il registro di questa PR salta da B748 a B752. È voluto per evitare lo scontro di ID, e infatti nessuno scontro c'è.
- **Fix:** all'unione della seconda delle due PR (#761 o #762), ricontare la testa su tutte le righe. A unione fatta i totali saranno: 752 righe; revisione 308, audit 50; gm-sessione 18, talenti 105, buff 35; fuori 658, visto 70; interazione-sistemi 60, ui-flusso 79, testo-non-regole 27; 11 aperte. Lo script è quello delle revisioni #757 e #762. Basta farlo una volta, sulla seconda unione.

### Non verificato
Niente suite, niente audit e niente browser: ho letto il diff, la riconciliazione delle offerte e i chiamanti di `collectSituationalEffects`.

---

## Ricontrollo alla punta 9313d61e9 (diff da 2641c5bd5): i punti della seconda revisione

Commit: fe34d6923, 9313d61e9.

**Esito: approvabile dopo 1 bassa (B2, ID del registro in conflitto con la #766).** Il codice è giusto: 0 alte, 0 medie, 0 basse nel codice.

### 1. Privo di sensi: la riga dei talenti d'aura sparisce
- **Regola:** PC2 riga 5591, uguale alla description Foundry di `champions-aura`: «You can suppress or resume the aura as a single action [...] and it ends if you fall unconscious».
  - I talenti d'aura (Aura del Coraggio, Aura della Vita…) agiscono dentro l'aura. Finita l'aura, non c'è niente da attivare.
  - Da privo di sensi `getEffectiveToggles` non contiene l'atomo (`endsUnconscious` in `aurasOnSheet`), e ora l'«acceso» salvato si ignora. La riga quindi sarebbe inerte: toglierla segue la regola del pannello.
- **Cosa toglie** `groups.delete(CHAMPION_AURA_ATOM)` (`situationalEffects.ts:1594`): solo il gruppo che ha come chiave l'atomo dell'aura, cioè gli effetti col predicato sull'aura. Gli altri talenti del Campione restano.
- **Dove sta:** è in fondo, dopo tutte le aggiunte al gruppo (9313d61e9), quindi nessun ramo successivo lo ricrea.
- **Appunto, non un rilievo:** al risveglio l'aura si riaccende da sola, se non è stata sospesa. Il testo dice che «finisce», non che torna. È la scelta già presa per le aure continue (decisione dell'utente del 2026-12-01): un'azione per riprenderla, al tavolo, si dimentica facilmente. Non cambia con questa PR.

### 2. Ignorare l'«acceso» salvato non rompe i salvataggi vecchi
- **Quali atomi:** `isAuraDefaultOnAtom` copre solo gli atomi di `AURAS`:
  - `self:effect:champions-aura` / `champions-aura`;
  - `commanders-banner`;
  - `self:effect:eternal-blessing` / `eternal-blessing-active`;
  - `has-sarangay-head-gem`.
- **Chi li dà nei dati:** ho cercato le `RollOption` di questi atomi nelle categorie usate. Li danno solo:
  - `champions-aura` (privilegio);
  - `commanders-banner` (privilegio e Dedizione);
  - `eternal-blessing` (talento);
  - `head-gem` (oggetto).
  - Tutte queste fonti, tranne l'oggetto, sono già riconosciute da `aurasOnSheet`: classe, seconda classe, Dedizione, talento al livello, retaggio Sarangay. Quindi un salvataggio vecchio con l'atomo «acceso» e la fonte presente resta acceso, perché ora lo ricava la scheda. Con la fonte assente (sotto il livello, Classe Doppia spenta, privo di sensi) si spegne: ed è esattamente B753.
- **Gemma della Fronte senza retaggio Sarangay** (l'unico caso in cui l'atomo arrivava solo dall'oggetto): resta accesa lo stesso, perché è in `DEFAULT_ON_BY_DESCRIPTION` (`itemToggleStats.ts`) e passa da `getItemDefaultOnToggles`, non da `activeToggles`. Riaccenderla dopo uno spegnimento toglie `off:`. Funziona.
- **Gli `off:` salvati restano validi**, e il ramo «acceso» ora toglie solo l'atomo e l'`off:`.
- **Lettori nel codice:** `featSupplementRules.ts:224-226` (Stendardo Glorioso) e `allyBuffCatalog.ts:595, 614` leggono `commanders-banner` attraverso `getEffectiveToggles`. Lì il valore ricavato basta.

### 3. Gli oggetti accesi di partenza (`hasItemDefaultOn`) hanno lo stesso difetto?
- **Il meccanismo è lo stesso:** spento e riacceso, l'atomo dell'oggetto si salva in `activeToggles` e resta anche senza l'oggetto.
- **Ma non c'è un caso reale.** Ho controllato tutti gli atomi accesi di partenza degli oggetti (`RollOption` `toggleable` con `value: true` nell'equipaggiamento) e chi li legge fuori dall'oggetto stesso:
  - Ghost Scarf, Golden Blade of Mzali, Life-Saver Mail, Mechanical Torch, Monarch, Serithtial, Splithead Bow, The Brass Dwarf, Walking Cauldron, Wand of Chromatic Burst, le due sedie: li leggono **solo** le regole dell'oggetto, che spariscono insieme all'oggetto o quando non è attivo.
  - `rowan-rifle-damage`: lo leggono anche i tre effetti del Fucile di Sorbo, che però riguardano i Colpi del fucile stesso. Senza fucile non c'è nessun numero da cambiare.
  - `has-sarangay-head-gem`: lo leggono i talenti Sarangay (Gioiello Protettore, Gioiello Deviante, Convocazione di Terra e Luna), ma ora è in `AURAS` e quindi è coperto da questa correzione.
  - Quindi l'atomo resta salvato ma è inerte, e non compare nessuna riga, perché la riga viene dall'oggetto. **Nessun seguito necessario.**
  - Un'osservazione per il futuro: se si aggiunge a `DEFAULT_ON_BY_DESCRIPTION` un atomo letto da talenti, va trattato come la gemma.

### 4. Eidolon
- `pet.type !== 'eidolon'` in `hasChampionAuraOffers`: è la stessa esclusione di `minionModifiers.ts:45` («not the eidolon (not a minion)»), quindi la riga non è più inerte per un Evocatore con la Dedizione.
- `classCompanionPets` non restituisce l'eidolon.
- La media della seconda revisione è chiusa.

### 5. Test della finestra
Ora apre le schede Aura e Reazione e controlla la nota dei 9 m in IT ed EN. La bassa è chiusa.

### B2 (bassa): B752 e B753 si scontrano con la #766
- **Il conflitto:** il registro di `claude/feat-dedizione-comandante` (#766, aperta) e di `claude/feat-tattiche-uso` usa **B752** (Tattiche, «Preparate (n/3)»), **B753** (Competenza dell'Ufficiale) e B754. Questa PR usa B752 (offerte con l'aura spenta) e B753 (atomo riacceso).
- La #762 è unita, e `lavoro/migliorie-6` arriva a B751.
- **Fix:** chi viene unito per secondo rinumera le sue righe (per esempio, se la #761 va prima, la #766 diventa B754-B756) e ricalcola la testa del registro su tutte le righe. La testa di questa PR dice ancora 748 / B001-B748.

### Non verificato
Niente suite, niente audit e niente browser. Ho letto il diff, la description dell'aura, il .txt di PC2, gli atomi accesi di partenza di tutto l'equipaggiamento con i loro lettori (con uno script), e i registri dei rami aperti.
