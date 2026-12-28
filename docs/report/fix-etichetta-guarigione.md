# Fix etichetta «Guarigione» (QA n264: riga 47 e fuori lista E)

## Esito

Fatto. Branch `claude/fix-etichetta-guarigione`, da `290153f8e`. Cambiano solo le parole: formule, spunte e numeri sono quelli di prima.

## File e comportamento

- (a) `spellHealingLabel.ts`, `spellHealingRollParts`: Guarigione intensificata scrive «Guarigione (Rango 8)» (EN «Healing: Heal (Rank 8)»). «Guarigione Animale» tiene il prefisso.
- (b) Incantesimi di sola cura (Lenire e simili): nuovo `isHealingOnlySpell` → `SpellRollData.healingOnly` (`buildSpellRollData.ts`, `types/dice.ts`). In `GlobalDiceDisplay.tsx` il pulsante e il suggerimento dicono «Guarigione», il registro «Guarigione: Lenire».
- Sul telefono la parola davanti alla cella («Danni») diventa «Guarigione» per gli incantesimi di sola cura (`SpellRow`, `InnateSpellsTab`, `StaffSection`).
- Quattro incantesimi con la formula solo nel testo (Vital Beacon, Divinity Leech, Scrounger's Glee, Unblinking Flame Aura) ora sono riconosciuti anche nel dettaglio e nei suggerimenti.
- (E) Impulsi di sola cura: suggerimento del pulsante sulla carta e riquadro del dettaglio dicono «Guarigione» (`ImpulseElementGroup`, `ImpulseDetailModal`, `isHealingImpulse` / `isHealingOnlyRoll`). **In più del brief nel registro**: il loro tiro era solo il nome («Balsamo dell'Oceano»), ora è «Guarigione: Balsamo dell'Oceano»; i tiri di cura a parte («nome (Guarigione)») non cambiano.
- `docs/MAPPA-APP.md` §2.7: nota con produttori e lettori.

### Scansione

| Strada | Chi cura soltanto | Frase che lo dice | Test |
|---|---|---|---|
| Incantesimi `healingOnly` | tutti quelli del dato (Soothe, Cornucopia, Heal Animal…) | `kinds: ["healing"]` nel dato | `spellHealingLabel.test.ts` |
| Incantesimi col danno solo nel testo | Vital Beacon, Divinity Leech, Scrounger's Glee, Unblinking Flame Aura | ogni `@Damage` della `description` è `[healing]` | idem (elenco esatto) |
| Impulsi | Fresh Produce | «eat it … to regain … HP» | idem (elenco esatto) |
| | Ocean's Balm | «It regains … HP» | idem + dom |
| | Ambush Bladderwort | «eat this consumable to regain … HP» | idem |
| | Dash of Herbs | «who regains … HP» | idem |
| | Torrent in the Blood | «Each creature in the area regains … HP» | idem |
| | Tree of Duality | «Each living ally … regains … HP» | idem |
| | Sea Glass Guardians | «The creature regains … HP» | idem |
| Oggetti | 98 tiri di attivazione di tipo `healing` | già «Guarigione» da #611 (`ItemActivationsSection.rollKey`) | `ItemActivationsSection.dom.test.tsx` |

Restano «Danno» di proposito: Heal, Harm, Soothing Mist, Cloak of Light, Lay on Hands, Holy Host, Tree of Life and Death, Life-Giving Form (hanno un ramo di danno).

## Comandi eseguiti (con risultato)

- Nuovi: `GlobalDiceDisplay.guarigione.dom.test.tsx` (8), `spellHealingLabel.test.ts` (13), un caso in `spellHealingRender.test.tsx`.
- Tutti i file di test dell'area (67): 1070 verdi, 3 saltati.
Dopo l'unione di `origin/lavoro/migliorie-6` (`779a6e4c9`, senza conflitti):

- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (18 file nell'area, `tsc -b` 0 errori, eslint 0 problemi su 15 file, 33 file di test verdi).
- test:guardie: tutto verde in 459 s (principale 4597 test, audit 160, isolati 7).
- `k10Matrix.audit.test.ts` (config audit): 10 test verdi.

## Checklist

1. Test rosso prima del fix: sì, sotto.
2. Stringhe in entrambe le lingue: sì, nessuna chiave nuova; provato in IT e EN.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a., nessun rilevatore di talento.
5. Livello: n.a., nessuna soglia nuova.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, stessi componenti; in più la parola davanti alla cella sul telefono.
9. Doppia applicazione: n.a.; la parola non si ripete nel registro (test).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: nessuna regola nuova; frasi delle `description` nella tabella.
12. Advisor: consultato.
13. Estensione ad altri oggetti: sì, tabella sopra.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: finestra, suggerimento, registro, cella, dettaglio incantesimo e impulso, attivazioni.
16. Collisioni e doppioni: sì; nessuna chiave condivisa cambiata.

**Altri lettori controllati:** `SpellsPanel` e `SpellBrowserModal` (riquadro del dettaglio, `isHealingSpell`), `spellRollTitleFormula`, `spellDamageCellTitle`, `printSpellPage` e browser contenuti (nessuna colonna danno), `ItemActivationsSection`, `WandRollButtons` (etichetta fatta di nome e formula, senza la parola «Danno»), `SessionPanel` (legge `labelParts`), `src/audit/k10Lib.ts` (cercava il pulsante col suggerimento «Cura», vecchio da #611: ora «Guarigione»).

## Test visti rossi prima del fix

Con i sorgenti riportati alla base, `GlobalDiceDisplay.guarigione.dom.test.tsx`: 6 rossi su 8 («Guarigione intensificata» it, «Guarigione Animale», Lenire it ed en, Balsamo dell'Oceano it ed en). Verdi già prima: Heal in inglese e Palla di Fuoco (controlli di non regressione).
La scansione e il caso del telefono in `spellHealingRender.test.tsx` usano funzioni nuove, scritti insieme al codice: non visti rossi.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

1. Fixture `GC1-chierico-promemoria-guarigione-L16`, IT, 1440 e 375. Linguetta Incantesimi → slot della Fonte Divina (rango 8), Guarigione → colonna «Azioni» della riga → pulsante «Guarigione»: registro «Guarigione (Rango 8)». EN: «Healing: Heal (Rank 8)».
2. Stessa fixture. Linguetta Incantesimi → rango 1 → aggiungi o prepara «Lenire» in uno slot libero → colonna «Azioni» della riga: un solo pulsante «Guarigione», suggerimento «Guarigione: 1d10+4», registro «Guarigione: Lenire». EN: «Healing: Soothe».
3. Stessa riga a 375: davanti alla formula si legge «Guarigione» (non «Danni») e la cella non esce dalla carta.
4. Fixture `O3S2-cinetista-acqua-L13`, IT, 1440 e 375. Dal piano scegli il talento di classe «Balsamo dell'Oceano» in uno slot libero → linguetta degli impulsi → carta «Balsamo dell'Oceano»: suggerimento del tasto «7d8» = «Guarigione»; clic sulla carta: il riquadro del dettaglio dice «Guarigione»; tasto → finestra dadi con un solo pulsante «Guarigione» → registro «Guarigione: Balsamo dell'Oceano».

## Non verificato

- Nessuna prova nel browser.
- Preesistente, numeri (fuori ambito): i quattro incantesimi col danno solo nel testo non sono `healingOnly`, quindi i bonus ai danni (sempre attivi e a spunta) possono entrare nella loro cura.
- Preesistente, difetto preciso: **Vital Beacon** tira «(@item.rank)d10 + (@item.rank)d8 + (@item.rank)d6 + (@item.rank)d4»: rango non risolto e le quattro cure alternative sommate.
- Preesistente: Lay on Hands (cura i vivi, ferisce i non morti) ha nella finestra il solo pulsante «Danno». Servirebbe il secondo pulsante come in Guarigione.

## Advisor

Due consultazioni. (1) prima del codice: cambiare solo le parole senza spostare le cure su `healing` (si perdevano le spunte), criterio `healingOnly` e non `isHealingSpell`, impulsi e oggetti da chiudere. (2) a codice finito: audit non guardati (trovato `k10Lib.ts`), ricette del QA, scansione nella lista delle guardie.

## Candidato strumento

Un audit che cerca i pulsanti per testo (`k10Lib.ts`, `/^(Cura|Healing)/`) è rimasto indietro quando #611 ha cambiato la parola → le ricerche per testo negli audit andrebbero lette dal dizionario (`t('spell.healing')`).
