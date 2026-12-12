# Correzione del KO 4 della QA del giro E (Fighter's Fork)

## Esito
Fatto. Branch `claude/fix-qa-lotti-e` da `origin/lavoro/migliorie-6` (f7be91297). Test mirati verdi, `tsc -b` pulito, eslint 0 errori. Verificato nel browser a 1440 e 375 px (it) e 1440 (en); server fermato.

Prima: spunta «Fluid Length» e riga «perde: Thrown 20» anche in italiano. Ora: «Lunghezza Fluida», «…; perde: Da lancio 6 m» (en «Fluid Length», «loses: Thrown 20 ft»).

## Causa
Due formazioni di etichetta diverse in `SituationalEffectsPanel.tsx`, entrambe con ripiego sullo slug in inglese:
1. **Nome della spunta**: `situationName(atom)` per l'atomo `fighters-fork:fluid-length` non trovava né una frase propria, né un talento, né un'entità con quel nome, e ricadeva su `titleCase('fluid-length')`. L'etichetta Foundry della RollOption (`PF2E.SpecificRule.Equipment.FightersFork.FluidLengthLabel`) non veniva mai letta.
2. **Tratto perso (e dato)**: `traitName` usava `traitNameIt(slug)`, che conosce «thrown» ma non «thrown-20» (il tratto con il numero), e ricadeva su `titleCase`. Le carte delle armi, invece, passano da `localizeTrait`/`formatTraitLabel`, che sanno staccare il numero: per questo la carta diceva «Da lancio 20» e la riga «Thrown 20».
Grasping Reach era a posto perché il suo atomo è lo slug del talento (nome tradotto dai dati del talento).

## File e comportamento
- `src/utils/rollOptionToggleName.ts` (nuovo): `rollOptionToggleName(atom, language)`. Indice letto in modo pigro (mai a livello di modulo) su oggetti, talenti, armi, armature e scudi: per ogni RollOption «toggleable» tiene le etichette Foundry e i nomi delle fonti. Un atomo con una sola etichetta prende la traduzione di `ROLL_OPTION_LABEL_IT` (oggi: Fluid Length = «Lunghezza Fluida», termine indicato dal coordinatore), o per un'etichetta `PF2E.Trait…` il nome del tratto come ovunque, o l'inglese ricavato dalla chiave (`prettifyFoundryLabel`: toglie i suffissi Label/Toggle/Title/Prompt/RollOption). Un atomo senza etichetta e con una sola fonte prende il nome tradotto della fonte (`localizeSourceName`). Con più fonti e nessuna etichetta unica: `undefined`, resta il ripiego del pannello.
- `src/utils/traitLabel.ts`: nuovo `strikeTraitText(slug, language, t)`: `localizeTrait` più la distanza dei tratti `thrown-N` / `volley-N` (numero in piedi) con l'unità della lingua (it metri: 20 ft = «6 m»; en «20 ft»), via `formatDistance`.
- `src/components/desktop/SituationalEffectsPanel.tsx`: `situationName` prova `rollOptionToggleName` prima del ripiego; `traitName` delle righe «ottengono / perde» e dei tratti di AdjustStrike usano `strikeTraitText`.
- Test: `rollOptionToggleName.test.ts` (5: Fighter's Fork it/en, fonte senza etichetta, atomo sconosciuto, `strikeTraitText` it/en), `rollOptionToggleName.coverage.test.ts` (1, ratchet sulle 67 spunte delle `ItemAlteration`), e aggiornato `SituationalEffectsPanel.strikeAlteration.dom.test.tsx`: il vecchio test ammetteva il nome inglese come ripiego («`traitNameIt('thrown-20') ?? 'Thrown 20'`») e fissava il difetto; ora si aspetta «perde: Da lancio 6 m» / «Lunghezza Fluida» in italiano e «loses: Thrown 20 ft» / «Fluid Length» in inglese. I test nuovi sono stati scritti prima del fix e rossi (modulo assente; test DOM rosso con «Thrown 20»).

## Le altre spunte delle RollOption del lotto E1
Il controllo `rollOptionToggleName.coverage.test.ts` elenca le 67 spunte che una `ItemAlteration` legge. Risolvono già bene le spunte con atomo = talento (Grasping Reach, Toppling Dance…) o con una frase propria. Restano **senza traduzione italiana** (ratchet: l'elenco è nel test):
- **11 con l'etichetta Foundry in inglese** (nome ricavato dalla chiave, non peggio di prima): `alternate-amp`, `amp-spell`, `blood-magic`, `environment:severe-cold`, `second-blood-magic`, `spell-shift`, `spell-trickster`, `spell-type`, `unstable-state`, `walking-cauldron-walking`, `worldsphere-type`. Servono traduzioni approvate (termini nuovi, non decisi da me): vanno aggiunte a `ROLL_OPTION_LABEL_IT`.
- **2 senza nome unico** (più oggetti con lo stesso atomo e nessuna etichetta): `expanded-buckler` (Sapling Shield), `wand-of-widening` (nove oggetti): ripiego del pannello.
Quelle senza etichetta ma con una sola fonte (Chimera's Claw, Folding Drums, Shadow Signet…) prendono ora il nome tradotto dell'oggetto.

## Comandi eseguiti
- `npx vitest run` (maxForks=2): `rollOptionToggleName`, `rollOptionToggleName.coverage`, `SituationalEffectsPanel.*` (8 file), `strikeAlterationTraits`, `traitLabel`, `importCycles`: 85 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 errori (1 warning preesistente di fast refresh).
- Browser (Playwright, porta 5186): Fighter's Fork a 1440 e 375 (it) e 1440 (en), Grasping Reach a 1440 (it); server fermato.
- Non lanciati (regola): suite completa, audit, build, `check:delegato`.

## Misure CSS
Nessun `.css` toccato.

## Seconda parte (richiesta del coordinatore, stessa PR)

### Le 11 etichette in inglese, ora tradotte (`rollOptionToggleName.ts`, tabella `ROLL_OPTION_NAME` per atomo)
Tabella per atomo e non per chiave Foundry, perché due atomi (`spell-type`, `worldsphere-type`) condividono lo stesso prompt Foundry. Ogni resa e la sua fonte:

| Atomo | Italiano | Inglese | Fonte della resa |
|---|---|---|---|
| `amp-spell` | Amp | Amp | `it.ts`, `psychic.amp.tab` («Amp») |
| `blood-magic` | Magia del Sangue | Blood Magic | `it.ts`, `sorcerer.bloodMagic` (anche in questa sessione per «+1 Magia del Sangue») |
| `second-blood-magic` | Secondo effetto di Magia del Sangue | Second Blood Magic | `it.ts`, `sorcerer.bloodMagicSecond` |
| `spell-shift` | Mutaincantesimi | Spellshifter | `translations.ts:2928`, «Dedizione Mutaincantesimi» (Spellshifter Dedication) |
| `spell-trickster` | Truffatore Magico | Spell Trickster | `GLOSSARIO-IT.md` (Spell Trickster = Truffatore Magico) e `feats.it.json` («Dedizione del Truffatore Magico») |
| `spell-type` | Codice della Distruzione e del Rinnovamento | Codex of Destruction and Renewal | `equipment.it.json` (nome dell'oggetto) |
| `worldsphere-type` | Gravità della Sfera del Mondo | Worldsphere Gravity | `feats.it.json` (Worldsphere Gravity) |
| `unstable-state` | Funzione Instabile | Unstable Function | `it.ts`, `invDistract.noUnstable` («funzione instabile») e `invUnstable.title` («Azioni instabili») |
| `walking-cauldron-walking` | Calderone Ambulante | Walking Cauldron | `equipment.it.json` (nome dell'oggetto) |
| `alternate-amp` | **Amp alternativo** | Alternate Amp | **DA APPROVARE**: nessuna resa nei dati; «Amp» come sopra + «alternativo» (Alternate) |
| `environment:severe-cold` | **Freddo intenso** | Severe Cold | **DA APPROVARE**: nessuna resa nei dati; cold = freddo (`GLOSSARIO-IT.md`), «intenso» per Severe |

Le due da approvare sono marcate nel codice (`ROLL_OPTION_NAMES_TO_APPROVE`).

### Oggetti con un nome per grado
`expanded-buckler` → «Scudo di Virgulto» (en «Sapling Shield»), `wand-of-widening` → «Bacchetta dell'Ampliamento» (en «Wand of Widening»): il nome tradotto dell'oggetto (`equipment.it.json`, es. «Scudo di Virgulto (Superiore)», «Bacchetta dell'Ampliamento (Incantesimo di Rango 1)») senza la parentesi del grado, quando è lo stesso per tutti gli oggetti che hanno quell'atomo.

### Carte dei Colpi e stampa: distanze in metri
`strikeTraitText` ora ha un quarto parametro (`translate`, la ricerca del nome base che le carte già usavano) e `strikeData.ts` (`traitBadges`, da cui legge anche la stampa `printStrikes.ts`) e il dettaglio dell'arma in `WeaponsPanel.tsx` lo usano. Risultato: «Da lancio 3 m» / «Thrown 10 ft», «Raffica 9 m» / «Volley 30 ft» (prima «Da lancio 10», «Raffica 30», anche in stampa). Test: `strikeData.distance.test.ts` (2: Pugnale e Arco Lungo, it/en) e, per le rese, `rollOptionToggleName.test.ts` (ora 20 test).

### Ratchet
`rollOptionToggleName.coverage.test.ts`: le liste di eccezioni sono ora **vuote** (prima 11 con etichetta inglese e 2 senza nome unico): un atomo nuovo senza nome rende rosso il test.

### Revisione di #157 (2 rilievi bassi)
- **Scatter**: `strikeTraitText` tratta come distanza anche `scatter-N` (`/^(thrown|volley|scatter)-(\d+)$/`). Test (rosso prima: «Dispersione 10»): Archibugio (Blunderbuss, `scatter-10`) «Dispersione 3 m» / «Scatter 10 ft», in `strikeData.distance.test.ts` (ora 3 test).
- **Nome italiano uguale all'inglese**: il ratchet segnala gli atomi risolti da `rollOptionToggleName` il cui nome italiano coincide con l'inglese. Trovati: `amp-spell` («Amp», legittimo: è il nome italiano del privilegio, `it.ts` `psychic.amp.tab`) e **`bolt-of-war`** (Jistkan War Crossbow): l'etichetta Foundry è un testo letterale «Jistkan War Crossbow - Bolt of War» e l'attivazione «Bolt of War» non ha una resa nei dati (l'oggetto sì: «Balestra da Guerra Jistkan», `equipment.it.json`). **Resa decisa dal coordinatore**: `bolt-of-war` = «Balestra da Guerra Jistkan – Dardo di Guerra» (inglese: l'etichetta originale). È in `ROLL_OPTION_NAME` di `rollOptionToggleName.ts`, la lista `SAME_NAME_TO_TRANSLATE` del ratchet è tornata vuota e il test controlla anche questa resa. Gli altri atomi che la prima prova mostrava uguali (`change-shape`, `attunement-shift`, `overwhelming-blow`, `lighting:dim-light`) non passano da `rollOptionToggleName` nel pannello (nome da talento, azione o frase propria), quindi non sono in elenco.

### Verifiche della seconda parte
- Test mirati (maxForks=2): `rollOptionToggleName*`, `strikeData.distance`, `strikeData.versatile`, `importCycles`, `SituationalEffectsPanel.*`, `strikeAlterationTraits`, `traitLabel`, `printLayout`, `strikeRuleProperties`, `printStrikes`: verdi (143 nei 17 file dell'ultimo giro). `tsc -b` pulito; eslint 0 errori.
- Browser (1440, 375, en): carte Pugnale «Da lancio 3 m», Arco Lungo «Raffica 9 m» (en «Thrown 10 ft», «Volley 30 ft»); stampa `/sheet/<id>/print`: «Da lancio 3 m»; riga di Fighter's Fork «Lunghezza Fluida … perde: Da lancio 6 m». Server fermato.
- Rossi scritti prima del fix: i test di resa e di distanza sono stati lanciati rossi (13 rossi) prima delle modifiche.

## Da ricontrollare nel browser
- Il pannello con le spunte delle 11 RollOption ora tradotte (Magia del Sangue, Truffatore Magico, ecc.) non è stato guardato una per una: sono coperte dal test sul nome, non da una prova a schermo.

## Non verificato
- Le due rese da approvare (`alternate-amp`, `environment:severe-cold`).

## Advisor
Nessuna consultazione.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: il ratchet `rollOptionToggleName.coverage.test.ts` copre solo le RollOption lette dalle `ItemAlteration`; lo stesso schema (nome di spunta dall'etichetta Foundry o dalla fonte) varrebbe per tutte le RollOption toggleable del pannello situazionale (centinaia): un test unico sulla lista completa mostrerebbe quante sono ancora in inglese.
