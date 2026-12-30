# Testi creature 5b (Season of Ghosts, livello 13)

## Esito
Sotto-lotto 5b chiuso: 294 descrizioni (n5b-01 86, n5b-02 105, n5b-03 73, n5b-04 30) e 4 testi di capacità (Shoony Pagaiatore, Indole Soppressa, Indole Svanita, Balzo e Spinta). «b» aggiunta a `chiusi` in `lotto-5.json`. Branch `claude/testi-creature-5b` (da `claude/testi-creature-1-11172a`), PR in bozza verso `lavoro/migliorie-6`.

## Scelte di resa
- Termini fissati applicati: Heaven = Cielo, Great Beyond = Grande Aldilà, Material Plane = Universo, Shadow Plane = Oltretomba, Dominion of the Black = Dominio del Nero, fey = fata/fate (fatato), Cocytus = Cocito, Earthfall in originale, «the Eldest» in originale, rampage = scorribanda, Lady of Graves = Signora delle Tombe, Elysium = Elisio, Abysium = Abisio, alignment → indole/natura, rango (mai «status»), unità abbreviate (9 m, 2 kg, 1.300 km²), gp → mo.
- Nomi delle creature dalle tabelle (`creatures-summon.json`, `creature-names/*.json`): necrocolosso, gigante delle tombe, melma di sego, croupier d'ossa, spauracchio/uomo nero, visitatore, melma delle anime, assemblaggio d'intelletto, ecc. Nomi di PNG e luoghi dell'avventura coerenti fra i file (Geb, Nex, Alkenstar, Kho, Gluttondark, Zevgavizeb, Pazuzu in originale).
- Righe brevi di scheda («Ghast maschio», «Variante di …») come nei lotti 3a/4b. Dove l'inglese non ha il punto dopo la riga di scheda («Variant X Text…»), la riga italiana è unita alla frase con «:» (e la frase seguente in minuscolo) per avere lo stesso numero di frasi dell'inglese e farle allineare.
- Blocchi ripetuti tradotti una volta e riusati (giganti delle tombe, necrocolossi, bhanyada, hurlilu, ghalzarokh, velstrac, harrowkin, demoni/masse di demoni, statue animate, virulak, xulgath, golem).
- Capacità: il testo di Shoony Pagaiatore è quello già in app (`heritageDescriptionsIt`); «Detect Alignment» tradotto come «incantesimi di individuazione dell'indole» (nel Remaster non esiste l'allineamento).

## DA DIRE (inglese → proposta)
Boneyard (qui) → Ossario (come in `translations.ts`); Lord of Rust → Signore della Ruggine; Lord of Reptiles → Signore dei Rettili; Dimension of Dreams → Dimensione dei Sogni; Dimension of Time → Dimensione del Tempo; Black Desert → Deserto Nero; Vault(s) of Orv → Caveau di Orv; Vault of the Black Desert → Caveau del Deserto Nero; Darklands → Terre Oscure; First World → Primo Mondo; High M'Vania → Alta M'Vania; Mana Wastes → Terre del Mana; Mortuarium → Mortuarium (originale); twilight sages → saggi del crepuscolo; Followers of Fate → Seguaci del Fato; Magdh the Three → Magdh la Triplice; First Horseman of the Apocalypse → Primo Cavaliere dell'Apocalisse; Pactmasters → Pactmaster (originale); Zephyr Guard → Guardia dello Zefiro; Aluum Charm → Ciondolo Aluum; Halana Theocracy → Teocrazia di Halana; Mivanians → Mivaniani; Carters Consortium → Consorzio dei Carrettieri; Elder Mythos → Mythos degli Antichi; Great Old Ones → Grandi Antichi; soulbound doll → bambola vincolata all'anima; soul focus gem → gemma focale dell'anima; facetbound → sfaccettato (da «Cascatore Sfaccettato»); necromunculus → necromuncolo; skull fairy → fata dei teschi; corpselight → luce cadaverica; flickerwisp → fuoco fatuo tremolante; xulgath bilebearer → portatore di bile; gutrager → furiaviscere; thoughtmaw → fauci del pensiero; stoneliege → signore della pietra; spinesnapper → spezzaschiena; deepmouth → boccaprofonda; hardscale → squamadura; daemon/leukodaemon → daemon/leucodaemon; bog mummy → mummia delle torbiere; cat sith / cu sith → cat sith / cu sith (originale); shimmernewt → tritone scintillante; Pathfinder Bestiary 2/3 → «Pathfinder Bestiary 2» (riferimento di pagina in originale) / «Bestiario 3 di Pathfinder». Capacità: Suppressed Alignment → Indole Soppressa; Vanished Alignment → Indole Svanita; Mosh → Balzo e Spinta. Nomi senza voce in tabella lasciati in originale: argyrzei, opkherab, charghar, kapoacinth, brughadatch, gahlepod, doblagub, xilvirek, viskithrel, qurashith, ararda, muurfeli, urglid, vavakia, yaganty, bugul noz, counteflora, harrowkin, dreshkan, scalathrax, shanrigol, gibtas, deghuun, hurlilu, bhanyada, suvarden, oppali, derhii, uniila, hadi, iffdahsil, ndede.

## Comandi eseguiti
- Estrazione `extract-creature-lot.mjs --lotto 5b`, `allinea-creature-lot.mjs --lotto 5b --prefill … --scrivi` (0 voci piene), poi `--lotto 5b` (6 voci riscritte) e `--verifica` (0 conflitti; 21 voci non allineabili, sotto la soglia 40).
- `vitest` su `creatureTextLots.table`, `creatureDescriptionsShared`, `creatureTextGuards`, `creatureChunks`, `glossarioVietati`: 75 test verdi.
- `vitest.isolated.config.ts` su `creatureTextLots.test.ts` e `creatureDescriptions.orphans.test.ts` (prima del riallineamento delle frasi): 7 verdi.
- `npm run test:guardie -- --skip-audit`: tutto verde in 576 s (dopo il riallineamento delle frasi).

## Non verificato
- Suite completa, build e `tsc -b`: non eseguiti (CI manuale).
- Fedeltà fine di alcune rese (nomi propri di luoghi non in tabella) e coerenza con le organizzazioni che traduce la #539.

## Da ricontrollare nel browser
- Aprire in italiano una creatura con descrizione lunga (per esempio norn, necrocolosso, gigante delle tombe) e controllare che il testo si legga per intero.
- Scheda di Gulzash: capacità «Balzo e Spinta» in italiano.

## Lezione nuova / candidati
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: un controllo che, nelle voci «Variante di X. testo…», segnali dove l'italiano ha una frase in più dell'inglese (63 voci su 294 a mano), con correzione automatica «:».
