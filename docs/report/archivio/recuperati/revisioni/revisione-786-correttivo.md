# Verifica del correttivo della PR #786 (`claude/fix-modali-1`)

Solo il diff `e837a37ca..86f3838b8`. Elenco chiuso: i 10 rilievi della revisione Codex, più B1 e C1 di [revisione-786.md](revisione-786.md). Sola lettura, nessun commit.

## Esito

**Chiuse 11 voci su 12, più la parte A della voce 4.** Resta aperta solo la parte B della voce 4 (hook `useBackToClose`), rimandata di proposito. Il correttivo non introduce problemi alti o medi: 1 basso preesistente reso visibile e 1 cosmetico.

## Voci

| Voce | Chiusa | Prova sul codice |
|---|---|---|
| 1. Swipe dentro le finestre in linea dei pannelli (Compagni, risorse, formule, progetti) | **sì** | `MobileCharacterSheet.tsx`, `isInWindow`: risale dal bersaglio fino alla scheda e si ferma su `.modal-overlay` / `.hp-modal-overlay` **o** su un nodo con `getComputedStyle(...).position === 'fixed'`. Le finestre citate usano proprio uno stile in linea `position: 'fixed'` (`PetAddModal.tsx:56`, `FamiliarAbilitiesModal.tsx:32`, `ResourcesPanel.tsx:258`, `CraftingPanel.tsx:901/991`). Il test nuovo usa i pannelli veri, non una classe finta, per tutti e 5 i casi, e controlla anche `transform` durante il gesto. |
| 2. Esc prima che il focus entri nella finestra nuova | **sì** | `closeTopmostModalOnEscape` ha un terzo argomento `openerOf`. Un tasto premuto in un overlay sotto viene ignorato tranne quando il bersaglio è l'elemento che ha aperto quello in cima (`openerOf`, la WeakMap già usata da B609, riempita dal MutationObserver in un microtask, quindi prima di qualunque keydown). Il test nuovo invia Esc dal pulsante d'apertura senza timer in mezzo: si chiude l'effetto, la classe resta. |
| 3. ConditionBrowser non usabile da tastiera | **sì** | Righe con `role="button"`, `tabIndex={0}`, Invio/Spazio con `preventDefault` → `choose`. Il test verifica che la riga sia fra i `tabbablesIn`, la scelta con entrambi i tasti e l'aggiunta di «Spaventato 1». |
| 4A. Cronologia finta sincrona nel test | **sì** | `back` ora arretra l'indice nel `setTimeout`, insieme al `popstate`, come in un browser. |
| 4B. Doppia chiusura rapida nell'hook | no, **rimandata di proposito** | `useBackToClose` non è toccato. Il report del delegato la segna «Classe B» e la tiene come unica voce aperta. |
| 5. Pila azzerata prima del controllo | **sì** | `afterEach` legge `backToCloseCore.depth()` dopo lo smontaggio e gli 80 ms, poi fa `reset`, e controlla `left === 0` dopo la pulizia (così la pulizia avviene anche se il controllo fallisce). |
| 6. `IS_REACT_ACT_ENVIRONMENT` lasciato nel worker | **sì** | Salvato in `beforeAll`, rimesso in `afterAll`. |
| 7. Test dello swipe guarda solo la fine | **sì** | Nuova asserzione fra `touchmove` e `touchend` su `.mobile-sheet-track` `style.transform`. |
| 8 = B1. × senza nome accessibile | **sì** | `aria-label={t('ui.close')}`; il test vuole «Chiudi». |
| 9. `$&` nel nome del servitore | **sì** | `replace('{name}', () => name)` in un solo `effectTitle`, usato sia per `aria-label` sia per `h2`; il test usa «Lupo $&». |
| 10. Test di aggiunta troppo largo | **sì** | Il test sceglie «Spaventato» per nome e controlla «Spaventato 1» in `.minion-effects-name`. |
| C1. ARCHITETTURA, «must check `defaultPrevented`» | **sì** | Aggiunto «(registered when the window opens, bubbling phase: it runs after the page handler)». |

## Problemi nuovi del correttivo

### `position: fixed` come segno di «finestra» (`isInWindow`)
- **Falsi positivi:** nei componenti, tutti gli stili in linea `position: 'fixed'` sono finestre, avvisi o barre (grep su `src/components`). Fra i pannelli delle linguette ci sono solo le finestre della voce 1. Nessun elemento della scheda su cui si fa lo swipe diventa «finestra» per errore. **Regge.**
- **Costo:** un `getComputedStyle` per antenato a ogni `touchstart`, fino alla radice della scheda: pochi nodi, solo all'inizio del gesto. **Regge.**
- **Basso, preesistente, non introdotto (BP1):** `.mobile-sheet-track` ha `will-change: transform` (`mobile-character-sheet.css:110`), che fa del binario il riferimento dei discendenti `position: fixed`. Le finestre in linea dei pannelli sono quindi posizionate rispetto al binario, non alla finestra del browser. Il correttivo ora le riconosce come finestre per lo swipe, ma la loro posizione a 375 resta da guardare nel browser (ricetta sotto). Questo dipende dal CSS, che il correttivo non tocca.

### Secondo cambio a `useEscapeToClose`
- `openerOf` può contenere anche l'ultimo elemento a fuoco dell'overlay sotto o l'`opener` di riserva, non solo il pulsante premuto. In quel caso un Esc da quell'elemento chiude la finestra in cima: è comunque quella giusta da chiudere, perché il tasto non va mai alla finestra sotto. Non ho trovato un caso in cui l'eccezione chiuda la finestra sbagliata. **Regge.**
- Se il pulsante d'apertura sta in un overlay con un proprio Esc (`data-escape-managed`), il controllo `top.hasAttribute('data-escape-managed')` riguarda solo quello in cima, come prima. Non cambia.

### ConditionBrowser con `role="button"` e Invio/Spazio
- Lo Spazio fa `preventDefault` solo sulla riga, non nel campo di ricerca (il gestore è sulle righe). Invio sulla riga non aggiunge la condizione, la sceglie soltanto. **Regge.**
- **Cosmetico (CN1):** `aria-current` su un `role="button"` è insolito; per un elemento selezionabile in una lista lo stato atteso è `aria-pressed`, oppure `role="option"` con `aria-selected` dentro un `listbox`. Il lettore di schermo lo annuncia comunque. Tab ora passa per tutte le righe filtrate: con la ricerca vuota sono circa 40 tabulazioni prima di «Aggiungi», accettabile.

## Comandi eseguiti

Nel worktree `gifted-hawking-e686e6` (HEAD `86f3838b8`), uno alla volta, `--poolOptions.forks.maxForks=2`:

| Comando | Risultato |
|---|---|
| `MinionEffects.windows.dom.test.tsx`, `MobileCharacterSheet.nav.dom.test.tsx`, `src/hooks/useEscapeToClose*` (3 file) | 5 file, 92 test verdi |
| `ConditionBrowser.test.tsx` | 3 verdi |

Non eseguiti: suite completa, `tsc`, lint, browser.

## Da ricontrollare nel browser

- **375, IT:** Compagni → «+ Aggiungi» e Equipaggiamento → «+ Nuovo progetto»: la finestra copre lo schermo e non è spostata o tagliata (BP1); uno swipe sul titolo non cambia linguetta.
- **1440, IT, tastiera:** finestra di classe → «+ Effetto» con Invio, Esc subito: si chiude solo il selettore. Poi «+ Condizione», Tab fino a «Spaventato», Spazio, Tab fino ad «Aggiungi condizione», Invio.
