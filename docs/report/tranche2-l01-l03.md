# Tranche 2, lotti l01-l03: testi delle creature

- **Branch:** `claude/piano-tranche-2`; il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/490
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l01.it.json`, `l02.it.json` e `l03.it.json`. Formato e caricamento sono quelli dei lotti esistenti: il glob `creatures-*-texts` li prende senza codice.
- **Come è stato fatto:** tre subagenti (sonnet) in parallelo, uno per lotto, con il brief `tranche-2/BRIEF-traduttore.md` nelle note condivise. Io ho controllato i file, corretto i tratti e lanciato le guardie.

## Esito

| Lotto | Fonte | Voci | Caratteri EN | Controllo `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|---|
| l01 | Bestiary + 44 voci delle varianti PFS dei MC | 156/156 | 44.642 | OK, salvo 2 falsi positivi (vedi sotto) | 17 righe (20 nomi) |
| l02 | Bestiary 2 + Bestiary | 150/150 | 43.409 | OK | 22 |
| l03 | Bestiary 2 | 122/122 | 40.970 | OK | 11 |

- **Testi letti dall'app:** la raccolta del piano, rifatta dopo la traduzione, conta 10.424 testi inglesi invece di 10.852. Sono 428 in meno, cioè esattamente le voci dei tre lotti: l'app le prende tutte.
- **Correzione mia:** in l03 i tratti Incapacitation e Polymorph erano scritti «Inabilitante» e «Metamorfosi». L'errore era nel brief. Li ho portati a **Incapacitazione** e **Polimorfismo**, come in `traitLabel.ts` e nei lotti esistenti (126 e 160 occorrenze). Il brief ora è corretto; l01 e l02 erano già giusti.
- **Falsi positivi di `controlla.mjs` in l01:**
  - #0 Fiddle: «Fallimento: Impreparato», la frase comincia con una condizione;
  - #51 Generate Bomb: «Fiala di Gelo», nome approvato il 2026-11-26 e resa del parser.

  Le guardie vere (`creatureTextGuards`) passano.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi. Se l'utente cambia un nome, si correggono le voci indicate. Gli indici partono da 0 e sono le righe di `entries` del file del lotto.

| # | Inglese | Proposta | Lotto e voci |
|---|---|---|---|
| 1 | Commoner | popolano | l01 #14 |
| 2 | Flesh Golem | golem di carne | l01 #13, #109 |
| 3 | Clay Golem | golem d'argilla | l01 #79-82 |
| 4 | Alchemical Golem | golem alchemico | l01 #48-51 |
| 5 | Stone Golem | golem di pietra | l02 #29 |
| 6 | Carrion Golem | golem di carogne | l02 #87 |
| 7 | Ice Golem | golem di ghiaccio | l02 #134-137 |
| 8 | Animated Blade | lama animata | l01 #40 |
| 9 | Kobold Dragon Mage | mago draconico coboldo (Kobold = coboldo, revisione #490) | l01 #43, #127-130 |
| 10 | Angelkin / scion | angelico / discendente | l01 #45-46 |
| 11 | Annis Hag | megera annis | l01 #54-55 |
| 12 | Gelatinous Cube | cubo gelatinoso | l01 #110-114 |
| 13 | Ochre Jelly | gelatina ocra | l01 #152-155 |
| 14 | Drow Fighter / Drow Rogue | guerriero drow / ladro drow | l01 #101-104 |
| 15 | Urdefhan Blood Mage | mago del sangue | l01 #35 |
| 16 | Effect: Stoke the Fervent (High Tormentor) | Effetto: Infiammare i Fervidi (Alto Tormentatore) | l01 #38 |
| 17 | pride demon | demone della superbia | l01 #140 |
| 18 | Toxic Breath / Vestigial Arm Strike | Soffio Tossico / Colpo del Braccio Vestigiale | l01 #119 |
| 19 | blight quartz | quarzo della piaga | l01 #93, #96 |
| 20 | envision components | componenti di visualizzazione | l01 #92, #94 |
| 21 | Bastion Archon | arconte bastione | l02 #53-58 |
| 22 | Star Archon | arconte stellare | l03 #78-82 |
| 23 | Sea Devil Baron / Brute | barone / bruto diavolo marino | l02 #17, #18 |
| 24 | Black / Blue / Green Dracolisk | dracolisco nero / blu / verde | l02 #62, #63, #71, #72, #125, #126 |
| 25 | Blink Dog | cane intermittente | l02 #65 |
| 26 | Bog Strider | camminatore delle paludi | l02 #77-80 |
| 27 | Caligni Slayer | sterminatore caligni | l02 #84, #86 |
| 28 | Devourer | divoratore | l02 #104-106 |
| 29 | Intellect Devourer | divoratore d'intelletto | l02 #139-142 |
| 30 | Soul Eater | divoratore di anime | l03 #68-71 |
| 31 | Duneshaker Solifugid | solifuga scuotidune | l02 #107, #108 |
| 32 | Dust / Ice Mephit | mefit della polvere / del ghiaccio | l02 #109, #138 |
| 33 | Ooze / Steam Mephit | mefit della melma / del vapore | l03 #37, #83-85 |
| 34 | prairie owl | gufo delle praterie | l02 #68 |
| 35 | Effect: Draconic Breath Weapon Aura | Effetto: Aura dell'Arma a Soffio Draconica | l02 #40 |
| 36 | soul charges | cariche d'anima | l02 #104, #106 |
| 37 | fish hook (Colpo del culdewen) | amo da pesca | l02 #100-102 |
| 38 | Dimension of Time | Dimensione del Tempo | l02 #133 |
| 39 | Sonic Beam (opzione di Burble) | Raggio Sonoro | l02 #147 |
| 40 | Engulfed | Inglobato/a | l02 #44, #46, #47 |
| 41 | Moonflower | fiore lunare | l03 #20-22 |
| 42 | Spriggan Bully / Warlord | prepotente spriggan / signore della guerra spriggan | l03 #73-77 |
| 43 | Triton | tritone | l03 #104, #105 |
| 44 | dancing weapon rune | runa danzante | l03 #64 |
| 45 | dimension door (incantesimo pre-Remaster) | Porta Dimensionale | l03 #81 |
| 46 | feeding tendril (Colpo) | viticcio nutritivo | l03 #121 |

**Restano in originale, minuscoli e con l'articolo.**
- Da l01: grig, witchwyrd, hieracosphinx, drakauthix, dero, barghest, skelm, urdefhan, aboleth, balor, marilith, demilich, lich, djinni, efreeti, marid, doppelganger, gargoyle, mu spore.
- Da l02: quelaunt, remorhaz, roper, shaitan, simurgh, wendigo, behir, bodak, cornugon, culdewen, froghemoth, grippli, isqulug, jabberwock, caligni.
- Da l03: korred, leucrotta, neothelid, sard, shoggti, totenmaske, twigjack, urdefhan, planetar, solar, aasimar.
- In più, i daemon (ceustodaemon, olethrodaemon, purrodaemon).

## Pre-Remaster (resi alla lettera)

- **Allineamento:**
  - i tratti Good ed Evil sono resi Buono e Malvagio;
  - «evil creatures» è reso «creature malvagie»;
  - «good-aligned» è reso «di allineamento buono»;
  - le voci sono l01 #136, l02 #53, #55, #58, #89, #94, #95 e l03 #38, #39, #63, #79.
- **Livelli e scuole degli incantesimi:** «di 9° livello» (l01 #47), «intensificato al 5° livello» (l03 #81), «(necromanzia)» (l01 #36, #39), «scuola» (l03 #10).
- **Nomi vecchi:**
  - bind soul = Afferrare l'Anima (l01 #96);
  - plane shift = Teletrasporto Interplanare (l02);
  - Gnoll = Kholo, come la conversione di `languages.ts` (l03 #7).

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **l03, sard (deciso, revisione #490):** la creatura resta «sard». La capacità Sard Venom diventa «Veleno del Sard» (prima «Veleno di Sardo»), sia nella mappa dei nomi (`creatures-bestiary-texts/lotto-2.it.json`) sia nel testo di l03 #52.
2. **l03, Thunderbolt:** il Colpo è «Colpo di saetta», come nella tabella dei Colpi e nel glossario, mentre `abilityNameIt` dà «Fulmine». Thunderstrike si chiama «Saetta».
3. **l02 #40:** il nome dell'effetto è tradotto, mentre la regola del brief avrebbe usato il nome della capacità («Bufera di Neve»).
4. **l01 #26:** Haste = «Velocità» (incantesimo), che coincide con il nome della statistica.
5. **l02, roper:** Strand nei testi è sempre «filamento», ma i nomi delle capacità già in uso mescolano «Filamenti» e «Fili/Filo».
6. **Testi inglesi difettosi resi con il senso evidente:**
   - l01 #98 ha l'inglese sgrammaticato;
   - l01 #34 e #37 dicono «invisible flesh» invece di «translucent».

I report completi dei tre lotti sono nelle note condivise: `tranche-2/report-l01.md`, `report-l02.md` e `report-l03.md`.

## Per i prossimi lotti

- I subagenti non possono scrivere report nelle note: il sistema glieli rifiuta, perché i subagenti devono restituire i risultati come testo. Il brief va cambiato: il report si restituisce come testo, e lo salva chi li ha avviati.
- Il brief ora ha i tratti giusti (Incapacitazione, Polimorfismo).
- **Chunk del service worker**, prima di una ventina di file nella cartella: vedi il piano, sezione «Da decidere».

## Comandi

- `controlla.mjs` (scratchpad, `vite-node`): l01, l02 e l03 come sopra.
- Guardie mirate, `npx vitest --run --poolOptions.forks.maxForks=2`: 14 file verdi. Sono creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey, nomiDuplicati, glossarioVietati, summonTexts (2 file), luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt e summonLocalization.
- Test isolati, `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans`: 3 test verdi.
- `npm run test:guardie`: tutto verde in 314 s (principale 68 file, audit 12, isolati 1).
- Raccolta del piano rifatta dopo la traduzione: 10.424 testi, contro 10.852 prima.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda.

1. **Witchwyrd** (anche PFS 1-21), Dardo di Forza. Atteso: «(Arcano, Forza) Da 1 a 3 Il witchwyrd scaglia uno Sbarramento di Forza per ogni azione spesa (ciascuno infligge 1d4+1 danni da forza)…». Il dado 1d4+1 deve essere cliccabile.
2. **Alchemical Golem**, Generare Bomba. Atteso: «(Manipolare) Il golem riempie una fiala vuota…», con «una Fiala di Gelo dalla camera 2».
3. **Djinni**, Esplosione di Uragano. Atteso: «Il djinni respinge di 6 m tutte le creature nel suo turbine…» e «tiro salvezza su Tempra CD 21».
4. **Elite Grig (PFS Q18)**, Violino. Atteso: testo italiano, «Fallimento: Impreparato…».
5. **White Dragon (Ancient)**, Bufera di Neve. Atteso: «(Arcano, Aura, Freddo) 15 m. …», che finisce con «Effetto: Aura dell'Arma a Soffio Draconica».
6. **Bastion Archon**, Sacrificio Supremo. Atteso: «(Divino, Guarigione) Se l'arconte bastione viene ucciso da una creatura malvagia…», «emanazione di 12 m».
7. **Moonflower**, Prigione di Baccello. Atteso: «Innesco Il fiore lunare ha inghiottito una creatura Effetto …».
8. **Thunderbird**, Saetta. Atteso: «Una creatura che subisce danni da un Colpo di saetta di un uccello del tuono deve riuscire in un tiro salvezza su Tempra CD 28, altrimenti cade Prona ed è Assordata per 1 round.»
9. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

I nomi delle capacità nelle intestazioni sono quelli già in uso, quindi non cambiano con questo lavoro. Sono da guardare solo i testi.

## Decisioni richieste

- **Approvazione dei 46 nomi** della tabella. Sono già usati nei testi: se uno cambia, si correggono le voci indicate.
- **Chunk del service worker** prima di una ventina di file (vedi il piano).
