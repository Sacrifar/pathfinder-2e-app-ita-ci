# Fix: nomi di materiali in inglese nei testi italiani

Coordinatore: «Coordinatore Pathfinder 2e», id `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`.

## Esito

Fatto. Branch `claude/fix-materiali-it`, creato da `origin/lavoro/migliorie-6` (68b4d7653); PR in bozza #713 verso `lavoro/migliorie-6` (https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/713).

## File e comportamento

Testi italiani corretti (solo i valori, mai le chiavi inglesi):

| File | Voce | Prima | Dopo |
|---|---|---|---|
| `src/data/i18n/equipment-combat.it.json` | `descriptions/cGgN41q4Qo9taiOR` (Maglia di Foschia, riga 290) | «Realizzata in dawnsilver…», «maglia di maglia di dawnsilver» | «Realizzata in argento dell'alba…», «camicia di maglia di argento dell'alba» (originale: «dawnsilver chain shirt», `baseItem: chain-shirt`) |
| `src/data/i18n/equipment-combat.it.json` | `descriptions/dh4FEXlA0FxTfnpY` (bastone di adamantio, riga 963) | «placche di dawnsilver» | «placche di argento dell'alba» |
| `src/data/i18n/equipment.it.json` | `descriptions/ADruUHNWh2AuxJFb` (ferro da cialde, riga 9612) | «dawnsilver» ×4 | «argento dell'alba» ×4 |
| `src/data/i18n/equipment.it.json` | `descriptions/4AnNkIA5Ux6ePy7r` (oricalco) | «orichalcum» ×2, «Oggetti di Orichalcum» ×2 | «oricalco», «Oggetti di Oricalco» |
| `src/data/i18n/equipment.it.json` | `descriptions/YOgUBjv2YHzPFKUb` (oricalco) | «Lo skymetal più raro…», «orichalcum» ×4 | «Il metallo celeste più raro…», «oricalco» |
| `src/data/i18n/equipment.it.json` | `descriptions/ANvbi1zKF1So8bON` (martello celeste) | «martello da guerra in orichalcum», «12.375 mo di orichalcum» | «in oricalco», «di oricalco» |
| `src/data/i18n/creatures-evoc-texts/e03.it.json` | Djezet Extraction (Quickiron Plasm) | «questo prezioso skymetal» | «questo prezioso metallo celeste» |
| `src/data/i18n/creatures-descriptions/n6b-02.it.json` | crucidaemon | «nel ferro o nel mithral» | «nel ferro o nel mitral» |
| `src/data/classFeatureDescriptionsIt/inventor.ts` | Revolutionary Innovation, Impossible Alloy, Rune Capacity (righe 23, 52, 72) | «leghe di orichalcum», «noqual, orichalcum e siccatite», «l'orichalcum» | «oricalco» |

**Seguito (decisione del coordinatore, 2026-12-11): Darkwood = «Legno Crepuscolare», mai «Legno Scuro».** Controllate sull'originale Foundry tutte le 13 voci italiane con «legno scuro»:

| File | Voce | Originale | Esito |
|---|---|---|---|
| `src/data/weaponMaterials.ts` | `darkwood` (voce legacy, si vede solo su un personaggio salvato con quel materiale) | «Darkwood» | `nameIt` «Legno Scuro» → «Legno Crepuscolare», `descriptionIt` «legno scuro» → «legno crepuscolare»; `name` inglese invariato |
| `equipment-combat.it.json` | `CH2t4lYE6IbE3F3Q`, `iQM5xKCkfpfdPrzL`, `K07yZnXG1DQwFjX7` (Lancia Scheggiante, normale, Superiore e Maggiore) | «+2 duskwood greater striking spear», «thousands of duskwood splinters» | «lancia … di legno crepuscolare», «schegge di legno crepuscolare» (6 punti) |
| `feats.it.json` | `f8gIyes8j3A5GEzy` (Seat of Power) | «a duskwood longhouse» | «una casa lunga di legno crepuscolare» |
| `equipment-combat.it.json` | `HMjn8Ln1Wp1Ld2S3`, `xec2kwqFjxHjFwLa`, `SSZojuAMC9Npvfm3` (Staff of Final Rest) | «a sword made of dark wood» | colore: invariato, in whitelist |
| `equipment.it.json` | `Ywt7p5Fyx18lK8km`, `ZEf04zjwyiq1pLPj`, `cXXclq5ejIieBONp`, `yUSrm2I9aygMeME6`, `43sDl6XJgbvQZg9G`, `2Y4i0LVikmbifeQ9` | «dark wooden frame», «made of dark wood», «dark wooden mask», «dark, withered wood armor» | colore: invariato, in whitelist |

**Audit del testo italiano (richiesta del coordinatore, 2026-12-11):** `npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts` sulla base aveva 2 test rossi, venuti dalle PR unite oggi.
1. Testi inglesi a schermo, tradotti con i nomi già in uso:
   - «Kyonin Elves» (atomo `kyonin-elves` della condizione «solo se:» di Vie Tradizionali / Traditional Ways): nuova voce in `src/utils/rollAtomWordsIt.ts`, «legata a Kyonin o ai suoi elfi», ripresa dalla descrizione italiana del talento («prove … legate a Kyonin o agli elfi che vi abitano»). A schermo: «solo se: Azione: Ricordare Conoscenza e legata a Kyonin o ai suoi elfi».
   - «Vedi Stat Block» (`gm.viewStatBlock` di `it.ts`, titolo e aria-label di GMAddCreaturePopover): «Vedi blocco statistiche», come `gm.statBlock` = «Blocco statistiche» e `menu.copyStatBlock` = «Copia blocco statistiche».
   - «Wayfinder del Cronista» (`names` di `equipment.it.json`, Chronicler Wayfinder): «Trovastrada del Cronista», come gli altri Trovastrada (Arcaico, Birisonante, alla Moda, del Ritorno…).
2. Componenti nuovi montati in `src/audit/testoItComponenti.ts` (funzione `componentiDelleUltimePr`, impostazioni prese dai loro test DOM), ciascuno con un controllo in `dopo` che il testo sia davvero disegnato (un componente che restituisce `null` non conta come letto):
   - `RageTempHpLockNotice`, 5 varianti: attesa con Secondo Respiro (Barbaro 8°, tasto «Furia con Secondo Respiro» e suggerimento), attesa di un turno (17°), Furia senza PF temporanei, Secondo Respiro attivo, Affaticato;
   - `TrueShapeshiftPicker`: Druido 20° con Forma Selvaggia e Vero Mutaforma, in forma animale;
   - `SpellheartAffixSelect`: Stella Fiammeggiante con spada impugnata e pugnale, non applicata e applicata;
   - `WayfinderStoneSelect`: Trovastrada con Pietra dell'Eone (Mezzaluna), libera e incastonata (stato della risonanza);
   - `MobileDraftNumberField`: il campo dei PF massimi base con le etichette italiane di `MobileCharacterSheet`.
   Nessun componente in NON_MONTATI.
3. `testoIt.audit.test.ts` aggiunto a GUARDIE_AUDIT di `scripts/test-guardie.mjs`, nel solo campione. Aggiunge **circa 127 secondi** alla corsa audit di test:guardie: i 13 file di GUARDIE_AUDIT, config audit, 2 fork, passano da 61 s a 188 s. Corretto il commento che lo diceva «troppo lento». In `docs/DELEGA.md` la durata di test:guardie ora indica i 2 minuti in più.

**Migrazione (richiesta del coordinatore, 2026-12-11):** `migrateCharacter` (`src/types/character.ts`) riscrive `customization.material: 'darkwood'` in `'duskwood'` su ogni oggetto dell'inventario (armatura, arma, scudo), lasciando invariato il resto della personalizzazione (grado, nome, PF dello scudo). Tabella `LEGACY_SAVED_MATERIALS` con la sola voce darkwood; mithral resta, perché ha un nome suo («Mitral»). La migrazione è idempotente: un oggetto senza darkwood esce identico, e una seconda migrazione non cambia nulla. Stesse regole e stesso prezzo verificati: prezzo e livello passano da `materialPrices.ts` (`darkwood: DUSKWOOD`), l'armatura facile da indossare da `canonicalMaterialId`, nome e menu da `getMaterialById` e dalle opzioni dei materiali; l'effetto `bulkReduction` della voce legacy di `weaponMaterials.ts` non lo legge nessun modulo. Così su un personaggio salvato la riga legacy non compare più nel menu (resta solo «Legno Crepuscolare» = duskwood). Test in `src/types/character.test.ts`, «fix-materiali-it: il materiale legacy darkwood salvato diventa duskwood» (4 test: migrazione di armatura, arma e scudo con il resto invariato e l'export non toccato; idempotenza; menu senza riga legacy; prezzo, livello e regola uguali per arma, armatura e scudo ai gradi standard e alto). Commento di `canonicalMaterialId` in `armorPenalties.ts` aggiornato.

Nuova regola `legno-scuro` (`\blegn[oi]\s+scur[oi]\b`) in `glossario-vietati.json`, con le 9 voci di colore come falso-positivo in `glossario-whitelist.json`; test in `weaponMaterials.test.ts` («la voce legacy darkwood … è «Legno Crepuscolare» … mai «Legno Scuro»») e due frasi nel test della guardia. Il doppione «Legno Crepuscolare» nel menu di un oggetto salvato con `darkwood` è risolto dalla migrazione qui sopra.

Guardia (punto 3): `src/i18n/glossario-vietati.json` (la guardia che legge tutti i `*.it.json`, `it.ts` e le descrizioni italiane nei `.ts`, test `glossarioVietati.test.ts`) ha 14 regole nuove, una per materiale:
`mithral`, `dawnsilver`, `duskwood` (anche `darkwood`), `peachwood`, `orichalcum`, `sovereign-steel`, `cold-iron`, `adamantine`, `skymetal`, `keep-stone`, `sisterstone`, `throneglass`, `dragonhide`, `materiali-senza-nome-it` (warpglass, dreamweb, sloughstone, grisantian).
Lista nota dei casi voluti:
- `glossario-whitelist.json`, regola `adamantine`, `creatures-bestiary-texts/lotto-2.it.json` › `names/Adamantine Edges` = «Lame Adamantine», falso-positivo: «adamantine» è l'aggettivo italiano femminile plurale (come «Mantra Adamantino»). Unica violazione della regola nella base, dopo le correzioni.
- `skymetal` non scatta su «colpitore/colpitori di skymetal» (lookbehind nel pattern): nome approvato della creatura Skymetal Striker = «Colpitore di Skymetal» (caso D11 di `docs/report/evocazioni-n5.md`, glossario riga 172). Sono quattro voci (`e05` ×3, `n4b-02` ×1): in un pattern invece che in whitelist perché il nome tornerà in ogni nuovo testo della creatura.
- Djezet, Inubrix, Noqual, Siccatite: nessuna regola, il nome italiano è uguale (`weaponMaterials.ts`: `nameIt: 'Djezet'`, ecc.).
- I riferimenti `@UUID[…Dawnsilver Tree]` non sono testo visibile (la guardia li toglie già).

Test nuovo in `src/i18n/glossarioVietati.test.ts`: «lotto fix-materiali-it: i nomi inglesi dei materiali del Remaster sono vietati nei testi italiani; i casi voluti no» (23 frasi vietate, una per regola e variante, più le rese italiane, l'aggettivo «adamantino», il Colpitore di Skymetal, i quattro materiali con nome uguale e un `@UUID`).

Altri testi italiani controllati con gli stessi pattern (fuori dai `*.it.json`): `creatures-summon.json` («Leone Grisantiano», «Colpitore di Skymetal»: giusti), `creatures-summon-abilities.json`, `creatures-original.json`, `ritualTextsIt.ts` («argento dell'alba in polvere», «campane di ferro freddo»: giusti), `translations.ts`, i `descriptionIt` di `weaponMaterials.ts` e gli altri `src/data/*It.ts`: nessun nome inglese. La guardia legge anche le descrizioni dei `.ts` (privilegi, eredità, specializzazioni, moduli, componenti): da lì è venuto `inventor.ts`.

Documentazione: `docs/GLOSSARIO-IT.md`, una riga dopo Mithral con i nomi e le regole.

Altri lettori controllati: i testi passano da `equipment*.it.json` → barrel `src/data` (descrizione degli oggetti nel catalogo e nell'inventario); `classFeatureDescriptionsIt/inventor.ts` → finestra dell'Inventore e descrizioni dei privilegi; i testi delle creature → `useCreatureTexts()` (schede delle evocazioni e del GM). Nessun lettore confronta il testo: cambia solo ciò che si legge.

## Comandi eseguiti (con risultato)

- `npx vitest run src/i18n/glossarioVietati.test.ts --poolOptions.forks.maxForks=2` con le regole nuove e i testi della base: rosso su 3 voci di `inventor.ts` (le altre le avevo già corrette); poi verde, 55/55.
- Script nello scratchpad (`rosso-base.cjs`) che applica le 14 regole ai file della base `68b4d7653` (`git show`) e al worktree: base `equipment.it.json` orichalcum 10, skymetal 1, dawnsilver 4; `equipment-combat.it.json` dawnsilver 3; `e03` skymetal 1; `n6b-02` mithral 1; `inventor.ts` orichalcum 5. Dopo: 0 ovunque.
- `npx vitest run src/i18n/scansioneIt.test.ts src/i18n/caratteriSospetti.test.ts src/i18n/itDictionaryEnglishScan.test.ts src/i18n/scansioneArticoliIt.test.ts src/i18n/preposizioniNomiIt.test.ts src/data/classFeatureDescriptionsIt.test.ts src/data/i18n/ src/utils/creatureN5.test.ts --poolOptions.forks.maxForks=2`: 30 file, 1474 passati, 1 saltato (preesistente).
- `npx eslint src/i18n/glossarioVietati.test.ts src/data/classFeatureDescriptionsIt/inventor.ts`: pulito.
- Migrazione darkwood: `npx vitest run src/types/character.test.ts` prima del fix 3 rossi (migrazione, idempotenza, menu) e 1 verde (prezzo uguale, conferma del presupposto), dopo 11/11; poi `npx vitest run src/types/character.test.ts src/utils/armorMaterialOptions.test.ts src/utils/armorPenalties.test.ts src/utils/materialCost.test.ts src/utils/materialPrices.test.ts src/components/desktop/WeaponShieldSavedMaterial.test.tsx src/components/desktop/ArmorOptionsModal.test.tsx src/data/weaponMaterials.test.ts src/services/firebaseSync.test.ts src/utils/qaFixtures.test.ts src/utils/weaponName.test.ts src/utils/sellItemsConfigured.test.ts --poolOptions.forks.maxForks=2`: 12 file, 3120 verdi, 32 saltati (preesistenti); `npx tsc -p tsconfig.json --noEmit` filtrato su `src/types/character`: nessun errore (non è il `tsc -b` completo); eslint di `character.ts`, `character.test.ts`, `armorPenalties.ts` pulito.
- Seguito Darkwood: `npx vitest run src/i18n/glossarioVietati.test.ts src/data/weaponMaterials.test.ts src/data/weaponMaterialNames.test.ts src/utils/armorMaterialOptions.test.ts src/utils/armorPenalties.test.ts src/components/desktop/ArmorOptionsModal.test.tsx src/components/desktop/WeaponShieldSavedMaterial.test.tsx --poolOptions.forks.maxForks=2`: 7 file, 110 verdi; `npx vitest run src/data/i18n/ src/i18n/scansioneIt.test.ts src/i18n/caratteriSospetti.test.ts`: 25 file, 466 verdi; eslint dei tre file toccati pulito.
- Dopo la revisione dell'advisor (regola `adamantine` larga + whitelist, «camicia di maglia»): `npx vitest run src/i18n/glossarioVietati.test.ts --poolOptions.forks.maxForks=2` verde, 55/55 (nessuna voce di whitelist obsoleta, nessuna violazione nuova).
- Audit del testo italiano (`npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts`, campione):
  - sulla base `68b4d7653`: 2 test rossi (testi inglesi a schermo, componenti non montati), 163 s;
  - dopo le correzioni e i componenti montati: verde, 145 s.
- Misura per GUARDIE_AUDIT (config audit, `maxForks=2`):
  - A, i 13 file attuali: verdi, 185 test, 61 s;
  - B, gli stessi più `testoIt.audit.test.ts`: 14 file verdi, 188 s. La corsa B fa girare anche i controlli `dopo` dei componenti nuovi.
- `npx vitest run src/i18n/glossarioVietati.test.ts src/i18n/i18nParity.test.ts src/components/desktop/GMAddCreaturePopover.test.tsx src/i18n/itDictionaryEnglishScan.test.ts --poolOptions.forks.maxForks=2`: 4 file, 77 verdi.
- eslint di `testoItComponenti.ts` e `rollAtomWordsIt.ts`: pulito.
- Controlli finali, al via del coordinatore, dopo il merge di `origin/lavoro/migliorie-6` (con #712 e #714; merge `1d92a4045`, nessun conflitto), uno alla volta:
  - `npm run generate:pf2e-data`: ok, 15 s.
  - `npx tsc -b`: 0 errori, 63 s.
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6`: VERDE, 188 s. 21 file; tsc 0 errori, eslint 0 problemi su 10 file, fixture QA verdi, 4 file di test verdi; area saltata (manca `--allow`).
  - test:guardie (senza `--skip-audit`, con testoIt): tutto verde in 662 s.
    - Principale: 94 file, 5394 test, 32 saltati, 390 s.
    - Audit: 14 file, 195 test, 3 saltati, 182 s; testoIt verde anche con le voci di #712 e #714, nessuna correzione necessaria.
    - Isolati: 3 file, 14 test, 86 s.

## Checklist

1. Test rosso prima del fix: sì, la guardia sui dati era rossa su `inventor.ts` e lo script mostra 24 corrispondenze sulla base; il test unitario è nato con le regole (è rosso senza le regole perché si aspetta l'id della regola).
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova; solo valori italiani corretti.
3. Nomi inglesi nell'interfaccia italiana: sì, è lo scopo del lotto.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: le descrizioni sono le stesse nelle due schede; righe in «Da ricontrollare nel browser».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi presi dallo script e dal test.
11. Regola dal manuale: n.a. (terminologia, non regole); nomi presi da `weaponMaterials.ts`, `it.ts` (`materials.*`), `equipment.it.json` e dal glossario.
12. Advisor: consultato prima di dichiarare finito (sezione «Advisor»).
13. Estensione ad altri oggetti: sì, ogni voce corretta è nella tabella sopra con prima e dopo.
14. Test di tutta l'area: sì, grep nei `*.test.ts(x)` di materiali, `_id` delle voci e nomi dei privilegi; lanciati i file che leggono questi testi (`classFeatureDescriptionsIt.test.ts`, `creatureN5.test.ts`, scansioni di `src/i18n` e `src/data/i18n`). Gli altri test trovati usano gli id dei materiali (`orichalcum`, `dawnsilver`), non i testi.
15. Tutte le strade dello stesso dato: sì, il testo italiano è letto solo come descrizione (catalogo, inventario, finestra dell'Inventore, testi delle creature); l'inglese non cambia.
16. Collisioni e doppioni: n.a., nessuna chiave cambiata.

## Test visti rossi prima del fix

- `src/i18n/glossarioVietati.test.ts › glossario: termini vietati nei testi attuali › nessun termine vietato fuori dalla whitelist`: rosso con le regole nuove su `classFeatureDescriptionsIt/` (Revolutionary Innovation, Impossible Alloy, Rune Capacity), verde dopo la correzione di `inventor.ts`. Le voci dei JSON le avevo già corrette prima di scrivere le regole: lo script `rosso-base.cjs` mostra che le stesse regole sui file della base danno 19 corrispondenze in quei JSON.
- `src/i18n/glossarioVietati.test.ts › … i nomi inglesi dei materiali del Remaster sono vietati…`: nato con le regole, non visto rosso (senza regole le frasi vietate non darebbero nessun id).
- `src/types/character.test.ts › fix-materiali-it: il materiale legacy darkwood salvato diventa duskwood ›` «armatura, arma e scudo salvati con darkwood diventano duskwood…», «è idempotente…», «nel menu dei materiali non compare più la riga legacy…»: rossi prima della migrazione, verdi dopo. «stesse regole e stesso prezzo…» verde anche prima: è la prova che la migrazione non cambia numeri.
- `src/data/weaponMaterials.test.ts › fix-materiali-it: la voce legacy darkwood …`: scritto dopo la correzione, non lanciato sulla base; sulla base `nameIt` era 'Legno Scuro' (`git show HEAD:src/data/weaponMaterials.ts`, riga 157), quindi `toBe('Legno Crepuscolare')` falliva. Le 4 voci di testo corrette avrebbero fatto scattare la regola `legno-scuro` fuori dalla whitelist.

- `src/audit/testoIt.audit.test.ts` (campione), rosso sulla base `68b4d7653` con 2 test:
  - inglese a schermo: «Kyonin Elves», «Vedi Stat Block», «Wayfinder del Cronista»;
  - inventario dei componenti non montati: i 5 componenti nuovi.
  Dopo il fix è verde.

## Decisioni

- Audit del testo italiano: «Kyonin Elves» = «legata a Kyonin o ai suoi elfi». È l'atomo «solo se:» di Vie Tradizionali e riprende il testo del talento in `feats.it.json`.
  - «Vedi blocco statistiche» segue «Blocco statistiche» già in uso.
  - «Trovastrada del Cronista» segue gli altri Trovastrada.
  - `testoIt.audit.test.ts` è entrato in GUARDIE_AUDIT anche se costa 2 minuti: è l'unico controllo che vede l'inglese a schermo e i componenti non montati, e la base li aveva portati senza che nessun delegato li vedesse.

- Guardia scelta: `glossario-vietati.json` invece di `itDictionaryEnglishScan.test.ts`, perché quest'ultima legge solo `it.ts`, mentre i difetti stanno nei `*.it.json` e nelle descrizioni dei `.ts`; la «lista nota» dei casi voluti è dentro i pattern (lookbehind del Colpitore di Skymetal, solo il sostantivo per adamantine) e, per i casi futuri, in `glossario-whitelist.json`.
- skymetal = «metallo celeste» (resa più usata nei testi: 19 «metallo celeste» e 10 «metalli celesti» contro 3 «metallo del cielo»; glossario tranche 2, lotto D1). Il nome della creatura «Colpitore di Skymetal» resta come approvato (D11); i quattro «colpitore di skymetal» nei testi delle creature (`e05`, `n4b-02`) non sono toccati.
- «maglia di maglia di dawnsilver» → «camicia di maglia di argento dell'alba»: oltre al materiale ho corretto il doppione «maglia di maglia» nella stessa frase, verificato sull'originale Foundry (`equipment/magic-armor/chained-mist.json`: «dawnsilver chain shirt», `baseItem: chain-shirt`; Chain Shirt = «Camicia di Maglia» in `equipment.it.json`).
- Adamantine: regola larga (`\badamantine\b`) con lista nota in whitelist, come chiede il brief; così scattano anche «eccetto adamantine» e «(adamantine)». L'aggettivo italiano plurale «adamantine» si mette in whitelist quando compare (oggi una voce, «Lame Adamantine»).
- Djezet, Inubrix, Noqual, Siccatite: nessuna correzione e nessuna regola, perché il nome italiano in uso è uguale all'inglese (`weaponMaterials.ts`: `nameIt: 'Djezet'`, `'Inubrix'`, `'Noqual'`, `'Siccatite (Calda/Fredda)'`; i testi li scrivono così, minuscoli nel testo corrente).
- Materiali senza resa italiana nei testi (nessuna occorrenza oggi, regola `materiali-senza-nome-it` senza nome imposto nel campo `correct`). Proposte consigliate, solo qui, da confermare quando un testo li userà: Warpglass = **vetro distorto**, Dreamweb = **tela onirica**, Sloughstone = **pietra della muta**, Grisantian Pelt = **pelliccia grisantiana** (coerente con «Leone Grisantiano» di `creatures-summon.json`).
- Darkwood (nome pre-Remaster) nella stessa regola di duskwood, con `correct` «legno crepuscolare»: è lo stesso materiale (`materialPrices.ts`: `darkwood: DUSKWOOD`, migrazione Foundry 902 duskwood-dawnsilver). Su decisione del coordinatore anche la voce legacy `darkwood` di `weaponMaterials.ts` e i testi che dicevano «legno scuro» per il materiale sono ora «legno crepuscolare» (sezione «Seguito» sopra).

## Da segnalare al coordinatore

- **Colpitore di Skymetal (D11)**: la scelta «Colpitore di Skymetal» era motivata con «le descrizioni degli oggetti scrivono lo skymetal». Dopo questo lotto nessuna descrizione italiana scrive più «skymetal» (ora «metallo celeste», come già Inventore e tranche 2), e `docs/report/tranche2-l40-l42.md` riga 129 indica «skymetal → metallo celeste». Il nome della creatura resta com'è (approvato dall'utente il 2026-12-04): se si vuole «Colpitore di Metallo Celeste» serve una nuova decisione; allora vanno cambiati `creatures-summon.json`, le quattro voci di `e05`/`n4b-02`, `creatureN5.test.ts` e va tolto il lookbehind dalla regola `skymetal`.

## Da ricontrollare nel browser

- Catalogo oggetti in italiano, 1440 e 375: cercare «Maglia di Foschia» (Chained Mist); atteso nella descrizione «Realizzata in argento dell'alba di grado standard … camicia di maglia di argento dell'alba resiliente superiore d'ombra +1», nessun «dawnsilver».
- Catalogo oggetti in italiano, 1440 e 375: cercare «Frammento di Oricalco» e «Lingotto di Oricalco»; atteso «l'oricalco è molto ambito…», tabella «Oggetti di Oricalco», nessun «orichalcum» né «skymetal».
- Catalogo oggetti in italiano: «Ferro da Cialde (Mitral)»: atteso «fatte di argento dell'alba di grado standard».
- Catalogo oggetti in italiano, 1440 e 375: «Lancia Scheggiante» (Splintering Spear) e le versioni Superiore e Maggiore; atteso «lancia +2 di legno crepuscolare …» e «schegge di legno crepuscolare», nessun «legno scuro».
- Importare un JSON di personaggio con un'armatura di legno (Rattan Armor) salvata con `customization.material: 'darkwood'` (fixture da creare se non c'è), aprire la finestra Opzioni dell'armatura in italiano: atteso il materiale «Legno Crepuscolare» selezionato e **una sola** riga «Legno Crepuscolare» nel menu; stesso prezzo mostrato di prima.
- Scheda di un Inventore (fixture di `scripts/qa/fixtures` con classe Inventore), finestra dell'Inventore, privilegio «Capacità di Rune»: atteso «leghe di oricalco».

- Scheda di un elfo con Vie Tradizionali, in italiano, pannello situazionale, 1440 e 375. Atteso: «legata a Kyonin o ai suoi elfi» e nessun «Kyonin Elves».
- Sessione GM in italiano, aggiungere una creatura. Il tasto del blocco statistiche deve avere titolo e aria-label «Vedi blocco statistiche».
- Catalogo oggetti in italiano: cercare «Trovastrada del Cronista». Atteso il nome italiano e nessun «Wayfinder».

## Non verificato

- Nessuna prova nel browser (brief: niente browser).
- Suite principale completa e `test:isolated` completo: non lanciati in locale (controlli del coordinatore o della CI).
- Nomi degli oggetti (chiavi `names`) con l'inglese pre-Remaster, es. «Waffle Iron (Mithral)» = «Ferro da Cialde (Mitral)» mentre la descrizione dice argento dell'alba: è il dato Foundry, non toccato.
- Testi con «Silver Mount» (background) e «Orb of Gold Dragonkind» (oggetto) in inglese: nomi propri, non materiali; fuori ambito.

## Advisor

Una consultazione, prima di dichiarare finito. Cosa ha cambiato: (1) «maglia di maglia» verificato sull'originale, era «chain shirt», quindi «camicia» e non «cotta»; (2) controllati i testi italiani fuori dai `*.it.json` (nessun caso nuovo); (3) regola `adamantine` resa larga con lista nota in whitelist invece del solo sostantivo; (4) tolte le proposte di nome dal campo `correct` (restano solo qui); (5) aggiunte le decisioni su djezet/inubrix/noqual/siccatite e su Darkwood = «Legno Scuro», e la segnalazione su D11.

## Candidato strumento

- «Materiali e nomi di oggetti in inglese nei testi italiani» → un controllo che prende i nomi inglesi delle voci di `names` di `equipment*.it.json` (e i `name` di `weaponMaterials.ts`) e li cerca nei valori italiani, con lista nota: avrebbe trovato questi casi senza elencare i materiali a mano.
