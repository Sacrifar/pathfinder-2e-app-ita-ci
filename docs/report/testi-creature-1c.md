# Testi creature, sotto-lotto 1c (Monster Core 1 liv. 9 in poi, piccole raccolte)

Branch `claude/testi-creature-1c`, da `75a0f4a57` (divisione in lotti).

## Esito

Sotto-lotto **1c chiuso**: 207 descrizioni e 1 testo di capacità tradotti (era: 207 descrizioni / 33.754 parole, 1 testo di 273 parole, 1 nome di capacità senza resa). `TESTI_LOTTO='1c'` dà **0 descrizioni, 0 testi, 0 nomi senza resa**; la lettera `c` è in `chiusi` di `creature-text-lots/lotto-1.json`.

| File | Voci | Contenuto |
|---|---|---|
| `creatures-descriptions/n1c-01.it.json` | 45 | draghi giovani (adamantino, miraggio, empireo, fortuna: con e senza incantatore), geni (faydhaan, ifrit), daemon, giganti, dinosauri, naga, arconti, megere, troll, ecc. |
| `creatures-descriptions/n1c-02.it.json` | 42 | draghi diabolici, elementali, qlippoth, azata, eoni, oni, linnorm, diavoli, vermi delle caverne, psicopompi, shuln, vidileth, fenice |
| `creatures-descriptions/n1c-03.it.json` | 61 | demoni, daemon, arconti, proteani, nessari, norne, pleroma, Tristo Mietitore, linnorm, titoli mitici, truppe (squadre e orde) |
| `creatures-descriptions/n1c-04.it.json` | 59 | truppe, PNG (Firebrand, Cavalieri Infernali, Pathfinder, Lastwall, Magaambya), varianti, fabbro delle parole, custode divino di Brigh |
| `creatures-tranche-texts/n1c-01.it.json` | 1 testo + 1 nome | Pwnco (Mari Lwyd) |

Nessun file fuori ambito toccato (solo `n1c-*`, `lotto-1.json`, questo report).

## Scelte di resa (già in uso, non nuove)

Nomi di creatura dalle tabelle `creature-names` e da `creatures-summon.json` (Tartaruga Drago, Gigante del Gelo, Segugio Infernale, Cumulo della Bonaccia, Fanciullo Splendente, Linnorm delle Rupi/dei Picchi/dei Laghi Montani/di Ghiaccio, Tristo Mietitore, Norna, Nessari, Verme Bentonico, Fabbro delle Parole, Scrivano della Pioggia, Mago del Sole-Tempesta, ecc.). Da glossario: Inferno, Abisso, Elisio, Ossario, Fratture Esterne, Oltretomba, Primo Mondo, Terre Oscure, Terre Tombali, Dominio del Nero, Espansione Mwangi, Mare Interno, Società dei Pathfinder, Cavalieri Infernali, Cavalieri di Lastwall, Sentinelle Splendenti, Pioggia degli Dei, padrone velato, filatterio, Frenesia Draconica / Slancio Draconico, Fulmini a Ciel Sereno / Fucilata Ostacolante / Smog di Proiettili, Furia Festosa. **Earthfall resta in originale** (glossario: «restano … Earthfall»); «Whispering Tyrant» resta in originale come negli altri testi già tradotti. Misure: 15 ft → 4,5 m; 2.800 lb → 1.400 kg; 80 ft → 24 m; 20 miglia → 30 km; 3 ft → 90 cm, ecc.

## DA DIRE (proposta consigliata, inglese → italiano; si è proceduto con la proposta)

| Inglese | Proposta | Dove | Nota |
|---|---|---|---|
| Apocalypse Rider(s) / Horsemen of the Apocalypse | Cavaliere/i dell'Apocalisse (Charon, the Horseman of Death = Caronte, il Cavaliere della Morte; First Horseman = Primo Cavaliere) | n1c-01 leukodaemon, n1c-03 astradaemon, lesser death, grim reaper, leukodaemon plague | il glossario ha solo «Horseman of War Szuriel = Cavaliere della Guerra Szuriel» |
| the Pit | la Fossa | n1c-01 segugio infernale superiore | luogo di provenienza dei segugi infernali |
| Speakers of the Depths (proteani) | Oratori delle Profondità | n1c-03 keketar | |
| Followers of Fate | Seguaci del Fato | n1c-03 norn | |
| Blasted Tarn (Lord of the Blasted Tarn) | Laghetto Devastato (Signore del) | n1c-03 treerazer | «tarn» = laghetto montano |
| soul cage | gabbia d'anima | n1c-03 mythic lich | l'oggetto «Soul Cage» resta com'è nei link |
| Monad | Monade | n1c-03 pleroma | |
| High Clockmother / Bronze Lady (Brigh) | Alta Madre dell'Orologeria / Signora di Bronzo | n1c-04 custode divino di Brigh | |
| Crimson Reclaimers | Recuperatori Cremisi | n1c-04 recuperatore veterano | |
| Low Azlanti / gillmen | Bassi Azlanti / uomini branchia | n1c-04 marinaio azarketi | |
| Order of the Chain (Hellknight) | Ordine della Catena dei Cavalieri Infernali | n1c-04 armigero, paravicario | |
| Pwnco (Mari Lwyd) | resta in originale (parola gallese) | `names` di `tranche-texts/n1c-01` | resa uguale all'inglese |
| Dust bunny | batuffolo di polvere | n1c-04 | come nel nome «Sciame di Batuffoli di Polvere» |

Se una proposta cambia, si aggiornano i punti indicati (ricerca testuale della resa).

## Casi dubbi / note

- Le descrizioni dei draghi giovani, dei geni, dei giganti, dei qlippoth, dei demoni, dei daemon, degli oni, dei linnorm e dei psicopompi contengono lo stesso paragrafo di famiglia: tradotto allo stesso modo ovunque (regola 9).
- Varianti con descrizione breve («Variant homunculus», «Variant jinkin ripclaw», «Male human wizard»…): rese letterali («Variante di homunculus», «Mago umano maschio»); i nomi non tradotti (Aphorite, Reefclaw, jinkin ripclaw, Mari Lwyd) restano in originale come nel glossario.
- «Shuyookh», «sheikha/sheikh», «jann», «div», «alghollthu», «kami», «azata», «qlippoth», «jabali» restano in originale (nomi propri di specie o ruoli senza resa in uso).
- «Nuckelavee» e simili: nessun nome da cambiare, i nomi creatura sono quelli delle tabelle.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok. `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 1c`: 207 descrizioni (33.754 parole) in 4 file + 1 testo di capacità.
- Traduzione file per file con `node scripts/merge-creature-lot.mjs --file n1c-0N --from …` (45 + 42 + 61 + 59 scritte, 0 vuote); testo di capacità e `names` con Edit.
- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts --poolOptions.forks.maxForks=2`: 27 test verdi (anche dopo ogni file).
- `TESTI_LOTTO='1c' npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`: 7 test verdi; elenco `audit-out/testi-creature-lotto-1c.txt`: 0 descrizioni, 0 testi, 0 nomi senza resa.
- `npm run test:guardie -- --skip-audit`, primo giro: ROSSO con 4 test. Tre erano miei e corretti: «prova di Esibizione»/«Esibirsi» → «Intrattenere» (`creatureSkillNamesItScan`, testo Pwnco), «rango/modificatore di contrasto» e «contrasta/contrastare» → «controbilanciamento/controbilancia/controbilanciare» (`glossarioControbilanciare`, testo Pwnco), «negromante/negromanti» → «necromante/necromanti» (`glossarioVietati`, n1c-02 lich e n1c-03 skeleton-mob). Dopo la correzione i 5 file di test pertinenti (70 test) sono verdi. Il quarto rosso, `loadSites.test.ts`, vedi «Rosso non mio».
- Secondo giro di `npm run test:guardie -- --skip-audit` (isolati verdi in 114 s; principale 784 s): **un solo rosso, `loadSites.test.ts`, non mio** (vedi sotto). Dopo la sostituzione Paradiso → Cielo (fatta durante il giro) rilanciati `glossarioVietati`, `creatureTextGuards`, `creatureTextLots.table`, `creatureChunks` (maxForks=2): 63 test verdi.

**Rosso non mio:** `src/data/loadSites.test.ts` fallisce perché `src/utils/creatureTextLotsExtract.ts` (file della base dei lotti, non del sotto-lotto 1c) chiama `loadContentTranslations()` ed è fuori dalla whitelist dei siti di caricamento. Non l'ho toccato (fuori ambito): va corretto dal coordinatore (aggiungerlo alla whitelist o cambiare la chiamata).

**Avviso del coordinatore (revisione sotto-lotti):** Heaven = «Cielo» (`translations.ts`: `'Heaven': 'Cielo'`), mai «Paradiso»: sostituiti 9 «Paradiso» in n1c-01 (draghi empirei, rekhep, arconti), n1c-03 (arconti) e n1c-04 (arconte scudo). Nota: `docs/GLOSSARIO-IT.md` riga 406 dice invece «Paradiso (Heaven, Angel Eidolon)» e riga 255 «Heaven = Cielo»: le due righe si contraddicono, da allineare. I nomi dei ruoli seguono le tabelle `creature-names`; in n1c-* non compare «Street Watcher».

**Lezione nuova (termini):** nei testi delle creature con una prova di Performance/counteract: «Intrattenere» (mai «Esibizione/Esibirsi»), «controbilanciare/rango di controbilanciamento» (mai «contrasto»), «necromante» (mai «negromante»); le guardie li fermano, ma meglio cercarli prima del merge. (Nessuna riga scritta nei file delle lezioni: tocca solo il coordinatore.)

**Lezione nuova:** `docs/lezioni/` (comandi vitest) — con `vitest.isolated.config.ts` il solo `--poolOptions.forks.maxForks=2` dà «options.minThreads and options.maxThreads must not conflict»: aggiungere `--poolOptions.forks.minForks=1`. (Nessuna riga scritta nei file delle lezioni: tocca solo il coordinatore.)

## Cosa NON è verificato

- Nessun controllo nel browser; la qualità della traduzione è di una sola mano (nessuna seconda lettura).
- Genere grammaticale di alcuni PNG dai testi inglesi: dove la descrizione parla di «this half-elf woman», «this dwarf» maschile ecc. ho seguito il pronome del testo.
- Testi molto lunghi di famiglia (draghi, geni, qlippoth, daemon, demoni): tradotti a mano ma identici tra le descrizioni; un errore in un paragrafo si ripete in tutte le copie.
- `AUDIT_FULL=1`, QA `qa:lingua-layout` e flussi: non lanciati.

## Da ricontrollare nel browser

Archivio creature in italiano (scheda GM): aprire Drago Adamantino (Giovane), Gigante del Fuoco, Nilith, Phistophilus, Rekhep, Nessari, Norna, Tristo Mietitore, Squadra di Tiratori Nani (Armi da Fuoco), Armigero dei Cavalieri Infernali e Mari Lwyd (testo Pwnco, nome della capacità): descrizione in italiano, misure in metri e chili, nessun resto di inglese.

## Decisioni richieste

Nessuna oltre alla tabella «DA DIRE» (si è già proceduto con la proposta).
