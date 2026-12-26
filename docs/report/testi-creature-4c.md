# Testi delle creature, sotto-lotto 4c (Myth-Speaker liv. 4 e seguenti)

Branch `claude/testi-creature-4c`, da `9c381b1a0`.

## Esito

- **205 descrizioni** (30.488 parole) tradotte in 4 file: `creatures-descriptions/n4c-01` (42), `n4c-02` (59), `n4c-03` (77), `n4c-04` (27). Da tradurre nel sotto-lotto: 0.
- **4 testi di capacità** in `creatures-tranche-texts/n4c-01.it.json` (Faceglomph, Shockodile, due Splorch) e i 3 nomi di capacità nel campo `names`.
- Sotto-lotto chiuso: `"c"` in `creature-text-lots/lotto-4.json`.
- Brano condiviso tradotto una volta sola e riusato (stesso testo = stessa resa): api gigantesche, creature dipinte, guardiani stigi/keribos, palinthanos, maschere di Norgorber, jorogumo, figlio della mente, skelm, naga guardiano, bugbear, animali risorti, drake, efreeti, bande criminali. I blocchi già tradotti da altri lotti (drake e centauri di `n1a`, oggetti animati) sono stati ripresi alla lettera.

## DA DIRE (inglese → proposta)

Si è proceduto con la proposta consigliata.

| Inglese | Proposta | Dove / nota |
|---|---|---|
| hero-god | **eroe-dio** (pl. eroi-dei) | Iblydos (Myth-Speaker): 8 descrizioni |
| shade (spirito dei morti) | **ombra** | Amneros |
| stygian guardian | **guardiano stigio** | keribos, eumenide, omorphos |
| Marshes of Memory / Glades of Euphoria | **Paludi della Memoria** / **Radure dell'Euforia** | luoghi tradotti (decisione 2026-12-02); Amneros, Amnaia, Bothrios, Bailax, Koinon, Tavdrinos, Duskfathom, Nagajor, Orv, Alkenstar restano in originale |
| Shadow Plane | **Piano delle Ombre** | lurker in light |
| keribos, thalison, scynoxthis, imentesh, kishi, jorogumo, rusalka, vilderavn, palinthanos, tabellia, karumzek, zimiezek, azarpal, furnerico, ockomlire, rezzelki, blodeuwedd, pukwudgie, vermlek, kithangian, invidiak, brimorak, dandasuka, kurobozu, scrit | **invariabili, in minuscolo con l'articolo** («i keribos», «le rusalka») | nomi di creatura non in tabella (restano in originale) |
| eumenid | **eumenide** (pl. eumenidi) | già in tabella |
| Mask of Norgorber | **maschera di Norgorber** | maschere, Father Skinsaw resta in originale (come nel resto dei testi) |
| Godsrain | **Pioggia degli Dei** | palinthanos (già nel progetto: 2 usi) |
| leggenda del rezzelki «deathlicker» | **leccamorte** | Rezzelki |
| Faceglomph (ability) | **Faceglomph** (resta, come Splorch e il bestiario) | revisione #560 |
| Shockodile (ability) | **Scossodrillo** | gioco di parole shock + crocodile |
| Splorch (ability) | **Splorch** (resta) | onomatopea, come nel Colpo già deciso con D1 |
| Treat Wounds (prova di abilità) | **Curare Ferite** | già in uso |
| Crafting | **Artigianato** | già in uso |
| brain collector | **collezionista di cervelli** (revisione #560) | Dohv-Dranna; Outer Rifts = Fratture Esterne; fey = fata/fate/fatato (mai «folletti», che sono pixie); Dominion of the Black = Dominio del Nero (dal brief) |
| Dedizione dell'archetipo, Hag Eye / Heartstone / changeling | **Occhio di Megera / Pietracuore / Cangiante** | rese già nel progetto |

Regole aggiunte dalle revisioni (applicate): famiglie di draghi come `dragonKinds` (draghi Blu, Bianchi, Umbrali, di Salamoia); unità abbreviate (m, kg); folletto per pixie; Shadow Plane = Piano delle Ombre (Netherworld = Oltretomba; corretto dal coordinatore); mai «allineamento» (indole/società buone). Controllati senza occorrenze: fey, Gravelands, Cocytus, Ironfang, Earthfall, pit fiend, thunderbird. Nota: «oltretomba» minuscolo in Amneros indica l'aldilà in generale, non il Piano delle Ombre.

Nomi PNG, divinità e luoghi di Golarion restano in originale (Pharasma, Norgorber, Erastil, Sarenrae, Torag, Desna, Mammon, Ghlaunder, Abaddon…).

## Comandi eseguiti

- `npx vite-node scripts/extract-creature-lot.mjs -- --lotto 4c`: 205 descrizioni, 4 testi, 4 file.
- `node scripts/merge-creature-lot.mjs --file n4c-01..04 --from …`: 42 + 59 + 77 + 27 voci scritte, 0 vuote.
- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts --poolOptions.forks.maxForks=2`: 27 test verdi.
- `TESTI_LOTTO=4c npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`: 7 test verdi; 4c: 0 descrizioni e 0 testi da tradurre; nessuna chiave orfana.
- `git merge origin/lavoro/migliorie-6` (pulito), `allinea-creature-lot.mjs --lotto 4c` (68 voci riscritte) e `--tutti` (8 voci di n5a-01/02/04 riallineate alle rese 4c, che hanno priorità: file toccati fuori dall'elenco), `--verifica`: 0 frasi in conflitto; n4c ha 23 voci non allineabili con frasi condivise (tetto 25).
- Guardie nuove: `creatureDragonKinds` e `creatureDescriptionsShared` verdi; glossarioVietati reso verde (necromante/necromanzia, Piano Materiale → Universo, status → prestigio, Father Skinsaw → Padre Scuoiatore).
- `npm run test:guardie -- --skip-audit`: tutto verde in 409 s (dopo il merge e le correzioni).

## Cosa NON è verificato

- `tsc -b`, lint, `test:isolated` completo, `audit:effects`, suite completa, QA nel browser.
- La qualità delle traduzioni è di una sola mano; i testi lunghi (urdefhan, skelm, naga, kishi, rakshasa) vanno riletti da un'altra sessione.
- «Grim Rictus» nelle tabelle della base 9c381b1a0 ha ancora la forma vecchia («Guardia del Ponte dei Grim Rictus»), corretta nella #539 unita: nei testi 4c il nome non compare, quindi nessun effetto.

## Lezione nuova / Candidato hook

- Lezione nuova: `docs/lezioni/` — «`sed -i` è bloccato anche sui file dello scratchpad se il percorso contiene il repo: per i file di appoggio usare Edit». (Non scritta: la lista breve la modifica solo il coordinatore.)

## Da ricontrollare nel browser

- Archivio creature in italiano (Myth-Speaker liv. 4+): aprire Keribos, Eumenide, Maschera di Blackfingers, Rezzelki, Pyrkaion: la descrizione è in italiano e le misure sono in metri/chili (rezzelki 90 cm × 1,5 m, daeodonte 3 m e 1.000 kg, efreeti 3,6 m e 1.000 kg).
- Carcaras (stabilized ochre jelly e black pudding): i testi «Shockodile» e «Splorch» compaiono in italiano nelle capacità.

## Decisioni richieste

Nessuna (tutte le scelte nuove sono nella tabella «DA DIRE»).
