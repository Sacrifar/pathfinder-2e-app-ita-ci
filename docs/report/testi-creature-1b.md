# Testi creature, sotto-lotto 1b (Monster Core 1 dal livello 4 e piccole raccolte)

## Esito

Tradotte **148 descrizioni su 148** (33.099 parole inglesi) in quattro file nuovi: `creatures-descriptions/n1b-01.it.json` (41), `n1b-02.it.json` (40), `n1b-03.it.json` (41), `n1b-04.it.json` (26). Mancanti: **0**. Testi di capacità del sotto-lotto: **0** (nessun file in `creatures-tranche-texts/`), nomi di capacità senza resa: 0. `creature-text-lots/lotto-1.json`: aggiunta la lettera `"b"` a `chiusi`.

## Come sono state fatte

1. Branch `claude/testi-creature-1b` da `75a0f4a57`, `npm run generate:pf2e-data`, estrazione con `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 1b`.
2. Una traduzione per file affidata a un subagente (sonnet), con un brief unico con le regole 1-10 del manuale `lotti-testi-creature.md` (nomi dalle tabelle, metri e chili, «su Tempra/Riflessi/Volontà», condizioni e incantesimi maiuscoli, termini dell'utente). Consegna: JSON `{id: italiano}` nello scratchpad, unito con `node scripts/merge-creature-lot.mjs --file n1b-0N --from …`.
3. Revisione mia dopo l'unione:
   - controllo automatico dei residui (parole inglesi, `piedi/feet/lb`, «di Tempra», «gelo» come danno, «energia positiva/negativa», allineamento, «segno di status», annotazioni Foundry) e della lunghezza rispetto all'inglese;
   - **coerenza tra file**: le frasi inglesi identiche in più voci (dinosauri, drake, uomini serpente, hobgoblin, arconti, azata, discendenti planari, arborei) erano rese in modi diversi dai quattro traduttori. Le ho portate alla stessa resa con uno script (canone: `d01` se c'è, poi 01→04), applicato con `merge --force`; il controllo finale su 206 voci allineate per frase dà **0 frasi inglesi con rese diverse**. Gli arborei (`arboreal-warden`, `arboreal-regent`, `awakened-tree`) hanno ora lo stesso paragrafo;
   - termini scelti in modo diverso dai traduttori, uniformati a mano: «rampage» = **scorribanda/scorribande**, «Heaven» = **Cielo** (come in `creatures-summon.json`).

## DA DIRE (inglese → proposta, si procede con la proposta)

| Inglese | Proposta | Note |
|---|---|---|
| rampage (gruppo di drake) | scorribanda, plurale scorribande | decisione del coordinatore (revisione #543); frase «chiamati a ragione “scorribande”» |
| planar scions / ashen scions | discendenti planari / discendenti cinerei | dal glossario |
| petitioners | petizionari | |
| copse (gruppo di arborei) | boschetto | |
| Sanctified Roosts (titoletto del gargoyle) | Posatoi Santificati | |
| faceless stalkers (ugothol) | inseguitori senza volto | |
| billows (branchi di elananx) | volute | |
| the Bleaching (afflizione degli gnomi) | Sbiancamento | |
| soul mongers | mercanti di anime | |
| lawbringers (testo) | portatori della legge, minuscolo | il nome della creatura è nel glossario |
| empyreal lords / demon lord | signori empirei / signore dei demoni | |
| gillmen | uomini-branchia | |
| clouded naga / awakener naga | naga offuscato / naga del risveglio | |
| omen dragon | drago del presagio | |
| infantry devil / contract devil | diavolo di fanteria / diavolo dei contratti | |
| daemon (testo) | daimon | sul modello di «Skinner Daimonico» |
| mind snatcher | ghermitore di menti | |
| fleshwarpers | deformatori di carne | |
| Stygia, Academy of Lies, the Monad | Stigia, Accademia delle Menzogne, la Monade | |
| ghost (phantom beast) | spettro | per distinguerlo da phantom = fantasma |
| megaprimatus | megaprimate | ora in `creature-names/lotto-4.json` (tolto da `creatures-original.json`, una chiave in un posto solo); nei testi sempre «megaprimate» |
| Dominion of the Black | Dominio del Nero | decisione del coordinatore: 5 punti in rhu-chalik, jah-tohl, xoarian, quelaunt; aggiunto alla regola `org-organizzazioni-in-inglese` e al glossario (riga 12) |
| Coils of Ydersius | Spire di Ydersius | **proposta mia** (coerente con «Spia delle Spire» della tabella), aggiunta alla stessa regola e al glossario: da confermare |
| Material Plane | Universo | decisione del coordinatore, nei testi al posto di «Piano Materiale» |

Restano in originale (nelle tabelle `creatures-original.json` o senza resa): bogwid, brimorak, choral, elananx, globster, jaathoom, venedaemon, vordine, nessari, warg, yeti, dero, barghest, gancanagh, gargoyle, poracha, qarna, ugothol, azuretzi, naunet, kami, caligni, kholo, sedacthy, zyss, aapoph, ysoki, rhu-chalik, aesra, coarti, jabali, kanya, phade, quatoid, smaranava, dullahan, con rit, Jah-Tohl, wraith. Plurali invariabili. Luoghi e divinità in originale (Sekamina, Ydersius, Aklo, Tian Xia, Aucturn, Pharasma, Abaddon ecc.); Le organizzazioni **Dominion of the Black** e **Coils of Ydersius** sono ora tradotte (vedi la tabella sopra, dopo la revisione della #543); `Pathfinder Rage of Elements` è un titolo di libro.

## Dubbi

- Il passo «Not all beetles are harmless… underfoot»: `d01` ha «sotto i piedi» (idioma, non misura); il nuovo `giant-stag-beetle` usa la stessa frase di `d01` dopo l'armonizzazione.
- Heaven: nel testo «Cielo» (piano, come in `creatures-summon.json`); il glossario ha «Paradiso» solo per l'eidolon angelo.
- `phantom` e `ghost` hanno entrambi la resa «Fantasma» nelle tabelle; nei testi ho distinto «fantasmi» (phantom) da «spettri/spiriti» (ghost) solo dove la frase lo richiede.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: invariato.
- `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 1b`: 148 descrizioni nuove in 4 file, 0 testi di capacità.
- `node scripts/merge-creature-lot.mjs --file n1b-01…04 --from …`: 41+40+41+26 voci scritte, 0 vuote; poi 4 giri con `--force` per l'armonizzazione (36 voci) più 2 correzioni mirate (arborei).
- `creatureTextLots.table`, `creatureTextGuards`, `creatureChunks` (maxForks=2): 27/27 verdi. Isolati `creatureTextLots` + `creatureDescriptions.orphans` (`--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`: con solo `maxForks=2` la config isolata dà «minThreads and maxThreads must not conflict»): 7/7 verdi; l'elenco di lavoro dice «1b: da tradurre 0 (0 parole)».
- `npm run test:guardie -- --skip-audit`, primo giro (540 s): **2 rossi**. (1) `glossarioVietati`: «negromantiche/negromantici/negromanti» (3 voci in 4 punti di `n1b-02` e `n1b-04`: Necromante è termine fissato dall'utente, mai «Negromante»), corretti in «necromant-»; rilanciato con `necromanteTerminology`, `creatureTextGuards`: verde. (2) `loadSites.test.ts`: **non mio**, già rosso alla base `75a0f4a57`: `src/utils/creatureTextLotsExtract.ts` (commit del coordinatore) chiama `loadContentTranslations()` e il test elenca i soli 3 chiamanti ammessi. Serve o un quarto chiamante nell'elenco del test o un altro modo di caricare le traduzioni. Non l'ho toccato (file fuori dall'elenco assegnato). Il giro intero non è stato ripetuto dopo la correzione dei termini: rilanciati i soli test interessati; gli isolati del giro erano verdi in 75 s.

## Correzioni dopo la revisione della #543

- **M2**: «Dominion of the Black» = Dominio del Nero (5 punti: rhu-chalik, jah-tohl, xoarian, quelaunt, anche «il Dominion» corto); regola `org-organizzazioni-in-inglese` (`glossario-vietati.json`) e riga 12 del glossario aggiornate; stessa cosa per «Coils of Ydersius» = Spire di Ydersius (mia proposta).
- **B1**: «Megaprimatus» = Megaprimate in `creature-names/lotto-4.json` (tolto da `creatures-original.json`, dove stava come originale: una chiave in un posto solo); nei testi sempre «megaprimate».
- Termini decisi: rampage = scorribanda; Material Plane = Universo (Piano Materiale non compare più); Grande Aldilà; Heaven = Cielo (0 «Paradiso»); fey = fata/fatato; pixie = folletto, sprite = spiritello, pit fiend = nessari, Shadow Plane = Oltretomba (già così); unità abbreviate («10 t» al posto di «10 tonnellate»).
- Mergiato `origin/lavoro/migliorie-6` in questo branch (serviva la regola `org-*` di #539); `creatureTextLotsExtract.ts` ripreso da `9c381b1a0` (commento senza la chiamata, chiude il rosso `loadSites`).
- Test (maxForks=2): `glossarioVietati`, `creatureNameLots`, `creatureNames.unique`, `creatureOriginal`, `creatureTextGuards`, `creatureTextLots.table`, `loadSites`: 75/75 verdi dopo la correzione di `creatureTextLotsExtract.ts` (prima `loadSites` rosso, già alla base).
- Da fare dopo (annunciato dal coordinatore): M1, allineare le frasi di famiglia con 1a quando la #541 sarà unita.

## Test visti rossi prima del fix

- `glossarioVietati > nessun termine vietato fuori dalla whitelist` rosso con «negromant-» nelle descrizioni nuove, verde dopo il fix.

## Da ricontrollare nel browser

- Una scheda GM con un mostro del sotto-lotto in italiano (per esempio drake della giungla, grifone, hobgoblin generale, reggente arboreo): la descrizione appare in italiano, con a capo e senza testo inglese.
- Una creatura con paragrafi lunghi (`aapoph-granitescale`, `lawbringer-warpriest`): nessuna riga troncata.

## Non verificato

- Qualità letteraria dei 33.000 parole oltre alla lettura a campione e ai controlli automatici: non riletti per intero a mano.
- Frasi in comune con testi di altri sotto-lotti non ancora tradotti (1a, 1c, lotti 2-6): verranno allineate da chi li traduce con la stessa regola (canone = quanto già nel repo).
- Controlli completi (`tsc -b`, lint, suite intera, audit): non lanciati in locale (regola CI/PC).

## Lezione nuova / Candidato

- Lezione nuova (file `docs/lezioni/` fuori dall'elenco dei file assegnati: la riga la scrive il coordinatore): dopo aver fatto tradurre un lotto a più subagenti in parallelo, passare uno script che raggruppa le frasi inglesi identiche tra le voci e uniforma la resa (canone: `d01` poi file in ordine): senza, ogni traduttore sceglie parole diverse per lo stesso testo (dinosauri, drake, serpentfolk, arborei).
- Candidato strumento: `scripts/` — controllo di coerenza «stessa frase inglese, stessa resa italiana» tra tutte le descrizioni (oggi solo uno script nello scratchpad, `coerenza2.cjs`).
