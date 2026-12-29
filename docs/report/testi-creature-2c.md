# Testi creature, sotto-lotto 2c (Pathfinder Bestiary livelli alti e raccolte simili)

## Esito

Tradotte **126 descrizioni su 126** del sotto-lotto (30.890 parole inglesi nelle 125 nuove, una era già tradotta altrove) in quattro file nuovi: `creatures-descriptions/n2c-01.it.json` (43), `n2c-02.it.json` (36), `n2c-03.it.json` (29), `n2c-04.it.json` (17). Tradotti anche i **2 testi di capacità** (`creatures-tranche-texts/n2c-01.it.json`: Berserk del golem d'argilla e Miasma del drago verde antico) e i 2 nomi di capacità senza resa (Berserk → Berserk, Miasma → Miasma, come già nelle altre tabelle). Mancanti: **0**. `creature-text-lots/lotto-2.json`: aggiunta la lettera `"c"` a `chiusi`.

Preso da `origin/claude/testi-creature-1-11172a` (commit `9c381b1a0`) il solo file `src/utils/creatureTextLotsExtract.ts` (commento senza la chiamata a `loadContentTranslations()`): chiude il rosso `loadSites.test.ts`, che era già rosso alla base `75a0f4a57`.

## Come sono state fatte

1. Branch `claude/testi-creature-2c` da `75a0f4a57`, `npm run generate:pf2e-data`, estrazione con `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 2c`.
2. Una traduzione per file affidata a un subagente (sonnet), con il brief unico del sotto-lotto 1b più i **riferimenti già tradotti** (`n1a-*`, `n1b-*`, `n2a-*` presi dai branch dei sotto-lotti, `d01`): prima di tradurre ogni voce hanno cercato le frasi inglesi uguali e ne hanno copiato la resa. I due testi di capacità li ho tradotti io sulla base delle rese già presenti (golem di carne e charnel creation per Berserk, Miasma degli altri draghi).
3. Revisione mia dopo l'unione:
   - controllo automatico dei residui (parole inglesi, `piedi/feet/lb`, «di Tempra», «gelo» come danno, energia positiva/negativa, allineamento, «segno di status», «negromante», annotazioni Foundry);
   - **coerenza**: script che porta alla stessa resa le frasi inglesi identiche tra 2c e i file già tradotti (canone: `d01`, 1a, 1b, 2a, poi 2c in ordine): 11 voci corrette; poi 0 frasi con rese diverse (resta una sola voce, `kimenhul`, dove il canone di 2a ha ancora «Piano Materiale» e il mio testo ha già «Universo» per decisione del coordinatore);
   - controllo dei nomi di creatura contro le tabelle `creature-names`/`creatures-summon.json`: 19 segnalazioni, tutte parole comuni inglesi (guard, shadow, teacher…) e due rese al plurale («cubi gelatinosi», «mante»), nessun nome sbagliato;
   - **termini decisi dalle revisioni (applicati con uno script a tutte le voci)**: Heaven = Cielo (0 «Paradiso»), Material Plane = Universo (0 «Piano Materiale»), Dominion of the Black = Dominio del Nero (0 «Dominion»), rampage = scorribanda/scorribande, Great Beyond = Grande Aldilà, Shadow Plane = Oltretomba, famiglia di draghi come in `dragonKinds` («drago di salamoia», «drago delle nuvole», «drago di cenere»), unità abbreviate («6 t», «1.100 km²»);
   - **Abyss / Outer Rifts**: i traduttori avevano reso «Abyss» con «Fratture Esterne» in `marilith` e `balor` (copiate dai riferimenti, dove l'inglese diceva «Outer Rifts»). Corretto in «Abisso» (4 punti); dove l'inglese dice «Outer Rifts» resta «Fratture Esterne».

## DA DIRE (inglese → proposta, si procede con la proposta)

| Inglese | Proposta | Note |
|---|---|---|
| Rough Beast (Rovagug) | la Bestia Rozza | |
| Speakers of the Depths | Portavoce delle Profondità | |
| nightshade (darvakka) | ombra notturna / ombre notturne | |
| elemental scamps (mefit) | monelli elementali | |
| commune with nature (incantesimo, nel testo) | Comunione con la Natura | |
| apotheosize (green man) | ascendono alla divinità | |
| Age of Creation | Era della Creazione | |
| sporelings (drakauthix) | sporelli | |
| landshark (bulette) | «squalo di terra» | |
| Heartstones / Hag Eyes | Pietracuore / Occhi di Megera | da `equipment.it.json` |
| Nightmares | gli Incubi | |
| evil outsiders | esterni malvagi | |
| scions of rage (vrock) | discendenti dell'ira | |
| Four Horsemen | i Quattro Cavalieri | |
| lemures | lemuri (singolare lemure) | nella tabella nomi c'è «Ort» (creatura), non «lemure»: i testi 1a usano «ort» per lemures in alcune frasi, da allineare dopo l'unione |
| erinyes | erinni | |
| pit fiends | nessari | decisione del coordinatore |
| blight crystals | cristalli della piaga | |
| phylactery | filatterio | |
| brain collectors | collezionisti di cervelli | |
| vitality energy | energia di vitalità | |
| sidebars | «barre laterali» (copiato da 2c-02) | più naturale «riquadri laterali», da decidere |
| primal / primeval dragons | draghi primordiali / primevi | |
| tanglethorn | resta in originale | |
| fleshwarp(ing) | carnedeforme / deformazione della carne | come nei riferimenti |
| infantry / contract devils | diavoli di fanteria / dei contratti | |
| bearded devils (barbazu) | diavoli barbuti | |
| hag coven | congrega | corretto dopo la revisione #553 (mai «sabba») |
| brine dragon | drago di salamoia | `dragonKinds` |
| kings of offal / duchess of slime | re delle frattaglie / duchessa della melma | |
| great horned owl | gufo reale | |
| spore mounds / shambling mounds | cumuli di spore / cumuli barcollanti | |
| djinni, efreet, marid, shaitan | djinn, efreeti, marid, shaitan (invariati) | |
| axiomites | axiomiti | i riferimenti 1a hanno «assiomiti»: da allineare |
| House Thrune | resta in originale | |

Nomi lasciati in originale perché senza resa nelle tabelle: kapoacinth, quatoid, ceustodaemon, scrag, roper, ettercap, web lurker, katpaskir, shoggoth, urveth, obcisidaemon, tzitzimitl, baomal, bikkhasura, draconal, izfiitar, kimenhul, nasurgeth, volnagur, sorvuth-ka, skum, doppelganger, bunyip, darvakka, ravener, sahkil, ulat-kini, rakshasa, dandasuka. Luoghi, divinità e PNG in originale (Sekamina, Ydersius, Tian Xia, Nirmathas, Molthune, Mendev, Deskari, Aucturn, Axis…).

## Dubbi

- **Genere dei naga**: la tabella ha «Naga Oscura» e «Naga Guardiana» (femminile), ma nei testi comuni ho usato il maschile («i naga oscuri», «i naga guardiani») per coerenza con le frasi di `smaranava` (1b); stesso per le salamandre («le salamandre», femminile della tabella).
- **Azata**: «le azata» in tutto il sotto-lotto (1b usa «le azata»; 1a «gli azata»): da allineare quando 1a è unito.
- **«Legale»**: nel testo dell'arconte della lanterna e del gelugon l'inglese dice «lawful»: reso senza «allineamento» («natura estremamente rispettosa della legge»; «creature più legali» nel gelugon).
- **`soulbound-doll-chaotic-evil`**: «alignment»/«evil» resi con «natura morale» / «malvagio», senza la parola allineamento.
- **Conversioni**: `bulette` 500 miglia quadrate → «circa 1.100 km²» (1 miglio = 1,5 km; esatto sarebbe 1.300); `troll`/`golem`/titani: tutte le misure a mano e controllate dalla guardia.
- Refusi nel testo inglese di alcune voci (thees, flst, ulatkinis, areChangelings…): tradotto il senso.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: invariato.
- `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 2c`: 126 descrizioni (1 già tradotta), 125 nuove in 4 file, 2 testi di capacità, nomi di capacità senza resa: Berserk, Miasma.
- `node scripts/merge-creature-lot.mjs --file n2c-01…04 --from …`: 43+36+29+17 voci, 0 vuote; poi 3 giri con `--force` per coerenza (11 voci) e termini decisi (26 voci), più correzioni a mano (Abisso, Oltretomba, unità).
- Test pertinenti (maxForks=2): `glossarioVietati`, `necromanteTerminology`, `creatureNameLots`, `creatureNames.unique`, `creatureOriginal`, `creatureTextGuards`, `creatureTextLots.table`, `creatureChunks`, `loadSites`: 9 file, 91/91 verdi. Isolati `creatureTextLots` (elenco `TESTI_LOTTO=2c`: «da tradurre 0», testi di capacità «da tradurre 0») e `creatureDescriptions.orphans`: 7/7 verdi (con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`).
- **Dopo l'unione della #543** (richiesta del coordinatore): `git merge origin/lavoro/migliorie-6` (unico conflitto: `lotto-2.json`, risolto in `["a","c"]`), `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 2c` (8 voci di 2c riscritte sulle rese già unite: skum, alghollthu-master, brass-dragon-young-spellcaster, quatoid-pathfinder, kolyarut, storm-giant, demilich, quelaunt-pathfinder), poi `-- --verifica`: **70 conflitti, tutti tra 2c e i sotto-lotti più alti già in base (n3c 15, n5a 55)**: per la regola «vince il lotto più basso» li ho chiusi con `-- --tutti` (21 voci riscritte in n3c-03/04 e n5a-01/02, in un commit a parte `Testi creature: allinea --tutti dopo il lotto 2c`, scartabile). `--verifica` finale: **0 frasi in conflitto**; restano 12 voci di 2c non allineabili (numero di frasi diverso), 10 con almeno 2 frasi in comune con altre voci (sotto il tetto di 25 per sotto-lotto).
- Test dopo l'allineamento (maxForks=2): `creatureDragonKinds`, `creatureDescriptionsShared`, `creatureTextGuards`, `creatureTextLots.table`, `glossarioVietati`, `loadSites`: 78/78 verdi; isolati `creatureTextLots` e `creatureDescriptions.orphans`: 7/7 verdi. Convenzione «Variante del X. Testo…»: in 2c nessuna descrizione la richiede (la parola «variante» compare solo in mezzo al testo). `test:guardie` intero: non rifatto dopo l'ultimo merge e l'allineamento (l'ultimo giro completo, prima, era verde in 600 s).
- `npm run test:guardie -- --skip-audit` (prima, dopo il merge di `origin/lavoro/migliorie-6` nel branch): **tutto verde in 600 s**.

## Da ricontrollare nel browser

- Una scheda GM con un drago giovane incantatore (per esempio `white-dragon-young-spellcaster`) e con il golem d'argilla: descrizione in italiano, a capo corretti, nessun testo inglese; per il golem la capacità «Berserk» in italiano.
- Il drago verde antico: capacità «Miasma» (aura 6 m).
- Un gelugon o un balor (testi lunghi): nessuna riga troncata.

## Non verificato

- Qualità letteraria dei 30.000 parole oltre ai controlli automatici e alle letture a campione.
- Frasi in comune con testi di sotto-lotti non ancora tradotti o non ancora uniti: verranno allineate da chi li unisce (canone: sotto-lotto più basso).
- Controlli completi (`tsc -b`, lint, suite intera, audit): non lanciati in locale (regola CI/PC).

## Lezione nuova / Candidato

- Lezione nuova (la riga in `docs/lezioni/` la scrive il coordinatore): passare ai traduttori i file già tradotti degli altri sotto-lotti (copiati dai branch in una cartella dello scratchpad) e far copiare le frasi uguali riduce molto le divergenze; resta comunque da fare uno script che uniformi «stessa frase inglese, stessa resa» prima dell'unione.
- Candidato strumento: stesso controllo «stessa frase inglese, stessa resa» come script in `scripts/` (oggi `coerenza2.cjs`/`armonizza2.cjs` nello scratchpad).
- Candidato hook: `npx vitest … --config vitest.isolated.config.ts --poolOptions.forks.maxForks=2` → aggiungere `--poolOptions.forks.minForks=1` (altrimenti «minThreads and maxThreads must not conflict»).
