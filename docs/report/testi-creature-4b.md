# Testi creature 4b

## Esito
Sotto-lotto 4b chiuso: 170 descrizioni nuove (n4b-01 52, n4b-02 56, n4b-03 46, n4b-04 16; 2 già tradotte prima, totale 172) e 1 testo di capacità (Miasma della siabrae). «b» aggiunta a `chiusi` in `lotto-4.json`. Branch `claude/testi-creature-4b`, PR in bozza verso `lavoro/migliorie-6`.

## Scelte di resa
- Termini fissati: Heaven = Cielo, Great Beyond = Grande Aldilà, Material Plane = Universo, Shadow Plane/Netherworld = Oltretomba, rampage = scorribanda, Dominion of the Black = Dominio del Nero, geniekin = discendente/i dei geni, «the Eldest» in originale, fey = fata/fate (aggettivo fatato), Gravelands = Terre Tombali, Cocytus = Cocito, Ironfang Invasion = Invasione Zannaferro, Earthfall in originale, status = rango, Abysium = Abisio, necromante.
- Unità abbreviate dopo i numeri (9 m, 2 kg), mo per gp.
- Nomi dalle tabelle (`creatures-summon.json`, `creature-names/*.json`). Blocchi ripetuti (piani elementali, jiang-shi, sluagh, gorgas, guida spirituale, cosa antica, stheno, scamp del metallo) tradotti una volta e riusati identici.
- Organizzazioni lasciate in originale (Oaksteward, Pathfinder Society, Obsidian Oath): le traduce la #539.
- Righe brevi di scheda («Druido umano maschio», «Variante di …») come nei lotti precedenti.

## DA DIRE (inglese → proposta)
Plane of Wood/Metal/Fire/Air/Water/Earth → Piano del Legno/del Metallo/del Fuoco/dell'Aria/dell'Acqua/della Terra; Boundless Sea → Mare Sconfinato; Endless Sky → Cielo Infinito; Armory Grove → Boschetto dell'Armeria; Forest of Mulberry Coals → Foresta dei Carboni di Gelso; Eternal Furnace → Fornace Eterna; Queen of the Inferno → Regina dell'Inferno; Glowing Infinity → Infinito Splendente; Emerald Spire → Guglia di Smeraldo; Crystal Womb → Grembo di Cristallo; Vaults of Orv → Caveau di Orv; Nameless Spires → Guglie Senza Nome; Sarkoris Scar → Cicatrice di Sarkoris; Worldwound → Ferita del Mondo; Everlasting Adhesive → Adesivo Eterno; Jistka Imperium → Impero Jistka; Pathfinder Core Rulebook → Manuale Base di Pathfinder; scion of Domora → scion di Domora; god calling → evocazione divina; Dimension of Dreams → Dimensione dei Sogni; soul cage → gabbia dell'anima; Gallowdead → morti della forca; Brass Bastion → bastione d'ottone; Hollow Serpent → serpente cavo; pyrefowl → pennuto di fuoco; torcheater → mangiatorce; bee borer → perforatore delle api; oregorger → divoraminerali; elemental thicket → boscaglia elementale; blustering gale → burrasca impetuosa; skymetal → metallo celeste (tabella: Skymetal Striker → Colpitore di Metallo Celeste, corretta in `creatures-summon.json`); speiroikos → speiroikos (originale); fleshwarp → carnedeforme; Iblydos, Gallowspire, Nighthold, Ydersius, Ferrumnestra, Medina Mudii'a, Kelizandrika, Nodollin, Shodokar, Hshurha, kizidhar/shuyookh/zuhra/jabali/naari/ifrit/faydhaan/xiomorn/gorgas in originale.

## Comandi eseguiti
- `npx vitest --run src/i18n/glossarioVietati.test.ts src/utils/creatureTextGuards.test.ts --poolOptions.forks.maxForks=2`: 48 verdi.
- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureChunks.test.ts --poolOptions.forks.maxForks=2`: 15 verdi.
- `npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts --poolOptions.forks.minForks=1`: 7 verdi.
- Scansione dei valori italiani dei file n4b-*: 0 occorrenze di «fey», «N metri/chili», allineamento, Grande Oltre, Piano dell'Ombra.

## Non verificato
- `npm run test:guardie -- --skip-audit` completo non eseguito (solo le guardie pertinenti); suite completa, build e `tsc -b` non eseguiti (CI manuale).
- La regola `fey-in-italiano` sta sui branch 2a/3a, non su questo: da unire con quelli.
- Allineamento dei paragrafi di famiglia con lo strumento #541: rimandato.

## Da ricontrollare nel browser
- Aprire in italiano una creatura con descrizione lunga (ad es. sogno animato, pennuto di fuoco) e controllare che il testo si legga per intero senza tagli.
- Miasma della siabrae: testo di capacità in italiano nella scheda creatura.

## Lezione nuova / candidati
- Lezione nuova: nessuna.
- Candidato hook: `.js` con heredoc nello scratchpad → usare lo strumento Write.
- Candidato strumento: nessuno.
