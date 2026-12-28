# QA SF2-3 (modali, dadi, evocazioni, archivio GM, larghezze, build)

Sessione QA (solo report). Brief di Coord-A. Branch/punta: `lavoro/seguiti-finali-2` @ 87156ec6f.
- Dev server: **porta 5185** (la 5183 indicata nel brief era occupata da un altro Vite del coordinatore, PID 37512: non toccata). Preview di produzione: 5184.
- Playwright 1.64.1 in `<scratchpad>/qa`, Chromium 1248, un solo browser per volta.
- Viewport: 1440x900 (desktop), 375x812 (mobile, touch). Lingua IT salvo indicazione.
- Fixture: `G-chierico-L5.json` (P1), altre indicate per percorso. Tutti seminati da `scripts/qa/fixtures`, nessun PG costruito dall'interfaccia.
- Script e scatti: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\91f68a4e-ce42-4c1e-b345-60f1d76e21a4\scratchpad\qa\` (`shots/`, `p1*.mjs`).

Convenzione: `ovN` = indice dell'overlay; «fuori» = numero di Tab/Maiusc+Tab in cui il focus è uscito dal modale in cima.

---

### P1 — Focus nei modali (1440 e 375)
- Esito: **KO parziale** (3 difetti, 1 voce NON COPERTA).
- Passi (1440): Riposo, dettaglio privilegio «Prima Dottrina» (DetailModal), scelta abilità («Addestramento abilità»), LanguagePickerModal («Lingue»), selettore talento di stirpe, «+ Sfoglia talenti». Ognuno aperto da tastiera (focus sul controllo + Invio), 12 Tab e 12 Maiusc+Tab, poi chiuso in 4 modi: ×, Annulla/Chiudi, clic sul velo (mouse, a 3 px dall'angolo), Esc.
- Atteso / osservato a 1440:
  - Tab/Maiusc+Tab restano nel dialogo in tutti e 6 i modali (fuori = 0), il giro ultimo→primo funziona; nel DetailModal con il solo «Chiudi» il focus resta su «Chiudi».
  - Chiusura: dopo ×, Annulla, velo ed Esc il focus torna al controllo di apertura (Riposo, la card del piano, «+ Sfoglia talenti»); scroll invariato (0→0). OK.
  - Controlli nascosti: nel Riposo il giro tocca solo i controlli visibili (tab Breve/Lungo, radio, input, Annulla, Chiudi). OK.
  - Clic su testo e poi Tab nel browser talenti: clic sul titolo → Tab va a «Chiudi» (segue dal punto); clic su una riga a metà lista (elenco scorso a 3250/6500 px) → Tab va a «+ Aggiungi al personaggio» (il controllo che segue nel DOM), non al primo. OK.
  - LanguagePicker: focus iniziale sul campo «Cerca»; Esc dal campo chiude e riporta il focus alla riga «Lingue». OK (a 1440; a 375 il focus iniziale è «Tutti», non il campo: Esc dal campo a 375 non provato).
  - Mobile 375: Riposo (tab Difesa, vedi P1 sotto), «Prima Dottrina», scelta abilità e Lingue: trap e ripristino OK. DetailModal del talento (tab Talenti, clic su riga) OK come trap (Chiudi↔Modifica, fuori=0), ripristino del focus a un contenitore, non a un pulsante (opener non focalizzabile, vedi P1-c). Il velo non è raggiungibile a 375: il dialogo occupa tutto lo schermo (0,0,375,812), il clic a (3,3) cade nel dialogo.
- Difetti:
  - **P1-a (media)** — A 375 (dispositivo touch) il selettore talenti dello slot («Talento di stirpe») e «Aggiungi · Talenti di classe» si aprono **senza spostare il focus nel modale**: il focus resta sul pulsante dietro (misurato a +50/300/1500/3000 ms) e **12 Tab su 12 vanno nella pagina dietro il modale** (TALENTO LIBERO, INIZIATO AL DOMINIO, … in ovIdx -1), perché il trap non intercetta un tasto premuto fuori dall'overlay. Causa: `focusIntoOverlay` con `focusFields=false` sceglie come primo controllo `input.browser-filters-checkbox`, che nel mobile è `display:none` (w=0, h=0, `checkVisibility` false); `focus()` non ha effetto e non c'è ripiego sul controllo successivo. Il Lingue (che ha subito pulsanti visibili) funziona. File: `src/hooks/useEscapeToClose.ts:106-112` (filtrare con `tabbablesIn`/visibilità prima di scegliere il bersaglio). Screenshot: `shots/p1-picker-stirpe-m.png`, `shots/p1-filtri-nascosti-m.png`.
  - **P1-b (bassa)** — Nel selettore talenti a 1440 (e negli altri che hanno una lista scorrevole senza elementi focalizzabili, `.browser-list`) Chrome rende la lista stessa un «scroller» raggiungibile con Tab. `tabbablesIn` non lo conosce: da lì Maiusc+Tab ha `index === -1` e il trap manda il focus all'**ultimo** controllo invece che al precedente. Sequenza misurata (Maiusc+Tab ripetuto da «Annulla»): `Annulla → lista → Svuota → Annulla → lista → Svuota …`: **non si raggiungono mai ricerca e filtri all'indietro** (Tab in avanti funziona). File: `src/hooks/useEscapeToClose.ts:156-186` (`trapTabInTopModal`: includere nell'elenco degli elementi con Tab gli scroller focalizzabili, oppure trattare `index === -1` dentro l'overlay come «lascia il Tab nativo»). Script: `p1d.mjs`.
  - **P1-c (bassa, a11y)** — Controlli solo mouse: (1) il nome della classe nell'intestazione (`span.character-class[role=button][title="Meccaniche di classe"]`, desktop) non ha `tabindex`: `focus()` non lo prende e Invio/Spazio non aprono il modale di classe (apre solo il clic); (2) a 375 le righe talento della tab Talenti (`div.feat-item` con `onClick`) non hanno `role`/`tabindex`: non si aprono da tastiera. Dopo la chiusura del dettaglio aperto col mouse, il focus finisce su un contenitore («Aggiungi · Talenti di stirpe…») e non sulla riga.
- Modale sopra modale (dettaglio sopra il browser talenti): **NON COPERTO**. Nessun percorso disponibile apre due `.modal-overlay` sovrapposti: nel browser talenti il dettaglio è un pannello interno (`.feat-detail`), il modale di classe del Necromante (tab Talenti) non ha righe da aprire, e il selettore armi mostra il dettaglio inline. Nessun overlay=2 ottenuto in nessuna prova.
- File sospetto: `src/hooks/useEscapeToClose.ts`, `src/components/desktop/FeatsPanel.tsx` (riga `feat-item`).
- Gravità: media (P1-a), bassa (P1-b, P1-c).

### P2 — Testi danni incantesimi
- Esito: **OK** (riga, dettaglio e tooltip del pulsante del tiro); una differenza di dicitura e una discrepanza riga/tiro (vedi «P2b»).
- Fixture derivata in scratchpad (`fx-p2.json`: G-chierico-L5 con Harm, Soothe, Heal Animal in slot rango 1 e Fireball rango 3).
- Osservato IT (1440, tab Incantesimi): riga Harm «Danno» → «1d8 vuoto»; Soothe «Lenire» → «1d10+4»; «Guarigione Animale» → «1d8»; «Palla di Fuoco» → «6d6 fuoco». Dettaglio: riquadro «CURA» (non «Danni») per Lenire e Guarigione Animale, senza «senza tipo»; «DANNI» per Palla di Fuoco («6d6 fuoco») e per Harm («1d8 vuoto»).
- Osservato EN: «1d8 void», «1d10+4», «1d8», «6d6 fire»; dettaglio «HEALING» per Soothe/Heal Animal, «DAMAGE» per Fireball/Harm; nessun «untyped».
- Non trovato: i title degli elementi delle righe sono solo «Vedi dettagli incantesimo / Apri il lancio dadi / Lancia incantesimo / Rimuovi incantesimo»; nessun pulsante «Danni» con tooltip individuato nella riga né nel dettaglio; il passo «clic su Lancia → finestra dadi» (script `p2d.mjs`) non è stato eseguito (errore di sintassi nello script, non dell'app).
- Nota: l'etichetta del riquadro per Soothe/Heal Animal è «Cura»/«Healing» (corretta), non «Danni»; il brief diceva «Harm etichetta Danni»: confermato «DANNI/DAMAGE».

### P2b — Tooltip del pulsante «Danno» nel pannello del tiro (ripresa, Coord-A, porta 5186)
- Esito: **OK** (nessun «senza tipo»/«untyped»), con scostamento dalla dicitura del brief.
- Passi: fixture `fx-p2.json` (chierico L5 con Harm, Soothe, Heal Animal rango 1, Fireball rango 3), tab Incantesimi, clic su `.spell-row-actions.clickable` («Apri il lancio dadi») di ogni riga, lettura di `title` dei `.damage-btn` nella finestra dadi. Script `p2e.mjs`.
- Osservato IT: Lenire «Tiro del danno: 1d10+4»; Guarigione Animale «Tiro del danno: 3d8»; Palla di Fuoco «Tiro del danno: 6d6 fuoco»; Danno (Harm) «Tiro del danno: 1d8 vuoto» + pulsante «Cura» «Cura: 1d8 vuoto». EN: «Damage Roll: 1d10+4», «…3d8», «…6d6 fire», «…1d8 void», «Healing: 1d8 void».
- Atteso dal brief «Danni: 1d10+4»: l'etichetta reale è «Tiro del danno» / «Damage Roll» (`weapons.damageRoll`, `GlobalDiceDisplay.tsx:865`), testo del pulsante «Danno». Non è un difetto per sé (contano il tipo e l'assenza di «senza tipo»): da confermare che la dicitura del brief fosse solo indicativa.
- Osservazione fuori lista (bassa, da verificare): Guarigione Animale (incantesimo focus, scheda L5) in riga mostra «1d8» ma il tooltip del tiro «3d8» (alzato a rango 3). Una delle due viste è incoerente (probabile: la riga non applica la potenziamento del focus).
- Screenshot: `shots/p2e-it-*.png`, `shots/p2e-en-*.png`.

### P3 — Dadi
- Esito: **OK**.
- Passi (1440, fixture `fx-p2`, finestra dadi aperta dalla riga di Palla di Fuoco): sezione «TIRO RAPIDO»/«QUICK ROLL» con pulsanti d4…d20 (title «Tira 1d4»/«Roll 1d4»); clic su d4, poi d6, poi d4. Script `p3.mjs`, `p3b.mjs`.
- Osservato: titolo del tiro «Tiro manuale d4» (IT) / «Manual Roll d4» (EN); storico (compare dal secondo tiro, `rolls.length > 1`): «Tiro manuale d6», «Tiro manuale d4» in IT; «Manual Roll d6», «Manual Roll d4» in EN. Primo tiro 3D: nessuna risposta di rete ≥400 né richiesta fallita (listener `response`/`requestfailed` dal clic sulla riga fino a 5 s dopo il d4), console senza errori (solo warning `[proficiency]` del validatore di sviluppo, rumore noto).
- Selettore retroscena in EN (clic sulla card Background nel piano): primo `select` (aria-label «Attribute Boosts») con prima voce «Attribute: all»; secondo «Skill: all». OK.
- Screenshot: `shots/p3-it-d4.png`, `shots/p3-en-d4.png`, `shots/p3c-en.png`.

### P4 — Evocazioni (Pet → Aggiungi evocazione)
- Esito: **KO parziale** (1 difetto medio-basso, 1 basso, 2 scostamenti dal brief).
- Passi: fixture `fx-mago.json` (Mago L9 derivato da B-mago, Summon Animal/Fey/Undead preparati in più slot, senza customPack) e `fx-wide.json` (L15, rango 1-8); tab «Compagni»/«Pets» → «Aggiungi evocazione»; scelta incantesimo e rango dai select, lettura elenco e anteprima. Script `p4.mjs`, `p4b.mjs`, `p4w.mjs`.
- OK: Summon Animal rango 2: «Lupo Rognoso» (liv. -1) e «Scarabeo Sibilante» presenti; Colpo di Lupo Rognoso «Fauci +6 … 1d6+1 perforante», Scarabeo Sibilante «Mandibole». Rango 5: **una sola** «Alce» (liv. 3). Lupo: «Fauci +9 (Senz'armi) 1d6+2 perforante più Sgambettare», percezione «(visione in penombra, fiuto 9 m (impreciso))», velocità 10,5 m; EN «1d6+2 piercing plus knockdown», «(low light vision, scent 30 ft (imprecise))».
- Difetti:
  - **P4-a (media)** — «Grifone Senz'Ali (Alce)» non c'è: a rango 5 in IT l'elenco ha «Grifone Senz'Ali» (liv. 4) senza suffisso. In **EN** la stessa creatura (file `src/data/pf2e/pathfinder-monster-core/alce.json`, nome «Alce», mappata in `src/data/i18n/creatures-summon.json:523` `"Alce": "Grifone Senz'Ali"`) compare come «Alce» (liv. 4) accanto a «Elk» (liv. 1) e «Moose» (liv. 3): nome italiano nell'interfaccia inglese e ambiguo. Il brief si aspettava «Grifone Senz'Ali (Alce)» in IT.
  - **P4-b (bassa)** — Lupo Rognoso, Colpo: «1d6+1 perforante più fleas»: «fleas» non tradotto (atteso «pulci»); anche la descrizione dell'abilità «Pulci» resta inglese («Anyone bitten by a mangy wolf…») e «Pack Attack»/«Knockdown» descrizioni inglesi (testi a corpo libero non tradotti, già noto per le creature).
- Scostamenti dal brief (non difetti, da confermare): (1) il Lupo (liv. 1) compare dal **rango 2**, non dal rango 1: a rango 1 il massimo livello è -1 («Creature: 39 · livello massimo -1»); (2) «Sciame di Pipistrelli Vampiro dell'Oltretomba» esiste (liv. 1, Animale/Sciame, anche «Sciame di Pipistrelli Vampiro») ma sotto **Summon Animal** dal rango 2 in su, non sotto Summon Undead (solo «Vampire Servant/Servitor/Evasive Vampire Count», nomi non tradotti, ranghi 3-8) né Summon Fey (solo «Zrukbat», non tradotto).
- Da verificare (bassa): «Vampire Servant», «Vampire Servitor», «Evasive Vampire Count», «Zrukbat» restano in inglese nell'elenco IT di Summon Undead/Fey.
- Osservazione: con la fixture `fx-mago` (rango 1 con 4 slot preparati A,A,U,F) Evoca Fata non offriva il rango 1 (offerte solo 3,4) mentre con tre slot per rango (`fx-wide`) sì; probabile conta degli slot oltre `max` (la fixture aveva più voci preparate del massimo a rango 5, ma non a rango 1): non riprodotto con certezza, nessuna gravità assegnata.
- Screenshot: `shots/p4-it-r2.png`, `shots/p4b-it-lupo.png`, `shots/p4b-en-lupo.png`.

### P5 — «Evoca…» con slot spesi (Mago)
- Esito: **OK** (1440 e 375).
- Passi: `fx-mago` (Summon Animal preparato: rango 1 ×2, rango 2 ×2, rango 3 ×1, rango 5 ×2; più Undead/Fey), tab Incantesimi, `Lancia` su una riga alla volta di Evoca Animale e riapertura del selettore con «Evoca…» dopo ogni spesa. Script `p5.mjs` (desktop) e `p5.mjs mobile`.
- Osservato (identico a 1440 e 375): iniziale ranghi 1,2,3,5; dopo 1 spesa 1,2,3,5; dopo 2 (rango 1 esaurito) 2,3,5; dopo 4 (rango 2 esaurito) 3,5; dopo 5 (rango 3) solo 5 (select disabilitato); dopo 6 solo 5; dopo 7 (tutti i Summon Animal spesi) la fonte «Evoca Animale» non è più offerta (restano Evoca Fata, Evoca Non Morto, ranghi 1-4). I contatori delle righe tornano (es. «Rango incantesimo 1 1/3», «Rango 5 0/2»).
- Screenshot: `shots/p5-d-*.png`, `shots/p5-m-*.png`.

### P6–P8 — NON COPERTI (fuori dalla lista della ripresa)

## Sintesi
- Gravità: 0 alte, 2 medie (P1-a, P4-a), 4 basse (P1-b, P1-c, P4-b, discrepanza riga/tiro Guarigione Animale).
- Conteggi: P1 KO parziale, P2 OK, P2b OK, P3 OK, P4 KO parziale, P5 OK; P6-P8 non coperti.
- Lezione nuova: docs/lezioni/dev-server-browser.md — (non scritta per budget) il nome di classe nell'intestazione e le righe `.feat-item` sono apribili solo col mouse; per provare il focus aprire i modali con `locator.focus()` + Invio sui `.choice-card[role=button]` / `button.mobile-build-choice`.
- Candidato hook: nessuno nuovo (un `sed -i` su script scratchpad è stato bloccato: già in lista).
- Candidato strumento: test DOM/e2e che apre ogni modale con tastiera simulando touch (`hasTouch`) e verifica che il focus entri nell'overlay (P1-a) e che Maiusc+Tab ciclico non salti sugli scroller focalizzabili (P1-b).
- Lezione nuova (ripresa): docs/lezioni/dev-server-browser.md — nella finestra dadi lo storico (`.dice-history`) compare solo dal secondo tiro e non elenca l'ultimo; per un picker evocazioni le opzioni di rango dipendono dagli slot preparati con `used < max` (non mettere più voci di `max` nelle fixture derivate).
- Candidato strumento: test che per ogni creatura evocabile (elenco picker) verifica nome e Colpi tradotti in IT (stringhe come «fleas», nomi come «Vampire Servant», «Zrukbat» e il caso «Alce» in EN) — un audit sul pool di creature evocabili.
- Dev server: la ripresa ha usato la porta 5186 (fermata a fine lavoro); il server sulla 5185 (PID 44484, della sessione precedente) resta acceso: da fermare a cura del coordinatore.

