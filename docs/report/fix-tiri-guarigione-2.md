# Tiri di guarigione, seconda parte (preesistenti della #629)

## Esito

Fatti i cinque punti e il punto del revisore della #629. Branch `claude/fix-tiri-guarigione-2`, con unito `origin/lavoro/migliorie-6` dopo la #629 (`41523caa8`).

**Punto del revisore:** la nota «Dopo la quarta l'incantesimo finisce» è ora della riga di Faro Vitale nella tabella delle cure alternative (`noteKey` in `spellTextHealing.ts` → `healingStepsNoteKey`): un altro incantesimo aggiunto alla tabella non la eredita.

**QA n267, basso (fuori lista A), corretto:** la nota di Faro Vitale occupava una cella della griglia dei pulsanti (a 1440 una colonna di 145 px su 4 righe, a 375 accanto a «Guarigione 4»). Ora ha la classe `healing-steps-note` e prende la riga intera, centrata (`components.css`).

## File e comportamento

1. **Bacchette, pergamene, bastoni** (`SpellsPanel.spellNeedsRoll`): la finestra si apre anche per i tiri scritti solo nel testo e per i persistenti. Vale per le quattro cure e anche per i danni solo testuali (per esempio Assassino Fantasmatico), che avevano lo stesso difetto.
2. **Alternative non più sommate** (`spellDescriptionDamage.ts`, `spellTextRolls.ts`, `GlobalDiceDisplay.tsx`): un tiro per tag di danno; con più tiri, un pulsante ciascuno con parola e numeri («Danno 30 fuoco», «Guarigione 7d8 vitalità»). Negli incantesimi con tiro per colpire ogni tiro ha il suo «Critico» e «Triplo», coi numeri accanto.
   - Si uniscono i tag che il testo lega con «damage and / plus» (Respiro Elementale, acqua e legno).
   - Le parti di uno stesso tag con lo stesso numero non si perdono più («20 fuoco + 20 acido» di Fumarola Arcobaleno).
   - I valori «Heightened (Nth)» sostituiscono quelli base solo dal rango N (Raggio Cromatico 6°, Corpo Fiammeggiante 9°); prima si sommavano ai base.
   - Le cure del testo non prendono bonus ai danni; i bonus alla guarigione e Potenza Stregonesca valgono anche per loro.
   - I tiri dal testo ora portano il tipo di danno.
3. **Guarire Cavalcatura** (`buildSpellRollData.ts`): terzo pulsante «Guarigione (cavalcatura)» in Imposizione delle Mani, 10 PF per rango, registro «Guarigione: Imposizione delle Mani (cavalcatura)». Player Core 2, riga 6035 del txt: «instead of the normal amount, the spell restores 10 Hit Points, plus 10 for each heightened rank». Pulsante e non interruttore: la cavalcatura è il bersaglio di quel lancio.
4. **Cella** (`SpellRow.tsx`, `SpellsPanel.spellDamageDisplay`): Sanguisuga Divina, Gioia del Rovistatore, Aura della Fiamma Vigile e Faro Vitale mostrano la formula (Faro: «4d10 / 4d8 / 4d6 / 4d4»).
5. **Audit** (`k9Spells.audit.test.ts`, `k10Lib.ts`): la parola del pulsante di guarigione viene dai dizionari.

**Revisione della #631, M1 (media), corretta:** in italiano k9 saltava i pulsanti di guarigione. Ora «finestra↔tiro» e «titolo↔tiro (con spunte)» valgono anche per loro, e «riga↔finestra» confronta il ramo della cella del pulsante (`damageCellBranch` in `k9ParityLib.ts`: prima del «·» per la guarigione, dopo per il danno, cella intera se il ramo è uno). Test nuovo in `k9ParityLib.audit.test.ts`. Il conteggio dei controlli «incantesimi:danno …» dopo il fix **non è ancora misurato**: aspetta il turno del PC. Riferimento (lancio di k9 del 2026-12-08 alle 13:22, col codice della #629, che in italiano non escludeva le guarigioni): riga↔finestra 55, finestra↔tiro 55, titolo↔tiro (con spunte) 17; confronti totali 306. `tsc -b` non è stato ripetuto dopo il fix.

Il +2 alla CA di Imposizione delle Mani resta descrittivo.

## Scansione

Tutti gli incantesimi senza danno nel dato con almeno un tiro nel testo (97): stampati i tiri di ognuno e riletti. Quelli che prima uscivano come somma erano 45; ora sono pulsanti separati (esiti, colori, stadi, scelte di evocazione). I più lunghi: Esercito Empio 16 pulsanti, Evoca Araldo Elementale 11, Kaiju Incarnato 11. `spellDescriptionRank.test.ts` controlla che nessun riferimento resti nel tiro.

## Attese cambiate

`spellDescriptionDamage.test.ts` fissava «più danni uniti con +»: è il contrario del punto 2, quindi l'attesa è cambiata (ora due tiri). `GlobalDiceDisplay.spellTitle.test.ts`: il conteggio dei titoli sale da 3 a 6 per i pulsanti nuovi.

## Comandi eseguiti (con risultato)

- Test dell'area (101 file, `maxForks=2`): 2 rossi (controlli che leggono il codice della finestra), corretti; poi verdi i file toccati.
- `npx tsc -b`: pulito. `eslint` sui file toccati: 0 errori (3 avvisi preesistenti).
- PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/631
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`), dopo l'unione della base: VERDE (24 file, `tsc -b` 0 errori, eslint 0 problemi su 18 file, 50 file di test verdi, fixture QA verdi).
- Fix M1: il solo test nuovo di `k9ParityLib.audit.test.ts` (filtro `-t`, `maxForks=2`): verde; `eslint` sui tre file di audit toccati: pulito. `check:delegato` non ripetuto dopo il fix.
- Turno del PC, dopo l'unione della base (`14bd89ca2`), uno alla volta:
  - `k9Spells`: verde, 0 rilievi. Controlli prima → dopo: riga↔finestra 55 → 55, finestra↔tiro 55 → 55, titolo↔tiro (con spunte) 17 → 17, totale 306 → 306.
  - `k10Matrix`: verde. `situationalToggleCoverage`: verde.
  - `tipiDanno`: rosso al primo lancio (4 voci in `spellDescriptionDamage.ts#rollOfTag`: l'elenco delle categorie di un tag che non sono il tipo del danno). Aggiunta l'eccezione in `tipiDanno.known.ts` («non offre scelte»); poi verde.
- test:guardie: esito verde (82 + 12 + 2 file, 685 s).
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`), ripetuto in questo turno: VERDE (29 file, `tsc -b` 0 errori, eslint 0 problemi su 21 file, 50 file di test verdi). Vale anche per i fix M1 e nota di Faro Vitale, per cui sotto era segnato «non ripetuti».

## Test visti rossi prima del fix

- Nota di Faro Vitale: «sta su una riga intera della griglia dei pulsanti» (`GlobalDiceDisplay.tiriDalTesto.dom.test.tsx`), rosso prima del fix; poi il file è verde (23 test). `eslint` sui due `.tsx`: 0 errori (3 avvisi preesistenti). `tsc -b` e `check:delegato` non ripetuti dopo questo fix.

Per gli altri punti, nessuno: i test nuovi sono scritti dopo il codice. Che il comportamento vecchio fosse sbagliato lo mostra la stampa dei tiri fatta prima delle modifiche (45 incantesimi con la somma) e l'attesa cambiata in `spellDescriptionDamage.test.ts`.

## Checklist

1. Test rosso prima del fix: solo per la nota di Faro Vitale; **no** per il resto.
2. Stringhe in entrambe le lingue: sì, una chiave nuova (`spell.healingMountTarget`).
3. Nomi inglesi nell'interfaccia italiana: nessuno nuovo.
4. Slug e `_id`: `hasHealMount` accetta entrambi (funzione esistente).
5. Livello: sì (Guarire Cavalcatura sotto l'8° non c'è; 8° e 14°; Forma Donatrice di Vita 11° e 13°).
6. Righe inerti nel pannello situazionale: n.a.; aggiornata la voce `heal-mount` dell'audit degli interruttori.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: stessi componenti, non provati nel browser.
9. Doppia applicazione: i buff ai danni entrano una volta per tiro (test su Forma Donatrice di Vita).
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: sì (Guarire Cavalcatura).
12. Advisor: consultato.
13. Estensione ad altri oggetti: sì, danni solo testuali da oggetto.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: finestra, cella di riga, dettaglio, browser incantesimi, innati, oggetti, bastoni.
16. Collisioni e doppioni: i tiri identici contano una volta.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola in `components.css`, accanto a `.weapon-actions-grid`, perché è lì la griglia.
- Elemento toccato: `:where(.weapon-actions-grid) > .healing-steps-note` (finestra dei dadi, solo Faro Vitale). La regola a 2 colonne su telefono non la tocca: `1 / -1` copre tutte le colonne.

| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| nota di Faro Vitale | 145 px di larghezza, 4 righe (QA n267) | non misurato: nessun browser | accanto a «Guarigione 4» (QA n267) | non misurato: nessun browser |

**L'impaginazione delle finestre con molti pulsanti lunghi non è verificata.**

## Da ricontrollare nel browser

IT, a 1440 e a 375. Numeri e testi qui sotto sono letti dalle fixture con il pannello vero in test, non nel browser.

1. Fixture `TG2-tiri-dal-testo-L14` → Incantesimi → incantesimi di focalizzazione → «Raggio Cromatico», colonna «Azioni»: 12 pulsanti, a terne «Danno 30 fuoco / Critico 30 fuoco / Triplo (×3) 30 fuoco», poi 40 acido, 50 elettricità, 25 veleno. Nessun pulsante tagliato o sovrapposto.
2. Stessa fixture → «Forma Donatrice di Vita»: «Guarigione 7d8 vitalità» e «Danno 3d4+1 vitalità».
3. Stessa fixture → «Schiera Sacra» (7 pulsanti, «Guarigione 4d10+16») e «Esercito Empio» (16 pulsanti): si leggono tutti e la finestra scorre.
4. Stessa fixture → «Imposizione delle Mani»: «Danno», «Guarigione», «Guarigione (cavalcatura)»; il terzo dà 70, registro «Guarigione: Imposizione delle Mani (cavalcatura)».
5. Fixture `TG3-bacchetta-faro-vitale-L16` → Incantesimi → incantesimi innati → riga «Faro Vitale · Bacchetta Magica»: cella «4d10 / 4d8 / 4d6 / 4d4» con l'icona di vitalità, contenuta nella riga; «Lancia» apre la finestra con quattro pulsanti.
6. Stessa finestra di Faro Vitale, a 1440 e a 375: la nota («… Dopo la quarta l'incantesimo finisce.») è sotto i pulsanti, larga quanto la griglia e centrata; «Guarigione 4» è alto come gli altri pulsanti.

## Non verificato

- Nessuna prova nel browser.
- Suite completa, test isolati completi, build e audit completo: al coordinatore.
- **Preesistente, da assegnare:** i tiri a numero fisso con «Heightened (+N)» scritto a parole restano ai numeri base anche lanciati a rango più alto (per esempio Psychic Outburst e Respiro Elementale); ora ogni pulsante mostra quel numero. Corretti a parte solo i due di `SPELL_DESCRIPTION_DAMAGE_HEIGHTENING`.
- **Preesistente:** le celle degli incantesimi con soli danni testuali mostrano ancora «—» (il punto 4 riguardava le quattro cure).
- I pulsanti separati dicono numeri e tipo, non il nome dell'esito o del colore: quello si legge nella descrizione.

## Lezioni

Lezione nuova: test-tipi-lint — `check-delegato.mjs` ignora `--help` e lancia il controllo completo.

## Advisor

Dopo il primo commit: numeri anche su «Critico» e «Triplo», test sulla cella di focalizzazione, audit prima delle guardie, `check:delegato` sulla base #629.
