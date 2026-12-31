# Revisione #676: Riserva di Focalizzazione, archetipo Strega, qi di Student of Perfection (claude/fix-focalizzazione-archetipi)

Punta 8382f8c59, merge-base con `origin/lavoro/migliorie-6` a4485d9ae. 10 commit (uno è un merge della base), 28 file. Report del delegato: `docs/report/fix-focalizzazione-archetipi.md`.

**Verdetto: approvata. 0 alte, 0 medie, 0 basse.** In fondo ci sono quattro fuori lista per il coordinatore: due funzioni mancanti e due difetti preesistenti.

## Regola generale (manuale)
- Player Core 2, riquadro Qi Spells (`01_PF2R - Player Core 2.txt` ~7419): «The maximum Focus Points your focus pool can hold is equal to the number of focus spells you have, but it can never be more than 3». Stessa frase nel Druido (Player Core ~9882) e nella Strega (~14113).
- Il codice applica il tetto di 3 in un punto solo, alla fine di `calculateMaxFocusPoints`, e la PR non lo tocca. C'è un test «mai più di 3» per il Convocatore.

## Riserva per classe
- **Convocatore:** conta gli incantesimi di legame che costano un punto (`getSummonerLinkSpellIds`, esclusi i trucchetti Boost Eidolon e Reinforce Eidolon). Evolution Surge dà la base, Extend Boost, Unfetter Eidolon, Lifelink Surge ed Eidolon's Wrath aggiungono 1 ciascuno.
  - I talenti sono letti con `getEffectiveFeats`: quelli sopra il livello non contano (test «talento sopra il livello»).
  - Correzione dello slug: era `eidolons-wrath`, ora `eidolon's-wrath` in `summonerSpells.ts` ed `EidolonOptions.tsx`. Lo slug del talento conserva l'apostrofo (`featIdDetectors.test.ts:21`, `qaFixturesD.ts:313`). L'unica altra occorrenza, `compagniEidolonLib.ts:228`, usa il nome del file di Foundry, che non ha l'apostrofo: lì `eidolons-wrath` è giusto.
- **Druido** (Player Core ~9921-9922): l'ordine Selvaggio ha «Druid Feat Untamed Form» e «Order Spell untamed shift». Sono due incantesimi, quindi 2 punti; Untamed Form preso da un altro ordine dà anch'esso +1. Il vecchio commento («the Druid Order feat already gives the point») era sbagliato.
  - Untamed Form passa a `pool: 'add'`. Le voci sono deduplicate per nome (`seen`), quindi un Untamed Form concesso più uno scelto a mano conta una volta.
  - Order Magic (~10279): l'incantesimo iniziale di un altro ordine. È un `Set` con l'incantesimo del proprio ordine: lo stesso ordine non conta due volte. Filtra per livello (`getOrderMagicSpellIds`, `f.level > level`). Order Magic non è in `ARCHETYPE_SPELL_FEATS`, quindi non si conta due volte.
- **Bardo** (Player Core ~8057-8064): Lingering Composition, «You learn the lingering composition focus spell». Il maestro ha Controesibizione più Lingering Composition, quindi 2 punti. Prima la PR lo saltava come se fosse il primo punto. Test, scheda di riferimento `bard.ts` e cinque schede QA sono aggiornati alla regola giusta. Ho controllato che le schede abbiano due incantesimi non trucchetto.
- **Monaco** (commit `55f8c296b`, fuori incarico ma stessa regola): un punto per incantesimo qi (`getQiFocusPoints`, deduplicato per incantesimo), non per talento.
  - Qi Spells, Advanced, Master e Grandmaster sono `pool: 'none'` in `ARCHETYPE_SPELL_FEATS`.
  - Qi Spells è escluso dal conteggio per nome di `FOCUS_FEAT_NAMES`, quindi non si conta due volte.
  - Il Monaco non è in `FOCUS_SPELL_CLASS_NAMES`: niente punto di classe in più. Vale anche come seconda classe e nel ramo Magus/Negromante.
  - Manuale: Qi Spells ~7402, Advanced Qi Spells ~7529 («You gain qi blast, shrink the span, or another 3rd-rank qi spell»).

## Archetipo Strega (Player Core ~17245-17280)
- Dedizione: «Choose a patron … witch spells of your patron's tradition», Intelligenza. Basic Witchcraft: «a 1st- or 2nd-level witch feat». Basic/Greater Lesson (~14615): «You gain its associated hex, and your familiar learns the associated spell».
- `getArchetypeWitchHexes`:
  - Cackle e i malefici delle Lezioni, ciascuno +1 punto, con fonte propria (`focus-feat:Witch Hexes`: tradizione del patrono, Intelligenza, grado dell'archetipo);
  - niente Hex Spells né trucchetto del patrono, come vuole «aside from the tradition, you don't gain any other effects the patron would usually grant»;
  - escluso per la Strega di classe, anche come seconda classe (`hasClassFeatureOf`);
  - i malefici di classe (`witchHexes.ts`) sono protetti da `isWitchClass`: con l'archetipo non c'è nessun doppione con Patron's Puppet.
- L'incantesimo del famiglio entra fra gli incantesimi conosciuti dell'archetipo ed è marcato con `grantedSpells`. Quelli aggiunti a mano restano. Se cambia la Lezione, se ne va (test). Se si toglie la dedizione, i segni vanno con la voce dormiente.
- Livello: `getWitchFeatHexes` e `lessonsFromFeats` filtrano per livello (test «sotto il livello del talento»).
- Le schede salvate per slug e per `_id` sono provate (test «con i talenti salvati per slug»).

## Student of Perfection (Lost Omens World Guide ~5670-5681)
- «You gain the Ki Strike monk class feat, which grants you the ki strike ki spell and a focus pool of 1 Focus Point … Your ki spells from Student of Perfection are occult spells».
- Il segno `studentOfPerfection` sta sulla voce Qi Spells concessa dalla dedizione (`grantedBy` riconosciuto per slug e per `_id`, con test) e sui Perfect Ki. Fonte propria `focus-feat:Student of Perfection`, occulta, Saggezza.
- Il grado segue quello del Monaco al 9° e al 17°: test con CD e attacco uguali a quelli del qi proprio.
- `withQiTraditionInUse`: se gli unici qi sono quelli della dedizione, il blocco di classe è occulto e non c'è scelta. La scelta della tradizione va sotto il primo talento qi proprio, e vale per tutti i talenti attivi, anche sopra il livello (righe del piano). Coerente con l'invariante del builder.

## Invariante del builder, doppio conteggio, slug e `_id`
- Tutte le nuove letture escludono i talenti sopra il livello (`getEffectiveFeats`, filtro `level` esplicito). Nessuna voce viene cancellata.
- Doppioni coperti: Qi Spells (nome e incantesimo), Untamed Form concesso e scelto, Order Magic sul proprio ordine, Lingering Composition (una sola fonte: `devotionSpellSources`, non è in `ARCHETYPE_SPELL_FEATS`), malefici dell'archetipo contro malefici di classe.
- Slug e `_id`: `buildFeatCache` indicizza entrambi. Le Lezioni sono cercate per `f.id || f.rawId`; Order Magic per `order-magic` e `ORDER_MAGIC_RAW_ID`.
- `getFocusFeats` e `hasFocusAbilities` contano ancora 1 per Qi Spells, ma non li usa nessuno (`git grep`): nessun effetto.

## Nomi italiani
Nessuna stringa nuova nell'interfaccia. Gli id delle fonti (`focus-feat:Witch Hexes`, `focus-feat:Student of Perfection`) non vengono mostrati: l'intestazione usa la tradizione.

## Fuori lista (per il coordinatore; non sono rilievi di questa PR)
- **F1, funzione mancante:** archetipo Evocatore, Basic/Advanced Synergy → Extend Boost, Lifelink Surge e simili. Per un personaggio che non è Evocatore probabilmente non arriva nessun incantesimo di legame né il punto. Il delegato lo dichiara «da verificare». Per la regola «funzioni mancanti: subito» va assegnato ora.
- **F2, funzione mancante:** archetipo Druido, Order Magic preso con Advanced Wilding: nessun incantesimo (dichiarato dal delegato). Come F1.
- **F3, preesistente:** `splitFocusSpells` (`spellListData.ts`) e `printSpellPage.ts` mettono fra i trucchetti ogni incantesimo con il tratto «composition». Così Controesibizione, che è un incantesimo di focalizzazione, finisce fra i trucchetti. Da controllare se «Lancia» spende il punto.
- **F4, già segnalato** (`fix-riposo-tomo-it.md`): la Dedizione dell'Allievo della Perfezione non si sceglie dalla finestra dei talenti, per via del prerequisito misto.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git log`, `git diff --stat`. `git diff` di `focusCalculator.ts`, `archetypeSpellFeats.ts`, `featurePlanChoices.ts`, `witchSpells.ts`, `spellSources.ts`, `recalcSpells.ts`, `summonerSpells.ts`, `EidolonOptions.tsx`, `types/character.ts` e dei test `monkQiTradition`.
- `git show` della punta per: `focusCalculator.ts`, `archetypeSpellFeats.ts` (grant e punti), `druidOrderSystem.ts` (Order Magic), `summonerSpells.ts`, `eidolonFeats.ts`, `witchHexes.ts`, `classSpellExtras.ts`, `compagniEidolonLib.ts`, e l'elenco dei casi di `witchArchetypeHexes.test.ts` e `focusPoolCount.test.ts`.
- Manuali: Player Core ~7782-7839, 8057-8064, 9856-9922, 10112-10116, 10279, 14110-14125, 14605-14620, 17240-17280; Player Core 2 ~7402-7425, 7529; LO World Guide ~5670-5681.
- Nessun test lanciato (solo lettura). Il delegato riporta `check:delegato` verde. `test:guardie` non è stato lanciato.

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT e 375 EN | `FL9-convocatore-L6`; poi portare il livello a 3 e di nuovo a 6 | 3 punti; al 3° Ira dell'Eidolon e Lifelink non contano; risalendo tornano; nessun punto speso recuperato |
| 1440 IT | `FL7-guerriero-strega-L6`: cambiare la Lezione dalla finestra dei talenti | il maleficio e l'incantesimo del famiglio cambiano; uno aggiunto a mano resta; fonte Divino/Int |
| 375 IT | `FL7`: togliere la Dedizione | niente malefici, niente Riserva, niente incantesimo del famiglio |
| 1440 IT | `FL8-monaco-perfezione-L5` al 9° | le due intestazioni (Occulto, Divino) hanno la stessa CD; scegliendo Occulto resta una sola intestazione |
| 1440 IT e 375 | Druido Selvaggio L2 con Untamed Form; Bardo maestro | Riserva 2; Riposo e Rifocalizzare riempiono fino a 2 |
| Stampa | Bardo maestro e `FL7` | numero di punti uguale alla scheda (la stampa non è stata guardata dal delegato) |
