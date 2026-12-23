# Contrasti bassi di prima

## Esito

Fatto. Branch `claude/fix-contrasti`, da `origin/lavoro/migliorie-6` (`b109c99f8`, dopo la #675).

- **69 regole** con testo e fondo dichiarati insieme sotto 4,5:1 (da 1,46 a 4,16): ora tutte sopra.
- **11 stati** (passaggio, distintivo di un altro colore) in cui cambiava solo il fondo e il testo restava sotto: corretti, più il passaggio che schiariva dei due `.utility-btn`.
- Trovati misurando: il tasto spento della finestra Riposo (3,73) e «Leggendario» nella finestra degli aumenti di abilità (4,22): corretti.
- Ci sono dentro il filtro «Tutti» delle lingue, `.poison-level`, `.mutagen-status` e le regole delle nove finestre elencate nel report della #675.
- **Guardia nuova** `src/styles/contrastoCss.test.ts`, fra le guardie: elenco dei noti vuoto, che può solo accorciarsi.

## Come

| Prima | Ora |
|---|---|
| bianco su blu chiaro, verde, arancio, rosso, viola chiaro | fondo `--desktop-accent-blue-strong`, `-green-strong`, `-orange-strong`, `-accent-red`, `-accent-purple` |
| bianco su oro, ambra, smeraldo, grigio chiaro (competenze, «Paragone», critico) | stesso fondo, testo scuro |
| testo rosso su fondo scuro (linguetta attiva del catalogo talenti e della scelta di specializzazione, elimina contenitore) | `--color-primary-400` |
| grigio su blu grigio (Druido), grigio su quasi bianco (Animista) | `--color-neutral-300` / `-600` |
| «Compra» e tasto di Riposo spenti: sbiaditi a metà opacità | fondo `--desktop-card`, testo `--desktop-text-muted`, opacità piena (4,89) |
| testo scuro su viola («livello dell'oggetto») | testo bianco |
| passaggio che schiariva (`brightness(1.1)`) o usava un blu chiaro | passaggio che scurisce o resta sul fondo scuro |

Si vede: i blu, i verdi e gli arancioni pieni con testo bianco sono più scuri.

I valori dei token `--prof-*` non sono cambiati. Le sigle di grado `.prof-badge.untrained/expert/legendary` di `desktop.css` hanno ora il testo nero, ma **non si vede**: le disegna solo la finestra degli aumenti di abilità, dove vince `skill-increase.css`. Lì cambia solo «Leggendario», viola più chiaro.

## Un fondo chiaro che sconfinava

`dragon-disciple-modal.css` dava `background: #f5f5f5` a ogni `.feat-item` dell'app. Aperta quella finestra, vinceva anche nelle righe talento del Druido, dove il grigio chiaro di questa correzione si sarebbe letto peggio di prima. Ora le due regole sono circoscritte con `:where(.dragon-disciple-modal)`, a parità di specificità; il test `classiCondiviseModali` segue il nome nuovo.

## La guardia

Calcola il contrasto di ogni regola che dichiara insieme `color` e fondo pieno, più le coppie base/stato elencate in `SPEZZATE`. Soglia 4,5:1; 3:1 solo se la regola stessa dichiara un testo grande.

Non vede: altre coppie divise fra regole, fondi trasparenti o sfumati, opacità, filtri, bordi, stili in linea, né quale regola vince nella pagina.

## Comandi eseguiti (con risultato)

- `contrastoCss.test.ts` sulla base: rosso con 69 voci. Una coppia di `SPEZZATE` vista rossa rimettendo il valore vecchio (`.rte-btn:hover`, 2,75).
- `npx vitest run src/styles src/components/desktop/classiCondiviseModali.test.ts`: verdi.
- `check:delegato -- --base origin/lavoro/migliorie-6`: VERDE.
- Browser (Playwright, italiano, 1440 e 375), contrasto calcolato con opacità e filtri:
  - **elementi veri** per 15 dei 19 fogli toccati (i quattro senza sono sotto, «Non verificato»), tutti ≥ 4,5:1. Non tutti provano la riga cambiata: in Campione, Guerriero e Strega l'elemento vero è già dipinto da un'altra regola leggibile e nel Fabbro delle Rune è lo stato a riposo (cambiato il passaggio). Per questi la riga cambiata è provata dalla sonda;
  - **sonda**: un elemento con le classi di ogni regola corretta inserito nella pagina, passaggio forzato dove serve, per vedere chi vince nella cascata: tutte ≥ 4,5:1.

## Checklist

1. Test rosso prima del fix: sì (guardia, 69 voci).
2. Stringhe in entrambe le lingue: n.a., nessun testo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: controllato col diff.
11. Regola dal manuale: n.a.
12. Advisor: prima delle modifiche (stati divisi, quale regola dipinge davvero, opacità dei tasti spenti) e prima di chiudere.
13. Estensione ad altri oggetti: censimento di tutti i fogli di stile, non solo dei casi citati.
14. Test di tutta l'area: sì, tutti i test degli stili.
15. Tutte le strade dello stesso dato: solo CSS; gli stili in linea non sono censiti.
16. Collisioni e doppioni: nessun nome nuovo; circoscritta la `.feat-item` che collideva. Alcune regole hanno un doppione più avanti che già vinceva (linguette del Guerriero, del Pistolero e dello Spavaldo): lasciati.

## Test visti rossi prima del fix

- `src/styles/contrastoCss.test.ts` › «ogni coppia testo/fondo dichiarata insieme sta sopra la soglia».
- `src/styles/contrastoCss.test.ts` › «desktop.css: il testo di «.rte-btn» sul fondo di «.rte-btn:hover» sta sopra 4,5:1» (col valore vecchio).

`test:guardie` completo (senza `--skip-audit`): VERDE in 480 s sulla punta `115a93c0f`. Dopo le correzioni della revisione non rilanciato, come chiesto dal coordinatore.

## Dopo la revisione (docs/report/revisione-678.md)

- **B1** spazio dopo `;` in `runesmith-modal.css`; **B2** `.investment-notice button:hover` con `orange-strong` e `brightness(0.9)`, senza esadecimali nuovi.
- **«Leggendario»** nella finestra vera, vista a 1440 e 375: leggibile; 5,88:1 sul fondo composto (misurato a 1440). Nessuna modifica.
- **Bordi chiari sui fondi pieni:** scuriti col token del fondo dove il fondo pieno stacca almeno 3:1 da ciò che sta dietro, o dove non è un controllo. Resta chiaro dove non ci arriva (il bordo è ciò che delimita il controllo).

| controllo | fondo pieno contro ciò che sta dietro | bordo |
|---|---|---|
| `.two-hand-toggle.active` (misurato a 1440) | 3,50 (3,09 col mouse sulla carta) | scurito |
| `.raise-shield-btn.raised` (1440 e 375) | 3,48 | scurito |
| `.resource-btn:hover` (misurato a 375; a 1440 dedotto) | 3,27 | scurito |
| `.rte-btn:hover` (misurato a 1440) | 3,50 | scurito |
| `.browser-filters .filter-btn.active`, `.daily-uses button:hover` | circa 3,9 e 3,5 (calcolati dal CSS) | scurito |
| Druido `.feat-item.has` (non è un controllo); `.stage.active`, `.dice-log-result.min`, `.damage-roll-btn:hover` (non disegnati) | — | scurito |
| **`.blast-dice-btn.attack:hover`** (impulsi, 1440 e 375) | **2,41** | **resta chiaro** (4,41) |

- **Passaggi del mouse:** `brightness(0.9)` su «Aggiungi» del Fabbro delle Rune (cambiava solo un bordo sottile), `.add-btn` (stessa luminosità del riposo) e `.btn-danger` (differenza dimezzata). Gli altri restano percepibili (da grigio a pieno, o già scuriti). Provati con una tavola di elementi finti «riposo / passaggio», non sulle schermate vere. Il filtro scurisce anche il testo bianco: per i tre nuovi il contrasto resta circa 4,7, 4,8 e 6,0 (calcolato, non misurato; la guardia non vede i filtri).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Aggiunta la regola sul contrasto nel paragrafo dei token.
- Nessun `!important` nuovo; tolti i tre di `.advance-round-btn`, ora `.header-btn.advance-round-btn` (il tasto lo disegna solo `StatsHeader`, che nessuno usa). Nessun altro selettore nuovo: `.rest-action-btn:disabled` si sposta dopo `.primary` e `.success` (stesso peso, così vince), e le due `.feat-item` del Discepolo del Drago prendono `:where`. Cambiano colori, opacità e filtri, nessuna misura di spazio.

| elemento (vero, 1440 e 375) | prima (dal CSS) | dopo (misurato) |
|---|---|---|
| «Tutti» nella scelta delle lingue | 2,75 | 4,97 |
| sigla di competenza nel dettaglio di un'abilità | 2,75 | 4,97 |
| Alchimista, distintivo del talento | 2,75 | 4,97 |
| Druido, talento posseduto / mancante | 2,87 / 3,63 | 5,09 / 6,26 |
| Investigatore, «Selezionato» | 2,87 | 5,09 |
| Oracolo, fonte del mistero e distintivo di linguetta | 2,33 | 5,17 |
| Psichico, livello dell'incantesimo | 2,46 | 4,97 |
| Mago, talento chiave | 2,75 | 4,97 |
| Taumaturgo, «Iniziato» / «Intensificare» / «Paragone» | 3,15 / 3,82 / 2,19 | 4,97 / 5,63 / 9,58 |
| Fabbro delle Rune, «Aggiungi» | 4,97 (a riposo, invariato) | 4,97 |
| «Elimina» nella conferma della lista personaggi | 3,76 | 5,63 |
| Riposo: «Applica curare ferite» spento / «Esegui Riposo Lungo» | 3,73 / 2,78 | 4,89 / 5,09 |

## Da ricontrollare nel browser

- Il passaggio col mouse su «Lancia», i tasti delle risorse e dell'editor di testo: si deve ancora capire che il tasto risponde.
- Le righe talento del Discepolo del Drago (aperte solo con la sonda).
- La linguetta attiva del catalogo talenti e della scelta di specializzazione (rosso più chiaro).
- «Compra» spento nelle finestre di acquisto (anche le opzioni dell'arma): si deve capire che è spento.
- Esiti del critico, distintivo «riparare» dello scudo: visti solo con la sonda.

## Non verificato

- **Animista** (`.relinquish-status.inactive`): il riquadro compare solo quando il controllo è ceduto, quindi lo stato «inactive» non si disegna mai. **Magus** (`.study-level-badge`): serve uno studio di livello superiore al personaggio, non trovato. Solo sonda.
- Classi che nessun componente disegna, corrette per coerenza: `.mutagen-status`, `.cause-alignment`, `.damage-roll-btn`, `.dice-log-result`, `.dice-result-modifier`, `.blast-mode-btn`, `.utility-btn`, `.utility-buttons-row`, `.modal-tab.accent-green` / `.accent-gold`, `.advance-round-btn`, `.stage` (stadi del Druido).
- `.attack-btn.main-attack:hover` e `.damage-roll-btn:hover`: nella pagina vince un'altra regola, che era già leggibile.
- `.home-user-avatar-placeholder`: serve l'accesso con Google, non fatto.
- **Discepolo del Drago** (`dragon-disciple-modal.css`): finestra non aperta, solo sonda. `.type-tab.active`: non trovato a schermo, solo sonda.
- **Bordi dei controlli:** i bordi grigi del tema (`--desktop-border`) non sono censiti né misurati.
- Testo chiaro o colorato su fondi trasparenti o sfumati: fuori dalla guardia e da questo censimento.
- Un telefono o un tablet veri; Firefox; inglese. Suite completa, test isolati, audit, build: del coordinatore.

## Visto e non toccato

- Altri controlli spenti sbiaditi con l'opacità a metà in tutta l'app (la soglia WCAG li esclude): non censiti.
- Altre regole non circoscritte fra le finestre degli archetipi (`.feat-name`, `.feat-status`, `.feat-item { margin }`).
- Preesistenti: «Alza scudo» attivo perde il fondo al passaggio del mouse; i tasti di Riposo reagiscono solo con lo spostamento; `.browser-filters .filter-btn.active` (`esoteric-polymath.css`) non è circoscritta.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: la sonda (un elemento finto con le classi di una regola, passaggio forzato, contrasto calcolato) come modalità di `scripts/qa/layout.mjs`.
