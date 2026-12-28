# Revisione del secondo correttivo della PR #786 (`claude/fix-modali-1`)

Diff `86f3838b8..6eb19fe18`, 6 file. Revisione in sola lettura, nessun commit. Gravità secondo la scala di `docs/QA-PLAYBOOK.md`.

## Esito

**Accettabile.** Le voci da chiudere sono chiuse: Codex 2-11, CN1 e BP1. Codex 1 resta rimandato, come deciso. Ci sono 2 rilievi
nuovi bassi e 2 cosmetici, nessuno bloccante.

## BP1: `will-change: transform` tolto da `.mobile-sheet-track`

**Che cosa ne dipendeva** (`mobile-character-sheet.css` e `MobileCharacterSheet.tsx` a `6eb19fe18`):

| Aspetto | Prima | Ora | Giudizio |
|---|---|---|---|
| Riferimento di `position: fixed` | il binario: le finestre in linea (PetAddModal, FamiliarAbilitiesModal, Resources, Crafting ×2) stavano sotto intestazione e linguette, che restavano toccabili | la finestra del browser: il velo copre tutto | è la correzione voluta |
| Contesto di sovrapposizione | il binario ne creava uno: tutto il suo contenuto stava al livello 0, sotto ogni overlay esterno con `z-index` > 0 | il binario e `.mobile-sheet-viewport` non ne creano. Le finestre in linea (`zIndex: 9999`) salgono nel contesto della pagina | Gli elementi non fissi restano ritagliati da `.mobile-sheet-viewport` (`position: relative` + `overflow: hidden`), quindi non possono finire sopra intestazione o linguette. Gli `z-index` dentro i pannelli (1-3) non toccano nulla fuori. A parità di 9999 con gli avvisi globali (SessionQueue, SessionRemovedNotice) decide l'ordine nel DOM: gli avvisi stanno in `App`, dopo le rotte, quindi sopra |
| Overlay globali aperti da una finestra in linea | sopra la finestra (1000 > livello 0) | una `.modal-overlay` (1000) aperta da dentro una finestra in linea a 9999 resterebbe **sotto** | Ho cercato: nessuna delle 5 finestre apre un overlay globale (in Crafting solo bottoni interni; Pets e Resources nessuno). Oggi nessun dato lo attiva: è da sapere (R1) |
| Swipe (trascinamento) | — | `transform` in linea sul binario solo durante il trascinamento e lo scatto (200 ms), poi `''` (`resetSwipe`, `commitSwipe`) | In quei momenti il binario torna riferimento dei fissi. Però uno swipe non parte dentro una finestra aperta (`isInWindow`), e il velo copre tutta l'area: a finestra aperta non c'è trascinamento. **Regge** |
| Animazione d'ingresso del pannello (`mobile-slide-*`, 220 ms) | — | `@keyframes` con `transform` sul `.mobile-sheet-content`: per 220 ms il pannello fa da riferimento | Subito dopo un cambio di linguetta non c'è nessuna finestra aperta. **Regge** |
| Pannello vicino (`mobile-sheet-peek`) | — | `transform: translateX(±100%)` in linea, `inert`, `aria-hidden` | È solo visivo, montato da capo: non ha finestre aperte. **Regge** |
| `position: sticky` nei pannelli | riferito a `.mobile-sheet-content` (scorrimento) | uguale | Non dipendeva da `will-change`. **Regge** |
| Prestazioni | binario sempre su un livello proprio | livello creato al primo `transform` | Al massimo un primo fotogramma più lento su telefoni deboli. Cosmetico, da vedere nel browser |

Il test di guardia (`mobileSheetTrack.css.test.ts`) controlla host, viewport, binario e contenuto, ma solo in
`mobile-character-sheet.css` (C2 sotto).

## ConditionBrowser: listbox/option

- **Ruoli:**
  - `role="listbox"` con nome accessibile;
  - righe `role="option"` con `aria-selected` vero o falso, senza figli interattivi;
  - nessun `aria-multiselectable`: scelta singola.
- **Focus a tabindex mobile:**
  - una sola riga con `tabIndex=0`: quella col focus, poi quella scelta, poi la prima visibile;
  - le frecce, Home e Fine spostano il focus senza scegliere;
  - Invio e Spazio scelgono (con `preventDefault`).
  - Se una ricerca nasconde la riga del focus, il punto di Tab passa a una riga visibile (test).
- **Mouse:** il clic su una riga la sceglie e, essendo `tabIndex=-1`, le dà il focus. `onFocus` aggiorna il punto di Tab, quindi
  la tastiera riparte da lì e non si perde nulla.
- **Focus visibile:** c'è il `:focus-visible` globale (`index.css:205`, contorno di 2 px a 2 px di distanza). Va visto nel browser
  se `.feat-list`, che scorre, lo taglia (R2).
- **Altri utilizzi del componente:** `CombatantConditions` (GM) e il layout desktop. I loro test sono verdi e nessun test si
  basava su `role="button"` o `aria-current`.

## Voci da chiudere

| Voce | Esito |
|---|---|
| Codex 2 | Chiusa: i timer finti (`setTimeout`) trattengono il focus finché non parte Esc |
| Codex 3 | Chiusa: `afterEach` per i 5 casi smonta, aspetta il rilascio di `useBackToClose` e controlla `depth() == 0` |
| Codex 4 | Chiusa: `PopStateEvent` con `state: entries[index]` |
| Codex 5 | Chiusa: un solo punto di Tab, poi le frecce |
| Codex 6 | Chiusa: `reachable == tabStops()`, lunghezza 1, focus reale sulla riga prima del tasto |
| Codex 7 | Chiusa: test Maldestro 3 → Spaventato, che dà «Spaventato 1» |
| Codex 8 | Chiusa: Esc da «+ Condizione» con «+ Effetto» aperto non è consumato |
| Codex 9 | Chiusa: titolo atteso per caso (`m.en[titleKey]`), non più l'ultimo elemento fisso |
| Codex 10 | Chiusa: lo stesso pannello a finestra chiusa fa swipe (controllo positivo) |
| Codex 11 | Chiusa: fixture `Pet` tipizzata e completa, senza cast |
| Codex 1 | Rimandata (decisione presa) |
| CN1 | Chiusa: `option` con `aria-selected` dentro `listbox` |
| BP1 | Chiusa: vedi sopra |

## Rilievi nuovi

- **R1 (bassa, latente):** le finestre in linea a `zIndex: 9999` ora sono nel contesto della pagina. Un overlay globale
  `.modal-overlay` (1000) aperto **da dentro** una di loro resterebbe sotto. Oggi nessuna lo fa. Proposta: un commento sulle
  5 finestre, oppure abbassarle a 1000 come le altre.
- **R2 (bassa, da vedere nel browser):** il contorno di focus delle opzioni (2 px fuori dal bordo) può essere tagliato dalla
  lista che scorre (`.feat-list`). Proposta: `outline-offset: -2px` sulle opzioni.
- **C1 (cosmetica):**
  - la listbox ha lo stesso nome del dialogo («Condizioni»);
  - il campo di ricerca non è collegato alla lista (`aria-controls`);
  - mancano la ricerca per lettera iniziale e PageUp/PageDown.

  Sono opzionali nel modello APG.
- **C2 (cosmetica):** la guardia CSS legge solo `mobile-character-sheet.css`. Un `transform`, `filter` o `will-change` messo su un
  antenato da un altro file (`desktop.css`, contenitore della pagina) rifarebbe BP1 senza diventare rosso.

## Comandi eseguiti

Nella worktree `gifted-hawking-e686e6` (HEAD `6eb19fe18`), `--poolOptions.forks.maxForks=2`, uno alla volta.

| Comando | Risultato |
|---|---|
| `MinionEffects.windows.dom`, `MobileCharacterSheet.nav.dom`, `mobileSheetTrack.css`, `src/hooks/useEscapeToClose*` | 6 file, 100 verdi |
| `ConditionBrowser.test`, `CombatantConditions.chunk.dom`, `CombatantConditions.outranked` | 3 file, 6 verdi |

Non eseguiti: suite completa, `tsc -b`, lint, `test:guardie`.

## Da ricontrollare nel browser

- **375, IT:** Compagni → «+ Aggiungi», Risorse → «+ Aggiungi», Equipaggiamento → «+ Nuovo progetto». Il velo deve coprire
  intestazione e linguette, e un tocco sulle linguette non deve cambiare scheda. Poi swipe a finestra chiusa: deve essere fluido
  dal primo fotogramma.
- **1440, IT, tastiera:** «+ Condizione», poi Tab (un solo passo nella lista), frecce, Home e Fine. Il contorno di focus deve
  essere visibile e non tagliato. Spazio sceglie, Tab porta al valore o ad «Aggiungi condizione».
- **Lettore di schermo** (se possibile): deve annunciare «Condizioni, elenco», «Spaventato, opzione, non selezionata».
