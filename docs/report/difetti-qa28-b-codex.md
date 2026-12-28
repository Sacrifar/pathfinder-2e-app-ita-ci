# QA 28 B · Scheda, telefono, sessione e stampa

## Esito

Correzioni locali sul ramo `claude/codex-qa28-b`, senza commit, push o PR. Registro B1131–B1160, B1201–B1220 e B1241–B1253. Il quinto giro sostituisce le conclusioni del quarto sull'aspetto del fuoco dei pulsanti. La voce sul secondo pulsante del GM ora è B1241. Il gesto Indietro è riproducibile con Chromium completo. La headless shell usata nel primo giro falsava la prova.

## File e comportamento

- `src/styles/desktop.css`, `components.css` e `mobile-character-sheet.css` governano testata, riti, dadi, bersagli, azioni, finestre e barra dei pacchetti. `mobile-item-browsers.css` regola il dettaglio del catalogo. La protezione dal gesto Indietro comprende l’inizio delle strisce orizzontali. Il gestore Indietro è invariato.
- `SpellRow.tsx` separa il nome dalle icone. `spells/SpellDuration.tsx` mostra la durata localizzata già usata nella cella e la espone in `title` e `aria-label`.
- Altri lettori controllati: `InnateSpellsTab.tsx` e `StaffSection.tsx` usano la stessa cella. Nei riti la colonna indica il tempo di lancio. Le etichette delle carte su telefono restano in `data-label`.
- `ArmorOptionsModal.tsx`, `ShieldOptionsModal.tsx` e `CharacterChoiceModal.tsx` rendono distinguibili le opzioni chiuse. Valori e prezzi sono invariati. `CraftingPanel.tsx` e `VariantRulesPanel.tsx` identificano gli elementi da non comprimere. `skill-increase.css`, `plan-choice-modal.css`, `custom-pet-editor.css` e `print-sheet.css` correggono gli spazi locali.
- `GMSessionPage.tsx`, `GMMonsterEditor.tsx`, `SheetInitiativePanel.tsx`, `SessionQueue.tsx` e `useLogoutConfirm.tsx` espongono classi per i comandi già presenti. Stili in `gm-session.css`, `gm-monsters.css`, `gm-cheat-sheet.css`, `sheet-initiative.css` e nei CSS comuni. Nessun cambio a salvataggio, turni o invio delle quote.

## Misure CSS

### Sesto giro

- B1253. Contorno interno comune in `index.css` anche per il piano e la scheda mobile. In `mobile-character-sheet.css` il dettaglio fisso lascia visibili i bordi. Nel Background a 1440 elenco 279×354 e dettaglio 618×496, a 375 dettaglio 375×211, misure invariate.
- Chromium completo IT su 5195, componenti montati sulla scheda con `fix28/b6.mjs`. Con Tab quattro lati visibili in 50 scatti contro 5 su `701507b5d`, inclusi Lignaggio e Impulsi a 375. Pixel invariati sui 36 comandi confrontati (`px6-prima`, `px6-dopo`). Due prove B1253 viste rosse, poi 375 test verdi in 43 file, TypeScript mirato e `check:delegato` verdi.

### Quinto giro

Base `a5172a0eb` su `claude/codex-qa28-b`. Letto `docs/CSS-MAPPA.md`, inclusa la lista finale. Chromium completo, IT a 1440×900 e 375×812 sulla porta 5196. File di prova e foto in `scratchpad/qa-codex/fix28`. Ogni PNG in `px-prima5` contiene sopra il comando a riposo e sotto lo stesso comando a fuoco.

- B1250. Con Tab, foto identiche della barra a 58/58. A 48/58 e con 7 PF temporanei il tratto resta solo dove non c'è riempimento.
- B1251. Confermato il contrasto insufficiente verso la pagina anche sui due Applica abilitati con freccia destra e valore personalizzato, su Azzera PF temporanei, Raccogli oggetto, sulle due linguette dei Colpi del cineta e sul cambio turno sia dal tavolo sia dalla scheda.
- B1252. Nella stessa finestra di Fabbricazione, prima e dopo Invio sull'Ampolla d'Acido (Inferiore), la selezione scompare a fuoco. Il tasto Conferma si abilita.

In `index.css` i pulsanti usano il tratto comune oro chiaro di 2 px con 2 px di distanza. Campi, tendine, editor e caselle invariati. Eliminati i cambi di colore legati al riempimento in `desktop.css`, `phone-sheet.css`, `gm-cheat-sheet.css`, `gm-session.css`, `sheet-initiative.css`, `animist-modal.css`, `magus-modal.css` e `commander-modal.css`. Quest'ultimo e `share-qr.css` scelgono l'oro scuro sulla carta chiara. In `crafting-formula-modal.css` la selezione è rossa all'interno, indipendente dal contorno. Altri lettori controllati: SurvivalHeader, CombatColumn, HPManageModal, EquipmentBrowser, opzioni dell'equipaggiamento, PhoneSheet, WeaponsPanel, CraftingPanel, GM e SheetInitiativePanel. Nessun componente o dato di gioco modificato.

Misure del controllo in px e del contenitore diretto, arrotondate da `getBoundingClientRect()`. Il segno = indica misure uguali prima e dopo. Contrasto minimo delle mediane dei quattro lati nelle foto a fuoco dopo la correzione.

| Comando | 1440 prima → dopo | 375 prima → dopo | Contrasto 1440 / 375 |
|---|---|---|---|
| Barra PF piena e parziale | 90×6 in 90×30 = | testata diversa | 14,27 / — |
| Punto eroe pieno | 22×22 in 78×22 = | 28×28 in 116×28 solo dopo | 14,27 / 18,10 |
| Compra | 203×37 in 417×37 = | 172×62 in 351×79 = | 13,54 / 11,61 |
| +5 e +10 | 109×36 in 458×36 = | 79×44 in 341×44 = | 14,27 / 14,27 |
| Applica del righello | 458×24 in 458×100 = | 341×44 in 341×120 = | 14,27 / 14,27 |
| Applica del campo | 168×24 in 458×37 = | 72×44 in 341×51 = | 14,27 / 14,27 |
| Azzera PF temporanei | 112×24 in 238×30 = | 78×44 in 195×44 = | 14,27 / 14,27 |
| Colpi attivo | — | 68×54 in 375×64 = | — / 16,20 |
| Attacco Pugno | — | 64×44 in 64×44 = | — / 16,20 |
| Impulsi e Armi attivi | — | 175×44 in 355×44 = | — / 17,72 |
| Promemoria, Tira d20 + modificatore | 229×40 in 700×81 = | 229×44 in 325×252 = | 18,78 / 18,78 |
| Raccogli oggetto | 898×37 in 898×37 = | 319×44 in 319×44 = | 16,62 / 16,62 |
| Passa al successivo, tavolo | 33×25 in 188×32 = | 44×44, genitore senza riquadro = | 9,85 / 9,43 |
| Passa al successivo, scheda | 28×28 in 230×151 = | 44×44 in 285×131 = | 14,22 / 14,40 |
| Stendardo, −, + e Nuovo round | 40, 45 e 128×39 in 394×39 = | 44, 45 e 128×44 in 287×44 = | 6,21 / 6,21 |
| Formula selezionata e libera | 726×106 in 726×13630 = | 343×154 in 343×25270 = | 16,20 / 16,20 |

Il selettore storico `.blast-mode-btn.active` compare solo nel CSS. Per il cineta sono stati fotografati i controlli reali, compreso il passaggio da Impulsi ad Armi.

Giro di critica. L'anello esterno veniva tagliato ai margini di colonne, liste e strisce di linguette. Le eccezioni interne sono nei fogli che decidono quegli spazi. In `desktop.css` per dadi delle abilità, menu, Riposo, effetti e linguette delle classi che scorrono senza spazio al bordo. In `components.css` per Cancella tutti i tiri. In `situational-effects.css`, `browse-page.css`, `skill-increase.css` e `plan-choice-modal.css` per il titolo e le righe o descrizioni a tutta larghezza. In `phone-sheet.css`, `mobile-character-sheet.css` e `mobile-item-browsers.css` per prima riga, contenuto, filtri e linguette a filo o a contatto con la scheda bianca accanto. In `gm-session.css`, `gm-creatures.css` e `gm-mobile.css` per gli elenchi di effetti e creature e per la barra fissa. Il primo tentativo sul menu coinvolgeva anche il selettore dorato Nuova, poi escluso dalla regola.

### Quarto giro

Base `f213527f5`. Letto `docs/CSS-MAPPA.md`, compresa la lista finale. Chromium completo a 1440×900 e 375×812, porta 5196. Sonde e PNG in `scratchpad/qa-codex/fix28`. Il quarto giro sostituisce le indicazioni del terzo sul bordo dei campi.

- B1246. In `index.css` testo, tendine ed editor usano un contorno oro interno da 2 px con clic, Tab e apertura automatica. Il bordo, anche in linea, resta indipendente. Nessun ingrandimento. Caselle e radio mantengono lo spazio per la spunta. In `commander-modal.css` i campi bianchi usano oro scuro. Tolti azzeramenti e aloni locali in `desktop.css`, `components.css`, `esoteric-polymath.css`, `guardian-modal.css` e `gm-quick-lookup.css`.
- B1247 e B1248. Il contorno comune da tastiera in `index.css` ora sta dentro i pulsanti. Su Chiudi si distingue dalla testata rossa. Su −, + e Nuovo round il colore adiacente è il fondo scuro del pulsante. Le eccezioni mobili sono in `mobile-character-sheet.css` e `mobile-item-browsers.css`.
- B1249. Il giro esteso ha trovato altre superfici. Il filtro attivo del catalogo a 375 partiva da 2,68. La formula selezionata manteneva l’anello rosso. In `crafting-formula-modal.css` il segno di selezione cede il posto al fuoco. Rimossi i contorni rossi locali di `language-picker-modal.css` e `summon-picker.css`. Adeguata la guardia `classiCondiviseModali.test.ts` abbassando il tetto dei selettori esterni rimossi in Fabbricazione, Guardiano e Lingue.
- Giro di critica. Spostare il tratto all’interno significa misurarlo sul pulsante stesso. Per il blu di Salva e i gradienti ho schiarito l’oro dei pulsanti. Per le superfici chiare di Animista, Comandante e Magus ho usato oro scuro nei rispettivi CSS. Per i pulsanti dorati o verdi ho scelto il tratto scuro nei fogli che decidono il fondo (`desktop.css`, `phone-sheet.css`, `gm-cheat-sheet.css`, `gm-session.css`, `sheet-initiative.css`). In `gm-item-library.css` i destinatari lasciano 4 px a inizio riga. In `condition-browser.css` cambia solo il commento.
- Altri lettori controllati: TopBar, ResourcesPanel, EidolonOptions, ExemplarModal, CommanderModal, CustomItemModal, GMMonstersPage e tracker, finestre delle opzioni, dei talenti e del catalogo. Nessuna modifica ai dati.
- In `CraftingPanel.tsx` una classe identifica il pulsante verde Raccogli oggetto. In `desktop.css` usa lo stesso contorno scuro degli altri pulsanti chiari. In `index.css` caselle e radio hanno lo stesso oro chiaro dei pulsanti anche sul fondo rosso dei modificatori opzionali.

Misure IT in px, larghezza × altezza del controllo e del contenitore diretto. Prima e dopo uguali, salvo indicazione. Le dimensioni di impaginazione sono quelle di `offsetWidth` e `offsetHeight`. Per l’ingombro a fuoco la sonda registra anche `getBoundingClientRect()`, che prima includeva la scala 1,01 sui campi.

| Controllo | 1440 prima → dopo | 375 prima → dopo |
|---|---|---|
| GM, CA | 52×27 in 73×27 = | 52×44 in 73×44 = |
| GM, Danno / cura | 84×27 in 335×44 = | 143×40 in 230×88 = |
| Matita del nome | 350×43 in 400×202 = | TopBar montata a parte, 288×43 in 338×232 = |
| Frequenza della risorsa | 350×43 in 350×73 = | 288×43 in 288×73 = |
| Casella contenitore | 13×13 in 175×20 = | 13×13 in 175×44 = |
| Stendardo, posizione | 386×44 in 386×76 = | 279×44 in 279×76 = |
| Stendardo, nomi | 215×47 in 426×116 = | 215×47 in 319×141 = |
| Stendardo, primo pulsante disponibile | 40×39 in 394×39 = | 44×44 in 287×44 = |
| Opzioni arma, Chiudi | 32×32 in 1098×65 = | 44×44 in 375×69 = |

Ingombro a fuoco in px, arrotondato, e contrasto del segno rispetto al fondo adiacente. «Assente» indica che contorno, bordo e ombra erano identici a riposo e a fuoco. Dati di `dettagli4.mjs` dai log delle sonde.

| Controllo | 1440 prima → dopo | 375 prima → dopo | Contrasto prima → dopo |
|---|---|---|---|
| CA | 53×27 → 52×27 | 53×44 → 52×44 | assente → 7,29 |
| Danno / cura | 85×27 → 84×27 | 144×40 → 143×40 | assente → 7,29 |
| Nome e Frequenza | 354×43 → 350×43 | 290×43 → 288×43 | assente → 8,49 |
| Tipo di Ikon | 118×33 → 117×33 | 260×44 → 258×44 | assente → 7,29 |
| Posizione dello stendardo | 390×44 → 386×44 | 282×44 → 279×44 | assente → 7,09 |
| Nomi nello stendardo | 217×47 → 215×47 | 217×47 → 215×47 | 2,10 → 7,09 |
| −, + e Nuovo round | invariato | invariato | 2,42 → 13,62 |
| Chiudi in Opzioni arma | invariato | invariato | 2,04 → 5,25 su rosso a 1440, 8,28 → 14,27 su scuro a 375 |
| Tre caselle in Crea oggetto personalizzato | 13×13 = | 13×13 = | assente → 16,20 |

Anche Nome e Utilizzi massimi delle Risorse e le tendine dell’eidolon su fondo scuro passano da nessun segno a 8,49. In Fabbricazione Raccogli oggetto arriva a 8,53 e la casella dei modificatori opzionali sul rosso a 5,25.

### Terzo giro

Letto `docs/CSS-MAPPA.md`, inclusa la lista finale. Base `06be386c1`. Chromium completo sulla porta 5196, sonde e scatti in `scratchpad/qa-codex/fix28`. Il primo tentativo con la sessione GM finta attiva non trovava il PG locale. Prove ripetute separando la sessione dalla scheda.

- B1242. Il browser considera visibile il fuoco di un campo anche dopo clic o apertura automatica. In `index.css` il contorno comune ha ora il solo peso di `:focus-visible`. Il campo usa un bordo oro da 1 px, senza alone rosso. Tolti i doppioni scuri di `components.css` e `desktop.css`. In Opzioni arma il bordo a fuoco prevale anche sul passaggio del mouse. Restano le regole locali per il catalogo, la scheda mobile e le scelte nel piano.
- B1243. In `gm-monsters.css`, dove la pagina e le colonne ritagliano il contenuto, le tre linguette principali, le quattro della sessione e Promemoria disegnano i 2 px all’interno. In `gm-quick-lookup.css` la ricerca mantiene il suo bordo dorato e non si ingrandisce oltre la colonna.
- B1244. In `desktop.css` la testata divide lo spazio aggiuntivo oltre i 1480 px tra Sensi condizionali e resto della barra. Si applica solo nella disposizione da 1280 px in su con una condizione presente.
- B1245. `useDialogSwipe.ts` riconosce il tocco dall’evento stesso. Non ascolta il mouse. Altri lettori controllati: `App`, `useBackToClose`, `TopBar`, `GMMonstersPage`, `GMQuickLookup`, `FeatBrowser`, `WeaponOptionsModal`, `EquipmentBrowser`, `BackgroundBrowser`, `WizardModal` e `AlchemistModal`.

Misure del DOM prima → dopo, in px. IT / EN se diverse. Il segno = indica la stessa misura.

| Controllo | 1440 | 768 | 375 |
|---|---|---|---|
| Talenti, ricerca e Livello | 968×47 e 108 / 96×36 = | 619×47 e 108 / 96×36 = | Catalogo, ricerca 205×44 in 351×44 = |
| Opzioni arma, Runa | 318×41 in 471×41 = | 112×41 in 267×41 = | Mago e Alchimista con Tab, campi 322×49 e 288×49 dopo |
| GM, prima linguetta principale | 277 / 197×34 = | 277 / 197×34 = | 104×82 / 104×66 = |
| GM, prima linguetta sessione | 94 / 85×32 = | 94 / 85×32 = | 84 / 71×60 = |
| GM, Promemoria | 142 / 137×44 = | 142 / 137×44 = | 142 / 137×44 = |
| GM, Ricerca rapida | 403 → 399 / 407 → 403, altezza 44 | 471 → 466 / 475 → 471, altezza 44 | 171 → 169 / 175 → 174, altezza 44 |

Con clic, Tab e apertura della ricerca dei talenti e delle opzioni, il contorno rosso esterno da 2 px a distanza 2 sparisce. Bordo #d4af37 con contrasto 6,96 su #1e293b, 7,29 su #252525 e 9,24 su #0d0d0d. Sul telefono, tocco e Tab lasciano il contorno del catalogo oro con distanza −2 px. Nel GM la ricerca a fuoco ha il solo bordo #d49a37 su #0f172a (7,21). A 1440 px le linguette e Promemoria passano da 4 px di sporgenza a 0. Contrasto minimo 5,51 sul fondo attivo. A 768 e 375 le colonne non tagliavano i contorni e le distanze restano uguali.

Monaco Q25, finestra aperta in IT e EN, dodici movimenti verso destra. A 768×900, 820×1180, 1024×1366 e 1180×820 prima un evento di cronologia e finestra chiusa, dopo zero eventi e finestra aperta. Indietro la chiude e lascia la scheda. A 375×812 la finestra resta aperta prima e dopo. A 1440×900 il trascinamento col mouse resta libero.

Testata di H-guerriero-oggetti-con-modalita-L16 dopo il passaggio 16 → 15 → 16, nome «Cavaliere della Grande Torre di Mezzanotte». Larghezze in px, IT / EN. La cella dei Sensi è alta 38 px, il valore 13. Il testo in questo ambiente misura 431 / 370 px, contro 467 px in italiano nella prova del revisore. A 1920 il limite è 470 px.

| Finestra | Sensi prima → dopo | Nome visibile prima → dopo |
|---|---|---|
| 375 | Testata telefono 375×161 = | Nome nella testata telefono |
| 768 | 431 / 370 = | 312 = |
| 1280 | 250 = | 252 / 247 = |
| 1301 | 250 = | 114 / 109 → 126 / 121 |
| 1440 | 250 = | 229 / 224 → 240 / 235 |
| 1600 | 250 → 310 | 312 → 311 / 306 |
| 1700 | 250 → 360 | 312 = |
| 1920 | 250 → 431 / 370 | 312 = |

Giro di critica anche a 1366, 1400, 1401, 1439, 1500 e 1601. In una seconda misura con testo raddoppiato e nove lingue nel DOM, la prima soluzione lasciava fino a 13 px delle caratteristiche fuori dal contenitore a 1601 e 4 px a 1301. Ora la distanza tra blocchi varia gradualmente e il nome può restringersi fino al minimo della barra. Nessun taglio delle caratteristiche o sovrapposizione nelle larghezze misurate. A 1600 il nome lungo cede qualche pixel ai Sensi. A 1920 si leggono per intero sia il nome sia «Vedere l’Invisibile».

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

Quinto giro, IT a 1440 e 375, con Tab e Invio.

- Q29-ladro-rissoso-L5. Raggiungere la barra PF sul desktop a 58/58, aprire Gestisci PF (sul telefono toccare i PF), subire 10 danni, inserire 7 temporanei, scrivere 2 nel valore personalizzato e premere → sul righello. Verificare entrambi gli Applica, +5, +10 e Cancella. Chiudere e controllare il tratto intero a 48/58. In Equipaggiamento → Aggiungi equipaggiamento scegliere la prima voce e raggiungere Compra.
- O3S2-comandante-stendardo-L5 → classe → Stendardo. Contorno scuro staccato su −, + e Nuovo round. E-cineta-weapon-infusion-L5 → Colpi a 375 → Impulsi, poi Armi. Tratto chiaro staccato sul pulsante attivo, come sul dado e nella barra in basso.
- O3S3-alchimista-bomba-progetti-L5 → Creazione → Progetti di creazione (a 375 Altro → Equipaggiamento → Creazione). Raggiungere Raccogli oggetto nel progetto completo. Per la scelta delle formule, nel montaggio `form5` con Fabbricazione Alchemica, raggiungere la prima formula e premere Invio. Il rosso si aggiunge dentro il tratto chiaro.
- Sessione simulata → Tavolo → Passa al successivo e Promemoria → Tira d20 + modificatore. Ripetere Passa al successivo sul pannello di iniziativa di Q29. Cercare il tratto oro fuori dai pulsanti dorati.

- Quarto giro, 1440 e 375. Tavolo GM simulato → Iniziativa → CA → barra PF → Danno / cura. Usare Tab e clic, un solo contorno oro da 2 px su entrambi. Q29-ladro-rissoso-L5 → matita del nome su desktop, poi Risorse → Aggiungi e Equipaggiamento → Aggiungi → Crea oggetto personalizzato. Provare anche «Investibile» e «Paga subito il prezzo». Su telefono partire da Altro per i pannelli disponibili.
- O3S2-comandante-stendardo-L5 → classe → Stendardo. Con Tab controllare posizione e nomi (oro scuro), −, + e Nuovo round (chiaro interno). O3S2-evocatore-eidolon-L5 → Compagni → cinque tendine. O3S2-esemplare-lama-L10 → classe → Ikon → Tipo. Q29 → Armi → Opzioni arma → Chiudi. Su telefono aprire la classe da Altro e le armi da Colpi. Nessun alone rosso o doppia cornice.

- Terzo giro in IT ed EN, a 1440 e 768. Q29-ladro-rissoso-L5 → Talento di classe → Cerca e Livello. Chiudere e aprire Armi → Opzioni arma → Runa di potenziamento. Con mouse e Tab si vede un solo bordo oro. A 375 aprire Altro → Equipaggiamento → Aggiungi equipaggiamento e toccare Cerca. Oro all’interno, lente libera.
- Sessione finta su `/gm/monsters`, a 1440, 768 e 375. Con Tab passare da Tavolo a Editor e Archivio, poi alle linguette della sessione e a Promemoria. Tutti e quattro i lati visibili. Cliccare Ricerca rapida, solo bordo oro. A 375 usare Sessione e Cerca nella barra.
- H-guerriero-oggetti-con-modalita-L16 → matita del nome → «Cavaliere della Grande Torre di Mezzanotte» → confermare, scendere a 15 e tornare a 16. A 1920 verificare «Vedere l’Invisibile», a 1280, 1440 e 1600 i puntini e le sei caratteristiche. A 375 testata telefono invariata.
- Q25-monaco-dinamo-L10 → nome classe (a 375 Altro → Privilegi e scelte di classe). Trascinare a destra dal contenuto sui quattro tablet sopra e a 375. La finestra resta, Indietro torna alla scheda. Ripetere con il mouse a 1440.

- In entrambe le lingue, aprire O3S3 chierico L13 → Riti → primo rito, H guerriero L16 → testata e QFA-01 con Fiuto condizionale e il nome «Cavaliere della Grande Torre di Mezzanotte». Scendere e risalire di livello. Su DCP10 provare sul lupo Spaventato ed Effetti con dita e Indietro, poi la striscia dei gradi nei riti.
- Q19b → arco corto → tiro e soglia, poi aumento abilità. Q29 → azioni di Inganno, classe con Tab fino a Chiudi e Regole varianti. Q22g → Azioni → Inspira, Espira! O3S3 guerriero → Difesa → rune. O3S3 alchimista → progetti e catalogo.
- Q12 con i tre nomi lunghi del QA Bardo D2 e Captivator Dedication → primo trucchetto. LV4 → Colpo Sicuro, effetti, livello 5 e subito classe, poi stampa con Robustezza da un background assente. QFA-10 → Stato. Q21d → quarta mente. N259 → seconda Sapienza del Comandante. QLV-16 → talento di classe di livello 20.
- Menu → pacchetto → nuovo compagno e nuovo talento. Con sessione finta aprire /join, pannello GM → Sessione, ricerca ed editor mostri → attacco con danno extra. Con Q29 provare iniziativa, conferma senza svuotare e totale 17 accanto a un nome lungo. Con O3S3 alchimista aprire Vendita, aggiungere un oggetto e scegliere la cassa comune. Controllare anche dono di monete e conferma di uscita.

## Test visti rossi prima del fix

Quinto giro. 4 rossi e 10 verdi in 16,14 s prima della modifica. In `qa28.css.test.ts` sono falliti B1250, B1251 e B1252, in `conditionBrowserFocus.css.test.ts` il caso sullo scorrimento. Le vecchie asserzioni pretendevano il tratto comune interno. Resta il caso specifico delle righe di condizione. Le prove determinanti sono le coppie di foto, comprese quelle della formula prima e dopo Invio.

Quarto giro. In `qa28.css.test.ts` rossi i due casi B1246 e quelli sul contorno interno delle testate e sui campi bianchi. In `conditionBrowserFocus.css.test.ts` e `mobileCarryPositionFocus.css.test.ts` rosse le nuove aspettative sul contorno e sull’assenza di ingrandimento. Le vecchie asserzioni richiedevano proprio contorno esterno, colore rosso o scala 1,01. Nel primo avvio (12,30 s) anche un errore della prova RK-13 perché mancava la lettura del CSS mobile, ripristinata. In Chromium riprodotti F1, P1 e P2. Le prove sul CSS da sole non verificano il contrasto.

Terzo giro, 4 rossi e 6 verdi in 24,98 s. In `qa28.css.test.ts` sono falliti «sui campi il bordo resta leggibile anche senza il contorno comune», «le linguette GM e Promemoria tengono il contorno dentro la colonna» e «il limite dei Sensi condizionali cresce con la larghezza della finestra». In `useDialogSwipe.dom.test.tsx` è fallito «keeps a tablet dialog open on touch without intercepting a mouse drag». Le verifiche CSS sono strutturali. La resa e il gesto si verificano in Chromium.

Secondo giro, prima delle modifiche, 3 rossi su 56 in 46,37 s. `CharacterSheetPage.statActions.dom.test.tsx` sui nomi italiani e `sigleCaratteristiche.test.tsx` sulle sigle IT e EN. Verifiche aggiornate al testo completo e all’etichetta del campo. Altri lettori controllati: `scripts/qa/flussi/rune.mjs` riconosce già `+2 (Liv`, Resiliente e Rinforzante. `EquipmentOptions.test.tsx` verificava il nome completo nel titolo, aggiunto il bonus visibile per i quattro gradi.

Dopo l’aggiornamento dei test CI, 4 rossi su 75 in 51,21 s. `PlanChoiceModal.test.tsx` in entrambe le lingue, `qa28.css.test.ts` per linguette e fuoco. Poi 1 rosso su 33 in 68,55 s in `ActionNotice.dom.test.tsx` prima di conservare lo spazio alla scadenza. La prova DOM del gesto è successiva alla riproduzione nel browser e controlla due movimenti consecutivi, il pannello GM, le esclusioni e il verso.

Prima delle modifiche 4 rossi e 8 verdi in 22,72 s. In `src/styles/qa28.css.test.ts` sono falliti «il browser dei riti ha un fondo e dispone i gradi in riga», «il pulsante di cancellazione non si comprime nella colonna dei dadi» e «sul telefono tiri rapidi, gittata e soglia del tiro hanno 44 px». In `SpellRow.focusRank.test.tsx` è fallito «QA 28: nome separato dalle icone e durata completa anche nel suggerimento e nel nome accessibile». Per il resto prove Playwright perché jsdom non calcola ingombri, scorrimento e stampa.

## Comandi eseguiti

### Verifiche del quinto giro

`$qa` indica la cartella esterna `qa-codex/fix28`. Portata la scansione del quarto giro in `giro5.mjs` e `pixel5.mjs`. Un solo Chromium completo su Vite 5196, parti successive di circa un minuto con limite di 105 s per parte. Sessione GM simulata. Transizioni ferme. In `px-<giro>` ogni PNG accosta due scatti alla stessa scala. In alto il comando a riposo e in basso a fuoco. Tab nei passaggi mirati, fuoco da script in modalità tastiera nel censimento.

Per ogni lato, 35 sezioni perpendicolari fra gli angoli. Si cerca il tratto cambiato rispetto alla prima foto e si misura il contrasto di luminanza con i pixel vicini nella seconda, da entrambi i lati del tratto. Al limite fisico della schermata si usa il vicino visibile e il confronto col pixel a riposo. Soglia adottata per contare un lato, almeno il 70% delle sezioni a 3 o più. Servono tre lati. Controllo a vista di esempi e anomalie. La deduplicazione distingue tipo, classe, genitore, stato e sfondi, con ripetizioni mirate. Il conteggio delle presenze include lo stesso comando in più viste.

- `prima5` sulla base. `node "$qa/giro5.mjs" giro5 ac extra5,fuoco4 pf5,st5,form5,cin5,base4,modali4,classi4,second4,sheet0,sheet1,sheet2,sheet3,sheet4,sheet5,sheet6,sheet7,home4,rune,bardo,ladro,tiro,soffio,wolf,psi,prof,feat,pack,craft,regole,spell,notes,catalog,scelta,lore,riti,dc,avviso,empty,retry` per le otto schede, le 37 finestre di classe, i 71 montaggi con varianti, home, catalogo, equipaggiamento e percorsi del quarto giro. 12 parti, 418 viste a 1440 e 430 a 375. Foto di esempio in `px-giro5` con prefissi `giro5-pf5`, `giro5-st5`, `giro5-form5` e `giro5-cin5`.
- `node "$qa/giro5.mjs" gm5 ac fuoco4fake menu4,init,pginit,join,gm,editor,coin,sale,logout` in 8 parti. 29 e 34 viste. Ripetuto dopo un primo tentativo con timeout e uscita cercata prima del caricamento. Complessivamente nei due giri 29 212 e 10 219 presenze abilitate, con 665 e 684 coppie di foto.
- `ultima5 ac azioni5,fuoco4` sui tipi corretti e gli stati abilitati. 136 e 137 viste, 93 e 118 tipi. Compresi scudo danneggiato, risorsa spesa, reazione del Campione usata, vendita, inserimento iniziativa, creazione di oggetti e paginazione delle formule. Alla seconda lettura eliminate le misure di controlli coperti da altre finestre, verificando il punto centrale. Restavano due tagli a 375 nella striscia degli incantesimi, su Incantesimi di focalizzazione e Rituali. Aggiunta l'eccezione locale in `mobile-character-sheet.css`.
- `chiusGM5` con codice compilato, dettagli prima dell'apertura dei PF, Imposta PF e lancio per il gruppo. Sulla barra GM fissa la voce attiva raggiunge 14,25 su tre lati, il quarto tocca la linea arancio. A 1440 e 375 la tendina dei gradi nelle Tattiche del Comandante ha 1,93 verso la carta e 7,29 verso l'interno. Campi e tendine invariati come richiesto. Le letture di CA e note sotto un pannello aperto non sono rappresentative del comando libero.

- Nei primi 1 349 confronti, 58 a 1440 e 84 a 375 da esaminare per soglia o movimento. Tra questi anche comandi dietro un velo, montaggi isolati a filo schermo e la lettura iniziale che cercava un pixel oltre il margine fisico su Spaventato. Non è un conteggio di difetti distinti. Nei montaggi isolati di Azioni del membro e Tesoro ho ripetuto con 12 px di spazio attorno. In `chiusGM5` la scheda nella sessione simulata non si è caricata entro 30 s in tre passaggi. Ripetuta separatamente.
- `ult5 ca finali5,fuoco4 ultimi,sheet0` con Medicina addestrata e tiro compilato, aumento di caratteristica liberato, risorsa consumata, oggetto e destinatario impostati, comandi del membro, Riprova del tesoro e sotto-tab. 18 e 19 tipi, tutti con almeno tre lati. In `px-ult5/ult5-sheet0-c-18.png` e `-19.png` entrambe le linguette ora hanno quattro lati, minimo 14,27. In `segni5 ac extra5fake init` con PF del mostro a 5/12 e livello minimo nell'archivio, Danno, Cura, Imposta PF e Azzera filtri hanno quattro lati. A 375 Nuova e Classica danno 13,62 su tutti i lati in `chiusGM5`.

- `vendita5 ac vendita5fake sale` con vendita rifiutata nella stessa sessione. Riprova e le due alternative manuali superano la soglia su quattro lati a entrambe le larghezze. Per Riprova minimo 14,34 e 17,70. `node "$qa/rileggi5.mjs" lettura5 giro5-wolf-c-976 giro5-cin5-c-511` sulle foto a filo schermo restituisce quattro lati, minimi 5,25 e 16,20. Verificata la chiusura dei PID di Vite e Chromium e la porta 5196 libera.
- Limiti del censimento. Le ripetizioni dopo le correzioni sono mirate. Per Compra si usa un oggetto acquistabile, per i punti eroe la scheda interattiva. Esclusi i doppioni senza gestore nei montaggi, le abilità fisse, le righe invisibili e i comandi sotto le finestre modali. Le foto coprono esempi dei tipi e degli stati rilevati, non ogni combinazione di opzioni.
- In serie, `node "$qa/check.mjs" fc src/styles/ src/components/mobile-nuova/PhoneSheet.dom.test.tsx src/components/common/StorageErrorNotice.test.tsx src/components/common/ShareQrModal.dom.test.tsx src/components/common/GlobalDiceDisplay.tiriDalTesto.dom.test.tsx src/utils/bugRegistryAreas.test.ts src/components/desktop/CombatantStatsEditorStates.test.tsx src/components/desktop/classiCondiviseModali.test.ts src/components/desktop/GMAddCreaturePopover.test.tsx src/components/desktop/GMEffectApplyPopover.test.tsx src/components/desktop/HpPopoverPhone.dom.test.tsx src/components/desktop/SessionPanelRecharge.test.tsx src/components/desktop/SessionPanelNarrow.dom.test.tsx src/components/desktop/spellshapeAreaCell.dom.test.tsx src/components/desktop/WeaponsPanel.holyHealing.dom.test.tsx` con limite 650 s. Tutti verdi, 487 test in 50 file in 235,06 s. Come nel quarto giro, alias di `fast-check` da `doppio-1-codex`. Vitest sempre con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.
- `check.mjs ts "$qa/b5.json"` sui due test modificati e `check.mjs check --no-tsc --allow` con i 25 percorsi e `limits.mjs`, 330 s ciascuno. Verdi TypeScript mirato e `check:delegato`, compresi ESLint, fixture QA e test vicini. `git diff --check` pulito. Nessuna PR, saltato `test:guardie` generale. Suite completa, isolati, audit, build, lint completo e `tsc -b` riservati alla CI.

### Verifiche del quarto giro

Da questo worktree, `$qa` indica la cartella esterna `qa-codex/fix28`. Esecuzioni in serie con `serve.mjs`, 480 s di limite ciascuna. Le sonde `fuoco4.mjs`, `fuoco4fake.mjs` e `misura4.mjs` riusano Playwright, le fixture e i montaggi dei giri precedenti (`probe.tsx`, `other.tsx`). A ogni schermata danno il fuoco, senza attivare il comando, a tutti gli elementi abilitati e visibili anche in aree scorrevoli. Registrano il confronto fra riposo e fuoco per contorno, quattro bordi e ombra. Per Filtri conta l’etichetta visibile. Si compongono i colori con gli sfondi degli antenati e l’opacità, prendendo il minimo tra gli estremi dei gradienti. Sono misure degli stili calcolati, non una verifica pixel per pixel di immagini, filtri o coperture da altri elementi. Transizioni disattivate. Per i casi principali anche scatti con Tab o apertura automatica.

- Prima, `pre4`, `prima4` e `primaGM4`. Due selettori del primo tentativo non chiudevano le finestre di nome e Risorse. Corretti e ripetuti. Il percorso inglese del catalogo cercava l’etichetta italiana, sostituita con la classe del pulsante. In `giro4` la prima soluzione ha evidenziato i contrasti sul fondo interno elencati sopra.
- `node "$qa/serve.mjs" finGM4 ac fuoco4fake` verde. Sessione simulata, ingresso, editor, archivio, viste e linguette del tavolo, Promemoria, iniziativa sulla scheda e conferma, monete, vendita e uscita. 2192 passaggi su 27 schermate a 1440, 1085 su 32 a 375, minimo 3,50. La testata compatta del telefono si riapre col fuoco dopo l’aggiornamento React. La sonda aspetta due fotogrammi quando è chiusa. I due scenari locali di vendita in `gm4` non caricavano la scheda nella sessione simulata, separati dal giro GM.

- `node "$qa/serve.mjs" flussi4 ac fuoco4 rune,bardo,ladro,tiro,soffio,wolf,psi,prof,feat,pack,craft,regole,spell,notes,catalog,scelta,lore,riti,dc,avviso,empty,retry` per le aperture e le interazioni dei giri scorsi. Ripetuti bardo, Fabbricazione e note dopo le correzioni al pulsante verde e alla casella sul rosso.
- `node "$qa/serve.mjs" fin4 ac fuoco4 base4,modali4,classi4,second4,sheet0,sheet1,sheet2,sheet3,sheet4,sheet5,sheet6,sheet7,home4,bardo,craft,notes`. Otto schede con linguette, home, elenco personaggi, catalogo, seconda classe, 37 finestre distinte di classe e 71 montaggi di altre finestre o pannelli con varianti, fra cui tre tipi di compagno e PF temporanei. Più misure della stessa schermata con personaggi o stati diversi. Le finestre sono anche montate isolatamente, per esempio la matita della testata desktop a 375.
- `node "$qa/serve.mjs" fine4 ac fuoco4 modali4` dopo la rimozione dell’ultimo cambio di bordo sotto il tratto della formula selezionata. `node "$qa/serve.mjs" fine4 bd fuoco4 base4,conferma,sheet5` per catalogo, oggetto personalizzato, nome, Risorse, opzioni arma, formule, stendardo, Ikon e scheda dell’evocatore in inglese. A 1440 e 375 nessun doppio segnale nelle due lingue.
- Test in serie, limite 330 s per comando. Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, 874 verdi in 84 file, 184,46 s. `check.mjs fc` con i filtri `src/styles/`, `src/i18n/`, test adiacenti dei file cambiati, lettori dei CSS, guardie dei testi, cicli e registro. Come nei giri precedenti `fc.mjs` risolve `fast-check` dal worktree fratello `doppio-1-codex`, senza installazioni. TypeScript mirato ai cinque file TS/TSX con `check.mjs ts "$qa/b4.json"` verde.

- `check:delegato --no-tsc` con `--allow` sui 28 file, tramite `check.mjs check` e `limits.mjs` per applicare gli stessi limiti a Vitest. Verde, inclusi ESLint sui 5 file, fixture QA e 7 file di test vicini. `git diff --check` pulito. Nessuna PR, quindi niente `test:guardie` generale. Suite completa, isolati, audit, build e `tsc -b` completo lasciati alla CI.

- `node "$qa/serve.mjs" extraGM4 abcd fuoco4fake menu4,init` per il codice di accesso nel menu con utente simulato e per ripetere il tavolo nelle due lingue. Nessun accesso reale. Scatti di esempio in `extraGM4-init-a-ca.png`, `extraGM4-init-c-pf.png`, `fin4-classi4-c-round.png`, `fine4-modali4-a-chiudi.png` e `fin4-base4-c-crea.png`.
- `node "$qa/sum4.mjs" finGM4 flussi4 fin4 fine4 extraGM4` mantiene l’ultima esecuzione per scenario e formato. I passaggi includono controlli ripetuti in più schermate. Il giro IT copre i montaggi delle sonde, quello EN è mirato. Esclusi gli elementi disabilitati o nascosti e il contenuto di sola stampa. Non sono state generate tutte le combinazioni di personaggio e opzioni condizionali.

| Vista | Schermate e stati | Passaggi di fuoco | Di cui input, select, textarea | Contrasto minimo |
|---|---:|---:|---:|---:|
| IT 1440 | 437 | 29.001 | 1.904 | 3,42 |
| IT 375 | 453 | 10.206 | 1.120 | 3,42 |
| EN 1440 | 42 | 2.625 | 232 | 3,42 |
| EN 375 | 47 | 1.173 | 187 | 3,42 |

**Elenco finale vuoto** su 43.005 passaggi. Zero controlli invariati o sotto 3, contorni rossi, segnali doppi, possibili ritagli del contorno esterno o tentativi di fuoco falliti. Il minimo è sull’azzurro `#3b82f6` dei pulsanti come Aggiungi nel catalogo. Vite e Chromium chiusi dopo ogni esecuzione. Verificati i PID delle sonde, inclusi gli ultimi 44268 e 11548, e la porta 5196 libera.

### Verifiche del terzo giro

- Esecuzioni in serie con `fix28/check.mjs`, limite 330 s ciascuna. Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e, per i due gruppi principali, l’alias di fast-check già usato nel secondo giro. Verdi 589 test in 68 file (147,26 s) su CSS, gesti, classi condivise, testi, registro e cicli di importazione. Verdi 1042 test in 75 file (135,53 s) sui componenti e i lettori collegati. Verdi anche i 12 test isolati in `App.gameDataGate` e `gameDataModuleScan` (23,59 s). Totale 1643 test in 145 file.
- `tsc --project fix28/b3.json` mirato sui tre file TS/TSX, zero errori. `check:delegato --no-tsc --allow …` verde sui 10 file, ESLint senza problemi sui tre TS/TSX, fixture e ripetizione dei due file di test verdi. `git diff --check` verde. Nessun giro generale di test:guardie, suite completa, build, audit o tsc -b.
- `node "$qa/serve.mjs" finB3 gh b3 tablet,campi,arma,sensi,altri`, poi `finB3 abcd b3 maghi,campi,arma,tablet,altri`. Per la testata definitiva `topB3 ab b3 sensi`. Per il GM `preGM abcdgh fake,b3 init` e `postGM abcdgh fake,b3 init`. Limite 480 s per avvio. In `b3.mjs`, a/b sono desktop IT/EN, c/d telefono e g/h tablet. Scatti iniziali della scheda in `preB3`, del tablet a 768 in `base` con i sorgenti della revisione iniziale. Il primo confronto della testata estesa (`postB3`) si è interrotto per un selettore errato della sonda, corretto e ripetuto. Nella prova `base` PostCSS ha avvisato di un import tardivo di esoteric-polymath nella copia in memoria, non usata nelle prove finali.
- Chiusura tramite `browser.close()` e `server.close()`. Verificati assenti i PID Vite/Chromium 46588/34336, 35720/42104, 40472/24176, 24260/61544, 51720/26248, 51592/41216, 20916/43252, 34036/61860 e 22280/53476. Il primo Chromium è stato fermato direttamente per PID. Porta 5196 libera.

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

1. Sì, osservati i rossi dei cinque giri.
2. Sì, testi IT e EN esistenti.
3. Sì, controllate le opzioni in italiano.
4. N.a., nessun rilevatore di ID.
5. N.a. per soglie, saliscendi provato per la testata.
6. N.a., pannello situazionale invariato.
7. N.a., nessuna scrittura di valori derivati.
8. Sì, entrambe le larghezze. Quinto giro in italiano, inglese nei giri precedenti.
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

Nessuna per il terzo giro. La voce seguente riguarda il secondo.

Punto 5. `psychicMindLabel.ts` compone la forma breve per la classe principale e per `levelSections.ts`, dove si prepara la stessa scelta per riga del piano, tendina e finestra. `PlanChoiceModal` resta generica. La sorgente `src/utils/featurePlanChoices.ts` (riga 194) è esclusa dal brief e genera ancora il testo lungo a monte, sostituito nella presentazione. Per eliminare la composizione originaria anche per i consumatori diretti della funzione serve autorizzare quel file.

## Candidato strumento

Le sonde ripetibili sono nello scratchpad. Per integrarle nel kit mantenere Chromium completo, la cronologia già popolata e il controllo del punto iniziale del gesto. Per il fuoco conservare le coppie PNG di `pixel5.mjs` con gli stati abilitati e il controllo delle coperture.
