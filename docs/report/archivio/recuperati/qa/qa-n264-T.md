# QA n264-T: ricontrollo nel browser

Punta `8d7ef78e0` (lavoro/migliorie-6). Porta 5192, Chromium headless (Playwright 1.64.1), viewport 1440×900 e 375×812, IT ed EN.

**Totale: 19 righe, 18 OK, 1 KO (bassa); fuori lista 0 alte, 1 media (FL-3), 2 basse.**

| n. | fonte (report:riga) | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | stampa-seguiti:17 (Ombra, Tessuto Solare) | OK | OK | OK | OK | 1440 e 375 (foglio di stampa unico) | OK | Furtività +2→+3, Percezione +16→+17; stessi numeri in stampa |
| 2 | stampa-seguiti:18 (Scivolosità) | OK | OK | OK | OK | 1440 e 375 | OK | Spunta nel pannello situazionale (non nella finestra dadi) con «Fuggire o Infilarsi»; spenta tiro +4, accesa +5; scheda resta +4 |
| 3 | stampa-seguiti:19 (Antimagia) | OK | OK | OK | OK | 1440 e 375 | OK | Spunta «+1 Stato – Tutti i tiri salvezza»; Volontà +14→+15 |
| 4 | stampa-seguiti:20 (Resistente all'Energia, Freddo) | OK | OK | OK | OK | 1440 e 375 | OK | «Resistente all'Energia: tipo di danno»; Freddo 5 |
| 5 | stampa-seguiti:21 (Autosigillante) | OK | OK | OK | OK | 1440 e 375 (stampa unica) | OK | «Ambientale 10 situazionale»; in stampa «Ambientale 10 (situazionale)» |
| 6 | stampa-seguiti:22 (Estinzione, CD 12) | KO | OK | KO | OK | 1440 e 375 | KO | CD 12 giusta; in italiano la fonte è «[Quenching]» invece di «[Estinzione]» (KO-1) |
| 7 | stampa-seguiti:23 (Fortificazione) | OK | OK | OK | OK | 1440 e 375 | OK | For +4→+5 (Str +4→+5); Ingombro 5 in finestra e 5/10 in inventario |
| 8 | stampa-seguiti:24 (menu energia a 375) | OK | OK | OK | OK | 1440 e 375 | OK | A 375 menu largo 313 px, alto 44, nessun overflow |
| 9 | scostamenti:1 (Skysunder) | OK | OK | OK | OK | 1440 e 375 | OK | Spenta 2d4+2, nessun letale; accesa «Letale d4» e «+1d4 Spaccacielo»; dopo l'attacco 2d4+2+1d4 e la spunta si spegne; con la spunta a mano il dado non raddoppia. Vedi FL-1 |
| 10 | scostamenti:2 (Colpo Preciso senza panache) | OK | OK | OK | OK | 1440 e 375 | OK | Spadaccino 1°, Fioretto/Rapier senza panache: «1d6 perforante +2 precisione»; critico +4 |
| 11 | scostamenti:3 (Mighty Bulwark + copertura) | OK | OK | OK | OK | 1440 e 375 | OK | Guardiano 19°: Riflessi +27 (Baluardo +4), Copertura spuntata +29; CA 43→45 |
| 12 | scostamenti:4 (copertura da prono) | OK | OK | OK | OK | 1440 e 375 | OK | CA 27 con l'effetto, 31 con «Contro attacchi a distanza», 27 spenta |
| 13 | pf-temporanei:1 (Intensificare, arma) | OK | OK | OK | OK | 1440 e 375 | OK | Taumaturgo 9°, arma + incensiere, Fioretto: attacco +17 → +19 con la spunta; «Inizio turno» → spunta spenta, +17 |
| 14 | pf-temporanei:2 (incensiere) | OK | OK | OK | OK | 1440 e 375 | OK | Spunta spenta: nessun pulsante persistente; accesa: «Danno persistente 1d6» veleno. Sul critico l'app mostra e tira «(1d6) ×2» (raddoppia il risultato) invece di «2d6»: è il modo di tutti i critici persistenti dell'app |
| 15 | pf-temporanei:3 (lanterna) | OK | OK | OK | OK | 1440 e 375 | OK | Percezione +17 (aura spenta, nessuna riga «lanterna») → +18 (aura) → +19 (Intensificare); sotto la riga dell'aura solo il +1. Vedi FL-2 e FL-3 |
| 16 | pf-temporanei:4 (finestra Taumaturgo, aspetto) | OK | OK | OK | OK | 1440 e 375 | OK | Taumaturgo 9° e 17°, 4 schede ciascuno: nessun elemento con le classi tolte, niente sbordo, aspetto ordinato |
| 17 | pf-temporanei:5 (Bravata Vivace) | OK | OK | OK | OK | 1440 e 375 | OK | Spadaccino 16° + talento: tasto «+20 PF temp.», PF temporanei 20; «Inizio turno» → 0 |
| 18 | pf-temporanei:8 (riposo lungo) | OK | OK | OK | OK | 1440 e 375 | OK | Falsa Vitalità (10 PF temp.) e Pisolino da Gatto/Cat Nap (16): dopo «Riposo lungo» effetto tolto e PF temporanei 0 |
| 19 | pf-temporanei:9 (Furia + Trasformazione in Drago) | OK | OK | OK | OK | 1440 e 375 | OK | Barbaro 16° con Falsa Vitalità di rango 7 (25 PF temp.): in Furia e nella forma restano 25; la scheda Forma dice «10 concessi · attuali 25», niente somma |

## KO

**KO-1 (bassa), riga 6.** In italiano la carta «Danni Persistenti» nomina la runa in inglese.
- Passi: Guerriero con Cotta di Maglia +3 → finestra armatura → runa «Estinzione» → «Salva senza pagare» → +Condiz. → «Danni Persistenti» → «Aggiungi condizione».
- Atteso: «acido CD 12 (CD 7 con aiuto) [Estinzione]; fuoco CD 12 (CD 7 con aiuto) [Estinzione]».
- Osservato (1440 e 375): «… [Quenching]; … [Quenching]».
- File: `src/utils/ruleSourceName.ts:22` (`case 'item'` cerca l'id tra oggetti e armi; l'id della runa è `<armatura>#rune:quenching`, `src/utils/activeRules.ts:596`), usato da `src/components/desktop/ActiveConditions.tsx:373`.

## Fuori lista

- **FL-1 (bassa)** — Spaccacielo (Skysunder), riga «Retribuzione Divina»/"Divine Retribution" accesa: premendo «Tiro del danno» senza aver prima tirato l'attacco, l'attivazione si consuma (la riga si spegne) e il +1d4 Spaccacielo non entra nel danno se non lo si spunta a mano. Passi: PG con Spaccacielo → accendi la riga → premi subito il danno. Atteso: l'attivazione resta fino al danno che la usa davvero, o il +1d4 è già incluso. Visto a 1440 IT; è il comportamento comune degli interruttori monouso (`src/utils/strikeTraitToggles.ts`, voce `divine-retribution`, `singleUse: true`).

- **FL-2 (bassa)** — Taumaturgo con lanterna, «Modificatori opzionali per un tiro»: la condizione scritta è «solo se: Equipped e Azione: Ricordare Conoscenza»: in italiano resta la parola inglese «Equipped», e in inglese non dice cosa va impugnato. Passi: Taumaturgo 9° con lanterna → spunta «Impugni un implemento» → pannello situazionale. Atteso: condizione tutta in italiano con il nome dell'implemento. Viene da `src/utils/rollAtomLabel.ts:172-174` (l'atomo `implement:lantern:equipped` prende l'ultimo pezzo).

- **FL-3 (media)** — Stesso pannello: la riga «+2 Stato – Tutte le abilità (Intensificare la Vulnerabilità)» compare, ad aura accesa, anche con la spunta di Intensificare **spenta**, e si applica al tiro: Arcano +11 → +13 (il giusto, con la sola aura, è +12). Passi: Taumaturgo 9° con lanterna → «Impugni un implemento» + «Nell'aura della tua lanterna» → arma la riga «+2» in «Modificatori opzionali per un tiro» → tira Arcano. Atteso: riga assente finché Intensificare è spenta. Allo stesso modo «+1 … (Beneficio Iniziato (Lanterna))» è offerta anche ad aura spenta (vista nell'elenco, non tirata). La condizione scritta non nomina né aura né Intensificare. Elenco visto in tutte e 4 le combinazioni, tiro fatto a 1440 IT; armando +1 e +2 insieme resta +13 (non si sommano, giusto). La riga +2 è quella del collegamento di Intensificare (commit `4052dca31`/`3b6923f53`), la +1 c'era già prima.

## Fixture create

Solo nel `localStorage` del mio Chromium: nessun file nel repo. Basi prese da `scripts/qa/fixtures/`, variate al volo.
- `O3S3-guerriero-rune-armatura-scudo-L8` con Cotta di Maglia +3 (righe 1-6, 8), con Armatura a Piastre +3 (riga 7), con Spaccacielo impugnato (riga 9), senza varianti (riga 12).
- `QLV-10-spadaccino-L1` (riga 10); `QLV-07-guardiano-L19` + talento Mighty Bulwark (riga 11).
- `TOM1-taumaturgo-tomo-L5` portato al 9°, implementi arma + incensiere (righe 13-14) o lanterna + incensiere (riga 15), Fioretto impugnato; lanterna + arma e `SC7-taumaturgo-scudo-paragone-L17` (riga 16).
- `Q19a-spadaccino-panache-L16` + talento Vivacious Bravado (riga 17); senza varianti (riga 18).
- `FT8-barbaro-drago-dragon-transformation-L18` portato al 16° (riga 19).

## Note sul metodo

- Sessione GM finta (`scripts/qa/sessione-finta.mjs`), niente login e niente cloud: «Inizio turno» (righe 13 e 17) è il passaggio di turno fatto dal GM finto. Il blocco dei nomi esterni nel browser lascia passare solo localhost e Google Fonts.
- Riga 2: la spunta della Scivolosità sta nel pannello situazionale, non nella finestra dei dadi.
- Riga 6: la condizione «Danni Persistenti» non fa scegliere il tipo di danno; la carta elenca acido e fuoco.
- Riga 19: «l'effetto da 25 PF temporanei» è Falsa Vitalità di rango 7.
