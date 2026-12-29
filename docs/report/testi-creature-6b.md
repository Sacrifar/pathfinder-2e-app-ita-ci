# Testi creature, sotto-lotto 6b (avventure parte 2: Battlebook, Belkzen, Alkenstar, Wardens of Wildwood)

Traduzioni italiane non ufficiali. Sotto-lotto 6b del piano T22 ([lotti-testi-creature.md](lotti-testi-creature.md)); lettera `b` chiusa in `src/data/i18n/creature-text-lots/lotto-6.json`. Stesso metodo del [6a](testi-creature-6a.md), con la convenzione unica del punto dopo «Variante del X».

## Esito

| Cosa | Numero |
|---|---|
| Descrizioni tradotte | 271 (4 file: `n6b-01` 94, `n6b-02` 59, `n6b-03` 95, `n6b-04` 23), 28.426 parole inglesi |
| Testi di capacità | 5 (`creatures-tranche-texts/n6b-01.it.json`: Carapace, Battle Reek, Bob ×2, Chupar) + `names` |
| Descrizioni / testi ancora in inglese nel sotto-lotto | 0 / 0 |
| Frasi in conflitto (`allinea … -- --verifica`) | 0 |
| Voci non allineabili di 6b | 33 (tetto: 25 per sotto-lotto, contano solo quelle con ≥ 2 frasi inglesi in comune con un'altra voce: 15) |

## Metodo

`git merge origin/lavoro/migliorie-6` (con 1a-1c, 2a-2c, 3a, 3c, 4a, 5a), estrazione con `extract-creature-lot.mjs`, brief comune a 4 sottoagenti (uno per file, con «una frase italiana per ogni frase inglese» e il punto dopo i prefissi), unione con `merge-creature-lot.mjs`, poi:

1. `allinea-creature-lot.mjs -- --lotto 6b`: 41 voci riscritte sulle rese dei lotti già uniti (frasi condivise: herexen, proteani, fata dei denti, ghoul, orchi di Belkzen, ecc.); `-- --verifica`: 0 conflitti;
2. integrità `id`/`name`/`en` contro l'estrazione: 271 voci, 0 cambiate, 0 vuote;
3. nomi di creatura e ruoli contro `creature-names/lotto-*.json` e `creatures-summon.json`: le 15 segnalazioni dello strumento euristico sono parole comuni nel testo (farmer, smith, watcher, mastermind…), non nomi di creatura;
4. scansione dei termini vietati e decisi (fey, allineamento, Paradiso, Piano Materiale, Esibizione, contrasto, negromante, status, unità non abbreviate, «di Tempra…», Bestia Selvaggia/Brutale): nessun residuo; restano solo «dita dei piedi» e «hanno piedi straordinari» (anatomia), «in contrasto tra loro» (non è controbilanciare) e «gelo» nei nomi di tabella.

## Comandi eseguiti e risultato

- `npm run generate:pf2e-data`; `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 6b`: 277 descrizioni, 6 già tradotte, 271 nuove (4 file); 5 testi di capacità.
- `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 6b` (41 voci riscritte) e `-- --verifica`: 0 frasi in conflitto; non allineabili per sotto-lotto: d 2, n1a 12, n1b 7, n1c 6, n2a 10, n2b 6, n2c 12, n3a 8, n3c 7, n4a 10, n5a 9, n6b 33 (di cui 15 con ≥ 2 frasi in comune, quelle del tetto).
- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureDescriptionsShared.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts src/utils/creatureDragonKinds.test.ts` (2 fork): 5 file, 44 test verdi.
- `npm run test:guardie -- --skip-audit` (da solo, 2026-12-06, prima dell'ultimo merge): tutto verde in 419 s. Poi `git merge origin/lavoro/migliorie-6` (con 3b e 4b), `-- --lotto 6b` (8 voci riscritte) e `-- --verifica`: 0 conflitti; guardie leggere di nuovo verdi (44 test). `test:guardie` completo non rilanciato dopo l'ultimo merge.
- Rese fissate dal coordinatore (Antipodo, Elder Mythos, Ghiacciaio del Muro d'Inverno, quintessivore, Cavaliere della Malattia): nessuna compare nel 6b.

## Casi dubbi (decisioni prese, da confermare)

- **Non allineabili 33 (tetto 25 sulle 15 che contano).** Vengono da prefissi e titoletti interni con il punto («Araldi. …», «Fede orchesca. …»): +1 o +2 frasi. Se la guardia dovesse contarli, i titoletti interni si possono portare ai due punti (come in 6a), che li rende allineabili.
- **Shieldmarshal / Gunmarshal.** Seguita la tabella: «Maresciallo dello Scudo», «Maresciallo Pistolero» (in 6a-04 `shieldmarshal` era rimasto in originale: da riallineare nel 6a se si vuole uniformare).
- **Città dello Smog** (City of Smog) come in 6a-04, ma `backgrounds.it.json` ha «Città del Fumo»: da uniformare.
- **Roccaforte** (orc hold): usata «roccaforte», come la voce «Roccaforte di Belkzen» del glossario; i testi già nel repo dei dromaar in `n1a-02` dicono «rocca/rocche».
- **Fleshwarping**: «deformazione della carne» (glossario) nei testi nuovi; la frase condivisa già nel repo sulla progenie del peccato dice «manipolazione della carne» e resta (le due forme convivono).
- **Reefclaw** nel testo come «chele di barriera» (frase già in `n1a-02`), mentre la tabella lascia «Reefclaw» in originale.
- **Dardo Incantato** (Magic Missile nel Carapace del Tarrasque): resa non verificata in un elenco di incantesimi dell'app (nessuna voce trovata nei dati di traduzione): da confermare.
- Descrittori di PNG in testa alla voce («Ranger 1 umano (mezzorco)», «Ladro 3 halfling»): ruolo, livello e stirpe in minuscolo; maschio/femmina solo se il ruolo non ha forma di genere.
- **Drago nero anziano femmina**: «Old» non è nei `qualifiers`; resa «anziano».
- **Herexen**: tre frasi della voce 01 divergevano dal repo; l'allinea le ha riportate alla resa già unita.

## DA DIRE (inglese → proposta; si procede con la proposta)

| Inglese | Proposta |
|---|---|
| Battle Reek (capacità) | Fetore di Battaglia |
| Bob (capacità degli opilioni) | Ondeggiare |
| Chupar / Carapace (capacità) | Chupar / Carapace (invariati) |
| Magic Missile (nel testo del Tarrasque) | Dardo Incantato |
| Pactmasters (Katapesh) | Maestri dei Patti |
| tanglefoot bag | sacca invischiante |
| soul focus gem | gemma focale dell'anima |
| vitrumancer | vitromante |
| hive boss | capo del termitaio |
| monkey goblin | goblin scimmia |
| criminal mogul / law enforcers | magnate criminale / tutori della legge |
| Locks expert | esperto di serrature |
| pitcher plant | pianta carnivora a urna |
| scatter shot / cutlass | proiettili a dispersione / sciabola |
| Flood Truce / Flood Road / Deluge | Tregua delle Inondazioni / Strada delle Inondazioni / Diluvio |
| orc hold / Cleft Head Hold / One Eye Hold | roccaforte orchesca / Roccaforte della Testa Fenduta / Roccaforte dell'Occhio Unico |
| Alseta's Landing | Approdo di Alseta |
| Speakers of the Depths / Blood Mistress / Lord in Iron | Oratori delle Profondità / Signora del Sangue / Signore di Ferro |
| Clashing Shore | Riva dello Scontro |
| Silverspear (cinghiale) | «Lanciargento» |
| Servitor of the Divine / Heralds / Ex-demons | Servitore del Divino / Araldi / Ex demoni |
| titoletti interni (Orc Faith, Salvage, Living Alarm, Stuck Treasure, Aurochs Rolling, Life as a Mirror, Unlikely War Beasts, Sought Out, War's Toll, Hunting Trophies, War Barding, Apex Predator, Life Stages, Knight By Another Name, Loyal in Death, Puppetmaster Serum, Zoogs Vs. Cats, Longlegs Species, Experimental Serpents, Spore Thralls, Enemies Of Filth, Orc Duels) | Fede orchesca, Recupero, Allarme vivente, Tesoro conficcato, Uri che rotolano, Vita da specchio, Improbabili bestie da guerra, Ricercate, Il tributo della guerra, Trofei di caccia, Bardatura da guerra, Superpredatore, Fasi della vita, Un cavaliere con un altro nome, Leali nella morte, Siero del burattinaio, Zoog contro gatti, Specie di opilioni, Serpenti sperimentali, Schiavi delle spore, Nemici della sporcizia, Duelli orcheschi |
| War of Immortals / Great Old One | Guerra degli Immortali / Grande Antico |
| fleshwarp | carnedeforme |
| longshanks / harvesters / tickle spiders / daddy longlegs | «gambelunghe» / mietitori / ragni solletico / papà gambelunghe |
| mud bacon | «pancetta di fango» |
| doppelganger, web lurker, ettercap, groplit, loblobi, lagofir | in originale (fuori tabella) |
| casts (stormi di falchi zefiro) / «antic» | stormi chiamati «cast» / «burla» |
| Gargoyle wing (gruppo) | squadriglia |

Restano in originale (fuori tabella): dullahan, daelum, bida, kalavakus, tixitog, grauladon, maftet, charau-ka, sharinga, bebaki, aluum, aiudara, asura, nikaramsa, kokogiak, mezlan, nemhaith, keketar, kyton, gug, ghast, vazgorlu, adlet, einherjar, aesir, nephilim, peri, trighoul, palpares, coloxus, geist, mnoghoth, Uskwood, Western Ravage, Ordulf Bladecaller, Forgeheart, Slageater e i PNG a una riga.

## Lezione nuova

- Nessuna lezione nuova rispetto a quella già scritta in docs/lezioni/testi-creature.md (convenzione unica col punto, tetto delle non allineabili sui soli sotto-lotti con ≥ 2 frasi in comune).

## Cosa NON è verificato

- Nessun controllo nel browser (vedi sotto).
- Traduzioni lette solo a campione: qualità dell'italiano delle 271 descrizioni = quella dei sottoagenti Sonnet, controllata con scansioni di termini, tabelle e guardie, non con una rilettura completa.
- Il controllo dei nomi contro le tabelle è euristico (parole di 5+ lettere).
- «Dardo Incantato» e le rese nuove della tabella DA DIRE non sono confrontate con un elenco ufficiale (non esiste).
- Il confronto con sotto-lotti non ancora uniti in `lavoro/migliorie-6` (4b, 4c, 5b, 5c, 6a, 6c, 2b/2c parziali…) non è fatto: le guardie vedono solo i file presenti nel branch.

## Da ricontrollare nel browser

- Scheda GM, creature con voce «Variante …. …» (es. Bystander, Otis, Gruddunk in 6a; Otis-like in 6b) e con descrittori di una riga (Roxy, Brighite Herexen).
- Tarrasque, il Motore dell'Armageddon: capacità Carapace.
- Mani Insanguinate: aura Fetore di Battaglia.
- Opilione Gigante / Opilione Zannafalce: capacità Ondeggiare; Falso Diavolo: capacità Chupar.
- Voci del Battlebook («(BB)») in italiano.
- Titoletti interni dei testi lunghi di Belkzen (Fede orchesca, Recupero…): leggibilità con il punto.
