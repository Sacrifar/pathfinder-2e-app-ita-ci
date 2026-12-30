# Testi creature 3a (Bestiary 2 e 3, NPC Core, Howl of the Wild, PFS): descrizioni

Sotto-lotto 3a del lotto 3 (`docs/report/lotti-testi-creature.md`). Branch `claude/testi-creature-3a`.

## Esito

Tradotte tutte le **191 descrizioni** (4 file) e il **1 testo di capacità** (Isqulugia). Il sotto-lotto è chiuso: `"a"` in `chiusi` di `src/data/i18n/creature-text-lots/lotto-3.json`.

| File | Voci | Note |
|---|---|---|
| `creatures-tranche-texts/n3a-01.it.json` | 1 testo di capacità | Isqulugia |
| `creatures-descriptions/n3a-01.it.json` | 50 | un commit |
| `creatures-descriptions/n3a-02.it.json` | 65 | un commit |
| `creatures-descriptions/n3a-03.it.json` | 56 | un commit |
| `creatures-descriptions/n3a-04.it.json` | 20 | un commit |

Testi ripetuti (spiriti domestici, sahkil, nephilim, libellule, tripkee, leoni di pietra, wisp, sprite, scoiattoli, leshy, licantropi) tradotti in modo identico in tutte le voci.

## Scelte di resa (regole 1-10 rispettate)

- Misure in metri e chili (5 ft = 1,5 m; 1 lb = 0,5 kg; 2 ft = 60 cm; miglia → chilometri; tonnellate invariate). Velocità di nuoto del jabberwock slithy 80 ft → 24 m.
- Piani e luoghi (dopo la revisione del coordinatore: Grande Aldilà, Universo per il Material Plane, Cielo per Heaven): Terre Oscure, Grande Aldilà, Dimensione del Tempo, Primo Mondo (Anziani del Primo Mondo), Oltretomba (anche per lo Shadow Plane), Piano Etereo, Universo, Piano Astrale, Sfera Interna/Esterna, Piani Elementali, Fucina della Creazione. Resa dopo la 2ª revisione: fey → fata/fate/fatato; Earthfall in originale; Gravelands = Terre Tombali; Cocytus = Cocito; Ironfang Invasion = Invasione Zannaferro; Dominion of the Black = Dominio del Nero; thunderbird = uccelli del tuono; pit fiend = nessari; pixie = folletti; sprite = spiritelli; «allineamento» → «indole». Restano in originale: Dark Tapestry, Elder Mythos e i nomi propri.
- Nomi delle creature dalle tabelle esistenti (`creatures-summon.json`, `creature-names/*.json`); i nomi assenti restano in originale.
- Marinidi (merfolk), necromante/necromantico, Reietti (Forsaken), fuoco stregato (witchfire). Restano in originale shade, sahkil, aphorite, ganzi, nephilim, vishkanya.

## DA DIRE (nuovi termini: inglese → proposta)

- Gravelands → **Terre dei Tumuli** (n3a-04, angheuvore; da confermare, forse «Terre Sepolte»)
- Isle of Terror → **Isola del Terrore**
- Whispering Tyrant → **Tiranno Sussurrante**; Radiant Fire → **Fuoco Radioso**
- Rain of Stars → **Pioggia di Stelle**; Technic League → **Lega Tecnica**; Foundry → **fonderia**; Renewal → **Rinnovamento**
- Earthfall → **Caduta della Terra**; Low Azlanti → **Bassi Azlanti**
- Ironfang Invasion → **Invasione dei Denti di Ferro**
- Melisilvano / Sylvan sign: **Melisilvano** (linguaggio dei segni dei melixie)
- Jabberwock varianti (frumious, mimsy, slithy): lasciate **in originale** come nomi di variante
- Cocytus: lasciato in originale (da decidere se «Cocito»)
- Dominion of the Black → **Dominio del Nero** (deciso dal coordinatore)
- Reliquie in prosa: «quoppopak» invariato, «gnatobasi» (gnathobases), «ennositi» (ennosites), «peduncolo oculare»

## Comandi eseguiti

- `npx vitest --run src/i18n/glossarioVietati.test.ts src/utils/creatureTextGuards.test.ts --poolOptions.forks.maxForks=2`: 48 passati dopo la correzione di «negromante» (4 punti in n3a-01).
- `npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts`: 7 passati.
- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureChunks.test.ts --poolOptions.forks.maxForks=2`: vedi riepilogo nel messaggio.
- `npm run test:guardie -- --skip-audit`: vedi riepilogo nel messaggio.

## Non verificato

- Suite completa, `tsc -b`, lint, audit effetti: in CI/dal coordinatore.
- Nessuna verifica a occhio nel browser.
- Non riletto parola per parola contro i manuali: le traduzioni sono fedeli all'inglese, i dubbi di resa sono in «DA DIRE».

## Da ricontrollare nel browser

- Modale di una creatura del lotto 3a in italiano con testo lungo (es. Jabberwock, Cappuccino Corallino, Flumph, Stheno Harpist): il testo va a capo senza tagli.

## Lezione nuova / candidati

- Lezione nuova: nessuna.
- Candidato hook: «heredoc verso un `.js` anche nello scratchpad» → rimedio: usare lo strumento Write.
