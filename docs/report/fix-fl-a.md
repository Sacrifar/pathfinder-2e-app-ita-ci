# Lotto FL-A: layout e testi a schermo del QA ondata 2 (righe FL-1, 2, 4, 6, 7, 8, 10, 15)

Branch `claude/fix-fl-a` da `origin/lavoro/migliorie-6` (`20ee88654`). Coordinatore: `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`.

## Esito per voce

| Voce | Esito | Dove |
|---|---|---|
| FL-1 (media, 375) «Abilitato» una lettera per riga | **corretta** | `desktop.css` (`.crit-spec-row`), `WeaponsPanel.tsx` (testo dell'effetto in uno `<span>`) |
| FL-2 (media) Rituali sul telefono, prove e costo | **corretta** (vedi «Decisioni») | `RitualsTab.tsx`, nuovo `RitualFacts.tsx`, `SpellBrowserModal.tsx`, `SpellsPanel.tsx`, `rituals.ts` (`ritualFacts`), `MobileCharacterSheet.tsx` |
| FL-4 (bassa) Torcia «0.01 mo» / «0.1» | **già corretto** su `origin/lavoro/migliorie-6` | commit `5b0930880`; test `src/components/browse/browsePriceBulk.test.ts` (Torcia: «0,01 mo» e «L» in italiano, «0.01 gp» in inglese), verde nel giro dei test collegati |
| FL-6 (bassa, 375) «Runa e specializzazione critica attive» con l'arma uscita dallo zaino | **corretta** | `ChampionModal.tsx` (la nota ora segue `resolveDesignated`, come i Colpi) |
| FL-7 (bassa) «Moderat/o» | **già corretto** | commit `e9a3e374d` (lotto 3C): `gm-session.css` righe 448-452, sotto i 480 px la scala ha tre colonne. Non rimisurato da me: la prova è il codice e il QA del lotto 3C |
| FL-7 «Non è contata» al femminile, «Budget per 1 personaggi» | **corretti** | `it.ts`/`en.ts` (`gm.encounter.tooStrong`, `tooWeak`, nuova `budgetsOne`), `GMEncounterDifficulty.tsx` |
| FL-8 (bassa) stampa, nota «Bacchetta Magica (Incantesimo di 1° Rango)» troncata | **corretta** | `printSpellPage.ts`, `PrintPage4.tsx` |
| FL-10 (bassa, 375) «Rango 1» fuori dal bordo | **corretta** | `mobile-item-browsers.css` |
| FL-15 (bassa) «Non Comune» | **corretta** | `desktop.css` |

Non toccate (fuori dal brief): FL-3, FL-5, FL-9, FL-11, FL-12, FL-13, FL-14.

### Come
- **FL-1.** Causa: `.crit-spec-row` ha `grid-column: 1 / -1` ma eredita `display: contents` da `.weapon-stat-row`; l'etichetta, il valore e l'icona dell'effetto finivano nelle colonne `auto 1fr auto` della griglia dei dati, dove `overflow-wrap: anywhere` (radice della scheda mobile) porta il minimo della colonna `1fr` a una lettera. Ora la riga è flex con a capo e `min-width: 0` (come le spunte, che erano già flex per lo stile in linea). Vale anche a 1440: lì «Abilitato» andava già a capo su 2 righe (65×39), ora è su una (81×20); le due righe hanno ora il filetto tratteggiato e i 4 px che il CSS già dichiarava e che `display: contents` annullava.
- **FL-2.** Due strade per i riti: il pannello «Rituali» della scheda desktop (`RitualsPanel`, solo in `SheetTabContent`) e Incantesimi → Rituali (`RitualsTab`), che è l'unica raggiungibile sul telefono. Non ho aggiunto una linguetta al telefono: ho completato la strada che c'è. `RitualsTab` ora scrive per ogni rito prova primaria, secondaria (con il numero di incantatori) e costo in una riga a tutta larghezza sotto il rango e il tempo di lancio (niente più celle «—» di Danni e Area), con lo stesso testo e le stesse traduzioni di `RitualsPanel` (`ritualFacts` riusa `spellToRitual`, `localizeRitualCheck`, `localizeRitualCost`). Il browser dei riti mostra gli stessi tre dati in riquadri (`RitualFacts`). Sul telefono mancava anche il modo di togliere un rito: aggiunto il pulsante «Rimuovi rito» (`handleRemoveRitual`, confronta id e slug). `SpellsPanel` apre sui Rituali (invece che sugli innati, vuoti) quando non c'è altro, e non mostra più «non è un incantatore» a chi ha i riti ma nessun `spellcasting`. Infine la scheda «Incantesimi» del telefono compare anche per chi è addestrato in Arcano/Natura/Occultismo/Religione e non ha incantesimi (stessa regola di `hasRitualsTab` della linguetta Rituali del desktop): prima non aveva modo di arrivare ai riti.
- **FL-6.** La nota usava `armamentChoice` (la scelta salvata, con runa valida); ora dice «attive» solo se `resolveDesignated(character, itemId)` trova la voce nello zaino, cioè la stessa lettura che usano i Colpi (`isBlessedArmamentItem`): la nota dice quello che si applica davvero. Attenzione: la tendina (`armamentOptions`) filtra in modo diverso (esclude le voci `grantedInactive` e quelle che non sono armi), quindi per una voce `grantedInactive` la tendina può scrivere «Arma non più nello zaino» mentre i Colpi la applicano ancora e la nota dice «attive»: incoerenza preesistente, non toccata.
- **FL-7.** `tooStrong`: tolto «per lei» e «Non è contata» → «Non entra nel conteggio.» (vale per creature e pericoli, senza genere). Singolare: chiave `gm.encounter.budgetsOne` (IT «Budget per 1 personaggio», EN «Budget for 1 character»). Ho preferito `budgetsOne` a un suffisso `.one` perché le chiavi `gm.encounter.*` non hanno altri plurali.
- **FL-8.** Il nome dell'oggetto sta nella nota a destra del nome dell'incantesimo (30 mm). Oltre 24 caratteri il nome va su una riga sua sopra l'incantesimo (riga nuova `item-name`; la riga `item-stats` resta solo degli oggetti con numeri propri: l'avevo prima allargata senza `dc`, ma `itemSpellStats.dom.test.tsx` fissa che `item-stats` sia solo di quelli, rosso nel giro dei test collegati) e la nota non c'è; se lo stesso oggetto ha più incantesimi consecutivi la riga si scrive una volta sola sopra la serie (3,6 mm risparmiati per ogni incantesimo dopo il primo). Gli oggetti con numeri stampati (`printedStats`) fanno come prima.
- **FL-10.** `.spell-detail-title-section` è una riga flex senza a capo: il contenitore `.spell-badges` si restringeva a 41 px (`min-width: 0`), ma «Rango 1» è `nowrap` e sporgeva. Ora il titolo va a capo (`flex-wrap: wrap`) sotto i 768 px, dentro `mobile-item-browsers.css`. Vale per ogni incantesimo con titolo lungo, non solo per i riti.
- **FL-15.** Il dizionario ha già «Non comune»; `text-transform: capitalize` rimetteva la maiuscola a ogni parola. Su `.browser-item .item-rarity`, `.detail-rarity`, `.feat-item-rarity` ora `text-transform: none` più `::first-letter { text-transform: uppercase }` (vedi `.tradition-btn`): resta maiuscola l'iniziale anche per i testi minuscoli («non comune» del selettore delle lingue). Verificato nel browser che la larghezza con la regola nuova è quella di «Non comune» (66,43 px) e non quella di «Non Comune» (68,18 px, con `capitalize`).

## Test visti rossi prima del fix

- FL-7: `GMEncounterDifficulty.test.tsx › FL-7: concordanza dei testi` (2 test, rossi: «Non è contata» presente; «1 personaggi»).
- FL-6: `ChampionModal.shieldRune.dom.test.tsx › Campione: nota dell'Armamento Benedetto (FL-6) › con l'arma uscita dallo zaino la nota NON dice che sono attive` (rosso; il caso con l'arma nello zaino era verde e resta verde).
- FL-15: `src/styles/rarityCase.css.test.ts` (3 test rossi, uno per selettore). È una scansione del CSS: la prova sul render è la misura nel browser sopra.
- FL-8: `printSpellPage.test.ts › FL-8` (nome lungo: rosso). «uno stesso oggetto, più incantesimi, una riga»: visto rosso togliendo la guardia `nameLineOf !== item`. Il test di `PrintPage4.test.tsx` (riga `item-name` senza numeri) è un test di sola resa, scritto insieme al codice: non visto rosso.
- FL-2: `rituals.test.ts › ritualFacts` (3 test, rossi: la funzione non esisteva), `RitualsTab.test.tsx` (5 test, rossi: `RitualFacts` non esisteva e la riga scriveva «—»). `MobileCharacterSheet.nav.dom.test.tsx › FL-2` («addestrato in Arcano senza incantesimi»): visto rosso togliendo `|| hasRitualsTab(character)`. `SpellsPanel.rituals.dom.test.tsx` (2 test): rossi prima di `SpellsPanel.tsx` (senza `spellcasting` il pannello scriveva «non è un incantatore» senza sotto-schede e non apriva sui Rituali), verdi dopo: impara un rito dal browser e lo toglie senza errori.
- FL-10: `spellBrowserTitle.css.test.ts` (rosso). FL-1: `critSpecRow.css.test.ts` (rosso). Anche questi sono scansioni del CSS: la prova sul render è la misura nel browser (sezione Misure CSS).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. Regole: `.crit-spec-row` e `.ritual-facts` in `desktop.css` (stessi blocchi di `.weapon-stat-row` e `.spell-modification`, come da mappa: riga a tutta larghezza come ultimo figlio di `.spell-row`), `.ritual-facts` su telefono in `mobile-character-sheet.css` (blocco «Card layout for spell rows»), titolo del browser incantesimi in `mobile-item-browsers.css` (browser incantesimi mobile), rarità in `desktop.css` accanto alle regole che le definivano.
- Elementi toccati: `.crit-spec-row` / `.crit-spec-enabled` / `.crit-spec-effect-text` (Attacco, carta di un Colpo), `.ritual-facts` (Incantesimi → Rituali), `.spell-detail-title-section` / `.spell-rank-badge` (browser incantesimi e riti), `.browser-item .item-rarity` / `.detail-rarity` / `.feat-item-rarity` (Sfoglia talenti, scheda Talenti).
- Misurato con `getBoundingClientRect()` sul server di sviluppo (porta 5195, riavviato dopo ogni modifica di CSS perché il watcher di questo worktree non rileggeva i file; per FL-10 il «dopo» è la stessa regola iniettata prima di scriverla nel file), personaggio di prova: Mago 5° con «Garuda's Squall» e un Arco Lungo, due riti.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.crit-spec-enabled` («Abilitato») | 65×39 | 81×20 | 14×156 | 81×20 |
| `.weapon-stats-section` della carta con specializzazione | 874×86 | 874×113 (due filetti e 4 px in più, come dichiarato dal CSS) | 318×378 | 318×156 |
| `.crit-spec-effect-text` (effetto) | non misurato (testo accanto all'icona in una riga) | 874 di riga, 1 riga | stretto nella colonna di «Danni» | 296×82, accanto all'icona |
| `.ritual-facts` (riga del rito) | non esisteva (la riga scriveva «—») | 912×36 (riga del rito 932×86) | non esisteva | 318×144 (3 voci in colonna; riga 343 px, nessuno sbordo, `scrollWidth` 375) |
| `.spell-rank-badge` «Rango 1» (estremi sinistro-destro) | non misurato (non sporgeva) | invariato | 314-385 su finestra 0-375 (sporgeva di 10 px) | 12-83 (sotto il titolo) |
| `.item-rarity` «non comune» (larghezza) | non misurato | non misurato | non misurato | non misurato |

La rarità è stata misurata una volta sola, in un elemento di prova dentro `.browser-item .item-header .item-meta` a larghezza di pannello di default (non a 1440 né a 375): 66,43 px con la regola nuova contro 68,18 px con `capitalize` forzato a mano. Il contenuto vero di «Sfoglia talenti» non è stato aperto.

1440 «prima» di FL-1 = stesse regole con `display: contents` forzato in pagina; gli altri «prima» sono le regole del file prima della modifica, riprodotte con lo stesso personaggio.

## Controlli

- Test mirati: `GMEncounterDifficulty`, `ChampionModal.shieldRune`, `printSpellPage`, `PrintPage4`, `rituals`, `RitualsTab`, `SpellsPanel.rituals`, `MobileCharacterSheet.nav`, `src/styles/*`: verdi.
- Test collegati (checklist 14): 76 file (Weapons*, SpellsPanel*, RitualsPanel.it, lotto2*, spells/*, FeatsPanel*, FeatBrowser*, browse/*, print/*, mobile/*, `printSpellsPanelParity`, `spellStats`, `spellSources`, `i18n/*`): 686 test verdi, 1 rosso mio (`itemSpellStats.dom.test.tsx`, riga `item-stats` allargata senza numeri), corretto con la riga nuova `item-name`; ripetuti poi i file coinvolti (7 file, 56 test) e, dopo le ultime modifiche, `SpellsPanel*`, `spells/*`, `MobileCharacterSheet.nav`, `printSpellPage` (24 file, 301 test): verdi.
- `npm run lint`: 0 errori, 62 avvisi (tetto 62). `npx eslint` sui file toccati: 0 problemi.
- `test:guardie`: verde due volte, la seconda sullo stato finale del codice (401 s: corsa principale 3712 test in 300 s, audit 160 test in 80 s, isolati 2 test in 21 s).
- `npm run audit:effects` (539 s, lanciato quando sul PC non giravano altri controlli pesanti): 63 file verdi su 64, 695 test; 1 rosso mio, `testoIt.audit.test.ts › inventario: ogni componente è montato`: il nuovo `RitualFacts.tsx` compare solo con un rito scelto nel browser. Risolto registrandolo in `NON_MONTATI` (`src/audit/testoItComponenti.ts`, con motivo) e rilanciando quel file con `vitest.audit.config.ts`: verde. Non ho rilanciato tutto `audit:effects` dopo le ultime modifiche di `SpellsPanel.tsx` e `ChampionModal.tsx` (nessuna regola di effetti toccata).
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`), ultimo giro con 29 file: VERDE (`tsc -b` 0 errori, eslint 0 problemi su 25 file, 33 file di test dei file cambiati verdi, `qaFixtures` verde).

## Checklist

1. Test rosso prima del fix: sì per FL-1, 2 (tranne il test di `hasSpells`), 6, 7, 8 (solo il primo), 10, 15; vedi sopra le eccezioni.
2. Stringhe in entrambe le lingue: sì (`budgetsOne`, `tooStrong`, `tooWeak` in `en.ts` e `it.ts`; le etichette dei riti usano chiavi già esistenti `rituals.primary|secondary|cost`, `actions.removeRitual`). Provata la riga in italiano nei test di FL-2 e FL-7.
3. Nomi inglesi nell'interfaccia italiana: n.a. nel codice nuovo; **resta**: il costo dei riti è testo libero inglese e `COST_IT` ne traduce uno solo (vedi «Decisioni»).
4. Slug e `_id`: sì per la rimozione di un rito (confronta id e slug risolto).
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, 1440 e 375 misurati (sopra).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì; le lacune sono in «Non verificato».
11. Regola dal manuale: n.a. (nessuna regola di gioco cambiata; per FL-6 la condizione è quella già usata dalla tendina).
12. Advisor: due consultazioni, vedi «Advisor».
13. Estensione ad altri oggetti: FL-15 estesa a `.detail-rarity` e `.feat-item-rarity` (stesso `capitalize` sullo stesso testo); FL-10 vale per tutti gli incantesimi; FL-8 per ogni oggetto con nome lungo.
14. Test di tutta l'area: sì, 76 file collegati (vedi «Controlli»); un rosso mio trovato e corretto (`item-stats` → `item-name`), un secondo dall'audit (`NON_MONTATI`).
15. Tutte le strade dello stesso dato: FL-2: il testo dei riti ha una sola funzione (`ritualFacts`) per riga e browser; `RitualsPanel` (desktop) ha ancora il proprio markup con gli stessi helper di traduzione.
16. Collisioni e doppioni: riga `item-stats` una volta per oggetto consecutivo; chiavi React dei riti per `spell.id`.

## Da ricontrollare nel browser

- **Attacco**, carta di un Colpo con specializzazione critica attiva (es. arco lungo con «Garuda's Squall»), 375 e 1440: «Specializzazione critica: ✓ Abilitato» su una riga, effetto accanto all'icona e a capo dentro la carta, niente colonna stretta accanto a «Danni».
- **Incantesimi → Rituali**, 375 e 1440, personaggio con un rito (es. «Confondere l'Occhio e Confondere la Mente»): rango e tempo di lancio nella riga, sotto «Primario», «Secondario ×N», «Costo» (in italiano il costo è tradotto solo per quel rito); il pulsante ✕ toglie il rito; la scheda «Incantesimi» compare a 375 anche per un Guerriero addestrato in Occultismo senza incantesimi.
- **Incantesimi → Rituali → «Aggiungi rito»**, 375: finestra del browser, scegliere un rito con titolo lungo: «Rango 1» sotto il titolo, dentro il bordo; in fondo al dettaglio i riquadri Primario / Secondario / Costo; a 1440 stesso dettaglio.
- **Sfoglia talenti** (Talenti → sfoglia, e scheda Talenti), 1440: la rarità si legge «Non comune», «Raro», «Unico»; anche il selettore delle lingue («non comune» → «Non comune»).
- **Stampa**, pagina incantesimi, personaggio con una Bacchetta Magica (Incantesimo di 1° Rango) e con un bastone a più incantesimi: il nome dell'oggetto su una riga sua (una sola per bastone), nessuna nota troncata. A 1440 e 375 (anteprima).
- **Campione → Benedizioni**, 375: con «Arma non più nello zaino» la nota dice «Scegli un armamento e una runa».
- **GM → Difficoltà**, 375: avviso «… Non entra nel conteggio.» per creatura e pericolo; con un solo PG «Budget per 1 personaggio».

## Non verificato

- FL-7 «Moderat/o»: non rimisurato a 375 (già corretto da `e9a3e374d`).
- Stampa FL-8: la pagina non è stata stampata né vista: solo i test sulle righe. Il limite di 24 caratteri è una stima (30 mm a 6 pt corsivo): non misurato su carta.
- FL-8: due oggetti diversi con lo stesso nome lungo e incantesimi consecutivi condividono la riga del nome (uno solo la stampa): caso non coperto.
- Nessun `qa:*` lanciato (brief).
- Costi dei riti in italiano: non tradotti (decisione richiesta).

## Decisioni richieste

1. **Costo dei riti in italiano.** Il costo è testo libero inglese e `COST_IT` ne ha uno solo; in un conteggio parziale dei dati (primi 80 file di riti) i costi diversi sono circa 55. Ora la riga mostra il costo in inglese per quasi tutti i riti anche in italiano (vale lo stesso per il pannello «Rituali» del desktop). Tradurli è un lavoro di terminologia (nomi di reagenti e oggetti): serve un lotto con elenco «inglese → proposta» da approvare, non l'ho fatto.
2. **FL-2: nessuna linguetta «Rituali» sul telefono.** Ho completato Incantesimi → Rituali (prove, costo, rimozione, scheda visibile a chi è addestrato nelle abilità dei riti). Se si vuole proprio la linguetta separata come sul desktop, è un lavoro in più (`MobileCharacterSheet`, `RitualsPanel` ha già tutto).
3. **Scheda «Incantesimi» sul telefono per chi sa fare i riti.** Ogni personaggio addestrato in Arcano, Natura, Occultismo o Religione ha ora la scheda «Incantesimi» a 375 anche senza incantesimi (si apre sui Rituali): è visibile a molti non incantatori e va nella lista del QA del telefono. Se non è voluto, basta togliere `|| hasRitualsTab(character)` in `MobileCharacterSheet.tsx`, ma allora i riti restano irraggiungibili al telefono per chi non ne ha ancora uno.
4. **Due percorsi dei riti restano.** `RitualsPanel` (desktop) e `RitualsTab` (Incantesimi) hanno markup diverso ma stessi dati e traduzioni; unificarli non era nel brief.

## Advisor

- Prima consultazione (a quattro FL fatti): ha chiesto di commitare subito, di verificare FL-15 sul render, FL-8 una riga per oggetto e non per incantesimo (corretto), FL-2 senza nuova linguetta (seguito). Su FL-15: `::first-letter` non agisce su un elemento inline; misurato che `.item-rarity` dentro `.item-meta` è un blocco (flex item), mentre `.detail-rarity` e `.feat-item-rarity` fuori da un contenitore flex possono essere inline e lì la maiuscola iniziale non è garantita dal CSS. Per quei due è sicuro lo stesso perché le stringhe (`label.*`, `traits.*`) sono già con l'iniziale maiuscola in italiano e in inglese; la regola `::first-letter` serve solo a `.item-rarity` (selettore delle lingue, testi minuscoli).
- Seconda consultazione (a lavoro committato e controlli verdi): ha trovato che il percorso del non incantatore non era mai stato provato (poi emerso il buco di `SpellsPanel` senza `spellcasting`), che la nota FL-6 era sostenuta da codice mai letto (corretta), due test mai visti rossi (visti), il report con affermazioni non provate (corrette) e la visibilità della scheda Incantesimi per tutti gli addestrati nei riti (portata in «Decisioni»).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: «misurare nel dev server dopo aver modificato un `.css`» → riavviare il server e verificare con `fetch('/src/styles/x.css')` che il testo nuovo sia servito (errore già scritto in LEZIONI-AGENTI riga 31, ripetuto qui tre volte: `desktop.css` e `mobile-item-browsers.css` serviti vecchi mentre `mobile-character-sheet.css` era aggiornato).
- Candidato strumento: `overflow-wrap: anywhere` alla radice della scheda mobile con colonne `1fr` produce di nuovo «una lettera per riga» (FL-1, già «Moderat/o» e «Sopravvivenza»): una scansione dei selettori `grid-template-columns: … 1fr …` dentro `.mobile-sheet-content` senza `minmax(…, 1fr)` ne troverebbe altri.
