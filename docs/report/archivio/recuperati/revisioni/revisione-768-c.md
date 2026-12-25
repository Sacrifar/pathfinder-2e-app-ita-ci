# Revisione PR #768 (terza): correzioni dopo la seconda revisione

Ramo `claude/fix-ordine-aumenti-abilita`, punta `ecef9ae03`, diff contro `35119c6f6` (commit `81dbab303` e `ecef9ae03`).
Metodo: prima il diff e i chiamanti, poi le schede (piano e scheda devono dare lo stesso risultato), poi le regole; solo alla fine il report del delegato.

## Esito

**0 alte, 0 medie, 0 basse, 1 cosmetica.** Le quattro correzioni reggono; piano, menu dell'aumento e scheda danno lo stesso risultato in tutte le schede provate.

## Rilievi

### Cosmetiche

**C1. Xun nel piano: il secondo menu può riproporre l'abilità scelta nel primo.** Con una sola abilità elencata ancora da salire (per esempio Furtività), il primo menu offre Furtività e il secondo passa al ripiego. Il piano però cammina senza le scelte (`getCuratedGrantChoices` non le conosce), quindi nel ripiego (abilità addestrate, sotto esperto) Furtività è ancora presente. La scheda poi non la alza una seconda volta (è già esperta), e la scelta doppia va persa in silenzio. Con due abilità da salire succede lo stesso: i due menu offrono le stesse due, come dice il test. Rimedio facoltativo: nel piano togliere dal secondo menu il valore già salvato nel primo, come fa il piano dell'eredità con `picks.some(…)`.

## Schede provate sul codice (reggono)

Piano dell'eredità (`featurePlanChoices.ts`, base al 1° livello senza talenti né aumenti, solo `skillIncreases[0]`):
- Guerriero 4° Old-blood Vishkanya, Società addestrata solo da un talento del 2° o da un aumento del 3°: niente scelta nel piano, e la scheda addestra Società con l'eredità. Coincidono (test nuovo).
- Società addestrata dal background o dalla classe, o fra le abilità iniziali (`manualSkillTraining`): la scelta c'è, e la scheda vede Società addestrata al momento dell'eredità (`train(1)` e la mappa di partenza vengono prima di `run(heritageGrant)`). Coincidono. Per le regole è corretto: «If you would automatically become trained in Society (from your background or class, for example)».
- Bonus di sovrapposizione (`skillIncreases[0]`) su Società: tenuto nella base, come nella scheda. Intelligenza del 1°: applicata in tutti e due. Coincidono.
- Talento di 1° livello con abilità aggiuntiva (`getFeatChoiceTrainings` la mette in `train(1)`, quindi prima dell'eredità, mentre la base del piano ha `feats: []`): sarebbe uno scarto, ma nei dati non c'è un caso reale. Le abilità aggiuntive non curate passano solo dalle dedicazioni (`calculateDedicationAdditionalChoices`), che partono dal 2° livello. Regge.

Xun (`featSkillGrantWalk.ts`, `stillToRaise` contato prima delle scelte):
- Nessuna delle quattro esperta: i due menu offrono le quattro (`stillToRaise` = 4). Tutte e quattro esperte: `stillToRaise` = 0, tutti e due i menu vanno al ripiego. Una sola da salire: primo menu quella, secondo il ripiego. Uguale tra piano e scheda; le opzioni servono solo all'interfaccia, mentre la scheda applica la scelta salvata. Regge (salvo C1).
- Le altre concessioni con `untrainedFirst` hanno `count` 1 (Spirit/Haunt Lore): per `i = 0` il comportamento è identico a prima. Regge.

Magical Knowledge (dopo gli aumenti del suo livello, prima di quelli successivi):
- Ladro 8° (aumento a ogni livello), Arcana e Natura addestrate, aumento dell'8° su Arcana (da addestrata a esperta), talento all'8° con Arcana in «da esperto a maestro» e Natura in «da addestrato a esperto»: la scheda dà Arcana maestra e Natura esperta. Il piano, con la base che contiene gli aumenti fino all'8° compreso (`increasesBelow = slotLevel + 1`), offre Arcana in «da esperto a maestro». Il menu dell'aumento dell'8° (`beforeIncreasesOf: 8`) non conta il talento. Coincidono (test nuovi).
- Aumento del 9° sull'abilità scelta in «da addestrato a esperto»: il talento è già applicato all'8°, quindi l'aumento la porta a maestra. Prima il talento si applicava dopo tutti gli aumenti e non alzava più niente. Corretto.
- Livello abbassato sotto l'8°: `entry.level > character.level` lo salta, e `spend` non arriva all'8°. Risalendo torna. Regge (invariante del builder).
- Aumento Custom o del Taumaturgo allo stesso livello: `spendIncreases` li spende prima di Magical Knowledge, e il piano li include (`getStylishTricksPicksBefore` / `getThaumaturgicPicksBefore` con `increasesBelow`). Regge.
- Menu di un aumento extra dell'8° (`extraIndex`): `beforeIncreasesOf = 8` esclude il talento, che per la scheda viene dopo tutti gli aumenti dell'8°. Coincidono.
- Le scelte di talento di abilità del talento (`mkFeatMaster` / `mkFeatExpert`) sono talenti concessi al suo livello: girano nel ciclo dei talenti dell'8°, prima degli aumenti, come ogni altro talento. Nessun conflitto.
- Altri chiamanti di `recalculateSkills`: senza opzione, Magical Knowledge si applica a ogni livello. Solo `getSkillProficienciesBeforeIncrease` passa `beforeIncreasesOf`. Regge.

Guardia `growsWithLevel` (regole di grado con `self:level` / `feat:` nel predicato): legge tutti i talenti caricati. Nei dati non c'è nessun caso; i tre privilegi Overdrive hanno valori numerici e nessun predicato (controllato nella revisione precedente). Regge.

Commento «prima il talento» riscritto come scelta di coerenza, con l'eccezione dichiarata: chiude la C1 della revisione precedente.

## Regole verificate

- Magical Knowledge (JSON, livello 8): «Increase your proficiency rank … from expert to master and in another from trained to expert». Chiede un grado di partenza, quindi applicarlo dopo gli aumenti dello stesso livello è una lettura valida (Player Core p. 29, ordine libero) e dà il grado più alto. È la decisione del coordinatore.
- Old-blood Vishkanya: l'abilità addestrata «automaticamente» si guarda al 1° livello.

## Confronto con il report del delegato

- Dichiarato e fatto: base dell'eredità al 1° livello, commento riscritto, Xun con `stillToRaise`, Magical Knowledge al suo livello con `beforeIncreasesOf`, guardia, nome del test.
- C2 della revisione precedente (ramo divinità morto) lasciato apposta per `claude/fix-abilita-divinita-dedizioni`: motivazione accettabile.
- Collisione dei numeri B763 con `claude/fix-stendardo-impugnato` (#771) dichiarata: chi si unisce per secondo rinumera.
- Passo 10 di QA: «nel piano il primo menu offre Furtività, il secondo le altre addestrate». Corretto, ma nel secondo menu c'è anche Furtività (C1).
- Nulla che il codice faccia e il report non dica.

## Non verificato

- Nessun test eseguito da me (ramo non in questo worktree), niente browser, nessuna misura dei tempi.
