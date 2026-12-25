# Revisione PR #786 (claude/fix-modali-1, punta e837a37ca)

Base: `git merge-base origin/claude/fix-modali-1 origin/lavoro/migliorie-6` = `50f8cb198`. Diff: 8 file (+337/−6), di cui 4 sorgenti (`useEscapeToClose.ts`, `MinionEffects.tsx`, `ConditionBrowser.tsx`, `MobileCharacterSheet.tsx`), 2 test, `docs/ARCHITETTURA.md` e il report del delegato.

## Esito

**Approvabile.** Nessun rilievo alto, medio o basso introdotto dalla PR. Una bassa preesistente fuori dal diff e una cosmetica sulla nota di ARCHITETTURA (sotto).

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse
- **B1 (preesistente, già segnalata dal delegato in «Visto di passaggio»)**: la × della finestra «+ Effetto» in `MinionEffects.tsx` non ha `aria-label` (un lettore di schermo legge «×»). Le altre × ce l'hanno (ConditionBrowser: `t('ui.close')`). Non introdotta dalla PR; correzione di una riga.

### Cosmetiche
- **C1**: la riga nuova di `docs/ARCHITETTURA.md` dice che una finestra con un proprio `keydown` su `document` «must check `e.defaultPrevented`». È vero solo se quel listener è registrato **dopo** quello globale (listener sullo stesso nodo girano in ordine di registrazione). Oggi è sempre così: `useEscapeToClose` si registra una sola volta al montaggio di `App` (`App.tsx:52`, effetto con `[]`, `App` è la radice e non si rimonta) e le finestre aggiungono il loro listener all'apertura. Un listener montato insieme ad App (effetti dei figli prima di quelli del padre) o in fase di cattura non vedrebbe il `preventDefault`. Basterebbe aggiungere «(registered when the window opens, bubbling phase)».

## Schede verificate sul codice

### `useEscapeToClose`: `preventDefault()` quando chiude la finestra in cima
Lettori di Esc su `document`/`window` nella punta (grep `addEventListener('keydown'` fuori da `src/data/module`):
1. **DetailModal / FeatBrowser** (`shouldCloseOnEscape`, controllano `defaultPrevented`): finestra semplice con × sopra un DetailModal/FeatBrowser → ora si chiude solo quella in cima. È il fix. Regge.
2. **Tre livelli** (FeatBrowser → DetailModal → finestra con ×): la globale chiude la terza e consuma il tasto; il DetailModal (in cima alla pila di `detailModalEscape`) non reagisce; secondo Esc: in cima c'è DetailModal con `data-escape-managed`, la globale non fa nulla e non chiama `preventDefault`, chiude il DetailModal; terzo Esc: FeatBrowser (overlay senza `data-escape-managed`, con `.modal-close`) chiuso dalla globale una volta sola (prima: `onClose` due volte, × più il suo listener). Regge.
3. **DetailModal in cima**: `closeTopmostModalOnEscape` restituisce false (`data-escape-managed`), nessun `preventDefault`, comportamento invariato. Regge.
4. **GMCheatSheet**: la sua × è `.gm-cheat-close`, non `.modal-close` → la globale non la chiude e non consuma il tasto; il comportamento «primo Esc svuota la ricerca, secondo chiude» resta. Il listener in cattura (riga 751) gira prima della globale e non è toccato. Regge.
5. **GMQuickLookup** (tendina, controlla `defaultPrevented`): se Esc chiude una finestra con ×, la tendina resta aperta. Caso quasi irraggiungibile (la tendina si chiude al `mousedown` fuori) e comunque comportamento corretto (un tasto, una chiusura). Il report lo dichiara. Regge.
6. **Listener che NON controllano `defaultPrevented`** (FreeDiceRoller, ShareLinkImport su `window`, ShareQrModal, MainMenu, PetsPanel, GMAddCreaturePopover, GMEffectApplyPopover, GMSessionManager, menu di ResponsiveLayout): comportamento invariato rispetto alla base (reagiscono come prima).
7. **Gestori React `onKeyDown`** (select, combobox, menu dentro le finestre): React ascolta sul contenitore radice o del portale, quindi prima di `document`; se chiamano `preventDefault` la globale già li rispetta (`e.defaultPrevented`), e il nuovo `preventDefault` arriva dopo di loro: invariati.
8. **Azioni predefinite di Esc annullate**: nessun `<dialog>`, `popover=` o `showModal()` in `src` (grep vuoto), quindi il `preventDefault` non blocca chiusure native. Uscita dal fullscreen non annullabile. Svuotamento nativo di un `input[type=search]` soppresso solo quando la finestra che lo contiene si chiude comunque. Regge.
9. **Dadi 3D**: `GlobalDiceDisplay` non ha un gestore di Esc (unico nel dominio dadi: FreeDiceRoller, che non controlla `defaultPrevented`). Invariato.
10. **Focus dopo la chiusura**: il ramo `restoreFocusAfterClose(saved)` è lo stesso di prima, solo racchiuso nel blocco. Invariato.
11. **Desktop/mobile, IT/EN**: la logica non dipende da larghezza o lingua. Regge.

### `MinionEffects`: `useBackToClose` solo per `'effect'`
1. **«+ Condizione» chiuso con ×**: prima due voci di cronologia (MinionEffects e ConditionBrowser), una restava orfana; ora una sola (quella di ConditionBrowser, `useBackToClose(true, onClose)`). Regge (test rosso alla base, verde alla punta).
2. **«Indietro» con ConditionBrowser aperto**: popstate chiude la voce di ConditionBrowser → `onClose` → `setAdding(null)`. Regge.
3. **«+ Effetto»**: la finestra è dentro MinionEffects, nessun altro registra una voce: `adding === 'effect'` è corretto. Passare direttamente da una finestra all'altra non è possibile (sono modali). Smontaggio della carta con la finestra aperta: il cleanup rilascia la voce. Regge.

### `ConditionBrowser` e finestra «+ Effetto»: `role="dialog"`, `aria-modal`, `aria-label`
1. Chiavi `browser.conditions` e `minion.effectFor` presenti in `en.ts` e `it.ts`. Regge.
2. `shouldCloseOnEscape` riceve ora come `dialogTarget` il dialogo della finestra (non posseduto dal DetailModal) → il DetailModal sotto ignora il tasto anche senza la globale. Regge (test «without the page's handler»).
3. `GMQuickLookup` sospende «/» con un `[role=dialog][aria-modal=true]` aperto: ora anche con queste due finestre, coerente con le altre. Dichiarato nel report. Regge.
4. `modalContainerOf` (`:scope > [role="dialog"]`) ora trova il contenitore giusto per il focus di ripiego. Regge.
5. **Altri lettori di `role="dialog"`/`aria-modal`**: in `src` (non test) solo DetailModal, FeatBrowser, GMQuickLookup, `useEscapeToClose`, `detailModalEscape`; nessuna regola CSS su `[role="dialog"]` o `[aria-modal]` in `src/**/*.css`, quindi nessun cambio d'aspetto della `.feat-browser-modal` negli altri punti in cui si apre ConditionBrowser. Regge.
6. **Altri chiamanti di ConditionBrowser** (`DesktopCharacterLayout`, `CombatantConditions` del tracker GM): nessuno dei due chiama `useBackToClose` sullo stato di apertura, quindi il difetto della voce orfana non si ripete altrove. Regge.

### `MobileCharacterSheet.onSwipeStart`: niente swipe da tocchi fuori dal riquadro o in un overlay
1. **Tocco sul pannello della tab**: `contains` vero, nessun overlay antenato → swipe attivo. Regge (test «page»).
2. **Finestra portata su `document.body`** dal pannello (MinionEffects, ConditionBrowser): React propaga il tocco al viewport, ma `currentTarget.contains(target)` è falso → ignorato. Regge (test «portal», «bare»).
3. **Finestra in linea con `.modal-overlay` o `.hp-modal-overlay`**: `closest` la trova → ignorato. Regge (test «inline», «hp»).
4. **Effetti collaterali con tocco ignorato**: `clearTimeout`, `pendingCommit` e `transition='none'` restano eseguiti; al rilascio `onSwipeEnd` con `start` nullo chiama `resetSwipe()` (transform vuota, peek a «rest»): innocuo, era già il percorso di un tocco non orizzontale.
5. **Desktop**: componente solo mobile. Le tab via tastiera (frecce) non passano dallo swipe. Regge.
6. **Altri overlay in linea**: in `src/components/mobile` nessuna classe `*-overlay` diversa da `.modal-overlay`/`.hp-modal-overlay`; quelli portati sul body sono coperti da `contains`. Regge.

## Test eseguiti (worktree temporaneo alla punta e837a37ca, `--poolOptions.forks.maxForks=2`, uno alla volta)
- `MinionEffects.windows.dom.test.tsx`, `useEscapeToClose.test.ts`, `useEscapeToClose.dom.test.tsx`, `useEscapeToClose.timers.dom.test.tsx`, `detailModalEscape.test.ts`: 5 file, 43 test verdi.
- `MobileCharacterSheet.nav.dom.test.tsx`: 44 test verdi.
- **Prova inversa**: con i 4 sorgenti riportati alla base e i test della punta: 12 rossi (8 in MinionEffects, 4 swipe), come dichiara il report. I test sono quindi vere guardie dei tre fix.
- Non eseguiti: suite completa, `tsc -b`, lint, `test:guardie`, build (CI).

## Confronto con il report del delegato (`docs/report/fix-modali-1.md`)
- **Coincide**: tre commit, i tre comportamenti, la portata globale del `preventDefault`, l'elenco dei lettori di `defaultPrevented` (DetailModal, FeatBrowser, GMQuickLookup, GMCheatSheet), l'effetto di `aria-modal` su «/», i conteggi 8/11 e 4 swipe rossi prima del fix.
- **Il report dice, il codice non fa**: nulla trovato.
- **Il codice fa, il report non dice**: la nota in `docs/ARCHITETTURA.md` (presente nel diff, non elencata in «File e comportamento»; vedi C1). Il report non elenca i listener che non controllano `defaultPrevented` (invariati, quindi non è un'omissione di comportamento).
- «Visto di passaggio» (× senza `aria-label`) confermato: è B1.

## Da ricontrollare nel browser
Le ricette 1-9 del report del delegato coprono i casi; aggiungerei:
- **1440, IT**: scelta talenti (FeatBrowser) › apri il dettaglio di un talento › da lì una finestra con × se esiste (altrimenti FeatBrowser › finestra con ×): tre Esc chiudono una finestra alla volta.
- **1440, IT, GM**: Promemoria GM con testo nella ricerca: primo Esc svuota, secondo chiude (controllo che il cambio non lo tocchi).
