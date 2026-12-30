# QA nel browser con Playwright

Playbook per le sessioni che fanno QA dell'app guidando un browser reale. Gli script sono in [scripts/qa/](../scripts/qa/); le regole generali per gli agenti sono in [AGENTS.md](../AGENTS.md) (sezione "QA nel browser") e le particolarità dell'ambiente in [LEZIONI-AGENTI.md](LEZIONI-AGENTI.md).

## Metodo
- Il browser serve **solo per ciò che un test non vede**: layout e overflow, flussi a più passi, testi a schermo, errori in console. Tutto ciò che si verifica su dati o calcoli va in un test Vitest, non qui.
- Ogni sessione QA lavora su una **lista chiusa di al massimo 8 percorsi** assegnata dal coordinatore: niente esplorazione libera. Un'anomalia fuori lista si annota in una riga a parte, senza indagarla.
- **QA fisso** dei percorsi principali (creazione, livello, tiri, combattimento, stampa, sessione GM; 40 righe uguali a ogni giro): [QA-FISSO.md](QA-FISSO.md), con soglia e dimensione dei blocchi sue (decisione utente 2026-12-14).
- Un solo Chromium per sessione, porta propria (vedi sotto).

### Limitare la quota (utente 2026-12-29)
- **Sessione pulita** per ogni QA, con un incarico autosufficiente: ricette, fixture, porta e atteso stanno nel brief.
- **Uno script unico per ricetta**, che fa tutte le viste e stampa solo l'esito e le differenze dall'atteso.
- **Immagini solo se qualcosa non torna.**
- **Niente browser per ciò che una prova DOM copre già.** Le quattro viste (1440 e 375, IT e EN) solo dove cambia l'aspetto.
- **Un solo QA completo, prima del deploy.** Il ricontrollo riguarda solo i difetti corretti.

## Regole di ingaggio
- Playwright serve solo per il QA: **il repo non ha la dipendenza** e non va aggiunta al `package.json`. Si installa in una cartella di lavoro esterna (scratchpad della sessione).
- Una **porta propria per sessione** (`QA_PORT`) e **un solo Chromium** per sessione.
- **Porte fisse** (decisione utente 2026-12-13, legate alle restrizioni della chiave Firebase): nessun'altra porta, nemmeno «una libera a caso».

  | Porta | Uso |
  |---|---|
  | 5173 | `npm run dev` dell'utente |
  | 5181 | QA con login, GM |
  | 5182 | QA con login, giocatore |
  | 5191-5196 | QA senza login delle riserve, una per sessione, assegnata dal coordinatore nel brief |
  | 5310-5390 | `vite preview` di `qa:lingua-layout` e `qa:flussi` (scelta automatica, sessione finta senza cloud) |
- Al massimo **3 sessioni QA in parallelo**, ciascuna su classi o viewport diversi, ciascuna con il proprio file di report e la propria cartella di lavoro.
- Le sessioni QA fanno **solo report**: nessun fix al codice dell'app.
- Chi avvia un dev server lo ferma a fine lavoro; `done()` chiude Chromium.
- **Disco** (utente 2026-12-29): un profilo di Chromium pesa 100-250 MB. **Un solo profilo**, riusato con lo stesso nome, oppure usa e getta: con `fresh: true` si elimina da solo alla chiusura, anche se lo script fallisce. Mai un nome nuovo per ogni prova senza `fresh`. Prima della consegna: vedi «Chiusura del QA».

## Preparazione (una volta per sessione)
1. **Cartella di lavoro** fuori dal repo, nello scratchpad: ci finiranno profili del browser, screenshot, `console.log`, `dl/` (download) e `ids.json`. Gli script usano la cartella *corrente*: lanciali sempre da lì, mai dalla radice del repo.
2. **Installa Playwright** nella cartella di lavoro (o in una qualsiasi cartella esterna):
   ```bash
   cd "<scratchpad>/qa" && npm init -y && npm i playwright@1.64.1
   ```
   Versione fissa 1.64.1: le versioni "1.5x" non esistono e le più nuove vogliono un Chromium diverso da quello in cache.
3. **Chromium in cache**: Playwright lo tiene in `%LOCALAPPDATA%\ms-playwright\chromium-<versione>\chrome-win64\chrome.exe` (al 2026-11-17 `chromium-1248`, con Playwright 1.64.1). `scripts/qa/pw.mjs` cerca ancora `chromium-1228`: se manca, Playwright usa da solo quello in cache, quindi funziona comunque. Non serve `npx playwright install` se la cache c'è già.
4. **Come gli script trovano Playwright** (gli script stanno nel repo, Playwright fuori): imposta `QA_PLAYWRIGHT_DIR` alla cartella dove hai fatto `npm i` e `pw.mjs` risolve il pacchetto da lì. In alternativa copia `scripts/qa/` dentro la cartella di lavoro accanto al suo `node_modules`: in quel caso la variabile non serve.
5. **Dev server** con porta propria (dal repo, come task in background dello strumento, mai con `&` e mai in primo piano):
   ```bash
   NODE_OPTIONS=--max-old-space-size=6144 npx vite --port 5181 --strictPort
   ```
   5181 è della sessione con login: le altre sessioni usano la porta del brief (tabella «Porte fisse»). Non usare 5173. Il primo caricamento richiede 10-150 s (JSON enormi): `ready()` e `sheet()` aspettano da soli. Dopo modifiche ai JSON in `src/data/pf2e` o `src/data/custom-items` il server va riavviato. Se Vite muore da solo a metà (stacktrace nativo) e arriva `ERR_CONNECTION_REFUSED`, riavvialo.
   **Dopo ogni merge o cambio di branch nel worktree** (dati e codice cambiano sotto Vite): `npm run generate:pf2e-data` e poi **riavvia Vite**. Senza, la prova gira su codice o dati del branch di prima e dà falsi KO (giro H: l'effetto «Ingrandire» mancava in +Bonus → Effetti perché il blob `src/data/generated/pf2e-data.generated.js` era del branch precedente; il pulsante «Danno da schizzo» mancava perché Vite continuava a servire il file di prima: `fetch('/src/utils/weaponOptionalModifiers.ts')` non conteneva `mergeSplashRolls` mentre il file su disco sì). Lo stesso vale per i test di Vitest che leggono il blob (es. `getEffectByName('Enlarge')` restituisce `undefined`). Controllo rapido prima di dare un KO: la funzione o il dato nuovo c'è nel file servito?
   **Le icone dei tipi di danno non hanno testo.** `DamageLabel` / `DamageFormula` (finestra dadi, registro del GM, cronologia) mostrano il tipo con un'icona: con `innerText` la riga si legge «Spada d'Arme ()» e sembra una parentesi vuota (falso KO del QA del giro H, riga 4). Il controllo si fa sull'`aria-label` o sul `title` dell'icona (`page.locator('[aria-label], [title]')`), non sul testo.
6. **Lancio di uno script** (esempio):
   ```bash
   cd "<scratchpad>/qa"
   QA_PORT=5181 QA_PLAYWRIGHT_DIR="<scratchpad>/qa" node "C:/Pathbuilder2e Ita/pathfinder-2e-app-ita-1/scripts/qa/examples/crea-mago.mjs"
   ```
   Un processo Node per script va bene (~11 s l'uno). Un daemon HTTP che esegue codice arbitrario per evitare i riavvii è stato bloccato dal classifier: non riprovarlo.
7. **Scrivere un nuovo script**: `import { launch, ready, done, ... } from '<percorso>/scripts/qa/lib.mjs'`; `const { ctx, page, logs } = await launch({ profile: 'p1' })`, `await ready(page)`, i passi, `await done(ctx, logs, 'tag')`. Non scrivere script JS con Python (i `\n` si rompono): usa Write/Edit.

### Variabili d'ambiente (tutte opzionali)
| Variabile | Significato | Default |
|---|---|---|
| `QA_PORT` | porta del dev server | `5181` |
| `QA_PLAYWRIGHT_DIR` | cartella che contiene `node_modules/playwright` | (risoluzione normale) |
| `QA_CHROMIUM_EXE` | percorso di `chrome.exe` | Chromium in cache di Playwright (chromium-1228) |
| `QA_SHEET_ID` | id PG, solo per `mobile-slot-modal.mjs` | – |
| `QA_IDS` | JSON `{"chiave":"id",…}`, solo per `stato-personaggi-confronto.mjs` | – |

## Librerie
- **`lib.mjs`** (principale):
  - `launch({mobile, profile, fresh, tieni, width, height, lang})`: contesto **persistente** in `./<profile>` (il localStorage sopravvive tra gli script: pack e personaggi restano). `fresh:true` parte da un profilo vuoto e lo **elimina alla chiusura**; `tieni:true` lo conserva per lo script successivo, `tieni:false` elimina a fine script anche un profilo riusato. Valgono anche per `openFixture` e per `start` di `helpers-8.7.0.mjs`. `mobile:true` = 375x812 touch; desktop = 1280x800 **di default**: la lista QA chiede **1440**, quindi passa `width: 1440, height: 900` (`openFixture` lo fa da solo). Imposta `pf2e-language=it` solo se manca (senza, l'app parte in inglese): il profilo **ricorda la lingua**, quindi dopo una prova con `en` resta `en` finché non passi `lang: 'it'` (lo FORZA a ogni lancio) o chiami `setLang(page, 'it')`. Raccoglie error/warning/pageerror in `logs` e accetta i `confirm()`.
  - `done(ctx, logs, tag)`: appende i log (deduplicati) a `./console.log` e chiude.
  - Navigazione: `ready(page)`, `sheet(page, id)` (apre `/sheet/:id` e aspetta che sparisca "Caricamento..."), `firstId`/`lastId`, `chars(page)` (array da localStorage), `seed(page, file)` (semina PG da JSON, vedi "Personaggi pronti"), `shot(page, nome)` → `./shots/nome.png`, `body`, `txt`.
  - Custom Pack: `openPack`, `tab(page, /Talenti/)`, `newBtn` ("+ Nuovo/Nuova"), `save`, `fillIn(page,'Nome',v)` / `setSel(page,'Taglia',v)` (via `aria-label` italiani negli editor del pack), `dumpControls(page, selettore)` (stampa input/select/button con etichette: utilissimo per scoprire un form).
  - Scheda/builder: `newChar`, `createChar(page,{ancestry,background,cls,level})` (nomi IT esatti: Umano, Accolito, Guerriero, Ranger, Mago; per i custom il nome italiano se c'è, altrimenti il nome), `clickRow(page,'Talento generico .Custom.')` (le parentesi nelle label diventano `.`, senza escape), `selectRow`, `pick`, `pickFirst(page,label,'Toughness')` (cerca EN o IT, sceglie il primo `.browser-item`), `setLevel`, `readState` → `{lvl, ca, pf, saves, perc, speed, size}` letto dal DOM, `sheetTab(page,'Compagni')`, `openMenu`, `openCustomSlots`, `modal`, `modalText`, `closeTop`.
- **`lib-8.7.0.mjs` + `helpers-8.7.0.mjs`** (stile "agente", profili in `./profiles870/<agente>`, profilo di default `q870`, `ids.json` = mappa chiave→id PG): `start({mobile, profile})`, `goSheet`, `mkChar(page,chiave,{anc,her,cls,level})`, `slotIdx(page,'Talento di classe'|'Talento di stirpe',livello)`, `pickFeat(page,label,idx,ricerca,nomeIT|null)` (null = solo elenco; `selectDisabled:true` se mancano prerequisiti), `trainSkills`, `pickChildSpell`, `addCompanion`, `addWeapon`, `addGear`, `innateTab`, `situ`/`toggleSitu`, `report`, e per il mobile `mclick`/`mrow`/`mpick`/`mtab`/`overflow`/`visibleButtons`. Duplica in parte i nomi di `lib.mjs` con parametri diversi (es. `selectRow`, `setLevel`, `newChar`, `tab`), quindi non sono stati fusi: usa **una** delle due famiglie per script.
- **`testi-app.mjs`**: i testi dell'interfaccia dai dizionari dell'app. `voce('builder.heritage', { inizio: true })` è la RegExp italiano o inglese di una chiave, `testo('builder.heritage')` la stringa. In una sonda nuova usa questi, o un selettore che non dipende dal testo (`[data-choice-id]`, `button.give-btn`), invece di riscrivere l'etichetta: `src/utils/qaTestiSonde.test.ts` fallisce se una chiave sparisce o se una sonda cerca un nome di prima che sta fra i termini vietati.

### Funzioni d'aiuto per le sessioni QA di una lista (lotto K, `lib.mjs`)
Prima di scrivere un `h.mjs` o un `lib2.mjs`, usa queste (tutte esportate da `scripts/qa/lib.mjs`, percorso del repo ricavato da `import.meta.url`). Esempio completo: [examples/fixture-livello-modale.mjs](../scripts/qa/examples/fixture-livello-modale.mjs).

| Funzione | Uso (una riga) | Provata |
|---|---|---|
| `openFixture(nome, { mutate, mobile, width, height, profile, lang, relevel, replace })` | `const { page, ctx, logs, id } = await openFixture('Q27-guerriero-corsaro-sottomarino-L5', { mutate: c => addItem(c, 'Dagger', { hands: 1 }) })` (la Falcata c'è già in Q27): semina (anche modificata in memoria, mai nel repo), apre `/sheet/<id>` a 1440x900 e fa il giro − / + di livello (un PG seminato non è ricalcolato all'apertura) | desktop+mobile |
| `curLevel(page)` / `setLevelAny(page, n, { mobile })` | livello dal salvataggio / porta a `n` (desktop `.level-btn`; mobile i pulsanti «Diminuisci/Aumenta: Livello» della tab Creazione, dove `setLevel` NON funziona) | desktop+mobile |
| `setLang(page, 'it'\|'en')` | imposta `pf2e-language` e ricarica (`lang` di `launch` la forza una sola volta per scheda, così il reload non la annulla) | sì |
| `findFeat(nome)` / `findItem(nome)` | `findFeat('Inhale, Exhale!').slug` → `inhale,-exhale!`; lancia con i nomi simili se non esiste (usala PRIMA di scrivere una ricetta o una spec) | sì (Node) |
| `addFeat(c, nome, livello, extra)` / `addItem(c, nome, { hands, equip })` / `setSpec(c, id)` | ricette in memoria per `mutate`. `addItem` con uno scudo ed `equip` scrive anche `shieldState` (PF dai dati); **attenzione all'ingombro**: Q01/Q02 stanno al limite (5 + For = 10) con la Full Plate, aggiungere armi rende la scheda ingombrata (Maldestro 1, −3 m): togli prima qualcosa o usa una variante (Q02b) | sì (`addFeat`, `addItem`) |
| `openClassModal(page, { mobile, name })` / `closeAllModals(page)` / `modalTab(page, re)` / `modalText(page, n)` | modale di classe desktop e mobile (vedi «Mappa»), tab interna, testo | desktop+mobile (`modalTab` solo dove la tab c'è) |
| `stanceChip(page, re, on)` / `enterStance(page, re)` | chip posizione nella barra armi (`.weapon-stance-bar`: c'è per il Monaco; il **Guerriero non ha chip**, ritorna `null`) / con la tab Posizioni del modale aperta, «Entra nella Posizione» della carta col nome IT (`enterStance(page, /Difesa Eterna/)` → true) | sì (Guerriero e Monaco) |
| `addEffect(page, nomeIT)` / `sitList(page)` / `sitToggle(page, re, on)` | +Bonus (`button.survival-action-btn`) → tab `button.buff-tab` «Effetti» → cerca → clic; righe `{label, checked}` del pannello situazionale; accendi/spegni (clic sulla `label.situational-toggle`) | sì |
| `expandRanks(page)` | apre i ranghi compressi (`button.spell-rank-toggle[aria-expanded=false]`) | sì (8 → 0) |
| `roll(page, nameRe, { ac })` / `diceTitles(page)` | `.attack-btn.main-attack` apre il pannello (NON tira): il tiro parte dal pulsante «Attacco (1d20+N)» del pannello; poi CA in `input[aria-label=CA]`; ritorna `{ total, notes }`; `closeAllModals` chiude anche il pannello dadi (che altrimenti copre la scheda) | sì |
| `pageText` / `zoneText(page, selettore)` / `overflowX` | testo senza screenshot / `{ sw, iw }` | sì |
| `dumpTabs(page, { modal })` / `diffTexts(a, b)` | testo di ogni tab (desktop `.character-tab`, mobile `.mobile-sheet-tabs [role=tab]`) e diff di due stati (es. Archetipo Gratuito spento/acceso, livello −1) | desktop+mobile |
| `setVariantRule(page, titleRe, { key, on })` | Menu → «Configura regole varianti» → clic sul titolo; **idempotente**: legge `variantRules[key]` salvato (default `freeArchetype`) e clicca solo se serve; ritorna lo stato finale | sì |

Tutte le funzioni sono state provate su http://localhost:5181 a 1440 (desktop) con Q01, Q05, Q10, QFA-01; quelle con la colonna mobile esplicita anche a 375. Se una fallisce dopo un cambio dell'app, correggi la funzione in `lib.mjs` invece di riscriverla nello script.

### Finestra dadi e CA (dai report QA SF2)
- Il dado si apre da `.weapon-card .attack-btn.main-attack` → `.dice-box-panel`. Per le abilità apre il dado solo qualcuna (Percezione/Tempra sì; Inganno/Atletica no). Per gli incantesimi usa la cella Azioni `.spell-row-actions`, **non** «Lancia» (che consuma lo slot).
- Il `title`/aria-label dei pulsanti dadi è il testo vero del tiro (`diceTitles`). Il totale è `.total-value`; le note di esito stanno in `.save-outcome-notes` (regione `aria-live`) e si leggono anche senza forzare l'esito. **`Math.random` non governa i dadi**: non provare a forzarli.
- **La CA del bersaglio si digita DOPO il tiro**, in `.save-outcome-dc input` (aria-label «CA»). Non esiste «un campo per digitare la CA» prima del tiro (un report l'ha scambiato per un difetto).

### Altre trappole emerse dai report QA SF2
- **Ranghi compressi a L20**: a L20 i ranghi 1-8 sono compressi e lo stato aperto/chiuso è salvato **per PG**. Il formato di `preparedSlots` scritto dal costruttore delle fixture è quello dell'app: se non vedi i preparati, apri i ranghi (`expandRanks`); una prova che apre tutto falsa quella dopo.
- **Slug dei talenti**: come nel loader (`pf2e-loader.ts`): nome in minuscolo, spazi → `-`, **parentesi tolte** (`Signature Spell Expansion (Psychic)` → `signature-spell-expansion-psychic`); apostrofi, virgole e `!` restano (`inhale,-exhale!`, `guard's-fury`, `eidolon's-wrath`). Usa `findFeat(nome)` prima di scrivere una ricetta. `confident-finisher` ed `eternal-confidence` non sono talenti ma privilegi che arrivano col livello. Nomi doppi: lo Psichico è `Signature Spell Expansion (Psychic)` (slug `signature-spell-expansion-psychic`), quello senza suffisso è dello Stregone; il nome vero di «Hurl Through the Horizon» è `Hurl at the Horizon`; «Full Automation» è un talento di livello 20 (non 17).
- **Bonus manuali e −/+ livello**: l'addestramento o il bonus aggiunti a mano sparisce con il − / + di livello: mettilo nella fixture (es. `skillIncreases`) o nella ricetta `mutate`.
- **Divieto**: mai `taskkill`/`Stop-Process` su browser o processi che non hai avviato tu (le altre sessioni QA sono vive sulla stessa macchina; un `taskkill //IM chrome.exe` per sbaglio ha già rischiato di chiuderle).
- **Menu → «Configura regole varianti»** → clic sul titolo «Archetipo Gratuito» (`setVariantRule`). **Equipaggiamento**: `invest-toggle-btn` per investire; l'armatura si equipaggia da Difesa → Riponi → «Equipaggia armatura» e resta «Pronto» finché non è investita.

### Contesto e report (obbligatorio per le sessioni QA lunghe)
- **Leggi il testo del DOM, non gli screenshot**: `pageText`/`zoneText`/`modalText`/`dumpTabs` costano poche centinaia di token, uno screenshot molto di più. Screenshot solo per i **KO** (e per il layout quando è l'oggetto della riga).
- **Scrivi il report su disco ogni 8-10 righe** (il budget può finire senza preavviso) e tieni nel contesto solo l'esito di ogni riga, non il testo letto.
- Il modello di report ha la colonna **«Larghezza effettiva»** (1280/1440/375): un «OK» a 1280 vale come layout desktop ma non come i 1440 della lista. Il file:riga di un sospetto si scrive solo se verificato con grep, altrimenti «n.v.».

## Mappa dell'interfaccia (nomi IT)
- **Home** `/`: Crea personaggio (crea un PG vuoto e naviga a `/sheet/<uuid>`, ma il body della home resta: usa `/characters` + localStorage per ricavare l'id), Carica personaggio, Pannello GM, **Custom Pack**, selettore lingua.
- **Custom Pack** (modal): in alto sezioni Armi/Armature/Scudi con "+ Arma/Armatura/Scudo personalizzato", poi tab Talenti, Lignaggi, Speciali, Background, Incantesimi, Compagni, Stirpi, Classi, Materiali; footer Esporta/Importa/Rimuovi pack; `input[type=file]` per l'import (`setInputFiles`). Editor: Annulla/Salva. Classe: gruppo `aria-label="Progressione CD di classe"` (prima "+ Aggiungi passo di grado", poi Livello/Grado). Materiali: blocchi per grado (basso/standard/alto) con sotto-blocchi Armi/Armature/Scudi, ognuno con "Aggiungi effetto"/"Aggiungi attivazione". Il pet compare nel pack come "Compagni animali (n)".
- **Scheda** `/sheet/:id`: a sinistra il piano livelli (slot "Stirpe", "Lignaggio", "Background", "Classe", "Talento di classe", "Talento generico", … con testo "Non selezionato"; le etichette sono maiuscole via CSS ma il testo DOM è "Stirpe": usa regex `/^Stirpe$/i`); al centro abilità e CD di classe; a destra CA/PF/TS, pulsanti **Riposo**, **+Condiz.**, **+Bonus**, tab Armi / Difesa / Equipaggiamento / Risorse / Dettagli / Talenti / Azioni / Note (`.character-tab`).
- **Modale di classe** (Monaco, Campione, Barbaro, Ranger, Spadaccino, …: privilegi, posizioni, ira, vantaggio, tab Talenti): **desktop**: clic sul nome della classe nella barra in alto (`span.character-class`, `role="button"`, title «Meccaniche di classe»; anche Invio/Spazio). **Mobile: l'intestazione della scheda NON ha `span.character-class`** (correzione, QA SF2): tab **Creazione** → «Privilegi e scelte di classe». Il modale a volte compare con ritardo: attendi `.modal-overlay`. Con Archetipo Gratuito acceso e più meccaniche (es. Guerriero + archetipo) il clic apre prima un menu «Meccaniche di classe»: scegli la voce. Tutto fatto da `openClassModal(page, { mobile })` di `lib.mjs`. Le posizioni e gli stati di classe (ira, Everstand, posizioni del Monaco) si attivano da lì o dal pannello situazionale; nel modale del Guerriero «Entra nella Posizione» è un `div.stance-action`, non un `button` (`getByRole('button')` non lo trova); le posizioni del Monaco stanno nella tab Posizioni; i chip nella barra armi sono `.weapon-stance-bar button[aria-pressed]`.
- **Menu scheda** (`getByText(/^Menu$/)`): "Custom: incrementi / slot" (modal con tab Incrementi attributo, Slot talento, Incrementi abilità; select con aria-label tipo "Forza 2"), "Custom Pack", "Esporta come JSON", "Importa da JSON" (apre un filechooser: `page.waitForEvent('filechooser')` + click, poi `fc.setFiles`).
- **Picker talenti/ascendenze**: campo `Cerca...`, lista `.browser-item`, "Seleziona", "Svuota" (rimuove lo slot). Picker lignaggi: nessuna ricerca. Niente filtro per tratti: i talenti custom compaiono in base ai tratti (tratto = nome classe → talento di classe; "General" → generale).
- **Armi**: "+ Aggiungi arma" (picker con ricerca; selezionando si apre il dettaglio con **Compra / Aggiungi gratis**, `button.give-btn`). Sulla card: icone con title "Opzioni arma" (rune, Materiale + Grado del materiale, personalizzazioni), "Riponi", "Rimuovi".
- **Difesa**: "Equipaggia armatura" / "Equipaggia scudo" (browser equipaggiamento con tab Armatura/Scudo/Equipaggiamento, "Aggiungi gratis"; l'armatura si equipaggia da sola), "Alzare lo Scudo", PF scudo.
- **Equipaggiamento**: "+ Aggiungi equip." → browser → "+ Crea oggetto personalizzato" (form senza aria-label: usa `locator('input[type=text]').first()` ecc.; contiene la sezione **Pergamena personalizzata** con ricerca incantesimo a dropdown custom: digita e clicca la voce "Nome (rango)"). Sezioni Indossato/Pronto/Riposto; il primo checkbox del form è "L'oggetto è un contenitore", NON "Investibile".
- **+Bonus**: tab Preimpostazioni / Bonus personalizzato / Libreria (n) / Effetti. "Salva come modello" mette il buff in Libreria; "Applica" lo attiva. Le card effetto attive (`.active-effect-card`) hanno una X (`aria-label="Rimuovi effetto"`).
- **Effetti situazionali**: pannello `.situational-header` (aria-expanded), checkbox dentro `.situational-group`.
- **Incantesimi**: tab Incantesimi → "+ Aggiungi incantesimo" → cerca → "+ Impara incantesimo" (Mago: va in knownSpells) o "+ Prepara". Incantesimi innati: sottosezione "Incantesimi innati". Figlio "SCEGLI UN INCANTESIMO": gli incantesimi sono `<button>`, conferma con "Accetta".
- **Pet/Compagni**: la tab compare **solo** se classe, talento o archetipo la prevedono (compagno, famiglio, eidolon): su un PG senza compagno non è un difetto. Esempio: Ranger L1 con talento "Animal Companion", poi "+ Aggiungi famiglio" → "Compagno animale" → nome + voce → "Aggiungi".
- **Aggiungere materiale a un'arma**: icona title "Opzioni arma" → select materiale + "Grado del materiale" → "Salva senza pagare".

## Mobile (375x812, `launch({mobile:true})` o `start({mobile:true})`)
- Righe di creazione: `button.mobile-build-choice` (`mclick`/`mrow`/`mpick`); tab in alto: `mtab(page,'Creazione'|'Incantesimi'|...)`.
- Da `/characters` > "Nuovo personaggio" la scheda esiste solo dopo la prima scelta: salva l'id DOPO aver scelto la stirpe. `/sheet/<id>` di una scheda nuova mai modificata non esiste.
- Footer dei modali: Annulla/Seleziona/Accetta devono restare in vista (`visibleButtons`). Sottotab incantesimi: `.subtab-btn` (overflow-x auto). `overflow(page)` confronta `scrollWidth` con `innerWidth`.
- Lignaggio "Ninfa Naiade", non "Naiade". Le armature si indossano dal picker in Difesa, non dall'inventario.

## Trappole
- Dev mode: il primo caricamento di ogni pagina è lento. Usa `waitForFunction`, non timeout fissi corti.
- `getByText` con `exact` può trovare più nodi (anche il valore già selezionato in scheda): per le liste dei modal usa `.last()` e verifica che il modal sia aperto.
- `Escape` chiude i modal ma NON salva (Opzioni arma: premere "Salva senza pagare" per applicare).
- Un modal aperto blocca i click sul resto ("intercepts pointer events"): chiudilo prima.
- Lo stato del PG è in `localStorage['pf2e-characters']` (array; `equipment[]`, `feats[]`, …). Il pack custom ha una sua chiave (`Object.keys(localStorage)`). Il localStorage è **per origine**: cambiando porta il profilo è vuoto.
- Editor pack: aria-label italiani; checkbox e select spesso senza aria-label (usa `getByLabel('Arcana')`). Un incantesimo con "Infligge danni" vuole `Dadi` (es. 3d6) o "Salva" resta disabilitato.
- **Seminare un PG** quando l'interfaccia non è l'oggetto del test: `page.evaluate(c => localStorage.setItem('pf2e-characters', JSON.stringify([c])), json)` partendo da un export reale (Menu → esporta) o da un PG creato dall'interfaccia; poi `sheet(page, id)`.
- Un solo Chromium alla volta e una porta per sessione.
- **Tiri in sessione a pannello nascosto** (giro K): con il browser del pannello nascosto la pagina gira a ~10 fps e i dadi 3D atterrano dopo 5-6 s; il tiro arriva al registro del GM solo ad atterraggio avvenuto (`createPendingRollTracker`, ripiego di 45 s dopo il lancio; un tiro nuovo pubblica quelli in attesa). Aspetta almeno 15 s prima di controllare il registro e non ricaricare la pagina subito dopo un tiro (i tiri in attesa stanno in memoria e si perdono). Se non puoi aspettare, dichiara la riga «non verificato».
- **QA con login: una fixture il cui `id` è già stato cancellato nel cloud sparisce al primo aperto** (comportamento voluto di `syncWithCloud`, `firebaseSync.ts`: una «tombstone» (documento di cancellazione) nel cloud toglie la copia locale se non è stata modificata DOPO la cancellazione; le fixture hanno `updatedAt` fisso, quindi cadono; con `updatedAt` più recente la copia viene invece caricata e resuscita sul cloud). Sintomo: la scheda seminata dà «404 Personaggio non trovato» e il PG non è più in `pf2e-characters` (successo con Q01 e Q10 dopo il giro m6c). Rimedio: seminare con un `id` NUOVO (ricopia in memoria con `c.id = 'qa0<sigla>…'`, nome diverso) e annotare nel report i PG di prova creati, che l'account sincronizza.

## Personaggi pronti (`scripts/qa/fixtures/`)
Invece di ricreare ogni volta un PG dall'interfaccia, si semina un export JSON in `localStorage['pf2e-characters']` con `seed(page, file)` di `lib.mjs` (dopo `ready(page)`; ritorna gli id, poi `sheet(page, id)`). Una riga per fixture:

| File | Personaggio |
|---|---|
| `utente-taren-voss-kineticist-L5.json` | Dato dall'utente per i test. Kineticist (aria, cancello singolo) Silfide L5 con piano fino al 20: Archetipo Gratuito (Erborista, poi Canaglia), giunzioni, Gate Attenuator, formule alchemiche, zaino con contenuto. |
| `utente-test1-investigator-L5.json` | Dato dall'utente per i test. Investigatore (Esoterica) L5 con piano fino al 20: Palatine Detective, Eldritch Archer, Multitalented → Wizard Dedication, Scrollmaster, Ritualist, incantesimi innati da Esoterica, arco con caratteristica d'attacco Int. |
| `A-guerriero-hardlight-buckler-L6.json` | Guerriero L6 con Brocchiere di Luce Solida (barriera attivabile, scudo temporaneo). |
| `A-guerriero-rune-incorporate-L5.json` | Guerriero L5 con armi, armatura e scudo specifici a rune incorporate (Mazza Rosso Sangue, Callooh Callay, Aerekostes, Giacca del Posatoio, Scudo di Drago). |
| `A-guerriero-unicorn-rider-L2.json` | Guerriero L2 con Unicorn Rider (tab Compagni, unicorno). |
| `B-mago-custom-pack.json` | Mago L1 con incantesimo, arma e materiale custom; il PG porta il `customPack` incorporato (l'import lo ripristina). |
| `C-mago-incantesimo-custom.json` | Mago con incantesimo custom, per le prove a 375px. |
| `C-ranger-compagno-custom.json` | Ranger con compagno custom, per le prove a 375px. |
| `Cbis-elfo-veggente-guerriero.json` | Guerriero Elfo Veggente L1: incantesimo innato da retaggio (Individuazione del Magico) nella sottotab "Incantesimi innati". |
| `Cbis-goblin-dokkaebi-mago-innato.json` | Mago Goblin Dokkaebi L1: innato da retaggio su un incantatore (striscia statistiche degli innati). |
| `Cbis-guerriero-buckler-pulito.json` | Guerriero con Brocchiere di Luce Solida mai attivato (barriera a PF pieni). |
| `D-evocatore-eidolon-L5.json` | Evocatore L5 con eidolon Bestia ("Zephyr"): pannello Compagni/eidolon, desktop e mobile. |
| `D-strega-famiglio-L5.json` | Fattucchiere L5 (patrono La Filatrice) con famiglio ("Mimì"): pannello del famiglio, desktop e mobile. |
| `E-cineta-weapon-infusion-L5.json` | Cineta Aria L5 (FOR +2) con Weapon Infusion: varianti sulle card di Elemental Blast, desktop e mobile (tab Attacco). |
| `E-cineta-senza-weapon-infusion-L5.json` | Lo stesso Cineta senza il talento: nessun controllo di infusione sulle card. |
| `F-guerriero-monk-dedication-L16.json` | Guerriero L16 con Monk Dedication (L2) e Basic Kata (L4): scelta del talento concesso dalle "Advanced <X>" multiclasse e tetto di metà livello dello slot. |
| `G-bardo-composizioni-L5.json` | Bardo (Enigmatica) L5 per la QA fase 7 (P1, P4). «Le mie offerte» elenca: Inno di Coraggio (focus, dal L1), Inno di Raduno (talento al L4, rango imposto 3 a L5) e Benedire (repertorio). A L3 Inno di Raduno sparisce (talento L4). Nessuna offerta attiva: si offre dall'interfaccia. |
| `G-chierico-L5.json` | Chierico (Clericale) L5 con Protezione preparata (P5). Offribile da L5 (grado minimo 3 = ceil(livello/2)); a L3-L4 non compare (abbassando il livello). |
| `G-campione-aura-L14.json` | Campione (Giustizia) L14 con tre aure offerte per default (P6): Aura di Vita, Aura di Rettitudine (entrambe talenti di livello 14, quindi niente L3: i dati le mettono a 14) e Aura del Maresciallo (Marshal Dedication L2). A L13 restano solo quella del Maresciallo; a L2 pure. |
| `G-cineta-scudi-frantumati-L12.json` | Cineticista (Aria) L12, derivata da `E-cineta-senza-weapon-infusion-L5`, con Scudi Frantumati (talento di livello 12) (P7). Offribile da L12, non a L11. |
| `stampa-molte-righe-L5.json` | PG L5 con molte armi e Sapienze per la stampa (`PRINT_MODE=route` di `print-pdf.mjs`): deve comparire «+N altri» nei riquadri pieni, nessun testo tagliato in silenzio (stampa L3a). |
| `stampa-biografia-azioni-L5.json` | PG L5 con biografia, divinità, note, alleati/nemici/organizzazioni e molte azioni per le pagine 2-3 della stampa (`PRINT_MODE=route`): tabella 20 livelli, inventario con Ingombro, azioni con simboli e «+N altri», nessuna pagina vuota (stampa L3b). |
| `qf/QF-guerriero-L5.json` | Guerriero Umano 5 del [QA-FISSO](QA-FISSO.md) (Cotta di Maglia, Scudo d'Acciaio, Spada d'Arme), creato dalla UI; in sottocartella perché la radice entra nella foto del danno. |
| `G-necromante-aura-ectoplasmatica-L18.json` | Necromante L18 con Aura Ectoplasmatica (talento di livello 18) (P7). Offribile a L18, non a L17. |
| `C-pack-custom-localstorage.json` | NON è un PG: contenuto del Custom Pack da scrivere nella sua chiave di `localStorage` prima di seminare i due PG `C-*`. |
| `Q01…Q07` | Lista QA «Seguiti finali 2», sessione A (armi e combattimento): Guerriero L12 arsenale, Guerriero L14 con Cavalcatura da Giostra, Guerriero L12 con Dinamo Sterling, Barbaro L18, Monaco L14, Canaglia L16, Campione L16. |
| `Q08`, `Q09`, `Q15…Q20` | Sessione C (classi, forme, gittata): Cinetista L14 con Body of Air + Breastplate +1 e Automa L17, Animista, Druido, Alchimista, Inventore, Ranger, Spadaccino, Investigatore, Esemplare. |
| `Q10…Q14`, `Q23a/b` | Sessione B (incantatori): Mago L20 (Spell Mastery, Evoca preparati), Stregone (Magia del Sangue), Bardo, Chierico, Fattucchiere, Guerrieri con incantesimi da talenti. |
| `Q21*`, `Q22*` | Classi minori (Comandante, Taumaturgo, Oracolo, Psichico) e stirpi (Ratfolk, Goblin, Ghoul, Nano, Elfo Antico, Umano Versatile, Draghetto, Minotauro, Tengu, Lucertoloide, Coboldo, Nagaji, Hobgoblin, Werecreature/Ghost). |
| `Q02b`, `Q08b`, `Q10k…n`, `Q10o…s`, `Q11b`, `Q13c`, `Q14b`, `Q17c/d`, `Q18b/c`, `Q19c/d`, `Q30b`, `QLV-13…17`, `QID-*-slug` | Fixture nuove del lotto K (colpi concessi dalle stirpi, innato, Segreto Spirituale, Inventore L20, Finalizzatori, Furto addestrato, tab Talenti dei modali, copie slug): elenco in [fixtures/README.md](../scripts/qa/fixtures/README.md). |
| `QFA-*`, `QLV-*`, `QID-*`, `QU-*` | Famiglie della lista QA: talenti nello slot d'archetipo con Archetipo Gratuito SPENTO, talenti sopra il livello della scheda (inattivi così come salvati), salvati con l'`_id` Foundry, Guerriero L3 senza talenti per la UI generale. |

Elenco completo, righe della lista QA coperte e limiti: [fixtures/README.md](../scripts/qa/fixtures/README.md), sezione «Fixture Q», e `docs/report/sf2-qa-fixture.md`.

**Rigenerare le fixture Q.** Sono generate da specifiche (`src/utils/__fixtures__/qaFixture*.ts`) e controllate da `src/utils/qaFixtures.test.ts`: il file salvato deve essere identico a quello rigenerato (un PG seminato non viene ricalcolato all'apertura). Dopo un cambio del ricalcolo o dei dati che sposta un numero, o di una specifica, il test diventa rosso: rigenera con `QA_FIXTURES_WRITE=1 npx vitest run src/utils/qaFixtures.test.ts` e committa i file cambiati. Non modificare a mano i `Q*.json`.

Per aggiungerne una: Menu → "Esporta come JSON" da un PG di prova, salva in `fixtures/` e aggiungi qui la riga (vedi `fixtures/README.md`). Non copiare altri PG dell'utente senza che li dia lui.

### Varianti derivate da una ricetta (`derive-fixture.mjs`)
Per ottenere una variante di un fixture (livello, ascendenza, talenti) non scrivere script `mk*.cjs` a mano: `node scripts/qa/derive-fixture.mjs scripts/qa/fixtures/recipes/<ricetta>.json` legge il fixture `base` e scrive `out` in `fixtures/`. Ricetta: `{ "base", "out", "set": { "level": 8, "a.b.c": ... } (percorsi puntati, creano gli oggetti mancanti), "addFeats": [{ featId, level, source?, slotType?, choices?, choiceMap?, ... }], "removeFeats": [featId] }`. L'`id` derivato è `<id base>-<out>` (distinto dalla base, salvo `set.id`); `featId` è lo slug. Esempi in `fixtures/recipes/`: `taren-L8`, `automa-L10` (Automa, senza Swift, con Arcane Propulsion e Fledgling Flight), `shadow-L18` (Fly on Shadowed Wings), tutti da `utente-taren-voss-kineticist-L5.json`. Logica testata in `src/utils/deriveFixture.test.ts`.
Un PG seminato NON è ricalcolato all'apertura: se la variante cambia ascendenza, talenti o livello e i valori derivati (velocità, sensi, CA) non tornano, dopo `sheet(page, id)` fai − / + di livello per forzare `recalculateCharacter()`. I fixture derivati non sono stati provati nel browser dall'autore dello strumento.

## Script in `scripts/qa/examples/`
Si lanciano come da "Preparazione", punto 6; quelli che servono dati preesistenti lo dichiarano nell'intestazione.

| Script | Cosa fa |
|---|---|
| `aggiungi-pet-custom.mjs` | Aggiunge alla scheda il pet custom "Compagno di Prova" (tab Compagni). |
| `anc-8.7.0.mjs` | Ispeziona stirpe + retaggio (modali, dati salvati, tab, picker talenti di stirpe); `node anc-8.7.0.mjs "<Stirpe>" "<Retaggio>" <chiave> [mobile]`. |
| `crea-contenuti-pack.mjs` | Crea nel Custom Pack un contenuto per tipo: retaggio, special, retroscena, incantesimo, pet, ascendenza, classe, arma, armatura, scudo. |
| `crea-incantesimo-pack.mjs` | Crea l'incantesimo custom "Fuoco di Prova" con danni (3d6). |
| `crea-mago.mjs` | Crea un Mago L1 dall'interfaccia e guarda la tab Incantesimi. |
| `crea-materiale.mjs` | Crea il materiale custom "Test-Alloy" (gradi, effetti, attivazione) nel profilo di default. |
| `crea-materiale-p1.mjs` | Come `crea-materiale.mjs` ma nel profilo `p1`. |
| `esporta-pack.mjs` | Esporta il Custom Pack in `dl/custom-pack.json` e ne riassume il contenuto. |
| `fixture-livello-modale.mjs` | Apre una fixture Q a 1440 (o mobile) con il giro − / +, apre il modale di classe, legge tab e pannello situazionale senza screenshot e fa il diff a livello −1 (usa le funzioni del lotto K). |
| `impara-incantesimo.mjs` | Fa imparare al Mago l'incantesimo custom "Fuoco di Prova". |
| `importa-pack-profilo-pulito.mjs` | Importa `dl/custom-pack.json` in un profilo pulito, due volte (verifica merge/duplicati). |
| `importa-personaggio-json.mjs` | Importa tre PG da `dl/char-*.json` col Menu → "Importa da JSON". |
| `livelli-talento.mjs` | Round trip di livello 1→3→1→3 con un talento generale custom: la CA deve seguire (invariante builder). |
| `materiale-arma-ufficiale.mjs` | Aggiunge una Spada lunga ufficiale, le applica il materiale custom e guarda il dettaglio in inventario. |
| `materiale-su-arma.mjs` | Applica materiale e grado custom a un'arma e legge i campi salvati. |
| `mobile-pack-metriche.mjs` | Misura overflow e visibilità dei pulsanti del Custom Pack su 375 px, tab per tab e editor per editor. |
| `mobile-slot-modal.mjs` | Misura il modal "Custom: incrementi / slot" su 375 px (richiede `QA_SHEET_ID`). |
| `repro-D1-retaggio-doppio.mjs` | Riproduce la chiave React duplicata di un retaggio custom nel picker retaggi. |
| `salvataggio-vecchio.mjs` | Toglie dai PG esportati i campi recenti per simulare un salvataggio vecchio e verifica migrazione e apertura. |
| `slot-caratteristica-abilita.mjs` | Incrementi di caratteristica/abilità extra dal Menu e verifica su livelli 2/1/3. |
| `slot-talento-extra.mjs` | Riempie gli slot talento "Custom" extra (generale, classe, stirpe, abilità). |
| `stato-personaggi-confronto.mjs` | Legge lo stato di più PG in `dl/state-<profilo>.json` per confrontare due versioni (richiede `QA_IDS`). |

## Scatti prima/dopo (modifiche di aspetto)
Chi tocca CSS o layout fotografa le schermate principali **prima** e **dopo** e legge le differenze, senza conoscere Playwright. Script: [scripts/qa/scatti.mjs](../scripts/qa/scatti.mjs).

**Installazione (una volta)**: come in "Preparazione", ma con anche `pngjs` (lettura dei PNG; non è nel repo):
```bash
cd "<scratchpad>/qa" && npm init -y && npm i playwright@1.64.1 pngjs@7.0.0
```
Dev server su una porta propria (vedi "Preparazione", punto 5). Poi, dalla radice del repo:
```bash
export QA_PORT=5181 QA_PLAYWRIGHT_DIR="<scratchpad>/qa"   # QA_OUT_DIR opzionale (default: <tmp>/pf2e-scatti, fuori dal repo)
node scripts/qa/scatti.mjs salva --nome prima              # prima di toccare i CSS
# ... modifica ...
node scripts/qa/scatti.mjs salva --nome dopo
node scripts/qa/scatti.mjs confronta --da prima --a dopo
```
Opzioni: `--solo difesa,riposo` (filtra le schermate; l'elenco è in cima allo script), `--vp desktop|mobile` (solo `salva`).

**Cosa fotografa** (a 1440x900 e 375x812, PG seminati da `fixtures/`, lingua IT): home, elenco personaggi, schede Difesa / Attacchi / Incantesimi / Talenti / Equipaggiamento, selettore talenti aperto, dettaglio oggetto, dialogo Riposo, `/browse/equipment`. Sul mobile "Attacchi" = tab ATTACCO e il Riposo si apre dalla tab Difesa.

**Come leggere l'esito** (`confronta`, una riga per schermata e larghezza):
- `uguale`: nessun pixel cambiato oltre la soglia.
- `DIVERSA x% pixel`: le differenze sono in rosso in `<QA_OUT_DIR>/diff_<da>_<a>/<schermata>@<larghezza>.png` (sfondo = scatto "dopo" attenuato). Apri l'immagine e controlla che siano solo le zone che volevi cambiare; il resto è una regressione.
- `OVERFLOW ORIZZONTALE: …`: `scrollWidth > clientWidth` del documento, oppure elementi visibili che escono dalla finestra (non contenuti in un ancestor con overflow-x); l'elenco indica i primi elementi. Lo stesso controllo è stampato anche da `salva`. "(già presente prima)" = non causato dalla tua modifica.
- Exit code 1 se c'è almeno una differenza o un nuovo overflow, 0 se tutto uguale.

**Limiti noti**: si fotografa solo la finestra (non la pagina scorrevole intera né lo scroll interno dei pannelli); dadi 3D (canvas) nascosti e animazioni/transizioni disattivate; stati di hover/focus, tooltip, modali non in elenco, altre classi/fixture e il tema chiaro/scuro non sono coperti; se un'altra sessione modifica `src/` tra i due scatti le differenze includono anche il suo lavoro. Una schermata non applicabile in un viewport (elemento non trovato) viene saltata con un messaggio. Gli scatti sono dipendenti dal sistema (font/rendering): confronta solo scatti fatti sulla stessa macchina.

## Confronto HTML tra due basi (`scripts/qa/confronta-html.mjs`)
Per dimostrare «il markup è invariato» (o vedere ESATTAMENTE quali righe cambiano) senza scatti: cattura l'`outerHTML` ripulito dei pannelli su una base A e su una base B (due porte o due URL, per esempio il dev server prima e dopo la modifica, o `main` e il branch) e stampa le differenze, righe aggiunte e tolte, più il testo leggibile. Sta sopra `lib.mjs` (`launch`, `ready`, `seed`).

**Ricetta**: due dev server (una porta per base; NON fermare né riavviare quelli di un'altra sessione), poi, da una cartella nello scratchpad:
```bash
export QA_PLAYWRIGHT_DIR="<scratchpad>/qa"
cd <scratchpad>/confronto   # MAI dalla radice del repo: profilo, console.log e --out finiscono nella cartella corrente (da dentro il repo lo script esce con codice 2)
node <repo>/scripts/qa/confronta-html.mjs --a http://localhost:5181 --b http://localhost:5182 \
     --fixture Q01-guerriero-arsenale-L12 --tab Difesa --sel ".character-tab,.defense-panel" --width 1440 --out confronto.md
```
- `--fixture`: si semina in entrambe le basi e si apre `/sheet/<id>` (senza, `--path /characters` o altro). `--tab`: testo del tab della scheda (solo desktop; su mobile scegli i selettori). `--width 375` = mobile. `--lang it|en`.
- Selettori: `--sel "a,b"` oppure `--sel-file elenco.json` (array di stringhe o di `{ "nome": "Difesa", "selettore": ".defense-panel", "tab": "Difesa" }`: un tab diverso per voce).
- Scarto automatico degli instabili: attributo `style` (`--tieni-stile` lo conserva), id generati (React/Radix/uuid/numeri lunghi) e i riferimenti `aria-*`/`for` che li usano, `data-radix-*`, classi riordinate in ordine alfabetico; altri attributi con `--ignora-attr data-x,data-y`. Canvas dei dadi, `script` e `style` esclusi.
- Uscita: a video, oppure `--out file.md` (rapporto Markdown con blocchi `diff`, da allegare al report del QA) o `--out file.diff`. Exit 0 = tutto uguale, 1 = almeno un selettore diverso, 2 = uso o cattura sbagliati.

**Esempio di esito** (due server sullo stesso codice):
```
== body: markup e testo uguali (1590 righe)
ESITO: tutto uguale
```
Nel markup entrano anche `checked`, `value`, `selected` e `disabled` dei campi (`{checked=true}`), che React tiene nelle proprietà. Un testo visibile diverso conta come differenza anche a markup uguale (visibilità con `style` scartato). Con una differenza: `== .defense-panel: DIVERSO, 3 righe di markup`, poi «-- testo leggibile» (`- CA 25` / `+ CA 26`) e «-- markup» (le righe tolte `-` e aggiunte `+`, indentate come l'albero DOM).

**Limiti**: confronta il DOM dopo 1,5 s dall'apertura (stati con attese più lunghe o interazioni vanno prima portati in quello stato con uno script tuo, poi catturati con `pulisciInPagina`, esportata dallo script); un selettore assente in entrambe le basi è segnalato ma non conta come differenza; le due basi devono servire lo stesso dataset, altrimenti le differenze sono di dati.

## Lingua nel DOM
Controllo automatico dell'**italiano a schermo** (K1a di [audit/ANALISI-BUCHI-AUDIT-2.md](audit/ANALISI-BUCHI-AUDIT-2.md)): il dizionario `it.ts` è pulito, l'inglese arriva da etichette composte a runtime, contenuti senza traduzione e titoli dei dadi, che si vedono solo nel DOM. Script: [scripts/qa/lingua.mjs](../scripts/qa/lingua.mjs); regole in `lingua-regole.mjs`; eccezioni in `lingua-whitelist.json`; baseline in [audit/lingua-baseline.json](audit/lingua-baseline.json).

**Installazione**: come per gli scatti (Playwright in una cartella esterna, dev server su una porta propria). Poi, dalla radice del repo:
```bash
export QA_PORT=5181 QA_PLAYWRIGHT_DIR="<scratchpad>/qa"      # QA_OUT_DIR opzionale (default: <tmp>/pf2e-lingua)
npm run qa:lingua                                            # controlla (desktop 1440x900); exit 1 se c'è una violazione nuova
npm run qa:lingua -- --vp mobile                             # stesso controllo a 375x812
npm run qa:lingua -- --solo difesa,modale-strega             # solo alcune schermate
npm run qa:lingua -- aggiorna-baseline [--solo ...] [--vp ...]   # dopo aver corretto stringhe (o accettato una voce): riscrive le schermate eseguite
```
Il primo giro a dev server freddo dura alcuni minuti; a caldo ~3 min per le 14 schermate.

**Schermate**: quelle di `scatti.mjs` (la lista è duplicata nello script: tenere allineate a mano; `scatti.mjs` esegue codice all'import e non è riutilizzabile) più i modali di classe Evocatore, Necromante, Cineticista, Fattucchiere (aperti dal nome della classe nell'intestazione, scorrendo tutte le tab del modale). PG seminati dalle fixture `D-evocatore…`, `H-necromante…`, `E-cineta-weapon-infusion…`, `D-strega…`.

**Cosa raccoglie**: ogni nodo di testo visibile (diviso per riga e per frase) e gli attributi `title`, `aria-label`, `placeholder`, `alt`, il testo delle `option` dei select e il `value` dei pulsanti; per i modali solo l'ultimo `.modal-overlay`. L'elenco completo con selettore sta in `<QA_OUT_DIR>/lingua/<desktop|mobile>.json` (`conteggio` = stringhe raccolte, `uniche` = testi distinti).

**Regole** (`lingua-regole.mjs`):
- `inglese-funzionale`: parole funzionali inglesi (the, of, with, your, you, and, for, is, can, …; le parole TUTTE MAIUSCOLE come `FOR` sono abbreviazioni italiane e si saltano; le parole deboli come to/or/by contano solo insieme a una forte).
- `sigla-inglese`: sigle e termini d'interfaccia inglesi (HP, AC, DC, STR, gp, Lv, Level, Rank, Bulk, Spell, Feat, Damage, …), parola intera e con maiuscole significative.
- `grezzo`: pattern non risolti (`@UUID`, `[[…]]`, `{…}`, chiavi i18n tipo `sheet.classMechanics`, `PF2E.…`, `customPack:`, `Perform:`, `undefined`, `[object Object]`, tag HTML).
- **Whitelist** (`lingua-whitelist.json`, ogni voce col `motivo`): `stringhe` (coincidenza intera), `parole` (ignorate ovunque, case-sensitive; es. marchi e "Punti Focus"), `schemi` (regex tolte dal testo prima dell'analisi; es. `For +1` = Forza). Aggiungi una voce solo per nomi propri, marchi o termini italiani ufficiali: un'etichetta che è un errore va corretta nel codice, non in whitelist.

**Ratchet**: la baseline elenca, per schermata (`nome@1440` / `nome@375`), le violazioni oggi presenti (bug candidati). `controlla` esce con 1 se compare una voce che non c'è in baseline o se una schermata non si apre; le voci scomparse sono segnalate ("risolte") e si tolgono con `aggiorna-baseline`. La chiave di una voce è `regola + testo` (il selettore è solo informativo). A parità di app, due esecuzioni stampano lo stesso esito.

**Come provare il rosso** (non committare): in `DefensePanel.tsx` anteponi `HP: ` al titolo `{t('defense.resistances') …}` e lancia `npm run qa:lingua -- --solo difesa`: esce con 1 e stampa `NUOVA [sigla-inglese] "HP: …" … @ <selettore>`. Poi `git checkout src/components/desktop/DefensePanel.tsx`.

**Limiti**: copre solo le schermate in elenco (non i modali di tutte le altre classi, né gli stati con hover/tooltip se non sono attributi); non vede l'inglese "plausibile" (nomi di contenuti di gioco non tradotti che non contengono parole funzionali, es. "Fire Shield"); i testi dei dadi 3D (canvas) non sono nel DOM; i titoli della finestra dadi compaiono solo se la finestra è aperta (non lo è in nessuna schermata).

## Controlli di layout (assoluti, `scripts/qa/layout.mjs`)

Gli scatti prima/dopo confrontano due stati; questo controllo cerca difetti in assoluto, per ogni schermata e viewport: testo tagliato (`taglio`), testo che esce dal suo box (`testo-fuori-box`), testo troncato con "…" (`ellissi`), sovrapposizioni tra fratelli, bersagli touch < 24 px, testo < 11 px, contrasto testo/sfondo, overflow orizzontale del documento e schede che restano vuote (`schermata-vuota`). Viewport: 1440, 1280, 1024, 768, 375, 360 (a 768 il layout è desktop ma il dispositivo è touch).

Prerequisiti: come gli scatti (dev server su una porta tua, `QA_PORT`; Playwright in una cartella esterna, `QA_PLAYWRIGHT_DIR`).

    node scripts/qa/layout.mjs                       # 20 schermate × 6 viewport (~35 min a caldo; da lanciare in background)
    node scripts/qa/layout.mjs --solo difesa,classe-fighter --vp 1024,mobile
    node scripts/qa/layout.mjs --tutte-classi        # aggiunge i modali delle altre 21 classi
    npm run qa:layout -- --solo impulsi --vp desktop

Il risultato (meno la whitelist) si confronta con `docs/audit/layout-baseline.json`: esce con 1 se compare una voce nuova (`schermata@larghezza|tipo|elemento`) o una voce ha più elementi di prima; stampa anche le voci risolte o ridotte. Il report completo è in `<QA_OUT_DIR>/layout-report/layout.md` (e `layout.json`).

- Quando: prima di chiudere ogni lotto che tocca CSS/layout, e a fine fase. Con `--solo` e `--vp` si controllano solo le schermate toccate (il confronto riguarda solo quelle).
- Una voce nuova va corretta; se è voluta, si aggiunge a `scripts/qa/layout-whitelist.json` con `tipo`, `sel` (regex sull'etichetta dell'elemento), `schermata` (regex, facoltativa) e un `motivo` di almeno 10 caratteri. Il baseline NON è una whitelist: si abbassa quando un difetto viene corretto con `--abbassa` (toglie/abbassa solo le voci migliorate) e si alza solo con `--aggiorna` (schermate eseguite), motivandolo nel commit.
- `--senza-baseline` stampa solo la sintesi; `QA_CSS_EXTRA="<css>"` inietta CSS in ogni pagina (prova che un difetto verrebbe visto: es. `.impulse-secondary-roll{flex:0 0 85px!important;width:85px!important;white-space:nowrap!important;overflow:hidden!important}` sulla schermata `impulsi-tiri-a-parte`).
- Le schermate stanno in `scripts/qa/layout-schermate.mjs` (condiviso con `scatti.mjs`): per aggiungerne una, una riga con `fix`/`tab`/`apri` e, per un modale, `scope`. `scatti.mjs` accetta ora `--vp 1024,1280,360,768|tutti` e `--tutte-classi`.
- Falsi positivi noti: i bersagli piccoli sulle icone e le ellissi volute vanno in whitelist per classe CSS; il contrasto non è calcolato su gradienti o immagini di sfondo.

## Lingua e layout in un comando (`npm run qa:lingua-layout`)

**Da lanciare prima di ogni deploy** finché la CI di GitHub è ferma. A differenza dei due controlli qui sopra non vuole un dev server già avviato: fa tutto da sé.

```bash
QA_PLAYWRIGHT_DIR="<cartella con node_modules/playwright>" npm run qa:lingua-layout
npm run qa:lingua-layout -- --solo incantesimi,gm-combattimento   # solo alcune schermate (il confronto riguarda solo quelle)
npm run qa:lingua-layout -- --vp 375                              # solo una larghezza
npm run qa:lingua-layout -- --elenco                              # schermate e componenti coperti
```

Senza `QA_PLAYWRIGHT_DIR` cerca Playwright in `~/.pf2e-qa`, dove si installa **una volta sola** (`~` = cartella utente; `npm init` lì non funziona, il nome comincia con un punto):

```powershell
npm install --prefix "$HOME\.pf2e-qa" playwright@1.64.1
```

**È un comando pesante:** il giro intero dura circa 30 minuti con le tre larghezze insieme (1784 s il 2026-12-29, build e «avvisi» compresi; una schermata con `--solo` circa un minuto), tiene tre Chromium aperti (`--paralleli 2` o `1` per un PC carico) e fa una build di produzione: mai insieme a vitest, `tsc` o a un'altra build.

Passi: build di produzione in una cartella temporanea (**mai `dist/`**) → `vite preview` su una porta libera (mai 5173, 5181, 5182) → 1440×900 e 375×812 in italiano, più 768×1024 per le schermate principali, **in parallelo** (un Chromium per larghezza; dentro una larghezza le schermate vanno in fila) → confronto con l'elenco noto → riassunto in `<tmp>/pf2e-lingua-layout/<albero>/report/riassunto.md` (con le schermate di ciò che è nuovo in `nuove/` e di ciò che non si apre in `non-aperte/`) → server chiuso. **Uscita 0** = niente di nuovo e tutto aperto; **1** = voci nuove o aumentate, una schermata che non si apre, un errore del giro; **2** = uso errato o ambiente non pronto.

- **Passo «avvisi»** (dopo le schermate; da solo `--solo avvisi`): alza l'avviso di 3 secondi, l'errore di salvataggio e quello dei contenuti non caricati con finestre aperte, in fondo alla scheda e alle pagine, e controlla che nessun comando resti coperto. 320 casi: IT ed EN a 375×812, 375×667, 768×1024, 1440×900. Un caso coperto è una voce `avviso-copre` dello stesso elenco noto; una finestra che non si apre è rossa. La sola build di QA espone in `window.__qaAvvisi` le funzioni che alzano gli avvisi (`ambiente-qa.mjs`). Codice: `avvisi.mjs`, `avvisi-matrice.mjs`. Allunga il giro di circa 10 minuti (da solo 665 s, build compresa; 2026-12-11).
- **Controlli di layout:** scorrimento orizzontale, testo o contenuto tagliato (anche in verticale), comandi fuori schermo senza modo di raggiungerli, pulsanti sovrapposti, a 375 bersagli di tocco sotto 44 px (conta l'area allargata con `::after`), parole spezzate su due righe, errori della pagina, avviso di errore al posto della schermata, scheda vuota. Codice: `lingua-layout-controlli.mjs` (nuovi) più `layout-controlli.mjs` (tagli). **Lingua:** le regole di `lingua-regole.mjs` con la sua whitelist, su testo e attributi di ogni schermata; nelle finestre di classe e d'archetipo si scorrono tutte le schede.
- **Il messaggio nomina il colpevole:** la riga o il pulsante che esce, col suo testo, e non solo il contenitore. Un pulsante senza parole («×») porta il testo della sua riga. Con più casi nella stessa voce se ne elencano fino a tre, separati da `;;`.
- **Scritte sovrapposte** (`testo-sovrapposto`, alta): due scritte stampate una sull'altra, misurate sulle lettere. Guarda tutto ciò che si raggiunge scorrendo, anche dentro i pannelli e le finestre. Non conta un riquadro con sfondo pieno sopra una lista che scorre (piè fissi, dettagli dei selettori). Non vede un'etichetta con sfondo pieno che copre un nome, una scritta sopra il valore di una casella, due righe che si toccano per meno di metà altezza; coppie con lo stesso testo e le stesse classi contano 1. La `sovrapposizione` di `layout.mjs`, che misura i contenitori, qui resta esclusa perché segnala proprio quelli.
- **Testo piccolo** (`testo-piccolo`, bassa): sotto 10,5 px, cioè ciò che a schermo è da 10 o meno. La stampa è esclusa: è impaginata in punti per l'A4.
- **Selettori sul telefono** (`righe-lista`): `selettore-*-filtri` apre talenti, incantesimi, equipaggiamento e armi a 375×812 con i filtri aperti, una voce scelta e il dettaglio aperto. Devono restare intere almeno **3 righe** (tutte, se la lista ne ha meno): è la misura per cui è scritto il CSS dei selettori («list keeps ~3 rows»), e basta a vedere la voce scelta con quella prima e quella dopo. Media con 1 o 2 righe, alta con nessuna. Fra le righe intere ci deve essere anche quella **scelta** (`voce-scelta`, media).
- **Schede sotto le finestre** (`pg-*`): ogni personaggio del catalogo aperto solo per una finestra ha anche la scheda Incantesimi (Difesa per chi non ha incantesimi: `SENZA_INCANTESIMI`). L'elenco si calcola dal catalogo.
- **A 768** (tablet, layout desktop) solo le schermate principali (`PRINCIPALI` in `lingua-layout-schermate.mjs`), senza la regola dei 44 px che vale sotto i 768. Un pannello che scorre in orizzontale non è un taglio (il contenuto si raggiunge), a nessuna larghezza: va guardato a occhio.
- **Prove dei controlli** (`lingua-layout-prove.mjs`): a ogni giro, prima delle schermate, ogni controllo deve vedere un difetto sintetico e tacere senza. Se una prova non torna il giro si ferma con uscita 1. Un controllo nuovo o cambiato vuole la sua prova.
- **Elenco noto** `docs/audit/lingua-layout-noti.json` (cricchetto): i difetti di oggi, con gravità. Voce nuova o `n` più alto = rosso. Difetto corretto: `--abbassa`. Difetto accettato: `--aggiorna --solo <schermate>`, dicendo il motivo nel commit (il campo `nota` di una voce resta). Non è la baseline di `layout.mjs` né quella di `lingua.mjs`, che restano per l'uso mirato.
- **Niente login e niente cloud:** nella build i sei moduli che parlano con Firebase sono sostituiti dagli involucri di `sessione-finta.mjs` (il comando esce con 2 se uno non è sostituito o se l'app ha rinominato una funzione ridefinita), e Chromium non risolve nessun nome esterno tranne i Google Fonts, che decidono le misure. Scenari: GM, GM senza sessione, giocatore in sessione; il bestiario di prova è `scripts/qa/gm/bestiario.json`. Orario fermo e memoria ripristinata prima di ogni schermata: l'ordine del giro non cambia il risultato.
- **Aggiungere una schermata:** una riga in `lingua-layout-schermate.mjs` con `apri`, `attendi` (obbligatorio per le schermate nuove: è la prova che si è aperta, non basta che il clic non dia errore), `scope` se è una finestra e `copre`; poi `--aggiorna --solo <nome>` e guarda lo screenshot di ciò che entra in elenco.
- `--senza-build` riusa l'ultima build: serve solo per lavorare sullo strumento, **non vede le modifiche al codice**.
- **Una sola build per i due comandi:** `--riusa-build` (anche in `qa:flussi`) usa la build dell'ultimo giro di QA dello stesso albero **solo se i sorgenti sono gli stessi**, altrimenti la rifà; a differenza di `--senza-build` si può usare per il giro prima del deploy. L'impronta (`impronta-build.mjs`) conta tutto il repo tranne `docs/`, `.claude/` e i `.md`, più `src/data/generated/`, i file `.env*` e le variabili `VITE_*`; non conta `node_modules` (dopo un `npm install` che non cambia `package-lock.json`, niente `--riusa-build`). Si lancia prima un comando, poi l'altro con l'opzione:
  ```powershell
  npm run qa:lingua-layout
  ```
  ```powershell
  npm run qa:flussi -- --riusa-build
  ```
- **In parallelo:** `--paralleli 1` rimette le larghezze in fila (da usare se un giro dà un rosso che da solo non si ripete: prima di crederci, si rilancia con `--solo`). L'ordine di righe, riassunto ed elenco è quello del giro in fila: le righe del 375 escono dopo quelle del 1440. **I due comandi restano uno alla volta**: il parallelo è dentro ciascun comando.
- **Build di produzione, non dev server: cosa NON vede.** `console.log`/`info`/`debug` e `debugger` sono tolti; `console.warn`/`error` restano ma non fanno fallire (solo nel `console.log` della cartella di lavoro). React è quello di produzione: `<StrictMode>` è nel codice ma non fa nulla, e non escono gli avvisi di React (chiavi doppie, `setState` nel render: `smoke:build -- --react-dev`). `devValidation` e `translationChecker` sono spenti (solo `import.meta.env.DEV`). Il service worker è bloccato (niente cache PWA né avvisi di aggiornamento). Gli errori contano solo come eccezioni non gestite (`pageerror`) o avviso di errore a schermo.
- **Interruzione:** il codice di uscita parte da 1 e diventa 0 solo alla fine del giro. SIGINT/SIGTERM/SIGHUP/SIGBREAK chiudono Chromium e server (uscita 130/143/129/149) senza toccare l'elenco noto. Attenzione se si tocca il comando: `vite preview` aggiunge un suo gestore su SIGTERM e sulla fine di stdin che esce con 0; vanno tolti dopo l'avvio dell'anteprima (`ascoltaSegnali`). `taskkill /F` non è intercettabile.

## Flussi interi (`npm run qa:flussi`)

I percorsi a più passi che finora faceva solo il QA nel browser (K14). **Da lanciare prima di un deploy**, dopo `qa:lingua-layout`.

```bash
QA_PLAYWRIGHT_DIR="<cartella con node_modules/playwright>" npm run qa:flussi
npm run qa:flussi -- --solo inventario,rune     # solo alcuni percorsi
npm run qa:flussi -- --vp 375                   # solo una larghezza
npm run qa:flussi -- --elenco                   # percorsi, larghezze e che cosa fanno
```

Ambiente, Playwright, porte, segnali e limiti della build di produzione sono quelli di `qa:lingua-layout` (codice comune: `scripts/qa/ambiente-qa.mjs`). Anche questo è un comando pesante (con 3 percorsi insieme circa 5 minuti nel modo normale e 6 con `AUDIT_FULL=1`; in fila circa 13 nel modo normale): mai insieme a vitest, `tsc`, build o `qa:lingua-layout`.

- **Percorsi** (`scripts/qa/flussi/`, ordine in `indice.mjs`): creazione e livelli, esporta/importa JSON, inventario, stati rari dell'inventario (`inventario-stati`: slot senza voce, «Togli», armature, barriera di Luce Solida), rune, riposo, Creatura Mutaforma, i suoi tipi e il Beastkin (`mutaforma-tipi`), tracker del GM, Esc al telefono nel riquadro PF (`gm-scorrimento`), Colpo con le spunte e registro della sessione. Ogni percorso parte da un profilo Chromium nuovo; l'orario non è fermo.
- **In parallelo:** al massimo 3 percorsi insieme (`--paralleli 1`, `2` o `3`; predefinito 3), ognuno col suo Chromium e un profilo nuovo. Nessun percorso va tenuto in serie: memoria del browser e sessione GM finta (`localStorage['qa-sessione']`) stanno nel profilo del percorso, l'anteprima serve solo file, i file scaricati vanno in cartelle diverse. Un percorso **nuovo** che scriva fuori dal browser (un file a nome fisso, il server) deve avere un nome suo per ogni percorso@larghezza. Tabella, riassunto ed elenco sono nell'ordine di `indice.mjs`; i secondi di un percorso salgono, perché gli altri girano insieme.
- **Due modi.** Normale e completo (`AUDIT_FULL=1`): nel completo `inventario-stati` gira anche a 375 e `mutaforma-tipi` apre tutti i nove tipi invece di tre. `--elenco` mostra le larghezze del modo in uso.
- **Casi per modo.** In un percorso `perModo: true` (oggi `mutaforma-tipi`) la voce dell'elenco ha `n: { normale, completa }`, e `--aggiorna` / `--abbassa` toccano solo il modo del giro: un modo assente vuol dire atteso zero. Negli altri percorsi `n` è un numero, uguale nei due modi. Quindi dopo un cambio o una correzione che riguarda un percorso `perModo`, `--aggiorna` o `--abbassa` vanno lanciati **nei due modi**. Le attese valutate devono essere le stesse nei due modi. Se un percorso **diventa** `perModo`, o non lo è più, le sue voci hanno la forma vecchia e il comando esce con 2: `--aggiorna` le converte da sé (numero → i due modi con lo stesso numero; il contrario → il numero del modo del giro, che poi il giro sostituisce con ciò che vede), anche quelle dei percorsi non lanciati. Poi, se il percorso è `perModo`, `--aggiorna` anche nell'altro modo. Il campo `soloCompleti` dell'elenco (i percorso@larghezza del solo giro completo) viene dalle definizioni (`vpsCompleti`) e lo legge `obsidian:esporta`; se è superato il giro è rosso. Le regole dell'elenco sono in `flussi/elenco.mjs`.
- **Due esiti diversi.** *Attesa non rispettata* = rilievo (`percorso@larghezza|passo|attesa`, `n` = casi che la violano): il percorso va avanti e il rilievo si confronta con l'elenco noto `docs/audit/flussi-noti.json`. *Passo che non si può fare* (comando sparito, attesa di Playwright scaduta, `pageerror`, avviso di errore a schermo) = percorso **interrotto**: uscita 1 sempre, non entra mai in elenco. Lo screenshot è in `<out>/interrotti/`.
- **Cricchetto esatto:** il giro è verde solo se il risultato è uguale all'elenco. Sono rossi anche un rilievo risolto o con meno casi (lo togli con `--abbassa`, che in quel caso esce con 0) e un numero di attese diverso da quello ricordato, in più o in meno (un controllo non si perde in silenzio): se lo cambi apposta, `--aggiorna --solo <percorso>` e motivo nel commit.
- **Da dove vengono le attese:** report del QA (`docs/report/qa-e1*.md`, `fix-qa-e1*.md`), registro dei bug e regole in AGENTS.md, **non** da ciò che l'app fa oggi. Se il giro è rosso per un'attesa sbagliata, correggi l'attesa e scrivi perché.
- **Sessione:** i percorsi del GM e del Colpo usano la sessione finta **scrivibile** (`mutabile: true` nello scenario): turni, iniziativa, condizioni, PF e tiri si salvano in `localStorage['qa-sessione']` con le funzioni pure dell'app. Senza quella bandiera la sessione finta resta in sola lettura (così la usa `qa:lingua-layout`). **Non si provano** la coda dei tiri, le scritture su Firestore, i documenti riservati al GM e le regole di sicurezza: per quelli serve il QA con il login.
- **Aggiungere un percorso:** un file con `nome`, `titolo`, `esegui(t)` (più `vps` se non gira alle due larghezze, `vpsCompleti` se nel modo completo ne ha di più, `perModo` se nel completo prova più casi) e una riga in `indice.mjs`. In `t`: `passo`, `attesa`/`vero`/`uguale`, `fixture`, `memoria`/`apri`, `pg`, `clic`, `tab`, `dialogoPrevisto`. Leggi lo stato dal salvataggio (per `instanceId`), il DOM per titoli, avvisi e focus. Niente numeri tirati a caso nelle attese: i dadi non si fissano, si confrontano fra loro.
- **Prova che il percorso vede il bug:** reintroduci il bug storico, lancia `--solo`, controlla l'uscita 1, togli la modifica e controlla `git diff -- src` vuoto.

## Smoke del build
Controllo automatico della build di **produzione** (non è QA a percorsi): `vite build`, `vite preview` su una porta libera, Chromium che apre `/`, `/characters`, `/browse` e `/sheet/<id>` di un PG seminato ([fixture A-guerriero-hardlight-buckler-L6](../scripts/qa/fixtures/)). Rosso (exit 1) se: pagina bianca, `pageerror` (es. TDZ "Cannot access 'x' before initialization", B263), `console.error`, risposta HTTP ≥ 400 sulla stessa origine, warning React "same key" / "Maximum update depth" / "setState durante il render". Serve a ciò che i test Vitest non vedono: l'ordine di inizializzazione dei moduli dopo il chunking di Rollup.
```bash
QA_PLAYWRIGHT_DIR="<scratchpad>/qa" npm run smoke:build              # build di produzione (~50 s)
QA_PLAYWRIGHT_DIR="<scratchpad>/qa" npm run smoke:build -- --react-dev   # stesso chunking ma React in sviluppo (~55 s)
```
- Playwright si installa fuori dal repo come in "Preparazione"; porta e preview sono gestiti dallo script (porta libera, `--port N` per forzarla), che a fine corsa chiude Chromium e termina il preview.
- `--skip-build` riusa `dist/`. `--react-dev` costruisce in `<tmp>/pf2e-smoke-dev` con `NODE_ENV=development`: **solo così** compaiono i warning di React sulle chiavi duplicate (B173/B242), perché il build di produzione non li emette. Lancia entrambe le varianti per il controllo completo. Gli altri warning di console sono note non fatali, raggruppate per forma.
- Errori attesi e innocui (risorse esterne offline) stanno in `IGNORED_CONSOLE` in cima allo script, ognuno con il motivo.
- Come provare il rosso (non committare): aggiungi in `src/main.tsx` `import { A } from './utils/zzProbeA'` con due file `zzProbeA.ts`/`zzProbeB.ts` che si importano a vicenda e usano il valore dell'altro all'inizializzazione → pagina bianca e `ReferenceError`. Per le chiavi: `{[1, 1].map(k => <i key={k} />)}` nel ritorno di `CharacterListPage` con `--react-dev`.
- Cicli di import: non servono il browser. Il test `src/utils/importCycles.test.ts` (baseline `importCycles.baseline.json`) è rosso su un ciclo nuovo; dopo aver tolto un ciclo, `UPDATE_CYCLE_BASELINE=1 npx vitest run src/utils/importCycles.test.ts` aggiorna la baseline.

## Modello di report
Il report è un file della sessione, scritto **percorso per percorso mentre lavori** (non alla fine: il budget può finire senza preavviso). Una voce per percorso:

```
### P<n> — <titolo breve del percorso>
- Esito: OK | KO | non provato (motivo)
- Passi: 1) … 2) … (quelli davvero eseguiti, dalla UI: lo stato si crea con i comandi dell'app, mai scrivendo nei dati salvati; se lo fai la riga è «non provato»)
- Riferimento: quello scritto nella riga (es. «Randello della fixture»); se usi un altro riferimento la riga è «non provato», non OK
- Atteso / osservato: … / …
- Screenshot: shots/<nome>.png (se KO o se il layout è l'oggetto del test)
- File sospetto: src/… (se noto, altrimenti "n.d.")
- Gravità: bloccante | alta | media | bassa | cosmetica
```
In testa al report: porta usata, viewport, fixture o PG usati. In fondo: anomalie fuori lista (una riga l'una) e cosa non è stato verificato.

### Scala delle gravità
Vale per i QA, le revisioni delle PR (revisore Claude e seconda revisione con Gemini) e i rilievi fuori lista (decisione utente 2026-12-13). Contesto: l'app è una scheda da usare al tavolo; i dadi si tirano dall'app o a mano, e il giocatore si fida dei numeri a schermo. Si giudica dal danno al tavolo, non dalla frequenza da sola: un numero sbagliato raro pesa più di un testo brutto frequente.
- **Bloccante**: l'app o una schermata non si apre, dati persi o salvati male, sessione GM inutilizzabile.
- **Alta**: numero o regola sbagliati nel caso comune (tiro, CD, danno, PF, condizione), azione principale impossibile, testo in inglese o sbagliato in un punto che si usa sempre.
- **Media**: numero o regola sbagliati in un caso raro ma possibile al tavolo (combinazione di spunte, una sola arma o classe), testo sbagliato sempre visibile, comando importante inutilizzabile a 375.
- **Bassa**: aspetto (bordi, allineamenti, altezze sotto i 44 px), testo raro, caso teorico o latente che oggi nessun dato attiva.
- **Cosmetica**: gusto o leggibilità, senza errore.

**Che cosa blocca unione e deploy (utente 2026-12-29).** Solo i rilievi bloccanti, alti e medi che possono capitare giocando, comprese le perdite di dati con la rete che cade o con due dispositivi aperti insieme. I minori, i rarissimi e le coincidenze estreme si scrivono lo stesso nel report, vanno in [report/seguiti-in-attesa.md](report/seguiti-in-attesa.md) e si correggono a gruppi. Regola intera in [COORDINATORE.md](COORDINATORE.md) §1.

## Chiusura del QA
Salva il report su file, ferma il dev server che hai avviato, verifica che non resti Chromium aperto (`done()` chiude il contesto) e scrivi nel report porta usata e stato. Dopo i fix nati da un report si ricontrollano solo i difetti corretti (vedi «Limitare la quota»).

**Prima della consegna togli** dalla tua cartella di lavoro i profili di Chromium, le cache e le build temporanee. **Restano** gli scatti citati nel report, le fixture e i file della consegna. Ciò che lasciano i giri interrotti lo toglie il coordinatore con `npm run pulizia:temp` ([COMANDI.md](COMANDI.md)). Un profilo da conservare (per esempio quello con login) sta fuori da `Temp\claude`, oppure ha dentro un file `TIENI.txt`: il comando lascia i profili che contengono altro.

## Da NON segnalare come bug
- Le due voci Elemental Blast del Kineticist (1 e 2 azioni): volute.
- Il giocatore GM disconnesso che resta nel roster e nell'iniziativa.
- Le traduzioni italiane non ufficiali (non esistono libri Remaster in italiano).
- "Status (stato)" nelle etichette del tipo di bonus (formato ibrido noto).
- La tab Pet/Compagni assente su un PG che non ha una fonte di compagno.

## Difetti già noti (dal primo QA sul Custom Pack; non riscoprirli, verifica se sono ancora aperti prima di riportarli)
- D1: chiave React duplicata nel picker retaggi con un retaggio custom versatile (script `repro-D1-retaggio-doppio.mjs`).
- D2: il dettaglio inventario di un'arma non mostra il blocco materiale.
- D3: testo inglese nella UI italiana.
- D4: sorgente `customPack:` mostrata nelle card effetto.
- D5: incoerenze varie nell'UI del pack.
