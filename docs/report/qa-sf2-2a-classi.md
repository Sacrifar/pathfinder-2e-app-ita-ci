# QA SF2-2a (classi): report completo

- Committente: Coord-A. Esecutore: sessione QA (sonnet), 2026-11-18. Prima sessione interrotta per budget dopo il P1 a metà; questa ripresa ha completato P1b, P2, P3, P4.
- Codice sotto prova: worktree termine-controincantesimo-981852 in detached HEAD `87156ec6f` (punta di `lavoro/seguiti-finali-2`).
- Dev server 5182 (fermato a fine lavoro). Un solo Chromium (chiuso da `done()`). Lingua IT. Viewport 1440x900.
- PG: fixture derivate dal Guerriero L6 del repo (`A-guerriero-hardlight-buckler-L6.json`) con `mk-fx.mjs` (scratchpad `qa/mk-fx.mjs`): cambio di `classId`, `level`, `feats`, `exemplarIkons` ecc.; **nessun PG creato dall'interfaccia** (dichiarato). Dopo il seed: livello +1 / −1 per il ricalcolo. File in `<scratchpad>/qa/fx/` (ex9, ex9spark, ex5, th2, cm2, rg2, rg7), script `open.mjs`, `modal.mjs`, `spark.mjs` (pronti al riuso: `QA_PORT=5182 QA_PLAYWRIGHT_DIR=<scratchpad>/qa node spark.mjs <fx> <livello> <vw> <vh>`). Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\c96cff513ef5c1fb\17ca418f-6238-455e-8314-fbc5882c33e3\scratchpad\qa` (screenshot in `shots/`, dump in `out/`).
- Il nome della classe sotto il nome del PG («ESEMPLARE») apre il modale; tab `.exemplar-tab` (Panoramica / Ikons (n/max) / Scintilla Divina / Talenti (n)).

## Percorsi

### P1 — Esemplare, Additional Ikon al 10, 4 ikon (arco = 4°, d'arma), livello 9 / 10
- Esito: **PARZIALE**. Coperti: livello 9 con scintilla nel 1° ikon (OK) e livello 10 (OK). **NON COPERTO**: livello 9 con scintilla salvata sul 4° (fixture `ex9spark` pronta, script non lanciato).
- Passi: seed `ex9` (L9, feats `hurl-at-the-horizon`@2 e `additional-ikon`@10, imprimitura di Hurl sul 4° ikon, ikon scelti = Cicatrice, Sandali, Lama Scintillante, Arco Infallibile) → livello 10 → 9 → modale → 4 tab con testo e scatti.
- Atteso / osservato a **livello 9**:
  - Tab «Ikons (4/3)» e «Selezionate: 4 / 3» → OK.
  - Selettore «metti la scintilla in…» (Scintilla Divina): Cicatrice, Sandali, Lama Scintillante, **senza** Arco → OK.
  - «Arma legata agli ikon d'arma»: solo Lama Scintillante → OK. «Talenti impressi»: Hurl At The Horizon col select a «— non impresso —» e solo Lama Scintillante come ikon idoneo (l'imprimitura salvata sul 4° non è mostrata) → OK.
  - Panoramica: carta dell'Arco con «non utilizzabile a questo livello (4° ikon: serve Icona Aggiuntiva)»; Scintilla Divina: voce Arco nell'elenco «Ikons Selezionate» con lo stesso motivo → OK. Stato scintilla «In Cicatrice del Sopravvissuto», «Icona Attiva» = Cicatrice → OK.
- Atteso / osservato a **livello 10**: tab «Ikons (4/4)», selettore scintilla con Arco, select di imprimitura con Lama e Arco → OK (tornano).
- Screenshot: `shots/ex9-L9-1440-*.png`, `shots/ex9-L10-1440-*.png` (scintilla e panoramica).
- File sospetto: n.d. (nessun difetto sui punti richiesti).
- Gravità: —

### P1b — Esemplare L9 con scintilla salvata sul 4° ikon (`ex9spark`, `activeIkon` = Arco Infallibile), L9 e L10
- Esito: **OK** (una nota cosmetica).
- Passi: seed `ex9spark` → L10 → L9 → modale (Panoramica, Scintilla Divina); poi L10. Script `txt.mjs`/`spark.mjs`, dump in `out/ex9spark-*`, screenshot `shots/ex9spark-L9-1440-scintilla.png`.
- Atteso / osservato **L9**: Panoramica: nessuna carta con badge «Attiva» (le tre carte normali senza badge, quella dell'Arco attenuata `ikon-locked` con il motivo) → OK. Scintilla Divina: sezione «Icona Attiva» con il messaggio «Arco Infallibile: scintilla non attiva a questo livello (4° ikon: serve Icona Aggiuntiva). La scelta resta salvata; sposta la scintilla in un altro ikon.» (niente scheda dell'ikon con Tipo/Oggetto, niente «Sposta Scintilla») → OK; «Spark Transcendence (espelle la scintilla)» `disabled` → OK; «Immanenza attiva: nessuna (scintilla espulsa o non collocata)» → OK; selettore «metti la scintilla in…» senza Arco, select imprimitura con solo Lama Scintillante → OK; Panoramica «Stato della Scintilla Divina: Arco Infallibile: scintilla non attiva a questo livello…» → OK. La scelta salvata resta (`activeIkon` invariato in localStorage).
- Atteso / osservato **L10**: carta Arco con badge «Attiva», «Icona Attiva: Arco Infallibile / Tipo: Arma / Oggetto: Arma a distanza», «Sposta Scintilla» presente, Spark Transcendence abilitato, «Immanenza attiva: Arco Infallibile», select scintilla e imprimitura con Arco → OK (torna tutto).
- Nota cosmetica (bassa): a L9 il titolo di sezione «Icona Attiva» resta sopra il messaggio «scintilla non attiva»; il titolo suggerisce un ikon attivo che non c'è. Non è un errore funzionale. File sospetto: `src/components/desktop/ExemplarModal.tsx` (tab Scintilla).
- Gravità: bassa/cosmetica (solo la nota).

### P2 — Esemplare ≤7 con 4 ikon a 1440 e 375 (`ex5`, L5, 4 ikon scelti, 3 permessi)
- Esito: **KO** (1 difetto, media: motivo della carta bloccata invisibile). Il resto è OK.
- Passi: seed `ex5` → L6 → L5 (solo 1440; a 375 il livello non ha controlli e l'apertura ricalcola da sola) → apertura modale (1440: clic sul nome classe sotto il PG; 375: pulsante «Privilegi e scelte di classe») → Panoramica (geometria carte), Ikons, Scintilla Divina (attributi del 4° pulsante, clic forzato, Tab da ikon 3). Script `p2.mjs` (dump in `out/ex5-L5-*-pan-geo.json`), `reason.mjs`.
- Atteso / osservato (1440 e 375 uguali salvo dove indicato):
  - Tab «Ikons (4/3)», nessun «Additional Ikon» né «Icona Aggiuntiva» nel tab Ikons → OK.
  - Scintilla Divina: 4° pulsante (Arco Infallibile) `opacity 0.55`, `cursor: not-allowed`, `aria-disabled="true"`, `aria-describedby` → elemento `exemplar-ikon-reason-…` con il motivo, `title` con lo stesso motivo, `tabindex 0` → OK; il clic forzato NON cambia `exemplarIkons` in localStorage (`activeIkon` = Cicatrice prima e dopo; «Immanenza attiva: Cicatrice del Sopravvissuto») → OK; il Tab da Lama Scintillante va ad Arco Infallibile (raggiungibile) poi a Chiudi → OK; motivo annunciato (descrizione + title), non visibile come testo in quella scheda (accettato dal brief: «annunciato o visibile»).
  - Panoramica: carta del 4° `opacity 0.55`, nessun overflow (a 375 la carta è 287 px, il motivo è alto 41 px = 2 righe dentro la carta, `docOverflowX` 0) → layout OK. **KO sul motivo visibile**: `.ikon-locked-reason` ha `color: rgb(255,255,255)` su carta con sfondo `rgb(255,255,255)` (nessun `color` impostato, eredita il bianco del modale scuro): il testo «non utilizzabile a questo livello (4° ikon: serve Icona Aggiuntiva)» esiste nel DOM ma è bianco su bianco, quindi a schermo si vede solo uno spazio vuoto sotto «Arma a distanza» (screenshot `shots/ex5-L5-375-pan-bottom.png`, `shots/ex5-L5-1440-locked-card.png`). Vale anche per L9 (`ex9`).
- Screenshot: `shots/ex5-L5-1440-pan*.png`, `shots/ex5-L5-375-pan*.png`, `*-sci.png`, `*-ikons.png`.
- File sospetto: `src/styles/exemplar-modal.css:477` (`.ikon-locked-reason` senza `color`; servirebbe un grigio scuro come `.ikon-item-type` rgb(127,140,141) o simile). Il test `ExemplarModal.dom.test.tsx` verifica solo il testo nel DOM, non il colore.
- Gravità: **media** (il motivo sotto il tipo richiesto dal requisito non si vede).
- Nota: nel tab Panoramica a 375 il testo descrittivo grigio su fondo scuro ha poco contrasto (cosmetico, preesistente, fuori percorso).

### P3 — Taumaturgo (Scudo) e Comandante con Shield Block manuale al 10, livello 2
- Esito: **OK** (con due osservazioni fuori criterio, sotto).
- Passi: seed `th2` / `cm2` (`shield-block`@10 manuale con `source: general`; Taumaturgo con `thaumaturgeImplements.implements = ['shield']`) → L3 → L2 → feats letti da localStorage → tab Talenti → piano livelli; poi L10 e di nuovo L2. Script `feats.mjs`, `plan.mjs` (dump in `out/th2-L*-talenti.txt`, `out/cm2-L*-talenti.txt`; screenshot `shots/th2-L2-talenti.png`).
- Atteso / osservato, **Taumaturgo L2**: salvati 2 `shield-block`: la copia manuale `@10` (`source: general`) intatta e una voce concessa `@1` (`source: bonus`, `grantedBy: class-feature:thaumaturge-shield-implement:shield-block`) → OK. Tab Talenti a L2: UNA sola riga «Blocco con lo Scudo» (la concessione; la copia manuale a livello 10 non è attiva) → OK. A L10 la copia manuale diventa attiva e le righe sono 2; tornando a L2 ne resta 1 e la copia manuale non sparisce → OK (builder-mode).
- Atteso / osservato, **Comandante L2**: identico, con `grantedBy: class:commander:shield-block` → OK. Il piano livelli mostra la riga concessa «Blocco con lo Scudo» sotto «Livello 1» (accanto a «Reazioni Addestrate») → OK.
- Osservazione 1 (bassa, da decidere): nel piano livelli del **Taumaturgo** la concessione di Shield Block non compare (a «Livello 1» ci sono solo «Primo Implemento ed Esoterica», «Conoscenza Esoterica», «Potenziamento dell'Implemento»), mentre per il Comandante c'è; per il Taumaturgo si vede solo nella tab Talenti. Può essere voluto (l'implemento è un privilegio che concede il talento).
- Osservazione 2 (bassa, probabilmente voluta): a L10 la tab Talenti mostra «Blocco con lo Scudo» due volte (concessione + copia manuale presa al 10) per entrambe le classi; è coerente con la regola di `ensureGrantedFeat` (copia presa più in alto non copre la concessione).
- Limite: il piano non mostra la copia manuale nello slot del livello 10, ma la fixture non ha un `slotIndex`: non è un difetto dell'app.
- File sospetto: n.d.
- Gravità: —

### P4 — Ladro: Eldritch Trickster (dedica a mano al 10) e Predictive Purchase
- Esito: **KO** (1 difetto di visualizzazione, media). Eldritch Trickster e Predictive Purchase funzionano come atteso nei dati e negli effetti.
- Passi: fixture `rg2` (Ladro L2, racket Eldritch Trickster, archetipo Mago, `wizard-dedication`@10 manuale), `rg2b` (L12: stessa dedica manuale @10 + `basic-wizard-spellcasting`@12), `rg7` (L7, `predictive-purchase-rogue`@8). Script `feats.mjs`, `rg.mjs`, `spells.mjs` (rimuove la copia manuale dal localStorage, ricarica, ricalcola). **Correzione fixture**: le prime versioni avevano `source: 'archetype'` (valore non valido; vedi «Osservazione robustezza»): rifatte con `source: 'class'`, `slotType: 'archetype'`; tutti i risultati qui sono sulle fixture corrette.
- Atteso / osservato **Eldritch Trickster**:
  - L2 (con la copia manuale @10 presente): salvata la concessione `wizard-dedication`@1 (`source: bonus`, `grantedBy: eldritch-trickster`) insieme alla copia manuale intatta → OK. Livello su e giù (12 → 2 → 12): le due voci e `basic-wizard-spellcasting`@12 restano; nessun crash → OK.
  - Rimozione della copia manuale (L12): restano `wizard-dedication`@1 [eldritch-trickster] e `basic-wizard-spellcasting`@12; la tab Incantesimi mantiene «Archetipo Mago», CD 24, trucchetti e ranghi 1-3 → OK (i talenti dell'archetipo NON spariscono).
  - **KO (media)**: nella tab Talenti la dedica concessa (gruppo «Talenti bonus», «Liv. 1 Dedizione del Mago») e anche la copia manuale e «Lancio di Incantesimi Base del Mago» sono mostrate **barrate, opache** (`feat-item feat-inactive`, `title` «Inattivo: Archetipo Gratuito disattivato»), mentre il talento è attivo (gli incantesimi funzionano, il piano lo mostra normale). La spunta «inattivo» si basa solo su `slotType === 'archetype' && !variantRules.freeArchetype`, e la concessione dell'Eldritch Trickster è per definizione `slotType: 'archetype'` anche con la variante Archetipo Gratuito spenta. Screenshot `shots/rg2-L2-talenti.png`, `shots/rg2b-L12-prima-incantesimi.png`.
  - File sospetto: `src/components/desktop/FeatsPanel.tsx:275-282` (e la nota di dettaglio a `:163`): non considera le voci con `grantedBy` (concesse) come attive a prescindere da Archetipo Gratuito.
- Atteso / osservato **Predictive Purchase** (`rg7`): L7: salvato solo `predictive-purchase-rogue`@8 (non attivo, nessuna voce nella tab Talenti), nessuna concessione → OK. L8: compaiono `prescient-planner`@8 e `prescient-consumable`@8 (`source: bonus`, `grantedBy: rogue:predictive-purchase`) e la tab Talenti mostra «Acquisto Predittivo (Ladro)», «Pianificatore Preveggente», «Consumabile Preveggente» → OK. Di nuovo a L7: le due concessioni spariscono, la voce sorgente resta → OK.
- Osservazione robustezza (bassa, da valutare): una voce con `source` non previsto (es. `'archetype'`) manda in crash tutta la scheda (`TypeError: Cannot read properties of undefined (reading 'push')` in `FeatsPanel.tsx` `groupFeats`, `groups[feat.source].push`) appena il livello supera quello della voce, con la tab Talenti aperta. Colpa della mia fixture (valore non valido del tipo `CharacterFeat['source']`), non provato con un JSON reale importato: se l'import non normalizza `source`, un file malformato bloccherebbe la scheda.
- Gravità: **media** (barratura falsa sulla concessione), 1 osservazione bassa.

## Difetti visti fuori percorso (una riga l'uno)
1. Modale Esemplare, tab Talenti (IT): i nomi dei talenti sono slug formattati in inglese («Hurl At The Horizon», «Additional Ikon», «Fleet», «Shield Block») e la tab elenca tutti i talenti della scheda, compresi quelli non ancora attivi per livello (a livello 9 compare «Additional Ikon» preso al 10; il conteggio «(4)» include talenti non dell'Esemplare come Shield Block/Fleet). File sospetto: `src/utils/exemplarSimpleFeats.ts` (`getExemplarFeats`, il `|| feat.featId` rende inutile la lista di slug). Gravità bassa.
2. Modale Esemplare in IT: «Spark Transcendence», «Shift Immanence», «Hurl At The Horizon» e «icon» (refuso: «Quando risiede in un icon», «icon attivo»; altrove «ikon») restano in inglese/mescolati. Da confermare se la terminologia è voluta. Gravità cosmetica.
3. Piano livelli: lo slot «SCAGLIARE VERSO L'ORIZZONTE — SCELTA» elenca «Gleaming Blade / Unfailing Bow» in inglese (nomi degli ikon d'arma non tradotti in quella scelta, mentre il modale li traduce «Lama Scintillante», «Arco Infallibile»). Gravità cosmetica.

## Sintesi (report completo, ripresa 2026-11-18)
- Percorsi: P1 OK (L9 con scintilla sul 1° e L10), P1b OK (nota cosmetica), P2 **KO**, P3 OK, P4 **KO**. Nessun percorso NON COPERTO.
- Difetti sui percorsi richiesti: 2 **medi** (P2: motivo della carta bloccata bianco su bianco; P4: dedica concessa dell'Eldritch Trickster barrata «Inattivo: Archetipo Gratuito disattivato»), 0 alti. Basse/cosmetiche: 1 nota su P1b (titolo «Icona Attiva» sopra «scintilla non attiva»), 2 osservazioni P3 (concessione non nel piano del Taumaturgo; Shield Block doppio in Talenti a L10), 1 osservazione di robustezza P4 (`source` sconosciuto → crash di FeatsPanel, da una mia fixture errata). Più i 3 difetti fuori percorso già annotati (1 bassa, 2 cosmetici).
- Non verificato: il motivo della carta bloccata a 1440 con tema chiaro (non esiste); la scheda Scintilla a 375 oltre a clic/Tab (tutto uguale a 1440); la console non è stata analizzata in modo mirato (nel log solo avvisi `[proficiency] Exemplar…` e il crash della fixture sbagliata); Predictive Purchase non provato con la scelta di talento dallo slot reale (solo da dati seminati).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: `docs/lezioni/dev-server-browser.md` — gli script QA importano `lib.mjs` con un URL `file:///C:/…` (con `%20` per gli spazi): un percorso Windows assoluto dà `ERR_UNSUPPORTED_ESM_URL_SCHEME`.
- Lezione nuova: `docs/lezioni/qa-browser-5.md` — una fixture seminata con un `source` non previsto di `CharacterFeat` (es. `'archetype'`) manda in crash FeatsPanel: per i talenti d'archetipo si usa `source: 'class'` + `slotType: 'archetype'` (le concessioni `bonus` hanno `source: 'bonus'`).
- Lezione nuova: `docs/lezioni/qa-browser-5.md` — su mobile (375) il modale di classe non si apre dal nome della classe ma dal pulsante «Privilegi e scelte di classe»; `setLevel` di `lib.mjs` non funziona a 375 (nessun `.level-number-new`).
- Candidato hook: `cat > file.cjs <<EOF` anche nello scratchpad → bloccato da B5: usa Write (la riga in LEZIONI dice «heredoc solo nello scratchpad», ma l'hook lo nega ovunque).
- Candidato strumento: un controllo (test DOM o audit) che confronti il colore calcolato del testo con lo sfondo per le classi `.ikon-locked-reason` e simili (bianco su bianco: il test DOM esistente controlla solo il testo nel DOM).
- Candidato strumento: `scripts/qa/derive-fixture.mjs` con ricette per classe (Esemplare/Taumaturgo/Comandante/Ladro) partendo dal Guerriero L6 (come `mk-fx.mjs`) per evitare di riscriverlo a ogni QA di classe.
