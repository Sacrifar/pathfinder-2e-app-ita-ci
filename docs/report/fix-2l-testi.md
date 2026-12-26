# Fix 2L: piccoli testi (ondata 2, giro 5)

## Esito

Fatto: cinque cause corrette (T02, T03, T16, T19, T20). Branch `claude/fix-2l-testi` da `origin/lavoro/migliorie-6` (`9b4e5348b`; nel frattempo la base ha un solo commit in più, di documentazione). Un commit per gruppo: `1143deac1` (T02, T03), `961bc16e1` (T16), `f72b9dda8` (T19), `45b361203` (T20 e prove), poi elenchi noti e report. PR in bozza verso `lavoro/migliorie-6`: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/397

**File fuori dall'elenco del brief** (nessuno è tra quelli di 2Q): `utils/actionIcons.tsx`, `EsotericPolymathModal.tsx`, `GearPanel.tsx`, `GearSellSection.tsx`, `ArmorOptionsModal.tsx`, `GMCheatSheet.tsx`, `utils/currency.ts`, `utils/spellText.ts`, `i18n/en.ts`, `gmCombatStrip.test.ts`, `GMEncounterDifficulty.test.tsx`, il test nuovo, `testoIt.audit.test.ts` (soglia), `testoItEn.known.ts`, `MAPPA-APP.md`.

## File e comportamento

| Causa | File | Che cosa si vede |
|---|---|---|
| T02 | `EsotericPolymathModal.tsx` | La premessa «chiave mancante» era sbagliata: `esotericPolymath.inRepertoire` e `notInRepertoire` c'erano già in `it.ts` ed `en.ts`. La scheda «Preparazione giornaliera» stampava la chiave senza `t()`. Nessuna chiave nuova. |
| T03 | `utils/actionIcons.tsx`, `utils/actionCostLabels.ts` (la tabella delle chiavi, in un file a parte) e `GMCheatSheet.tsx`, che ora usa la stessa tabella | `Icon.tsx` era corretto: i nomi tecnici nascevano in `actionIcons.tsx`. Scelta per uso: sotto. |
| T16 | `it.ts` (9 stringhe), `GMEncounterDifficulty.tsx`, chiave nuova `gm.encounter.xpValue` (EN «{xp} XP», IT «{xp} PE») | «PE» in riassunto, striscia, avvisi, riga dei pericoli e Bigino del GM. In inglese resta «XP». |
| T19 | `utils/currency.ts` (`formatAmount` con decimali fissi), `CurrencyEditor.tsx`, `CraftingPanel.tsx`, `GearPanel.tsx`, `GearSellSection.tsx`, `EquipmentBrowser.tsx`, `ArmorOptionsModal.tsx` | Virgola decimale in italiano. Nel catalogo e nelle opzioni dell'armatura l'ingombro si scrive con `formatBulk` («L», «-»), come nell'inventario: **cambia anche in inglese** (prima «0.1»). In inglese i numeri restano col punto. |
| T20 | `CustomSpellEditor.tsx`, `utils/spellText.ts` | Segnaposto «9 m», «esplosione di 6 m», «1 minuto». Vedi «Metri nell'editor». |

`DetailModal.tsx` (nel brief per T19) non scrive prezzi: «Prezzo: #.# mo» veniva da `GearPanel.tsx`, che disegna dentro `DetailModal`. `encounterBudget.ts` e `gmCheatSheet.ts` non hanno testi a schermo: i loro «XP» sono commenti, identificatori e due messaggi di `RangeError` per ingressi che l'interfaccia valida prima; lasciati. `DefensePanel.tsx` (di Z) non è toccato. `Icon.tsx` non è toccato.

### Etichette delle icone (T03), uso per uso

| Icona | Scelta | Motivo |
|---|---|---|
| costo in azioni (`ActionIcon`, `FeatActionIcon`: 1, 2, 3, gratuita, reazione) | etichetta tradotta (`l10n.alt*`) | spesso è l'unico segno del costo |
| armatura, intestazione dello slot | decorativa (`aria-hidden`) | accanto c'è «Armatura» |
| scudo: intestazione dello slot, «Scudo alzato», riga delle immunità | decorativa | accanto c'è il testo |
| PF dello scudo | decorativa | segue «PF: x/y» |
| durezza dello scudo | «Durezza» / «Hardness» (`ui.hardness`) | sta davanti a un numero nudo |

### Metri nell'editor (T20)

I campi sono testo libero, ma righe, aree a spunta e plasmaggi leggono l'inglese in piedi («20-foot burst», `spellAreaRules`, `spellshapeEffects`, `wands`). Cambiare solo il segnaposto avrebbe invitato a scrivere un testo che le regole non riconoscono. Scelta: con l'interfaccia in italiano, al salvataggio «N m» (raggio) e «forma di N m» (area, forme di `AREA_IT`) diventano «N feet» e «N-foot forma»; riaprendo, il campo mostra i metri solo se riletti ridanno lo stesso valore. Non si converte nulla che non torni esatto (multipli di 1,5 m: «10 m» resta «10 m»), né altro testo («contatto», «9 m o vedi testo»). In inglese non cambia nulla. La durata ha solo il segnaposto tradotto: resta testo libero, come prima.

## Chiavi: prima → dopo

`testoIt.known.ts`: 22 righe tolte a mano, nessuna aggiunta, totali nei commenti non toccati. Righe 105 → 83 (viste dal campione 55 → 42).

| Chiave | Prima (completo/campione) | Dopo |
|---|---|---|
| `grezzo\|` e `slug\|esotericPolymath.inRepertoire` (T02) | 1/0 e 1/0 | tolte |
| `inglese\|armor`, `free`, `reaction`, `shield`, `slug\|shieldHardness`, `slug\|shieldHealth` (T03) | 1/1 ciascuna | tolte |
| `inglese\|Il gruppo sale di livello a #.# XP…`, `XP`, `XP creatura o pericolo complesso`, `XP pericolo semplice` (T16) | 1/0 ciascuna | tolte |
| `inglese\|Banale (# XP)` (T16) | 2/2 | tolta |
| `decimale\|Livello: # \| Prezzo: #.# mo` (T19) | 4/0 | tolta |
| `decimale\|Totale: #.# mo` (T19) | 6/1 | tolta |
| `decimale\|Prezzo: #.# mo` (T19) | 1/0 | tolta |
| `decimale\|#.#` (T19) | 2/0 | tolta |
| `piedi\|# feet`, `piedi\|#-foot burst` (T20) | 1/1 ciascuna | tolte |
| `inglese\|# feet`, `inglese\|#-foot burst`, `inglese\|# minute` (stessi segnaposto, collaterali) | 1/1 ciascuna | tolte |

`testoItEn.known.ts`: 4 righe → 0 (`grezzo|` e `slug|esotericPolymath.inRepertoire` 1/0, `slug|shieldHardness` e `slug|shieldHealth` 1/0). L'elenco inglese è vuoto; tolte anche le due costanti delle note, ormai senza usi.

Modifiche sotto `src/audit`: i due elenchi e `testoIt.audit.test.ts` (soglia di sanità `controllabili > 54` → `> 41`, con il motivo nel commento). **Per l'unione:** se 2Q toglie righe viste dal campione, la soglia va ricalcolata sullo stato unito.

Test esistenti cambiati per requisito (D8, «PE» in italiano): `gmCombatStrip.test.ts` (`difficultySummary`) e `GMEncounterDifficulty.test.tsx` («Moderato (80 PE)»).

Fotografie riscritte: nessuna.

## Altri lettori controllati

- `esotericPolymath.*`: l'unico che stampa `effect` è `EsotericPolymathModal.tsx` (`SpellsPanel` usa solo il nome dell'incantesimo).
- Prezzi e ingombro: `WeaponsPanel`, `ArmorOptionsModal` (prezzo) e l'elenco del catalogo usavano già `formatAmount`; `GearPanel` usava già `formatBulk` per l'ingombro.
- Raggio e area degli incantesimi personalizzati: `customSpellDescription` (descrizione generata, dallo stesso valore salvato), `spellAreaRules`, `spellshapeEffects`, `wands`, `SpellRow`, `SpellBrowserModal`, `browseData`, `GMMonsterStatBlock` (tutti via `localizeSpell*` o la forma inglese).
- `MAPPA-APP.md` §2.11: due righe nuove (campi degli incantesimi personalizzati; etichette delle icone).

## Comandi eseguiti (con risultato)

Tutti con `maxForks=2`, uno alla volta, a PC libero.

- `lotto2lTesti.dom.test.tsx`: 22 verdi.
- Test collegati (211 file trovati per nome dei moduli toccati; 208 della suite principale, a blocchi per il limite di riga di Windows): 208 file verdi, 3.801 test, 3 saltati.
- test:guardie: esito verde in 205 s (principale 3.709 verdi e 11 saltati; audit 160; isolati 2, con `gameDataModuleScan`).
- `testoIt` + `testoItEn` completi (`AUDIT_FULL=1`): 20 verdi, 1 saltato, 0 rossi (848 s). Tutte le chiavi tolte sono sparite, nessuna chiave nuova, l'elenco inglese vuoto regge.
- `npm run audit:effects`: 64 file, 695 verdi, 5 saltati, 0 rossi (980 s); nessun file riscritto.
- `check:delegato --base origin/lavoro/migliorie-6` senza `--audit`, con `--allow` = elenco di `git diff --name-only` dalla base (quindi il controllo d'area qui non prova nulla: vale l'elenco dei file in «Esito»). Al primo giro rosso solo per le sezioni di questo report non ancora scritte, tutto il resto verde.
- Dopo l'ultima modifica (azzeramento della cache nella prova nuova, intestazione vuota tolta): prova nuova con `CustomSpellEditor.test.tsx` e `CustomPackModal.test.tsx` in un solo worker, 31 verdi. `testoIt` e `audit:effects` non rilanciati per la sola riga di commento tolta.
- `check:delegato` rifatto sullo stato di allora: **VERDE** (`tsc -b` 0 errori, eslint 0 errori su 21 file, fixture QA verdi, 10 file di test cambiati verdi).
- **Correzione dopo la consegna** (segnalata dal coordinatore sull'unione con #396: `npm run lint` a 63 avvisi contro il tetto di 62): l'esportazione della tabella in `actionIcons.tsx` aggiungeva un avviso `react-refresh/only-export-components`. Spostata in `utils/actionCostLabels.ts`. Poi: `lotto2lTesti`, `GMCheatSheet`, `printSpellPage`, `ItemActivationsSection` 68 verdi; `tsc -b` pulito; `npm run lint` sul mio branch: 0 errori, 62 avvisi, uscita 0. Non rilanciati `test:guardie` e audit. Lo «eslint: 0 problemi» di `check:delegato` non vedeva l'avviso: eslint con soli avvisi esce con 0.

## Checklist (DELEGA)

| # | Riga | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | sì: 17 prove viste rosse (sotto) |
| 2 | Stringhe in entrambe le lingue | sì: una chiave nuova, `gm.encounter.xpValue`, in `en.ts` e `it.ts` |
| 3 | Niente nomi inglesi o slug in italiano | sì per le cinque cause; la durata dell'editor resta testo libero |
| 4 | Slug e `_id` | non applicabile |
| 5 | Livello | non applicabile |
| 6 | Righe inerti nel pannello | non applicabile: pannello non toccato |
| 7 | Dati calcolati non salvati | non applicabile: l'editor salva ciò che si scrive, nella forma canonica |
| 8 | Desktop e mobile | sì: la scheda mobile usa lo stesso `FeatActionIcon`; schermate nel browser non provate |
| 9 | Doppia applicazione | non applicabile |
| 10 | Il report dice quello che fa il codice | sì: conteggi delle righe ed elenco dei file ricontrollati con grep e `git diff` |
| 11 | Regola dal manuale | non applicabile: nessuna regola di gioco cambiata |
| 12 | Advisor | sì |
| 13 | Estensione ad altri punti | sì per T19: stessa correzione anche nella vendita (frazione di rame e `title` del prezzo), nell'avanzamento e nel segnaposto dei progetti di creazione, nell'oggetto personalizzato di `GearPanel` e nell'ingombro delle opzioni dell'armatura. Questi cinque **non hanno una prova propria** |
| 14 | Test di tutta l'area | sì: i 208 file sopra |
| 15 | Tutte le strade dello stesso dato | sì: vedi «Altri lettori controllati» |
| 16 | Collisioni e doppioni | sì: la tabella delle chiavi dei costi ora è una sola (`ACTION_COST_LABEL_KEY`) |

## Test visti rossi prima del fix

In `src/components/desktop/lotto2lTesti.dom.test.tsx` (22 prove). Prima delle correzioni 17 erano rosse per il motivo atteso; le 5 verdi sono i controlli in inglese: totale delle monete, prezzo della formula, prezzo nel dettaglio, riassunto con «XP», segnaposto.

- T02 › «it/en: due frasi, mai la chiave» (a schermo c'era la chiave).
- T03 › «il costo si legge a parole» (etichette `1`, `2`, `3`, `free`, `reaction`) e «solo la durezza ha un nome» (`armor`, `shield`, …).
- T16 › «nessuna stringa italiana dice XP» (9 chiavi) e «it: riassunto e riga del pericolo usano PE» («· 8 XP»).
- T19 › «totale delle monete», «prezzo di una formula», «prezzo nel dettaglio dell'inventario», «l'ingombro leggero si scrive L» («0.1»).
- T20 › «it: segnaposto», «salvato con i metri…» (salvati `36 m` / `esplosione di 6 m`) e le tre prove delle due funzioni (non esistevano).
- `gmCombatStrip.test.ts` e `GMEncounterDifficulty.test.tsx` sono stati aggiornati insieme al fix: non visti rossi a parte.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

LL: le 23 voci di `lingua-layout-noti.json` con «XP in testo» sono tutte di queste schermate e attese risolte. Per «Totale:», «Prezzo:», «feet» e «foot burst» non ho trovato voci.

| Schermata (1440 e 375) | Cosa fare | Atteso | Voce LL attesa risolta |
|---|---|---|---|
| `gm-cheatsheet` | aprire il Bigino del GM, tabella dei Punti esperienza | intestazioni «PE», «PE creatura o pericolo complesso», «PE pericolo semplice»; nota con «1.000 PE» e «(0 PE)» | 8 (4 a 1440, 4 a 375) |
| `gm-difficolta` | pannello Difficoltà con creature sotto livello | «Banale (20 PE)» e avvisi con «PE» | 10 (5 + 5) |
| `gm-combattimento`, `gm-pagina-sessione`, `gm-riga-dettagli`, `gm-scheda-mostro` | striscia sopra il tracker | «Banale · 20 PE» | 5 (1, 2, 1, 1) |
| Editor degli incantesimi: salvataggio | in italiano scrivere raggio «9 m» e area «esplosione di 6 m», salvare, riaprire; aggiungere l'incantesimo a un incantatore | il campo riaperto mostra gli stessi metri; la riga dell'incantesimo mostra «9 m» | nessuna |
| Monete, creazione, inventario (dettaglio e vendita) | in italiano, oggetto con prezzo decimale | virgola ovunque | nessuna |
| Difesa, slot dello scudo | personaggio con scudo | icone invariate a vista; «Durezza» solo come etichetta dell'icona | nessuna |
| Catalogo oggetti e opzioni dell'armatura | oggetto leggero | «Ingombro: L», senza andare a capo | nessuna |
| Editor degli incantesimi (pacchetto personalizzato) | nuovo incantesimo in italiano | segnaposto in metri, non tagliati a 375 | nessuna |

## Non verificato

- Nessuna prova nel browser.
- I due `RangeError` con «XP» non sono mostrati dall'interfaccia (letto il codice, non provato un errore a schermo).
- Un incantesimo personalizzato salvato prima di questo fix con testo in italiano («9 m») resta com'è finché non lo si risalva.

## Decisioni richieste

Nessuna.

## Advisor

1. Prima di scrivere codice: ha indicato che per T02, T03 e T19 il punto vero stava fuori dai file del brief, che le righe da togliere erano più di quelle del piano e che T20 rischiava di far salvare testi che le regole non leggono (da qui la conversione al salvataggio).
2. A lavoro committato: niente da cambiare nell'app. Ha fatto aggiungere l'azzeramento della cache del pacchetto personalizzato nella prova nuova (`resetCustomPackCache`, con `isolate: false`), togliere un'intestazione di blocco rimasta vuota in `testoIt.known.ts` e completare questo report.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: `check:delegato` scrive «eslint: 0 problemi» anche quando i file cambiati hanno avvisi nuovi, e `npm run lint` ha un tetto → confrontare il numero di avvisi dei file cambiati con quello della base (o lanciare `npm run lint`).
- Candidato hook: `npx vitest run` con circa 200 percorsi in una riga (Windows: «La riga di comando è troppo lunga», uscita 0 della pipeline e nessun test eseguito) → blocchi con `xargs`. La lezione c'è già (`lezioni/shell-comandi.md`); l'errore si è ripetuto.
