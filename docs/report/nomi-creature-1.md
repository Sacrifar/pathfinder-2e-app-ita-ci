# Nomi delle creature, lotto 1 (ultima parola in s + Colpi)

Branch `claude/nomi-creature-1`. Divisione dei lotti: [lotti-nomi-creature.md](lotti-nomi-creature.md).

## Esito
- **Nomi base del lotto 1 senza resa: da 332 a 0.** Con l'elenco di lavoro (`NOMI_LOTTO=1`).
- **Colpi dell'elenco n246:**
  - 225 righe; il report n246 ne contava 226;
  - 222 tradotti;
  - 2 lasciati in originale: Scamp, TWANG!;
  - Splorch era già in `creatures-original.json`;
  - «Bile» resta «Bile», uguale in italiano.
  - Verifica: scansione di tutte le 6.121 creature dell'archivio con `strikeNameIt` (la strada dello schermo). Nessun altro Colpo dell'elenco resta inglese.
- **File `src/data/i18n/creature-names/lotto-1.json`:**
  - 221 nomi;
  - 222 Colpi;
  - 107 nomi in `original.names`;
  - 2 Colpi in `original.strikes`.
  - Conteggi dopo la revisione della #538 (sezione sotto). Prima erano 228 / 100, poi 212 / 116, poi 220 / 108.
- **Fixture QA:** `qaFixturesO3S6.ts` si aspettava «Seugathi Servant» invariato, ora è «Servitore Seugathi».
  - Il controllo «un nome fuori tabella resta com'è» ora usa un nome inventato («Qazzle Fixture Beast»), che non cambia quando si uniscono i lotti.
  - Nelle altre fixture e nei test nessun altro nome di creatura del lotto 1 è scritto in italiano. Ricerca: chiavi del lotto tra virgolette in `__fixtures__`, `*.test.*`, `scripts/qa`, `docs/audit`.
- **In più, nel codice comune:** `creatureNames.ts` trova un nome anche con maiuscole diverse da quelle della tabella.
  - I dati hanno «Terra-Cotta Soldier» accanto a «Terra-cotta Soldier» e «Prophet Of Set»: senza il ripiego serviva una seconda voce, che la guardia dei doppioni segnala come doppione.
  - Effetto collaterale: si risolvono anche 3 nomi del lotto 6 (il loro conteggio passa da 446 a 443). Nessun file degli altri lotti è toccato.
- **Nota per il coordinatore:** il messaggio del commit del lotto (a7c461e96) dice «220 nomi, 103 in originale». I numeri giusti sono quelli sopra; il commit non si riscrive.

## Scelte
**Già decise (glossario o tabella), riprese così:**
- Abysium = Abisio;
- Shrine / Street / Soul Skelm;
- le quattro Siktempora (più Anguish = dell'Angoscia, sullo stesso schema);
- Shabti Slayer, Bhanyada, Afziaka Stalker, Necrohulk Smasher, Svaryr Soldier, Speaker of Svaryr (Oratrice);
- Skinsaw Seamer = Cucitore Skinsaw;
- Bone Skipper, Giant Joro Spider, Watchmage Squadron, Rain-Scribe (Scrivano della Pioggia), The Scholar of Sorts (Lo Studioso), The Sculptor;
- Lava Spitter, Loan Shark, Stormdrinker, Wereant Sentinel, Tar Zombie Snatcher;
- Colpi: Barbed Trident, Cleaver, Dreamscythe, Drumstick, Ephemeral Claw, Fetch Weapon, Fleshwarping Concoction, Fleshy Slap, Ghostly Rapier, Hull, Incalculable Fangs, Ink Blade, Memory Shard, Naval Pike, Noxious Hand, Scything Blade, Shell Spikes, Shiv, Spinning Blade, Sunfire, Temporal Blast, Thousand Wounds, Venom Stream, Venomous Spit, Witchflame Caress, Bone Cannon, Birch Bundle;
- dalla tabella: Ghostly = Spettrale, Spectral = Fantasma, Tendril = Tentacolo, Jaws = Fauci;
- armi da `equipment.it.json`: Fiala di Acido, Fiala di Gelo, Fulmine in Bottiglia, Spadone, Fioretto, Lungofucile, Affilata, Tonante.

**Regole seguite:**
- ruolo prima della stirpe;
- Clockwork X = X a Orologeria;
- Swarm = Sciame di X;
- PNG con titolo tradotto nelle sole parole comuni (Capitana Salah, Capo Skrawng, Signor Snips, Dama Siccale, Ser Fredero Sinnet, Vicecancelliera Vikroti Stroh);
- organizzazioni in originale (Onyx Alliance, Scarlet Triad, Gilded Gunner, Blue Streak, Bellator Mortus).

## Allineamento ai testi italiani e al genere (richiesta del coordinatore)
Strumento: `confronta-nomi-lotto.cjs . 1 --genere`, lo script del coordinatore, letto prima di usarlo. Sola lettura: testi `creatures-*-texts` / `-descriptions` e pronomi delle descrizioni Foundry.

**Rese cambiate per seguire i testi già tradotti:**
- Ambush Spy / Scout → **Spia / Esploratore dell'Imboscata** (testi: «la spia dell'imboscata»)
- Blighted Speaker in Spores → **Portavoce delle Spore Appestato**
- Blue Streak Sentry → **Sentinella Blue Streak**
- Crawling Slurry → **Melma Strisciante**
- Daemonic Skinner → **Skinner Daimonica** (glossario: si traduce solo il descrittore; femminile, she=6)
- Feral (Sea) Skull Swarm → **Sciame di Teschi (Marini) Ferali**
- Fetchling Sneak / Deadly / Ruthless → **Ladruncolo Fetchling (Letale / Spietato)** (prima «Fetchling Furtivo», corretto dalla revisione: Sneak = Ladruncolo, come Drow e Mitflit Sneak)
- Goblin / Morlock Scavenger → **Rovistatore Goblin / Morlock**
- Mummy Prophet Of Set → **Mummia Profeta di Set**
- Ninth Army Soldier → **Soldato della Ninth Army** (organizzazione in originale, come nei testi)
- Palace Skelm → **Skelm di Palazzo**
- Scamp Shrapnel → **Mitraglia di Scamp**

**In originale come nei testi, perché sono individui o prestiti** (dopo le regole delle revisioni, sotto):
- Ashen Swale, Sharkskin, Smiler, Sparkeater: PNG unici;
- Stonemaker: un basilisco con nome, «Variant basilisk», nei testi senza articolo;
- i sei Shuyookh (Faydhaan, Ifrit, Jaathoom, Jabali, Jann, Kizidhar Shuyookh): prestito, come i nomi dei geni; nei testi «il faydhaan shuyookh».

**Genere** (pronomi della descrizione Foundry, più «female» nel blurb):
- Vice-Chancellor Vikroti Stroh → **Vicecancelliera** (she=12).
- Syndara the Sculptor → **Syndara lo Scultore** (he=29; prima «la Scultrice»).
- Captain Salah → **Capitana Salah**. Il blurb dice «Female centaur»; i pronomi sono assenti, per questo la prima passata non l'aveva vista. Modello: «la Capitana Conziva» del glossario.
- Già al femminile e confermati: Diskrasia l'Affilata, Fabrina la Filatrice, Alta Matriarca / Matriarca Szvetneera, Dama Siccale, Sahni Sposa-del-Mare, Oratrice di Svaryr, Tehialai-Ladra-di-Navi, Sorella Aldori.
- Già al maschile e confermati: Ser Fredero Sinnet.
- Neutri o senza titolo: Halbrux Vistalunga ed Emorga Onniveggente sono donne, ma il nome non ha genere.

## Revisione della #538 (0 alte, 2 medie, 3 basse), corretta sullo stesso branch
- M1: Fetchling Sneak / Deadly / Ruthless = **Ladruncolo Fetchling (Letale / Spietato)**. Testi allineati (4 frasi, bestiario lotto-1: «il ladruncolo fetchling»).
- M2: Bhanyada Scavenger = **Rovistatore Bhanyada**. Testi allineati (2 frasi, tranche l45: «il rovistatore bhanyada»).
- B1: Kaneepo = **Kaneepo lo Snello**. Nessun testo lo cita col vecchio epiteto; la capacità «Passo Viscido» resta.
- B2: **Principessa Sweetie**, fuori da «original».
- B3: **Archibugio Affilato di Colpo Potente**.
- Test: aggiunte le cinque rese al test a schermo del lotto 1. Test del lotto (6 file, 2.386 test) verdi; `test:guardie -- --skip-audit` verde in 247 s sul commit a3ab19692 (74 file, 4.334 test; isolati verdi).

## Regole delle revisioni dei lotti 3, 4 e 6 (messaggio del coordinatore)
Scansione: tutte le creature del lotto 1, con rarità, blurb e descrizione Foundry (script vite-node nello scratchpad, `genere.ts` e `blurb.ts`).
1. **Genere dei titoli:** cercato «female» / woman / lady / queen / mother nel blurb e nella descrizione. Unico titolo da cambiare: Capitana Salah (sopra).
2. **Tipi comuni tradotti anche se i testi li lasciano in inglese.** Si tolgono da «original» e si traducono:
   - Mu Spore, Skinstitch, Spellskein: tipi, non individui. Tornano le rese di prima (Spora Mu, Cucipelle, Matassa di Incantesimi).
   - Skitterstitch, Shatterling, Scarecophagus, Scalliwing: nomi inglesi composti, rese nuove (Nomi DA DIRE).
   - Restano in originale, perché individui o prestiti:
     - Lyrma Swampwalker, Semyon, Skebs, Sronwa, Sallowdrudge («Human dock worker»), Shanchek («Female xulgath thoughtmaw»), Stonemaker: individui, anche se la rarità non è «unique»;
     - Skulk: è anche un tratto di stirpe, e il lotto 5 ha già «Skulk Raider» = «Predone Skulk»;
     - Skum e i nomi del folklore (Sasquatch, Shantak, Sigbin…): prestiti;
     - Seetangeist e Sturzstromer: prestiti tedeschi.
3. **Titoli seguiti dal nome:** Boss Skrawng e Mr. Snips tornano tradotti, **Capo Skrawng** e **Signor Snips**.
   - Aggettivi di stirpe: Dwarf Smith → **Fabbro Nanico**, come nei testi («il fabbro nanico»). La tabella storica ha però «Guerriero Nano», «Incantapietre Nano», «Ranger Elfo»: da uniformare in un lotto a parte, se il coordinatore conferma la regola.
   - Halfling, Goblin, Grippli, Anadi non hanno un aggettivo italiano.
   - Ulfen, Azlanti e Aldori restano: sono etnie o organizzazioni, come nel glossario («soldato ulfen»).
   - Nel lotto 1 non ci sono Enforcer, Tough, Thug né Mauler. «Tough Leaded Skeleton» è un aggettivo, «Scheletro Impiombato Robusto».
4. **Organizzazioni in originale** (revisione del lotto 5): nel lotto 1 lo erano già: Ninth Army, Onyx Alliance, Scarlet Triad, Gilded Gunner, Blue Streak, Bellator Mortus.
   - L'utente ha deciso che le organizzazioni traducibili andranno in italiano, in un lotto unico dopo l'unione dei nomi.
   - Queste sei sono quindi da riprendere in quel lotto.
5. **PNG unici con nome di parole comuni in originale** (revisione del lotto 5, come «Pups»):
   - **Princess Sweetie** era passata in originale, ma la revisione della #538 ha deciso **Principessa Sweetie**: il titolo si traduce, il nome proprio no.
   - Restano tradotti:
     - gli epiteti dopo un nome proprio (Diskrasia l'Affilata, Kaneepo lo Snello, Halspin il Punto);
     - i titoli descrittivi senza nome proprio (Lo Studioso, Lo Scultore, Statua del Vecchio, Bastone Affamato, Ombra della Torre di Guardia), come «The Caretaker = il Guardiano» del glossario.

**Testi che andrebbero cambiati (non toccati):**
- Anadi Seeker: i testi dicono «l'anadi cercatore». La tabella segue la regola N2 (ruolo prima): **Cercatore Anadi**.
- Mu Spore: «il mu spore» (tranche l01) → «la spora mu».
- Skinstitch: «lo skinstitch» (tranche l06) → «il cucipelle».
- Skitterstitch: «lo skitterstitch» (bestiario lotto-2, tranche l30) → «il cucisciame»; anche «Veleno di Skitterstitch» (bestiario lotto-2) → «Veleno del Cucisciame».
- Spellskein: «lo spellskein» (bestiario lotto-1 e lotto-2, tranche l37) → «la matassa di incantesimi».
- Scarecophagus (tranche l41) → «lo spaventasarcofago»; Shatterling (tranche l31) → «il frantumino»; Scalliwing (tranche l64) → «l'ala birbante».
- Mr. Snips (bestiario lotto-1 e lotto-2, tranche l32) → «Signor Snips»; Boss Skrawng (bestiario lotto-1 e lotto-2, tranche l33) → «Capo Skrawng».
- Siegebreaker: i testi dicono «spezzaassedio», con due «a». La tabella ha **Spezzassedio**.
- Skin Shifter: i testi dicono «il mutapelle», ma «Mutapelle» è già lo Skinslough. La tabella ha **Cangiapelle**: i testi del Skin Shifter andrebbero allineati.
- Gli altri casi segnalati dallo script non sono discordanze vere:
  - il testo usa un nome breve: Abyssal Bunny Swarm «coniglietti», Giant Lightning Serpent «il serpente»;
  - o parla di un'altra creatura: Husk Shield, Lady Siccale, Leng Spider, Servant, Young Sea Serpent.

## Nomi DA DIRE (scelte nuove; scelta consigliata = quella nel file)
Le rese allineate ai testi italiani (sezione sopra) non sono ripetute qui.

**Nomi tolti da «original» per le regole delle revisioni** (alternativa: restare in originale come nei testi)
- Boss Skrawng → **Capo Skrawng**; Mr. Snips → **Signor Snips**
- Captain Salah → **Capitana Salah**
- Dwarf Smith → **Fabbro Nanico**
- Mu Spore → **Spora Mu**
- Scalliwing → **Ala Birbante**: piccolo couatl, gioco su «scallywag» = birbante
- Scarecophagus → **Spaventasarcofago**: spaventapasseri + sarcofago, costrutto con una mummia dentro
- Shatterling → **Frantumino**: folletto degli specchi
- Skinstitch → **Cucipelle**; Skitterstitch → **Cucisciame**: lo skitterstitch ospita uno sciame di animali, stessa famiglia del cucipelle
- Spellskein → **Matassa di Incantesimi**

**Nomi**
- Athamaru Swab → **Mozzo Athamaru**
- Bandit Skullcracker → **Spaccacrani Bandito**
- Bshez "Sand Claws" Shak → **Bshez "Artigli di Sabbia" Shak** (soprannome tradotto, come Dita Nere)
- Corrupt Shieldmarshal → **Maresciallo dello Scudo Corrotto**
- Cunning Vampire Spawn → **Progenie Vampirica Scaltra**
- Diskrasia The Sharp → **Diskrasia l'Affilata**
- Emorga All-Seer → **Emorga Onniveggente**
- Fabrina The Spinster → **Fabrina la Filatrice**
- Fuming Sludge → **Melma Fumante** (diversa da Crawling Slurry, «Melma Strisciante» come nei testi)
- Halbrux Far-sight → **Halbrux Vistalunga**
- Halspin the Stung → **Halspin il Punto**
- Hold Sergeant → **Sergente della Roccaforte**
- Husk Shield → **Scudo Guscio**
- Kaneepo the Slim → **Kaneepo lo Snello** (revisione della #538; prima «il Viscido»: nei testi la sua capacità Slimstep è «Passo Viscido»)
- Princess Sweetie → **Principessa Sweetie**
- Bhanyada Scavenger → **Rovistatore Bhanyada** (Scavenger = Rovistatore, Razziatore è Reaver; prima «Razziatore»)
- Khefak Scuttler → **Khefak Zampettante**
- Lady → **Dama** (Dama Siccale)
- Old Man Statue → **Statua del Vecchio**
- Razortoothed Shark → **Squalo Dentirasoio**
- Sahni Bride-Of-The-Sea → **Sahni Sposa-del-Mare**
- Sahreg the Dirge Screamer → **Sahreg l'Urlatore del Lamento**
- Siegebreaker → **Spezzassedio**
- Skin Shifter → **Cangiapelle** («Mutapelle» è già lo Skinslough)
- Starved Staff → **Bastone Affamato**
- Tehialai-Thief-of-Ships → **Tehialai-Ladra-di-Navi**
- Toxic Snapjaw → **Fauci Scattanti Tossiche**
- Xulgath Spinesnapper / Stoneliege → **Spezzaspine / Signore della Pietra Xulgath**
- Adamantine Sentinel → **Sentinella di Adamantio**
  - Esiste già «Adamant Sentinel» = «Sentinella d'Adamantio», un'altra creatura.
  - I due nomi differiscono solo per «di»/«d'». La guardia dei doppioni non lo vede, perché confronta le stringhe esatte.
  - Alternativa: «Sentinella Adamantina».

**Colpi**
- Arm Gun → **Pistola del Braccio**
- Bore (Cannoniere a Orologeria) → **Canna**: è la canna arroventata del cannone
- Bolt (Chaos Falcon) → **Dardo**
- Electrical Discharge → **Scarica di Corrente**: «Scarica Elettrica» è già Electrical Burst
- Enchanting Wisps → **Fiammelle Incantatrici**
- Ghost Claw → **Artiglio del Fantasma**: «Artiglio Fantasma» è Spectral Claw
- Keen Striking Arquebus → **Archibugio Affilato di Colpo Potente** (revisione della #538; prima senza «di»)
  - È l'unico Colpo del lotto con «Striking».
  - Nella tabella storica restano «Bastone +1 Colpo Potente» e «Lancia Sacra Colpo Potente», senza «di»: da uniformare fuori da questo lotto, se la forma con «di» vale per tutti.
- Negative Ray → **Raggio del Vuoto** (Remaster: negativo → vuoto)
- Phantom Hand → **Mano Fantasmatica**: «Mano Fantasma» è Spectral Hand
- Radiant Ray → **Raggio Radioso**: «Raggio Radiante» è Radiant Beam
- Ram (Animated Flame, scamp del fuoco) → **Speronata**
- Vacuum Sickle → **Falce del Vacuo**: «Falce del Vuoto» è Void Sickle
- Wrathful Toss (tipo) → **Lancio Furente (Contundente / Perforante / Tagliente)**
- Gli altri Colpi sono nomi comuni diretti: Mela, Mattone, Libro, Boccale di Peltro, Martelletto, Bisturi…

**Restano in originale (107 nomi; da approvare, come vuole la nota di `creatures-original.json`)**
- **Lasciati in inglese come nei testi italiani (11):** Ashen Swale, Sharkskin, Smiler, Sparkeater, Stonemaker, Faydhaan / Ifrit / Jaathoom / Jabali / Jann / Kizidhar Shuyookh.
- **PNG:** Sallowdrudge, Shanchek, Skebs, Adimar Scarnetti, Aecora Silverfire, Akila Stormheel, Alak Stagram, Bharlen Sajor, Bolti Sorrinson, Charn Scarnetti, Darricus Stallit, Delaraius Solzakarr, Dyzallin Shraen, Farah Al-Saleel, Fasiel Ibn Sazadin, Huldrin Skolsdottir, Imeckus Stroon, Jervis Stoot, Joon-seo, Kieragan Skross, Lyrma Swampwalker, Maralictor Marius Salutio, Meleeka Sanvara, Ruzadoya Swiftmane, Sabora Sharkosa, Sacuishu, Sakuachi, Salathiss, Sappil, Saviya, Scathka, Seddek, Semyon, Sepoko, Serraleth, Sezruth, Shirota, Silaqui, Silene, Simandu, Skarja, Skibrellon, Sonnorae, Sorvinaesen, Sotroz, Sounrel, Strak, Suhko, Sulvik, Svetlana, Sylvarindarian, Wrin Sivinxi, Wynsal Starborn, Yoh Souran.
- **Soprannomi o nomi unici lasciati come sono:** Scarhorn, Shankfingers, Silverhand Salvo, Sparkles, Splintershank, Stoneriver.
- **Tipi di creatura senza parola italiana o nomi del folklore:** Baobhan Sith, Cat Sith, Cu Sith, Sanzuwu, Sard, Sasquatch, Scalathrax, Scrit, Seetangeist, Shaitan, Shantak, Shinigami, Shisagishin, Shoggti, Shotalashu, Shulsaga, Shurrizih, Siabrae, Sigbin, Silsyche, Simurgh, Skulk, Skum, Slana, Sojiruh, Solar, Somnalu, Soniphak, Speiroikos, Sronwa, Ssumzili, Stelemora, Sthira, Straugh, Sturzstromer, Suvarden.
- **Colpi:** Scamp, TWANG!.

## File cambiati
| File | Cosa |
|---|---|
| `src/data/i18n/creature-names/lotto-1.json` | nomi, Colpi, elenchi «original» |
| `src/utils/creatureNames.ts` | ripiego senza maiuscole; `hasCreatureBaseNameIt` (dalla correzione del conteggio) |
| `src/utils/creatureNameLots.test.ts` | test del ripiego e test a schermo del lotto 1 (`creatureNameIt`, `strikeNameIt`) |
| `src/utils/__fixtures__/qaFixturesO3S6.ts` | attesa «Servitore Seugathi»; controllo «fuori tabella resta com'è» con un nome inventato |
| `docs/report/nomi-creature-1.md` | questo report |

## Proposta: fixture che non si rompono a ogni lotto
Le fixture QA che controllano un nome di creatura scritto a mano in italiano cambiano a ogni unione di un lotto. Due modi per evitarlo:
1. **Per i controlli «resta in inglese»:** un nome inventato («Qazzle Fixture Beast»), fatto qui in O3S6. Non dipende da nessuna tabella.
2. **Per i controlli «si traduce»:** confrontare con la tabella invece di scrivere la resa.
   - Esempio: `expect(creatureNameIt('Seugathi Servant')).toBe(allCreatureNamesIt()['Seugathi Servant'])`, più `.not.toBe('Seugathi Servant')`.
   - Il test controlla la strada (il nome arriva dalla tabella e non resta inglese) senza fissare la parola.
   - La resa esatta la sorvegliano già le guardie dei lotti e `creatureNames.unique`.
   - Resterebbero scritte a mano solo le rese approvate che il test deve proteggere apposta (D1, L0a).
   - Non l'ho applicato alle altre fixture: oggi nessun'altra contiene nomi del lotto 1.

I file del Passo A (divisione) sono descritti in `lotti-nomi-creature.md`.

## Comandi eseguiti
- Elenco di lavoro e conteggi: `NOMI_LOTTO=1 npx vitest --run src/utils/creatureNameLots.test.ts …`, lotto 1 a 0.
- Scansione dei 225 Colpi su tutte le creature: script vite-node nello scratchpad (`colpi.ts`). Ha dato anche danni e creature di ogni Colpo, per scegliere i nomi dei Colpi generici.
- Termini vietati del glossario (`glossario-vietati.json`, 48 regole) applicati a nomi e Colpi del lotto: 0 violazioni. Il file non è `*.it.json`, come `creatures-summon.json`, quindi la guardia del glossario non lo legge da sola.
- Test pertinenti, `--poolOptions.forks.maxForks=2`, sullo stato finale del lotto: 24 file, 2.583 test verdi (30 saltati).
  - File: `creatureNameLots`, `creatureNames.unique`, `creatureNamesFl`, `creatureOriginal`, `summonLocalization`, `creatureShadeAstral`, `creatureN5`, `summonTexts`, `BattleFormTab.t23.dom`;
  - `src/data/i18n/luoghiGolarion`, `src/data/i18n/nomiDuplicati`, tutti i `GMMonsterStatBlock*` (12 file), `qaFixtures`.
  - Dopo l'ultima modifica (Princess Sweetie) rilanciati `creatureNameLots`, `creatureNames.unique`, `creatureOriginal` e `qaFixtures`: 4 file verdi.
  - La prima esecuzione dichiarata nel report (11 file, 200 test) aveva tre percorsi sbagliati: in realtà erano girati 8 file. Corretto qui.
- `check:delegato --base origin/lavoro/migliorie-6` sul Passo A: tsc -b 0 errori, eslint 0, fixture QA verde.
- `test:guardie -- --skip-audit` (via `aspetta-pc-libero.sh`) sul commit d8b377e59: tutto verde in 366 s; principale 74 file, 4.334 test verdi; isolati verdi.

## Checklist
1. Test rosso prima del fix: sì.
   - Il test a schermo del lotto 1 e quello del ripiego sulle maiuscole controllano nomi che sulla base restano inglesi; vedi sotto.
2. Stringhe in entrambe le lingue: sì. In inglese il nome resta quello dei dati; l'italiano è nel file del lotto.
3. Nomi inglesi nell'interfaccia italiana: sì. Il lotto 1 è a 0; restano in inglese solo i nomi «original» elencati sopra.
4. Slug e `_id`: n.a. Le chiavi sono nomi inglesi.
5. Livello: n.a.
6. Righe del pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a. per il codice. I nomi passano da `creatureNameIt` / `strikeNameIt` in entrambe le viste (righe nel browser sotto).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì. Conteggi presi dal file (221 / 222 / 107 / 2) e dal test di elenco.
11. Regola dal manuale: n.a. Sono nomi; i dubbi sono nei «Nomi DA DIRE».
12. Advisor: sì (sezione Advisor).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì. Lanciati i test che leggono nomi e Colpi delle creature (elenco sopra).
15. Tutte le strade dello stesso dato: sì.
    - Lettori seguiti: `creatureNameIt` (archivio GM, evocazioni, iniziativa) e `strikeNameIt` (riga degli attacchi);
    - `isLeftOriginal` (audit dei testi) e `testoItLib` (lessico dell'audit).
16. Collisioni e doppioni: sì.
    - Guardia dei doppioni su tutti i file: due doppioni trovati e corretti (Mutapelle → Cangiapelle; Terra-Cotta Soldier → ripiego sulle maiuscole).
    - Splorch era già «original»: tolto dal lotto.

## Test visti rossi prima del fix
- `creatureNameLots.test.ts › lotto 1: nomi e Colpi a schermo in italiano…`:
  - nasce con i dati del lotto;
  - sulla base (a2bd5e4f5) `creatureNameIt('Captain Salah')` e `strikeNameIt('Pewter Mug')` restituivano l'inglese: lo mostra l'elenco di lavoro (332 nomi) e la scansione dei Colpi (225 inglesi) fatti prima di scrivere il file.
- `creatureNameLots.test.ts › il nome si trova anche con maiuscole diverse…`: prima del ripiego la guardia «una chiave in un posto solo» era rossa su «terra-cotta soldier», e serviva la voce doppia.
- `creatureNames.unique.test.ts` è stata rossa su «mutapelle ← Skinslough / Skin Shifter» e «soldato di terracotta», prima delle correzioni.

## Da ricontrollare nel browser
1. GM → Archivio creature, italiano, cercare «Palace Skelm» (Elite). Atteso: «Skelm di Palazzo Élite». A 1440 e 375.
2. GM → Archivio creature, «Barkeep» (Pfs): l'attacco «Boccale di Peltro».
3. GM → Archivio creature, «Infested Clockwork Heap». Attesi gli attacchi «Lancio Furente (Contundente)», «(Perforante)», «(Tagliente)».
4. GM → Archivio creature, «Terra-Cotta Soldier» e «Terra-cotta Soldier». Atteso: entrambi «Soldato di Terracotta».
5. Iniziativa della scheda del giocatore con un nemico del lotto 1 (es. «Locust Swarm»). Atteso: «Sciame di Locuste».

## Non verificato
- Browser (righe sopra).
- `tsc -b` dopo il Passo A: il controllo di check:delegato era sul Passo A, non sul lotto. Il lotto aggiunge solo dati e due funzioni piccole.
- `test:isolated` non lanciato. `creatureNames.ts` e `creatureOriginal.ts` importano ora 6 JSON in più (piccoli): se tocca la scansione del modulo di avvio lo dice la CI.
- Suite completa e audit: controlli del coordinatore.

## Advisor
1 consultazione prima del Passo B. Cosa ha cambiato:
- `check:delegato` lanciato sul Passo A (tsc verde);
- avviso al coordinatore sulle maiuscole;
- elenco dei Colpi ricostruito (225 righe, non 224);
- scansione dell'archivio per i Colpi generici;
- chiavi copiate dall'elenco;
- verifica a schermo dei Colpi;
- doppioni vicini nei «Nomi DA DIRE»;
- elenco degli «original» nel report.
