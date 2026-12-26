# QA fix R1 (verifica di #256)

Base: `origin/lavoro/migliorie-6` a adcbe9ab6. Branch `claude/qa-fix-r1`. Porte 5181 (GM) e 5182 (giocatore), dati rigenerati (invariati), server riavviati (erano fermi). IT. 1440 (pannello a 1024 di larghezza reale) e 375. Solo report: nessun fix al codice. Pannello nascosto: tutto letto dal DOM. PG `qa0o-drago` (Mago L10 con Dragon Disciple Dedication e le cinque bacchette); la bacchetta della Raffica Cromatica, rotta nel giro precedente, è stata rimessa intera per questa prova.

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1 | Pannello situazionale senza «{item\|flags…chromaticBurst}» | OK | 1440 e 375 | A 1440 il pannello ha solo «+1 Circostanza – Tutti i tiri salvezza (Dedizione del Discepolo del Drago; …)»; la riga «Armatura Cromatica · spento» non c'è più. A 375 nessuna delle schede Difesa, Attacco, Incantesimi, Talenti, Azioni contiene «{item\|», «chromaticBurst» o «Armatura Cromatica · spento» |
| 2 | Immagini Frantumate, didascalia | OK | 1440 e 375 | «Immagine Speculare · Bacchetta delle Immagini Frantumate · 1/1 · Lancia · Danno della bacchetta quando il testo si applica: 5 tagliente» |
| 3 | Effluvio Caustico, 2 pulsanti | OK | 1440 e 375 | «Untuosità · Bacchetta dell'Effluvio Caustico · 9 m · 1/1 · Lancia · Danno della bacchetta quando il testo si applica: 1d6 acido · 1d6 acido persistente» (solo 2 pulsanti, con la stessa didascalia) |
| 4 | Dragon Disciple, voce situazionale | OK | 1440 e 375 | «+1 Circostanza – Tutti i tiri salvezza (Dedizione del Discepolo del Drago; solo se: contro il sonno, contro la paralisi)» |
| 5 | Raffica Cromatica, 7 pulsanti | OK | 1440 e 375 | «Armatura Cromatica · Bacchetta della Raffica Cromatica (Rango 4) · 1/1 · Lancia · Esplosione dell'Armatura Cromatica: 4d6 fuoco, 4d6 acido, 4d6 elettricità, 4d6 veleno, 4d6 sonoro, 4d6 mentale, 4d6 forza». Nessun overflow orizzontale a 1440 né a 375 (scrollWidth 1024 e 375) |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Immagini Frantumate: il pulsante «5 tagliente» resta senza dado (solo «5»), anche con la nuova didascalia: non so se è voluto (danno fisso «5 slashing» del testo).

## Dati di prova (da cancellare)
Nessun dato nuovo. Restano `qa0o-*`, `qa0n-scorpione` e quelli dei giri K, L, L-2, L3 (`qa0k-*`, `qa0l-*`, `qa0m-*`, il mostro «QA Goblin» e le righe nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Lato giocatore (5182) non usato. Tiri dei dadi non provati.
- Nessun `check:delegato`, nessun test: solo QA nel browser.
