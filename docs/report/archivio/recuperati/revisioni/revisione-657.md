# Revisione #657: seconda classe, PR 10 (Rifocalizzare, Snarecrafter, Comandante, incantesimi di focalizzazione), di T

- Branch `origin/claude/seconda-classe-rifocalizza`, punta `354eb981c`.
- Base `claude/seconda-classe-pannelli`, punta `6e856985a`.
- Diff rivisto: `6e856985a...354eb981c`, cioè solo i commit di T. I due commit di V sul Guerriero Leggendario (`b6cdfafff`, `6e856985a`) sono nella base: esclusi, come chiesto.
- Report di T: `docs/report/seconda-classe-rifocalizza.md` nel suo branch.
- Revisione in sola lettura: nessun test lanciato.

**Esito: 0 alte, 0 medie, 0 basse.**

## Cosa ho controllato

### Riserva di Focalizzazione unica, al massimo 3
- **Il cambio della vista** (`focusCalculator.ts:243-268`). `calculateMaxFocusPoints` ora usa `secondaryClassModalView` invece di `secondaryClassView`, che esiste solo per le seconde classi incantatrici. Così il Campione, che ha una riserva ma non ha slot, dà il suo punto anche come seconda classe.
- **Il tetto resta 3** su tutte e due le strade: `Math.min(3, …)` per Negromante e Magus, `Math.min(focusPoints, 3)` per le altre classi.
- **Nessun punto contato due volte.**
  - `classFocusContribution` gira una volta sul personaggio e una sulla vista, ma ognuna risponde per la propria classe (`classGrantsFocusPoints(character.classId)`).
  - I punti dei talenti e degli archetipi (`getArchetypeFeatFocusPoints`, Hero's Defiance, Vindication) si leggono solo dal personaggio intero, una volta. Ora `hasClassFeatureOf` li fa valere per tutte e due le classi, come succede già per la prima.
  - Lingering Composition, che è la fonte della Musa, si salta anche per il Bardo come seconda classe.
- **Monaco e Ranger** non sono in `FOCUS_SPELL_CLASS_NAMES`: i loro punti arrivano dai talenti (Qi Spells, incantesimi del guardiano), quindi la vista non aggiunge un punto «gratis».
- **Test.**
  - Campione + Guerriero dà quanto il Campione da solo; Mago + Campione dà `min(3, Mago + Campione)`; con la variante spenta 0 (`rifocalizzaDualClass.test.ts:59-68`).
  - Psichico + Mago (Bonded Focus) arriva a 3.
- **Negromante** (`necromancerThralls.ts:168`). Il recupero usa il massimo fra la riserva unica salvata e quella del Negromante, quindi con la Classe Doppia recupera 2 punti e non 1.

### Rifocalizzare prende il massimo delle fonti
- `RestModal.tsx:190-208` resta un solo `Math.max(...)`. Si aggiungono come voci separate:
  - i cinque talenti che riempiono la riserva;
  - le soglie «ho speso almeno N punti» (Conflux Wellspring 3, Crimson Oath Devotion 2), ognuna `min(current + N, max)`.
- Lo Psichico come seconda classe recupera 2 (non 1 + 2), come prova il test DOM.
- **Regole, dalle description dei dati letti nei JSON:**
  - Domain Focus, Conflux Focus e Grave Focus: «completely refill your focus pool»;
  - Meditative Focus e Warden's Focus: «regain all your Focus Points instead of 1»;
  - Conflux Wellspring: 3 se ne hai spesi almeno 3; Crimson Oath Devotion: 2 se ne hai spesi almeno 2.
  - Tutto coincide con il codice. Il JSDoc di `hasConfluxFocus` è corretto.
  - Meditative Focus l'ho trovato anche nel Player Core 2. Per gli altri, nei .txt c'è solo l'indice.
- **La spunta «speso almeno N».** Parte accesa, come quella dello Psichico, e compare solo se mancano almeno N punti. Con meno punti mancanti non si possono averne spesi N dall'ultima Rifocalizzazione, quindi nasconderla è corretto. Il test copre anche il caso con un solo punto mancante, senza spunta.

### Incantesimi di focalizzazione della seconda classe
- **Fonte di stato** (`spellSources.ts:67-94, 231-232`). Una seconda classe che ha solo incantesimi di focalizzazione (Campione; Monaco con qi; Ranger con incantesimi del guardiano) ottiene una sua fonte `secondary-class`, con tradizione, caratteristica e grado della sua tabella (divina col Vindicator).
  - Contiene gli incantesimi col tratto della classe, più quelli dei talenti della classe (Deity's Domain) e di Vindication.
  - Si aggiunge solo se la seconda classe non è incantatrice (`getSecondaryCasterClassId`): niente doppione con la fonte della seconda classe incantatrice.
- **Fonte di un incantesimo** (`getFocusSpellSource`, riga 290). Vince prima la fonte che lo elenca, poi la classe, poi la seconda classe.
  - Con Campione + Monaco l'incantesimo qi va alla fonte del Monaco e Imposizione delle Mani a quella del Campione.
  - Con Mago + Campione la fonte `class` resta del Mago (arcana, Intelligenza) e la devozione del Campione usa la sua (divina, Carisma).
- **Blocco unico** (`recalcSpells.ts:442-445, 514-518`). Con prima classe non incantatrice e senza fonte propria (Guerriero), il blocco prende i valori della seconda classe (`focusOnlyClassView`). Con prima classe incantatrice il blocco resta suo.
  - Con Guerriero + Campione non nasce una fonte `class` (`hasClassSource` è falso), quindi c'è una fonte sola.
- **Dove stanno.** La Classe Doppia ha una riserva unica (GMG p. 193). Gli incantesimi di focalizzazione di una seconda classe senza slot stanno in `focusSpells` del blocco unico, con la fonte della seconda classe per CD e attacco: è il modo in cui l'app tratta oggi la «vista degli incantesimi» di una classe senza blocco proprio. Le seconde classi incantatrici restano nella loro vista, come prima.
- **Devozione, Hero's Defiance, Vindicator's Mark** (`championDevotion.ts`, `archetypeSpellFeats.ts`). Leggono la causa del Campione dalla sua vista, e il Vindicator dalla vista del Ranger (`isVindicator`, #656).

### Doppioni: classe in tutte e due le posizioni, variante spenta
- **Stessa classe nelle due posizioni:** è impossibile (`getActiveSecondaryClassId`).
- **Variante spenta.** `secondaryClassModalView`, `activeSecondClassView` e `hasClassFeatureOf` non vedono la seconda classe.
  - I test provano 0 punti per Guerriero + Campione spento, niente Primal Focus o Bonded Focus, Psichico a 1 e nessuna spunta dello Psichico.
  - I talenti «Focus» presi nello slot della seconda classe non contano: `getEffectiveFeats` li scarta (`featSlotUsage`).
- **Due classi senza slot** (Campione + Monaco e simili, nei due ordini). Ogni classe ha la sua fonte e ogni incantesimo va a una sola; il delegato le ha provate.

### Builder-mode
- I rilevatori usano `getEffectiveFeats`/`hasActive` con il livello. Il test prova ognuno dei cinque talenti sotto il proprio livello: il talento resta salvato e il recupero è 1. Devozione e Hero's Defiance dipendono dal livello del personaggio (1, 9, 19) e non cancellano niente.
- La spunta «speso almeno N» è solo stato della finestra e non si salva. La vista della seconda classe non si salva.

### Parità i18n
- **Chiave nuova:** `rest.spentFocusRefocus`, in `en.ts:6360` e `it.ts:6363`, con lo stesso segnaposto `{n}` in tutte e due.
- **Testo italiano:** «Punti Focalizzazione» e «Rifocalizzazione» sono coerenti col glossario. Non contiene nomi inglesi.
- **Le altre stringhe toccate:** nessuna nuova.

### Slug e `_id`
- **Talenti salvati nei test:** nel Riposo con `_id`, il Grave Focus del Negromante con lo slug.
- **Rilevatori:** riconoscono tutti e due, tramite `featIdMatches` (Domain e Warden's), `characterHasEffectiveFeatId` (Meditative, nuovo, contato nel test dei rilevatori 80→81) e coppie esplicite slug/`_id` (Conflux Focus, Conflux Wellspring, Grave Focus).
- **Slug con l'apostrofo:** `warden's-focus` è lo slug del loader (`LoadedFeat.id` tiene l'apostrofo), quindi corretto.

### Snarecrafter e Artigianato
- **`craftingSlots.ts:36-39`.** Una regola con predicato conta solo se la scheda lo soddisfa. Nei talenti e privilegi, l'unica regola `system.crafting.entries` con predicato è quella di Snarecrafter Dedication (`class:ranger`). La valutazione usa `hasClassSlug` (#656), quindi vale per il Ranger prima o seconda classe e non più per chiunque.
- **`sheetTabs.ts:102-113`.** La linguetta Artigianato conta solo le classi attive. Il test che prima si aspettava il contrario è stato corretto con la variante accesa e spenta: corretto, perché la seconda classe a variante spenta non esiste.

### Comandante
- Solo test (`commanderDualClass.test.ts`): CD di classe su Intelligenza ai livelli 1, 9 e 19, folio, talenti nella finestra, Shield Block una volta, iniziativa. Il codice era già a posto dalla #655/#656.

## Note, non rilievi
- **Trovati da T e non toccati.** Sono funzioni mancanti o preesistenti; per la decisione dell'utente vanno assegnate subito.
  - **Oracolo:** Rifocalizzare dal Riposo non abbassa «vincolato dalla maledizione». Lo fa il pulsante della finestra dell'Oracolo: unirli va fatto senza far scendere due volte.
  - **Snarecrafter:** «Sopravvivenza al posto di Artigianato» non vale per i prerequisiti dei talenti dell'archetipo, e la CD delle trappole non è mostrata. Vale anche per un Ranger da solo.
  - **Seconda classe incantatrice:** un talento «stessa tradizione dei tuoi incantesimi» segue la prima classe (`followedSourceOf`). Da verificare per i talenti della seconda classe.
- **Doppione evitato per costruzione.** In `RestModal.tsx` la spunta «speso almeno N» usa la classe CSS `rest-psychic-refocus` dello Psichico, così il primo test dello Psichico trova la spunta giusta. Il selettore del test (`.rest-psychic-refocus input`) prenderebbe però la prima delle due se uno Psichico avesse anche Conflux Wellspring o Crimson Oath. Il test Conflux usa `.rest-spent-refocus` e oggi non c'è conflitto, ma basta ricordarlo se si aggiungono casi.
- **`test:guardie` e controlli pesanti:** non lanciati dal delegato (aspettano il turno del PC). `check:delegato` è verde, secondo il suo report.

## Comandi eseguiti
- `git branch -r`, `git merge-base` e `git log --oneline` per isolare l'intervallo di T: `git diff --stat 6e856985a...354eb981c`.
- Diff di `focusCalculator.ts`, `spellSources.ts`, `recalcSpells.ts`, `championDevotion.ts`, `archetypeSpellFeats.ts`, `RestModal.tsx` (con il test DOM), `en.ts`, `it.ts`, `craftingSlots.ts`, `druidGaps.ts`, `wizardBond.ts`, `psychicAmps.ts`, `monkSimpleFeats.ts`, `magusSimpleFeats.ts`, `necromancerThralls.ts` e `sheetTabs.ts`.
- `git show` di `focusCalculator.ts` (righe 150-300), `spellSources.ts` (righe 40-120 e `getFocusSpellSource`) e dei rilevatori dei talenti «Focus» (clericDomainSystem, rangerSimpleFeats, magusSimpleFeats, necromancerSimpleFeats, monkSimpleFeats).
- `node` sulle description di 7 JSON: domain-focus, meditative-focus, wardens-focus, conflux-focus, grave-focus, conflux-wellspring, crimson-oath-devotion.
- `git grep -l "system.crafting.entries"` in `feats/` e `class-features/`, con lettura dei predicati.
- Manuali: grep dei nomi dei talenti; Meditative Focus trovato nel Player Core 2.

## Da ricontrollare nel browser (italiano)
1. **Mago + Campione, 5°, Classe Doppia accesa, divinità con fonte di guarigione.** Scheda Incantesimi: Imposizione delle Mani con CD e attacco divini su Carisma; l'intestazione del Mago resta arcana su Intelligenza; riserva 2.
2. **Guerriero + Monaco, 5°, con Qi Spells nello slot della seconda classe.** L'incantesimo qi compare su Saggezza; spenta la variante, sparisce.
3. **Mago + Druido, 12°, con Primal Focus, riserva a 0.** Riposo → Rifocalizzare: riserva piena.
4. **Psichico + Magus, 18°, con Conflux Wellspring, riserva a 0.**
   - Nel Riposo c'è la spunta «Ho speso almeno 3 Punti Focalizzazione dall'ultima Rifocalizzazione (ne recuperi 3)», a capo bene a 1440 e a 375.
   - Tolta la spunta, il recupero è quello dello Psichico.
5. **Guerriero + Campione.** C'è la linguetta Incantesimi; riserva 1.
6. **Guerriero + Ranger con Snarecrafter Dedication e Sopravvivenza addestrata.** C'è la linguetta Artigianato con gli slot delle trappole. Con la variante spenta, gli slot di Sopravvivenza non valgono più.
7. **Negromante + Mago, 12°, riserva a 0.** Il pulsante Rifocalizza della finestra del Negromante, distruggendo uno schiavo, recupera 2.

---

## Delta 354eb981c..c549f5e3f (tre correzioni)

Commit `bbf37dac4` (fix) e `c549f5e3f` (test e report). Sola lettura, nessun test lanciato.

**Esito: 0 alte, 0 medie, 0 basse.**

### 1. Maledizione dell'Oracolo in Rifocalizzare
- **Regola** (Player Core 2, riga 8153 del .txt): Rifocalizzare «reduces your cursebound condition by 1 in addition to restoring a Focus Point», e la condizione si toglie solo così.
- **Riposo** (`RestModal.tsx:182-184`). `decreaseCurseboundValue` gira prima del ricalcolo, quindi gli effetti della maledizione seguono il valore nuovo.
  - `isOracle` ora usa `classViewOf(character, 'Oracle')`: vale per la prima e la seconda classe, non con la variante spenta.
  - Il pulsante è attivo anche a riserva piena se il valore vincolato è > 0 (`canRefocus`). È corretto: Rifocalizzare chiede solo una riserva.
  - La riga «Vincolato dalla Maledizione {n}: Rifocalizzare lo abbassa anche di 1» compare solo con valore > 0.
- **Negromante** (`necromancerThralls.ts:353-358, 385`). `lowerCurse` agisce solo se c'è un Oracolo (`classFeatSlotOf`), in tutte e due le posizioni, e mai sotto 1 → 0 (parte da `curseboundValue` > 0).
  - Il test prova anche il giro reale della finestra della seconda classe: vista, `refocusNecromancer`, `applySecondaryClassModalUpdate`. Il valore scritto è 1 e `classId` resta quello della prima classe. Con la variante spenta resta 2.
- **Niente doppio abbassamento.** Riposo e finestra del Negromante sono due Rifocalizzare distinti: ognuno abbassa di 1 una volta.
- **Finestra dell'Oracolo.** Il pulsante resta una correzione a mano (−1), con l'etichetta «Togli 1» / «Remove 1» nelle due viste e il suggerimento `oracle.curseCorrectionHint` tradotto.
  - Le due chiavi nuove `oracle.curseCorrection` e `oracle.curseCorrectionHint` sono in `en.ts` e in `it.ts`.
  - Nel file restano altre etichette `language === 'it' ? …` (titolo, schede, Chiudi). Sono preesistenti e non toccate dal delta; `language` resta usato, quindi niente variabile inutilizzata.

### 2. Snarecrafter
- **Errata** (`errataSystem.ts:1449-1458`).
  - Il JSON elenca come prerequisiti `trained in Crafting` e `Snare Crafting`.
  - Il Player Core 2 (riga 13009 del .txt) dà solo «Prerequisites trained in Crafting», e la Dedica stessa concede Snare Crafting: lo dicono il libro e la description JSON («You gain the Snare Crafting feat»). Toglierlo è corretto.
- **Nessun altro talento toccato.**
  - `fixKnownFeatPrerequisites` cerca le correzioni per slug; il `.filter(Boolean)` scatta solo se lo slug ha una voce.
  - Le voci sono due: `dueling-dance-swashbuckler` (sostituzione, non vuota) e `snarecrafter-dedication`.
  - Lettori: il loader (`pf2e-loader.ts:1161`) e il validatore (`prereqValidator.ts:299`). Ripassarci è idempotente.
- **Sopravvivenza al posto di Artigianato** (`prereqValidator.ts:239-253, 294-310`). Vale per la Dedica e per i talenti che hanno «Snarecrafter Dedication» fra i prerequisiti, come dice il libro («all prerequisites and functions of feats from this archetype»).
  - Si applica solo se c'è un Ranger, prima o seconda classe: `classFeatSlotOf` risponde anche sulla vista.
  - Artigianato prende il grado migliore fra i due, senza mai abbassarlo.
  - Vale sia per il controllo sulla scheda sia per quello sulla vista della seconda classe.
- **CD di classe in Creazione** (`craftingSlots.ts:107-116`, `CraftingPanel.tsx:706`).
  - Compare solo con la voce `snarecrafter`; con la Classe Doppia vale la maggiore delle due CD di classe.
  - Testo EN/IT con lo stesso `{dc}`: «usano il maggiore tra la loro CD e la tua CD di classe», fedele alla regola.

### 3. Seconda classe incantatrice: fonte seguita
- **`followedSourceOf`** (`spellSources.ts:245-253`). Un talento col tratto della seconda classe segue la fonte `secondary-class`; tutti gli altri restano come prima (classe, seconda classe, dedica).
  - Lo usano la devozione (tratti del talento salvato) e i talenti «focus» (tratti cercati per nome fra i talenti attivi).
- **Fonte della seconda classe incantatrice** (`spellSources.ts:229-234`). Ora elenca anche gli incantesimi di focalizzazione col suo tratto o dati dai suoi talenti (`secondClassFocusSpellIds`, estratta senza cambiarla dalla funzione delle classi senza slot), senza doppioni (`Set`).
  - `getFocusSpellSource` prende la prima fonte che elenca l'incantesimo. La fonte `class` non elenca nulla, quindi quegli incantesimi usano i numeri della seconda classe e gli altri restano alla prima.
- **Variante spenta.** `activeSecondClassView` è `undefined`, quindi niente tratto e niente cambio.

### Comandi eseguiti
- `git log` e `git diff --stat 354eb981c c549f5e3f`; diff dei sorgenti senza i test; diff del test del Negromante.
- `git show c549f5e3f:src/utils/oracleCurse.ts` (`isOracle`, `decreaseCurseboundValue`); `git show` di `OracleModal.tsx` per gli usi di `language`.
- `git grep fixKnownFeatPrerequisites`.
- `node` sui prerequisiti e sulla description di `snarecrafter-dedication.json`.
- Grep nel Player Core 2 .txt: Snarecrafter Dedication (righe 12995-13011) e cursebound/Refocus (righe 8153, 8226).

### Da ricontrollare nel browser (italiano), in aggiunta
8. **Mago + Oracolo, 5°, maledizione a 2, riserva piena.**
   - Nel Riposo c'è la riga «Vincolato dalla Maledizione 2…» e Rifocalizzare è attivo; dopo il clic il valore è 1.
   - Nella finestra dell'Oracolo i due pulsanti dicono «Togli 1», col suggerimento in italiano.
9. **Ranger (da solo) con Sopravvivenza addestrata e Artigianato non addestrato.** Snarecrafter Dedication si può scegliere; il prerequisito «Snare Crafting» non compare più, anche per un Guerriero.
10. **Guerriero + Ranger, 6°, con Snarecrafter Dedication.** Creazione mostra «… la tua CD di classe, che è N», con N la maggiore delle due.
11. **Guerriero + Chierico.** Un incantesimo di dominio dei talenti del Chierico usa la CD divina su Saggezza della seconda classe, non i numeri della prima.
