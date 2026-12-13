# Effetti L-E5b-1: effetti subiti (lato scheda)

Branch `claude/effetti-LE5b-1` (da `lavoro/effetti-stampa-forme` 93d850873). Esito: **34 voci «subite»** nella libreria (312 → 346), flag `received`, mai suggerite, chip «Subiti» nel picker con etichetta «Subito» sulle righe. Test mirati verdi, `tsc -b` 0, eslint pulito, `audit:effects` rosso solo per Benediction (noto).

## Cosa è cambiato

1. **Flag e API** (`src/data/effect-library.json`, `src/data/effectLibrary.ts`): voce con `"received": true` → `EffectDef.received?: boolean`. Nessuna nuova `EffectCategory` (le voci restano spell/item/feat). Nuova `getReceivedEffects()` per il lato GM (lotto successivo). Commento di criterio riscritto: gli effetti subiti da altri sono ammessi, mai suggeriti; restano fuori quelli sul danno/attacchi dell'incantatore, sul famiglio, i buff per alleati.
2. **Mai suggerite** (`effectSuggestions.ts`): `if (def.received) continue;` prima della ricerca della fonte, quindi nemmeno se il PG possiede l'incantesimo/oggetto/talento.
3. **Picker** (`EffectLibraryPicker.tsx`, `src/utils/effectPickerFilter.ts` nuovo, `desktop.css`, i18n en/it): chip «Received»/«Subiti» (filtro sul flag: `effectMatchesFilter`), con un breve suggerimento sotto la riga dei chip quando è attivo; nella lista completa e sotto gli altri chip le voci subite hanno l'etichetta «Received»/«Subito» (classe `effect-library-row-received`). Le voci subite restano cercabili per nome (EN e IT).

## Voci prese (34) e non prese

Prese: le 7 tolte nel ritocco con punto A (Staggering Fire, Chaotic Spell, Silk Bracelet, Forge (Critical Failure), Wish-Twisted Form (Failure/Success), Threefold Limb (Ice)) e delle «31 già note» le 27 seguenti: Elemental Betrayal, Faerie Dust (Failure/Critical Failure), Sting of the Sea, Stumbling Curse, Take its Course (Hinder), Aura of Despair, Arboreal's Revenge (Speed Penalty), Sulfur Bomb, Deadweight Snare ×2, Glittering Snare ×3, Grasping/Hobbling/Static Snare, Catch Pole, Incendiary Ashes ×2, Clinging Ice, Tempest Touch, Silkspinner's Shield (Animated Strike), Drake Rifle (Cold), Pact Broker, Chatterer of Follies, Wand of Fey Flames. Il test «nessuna voce inerte» le accetta tutte: la penalità o la condizione cambia davvero la scheda.

Non prese, con motivo:

| Voce | Motivo |
|---|---|
| Entropic Wheel | non è subito: è il danno extra dei PROPRI incantesimi dell'incantatore («the target also takes cold damage equal to the motes»), badge dell'incantatore |
| Vindicator's Mark | il segno dà danno extra agli attacchi dell'incantatore (predicato `target:mark`): sul bersaglio non cambia nulla della sua scheda |
| Phase Familiar | resistenza del famiglio, non del PG |
| Stonethroat Ammunition (Success) | selettori `fangs-attack`/`jaws-attack` non supportati dal loader: fa salire il ratchet di `loader.fidelity` (effects 0 → 2). Tolta come da regola «regole non supportate fuori» |
| Font of Serenity, Bolstering Croak, Glaive of the Artist | «Allies within…»: buff per alleati, non effetti subiti |
| Clandestine Cloak (+ Greater) | doppione del toggle dell'oggetto nel pannello situazionale |
| Hallowed Ground | predicato `self:mode:undead`, inerte per un PG vivo |
| Codex of Destruction and Renewal | (al momento della consegna: rigenerazione senza campo sulla scheda; rimesso in libreria nei ritocchi) |

Nota sulle prese: Chatterer of Follies e Wand of Fey Flames hanno predicati (tratti degli incantesimi) che la scheda mostra come modificatori situazionali/opzionali, non come cifra fissa; il test «nessuna voce inerte» le accetta per questo. Pact Broker NON aveva predicato (Foundry applica la penalità a ogni attacco e danno): dal ritocco è un modificatore opzionale «contro chi ha lanciato il maleficio e i suoi alleati» (vedi «Ritocchi»). Catch Pole è la più dubbia (predicato `item:category:unarmed`): da guardare nel browser.

## Nomi italiani

Tutte le 34 hanno `nameIt` (test esistente). Riusate le traduzioni dell'incantesimo/oggetto/talento. «Bomba di Zolfo» per `Sulfur Bomb` (voce unica, senza qualità; le qualità già traducono «Bomba di Zolfo (Inferiore)» ecc.) sta in `NAME_IT_OVERRIDES` ed è già nel GLOSSARIO. Nessuna terminologia inventata.

## Test aggiunti / aggiornati

- `activeEffects.test.ts`: nuovo «L-E5b-1» (34 voci, tutte con flag, voci non prese assenti, Stonethroat fuori, ordinarie senza flag, Stumbling Curse = −2 a Atletica e Clinging Ice cambia la Velocità); «L-E5 review» non elenca più le 7 voci riammesse.
- `effectSuggestions.test.ts`: «covers the library» `{spell: 142, item: 134, feat: 60}` (+15, +15, +4); nuovo «received effects are never suggested» (PG con Stumbling Curse noto, Static Snare in inventario, Aura of Despair, e un PG che possiede TUTTE le fonti: nessuna suggerita; controllo: Bless sì).
- `effectPickerFilter.test.ts` (nuovo): «all» / «received» / chip di categoria.
- `EffectLibraryUi.test.tsx`: chip e etichetta in EN e IT.

## Verifiche

- `npx vitest run` su activeEffects, effectSuggestions, effectPickerFilter, EffectLibraryUi, sourceNameLabel, auraJunctionEffects, allyBuffCatalogL7b/c: 202+ verdi (ultimo giro sui 4 file toccati: 128 verdi).
- `npx tsc -b` 0; eslint sui file toccati pulito.
- `npm run audit:effects`: unico rosso «effects/Benediction 0 → 1» (+ totale), noto.
- `npm run check:delegato -- --base lavoro/effetti-stampa-forme`: vedi in fondo.

## Ritocchi (revisione pf2e-reviewer: «unibile con ritocchi»)

1. **Scelte del picker localizzate** (`src/utils/effectChoiceLabels.ts` nuovo, `EffectLibraryPicker.tsx`, i18n en/it): titoli `effects.choiceLabel.*` per speedPenalty, clingingIce, penalty, pactBroker, elementalBetrayal, wishTwistedFormDamageType, wishTwistedForm; valori `effects.choiceValue.air/earth/metal/water/wood` (Aria/Terra/Metallo/Acqua/Legno, dal GLOSSARIO). Le opzioni dicono il grado di successo dall'etichetta Foundry («Fallimento: -1», «Fallimento critico: -2»); le penalità di Velocità sono in unità della lingua («-5 ft» / «-1,5 m», via `formatDistance`); tipi di danno e gradi riusano `damage.*` e `situational.degree.*`. **Tempest Touch**: le due opzioni «-10» (fallimento e fallimento critico) hanno lo stesso valore e la scelta salva solo il valore (un secondo `<option>` con valore uguale non era selezionabile): diventano una voce «Fallimento / Fallimento critico: -3 m», key React = valore, quindi unica. Test: `effectChoiceLabels.test.ts` (6; include un controllo su tutte le 34 voci subite: titolo presente, nessun valore/etichetta duplicati, nessuno slug inglese in italiano).
2. **Pact Broker** (`errataSystem.ts` `EFFECT_RULE_FIXES`): la regola ha ora il predicato `target:pact-broker-side` (atomo di contesto → modificatore opzionale su attacco e danni, da spuntare; etichetta `situational.situation.target:pact-broker-side`: «Contro chi ha lanciato il maleficio e i suoi alleati»). Nessun cambio al ricalcolo. **Chatterer of Follies**: l'etichetta viene dal predicato Foundry (`enchantment`/`illusion`); corretto con la stessa tabella in `{or: [mental, illusion]}` come dice il testo dell'oggetto (remaster). Test in `activeEffects.test.ts` (2).
3. **Codex of Destruction and Renewal** rimesso in `effect-library.json`; tolto da `gone`; conteggi in `effectSuggestions.test.ts` item 134 → 135 (commento incluso); test in `regeneration.test.ts`: con l'effetto attivo `character.regeneration` ha la voce 20 e `fastHealing` no.

Verifiche dei ritocchi: vitest su activeEffects, effectSuggestions, effectPickerFilter, EffectLibraryUi, regeneration, effectChoiceLabels, archetypeLabels (7 file, 166 verdi); `tsc -b` 0; eslint pulito sui file toccati; `audit:effects` rosso solo «effects/Benediction 0 → 1» (+ totale, noto); `check:delegato --base lavoro/effetti-stampa-forme` VERDE (area saltata: nessun `--allow`). Nel worktree resta modificato `docs/report-fix/s11-materiali-scudi.md`, preesistente e non mio (non committato).

## Non verificato

Suite completa; browser (chip a 1440/375, colore dell'etichetta, suggerimento sotto i chip). Nessuna sessione/dev server avviata.

## Da ricontrollare nel browser

- Scheda → effetti → libreria: chip «Subiti» mostra solo le 34 voci con etichetta «Subito»; nella lista «Tutti» le stesse hanno l'etichetta; la ricerca «Stumbling» / «Maledizione…» le trova. 1440 e 375 px: la riga di chip (ora sei) va a capo senza tagli.
- PG con Stumbling Curse noto o una trappola in inventario: nessun suggerimento; attivando a mano l'effetto, la scheda cambia (−2 Acrobazia/Atletica).
- Voci dubbie: Pact Broker (scelta della penalità), Catch Pole, Chatterer of Follies, Wand of Fey Flames (modificatori situazionali).
