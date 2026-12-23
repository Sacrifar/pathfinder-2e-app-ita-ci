# Revisione PR #605: compagno, `.stat-*`, `.btn-secondary`, Druido e CSS lazy limitati al loro contenitore

- Branch `claude/fix-qa-n260-compagno`, head 028bb7638 (commit 423e76969, f61f7616a, 028bb7638); base 1d54b4e00.
- 29 file: 25 CSS di finestra, `classiCondiviseModali.test.ts`, `ExemplarModal.temaScuro.test.ts`, `CSS-MAPPA.md`, report del delegato.
- Revisione completa (non a campione), in sola lettura; nessun test lanciato (controlli pesanti al coordinatore).

## RIEPILOGO

0 alte, 1 media, 1 bassa.

| # | Gravità | Dove | Cosa |
|---|---|---|---|
| M1 | media | `src/styles/barbarian-modal.css:445` | `.info-row` resta globale ma la disegna anche `DetailModal.tsx:171/176` (dettaglio arma). Dopo aver aperto la finestra del Barbaro cambia l'aspetto del dettaglio di ogni arma. La guardia non lo vede perché `info-row` manca dall'elenco `common`. |
| B1 | bassa | `classiCondiviseModali.test.ts`, test «i CSS delle finestre aperte a richiesta…» | L'elenco `common` è scritto a mano, quindi una classe condivisa nuova (o dimenticata, vedi M1) passa. Inoltre il test guarda solo la prima classe del selettore: un selettore che comincia con un elemento (`h4 {`, `button:disabled`) non viene controllato. |

## Come ho verificato

1. **Lo scoping è un puro prefisso.** Ho tolto `:where(.radice) ` dai 25 file nuovi e li ho confrontati riga per riga con i vecchi (script `pure.js` nello scratchpad).
   - 19 file su 25 hanno zero differenze oltre al prefisso: Alchimista, Animista, Barbaro, Chierico, Esemplare, Guerriero, Guardiano, Pistolero, Inventore, Investigatore, Oracolo, Psichico, Ladro, Stregone, Evocatore, Spadaccino, Taumaturgo, Strega, Mago.
   - **Specificità:** `:where(.x) .y` vale come `.y` (0,1,0), quindi la cascata tra i file resta quella di prima.
   - **Selettori più specifici, voluti:** quelli nuovi senza `:where` (`.druid-modal-content .stat-item .stat-label` e `.<radice> .companion-hp-controls .btn-secondary`, anche `:hover`). Servono a battere `.stat-item .stat-label` di desktop.css e il passaggio del mouse dei CSS di archetipo; sono coperti dai test di contrasto.
2. **Le differenze vere stanno in 6 file.**
   - **Campione, Comandante, Druido, Ranger:**
     - riquadro del compagno con regole proprie;
     - `.btn-secondary` dei PF a `#1f6fb2`;
     - `.stats-grid` limitata e a una colonna sul telefono (`min(200px, 100%)`);
     - nel Druido spariscono `.stat-grid` (nessun TSX la usa) e la regola globale `.stats-grid` del Ranger.
   - **Magus e Monaco:** gli elenchi di selettori del tema chiaro sono stati spezzati. Ogni voce mantiene colore e regola di prima e cambia solo il prefisso.
   - **Contrasti nuovi:**
     - `#a04000` sotto il testo bianco del badge del Druido (circa 6:1);
     - `#58d68d` per `.stat-value`;
     - `#bdc3c7` per l'etichetta su `#34495e`.

     Tutti sopra 4,5:1 e coperti dai test.
3. **Nessuna finestra perde lo stile a pagina pulita** (script `out.js` e `after.js`).
   - **Radice e importatori:** per ognuno dei 25 CSS ho cercato nel componente che lo importa la riga con la radice. È una sola per file; Ranger ne ha due, entrambe `.ranger-modal`.
   - **Prima della radice:** ho elencato le classi ora limitate che il componente usa prima della radice, cioè fuori dal contenitore (`title`, `actions`, testata di `DetailModal`). C'è un solo caso: il «Chiudi» del Guardiano (`btn-primary class-modal-close`, `GuardianModal.tsx:210`). Non cambia nulla di visibile:
     - fondo, colore, bordo, padding e altezza li danno già le regole (0,2,0) di desktop.css (`.btn-primary.class-modal-close`, righe 11781 e 11815);
     - raggio, corpo e peso li dà `.class-modal-close`;
     - si perde solo il sollevamento al passaggio del mouse, che le altre finestre di classe non avevano. Il Guardiano ora è come le altre.
   - **Dopo la chiusura della radice:** ci sono classi in Investigatore, Psichico, Stregone e Taumaturgo, ma stanno in `FeatCategory` / `FeatBadge`, sottocomponenti disegnati dentro il contenitore.
   - **Portali:** nessuno dei 25 componenti usa `createPortal`.
   - **Componenti figli usati fuori dal proprio CSS:** sono `BarbarianBlastCards`, `PsychicAmpPanel`, `PsychicBlastsPanel` e `WizardThesisPanels`. Sono montati solo nella loro finestra, quindi le loro regole ancora globali non escono.
4. **Classi ancora senza contenitore usate da altri componenti.** Per ogni CSS ho preso le classi iniziali dei selettori rimasti globali e le ho cercate nei `className` di tutti i TSX diversi dal proprietario.
   - L'unico caso reale è `.info-row` (M1).
   - Gli altri risultati sono falsi positivi: parole nei testi (`stage`, `benefit`, `weapon-damage` come chiave di traduzione) o figli montati solo nella loro finestra.
5. **Selettori che non cominciano con una classe:** ci sono solo `html body:has(.mobile-sheet-host) .modal-overlay .detail-modal .alchemist-tabs` e la variante `> .alchemist-tab`. Riguardano solo le linguette dell'Alchimista e non escono dalla finestra.

## M1, media: `.info-row` del Barbaro veste il dettaglio delle armi

- **Regola:** `barbarian-modal.css:445`
  ```css
  .info-row {
      display: flex;
      justify-content: space-between;
      padding: 0.5rem 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }
  ```
- **Chi la usa oltre al Barbaro:** `DetailModal.tsx:171` e `:176`, cioè le righe «Mani» e «Categoria» del dettaglio di un'arma. La regola di base sta in `desktop.css:2705`: `padding: 8px 12px`, fondo `--desktop-bg-tertiary`, raggio 4px.
- **Effetto:** il CSS del Barbaro si carica dopo e ha la stessa specificità. Quindi, dopo aver aperto una volta la finestra del Barbaro, nel dettaglio di ogni arma:
  - il padding diventa `0.5rem 0` e il testo tocca i bordi del riquadro grigio;
  - compare una riga di separazione.

  È esattamente il difetto che la PR chiude per le altre classi. Il problema esisteva già, ma la PR dice «tutte le regole senza contenitore» e la guardia è a zero casi senza vederlo.
- **Correzione proposta:**
  - `:where(.barbarian-modal-content) .info-row` in `barbarian-modal.css`;
  - `info-row` nell'elenco `common` del test (`info-label` e `info-value` ci sono già).

## B1, bassa: la guardia dipende da un elenco scritto a mano

- **Il problema:** il test «i CSS delle finestre aperte a richiesta non vestono nulla fuori dalla loro finestra» controlla solo le classi dell'elenco `common`, e solo come prima classe del selettore (`s.match(/^\.([\w-]+)/)`).
- **Correzione proposta, da scegliere:**
  - **guardia derivata dal codice:** per ogni `*-modal.css` caricato a richiesta, ogni selettore senza contenitore deve cominciare con una classe che nei `.tsx` di `src/components` e `src/pages` compare solo nel componente che importa il CSS o nei suoi figli montati solo lì. Così `info-row` sarebbe uscita da sola;
  - **in alternativa, più semplice:** aggiungere `info-row` e un secondo controllo che rifiuti i selettori di elemento nudi (`^[a-z*]`) nei CSS caricati a richiesta. Oggi non ce n'è nessuno, a parte le due regole dell'Alchimista che cominciano con `html body:has(...)`, da tenere come eccezione.

## Da ricontrollare nel browser

1. **Dettaglio arma dopo il Barbaro (M1, oggi difettoso):** aprire la finestra di classe del Barbaro e chiuderla. Poi aprire il dettaglio di un'arma. Atteso, dopo la correzione: le righe «Mani» e «Categoria» hanno `padding 8px 12px`, nessun bordo inferiore, e sono uguali a prima dell'apertura del Barbaro.
2. **Riquadro del compagno a pagina pulita:** a 1440 e a 375, ricaricare la pagina e aprire per primo il Ranger, poi il Druido. Atteso:
   - griglia delle statistiche presente;
   - una colonna a 375;
   - pulsanti dei PF blu scuro `#1f6fb2` con testo bianco.
3. **Le stesse finestre dopo altre finestre:** Comandante e Campione, aperti dopo il Barbaro e dopo il Druido. Atteso: aspetto identico al punto 2, perché non dipende più dall'ordine.
4. **«Chiudi» del Guardiano:** rosso `#c42b2b` con bordo arancio, come nelle altre finestre di classe. Al passaggio del mouse niente sollevamento (cambiamento voluto, uniforme).
5. **Magus e Monaco, tema chiaro:**
   - Magus: «nessun talento» (`.empty-state`) e titoli dei talenti con i colori scuri di prima (`#333`, `#444`, `#666`, `#2b2b2b`);
   - Monaco: carte di posture e armi con gli stessi colori di prima.

## Comandi eseguiti

- `git fetch`, `git diff 1d54b4e00 origin/claude/fix-qa-n260-compagno`, `git show` dei 25 CSS vecchi e nuovi e dei TSX nello scratchpad.
- Script node nello scratchpad (`p605/cmp.js`, `pure.js`, `out.js`, `after.js`).
- Nessun test, nessuna build; non verificato nel browser.

---

# Ricontrollo: head c934abeb6, diff da 028bb7638

Commit: 1ed095827, d9250e45c, b4ea146c5, 232c4f1ba, c934abeb6.

## RIEPILOGO del ricontrollo

**0 alte, 0 medie, 0 basse.** M1 e B1 sono risolti.

## M1, `.info-row` del Barbaro: risolto

`barbarian-modal.css:445` ora è `:where(.barbarian-modal-content) .info-row`. Il dettaglio arma di `DetailModal` torna a prendere solo `desktop.css:2705`.

## B1, guardia: risolto, ed è solida

Il nuovo test incrocia i selettori fuori contenitore con le classi dei TSX disegnati fuori dalla finestra.

**Come funziona:**
- la finestra comprende chi importa il CSS più i figli importati solo da lei, risolti anche attraverso i barrel e i `lazy()`;
- per ogni selettore si tolgono `:not`, `:is`, `:where` e gli attributi;
- il selettore fallisce se tutte le classi rimaste sono disegnate fuori. Un selettore di solo elemento fallisce sempre.

**Ho cercato dove potrebbe non vedere un caso:**
- **`clsx` / `classnames`:** non usati nel repo.
- **`className={variabile}` o chiamate di funzione senza letterali:** c'è un solo caso, `actionIcons.tsx:83`, che passa la prop `className` così com'è. Le classi le scrive chi chiama, e il test le vede lì.
- **Altri nomi di prop:** `tabClassName=` e simili vengono presi, perché l'espressione regolare accetta `ClassName=`.
- **`classList.add`:** solo `GearPanel.tsx:144` (`dragging`) e il codice Foundry escluso. `.dragging` non compare in nessun CSS di finestra.
- **Template string:** i pezzi fissi vengono letti. I pezzi dinamici (`prefisso-${x}`, `${x}`) non possono essere letti per costruzione:
  - **prefissi trovati nei className:** `trait-`, `rarity-`, `is-`, `degree-`, `action-source-`, `mobile-*`, `gm-health-`, `ps-lines-`, `language-rarity-`;
  - **valori interi:** `${current}` / `${next}` in `prof-badge`, `${type}` in `currency-type`, `${sessionStatus}` e altri;
  - **controllo:** nei CSS di finestra nessun selettore fuori contenitore usa questi prefissi o i loro valori (`trained`, `expert`, `gp`, `connected`…). Fa eccezione `language-rarity-*`, che però è disegnata solo da `LanguagePickerModal`, proprietario del suo CSS;
  - **classi mai scritte come letterale:** sono 115 (script `phantom.js`). Quasi tutte sono CSS morto (Alchimista, Monaco, Barbaro…). Quelle dinamiche, `.patron-tradition.arcane` e `.patron-rarity.uncommon` della Strega, richiedono anche `patron-tradition` / `patron-rarity`, che disegna solo `WitchModal`.
- **Tetto per file a uguaglianza esatta:** un selettore nuovo fuori contenitore lo fa fallire subito. Funziona bene come fermo.

**Limiti noti, non difetti:**
- **classe dinamica:** un selettore fatto solo di una classe generata (per esempio `.uncommon {` in un CSS di finestra) passerebbe la guardia. Oggi non ce n'è nessuno, e il tetto blocca comunque i selettori nuovi;
- **file controllati:** la guardia copre solo i `*-modal.css`. I CSS lazy dei pannelli (i nuovi `tactics-panel.css` e `rage-toggle.css`) restano fuori, ma sono già limitati a `.tactics-panel …` e `.rage-toggle …`.

## Tattiche e Furia: stesso aspetto di prima

Prima, sulla scheda, prendevano lo stile in prestito solo dopo l'apertura della finestra di classe. Il confronto è con quello stile.

**`tactics-panel.css` contro `commander-modal.css` della base 1d54b4e00.** `.tactics-grid`, `.tactic-card` (anche `:hover`), `.tactic-header`, `.tactic-name` e `.tactic-description` hanno gli stessi valori. Differenze, tutte volute:
- la griglia usa `minmax(min(280px, 100%), 1fr)` e una colonna sotto 768 px;
- `.tactic-actions` e `.prepare-toggle` passano a `#2c3e50`: prima ereditavano il bianco sulla carta bianca, che era il difetto;
- `.no-tactics` passa da `#7f8c8d` a `--desktop-text-secondary` (#aaa) sul fondo scuro della scheda.

**Comandante:**
- la finestra del Comandante non monta `TacticsPanel` ma ha le sue carte, che restano sulle regole `:where(.commander-modal-content)`;
- in desktop.css le uniche regole sulle tattiche sono `.commander-tactics-section …`, quindi nessuna sovrapposizione.

**`rage-toggle.css` contro `barbarian-modal.css` della base:**
- `.rage-toggle` riprende i valori di `.rage-controls`; il `margin-bottom` si perde, ma lo sovrascriveva già lo `style` in linea `8px 0`;
- `.rage-start-btn` ha lo stesso corpo, padding, sfumatura e bordo;
- il passaggio del mouse è più scuro (`#dc2626 → #991b1b` al posto di `#ef4444 → #dc2626`, voluto per il contrasto) e mantiene `scale(1.05)`;
- la specificità (0,2,0) batte i `.btn-primary` globali, quindi l'aspetto non dipende più dalle finestre aperte;
- «Termina Furia» (`btn-secondary`) è invariato;
- nella finestra del Barbaro la Furia ha markup proprio e regole `:where(.barbarian-modal-content)`.

## Contrasti del QA n261

Tutti sopra 4,5:1 e coperti dai test:
- **select di Comandante e Animista e loro `option`:** #fff su #252525;
- **contatore delle linguette del Comandante:** #fff su #252525. È stata tolta la variante `.active`;
- **linguette del Magus:**
  - #aaa e #fff su fondo trasparente sopra #1a1a1a (il test prende come fondo #2d2d2d, il caso peggiore);
  - etichetta di studio: #fff su #9c27b0→#7b1fa2;
  - pulsante: #fff su `--desktop-accent-blue-strong` #1a6fd0, circa 4,9:1;
- **«Livello N» dei 5 archetipi:** #fff su #252525, uguale in tutte le finestre e non più rosso Mannaro dovunque.

## Da ricontrollare nel browser (ricontrollo)

1. **Scheda del Comandante, scheda Tattiche, a pagina pulita (1440 e 375):**
   - carte bianche con nome, icona delle azioni e «Prepara» leggibili;
   - una colonna a 375;
   - messaggio «nessuna tattica» grigio chiaro.
2. **Scheda del Barbaro, tasto Furia a pagina pulita:** riquadro con bordo, tasto rosso e sfumatura più scura al passaggio del mouse. L'aspetto resta lo stesso dopo aver aperto e chiuso le finestre di Guardiano e Barbaro.
3. **Dettaglio arma dopo la finestra del Barbaro:** righe «Mani» e «Categoria» con padding 8px 12px e senza bordo inferiore.
4. **Comandante, filtri delle Tattiche; Animista, select del famiglio:** tendine aperte con testo chiaro su fondo scuro (Chrome su Windows rispetta lo stile delle `option`).
5. **Magus:** linguette leggibili, etichette di studio bianche sul viola, pulsante blu.

Comandi del ricontrollo:
- `git diff 028bb7638 c934abeb6`, `git show` della base per le regole prese in prestito;
- `git archive` di src nello scratchpad;
- script `p605b/dyn.js` e `phantom.js`;
- nessun test lanciato.
