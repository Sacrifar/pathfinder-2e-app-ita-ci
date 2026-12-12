# QA nel browser del giro I, quarto giro (verifica finale, correzioni #219)

Base: `lavoro/migliorie-6` a f2feb1cb0, branch `claude/qa-giro-i-4`. Lingua IT. Viewport 1440x900 e 375x812.
Porte: Vite 5181 e 5182 riavviati sulla nuova base dopo aver rigenerato i dati (i miei vecchi Vite chiusi per PID). Playwright 1.64.1 fuori dal repo. Nessun login usato. I tipi di danno sono letti dall'`aria-label`. Personaggi: fixture del repo modificate in memoria (`qai4-…`, «QA-I4 …»), solo nei profili Playwright. Schermate fuori dal repo: `C:\Users\sacri\AppData\Local\Temp\claude\158789e88328ec52\ab4a9fa9-2d84-4729-9619-726571d01193\scratchpad\qa\shots` (`n18-*`, `n17-*`, `n21-*`, `n22-*`).

**Sintesi:** 9 controlli: **8 OK, 1 parziale** (riga 2c: «Effetto: Sulfur Bomb» ancora col nome inglese dell'oggetto-effetto). Nessun KO, nessun overflow orizzontale, nessun codice grezzo.

## Tabella dei controlli

| # | Controllo | 1440 | 375 | Passi e osservato | Gravità |
|---|---|---|---|---|---|
| 1a | Fuoco dell'Alchimista (Sfoglia) | OK | OK | «infligge 1d8 danni da fuoco, 1 danno persistente da fuoco e 1 danno da schizzo da fuoco». | – |
| 1b | 2 delle 18 frasi riscritte (Sfoglia) | OK | OK | Sangue della Mano Sinistra: «1d4 danni persistenti da veleno»; Lama Succhiasangue: «1d8 danni persistenti da sanguinamento aggiuntivi»; Spruzzo Acido: «danni persistenti da acido», «i danni persistenti aumentano a 2/3/4». Nella scheda la forma resta quella vista nel giro 3 (stesso testo). | – |
| 2a | Lama Succhiasangue: «Effetto: …» | OK | OK | «Effetto: Lama Succhiasangue», nessuna riga inglese. | – |
| 2b | Altri 3 con «Effetto:»/«Effetto dell'incantesimo:»/«Posizione» | OK | OK | Sangue della Mano Sinistra «Effetto: Sangue della Mano Sinistra»; Raggio di Gelo «Effetto dell'incantesimo: Raggio di Gelo»; Trottola Scatenata «Effetto della Trottola Scatenata»; Posizione del Drago/della Montagna/del Lupo con tratto «Posizione» in italiano. Il prefisso con i due punti «Posizione: …» non compare nei testi provati (solo il tratto). | – |
| 2c | Rimando a oggetto-effetto non tradotto | parziale | parziale | Bomba di Zolfo (Inferiore): «Effetto: Sulfur Bomb» (nome inglese). Previsto dal report del fix («dove il nome non ha traduzione resta inglese»), ma a vista è una riga inglese. | bassa |
| 3 | Persistente moltiplicato nel pannello dadi locale | OK | OK | Pistola con Proiettile Erosivo caricato: critico «(2d6 acido persistente) ×2 = 18» (375: «= 10»), triplo «(2d6 acido persistente) ×3 = 15» (375: «= 24»); aria-label «Danno persistente critico (×2) (2d6) ×2 acido - Proiettile Erosivo». Niente più «persistent acid». | – |
| 4a | Machinist «Ottieni i benefici di Alchimia Rapida» | OK | OK | Meccanico di Munizioni: «Ottieni i benefici di Alchimia Rapida, creando fino a 4 fi…» (nessun id, nessuna parola ripetuta). | – |
| 4b | Thrall e Runes: niente codici né paragrafi vuoti | OK | non provato | «Comandare uno Schiavo» (Necromante) e «Rune» (Runefabbro), dalla scheda, aprendo la voce: 0 paragrafi vuoti in fondo, nessun codice; la descrizione di «Rune» finisce con la frase sul livello (+4). A 375 non aperte (stesso componente). | – |
| 4c | «A Little Bird Told Me...» col nome in Sfoglia | OK | OK | Titolo «Me l'ha Detto un Uccellino...» (il nome non sparisce). | – |
| 5 | Non regressione (Colpi, incantesimi, situazionale, Sfoglia talenti) | OK | OK | Fixture Necromante L5 e Guerriero L12: tutte le tab della scheda a 1440 (10 tab) e a 375 (9–10 tab): 0 righe con codici (`@UUID`, `[[`, `undefined`, `NaN`…), 0 righe inglesi, `scrollWidth` = larghezza viewport. Sfoglia talenti (Sangue della Mano Sinistra, Meccanico di Munizioni, Posizioni): testi italiani. | – |

## Anomalie fuori lista

- **«Effetto: Sulfur Bomb»** (riga 2c): nome inglese del rimando dentro la Bomba di Zolfo. Bassa.
- Nelle schede di classe di Sfoglia («Caratteristiche di classe» di Necromante/Runefabbro) l'elenco ha una `<p>` vuota per ogni voce (17-19 a classe): non visibile e non legato al fix, ma è il motivo per cui il conteggio dei `<p>` vuoti non va letto lì (la descrizione delle voci sta nella scheda).
- Nessun'altra anomalia.

## Dati lasciati nel cloud e nel browser

Nessun dato nuovo nel cloud (nessun login). Restano quelli dei giri precedenti (sessione E86D9732, «QA-I Bacchette» account «Sacrifar», creatura «Pitborn Adept» bestiario «Fabio Gatti»). I personaggi `qai4-…` stanno solo nei profili Playwright. Due Vite (5181, 5182) in ascolto sulla nuova base.

## Cosa non è verificato

- «Rune»/«Comandare uno Schiavo» a 375 (non aperti).
- Il giro rapido di non regressione ha controllato testo, codici, inglese e overflow delle tab con due schede; non ho rilanciato i singoli tiri/toggle del pannello situazionale (provati nei giri 2-3b).
- Prefisso «Posizione:» con i due punti non incontrato.
- Nessuna prova su Safari/iOS (non richiesta).
