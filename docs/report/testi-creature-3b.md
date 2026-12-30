# Testi creature, lotto 3, sotto-lotto 3b (T22)

Terza consegna del compito «testi creature» (prima parte: `docs/report/lotti-testi-creature.md`, misura e divisione in 6 lotti da 3 sotto-lotti; sotto-lotto 1a: `docs/report/testi-creature-1.md`, PR #541). Qui: traduzione del **sotto-lotto 3b**, su un branch nuovo (`claude/testi-creature-3b`) tagliato da `9c381b1a0`, quindi con la correzione di `loadSites` già dentro.

## Esito

- **194 descrizioni di creature tradotte in italiano** (30.636 parole inglesi → 33.701 italiane), in 4 file nuovi: `src/data/i18n/creatures-descriptions/n3b-01.it.json` (43), `n3b-02.it.json` (39), `n3b-03.it.json` (50), `n3b-04.it.json` (62; in gran parte PNG).
- **2 testi di capacità tradotti** (Obsessive Researcher: Monomania e Idée Fixe) in `src/data/i18n/creatures-tranche-texts/n3b-01.it.json`, con i due nomi nella mappa `names` (Monomania → Monomania, Idée Fixe → Idea Fissa).
- Sotto-lotto 3b **chiuso**: `src/data/i18n/creature-text-lots/lotto-3.json` ora ha `"chiusi": ["b"]`. La guardia pesante conferma 3b: 0 descrizioni da tradurre, 0 testi di capacità da tradurre.
- Restano nel lotto 3: **3a** e **3c** (non toccati). Nessun file dei lotti 1, 2, 4, 5, 6, né di `creature-names` (PR #539) o dei file esistenti di `creatures-tranche-texts`, è stato modificato.
- Metodo come in 1a: ogni descrizione tradotta a mano da me (nessuna traduzione automatica), con un generatore nello scratchpad che usa costanti per i paragrafi condivisi e rilegge dai file già tradotti i paragrafi identici (skelm, sfingi, rune viventi, Piano Astrale, mortici, vermi trivellatori, tsukumogami). Misure in metri e chili, «su Tempra/Riflessi/Volontà», condizioni e nomi di incantesimo maiuscoli, scuole di magia come in `spellText.ts` (conjuration = evocazione, evocation = invocazione), termini vietati dal glossario evitati.

## Comandi eseguiti

| Comando | Esito |
|---|---|
| `npx vitest --run src/utils/creatureTextLots.table.test.ts src/utils/creatureTextGuards.test.ts src/utils/creatureChunks.test.ts src/i18n/glossarioVietati.test.ts src/data/i18n/loadSites.test.ts` (maxForks=2) | 5 file, 66 test; una prima corsa aveva 1 rosso (`glossarioVietati`: «status» in `palace-skelm`, corretto in «prestigio»), poi `glossarioVietati` rilanciato da solo: 36 test verdi |
| `TESTI_LOTTO=3b npx vitest --run --config vitest.isolated.config.ts src/utils/creatureTextLots.test.ts` (1 fork, 6 GB di heap) | 5 test verdi (3b: 0 da tradurre) |
| `TESTI_LOTTO=3b npx vitest --run --config vitest.isolated.config.ts src/utils/creatureDescriptions.orphans.test.ts` (1 fork, 6 GB di heap) | 2 test verdi (nessuna chiave orfana) |
| `npm run test:guardie -- --skip-audit` (stato finale) | vedi sotto «Guardie complete» |

Nota: i due test isolati lanciati insieme con 2 fork hanno fatto uscire un worker (`Worker exited unexpectedly`, probabile memoria); uno alla volta con 1 fork sono verdi.

Controlli aggiuntivi fatti con script nello scratchpad (non nel repo): 88 frasi inglesi condivise fra voci diverse tradotte in modo identico (0 diverse); nessuna unità imperiale né «Will/Fortitude/Reflex» nel campo `it`; i nomi propri lasciati in inglese nel testo (Crown of the World, River Kingdoms, Impossible Kingdom of Jalmeray, Dongun Hold) sono stati allineati alle rese già usate nel repo; scuola di magia sbagliata («evocazione ardente» per Evocation) corretta in «invocazione ardente».

Numeri: le 194 descrizioni sono tutte nuove (nessuna era già tradotta da lotti precedenti).

## Guardie complete

`npm run test:guardie -- --skip-audit`: principale 73 file verdi su 74 (611 s), isolati 2 file verdi (157 s). Unico rosso: `formeTestiIt` («danni da veleno persistenti» in `wizard-sponge-toxic-lair`, corretto in «danni persistenti da veleno»); il file `formeTestiIt.test.ts` rilanciato da solo dopo la correzione: 6 test verdi. La corsa completa **non** è stata ripetuta dopo questa correzione di una frase.

## Adeguamento alla revisione della #541 (merge del branch 1a corretto)

Dopo aver unito `claude/testi-creature-1-11172a` (commit 2a4e80b98) nel 3b:

- **Frasi condivise**: `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 3b` ha riscritto 4 voci di `n3b-01` (megalictis, piranha-swarm, megatherium, spiny-eurypterid: 8 frasi uguali a quelle di d01, che vince); `-- --verifica`: 0 conflitti in tutto il repo. Voci con numero di frasi diverso fra EN e IT (non allineabili): 32 in tutto il repo, sotto il limite di 40 della guardia.
- **Piano Materiale → Universo** (nuova regola `creature-piano-materiale`): 11 voci corrette («sul Piano Materiale» → «nell'Universo», «con l'Universo»…): eunemvro, namorrodor, vulpinal, harmona, munagola, japalisura, misery-siktempora, dramofir, nikaramsa, ouroboros (+ la forma minuscola in vulpinal).
- **«allineamento»** (nuova regola `creature-allineamento`, file n*): in crossroads-guardian il testo inglese dice «alignment»; reso «cambiando anche natura e capacità» (vedi DA DIRE).
- Dopo il merge finale del branch 1a (#541b, con la guardia delle famiglie di draghi e il tetto per sotto-lotto): `allinea --lotto 3b` 0 voci da riscrivere, `--verifica` 0 conflitti (non allineabili nel 3b: 11, sotto il tetto di 25); `npm run test:guardie -- --skip-audit` **verde** sullo stato finale (principale + isolati).
- Controllati e già a posto: nessun «Paradiso» riferito a Heaven (il «paradiso» minuscolo di kovintus-geomancer è il nome comune), nessun «Grande Oltre», nessun «fey» (fate/fatato), nessun «9 metri» / «2 chili» dopo cifre, Shadow Plane = Oltretomba, Gravelands = Terre Tombali; nomi di creature confrontati con le tabelle `creature-names`.

## Cosa NON è verificato

- **Nessun controllo nel browser**: le descrizioni non sono state viste nella scheda del GM (vedi «Da ricontrollare nel browser»).
- **Peso dei chunk in italiano**: i 194 testi nuovi finiscono nei chunk esistenti (`creatureChunks.test.ts` verde), ma il peso complessivo delle descrizioni (circa 540.000 parole a lotti finiti) non è misurato; da guardare a fine T22 con `npm run build`.
- La revisione linguistica è mia, non di un secondo lettore: possibili preferenze di stile da uniformare dal revisore. Alcune frasi dei paragrafi condivisi dei PNG (mercanti, leggi, povertà…) sono tradotte qui per la prima volta e dovranno essere riusate identiche negli altri sotto-lotti con PNG.
- Build, `tsc -b` completo, suite completa e audit degli effetti non sono stati lanciati qui (restano alla CI / al coordinatore, come da regola).

## Da ricontrollare nel browser

- Archivio mostri del GM in italiano: aprire una creatura di 3b con testo lungo (Bone Ship, Krampus, Ouroboros, Plague Giant, Consonite Choir) e verificare che la descrizione sia in italiano, senza testo inglese né segnaposto, e che i paragrafi lunghi non rompano il layout della scheda.
- Un PNG con paragrafo condiviso (Guard, Judge, Mayor, Barrister: stessa frase sulle leggi) e un gruppo con paragrafo comune (i quattro Siktempora, i quattro sciami di teschi): stesso testo comune nelle schede.
- Il Ricercatore Ossessivo: le capacità Monomania e Idea Fissa mostrano il testo italiano e il nome italiano.

## DA DIRE (termini nuovi o scelte provvisorie; inglese → proposta)

Nomi di creature senza voce nelle tabelle (`creature-names`): nel testo sono lasciati **in originale, invariabili** (articolo e plurale all'italiana). Se si decide di tradurli, la sostituzione è meccanica.

| Inglese | Proposta | Nota |
|---|---|---|
| Chouchin-Obake, Kurobozu, Rhu-Chalik, Umasi, Vulpinal, Caulborn, Kirin, Mothman, Tiddalik, Tupilaq, Zetogeki, Angazhani, Guecubu, Kishi, Shantak, Baykok, Galvo, Gliminal, Mokele-Mbembe, Tikbalang (n3b-02); Yithian, Chyzaedu, Zuishin, Harmona, Kongamato, Munagola, Japalisura, Kokogiak, Adachros, Amalgamite, Dramofir, Kuchisake-Onna, Mezlan, Nikaramsa, Peri, Nemhaith, Popobawa, Tolokand, Toshigami, Sturzstromer, Tzitzimitl, Maharaja, Krampus (n3b-03/04) | invariati | senza nome italiano nelle tabelle; stesso criterio per le poche voci di n3b-01 |
| Quintessivore | **quintessivoro** (plurale «quintessivori») | nuovo; manca nella tabella nomi |
| Dominion of the Black | **Dominio del Nero** | deciso (manuale, «Termini ricorrenti») |
| «alignment» nel testo di Crossroads Guardian | **natura** («cambiando anche natura e capacità») | l'allineamento non esiste nel Remaster; la regola `creature-allineamento` lo vieta |
| Radiant Fire (Tiranno Sussurrante) | **Fuoco Radioso** | nuovo |
| Elder Mythos | **Mito Antico** | nuovo |
| Isle of Terror | **Isola del Terrore** | nuovo |
| Antipode (Piano Astrale) | **Antipodo** | nuovo |
| Silver Sea (Piano Astrale) | **Mare d'Argento** | nuovo |
| Forge of Creation (casa dei gliminal) | **Fucina della Creazione** | nuovo |
| Narrow Lore (Ricercatore Ossessivo) | **Conoscenza Ristretta** | nuovo; Idée Fixe = **Idea Fissa**, Monomania resta Monomania |
| Pirate Queen (Besmara) | **Regina dei Pirati** | nuovo |
| Horseman of Pestilence (Apollyon) | **Cavaliere della Pestilenza** | il glossario ha «Cavaliere della Malattia» per Rider of Disease: da allineare se si vuole un solo epiteto |
| Grand Sarret / Impossible Kingdom of Jalmeray | **Gran Sarret / Regno Impossibile di Jalmeray** | nuovi |
| Winterwall Glacier | **Ghiacciaio del Muro d'Inverno** | nuovo |
| waste walkers (tolokand) | **camminatori della desolazione** | nuovo |
| Gilda degli Assassini / Gilda degli Avvelenatori (n3b-01), Assassini della Mantide Rossa | come nel testo | organizzazioni, da allineare al lotto «organizzazioni tradotte» |
| mortic / etioling | **mortico (mortici) / etioling** | «etioling» invariato come nome di popolo |
| ennosite, asura, kami, oni, shaitan, xorn, aeon, siktempora | invariati nel testo («i kami», «gli asura», «gli eoni» come già nelle tabelle) | |
| bogwid, pre-Choral Brevoy | **bogwid, Brevoy pre-Choral** | invariati |
| Dongun Hold | **Dongun** | come già usato altrove nel repo |
| Mercantile Lore | **Conoscenza (Commercio)** | da `loreSubtypeTranslations` |
| harrow deck | **mazzo di Harrow** | come nelle tabelle |
| status quo (Arrivista Politico) | **stato delle cose** | «status» è vietato dal glossario |
| Society is built upon the backs of laborers; Larger societies rely on…; True power comes from knowledge…; Unfortunately, every society has people living on its fringes…; The world is a dangerous place… ecc. | frasi in `n3b-04.it.json` | frasi condivise dei PNG tradotte qui per prime: da riusare identiche nei sotto-lotti che le contengono |

## Lezione nuova

- Nessuna nuova (la lezione sul generatore e sui controlli incrociati è già in `docs/lezioni/testi-creature.md`). Aggiunta di una riga: i due test isolati dei lotti (`creatureTextLots.test.ts`, `creatureDescriptions.orphans.test.ts`) vanno lanciati uno alla volta con 1 fork: insieme a 2 fork il worker può uscire per memoria.

## Candidato hook

- Nessuno nuovo.
