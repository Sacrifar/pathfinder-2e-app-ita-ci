# Revisione PR #650 (W): finestre basse da 1024 px e stile di `.curriculum-warning`

- **Branch:** `claude/fix-finestre-basse-curriculum` → `lavoro/migliorie-6`, testa `51533f2ce`, 3 commit.
- **Codice:**
  - `src/hooks/useShortColumn.ts` (nuovo);
  - `DesktopCharacterLayout.tsx` (+3 righe);
  - `src/styles/desktop.css` (+32);
  - test `DesktopCharacterLayout.shortColumn.dom.test.tsx` e `sheetShortColumn.css.test.ts`.
- **Altro:** fixture FB1 con la sua ricetta, report del delegato, una lezione.

**Esito: 0 alte, 0 medie, 1 bassa.**

## Rilievi

### B1 (bassa): fra 768 e 1023 px il titolo del rango con l'avviso del curriculum resta a capo
In `desktop.css`, il blocco nuovo dopo `.spell-level-header` è questo:
```css
@media (min-width: 1024px) {
    .spell-level-header:has(.curriculum-warning) { gap: var(--space-2); }
    .spell-level-header:has(.curriculum-warning) h5 { flex-shrink: 0; }
}
```
Le misure del delegato a 1024×768 mostrano il difetto che questo blocco corregge: prima il titolo era 112×49, cioè su due righe accanto a un avviso di 275 px.
- Sotto i 768 px c'è la regola della #647 (avviso su una riga sua).
- Da 1024 px c'è questa.
- Fra 768 e 1023 px non c'è nessuna delle due, e lì la colonna è ancora più stretta che a 1024. Il titolo «Rango incantesimo 1» va quindi a capo come prima.

Il delegato lo dichiara («768-1023 nel browser: le regole nuove partono da 1024»), ma per una regola di sola disposizione dell'intestazione la soglia giusta è quella del telefono, non quella della colonna bassa.

**Correzione proposta:** portare il blocco a `@media (min-width: 768px)`. Sotto i 768 vince la regola del telefono della #647 (`order: 1; flex: 1 0 100%` sull'avviso, `flex: 0 0 auto` sul titolo), quindi le due non si toccano. Va aggiornato anche il test in `sheetShortColumn.css.test.ts`, che cerca la stringa esatta `@media (min-width: 1024px) {\n    .spell-level-header:has(...)`. Da misurare: FB1 a 768×900 e 1023×768, titolo su una riga.

## Cosa ho controllato (a posto)

### Regole della #647 sotto i 1024
- Tutte le regole nuove della colonna stanno in `@media (min-width: 1024px)` (con `is-short`) o in `(min-width: 1024px) and (max-height: 780px)` (abilità). Sotto i 1024 le regole della #647 (`.desktop-layout .desktop-content` che scorre sempre) restano le sole.
- L'hook mette `is-short` anche a 768-1023, ma lì nessun selettore lo legge.
- Unica regola nuova senza media query: `:where(.spell-level-header) .curriculum-warning { font-size: 11px; color: var(--desktop-accent-orange) }`.
  - Pesa (0,1,0) e ha solo corpo e colore.
  - Le regole della #647 per il telefono (0,3,0) sono di disposizione.
  - Si sommano senza scontrarsi.
- Unica differenza di comportamento sotto i 1024: `backToTabStart` gira anche a 768-1023. Se la colonna è scorsa oltre l'inizio delle linguette, cliccandone una si torna lì. Lì le linguette non sono appiccicose, quindi capita solo se sono visibili a metà, e il risultato è comunque quello giusto. Non è un rilievo.
- Telefono: `.desktop-content` non esiste nella scheda mobile (`mobile-sheet-host`). `columnRef` si aggancia solo nel ramo desktop, e con `column` nullo l'effetto non fa nulla.

### Desktop a 1024 e 1440
- **Senza `is-short` nulla cambia:** le regole di base (`.desktop-content` con `overflow: hidden`, `.tab-content` con `flex: 1`) restano. Le misure del delegato a 1440×900 e 1024×900 sono identiche prima e dopo.
- **Con `is-short`**, che compare solo quando sotto i blocchi in alto restano meno di 300 px:
  - scorre la colonna;
  - i blocchi non si schiacciano (`flex-shrink: 0`);
  - `.tab-content` è alto quanto il contenuto;
  - incantesimi, `.spells-tab-content` e impulsi hanno `flex: none; height: auto`, quindi uno scorrimento solo, come la #647 a 768;
  - `.main-content-area` ha `min-width: 0`, quindi lo scorrimento laterale resta dentro.
- **`useShortColumn`:**
  - misura i blocchi sopra il corpo, non il corpo, quindi la risposta non dipende dal contenuto;
  - nei due stati i blocchi in alto hanno la stessa altezza (con `is-short` non si restringono, senza `is-short` ci stanno per definizione), quindi non c'è oscillazione fra i due stati;
  - `setShort` con lo stesso valore non fa ridisegnare;
  - `ResizeObserver` sulla colonna e su ogni figlio, più `MutationObserver` sui figli diretti (condizioni ed effetti che compaiono), è giusto;
  - la colonna non disegnata (`clientHeight` 0) non cambia stato.
- **Linguette appiccicose** (`position: sticky; top: 0; z-index: 5`):
  - lo sfondo di `.character-tabs` è opaco (`--desktop-bg-secondary`), quindi il contenuto non si vede attraverso;
  - nella scheda non ci sono altri `z-index` bassi né menu a tendina nei blocchi sopra (SurvivalHeader, ActiveConditions, SituationalEffectsPanel) che le linguette possano coprire;
  - `.feat-choice-dropdown` (100) resta sopra.
- **`backToTabStart`:** prima del cambio di linguetta somma l'altezza dei blocchi sopra le linguette (non usa `offsetTop`, che da appiccicose segue lo scorrimento) e scrive `scrollTop` solo se si è scorsi oltre. Il test lo prova (scritto mentre la linguetta attiva è ancora la vecchia; nessuna scrittura se si è sopra).
- **Colonna di sinistra** (`max-height: 780px`):
  - `:where(.desktop-layout .combat-column) .skills-list-box { flex: none }` pesa (0,1,0) e viene dopo la regola di base `.skills-list-box` (riga 731), quindi vince;
  - `.combat-column` ha già `overflow-y: auto` e `.skills-list` non ha più un'altezza da superare, quindi lo scorrimento è uno solo;
  - `.skills-list.virtual-list` esiste nel CSS ma nessun componente lo usa.
- **Avviso di archiviazione:**
  - lo spaziatore su `.skills-list-box > .skills-list` resta in fondo a ciò che scorre, perché il riquadro abilità è l'ultimo blocco di `CombatColumn`;
  - a destra con `is-short` vale quanto detto per la #647 (spaziatore su `.main-content-area`, o sul pannello interno per incantesimi e impulsi, sempre l'ultimo blocco).

### Test
- `sheetShortColumn.css.test.ts` controlla il blocco `is-short`, le abilità senza `min-height` e lo stile dell'avviso senza regole di disposizione. È legato alle stringhe esatte, con la stessa fragilità già annotata per la #647.
- `DesktopCharacterLayout.shortColumn.dom.test.tsx`: soglia 299/300, pannello in alto che cresce e poi si richiude, ritorno all'inizio cambiando linguetta, colonna non disegnata. Altezze e `ResizeObserver` sono finti, cosa dichiarata.

## Note (non rilievi)
- `DesktopCharacterLayout.tsx:136`: `const [activeDetailsTab,setActiveDetailsTab]` senza spazio dopo la virgola (riga toccata per errore, solo estetica).
- Il report dichiara test:guardie, check:delegato e `tsc -b` «in attesa del turno sul PC».
- Non sono verificati dal delegato l'inglese (le etichette più lunghe mandano a capo le linguette, ma l'hook misura le linguette, quindi è coperto) e condizioni o buff attivi (coperti solo dal test).

## Comandi eseguiti
- `gh pr view 650`, `git diff origin/lavoro/migliorie-6...origin/claude/fix-finestre-basse-curriculum`.
- `git show` di `desktop.css`, `CombatColumn.tsx`, `SurvivalHeader`/`ActiveConditions`/`SituationalEffectsPanel` e del report.
- Grep di `z-index`, `skills-list-box` e `virtual-list`.
- Tutto in sola lettura; nessun test lanciato.

## Da ricontrollare nel browser
1. DC2, 1024×660: Incantesimi scorre con la colonna fino all'ultimo rango, le linguette restano in cima; clic su Azioni mostra l'inizio delle azioni.
2. G-cineta, 1024×660: impulsi visibili e scorribili fino in fondo; a sinistra uno scorrimento solo fino all'ultima abilità.
3. DC2 e G-chierico, 1440×900 e 1024×900: nessuna differenza rispetto a prima.
4. DC2, 1024×660 con condizioni e un effetto situazionale attivi, poi tolti: la colonna passa a «bassa» e torna com'era.
5. FB1, 1024×768 e 1440×900: avviso arancione da 11 px e «Rango incantesimo 1» su una riga.
6. FB1, 768×900 e 1023×768: oggi il titolo va a capo (B1); dopo la correzione deve stare su una riga.
7. FB1, 375: avviso sotto il titolo (#647) e arancione.
8. DC2, 768×900: le regole della #647 sono invariate (scorre la colonna in ogni linguetta).

---

## Delta `51533f2ce` → `5e538e9a2`: correzione di B1

**Esito: 0 alte, 0 medie, 0 basse. B1 è chiusa.**

### Cosa cambia
- La regola «titolo intero» (`gap` e `h5 { flex-shrink: 0 }`) parte da `min-width: 768px`. Sotto i 768 resta la regola del telefono della #647.
- Nuovo blocco `@media (min-width: 768px) and (max-width: 1023px)`:
  - `.spell-level-header:has(.curriculum-warning)` ha `flex-wrap: wrap` e `row-gap`;
  - `.slot-icons` ha `margin-left: auto`;
  - `.spell-level-header .curriculum-warning` ha `order: 1; flex: 1 0 100%`.

### Verifiche
- **Ambito nella fascia 768-1023.**
  - Le prime due regole agiscono solo su un'intestazione che contiene l'avviso, per via del `:has`.
  - La terza agisce solo sull'avviso stesso.
  - L'avviso esiste solo in `PreparedSlotGroup.tsx` (Mago con un rango a cui manca l'incantesimo del curriculum).
  - Nessun'altra intestazione di rango (spontanei, Focalizzazione, Rituali, Innati, seconda classe senza avviso) viene toccata.
- **Nessuna sovrapposizione con le regole della #647 nella stessa fascia**, che riguardano `.desktop-content`, `.tab-content`, `.main-content-area`, `.spells-panel` e `.spells-tab-content`. Lo scorrimento della colonna non cambia.
- **Disposizione.** L'intestazione è `display: flex; justify-content: space-between` (riga 4750) con tre figli: titolo, avviso, `.slot-icons`.
  - Con `order: 1` e `flex: 1 0 100%` l'avviso va su una riga sua, sotto.
  - Sulla prima riga restano titolo e icone; `margin-left: auto` tiene le icone a destra anche con `row-gap` e a capo.
  - È coerente con le misure di FB1: titolo 171×19 a 768×900 e a 1023×768, quindi su una riga.
- **A 1024 e oltre** il blocco nuovo non vale, e la regola «titolo intero» è quella già rivista sopra. Le misure del delegato a 1024 non cambiano.
- **Sotto i 768** nessuna delle due regole vale, quindi resta la #647 (`.mobile-sheet-content …`, avviso sotto).
- **Test.**
  - Il caso della soglia è aggiornato a 768.
  - Il caso nuovo controlla `flex-wrap`, `margin-left: auto` e `order`/`flex` nel blocco 768-1023.
  - Entrambi sono legati alla stringa d'apertura esatta, con la stessa fragilità già annotata.

### Nota (non un rilievo)
- `DesktopCharacterLayout.tsx:136`: lo spazio dopo la virgola è stato aggiunto, ma ora manca quello dopo `=` (`] =useState<…>`). È di nuovo solo estetica, e nessun lint la vede.

### Comandi eseguiti
- `git show 5e538e9a2`, `git show origin/claude/fix-finestre-basse-curriculum:src/components/desktop/spells/PreparedSlotGroup.tsx`, grep di `curriculum-warning`. Tutto in sola lettura; nessun test lanciato.

### Da ricontrollare nel browser
- FB1, 768×900 e 1023×768: «Rango incantesimo 1» su una riga con le icone degli slot a destra e l'avviso arancione sotto. Sempre a queste larghezze, gli altri ranghi senza avviso sono uguali a prima.
- FB1, 1024×768 e 1440×900: l'avviso accanto al titolo come prima.
