# Revisione PR #600: fuori lista del QA n259 (testi, Esemplare, tracker GM, Spadaccino, Shade)

Branch `claude/fix-qa-n259-testi` (head 3c978ef2e), base `lavoro/migliorie-6` e01c5dd1e. Revisione del solo codice: nessun test lanciato, nessun browser.

## Esito

**0 alte, 1 media, 2 basse.**

## Rilievi

### Media

**M1. «Fonte: Manual» resta nella finestra dello Spadaccino di classe.**
- Dove: `src/components/desktop/SwashbucklerModal.tsx:300-304`, insieme a `src/utils/situationalToggles.ts:43`.
- Cosa succede: l'interruttore del Panache nel pannello situazionale chiama `gainPanache(c, 'manual')` anche per lo Spadaccino di classe.
- Effetto: la finestra di classe mostra la fonte con `getActionDisplayName('manual', 'it')`. Questo diventa «Manual», perché nessun nome italiano corrisponde.
- Ricetta: Spadaccino di classe, Panache acceso dal pannello situazionale, poi «Gestione Spadaccino» → Panache. Si legge «Hai Panache!» e sotto «Fonte: Manual». È lo stesso difetto del QA n259 (una parola inglese senza senso al tavolo) su un'altra strada dello stesso dato (punto 15 della checklist).
- Correzione proposta: nella finestra di classe non mostrare la riga quando `panacheStatus.source === 'manual'`. Le fonti vere (Rotolare Attraverso ecc.) restano. Aggiungere un test come quello dell'archetipo.

### Basse

**B1. «Nessun ikon» poco leggibile nel riquadro scuro.**
- Dove: `src/styles/exemplar-modal.css`, `.no-ikons` (vicino alla riga 580).
- Cosa succede: il colore resta `#7f8c8d`. Ora sta dentro `.ikons-overview`, che ha sfondo `--desktop-card` (#2d2d2d): il contrasto è circa 3,9:1, sotto 4,5:1 per un testo piccolo in corsivo.
- È più leggibile di prima (circa 2,2:1 sul vecchio gradiente chiaro), ma resta fuori soglia.
- Correzione proposta: `color: var(--desktop-text-muted)` (#9a9a9a, circa 4,8:1). Lo stesso colore va bene per `.no-results`, `.no-active-ikon` e `.no-feats`, che stanno sullo sfondo della finestra e oggi sono a circa 5:1.

**B2. Le regole generiche dell'Esemplare restano globali e scure.**
- Dove: `src/styles/exemplar-modal.css:68-90`, regole `.section-title`, `.subsection-title` e `.class-description`. Lo stesso vale per `.filter-group label` (vicino alla riga 250, color #555).
- Cosa succede: la PR le scavalca dentro la finestra con regole limitate a `.exemplar-modal-content`, ma lascia le originali senza ambito, con colori pensati per il tema chiaro (#2c3e50, #34495e, #555, bordo #e0e0e0).
- Effetto: il CSS è caricato in modo pigro. Dopo aver aperto la finestra dell'Esemplare, quelle regole a pari specificità possono vincere su altri file caricati prima, per esempio `components.css:1025` `.section-title` (usato da `MagicalItemsPanel`). Il titolo diventerebbe scuro su scuro, con il bordo chiaro e 24 px.
- È lo stesso problema che la PR risolve per `.warning-message`, `.feat-item` e `.feat-name`, e che il report dice risolto per «le classi generiche». È preesistente.
- Correzione proposta: limitare le regole originali a `.exemplar-modal-content`, invece di aggiungere regole che le scavalcano solo dentro la finestra.

## Punti controllati senza rilievi

**1. Brocchiere**
- Il diff tocca l'unico «bucclero» dei testi italiani (`equipment.it.json`, Buckler). Nessun'altra occorrenza di «buccler» in `src`, a parte il test.
- «Brocchiere» è già la resa del nome dell'oggetto e delle sue varianti (`equipment.it.json:820` e seguenti). Il glossario non ha una voce diversa.
- Da decidere (nota del delegato, non un rilievo): il talento «Buckler Dance» si chiama «Danza dello Scudetto» (`feats.it.json`).

**2. Esemplare nel tema scuro**
- `.ikons-overview` (Panoramica, «Ikon selezionati») e `.spark-overview` / `.spark-all-ikons` (Scintilla) ora usano `--desktop-card` / `--desktop-bg-tertiary` con testo `--desktop-text`. I token sono definiti in `design-tokens.css`; l'app non ha un tema chiaro.
- Lo stesso vale per carte, righe della linguetta Ikon (anche quelle selezionate e bloccate), checkbox, filtri, talenti, avviso e barra di scorrimento.
- Il motivo dell'ikon bloccato (#aaa su #1a1a1a) è leggibile.
- `.ikons-filters .filter-group select` (0,2,1) batte `.filter-group select` di `commander-modal.css` (0,1,1) in qualunque ordine di caricamento.
- `.warning-message` non è usata da `ExemplarModal`: la regola limitata non cambia niente e libera `AnimistModal`, che ha la sua.
- Il test legge gli sfondi del file: ci sono ancora gradienti viola (linguette, contatore, badge), che sono voluti.

**3. Tracker del GM, nuova soglia di 560 px**
- Il layout su due piani (nome e pulsanti sopra, PF/CA/condizioni sotto) vale solo da 768 px di finestra e sotto 560 px di `.gm-combatant-list`.
- Si incastra bene con le soglie già presenti:
  - 624 px (frecce nascoste solo nelle righe con la freccetta, uguale a `TRACKER_ARROWS_MIN_WIDTH`);
  - 710 px (spazi più stretti);
  - 800 px («+» e «Dai il turno» senza parola).
- Nessuna costante JS o test ripeteva il vecchio 499,98.
- Le larghezze sono stime, come dice il report: circa 505 px a 1280 e circa 590 a 1440 con la barra aperta, 734 a 1440 con la barra chiusa (dalla #598).
- 1366 con la barra aperta sta vicino alla soglia: si può trovare su uno dei due layout, entrambi senza nomi spezzati. Le misure vanno fatte nel browser (righe sotto).
- Il nome resta tagliato con l'ellissi (nessuna regola sul taglio è cambiata). Il numero della copia resta visibile.

**4. Spadaccino d'archetipo**
- La riga «Fonte» è tolta. `summary.panache.source` non ha altri lettori nella finestra d'archetipo.
- Il test DOM nuovo controlla «Hai Panache» e l'assenza di «manual» e «Fonte:».

**5. Shade (Cripta dei Morti)**
- La descrizione (`n2a-01.it.json`) comincia con «Gli Ingabbiati vengono inviati…».
- La capacità (`t02.it.json`) dice «(Gli Ingabbiati) Gli Ingabbiati vengono mandati…».
- Il nome della capacità era già «Incarnazione Planare - Cripta dei Morti (Gli Ingabbiati)» (`creatures-summon-abilities.json:561`), coerente con `GLOSSARIO-IT.md:379`.
- Le chiavi inglesi (`name`, `en`) sono invariate.
- Gli altri «caged» (Gylou, Misbegotten Troll, Guhdggi) e «rinchiusi» (sacerdoti, titani) dei testi sono usi comuni, non lo Shade.

## Da ricontrollare nel browser

1. **Esemplare, finestra «Gestione Esemplare».** Personaggio `Q20-esemplare-ikon-L10`, linguette Panoramica, Ikon, Scintilla Divina e Talenti, a 1440 e a 375. Atteso: nessun riquadro chiaro; «Ikon selezionati» con sfondo grigio scuro e testo chiaro; «Nessun ikon» leggibile (B1).
2. **Titoli dopo l'Esemplare (B2).** Apri la finestra dell'Esemplare, chiudila, poi apri la schermata degli oggetti magici (`MagicalItemsPanel`) e un'altra finestra di classe. Atteso: titoli chiari su scuro, senza bordo chiaro e senza dimensione 24 px.
3. **GM, 1280 con la barra aperta.** Incontro con due «Arcidrago della Palude (Incantatore)» avviato. Atteso: nome leggibile almeno fino a «Arcidrago della Palude…», poi « 1» e « 2»; PF, CA e «+» sulla seconda riga. Annota la larghezza di `.gm-combatant-list` e l'altezza della riga.
4. **Stesso incontro a 1366 con la barra aperta.** Annota la larghezza di `.gm-combatant-list` (soglia 560) e il layout scelto: nessun nome spezzato in entrambi i casi.
5. **Stesso incontro a 1440, con la barra aperta e poi chiusa.** Righe di circa 58 px come prima, su una riga sola.
6. **Stesso incontro a 950 e 800 px.** Nessun pulsante fuori dalla riga; frecce di ordinamento come prima (soglia 624).
7. **Spadaccino d'archetipo.** `Q40-guerriero-spadaccino-evasiveness-L12`, finestra d'archetipo → Panache → «Ottieni Panache». Atteso: «Hai Panache!» e nessuna riga «Fonte».
8. **Spadaccino di classe (M1).** Accendi il Panache dal pannello situazionale e apri «Gestione Spadaccino» → Panache. Atteso dopo la correzione: nessuna «Fonte: Manual». Con «Rotolare Attraverso» dalla finestra deve restare «Fonte: Rotolare Attraverso».
9. **Brocchiere.** `O3S3-guerriero-rune-armatura-scudo-L8` → dettaglio dello scudo «Brocchiere». Atteso: «con il tuo brocchiere finché hai quella mano libera».
10. **Shade.** GM → Archivio creature → «Shade (Cripta dei Morti)». Atteso: la descrizione comincia con «Gli Ingabbiati vengono inviati»; la capacità «Incarnazione Planare - Cripta dei Morti (Gli Ingabbiati)» contiene «Gli Ingabbiati vengono mandati».

## Ricontrollo delle correzioni (1593f51c6 + c0dc70da8)

**0 alte, 0 medie, 0 basse.**

- **M1:**
  - `SwashbucklerModal.tsx:300` mostra la fonte solo se è diversa da `manual`.
  - Il test DOM nuovo prova due casi: `manual` (niente «Fonte» né «Manual») e `tumble-through` («Fonte: Rotolare Attraverso»).
- **B1:** `.no-ikons`, `.no-results`, `.no-active-ikon` e `.no-feats` usano `var(--desktop-text-muted)`, cioè #9a9a9a: circa 4,8:1 sul riquadro #2d2d2d. Un test lo controlla.
- **B2:**
  - Le regole originali `.class-info`, `.section-title`, `.subsection-title` e `.class-description` ora stanno sotto `.exemplar-modal-content`, con i colori del tema. Il blocco aggiunto in fondo per scavalcarle è stato tolto.
  - Allo stesso modo `.filter-group` e `.filter-group label` (anche nella media query) stanno sotto `.ikons-filters`.
  - Tutti questi elementi sono dentro `.exemplar-modal-content` (`ExemplarModal.tsx:215`), quindi nella finestra non cambia niente.
  - Fuori dalla finestra il file non tocca più nessuna classe condivisa: lo garantisce il test con l'elenco delle classi condivise.
  - `CommanderModal` conserva le sue regole in `commander-modal.css`.
- **Danza del Brocchiere:**
  - `feats.it.json:499` «Buckler Dance» diventa «Danza del Brocchiere», e c'è la voce nel glossario.
  - Nessun altro «Danza dello Scudetto» in `src`.
  - «Scudetto» resta solo negli oggetti Dragon Scute, Dragonclaw Scutcheon e Warding Escutcheon, come deciso.
  - Il test controlla che in `feats.it.json` non ci sia più nessuno «scudetto».

Riga in più da ricontrollare nel browser: con lo Spadaccino d'archetipo, scheda Talenti, il talento si legge «Danza del Brocchiere».

## RIEPILOGO

0 alte, 1 media (M1: «Fonte: Manual» nella finestra dello Spadaccino di classe, dopo l'interruttore situazionale), 2 basse (B1: contrasto di «Nessun ikon» circa 3,9:1; B2: regole `.section-title`/`.subsection-title`/`.class-description`/`.filter-group label` dell'Esemplare ancora globali con colori da tema chiaro, preesistente).
