# Revisione PR #577, secondo giro (dopo le correzioni)

- Diff 6da0202f3..1cacb1df0, 50 file.
- Merge verso `lavoro/migliorie-6` (5d9cc18d0, con dentro #576 e #578): pulito (`git merge-tree` restituisce solo l'albero).
- Revisione in sola lettura. Nessun test eseguito.

## Esito
0 alte, 0 medie, 1 bassa.

## Rilievi del primo giro

| Rilievo | Stato | Dove |
|---|---|---|
| M1 Tanglefoot Bag | Chiuso | `creatures-summon.json:2190, 2220-2221`: «Bomba di Colla (Inferiore / Moderata / Superiore (Infusa) / Maggiore)», come `equipment.it.json` e i testi. |
| B1 Picca da Abbordaggio | Chiuso | `:2134` |
| B2 Spade Uncinate Concatenate | Chiuso | `:2188` |
| B3 Spadapistola di Zaiho | Chiuso | `:2238` |
| B4 Shillelagh | Chiuso | `:2221` «Randello Shillelagh», tolto da `STRIKES_IN_ORIGINAL` (`monsterRowsItScan.test.ts:72`). |
| B5 zombie | Chiuso | `monsterRowsIt.ts:407, 514, 528, 531`; «zombie» aggiunto a `SAME_IN_ITALIAN` (giusto: è identico in italiano). |
| B6 con amp | Chiuso nel codice | `monsterRowsIt.ts:522`, riga nel glossario (vedi B1 sotto per dove sta). |

## Punti nuovi

**R1, Ecolocalizzazione.** Fatto.
- La sostituzione è avvenuta in `senses.echolocation` (`it.ts:1569`), nelle due etichette Beastkin (`translations.ts:4002-4003`), nel nome dell'incantesimo (`spells.it.json`) e nei testi.
- Nel repo non resta nessun «Ecolocazione».
- Tolto il caso speciale in `senseNameIt`: ora la chiave `senses.*` basta.

**R2, Afferrato.** Fatto.
- Ho letto circa 70 maiuscole nuove nel contesto: sono tutte la condizione. I casi sono «la creatura Afferrata», «che ha Afferrato», «è/resta/tiene Afferrata», cioè lo stile già prevalente dopo la #574.
- I due casi lasciati minuscoli sono giusti:
  - `t13.it.json:94`, «L'anima, afferrata dall'eseneth»: in inglese «the eseneth grabs the target's soul», cioè l'anima strappata via, non la condizione sul bersaglio.
  - `l54.it.json:21`, «vengono afferrate dai viticci»: in inglese «are grasped by the tendrils», e l'effetto è solo −3 m di Velocità, non Grabbed.
- Il test: `afferrat` passa dalle parole ambigue a quelle controllate sempre (`creatureConditionCase.test.ts:11`). Le due eccezioni sono frasi intere con il conteggio (`:55-56`), quindi un terzo «afferrata dall'eseneth» o un nuovo uso minuscolo verrebbe segnalato.
- Non vedo falsi positivi: «afferrare» all'infinito e «afferra» non corrispondono alla regex (`[oaie]` finale dopo `afferrat`).
- Fuori ambito, non è un rilievo di questa PR: restano «afferrato» minuscoli nei testi di regole non delle creature: `actions.it.json:620` e `:641` (Lottare, Fuggire), `conditions.it.json:28`, `armorRunes.ts:946/959/972`. Sono dello stesso tipo e il test non li copre.

**R3, Empty Slot nei mostri già salvati.** Fatto.
- `describeSpellcasting` (`monsterDisplay.ts:69-73`) filtra il segnaposto e toglie i gruppi rimasti vuoti, solo nella resa: nessuna scrittura nei dati né nel cloud.
- Il test (`monsterDisplay.test.ts:112-122`) controlla anche che l'oggetto salvato resti invariato.
- Lo statblock (`GMMonsterStatBlock.tsx:1109-1129`) disegna solo `view.groups`, con chiavi e rango presi dalla vista: niente disallineamento di indici dopo il filtro.
- Nell'editor del mostro le voci «Empty Slot» salvate restano visibili. È il dato grezzo e si possono cancellare a mano: accettabile.

## Rilievo

### Bassa

**B1. La riga «amped = con amp» è nella sezione sbagliata del glossario** (`docs/GLOSSARIO-IT.md:257`)
- Sta sotto «## Compagni animali (Player Core, tipi e stadi)», in mezzo a stadi, attacchi e sensi dei compagni.
- Correzione: spostarla in «## 6.8 (capacità di classe, nomi dei talenti)» (`:238`) o vicino ai termini dello Psichico, così chi cerca i termini dello Psichico la trova.

## RIEPILOGO
0 alte, 0 medie, 1 bassa (B1: riga «con amp» nella sezione dei compagni animali del glossario).
- M1 e B1-B6 del primo giro sono chiusi.
- R1, R2 e R3 sono corretti. I due «afferrata» minuscoli sono giusti e il test non dà falsi positivi.

Merge pulito su 5d9cc18d0. Nessun test eseguito.
