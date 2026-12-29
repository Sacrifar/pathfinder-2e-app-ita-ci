# QA verifica 1 — stringhe (2026-11-08)

Base: worktree `integrazione-fix`, branch `integrazione/fix-classi` + fix non committati. Dev server :5312, Playwright + Chromium, UI IT, solo lettura (nessuna modifica al codice). Desktop 1366x768 (tutte le voci) e passata mobile 375x812 (dump di scheda + tutti i tab dei 6 modali di classe; hscroll 375/375, 0 errori console). Script in `...\c5805b04-...\scratchpad\qa` (`s1,t1..t8`, output in `out/`).

## Tabella voce → esito

| Voce | Esito | Testo osservato |
|---|---|---|
| Deed Drifter "Finish the Job" | RISOLTO | "Deed Avanzato (Lv. 9): Finire il Lavoro — non ancora sbloccato" (desktop e mobile) |
| Spellshot Dedication prompt | RISOLTO | "DEDIZIONE DEL COLPO MAGICO — ABILITÀ ADDESTRATA (ARCANO È GIÀ ADDESTRATA DALLA TUA VIA)" (codice `featChoiceParsing.ts:396` resta EN ma la UI traduce). Vedi L-2 |
| Card piano Spellshot | RISOLTO | "DEDIZIONE DEL COLPO MAGICO — ADDESTRAMENTO ABILITÀ" |
| "(Off Guard)" Spec. critica Rogue | RISOLTO | "…[Solo sul colpo critico] (Impreparato)" (Avenger, Mastermind, Thief) |
| "Hai 1 talenti" | RISOLTO | "Hai 1 talento del Ladro" / "Hai 0 talenti del Ladro" |
| Sorgenti effetto Swashbuckler | NON RISOLTO | "(Stylish Combatant: Oggetto con tratto: Bravado, In un incontro di combattimento, Brio Continuo)": nome talento ancora EN e "Encounter" tradotto con la frase "In un incontro di combattimento" (vedi M-1) |
| Velocità Stylish Combatant (L11) | NON RISOLTO | Panache attivo: Velocità 35→45 ft (+10 reale), ma etichetta "Modificatore +20 Stato – Velocità (Stylish Combatant)" (prima +5, ora +20): ancora non coincide |
| Panache "+2 Circostanza – *" | RISOLTO | "+2 Circostanza – Tutte le abilità" |
| Nomi talenti Guardian piano vs modale | RISOLTO | Piano e tab Talenti: "Provocazione Schermante" e "Soccorso di Rappresaglia" |
| Testo Egida Intercetta l'Attacco | PARZIALE | "…subisci tu il danno al suo posto (vedi l'azione Intercettare l'Attacco)": rimando ok, ma nome azione diverso dalla riga ("Intercetta Attacco") — vedi L-3 |
| Riposo breve senza "Punti concentrazione 0/0" | RISOLTO | Rogue Thief L5: tab Riposo breve = solo Curare ferite, nessun Ricentrarsi/Punti concentrazione |
| "Bomb" Weapon Mastery | RISOLTO | Selettore: Asce, **Bombe**, Archi, Lotta, Randelli, Balestre, Dardi, Armi da Fuoco, Flagelli, Martelli, Coltelli, … |
| "Categoria simple / Gruppo knife" | RISOLTO | Dettaglio Pistola-Pugnale: "Categoria Marziale / Gruppo Armi da Fuoco" |
| "Concealable" | RISOLTO | Pistola da Cappotto: tratto "Occultabile" |
| "Fencer"→"Schermitore" | RISOLTO | Tab "Stile (Schermitore)", 14 occorrenze, nessun "Fencer" |
| "Double Slice Second" | RISOLTO | "Secondo attacco di Doppio Taglio" (vedi L-1 per la riga vicina) |
| Panache "*" | RISOLTO | vedi sopra; nessun "*" residuo nei modificatori |
| Chip Fighter Battlefield Surveyor | RISOLTO | "Osservatore del Campo di Battaglia" / "Privilegio di classe: Osservatore del Campo di Battaglia", nessun `classFeature:` |
| Filtri arma simple/martial/advanced | RISOLTO | Chip "Tutti / Semplice / Marziale / Avanzata"; righe "Semplice", "Marziale" |
| "Tessitore di Fili" | RISOLTO | Maiuscole corrette in titolo, tab e testata (desktop e mobile) |
| "Mente" vs "Mente Criminale" | RISOLTO | Mastermind: titolo, tab, testata e lista = "Mente Criminale"; "Mente Agile"/"Abilità aggiuntiva della Mente" sono altri termini |
| Deed Gunslinger | RISOLTO | Nomi IT (Nella Mischia, Finire il Lavoro…); prefisso "Deed" volutamente lasciato |
| "Raise Shield" | RISOLTO (con incoerenza) | Difesa: "⬆️ Alza lo Scudo"; tab Azioni: "Alzare uno Scudo" — nessun EN, ma due nomi diversi (L-4) |
| "Guardian's Armor" | RISOLTO | "Armatura del Guardiano" (card e Difesa) |

## Nuovi bug / residui

**M-1 (M)** Swashbuckler, sezione Effetti situazionali (Stylish Combatant): nome fonte "Stylish Combatant" in inglese e tratto "Encounter" reso come "In un incontro di combattimento" nella lista tratti (`selectorLabel.ts`/`buffDisplayName.ts`: usare "Incontro"). Stessa riga del bug Velocità.
**M-2 (M)** Etichetta "+20 Stato – Velocità" invece di +10 (valore reale 35→45 ft). Regressione di valore rispetto a "+5" nel report precedente.
**L-1 (L)** Fighter + Doppio Taglio: effetto "Modificatore -2 Senza tipo – Melee Strike Attack Roll (Doppio Taglio, dipende anche dal tiro)" — "Melee Strike Attack Roll" in inglese.
**L-2 (L)** Spellshot: "ABILITÀ ADDESTRATA (ARCANO È GIÀ ADDESTRATA…)" concordanza errata (Arcano/addestrata; usare "Arcana … addestrata"). Il prompt resta EN nel codice e dipende da una traduzione a valle.
**L-3 (L)** Egida: "Intercetta Attacco" (riga) vs "Intercettare l'Attacco" (rimando); scegliere un nome (es. "Intercetta l'Attacco").
**L-4 (L)** "Alza lo Scudo" (Difesa) vs "Alzare uno Scudo" (Azioni).
**L-5 (L)** Modale Rogue tab Talenti: "Nessun feat Rogue selezionato" (misto EN; atteso "Nessun talento del Ladro selezionato"). Fighter tab Panoramica: "Feat temporanei giornalieri" ("Talenti temporanei giornalieri").
**L-6 (L, già noto, layout)** Difesa Guardian: "Fisico6Armatura del Guardiano" — tipo e valore resistenza ancora senza spazio (lista B1.3).
Nessuna altra stringa EN/slug grezza trovata nei modali di Rogue, Fighter, Guardian, Gunslinger, Witch, Swashbuckler (desktop e 375); "Racket" e "Deed" restano prestiti voluti.

## Non provato
- Prompt Spellshot nel modale di scelta durante la selezione del talento (letta solo la card del piano e il codice).
- Effetti situazionali Swashbuckler/Rogue su mobile (testi verificati solo a desktop).
- Gunslinger Concealable verificato nel negozio armi (dettaglio Pistola da Cappotto), non su un'arma già nell'inventario.
- Riposo breve per Guardian/Fighter/Swashbuckler/Gunslinger (solo Rogue Thief); UI inglese; Esc sui modali.
