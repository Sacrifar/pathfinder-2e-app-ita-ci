# QA n264-W: ricontrollo nel browser dei fix uniti

Ramo `lavoro/migliorie-6`, punta `8d7ef78e0` (detached). Dev server sulla 5195, un Chromium (Playwright 1.64.1), PG seminati da `scripts/qa/fixtures/`, giro − / + di livello. Nessun login, nessun cloud. Solo report.

## Righe

Righe 1-12 = `fix-innati-8.md`; T1-T3 = `fix-testi-inglese.md`; S1-S2 = `fix-testi-sensi.md`; X = riga extra Strega.

| n. | fonte | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | fix-innati-8:1 (Zerk stadio 1) | OK | OK | OK | OK | 1440/375 | OK | +15 → +17, Occultismo +13, Cannocchiale +17, senza Zerk in inventario +17. La carta mostra «1 minuto rimasto» (= 10 round) |
| 2 | fix-innati-8:2 (danni con dipendenza) | OK | OK | OK | OK | 1440/375 | OK | tiro 1d4+6 → 1d4+6+2; attacco +16 invariato. La carta dell'arma resta «1d4+6» con la spunta sotto |
| 3 | fix-innati-8:3 (Zerk stadio 2) | OK | OK | OK | OK | 1440/375 | OK | carta stadio 1 sparisce, Prosciugato 1, PF 104 → 96, +15; tolta la carta, Prosciugato resta |
| 4 | fix-innati-8:4 (Assordato) | OK | OK | OK | OK | 1440/375 | OK | Percezione +13 senza spunte, Inganno +11; le 3 voci di Assordato sono per tratto uditivo / suono, nessuna per l'iniziativa; spuntando «coinvolge il suono» resta +13 (nessun doppio −2) |
| 5 | fix-innati-8:5 (Kholo Formica sul Mentire) | OK | OK | OK | OK | 1440/375 | OK | +11, il tiro d'iniziativa non nomina Kholo e la spunta resta; prova di Inganno «(+1 Kholo Formica)» |
| 6 | fix-innati-8:6 (Insect Form, Scorpione) | OK | OK | OK | OK | 1440/375 | OK | 2d4 con Forma Selvaggia (rango 6) o Incantesimo rango ≥ 5; a rango 3-4 1d4 (innalzamento). «Tiro del danno: Pungiglione (veleno persistente)» / «Damage Roll: Stinger (persistent poison)» |
| 7 | fix-innati-8:7 (I8a) | OK | OK | OK | OK | 1440/375 | OK | Percezione +11, Furtività +2 |
| 8 | fix-innati-8:8 (I8b) | OK | OK | OK | OK | 1440/375 | OK | Percezione +13, Furtività +3 |
| 9 | fix-innati-8:9 (I8c) | OK | OK | OK | OK | 1440/375 | OK | +12 / +1, duelli Inganno +1; nessuna voce di Innocuamente Carino o Occhio di Ozem |
| 10 | fix-innati-8:10 (I8d) | OK | OK | OK | OK | 1440/375 | OK | +21 / +18 / spuntato +21 / Percezione +21 |
| 11 | fix-innati-8:11 (Maschera di Razmiri) | OK | OK | OK | OK | 1440/375 | OK | aggiunta dall'inventario, indossata (desktop trascinando, mobile dal dettaglio) e investita; +11, il tiro d'iniziativa non la nomina, prova di Inganno «(+1 Maschera di Razmiri)» +11 |
| 12 | fix-innati-8:12 (Spiritello Kanchil L1) | OK | OK | OK | OK | 1440/375 | OK | Inganno +3, iniziativa duelli +4 senza spunte, Percezione +5 senza +1; spunta: prova «(+1 Spiritello Kanchil)», iniziativa senza. Etichetta IT con «To Avoid Danger»: vedi Fuori lista F1 |
| X | brief: `witch.ts:127` «60 ft» | OK | OK | OK | OK | 1440/375 | OK | a schermo in italiano solo metri: finestra della classe (Panoramica) «18 m»; `getClassFeatureDescriptionIt('Wilding Steward')` converte in «18 m»; riga «Patrono» del piano e sfoglia → Strega senza piedi. In inglese «60-foot» (atteso) |
| T1 | fix-testi-inglese:1 (sfoglia) | OK | OK | OK | OK | 1440/375 | OK | Amico del Mare «robusto», Visione dell'Anima e Sintonia di Rivethun «percezione degli spiriti», Megavolt «innovazione radicale/rivoluzionaria», Aspetto Ululante e Foresta Intricata «gruppo di armi rissa»; nessuna glossa inglese. EN invariato |
| T2 | fix-testi-inglese:2 (eidolon) | OK | OK | OK | OK | 1440/375 | OK | «Tratto attacco primario»: Disarmo, Non letale, Spinta, Sgambetto; EN Disarm, Nonlethal, Shove, Trip |
| T3 | fix-testi-inglese:3 (gruppo d'arma) | OK | OK | OK | OK | 1440/375 | OK | Addestramento Armi Avanzate (aggiunto al PG I7a in memoria) e Gruppo di armi di Maestria / Leggendarie: «Rissa» in IT, «Brawling» in EN |
| S1 | fix-testi-sensi:1 (oggetto personalizzato) | OK | OK | OK | OK | 1440/375 | OK | menu «Senso»: «Senso vitale» (con «Percezione tellurica»); EN «Lifesense» |
| S2 | fix-testi-sensi:2 (sfoglia) | OK | OK | OK | OK | 1440/375 | OK | Amuleto di Nosoi «senso vitale», Sintonia Geologica «percezione tellurica» |

**Totale: 18 righe, 18 OK, 0 KO, 0 NP.** Nessun overflow orizzontale nelle schermate controllate; in console nessun `error` né `pageerror` (solo i soliti avvisi di `gameRuleValidator` sulle competenze e il meta `apple-mobile-web-app-capable`).

## KO

Nessuno.

## Fuori lista

**F1, bassa: etichetta italiana di Kanchil con un pezzo in inglese.**
- Passi: PG Spiritello con retaggio Spiritello Kanchil, lingua IT, Difesa (o colonna destra) → «Modificatori opzionali per un tiro».
- Si legge: «+1 Circostanza – Inganno (Spiritello Kanchil; solo se: Azione: Mentire, Azione: Intuire le Intenzioni, To Avoid Danger)».
- Atteso: tutto in italiano («per evitare un pericolo») e senza la lettura «tutte insieme»: Mentire **o** Intuire le Intenzioni, più il pericolo. In inglese la voce ha la stessa lista a virgole.
- La condizione grezza è `to-avoid-danger` nella regola di `src/data/pf2e/heritages/sprite/kanchil.json`; la regola è poi divisa da `splitKanchilInitiative` (`src/data/errataSystem.ts:1792`). Probabilmente preesistente: non verificato sulla base.

**F2, bassa (solo aspetto): formula del danno con spunta nel titolo del tasto.**
- Passi: I7a, Zerk (Stadio 1), spunta della dipendenza, pannello dadi dell'attacco del Pugno.
- Si legge (titolo del tasto): «Tiro del danno: 1d4 + 6+2 contundente».
- Atteso: «1d4 + 8» oppure «1d4 + 6 + 2». Il tiro è giusto (+8).

## Fixture create

Nessun file nel repo. Solo nello scratchpad o in memoria:
- Spiritello Kanchil, Guerriero L1, Accolito: creato dall'interfaccia a 1440 IT e poi seminato nelle altre tre combinazioni (`C:\Users\sacri\AppData\Local\Temp\claude\s\309819406710\scratchpad\qa\kanchil.json`).
- `I7a-kholo-evaso-L8` + talento Advanced Weapon Training al livello 6 (riga T3).
- `D-strega-famiglio-L5` con patrono `wilding-steward` (riga X).

## Note sul metodo

- Riga 6: la ricetta non dice il rango. Il rango proposto nell'anteprima con fonte «Incantesimo» è 3 (1d4): il 2d4 vale con Forma Selvaggia o rango ≥ 5.
- Riga 11 a 375 il trascinamento non c'è: l'oggetto si indossa dal dettaglio, con la posizione di trasporto.
