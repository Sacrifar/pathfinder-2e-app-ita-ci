# QA giro L-3 (verifica di #239 testi e #240 danni, con login)

Base: `origin/lavoro/migliorie-6` a 78118c3f0. Branch `claude/qa-giro-l3`. Porte 5181 (GM) e 5182 (giocatore), dati rigenerati, server riavviati. 1440 (pannello a 1024 di larghezza reale) e 375, lingua IT salvo la riga 7. Solo report: nessun fix al codice. Pannello del browser nascosto: tutto letto dal DOM.

## Tabella

| # | Riga | Esito | Larghezza | Note |
|---|---|---|---|---|
| 1 | Magus, tab Azioni: «Cascata di Ricarica» | OK | 1440 e 375 | `qa0l-magus`: la voce è «Cascata di Ricarica», nessun «Reloading Cascade»; nessun overflow (scrollWidth 375) |
| 2 | Sfoglia → Talenti → «Colpo Magico Devastante»: prerequisiti | OK | 1440 e 375 | Testo esatto: «Prerequisiti: studio ibrido Ferro Inesorabile; Colpo Magico» |
| 3 | Mutageno Applereed (Inferiore): tratti | OK | 1440 e 375 | «Alchemico / Consumabile / Elisir / Mutageno / Polimorfismo» |
| 4 | Grilletto d'Alicorno, attivazione | OK | 1440 e 375 | «subiscono 6d6 danni da fuoco e devono tentare un tiro salvezza di Tempra» (tipo non ripetuto) |
| 5 | Mani della Marea | OK | 1440 e 375 | «subisce 1d8 danni contundenti con un tiro salvezza di Riflessi» |
| 6 | Azione con acido immediato + persistente | OK | 1440 e 375 | Sfoglia → Azioni → «Sbarramento Acre»: «…d6 danni da acido e 2d6 danni persistenti da acido con un tiro salvezza di Riflessi…» («persistenti» presente). Vedi anomalia 1 |
| 7a | Non regressione IT: incantesimo con un solo danno | OK | 1440 | Palla di Fuoco in Sfoglia: «infliggendo 6d6 danni da fuoco»; «Intensificato (+1) I danni aumentano di 2d6» |
| 7b | Non regressione: arma con danni perforanti nella scheda | OK (testo), tiro non provato | 1440 | Ranger `qa0fg002…` (Arco Corto): carta «1d6+2» con icona «perforante» (aria-label). Il tiro del danno non l'ho aperto: i dadi 3D non atterrano nel pannello nascosto |
| 7c | Non regressione EN: più danni | OK | 1440 | Lingua cambiata in English: Pest Swarm «2d8 piercing + 2d4 slashing damage»; Unholy Army «4d8 slashing + 3d6 fire» e «4d10 piercing + 2d6 spirit damage» (per la richiesta «+ mental» il Holy Host dà «4d6 mental damage» da solo, il caso con «+ mental» non è comparso) |
| 7d | Non regressione EN: un solo danno | OK | 1440 | Fireball: «dealing 6d6 fire damage. Heightened (+1) The damage increases by 2d6.» |
| 7e | Parser diretto (`parsePF2EAnnotations`) | OK | – | `@Damage[2d6[fire],1d6[mental]]` → EN «2d6 fire + 1d6 mental», IT «2d6 fuoco + 1d6 mentale»; `@Damage[6d6[fire]]` → «6d6 fire» / «6d6 fuoco»; `@Damage[1d8[piercing]]` → «1d8 piercing» / «1d8 perforante» |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Sfoglia → Azioni → Sbarramento Acre: il testo italiano contiene la formula grezza «(7 se il tuo livello è 18 o superiore, altrimenti (6 se il tuo livello è 15 o superiore, altrimenti 5))d6 danni da acido» al posto del numero di dadi.
2. In inglese, il danno persistente nel testo esce «2d6 persistent, fire damage» (Holy Host): virgola tra «persistent» e il tipo; non l'ho confrontato con la versione prima di #240.
3. Nella riga 7c non ho trovato una descrizione EN con «+ mental» ricavata dalla UI; il caso è coperto dal solo test del parser (7e).

## Dati di prova (da cancellare)
Nessun dato nuovo creato in questo giro. Restano quelli dei giri K, L e L-2 (`qa0k-*`, `qa0l-*`, `qa0m-*`, il mostro «QA Goblin» e le righe nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Tiro dei danni dell'arma (dadi non visibili nel pannello nascosto).
- Caso EN «X fire + Y mental» nelle descrizioni della UI.
- Nessun `check:delegato`, nessun test: solo QA nel browser.
