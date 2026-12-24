# Fix tiri di guarigione (seguito di #626)

## Esito

Fatto, i tre punti. Branch `claude/fix-tiri-guarigione`, da `9dbf7577b`.

## File e comportamento

1. **Faro Vitale** (`spellTextHealing.ts`, `buildSpellRollData.ts`, `GlobalDiceDisplay.tsx`, `types/dice.ts`): la finestra ha quattro pulsanti «Guarigione 1 (4d10)», «2 (4d8)», «3 (4d6)», «4 (4d4)», col numero di dadi pari al rango del lancio; ognuno tira una sola formula. Registro «Guarigione: Faro Vitale (2/4)». Sotto i pulsanti una nota (`spell.healingStepsNote`, EN e IT).
   - **Scelta:** il giocatore preme il pulsante dell'uso in corso; nessun contatore salvato (servirebbero stato nuovo e azzeramento ai preparativi). La finestra si riapre dalla riga dell'incantesimo senza spendere slot.
2. **Cure scritte solo nel testo** (Faro Vitale, Sanguisuga Divina, Gioia del Rovistatore, Aura della Fiamma Vigile): il loader le marca `healingOnly`, quindi niente bonus ai danni. In più **Furia Elementale e Magia del Sangue** non si offrono più su nessun incantesimo di sola cura (anche Lenire): la spunta sommava danno alla cura. Potenza Stregonesca resta (vale anche per la guarigione).
   - **Trovato in più:** il rango non era risolto neanche in Gioia del Rovistatore («(ceil(@item.level/2))d4») e Aura della Fiamma Vigile («3*@item.level»). La formula letta dal testo ora riceve sempre il rango del lancio.
   - Il rango risolto vale per tutti gli incantesimi senza danno nel dato che scrivono `@item.` nel testo (anche Begone, Blood Infusion, Bloodspray Curse, Curse of Death, Echoing Weapon, Haunting Spirit, Murmuration, Pernicious Poltergeist, Phantasmal Killer, Shadow Blast, Touch of Death, Tree of Seasons, Wall of Flesh e altri). `spellDescriptionRank.test.ts` controlla che nessun `@item` resti e che gli altri non cambino.
3. **Imposizione delle Mani** e, stesso buco, **Tocco del Vuoto** (`pf2e-loader.ts`, `spellRollModifiers.ts`): pulsanti «Danno» e «Guarigione»; cura di 6 PF per rango, senza dadi, senza bonus ai danni. Riga e dettaglio: «Guarigione: 42 vitalità · Danni: 7d6 vitalità».

### Regole

- Faro Vitale, Player Core p. dell'incantesimo (txt riga 28164): quattro cure decrescenti, «after which the spell ends»; «Heightened (+1) … one additional die … using the same die size as the others for that step».
- Lay on Hands, Player Core 2 p. 256: «The target regains 6 Hit Points … Undead Creature: 1d6 vitality damage»; «Heightened (+1) The amount of healing increases by 6».
- Touch of the Void, stessa pagina: «Willing Undead Creature The target regains 6 Hit Points».
- Blood Magic–Elemental Fury (Player Core 2): «a target takes 1 damage per spell rank»: è danno, non cura.
- Scrounger's Glee: «restoring (ceil(rank/2))d4 Hit Points»; Unblinking Flame Aura: «You recover (3*rank) Hit Points»; Divinity Leech: «you regain 6d6 Hit Points».

### Scansione (guarigione solo nel testo)

| Caso | Incantesimi | Esito |
|---|---|---|
| Nessun danno nel dato, tutti i tag di cura | Vital Beacon, Divinity Leech, Scrounger's Glee, Unblinking Flame Aura | `healingOnly` (test) |
| Cura solo negli overlay | Lay on Hands, Touch of the Void | punto 3 |
| Cura a parole, nessun tiro | Mending, Rite of Repatriation (oggetti), Regenerate, Capital Dividend, Healer's Blessing | invariati: non c'è un tiro dove entrino bonus |
| Cura **e** danno nel testo | Life-Giving Form, Tree of Life and Death, Holy Host | **non corretti**, vedi «Non verificato» |

Stampate a rango 5 e 9 le formule di tutti gli incantesimi senza danno nel dato che scrivono `@item.`: sono tutte numeri e dadi, nessuna resta con riferimenti o funzioni.

## Comandi eseguiti (con risultato)

- Test dell'area (47 file, `maxForks=2`): 602 verdi; dopo gli ultimi test aggiunti, i due file toccati 28 verdi.
- `npx tsc -b`: pulito. `eslint` sui file toccati: 0 errori (6 avvisi preesistenti).
- Audit `k9Spells`, `k10Matrix`, `tipiDanno`: `k9Spells` rosso con 2 differenze su Imposizione delle Mani (sommava cura e danno della cella); corretta la lettura (ramo dopo il «·»), poi 5/5 verdi. Gli altri due verdi al primo giro.
- PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/629
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (21 file, `tsc -b` 0 errori, eslint 0 problemi su 16 file, 37 file di test verdi, fixture QA verdi).
- Dopo l'unione di `origin/lavoro/migliorie-6` (`3fa793036`, senza conflitti), test:guardie: tutto verde in 587 s (principale 4601 test, audit 160, isolati 7).
- Gli audit K9/K10 e alcuni test li ho lanciati prima di chiedere il turno del PC, mentre girava un'altra sessione: errore mio.
- Aggiunto `spellDescriptionRank.test.ts` all'elenco di `scripts/test-guardie.mjs`.

## Checklist

1. Test rosso prima del fix: sì (15 su 17 del file nuovo); eccezioni sotto.
2. Stringhe in entrambe le lingue: sì, una chiave nuova (`spell.healingStepsNote`).
3. Nomi inglesi nell'interfaccia italiana: no, nessuno nuovo.
4. Slug e `_id`: n.a., nessun rilevatore di talento (incantesimi per nome, come le tabelle esistenti).
5. Livello: sì (Faro rango 4 e 5; Mani L1 e L14; Gioia L5 e L15; Aura L10 e L15).
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: stessi componenti; nel browser non provato.
9. Doppia applicazione: n.a.; la cura per rango non passa da `getSpellVariant` né dal danno.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì, sopra.
12. Advisor: consultato.
13. Estensione ad altri oggetti: sì, Tocco del Vuoto (frase sopra, test).
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: riga, dettaglio, browser incantesimi, innati e bastoni (via `spellDamageDisplay`), finestra, suggerimento, registro.
16. Collisioni e doppioni: sì; i quattro pulsanti hanno chiavi diverse (formule diverse).

**Altri lettori controllati:** `resolveSpellDamage` (`SpellRow`, `SpellsPanel`, `buildSpellRollData`, `psychicAmpDamage`), `formatResolvedSpellDamage`, `spellDamageCellTitle` / `spellDamageCellLabel`, `getSpellFlatDamageModifiers`, `getSpellHealingBonusModifiers`, `isHealOrDamageSpell`, `richDescription` (usa `resolveItemRankInDice`, comportamento invariato), `k9Spells.audit`.

## Test visti rossi prima del fix

`GlobalDiceDisplay.tiriGuarigione.dom.test.tsx`: Faro Vitale (3), Gioia del Rovistatore e Aura della Fiamma Vigile (4), «le cure non prendono bonus ai danni» (5), Imposizione delle Mani e Tocco del Vuoto (3). Verdi già prima: il controllo su Palla di Fuoco e Sanguisuga Divina 6d6.
Scritti dopo il codice, non visti rossi: Faro Vitale innato dalla riga vera del pannello, la spunta sulla cura fissa, le righe in `spellHealingRender.test.tsx`, `spellDescriptionRank.test.ts` e la scansione riscritta in `spellHealingLabel.test.ts` (prima si aspettava i quattro incantesimi **non** `healingOnly`).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

1. Fixture `Q23b-guerriero-innati-focus-L14`, IT, 1440 e 375. Linguetta Incantesimi → incantesimi di focalizzazione → riga «Imposizione delle Mani»: cella «Guarigione: 42 vitalità · Danni: 7d6 vitalità», contenuta nella riga. Colonna «Azioni» → finestra con «Danno» e «Guarigione» → «Guarigione»: totale 42, registro «Guarigione: Imposizione delle Mani». «Danno»: registro «Tiro del danno: Imposizione delle Mani», 7d6.
2. Fixture `GC1-chierico-promemoria-guarigione-L16`, IT, 1440 e 375. Linguetta Incantesimi → rango 4 → prepara «Faro Vitale» in uno slot → colonna «Azioni»: quattro pulsanti «Guarigione 1 (4d10)», «Guarigione 2 (4d8)», «Guarigione 3 (4d6)», «Guarigione 4 (4d4)» e la nota «Una alla volta…»; nessun «Danno». Premi il secondo: formula 4d8, registro «Guarigione: Faro Vitale (2/4)».
3. Fixture nuova `TG1-cure-nel-testo-L14` (ricetta in `fixtures/recipes`), IT, 1440. Linguetta Incantesimi → incantesimi di focalizzazione → riga «Aura della Fiamma Vigile» → colonna «Azioni»: un solo pulsante «Guarigione», totale 21, registro «Guarigione: Aura della Fiamma Vigile».
4. Stessa fixture → riga «Gioia del Rovistatore» → colonna «Azioni»: un solo pulsante «Guarigione», formula 4d4, registro «Guarigione: Gioia del Rovistatore».

## Non verificato

- Nessuna prova nel browser. Senza ricetta (coperti solo dai test): Tocco del Vuoto (il ricalcolo lo toglie a chi ha già Imposizione delle Mani; stesso codice) e l'assenza della spunta di Furia Elementale su una cura (nessuna fixture di stregone elementale).
- **Preesistente:** lanciati da bacchetta, pergamena o bastone, Faro Vitale e le altre tre cure solo testuali non aprono la finestra dei dadi (`spellNeedsRoll` guarda `spell.damage` e il tiro per colpire).
- Controlli completi (suite, test isolati, build, tutto l'audit): al coordinatore.
- **Preesistente, da assegnare:** il tiro letto dal testo somma tutti i tag anche quando sono alternative. Con cura e danno insieme: Life-Giving Form e Holy Host (Tree of Life and Death ha due tag uguali, contati una volta, ma un solo pulsante «Danno» per cura e danno). Solo danno: per esempio Curse of Death, Touch of Death, Chromatic Ray.
- **Preesistente, da assegnare:** il talento del campione che porta la cura di Imposizione delle Mani sulla cavalcatura a 10 PF per rango (Player Core 2) non è applicato; il pulsante tira i 6 per rango normali.
- Divinity Leech, Gioia del Rovistatore e Aura della Fiamma Vigile mostrano «—» nella cella della riga (come prima): il numero è nella finestra. Lo stesso Faro Vitale.
- Il +2 alla CA di Imposizione delle Mani resta solo nella descrizione.

## Advisor

Una consultazione prima del codice: `healingOnly` nel loader con predicato in modulo senza dipendenze, quattro tiri senza contatore, spunte di Furia Elementale / Magia del Sangue da filtrare, Tocco del Vuoto insieme. Una seconda a codice committato: `check:delegato`, scansione nella lista delle guardie, formule davvero tirabili, Faro innato, spunta sulla cura fissa, riga innata, ricette con fixture.

## Candidato strumento

`k9Spells.audit.test.ts` riconosce il pulsante di cura con `/^(Cura|Healing)/` (parola vecchia, già segnalato per `k10Lib` nel report precedente) → leggere la parola dal dizionario.
