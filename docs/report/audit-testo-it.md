# Audit del testo italiano a schermo (testo-it)

## Esito

Fatto. L'audit è in `src/audit/testoIt.audit.test.ts` (branch `claude/audit-testo-it`, PR in bozza verso `lavoro/migliorie-6`). **997 righe note** (4 alte, 907 medie, 86 basse), con **1086 casi** contati. Nessun codice dell'app corretto (le correzioni dopo la revisione toccano solo l'audit e il glossario dei termini vietati: vedi «Dopo la revisione»).

Una «riga» è un testo distinto a schermo (le cifre contano come `#`), non una causa: le cause sono molte meno (tabella sotto).

Sullo stato consegnato:

| Corsa | Esito | Durata |
|---|---|---|
| **normale** (campione), tre corse di fila | 10 passati, 3 saltati (valgono solo nel completo o in scrittura), gli stessi casi | **111, 113 e 127 s** |
| **completa** (`AUDIT_FULL=1`) | 12 passati, 1 saltato (vale solo in scrittura) | 758 s |
| 10 guardie di `src/audit` + campione in un solo worker (`maxForks=1`) | 11 file, 142 passati, 3 saltati | 151 s |

La prova «un caso in più» è di prima della revisione (l'elenco aveva 968 righe). La terza riga è sullo stato consegnato. Nel suo registro il campione compare dopo nove delle altre guardie (per ultimo il file dello scanner): è la prova che regge anche con le cache dei moduli già usate da altri audit. Le corse normale e completa delle prime due righe sono di prima delle ultime modifiche, che toccano esenzioni, prove e whitelist (vedi «Comandi eseguiti»).

## Dopo la revisione (0 alte, 1 media, 2 basse)

| Rilievo | Correzione |
|---|---|
| **Media**: «status» era esentato, contro il glossario (`GLOSSARIO-IT.md`: «bonus di stato») | tolta l'esenzione; nuova regola `bonus-di-status` in `glossario-vietati.json`, che vale anche per la guardia sui file. La guardia è diventata rossa su **27 voci**: le 9 chiavi di `it.ts` e **18 voci dei JSON dei dati** (10 di `equipment.it.json`, 7 di `feats.it.json`, 1 di `spells.it.json`). Sono tutte in `glossario-whitelist.json` come **eccezione temporanea**, «da correggere nella fase dei fix»; l'istruzione parlava di `it.ts`: **estenderla ai JSON è una scelta mia**. Nessun testo corretto. `glossario-vietati.json` e `glossario-whitelist.json` sono file condivisi: possono dare conflitti con gli altri branch di audit |
| | Le 9 frasi di `it.ts` sono tutte tra i difetti noti. La nona (`battleForm.untamedBonus`) compare solo con un druido in Forma Selvaggia che attacca con i propri numeri: aggiunto lo scenario «BattleFormTab (attacco proprio in Forma Selvaggia)» |
| **Bassa**: «pet» esentato come prestito | tolto: «Pet» (2 casi) e «Definizione del pet non trovata…» sono difetti noti |
| **Bassa**: lo scanner non aveva lo stesso preambolo dell'audit principale | stesso preambolo (`vi.resetModules()`, dati, traduzioni, import dinamici) e asserzione sul lessico: `nomiInglesi.size > 15.000` (circa 16.800 con le traduzioni). Vista rossa togliendo il caricamento delle traduzioni: 4.348 nomi |
| Facoltativo | `setActiveLanguage(null)` in `afterAll` |

Righe: 966 → 987 (21 nuove, nessuna tolta né cambiata): 18 per le 9 frasi «di status» (ciascuna una riga della regola `glossario` e una di `inglese`), 2 su «pet», e «Status (stato)», l'etichetta del tipo di bonus nell'editor degli effetti (`customPackUi.bt.status`).

### Regola allargata (decisione del coordinatore)

Il coordinatore ha confermato le eccezioni sui 18 testi dei JSON e ha chiesto di vietare la parola «status» da sola.

- La regola ora ha id `status` (prima `bonus-di-status`; è una sola, non due) e pattern `(?<![\w.:{-])status(?![\w}-]|\.\w)`. Una prima versione escludeva anche i due punti **dopo** la parola e lasciava passare «Status: attivo»: prova aggiunta, vista rossa, esclusione tolta. Le adiacenze escluse servono per **chiavi e identificatori**: senza, la parte della guardia sulle scritte dei componenti (che non ha whitelist) segnalava due chiavi nei template, `gm.treasure.status.${…}` (`GMTreasurePanel`) e `summon.status.${…}` (`SummonCard`). «di status.» a fine frase resta segnalata. `glossarioVietati.test.ts` non è stato toccato.
- Nei dati la regola larga trova **5 voci in più**: `customPackUi.bt.status` in `it.ts` («Status»: **resta un difetto**, in eccezione temporanea) e **4 usi di «status» che sono italiano corretto** — «status sociale» (divinità Ragdya; `equipment.it.json`), «ricchezza e status» (`equipment-combat.it.json`), «status quo» (divinità The Pandemonia). Per decisione del coordinatore questi 4 sono in whitelist come **falso positivo**, con il motivo.
- In tutto: **28 eccezioni temporanee** (10 di `it.ts` e 18 dei dati) e 4 falsi positivi.
- La whitelist vale per file e chiave, e lo scanner a schermo non la legge: ho aggiunto le tre locuzioni anche a `FRASI` (`testoIt.eccezioni.ts`), altrimenti l'audit le darebbe come difetto nuovo il giorno in cui le mostrasse. **È un'estensione mia.** Tre prove nuove tra i testi corretti dello scanner («Status (stato)» resta `glossario`). L'elenco e i casi non cambiano: nessuna riga nota e nessun difetto del giro completo contiene quelle locuzioni, quindi non ho rigenerato né rifatto il giro completo.
- Nell'audit: 987 → **992 righe** (5 nuove, tutte `glossario`, nessuna tolta né cambiata; 1076 → 1081 casi): «Status (stato)»; «Abbattere: … (status)» e «Recupero eroico: … (status)» nel dettaglio del Chierico (frasi italiane); «Granted by Bless…» e «Granted by Courageous Anthem…» nella libreria degli effetti. Queste ultime due sono frasi inglesi troppo corte per contare come prosa (servono quattro parole funzionali): contano due volte, `inglese` e `glossario`; la soglia non l'ho cambiata. Il coordinatore ha deciso che va bene «se la chiave e il caso sono diversi»: **la chiave è diversa** (inizia con la regola), **l'identificativo del caso no** (componente, attributo e testo sono gli stessi); il caso è distinto solo perché il cricchetto conta riga per riga (vedi «Cosa controlla»).
- Prove nuove nello scanner: «Status (stato)», «di status.» e «Status: attivo» danno `glossario`; chiavi, identificatori e `{status}` no.

**Lint** (dopo la revisione): i tre helper dell'audit erano `.tsx` e aggiungevano avvisi `react-refresh`, oltre il tetto di `npm run lint` (`--max-warnings 62`, già pieno; `check:delegato` non lo conta). Ora sono `.ts` con `createElement`, senza `eslint-disable`: `npm run lint` completo dà 62 avvisi, 0 errori. Dopo questo passaggio (e dopo aver tolto una seconda soglia sul lessico, non richiesta) ho rilanciato il modo normale con lo scanner e le guardie (sotto); il giro completo è stato rifatto con la regola allargata (tabella in «Esito»).

## Corsa a tempo trovata e corretta (instabilità osservata)

Dopo la correzione sui due punti, una corsa normale è uscita **rossa** sui casi: aveva letto una frase di una scheda creatura (`GMMonsterStatBlock`, «If abyssal drool critically hits…») che le corse precedenti non leggevano. La regola del glossario non c'entrava.

**Causa.** L'archivio creature segnala il caricamento solo con il testo («Caricamento dello stat block…»), senza una classe che l'harness conoscesse: dopo il clic su una creatura `assesta` usciva in pochi giri con il caricamento ancora a schermo, e che la scheda venisse letta dipendeva da quanto impiegava l'import. Confermato con un contatore temporaneo sulle sole pagine del campione: 2 uscite con quel messaggio a schermo.

**Correzione (solo `testoItHarness.ts`).** `assesta` riconosce i testi di `gm.archive.loading` e `gm.archive.statblockLoading`; i giri contano solo a caricamenti finiti, e un caricamento si aspetta a tempo reale (tetto 20 s). Se il tetto scade lo scenario finisce tra gli errori: provato portandolo a 0 (rosso «pagina /gm/monsters: caricamento ancora a schermo dopo 0 s: Caricamento dello stat block…»), poi rimesso a 20 s.

**Effetto.** Rigenerato: 992 → **997 righe** (1081 → 1086 casi), tutte differenze in `GMMonsterStatBlock`: 5 righe nuove di una scheda che prima non veniva letta fino in fondo (due testi di descrizione, tre `title` «Mostra i dettagli di …» con il nome inglese dell'incantesimo); nel campione entrano 4 righe già note e un caso di «Fist».

## I due modi

**Normale (campione).** Gira per primo, sempre nello stesso ordine:
- modali di classe (29) e d'archetipo (8);
- componenti montati da soli (66 scenari);
- parte delle righe del pannello situazionale: tutti i blocchi di talenti ed effetti, e due di oggetti;
- pagine (20), 4 stampe, la scheda del Comandante come si apre (B662);
- **43 percorsi di clic** (`testoIt.percorsi.ts`): scelti dal giro completo perché, insieme al resto, disegnano **ogni componente che il completo monta** (224 su 224, controllato).

**Completo (`AUDIT_FULL=1`).** Dopo il campione: scheda desktop (36 fixture, circa 350 s) e telefono (6) esplorate in profondità, tutte le 178 specializzazioni, tutte le righe del pannello, i pannelli veri su fixture mirate.

Il campione gira per primo anche nel completo: all'inizio lo facevo girare dopo, e da freddo vedeva cose diverse (10 testi in più, un caso in meno, un componente in meno), perché lo stato dei moduli cambia ciò che compare.

**Cosa si controlla nel modo normale:** nessun testo nuovo; righe corrette e **casi** solo per ciò che il campione vede (399 righe, 435 casi); inventario di tutti i 224 componenti; percorsi ancora ripetibili; superfici dei bug storici; codice morto ancora morto.

## Cricchetto sui casi (`KNOWN_CASES`)

Il cricchetto di prima guardava solo la chiave: un testo nuovo con la forma di una riga nota passava. Ora ogni riga di `testoIt.known.ts` ha due numeri, casi nel completo e casi nel campione (esportati anche come `KNOWN_CASES`), confrontati con `!==` come in `compagni.audit.test.ts`. Un **caso** è un'occorrenza distinta: componente, attributo e testo intero con le sue cifre (date e ore escluse). Quindi contano un numero diverso, un testo che differisce oltre il taglio della chiave e lo stesso testo in un altro punto.

**Prova (un caso in più → rosso).** Aggiunta temporanea in `CurrencyEditor.tsx` di una seconda riga «Totale: 99.00 mo», modo normale:

```
× casi: nel campione ogni riga nota ne ha esattamente quanti ne dichiara
+   "decimale|Totale: #.# mo: 2 casi (campione), in testoIt.known.ts 1
+     CurrencyEditor||Totale: 15.00 mo
+     CurrencyEditor||Totale: 99.00 mo",
Tests  1 failed | 9 passed | 3 skipped
```

Gli altri 9 test restano verdi, compreso «nessun difetto nuovo»: senza il conteggio quel caso sarebbe passato. Annullata la modifica (`git diff` su `src/components` vuoto).

## Cosa controlla e su quali dati

Monta con lingua `it` e legge il testo mostrato, compresi `title`, `aria-label`, `placeholder`, `alt` e le voci dei menu. Clicca ciò che apre qualcosa e rilegge. React Testing Library non è tra le dipendenze del progetto: usa `createRoot` + `act` come i `*.dom.test.tsx`, senza dipendenze nuove.

Giro completo: 25.653 testi diversi, 3.911 clic, 2.416 montaggi, 0 errori di montaggio. Componenti: **224 montati su 251**.

| Regola | Cosa segnala | Righe | Riusa |
|---|---|---|---|
| `inglese` | parole funzionali e sigle inglesi, nomi dei dati che hanno una resa italiana, parole presenti solo in `en.ts`, «Focus» | 960 | `scripts/qa/lingua-regole.mjs` + whitelist; i nomi dello stesso insieme di `nomiInglesi` |
| `glossario` | termini vietati | 23 | `glossarioLib.findViolations` + `glossario-vietati.json` |
| `decimale` | numeri col punto (le migliaia «1.500» no) | 4 | nuova |
| `grezzo` | chiavi non risolte, `{…}`, `PF2E.…`, `undefined`, `NaN`, parentesi vuote | 3 | `lingua-regole` + nuova |
| `slug` | `parola-parola` dei dati, `self:effect:…`, `snake_case`, `camelCase` | 3 | nuova |
| `piedi` | distanze in piedi, «ft» | 2 | `findFeetDistances` (spostata in `src/i18n/regoleTestoIt.ts`) |
| `doppia` | parole ripetute, tipi di danno incollati, spazio mancante | 2 | `GLUED` (spostata nello stesso file) + nuova |

Un testo rimasto per intero in inglese conta una volta sola (`inglese`), anche se contiene piedi o sigle. «Per intero in inglese» vuol dire almeno quattro parole funzionali: le frasi inglesi più corte, come i testi italiani con due difetti, hanno una riga per regola. **31 occorrenze stanno in due righe** (24 `glossario` + `inglese`, 3 `grezzo` + `inglese`, 2 `inglese` + `piedi`, 1 `doppia` + `inglese`, 1 `grezzo` + `slug`): i 1086 casi sono la somma riga per riga, le occorrenze distinte (componente, attributo, testo) sono **1055**.

**Comandi.**
- Rigenerare elenco, casi e percorsi (conserva le gravità già scritte): `AUDIT_FULL=1 TESTO_IT_WRITE=1`. La corsa di scrittura può uscire rossa, perché si confronta con l'elenco di prima: si rilancia poi senza `TESTO_IT_WRITE`. Se cambiano anche i percorsi (c'è un test che lo dice) serve una seconda scrittura.
- Mentre si corregge: `TESTO_IT_GRUPPI="modali di classe,pagine"` (circa 1 minuto; restano il controllo sui testi nuovi e sugli errori di montaggio).
- Grezzo in `audit-out/testoIt.json`: testo intero, componente, scenario, parole che hanno fatto scattare la regola, casi.

## Difetti trovati

Gravità proposta: **alta** = testo grezzo leggibile; **media** = inglese, piedi o termine vietato leggibile; **bassa** = solo in un attributo, punto decimale, parole doppie, e le voci decise sotto. È assegnata per regola: non ho rivisto le 997 righe una per una.

**Falsi positivi.** Ho riletto tutti i gruppi in cui una sola parola era l'unico motivo dentro un testo di più parole (182 parole, 384 righe): le correzioni hanno tolto 60 righe e non ne hanno aggiunta nessuna. Le righe con due o più motivi non le ho rilette una per una.

### Alte (3 difetti, 4 righe)

| Dove | A schermo |
|---|---|
| dettaglio dal Bardo L20 (`DetailModal`) | `esotericPolymath.inRepertoire` (chiave i18n mancante) |
| pannello situazionale | `…{actor\|flags.system.dragonblood.…` nella condizione di «Resistenze Tradizionali» |
| pannello situazionale | `Velocità {item\|flags.system.rulesSelections.animalSwiftness} 9 m` (Rapidità Animale) |

### Cause principali delle medie e basse

| Causa | Righe circa | Dove |
|---|---|---|
| Pannello situazionale: nomi di riga e condizioni «solo se: …» in inglese | 287 (202 con «solo se») | `SituationalEffectsPanel` |
| **Rituali tutti in inglese**: `spellToRitual` (`src/utils/rituals.ts`) non valorizza mai `nameIt` né `descriptionIt` | 181 | `RitualsPanel` |
| Nome di una voce dei dati o etichetta breve in inglese nel dettaglio | circa 172 | `DetailModal` (soprattutto dai modali di classe) |
| Armi con la categoria in inglese: «Accetta (martial)» | 98 | `DetailModal` (Inventore) |
| Frasi italiane con parole inglesi dentro | circa 39 | `DetailModal` |
| Tratti e rarità grezzi («air», «COMMON», «primal») | circa 30 | `DetailModal` |
| `title` dei tiri salvezza con il nome del privilegio in inglese («… (Bravery)») | 27 | `SurvivalHeader` |
| «bonus/penalità di status» invece di «di stato» (Bigino del GM e forme di battaglia) | 18 (9 frasi, due regole) | `GMCheatSheet…`, `BattleFormTab` |
| «status» in altre forme: etichetta «Status (stato)», «(status)» in due testi del Chierico, due frasi inglesi della libreria effetti | 5 righe `glossario` (ognuna ha anche la sua riga `inglese`) | editor degli effetti, `DetailModal`, `EffectLibraryPicker` |
| `aria-label` con i nomi inglesi degli impulsi | 14 | `ImpulseDetailModal` |
| Schede creatura: attacchi, abilità e descrizioni in inglese | 16 | `GMMonsterStatBlock` |
| `STR`, `DEX`, `WIS`, `CHA` | 8 | `IntBonusSkillModal` (`ability.toUpperCase()`) |
| `aria-label` con il nome dell'icona (`shield`, `shieldHardness`, `shieldHealth`) | 6 | `Icon` |
| Punto decimale: «Totale: 15.00 mo», «Prezzo: 0.20 mo», «Prezzo: 0.1 mo», Ingombro «0.1» | 4 | `CurrencyEditor`, `CraftingPanel`, `DetailModal`, `EquipmentBrowser` |
| Segnaposto in piedi «30 feet», «20-foot burst» | 2 | `CustomSpellEditor` |

In tutto 45 componenti hanno almeno una riga.

## Decisioni applicate alle voci «da decidere»

| Voce | Esito |
|---|---|
| **Focus** | difetto (6 righe): la voce «Focus» della whitelist del controllo nel browser qui non vale. `scripts/qa/lingua-whitelist.json` non è stato toccato: il controllo nel browser lo ammette ancora |
| **XP** | difetto **basso** (5 righe in cui è l'unico motivo; `GRAVITA_DECISE`) |
| **Glosse volute** (esentate coppia per coppia, `GLOSSE_VOLUTE`) | Superare in Astuzia (Outwit), Precisione (Precision), Fitta (Flurry), Giustiziere (Vindicator), Veloce (Quickened), muovi / muoversi / Muoversi (Stride), evocazione (summon), incarnazione (incarnate), plasmare gli incantesimi (spellshaping). In più, come casi legati al punto: Bigino del GM, nome originale in Sfoglia, «Conoscenza (Lore)» |
| **Glosse non volute** → basse | «(override)», «(paragon)», «(Dragon Shape)», «Tiger Claw (Fendente della Tigre)» (rovesciata); le parentesi nei `title` dei tiri salvezza erano già basse perché attributi |
| **Parentesi che non considero glosse** (restano medie) | «(martial)» (categoria), «(Gray Master)» (variante), «(Water Gate)», «(Fortune Telling)», «Conoscenza (Esoteric)» (nomi non tradotti), le condizioni «(… solo se: …)» |
| **Nomi delle creature** | esentati con il motivo «da decidere nella fase dei fix»: cella del nome nell'archivio GM e titolo della scheda creatura |

Il criterio sulle glosse è del coordinatore, che ha **confermato le glosse volute** scelte da me. La scelta di quali sono non volute e quali parentesi non sono glosse resta mia: su quelle non ho una conferma.

## Altri casi voluti (`testoIt.eccezioni.ts`, ognuno con il motivo)

Legati a un testo o a un elemento preciso: titoli dei manuali («Fonte: …», «Player Core», archivio creature), la sigla del trapano «Highhelm Mark II», l'oggetto «Piercing di Spina d'Argento», un soprannome tra apostrofi. Per parola: prestiti d'uso (reset, backup, export, home, juggernaut); parole che si scrivono uguale in italiano (arcane, precise, moderate, divine, medicine, multiple, complete, color, compare, set, test, dice, data, medium…: difetto solo quando sono tutto il testo). Per pezzo di testo: «For» = Forza, «equip.», «fall. critico», «Game Master», «Beginner Box», i titoli dei manuali dentro un testo, «status quo», «status sociale», «ricchezza e status». Non si giudicano i testi scritti dalle schede di prova (nome del personaggio e dei compagni, voci personalizzate).

Restano come difetti, e forse vanno decisi anche loro: «override», «boost», «target», «cheat sheet».

## Seguiti di HANDOFF «Coda» (controllo di accettazione)

- **Punto decimale**: ritrovati borsellino, artigianato, dettaglio dell'oggetto e catalogo. **Non ritrovati**: il tesoro del GM (su questo branch `fmtGp` usa `toLocaleString('it-IT')`, quindi scrive la virgola; non ho cercato altri punti del tesoro), le frazioni di rame di `GearSellSection`, il prezzo di `BrowseItemDetailModal` (aperti solo oggetti con prezzo intero).
- **Righe in inglese del pannello** (`PENDING` di `situationalRowNames.test.ts`, oggi 55 atomi): **ritrovate 27** nel completo, confrontando il nome ricavato dall'atomo con i testi del pannello. Le altre 28 chiedono scelte, armi o stati che le schede generate non hanno (le copre la guardia esistente, senza schermo), oppure a schermo hanno un testo diverso da quello ricavato dall'atomo.

## Prova che l'audit funziona

1. **Un caso in più** su una riga nota → rosso (sopra).
2. **Bug storico reintrodotto: B721** («Deed/Deedi» nel modale dell'archetipo Pistolero). La prova è di una versione precedente, senza campione e senza conteggi, con il filtro sui modali d'archetipo:
```
× nessun difetto nuovo …
+   "inglese|Deed  ← DetailModal (modale d'archetipo Gunslinger Dedication) [Deed]",
Tests  1 failed | 3 passed | 4 skipped
```
Annullata la modifica: verde. **«Deedi Accessibili» non è stata segnalata**: «deedi» non è una parola inglese né un nome dei dati.

3. `testoItLib.audit.test.ts` (54 test, compreso quello sulle due chiavi di caricamento che l'harness legge da `it.ts`): lo scanner riconosce le stringhe di B439, B444, B445, B453 (due), B525, B526, B532, B603, B628, B662, B708, B718, B721, B733 e il caso delle parole incollate della revisione della PR 312; non segnala nulla su 26 testi italiani corretti; prova le decisioni su Focus, XP e glosse e l'identità dei casi.

Il test «il campione disegna le superfici dei bug storici» prova solo che il campione **monta il componente** dove stava ciascun bug (per B718 il dettaglio in generale, non quell'incantesimo); le stringhe le prova lo scanner.

## Quali bug del registro avrebbe visto

- **Provati sulla stringa** (non reintrodotti nell'app, salvo B721): quelli dell'elenco qui sopra.
- **Stima per tipo di difetto, non provata** (inglese, chiave grezza, sigla vietata o piedi su una superficie che l'audit monta): B049, B071, B072, B074, B075, B085, B086, B087, B096, B099, B102, B105, B137, B139, B141, B142, B147, B151, B154, B156, B170, B184, B186, B187, B212, B216, B220, B223, B244, B260, B262, B270, B304, B311, B312, B314, B340, B341, B354, B421, B426, B431, B432, B437, B531, B537, B698, B709, B713. Per ognuno vale solo se lo stato che lo mostra è tra quelli raggiunti.
- **Non li vedrebbe**: nomi italiani doppi o incoerenti (B007, B315, B353, B357, B409, B411, B423, B446; li tiene in parte `nomiDuplicati`), articoli, accordi e preposizioni (B073, B133, B454, B530, B588, B596), accenti persi e «?» al posto di «°» (B195, B309, B310, B433), coerenza delle traduzioni delle divinità (B100, B101), scelte di resa (B245, B227), comportamento al cambio di lingua (B545, B549, B550, B577).

## Inventario: montati e non montati

133 file con nome da modale, pannello, browser, editor, popover, tab, pagina o foglio sono montati. Per via di montaggio nel giro completo della prima consegna (la prima che li ha raggiunti):

| Via | N. | File |
|---|---|---|
| scheda (desktop o app intera) | 60 | ActionsPanel, AncestryBrowser, ArmorOptionsModal, BackgroundBrowser, BattleFormTab, BiographyPanel, BrowserFiltersToggle, BuffBrowser, CharacterListPage, CharacterSheetPage, CharacterTabs, ClassModalHost, ConditionBrowser, CraftingPanel, CurrencyEditor, CustomBuffModal, CustomEffectEditor, CustomGearModal, CustomItemModal, CustomSlotsModal, DeepLoreModal, DefensePanel, DeityBrowser, DetailModal, EquipmentBrowser, EsotericPolymathModal, FamiliarAbilitiesModal, FeatBrowser, FeatsPanel, FocusSpellsTab, GMCheatSheet, GMMonstersPage, GMSessionPage, GearPanel, HPManageModal, HeritageBrowser, HomePage, ImpulseDetailModal, ImpulsePanel, InnateSpellsTab, PetAddModal, PetsPanel, PlanChoiceModal, ResourcesPanel, RestModal, RichTextEditor, RitualsPanel, RitualsTab, SheetTabContent, ShieldOptionsModal, SituationalEffectsPanel, SkillActionsModal, SkillTrainingModal, SpellBrowserModal, SpellsPanel, TacticsPanel, ThaumaturgeModal, VariantRulesPanel, WeaponOptionsModal, WeaponsPanel |
| scheda telefono | 5 | AbilityBoostModal, BrowsePage, ClericModal, ContentBrowser, MobileCharacterSheet |
| pagine | 5 | BrowseItemDetailModal, GMCreatureBrowser, GMMonsterEditor, GMTreasurePanel, NotFoundPage |
| stampa | 1 | PrintSheet |
| modali di classe | 32 | Alchemist, Animist, Barbarian, Champion, CharacterChoice, Commander, Druid, Exemplar, Fighter, Guardian, Gunslinger, Inventor, Investigator, Kineticist, Magus, Monk, Necromancer, Oracle, Psychic, Ranger, Rogue, Runesmith, Sorcerer, Summoner, Swashbuckler, Witch, Wizard (…Modal), ClassCompanionPanel, PsycheActionsPanel, PsychicAmpPanel, PsychicBlastsPanel, WizardThesisPanels |
| modali d'archetipo | 8 | BeastLord, DragonDisciple, Ghost, GunslingerArchetype, PsychicArchetype, SwashbucklerArchetype, ThaumaturgeArchetype, WerecreatureArchetype (…Modal) |
| da soli, con proprietà costruite | 22 | ClassBrowser, CombatantStatsEditor, CustomAncestryEditor, CustomClassEditor, CustomMaterialEditor, CustomPackModal, CustomPetEditor, CustomSpellEditor, GMAddCreaturePopover, GMEffectApplyPopover, HeritageFeatModal, IntBonusSkillModal, LanguagePickerModal, LevelUpBoostModal, MobileInitiativePanel, PageLoader, SessionPanel, ShareQrModal, SharedInitiativeTable, SkillIncreaseModal, SummonPickerModal, TacticBrowser |

Il grezzo aggiornato (`audit-out/testoIt.json`, `inventario`) dice per ogni file fino a tre scenari che lo disegnano.

«Montato» vuol dire che ha disegnato almeno un elemento (chi restituisce `null` non conta). **Non** vuol dire che ogni suo stato sia stato aperto.

**Non montati (27)**, elenco chiuso in `testoItComponenti.ts` (`NON_MONTATI`):

| Motivo | File |
|---|---|
| **codice morto**, nessun componente lo disegna (12) | BackgroundBoostModal, ClassSpecializationBrowser, DamageBreakdown, HeritageSpellModal, KineticistImpulseBrowser, KineticistJunctionBrowser, MagicalItemsPanel, RollableStatBox, SkillOverlapBonusModal, StatsHeader, StatTooltip (lo usa solo StatsHeader), ZodiacSignModal |
| serve una **sessione GM con accesso** (6). L'audit non finge i servizi Firebase: usa `vi.resetModules()`, e `testResetModulesScan` vieta di unirlo a mock di moduli dell'interfaccia | MyAllyOffersSection, SessionLink, SessionQueue, SessionQueueGate, SessionSheetSwitch, **SheetInitiativePanel** |
| **stato non prodotto** (8) | StorageErrorNotice, CustomMaterialGradePicker, CustomMaterialBlock, GrantedItemBadge, PetPreyBenefits, SummonModifiersPanel, ElementStanceOptions, ImpulseStanceCheckbox |
| solo involucri `lazy` (1) | sheetPanels |

Anche `GMSessionManager` e `GMMonsterStatBlock` risultano montati solo negli stati raggiungibili senza accesso.

## Durata

- **Modo normale: 111, 113 e 127 s** sullo stato consegnato (tra 98 e 120 s nelle corse precedenti; 151 s per 11 file in un solo worker). Sta sotto i 3 minuti, ma una versione precedente e più pesante del campione era arrivata a 174 s: su un PC molto carico il margine può non bastare. Resta troppo lento per `test:guardie`.
- **Completo: circa 11-13 minuti** (758 s; una corsa con il PC carico ha impiegato 20 minuti). Il `beforeAll` ha un tetto di 30 minuti.
- `testoItLib.audit.test.ts` (da 1 a 9 s di test) **è stato aggiunto a `test:guardie`** (richiesta del coordinatore).

## Comandi eseguiti (con risultato)

Tutti con `maxForks` 1 o 2, uno alla volta.

- Campione, completo e corsa in un solo worker con le 10 guardie di `src/audit`: tabella in «Esito». Nella corsa in un solo worker il file gira insieme agli altri audit: è la prova d'ordine sul codice nuovo. La prova con le cache dei loader sporcate di proposito (85 background con nome italiano su 547 prima del reset, 547 dopo) è della prima versione; il reset è lo stesso.
- **Stabilità dei casi**: nelle versioni precedenti tre giri completi e tre corse del campione avevano dato gli stessi casi, ma una corsa successiva è uscita diversa (sezione «Corsa a tempo trovata e corretta»): quelle ripetizioni non bastavano a escluderlo. Dopo la correzione: una rigenerazione, un giro completo e tre corse normali di fila, ciascuna avviata a PC libero. Il giro completo di verifica e le tre normali hanno gli stessi casi del campione (399 righe, elenco identico), e le tre normali gli stessi totali (18.931 testi diversi, 472 clic, 344 montaggi).
- Dopo la revisione: `glossarioVietati`, `caratteriSospetti`, `scansioneIt`, `tipoDannoIncollatoIt`, `distanzeInMetriIt`, `i18nParity`, `testResetModulesScan`, `storageWritesScan`, `importCycles`, `rawFeatsReads`, `startupClosure`: verdi (110 test in 10 file, più 9 di `caratteriSospetti`).
- Dopo il passaggio a `.ts`: loadSites, jsxEnglishCallsScan, italianLiteralPropsScan, storageWritesScan, importCycles, testResetModulesScan, localizedEntityTextScan, rawFeatsReads: 60/60. In un solo comando audit: `testoIt` in modo normale (10 passati, 3 saltati), lo scanner (50) e featSlugUnknown, featSlugConstants, featSlugOnly, classIdText: 76 passati, 3 saltati. `npm run lint` completo: 62 avvisi, 0 errori.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/audit/testoIt*,src/i18n/regoleTestoIt.ts,src/i18n/scansioneIt.test.ts,src/i18n/tipoDannoIncollatoIt.test.ts,src/i18n/glossario-vietati.json,src/i18n/glossario-whitelist.json,docs/report/audit-testo-it.md,scripts/test-guardie.mjs"` (senza `--audit`): **ESITO VERDE** (area, residui, parità i18n, `tsc -b` 0 errori, eslint 0 problemi su 13 file, fixture QA, test cambiati).
- Guardie della configurazione principale che leggono i sorgenti: testResetModulesScan, storageWritesScan, importCycles, localizedEntityTextScan, rawFeatsReads, startupClosure (63/63 sullo stato con campione e casi); nella prima consegna anche jsxEnglishCallsScan, italianLiteralPropsScan, scansioneIt, tipoDannoIncollatoIt, glossarioVietati, featIdDetectors, grantedFeatLevels, archetypeFixtureScan, printCss, distanzeInMetriIt, itDictionaryEnglishScan, e l'isolata gameDataModuleScan. Nella prima consegna `storageWritesScan` era stata rossa per le scritture dirette dei miei helper (corretto con `safeSetItem`, senza eccezioni nuove).
- Con la regola «status» allargata: `glossarioVietati` e `caratteriSospetti` 36/36; lo scanner 50/50; rigenerazione con `AUDIT_FULL=1 TESTO_IT_WRITE=1` (rosso solo «nessun difetto nuovo», contro l'elenco di prima); poi completo e normale senza scrittura (tabella in «Esito»).
- Sullo stato consegnato (dopo la correzione sui due punti e quella sull'attesa dei caricamenti): rigenerazione (rossi solo i due test che confrontano con l'elenco di prima), poi giro completo e tre corse normali (tabella in «Esito»).
- **`npm run test:guardie` come comando unico sullo stato consegnato: tutto verde in 205 s** (principale 63 file, 3694 passati e 11 saltati; audit 10 file, 128 passati; isolati 1 file, 2 passati).
- `npm run lint` completo: 62 avvisi, 0 errori. `check:delegato` (stesso comando qui sopra): **ESITO VERDE**.
- I comandi pesanti sono partiti uno alla volta, ognuno dopo aver aspettato che sul PC non girassero test di altre sessioni.
- **Dopo le tre decisioni del coordinatore** (whitelist, `FRASI`, tre prove nello scanner): `glossarioVietati` e `caratteriSospetti` 36/36, scanner 53/53; modo normale 10 passati e 3 saltati (113 s); `test:guardie` come comando unico tutto verde in 201 s (principale 63 file, 3694 passati e 11 saltati; audit 10 file, 131 passati; isolati 1 file, 2 passati); `npm run lint` 62 avvisi, 0 errori; `check:delegato` con in più `docs/lezioni/test-tipi-lint.md` nell'`--allow`: **ESITO VERDE**. Il giro completo non è stato rifatto: l'ultimo è quello della riga sopra.

**Ultimo ricontrollo della PR (0 alte, 0 medie, 1 bassa).** Aggiunto il test sulle due chiavi. Poi, a PC libero, `vitest.audit.config.ts` con i 10 file di `GUARDIE_AUDIT` e `testoIt.audit.test.ts` in modo normale, `minForks=1 maxForks=1`: **11 file passati, 142 test passati e 3 saltati, 151 s** (comprende lo scanner con il test nuovo). ESLint sul file cambiato: 0 problemi. Dopo questa modifica non ho rilanciato `test:guardie`, il lint completo né `check:delegato`.

## Limiti

- **Non è esaustivo.** Tetti di clic: per gruppo si aprono poche voci per lista, e 25 scenari hanno raggiunto il tetto. Delle liste lunghe (rituali, dettagli, cataloghi) si legge ciò che si apre: l'elenco dei difetti è un minimo.
- Il modo normale vede 399 righe su 997: un difetto nuovo in una parte che solo il completo apre si vede solo con `AUDIT_FULL=1`.
- I percorsi del campione usano le etichette dei pulsanti: rinominarne uno (anche correggendo una traduzione) può rompere un percorso, e allora serve rigenerare con il giro completo.
- I casi contati con `!==` rendono il cricchetto sensibile: correggere o aggiungere testi cambia i numeri e chiede di aggiornarli; aggiungere una fixture o uno scenario anche.
- **Stabilità**: l'instabilità è stata **osservata** una volta (sezione «Corsa a tempo trovata e corretta»). L'attesa a tempo vale per ciò che l'harness riconosce come caricamento: `.page-loader`, `.game-data-gate`, il `Suspense` di primo livello dell'harness e i due testi dell'archivio creature. **Non riconosce**: `sheet.loadingPanel` (pannelli `lazy` della scheda e del telefono; in `MobileInitiativePanel` senza sessione il testo resta fisso, quindi non va aggiunto senza distinguere), `summonPicker.loading`, `ui.loading`, `share.import.readingCloud`, `gm.authLoading`, e i `Suspense` con `fallback={null}` (`ClassModalHost`, `CombatantConditions`, `DesktopCharacterLayout`, `SessionQueueGate`, `HomePage`, schede vicine del telefono), che a schermo non lasciano traccia. Lì l'attesa resta a giri (DOM fermo): su un PC molto carico può ancora ripetersi un rosso sui casi o su «riga già corretta». Non provato in CI. I due testi riconosciuti si leggono dal dizionario con le loro chiavi: se una viene rinominata l'attesa non la riconoscerebbe più, e per questo un test dello scanner (in `test:guardie`) diventa rosso subito. Tre corse uguali non provano che non ci siano altre corse a tempo (lo erano anche prima).
- Usa 39 fixture QA su circa 230, più le schede generate.
- La lettura per tag non vede il CSS: testo nascosto conta come visibile; testo generato da CSS non si legge.
- Parole inglesi che si scrivono come italiane o che non stanno in `en.ts` né nei dati passano («Deedi»).
- Per non dipendere dall'ordine il file fa `vi.resetModules()` e ricarica i dati: una copia in più del dataset in quel worker (memoria non misurata in `audit:effects` completo).
- Spostate `findFeetDistances` e `GLUED` in `src/i18n/regoleTestoIt.ts` (importarle da un `*.test.ts` ne farebbe girare i test).

## Non verificato

`npm run audit:effects` completo, suite completa, `test:isolated` completo, build, CI, browser. `tsc -b` è verde ma non guarda `src/audit` (escluso da `tsconfig`).

## Da ricontrollare nel browser

Niente per questa consegna: nessun codice dell'app è cambiato. Le righe dell'elenco vanno viste a schermo quando si correggono.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | non applicabile: nessun fix; le prove del rosso sono il caso in più e il bug reintrodotto (B721) |
| 2 | Stringhe in entrambe le lingue | non applicabile: nessuna stringa nuova dell'app |
| 3 | Nomi inglesi nell'interfaccia italiana | è l'oggetto dell'audit; nulla di nuovo nell'app |
| 4 | Slug e `_id` | non applicabile |
| 5 | Livello | non applicabile |
| 6 | Righe inerti nel pannello | non applicabile |
| 7 | Dati calcolati nell'inventario | non applicabile |
| 8 | Desktop e mobile | sì: l'audit monta entrambi (il telefono nel campione solo attraverso i percorsi) |
| 9 | Doppia applicazione | non applicabile |
| 10 | Il report dice quello che fa il codice | sì: conteggi dal grezzo dell'ultimo giro completo; stime marcate come tali |
| 11 | Regola dal manuale | non applicabile: nessuna regola di gioco |
| 12 | Advisor | sì, vedi sotto |
| 13 | Estensione ad altri oggetti | non applicabile |
| 14 | Test di tutta l'area | sì: le due guardie rifattorizzate e le guardie che leggono i sorgenti |
| 15 | Tutte le strade dello stesso dato | non applicabile |
| 16 | Collisioni e doppioni | sì: chiavi di `known` uniche, con un test |

## Test visti rossi prima del fix

Nessun fix all'app. `testoItLib.audit.test.ts` › «lo scanner vede i bug storici» (B662, B453, B721, B708) e › «segnaposto, chiavi e slug grezzi» sono stati rossi sulla prima versione del dizionario «solo inglese» (una sola presenza in `it.ts` rendeva italiana la parola). `testoIt.audit.test.ts` › «casi: nel campione…» è stato rosso con il campione fatto girare dopo il completo, con il caso aggiunto in `CurrencyEditor` e nella corsa che ha scoperto la corsa a tempo (prima della correzione dell'harness). `testoItLib.audit.test.ts` › «“di status” è vietato…» è stato rosso con «Status: attivo» prima della correzione del pattern. `testoItLib.audit.test.ts` › «legge due chiavi che il dizionario italiano ha ancora» è stato visto rosso («expected undefined to be truthy», 1 su 54) rinominando per prova `gm.archive.statblockLoading` in `it.ts`; poi rimessa la chiave (`it.ts` non risulta modificato).

## Candidato strumento

- L'attesa dell'harness riconosce i caricamenti uno per uno: un'attesa generale sugli import dinamici (`vi.dynamicImportSettled()` in `assesta`) coprirebbe anche i `Suspense` con `fallback={null}`. **Non provata**: cambierebbe ciò che l'audit legge e chiederebbe una nuova rigenerazione.

- La guardia sui file (`moduleItStrings` in `glossarioVietati.test.ts`) legge le proprietà `*It` solo quando sono stringhe o elenchi: **non vede `textIt: () => "…"`**. Per questo le due frasi con «(status)» di `src/utils/clericReminders.ts` (Abbattere, Recupero eroico) le trova solo l'audit a schermo → far leggere alla guardia anche le funzioni che restituiscono una stringa. Non corretto.

- `spellToRitual` perde `nameIt`: una conversione che costruisce un oggetto di gioco senza i campi italiani → test sulle conversioni `Loaded* → …Data` che richiede `nameIt` quando la sorgente lo ha.
- 12 componenti morti, alcuni ancora esportati da `lazyComponents.ts` → controllo statico «componente esportato e mai disegnato» (l'audit lo verifica solo per i 12 dichiarati).

Candidato hook: un `*.audit.test.ts` che monta componenti o legge `nameIt` senza caricare le traduzioni prima degli import → `src/audit/setup.ts` non fa quello che fa `src/testSetup.ts` (lezione già scritta in `docs/lezioni/test-tipi-lint.md`; qui si è ripetuta: 461 falsi difetti in `BackgroundBrowser` nella prima sonda).

## Advisor

Undici consultazioni.
1. **Prima del codice**: riusare `lingua-regole` e il glossario; spostare le regole fuori dai `*.test.ts`; inventario ricavato dai file; chiave senza scenario né posizione; prova d'ordine; controllo di accettazione sui seguiti di HANDOFF (da lì gli scenari generati del pannello).
2. **Prima della prima consegna**: falsi positivi rimasti (60 righe tolte), stato committato mai girato per intero, `check:delegato` e guardie mancanti.
3. **Sul campione e i casi**: decisione sulle glosse applicata a metà («(override)», «(paragon)») e motivi che attribuivano al coordinatore una scelta mia; superficie storica inesistente (`BardModal`); nomi di creature fuori dall'esenzione; prova d'ordine da rifare sul codice nuovo.
4. **Sulle correzioni della revisione**: tetto degli avvisi del lint (superato dai miei helper), tre guardie mai rilanciate sul codice nuovo, «Status (stato)» descritta male, scelta sui JSON e file condivisi da dichiarare.
5. **Prima della regola allargata**: misurare cosa colpisce prima di scriverla; attenzione alla guardia sulle scritte dei componenti, che non ha whitelist (da qui l'esclusione di chiavi e identificatori nel pattern); una regola sola, non due.
6. **Dopo il commit della regola allargata**: il pattern lasciava passare «Status: …»; da dichiarare le due frasi inglesi contate due volte, gli usi correnti messi in `bug-candidato` e le due frasi «(status)» che la guardia sui file non vede.
7. **Sulla corsa normale rossa**: il difetto è nell'harness, non nella regola; confermare la causa prima di correggere, aspettare i caricamenti a tempo con un tetto che faccia rosso, non aggiustare il conteggio, poi rigenerare e rifare tre corse normali.
8. **Dopo il commit finale**: niente blocca; aggiungere la lezione sull'attesa dei caricamenti e il limite delle chiavi lette da `it.ts`.

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — negli audit che esplorano, un caricamento visibile solo dal testo va riconosciuto e aspettato a tempo. Il file non era nell'`--allow` del primo `check:delegato`; l'ultimo lo comprende.
9. **Prima delle correzioni sulle decisioni del coordinatore**: la condizione sul conteggio doppio è soddisfatta a metà (chiave diversa, caso uguale) e va detto; gli usi corretti sono quattro; portare la stessa decisione anche in `FRASI`; confermare solo le glosse che sono state confermate.
10. **Dopo quel commit**: niente blocca; controllato con grep che solo `CASI` (non `FRASI`) deve risultare usata nel giro completo, che quindi non è stato rifatto.
11. **Dopo il commit dell'ultimo ricontrollo**: niente blocca; il test sulle chiavi copre la loro rinomina, **non** un cambio del `role` o della struttura del messaggio di caricamento.
