# Tranche 2, lotti l04-l06: testi delle creature

- **Branch:** `claude/tranche2-l04-l06`, creato da `origin/claude/piano-tranche-2` (b20c83a7f). La PR contiene anche i commit di l01-l03 (PR #490) finché quella non viene unita. Il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/493
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l04.it.json`, `l05.it.json` e `l06.it.json`, nello stesso formato di l01-l03.
- **File cambiato fuori dai lotti:** `src/data/effectNamesIt.ts`, una voce (vedi sotto).
- **Come è stato fatto:**
  - Tre subagenti (sonnet) hanno lavorato in parallelo, uno per lotto. Avevano il brief `tranche-2/BRIEF-traduttore.md` e le correzioni per questo giro: worktree, rese aggiunte e nomi già proposti in l01-l03 da riusare.
  - Io ho ricontrollato i file con `controlla.mjs`, guardato a mano le rese delicate (rune, tratti, Protetto) e lanciato le guardie.
  - I report completi dei subagenti sono nelle note: `tranche-2/report-l04.md`, `report-l05.md` e `report-l06.md`.

## Esito

| Lotto | Fonte | Prima → ultima creatura | Voci | Caratteri EN → IT | `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|---|---|
| l04 | Bestiary 3 (81), Bestiary 2 (33) | Vrykolakas Ancient → Fire Wisp | 114/114 | 43.771 → 49.133 | OK, salvo 1 falso positivo (#57, sotto) | 23 |
| l05 | Bestiary 3 (134) | Fortune Eater → Palace Skelm | 134/134 | 44.598 → 50.327 | OK | 30 |
| l06 | Bestiary 3 (136), Monster Core (2) | Popobawa → Demontangle | 138/138 | 41.189 → 46.687 | OK | 16 |

- **Testi identici allo scheletro:** ogni subagente ha confrontato il proprio file con lo scheletro dopo aver svuotato i campi `it`. Coincidono `_nota`, `name`, `creatures`, `en` e l'ordine delle voci. Lo stesso confronto lo fa `controlla.mjs`.
- **Glossario dei termini vietati:** nessun termine di `glossario-vietati.json` nei testi.
- **«Effetto: Scia di Sangue» (l04 #57, Bone Ship):**
  - Il parser conosceva solo «Effect: Blood» e avrebbe scritto «Effetto: Sangue», quindi la guardia `creatureTextEffettiIt` era rossa.
  - Ho aggiunto `'Blood Wake': 'Scia di Sangue'` a `EFFECT_NAME_IT_OVERRIDES` (`src/data/effectNamesIt.ts`), con lo stesso schema di Blood Soak e Blood Siphon. Ora la guardia è verde.
  - `controlla.mjs` continua a segnalarlo perché prova anche il pezzo «Blood»: è un falso positivo.
- **Rune nella prosa:** sono rese come in E6 e nei precedenti, cioè «bastone +1 colpo potente di ghiaccio nero» e «arma +2 colpo potente superiore infuocata scossa». Questa seconda frase esiste già, identica, in altri testi. In l04 #89 (Faithful Weapon) il testo nomina la runa da sola («runa Colpo Potente (Superiore)»): qui resta il nome dell'oggetto, con le maiuscole.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi. Gli indici partono da 0 e sono le posizioni in `entries` del file del lotto. Se l'utente cambia un nome, si correggono le voci indicate.

| # | Inglese | Proposta | Lotto e voci |
|---|---|---|---|
| 1 | Vrykolakas Ancient | vrykolakas antico | l04 #0-8 |
| 2 | White Dracolisk | dracolisco bianco (come nero/blu/verde di l02) | l04 #16-17 |
| 3 | Witchfire | fuoco stregato | l04 #18-21 |
| 4 | witchflame caress (Colpo) | carezza della fiamma stregata | l04 #19 |
| 5 | Wood Golem | golem di legno | l04 #22-25 |
| 6 | Ioton sycophant | adulatore ioton | l04 #34 |
| 7 | Effect: Praise Adachros | Effetto: Lodi all'Adachros | l04 #34 |
| 8 | Android Infiltrator | infiltrato androide | l04 #39 |
| 9 | Azarketi Explorer | esploratore azarketi | l04 #51-52 |
| 10 | Bauble Beast (anche «jeweler beast») | bestia dei ninnoli | l04 #53, #54 |
| 11 | Bone Ship | nave d'ossa | l04 #55-62 |
| 12 | bone cannon (Colpo) | cannone d'ossa | l04 #58-59 |
| 13 | hull (Colpo) | scafo | l04 #61 |
| 14 | soul gem | gemma dell'anima | l04 #55, #62 |
| 15 | Consonite Choir | coro consonite | l04 #75-76 |
| 16 | Coral Capuchin | cappuccino corallino | l04 #78-79 |
| 17 | Corrupted Relic | reliquia corrotta | l04 #83 |
| 18 | Crossroads Guardian | guardiano del crocevia | l04 #84-86 |
| 19 | Mining Lore | Conoscenza (Miniere) | l04 #94 |
| 20 | Elder Sphinx | sfinge anziana | l04 #96, #97, #99 |
| 21 | Etioling Blightmage | mago della piaga etioling | l04 #104 |
| 22 | Feral Skull Swarm | sciame di teschi ferali | l04 #108-111 |
| 23 | Fortune Eater | mangiafortuna | l05 #0-4 |
| 24 | ghostly longsword / dagger / longbow | spada lunga / pugnale / arco lungo spettrale | l05 #4 |
| 25 | Fossil Golem | golem fossile | l05 #5-6 |
| 26 | Mithral Golem | golem di mitral | l05 #113-118 |
| 27 | Ghoran Manipulator | manipolatore ghoran | l05 #10-12 |
| 28 | mortic | mortico | l05 #21 |
| 29 | Hatred Siktempora | siktempora dell'odio | l05 #31-35 |
| 30 | loathing garotte (Colpo) | garrota del disprezzo | l05 #32, #34 |
| 31 | Effect: Manipulate Luck (Good) / (Bad) | Effetto: Manipolare la Fortuna (Buona) / (Cattiva) | l05 #38 |
| 32 | basket (di Krampus) | cesta | l05 #60, #62 |
| 33 | silver scissors (Colpo) | forbici d'argento | l05 #65-67 |
| 34 | Silver Scissors Rend | Squarciare con le Forbici d'Argento | l05 #68 |
| 35 | Lifeleecher | succhiavita | l05 #81-86 |
| 36 | Living Graffiti | graffito vivente | l05 #87-88 |
| 37 | Love Siktempora | siktempora dell'amore | l05 #89-94 |
| 38 | emotional bolt (Colpo) | dardo emotivo | l05 #92-93 |
| 39 | Effect: Inspire Courage / Inspire Defense (Love Siktempora) | Effetto: Inno Coraggioso / Inno di Raccolta (Siktempora dell'Amore). Sono i nomi Remaster delle due composizioni, che il testo stesso cita | l05 #94 |
| 40 | Maharaja Rakshasa | rakshasa maharaja | l05 #95 |
| 41 | Manticore Paaridar | paaridar manticora | l05 #101 |
| 42 | polymorphic appendages | appendici polimorfe | l05 #107 |
| 43 | ooze globule (Colpo) | globulo di melma | l05 #108 |
| 44 | Misery Siktempora | siktempora della miseria | l05 #109-112 |
| 45 | Incalculable Fangs (Colpo) | zanne incalcolabili | l05 #126 |
| 46 | blade-leg(s) (Colpo) | zampa-lama / zampe-lama | l06 #5, #7 |
| 47 | Roiling Incant | incanto turbinante | l06 #10, #12 |
| 48 | Seething Spirit | spirito ribollente | l06 #23-25 |
| 49 | ephemeral claw (Colpo) | artiglio effimero | l06 #25 |
| 50 | Calm Emotions (pre-Remaster) | Calmare le Emozioni | l06 #24 |
| 51 | Shrine / Street / Soul Skelm | skelm del santuario / di strada / delle anime (come «skelm di palazzo») | l06 #34-35, #48-55 |
| 52 | floating disk / heavy shield | disco fluttuante / scudo pesante | l06 #39 |
| 53 | enhancement bonus | bonus di potenziamento | l06 #39 |
| 54 | swarming bites (Colpo) | morsi dello sciame | l06 #41 |
| 55 | Sorcerous Skull Swarm | sciame di teschi stregoneschi | l06 #44, #46 |
| 56 | Stheno Harpist | arpista stheno | l06 #51-52 |
| 57 | Tattoo Guardian | guardiano tatuaggio | l06 #61-64 |
| 58 | ward / Bonded (del guardiano tatuaggio) | protetto / Legato (dal nome in uso «Legame con il Protetto») | l06 #61-64 |
| 59 | ink blade (Colpo) | lama d'inchiostro | l06 #61 |
| 60 | Triumph Siktempora | siktempora del trionfo | l06 #95-99 |
| 61 | glorious fist (Colpo) | pugno glorioso | l06 #96 |

Le righe sono 61, per 69 nomi: alcune righe ne raggruppano più d'uno.

**Restano in originale, minuscoli e con l'articolo.** Il criterio è quello di l01-l03.
- Da l04: xill, zomok, adachros, ioton, amalgamite, angazhani, angheuvore, buso, caulborn, cecaelia, chouchin-obake, chyzaedu, dramofir, duende, etioling, eunemvro, wisp, warg.
- Da l05: gathlain, ghoran, gliminal, guecubu, gurgist, harmona, hieracosphinx, huldra, ioton, ittan-momen, kasa-obake, kirin, kokogiak, kongamato, kovintus, kuchisake-onna, kurobozu, kushtaka, mezlan, mokele-mbembe, mothman, nemhaith, ouroboros, skelm. Krampus è un nome proprio.
- Da l06: popobawa, quintessivore, rhu-chalik, rokurokubi, sasquatch, shabti, shantak, shulsaga, skinstitch, sturzstromer, tiddalik, tidehawk, tikbalang, tolokand, toshigami, trilobite, tzitzimitl, umasi, vulpinal, wihsaak, ximtal, xiuh couatl, yithian, zuishin, demontangle, kami, wayang.

## Pre-Remaster (resi alla lettera)

- **Allineamento:**
  - il tratto Evil è reso «Malvagio» (l04 #55) e il tratto Good «Buono» (l06 #135);
  - «non-evil deity» è reso «divinità non malvagia» (l04 #46, #100; l05 #22, #81);
  - «tuned against evil or chaos» è reso «sintonizzato contro il male o il caos» (l05 #17);
  - «(disattivata da forza o bene)» in l06 #48, sul modello di «disattivata da bene o argento».
- **Scuole e livelli degli incantesimi:**
  - enchantment = «ammaliamento» (l04 #33, #35, #53) e evocation = «invocazione» (l06 #10, #12), come in `traitLabel.ts`;
  - «divinazione di scrutamento» (l04 #10);
  - «incantesimo di 5° livello» (l05 #121) e «livello dell'incantesimo» (l06 #34, #45);
  - «incantesimo ki» (l05 #102), «curato dalla trasmutazione» (l05 #114).
- **Componenti:** componenti verbali (l05 #89, l06 #34) e «incantesimi di composizione» (l05 #89).
- **Nomi vecchi:**
  - remove curse = Purificare Afflizione (l04 #1), come il gemello già tradotto in e08 (Vrykolakas Master);
  - calm emotions = Calmare le Emozioni (l06 #24);
  - Inspire Courage / Inspire Defense = Inno Coraggioso / Inno di Raccolta (l05 #94).
- **Danni del bene, del male, del caos o della legge:** nessuno.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Witchfire e Witchflame:** ci sono tre rese vicine. Due sono già in uso, «Fiamma Stregata Opportuna» e «Fuoco di Strega»; la terza, «fuoco stregato», è la proposta per la creatura (l04 #18-21). Conviene sceglierle insieme.
2. **l04 #53 e #54:** «jeweler beast» e «bauble beast» sono la stessa creatura con due nomi nell'inglese. Le ho tradotte alla lettera tutte e due; si possono unificare.
3. **l04 #39:** «Effetto: Ondata di Nanoniti (Glow)» è la resa del parser, con «(Glow)» ancora inglese. Nella prosa ho scritto «naniti».
4. **l05 #84:** l'inglese dice «the angheuvore» dentro il testo del lifeleecher, probabilmente un residuo dei dati. L'ho lasciato «l'angheuvore».
5. **l06 #130:** l'inglese dice «mix couatl». L'ho reso «xiuh couatl», come il precedente.
6. **l06 #67:** «1 bleed damage» senza «persistent». L'ho reso «danno da sanguinamento», come l'inglese.
7. **l06 #63 e #64:** «Legato al suo Protetto» ha le maiuscole dove le ha l'inglese (#63, «Bonded with its Ward»), in #64 è minuscolo («ward»).

### Errori evidenti dei dati inglesi (resi col senso evidente)

- l04 #15: il refuso «wearboar» è reso «cinghiale mannaro».
- l04 #31: «10-foot circumstance penalty» senza il segno meno, reso «penalità di circostanza di 3 m».
- l04 #94: CD incoerenti nell'originale («DC 20 check with Crafting DC 18»), tenute così.
- l06 #1: un «feet» di troppo dopo «30-foot emanation», tolto.

## Comandi

- `controlla.mjs` (note, `vite-node`): l04 114/114 con 1 falso positivo (#57), l05 134/134 OK, l06 138/138 OK.
- Guardie mirate, `npx vitest --run --poolOptions.forks.maxForks=2`:
  - creatureTextGuards, creatureChunks, creatureTextsFl, creatureTextEffettiIt, nomiDuplicati e glossarioVietati: prima giro 69/70, con «Blood Wake» rosso; dopo la voce in `effectNamesIt.ts`, creatureTextEffettiIt è verde;
  - creatureTextKey, summonLocalization, effectNamesIt ed effectNamesIt.residui: verdi.
- Test isolati, `npx vitest --run -c vitest.isolated.config.ts summonTexts.orphans bestiaryTexts.orphans`: 3 test verdi.
- `npm run test:guardie`: tutto verde in 352 s (principale 68 file in 241 s, audit 12 in 88 s, isolati 1 in 23 s).

## Non verificato

- Le schede nel browser: vedi la sezione seguente.
- Suite completa, `tsc -b` e build: li fa la CI o il coordinatore prima del merge. Il codice cambiato è una sola riga di dati in `effectNamesIt.ts`.

## Da ricontrollare nel browser

Percorso: GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda.

1. **Bone Ship**, Scia di Sangue. Atteso: «(Aura, Divino, Paura, Mentale) 9 m. L'acqua agitata attorno alla nave d'ossa si tinge di rosso…». Il testo finisce con «Effetto: Scia di Sangue».
2. **Vrykolakas Ancient**, Figli della Notte. Atteso: «(Divino, Mentale) La presenza di un vrykolakas antico spinge creature selvagge a strisciare fuori per eseguire i suoi ordini, tra cui sciami di ratti, warg, lupi mannari…».
3. **Wood Golem**, Antimagia del Golem. Atteso: «Danneggiato dal fuoco (4d8 danni senza tipo, 2d6 danni senza tipo da aree o danni persistenti); curato dalla pianta…».
4. **Divine Warden Of Nethys**, Arma Fedele. Atteso: «Bastone, runa Colpo Potente. Un custode divino impugna sempre l'arma preferita della propria divinità patrona…».
5. **Kuchisake-Onna**, Squarciare. Atteso: il testo dice solo «Squarciare con le Forbici d'Argento».
6. **Huldra**, Manipolare la Fortuna. Atteso: «(Maledizione, Primordiale) Frequenza una volta al giorno Effetto La huldra tocca un'altra creatura per manipolarne la fortuna…».
7. **Uroboro** (Ouroboros), Divorare la Coda. Atteso: «Un uroboro passa gran parte della sua vita a mangiarsi la coda…», con «immune alle condizioni Prosciugato, Infiacchito, Affaticato, Danni Persistenti e Nauseato».
8. **Fortune Eater**, Attacco di Squadra. Atteso: «I compagni di squadra morti si fondono insieme per attaccare con versioni fantasmatiche delle armi che usavano in vita. Il mangiafortuna effettua un Colpo…».
9. **Xiuh Couatl**, Strumento di Punizione. Atteso: «(Occulto, Polimorfismo) Lo xiuh couatl si trasforma in una qualsiasi arma semplice o da guerra. L'arma è sempre un'arma +2 colpo potente superiore infuocata scossa…».
10. **Zuishin**, Armi Sacre. Atteso: «(Divino) Qualsiasi arma diventa un'arma colpo potente sacra finché lo zuishin la impugna…».
11. **Tattoo Guardian**, Volare Libero. Atteso: «(Concentrazione, Movimento) Requisiti Il guardiano tatuaggio è Legato al suo Protetto Effetto Il guardiano tatuaggio si stacca dal protetto…».
12. **Winter Hag**, Creare un Bastone di Ghiaccio. Atteso: «(Freddo, Intermezzo, Occulto) Una megera dell'inverno può passare 1 giorno a eseguire un rituale specifico per creare un bastone +1 colpo potente di ghiaccio nero…».
13. **Larghezza 375:** due delle schede sopra, senza sforamenti orizzontali.

I nomi delle capacità nelle intestazioni sono quelli già in uso e questo lavoro non li cambia. Sono da guardare solo i testi.

## Correzioni dopo la revisione di #493

La revisione è in `docs/report/revisione-493.md`, nel worktree del revisore. Ha trovato 0 alte, 0 medie e 2 basse. L'utente ha poi deciso i dubbi e approvato i 69 nomi in blocco, tramite il coordinatore. I nomi sono nel glossario, alla riga «Tranche 2 l04-l06».

- **B1** (l05 #63, Krampus): «terreno difficile superiore» diventa «terreno difficile maggiore».
- **B2** (l04 #39, Android Infiltrator):
  - nel testo «Effetto: Ondata di Naniti (Bagliore)»;
  - in `EFFECT_NAME_IT_OVERRIDES` la voce `'Nanite Surge (Glow)': 'Ondata di Naniti (Bagliore)'`.
- **Nanites = «naniti» in tutto src:**
  - `translations.ts`: Ondata di Naniti, Velo di Naniti;
  - `creatures-bestiary-texts/lotto-2`: «Naniti Riparatori (Guarigione Rapida 7)»;
  - `feats.it.json`: «nanobot» diventa «naniti» nei talenti Inoculation Subroutine, Nanite Shroud e Protective Subroutine. Nella prima ho corretto anche «tiro salvezza sulla Tempra» in «su Tempra».
- **Witchflame = «Fiamma Stregata» in tutto src**, e non più «Fuoco di Strega» (decisione dell'utente). Nell'app non c'è un incantesimo con questo nome: le occorrenze erano solo nelle creature.
  - `lotto-2`: il nome della capacità è «Fiamma Stregata»;
  - `lotto-1`: «Innesco della Fiamma Stregata»;
  - l04 #19-21: «carezza della fiamma stregata», «immune alla fiamma stregata», «arde di fiamma stregata», «Effetto: Fiamma Stregata (Successo/Fallimento/Fallimento critico)», «Innesco della Fiamma Stregata»;
  - «Fiamma Stregata Opportuna» resta com'è, e la creatura Witchfire resta «fuoco stregato».
- **Bauble Beast:** «bestia dei ninnoli» anche in l04 #53, al posto di «bestia gioielliera».
- **l05 #78** (ghoul di Leng): «recupera 6d6 Punti Ferita di guarigione».
- **Verifiche dopo le correzioni:**
  - `controlla.mjs` l04 e l05: OK. Il falso positivo di l04 #57 non c'è più;
  - 9 file di guardie mirate verdi, 98 test (glossarioVietati, nomiDuplicati, effectNamesIt, effectNamesIt.residui e le guardie dei testi);
  - `npm run test:guardie`: tutto verde in 406 s.

## Decisioni richieste

Nessuna: i nomi sono approvati e i dubbi 1-3 sono chiusi dalle correzioni qui sopra.
