# Testi creature 4a: descrizioni di Lost Omens, Book of the Dead, Rage of Elements e altri

## Esito

Tradotte in italiano **tutte le 169 descrizioni del sotto-lotto 4a** (30.221 parole inglesi, circa 32.750 parole italiane), in 4 file: `n4a-01` (39), `n4a-02` (41), `n4a-03` (63), `n4a-04` (26) in `src/data/i18n/creatures-descriptions/`, più i **2 testi di capacità** di `src/data/i18n/creatures-tranche-texts/n4a-01.it.json` (Ti Shõn dello Shui Gui e Miasma dell'Arcidrago Cornuto; i nomi delle due capacità restano in originale in `names`). Ora 4a ha 0 testi e 0 descrizioni inglesi rimaste e la lettera `"a"` è in `chiusi` di `src/data/i18n/creature-text-lots/lotto-4.json` (la guardia `creatureTextLots` lo verifica). Un commit per file completo, l'ultimo anche per `lotto-4.json`; un commit finale con le correzioni della revisione dell'advisor e dei termini decisi dal coordinatore.

Nessun altro file toccato (niente glossario, `creature-names`, codice).

## Regole seguite

- Distanze in metri e pesi in chili, abbreviati come nell'app («9 m», «15 kg», «7,5 km»; 1 ft = 0,3 m, 5 ft = 1,5 m, 1 lb = 0,5 kg, 1 miglio = 1,5 km: 3 ft = 90 cm, 30 lb = 15 kg, 20 ft = 6 m, 60 ft = 18 m, 24 ft = 7,2 m, 3.000 lb = 1.500 kg, 5 miglia = 7,5 km, 10 miglia = 15 km, 10 tonnellate per Fafnheir); dadi, numeri e CD identici all'inglese.
- Termini ricorrenti del coordinatore: Heaven = Cielo, Great Beyond = Grande Aldilà (non compare), Material Plane = Universo, rampage = scorribanda (non compare), Dominion of the Black = Dominio del Nero (non compare), geniekin (non compare), the Eldest in originale; necromante (mai «negromante»). Termini decisi dalle revisioni: **fey = fata/fate o «essere fatato»**, mai «fey» in italiano (15 occorrenze corrette: beiran, Spring-Heeled Jack, biloko/eloko, corbayrant, Krampus, waldgeist); Shadow Plane = Oltretomba (già usato); nessun «allineamento», nessun Earthfall, Gravelands, Cocytus, Ironfang, pixie, sprite, pit fiend, thunderbird nei testi di 4a. Parole vietate dal glossario evitate: «status» (→ «prestigio»), «rifocalizzarsi» (→ «recuperare le energie»).
- Nomi delle creature e ruoli dalle tabelle `creature-names` (es. «Razziatore Bentonico», «Cannoniere a Orologeria», «Libertino Cadaverico», «Orsogufo», «Strappapelle», «Ossa Violiniste», «Cercasangue», «Draghetto delle Pozze di Marea», «Drake Domestico/Parassita»). **I nomi che non sono nelle tabelle restano in originale nel testo**, anche quando sembrano traducibili: Augdunar, Walcofinde, Beiran, Jiidon, Kasesh, Ugvashi, Karina, Rompo, Shui Gui, Temteki, Asanbosam, Zinba, Nue, Kuworsys, Peng, Kun, Imugi, Pixiu, K'nonna, Manananggal, Mamlambo, Aoyin, Polong, Waldgeist, Vorvorak, Taljjae, **Desert's Howl, Melfesh Monster, Kallas Devil**, Spring-Heeled Jack, ecc. (le proposte italiane sono in DA DIRE).
- Termini dal glossario: Ossario, Oltretomba, Primo Mondo, Ferita del Mondo, Espansione Mwangi, Monti dei Cinque Re, Regni Splendenti, Mare Interno, Terre Impossibili, Distese del Mana, Terre Oscure, Costruttore della Cripta, Piano del Metallo/dell'Acqua, Megera dell'Inverno, Mietitore della Reputazione, Piaga Sepolcrale, Signori Elementali, signore dei demoni, forgiacarne/forgiato nella carne, lucertoloidi, wapiti. Invariati come da glossario: Highhelm, Kyonin, Vudra, Jalmeray, Irrisen, Tian Xia, Absalom, Taldor, Cheliax, Tanglebriar, daemon, sahkil, ghoul, herexen, yaoguai, shemhazian, gestalt. «Abisso» (non «Fratture Esterne») in tutto il testo: i testi delle ombre di Monster Core usano «Fratture Esterne», vedi DA DIRE.
- Famiglie di draghi («Young, Spellcaster») rese nel testo come in 2b e senza cambiare il nome della creatura: con la resa di `dragonKinds` (`creatures-summon.json`, che `creatureNames` compone a schermo): draghi di brina, gementi, della palude, del sottosuolo, del mare, esecutori, saggi, del cielo, vorpal, della gioia, del giuramento, del desiderio, sovrani, del tempo, umbrali, visir; **drago corona di tempesta** (come deciso dal coordinatore nella revisione di 2b, al posto dell'originale «stormcrown dragon»).
- Testi condivisi tradotti **identici ovunque** (uniti da script a partire dal testo già tradotto): coda dei draghetti (perla, pozze di marea, parassita), kaava, anadi (cacciatore, saggio, anziano), charau-ka (guerriero, accolito, macellaio), mantidi orchidea, Mosquito Witch (4 voci), Taljjae (8 voci), wyrmwraith (due voci), animali risorti (coniglio e segugio), mummificazione (gatto, mummia decrepita, mummia di ghiaccio), zombie semplici (serpente, guscio, avvizzito, lord, orsogufo), decapitati, accoliti/ierofanti immortali, herexen (ecclesiarca e campione caduto), ghoul, scheletri, mortici. Il lupo sarkoriano è allineato al lupo di Monster Core già tradotto (n1a-02). I paragrafi sugli scheletri e sui fantasmi usano le stesse parole di 2b (scheletro di coleottero, titano scheletrico, fantasma affamato): confronto automatico con i file di 2b, 0 differenze.
- Refusi dell'inglese nei dati («flrst», «TDahak's», «sakhils», «selfsustaining», «decadesold») tradotti col senso giusto.
- Luoghi e titoli tradotti secondo la regola «tradurre ovunque» (vedi DA DIRE per i nuovi).

## DA DIRE (termini e nomi nuovi: inglese → proposta, scritta come consigliata)

| Inglese | Proposta | Dove |
|---|---|---|
| Rime / Wailing / Bog / Underworld / Sea / Executor / Sage / Sky / Vorpal / Delight / Oath / Wish / Sovereign / Time / Umbral / Vizier Dragon | draghi di brina / gementi / della palude / del sottosuolo / del mare / esecutori / saggi / del cielo / vorpal / della gioia / del giuramento / del desiderio / sovrani / del tempo / umbrali / visir (nel testo, come `dragonKinds`; il nome della creatura è composto a schermo da `creatureNames`) | n4a-02, n4a-03 |
| Stormcrown Dragon | drago corona di tempesta (nel testo; decisione del coordinatore su 2b) | n4a-02 |
| Land of the Linnorm Kings | Terre dei Re dei Linnorm | n4a-01 (beiran), n4a-03 (Fafnheir) |
| Sky Citadel (Highhelm) | Cittadella del Cielo | n4a-01 (augdunar) |
| Kaava Lands | Terre dei Kaava | n4a-01 (kaava pigmeo) |
| Carnival of Tears | Carnevale delle Lacrime | n4a-01 (beiran) |
| Eternal Winter of Irrisen | Inverno Eterno di Irrisen | n4a-01 (beiran) |
| Depths (Highhelm) | Profondità | n4a-01 (lucertola da tiro) |
| Forgeheart (regno di Torag nel Cielo) | Cuore della Forgia | n4a-03 (Grande Difensore) |
| Winterwall Glacier | Ghiacciaio Muro d'Inverno | n4a-03 (Krampus) |
| Clicking Caverns | Caverne Ticchettanti | n4a-03 (carrozza bruco) |
| Spear of the Destroyer's Flame | Lancia della Fiamma del Distruttore | n4a-03 (Cuetzmonquali) |
| Age of Darkness / Age of Creation | Era dell'Oscurità / Era della Creazione | n4a-02, n4a-03 |
| Grand Duchy of Alkenstar | Granducato di Alkenstar | n4a-03 (cannoniere a orologeria) |
| Embaral Ocean / Ivory Sea / Okaiyo Ocean / Songil Sea / Boundless Sea / Brackish Emperor | Oceano Embaral / Mare d'Avorio / Oceano Okaiyo / Mare Songil / Mare Sconfinato / Imperatore Salmastro | n4a-02 (drago di mare) |
| Corroded Core / Wall of Heaven / empyreal dragon | Nucleo Corroso / Muro del Cielo / drago empireo | n4a-02 (drago del cielo) |
| Rough Beast / Dawnflower / Father of Creation / Green Mother | Bestia Rozza (come la scheda di Rovagug) / Fiore dell'Alba / Padre della Creazione / Madre Verde | n4a-02, n4a-03 |
| Mother Jaguar (Kazutal) | Madre Giaguaro | n4a-04 (campione caduto) |
| Him Who Gnaws (Kabriri) | Colui che Rode | n4a-04 (sacerdote di Kabriri) |
| pace drake | drake «da passo» | n4a-02 (sciame di drake parassiti) |
| **Desert's Howl** (nome proprio di creatura non in tabella, lasciato in originale) | L'Ululato del Deserto | n4a-03 (Desert's Howl, progenie ululante) |
| **Melfesh Monster** (idem) | Mostro di Melfesh | n4a-02 |
| **Kallas Devil** (idem) | Diavolo di Kallas | n4a-02 |
| Mwangi Jungle | Giungla Mwangi (accanto a Espansione Mwangi del glossario) | n4a-02 (biloko) |
| Vault Builders / vault seeds | Costruttori della Cripta / semi di cripta | n4a-03 |
| Gorilla King / High Throne / Thousand and One Ships | Re Gorilla / Trono Alto / Mille e Una Navi | n4a-02, n4a-03 |
| Storm King / Father of Linnorms | Re delle Tempeste / Padre dei Linnorm | n4a-03 (Fafnheir) |
| Archaic Azlanti / High Azlanti | azlanti arcaico / alto azlanti (High Azlanti compare in n4a-02, drago gemente) | n4a-01, n4a-02 |
| Guide di pronuncia (es. «Ti Shõn») | adattate all'italiano, nome in originale | n4a-01 |
| Fratture Esterne (Monster Core, testi delle ombre) / Abisso | in 4a resta «Abisso»; i testi delle ombre di Monster Core usano «Fratture Esterne»: unificare? | n4a-01..04 |
| Mosquito Witch (The Hemoprophet / Legion Leech / Swarm Seer) | restano in originale (nome di PNG, come in glossario); nel testo «emoprofeta» | n4a-02 |
| Wylderhearts | resta in originale (organizzazione, rinvio al lotto organizzazioni) | n4a-01 (beiran) |
| Rolling Wheel | resta in originale (compagnia di artisti, rinvio al lotto organizzazioni) | n4a-01 (lucertola da tiro) |
| Tian, Minata, Tian-Sing, Thuvia, Shimmerford, Riverton, Heldren, Falcon's Hollow, Ustalav, Casmaron, Geb, Nex, Quantium, Arcadia, Highhelm, Kenebres, Khorramzadeh | in originale | vari |
| Ti Shõn, Miasma (capacità) | restano come sono: `names` uguale all'originale | creatures-tranche-texts/n4a-01 |

Se una proposta cambia, vanno aggiornate solo le frasi indicate (ricerca testuale nei 4 file).

## Correzioni dopo la revisione dell'advisor

Applicate dopo la prima consegna delle traduzioni: nomi non in tabella rimessi in originale (Desert's Howl, Melfesh Monster, Kallas Devil); Fafnheir «oltre 10 tonnellate» (era 9); sviste di senso (wyrmwraith «non incatenati», skinskitter «messe alle strette», goldpebble con alchimista donna e «propria creatrice», kasesh «un'unica idea fissa», karina «praticò il cannibalismo», lacedon «subacqueo»); paragrafi su scheletri e fantasmi allineati a 2b; fey → fata/fatato; «status» e «rifocalizzarsi» tolti; stormcrown → drago corona di tempesta.

## Correzioni dopo la revisione #550

Famiglie di draghi rese come `dragonKinds` (urlanti → gementi; di palude → della palude; del sottomondo → del sottosuolo, anche nel pixiu; di mare → del mare; del diletto → della gioia): 7 voci di n4a-02. «High Azlanti» = «alto azlanti» (l'azlanti arcaico è Archaic Azlanti). Rough Beast = «Bestia Rozza». «sunrod» non compare. Dopo il merge di `origin/lavoro/migliorie-6`: `allinea-creature-lot --lotto 4a` (4 voci riscritte: eloko, skeletal-soldier, skeletal-mage, drake-skeleton), `--verifica`: restano 17 conflitti, **tutti fra n4a e n5a** (n5a-01 «the-beast», n5a-04 «willowshore-waldgeist»: il file di ordine più basso vince, quindi va riallineato il 5a dopo l'unione del 4a), nessuno fra 4a e le altre lettere. `creatureDragonKinds.test.ts` verde (3 test).

## Comandi eseguiti (con risultato)

- `npm run test:guardie -- --skip-audit` (prima delle correzioni): 73 file su 74 verdi, 4.351 test verdi, 1 rosso: `glossarioVietati` («status» ×2, «rifocalizzarsi» ×1 nei miei testi), corretto.
- Dopo le correzioni, `npx vitest run src/utils/creatureTextLots.table.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts src/i18n/glossarioVietati.test.ts --poolOptions.forks.maxForks=2`: 4 file, 63 test verdi.
- `npx vitest run src/data/i18n/luoghiGolarion.test.ts --poolOptions.forks.maxForks=2`: 16 test verdi.
- `npx vitest run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts src/utils/creatureDescriptions.orphans.test.ts --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`: 2 file, 7 test verdi.
- Confronto automatico delle frasi inglesi uguali: dentro 4a 0 differenze; contro i file di 2b (soglie 60 e 80 caratteri) 0 differenze.
- Ricerca di residui («fey», «Ululato del Deserto», «Mostro di Melfesh», «Diavolo di Kallas», «stormcrown»): nessuno.
- `loadSites.test.ts` resta rosso per un commit precedente (corretto in #541), non è lavoro di 4a.

## Checklist

1. Test rosso prima del fix: **n.a.** (dati di traduzione; le guardie esistenti coprono). 2. Stringhe UI in due lingue: **n.a.** 3. Nomi inglesi nell'interfaccia: **sì**, descrizioni tutte in italiano. 4. Slug e `_id`: **sì** (id di ogni voce invariato, lo controlla l'orfano isolato). 5. Livello: **n.a.** 6. Pannello situazionale: **n.a.** 7. Dati calcolati non salvati: **sì**. 8. Desktop e mobile: **n.a.** 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**. 11. Regola dal manuale: **n.a.** (traduzione; nessuna regola cambiata). 12. Advisor: **sì**, una revisione prima della chiusura; le correzioni sono qui sopra. 13. Estensione ad altri oggetti: **sì**: stessi testi condivisi uniformi in tutto il sotto-lotto, con le tranche già tradotte (lupo) e con 2b (scheletri, fantasmi). 14. Test di tutta l'area: **sì**. 15. Tutte le strade dello stesso dato: **sì**: descrizioni lette solo da `creatureDescriptionIt`, capacità da `creatureTextFiles`. 16. Collisioni: **sì**: nessuna descrizione in due file.

## Test visti rossi prima del fix

n.a.: nessun codice cambiato. La guardia di `chiusi` sarebbe rossa con la lettera «a» e anche una sola descrizione o testo di capacità inglese rimasto; è verde con tutto tradotto. `glossarioVietati` è stato visto rosso sui miei testi e corretto.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

1. Archivio creature in italiano, aprire «Pygmy Kaava»: «circa 90 cm» e «15 kg», senza «piedi» né «libbre».
2. Aprire «Augdunar»: «1,35 m», «200 e 300 kg», nomi di luogo in italiano (Monti dei Cinque Re, Cittadella del Cielo).
3. Aprire «Pearl Dragonet», «Tidepool Dragonet» e «Pest Drake Swarm»: l'ultimo paragrafo sui draghetti è identico nelle tre schede.
4. Aprire i quattro «Mosquito Witch» e gli otto «Taljjae»: il paragrafo iniziale è identico in tutti.
5. Aprire «Shui Gui» e «Horned Archdragon»: le capacità Ti Shõn e Miasma mostrano il testo italiano (6 m per l'aura, «tiro salvezza base su Tempra CD 43»).
6. Aprire «Kasesh (Stone)»: elenco degli incantesimi innati con i nomi italiani (Oscurità, Cecità, Calamità Fantasmatica…).
7. Aprire «Beiran» e «Eloko»: nessun «fey» nel testo (fate, esseri fatati).
8. Aprire «Stormcrown Dragon (Young, Spellcaster)»: nel testo «drago corona di tempesta».
9. Lingua inglese: le stesse schede mostrano ancora il testo originale.

## Non verificato

Qualità di una sola mano: serve la revisione di un'altra sessione, in particolare sui testi lunghi (Augdunar, Beiran, Ratajin, Krampus, i draghi del cielo e di mare, Pest Drake Swarm). Nessun controllo nel browser, `AUDIT_FULL=1`, QA e flussi non lanciati; `tsc -b`, lint e suite completa restano alla CI/coordinatore (nessun codice toccato). Non ho controllato i termini «fey» ecc. nelle descrizioni di altri sotto-lotti.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato hook: `vitest --config vitest.isolated.config.ts … --poolOptions.forks.maxForks=2` (senza `minForks`) → aggiungere `--poolOptions.forks.minForks=1` (nel brief di 4a il comando ora lo include). Nessuna riga nuova.
- Candidato strumento: lo script che compone le code condivise per marcatore (`@@TALJ@@`, `@@DRAGONET_TAIL@@`, …) copiando la frase già tradotta dal primo file, e quello che confronta le frasi inglesi uguali di tutte le tranche (anche di altri rami) con la loro resa italiana (`coerenza`): usati qui in ogni passata, tenuti nello scratchpad; varrebbe metterli in `scripts/` (il controllo di coerenza come guardia). Un altro candidato: una guardia che segnala «fey», «status» e simili nei testi creature prima della PR (il glossario vietato copre solo alcuni termini).

## Decisioni richieste

Le righe «DA DIRE» qui sopra (nomi di luoghi, titoli e famiglie di draghi nuovi; Abisso o Fratture Esterne; proposte per Desert's Howl, Melfesh Monster, Kallas Devil).
