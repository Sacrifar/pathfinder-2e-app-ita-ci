# QA lotto L4 (verifica di #247: prerequisiti dei talenti in italiano)

Base: `origin/lavoro/migliorie-6` a 19fdca603. Branch `claude/qa-lotto-l4`. Porte 5181 (GM) e 5182 (giocatore), dati rigenerati, server riavviati (erano fermi). Sfoglia → Talenti, IT a 1440 (pannello a 1024 di larghezza reale) e 375 (scrollWidth 375, nessun overflow). Solo report: nessun fix al codice. Pannello nascosto: tutto letto dal DOM.

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1 | «passed the Hellknight Test» | OK, con 1 residuo | 1440 e 375 | Favore dei Cavalieri Infernali: «Dedizione del Cavaliere Infernale; aver superato la Prova dei Cavalieri Infernali; trained in Hellknight plate». Anche Favore del Signifer: «…aver superato la Prova dei Cavalieri Infernali; trained in Hellknight breastplate; Hai un privilegio di classe da incantatore.». Cavaliere Errante: «…Hai rifiutato di sostenere la Prova dei Cavalieri Infernali o l'hai fallita.» (anomalia 1) |
| 2 | «warden spells» | OK | 1440 e 375 | Pelle Magica: «un compagno animale; incantesimi del Custode». Anche Salto Trappola, Condotto Naturale, Giudizio del Giustiziere |
| 3 | «champion's aura» | OK | 1440 e 375 | Aura di Coraggio: «aura del Campione; sacro». Espandere l'Aura: «aura del Campione» |
| 4 | «exactly one kinetic element» | OK | 1440 e 375 | Contro Elemento: «esattamente un elemento cinetico». Apoteosi Elementale: «Portale Nutriente; esattamente un elemento cinetico» |
| 5 | Vocazioni | OK | 1440 e 375 | Leggere il Vento: «Vocazione del Cacciatore». Rimprovero Tagliente: «Demagogue's Calling or Thespian's Calling» (intero in inglese, come previsto) |
| 6 | Creature mannare | OK, con 1 residuo | 1440 e 375 | Attacco di Branco: «Dedizione della Creatura Mutaforma; lupo mannaro». Anche «orso mannaro», «pipistrello mannaro», «ratto mannaro», «alce mannaro». Resilienza Bestiale: «…; beastkin» in inglese (anomalia 2) |
| 7 | «ability to cast mage hand» | OK | 1440 e 375 | Mano Agile e Spinta Potente: «Dedizione del Truffatore Magico; capacità di lanciare Mano Telecinetica» |
| 8 | Cause paladin/redeemer/liberator | OK | 1440 e 375 | Giuramento Vendicativo: «causa della Giustizia». Dubbio Duraturo: «causa della Redenzione». Passo Liberatorio: «causa della Liberazione» |
| 9 | Compagno scorpione, attacco | OK | 1440 | PG seminato `qa0n-scorpione` (compagno scorpione), tab Compagni: «Pungiglione [1]» e «Chela [1] +7 • 1d6+3 • Agile». Nessuna «Pinza». Non provato a 375; non provato in Sfoglia (non c'è una categoria compagni) |
| 10a | EN: prerequisiti invariati | OK | 1440 | «passed the Hellknight Test», «warden spells», «champion's aura», «exactly one kinetic element», «Hunter's Calling», «Demagogue's Calling or Thespian's Calling», «werewolf», «weremoose», «ability to cast mage hand», «paladin cause», «redeemer cause», «liberator cause» |
| 10b | Nessun prerequisito tradotto a metà | 2 residui | 1440 e 375 | Vedi anomalie 1 e 2 |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Favore dei Cavalieri Infernali e Favore del Signifer: «trained in Hellknight plate» / «trained in Hellknight breastplate» restano in inglese accanto a voci tradotte (prerequisito tradotto a metà).
2. Resilienza Bestiale (Creatura Mutaforma): «beastkin» in inglese accanto a «Dedizione della Creatura Mutaforma».
3. Vengono dalla riga 1 anche voci con maiuscola iniziale «Hai un privilegio di classe da incantatore.» e «Hai rifiutato…» (con punto finale) in mezzo a voci minuscole senza punto: formato diverso dalle altre voci.

## Dati di prova (da cancellare)
Nuovo: personaggio `qa0n-scorpione` («QA-N Scorpione») nel localStorage dell'account GM (5181), non cloud. Restano quelli dei giri K, L, L-2, L3 (`qa0k-*`, `qa0l-*`, `qa0m-*`, il mostro «QA Goblin» e le righe nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Scorpione a 375 e in Sfoglia; il lato giocatore (5182) non è stato usato.
- Nessun `check:delegato`, nessun test: solo QA nel browser.
