# Revisione PR #606: testi del QA n261 e decisioni dell'utente

- Branch `claude/fix-qa-n261-testi`, head e6c53b2e5.
- Il diff esaminato va da 39fb982bd a e6c53b2e5. 39fb982bd è `lavoro/migliorie-6` con dentro la #605, già rivista; contiene la base 4fa1808b1.
- 39 file: testi italiani, parser, loader, `GearPanel`, `CommanderModal`, glossario e test.
- Revisione in sola lettura; nessun test lanciato.

## RIEPILOGO

0 alte, 0 medie, 2 basse.

| # | Gravità | Dove | Cosa |
|---|---|---|---|
| B1 | bassa | `src/data/i18n/actions.it.json:614` (`orjJjLdm4XNAcFi8`) | Resta «Se possiedi già **la caratteristica** Attacco Furtivo»: è un privilegio di classe, quindi va «il privilegio Attacco Furtivo». La scansione del test cerca solo «caratteristica di classe» e non lo vede. |
| B2 | bassa | `pf2eAnnotationParser.ts`, `italianPlainDamage` (ramo della guarigione) | Quando i Punti Ferita stanno prima dell'annotazione e non dopo, «di guarigione» ripete o stona: «Il numero di Punti Ferita recuperati aumenta a 5d8+20 **di guarigione** se…», «La quantità di guarigione concessa aumenta a 7d8+28 **di guarigione**…», «recuperi 2d8 di guarigione;». |

## Controlli punto per punto

### Punti del QA n261

- **Punto 3, Comandante.** Ho confrontato la Panoramica riscritta con la description inglese. Il senso è reso tutto, senza calchi:
  - *signal your allies across the battlefield* → «fare segnali agli alleati da un capo all'altro del campo di battaglia»;
  - *rout* → «sbaragliare l'avversario».

  «Squadmate» diventa «Compagni di squadra», in sentence case. Il test DOM copre Panoramica e Stendardo.
- **Punto 6, Precisione Finale.**
  - **Correzione:** è nel loader (`cleanUuidReferences`). I link ai privilegi senza etichetta passano da `parseUUIDAnnotation(content, 'it')` solo quando `italian` è vero, quindi l'inglese non cambia.
  - **Test:** controlla che ogni privilegio linkato senza etichetta abbia un nome italiano; ne mancavano due, Advanced Alchemy e Mastermind, ora aggiunti.
  - **Nomi aggiunti:** «Alchimia Avanzata» e «Mente Criminale».
- **Punto 7, Brio.** Diventa «panache» solo nei 3 talenti dove traduce *panache*. «Brio Continuo» e «Brio Acuto» traducono *flair* e restano.
- **Punto 8, capienza.**
  - **Italiano:** «3/4» senza «B», con il suggerimento «Ingombro»; l'inglese resta «3/4B».
  - **Stringhe:** chiave `gear.containerCapacity` in en e it.
  - **Test:** l'aspettativa del test n260 è cambiata per richiesta esplicita del punto 8, non per avere verde.

### Pianta Stendardo, Colpo Esigente, Colpo Preciso

- **Nomi:** `feats.it.json:1227` passa da «Exacting Strike: Colpo Preciso» a «Colpo Esigente».
- **Nessun «Esigente» nei testi del privilegio dello Spadaccino.** Le 5 occorrenze di «colpo preciso» in `feats.it.json` e le 2 in `classFeatureDescriptionsIt/swashbuckler.ts` riguardano Precise Strike o un colpo generico. Quelle di `spells.it.json` e delle creature sono un «colpo preciso» generico.
- **Altri «Esigente»:** «Aura Esigente» (Exigent Aura) e «Ordini Esigenti» sono nomi diversi, preesistenti.
- **«Stendardo Vegetale» è sparito ovunque:** in `allyBuffCatalog.ts` (2 portate), nella descrizione del Comandante e nel nome. La scansione del test lo blocca.

### «privilegio di classe»

- **Forme del diff:** 54 righe aggiunte contengono «privilegio/privilegi di classe». Ho cercato concordanze rimaste al femminile («la/una/questa/della… privilegio», participi in -a dopo il termine) e non ne ho trovate.
- **Nel repo restano:** 131 «privilegio di classe», 34 «privilegi di classe», più 5 con la maiuscola.
- **Unica forma rimasta senza «di classe»:** B1.
- **Glossario:** riga nuova in 6.8, maschile, con la nota su «caratteristica» = attributo.

### «Velocità di nuoto»

Ho cercato in tutti i testi italiani (`src/data/i18n`, `src/data/*.ts`, `classFeatureDescriptionsIt`, `it.ts`, `monsterRowsIt.ts`) le varianti «velocità di/del/a/in/per nuot…» e «natatoria». Ci sono solo 218 «Velocità di nuoto» e nessuna variante.

### «Riposizionare»

- **Nome dell'azione:** ora «Riposizionare», anche in `monsterRowsIt.ts` e nella scheda del GM.
- **Riflessivi rimasti:** «riposizionarsi» resta solo dove la creatura sposta sé stessa (sergente kholo, ufficiale).
- **Pronomi:** «Riposizionarti», «Riposizionarlo» e «Riposizionarla» sono forme corrette con il pronome.

### Guarigione di @Damage nel parser

- **L'inglese non cambia.** Il ramo nuovo sta in `italianPlainDamage`, chiamata solo per l'italiano, e il loader passa da lì solo con `italian`.
- **Annotazioni con etichetta (`{…}`):** non cambiano.
- **Annotazioni con `shortLabel` o con due tipi** (`[healing,vitality]`): se `parsed` non finisce con il tipo, restano com'erano.
- **Tipo davanti ai Punti Ferita:** il test sui testi veri garantisce che nessuno lo scriva più («recupera 10d6 Punti Ferita»).
- **Senza Punti Ferita dopo:** vedi B2.
- **Formule dei tiri che scrivono «2 guarigione»** (`DamageFormula`): è una scelta sensata. È l'etichetta del tipo nella formula, come «2d6 fuoco», non una frase; cambiarla solo per la guarigione romperebbe l'uniformità delle formule. Va bene così.

## B1: Attacco Furtivo, «caratteristica» rimasta

- **Dove:** `actions.it.json:614` (`orjJjLdm4XNAcFi8`): «Se possiedi già la caratteristica Attacco Furtivo, infliggi invece…».
- **Correzione:** «Se possiedi già il privilegio Attacco Furtivo, infliggi invece…».
- **Test:** estendere la scansione di `qaN261Testi.test.ts` a `/caratteristic(?:a|he) (?:@UUID\[Compendium\.pf2e\.classfeatures|Attacco Furtivo)/`. Meglio ancora, a «caratteristica» seguita da un nome di `classFeatureNamesIt`.
- **Da non toccare:** la creatura «sua caratteristica Pigrizia» (l55) è un tratto di creatura.

## B2: «di guarigione» quando i Punti Ferita stanno prima

**Testi veri interessati:**

| File | Riga / id | Resa attuale |
|---|---|---|
| `equipment.it.json` | 7959 (`3twiNkpDG862fnnY`) | «La quantità di guarigione concessa aumenta a (7d8+28) di guarigione se sei di almeno 15° livello…» |
| `equipment.it.json` | 10560 (`XshcAhe0ZbhpqIq0`) | «La quantità di Punti Ferita recuperati aumenta a 5d8+20 di guarigione…», poi «6d8+24 di guarigione» e «7d8+28 di guarigione» |
| `equipment-combat.it.json` | 968 | «recuperi 2d8 di guarigione;» |

**Proposta:** solo i dadi anche quando, nella stessa frase prima dell'annotazione, ci sono «Punti Ferita», «PF», «guarigione» o «cura». Per esempio, le ultime 80 lettere di `produced` senza «.» in mezzo. Il caso «recuperi X» senza nulla dopo diventa invece «recuperi X Punti Ferita». Due casi di test in più con questi testi veri.

Prima era peggio («5d8+20 guarigione»), quindi non è una regressione: è un miglioramento incompleto.

## Note, non rilievi

- **Testi preesistenti non toccati dalla PR:** nei testi italiani dei privilegi (`classFeatureDescriptionsIt/*`, `classSpecializationDescriptionsIt.ts`) ci sono ancora distanze in «ft» (es. Elementale d'Acqua dell'Evocatore: «ridotta a 15 ft… Velocità di nuoto di 25 ft»). Non ho verificato se la visualizzazione le converte in metri: da controllare nel browser (riga 6).

## Da ricontrollare nel browser

Le righe 1-10 del report del delegato vanno bene così. In più:
1. **Attacco Furtivo (B1):** `/browse/actions`, azione `orjJjLdm4XNAcFi8` (marchiare una creatura Osservata). Atteso dopo la correzione: «Se possiedi già il privilegio Attacco Furtivo».
2. **Guarigione (B2):** `/browse/equipment`, oggetti `3twiNkpDG862fnnY` e `XshcAhe0ZbhpqIq0`, e `bcZB7xmlQy8UWqe1` in equipment-combat. Atteso dopo la correzione: «aumenta a 7d8+28 se sei…» e «recuperi 2d8 Punti Ferita».
3. **Formule:** dado di una guarigione, per esempio Rivitalizzazione Sanguigna. Atteso: la formula del tiro scrive «10d6 guarigione», invariata.
4. **Testo inglese:** stessa azione in inglese. Atteso: «regain 10d6 Hit Points», invariato.
5. **Capienza:** zaino in italiano «3/4» con suggerimento «Ingombro»; in inglese «3/4B».
6. **Distanze (nota):** finestra dell'Evocatore, Eidolon elementale d'acqua, in italiano. Controllare se mostra «ft» o metri.

## Comandi eseguiti

- `git fetch`, `git log`, `git diff 39fb982bd e6c53b2e5`, `git show` e `git grep` su e6c53b2e5. Grep solo nei testi italiani, non in `src/data/pf2e`.
- Nessun test, nessuna build; niente nel browser.
