# Testi creature, sotto-lotto 5a (avventure, parte 1: Kingmaker e prime avventure di Tian Xia)

Branch `claude/testi-creature-5a`, da `9c381b1a0` (con la correzione di `loadSites`).

## Esito

Sotto-lotto **5a chiuso**: 194 descrizioni tradotte (29.242 parole; erano 194 da tradurre, nessun testo di capacità). `TESTI_LOTTO='5a'` dà **0 descrizioni, 0 testi, 0 nomi senza resa**; la lettera `a` è in `chiusi` di `creature-text-lots/lotto-5.json`.

| File | Voci | Contenuto |
|---|---|---|
| `creatures-descriptions/n5a-01.it.json` | 94 | Kingmaker: banditi del Thorn River, Stag Lord, coboldi, drake, megere, naga, troll, signori delle tigri, Vordakai, Irahkatu, ecc. |
| `creatures-descriptions/n5a-02.it.json` | 49 | Kingmaker: Armag, Irovetti e il suo fetch, Caccia Selvaggia, Thresholder, giganti di Kargstaad, naiadi, troll, Rezatha, Niodrhast |
| `creatures-descriptions/n5a-03.it.json` | 28 | fine di Kingmaker (Nyrissa, Re delle Lanterne, jabberwock, fetch) e inizio di un'avventura a Tian Xia (noppera-bo, thatchling, bakeneko, nindoru) |
| `creatures-descriptions/n5a-04.it.json` | 23 | avventura a Tian Xia (nindoru, kagekuma, imprecasia, kami, ecc.) |

Nessun file fuori ambito toccato (solo `n5a-*`, `lotto-5.json`, questo report).

## Come è stato fatto

Le 194 descrizioni sono state tradotte da 4 subagenti (Sonnet), uno per file, con un brief comune (`brief-5a`: regole, termini decisi, ricerca delle rese in glossario / `backgrounds.it.json` / testi di tranche 2 Kingmaker / `creature-names`) e con file di termini condivisi. Poi: (1) unite con `merge-creature-lot.mjs`; (2) **frasi inglesi ripetute allineate fra i file con uno script di confronto a livello di frase con allineamento per programmazione dinamica** (prima: 51 gruppi con resa diversa su 241 ripetuti; ora 0); (3) controllo dei nomi di creatura contro le tabelle `creature-names` + `creatures-summon.json` (21 segnalazioni, 9 reali corrette); (4) controllo che `id`, `name`, `en` di ogni voce siano identici al commit di partenza.

Rese corrette dopo i controlli: «orm d'acqua» → «orm delle acque», «cocatrice» → «coccatrice», «sciame di argenteria animata» → «sciame di posate animate», «serpenti marini» → «serpenti di mare», «uomo nero» → «babau» (Bogeyman), «Charon, il cavaliere della Morte» → «Caronte, il Cavaliere della Morte», «changeling» → «cangianti» (come n1a-02), spada «Briar» → «Rovo» (come l22-l25), «spintonare» → «spingere» (Shove, guardia del glossario).

## Termini applicati (decisi dalle revisioni)

Heaven = Cielo, Great Beyond = Grande Aldilà, Material Plane = Universo, Shadow Plane = Oltretomba, rampage = scorribanda, Dominion of the Black = Dominio del Nero, geniekin = discendente dei geni, fey = fata/fatato, pixie/sprite = folletto/spiritello, pit fiend = nessari, Eldest in originale, Earthfall e Whispering Tyrant in originale; Intrattenere, controbilanciare, necromante; unità abbreviate (9 m, 2 kg, 1,5 km), niente «allineamento»; luoghi di Golarion come in `backgrounds.it.json` (Terre Rubate, Brevoy, Rostland…), PNG unici in originale con titoli tradotti, creature e ruoli dalle tabelle.

## DA DIRE (proposta consigliata, inglese → italiano; si è proceduto con la proposta)

| Inglese | Proposta | Dove |
|---|---|---|
| Old Sycamore | Vecchio Sicomoro | n5a-01 (luogo dei mitflit) |
| Fort Drelev | Forte Drelev | n5a-01 |
| Cult of the Bloom | Culto della Fioritura | n5a-01 |
| fallen Redeemer champion | campione redentore caduto | n5a-01 |
| fiend-warped | deformato da un immondo | n5a-01 |
| ageless | senza età | n5a-01 |
| raven «unkindness» | «unkindness» (scortesia) | n5a-01 corvi |
| Nightmare Realm | Reame degli Incubi | n5a-02 |
| Elder Mythos, Ovinrbaane, Sisters of the Bloodshot Eye, Tiger Lords | in originale | n5a-02 |
| Aldori Duelist Archetype | archetipo Duellante Aldori | n5a-02 |
| ogre mage | ogre mage (alias dell'onidoshi) | n5a-02 |
| mandragora / mandrake root | mandragora / radice di mandragola | n5a-02 |
| treant, scrag | treant, scrag (in originale) | n5a-02 |
| flood / mountain / moss troll | troll delle inondazioni / di montagna / del muschio | n5a-02 |
| Hunting Dream / Lantern Kingdom | Sogno della Caccia / Regno delle Lanterne | n5a-03 |
| Count Ranalc | il conte Ranalc | n5a-03 |
| the Apology (calice) | la Scusa | n5a-03 |
| War of the River Kings | Guerra dei Re del Fiume | n5a-03 |
| petitioner | postulante | n5a-03 |
| phantom (creatura) | spirito fantasmatico | n5a-03 |
| River of Souls | Fiume delle Anime | n5a-03 |
| Great Old One | Grande Antico | n5a-03 |
| frumious / mimsy / slithy jabberwock | jabberwock frumious / mimsy / slithy | n5a-03 |
| noppera-bo, nindoru, thatchling, bakeneko, nekomata, tanuki, yokai, kami, rakshasa, oni, akashti, kagekuma, shisagishin, argyrzei, imprecasia, buso, busaw, waldgeist, algriever, kurobozu | in originale, invariabili al plurale | n5a-03, n5a-04 |
| Nindoru Demigods / Traitors / Butterflies | Semidei Nindoru / Traditori Nindoru / Farfalle dei Nindoru | n5a-03/04 (titoletti inline) |
| Kagekuma Bundles, Deathly Invaders, Reincarnated Souls | Fagotti dei Kagekuma, Invasori Funesti, Anime Reincarnate | n5a-04 (titoletti) |
| samsaran (stirpe) | samsarani | n5a-03/04 |
| curse eater | mangiamaledizioni | n5a-04 |
| copycorpse | cadavere-copia | n5a-04 |
| shadefiend | immondo d'ombra | n5a-04 |
| Shimmerthief | ladro di bagliori | n5a-04 |
| deathless acolyte / ghost commoner | acolito immortale / fantasma popolano | n5a-04 |
| human spiritualist | spiritista umana | n5a-04 (shrine maiden) |

## Casi dubbi / note

- **Phantom/ghost** (phantom-raven): «phantom» reso «spirito fantasmatico» per non confonderlo con ghost = Fantasma.
- **«mites»** nel paragrafo dei gremlin dei jinkin (n5a-03): reso «sacchetti» come il «baggies» già tradotto in `n1a-01`; il gioco di parole con mitflit si perde.
- **Prefisso «Variant X»**: «Variante del/della/dello X.» come d01 e n1a; «Variante di X.» solo con parole straniere; con il sesso «Variante maschile/femminile di X.». Descrizioni brevi «Male/Female X»: genere nel sostantivo («Chierica umana», «Guerriero umano maschio»).
- **Prova secca**: «Flat DC 11» → «prova semplice con CD 11» (glossario).
- **Danni da vuoto**: «negative damage» reso «danni da vuoto» come nel resto dell'app (Remaster).
- **Titoli di paragrafo inline** senza punteggiatura (Vecchi Amici, Sempre Senza Senso, Professionisti Navigati…) lasciati come nel sorgente.
- Famiglie condivise con altri sotto-lotti (fetch, Caccia Selvaggia, naga, megere annis, giganti, mitflit, boggard) non sono state allineate a quelle di altri lotti: lo strumento «allinea» della #541 le allinea dopo. Dentro il 5a sono identiche (0 differenze su 241 ripetizioni).
- Il subagente del file 03 ha prodotto il JSON di appoggio con script `node` nello scratchpad (`build-5a-03.cjs`); nessun file del repo è stato scritto con script, salvo `merge-creature-lot.mjs` del repo.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data` e `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 5a`: 194 descrizioni (29.242 parole) in 4 file, 0 testi di capacità.
- `node scripts/merge-creature-lot.mjs --file n5a-0N --from …` (94 + 49 + 28 + 23, 0 vuote), poi `--force` per le frasi allineate.
- Scripts di scratchpad: confronto frasi con allineamento (`allinea2.cjs`: 0 differenze), controllo nomi di tabella (`nomi-check.cjs`), controllo `id`/`name`/`en` invariati (`integrita.cjs`: 194 voci, 0 cambiate, 0 vuote).
- Guardie pertinenti (`creatureTextGuards`, `glossarioVietati`, `glossarioControbilanciare`, `creatureSkillNamesItScan`, `creatureTextLots.table`, `creatureChunks`, maxForks=2): verdi dopo la correzione «spintonare» → «spingere».
- `npm run test:guardie -- --skip-audit`: **tutto verde** (principale + isolati 94 s; totale 550 s).

## Cosa NON è verificato

- Nessun controllo nel browser; la qualità è di una sola mano (4 subagenti + controlli automatici e a campione): manca una seconda lettura.
- Il controllo dei nomi contro le tabelle è euristico (nome inglese presente nell'originale, resa di tabella assente nell'italiano): nomi non in tabella e flessioni insolite possono sfuggire.
- Le rese dei luoghi nuovi (Vecchio Sicomoro, Forte Drelev, Regno delle Lanterne, …) sono mie.
- `AUDIT_FULL=1`, `qa:lingua-layout` e flussi: non lanciati. Suite completa e audit: non lanciati (CI/coordinatore).

## Da ricontrollare nel browser

Archivio creature in italiano (scheda GM; cercare per nome inglese): The Stag Lord, Jewel, Vordakai, Irahkatu, Armag Twice-Born, Castruccio Irovetti, Irovetti's Fetch, Wild Hunt Monarch, Nyrissa, Avatar of the Lantern King, Lesser Jabberwock, Noppera-bo Grunt, Meokdan, Ijda, Imprecasia: descrizione in italiano, misure in m e kg, nessun resto di inglese.

## Decisioni richieste

Nessuna oltre alla tabella «DA DIRE» (si è già proceduto con la proposta).
