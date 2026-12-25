# Creature N1: nomi degli animali evocabili (tabella da approvare)

Stato: **approvati dall'utente 2026-12-02, in blocco** (tabella intera, comunicato dal coordinatore) e **scritti** in `creatures-summon.json` (62 nomi, Keff come voce unica, e 18 Colpi), `TRAIT_IT` (4 tratti), `creatures-original.json` (42 nomi, 2 Colpi in codice, 2 tratti), `monsterTextIt.ts` (nota «to Climb or Swim»); `docs/GLOSSARIO-IT.md` aggiornato; tolte a mano 10 righe di `testoIt.known.ts` (Astral, Fading Fox, Dinosaur ×2 righe, Minion, Tough Small Opossum, Two Tusk, Whippoorwill Piranha Swarm, le due «to Climb or Swim»). Test nuovo: `creatureN1.test.ts`. Dettagli di verifica in fondo. Misura sul codice vero (rese di `creatureNameIt`, `strikeNameIt`, `traitNameIt`) sui 388 animali evocabili.

Come leggere la colonna «Origine»: **già nei testi** = il nome è già scritto nei testi tradotti dei lotti 1-4 (`trad-evocati.md`, nomi di creatura approvati in blocco il 2026-11-20): approvandolo si riporta solo in `creatures-summon.json`, così titolo e testo coincidono; **nuova** = proposta di questa sessione; **in originale** = resta com'è (nome proprio, nome scientifico o di Golarion): va nel marcatore «resta in originale» (`creatures-original.json`), che l'audit legge, invece di una voce uguale all'inglese. Stile: lo stesso della tabella di oggi («Sciame di X», «X Gigante», «X di Luogo», nomi D&D italiani come Orsogufo, Bulette).

## Nomi di creatura (104 righe, Keff come voce unica): 23 già nei testi, 39 nuova, 42 in originale

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Trilobite | Trilobite | in originale | come «Sciame di Trilobiti» |
| Floolf | Floolf | in originale | nome proprio |
| Stickfoot | Stickfoot | in originale | nome proprio |
| Velociraptor | Velociraptor | in originale | nome scientifico |
| Yzobu | Yzobu | in originale | nome proprio (T) |
| Augdunar | Augdunar | in originale | nome proprio (T) |
| Blindheim | Blindheim | in originale | nome proprio (T) |
| Chetamog | Chetamog | in originale | nome proprio (T) |
| Cliffhunter Pteranodon | Pteranodonte Cacciatore di Scogliere | **nuova** | «Pteranodon» = Pteranodonte |
| Fading Fox | Volpe Evanescente | già nei testi | testi del lotto 2 |
| Giant Bloodseeker | Cercasangue Gigante | **nuova** | bloodseeker = insetto succhiasangue |
| Lady Shimmersnip | Lady Shimmersnip | in originale | nome di personaggio |
| Olobigonde | Olobigonde | in originale | nome proprio (T) |
| Pirate Gorilla | Gorilla Pirata | **nuova** | come «Scheletro Pirata Gigante» |
| Rosethorn Ram | Montone Spinarosa | **nuova** |  |
| Slurk | Slurk | in originale | nome proprio (T) |
| Throttled Blindheim | Blindheim Strozzato | **nuova** |  |
| Tough Small Opossum | Opossum Piccolo Robusto | **nuova** | come «Opossum Piccolo» |
| Two Tusk | Two Tusk | in originale | nome di personaggio |
| Whippoorwill Piranha Swarm | Sciame di Piranha di Whippoorwill | **nuova** | come «Anguilla Elettrica di Whippoorwill» |
| Ankhrav | Ankhrav | in originale | nome proprio (T) |
| Bloodseeker Swarm | Sciame di Cercasangue | **nuova** |  |
| Bloodsick Wild Dog | Cane Selvatico Malato di Sangue | **nuova** |  |
| Bunyip | Bunyip | in originale | creatura del folklore australiano (T) |
| Crying Cicada | Cicala Piangente | già nei testi | lotto 1 |
| Elderly Giant Tarantula | Tarantola Gigante Anziana | **nuova** | come «Tarantola Gigante» |
| Flynkett | Flynkett | in originale | nome proprio (T) |
| Hyaenodon | Hyaenodon | in originale | nome scientifico (T) |
| Kayajima Boar | Cinghiale di Kayajima | **nuova** |  |
| Keff The Lion (1-2) e (3-4) | Keff il Leone (1-2) / (3-4) | **nuova** | in tabella una voce sola, «Keff The Lion»: «(1-2)» e «(3-4)» sono qualificatori e restano |
| King Pirate Gorilla | Re Gorilla Pirata | **nuova** |  |
| Megalictis | Megalictis | in originale | nome scientifico (T) |
| Platecarpus | Platecarpus | in originale | nome scientifico (T) |
| Shadow-Tainted Pachycephalosaurus | Pachicefalosauro Contaminato dall'Ombra | **nuova** | «Pachicefalosauro» è la forma italiana |
| Slick | Slick | in originale | nome proprio |
| Ugvashi | Ugvashi | in originale | nome proprio (T) |
| Wolliped | Wolliped | in originale | nome proprio (T) |
| Damibwa | Damibwa | in originale | nome proprio (T) |
| Draft Lizard | Lucertola da Tiro | **nuova** | come «Cavallo da Sella» |
| Enraged Raven Swarm | Sciame di Corvi Infuriati | **nuova** | come «Sciame di Corvi» |
| Gigantopithecus | Gigantopiteco | **nuova** | come «Pteranodonte» |
| Hexworm | Hexworm | in originale | nome proprio (T) |
| Holdfast | Holdfast | in originale | nome proprio (T) |
| Lesser Giant Short-faced Bear | Orso dal Muso Corto Gigante Inferiore | **nuova** | come «Orso dal Muso Corto Gigante» |
| Mitflit Vermin Cavalry | Cavalleria di Parassiti Mitflit | **nuova** | Mitflit resta in originale (T) |
| Terror Shrike | Averla del Terrore | già nei testi | lotto 4 |
| Whippoorwill Giant Moray Eel | Murena Gigante di Whippoorwill | **nuova** |  |
| Blooddrunk Wild Dog | Cane Selvatico Ebbro di Sangue | **nuova** |  |
| Emperor Cobra | Cobra Imperiale | già nei testi | lotti 1-2 |
| Great Ironbill | Grande Becco di Ferro | già nei testi | lotto 4 |
| Irriseni Owlbear | Orsogufo Irriseno | **nuova** | come «Orsogufo» |
| Kayajima Daeodon | Daeodonte di Kayajima | **nuova** | come «Daeodonte» |
| Lion Visitant | Visitatore Leone | **nuova** | come «Visitatore Scimpanzé» (T) |
| Mage-Eater Worm Swarm | Sciame di Vermi Mangiamaghi | **nuova** | «verme mangiamaghi» (T) |
| Scroungefeather | Scroungefeather | in originale | nome proprio (T) |
| Spiny Eurypterid | Euripteride Spinoso | **nuova** |  |
| Sporeback Frog | Rana Dorso-Sporifero | già nei testi | lotto 2 |
| Taldan Cave Squirrel | Scoiattolo delle Caverne Taldano | già nei testi | «scoiattolo delle caverne» (T), «Taldano» aggettivo di Taldor |
| Veteran War Horse | Cavallo da Guerra Veterano | **nuova** | come «Cavallo da Guerra» |
| Blood Boar | Cinghiale del Sangue | già nei testi | lotto 4 |
| Fattened War Pig | Maiale da Guerra Ingrassato | **nuova** | «maiale da guerra» (T) |
| Hateful Bear | Orso Rancoroso | **nuova** |  |
| Magnegor | Magnegor | in originale | nome proprio (T) |
| Majungasaurus | Majungasaurus | in originale | nome scientifico (T) |
| Qadiran Camel Corps | Corpo di Cammelli Qadirano | già nei testi | «corpo di cammelli» (T) |
| Whippoorwill Con Rit | Con Rit di Whippoorwill | **nuova** | Con Rit resta in originale (T) |
| Bull of Zagresh | Toro di Zagresh | già nei testi | lotto 1 |
| Con Rit | Con Rit | in originale | nome proprio (T) |
| Empress Bore Worm | Verme Trivellatore Imperatrice | già nei testi | lotto 1 |
| Empress Ice Worm | Verme di Ghiaccio Imperatrice | già nei testi | lotto 1 (nei testi «del ghiaccio») |
| Empress Lava Worm | Verme di Lava Imperatrice | già nei testi | lotto 1 (nei testi «della lava») |
| Empress Mage-Eater Worm | Verme Mangiamaghi Imperatrice | già nei testi | lotto 1 |
| Empress Necral Worm | Verme Necrale Imperatrice | già nei testi | lotto 1 |
| Experienced Hound | Segugio Esperto | già nei testi | lotto 1 |
| Giant Coppermouth | Coppermouth Gigante | già nei testi | «coppermouth» in originale in tutti i lotti |
| Heavy Cavalry | Cavalleria Pesante | **nuova** |  |
| Megalania | Megalania | in originale | nome scientifico |
| Sportlebore Swarm | Sciame di Sportlebore | **nuova** | Sportlebore resta in originale (T) |
| Zetogeki | Zetogeki | in originale | nome proprio (T) |
| Anancus | Anancus | in originale | nome scientifico |
| Bulette | Bulette | in originale | nome D&D italiano (T) |
| Concert Frog | Rana da Concerto | già nei testi | lotto 1 |
| Hellknight Cavalry Brigade | Brigata di Cavalleria dei Cavalieri Infernali | **nuova** | «Cavalieri Infernali» (glossario) |
| Hexmoth | Hexmoth | in originale | nome proprio (T) |
| Krooth | Krooth | in originale | nome proprio |
| Mammoth Land Star | Stella di Terra Mammut | già nei testi | lotto 1 |
| Megaprimatus | Megaprimatus | in originale | nome proprio (T) |
| Rt5rrmn | Rt5rrmn | in originale | codice (T) |
| Toxic Sewer Gator | Alligatore Tossico delle Fogne | **nuova** |  |
| Aurumvorax | Aurumvorax | in originale | nome D&D (T) |
| Khravgodon | Khravgodon | in originale | nome proprio (T) |
| Roc | Roc | in originale | nome D&D italiano (T) |
| Therizinosaurus | Terizinosauro | già nei testi | lotto 3 |
| Boggard Dreadknot | Boggard Dreadknot | in originale | «Dreadknot» in originale (T); «Boggard» come tratto |
| Feral Krooth | Krooth Selvatico | **nuova** |  |
| Shredder Tyrannosaurus | Tirannosauro Dilaniatore | **nuova** | come «Tirannosauro» |
| Squirrelwind | Squirrelwind | in originale | nome proprio (T) |
| Primal Mantis | Mantide Primordiale | **nuova** | come «Mantide Gigante» |
| Sky Fisher | Pescatore del Cielo | già nei testi | lotto 1 |
| Vibrant Pup Swarm | Sciame di Cuccioli Vibranti | **nuova** |  |
| Lightning Turtle | Tartaruga Fulmine | già nei testi | lotti 1-2 |
| Skurg | Skurg | in originale | nome proprio (T) |
| Xulgath Dinosaur Cavalry | Cavalleria di Dinosauri Xulgath | **nuova** | Xulgath resta in originale come tratto |
| Benthic Worm | Verme Bentonico | già nei testi | lotto 1 |

«Gorilla» e «Orca» hanno già in tabella una voce uguale all'inglese: non servono.

## Colpi (20): 0 già nei testi, 18 nuova, 2 in originale

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Filament | Filamento | **nuova** |  |
| Quills | Aculei | **nuova** |  |
| Bill | Rostro | **nuova** | spada del pesce spada |
| Big Claw | Chela Grande | **nuova** | granchio eremita |
| Gem Spit | Sputo di Gemme | **nuova** |  |
| Thumb Spike | Spuntone del Pollice | **nuova** |  |
| Paddle | Pinna | **nuova** |  |
| Croak | Gracidio | **nuova** |  |
| Radula | Radula | **nuova** | organo della lumaca, termine italiano |
| Disgorged Mucus | Muco Rigurgitato | **nuova** |  |
| Hexbolt | Dardo del Maleficio | **nuova** | come «Vento di Polvere del Maleficio» (approvato) |
| Limb Spines | Spine degli Arti | **nuova** |  |
| b9000 | b9000 | in originale | codice (Rt5rrmn) |
| g7ujik | g7ujik | in originale | codice (Rt5rrmn) |
| Barbed Tentacles | Tentacoli Uncinati | **nuova** |  |
| Stylet | Stiletto | **nuova** |  |
| Squirrel | Scoiattolo | **nuova** |  |
| Stinging Tentacle | Tentacolo Urticante | **nuova** |  |
| Electrical Burst | Scarica Elettrica | **nuova** |  |
| Regurgitate | Rigurgito | **nuova** |  |

## Tratti (6): 0 già nei testi, 4 nuova, 2 in originale

Passano da `traitNameIt` (tabella `TRAIT_IT` in `src/utils/traitLabel.ts`); «Astral» è quello che si legge in «Archivio creature».

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| dinosaur | Dinosauro | **nuova** |  |
| minion | Tirapiedi | **nuova** | «minion» nelle regole = creatura sottoposta |
| troop | Truppa | **nuova** |  |
| boggard | Boggard | in originale | nome di stirpe (come l'app) |
| xulgath | Xulgath | in originale | nome di stirpe |
| astral | Astrale | **nuova** | già usato in un elenco di tratti degli oggetti |

## Capacità e righe composte

- **Capacità**: dei nomi di capacità degli animali manca solo **Yidsfh** (Rt5rrmn): proposta **in originale** (nome proprio; il lotto 4 degli evocati lo scrive già così).
- **Righe composte** (codice e tabella piccola, non sono nomi nuovi): «(+# to Climb or Swim)» → «(+# a Scalare o Nuotare)» in `monsterTextIt.ts`; «più stunning shock» → «più Scossa Stordente» era già coperta dal codice esistente (`monsterTextIt.ts:134`, `creatures-summon-abilities.json:258`), questa PR non la tocca.
- **Incantesimi**: i nomi italiani di Daze, Detect Magic e Telekinetic Hand esistono già in `spells.it.json` (i titoli sono stati chiusi da L0a): niente da approvare.

## Da fare dopo l'approvazione

1. Le voci «già nei testi» e «nuova» (creature e Colpi) in `creatures-summon.json`; i tratti in `TRAIT_IT`; le voci «in originale» in `creatures-original.json` (restano senza resa diversa e l'audit non le segnala).
2. Le due righe composte in `monsterTextIt.ts`, con test.
3. Dopo il merge, togliere da `testoIt.known.ts` le righe chiuse (10; le 2 di L0a sono già tolte): **fatto** in questo branch, a mano.

## Comandi eseguiti (con risultato)

- `npx tsc -b`: 0 errori.
- Test dell'area (`creatureN1`, `creatureOriginal`, `creatureNames.unique`, `monsterTextIt`, `summonLocalization`, `SummonPickerModal`): verdi; due rossi veri visti prima della correzione («Keff The Lion (1-2)» e «(3-4)»: erano qualificatori, non nomi: voce unica «Keff The Lion»; lo diceva `summonLocalization.test` sulla coerenza con l'archivio).
- `npm run test:guardie`: **verde** (principale 63 file, 3.712 test; audit 12 file, 160; isolati 1 file, 2).
- Audit `testoIt` a campione: rosso la prima volta sulla soglia di sicurezza («> 15» con 6 righe viste), abbassata a «> 5» con la riga di storia; poi **verde**. `AUDIT_FULL=1` non lanciato (prima del deploy).

test:guardie: esito verde.

## Test visti rossi prima del fix

- `creatureN1.test.ts` è nato rosso per i dati mancanti (Keff, vedi sopra); gli altri casi (tratti, marcatore, nota Climb/Swim) provano il comportamento finale e non sono stati visti rossi prima del codice.

## Checklist

1. Test rosso prima del fix: **parziale** (sopra). 2. Stringhe UI in due lingue: **n.a.** 3. Nomi inglesi nell'interfaccia: **sì**, chiusi i 10 casi di T22 della tranche N1. 4. Slug e `_id`: **n.a.** 5. Livello: **n.a.** 6. Pannello situazionale: **n.a.** 7. Dati calcolati non salvati: **sì**, solo tabelle di resa. 8. Desktop e mobile: **n.a.** (solo testi). 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**. 11. Regola dal manuale: **n.a.** 12. Advisor: **no** (lotto di dati approvati, nessuna scelta di design). 13. Estensione ad altri oggetti: **n.a.** 14. Test di tutta l'area: **sì**. 15. Tutte le strade dello stesso dato: **sì**: nomi e Colpi passano da `creatureNameIt`/`strikeTableNameIt` (foglia), tratti da `traitNameIt`, nota abilità da `monsterSkillsTextIt`. 16. Collisioni: **sì**: `creatureNames.unique.test` verde (nessun nome italiano doppio).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Selettore evocazioni in italiano: «Fading Fox» → «Volpe Evanescente», tratti «Dinosauro» / «Tirapiedi» in «Liv. N · Animale, Dinosauro»; Archivio creature: tratto «Astrale»; scheda con abilità «(+4 a Scalare o Nuotare)».

## Non verificato

Giro completo `AUDIT_FULL=1`, QA `qa:lingua-layout` e flussi (prima del deploy); le righe `lingua-layout-noti.json` non toccate.

## Decisioni richieste

Nessuna. Capacità: «Yidsfh» resta in originale (già nel lotto 4 degli evocati; il segnaposto vuoto nel lotto 2 del bestiario è preesistente e innocuo).
