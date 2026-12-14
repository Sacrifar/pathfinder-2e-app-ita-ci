# QA bombe (verifica di #260)

Base: `origin/lavoro/migliorie-6` a 7fa05cc4c (contiene #260). Branch `claude/qa-bombe`. Server 5181 e 5182 riavviati dopo il checkout, dati rigenerati (invariati). IT. 1440 = emulazione 1024 di larghezza; 375 = emulazione mobile. Solo report: nessun fix al codice. Pannello nascosto, tutto letto dal DOM.

PG seminati nel localStorage del GM (5181): `qa0q-nonalch` (Q22a, ratfolk L5 non Alchimista, con Spada Lunga, Fuoco dell'Alchimista (Inferiore) e Fiala di Acido (Inferiore), impugnati) e `qa0p-alchimista` (Alchimista L12 con Artokus's Fire e Fuoco dell'Alchimista (Moderato) impugnato). Nel gioco la «Fiaschetta d'Acido» si chiama «Fiala di Acido».

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto (aria-label dei pulsanti sulla carta del Colpo) |
|---|---|---|---|---|
| 1 | Non Alchimista, Fuoco dell'Alchimista (Inferiore) | OK | 1440 e 375 | «Danno persistente 1 fuoco», «Danno persistente critico (×2) (1) ×2 fuoco», «Danno persistente triplo (×3) (1) ×3 fuoco», «Danno da schizzo 1 fuoco» (uno solo, senza ×2). Nessun pulsante di Artokus. Riga «DANNI: 1d8» |
| 2 | Stesso PG, Fiala di Acido (Inferiore) | OK | 1440 e 375 | «Danno persistente 1d6 acido», «Danno persistente critico (×2) (1d6) ×2 acido», «Danno persistente triplo (×3) (1d6) ×3 acido», «Danno da schizzo 1 acido». Riga «DANNI: 1» |
| 3a | Alchimista + Artokus's Fire + Fuoco (Moderato), persistente | OK | 1440 e 375 | Base: «Danno persistente 2 fuoco», «critico (×2) (2) ×2 fuoco», «triplo (×3) (2) ×3 fuoco». Alternativi di Artokus: «Danno persistente 1d4+2 fuoco», «critico (×2) (1d4+2) ×2 fuoco», «triplo (×3) (1d4+2) ×3 fuoco» (etichetta «Fuoco di Artokus (+1d4 fuoco persistente, con quello della bomba)») |
| 3b | Schizzo uguale al riquadro Bombe del modale | DIFFERENTE | 1440 | Carta del Colpo: «Danno da schizzo 2 fuoco» (valore proprio della bomba Moderata). Modale «Gestione Alchimista → Bombe alchemiche»: «Danni: 3d6 · Schizzo: 3 (1,5 m) · Gittata: 9 m». Il codice (`getBombSplashDamage`) usa per la carta lo schizzo dell'oggetto (Moderato 2) e per il riquadro il valore del livello (L12: 3): non sono uguali; non so se è voluto |
| 4 | Spada normale | OK | 1440 e 375 | Spada Lunga, Pugno e Fauci: nessun pulsante `damage-btn` extra (nessun persistente, nessuno schizzo) |

Nessun overflow orizzontale (scrollWidth 1024 e 375).

## Anomalie fuori lista (una riga l'una, non indagate)
1. Il pulsante del danno diretto della bomba (1d8 / 2d8) resta senza pulsante proprio sulla carta: «DANNI: 1d8» è solo testo (già segnalato nel lotto R3).
2. Il riquadro Bombe del modale non dipende dall'oggetto in mano: mostra «3d6 / Schizzo 3» per l'Alchimista L12 con qualsiasi bomba.

## Dati di prova (da cancellare)
Nuovi (localStorage GM, 5181): `qa0q-nonalch`; `qa0p-alchimista` modificato (Fuoco Inferiore tolto, Moderato aggiunto). Restano quelli dei giri K, L, L-2, L3, L4, R1, R2, R3 (`qa0k-*`, `qa0l-*`, `qa0m-*`, `qa0n-*`, `qa0o-*`, `qa0p-*`, il mostro «QA Goblin», tiri nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Tiro effettivo dei pulsanti (dadi 3D non visibili nel pannello nascosto). Lato giocatore (5182) non usato. Nessun `check:delegato`, nessun test.
