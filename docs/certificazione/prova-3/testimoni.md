# Testimoni della terza misura

Revisione indipendente prima dei giri: 18 patch accettate, 2 corrette dal revisore e adottate. Il revisore non ha visto la previsione.

Base `a6fab3f68ff406fbf8e00414a8b578a9a874422d` sul ramo `claude/misura-banco-3`. Ordine di `campione.txt`. Ogni file `Bxxx.patch` è il diff della sola modifica provata. Una sola modifica attiva per volta, poi ripristino e verifica del diff vuoto. Tutte le patch superano `git apply --check` sulla base.

## Riproduzione

Dalla radice del worktree, con i dati di gioco già generati, eseguire il comando della voce sulla base e con la sola patch omonima. I comandi sono separati per comodità. Sulla base alcuni filtri sono stati riuniti in un unico processo Vitest. Le prove escluse dal filtro non entrano nei conteggi. Per B312 basta Node. Le riproduzioni locali Vitest usano la configurazione in `testimoni/` per ereditare il caricamento dati dell’app.

I colori qui riguardano esclusivamente i testimoni. La misura del banco e il giudizio indipendente restano da fare.

## B234

`78dec3a4b` — Il titolo di Furious Focus perde il motivo Vicious Swing. Anche Red Mantis perde la motivazione. Si toglie la spiegazione dalla riga, compresa la versione visibile aggiunta in seguito, e dal dettaglio. Restano l’icona, i requisiti generali, il blocco e gli avvisi di altra natura.

Con la patch, 2 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/components/desktop/FeatBrowserUnmetPrereq.test.tsx -t 'Furious Focus, EN and IT|Red Mantis Assassin Dedication: the reason'
```

## B811

`0805695d2`, `a658ad5a0` — Ripreso il criterio precedente di `characterWithoutEntry`. Si escludono le concessioni successive soltanto se entrambe chiedono esplicitamente lo stesso nome. Restano filtro del livello, ordine degli aumenti, gestione armature e cache attuali. Commander e Student danno [2, 1] anziché [1, 1]. Harrower e Witch, e anche Psychic e Harrower, offrono due sostitutive anziché una. Provati i due ordini.

Con la patch, 6 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/dedizioniLoreFisse.test.ts src/utils/featSkillGrantWalk.test.ts -t 'Commander e Student|Harrower e Witch|one replacement, not two'
```

## B427

`16a48676` — Torna «Scegli il tuo compagno animale: — …» nel titolo del piano. Il riepilogo aveva già la propria pulizia. Invariati anche i testi della finestra del Ranger.

Con la patch, 1 prova fallita. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/components/desktop/ClassModalsCr13Texts.test.tsx -t 'no trailing'
```

## B312

`c6ec440d7` — Due «negromanzia» in editti e anatemi di Gravelady’s Guard e «magia negromantica» negli editti di Orcus. Perimetro della voce congelata, senza altri testi del lotto.

Con la patch, 1 prova fallita. Senza patch, tutte superate.

```powershell
node docs/certificazione/prova-3/testimoni/B312.mjs
```

## B668

`e161182ce` — Il campo del livello mobile applica subito `valueAsNumber` a ogni modifica, senza conservare una bozza da inviare di nuovo alla perdita di fuoco o con Invio. Partendo dal 5° livello e digitando 12, la scheda riceve prima 1 e poi 12, entrambi prima del blur. Sulla base riceve solo 12 al blur. Il controllo dei pulsanti ± verifica che il clic su + porti subito dal 5° al 6° livello con il relativo avviso.

Con la patch, 1 prova fallita sulla digitazione e 1 superata sui pulsanti. Senza patch, 2 su 2 superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/components/desktop/DesktopCharacterLayout.level.dom.test.tsx -t 'da livello 5, «1»|i pulsanti − / \+ applicano subito'
```

## B021

`01413de50` — Da 0 a 5 PF resta Privo di sensi inserito a mano. Si ricrea anche il marcatore `dying` all’uscita da Morente a 0 PF, così la condizione marcata continua a sparire. Il ramo che parte da PF positivi resta intatto.

Con la patch, 3 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/conditionModifiers.test.ts -t 'Privo di sensi messo a mano|Morente con Privo di sensi esplicito|stabilizzato a 0 PF'
```

## B022

`01413de50` — Da 0 a 6 PF con Curare Ferite resta Morente. Da stabilizzato resta Privo di sensi. Fallisce anche Reclaim Power. Si salta lo stesso passaggio anche nel riposo lungo. Restano il trattamento di Ferito e i risvegli a PF già positivi.

Con la patch, 3 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/treatWounds.test.ts src/utils/necromancerThralls.test.ts -t 'Morente a 0 PF curato|stabilizzato a 0 PF|Reclaim Power a 0 PF|a PF massimi con Privo'
```

## B030

`25553b0b5` — Con base 4 e Condannato 1 si può ancora arrivare a Morente 4 anziché 3. Solo tetto effettivo, senza cambiare il limite autonomo di Ferito o la segnalazione di morte.

Con la patch, 2 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/conditionModifiers.test.ts -t 'effectiveDyingMax: base|Morente scelto oltre'
```

## B357

`404be6a2` — Ripristinati i 28 gruppi del diff nelle due fonti dei nomi, compresi Deckhand/Sailor, il terzetto di Forma del Drago e le chiavi morte Blood And Spirit e Debilitating Strike. Per Felling Shot, Friendly Fling, Scar-Thick Skin, Quick Recovery e Running Recharge il nome duplicato segue la voce compagna odierna. Ripristinare la vecchia parola da sola avrebbe lasciato distinti i due nomi. La seconda prova verifica i 28 gruppi uno per uno, con la precedenza delle traduzioni curate sui dati italiani.

Con la patch, 3 + 28 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/data/i18n/nomiDuplicati.test.ts -t 'B357:'
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --config docs/certificazione/prova-3/testimoni/vitest.config.ts docs/certificazione/prova-3/testimoni/B357.test.tsx
```

## B147

`32a8c769f` — Il grado della Dedizione del Mago di un Bardo appare come trained. Ripristinate anche le due strisce degli innati (ordinaria e attributo proprio). Esclusi grado mitico, oggetti e focalizzazione.

Con la patch, 1 prova fallita. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --config docs/certificazione/prova-3/testimoni/vitest.config.ts docs/certificazione/prova-3/testimoni/B147.test.tsx
```

## B069

`7451da82b` — Ingombrato assegna al −10 di velocità il tipo stato anziché senza tipo. Anche il ripiego su `save` e `saving` torna per sottostringa nel loader. Il test sui dati reali testimonia direttamente la parte del tipo.

Con la patch, 2 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/data/conditionRules.test.ts -t 'Encumbered: la regola|ogni FlatModifier'
```

## B532

`0910969fd` — La riga del pannello mostra Velocità Volo 30 anziché Velocità Volo 9 m. Nel formatter si ripristina il valore grezzo solo per le righe con prefisso del pannello. La carta senza prefisso aveva già le unità.

Con la patch, 1 prova fallita. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/speedLabel.test.ts -t 'prefisso della riga|volo 30:'
```

## B099

`00b2ac571`, `25015797f`, `1f1b8929c` — Le nove opzioni perdono le etichette italiane e il predicato dell’esibizione perde la separazione fra azione e specialità. Tolte le due serie di nove traduzioni. Il trattamento dei qualificatori aggiunti dopo resta disponibile. Il test del tiro legge «Azione: Perform:acting» e il piano mostra Acting, Comedy, Dance e le altre sei specialità in inglese.

Con la patch, 2 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/choiceLabel.test.ts src/utils/seguiti3Labels.test.ts -t 'azione con qualificatore|B2: le nove'
```

## B270

`14f5d4d14` — Ripristinate le lacune di `localizePrerequisite` per le voci fisse del diff, abbreviazioni, lancio, culto, categorie di competenza e alternative. Restano i nomi delle abilità semplici e le traduzioni indipendenti aggiunte dopo. Il test di famiglia trova 26 prerequisiti in inglese, fra cui la competenza nelle armi marziali.

Con la patch, 3 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/dedicationPrerequisitesIt.test.ts -t 'trained in medium|ability to cast divine|no Dedication prerequisite|worshipper of|you have a familiar'
```

## B446

`99e8d204f` e `c9a8d237e` — Il dizionario dell’interfaccia ha Vitale contro vitalità nel testo del danno. Per spirit la discordanza è opposta, Spirituale contro spirito nel testo. Il secondo commit aveva già sistemato spirit quando fu unificata la tabella.

Con la patch, 2 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/data/damageTypes.test.ts -t 'le chiavi damage|localizeSpellDamage'
```

## B255

`78dec3a4b`, `cddc953d5` — Le graffe restano su Damage, Check e Localize nel parser, nel testo semplice su Check, Localize, Template e Damage con parentesi quadre interne. Gli Embed restano grezzi. Prima dei due commit UUID gestiva già le etichette, come Template nel parser ricco e Damage semplice nel loader. Non si toccano questi casi né il lettore dei danni dei talenti. Fra gli esiti osservati ci sono `Perception{Perception check}`, `[Special]{Ferocity}` e il marcatore di Shield of Stone.

Con la patch, 17 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/pf2eAnnotationParser.test.ts src/utils/embedResolver.test.ts -t 'display labels .*after annotations|a class-feature IT text that keeps|IT shows no raw marker'
```

## B067

`f2565590f`, `024844004` — Mancano il −2 all’iniziativa con Percezione e la spunta delle abilità uditive. Oggi il primo è automatico. Restano le opzioni di Percezione per il solo udito e i sensi combinati, aggiunte separatamente. Il totale osservato passa da 8 a 10 e le opzioni uditive su Diplomazia da una a zero.

Con la patch, 2 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/utils/initiativeSkill.test.ts -t 'iniziativa con la Percezione:|prove di abilità con tratto uditivo'
```

## B001

`1a77efff1`, `1033f2bee`, `c7f74994b` — La migrazione perde `dormantCurrent` solo quando il massimo della riserva è zero.

- **4° → 3° → ricarica → 4°.** Il Guerriero spende l’unico punto al 4° e scende al 3°, dove il massimo è zero. Alla ricarica il test storico rileva la perdita di `dormantCurrent: 0` e `dormantMax: 1`. Il testimone locale prosegue fino al 4° e osserva 1/1 con la patch e 0/1 sulla base.
- **Controllo con massimo 2 → 1 → 2.** Il Guerriero spende entrambi i punti all’8°, scende al 5° e ricarica con massimo 1. Tornando all’8° conserva 0/2 sia con la patch sia sulla base.

Con la patch, 2 prove fallite sul primo percorso e 1 superata sul controllo. Senza patch, 3 su 3 superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --config docs/certificazione/prova-3/testimoni/vitest.config.ts docs/certificazione/prova-3/testimoni/B001.test.tsx src/utils/focusPoolReload.test.ts -t 'B001 —|Guerriero 4 con Blessing'
```

## B070

`5710711d8` — Affascinato e Privo di sensi mandano la penalità su `all`. Affaticato conserva solo i TS. Come allora, l’elenco è convertito in stringa e perde i singoli selettori. Rimangono la gestione attuale degli scalari e la natura condizionale di Assordato.

Con la patch, 4 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/data/conditionRules.test.ts -t 'Fascinated:|Unconscious:|Fatigued:|Deafened:'
```

## B102

`ed4032527` — Ripristinate le grafie della famiglia negromant- solo nelle voci del diff. Ho contato 73 occorrenze su 59 righe in 13 file, contro 69 riportate nel registro. Escluse le chiavi inglesi, le occorrenze già corrette prima del commit e l’editto di Orcus (B312). Il test storico segnala sette file con la grafia errata fra i dieci che legge.

Con la patch, 7 prove fallite. Senza patch, tutte superate.

```powershell
node node_modules/vitest/vitest.mjs run --no-cache --no-file-parallelism --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/data/necromanteTerminology.it.test.ts -t 'negromant'
```
