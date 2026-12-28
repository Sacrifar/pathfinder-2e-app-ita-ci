# Lotto C2: bestiario del GM in italiano (capacità più frequenti)

**Termini nuovi approvati dall'utente 2026-11-21** (comunicato dal coordinatore); le famiglie principali sono nel glossario, sezione «Bestiario del GM».

## Esito
Fatto (passi 1-4; la coda lunga resta). Branch `claude/adoring-allen-dfe313`, mai push. Commit: conteggio, pipeline + scheda, traduzioni.

## Passi 2-3: cosa c'è
- Pipeline: `src/data/i18n/creatures-bestiary-texts/lotto-1|2.it.json` (stesso formato degli evocati: `entries` + `names`), caricati da `loadSummonTexts` (differito, solo italiano) nelle STESSE tabelle degli evocati. Estrazione idempotente: `npx vite-node scripts/extract-bestiary-texts.mjs -- --min-text 5 --min-name 5` (`--dry` per le statistiche); modulo `src/utils/bestiaryTextsExtract.ts`.
- Scheda: `localizeArchiveMonster` (summonLocalization.ts) usata da `GMCreatureBrowser`: nome (`nameIt`) e testo (`textIt`) di ogni capacità sono italiani dove esistono, inglese voce per voce dove no; `name` resta inglese. Nomi di creatura, Colpi e descrizioni restano inglesi. Avviso B25 (`gm.archive.englishContent`, en/it) riscritto: «Le capacità più comuni sono tradotte in italiano (traduzione non ufficiale); il resto … resta in inglese».
- Test: `summonLocalization.test.ts` (nuovo caso Archivio), `bestiaryTexts.orphans.test.ts` (suite isolata, vitest.config/isolated: nessuna chiave orfana, nomi esistenti nel bestiario, nessun testo duplicato con i lotti degli evocati o tra lotti).
- Tradotti: **465 nomi** (frequenza ≥ 5) e **313 testi** (frequenza ≥ 5, ~77 000 caratteri), con 8 subagenti sonnet (4 nomi, 4 testi) e validazione automatica di dadi/CD/resti di annotazioni.

## Copertura raggiunta (script `count-bestiary-abilities.mjs`, 29 858 capacità, 6121 creature)
| | prima | dopo |
|---|---|---|
| nomi di capacità in italiano | 15 560 (52,1 %) | 19 351 (**64,8 %**) |
| testi già tradotti (occorrenze) | 6 117 | 9 189 |
| creature con TUTTI i nomi tradotti | 1 368 (22 %) | 1 943 (**31,7 %**) |
| nomi distinti ancora da tradurre | 8 139 | 7 676 |
| testi distinti ancora da tradurre | 16 271 | 15 958 |

## Cosa resta
Coda lunghissima: sotto le 5 occorrenze restano ~7 200 nomi e ~15 900 testi distinti (soglia ≥ 3: altri ~640 nomi e ~620 testi, ~150 k caratteri; ≥ 2 raddoppia). Prossimo passo ragionevole: rilanciare l'estrazione con `--min-text 3 --min-name 3`, tradurre, poi aggiungere regole per famiglie (es. «Draconic Frenzy», «Telepathy N feet» con tratti, «+N Status to All Saves vs. X»): coprono molte occorrenze con poche regole. Nomi e testi hanno frequenze molto diverse: le famiglie a regola rendono più delle voci singole.

## Termini nuovi da approvare (scelti dai traduttori, tutti in `names` / testi dei due lotti)
- Nomi: Soffio X (X Breath), Veleno di X, Vulnerabilità a X, «Debolezze del Vampiro», Percezione dei Pensieri/delle Anime/del Vuoto (-sense), Mente Alveare, Creare Progenie / Creare Servitore, Pipistrello Mannaro, Contingenza, Cibernetica, Sorgete!, Mente (Mind-fog) = Nebbia Mentale, Marea Sepolcrale, Sfoggio Caleidoscopico, Seme Harrowkin / Seme Difensivo, Ricarica (Recharge), Ritirare (Reroll), Librarsi (Hover), Lancio Accelerato, Anatomia Proteiforme, Sguardo Torturato, Passare Oltre, Progenie d'Ombra.
- Resi liberi o incerti: Colosso Inarrestabile (Juggernaut), Occhio del Ricettatore, Pungiglione dell'Inferno, Interferenza Misteriosa, Gioco di Paesaggi (Play Scape), Viaggio Robusto, Tanti Auguri (Best Wishes), Sfondo (Backdrop), Caricamento (Wind-Up), Flagello della Terra (Earthbane), Scrittura Veritiera (Truescript), «versatile S» → «versatile T» (da verificare la sigla).
- Creature senza nome italiano nei dati: lasciate in originale (reefclaw, anemos, gargarthezul, girtablilu, jorogumo, leshy, ghoul, harrowkin, soulrider, kaiju, velstrac…); rese comuni scelte: cavaliere sepolcrale (graveknight), ricettatore (fence), drago marino/del cielo/del sottosuolo.
- Revisione del coordinatore applicata: «Kaiju Blood» ora dice «(vuoto)»; «Personality Cage» e «Personality Fragments» parlano di allineamento (non esiste nel Remaster): traduzione tolta, restano in inglese (non c'è una parte isolabile utile). «Strigoi Weaknesses» ha molte altre regole utili: resta tradotta e cita «Detect Alignment» col nome originale (con nota «nel Remaster non esiste più»).
- Scelte di uniformità della revisione: Blood Scent = «stregoni con sangue»; graveknight = «cavaliere tombale»; Underworld dragon = «drago del sottosuolo» (come `creatures-summon.json`); Scream in Agony = «Urlo di Agonia» (come il titolo in `creatures-summon-abilities.json`); lifesense = «Senso Vitale»; scent = «olfatto» (glossario); innesco = «ha attivato l'innesco» (come i lotti degli evocati); riparo (nessun «copertura» nei lotti); climb speed = «Velocità di scalata»; Storm Crown dragon = «drago della corona di tempesta»; kobold dragon mage = «mago drago coboldo».

## Comandi e verifiche
- `npx tsc -b` pulito; `npx vitest run` di summonTexts.test, summonLocalization.test (31 verdi); `bestiaryTexts.orphans.test.ts` (suite isolata) verde; eslint sui file toccati pulito.
- Non eseguibile qui: `GMMonsterStatBlock.archiveAdjust.dom.test.tsx` (manca `happy-dom` nel worktree).

## Da ricontrollare nel browser
- GM → Archivio creature (italiano): aprire un Vampiro, uno Zombi, un Drago adulto, l'Alchemical Golem: i titoli delle capacità e i testi comuni sono italiani, quelli non tradotti restano inglesi; il badge/tooltip del glossario e i tiri dei dadi nei testi tradotti funzionano ancora; l'avviso sotto l'elenco ha il nuovo testo; in inglese nulla cambia; «Copia nel bestiario» mantiene i nomi inglesi.

## Passo 1: conteggio (script di sola lettura)
`npx vite-node scripts/count-bestiary-abilities.mjs -- --top 70 --out <file.json>` (6121 creature, ~1 min).

- Capacità totali (azioni/capacità passive di tutte le creature): **29 858**.
- Nomi già resi in italiano (tabelle, regole, glossario, talenti/azioni, `names` degli evocati): 15 560 = **52,1 %**.
- Nomi da tradurre: **8139 distinti** (14 298 occorrenze). Coda lunghissima: i primi 70 coprono solo l'8 %.
- Testi da tradurre: **16 271 distinti** (22 529 occorrenze); già coperti 6117 (famiglie a regola + lotti evocati).
- Creature con tutti i nomi di capacità già tradotti: 1368 su 6121.

Soglie (occorrenze minime nel bestiario) → voci / % delle occorrenze mancanti:

| soglia | nomi (voci / %) | testi (voci / % / caratteri) |
|---|---|---|
| ≥ 2 | 2391 / 59,8 % | 2949 / 40,9 % / 823 k |
| ≥ 3 | 1108 / 41,9 % | 933 / 23,0 % / 232 k |
| ≥ 5 | 465 / 26,7 % | 313 / 13,6 % / 77 k |
| ≥ 8 | 217 / 16,7 % | 139 / 9,3 % / 35 k |

Cima dei testi: «Telepathy 100 feet» (404 occorrenze con traits), «Fast Healing 2 (In Open Air)» (153), «Draconic Frenzy» (varianti claw/tail/wing/horn, 160+), Mythic Power, At-Will Spells, Coffin Restoration, Mythic Resilience, Attack of Opportunity (Jaws Only), Swift Leap, Shuffle the Deck, Read the Cards…
Cima dei nomi: Mythic Power, Remove a Condition, Golem Antimagic, Wind-Up, Attack of Opportunity (Special), Infused Items, +2 to Sense Motive, Evasion, Recharge, «+1 Status to All Saves vs. Vitality».
