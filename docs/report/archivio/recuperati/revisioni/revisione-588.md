# Revisione PR #588: fix GM dal QA n256 (R5, FL11, FL14, FL15)

Branch `claude/fix-qa-n256-gm`, testa `a521b5e96`, base `dacbb1711`. Revisione in sola lettura: diff, codice del branch, `qa-n256.md` (worktree qa-login-k-435400), GM Core (.txt). Nessun test lanciato e nessuna misura nel browser.

**Esito: 0 alte, 1 media, 2 basse.**

## Punti richiesti

### 1. Numero di copia e taglio a 2 righe (R5)
- **Struttura nuova.** Ogni nome sta in `.gm-combatant-name-line`, anche quelli senza numero. Si taglia solo `.gm-combatant-name-base`: 2 righe a ogni larghezza, 3 righe da 768 px. Il numero (`-copy`, `flex: none`) è fuori dal taglio (`gm-session.css:679-684`).
- **Taglio dei nomi senza numero.** A 375 non si rompe. Il taglio a 2 righe che prima stava sul `<strong>` in `gm-mobile.css:181` ora sta sulla base, che avvolge anche i nomi senza numero (`SessionPanel.tsx:407`).
- **Regole della #587.** La #587 aveva `.gm-combatant-name-numbered` con base a una riga e puntini, `small` che si accorcia per prima e regola fuori dal `@media`. Quelle regole sono sostituite, non perse.
  - Il numero resta sempre visibile.
  - Il barrato del combattente a terra passa ancora sul numero: la decorazione si propaga agli elementi flex.
  - La classe `gm-combatant-name-numbered` non ha più lettori in `src/` né in `scripts/`. I flussi `gm.mjs` e `gm-scorrimento.mjs` leggono `.gm-combatant-name` con gli spazi compattati, come prima.
  - La bassa B1 della #587 (la regola fuori dal `@media` vinceva sul taglio del telefono) è superata dalla nuova struttura.
- **Altezza delle righe.** Vedi M1: è il punto da decidere.

### 2. «· Furtività» e nomi quasi uguali
- **Furtività.** `small` ora è `display: block` (`gm-session.css:684`), quindi «· Furtività» e «agisce prima» stanno sempre su una riga loro, leggibili. Il difetto del QA a 1440 (larghezza 0) è risolto.
- **Nomi quasi uguali da 768 px.** Con 3 righe da circa 125 px, «Arcidrago della Palude (Incantatore)» ci sta di solito intero, quindi si distingue da «Arcidrago della Palude».
- **A 375 no.** Lì le due copie restano «Arcidrago / della Palude…» con lo stesso numero. Il `title` c'è (`SessionPanel.tsx:403`), ma sul telefono non si vede, perché serve il passaggio del mouse. Vedi B1.

### 3. FL11: corretto
- I pulsanti di «+ Creatura» (`GMAddCreaturePopover.tsx:196-201`) e del blocco statistiche (`GMMonsterStatBlock.tsx:650-662`) usano `gm.sessionRollPublic` e `gm.sessionSecret`:
  - in italiano «Pubblico» e «Solo GM»;
  - in inglese «Public» e «GM only».
- L'avviso nuovo cita esattamente queste parole in tutte e due le lingue.
- Il report del delegato dice «FL11 cambiato solo l'italiano», ma il diff cambia anche `en.ts:440`. Il codice è giusto, è sbagliato il report (vedi B2).

### 4. FL14 «Fuori scala»: corretto, anche nel caso misto
- **La regola regge sul manuale.** In GM Core una creatura a livello del gruppo +4 vale da sola 160 PE, cioè il budget Estremo per 4 PG (`encounterBudget.ts:17,21`; GM Core, tabella dei PE delle creature). Una creatura a +5 è oltre Estremo per definizione. Il totale parziale che la esclude («Banale», «Bassa»…) è quindi falso, e nasconderlo è giusto anche quando altre creature sono contate.
- **Il codice copre tutte le uscite.** `offScale` (`GMEncounterDifficulty.tsx:134`) vale per qualunque `issue` `too-strong`, pericoli compresi (`encounterBudget.test.ts:139`):
  - striscia (`onSummary`): «Fuori scala»;
  - riquadro: «Fuori scala»;
  - barra: nascosta;
  - `aria-current`: assente.
  - `data-threat="extreme"` ha già il suo colore (`gm-session.css:429`).
  - Gli avvisi per creatura restano.
- **Test.** Sia il caso «solo drago» sia il caso misto verificano che «Banale» non compaia.
- **Nota, non un rilievo.** Un pericolo *semplice* a +5 fa dire «Fuori scala: troppo forte» a tutto l'incontro. La tabella dei pericoli di GM Core si ferma a +4, quindi «fuori scala» è letterale. «Troppo forte» per una trappola semplice è un po' forzato, ma il caso è raro.

### 5. FL15: la motivazione regge
- Il segnaposto funziona solo su un campo vuoto. Tratti, Velocità, Abilità, Linguaggi, Sensi e Immunità contengono già il testo inglese, quindi lì non si può applicare.
- Salvarli tradotti è rischioso, e su questo il delegato ha ragione. Il blocco statistiche li rende a ogni lettura partendo dal grezzo:
  - `monsterSpeedsTextIt` più `distances` per i metri, a `GMMonsterStatBlock.tsx:803`;
  - `monsterSensesTextIt`, `monsterLanguagesTextIt`, `monsterSkillsTextIt`.
  - Un valore già italiano verrebbe ritradotto o non riconosciuto, e Élite/Debole riscrive `skills`.
- **Alternativa semplice, facoltativa.** Una riga di sola lettura sotto ogni campo grezzo («A schermo: 7,5 m, volare 18 m»), fatta con le stesse funzioni del blocco statistiche. Non tocca il dato salvato e costa poco. È un miglioramento, non un difetto: il QA stesso scriveva «Forse voluto».
- **Placeholder.** È corretto: mostra il nome che l'app usa a schermo, solo per le copie dell'archivio, solo se diverso dall'inglese, e non lo salva. Il test verifica che `onChange` non venga chiamato.

## Rilievi

### Media

**M1. Da 768 px le righe del tracciato raddoppiano per ogni nome lungo, non solo dove il QA chiedeva** (`gm-session.css:669-674`, `679-684`)
- **Cosa chiedeva il QA.** n256 R5 era KO solo a 375. A 1440 la riga era «OK», con righe da 58 px, scelta voluta di QA #302(4) e #304 (commento a `gm-session.css:633-643`).
- **Cosa fa la PR.** Cambia anche da 768 px, e per tutti i combattenti, compresi i PG e i PNG fatti a mano senza numero.
  - Il nome non è più a una riga con i puntini, ma fino a 3 righe in un blocco di circa 125 px.
  - Le tabelle del delegato a 1440: riga con nome lungo da 94-116 px, e 141-158 con Furtività, contro 58.
- **Tre righe in più si sommano:**
  1. **Il numero va a capo ogni volta che il nome ne occupa più di una, non solo «quando non sta di fianco».** La base è `flex: 0 1 auto; max-width: 100%` dentro una riga `flex-wrap: wrap`: un testo che va a capo prende tutta la larghezza, quindi il numero scende sempre su una riga sua («Arcidrago della / Palude / 1»). Il commento a `gm-session.css:678` descrive un comportamento che il CSS non ha. Lo stesso succede a 375: le copie «Arcidrago della Palude 1/2», che il QA n256 vedeva «su 2 righe senza puntini», diventano 3 righe.
  2. `.gm-combatant-id { flex-wrap: wrap }` (riga 670, nuova da 768 px) manda sotto il nome l'icona del tipo, «PNG» e il distintivo di salute.
  3. `small` su una riga sua: questa serve davvero (punto 2).
- **Perché pesa al tavolo.** Con 6-8 mostri dal nome lungo il tracciato da desktop diventa circa il doppio più alto: si scorre di più proprio dove il QA era a posto. Il requisito forzava solo il punto 3 e il numero visibile.
- **Proposta (non misurata, da verificare nel browser).**
  - Da 768 px, `.gm-combatant-name-line { flex-wrap: nowrap }` e `-webkit-line-clamp: 2` invece di 3: il numero resta in fondo all'ultima riga del nome (`align-items: flex-end` c'è già).
  - Togliere `flex-wrap: wrap` da `.gm-combatant-id` da 768 px.
  - Un nome di 2 righe è alto circa 35 px e sta dentro la riga da 58 px, che è determinata dalla barra dei PF (36 px). Le righe dovrebbero tornare a circa 58 px, più circa 17 px solo con Furtività.
  - Il costo: «(Incantatore)» da 768 px torna tagliato in qualche caso. Per questo serve B1.
  - A 375 si può tenere `wrap`: la scelta dell'advisor del delegato, per non tagliare «della Palude» a 90 px, lì regge. Mandare il numero a capo solo quando serve davvero non si ottiene con il flex; la variante compatta per il telefono è il numero prima del nome, in un'etichetta, con lo stesso costo di larghezza. Da misurare.
- Se il coordinatore preferisce leggere tutto il nome a ogni costo, la scelta del delegato è accettabile. Allora però vanno corretti il commento di riga 678 e quello di QA #299 (B2).

### Basse

**B1. A 375 due copie quasi uguali con lo stesso numero non si distinguono, e il `title` sul telefono non si vede** (`SessionPanel.tsx:403`, `gm-session.css:682`)
- «Arcidrago della Palude 1» e «Arcidrago della Palude (Incantatore) 1» si leggono tutte e due «Arcidrago / della Palude… 1». È il caso aggiuntivo del QA n256 (`R5-due-copie-indistinguibili-375.jpg`).
- Il «title come minimo» richiesto vale solo con il mouse.
- **Proposta:** nella riga aperta niente taglio, cioè `.gm-combatant-expanded .gm-combatant-name-base { -webkit-line-clamp: unset; display: block; }`. Al tocco il GM legge il nome intero. Vale anche come rimedio a 1440 se si accetta M1.

**B2. Commenti e report non allineati al codice**
- Il commento a `gm-session.css:633` dice ancora «Below 768 px gm-mobile.css keeps its two lines», ma il taglio ora sta in `gm-session.css:682` a ogni larghezza.
- Il commento a `gm-session.css:678` («a number that does not fit beside the name goes to the next line»): vedi M1.
- Il report del delegato, checklist 2, dice «FL11 cambiato solo l'italiano», ma il diff cambia anche `en.ts:440`.
- Spazio mancante in `en.ts:699` (`"gm.encounter.tooStrong":"{name}…`).

## Fuori lista
Nessuno.

## Non verificato
- Nessuna misura nel browser. Le altezze vengono dalla tabella del delegato; la proposta di M1 è ragionata.
- Il test R5 nuovo (`SessionPanel.nomiItaliani.dom.test.tsx`) controlla solo la struttura del DOM: passerebbe anche con il numero nascosto dal CSS.
- Il tavolo condiviso del giocatore (`SharedInitiativeTable` → `SessionPanel`, dentro `.gm-session-tracker-panel`) riceve le stesse regole e non è stato guardato.

## Da ricontrollare nel browser
Sessione GM con login (5181), in italiano. Arcidrago della Palude e Arcidrago della Palude (Incantatore) copiati nel Bestiario; 2 copie ciascuno nel tracciato; un PG o un PNG fatto a mano con nome lungo (es. «Guardia Scheletrica Insanguinata»).
1. A 1440: altezza delle righe con nome lungo e con «Goblin 1». Il numero sta in fondo al nome o su una riga sua? Le due copie quasi uguali si distinguono?
2. A 800: stessa scena, più il PG con nome lungo (nome senza numero da 768 px).
3. A 375: le due copie quasi uguali. Toccando la riga si legge il nome intero? Oggi no (B1).
4. Copia tirata con Furtività dal blocco statistiche: «· Furtività» su riga sua, a 375 e a 1440.
5. Combattente a terra: il barrato copre anche il numero.
6. Tavolo condiviso del giocatore (5182, sessione unita): nomi lunghi e numeri a 375 e a 1440.
7. Difficoltà, «Livello del gruppo» = 3 con un Arcidrago e un orco: striscia e riquadro «Fuori scala: troppo forte», senza barra; a 375 la striscia non esce dallo schermo.
8. «+ Creatura», 2 copie: l'avviso cita «Pubblico» e «Solo GM» come i pulsanti accanto; in inglese «Public» e «GM only».
9. Editor del Bestiario, copia dell'archivio: «Nome (italiano)» vuoto con «Arcidrago della Palude» in grigio. Dopo «Salva» il campo resta vuoto.

## RIEPILOGO
- **0 alte, 1 media, 2 basse.**
- **M1:** da 768 px le righe dei nomi lunghi passano da 58 a 94-158 px, anche per i PG.
  - Il numero va a capo ogni volta che il nome va su più righe.
  - `.gm-combatant-id` va a capo da 768 px.
  - Proposta non misurata: da 768 px `nowrap` sulla riga del nome, taglio a 2 righe, niente `wrap` sull'id.
- **B1:** a 375 le copie quasi uguali non si distinguono e il `title` non serve al tocco. Proposta: niente taglio nella riga aperta.
- **B2:** commenti CSS 633/678 superati, report FL11 impreciso, spazio in `en.ts:699`.
- **FL11, FL14 (anche il caso misto, verificato su GM Core) e FL15 (solo segnaposto):** corretti. La motivazione di FL15 regge. Facoltativa una riga «A schermo: …» sotto i campi grezzi.
