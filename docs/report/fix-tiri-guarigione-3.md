# Tiri di guarigione, terza parte (QA n271 sulla #631)

## Esito

Fatti i quattro punti. Branch `claude/fix-tiri-guarigione-3` da `origin/lavoro/migliorie-6` (`d7d7fdba6`). Guardie e audit verdi sulla base `4d74a5749` (vedi «Comandi eseguiti»).

1. **Schiera Sacra, cella «—»:** corretta. La regola mostrava il testo solo per gli incantesimi di sola cura. Ora la cella vale per ogni incantesimo senza danno nel dato che ha un tiro.
2. **Forma Donatrice di Vita:** «Guarigione: 10d8 vitalità · Danni: 3d4+4 vitalità» al 19° livello (stessi numeri dei pulsanti).
3. **Sanguinamento persistente:** `[bleed]` conta come persistente (Player Core, tipi di danno: il sanguinamento è un danno persistente).
4. **Pulsanti a 1440:** righe tutte della stessa altezza; con tiro per colpire, Danno / Critico / Triplo di un tiro stanno insieme su una riga loro.

## Scelta mia da confermare

Una cella con **più di quattro alternative** mostra il numero («Guarigione: 4d10+16 · Danni: 6 tiri», Esercito Empio «16 tiri»); l'elenco intero sta nel suggerimento. Fino a quattro sono scritte per intero. Chiave nuova `spell.damageCellMany` («{n} tiri» / «{n} rolls»). Sul telefono il suggerimento non si apre: lì l'elenco si vede nella finestra dei dadi.

## File e comportamento

- `components/desktop/spells/spellTextRollFormulas.ts` (nuovo): i tiri del testo col personaggio; la usano sia i pulsanti (`buildSpellRollData.ts`) sia la cella (`SpellRow.tsx`, `SpellsPanel.spellDamageDisplay`, quindi anche innati, oggetti e bastoni). Sostituisce `getSpellTextHealingCell`.
- Incantesimi col solo persistente dagli esiti (Aura Incendiaria, Infusione di Sangue): la cella mostra quei danni invece di «—».
- `utils/spellDescriptionDamage.ts`: sanguinamento = persistente. Infusione di Sangue perde tre pulsanti doppi (restano i tre «Danno persistente» con l'esito).
- `data/pf2e-loader.ts`: stessa regola per il danno del dato; tocca un solo incantesimo, Blossoming Gore («10 sanguinamento persistente»).
- `GlobalDiceDisplay.tsx`, `styles/components.css`: gruppo `.text-roll-triple` e altezze.
- `audit/k9ParityLib.ts`: nella cella con alternative, il primo pulsante si confronta con la prima.
- Non toccati: dettaglio e browser degli incantesimi (il riquadro «Danni» c'è solo col danno nel dato; i persistenti sono elencati a parte).

## Scansione

Tutti gli incantesimi senza danno nel dato che hanno un pulsante (tiro del testo, persistente per esito, cura a passi): nessuno ha più la cella vuota (`spellTextCell.test.ts`, «ogni incantesimo che ha un tiro ha anche una cella»).

Persistenti non marcati: nessun tag di danno senza categoria `persistent`/`bleed` ha accanto la parola «persistent» (letti i JSON degli incantesimi senza danno nel dato).

## Comandi eseguiti (con risultato)

- Test dell'area incantesimi (30 file, `maxForks=2`): 387 verdi, 1 rosso (attesa sbagliata nel mio test su Forma Donatrice di Vita: di focalizzazione, si lancia al rango 10); corretta l'attesa, poi 6 file dell'area toccata verdi (72 test).
- `eslint` sui 15 file di codice toccati: 0 errori (6 avvisi preesistenti).
- Dopo la revisione: finestra dei dadi, cella, incantesimi sepolcrali e Negromante (6 file, 120 test) verdi; `k9ParityLib` con la configurazione degli audit (13 test) verde.
- test:guardie: esito tutto verde (principale, audit, isolati), 584 s, dopo l'unione della base `4d74a5749`.
- Audit: `k9Spells`, `k10Matrix`, `tipiDanno`, `k9ParityLib` (4 file, 42 test) e `situationalToggleCoverage` verdi. `k9Spells`: 333 confronti, 0 rilievi (CD striscia↔finestra 136, danno riga↔finestra 63, finestra↔tiro 63, titolo↔tiro con spunte 17).
- `check:delegato` (con `tsc -b`, senza `--audit`): vedi la riga sotto la checklist.

## Test visti rossi prima del fix

- `spellHealingRender.test.tsx`, tre test di «cella «Danni» di chi ha i tiri solo nel testo»: rossi con «—» prima di collegare la cella.
- `spellTextCell.test.ts`, «il sanguinamento è persistente»: rosso («2d6 bleed») prima della regola.
- Non visti rossi, scritti dopo il codice: Blossoming Gore (cella e finestra), i nomi dei pulsanti di Esercito Empio e i due test sui gruppi di pulsanti.

## Checklist

| # | Voce | Esito |
|---|---|---|
| 1 | Test rosso prima del fix | Sì per la cella e il sanguinamento; gli altri sotto «Test visti rossi» |
| 2 | Stringhe in entrambe le lingue | `spell.damageCellMany` in `en.ts` e `it.ts` |
| 3 | Nomi inglesi nell'interfaccia italiana | Nessuno aggiunto |
| 4 | Slug e `_id` | Nessuna chiave per talento |
| 5 | Livello | La cella usa il rango di lancio, come i pulsanti |
| 6 | Righe inerti nel pannello situazionale | Nessuna aggiunta |
| 7 | Dati calcolati salvati | Niente salvato: la cella si calcola al disegno |
| 8 | Desktop e mobile | Regole CSS fatte per entrambi; non misurate nel browser |
| 9 | Doppia applicazione | Infusione di Sangue perde i pulsanti doppi |
| 10 | Il report dice quello che fa il codice | Sì |
| 11 | Regola dal manuale | Player Core: il sanguinamento è un danno persistente |
| 12 | Advisor | Consultato prima di scrivere e dopo |
| 13 | Estensione ad altri oggetti | Innati, oggetti e bastoni usano la stessa cella |
| 14 | Test di tutta l'area | 30 file dell'area incantesimi, poi guardie e audit |
| 15 | Tutte le strade dello stesso dato | Cella e pulsanti da `spellTextRollFormulas.ts`; dettaglio e browser non toccati |
| 16 | Collisioni e doppioni | Scansione di tutti gli incantesimi con pulsante |

`check:delegato` (senza `--audit`): VERDE (tsc 0 errori, eslint 0 problemi su 17 file, fixture QA e 59 file di test verdi).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): regola in `components.css`, accanto a `.weapon-actions-grid`, senza `!important`, con `:where`.
- Elementi toccati: `.weapon-actions-grid` con figli `.text-roll`, e `.text-roll-triple` (finestra dei dadi, solo incantesimi con più tiri dal testo). Non cambiano le finestre di armi e degli incantesimi con un solo danno.
- 1440 e 375: non misurato: nessun browser. Prima, a 1440, il QA n271 misurava 22/35/48 px.

## Da ricontrollare nel browser

1. A 1440: Raggio Cromatico (4 righe di terne, tre colonne uguali, stessa altezza; il resto della griglia passa da 6 a 5 colonne perché «Triplo» non è più un figlio diretto), Esercito Empio e Schiera Sacra (pulsanti della stessa altezza). Guardare che la riga dell'attacco incantesimo, alta come le altre, non sembri vuota.
2. A 375: le stesse finestre; in Raggio Cromatico tre colonne di circa 100 px, controllare che le parole non si spezzino.
3. Elenco incantesimi: celle di Schiera Sacra, Forma Donatrice di Vita, Esercito Empio («16 tiri» col suggerimento), Aura Incendiaria; larghezza della cella con quattro alternative (Raggio Cromatico, Faro Vitale), a 1440 e 375.

## Non verificato

- Aspetto nel browser (altezze, allineamento, larghezza delle celle).
- Rusting Grasp: il dato ha due persistenti senza tipo; restano senza tipo.
