# Revisione del correttivo della PR #792 (claude/cert-atteso)

Punta `cf7953e15`, punta precedente `a2016d8c6`. Fra le due c'è la fusione di `lavoro/migliorie-6` (`716ba6d32`, porta L0, modali-1, QA fisso, ecc.), che non tocca i file di questo lotto: il correttivo vero è `716ba6d32..cf7953e15` (`6bb533a19` test e tabelle, `cf7953e15` documenti), 12 file. Ho letto il diff di quei file, le tabelle alla punta, le description complete dei JSON in `src/data/pf2e`, il Player Core 1 e Feybound in .txt e AoN (indice di ricerca di 2e.aonprd.com). Sola lettura: non ho eseguito i test. Ho ragionato sul codice; il delegato dichiara 55/55 verdi e 28 guasti visti rossi.

## Esito

**Zero rilievi alti, medi e bassi; una cosmetica.** Tutti i 49 rilievi di Codex risultano chiusi alla punta. I test nuovi diventano rossi con il guasto che Codex descrive. Le tabelle e i due test restano indipendenti dal codice dell'app. Sui due punti di regole il delegato ha ragione.

## Alte
Nessuna.

## Medie
Nessuna.

## Basse
Nessuna.

## Cosmetiche

1. **Ruffian, fonte dell'esclusione dei colpi senz'armi.** La situazione `ruffian` (rogue.json:120) dice «not unarmed attacks». Il report cita come fonte «desc. e regola `ItemAlteration` di `ruffian.json`», ma l'esclusione non è nella description né nell'`ItemAlteration`. Viene dal predicato della regola `CriticalSpecialization` (`{"not":"item:category:unarmed"}`). La lettura è coerente col testo («these weapons»: i colpi senz'armi non sono armi; per loro c'è Weapon Tricks), ma la fonte giusta è quella regola. Basta correggere la riga 7 della tabella del report, oppure aggiungere la fonte nella situazione.

## I 49 rilievi alla punta

| N. | Chiuso? | Verifica |
|---|---|---|
| 1 | sì | `maxHP` su `hpPerLevel` con nota; test `atteso comune`: 8 + (8+2)×5 = 58 con `rogue.base.hpPerLevel` = 8 |
| 2 | sì | nota con tratto attacco e soglia di Forza; PC1 20842-20866 lo dice |
| 3 | sì | `max(1, … - penalties)` in mischia e a distanza; PC1 31226-31227 («you still deal 1 damage») |
| 4 | sì | Necromancer in `eldritchDedications` e voce in dedizioni.json; il test ora deriva l'elenco da «multiclass + dedication + Basic/Expert/Master …-spellcasting» (togliere il Necromante fa rosso). Regole sotto |
| 5 | sì | effetti dell'Eldritch Trickster: «except Summoner Dedication (eidolon only, no spellcasting)»; la desc. di `summoner-dedication` non dà incantesimi |
| 6 | sì | Scoundrel diviso in due situazioni; il Passo segue «a Feint, successful or not» (desc. «If you Feint while wielding…») |
| 7 | sì | Ruffian: semplice fino a d8, marziale o avanzata fino a d6, dado dopo le alterazioni; coincide col predicato di Foundry (vedi cosmetica 1) |
| 8 | sì | Avenger: «Strike… against your hunted prey while the prey is off-guard»; la desc. aggiunge solo l'arma idonea, l'impreparato resta da Sneak Attack |
| 9 | sì | «removing either one removes both» |
| 10 | sì | successo con Indebolito 2 fino alla fine del turno successivo; fallimento critico con scelta fra paralisi 4 round, svenuto 2 ore o morte; immunità 1 giorno |
| 11 | sì | `3d6 persistent bleed damage` |
| 12 | sì | Hunt Prey: vedere/sentire o tracciare; dura fino ai preparativi o a una nuova designazione |
| 13 | sì | trucchetti e 1° rango «or other occult … you have access to»; il 10° di Magnum Opus resta «common» come dice la sua desc. |
| 14 | sì | scelta facoltativa di scambio ai livelli 2-19 (non al 1°, non al 20°, dove non si impara nulla); test `scambio nel repertorio` |
| 15 | sì | Counter Performance: modalità uguale all'innesco, voi e gli alleati nell'area usate il risultato migliore |
| 16 | sì | Wellspring: incontri non banali e altre situazioni scelte dal GM, «nessun effetto», due slot temporanei al giorno (senza limite con la Dedizione: desc. di `wellspring-mage-dedication`), fallimento automatico con uno slot temporaneo in mano |
| 17 | sì | «at the start of each of your turns» |
| 18 | sì | `trainedSkills: []`; situazione «trained only while attuned (expert from 8, master from 16)»; le abilità dell'apparizione sono davvero due Conoscenze (Custodian: Farming e Herbalism Lore) |
| 19 | sì | due situazioni: 2d4 solo col veleno semplice; non sprecato con ogni veleno di Poison Weapon |
| 20 | sì | «neither you nor any enemy has acted yet (allies may have)» |
| 21 | sì | Hide: nascosto da tutti; Sneak: non individuato da tutti |
| 22 | sì | «wielded or carried» |
| 23 | sì | nemico non occultato, nascosto né non individuato, impegnato in combattimento (desc.) |
| 24 | sì | frase della fonte e voce in `interpretations` di bard.json. Regole sotto |
| 25 | sì | il danno torna solo a una creatura; un pericolo non subisce nulla |
| 26 | sì | inerte con 1 azione (concentrazione) finché lo si ha con sé; i punti si recuperano quando è attivato o perde la magia (desc.) |
| 27 | sì | `cap: 3` sui 12 delta `focusPoints` (contati: 12); test che legge il tetto da `composition-spells`; `cap` documentato in atteso-ladro-bardo.md:39 |
| 28 | sì | `countByLevel` 18: 9, 19: 10; test contro i ranghi con slot del Bardo |
| 29 | sì | `activity` `cast-a-spell` |
| 30 | sì | scelta pugnali o dardi in `choices` |
| 31 | sì | chiave `grado=valore`: con `one-degree-worse` resta `reflex:success=one-degree-worse`, diverso dalla tabella → rosso |
| 32 | sì | base da `FlatModifier`, gradi 3 e 4 da `AdjustModifier`, moltiplicatore da Greater: un 2→3 nei dati cambia l'atteso → rosso |
| 33 | sì | `keyAbilityOptions` confrontato sempre (toglierlo dà `[]` contro `['str']` → rosso); abilità confrontate nei due versi (Medicina in più → rosso) |
| 34 | sì | `choiceLists.rackets`/`muses` uguali agli slug delle sottoclassi → togliere `maestro` o `thief` fa rosso |
| 35 | sì | talento della musa cercato per `_id` e confrontato in nome e slug: Enigma con nome Bardic Lore e id di Versatile Performance → rosso |
| 36 | sì | ammessi ed esclusi calcolati separatamente da `needs`; spostare `elemental-magic` fra gli ammessi → rosso; motivo assente → `toMatch` fallisce |
| 37 | sì | `references` raccoglie anche i riferimenti incompleti, e l'ID di classe vale solo nel percorso `class`: Hunt Prey senza id o con l'id del Ladro → rosso |
| 38 | sì | vale l'ultima soglia ordinata: `"14": 1` dopo `"13": 2` → rosso |
| 39 | sì | elenco chiuso delle fonti per classe, Bardo compreso, ed esistenza della fonte → svuotare o inventare una fonte fa rosso |
| 40 | sì | numero letto dalla desc. di Magnum Opus («Add two…») e controllato sul guadagno, sulla scelta e sulle colonne 19-20 |
| 41 | sì | `learned()` legge l'incantesimo dalla desc. del talento: scambiare Hymn e Lingering → rosso |
| 42 | sì | incantesimi di classe confrontati per nome e tipo con la frase di `composition-spells` |
| 43 | sì | perimetro dai dati (prerequisito «Avenger Dedication», Dedizioni obbligate lette dalle description, aggiuntivi da War of Immortals 2654): Slay resta atteso anche se lo si toglie dalle tabelle → rosso; in più il test sull'Avenger in atteso.test |
| 44 | sì | elenco chiuso di stat e competenze (`spellAtack` → rosso), valore 1-4, `trainedSkills[].rank` = 1 (grado 4 → rosso) |
| 45 | sì | slug cercato fra le azioni (o il talento stesso), costo dai dati: Nimble Dodge come `action` → rosso; attività che punta a un talento estraneo → rosso |
| 46 | sì | `count`/`countByLevel` interi positivi, `options.length ≥ count` → tradizioni vuote o `count: 0` → rosso |
| 47 | sì | nessuna stat ripetuta (doppio `cantrips` → rosso); il caso legittimo (trucchetti + incantesimo di rango) ora passa; `repertoire` con `rank ≥ 1` |
| 48 | sì | `maxSkillRank` per livello: 2 fino al 6°, 3 dal 7°, 4 dal 15° → leggendario al 7° fa rosso |
| 49 | sì | «Dedizioni», «Attacco Furtivo», «focalizzazione» nei nomi dei test; nessun «dedica»/«incantesimo di focus» rimasto nei due file |

## Problemi nuovi e indipendenza

- I due test importano solo `node:fs`, `node:path`, `node:url` e `vitest`; leggono `src/data/pf2e` e i JSON attesi. Le tabelle non hanno lettori nell'app: `misura/costruzione.ts` (L0) non le legge, e `importCycles.test.ts` vieta all'app di importare `src/certificazione`.
- Nessun lettore delle tabelle si rompe per le forme nuove (`countByLevel`, `cap`, `optional`, la `rank` di `repertoire`): i soli lettori sono i due test, e i campi sono documentati in `docs/certificazione/atteso-ladro-bardo.md` (r. 39 e 42).
- Conteggi del report verificati: 227 voci per talento (53 + 43 + 23 + 45 + 63), 12 delta `focusPoints` con `cap`.
- Osservazione, non rilievo: nel test degli archetipi di classe, `met: false` per `flexible-spell-preparation` ed `elemental-magic` è scritto a mano (con il motivo in commento); viene dai dati solo il controllo che il prerequisito dica quella cosa. Per due classi fisse va bene.

## Punti di regole

**(a) Necromancer Dedication fra le Dedizioni dell'Eldritch Trickster: ha ragione il delegato.** Description di `eldritch-trickster.json` e AoN (Rackets ID 4) concordano: «Choose a multiclass archetype that has a basic, expert, and master spellcasting feat». Necromancer Dedication (Impossible Magic, AoN Feats 9292) ha i tratti archetype, dedication e multiclass, e l'archetipo ha Basic (AoN 9294), Expert e Master Necromancer Spellcasting (AoN 9300; nei dati: `feats/archetype/necromancer/level-4…`). Il `ChoiceSet` di Foundry filtra il tag `spellcasting-multiclass-archetype`, che Summoner Dedication ha e Necromancer Dedication no: è un buco dei dati, non una regola. È dichiarato come D15 in atteso-ladro-bardo.md:202 e nella `divergence` della voce. Fuori dalla PR: se l'app ricava l'elenco dal `ChoiceSet`, anche l'app non offre il Necromante (da verificare in un lotto dell'app).

**(b) Misdirecting Composition letta alla lettera: corretto.** JSON, Feybound .txt (r. 3502-3516) e AoN (Feats 9564) hanno la stessa frase: «you can choose an ally within reach of the target». Non ho trovato errata né FAQ su AoN. La tabella segue la lettera (alleato nella portata del bersaglio) e mette l'altra lettura in `interpretations` di bard.json, come chiede il metodo del banco.

## Confronto col report del delegato (docs/report/cert-atteso.md)

- La tabella dei 49 corrisponde a quello che il codice fa, riga per riga.
- Unica imprecisione: la fonte del rilievo 7 (cosmetica 1).
- Il report dice onestamente che i rilievi 1-30 con un test nuovo non sono stati rilanciati contro le tabelle vecchie, e che 31 e 32 sono stati guastati in una copia dei dati nello scratchpad.
- Il report dice di non aver aperto `misura/` né `setup.ts` portati dalla fusione: coerente con l'indipendenza, e infatti quei file non leggono le tabelle.

## Non verificato da me

- Nessun test eseguito; i rossi dei test 31-48 sono ragionati sul codice, non provati.
- AoN letto tramite l'indice di ricerca del sito (stesso testo delle pagine), non le pagine HTML una per una.
