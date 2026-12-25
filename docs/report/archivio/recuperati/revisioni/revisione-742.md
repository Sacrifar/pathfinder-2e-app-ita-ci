# Revisione PR #742: mutageni mancanti in libreria (2026-12-13)

Ramo `claude/fix-mutageni-libreria`, punta `ffbbfb4a2`, base `5999e7d48`. Report del delegato: `docs/report/fix-mutageni-libreria.md`.

## Esito

**Approvabile.** 0 alte, 0 medie, 4 basse (tre sono di testo). C'è anche un preesistente fuori ambito, già segnalato dal delegato.

La correzione dell'Accecato in `conditionModifiers.ts` è giusta per regola e non cambia altro (dettagli sotto). Ha un solo caso limite, la bassa B1.

## Controllo degli 8 mutageni (description Foundry e regole degli effetti)

| Famiglia | Description | Nella PR | Esito |
| --- | --- | --- | --- |
| Applereed | Atletica +2/+3/+4, Velocità +10/15/20 ft (status), una taglia in più senza effetti oltre allo spazio; CA -1, Riflessi -2; 1 min / 10 min / 1 ora | uguale; la portata resta quella di prima (`strikeReach.ts` con `ignoreSizeSteps`) | ok |
| Braccio Flessibile | Acrobazia +1/+2/+3/+4 per Sfuggire, Strisciare e Acrobazia in Movimento; portata +5/5/10/15 ft; -1 ad Atletica, Furtività, Furto e attacchi; -1 per dado ai danni | uguale: Acrobazia come spunta (predicato sulle azioni), la formula `@weapon.system.damage.dice * -1` è letta da `strikeData.ts:333`; il test controlla il -1 sul danno | ok |
| Peso Morto | Atletica +1..+4 per Spingere e Sbilanciare, CD su Tempra e Riflessi, TS contro movimento forzato o Prono; Ingombrato; Maggiore: tre taglie | spunte su Atletica e sui TS (errata `deadweightSaves`), Ingombrato derivato (condizione di stato letta per slug, quindi Maldestro 1 e -10 ft funzionano), nota per le tre taglie | ok |
| Idra | 10 min, visione totale, +3 alle prove di abilità di Int e Sag, una volta un grado meglio su Volontà contro mentale; Maldestro 1 | uguale; il grado meglio è una spunta (`one-degree-better`, letto da `degreeOfSuccess.ts`), il «una volta» nella nota | ok |
| Ittiosi | 1 min, guarigione rapida 2, riuscita automatica alla prova piana del sanguinamento persistente; Riflessi -2; +4 a chi ti Segue le Tracce per 24 ore | uguale; la riga della prova piana dice «riuscita automatica» (CD 0), niente riga inerte nel pannello situazionale | ok |
| Ommatoforico | 1 min, visione totale, +2 alla Percezione visiva, visione crepuscolare; -2 ai TS contro effetti visivi | uguale, tutte e due spunte; il Mutageno Perfetto toglie solo il -2 | ok |
| Pallestesico | 1 min, ecolocalizzazione precisa 40 ft, percezione tellurica imprecisa 60 ft, +2 alla Percezione con quei sensi; Accecato | uguale; la Percezione non prende il -4 (corretto, vedi sotto) | ok |
| Preda | Velocità +10/20/30/40 ft; Schivata Tempestiva +1/+2/+3/+4 di circostanza alla CA; fiuto e percezione tellurica al doppio, +2 ad animali e bestie | uguale; Superiore e Maggiore come scelta su un solo effetto, Schivata come interruttore `self:timely-dodge` | ok |

Le regole situazionali sono spunte vere, cioè con predicato e un modificatore che si applica al tiro: Acrobazia, Atletica, TS del Peso Morto, Volontà dell'Idra, Percezione e TS dell'Ommatoforico, Percezione del Pallestesico. La Schivata alza la CA quando l'interruttore è acceso (lo controlla il test). Non ci sono righe informative.

## La correzione dell'Accecato (`src/utils/conditionModifiers.ts:246-260`, `:536`)

- **Regola.** La description dell'Accecato (Foundry `conditions/blinded.json`, Remaster) dice che prendi -4 di penalità di status alla Percezione solo «if vision is your only precise sense». Foundry invece mette un `FlatModifier perception -4` senza predicato. La correzione segue la regola.
- **Cosa tocca.** La segnalazione `otherPreciseSense` va solo sulle voci con slug `blinded`. Il salto in `calculateConditionPenalties` riguarda solo `rule.selector === 'perception'`. L'immunità visiva e le altre condizioni non cambiano. `withPenaltyRelief` copia la voce con lo spread, quindi la segnalazione resta. Il tipo di ritorno non la dichiara, ma a runtime c'è.
- **Quando si legge.** Le penalità delle condizioni si calcolano sul personaggio già ricalcolato (`getEffectiveConditions` in `DesktopCharacterLayout`, `initiativeSkill`, `printSheet`, `gmSessionCharacter`…). Nessun valore salvato le include, quindi `senseDetails` non è mai quello del giro di ricalcolo precedente.
- **Accecato concesso da un'altra condizione.** Privo di Sensi concede Accecato: la voce concessa (`withGrantedConditions`) non porta la segnalazione e prende il -4. Privo di Sensi dà però già -4 di status alla Percezione e le penalità di status non si sommano, quindi il risultato non cambia.
- **Sensi esclusi.** Sono esclusi i sensi `conditional` (situazionali). I nomi dell'insieme `NON_VISUAL_SENSES` sono quelli di Foundry. Se un senso preciso non visivo manca dall'elenco, resta il -4, cioè il comportamento di prima.

Conclusione: corretta, e cambia solo il caso «Accecato messo a mano + un altro senso preciso non condizionale».

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse

**B1. L'Accecato con Assordato ed ecolocalizzazione perde il -4 per errore.** `conditionModifiers.ts:251-260`
- Scenario: Mutageno Pallestesico acceso, poi l'utente segna a mano Accecato e Assordato. L'ecolocalizzazione è udito preciso (Foundry: «precise hearing»). Da assordato non funziona, quindi la vista torna a essere il solo senso preciso possibile e il -4 andrebbe applicato. La scheda invece non lo applica.
- Fix consigliato: in `withOtherPreciseSense` non contare `echolocation` né `hearing` se fra le condizioni effettive c'è `deafened`. Basta una riga nel test (Accecato + Assordato + Pallestesico → Percezione -4).
- Il caso è raro. Si può anche accettare così, scritto nel report.

**B2. «Visione a 360 gradi» non è il termine già in uso.** `src/i18n/it.ts:6921`, `:6923` (`effects.note.hydra`, `effects.note.allAroundVision`)
- All-Around Vision è già tradotto «Visione Totale» in `feats.it.json`, in `it.ts` e nei testi delle creature (`creatures-summon-texts/lotto-1.it.json:98`, `creatures-mc-texts/t09`, `t11`, `creatures-tranche-texts/l34`, `l46`, `l50`, `l74`).
- Scenario: la carta dell'Idra dice «Visione a 360 gradi», la scheda di un talento o di una creatura dice «Visione Totale».
- Fix: «Visione Totale: non puoi essere fiancheggiato. …» nelle due note.

**B3. Nota dell'Ittiosi, italiano poco naturale.** `src/i18n/it.ts:6922` (`effects.note.ichthyosisTracked`)
- Il testo è «chi prova a Seguire Tracce tue ha +4 di bonus di circostanza».
- Fix: «Per 24 ore chi prova a Seguire le tue Tracce ha +4 di bonus di circostanza alla prova». Il nome dell'azione resta «Seguire Tracce» (`translations.ts:4338`).

**B4. Nota della Preda: «gittata» usata per la portata di un senso.** `src/i18n/it.ts:6924` (`effects.note.preyHunted`)
- «Gittata» nell'app indica le armi e gli incantesimi a distanza.
- Fix: «Fiuto e percezione tellurica ti individuano al doppio della distanza».

### Preesistente fuori ambito

**F1. Le condizioni non di stato concesse da talenti, oggetti o effetti non applicano le proprie regole.** `conditionModifiers.ts`, `calculateConditionPenalties`: `getConditions().find(c => c.id === active.id)`
- Già nel report del delegato. La ricerca usa l'id di Foundry, ma `grantedConditions` mette lo slug, per esempio `blinded`.
- Esempio: Accecato concesso da un effetto diverso dal Pallestesico, senza un altro senso preciso, non dà il -4 alla Percezione. Lo stesso vale per le altre condizioni con regole nei dati (Assordato, Affascinato…) quando sono concesse.
- Per il Pallestesico il risultato è giusto per caso, grazie all'ecolocalizzazione.
- Fix consigliato (lotto a parte): cercare per slug con `resolveConditionSlug` o per `getConditionSlug` del dato. Dopo il fix, B1 vale anche per l'Accecato concesso dal mutageno.
- Da aggiungere al registro dei bug.

## Note senza rilievo

- `getCharacterSize` con passi numerici alza anche la taglia che legge `battleFormView.ts:341` (Forma Sacra). I mutageni hanno il tratto polimorfismo, quindi una forma di battaglia li sostituisce per regola: il caso non si presenta.
- I nomi dei mutageni vengono da `equipment.it.json`. Le proposte nuove sono coerenti con il glossario e con `actions.it.json:474` («Schivata Tempestiva»), i sensi («ecolocalizzazione», «percezione tellurica») e le taglie: «Mutageno della Preda (Superiore o Maggiore)», «Versione dell'oggetto», «Superiore (+9 m, Schivata +3)», «Maggiore (+12 m, Schivata +4)», «{tipo}: riuscita automatica», «Portata +{distanza}», «usi l'ecolocalizzazione», «usi la percezione tellurica».

## Cosa non ho fatto

Non ho lanciato test né suite (li lancia il coordinatore in CI), né aperto il browser. Ho confrontato le regole con le description e le regole JSON di Foundry: i manuali .txt e Archives of Nethys non sono serviti, perché le description e i numeri dei JSON coincidono con quanto implementato e non c'era nessun dubbio da risolvere.
