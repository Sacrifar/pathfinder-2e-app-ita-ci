# Testi creature 2b: descrizioni di Monster Core 2 e Bestiary

## Esito

Tradotte in italiano **tutte le 210 descrizioni del sotto-lotto 2b** (32.931 parole inglesi, circa 35.600 parole italiane), in 4 file: `n2b-01` (54), `n2b-02` (53), `n2b-03` (59), `n2b-04` (44) in `src/data/i18n/creatures-descriptions/`. Il sotto-lotto non ha testi di capacità (0): `creatures-tranche-texts/` non è toccato. Ora 2b ha 0 descrizioni inglesi rimaste e la lettera `"b"` è in `chiusi` di `src/data/i18n/creature-text-lots/lotto-2.json` (la guardia `creatureTextLots` lo verifica). Un commit per file completo, più uno per `lotto-2.json`.

Nessun altro file toccato (niente glossario, `creature-names`, codice).

## Regole seguite

- Distanze in metri, pesi in chili, **abbreviati come nell'app («9 m», «1.000 kg», «7,5 km»), mai «9 metri» o «chili»** (corretto dopo la revisione di #545; restano per esteso solo «metri quadrati» e i «chilometri» senza numero), con la regola di `lotti-testi-creature.md` (1 ft = 0,3 m, 1 lb = 0,5 kg, 1 miglio = 1,5 km: 16 ft = 4,8 m, 40 ft = 12 m, 2.000 lb = 1.000 kg, 25.000 lb = 12.500 kg, 6 tonnellate = 6 tonnellate); dadi, numeri e CD identici all'inglese.
- Termini decisi dalle revisioni: Heaven = Cielo, Material Plane = Universo, rampage = scorribanda, necromante (mai «negromante»); nomi di creatura e ruoli dalle tabelle (troll a due teste, drake del deserto, serpente di mare, ballerino).
- Nomi delle creature dalle tabelle `creature-names` (es. «Wraith della Guerra», «Mago a Orologeria», «Schiavo Nosferatu», «Sterminatore Brulicante», «Acrobata Aereo Strix», «Scultore della Terra»). I 101 nomi che non sono nelle tabelle (Tikbalang, Adlet, Gug, Imentesh, le famiglie di draghi, ecc.) restano in originale nel testo.
- Termini dal glossario: Ossario (Boneyard), Oltretomba (Netherworld), Fucina della Creazione, Universo, Piano delle Ombre, Fiume delle Anime, Fiume Stige, Cavaliere della Morte/Carestia, gli Abbandonati, Primo Mondo, viandante sciame, progenie del peccato, pozzo delle rune, metallo celeste, ecc. Invariati come da glossario: agathion, azata, daemon, kami, oni, div, sahkil, darvakka, velstrac, einherji, ghoul, caligni, owb, coatl, Eldest.
- Testi condivisi con altre creature tradotti **identici ovunque** (uniti da script a partire dal testo già tradotto): boilerplate delle megere (storm/winter/blood/moon hag), dei velstrac (ostiarius, evangelist, sacristan, interlocutor), dei viandanti sciame (skittering slayer, worm prophet, thousand thieves), dei girtablilu (sentry e seer), dei troll (due teste, jotund), dei giganti, delle ninfe (esperide, regina delle lampadi), dei draghi/ravener, dei kami (zuishin, sakugami), dei darvakka (vanyver, sykever), degli psicopompi (shoki, eseneth), dei sahkil (pakalchi, ximtal), dei meccanismi a orologeria (mago e drago), dei cavalieri tombali, degli scheletri, delle bestie evocate di Monster Core («Le regole per creare un fantasma iniziano a pagina 160 di Monster Core»).
- Refusi dell'inglese nei dati («f gures», «fnd», «quetion», «upwards1», «fend») tradotti col senso giusto.

## DA DIRE (termini e nomi nuovi: inglese → proposta, scritta come consigliata)

| Inglese | Proposta | Dove |
|---|---|---|
| Whisper / Coral / Resurrection / Despair / Phase / Cinder / Rune / Requiem Dragon | draghi del sussurro / di corallo / della resurrezione / della disperazione / di fase / di cenere / runici / del requiem (nel testo, come `dragonKinds` di `creatures-summon.json`; il nome della creatura «(Young, Spellcaster)» resta in originale: non è nelle tabelle) | n2b-02, n2b-03 |
| Great Old Ones | Grandi Antichi | n2b-01 |
| Forest of Spirits | Foresta degli Spiriti | n2b-01 |
| Crown of the World | Corona del Mondo (già usato altrove) | n2b-03 |
| World's Edge Mountains | Montagne del Margine del Mondo | n2b-03 (leone grisantiano) |
| Jaathoom Empire / Reverient Empire of Lost Nights | Impero Jaathoom / Impero Reverient delle Notti Perdute | n2b-03 (tempesta del destino) |
| Night Lodge / Night Hunt / Twilight Lodge | Loggia Notturna / Caccia Notturna / Loggia del Crepuscolo | n2b-04 (sumbreiva) |
| Wellsprings of One | Sorgenti dell'Uno | n2b-04 (fonte del tutto) |
| House Thrune | Casata Thrune | n2b-04 (wemmuth) |
| Pirate Queen (Besmara) | Regina dei Pirati | n2b-03 (valchiria) |
| Gray Master | Maestro Grigio (già nel glossario) | n2b-04 |
| nightshade (alias dei darvakka) | ombre notturne | n2b-04 (vanyver, sykever) |
| stormcrown dragon | draghi corona di tempesta (come `dragonKinds`; decisione del coordinatore nella revisione di #545) | n2b-02 (girtablilu) |
| Tian Xia, Minkai, Erutaki, Nirmathas, Molthune, Mendev, Cheliax, Taldor | in originale | vari |

Se una proposta cambia, vanno aggiornate solo le frasi indicate (ricerca testuale nei 4 file).

## Comandi eseguiti (con risultato)

- `npx vitest --run src/utils/creatureTextGuards.test.ts --poolOptions.forks.maxForks=2` dopo ogni file: **12 test verdi** (unità non metriche, dadi e numeri, resti di annotazioni, nessuna copia dell'inglese, una descrizione in un solo file).
- `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts --poolOptions.forks.maxForks=2`: **3 file, 27 test verdi**.
- `npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`: **2 file, 7 test verdi** (senza `minForks=1` la config isolata dà «options.minThreads and options.maxThreads must not conflict»).
- `npm run test:guardie -- --skip-audit` (3 giri): il primo ha trovato un rosso vero, `glossarioVietati`: «negromante/negromantiche» (termine vietato) nelle descrizioni; corretto in «necromante/necromantiche». Giro sullo stato quasi finale: **73 file su 74 verdi, 4350 test verdi, isolati 2 file verdi**; unico rosso `src/data/i18n/loadSites.test.ts` («solo loadGameData, il cambio lingua e il modale… chiamano loadContentTranslations()»), **non causato da questo lavoro**: elenca `utils/creatureTextLotsExtract.ts` (aggiunto dal commit di divisione 75a0f4a57, da cui parte il branch) come quarto chiamante; lo risolve chi possiede quel file o il test. Dopo l'ultimo giro: sostituzioni «Universo»/«scorribanda» e controllo mirato `creatureTextLots.table` + `creatureTextGuards` + `glossarioVietati`: **3 file, 57 test verdi**.
- Controllo di coerenza dei paragrafi condivisi (script nello scratchpad, sola lettura sui file di tutte le altre tranche): per ogni frase inglese di almeno 80 caratteri in comune tra una voce di 2b e una tradotta prima, la frase italiana è ora identica. Primo giro: 53 coppie diverse (soprattutto tra n2b-01 e il resto); 80 frasi uniformate in 27 voci; ora **0 differenze**.
- Controllo nomi di creatura e ruoli contro le tabelle `creature-names`: corretti «draghetti del deserto» → «drake del deserto», «serpenti marini» → «serpenti di mare», «troll bicefalo» → «troll a due teste», «danzatori» → «ballerini», «enorme fucina» → «enorme fornace».

## Checklist

1. Test rosso prima del fix: **n.a.** (dati di traduzione; le guardie esistenti coprono). 2. Stringhe UI in due lingue: **n.a.** 3. Nomi inglesi nell'interfaccia: **sì**, descrizioni tutte in italiano. 4. Slug e `_id`: **sì** (id di ogni voce invariato, lo controlla l'orfano isolato). 5. Livello: **n.a.** 6. Pannello situazionale: **n.a.** 7. Dati calcolati non salvati: **sì**. 8. Desktop e mobile: **n.a.** 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**. 11. Regola dal manuale: **n.a.** (traduzione; nessuna regola cambiata). 12. Advisor: **sì**: prima della PR ha trovato frasi condivise non uniformi tra n2b-01 e il resto, nomi da riallineare alle tabelle, errori di senso (valchirie «scelte dei caduti», «rivolta di fiori», «macelleria») e la regola 0,5 kg per libbra: tutto corretto. 13. Estensione ad altri oggetti: **sì**: stessi testi condivisi uniformi in tutto il sotto-lotto. 14. Test di tutta l'area: **sì**. 15. Tutte le strade dello stesso dato: **sì**: descrizioni lette solo da `creatureDescriptionIt`. 16. Collisioni: **sì**: nessuna descrizione in due file.

## Test visti rossi prima del fix

n.a.: nessun codice cambiato. La guardia di `chiusi` sarebbe rossa con la lettera «b» e anche una sola descrizione inglese rimasta; è verde con le 210 tradotte.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

1. Archivio creature in italiano, aprire «Gug»: nella scheda la descrizione è in italiano, con «4,8 m» e «1.000 kg», senza «piedi» né «libbre».
2. Aprire «Wemmuth»: «6 tonnellate», «1.800 m», «4,5 m».
3. Aprire «Moon Hag» e «Storm Hag»: il paragrafo sulle megere («Le megere sono strani predatori…») è identico nelle due schede.
4. Aprire «Girtablilu Seer» e un altro testo condiviso (Interlocutor, Sacristan): gli elenchi velstrac/girtablilu sono identici.
5. Aprire «Sumbreiva» e «Tennin»: nomi di luogo e piani in italiano (Loggia del Crepuscolo, Nirvana, Universo, Cielo per Heaven), nessun nome inglese in mezzo al testo tranne i nomi propri.
6. Lingua inglese: stesse schede mostrano ancora il testo originale (nessuna descrizione sparita).

## Non verificato

Qualità di una sola mano: serve la revisione di un'altra sessione, in particolare sui testi lunghi (Tupilaq, Animate Dream, Spinosaurus, Gug, Wemmuth). Nessun controllo nel browser, `AUDIT_FULL=1`, QA e flussi non lanciati; `tsc -b`, lint e suite completa restano alla CI/coordinatore (nessun codice toccato).

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: `vitest --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` (senza `minForks`) → aggiungere `--poolOptions.forks.minForks=1` (la lezione c'è già in `docs/LEZIONI-AGENTI.md` e in `docs/lezioni/qa-browser-5.md`; il brief dava il comando senza minForks). Errore ripetuto, nessuna riga nuova.
- Decisione richiesta/segnalazione: `loadSites.test.ts` rosso per `utils/creatureTextLotsExtract.ts` (vedi Comandi): non è di questo lavoro.
- Candidato strumento: script che compone i testi condivisi (boilerplate di megere, velstrac, viandanti sciame, giganti) copiando la frase già tradotta da un altro file per marcatore, invece di riscriverla (usato qui in 6 passate, tenuto nello scratchpad).

## Decisioni richieste

Le righe «DA DIRE» qui sopra (nomi delle famiglie di draghi e dei luoghi nuovi).
