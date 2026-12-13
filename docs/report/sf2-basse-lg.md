# SF2 basse L-g: livello dei talenti ikon dell'Exemplar, +2 Religione del Vindicator

## Esito
Parziale per scelta di verità: punto 1 **corretto** (test rosso prima, verde dopo); punto 2 **già implementato**: la sonda di H2 era sbagliata (cercava il selettore `religion`, quello vero è `skill-religion`). Nessun codice da scrivere; aggiunto un test che blocca il comportamento.
Branch `lavoro/sf2-basse-lg` (da `lavoro/seguiti-finali-2`), commit sul branch (hash nel messaggio al coordinatore).

## File e comportamento
- `src/utils/exemplarSpark.ts` (`getOwnedImbueFeats`): ora conta il livello della VOCE in `character.feats[]` (`f.level ?? def.level`) invece di `def.level`. Un talento ikon preso al livello 8 (def 4) non è attivo a 7, lo è a 8, scelta (`imbues`) e voce restano.
  Altri usi di `def.level` nello stesso file: nessuno (l'unico era la riga 66).
- `src/utils/exemplarSpark.test.ts`: l'helper `exemplar()` dava a ogni voce `level: 1` (fixture irrealistica); ora la voce ha il livello del talento (`getImbueDef(slug).level`), come nei dati reali. Nuovo test «uses the level of the feat entry…» (rosso prima del fix: `getOwnedImbueFeats` a livello 7 restituiva 1).
- `src/utils/vindicatorDedication.test.ts` (nuovo, 6 test, già verdi: il comportamento esiste): la regola Foundry `FlatModifier` di Vindicator Dedication (selector `religion`, `circumstance` +2, predicato `or` azioni coerce/gather-information/make-an-impression/request + `or` `target:mark:hunted-prey` / `target:deity:{actor|deity.system.slug}`) è già resa dal meccanismo generico come modificatore opzionale per tiro (`situationalEffects.ts`, selettore `skill-religion`; `CombatColumn.tsx:187` e `MobileCharacterSheet.tsx:359` chiedono i tick con quel selettore). Prove: con la dedica a livello 2 → un tick +2 circostanza su `skill-religion`; assente su altre abilità/Percezione; assente senza dedica; assente sopra il livello della voce (dedica presa a 6, personaggio a 4) e di nuovo presente a 6; Ranger con edge Vindicator: assente a livello 1, presente da 2 (dedica concessa). Non entra nei totali sempre attivi.
  Frase implementata (description Foundry): «If the target of the check is also a worshipper of your deity or is your hunted prey, you gain a +2 circumstance bonus to the check.» (Coerce, Gather Information, Make an Impression, Request con Religione).
  Testo della spunta: `target:deity:{actor|deity.system.slug}` ha già la chiave in en.ts/it.ts («Il bersaglio venera la tua divinità»); `target:mark:hunted-prey` ha il suo dizionario. Nessuna riga nel pannello situazionale (non serve: è un tick sul tiro, niente duplicati).

## Comandi eseguiti
- `npx vitest run src/utils/exemplarSpark.test.ts`: rosso (nuovo test) → verde dopo il fix, 9/9.
- `npx vitest run src/utils/vindicatorDedication.test.ts`: 6/6 verdi al primo giro (feature già presente).
- tsc, eslint, test mirati e `check:delegato`: vedi messaggio al coordinatore (esiti finali sotto).

## Da ricontrollare nel browser
- Personaggio Ranger con edge Vindicator (o dedica manuale), livello ≥ 2, divinità impostata: aprire il tiro di Religione dalla scheda (desktop `CombatColumn`, mobile): deve comparire la spunta «Dedica del Vindicator +2 (solo se: …)» con le azioni e «Il bersaglio venera la tua divinità»; spuntata, aggiunge +2 al totale.
- Exemplar con un talento ikon impresso preso a livello alto: scendere di livello e vedere l'immanenza spegnersi (tab Ikon), risalire e vederla tornare.

## Non verificato
- Rendering reale della spunta di Religione nel browser (solo il dato e il selettore sono provati da test).
- Il testo condizioni della spunta mostra gli atomi in elenco piatto (le due `or` non si distinguono: «Coerce, Raccogliere Informazioni, …, preda cacciata, venera la tua divinità»): è il comportamento generico di `formatRollAtoms`, non toccato.

## Punto 3 (aggiunto dal coordinatore): Warped by Rage
- `src/utils/exemplarImmanence.ts` (`isWarpedByRageActive`): stesso difetto del punto 1 (usava `level < def.level` + «il talento c'è» senza il livello della voce). Ora `getOwnedImbueFeats(character).includes(def)`.
- `exemplarImmanence.test.ts`: helper `exemplar()` con livello voce = livello del talento (come nel punto 1); nuovo test «Warped by Rage uses the level of the feat entry»: preso a 14 → attivo a 14; a 13 niente +4 danni né buff `warped-by-rage`, scelta d'impressione conservata; risalendo a 14 torna attivo. Rosso prima del fix (a 13 il +4 restava), verde dopo; 24/24.
- Il controllo voce+dato sta già in `exemplarImmanence.ts:194` (`ownedImbue`): nessuna modifica (riferimento corretto nel «Correttivo»).

## Correttivo (rilievi del reviewer, stesso difetto: livello della voce ignorato)
1. MEDIA `getExemplarCritThreshold` (Branched Tree of Pain, `exemplarImmanence.ts`): guardava `level < 18` e la sola presenza del talento. Ora `getOwnedImbueFeats(character).includes(def)`. Test «usa il livello della voce»: preso a 20 → `undefined` a 19, 19 a 20.
2. BASSA `getMaxIkons` (`exemplarIkons.ts`): Additional Ikon conta solo con `(f.level ?? 8) <= livello`. Test: voce a 10 → 3 a livello 9, 4 a 10 (anche con `_id` Foundry).
3. BASSA `getSanctifiedSoulTrait` (`exemplarSpark.ts`): `find` con `(f.level ?? 1) <= livello`. Test: preso a 8 → a 7 niente tratto holy/unholy e niente tratto sul Colpo, a 8 sì; voce conservata.
4. Riferimento del punto 3 del report corretto (vedi sopra).
5. `exemplarSimpleFeats.ts`: i `has*` sono codice morto (l'unico import è `getExemplarFeats` da `ExemplarModal.tsx`; grep su `src` senza altri usi). Corretti comunque i tre `_id` scambiati/sbagliati con uno script che confronta ogni coppia slug/`_id` con i JSON in `src/data/pf2e/feats/class/exemplar`: `hasTwinStars` → `pJaJUmTrQkXW2s9G`, `hasRapidSpark` → `yR413t9x7poTHOCH`, `hasWarpedByRage` → `qsvtm35vkbB4wdUr` (nessun altro `_id` discordante). Non toccati: i `has*` restano senza controllo di livello (morti), e `getMaxIkons` duplicato in quel file (non usato; quello usato è in `exemplarIkons.ts`).
6. Altri punti con lo stesso difetto in `src/utils/exemplar*.ts` (grep su `featId`/`.feats`): `getEnergizedSparkTraits` (`exemplarSpark.ts`) contava anche le copie di Energized Spark prese a un livello più alto → ora salta le voci con `level > livello`; test «preso a 5 → vuoto a 4». Gli altri usi di `character.feats` (grant Shield Block/Leap, `getExemplarFeats`) non dipendono dal livello.
- Verifiche: `npx vitest run` sui 7 file `exemplar*.test.ts`: 55/55 verdi.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: sonda H2 sul +2 Religione cercava il selettore `religion` (il bonus selector delle abilità è `skill-<nome>`) e ha dato un falso «non implementato» → un helper di test `probeOptionalModifiers(character)` che elenchi tutti i tick opzionali con i loro selettori eviterebbe sonde sbagliate.
