# SF2-UX L9 — Feedback comune (S12, D2)

Branch: `lavoro/sf2-ux-l9` (da `lavoro/seguiti-finali-2`, riunito prima del commit finale). Report a Coord-A.

## Esito
Fatto. Nuovo `ActionNotice` (role="status", aria-live="polite", 3 s, un solo avviso alla volta, timer ripulito allo smontaggio) usato solo dalle quattro azioni di D2. Nessuna conferma preventiva su «Ripristina».

## File e comportamento
- [src/utils/actionNotice.ts](src/utils/actionNotice.ts) (nuovo): stato dell'avviso fuori da React (`showActionNotice(testo)`, `getActionNotice`, `clearActionNotice`, `ACTION_NOTICE_MS = 3000`). Un avviso nuovo sostituisce il vecchio. Lo stato sta fuori dal componente perché un avviso lanciato subito prima del rimontaggio della scheda (importazione → `navigate` alla nuova scheda) deve restare visibile per il tempo che gli rimane.
- [src/components/common/ActionNotice.tsx](src/components/common/ActionNotice.tsx) (nuovo): la regione `role="status"` resta sempre nel DOM (un lettore di schermo annuncia il testo aggiunto a una regione viva già presente); vuota quando non c'è avviso (nascosta da `:empty`).
- Montaggio: una volta, in [DesktopCharacterLayout.tsx](src/components/desktop/DesktopCharacterLayout.tsx), figlio del contenitore comune a desktop e mobile (`desktop-layout` / `mobile-sheet-host`).
- (a) [LevelSidebar.tsx](src/components/desktop/LevelSidebar.tsx): dopo +/−, «Livello 4: 2 scelte da fare» / «Livello 4». Il conteggio è `countPendingChoices(sections, nuovoLivello)` di UX-L3 (lo stesso del badge), sul piano a schermo. Chiavi esistenti (`builder.level`, `builder.choicesToMakeOne/Many`): nessuna chiave nuova.
- (b) [useCharacterMenuActions.ts](src/hooks/useCharacterMenuActions.ts): importazione riuscita e pulita → avviso «Personaggio importato come nuovo personaggio.» al posto dell'`alert`. Restano `alert`: errori, salvataggio fallito, e il caso di successo CON avviso «contenuti personalizzati mancanti» (va letto: un avviso da 3 s lo farebbe perdere). L'importazione dalla lista personaggi non è toccata.
- (c) «Ripristina tutti gli slot»: NON sta in SpellsPanel ma in [MobileCharacterSheet.tsx](src/components/mobile/MobileCharacterSheet.tsx) (tab Incantesimi, `mobileSheet.restoreSlots`); lì il tocco ripristina e mostra «Slot ripristinati». Sul desktop non esiste un pulsante «ripristina tutti» (c'è solo il Riposo, che ha già il suo modale).
- (d) [SpellsPanel.tsx](src/components/desktop/SpellsPanel.tsx) `handleConsumeSpellSlot`: dopo aver speso lo slot, «Rango 9: 2 slot rimasti» / «1 slot rimasto» / «nessuno slot rimasto». Solo il lancio con slot (non cantrip, non punti focus, non slot di archetipo/ristretti, non preparati: quel ramo usa `castPreparedSlot`).
- i18n (en.ts, it.ts): `spells.slotsLeftMany/One/None`, `spells.slotsRestored`.

## Scostamenti dal brief (da confermare)
1. CSS in un file nuovo [src/styles/action-notice.css](src/styles/action-notice.css) importato dal componente (come `storage-error-notice.css`), non in `desktop.css`: CSS-MAPPA, regola 1, vieta `desktop.css` per roba di una classe sola. Da aggiungere una riga alla tabella di CSS-MAPPA (file fuori dalla mia area, non toccato).
2. Toccati anche `MobileCharacterSheet.tsx` (punto c, vedi sopra) e i test esistenti `MobileCharacterSheet.test.tsx` (nuovo `describe`, `it`/`en`) e `useCharacterMenuActions.import.dom.test.tsx` (il successo ora produce l'avviso, non l'alert: aspettativa aggiornata di proposito, requisito corrente = D2).
3. Soglie: nessuna.

## Comandi eseguiti
- `npx vitest run src/components/common/ActionNotice.dom.test.tsx src/hooks/useCharacterMenuActions.import.dom.test.tsx src/components/mobile/MobileCharacterSheet.test.tsx src/components/desktop/LevelSidebar.test.tsx` → 4 file, 60 test verdi (prima del merge finale).
- `npx tsc -b` → 0 errori; `npx eslint` sui file toccati → 0 problemi.
- Prove (ActionNotice.dom.test.tsx, 10 test): componente (live region, sparisce a 3 s con fake timers, due avvisi → un elemento col testo dell'ultimo e durata che riparte, timer ripulito allo smontaggio, rimontaggio con tempo residuo) + per `it` e `en`: livello (testo esatto «Livello 4: 2 scelte da fare» / «Level 4: 2 choices to make», poi «Livello 2» senza scelte), importazione (nessun `alert`, testo `menu.importedAsNew`), lancio in SpellsPanel (Bardo con Fear: «Rango 1: 2 slot rimasti», poi «1 slot rimasto»). Ripristino slot: test in MobileCharacterSheet.test.tsx.
- Vedi «check:delegato» in fondo.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `src/styles/action-notice.css` (file nuovo, importato dal solo componente) perché la classe `.action-notice` è nuova e di un solo componente (regola 1; stesso schema di `storage-error-notice.css`).
- Elementi toccati: `.action-notice` (regione fissa in basso al centro, `position: fixed`, `pointer-events: none`, `z-index: 100000` sotto l'avviso di storage 100001, `max-width: calc(100vw - 2rem)`, `:empty { display: none }`), visibile solo per 3 s dopo le quattro azioni; fuori dal flusso, quindi non sposta nulla.
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .action-notice (vuoto) | assente | non misurato: nessun browser (display:none, fuori flusso) | assente | non misurato: nessun browser |
| .action-notice (3 s) | assente | non misurato: nessun browser (atteso ≤ ~330×~34 al centro, a 16 px dal fondo) | assente | non misurato: nessun browser (atteso ≤ 343 px di larghezza) |
| `.desktop-layout` / `.mobile-sheet-host` | invariati | non misurato: nessun browser (nessun figlio in flusso aggiunto) | invariati | non misurato: nessun browser |

## Da ricontrollare nel browser
- Scheda desktop 1440: premi + su un personaggio con scelte da fare al livello successivo → in basso al centro «Livello N: M scelte da fare», sparisce dopo ~3 s; non copre l'ingresso della barra in basso a sinistra del piano e non intercetta i clic.
- Scheda mobile 375: tab Incantesimi → «Ripristina tutti gli slot» → «Slot ripristinati» in basso, entro la larghezza dello schermo, non coperto dalla barra delle schede / area sicura.
- Desktop 1440 e mobile 375: Lancia un incantesimo con slot (Bardo) → «Rango N: X slot rimasti»; lanciarne due di fila → un solo avviso col testo dell'ultimo.
- Menu → Importa un JSON valido → nessun alert, la scheda nuova si apre e mostra «Personaggio importato come nuovo personaggio.» per ~3 s (anche a 375).
- Con l'avviso di errore di salvataggio (`.storage-error-notice`) acceso: i due avvisi non devono nascondere i controlli (quello di storage sta sopra per z-index).

## Non verificato
- Suite completa (compito del coordinatore); nessun browser (il brief non lo chiede), quindi nessuna misura CSS reale e nessuna prova di sovrapposizioni.
- Il conteggio «scelte da fare» dopo +/− è calcolato sul piano ancora a schermo (prima del ricalcolo): se il ricalcolo cambia le righe dei livelli superiori, il numero può differire dal badge che compare un attimo dopo.
- Lancio con slot di archetipo/ristretti/preparati e il «Ripristina» del Riposo non producono avviso (fuori dai quattro punti di D2).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: i test che stubbano `alert` per verificare un esito di successo (come `useCharacterMenuActions.import.dom.test.tsx`) vanno aggiornati quando un'azione passa a un avviso: un grep di `vi.stubGlobal('alert'` nei test elencherebbe i punti da rivedere se in futuro altre azioni (copia stat block, copia link) passassero ad `ActionNotice`.

## Correttivo (rilievi del pf2e-reviewer)
Branch `lavoro/sf2-ux-l9` (dopo il merge di `lavoro/seguiti-finali-2`, che include UX-L8; nessun conflitto).

1. **ALTA, test dipendente dall'ordine dei file**: `src/testSetup.ts` azzera l'avviso (`_resetActionNoticeForTests()`) all'inizio di ogni file (stato di modulo in `utils/`, che resta in cache con `isolate:false`); `MobileCharacterSheet.test.tsx` lo azzera anche in `beforeEach`. In più l'avviso di livello non parte più da `LevelSidebar` (vedi 3), quindi `LevelSidebar.pending.dom.test.tsx` non lascia più nulla. Prova: `vitest run --no-file-parallelism --sequence.shuffle.files --sequence.seed=1|42|7` su LevelSidebar.pending + MobileCharacterSheet + ActionNotice + DesktopCharacterLayout.level + useCharacterMenuActions.import → 5 file, 56 test verdi in tutti e tre gli ordini.
2. **MEDIA, regione viva**: `.action-notice:empty` non è più `display: none` ma nascosta solo alla vista (`width/height: 1px`, `clip-path: inset(50%)`, `opacity: 0`, senza padding/bordo/ombra): la regione `role="status"` resta nell'albero di accessibilità. Il messaggio sta in uno `<span key={id}>`: lo stesso testo due volte di fila sostituisce il nodo e quindi viene riannunciato. Prova (`ActionNotice.dom.test.tsx`): regione presente e senza figli; regola `:empty` con `clip-path` e senza `display:none` (letta dal CSS); due `showActionNotice('Slot ripristinati')` di fila → la regione resta lo stesso elemento, il figlio è un nodo nuovo e un MutationObserver vede due nodi aggiunti.
3. **MEDIA, livello da tutti i comandi**: l'annuncio sta ora nel punto unico `changeLevel` di `DesktopCharacterLayout` (limita 1–20, ignora livello uguale o non numerico, aggiorna il personaggio, chiama `announceLevelChange`, nuova funzione in `levelSections.ts`). Lo usano la barra in alto (`TopBar`), la barra del piano (`LevelSidebar`, che non annuncia più) e il campo livello mobile (nuova prop opzionale `onLevelChange` di `MobileCharacterSheet`; senza la prop il campo aggiorna il personaggio come prima). Con il piano nascosto (desktop) il conteggio è 0 e l'avviso dice solo «Livello N». Prova (`DesktopCharacterLayout.level.dom.test.tsx`, layout reale): + e − della barra in alto, + della barra del piano e + e digitazione del campo mobile → avviso «Livello N…»; livello digitato uguale all'attuale → nessun avviso; un solo `role="status"`. `ActionNotice.dom.test.tsx` prova `announceLevelChange` (it ed en: «Livello 4: 2 scelte da fare», «1 scelta da fare», solo «Livello N»).
4. **MEDIA, reset**: `_resetActionNoticeForTests` azzera solo `current` e `counter` (non più i listener) e notifica gli ascoltatori. Prova: `ActionNotice` montato, avviso, reset → regione vuota, nuovo avviso visibile (id riparte da 1).
5. **BASSA**: spazio dopo la virgola nell'import di `LevelSidebar.tsx` (l'import di `showActionNotice` non serve più ed è tolto).
- `docs/CSS-MAPPA.md`: riga per `action-notice.css` nella tabella «Dove scrivere».

### Verifiche
- `npx vitest run` su: LevelSidebar.test, LevelSidebar.pending.dom.test, MobileCharacterSheet.test, ActionNotice.dom.test, DesktopCharacterLayout.level.dom.test, useCharacterMenuActions.import.dom.test → verdi (ordine normale e 3 ordini mescolati).
- `npx tsc -b` → 0 errori; `npx eslint` sui file toccati → 0 problemi.

### Misure CSS
- Letto docs/CSS-MAPPA.md: sì. Toccata solo la regola `.action-notice:empty` in `src/styles/action-notice.css` (stesso file di prima).

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .action-notice (vuoto) | display:none (fuori dall'albero a11y) | 1×1 px ritagliato e trasparente, `position: fixed`, fuori dal flusso (non misurato: nessun browser) | idem | idem (non misurato: nessun browser) |
| .action-notice (3 s) | invariato | invariato | invariato | invariato |

### Da ricontrollare nel browser
- Desktop 1440 e mobile 375: senza avviso nessuna barra/ombra/bordo visibili in basso al centro (l'elemento vuoto è 1×1 px trasparente); `+` della barra in alto, `+` del piano e campo livello mobile → «Livello N: M scelte da fare» per ~3 s, un solo avviso.

### Non verificato
- Suite completa (coordinatore); nessun browser, né lettore di schermo reale (l'annuncio ripetuto è provato via DOM, non con tecnologia assistiva).

### Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: i reset «solo per i test» dello stato di modulo (`_reset…ForTests`) potrebbero stare in un solo punto di `testSetup.ts` (ora c'è solo quello dell'avviso).

## Correttivo 2 (ripresa dopo budget finito della riserva precedente)
Branch `lavoro/sf2-ux-l9-c2` (da `52653e2ab`, commit «wip» sopra `3492d0f2d`).

- **Fatto dal predecessore** (commit wip): contatore dell'avviso crescente anche nel reset di test; `changeLevel` di `DesktopCharacterLayout` con piano nascosto costruisce le sezioni solo per l'annuncio. Questo sostituisce la frase del punto 3 sopra («con il piano nascosto il conteggio è 0»): ora il conteggio c'è anche a piano nascosto.
- **A) Test del piano nascosto** (`DesktopCharacterLayout.level.dom.test.tsx`): `pf2e-plan-visible='false'`, desktop, Fighter 1→2 col talento di classe vuoto → pannello del piano assente e avviso `/^Livello 2: .*scelt/`.
- **B) Campo livello mobile** (`MobileCharacterSheet.tsx`): bozza locale `levelDraft` (stato dichiarato prima di ogni return anticipato). L'input mostra `levelDraft ?? livello`; `onChange` aggiorna solo la bozza; applica su blur e su Invio (bozza non vuota → `applyLevel(Number(bozza))`, poi bozza a `null`); − / + azzerano la bozza e applicano subito. Motivo: prima, digitando «12» da livello 5 il personaggio scendeva davvero a 1 a metà digitazione e l'avviso partiva due volte. `numberControl` (HP, round dei buff) resta invariato.
- **Test B** (stesso file, nuovo `describe`): − / + applicano subito; digitare non chiama `onCharacterUpdate`, il blur applica e annuncia; da livello 5 «1» poi «12» → nessuna chiamata né avviso a metà, al blur UNA chiamata (livello 12) e UN avviso «Livello 12…» (contati con `subscribeActionNotice`); «5» + blur → nessuna chiamata né avviso; Invio applica; campo svuotato + blur → nessuna applicazione. Il vecchio test «digitazione applica a ogni tasto» è stato sostituito.

### Verifiche
- `npx vitest run` su ActionNotice, DesktopCharacterLayout*, MobileCharacterSheet*, actionNotice: 4 file, 62 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: esito nel messaggio al coordinatore.
- Non verificato: suite completa; browser (il campo livello mobile con tastiera reale va ricontrollato a 375 px: digitare «12» da livello 5, uscire dal campo e premere Invio).
- Misure CSS: nessun `.css` toccato in questo correttivo.
- Lezione nuova: nessuna. Candidato hook: nessuno. Candidato strumento: nessuno.
