# Correzioni del QA con login fg (KO icone e anomalie 1-6)

## Esito
5 correzioni su 6 fatte con test; l'anomalia 2 **non è un difetto** (prova nel browser) e l'anomalia 1 è **comportamento voluto** (documentato). L'anomalia 3 («Moderate») non è stata toccata, come richiesto. `test:guardie`: **verde in 89 s** (`npm run test:guardie`, maxForks=2). Lint dei file toccati pulito, `tsc -b` pulito (lanciato una volta in locale, dichiarato). Branch `claude/fix-qa-login-fg` da `origin/lavoro/migliorie-6`.

| # | Rilievo | Esito | Dove |
|---|---|---|---|
| KO | Pulsanti del persistente dei Colpi: tipo a parole | **corretto** | `src/components/common/PersistentStrikeButtons.tsx` |
| 2 | «Tiro del danno: Pugno ()» | **non è un difetto** | – |
| 4 | +3 Oath of the Slayer sul tiro di Imposizione delle Mani | **corretto** (nell'etichetta) | `src/utils/spellFlatDamage.ts`, `src/utils/optionalRollStore.ts` |
| 5 | Cambio scheda in sessione | **corretto** (avviso + pulsante) | `src/components/desktop/SessionSheetSwitch.tsx`, `MainMenu.tsx`, `src/i18n/{en,it}.ts` |
| 6 | Badge «Vince i pareggi» nel tracker del GM | **corretto** | `src/components/desktop/SessionPanel.tsx` |
| 1 | Fixture sparite | **voluto**, documentato | `docs/QA-PLAYBOOK.md` |
| 3 | «Moderate» nel nome della munizione | non toccato (corretto così) | – |

## Dettaglio

### KO icone
- Il testo visibile del pulsante è «Danno persistente 2d4 🔥 - Munizioni Elementali (Moderate, Fuoco)»: l'icona viene da `DamageTypeIcon` (title e nome accessibile = «fuoco», come tutti i tipi dell'app). Il `title` del pulsante dice formula e tipo a parole, l'`aria-label` il testo intero a parole.
- La fonte passa da `DamageFormula`: il Potenziamento Persistente dell'Inventore («(1d8 fuoco persistente)») non ha più la parola nel testo visibile. Il nome dell'oggetto «Moderate, Fuoco» resta (maiuscolo: non è un tipo di danno, `DamageFormula` guarda solo il minuscolo).
- Il modello degli incantesimi usa un'icona fissa `fire` e il tipo nel `title`; qui l'icona è quella del tipo (consiglio dell'advisor), più fedele al resto dell'app.
- Nessun CSS toccato. Stesso componente per carta (desktop e mobile) e finestra dadi.

### Anomalia 2 (non è un difetto)
Letta con `innerText`, la parola tra parentesi è un'icona SVG (`DamageLabel`). Con l'Inventore, tirato il danno del Pugno e letto l'`innerHTML` dell'etichetta: `Tiro del danno: Pugno (<span class="damage-type-icon" title="contundente"><svg/></span>)`. Nessuna correzione e nessun test.

### Revisione di #170 (secondo giro)
- **Medio, Oath of the Slayer su Imposizione delle Mani: il +3 spirituale è un valore a parte.** Verifica preliminare: `parseDiceFormula('7d6 vitality +3 spirit')` → 7d6 con modificatore 0, cioè un secondo termine tipizzato cade dal totale (come già il «+ 2 acido» di Spruzzo Acido, che è danno a parte). Modello scelto (consiglio dell'advisor, un solo tiro): campo nuovo `DiceRoll.typedExtras` (`[{ damageType, value }]`), mai sommato a `total`, scritto da `rollDice` e pubblicato intero da `sessionRollPayload` (nessuna modifica a `firestore.rules`: il tiro è già pubblicato per intero). `applyArmedToFormula(..., ownType)` (passato solo da `handleSpellDamageRoll`, ricavato dal primo tipo della formula dell'incantesimo) toglie dalla somma una spunta piatta `spell-damage` di un tipo diverso, la consuma comunque e la restituisce in `typedExtras` (stesso tipo o tipo ignoto: resta nella formula, come prima). Sul critico ×2 / triplo ×3 il valore a parte viene moltiplicato dal chiamante.
  - **Giocatore:** nella finestra dadi «TOTALE 29» e, a parte, «+ 3 [icona spirito]» (`TypedExtras`, title «spirituale»); l'etichetta resta «(+3 [icona] Giuramento dell'Uccisore)».
  - **GM e giocatori (registro):** «= 29 + 3 [icona]» e la riga «7d6 vitalità [1, 5, 4, 6, 3, 4, 6] + 3 spirituale» (`rollDiceText`, localizzata da `localizeSpellDamage`). Somma dei dadi verificata: 1+5+4+6+3+4+6 = 29.
  - Test aggiornati e nuovi: `spellFlatDamageType.test.ts` (formula «7d6» + `typedExtras`, stesso tipo nella formula, consumo, Burn It! resta nella formula), `SessionPanelTypedExtras.test.tsx` (payload, riga del testo, riga del registro con due valori e icona «spirituale»).
  - **Colpi (`formatTypedDamageNote`, `extraTypedDamage`): non toccati.** Il campo `extraTypedDamage` è per definizione «già dentro `damage`» e lo leggono carta, stampa, anteprima e finestra (unificati da B1): cambiarlo sposta il totale su più lettori. Resta come prima: totale che include il piatto di altro tipo + nota nell'etichetta. Lotto a parte se serve.
  - Non esercitato nel browser: il critico ×2 / triplo ×3 del valore a parte (Imposizione delle Mani non ha pulsante critico; la moltiplicazione è nel chiamante, `value * factor`).
- **Basso, `SessionSheetSwitch`:** se il membro salvato non ha `rollerName` usa `user.displayName || user.email || session.uid` (da `useAuth`, come `MainMenu`); test rosso prima (3 casi).
- Screenshot: `oath-separato-dadi-1440.jpg`, `oath-separato-registro-1440.jpg`, `oath-separato-registro-375.jpg` (riga del registro dentro il riquadro, `scrollWidth` 375).
- Nuova anomalia fuori lista (advisor): un tiro fatto dalla scheda del Campione mentre il membro di sessione è un altro personaggio esce col nome del personaggio di sessione (si vede nel registro, es. «Ranger Munizioni FG L8» per un tiro del Campione). Non corretto.

### Anomalia 4 (Oath of the Slayer): primo giro (superato dal secondo)
- Regola (description del privilegio, Player Core: «Your Strikes and devotion spells that deal damage do an additional 1 spirit damage against a creature with the chosen trait. This damage increases to 2 at 7th level and 3 at 14th level»; con la reazione del campione raddoppia): il bonus è danno **spirituale** e vale sugli incantesimi di devozione che infliggono danno (quindi anche su Imposizione delle Mani).
- La spunta di `spell-damage` ora porta `damageType: 'spirit'` e l'etichetta del tiro dice «(+3 spirituale Giuramento dell'Uccisore)» (con l'icona dello spirito nella finestra, nel registro del GM e dei giocatori). **Limite dichiarato:** la formula resta «7d6+3 vitalità»: `parseDiceFormula` taglia tutto dal primo tipo, quindi un secondo termine «+3 spirit» non verrebbe sommato. Come per i Colpi (`formatTypedDamageNote`), il totale lo include e l'etichetta dice di che tipo è. Se serve la formula con due tipi, va riscritto il parser (lotto a parte).
- La spunta nel pannello dei dadi ora si legge «+3 Spirituale Giuramento dell'Uccisore».

### Anomalia 5 (cambio scheda)
- Il comportamento (parla un solo personaggio, `sessionCharacterRole` `self`/`other`) è voluto: doni (`SessionQueue`) e `useTurnEffects` poggiano su `member.characterId`. Quindi niente pubblicazione automatica (cambierebbe nome in iniziativa e destinatario dei doni sfogliando un altro PG).
- Soluzione esplicita: nel blocco «Sessione attiva» del menu, se la scheda aperta è `other`, `SessionSheetSwitch` scrive «In sessione gioca X, non questa scheda…» e offre «Usa questa scheda in sessione» (stesso codice, `joinWithSessionMember` + `joinSession`, `setDoc` sul membro: le regole accettano già, è lo stesso percorso dell'ingresso). Nessuna modifica a `firestore.rules`.
- Provato nel browser: Ranger (scheda aperta) → avviso → click → l'iniziativa della sessione senza GM passa da «Campione» a «Ranger» (poi «Arsenale»), il Chierico dell'altro giocatore resta.

### Anomalia 6 (badge nel tracker del GM)
`SessionPanel` aggiunge accanto al nome «· Vince i pareggi» (stesso testo e hint di `SheetInitiativePanel`). Provato nel browser a 1440 (Chrome) e a 375 (riga su una sola riga, `scrollWidth` 375). Nel tracker del **GM** (`gm=true`) coperto dal test; nel browser visto nel tracker senza GM (stesso componente).

### Anomalia 1 (fixture)
`syncWithCloud` (`firebaseSync.ts`, righe ~400-415): una tombstone nel cloud con data più recente di `updatedAt` rimuove la copia locale («Deleted elsewhere»); se la copia locale è modificata DOPO la cancellazione viene invece ricaricata sul cloud. Le fixture hanno `updatedAt` fisso (es. Q01: 2026-11-19) e gli id Q01/Q10 erano stati cancellati dopo il giro m6c: è il comportamento voluto (test `firebaseSync.test.ts`, «a local character newer than the tombstone is restored»). Scritto in `docs/QA-PLAYBOOK.md` (Trappole): per le fixture già cancellate usare un id nuovo.

## Checklist (docs/DELEGA.md, «Prima di aprire la PR»)
1. Test rosso prima del fix: sì per badge (2 test su 3 rossi senza il fix), icone (3 su 4 rossi), Oath (3 su 4 rossi); per `SessionSheetSwitch` il test è nato col componente (senza di lui l'import non si risolve: rosso per assenza) — dichiarato.
2. Stringhe EN e IT: sì (`menu.sessionOtherSheet`, `menu.sessionUseThisSheet` in entrambi; provata la riga in italiano nel browser).
3. Nomi inglesi nell'interfaccia italiana: nessuno nuovo; «Moderate» preesistente e voluto.
4. Slug e `_id`: n.a. (nessun rilevatore nuovo; l'Oath è provato con lo slug come nei test esistenti).
5. Livello: l'Oath è provato a livello 14 (+3); la soglia 7/14 è già nei test esistenti di `spellFlatDamage.test.ts`.
6. Righe inerti nel pannello situazionale: nessuna riga aggiunta.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: sì, badge, icone, menu a 1440 e 375 (screenshot).
9. Doppia applicazione: n.a. (l'etichetta del tipo vale solo per i tick `spell-damage` con `damageType`).
10. Il report dice quello che fa il codice: sì (limite della formula dichiarato).
11. Regola dal manuale: description copiata sopra; il manuale PDF non riletto (il testo del JSON basta, lo dice).
12. Advisor: consultato prima di scrivere codice (ha indicato anomalia 2 come falso positivo, scelta esplicita per la 5, `DamageTypeIcon`, test sul markup) e non una seconda volta a fine lavoro (budget): dichiarato.

`test:guardie: esito` verde in 89 s (config principale + audit + isolati).

## Test visti rossi prima del fix
- `src/components/desktop/SessionPanel.tiebreak.test.tsx › vale anche per il tracker senza GM` e `… il GM vede il badge…` (rossi prima del fix; il secondo per l'ordinamento nella prima versione del test, poi corretto).
- `src/components/common/PersistentStrikeButtons.icone.test.tsx › munizione elementale (IT)…`, `› Potenziamento Persistente (IT)…`, `› inglese…` (rossi prima del fix).
- `src/utils/spellFlatDamageType.test.ts › la spunta porta il tipo spirit…`, `› tiro con la spunta accesa…`, `› in italiano il tipo è «spirituale»…` (rossi prima del fix).
- `src/components/desktop/SessionSheetSwitch.test.tsx`: nato con il componente (mai rosso con un componente esistente; rosso per modulo mancante).

## Da ricontrollare nel browser
Fatto a 1440 (Chrome, account giocatore) e a 375 (browser integrato, account GM): `img/fix-qa-login-fg/`: `icone-carta-1440.jpg`, `icone-carta-375.jpg`, `icone-dadi-375.jpg`, `oath-spirituale-1440.jpg`, `cambio-scheda-menu-1440.jpg`, `cambio-scheda-menu-375.jpg`, `badge-tracker-e-cambio-scheda-1440.jpg`, `badge-tracker-375.jpg`. Non rifatta la finestra dadi dei Colpi a 1440 con le icone (la carta sì; il componente è lo stesso).

## Anomalia nuova (fuori lista)
- Con la finestra a 375 px il modulo «Partecipa come giocatore» di `/join` (non connesso) ha `scrollWidth` 510 (overflow orizzontale); connesso è 375. Non indagata.
- `npm run dev` con `TaskStop` non uccide il `node.exe` di Vite (già nelle lezioni): fermato per PID.

## Non verificato
- Il tracker del GM vero (`gm=true`) nel browser: provato solo il test e il tracker senza GM (stesso componente).
- Suite completa, `test:isolated` completo, audit: non lanciati (regola «controlli pesanti in CI»).

## Dati di prova sul cloud (da cancellare a mano)
Come nel report `qa-login-fg.md` più: PG «Ranger Munizioni FG L8» e «Mago Persistente FG L10» negli account Sacrifar e Fabio; sessioni BAE76073 (GM Fabio, dispositivo ora scollegato) e 698B7268 (senza GM: membri Arsenale QA FG L12 e Chierico Protezione QA).

Lezione nuova: nessuna.
