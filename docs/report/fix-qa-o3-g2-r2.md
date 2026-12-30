# Fix QA ondata 3 giro 2 — R2: compagni, eidolon e bombe

Branch `claude/fix-o3-r2` da `origin/lavoro/migliorie-6`. Fonte: `docs/report/qa-ondata3-g2-B.md` (3E7, FL-3, 3F3, FB3) e `qa-ondata3-g2-G.md` (percorso delle bombe).

## Esito

| Punto | Esito | Natura |
|---|---|---|
| 3E7 + FL-3 «Manifestare l'Eidolon» | **corretto** | difetto di codice (carta doppia) |
| 3F3 PF del compagno del Ranger | **ricetta errata**, nessun cambio di codice | 70/70 è il valore delle regole |
| FB3 spunta sotto la carta → tiro | **nessun difetto di codice**, ricetta precisata | il QA aveva spuntato la voce identica sotto la carta del Pugno |
| Percorso delle bombe nelle ricette | **corretto** in `fix-qa-ondata3.md` (FL-4) | le righe FB di `ricette-qa-ondata3.md` non aggiungono bombe (sono già nelle fixture): niente da cambiare lì |

## 1. 3E7 / FL-3: una sola carta «Manifestare l'Eidolon»

**Causa.** [characterActions.ts](../../src/utils/characterActions.ts) `getCharacterActions` elenca due volte la stessa azione dell'Evocatore:
- l'azione di classe del dato Foundry (`actions/class/summoner/manifest-eidolon.json`, `_id` `n5vwBnLSlIXL9ptp`, fonte `feat`, etichetta «Talento»): testo completo, tratti `concentrate, manipulate, summoner, teleportation`, ma **senza** il tratto della tradizione;
- la copia scritta a mano di `PET_ACTIONS` (`pet-manifest-eidolon`, fonte `pet`, etichetta «Compagno»): con il tratto della tradizione e il costo di Manifestazione Istantanea al 19°.

Lo stesso doppione valeva per «Agire Insieme» (Act Together) e «Condividere i Sensi» (Share Senses), anch'esse sia nel dato di classe sia in `PET_ACTIONS`.

**Fonte tenuta: il dato Foundry.** Ha il testo vero (compresa la riga «Speciale…» sul tratto della tradizione), la descrizione italiana e l'`_id`. Quando la classe ha già elencato l'azione con lo stesso nome, il ciclo di `PET_ACTIONS` non aggiunge più la copia: porta sulla carta del dato il tratto della tradizione (`getSummonerTradition`, solo Manifestare e Condividere i Sensi) e il costo di 1 azione dal 19° livello. Un personaggio con un eidolon ma senza le azioni di classe (caso senza dato) continua a ricevere la carta di `PET_ACTIONS` come prima.

**A schermo** (Playwright, porta 5247, fixture `O3S2-evocatore-eidolon-L5`, 1440 e 375): una carta, «Manifestare l'Eidolon ¦ Talento»; dettaglio «Tratti: Concentrazione, Manipolare, Evocatore, Teletrasporto, Primordiale», nessun «Manifestazione».

**Test** [fixQaO3G2R2.test.ts](../../src/utils/fixQaO3G2R2.test.ts), `3E7`:
- «una sola carta, con i tratti dei dati più quello della tradizione»: **rosso prima** (2 carte: `n5vwBnLSlIXL9ptp`/feat senza `primal` e `pet-manifest-eidolon`/pet), verde dopo;
- Agire Insieme e Condividere i Sensi una volta sola, Condividere i Sensi con `primal`;
- al 19° la carta costa `'1'`.

## 2. 3F3: PF 70/70 sono giusti

**Causa del «difetto».** I PF **massimi** di un compagno animale non sono un dato salvato: li calcola `calculateCompanionStats` dalla regola. Player Core, «Animal Companions» (`PF 2e - Player Core.txt` riga 16007): PF dell'ascendenza del compagno + «6 plus its Constitution modifier for each level you have». Lupo giovane: 6 PF, Cos +2; Ranger all'8°: 6 + (6+2)×8 = **70**.

La voce vecchia in `pets` (`O3S2-3F3-ranger-compagno-doppio-L8.json`) aveva 20/20, cioè i numeri del 1° livello salvati quando era stata creata. La regola «dove differiscono vince la voce» vale per nome e PF **attuali** (`rangerCompanion.hitPoints` dopo la migrazione è 20/20, come asserisce il `check`). `followCompanionMaxHp` (`companionHp.ts`) però tratta una voce a pieni PF come «piena», quindi segue il nuovo massimo: 70/70. Una voce ferita tiene i suoi PF attuali sotto il massimo, per esempio 12/20 diventa 12/70. L'atteso «20/20» della ricetta era sbagliato: 20 PF a un compagno di 8° livello sarebbero contro le regole.

**Correzione:** nessuna nel codice. Ricetta 3F3 di `ricette-qa-ondata3.md`: atteso 70/70 con la spiegazione, e il non-esito «i PF massimi non sono 70».

**Test** (`3F3`, verdi, documentano la regola): una carta, nome «Fenrir», PF `{70, 70}`; voce ferita 12/20 → `{12, 70}`. Non c'è un test rosso prima, perché non c'è un cambio di codice.

## 3. FB3: la spunta sotto la carta entra nel tiro

**Riprodotto e chiarito nel browser** (porta 5247, `O3S2-esemplare-lama-L10`, 1440). La pagina «Armi» ha **due** carte con la stessa spunta «+2 Spirituale Lama Scintillante: +2 spirituale»: prima «Pugno», poi «Spada Lunga». L'ikon d'arma non legato offre la spunta su ogni Colpo.
- Spuntata la voce sotto il **Pugno** (la prima che si trova cercando il testo), lo store ha `weapon:fist|exemplar:ikon:…:base`. Aprendo la finestra della Spada Lunga, la sua spunta è spenta e il danno ha solo il +2 di base: è esattamente quello che ha visto il QA.
- Spuntata la voce sotto la **Spada Lunga**, lo store ha `weapon:qa-0|exemplar:ikon:…:base`. «Tira attacco: Spada Lunga +19» apre la finestra con la voce **già spuntata**. «Danno» dà «Tiro del danno: Spada Lunga (+2 Lama Scintillante: +2) · +5 · +4» (= +2 di base + 2 della spunta), e la spunta si consuma.

Lo stato passa già al tiro come per le altre spunte: stesso store (`optionalRollStore`), stesso id per carta e finestra, e `beginWeaponWindow` lo tiene. Il codice non va corretto. La ricetta FB3 ora dice di spuntare la voce **sotto la carta «Spada Lunga»** e avverte che quella del Pugno ha lo stesso testo.

**Dopo FL-a** (fuori lista, sotto) lo stato «due carte con la stessa spunta» non c'è più: la carta «Pugno» non ha più la voce, che resta solo sotto la Spada Lunga.

**Test** (`FB3`, verde): spunta della carta (stesse opzioni di `WeaponsPanel`) → `beginWeaponWindow` con i dati della finestra (`buildWeaponStrikeViews` + `startingStrikeTicks`) → la spunta resta accesa. Non c'è un test rosso prima, perché il difetto non c'è.

## 4. Percorso delle bombe

`fix-qa-ondata3.md`, ricetta 4 (FL-4): «Inventario → aggiungi» è diventato «Armi (375: Attacco) → + Aggiungi arma → cerca «Fuoco» → Fuoco dell'Alchimista (Inferiore) → Aggiungi gratis», con lo stesso percorso per la Fiala di Acido. È il percorso che ha usato il QA G (`qa-ondata3-g2-G.md` righe 47-48): il browser di «Equipaggiamento → + Aggiungi equip.» non elenca le bombe. In `ricette-qa-ondata3.md` le righe FB (FB1, FB2) partono da fixture che hanno già la bomba in mano e non aggiungono bombe: lì il percorso non va corretto.

## Ricette eseguibili

1. **3E7.** Importa `scripts/qa/fixtures/O3S2-evocatore-eidolon-L5.json`. Linguetta «Azioni»: c'è **una** carta «Manifestare l'Eidolon» (etichetta «Talento»). Toccala: costo 3 azioni; «Tratti: Concentrazione, Manipolare, Evocatore, Teletrasporto, Primordiale»; nessun «Manifestazione». Nessuna seconda carta «Agire Insieme» o «Condividere i Sensi». Ripeti a 375.
2. **3F3.** `/characters` → «Importa da file» → `scripts/qa/salvataggi-vecchi/O3S2-3F3-ranger-compagno-doppio-L8.json`. Linguetta «Compagni»: una carta, nome «Fenrir», «PF 70 / 70», nessun «Elimina». Dopo F5 lo stesso.
3. **FB3.** Importa `O3S2-esemplare-lama-L10.json`. Linguetta «Armi» (375: «Attacco»). Sotto la carta **«Spada Lunga»** (non «Pugno») spunta «+2 Spirituale Lama Scintillante: +2 spirituale». Premi «Tira attacco: Spada Lunga +19»: nella finestra la stessa voce è spuntata. Premi «Danno»: il tiro dice «(+2 spirituale Lama Scintillante: +2 spirituale) · +5 · +4» e la spunta si spegne. Controprova: la carta «Pugno» NON ha la voce «Lama Scintillante: +2 spirituale».
4. **FL-4.** Come la ricetta 4 corretta di `fix-qa-ondata3.md`.

## Comandi

- `npx vitest run src/utils/fixQaO3G2R2.test.ts` (prima del fix: 1 rosso su 2, la carta doppia; dopo: 6/6 verdi).
- Test vicini, 13 file (`characterActions`, `ActionsPanel.search.dom`, `testoMisto`, `fix3dActions`, `grantedActions1k`, `h7SeguitiColpi`, …): 276/276 verdi.
- Playwright (kit `scripts/qa/lib.mjs`, porta 5247 perché la 5242 era occupata): 3E7 a 1440 e 375, FB3 a 1440. Server fermato.
- `npm run test:guardie` e `check:delegato` senza `--audit`: esito nella sezione «Controlli finali».

## Non verificato

- FB3 a 375 nel browser (a 1440 il percorso è lo stesso: un componente, `OptionalModifierTicks`).
- 3F3 a schermo dopo il cambio della ricetta: il valore 70/70 è quello che il QA B ha già letto a 1440 e 375.
- Suite completa, `tsc -b` completo e audit: in CI o dal coordinatore, come da regola.

## Da ricontrollare nel browser

- 3E7: una sola carta «Manifestare l'Eidolon» con cinque tratti, a 1440 e 375.
- FB3: la ricetta precisata (voce sotto «Spada Lunga»).

## Fuori lista

- **FL-a, corretto su richiesta del coordinatore.** La carta «Pugno» dell'Esemplare offriva la spunta della Lama Scintillante.
  - **Regola** (War of Immortals, `Pathfinder 2e - War of Immortals - (OEF, 2024-10-30).txt` righe 1997-2000): «Usage a weapon in the sword or knife group, or a melee unarmed attack that deals slashing damage» e «Immanence Strikes with the gleaming blade deal 2 additional spirit damage per weapon damage die». Lo stesso vale per la trascendenza (riga 2001, «Make two Strikes with the gleaming blade»). L'effetto vale solo per l'arma dell'ikon; il Pugno fa danno contundente, quindi non può mai esserlo.
  - **Correzione:** [exemplarSpark.ts](../../src/utils/exemplarSpark.ts) `strikeCouldBeIkonWeapon` legge la stessa tabella «Usage» (`IKON_USAGE`) usata per scegliere l'arma da legare.
  - [exemplarImmanence.ts](../../src/utils/exemplarImmanence.ts) `weaponLink`: senza arma legata restituisce `'unlinked'` (cioè la spunta) solo se il Colpo potrebbe essere l'arma dell'ikon, altrimenti `'other'`. È la stessa funzione che decidono «linked» e «other» per Flowing Spirit Strike, per Compliant Gold e per l'immanenza. Vale per ogni ikon d'arma. Un Colpo che non è un'arma del catalogo (personalizzato o concesso) non viene giudicato e tiene la spunta.
  - **Test** `fixQaO3G2R2.test.ts › FB3 fuori lista`: il Pugno non ha la spunta, la Spada Lunga sì. Era **rosso prima** del fix (1 spunta sul Pugno), è verde dopo. Test dell'Esemplare e degli ikon (27 file, 1510 test): verdi.
  - Con questo cambio la ricetta FB3 ha una sola spunta, sotto la Spada Lunga. La nota sul Pugno nella ricetta resta come controprova: la carta del Pugno non ha più la voce.

## Test visti rossi prima del fix

- `src/utils/fixQaO3G2R2.test.ts › 3E7 › una sola carta, con i tratti dei dati più quello della tradizione`: rosso prima (2 carte), verde dopo.
- `src/utils/fixQaO3G2R2.test.ts › FB3 fuori lista › il Pugno (contundente) non ha la spunta; la Spada Lunga sì`: rosso prima (1 spunta sul Pugno; provato con le due correzioni messe da parte), verde dopo.
- 3F3 e FB3 (passaggio della spunta alla finestra): test verdi anche prima, perché non c'è un difetto di codice. Documentano la regola e il percorso.

## Checklist

1. Test rosso prima del fix: sì, per i due fix di codice (sezione sopra).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: sì, a schermo «Manifestare l'Eidolon» e tratti in italiano (1440 e 375).
4. Slug e `_id`: sì, la carta tenuta è riconosciuta per nome inglese e `_id`; l'ikon per `_id` (`IKON_USAGE`).
5. Livello: sì, costo 3 al 5° e 1 al 19° (test).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, i PF massimi del compagno restano calcolati (3F3).
8. Desktop e mobile: sì, 3E7 provato a 1440 e 375; il resto è un calcolo comune alle due schede.
9. Doppia applicazione: sì, era proprio il difetto del 3E7 (due carte); ora una sola.
10. Il report dice quello che fa il codice: sì, numeri presi da test e browser.
11. Regola dal manuale: sì, Player Core riga 16007 (PF del compagno) e War of Immortals righe 1997-2001 (Lama Scintillante).
12. Advisor: n.a., non consultato in questo giro.
13. Estensione ad altri oggetti: sì, il dedup vale per le tre azioni dell'Evocatore e il filtro «Usage» per tutti gli ikon d'arma non legati; test dell'Esemplare e degli ikon verdi.
14. Test di tutta l'area: sì, 27 file con Gleaming / exemplar / getCharacterActions, tutti verdi.
15. Tutte le strade dello stesso dato: sì, azione (lista, dettaglio, fixture `check`); spunta (carta, finestra, tiro del danno).
16. Collisioni e doppioni: sì, l'id della carta tenuta è l'`_id` del dato e non si scontra con `pet-*`.

## Controlli finali

- `npm run test:guardie`: il primo giro è uscito rosso, con 1 test: il `check` di `O3S2-evocatore-eidolon-L5` in `qaFixturesO3S2.ts` cercava la carta `pet-manifest-eidolon`, che il fix toglie. Il `check` ora asserisce una sola carta, quella del dato `n5vwBnLSlIXL9ptp`, con gli stessi cinque tratti. Secondo giro verde: 4265 test (30 saltati), poi 160 e 2.
- `npm run check:delegato` senza `--audit`: VERDE, dopo aver corretto un tipo nel test che `tsc -b` aveva segnalato. Nota «area» saltata (manca `--allow`).
