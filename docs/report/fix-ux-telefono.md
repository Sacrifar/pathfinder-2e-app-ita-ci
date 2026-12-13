# Fix del report UX «telefono, al tavolo» (UX-2026-11-26-telefono-al-tavolo.md)

## Esito
Fatto. Branch `claude/fix-ux-telefono` da `origin/lavoro/migliorie-6` (b83bc63b6). Coordinatore: `local_c238f055-0182-4e36-8c0b-f20fad1ce587`. Esclusioni rispettate: la scheda continua ad aprirsi su «Creazione», niente vista «Al tavolo», niente avviso «tocca a te», overlay dei dadi invariato (B448).

## Verifica delle voci (375×812, dev locale e sito online)
Personaggio di prova: fixture `Q21c-oracolo-potere-dotato-L6.json`.

| Voce | Esito della verifica | Cosa ho fatto |
|---|---|---|
| UX-01 scheda su «Creazione», 9 schede di cui 3 e mezza visibili | confermata (barra 979 px su 375) | apertura su «Creazione» **invariata** (voluta); indicazione di scorrimento sulla barra |
| UX-02 il dialogo PF non mostra i PF e il tocco non dà riscontro | confermata | corretta |
| UX-02, «il primo tocco sulla barra PF non apre» | non riprodotta | nessuna modifica |
| UX-03 «dopo l'aggiunta la pagina scorre da sola e CA e PF escono dalla vista» | **non riprodotta: è lo strumento di prova** (sotto) | nessuna modifica |
| UX-03 «× della condizione 22×22 px» | **non riprodotta**: 44×44 px sia in dev sia sul sito (`desktop.css` `@media (max-width: 767px), (pointer: coarse) { .remove-effect-btn { min-width: 44px; min-height: 44px } }`, oltre alla regola mobile dei 44 px); l'icona dentro è 16 px | nessuna modifica |
| UX-03 «Altri modificatori» non nomina la condizione | confermata | **rimandata** (sotto, «Non fatto») |
| UX-04 8–9 s per il totale, un tocco in più per l'attacco | non verificata di nuovo | nessuna modifica: è il flusso dei dadi e dell'overlay (B448) |
| UX-05 testi da 11 px | confermata: pallini di competenza, etichette «Semplice/Marziale…», «Medio» | portati a 12 px, solo mobile |
| UX-05 comandi in alto (barra in basso) | — | non fatto: cambio di disposizione, fuori da «voci piccole» |
| UX-06 PF e condizione cambiati dopo la ricarica | **spiegata, non è un difetto dell'app** (sotto) | nessuna modifica |

### Perché UX-03 (spostamento) è un artefatto
Nel browser integrato un clic su un riferimento (`computer left_click ref`) chiama prima `scrollIntoView({block: 'center'})` sull'elemento: ho intercettato la chiamata sulla pagina. Cliccando «Aggiungi condizione» per riferimento, il contenuto della Difesa è passato da 0 a 108 px (esattamente quanto serve per centrare il pulsante) e la CA è uscita dalla vista. La prova più forte: apertura con un clic **a coordinate** (75, 445), quindi col focus vero sul pulsante; dopo la conferma il focus torna su «Aggiungi condizione» (chiamata registrata `focus({preventScroll: true})`), lo scorrimento resta 0 e la CA resta a y=124 (la conferma dentro il dialogo è stata cliccata per riferimento: ha spostato solo il pulsante del dialogo). Anche con `el.click()` e con la pagina già a 0, 150 e 400 px, aggiungendo «Affaticato» lo scorrimento resta identico (0→0, 150→150, 400→400) e la CA resta in vista dalla posizione iniziale. Il codice dell'app, nel ritorno del focus, usa già `preventScroll: true` (`useEscapeToClose.ts`).

### UX-06 (e il mio UX-15 del giro «principiante»)
Il giro «telefono» ha usato «Lyra Test», il personaggio che il mio giro «principiante» stava usando nello stesso pannello del browser (stesso `localStorage`). I «PF 32/41 senza condizione» dopo la ricarica coincidono con il mio riposo lungo (26 → 32) e con la mia rimozione di «Affaticato»; i miei «5 PF scomparsi» (41 → 36, UX-15 del report principiante) coincidono con il loro «−5». È un'inferenza dai tempi e dai numeri, molto forte ma non una prova registrata. Entrambe le voci vanno considerate non difetti.

## File e comportamento
1. **Dialogo PF su mobile** (`HPManageModal.tsx`, prop nuova `showLiveSummary`, passata solo da `MobileCharacterSheet`):
   - in cima «PF 58/68» (con i temporanei «(+n)»), in una regione `role="status"`;
   - dopo ogni danno o cura (pulsanti rapidi, righello, campo) la riga «−5: PF 63 → 58», rossa o verde con un lampo; nomina i PF temporanei se cambiano; se non cambia nulla risponde comunque («+5: PF già al massimo», «nessun cambiamento»). I numeri vengono dalle props salvate dal genitore, non da un calcolo locale; modificare i PF temporanei dal campo azzera la riga;
   - sopra i pulsanti rapidi «Questi pulsanti si applicano subito» (il righello ha invece «Applica»);
   - rispetta `prefers-reduced-motion`.
2. **Barra delle schede** (`MobileCharacterSheet.tsx`, `mobile-character-sheet.css`): un pulsante «‹» e/o «›» da 44×45 px con sfumatura sul lato che ha altre schede; il tocco sposta la barra del 70% senza cambiare scheda. `scroll-padding-inline: 44px` tiene la scheda scelta fuori da sotto i pulsanti. La scheda ricordata (S09) viene portata in vista all'apertura (prima poteva stare fuori schermo). I pulsanti stanno fuori dal `tablist` e hanno `tabIndex -1` (da tastiera si usano le frecce).
3. **Testi** (`mobile-character-sheet.css`): `.weapon-prof-label` e `.mobile-header-size` 11 → 12 px, pallini `.mobile-proficiency` 11 → 12 px. A 375 px non restano testi sotto 12 px in Difesa e Attacco (misurato); in «Abilità» la riga di scomposizione resta a 11 px: è fatta per stare su una riga.
4. i18n: `hp.quickImmediate`, `hp.liveFull`, `hp.liveNoChange`, `mobileSheet.tabsPrev`, `mobileSheet.tabsNext` (EN e IT).
5. Due lezioni in `docs/lezioni/dev-server-browser.md`.

Altri lettori controllati: `HPManageModal` è usato dall'intestazione desktop (`SurvivalHeader`, senza la prop: markup identico, test «senza showLiveSummary») e da `MobileCharacterSheet`; la barra delle schede da `scripts/qa/lib.mjs` e `b556-check.mjs` (selettori `.mobile-sheet-tabs` e `[role=tab]` invariati) e dai test di `src/components/mobile`.

## Decisioni di design (prese da me, opzione consigliata con l'advisor)
- Barra: indicazione di scorrimento toccabile invece di un menu «tutte le schede» o di una barra in basso: è la soluzione più sobria e non toglie spazio.
- UX-03: nessuna modifica (niente CA/PF fissati in alto): il difetto non si riproduce e una fascia fissa toglierebbe circa 100 px alla Difesa.
- «Comp» sotto i tiri salvezza **non** diventa «Competenza»: provato, la riga andava a capo (21 → 43 px, +22 px per ognuno dei tre salvataggi). Annullato.
- Riepilogo nel dialogo PF solo su mobile: sul desktop il dialogo non copre la barra dei PF.

## Non fatto
- **Nome della condizione accanto al −1 dei tiri salvezza**: non è piccolo. «Altri modificatori» somma oggetto, bonus e condizioni; attribuire il −1 richiede le regole di cumulo (conta solo la penalità di stato più alta, `penaltyRelief`, condizioni derivate e concesse). Lo propongo come lotto a parte, con i suoi casi limite.
- UX-04 (attesa dei dadi, chiusura fuori finestra) e barra in basso (UX-05).
- Voci di «Cosa non è chiaro» che toccano Home o desktop (pallini dei Punti Eroe, «Carica personaggio»).
- Visto di passaggio, preesistente: nel dialogo PF la linea gialla del righello attraversa il pulsante «Applica».

## Comandi eseguiti
- `npx vitest run src/components/mobile src/components/desktop/HPManageModal` (2 fork), sullo stato finale: 6 file, 87 test verdi.
- `ActionNotice.dom`, `SituationalOnlyIfText`, `rawFeatsReads.audit`, `keyboardControls.dom`, `modalFocus.dom`, `activeEffects`: verdi.
- Test che leggono il CSS mobile o le aree di tocco (`touchTargets`, `actionNoticeClearance`, `mobileCarryPositionFocus.css`, `spellHealingRender`, `spellshapeAreaCell.dom`, `delegateCheck`): 6 file, 63 test verdi.
- `grep "<HPManageModal"`: i soli chiamanti sono `SurvivalHeader` (desktop, senza la prop) e `MobileCharacterSheet`.
- Pulizia: tolti i personaggi di prova dal `localStorage` (sul sito l'elenco è di nuovo vuoto, ricontrollato), server 5195 fermato, pannello chiuso.
- test:guardie: esito VERDE, circa 2 min e mezzo (principale 45 file / 3385 passati, 11 saltati; audit 9 file / 78; isolata 1 file / 2), lanciato col controllo processi a 0, dopo aver atteso la fine del vitest di un'altra sessione.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<file del lavoro>"` (senza `--audit`): VERDE (area, residui, stili, misure CSS, chiavi i18n, `tsc -b` 0 errori, eslint 0 problemi, fixture QA).

## Revisione di #298 (dac9c9e37): 0 alte, 0 medie, 1 bassa
**B1.** Il riscontro della cura mostrava quella richiesta: con la penalità di cura magica dell'Oracolo (2), «+5» scriveva «+5: PF 30 → 33». Ora usa la cura effettiva, `max(0, cura − penalità)`, sia nel numero sia nel controllo «già al massimo»: «+3: PF 30 → 33»; con la penalità che annulla la cura, «+0: nessun cambiamento» (non «già al massimo»). Due test nuovi in `HPManageModal.dom.test.tsx`, visti rossi prima («+5» invece di «+3»; «già al massimo» invece di «+0»).
Dopo la correzione: `HPManageModal*`, `src/components/mobile`, `keyboardControls.dom`, `modalFocus.dom`, `touchTargets.dom` = 9 file, 148 test verdi; test:guardie: esito VERDE (3385 passati e 11 saltati, audit 78, isolata 2), lanciato dopo aver atteso la fine dei test di un'altra sessione.

## Checklist
1. Test rosso prima del fix: sì per riepilogo PF (5 test rossi) e barra (4 rossi); i due test di guardia («desktop invariato», «nessun pulsante se tutto ci sta») passano anche prima. Le modifiche solo CSS (dimensioni dei testi) non hanno un test: misurate nel browser.
2. Stringhe in entrambe le lingue: sì, con test.
3. Nomi inglesi nell'interfaccia italiana: nessuno aggiunto.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati salvati: nessuno (solo stato dell'interfaccia).
8. Desktop e mobile: desktop invariato (misure a 1440 identiche); modifiche solo mobile.
9. Doppia applicazione: n.a. (il riscontro legge soltanto).
10. Report conforme al codice: controllato sul diff.
11. Regola dal manuale: n.a.
12. Advisor: due consultazioni. Prima di scrivere codice: lasciare UX-03 senza modifiche, barra con indicazione di scorrimento, rimandare il nome della condizione, misure «prima» prima di ogni Edit. Prima di chiudere: lanciare i test che leggono il CSS mobile, citare la prova a coordinate per UX-03, correggere una cella non misurata e descrivere per intero il comportamento di «›».
13. Estensione ad altri oggetti: n.a.
14. Test dell'area: tutti i test di `src/components/mobile`, `HPManageModal` e dei file che usano la scheda mobile.
15. Strade dello stesso dato: PF letti dalle props del dialogo (intestazione desktop e scheda mobile).
16. Collisioni: chiavi i18n nuove, classi nuove `hp-live-*`, `hp-quick-hint`, `mobile-sheet-tabbar`, `mobile-tabs-more*`, assenti altrove.

## Test visti rossi prima del fix
- `HPManageModal.dom.test.tsx` › «mostra i PF attuali…», «dopo «−5» il riepilogo si aggiorna…», «danno assorbito dai PF temporanei…», «cura a PF pieni…», «le chiavi nuove esistono anche in italiano».
- `MobileCharacterSheet.nav.dom.test.tsx` › «con schede fuori vista a destra compare «›»…», «il tocco su «›» fa scorrere la barra…», «la scheda ricordata viene portata in vista…», «le chiavi nuove esistono anche in italiano».

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; tutte le regole in `mobile-character-sheet.css`, dentro `@media (max-width: 767px)` (scheda mobile e dialoghi sotto `body:has(.mobile-sheet-host)`, perché `.hp-modal-overlay` non è `.modal-overlay`). Nessun `!important`, nessuno stile in linea nuovo.
- Misure con `getBoundingClientRect()` sul dev locale, fixture Oracolo L6.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.hp-modal-content` | 500×422 | 500×422 | 375×780 | 375×780 (nessuno scorrimento) |
| `.hp-modal-body` | 498×355 | 498×355 | 373×559 | 373×670 |
| `.hp-quick-buttons` | 458×36 | 458×36 | 333×44 | 333×44 |
| `.hp-quick-buttons .hp-btn` | 109×36 | 109×36 | 77×44 | 77×44 |
| `.hp-live-summary` | assente | assente | assente | 333×71 |
| `.mobile-sheet-tabs` | assente | assente | 375×57 | 375×57 |
| `.mobile-tabs-more-right` | assente | assente | assente | 44×45 |
| `.weapon-prof-label` | 49×17 (11 px) | 49×17 (11 px) | non misurato (solo corpo del testo: 11 px) | 92×18 (12 px, la prima in Difesa) |
| `.weapon-prof-item` (contenitore) | non misurato | non misurato | non misurato | 175–217×30 |
| `.mobile-header-size` | assente | assente | 46×19 | 49×21 |
| `.mobile-tab-defense > .mobile-stat-row` | assente | assente | 343×93 | 343×93 |
| `.mobile-skill-row` | assente | assente | 351×76 | 351×76 |
| `.mobile-vitals` | assente | assente | 343×87 | 343×87 |
| `.remove-effect-btn` | non toccato | non toccato | 44×44 | 44×44 |

A 375 px la pagina non ha scorrimento orizzontale (`scrollWidth` 375).

## Da ricontrollare nel browser
- 375×812, tocco vero: Difesa → PF → «−5», «+10» a PF pieni, con PF temporanei: la riga in cima cambia a ogni tocco.
- **Da provare in un browser visibile**, 375×812: la barra mostra «›»; toccandolo compaiono le altre schede e «‹»; scegliendo una scheda non resta sotto i pulsanti. **Attenzione:** nel pannello integrato la prova con 1,5 s tra i tocchi ha dato `scrollLeft` 0, 263, 263, 526, 526, 604, cioè un tocco su due sembrava non fare nulla. Anche `scrollBy` chiamato direttamente sulla barra, senza il mio pulsante, ha avuto passi irregolari (smooth: 0, 0, 263, 526, 526). La mia ipotesi è il rendering del pannello integrato (vedi la nota sullo scorrimento animato in `docs/lezioni/qa-browser-4.md`), ma **non l'ho dimostrata**: ogni tocco deve spostare la barra.
- 375×812, scheda Attacco e Difesa: le righe di competenza a 12 px stanno nel riquadro.
- 1440: dialogo PF identico a prima.

## Non verificato
- Telefono vero e tocco reale, altre larghezze (360, 390, orizzontale).
- Barra con la sessione GM attiva o con le schede Famigli e Forma (più schede, stessa logica).
- Suite completa, `test:isolated`, audit, build.
- La riga «−5: PF a → b» confronta i PF di prima del tocco con quelli attuali: se a dialogo aperto i PF cambiano per un altro motivo (per esempio abbassando il massimo con il campo override, o un aggiornamento dalla sessione), la riga attribuisce il cambio all'ultimo tocco. Il valore in cima resta sempre quello vero.

## Lezione nuova
- Lezione nuova: docs/lezioni/dev-server-browser.md — nel browser integrato un clic su `ref` fa `scrollIntoView({block:'center'})` e finge uno «scorrimento da solo».
- Lezione nuova: docs/lezioni/dev-server-browser.md — sessioni diverse sullo stesso sito nel pannello condividono il `localStorage`: due giri `/test` insieme hanno prodotto bug inesistenti.
- Già scritta e ripetuta: Vite nel worktree serve il codice vecchio (anche `.tsx`), riavviato più volte.
- Candidato strumento: i giri `/test` in parallelo sullo stesso sito → la skill `/test` potrebbe vietarlo o imporre porte/personaggi distinti.
