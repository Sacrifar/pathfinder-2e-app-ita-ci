# QA lotto L3 (verifica di #244: tratti degli oggetti e prerequisiti in italiano)

Base: `origin/lavoro/migliorie-6` a 4ef2a4f44. Branch `claude/qa-lotto-l3`. Porte 5181 (GM) e 5182 (giocatore), dati rigenerati, server riavviati. 1440 (pannello a 1024 di larghezza reale) e 375, lingua IT salvo la riga 5. Solo report: nessun fix al codice. Pannello del browser nascosto: tutto letto dal DOM.

## Tabella

| # | Riga | Esito | Larghezza | Testo esatto letto |
|---|---|---|---|---|
| 1a | Spellheart | OK | 1440 e 375 | Occhio Onniveggente: «Magico / Cuore incantato» |
| 1b | Catalizzatore | OK | 1440 e 375 | Crine d'Alicorno (Alicorn Hair): «Catalizzatore / Consumabile / Magico» |
| 1c | Snare | OK | 1440 e 375 | Trappola d'Allarme: «Uditivo / Consumabile / Meccanico / Trappola artigianale / Trappola» |
| 1d | Veleno da ferita | OK | 1440 e 375 | Olio degli Antipodi (Antipode Oil): «Alchemico / Consumabile / Da ferita / Veleno / Virulento». Black Lotus Extract è da contatto: «Da contatto / Veleno / Virulento» (non da ferita) |
| 1e | Grimorio | OK | 1440 e 375 | Libro Pop-up Meraviglioso: «Grimorio / Illusione / Magico» |
| 1f | Congegno | OK | 1440 e 375 | Piastre Ablative per Armatura (Superiore): «Consumabile / Congegno» |
| 2a | Razor Disc | OK | 1440 e 375 | Disco Affilato: «SCUDO / Integrato 1d6 S / Scudo da lancio 20» |
| 2b | Fortress Plate | OK | 1440 e 375 | Piastra della Fortezza: «ARMATURA / PESANTE / Baluardo / Trincerarsi a distanza / Ponderoso» |
| 2c | Salvo Shield | OK | 1440 e 375 | Scudo a Salva: «SCUDO / Deviante (fisico a distanza)» |
| 3a | Talento con «Debilitating Strike» | OK | 1440 e 375 | Debilitazioni Metodiche: «Prerequisiti: racket Mente Criminale; Colpo Debilitante» (anche Debilitazioni Precise: «racket Ladro; Colpo Debilitante») |
| 3b | Talento con «healing font» | OK | 1440 e 375 | Mani Guaritrici: «Prerequisiti: Fonte Curativa». Fonte Versatile: «Fonte Dannosa o Fonte Curativa; deity that allows clerics to have both fonts» (anomalia 1) |
| 3c | «trained in» / «expert in Fortitude saves» | OK | 1440 e 375 | Tolleranza al Dolore: «Prerequisiti: esperto nei tiri salvezza di Tempra»; Tempra Corazzata: «Dedizione del Guardiano; esperto nei tiri salvezza di Tempra»; Dedizione del Custode delle Anime: «addestrato in Occultismo o Religione; …» |
| 3d | Dedizione dell'Acrobata | OK | 1440 e 375 | Schivata Ritirata e Contorsionista: «Prerequisiti: Dedizione dell'Acrobata»; Bastone Prepotente: «Dedizione dell'Acrobata del Bastone» |
| 4 | «worships Pharasma or a psychopomp usher» tutto in inglese | OK | 1440 e 375 | Dedizione del Custode delle Anime: «Prerequisiti: addestrato in Occultismo o Religione; worships Pharasma or a psychopomp usher». La voce «worships…» è intera in inglese, non spezzata; l'altra voce dell'elenco è tradotta a parte (vedi anomalia 1) |
| 5a | EN: stessi tratti invariati | OK | 1440 | In English i tratti restano quelli di prima («spellheart», «catalyst», «snare», «injury», «grimoire», «gadget», «bulwark», «entrench-ranged», «ponderous»…) |
| 5b | EN: prerequisiti invariati | OK | 1440 | «mastermind racket; Debilitating Strike», «healing font», «expert in Fortitude saves», «Acrobat Dedication», «trained in Occultism or Religion; worships Pharasma or a psychopomp usher» |
| 5c | Scheda con equipaggiamento a 375 | OK per overflow, tratti non visti | 375 | Scheda `qa0k-q01`, tab Equipaggiamento, Attacco e Difesa: scrollWidth 375, nessun tratto inglese. Gli oggetti dell'elenco non sono in quel PG: i tratti nella scheda non sono stati confrontati |

## Anomalie fuori lista (una riga l'una, non indagate)
1. Fonte Versatile (Sfoglia → Talenti): prerequisito «Fonte Dannosa o Fonte Curativa; deity that allows clerics to have both fonts» — la seconda voce resta in inglese in una frase italiana (stessa cosa di «worships Pharasma…»: voce intera in inglese, ma accostata a voci tradotte).
2. Occhio Onniveggente (Sfoglia → Equipaggiamento): la descrizione è tutta in inglese («This glass eyeball is slightly uncanny due to…»).
3. In inglese, i tratti di scudi e armature compaiono con lo slug grezzo («integrated-1d6-s», «shield-throw-20», «entrench-ranged», «deflecting-physical-ranged»), minuscoli: non so se era già così prima di #244.

## Dati di prova (da cancellare)
Nessun dato nuovo creato in questo giro. Restano quelli dei giri K, L, L-2 (`qa0k-*`, `qa0l-*`, `qa0m-*`, il mostro «QA Goblin» e le righe nella sessione E86D9732; account giocatore `qa0k-mago`).

## Non verificato
- Tratti degli oggetti dentro la scheda di un personaggio che li possiede (solo overflow a 375).
- Nessun `check:delegato`, nessun test: solo QA nel browser.
