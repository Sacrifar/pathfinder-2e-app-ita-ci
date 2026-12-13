# Analisi: effetti degli impulsi del Cinetista (attivabili e condivisibili)

Analisi di sola lettura, 2026-11-17, branch `lavoro/k16-3b` + merge. Nessuna modifica al codice. Dati: 115 feat con tratto `impulse` (Foundry pf2e 8.6.1), `src/data/pf2e/feat-effects`, `effect-library.json`, `allyBuffCatalog.ts`. Censimento rigenerabile con lo script nello scratchpad della sessione (`census.py`); i fatti sul codice sono letti, non provati con un test (vedi «Non verificato»).

## 1. Come funziona oggi

**A. Effetto attivabile su di sé** (pannello effetti attivi, «libreria effetti»)
1. `src/data/effect-library.json`: elenco curato di file Foundry (`category` + `path`, più `rankable`/`rankIsLevel`/`level`/`maxRank`). Una voce che non è in questo elenco **non esiste** per l'app: il link `@UUID[...Effect: X]` nella descrizione del talento viene reso come semplice testo (`plainText` in `effectLibrary.ts`).
2. `effectLibrary.ts` `getEffectLibrary()` legge il file Foundry, toglie le regole di sola presentazione e ricava la fonte dal primo paragrafo «Granted by @UUID[Compendium.pf2e.feats-srd.Item.X]» (`parseSources`; solo i pack `spells-srd`, `equipment-srd`, `feats-srd`, `actionspf2e`).
3. `effectSuggestions.ts` `getSuggestedEffects(character)`: suggerisce le voci la cui fonte il personaggio possiede (talento in `character.feats` con livello ≤ attuale, per slug o `_id`). Suggerire non attiva niente: il giocatore accende l'effetto (`EffectLibraryPicker.tsx`, `effectActivation.ts` `activateEffect`, `effectInstances.ts` `createActiveEffect`/`instantiateEffect`).
4. Le regole ammesse sono `EFFECT_RULE_KEYS` (Resistance, Weakness, Immunity, FastHealing, FlatModifier, BaseSpeed, Sense, TempHP): `instantiateEffect` scarta le altre. `substituteFormula` sostituisce solo `@item.level` e le scelte `rulesSelections`. `@actor.level` e `@actor.system.movement.speeds.land.value` si valutano (formulaEvaluator): per questo Cyclonic Ascent (`BaseSpeed fly = max(30, land)`) è realizzabile senza codice nuovo.
5. Tiri numerici legati al livello di chi crea l'effetto: meccanismo `rankIsLevel` (solo Aura Junction (Water): il «grado» scelto è il livello del cinetista; `effectPickerRank.ts` parte dal livello scheda se si ha la giunzione).
6. Aure: `auraSelfEffects.ts` applica a sé le regole `Aura` di una fonte attiva (talento, privilegio, oggetto) con un toggle `self:effect:<slug>`; funziona per le aure di talento/privilegio (es. Aura Junction), non per le posture degli impulsi (§2).

**B. Condivisione con altri personaggi** (fase 7, `docs/buff-alleati/architettura.md`)
1. `allyBuffCatalog.ts` `ALLY_BUFF_CATALOG`: chiave stabile, `source` = `{type:'library', effectId}` oppure `{type:'rules', rules, level}` con `ownedBy` (talento slug+`_id`, o incantesimo). In rete viaggiano solo chiave, grado, scelte, round (`allyOffers.ts` `PublishedOffer`), mai regole.
2. Chi concede: «Offri agli alleati» (`MyAllyOffersSection.tsx`, `getOfferableAllyBuffs`): per le voci di libreria serve che l'effetto sia in libreria **e** suggerito (fonte posseduta); per le voci `rules` serve `ownedBy`. Le aure (`category:'aura'`) derivano dal possesso e si sospendono. Offerte manuali in `character.manualAllyOffers`, pubblicate dalla sessione (`gmSession`/`SessionQueue`, campo `offers` nel documento del membro).
3. Chi riceve: sezione blu «Dagli alleati» nel pannello situazionale (`allyOffersStore.ts`, `allyOffersValidation.ts`); spuntare = accettare → `ActiveEffect` con `fromAlly` (`allyEffects.ts`).
4. Vincoli sul grado: `normalizeManualAllyOffer` limita `rank` a `min(maxRank, ceil(livello/2))` (grado d'incantesimo); `validateOffer` scarta `rank > maxRank`. Per gli effetti che scalano sul livello (non sul grado) esiste solo l'espediente `rankFrom: 'half-level'|'tier'` delle aure di giunzione.

## 2. Dove gli impulsi restano fuori (cause, in ordine di peso)

1. **Non sono in `effect-library.json`**: tra le 63 voci `feat-effects` ci sono solo Aura Junction (Air) e (Water) del Cinetista. Nessuno dei 28 impulsi con effetto Foundry compare né tra gli attivabili né tra le offerte. Tutta la catena (suggerimento → attivazione → offerta ad alleati) parte da questa lista.
2. **`@item.origin.level` non è risolto**: `substituteFormula` sostituisce solo `@item.level`, il contesto delle formule non ha `item.origin`. Le formule degli effetti dei livelli (Fresh Produce, Ocean's Balm, Spike Skin, Kindle Inner Flames, Orchard's Endurance, Conductive Sphere) restano non valutabili: la regola verrebbe ignorata. Serve una sostituzione `@item.origin.level` → livello del creatore (per sé: livello scheda; per gli alleati: livello pubblicato dal concedente).
3. **Posture con aura cinetica**: l'`Aura` sta nell'item `Stance: X` (feat-effects), non nel talento (le regole degli impulsi sono quasi tutte `[]`). Quell'item non è una fonte attiva per `auraSelfEffects`, quindi né il lanciatore né gli alleati ottengono l'effetto propagato (`Effect: Sea Glass Guardians` ecc.). Soluzione realistica: voce di libreria/catalogo sull'effetto propagato, con fonte il talento.
4. **Fonte non riconosciuta**: `Effect: Ghosts in the Storm` dice «Granted by ... feat-effects.Item.Stance: Ghosts in the Storm» (pack non mappato in `SOURCE_KIND_BY_PACK`): non sarebbe mai suggerito; serve un override di fonte (come per «Mountain Stronghold», `getEffectSourceRule`).
5. **Rank/livello nel catalogo alleati** (cap `ceil(livello/2)`, `maxRank` di grado): gli effetti sul livello del cinetista non passano senza una voce di catalogo con `rankIsLevel` (cap = livello).
6. **Classificazione dell'audit di copertura da correggere**: `docs/audit/copertura-effetti` mette Born to the Trees in B «avventura/campagna» (l'item Foundry riporta una pubblicazione d'avventura, ma il talento è Rage of Elements); Kindle Inner Flames, Fresh Produce, Ocean's Balm, Spike Skin, Orchard's Endurance sono C con priorità 2-3 (da alzare: sono casi dell'utente).
7. Collaterale (non è la segnalazione): in `ImpulsePanel.tsx` le spunte `elementalStanceActive` (Crowned in Tempest's Fury, Ignite the Sun, Furnace Form, Rebirth in Living Stone, Alloy Flesh and Steel, Consume Power, Living Bonfire) sono `useState` locale: non persistono né compaiono nel pannello situazionale, e riguardano solo il danno dell'Esplosione. Cyclonic Ascent/Spike Skin ecc. non hanno niente di equivalente.
8. `@actor.flags.pf2e.kineticist.auraRadius` (raggio dell'aura cinetica, usato dal Sense di Geologic Attunement) non è fornito da nessun codice: il tremorsense non avrebbe raggio.

## 3. Censimento degli impulsi con effetto (28 impulsi / 34 item effetto)

Legenda sezione «Libreria»: **LIB** = realizzabile con le regole già supportate (solo voce in elenco + test); **LIB+O** = serve prima `@item.origin.level` (punto 2); **P** = parziale (parte applicabile + nota); **NO** = non realizzabile come effetto di scheda (Strike, DamageDice, CreatureSize, RollTwice, GrantItem, nessuna regola). Nessuno è oggi in libreria, tranne dove indicato «A» (già gestito altrove). «Condivisibile» = oggi offribile agli alleati (solo Shattershields, che ha una voce `rules` nel catalogo).

| Liv | Impulso | Effetto Foundry (regole) | Libreria | Beneficiari / durata | Condivisibile oggi | Cosa manca |
|---|---|---|---|---|---|---|
| 1 | Eternal Torch | Eternal Torch (Strike, FlatModifier, TokenLight) | NO | sé, durata illimitata | no | torcia = Strike improvvisato; fuori modello |
| 1 | Fresh Produce | Resistance vuoto `2*(1+floor((origin-1)/2))` | LIB+O | 1 creatura nell'aura (anche sé), 10 min | no | origin.level; offerta ad alleato (bersaglio scelto: va bene come offerta manuale) |
| 1 | Geologic Attunement (postura) | Sense tremorsense ×2, predicato `kinetic-aura`, range = raggio aura | P | sé, postura | no | raggio aura non fornito (punto 8); toggle `self:effect:kinetic-aura` esiste già |
| 1 | Ocean's Balm | Resistance fuoco `floor((max(1,origin)-1)/2)+2` | LIB+O | 1 creatura toccata, 1 min | no | origin.level |
| 4 | Air Shroud (postura) | nessuna regola | NO | aura | no | solo testo: -1 agli attacchi a distanza che attraversano l'aura (dipende dai bersagli): resta descrittivo |
| 4 | Born to the Trees | BaseSpeed climb = land; FlatModifier +1 circ (Acrobatica/Atletica solo balance/jump) | LIB | 1 creatura (6°: fino a 5), 10 min | no | riclassificare da B; predicato azioni da provare |
| 4 | Lava Leap | FlatModifier CA +2 circ | LIB | sé, fino all'inizio del turno successivo | no | solo sé; 1 round: valutare se vale una voce |
| 4 | Magnetic Field / Ravel of Thorns / Winter Sleet (posture) | nessuna regola | NO | aura (effetti sui nemici) | no | descrittivi, esclusi |
| 4 | Thermal Nimbus (postura) | Resistance ×2 (tipo da scelta di origine) | P | sé e alleati nell'aura | no | scelta freddo/fuoco come ChoiceSet esplicito; valore = livello (come Aura Junction Water, `rankIsLevel`); seconda regola con giunzione di fuoco |
| 6 | Consume Power | FlatModifier (+½ livello) | A | sé, prossimo impulso di metallo | no | già in `kineticistBlast`/ImpulsePanel (stato locale, non persistito) |
| 6 | Desert Wind (postura) | RollOption, FlatModifier, AdjustModifier | NO | aura | no | danno extra e occultamento: non modellabili |
| 6 | Steam Knight (postura) | FlatModifier velocità +10 ft status | LIB | sé, postura | no | niente (solo sé) |
| 8 | Conductive Sphere | Resistance elettricità = livello; AdjustStrike (runa shock) | P | alleati adiacenti alla sfera, fino a fine turno successivo | no | origin.level; la runa shock resta nota |
| 8 | **Cyclonic Ascent** | BaseSpeed fly `max(30, land)` | **LIB** | sé 10 min; dal 14° fino a 5 creature in più (solo volo) | no | voce in libreria + voce catalogo (offerta solo dal 14°) |
| 8 | Drifting Pollen (postura) | nessuna regola | NO | aura | no | descrittivo |
| 8 | Kindle Inner Flames | stance: Aura → Effect FlatModifier Riflessi+Acrobatica `ternary(origin>=12,2,1)` | LIB+O | sé e alleati nell'aura, postura | no | origin.level; Passo gratuito/colpi +2 fuoco restano testo |
| 8 | Spike Skin | Resistance fisica `max(4, floor(origin/2))` tranne adamantio | LIB+O | 1 creatura toccata (anche sé), 10 min | no | origin.level; `exceptions` già gestite da recalcDefenses |
| 12 | Furnace Form | Immunity/Resistance/Weakness/BaseSpeed/DamageDice | A | sé | no | già in kineticistBlast/Reminders |
| 12 | Ghosts in the Storm | Effect: FlatModifier Riflessi+Acrobatica +2 status (la variante «(Move)» ha GrantItem/AdjustStrike) | LIB | sé e alleati nell'aura | no | override di fonte (punto 4); Occultato/runa shock restano testo |
| 12 | Sea Glass Guardians | FlatModifier CA e TS +1 status | LIB | sé e alleati nell'aura, postura | no | niente (la cura sul critico è testo) |
| 12 | Shattershields | FlatModifier CA +1 circ | LIB | sé e alleati nell'aura | **sì (alleati)**; per sé no | voce di libreria per sé, o catalogo `library` al posto di `rules` |
| 14 | Alloy Flesh and Steel | Immunity/Resistance/Strike/DamageDice | A | sé | no | già in kineticistBlast/Reminders |
| 14 | Assume Earth's Mantle | CreatureSize, BaseSpeed climb, FlatModifier, ActiveEffectLike | NO | sé | no | taglia non supportata |
| 14 | Orchard's Endurance | Resistance contundente/perforante 5 (7 da 18°, origin) + RollTwice | P | sé e alleati nell'aura | no | origin.level; RollTwice resta nota |
| 18 | Crowned in Tempest's Fury | BaseSpeed fly 20, velocità +10, DamageDice | A/P | sé | no | già: toggle velocità (featSupplementRules) + ImpulsePanel; volo 6 m non modellato |
| 18 | Rebirth in Living Stone | TempHP, Immunity, DamageDice | A | sé | no | già in kineticistBlast/Reminders |

**Impulsi con beneficio a sé/alleati ma senza item effetto Foundry** (decisione richiesta dall'utente: «beneficio con durata»):
- Candidati realizzabili con regole scritte a mano (come Shattershields): *Return to the Sea* (4°, 10 min: +1 status CA/TS solo contro creature anfibie/acquatiche → dipende dal bersaglio: resta descrittivo, il resto è respirare sott'acqua/Feet to Fins: testo); *Swim Through Earth* (8°, BaseSpeed burrow = land, sostenuto): solo sé, poco valore; *Timber Sentinel*, *Plate in Treasure*, *Whirling Grindstone*, *Jagged Berms*, *Tree of Duality* (cura), *Dash of Herbs*, *Torrent in the Blood* (cure/istantanei): no (istantanei, a bersaglio o a incantesimo).
- Armature d'impulso (*Armor in Earth*, *Hardwood Armor*, *Metal Carapace*, 1°, CA +3/+4, limite Des, penalità): richiedono un modello di armatura sostitutiva; fuori da questo lavoro (da decidere a parte).
- Condizioni (*Clear as Air* Invisibile, *Ash Strider* Occultato, *Impenetrable Fog* Occultato area, *Body of Air* Vapor Form): condizioni a bersaglio/area, nessun modificatore numerico: restano testo.
- Offensivi o solo di movimento (81 impulsi su 115, appendice B di `docs/buff-alleati/C2-incantesimi-impulsi.md`): esclusi.

Quindi gli impulsi realmente utili da portare sono **13 effetti**: Cyclonic Ascent, Spike Skin, Fresh Produce, Ocean's Balm, Born to the Trees, Steam Knight, Lava Leap, Kindle Inner Flames, Ghosts in the Storm, Sea Glass Guardians, Shattershields, Orchard's Endurance, Thermal Nimbus (+ Conductive Sphere e Geologic Attunement parziali). Il resto è testo, già gestito (A) o fuori modello.

## 4. Proposta di lotti (max 3 punti, stessa area di file)

**Lotto 1 — Libreria: effetti già realizzabili** (`src/data/effect-library.json`, `effectSuggestions.ts`, test `activeEffects.test.ts`/`effectSuggestions.test.ts`, voci IT in `translations`/`NAME_IT_OVERRIDES` se mancano)
1. Aggiungere (`category:'feat'`) Cyclonic Ascent, Steam Knight, Lava Leap, Born to the Trees, Sea Glass Guardians, Shattershields. *Prova*: Cinetista L8 con il talento Cyclonic Ascent e velocità terrestre 25 → `getSuggestedEffects` contiene «Cyclonic Ascent»; dopo `activateEffect` + ricalcolo `speed.fly` = 30 (con terra 35 → 35); senza il talento o a livello inferiore → non suggerito. Sea Glass Guardians attivo → CA +1 status e TS +1 status. Il test «ogni voce cambia la scheda» resta verde.
2. Override di fonte per `Effect: Ghosts in the Storm` (pack `feat-effects` / `Stance:` → talento «Ghosts in the Storm») e aggiungerlo. *Prova*: Cinetista L12 con Ghosts in the Storm → effetto suggerito con `sourceNames:['Ghosts in the Storm']`; attivo → Riflessi +2 status e Acrobatica +2 status.
3. Test di non-regressione sul modello delle posture: l'aura Junction (Air/Water) già presente non viene suggerita due volte (`ownAura`).

**Lotto 2 — `@item.origin.level`** (`effectInstances.ts`, `effectPickerRank.ts`, `effectLibrary.ts`/library JSON)
1. `substituteFormula` sostituisce `@item.origin.level` con il livello del creatore; le voci con quella formula usano `rankable + rankIsLevel` (`level` minimo = livello dell'effetto, `maxRank:20`); partenza del selettore = livello della scheda se il personaggio possiede la fonte (estendere `initialEffectRank`: oggi solo giunzione d'acqua). *Prova*: formula `2*(1+floor((@item.origin.level -1)/2))` con rank 7 → resistenza 8; `max(4,floor(@item.origin.level / 2))` con rank 8 → 4, con rank 14 → 7.
2. Aggiungere Fresh Produce, Ocean's Balm, Spike Skin, Kindle Inner Flames, Orchard's Endurance (solo Resistance; RollTwice ignorato con `noteKeys` come per le altre voci con nota in errata). *Prova*: Cinetista L10 attiva Spike Skin → resistenza fisica 5 (eccezione adamantio) in `recalculateDefenses`; Orchard's Endurance a L18 → 7 contundente e perforante; Kindle Inner Flames a L12 → +2 Riflessi/Acrobatica, a L11 → +1.
3. Thermal Nimbus: `fixKnownEffectRules` (errata) trasforma `{item|origin.flags...thermalNimbus}` in un ChoiceSet freddo/fuoco; valore = livello (`rankIsLevel`). *Prova*: scelta «fuoco», livello 10 → resistenza fuoco 10; con giunzione di fuoco e aura cinetica attiva → +livello (predicato esistente).

**Lotto 3 — Condivisione agli alleati** (`allyBuffCatalog.ts`, `allyOffers.ts`, `allyOffersValidation.ts`, `allyEffects.ts`, test relativi)
1. `AllyBuffEntry.rankIsLevel` (cap = livello del concedente, `maxRank` fino a 20) in `normalizeManualAllyOffer`/`validateOffer`/`clampAllyRank`. *Prova*: concedente L12, entry rankIsLevel → rank richiesto 20 normalizzato a 12; offerta con rank 21 scartata dal ricevente.
2. Voci `library` per gli effetti del Lotto 1-2 che valgono per alleati: Cyclonic Ascent (dal 14°, bloccata sotto: `normalizeManualAllyOffer` → `undefined` con `minLevel:14`, campo nuovo; solo volo, round 100), Spike Skin, Fresh Produce, Ocean's Balm, Born to the Trees (100 round), Kindle Inner Flames, Ghosts in the Storm, Sea Glass Guardians, Orchard's Endurance, Thermal Nimbus; convertire Shattershields da `rules` a `library`. Le posture a aura cinetica restano `category:'ability'` con `range: 'kinetic aura'` (la spunta di chi riceve è la conferma «sono nell'aura»). *Prova* per voce: offerta pubblicata dal Cinetista che possiede il talento → il ricevente accetta → ricalcolo con i numeri attesi (es. Cyclonic Ascent L14 → `fly` 30; non offribile a L13; Spike Skin rank 16 → 8).
3. Test di allineamento `allyBuffCatalog.test.ts` (nomi IT = `effectNameIt`) e un test che ogni voce `library` del catalogo abbia l'`effectId` in libreria.

Regole rispettate: nessuna riga informativa nel pannello situazionale (tutto passa da attivazione esplicita o offerta con spunta di accettazione); effetti dipendenti dal bersaglio (Return to the Sea, Air Shroud, Desert Wind) restano descrittivi; ordine: 1 → 2 → 3 (il 3 dipende dai due precedenti). Ogni punto va in un diff piccolo; il Lotto 2 punto 1 tocca il motore (revisione `pf2e-reviewer` obbligatoria).

## 5. Non verificato

- Non ho eseguito test né aperto il browser: «non compare» è dedotto leggendo `effect-library.json` (nessuna voce impulso oltre alle due giunzioni) e la catena `effectSuggestions`.
- Non ho provato che `Sense` con `range` da flag, né i predicati `action:balance` di Born to the Trees, funzionino nella pipeline libreria: vanno provati nel Lotto 1 (altrimenti Geologic Attunement e il bonus di Born to the Trees si riducono a parziali).
- Non ho verificato come le posture sostenute (impulsi con tratto `stance`) siano rappresentate sul foglio (esiste solo `self:effect:kinetic-aura`); nessuna voce proposta richiede un nuovo stato di postura.
- L'elenco «beneficio senza item effetto» è fatto dalla lettura dei primi ~520 caratteri della descrizione per ~30 impulsi scelti con un filtro euristico; gli altri 57 sono giudicati offensivi dal filtro e da C2/appendice B, non riletti uno a uno.

Lezione nuova: nessuna.
