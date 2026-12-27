# Impulsi del Cinetista, Lotto 3: condivisione con gli alleati + 4 ritocchi del Lotto 2

## Esito
Fatto (punti 1-3 del Lotto 3 e ritocchi a-d). Branch del worktree `claude/k16-grantitem-ui` (base `lavoro/k16-3b`, mergiato), un commit (hash nel messaggio a Coord-A). Nessun CSS toccato, nessuna regola Firestore toccata.

## File e comportamento
- `src/utils/allyOffers.ts`: `AllyBuffEntry.rankIsLevel` e `AllyBuffEntry.minLevel` (campi nuovi). `normalizeManualAllyOffer`: con `rankIsLevel` il tetto è il **livello del concedente** (non `ceil(livello/2)`), `maxRank` fino a 20; senza grado richiesto vale il livello; con `minLevel` sotto quel livello ritorna `undefined` (non offribile). Decisione scelta tra le due letture di «cap = livello»: il rank è un tetto (`min(richiesto, livello)`), con default = livello; un'offerta già fatta tiene il suo livello (vedi «Salita di livello»).
- `src/data/allyBuffCatalog.ts`: 10 voci nuove (tutte `category:'ability'`, `source.type:'library'`), Shattershields convertito da `rules` a `library` (stessa chiave `ability:kineticist:shattershields`, effectId `6hh788S8hznyD66m`; tolti `ownedBy`, `description`, regole). Catalogo 23 → 33 voci.

| Voce (chiave `ability:kineticist:…`) | nome IT | rounds | note |
|---|---|---|---|
| `cyclonic-ascent` | Ascesa Ciclonica | 100 | `minLevel: 14`, solo volo, nessun rank |
| `born-to-the-trees` | Nato tra gli Alberi | 100 | nessun rank |
| `fresh-produce` | Prodotti Freschi | 100 | `rankIsLevel`, 1-20 |
| `oceans-balm` | Balsamo dell'Oceano | 10 | `rankIsLevel`, 1-20 |
| `spike-skin` | Pelle a Punte | 100 | `rankIsLevel`, 8-20 |
| `kindle-inner-flames` | Accendere le Fiamme Interiori | – (postura) | `rankIsLevel`, 8-20 |
| `ghosts-in-the-storm` | Spettri nella Tempesta | – | nessun rank |
| `sea-glass-guardians` | Guardiani del Vetro Marino | – | nessun rank |
| `orchards-endurance` | Resistenza del Frutteto | – | `rankIsLevel`, 14-20 |
| `thermal-nimbus` | Nimbo Termico | – | `rankIsLevel`, 4-20; scelta freddo/fuoco fatta da chi concede e portata dall'offerta |
| `shattershields` (convertito) | Scudi Frantumati | – | nessun rank |

  - **Non nel catalogo (motivo dalla `description`)**: *Steam Knight* («You gain a +10-foot status bonus to your Speed»), *Lava Leap* («granting you a +2 circumstance bonus to AC»), *Body of Air* («This has the same effects on you as Vapor Form»; «Level (+1) The resistance increases by 1»): tutte solo su chi le usa. Test: nessuno dei tre nomi è nel catalogo.
  - Deviazione dichiarata da D5 («niente bersaglio singolo» del vecchio catalogo): Spike Skin, Ocean's Balm, Fresh Produce, Born to the Trees colpiscono una creatura; sono nel catalogo perché richiesto dal brief e dalla decisione dell'utente.
- `src/utils/allyEffects.ts`: `allyEffectHidesRank` non nasconde più il badge per le voci `rankIsLevel` (il livello è un dato vero: «livello 12»); le altre `ability`/`aura` continuano a nasconderlo. L'effetto accettato (`fromAlly`) tiene il rank offerto: `effectLevelOnSheet` già escludeva `fromAlly` dal seguire la scheda del ricevente (ora provato anche per un ricevente che possiede lo stesso talento).
- `src/components/desktop/MyAllyOffersSection.tsx` (**fuori dall'elenco del brief, dichiarato**, indispensabile): `allyOfferRanks` ritorna `[]` per `rankIsLevel` (niente selettore del grado: sarebbe limitato a `ceil(livello/2)` e sbagliato), mostra il suggerimento «Offerto al tuo livello (N)…» e nelle offerte attive la dicitura «Livello N» invece di «Rango N».
- `src/i18n/en.ts` / `it.ts`: `situational.offerFixedLevel`, `effects.activeInactive`, `effects.sheetLevel`, `effects.choiceLabel.thermalNimbus` («Tipo di resistenza», chiuso il punto aperto del report L2: il picker non usa più il titolo di fallback «Scegli»). Nessun termine italiano nuovo di gioco.
- Ritocchi Lotto 2:
  - **a)** `effectInstances.ts`: `effectFollowsSheetLevel(def, character)` (esportata); `EffectLibraryPicker.tsx`: se il personaggio crea l'effetto (ha il talento o la giunzione d'acqua) il selettore «Livello» è sostituito dal testo in sola lettura «Il numero segue il livello della scheda (N)»; chi non ha la fonte vede ancora il selettore.
  - **b)** `ActiveConditions.tsx`: sotto il livello minimo il badge dice «inattivo: serve il livello N» (`effectLevelOnSheet` ora ritorna anche `minLevel`).
  - **c)** `ownEffectMinLevel`: il ramo «giunzione d'acqua» vale solo per `Aura Junction (Water)` (nome normalizzato), non più per ogni `rankIsLevel` senza fonte nominata.
  - **d)** `sessionGift.ts` + `types/character.ts` (**fuori elenco, dichiarato**: campo nuovo `ActiveEffect.rankFixed?: boolean`): un effetto `rankIsLevel` applicato dal GM porta `rankFixed: true`, e `effectLevelOnSheet` lo tratta come `fromAlly` (non segue la scheda). `effectFromGift` è ora esportata per il test. Oggi nessun effetto `received` è `rankIsLevel`, quindi il caso è solo preventivo (provato con Spike Skin direttamente).

Frasi della `description` implementate: Cyclonic Ascent «Level (14th) You can target up to five additional creatures, each of which gains a fly Speed equal to its land Speed or 30 feet… They don't gain the other benefits»; Thermal Nimbus «Choose cold or fire. You and allies in your kinetic aura gain resistance equal to your level»; Spike Skin «resistance 4… Level (+2) The resistance and damage each increase by 2»; Kindle Inner Flames «+1 status bonus… (12th) +2»; Ghosts in the Storm «+2 status bonus to Reflex saves and Acrobatics checks»; Sea Glass Guardians «+1 status bonus to AC and saving throws»; Shattershields «+1 circumstance bonus to AC»; Orchard's Endurance «resistance 5 to bludgeoning and piercing… Level (+4) +2» (RollTwice non applicato, già in `KNOWN_GAPS`); Fresh Produce «resistance 2 to void damage… (+2) +2»; Ocean's Balm «resistance 2 to fire for 1 minute… (+2) +1»; Born to the Trees «climb Speed equal to its Speed… +1 circumstance bonus» (come da Lotto 1).

## Salita di livello del concedente (verificato, test)
L'effetto già accettato **non si aggiorna da solo**. Il concedente L12 offre Spike Skin (rank 12 salvato nell'offerta); sale a L14 senza ripetere l'offerta → `getAllyOffers` continua a pubblicare 12 (cap = `min(livello, rank salvato)`), `reconcileAllyEffects` non cambia nulla, il ricevente resta a resistenza 8. Con una **nuova offerta** (stessa chiave, `addManualAllyOffer` la sostituisce) il rank pubblicato diventa 14 e `reconcileAllyEffects` aggiorna l'effetto del ricevente (resistenza 10). Se il concedente scende (builder) l'offerta si limita al livello attuale, e sotto il minimo della voce (8 per Spike Skin) non si pubblica più. Il suggerimento «Offerto al tuo livello (N). Se sali di livello, offrilo di nuovo per rinnovarlo.» lo dice nel modulo.

## Prove (tutte in `src/utils/impulseEffectsL3.test.ts`, 26 test verdi)
- Concedente L12: rank 20 richiesto → 12; 9 → 9; nessuno → 12; L20 → 20; sotto il minimo (L7, Spike Skin 8) → non offribile. Ricevente: rank 12 ok, 20 ok, 21 scartato, 7 (sotto il minimo) scartato.
- Cyclonic Ascent: mittente L13 → non offribile (né `getOfferableAllyBuffs` né `addManualAllyOffer`); L14 → offribile; ricevente con terra 25 → volo 30, con terra 35 (elfo + Elisir del Ghepardo) → 35; nessun rank pubblicato; un solo effetto.
- Thermal Nimbus da L12 (fuoco) a ricevente L9, anche se ha il talento → resistenza al fuoco 12; il ricevente sale a L11 → 12, a L20 → 12; `effectLevelOnSheet` = `{level:12, active:true}`.
- Spike Skin da L16 → resistenza fisica 12, da L12 → 8. Fresh Produce L14 → 14 void; Ocean's Balm L14 → 8 fuoco; Orchard's Endurance L14 → 5; Kindle Inner Flames L14 → +2; Thermal Nimbus freddo L14 → 14 freddo, 0 fuoco.
- Shattershields: una sola voce nel pannello offerte; +1 di circostanza alla CA al ricevente. Sea Glass Guardians +1 stato alla CA; Ghosts in the Storm +2; Born to the Trees scalata = terra.
- Allineamento catalogo (test): nomi EN/IT = `effectNameIt` della libreria, ogni voce `library` ha l'`effectId` in libreria, `rankIsLevel`/`minRank`/`maxRank` del catalogo coincidono con la voce di libreria, durata come nel testo (10 min = 100, 1 min = 10, posture senza), niente piedi nelle portate italiane; nessuna delle dieci voci compare per un Cinetista che non ha i talenti.
- Ritocchi: (a) `effectFollowsSheetLevel` vero col talento/giunzione, falso senza; (b) `minLevel` 8 sotto il livello, attivo da L8, senza talento sempre attivo; (c) un effetto a livello senza fonte e non «Aura Junction (Water)» tiene il rango scelto anche con la giunzione d'acqua; (d) regalo del GM rank 8 a un L10 con il talento → resta 8 (CA 4), anche a L14; lo stesso effetto proprio del personaggio a L10 → 6.
- Test adeguati: `allyBuffCatalog.test.ts` (conteggio 23 → 33), `allyBuffCatalogL7b.test.ts` (Shattershields esce dall'elenco `rules`, resta il suo test di ricezione).

## Comandi eseguiti
- `git merge lavoro/k16-3b` (già incluso), `npm install`, `npm run generate:pf2e-data`.
- `npx vitest run` mirati (impulseEffectsL3 26/26; 31 file ally/effetti/catalogo/pannello/cicli: 505 test verdi); `importCycles` 5/5.
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: 0 errori (4 warning `react-refresh` già presenti in `MyAllyOffersSection.tsx`).
- `npm run audit:effects` e `npm run check:delegato -- --base lavoro/k16-3b --allow …`: vedi messaggio a Coord-A.

## Misure CSS
Nessun CSS toccato. Il testo in sola lettura del punto (a) usa le classi esistenti `form-group` e un nome nuovo `effect-library-sheet-level` senza regole: va controllato a vista (sotto).

## Da ricontrollare nel browser
- **Offerta tra due schede in sessione**: scheda A = Cinetista L12 con Thermal Nimbus + Spike Skin, scheda B = qualunque personaggio L9 nella stessa sessione. In A «Offri agli alleati»: scegliere «Nimbo Termico» → compare la scelta «Tipo di resistenza» (Gelo/Fuoco), nessun selettore del grado, il suggerimento «Offerto al tuo livello (12)…»; confermare → in «Le mie offerte» la riga dice «Livello 12». In B la sezione blu «Dagli alleati» mostra l'offerta; spuntare → carta effetto «Nimbo Termico» con badge «livello 12», resistenza al fuoco 12; portare B a L11 e L15 → resta 12.
- Rinnovo: in A salire a L14, ritirare e ripetere l'offerta → B (spunta già accettata) passa a «livello 14» da solo.
- Ascesa Ciclonica: A con il talento a L13 → la voce non è nell'elenco «Cosa offri»; a L14 compare, B la accetta e ha Velocità di volo = max(terra, 9 m).
- Scudi Frantumati: una sola riga nell'elenco «Cosa offri» (non doppia).
- Picker «Effetti» di un Cinetista che ha Spike Skin: la voce suggerita mostra «Il numero segue il livello della scheda (N)» al posto del selettore «Livello del Cineticista»; layout della riga accettabile (nessun CSS nuovo, il blocco usa `form-group`). Un personaggio senza il talento che apre la stessa voce a mano vede ancora il selettore.
- Cinetista L12 con Thermal Nimbus attivo a mano, scheda portata a L3: la carta mostra «inattivo: serve il livello 4» al posto del badge «livello N».

## Non verificato
- Nessun test nel browser; nessuna prova con Firestore reale (le offerte passano solo da chiave, rank e scelte: nessun cambio alle regole).
- Il ramo di Thermal Nimbus con la giunzione di resistenza del fuoco (`@actor.level + @item.level`, predicato sull'aura cinetica propria): un ricevente che fosse a sua volta Cinetista con quella giunzione e l'aura accesa otterrebbe il raddoppio sull'effetto ricevuto. Caso raro, non trattato.
- Non ho rieseguito la suite completa (compito del coordinatore).

## Correttivi (revisione `pf2e-reviewer` su a01cbc748)
1. **ALTA, `rankFixed` scartato da `migrateCharacter`.** `src/types/character.ts`: la mappa degli `activeEffects` ora conserva `rankFixed` solo se è `true` (assente o non booleano resta assente). Prove (`impulseEffectsL3.test.ts`, «Correttivi Lotto 3»): effetto con `rankFixed:true` → ritrovato `true`; senza la chiave → senza; regalo del GM (rank 8) serializzato, ricaricato con `migrateCharacter` e ricalcolato con il talento a L10 → resistenza fisica 4 (non 6).
2. **MEDIA, Shattershields accettato prima della conversione.** `migrateCharacter` riscrive l'`effectId` `ally-rules:ability:kineticist:shattershields` in `6hh788S8hznyD66m` (mappa `MIGRATED_EFFECT_IDS`, estendibile). Prova: effetto vecchio con `fromAlly` → dopo la migrazione `effectId` nuovo, nome «Shattershields», +1 di circostanza alla CA nel ricalcolo, la riaccettazione della stessa (uid, chiave) è un no-op (stesso oggetto); un altro id `ally-rules:` non si tocca.
3. **MINIMA, livello mostrato sotto il minimo.** `EffectLibraryPicker.tsx`: il testo «Il numero segue il livello della scheda (N)» mostra `min(maxRank, livello scheda)` e non più il maggiore col livello della voce. Nessun test del componente (il picker dei test esistenti è reso in markup statico senza selezione): da ricontrollare nel browser.
4. La BASSA (`allyOffersValidation.ts`, il ricevente non verifica il livello dichiarato) non è corretta, come da brief.

Comandi: `git merge lavoro/k16-3b` (solo `docs/HANDOFF.md`), `vitest` su impulseEffectsL3, character.test, EffectLibraryUi, allyEffects, allyBuffCatalog, activeEffects: 9 file / 270 test verdi; `tsc -b` 0 errori; `check:delegato` vedi messaggio.

Da ricontrollare nel browser (aggiunta): Cinetista L3 con Spike Skin (talento dell'8°) aperto dal picker «Effetti» → il testo dice «livello 3», non 8.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna (heredoc su file del repo bloccato dall'hook B5, già in LEZIONI-AGENTI riga 13).
- Candidato hook: `npx eslint a.ts b.ts 2>&1 | tail` → l'hook B4 legge `2>&1` come percorso: ripetere senza redirect (già in LEZIONI-AGENTI riga 24).
- Candidato strumento: un test di coerenza «ogni voce `library` del catalogo ↔ voce di libreria» (flag `rankIsLevel`, `minRank`, `maxRank`, nome) esiste ora solo per le dieci voci degli impulsi (`impulseEffectsL3.test.ts`); estenderlo a tutto `ALLY_BUFF_CATALOG` in `allyBuffCatalog.test.ts` eviterebbe divergenze future (le voci L1/L7a non hanno `rankIsLevel` e non sarebbero toccate).
