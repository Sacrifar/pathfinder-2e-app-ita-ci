# QA 28 B · Scheda, telefono, sessione e stampa

## Esito

Correzioni locali sul ramo `claude/codex-qa28-b`, senza commit, push o PR. Registro B1131–B1160 e B1201–B1221. Il gesto Indietro è riproducibile con Chromium completo. La headless shell usata nel primo giro falsava la prova.

## File e comportamento

- `src/styles/desktop.css`, `components.css` e `mobile-character-sheet.css` governano testata, riti, dadi, bersagli, azioni, finestre e barra dei pacchetti. `mobile-item-browsers.css` regola il dettaglio del catalogo. La protezione dal gesto Indietro comprende l’inizio delle strisce orizzontali. Il gestore Indietro è invariato.
- `SpellRow.tsx` separa il nome dalle icone. `spells/SpellDuration.tsx` mostra la durata localizzata già usata nella cella e la espone in `title` e `aria-label`.
- Altri lettori controllati: `InnateSpellsTab.tsx` e `StaffSection.tsx` usano la stessa cella. Nei riti la colonna indica il tempo di lancio. Le etichette delle carte su telefono restano in `data-label`.
- `ArmorOptionsModal.tsx`, `ShieldOptionsModal.tsx` e `CharacterChoiceModal.tsx` rendono distinguibili le opzioni chiuse. Valori e prezzi sono invariati. `CraftingPanel.tsx` e `VariantRulesPanel.tsx` identificano gli elementi da non comprimere. `skill-increase.css`, `plan-choice-modal.css`, `custom-pet-editor.css` e `print-sheet.css` correggono gli spazi locali.
- `GMSessionPage.tsx`, `GMMonsterEditor.tsx`, `SheetInitiativePanel.tsx`, `SessionQueue.tsx` e `useLogoutConfirm.tsx` espongono classi per i comandi già presenti. Stili in `gm-session.css`, `gm-monsters.css`, `gm-cheat-sheet.css`, `sheet-initiative.css` e nei CSS comuni. Nessun cambio a salvataggio, turni o invio delle quote.

## Misure CSS

### Secondo giro

Letto CSS-MAPPA.md. Chromium completo, `channel: 'chromium'`, porta 5196. File di prova e scatti in `scratchpad/qa-codex/fix28`, prefissi `pre2`, `pre3`, `pre4`, `tries`, `post4` e successivi. Le misure sono in px. Il primo giro, sotto, conserva i valori storici.

| Prova | 1440 prima → dopo | 375 prima → dopo |
|---|---|---|
| Campione, Alchimista, riti | Nessun cambiamento ai comandi da mouse e tastiera | Campione 343×568, prima chiusura, ora verticale +194 e Indietro chiude. Alchimista 319 su 966, al bordo rimane aperto, nel verso opposto da 0 a 271. Gradi IT 351 su 572, da chiusura a 221 di scorrimento in IT e EN |
| Avviso, titolo classe | Nessuna riserva di spazio sul desktop | IT titolo da y80 a 12 prima, da 80 a 80 dopo. EN da 83 a 83 dopo. Avviso termina a 43. La riserva di 68 resta sullo sfondo già aperto fino alla chiusura |
| Inganno, Impersonare | Finestra invariata | Testo 101 in 91 → 252 disponibili. Distintivo 151×25 nella riga sotto |
| Mente subconscia, seconda classe | Campo 491×49 = | Campo 346×49 =. La quarta opzione inizia con CAR e il significato della sigla è sopra il campo |
| Sensi condizionali, QFA-01 con Fiuto e nome lungo | Nome 119 → 265, Sensi 250 → 211 (testo 211), Lingue 80 → 49 (testo 49). Titolo da y8 a y5 come Taglia | Testata distinta 375 = |
| Riti, archetipi e preparazioni | Rito 260, trucchetto 181, incantesimo 254, secondo slot 469, Possibilità miracolosa 272 in 220. Il trucchetto eccede a 1280 (128) e a 768 (112). Repertorio 254 in 254 a 1440, in 219 a 768. Ora ellissi sul testo e titolo completo | Carte da 277 o 329 e repertorio da 291. Il secondo incantesimo va a capo |
| Fuoco da tastiera | Browser talenti e opzioni arma su #252525, dadi su #0f172a, prima bordi o contorni scuri, ora contorno da 2 px | Mago e Alchimista, prima contorno assente, ora 2 px su #1a1a1a e #252525 |
| All a 320 EN | Fila desktop invariata | A 375 entra. A 320 fine a x324 nella prova (345 dal revisore), prima scorrimento 0, ora 16 e fine a x308 |
| GM, altro danno o effetto | IT 225×44, EN 205×44 invariati | IT ingombro 212 → 201 su 201, testo 203 → 172. EN ingombro 202 → 201, testo 183 → 165. A 320 IT testo 120 in 146 |

Sul fondo #252525 il contorno #f87171 ha contrasto 5,54. Sugli altri fondi misurati arriva a 6,29 su #1a1a1a, 6,45 su #0f172a e 7,29 su #020617. Il bordo da 1,74 delle tendine resta interno al contorno. Dati da stili calcolati e rapporto delle luminanze.

Con Fiuto la misura IT del testo dei Sensi è 211. A 1439 lo spazio passa da 152 a 211, a 1366 da 125 a 211, a 1301 da 97 a 211 e a 1280 da 201 a 211. Lingue da 35, 29, 22 e 46 a 49 in tutte e quattro. A 768 la testata a due righe resta invariata.

Il primo tentativo con `overscroll-behavior-x` su tutti i discendenti della finestra non basta, neppure con `none`. Annullare solo il primo movimento non basta. `useDialogSwipe`, montato da App per includere anche il GM e i portali, intercetta il gesto verso destra iniziato senza spazio a sinistra. Nessun intervento sulla cronologia. `ActionNotice` marca alla scadenza gli sfondi aperti. Il CSS del telefono conserva lo spazio solo su quelli, dispone Inganno su due righe e permette lo scorrimento delle categorie. `index.css` governa il fuoco comune, `desktop.css` le celle dei nomi e la testata. Il secondo pulsante del GM riusa la classe del primo in `gm-monsters.css`.

### Inventario e ripetizione del gesto

Porta 5196, 375×812, Chromium completo. La sonda invia al browser un contatto touch e dodici movimenti verso destra per circa 290 px in 200 ms, poi rilascia. Controlla permanenza del pannello e cronologia. Per le strisce parte dal bordo sinistro e prova anche l’altro verso. Con il solo primo movimento annullato si chiudevano ancora 11 finestre su 38. Dopo la correzione sono rimaste aperte tutte e 38.

- Dal registro di `ClassModalHost.tsx`, componenti reali montati in React sopra la scheda Q29 con la classe della voce. Classi provate in IT: Alchemist, Animist, Barbarian, Champion, Cleric, Commander, Druid, Exemplar, Fighter, Guardian, Gunslinger, Inventor, Investigator, Kineticist, Magus, Monk, Necromancer, Oracle, Psychic, Ranger, Rogue, Runesmith, Sorcerer, Summoner, Swashbuckler, Thaumaturge, Witch, Wizard.
- Altre voci dello stesso registro: Gunslinger Archetype, Psychic Archetype, Swashbuckler Archetype, Thaumaturge Archetype, Werecreature, Dragon Disciple, Beast Lord, Ghost, Commander Archetype, Daily resources. Sono prove del gesto nella finestra, anche nel suo stato senza dedica. Non certificano le opzioni interne di ogni costruzione.
- Dai componenti con sfondo, ruolo dialogo, `useBackToClose` o velo fisso, montati con proprietà di prova: AbilityBoostModal, AncestryBrowser, ArmorOptionsModal, BackgroundBoostModal, BackgroundBrowser, BuffBrowser, CharacterChoiceModal, ClassBrowser, ClassSpecializationBrowser, ConditionBrowser, CustomBuffModal, CustomGearModal, CustomItemModal, CustomPackModal, CustomSlotsModal, DeityBrowser, DetailModal, EquipmentBrowser, EsotericPolymathModal, FeatBrowser, HeritageBrowser, HeritageSpellModal, HPManageModal, IntBonusSkillModal, KineticistImpulseBrowser, KineticistJunctionBrowser, LanguagePickerModal, LevelUpBoostModal, MainMenu, RestModal, ShieldOptionsModal, SkillActionsModal, SkillIncreaseModal, SkillOverlapBonusModal, SkillTrainingModal, spells/SpellBrowserModal, SummonPickerModal, TacticBrowser, VariantRulesPanel, WeaponOptionsModal, ZodiacSignModal, pets/PetAddModal, impulses/ImpulseDetailModal, common/ShareQrModal, pets/FamiliarAbilitiesModal.
- GM: GMItemLibrary, GMDeleteConfirm, ClearInitiativeControl, GMAddCreaturePopover, GMEffectApplyPopover, GMCheatSheet e testo completo. Nei primi tentativi i due popover erano sotto la finestra, il famiglio senza dati e il dettaglio chiuso. Corrette le condizioni della sonda e ripetuti i quattro casi (`post7`).
- Sulla sessione GM finta, Iniziativa → Aggiungi creatura, Applica effetto, Strumenti, conferma Svuota. Tutti aperti senza popstate (`post10`). Conferma uscita sulla home (`post8`). Anche la conferma di rimozione del membro è stata provata montando GMMemberIconActions. Per GMTreasurePanel la conferma di scarto era fuori schermo. Ripetuto dopo averla portata in vista, controllando che il dito partisse dentro il dialogo (`post12`).
- Per le finestre definite dentro i pannelli la sonda apre lo stato iniziale in una copia in memoria servita da Vite. Prove `post9` e `post11` su CombatColumn (tiro manuale), TopBar (nome), DefensePanel (resistenze), ResourcesPanel, CraftingPanel (formula, progetto, formula alchemica e dettaglio quotidiano), FeatsPanel, MagicalItemsPanel (sovraccarico), MinionEffects (portale), TacticsPanel, SpellsPanel, CharacterListPage (eliminazione), BrowsePage (dettaglio), GlobalDiceDisplay, ShareLinkImport e GameDataGate. Verificata anche PlanChoiceModal con la scelta del piano generata da buildLevelSections. Il primo tentativo di MinionEffects cercava solo dentro la radice della sonda, ripetuto puntando al portale.
- Dalla scheda: Condizioni ed Effetti del lupo in IT ed EN, tre gesti ciascuno, nessuna chiusura. Verticale +113 e un Indietro per chiudere. Riti, gradi da 0 a 221 in IT. Righello PF 880 → 1012 → 924. In Campione anche tabella larga e cursore di prova, da 0 a 261 a 0 e da 15 a 100.
- Avvisi di stato, collegamento alla sessione e barre fisse non sono finestre. Per distinguere sfondi comuni e contenitori propri sono stati cercati anche i portali, i ruoli `alertdialog` e i gruppi mobili GM.

Dal worktree, con `$qa` impostato sulla cartella assoluta `scratchpad/qa-codex/fix28`, eseguire un comando alla volta. Ogni avvio apre il proprio Vite e Chromium e li chiude al termine. I log e gli scatti hanno il prefisso del primo argomento.

```powershell
node "$qa/serve.mjs" ripeti c b2,panels,gesture swipe,classes,rank,weapon
node "$qa/serve.mjs" altri c other,panels other,wide,rows
node "$qa/serve.mjs" tavolo c fake,gmgesture init,logout
```

### Primo giro

Letto docs/CSS-MAPPA.md prima delle modifiche. I selettori comuni restano nei fogli della scheda e dei componenti, le eccezioni locali nei fogli indicati sopra. Aggiornata la mappa per nomi e gesti.

Chromium Playwright su localhost porta 5196. Fotografie e log in `scratchpad/qa-codex/fix28/`. Prefissi `pre` e `base` per il prima, `post`, `final` e `runeok` per il dopo. Per ripetere una prova sulla base, Vite ha letto i sorgenti di HEAD in memoria, senza cambiare checkout. Suffissi a/b per 1440×900 IT/EN, c/d per 375×812 IT/EN con touch. Dimensioni arrotondate in px da getBoundingClientRect, intervalli di testo e scrollWidth. Dati IT salvo indicazione. «=» indica che non cambia. Per i casi solo telefono o solo desktop è indicata anche l'altra vista.

| Punto e prova | 1440 prima → dopo | 375 prima → dopo |
|---|---|---|
| 1 · buio, Sensi e Lingue | IT fine Sensi x849 → 725, Lingue 0 → 80, FOR x829. EN 831 → 719, Lingue 0 → 80, STR x823. «Solo di notte» intero, 211 in 250, anche con il solo Fiuto di B1061 | Testata distinta larga 375 = |
| 2 · swipe, Condizioni ed Effetti | Mouse e tastiera invariati | Dettaglio 351×137 =. La headless shell dava 0 chiusure su 12 sia prima sia dopo. Prova scartata. Il revisore con Chromium completo ha rilevato 32 chiusure su 32 sulla base iniziale. Scorrimento verticale +113, gradi EN da scrollLeft 0 a 206 in 351 su 572 |
| 3 · tiro, d4–d20 e soglia | Dadi 119×41 =, CA 72×29 = | Sei dadi 100×41 → 100×44, CA 72×29 → 72×44. CD su Tempra 72×44, stesso input di RollOutcome |
| 3 · gittata e Colpo Arcano | 217×45 e 832×36 = | Gittata 217×45 = in questa prova, 43 nel QA su un altro PG. Minimo 44. Colpo Arcano 277×40 → 277×44 |
| 3 · spell, ladro, dedica | Riepilogo 540×18, azioni 636×28 e link Regole 49×21 invariati | Testo originale 317×18 → 317×44, azioni 313×28–38 → 313×44, Regole 73×36 → 73×44. Nessuna decisione a favore dei 36 |
| 3 · gm, editor | Browser contenuti 170×18 =, PNG 248×22 = | Link IT su due frammenti alti in totale 38 → 170×44. Etichetta PNG 137×43 → 137×65, spunta 8×13 → 13×13 |
| 4 · tiro, cancella tutti | 796×26 → 796×47 | 355×47 = |
| 5 · long, nomi | Colonna 220 =. Tre testi da 253, 225 e 222. Prima taglio netto, ora ellissi sul testo, icone separate | Carte, il primo nome entra in 277 senza ellissi |
| 5 · spell, Colpo Sicuro | Durata IT 138 in 100, EN 134 in 100. Da nessun titolo a titolo e nome accessibile col valore intero | 161×31, stessi attributi e testo localizzato |
| 6 · sospeso, pagina 1 | MOD · PROF · ITEM · ARMOR 120 → 101 in 106, IT 108 → 92 | Stessa pagina di stampa larga 794, stessi risultati |
| 7 · rune, grade | Potenziamento 285 =, da nome prima del bonus a +1…+4 in testa. Resiliente 285 → 471 e Rinforzante 315 → 471 | Campi circa 313 =. Verificate le 14 opzioni IT, da 20 a 204 di testo distintivo. +4, Mitico e Suprema visibili a tendina chiusa. Prezzo e statistiche in coda possono ancora risultare troncati |
| 8 · craft, prof | Completa 75×26 =. Senza addestramento 115×56 → 130×41 | Completa 75×26 = nel mio giro. Il QA aveva «Complet / a», ora la parola non può andare a capo. Grado 130×41 = |
| 9 · psi | Campo 491×49 =, attributo spostato in testa | 346×49 =. «Fantasticheria Vagante (Attributo chiave…» → «CAR · Fantasticheria Vagante», etichetta sopra il campo |
| 10 · pack | Barra 858×48 =. Margine destro del compagno 0 → 16 | Fondo della barra da y744 a 812. Salva compagno da 0 a 16 dal bordo come negli altri editor |
| 11 · gm, editor, dedica EN | Encounters 112×32, Remove extra 103×44, Dedications 149×36 invariati | Larghezze 77 → 96, 59 → 103 e 65 → 74, testi da 76, 91 e 64 |
| 11b · join | Pagina 1440 = | Pagina IT 487 → 375, EN 498 → 375 (510 nel QA). Cambio ruolo IT 436×44 → 281×56 |
| 11b · init | Pannello largo 300, scrollWidth 305 → 298 per 298 interni, anche in conferma | Titolo alto 56 → 19, Round 39 → 23. Sovrapposizione di 29 → 0 fra Svuota e Minimizza, anche in conferma. Totale 17 da 9×48 a 17×24 |
| 11b · gm, codice | Campo 220×42 =, segnaposto IT 242 → 143 in 194 utili | 267×44 =, IT 242 → 143 ed EN 127 in 241. Solo segnaposto ridotto, codice invariato |
| 11b · sale, retry | Vendi da 40×39 a 72×39, 16 per lato. Riprova 54×39 → 86×39 | Quote e destinatario da 40 a 44 di altezza. Riprova 62×44 → 78×44 |
| 11b · coin, logout | Uscita 27×32 → 44×44. Avviso EN 44×44 dopo, prima non catturato a questa larghezza | Monete IT 16×21 → 44×44 (16×19 nel QA). Uscita 25×32 → 44×44 |
| 12 · riti, prima verifica | Finestra 1000×720 trasparente → fondo #1a1a1a. Gradi 46×350 → 406×32, lista con dettaglio 16 → 491, altezza 219 → 535 | Browser distinto 375×812 = |
| 13 · soffio | 13×13 = | 5×13 → 13×13 in etichetta 329×72, tocco verificato |
| 14 · fuoco e spell | Contorno di 2 su #1a1a1a da 1,74 a 6,29 di contrasto. Titolo su #0f172a da 1,78 a 6,45 | Stessi fondi e colori. Il bordo da 3 delle schede di classe era già chiaro. Cambia il rosso scuro #8b0000 in #f87171 per il contorno ordinario e il titolo |
| 15 · scelta, notes | Domare 75×38 → 482×38. Stato mobile assente | Domare 75×44 → 359×44, voce a tutta larghezza. Privilegi da x11 a x23 nel riquadro largo 355 |
| 16 · lore, avviso | Campo da x664 a contatto con l'etichetta a 8 sotto, larghezza 217 → 491. Avviso finisce a y43, titolo y395 = | Campo da 2 a 7 sotto, larghezza 217 → 346. Avviso fino a y43, titolo IT y12 → 80, EN y15 → 83. Nel primo giro lo spazio si liberava alla scadenza, ora resta fino alla chiusura |
| 17 · catalog, sale | Comandi nel flusso 417×37 =, tendina su riga ampia | Fondo azioni y802 → 812, nessuna fessura sul testo. Vendita IT 248 → 355, EN 277 → 355. Visibili sia «Aggiungi» sia «Nessun oggetto…» dopo aver aggiunto l’unico oggetto |
| 17 · sospeso, pagina 2 | Robustezza e motivazione 333 → 311 in 328, EN 311 → 290. Quattro pagine alte 1119 senza eccedenze | Stessa stampa, riga alta 11 = |
| 18 · sensi | Oggetti QA 63 → 83 su 83 richiesti, Lingue 38 → 80. Per l'elenco di 431 restano i puntini con testo completo al passaggio | Testata distinta larga 375 = |
| 19 · regole | Chiudi 89×39 = | IT 74 → 89, EN 79 → 82, altezza 44 =. Nessuna lettera mancante nello scatto iniziale, mancavano 15 di spazio interno a destra in IT |

## Da ricontrollare nel browser

- In entrambe le lingue, aprire O3S3 chierico L13 → Riti → primo rito, H guerriero L16 → testata e QFA-01 con Fiuto condizionale e il nome «Cavaliere della Grande Torre di Mezzanotte». Scendere e risalire di livello. Su DCP10 provare sul lupo Spaventato ed Effetti con dita e Indietro, poi la striscia dei gradi nei riti.
- Q19b → arco corto → tiro e soglia, poi aumento abilità. Q29 → azioni di Inganno, classe con Tab fino a Chiudi e Regole varianti. Q22g → Azioni → Inspira, Espira! O3S3 guerriero → Difesa → rune. O3S3 alchimista → progetti e catalogo.
- Q12 con i tre nomi lunghi del QA Bardo D2 e Captivator Dedication → primo trucchetto. LV4 → Colpo Sicuro, effetti, livello 5 e subito classe, poi stampa con Robustezza da un background assente. QFA-10 → Stato. Q21d → quarta mente. N259 → seconda Sapienza del Comandante. QLV-16 → talento di classe di livello 20.
- Menu → pacchetto → nuovo compagno e nuovo talento. Con sessione finta aprire /join, pannello GM → Sessione, ricerca ed editor mostri → attacco con danno extra. Con Q29 provare iniziativa, conferma senza svuotare e totale 17 accanto a un nome lungo. Con O3S3 alchimista aprire Vendita, aggiungere un oggetto e scegliere la cassa comune. Controllare anche dono di monete e conferma di uscita.

## Test visti rossi prima del fix

Secondo giro, prima delle modifiche, 3 rossi su 56 in 46,37 s. `CharacterSheetPage.statActions.dom.test.tsx` sui nomi italiani e `sigleCaratteristiche.test.tsx` sulle sigle IT e EN. Verifiche aggiornate al testo completo e all’etichetta del campo. Altri lettori controllati: `scripts/qa/flussi/rune.mjs` riconosce già `+2 (Liv`, Resiliente e Rinforzante. `EquipmentOptions.test.tsx` verificava il nome completo nel titolo, aggiunto il bonus visibile per i quattro gradi.

Dopo l’aggiornamento dei test CI, 4 rossi su 75 in 51,21 s. `PlanChoiceModal.test.tsx` in entrambe le lingue, `qa28.css.test.ts` per linguette e fuoco. Poi 1 rosso su 33 in 68,55 s in `ActionNotice.dom.test.tsx` prima di conservare lo spazio alla scadenza. La prova DOM del gesto è successiva alla riproduzione nel browser e controlla due movimenti consecutivi, il pannello GM, le esclusioni e il verso.

Prima delle modifiche 4 rossi e 8 verdi in 22,72 s. In `src/styles/qa28.css.test.ts` sono falliti «il browser dei riti ha un fondo e dispone i gradi in riga», «il pulsante di cancellazione non si comprime nella colonna dei dadi» e «sul telefono tiri rapidi, gittata e soglia del tiro hanno 44 px». In `SpellRow.focusRank.test.tsx` è fallito «QA 28: nome separato dalle icone e durata completa anche nel suggerimento e nel nome accessibile». Per il resto prove Playwright perché jsdom non calcola ingombri, scorrimento e stampa.

## Comandi eseguiti

### Secondo giro

- Vitest con limite 330 s, `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. `fix28/fc.mjs` usa lo stesso alias per fast-check del primo giro. Verdi 567 test in 68 file in 149,07 s su stili, classi condivise, testi, rune, parità, importCycles e scansioni sorgenti. Poi 982 test in 72 file in 164,73 s su scheda, scelte, incantesimi, GM, hook, avvisi e registro. Isolati i soli App.gameDataGate e gameDataModuleScan, 12 test in 30,27 s.
- Dopo il passaggio a `levelSections.ts` sono stati ripetuti i test di piano, selezione, classi doppie, scheda, gesti, testi e cicli di importazione. Verdi 339 test in 22 file in 108,75 s, in parte già contati sopra. Verifiche di riga e opzioni IT/EN in `PlanChoiceModal.test.tsx` sul piano generato dalla scheda.
- `tsc --project fix28/b2.json` sui 18 file TS/TSX, con le dichiarazioni del progetto e le librerie ES2022, DOM e DOM.Iterable. Zero errori. Nessun cambio al tsconfig.
- Il primo `check:delegato` è andato rosso sui test vicini durante l’estensione della prova al piano. Il riepilogo troncato non indicava l’asserzione. L’ultima verifica è sullo stato integrato.
- Ripetuto `check:delegato --no-tsc --allow …` sui 25 file con i limiti Vitest del brief, esito verde. ESLint senza problemi sui 18 file TS/TSX, fixture, 16 file di test vicini e un file isolato verdi. Due avvisi sulle soglie CSS interne, 1280 per la testata desktop e 440 per l’intestazione di Inganno. La separazione telefono/desktop resta a 768.
- `post12` conferma entrambe le lingue a 1440 e 375 sul piano aggiornato, inclusi i gesti a 375. Vite e Chromium chiusi, verificati i PID e l’assenza di server sulla porta 5196. `git diff --check` verde. Nessun giro completo di test:guardie, suite, build, audit o tsc -b.
- Limite 480 s per ciascuna sonda, Chromium completo e Vite avviati e chiusi dalla stessa prova. `probe.tsx` e `other.tsx` sono moduli temporanei nello scratchpad.

### Primo giro

- `node <scratchpad>/qa-codex/fix28/run.mjs` dal worktree con Vite locale aperto e chiuso dallo script. Prove sul DOM e con eventi touch di Chromium, senza login. Il modulo `scripts/qa/sessione-finta.mjs` è stato esteso in memoria per simulare l'arrivo delle monete.
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e limite di 330 s. Primo giro di 197,95 s su stili, componenti, pagine, stampa e registro. Passati 960 test in 81 file, un file di Vendita non caricato per la dipendenza mancante `fast-check`. Il download temporaneo è stato bloccato. Ripetizione con `fix28/fc.mjs`, API Vitest e alias in sola lettura a `../doppio-1-codex/node_modules/fast-check` della versione 5.0.1 prevista dal lockfile. In 95,88 s verdi i 37 test di `GearSellSection.divisa.dom.test.tsx` e i 181 test nei 36 file di `src/styles/`. In totale 997 test distinti verdi in 82 file.
- `check:delegato --no-tsc --allow …` sui 31 file, limite 330 s, verde. Avviato con Node e un adattatore nello scratchpad per applicare ai sottocomandi Vitest i due vincoli del brief. ESLint verde sui 16 file TS/TSX, fixture e 23 file vicini verdi. Avvisi su tre righe con stile inline preesistente e sul selettore comune dei gesti, che resta nel foglio delle finestre perché riguarda anche gli altri pannelli.
- `tsc --project fix28/tsconfig.json` sui 16 file con le dichiarazioni del progetto. Con lib ES2020 dieci errori nelle dipendenze su replaceAll, Object.hasOwn e secondo argomento di Error, nessuno nei file modificati. Ripetuto con `--lib es2022,dom,dom.iterable`, zero errori. Nessun cambio al tsconfig del repo.
- `git diff --check` verde. Vitest, Playwright, tsc e check eseguiti in sequenza.
- test:guardie: non eseguito il giro generale pre-PR. In questo incarico solo test pertinenti e guardie CSS, niente suite completa, build, audit o tsc -b locali.

## Checklist

1. Sì, osservati i rossi dei due giri.
2. Sì, testi IT e EN esistenti.
3. Sì, controllate le opzioni in italiano.
4. N.a., nessun rilevatore di ID.
5. N.a. per soglie, saliscendi provato per la testata.
6. N.a., pannello situazionale invariato.
7. N.a., nessuna scrittura di valori derivati.
8. Sì, entrambe le larghezze e lingue.
9. N.a., nessuna applicazione di effetti.
10. Sì, misure e limiti distinti dalle segnalazioni iniziali.
11. N.a., nessuna regola di gioco.
12. Sì, riesaminati anche conferma, nome corto, stato inattivo e falsi positivi. Il primo tentativo sulla runa Resiliente usava una colonna flex e trasformava i 170 px di larghezza dell’etichetta in altezza. Passaggio a una griglia e nuova verifica nelle quattro combinazioni. Riga desktop da 215 a 65 px.
13. N.a., nessuna estensione di regole.
14. Test mirati dei componenti e dei CSS, dettagli sopra.
15. Sì, durata, nome, carte e colonne verificati anche nei lettori comuni.
16. Sì, nessun cambio a chiavi React, identificatori persistenti o traduzioni.

## Non verificato

Dispositivi fisici, Safari, lettori di schermo e stampa su carta. Controllati gli attributi nel DOM e il layout di stampa Chromium. Nessuna sessione reale. A 768 nella colonna da 260 la griglia completa degli incantesimi di prova eccede ancora (422). La verifica dei puntini riguarda la cella del nome da 112. Una nota di inattività con un nome molto più lungo di Robustezza potrebbe ancora eccedere la singola riga di stampa.

## Decisioni richieste

Punto 5. `psychicMindLabel.ts` compone la forma breve per la classe principale e per `levelSections.ts`, dove si prepara la stessa scelta per riga del piano, tendina e finestra. `PlanChoiceModal` resta generica. La sorgente `src/utils/featurePlanChoices.ts` (riga 194) è esclusa dal brief e genera ancora il testo lungo a monte, sostituito nella presentazione. Per eliminare la composizione originaria anche per i consumatori diretti della funzione serve autorizzare quel file.

## Candidato strumento

Le sonde ripetibili sono nello scratchpad. Per integrarle nel kit mantenere Chromium completo, la cronologia già popolata e il controllo del punto iniziale del gesto.
