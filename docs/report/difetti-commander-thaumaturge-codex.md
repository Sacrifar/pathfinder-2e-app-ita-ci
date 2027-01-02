# Comandante e Taumaturgo • difetti del banco

## Esito

Corretti i sette medi e quattro minori (C3, T6, T9, T10). Tre minori e due casi rarissimi nei seguiti. Verificate le descrizioni complete dei casi sul catalogo Foundry del ramo.

Ramo `claude/codex-difetti-commander-thaum`. Primo lotto su `e42de4914`, integrato in `b68fcd60c`. Primo ritocco integrato in `8bb9d9c3d`. Secondo ritocco su `8bb9d9c3d`, senza commit. Risolti i quattro rossi locali della CI, S1–S4 e T11, C5, C6, C7, T12. S5 rimane a chi mantiene il banco. Registro e [seguiti](seguiti-in-attesa.md) aggiornati.

## File e comportamento

### Secondo ritocco • CI e seguito della revisione

- B2112. Il catalogo conserva `enigma muse`. `checkPrerequisites` riconosce Pozzo di Scienza sia per slug sia per ID e salta solo quel requisito per la via del Taumaturgo. Il posto di classe del Bardo e la concessione della Dedizione del Bardo richiedono la musa anche quando il PG è anche Taumaturgo. Controllo negativo su Sapienza dei Bardi.
- B2116. Il banco delle etichette confronta i dati grezzi. L'inglese di Foundry cita ancora due rituali, mentre l'italiano aveva già ricevuto l'errata. Il confronto delle maiuscole segnalava la scomparsa di `rHV8GUqqt8WLgTJp invisibili`, eccezione descrittiva riferita ai vecchi custodi. Il JSON italiano coincide di nuovo con la traduzione grezza di `b68fcd60c`. `getContentDescriptionIt` applica `fixKnownFeatDescriptionIt` anche per le letture per ID, incluse quelle degli incorporamenti. I due testi caricati continuano a dare tre servitori fantasma. Nessuna modifica alle eccezioni o ai file del banco.
- B2107. Le tre fixture erano già LF in indice e nel worktree. L'attributo esistente copriva solo la radice. In `.gitattributes` una regola `text eol=lf` circoscritta a `scripts/qa/fixtures/commander-thaumaturge/*.json` impone LF anche al checkout con conversione automatica attiva.
- B2117. Armi e Implementi usano lo stesso controllo. Senza copie ammesse o dopo «nessuna» non chiedono più di scegliere. L'avviso resta per una scelta ambigua o per una copia rimossa se c'è un'alternativa. Nessuna modifica ai bonus, al CSS o al salvataggio.

- B2090 T1. Dark Archive Remastered, Weapon «only a one-handed weapon», Initiate «At 5th level … grants you the weapon's critical specialization effect», Interruption «with your weapon implement». Scelta esplicita nella finestra Implementi per copia di inventario. Il critico segue Weapon Expertise, il danno sul fallimento segue Adepto. Aggiornato l'allestimento delle prove in martialDualClass e strikeOutcomeNotes con la copia scelta, stessi risultati richiesti. Il +2 di Intensificare resta contro il bersaglio, perché il testo dice «attack rolls against the target of your Exploit Vulnerability» senza limitare i tiri all'arma.

### Primo ritocco • CI e revisione

- B2104. La proprietà obbligatoria mancante era una sola, `commanderCompanion.hitPoints`. L'unione delle specifiche in `qaFixtures.ts` propagava TS2322 alle altre righe. Ora `chooseCompanionType` crea il cavallo come in scheda, a 188/188 PF.
- B2105. I 14 casi del rilevatore di Tattiche Ingannevoli passavano dalla normalizzazione a slug. Ora l'insieme riconosce direttamente slug e ID Foundry, senza aggiunte a KNOWN.
- B2106. K16, entrambe le variazioni erano da effetto a niente, per RollOption e FlatModifier di Implement's Empowerment. La prova impugnava cinque armi aggiuntive, incluso lo spadone. Con T5 il danno in quello stato deve essere zero anche attivando la spunta. L'ablazione perdeva quindi la differenza osservabile nel caso permesso. In `k16OccorrenzeSources` solo per questa fonte uso il Taumaturgo di riferimento con la sua Spada Lunga, Amuleto in mano e una chiave separata per gli scatti. Togliendo ciascuna regola l'effetto si perde di nuovo come previsto. Base ed eccezioni invariate.
- B2107. Foto dei Colpi, unico blocco `-672,10 +672,215`. Ho ricostruito le 205 righe aggiunte. B2090 aggiunge pugno 1d4+13 e spada 1d8+13, B2092 pugno 1d4+13, B2093 pugno 1d4+11. Nessuna riga rimossa o cambiata per schede precedenti. Spostati solo i tre file in `scripts/qa/fixtures/commander-thaumaturge`, con test di rigenerazione attivo. Foto invariata.
- B2108 S1. `characterActions` usa `stripHtml` del caricatore con livello, lasciando intatte le etichette delle aree. Confronto di tutte le parole IT/EN rispetto al catalogo, neutralizzando solo i dadi con eventuale addendo. Nel catalogo 43 impulsi attivi con la forma cercata. Tre controlli diretti di stampa su «10 feet in diameter», «30-foot diameter» e «10-foot-wide, 30-foot-long line».
- B2109 S2. `DesktopCharacterLayout` passa il livello a `ActionDetailContent` e da lì a `RichDescription`. Al 20° Stendardo di Raccolta 10d6, Balsamo dell'Oceano e Torrente nel Sangue 10d8.
- B2110 S3 e B2111 S4. L'unica copia ammessa è predefinita solo in assenza del campo. Una scelta esplicitamente vuota o rimasta orfana non passa a un'altra arma. La finestra mostra nessuna selezione. Per l'avviso vale B2117. La scelta implicita resta tale, quindi l'acquisto di una seconda arma valida richiede di designarne una.

### Nuovi rilievi del banco

- B2112 T11. [Know-It-All](https://2e.aonprd.com/Feats.aspx?ID=4607), Dark Archive Remastered p. 45. Il JSON mostra «enigma muse» senza classe, ma separa i due testi e include «Thaumaturge». Il vincolo del Bardo è valutato in `checkPrerequisites`. La versione del Taumaturgo lo salta, anche per dedizione. Verificate le due forme di ID, Spada Lunga e Pugnale, livelli 8→7→8. Prima il Taumaturgo era escluso a 8, ora può scegliere. Bardo e Mago senza musa restano esclusi, Bardo con Enigma ammesso.
- B2113 C5. [Military Expertise](https://2e.aonprd.com/Classes.aspx?ID=66), Battlecry! p. 24. «with a weapon you are at least an expert with». Distinto l'aumento della competenza senz'armi dal critico specializzato. Sulla carta del pugno prima il Comandante aveva sia spunta sia effetto a 5 e 13, ora nessuno. Spada Lunga e Pugnale conservano il critico. Stessi controlli su Taumaturgo e Mago, 13→4→5→13.
- B2114 C6. Battlecry! pp. 26–28. Le descrizioni confermano le azioni, i tag grezzi divergono. `fixKnownTacticTraits` corregge [Bloody Guillotine](https://2e.aonprd.com/Tactics.aspx?ID=27) da maestro a leggendaria, dal 19°, aggiunge Sfoggio a [Stupefying Raid](https://2e.aonprd.com/Tactics.aspx?ID=19) e sposta [Coordinating Maneuvers](https://2e.aonprd.com/Tactics.aspx?ID=7) da mobilità a offensiva. Verificato il blocco con lo stendardo sullo zaino.
- B2115 C7. [Glorious Banner](https://2e.aonprd.com/Feats.aspx?ID=7829), Battlecry! p. 35. «granted to your allies increases to +2». Riprodotto +2 anche nella spunta del portatore. Il suo +1 resta sul privilegio, +2 per gli alleati nell'offerta già esistente. Aggiornata l'attesa di `commanderBanner.test.ts` sul portatore, verificata separatamente la ricezione in `allyBuffCatalogCommanderBanner.test.ts`.
- B2116 T12. [Thaumaturge's Demesne](https://2e.aonprd.com/Feats.aspx?ID=8378), Dark Archive Remastered p. 46. Riprodotti «three unseen custodians» e «elemental sentinel» in testo semplice e ricco, anche in italiano. `fixKnownFeatDescription` e traduzione descrivono tre servitori fantasma permanenti, senza mantenimento o evocazione, un'azione con concentrazione per un ordine a uno di loro fino a completamento o nuovo ordine. Unlimited Demesne rinvia alla stessa regola.

## Test visti rossi prima del fix

Secondo ritocco. In CI quattro rossi sul piano del Bardo, `ritual` nelle etichette e l'eccezione `invisibili` nelle condizioni. In locale `commanderBanco.test.ts` ha riprodotto il testo alterato e la concessione indebita da Dedizione del Bardo con musa Virtuosismo su un Taumaturgo. `CommanderThaumaturge.dom.test.tsx` ha riprodotto l'avviso con inventario vuoto, solo Spadone e scelta «nessuna». Il problema CRLF non era riproducibile nel checkout corrente.

Per il ritocco, TS2322 e i tre rossi di CI nelle righe 8–26, 135752, 233604 e 451715 del registro pulito. In locale prima dei fix di comportamento, 10 prove rosse su 35. `commanderBanco.test.ts` per B2108 e B2112, B2114–B2116. `thaumaturgeBanco.test.ts` per B2110 e B2113. `CommanderThaumaturge.dom.test.tsx` per B2109, B2111 e l'avviso su due copie B2090. In S4 il DOM mostrava già il valore vuoto per ripiego, mancava l'avviso. Ora il valore passato al selettore è esplicitamente vuoto.

- thaumaturgeBanco.test.ts, Taumaturgo 13→4→5→13 e Interruzione su due copie (prima 1 e 1). Controlli Comandante e Mago verdi sulla base.
- B2091 T2, thaumaturgeBanco.test.ts, pergamene giornaliere e grado massimo. Dark Archive Remastered «add a second temporary scroll», «At 16th level, add a scroll with a 5th-rank spell», «At 20th level, add a scroll with a 7th-rank spell». Un elenco di gradi per le tre funzioni di thaumaturgeSimpleFeats. Adeguate le attese obsolete di simpleFeats.activeFeats (2 a L8) e thaumaturgeSimpleFeats.featId (7/2 a L20).
- B2092 T3 e B2099 C3. commanderBanco.test.ts, formule per livello, Scagliare Magia e Rallying Banner in scheda e stampa IT/EN. Dark Archive Remastered «At 3rd level and every 2 levels thereafter», Battlecry! «additional 1d6 at 10th level and every 2 levels thereafter». Lettura con formulaEvaluator prima del ripiego sul solo addendo. Il testo semplice della stampa arriva da characterActions.
- B2093 C1. commanderBanco.test.ts, prerequisiti e azioni, CommanderThaumaturge.dom.test.tsx, due tiri. Battlecry! p. 30 «use your Warfare Lore modifier in place of your Deception modifier», «prerequisites of feats that modify … Create a Diversion or … Feint». Azioni accessibili anche senza addestramento per decisione del brief. Nessun aumento stabile di Inganno.
- B2094 T4. thaumaturgeBanco.test.ts, Regalia. Dark Archive Remastered p. 39 «+1 status bonus to saving throws against fear». Spunta sul TS nella stessa aura della versione da adepto, che la sostituisce con mentale.
- B2095 T5. Stesso file, due armi, presa a due mani e spadone. Dark Archive Remastered p. 33 «other than a single one-handed weapon, other implements, or esoterica». classFeatureChoices filtra prima del calcolo del Colpo con handsFree, senza salvare il danno. Resta la spunta dell'implemento tenuto.
- B2096 C2. CommanderThaumaturge.dom.test.tsx, aura portata, piantata e sul compagno. Battlecry! pp. 31, 35, «60 … 80 … if you are using Plant Banner», «10 feet greater», «as long as they can see your banner». CommanderModal segue posizione e talenti, anche la specializzazione Peerless Mascot, e nasconde i benefici se riposto.
- B2097 T6. Stessa prova DOM, reazioni di Amuleto, Campana e Arma. Dark Archive Remastered pp. 36–39, 41 «Amulet's Abeyance», «Ring Bell», «Implement's Interruption» sono reazioni. «Mirror's Reflection» è azione. Nessun Dazzling Flash. Registro condiviso fra la finestra e Riflessi Esoterici.
- B2102 T10. commanderBanco.test.ts, fonti degli implementi. publication.title di Shield e Censer, «Pathfinder Battlecry!» e «Pathfinder Lost Omens Cheliax, Infernal Inheritance».
- B2101 T9. thaumaturgeBanco.test.ts, Lanterna solo sulla prova visiva. Dark Archive Remastered p. 38 «visual Perception checks to notice anything that is also within the aura». Spunta sul tiro invece del bonus generale. Aggiornati thaumaturgeFeatRules, thaumaturgeIntensify e fixQaN264Testi per la condizione visiva e il +2 sostitutivo, senza seconda spunta.
- B2092, commanderBanco.test.ts, «formule di cura con addendo dopo i dadi». Prima mancava anche il bonus dopo i dadi in quattro impulsi. B2096, CommanderThaumaturge.dom.test.tsx, «riporre lo stendardo nasconde l’aura e mantiene il contatore». Nella prima versione spariva il contatore anziché il riquadro dell'aura. I clic sul tiro e la scelta fra copie sono controlli aggiuntivi già verdi al primo passaggio.

## Comandi eseguiti

Secondo ritocco su `8bb9d9c3d`. Prove in sequenza con `--poolOptions.forks.maxForks=2 --no-cache`. I gruppi si sovrappongono.

- `src/certificazione/banco/piano.test.ts` 298 verdi, inclusi i quattro casi del Bardo. `src/certificazione/dati/etichette.test.ts` 8 verdi. `src/data/i18n/condizioniMaiuscole.feats.test.ts` 4 verdi.
- `src/data/i18n/` 468 verdi in 27 file con la configurazione principale, più 2 in `index.test.ts` con quella isolata. `src/audit/featSlugOnly.audit.test.ts` con la configurazione degli audit, 4 verdi.
- Prerequisiti, 561 verdi in 25 file. `commanderBanco.test.ts`, `CommanderThaumaturge.dom.test.tsx` e `bugRegistryAreas.test.ts`, 29 verdi. Diagnostica TypeScript mirata sugli 8 file TS e TSX modificati, zero errori.
- `npm run check:delegato -- --base 8bb9d9c3d --no-tsc --allow "<13 percorsi>"` senza audit, stessi limiti Vitest nei sottoprocessi. Nessun errore o nuovo avviso ESLint, fixture QA e 5 file di prova verdi. Nessuna suite completa, build, CI remota o prova manuale nel browser.

```
ESITO: VERDE
```

Primo ritocco su `b68fcd60c`, stessi limiti Vitest del primo lotto. Controllo TypeScript mirato con le opzioni e le dichiarazioni del progetto, solo diagnostica sui 22 sorgenti cambiati, zero errori. Una prima sonda con sole radici parziali segnalava un uso preesistente di replaceAll in errataSystem, assente nel contesto del progetto. I gruppi mirati sui nuovi difetti, sulle tattiche e sui testi hanno superato 68 e 150 prove, con sovrapposizioni.

- `src/audit/featSlugOnly.audit.test.ts` e `src/audit/k16OccorrenzeParte3.audit.test.ts`, uno per volta con `--config vitest.audit.config.ts`, 4 e 2 prove verdi. Campione K16 di 310 su 2.584 occorrenze. L'avvio iniziale con la configurazione principale non selezionava gli audit.
- `src/utils/strikeDamageCaratterizzazione.test.ts` da solo, 4 verdi. Ulteriori otto file mirati, 155 verdi inclusa la verifica delle aree del registro.
- `npm run check:delegato -- --base b68fcd60c --no-tsc --allow "<33 percorsi, inclusi i tre spostamenti>"`, senza audit. 30 file attivi, ESLint su 22 file senza errori o nuovi avvisi, fixture QA verde e 30 file di prova verdi. Limite di due fork e cache disattivata anche nei sottoprocessi, precaricamento temporaneo rimosso. Rimane solo la cartella vuota `ct-b2104` nello scratchpad, rimozione rifiutata dal sistema di approvazione. Nessuna CI remota rilanciata.

```
ESITO: VERDE
```

Primo lotto su `e42de4914`.

- Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`, una chiamata per volta. Fra i gruppi eseguiti, 236 verdi su commanderBanco, pf2eAnnotationParser, formulaEvaluator, featInlineDamageRoll. Altri 22 file mirati con qaFixtures, 3.851 verdi e 33 saltati. Conteggi per gruppo, senza sommare le ripetizioni.
- test:guardie: non lanciato, solo prove mirate come richiesto.
- `npm run check:delegato -- --base e42de4914 --no-tsc --allow "<37 percorsi espliciti>"` senza audit. Limite di due fork e cache disattivata anche nei sottoprocessi Vitest tramite precaricamento temporaneo nello scratchpad, rimosso dopo il controllo. ESLint su 32 file senza errori né nuovi avvisi, fixture QA verde e 26 file verdi. `git diff --check` pulito.

```
ESITO: VERDE
```

## Checklist

1. **Sì**. Rossi prima delle correzioni elencati sopra.
2. **Sì**. Stringhe nuove IT e EN, incluse posizioni e reazioni.
3. **Sì** per le nuove etichette italiane. Resta T8 per i riassunti.
4. **Sì**. Slug e ID Foundry, copia tramite instanceId.
5. **Sì**. Discesa e risalita, senza cancellare talenti e scelte.
6. **Sì**. Aura e intensificazione con bonus sul tiro, nessuna nuova riga informativa.
7. **Sì**. Si salva solo la designazione, critico e danni derivano dall'equipaggiamento.
8. **No**. DOM simulato, mancano browser desktop e mobile.
9. **Sì**. Due copie, un'Interruzione. Un solo bonus a paura o mentale, una sola Lanterna.
10. **Sì**. File e risultati confrontati con diff e prove.
11. **Sì**. Fonti e casi limite nelle righe dei difetti e nei confronti sotto.
12. **Sì**. La seconda lettura ha trovato il riquadro sbagliato e i bonus di cura persi.
13. **Sì** per la ricerca della stessa forma, limiti delle prove indicati sotto.
14. **No** per tutta l'area. Solo prove mirate e vicine, esclusi audit e banco.
15. **Sì** per i percorsi indicati sotto. Stampa verificata sui dati, nessun intervento di impaginazione.
16. **Sì**. Riutilizzate spunte, registro reazioni e lettore comune. Nessuna modifica ai file della sessione parallela.

## Confronti e lettori

Riferimenti di pagina aggiuntivi per Dark Archive Remastered, Arma e Bacchetta p. 41, pergamene pp. 44, 46 e 47. Stendardo di Raccolta in Battlecry! p. 32. I frammenti fra virgolette vengono dai JSON.

| Prova prima e dopo | Taumaturgo | Comandante | Mago |
| --- | --- | --- | --- |
| B2090, due Spade Lunghe A e B alternate, 13→4→5→13 | Mancava su A. Ora solo A dal 5°, effetto del gruppo incluso. L'Interruzione da adepto passava su entrambe, ora solo A | Invariato su entrambe dal 5° | Assente prima e dopo |
| B2095, stesso cambio e stessi livelli, spunta in mano accesa e spenta | Il bonus rimane con una sola arma a una mano anche se B. A 1 e 5 con due armi, presa doppia o spadone passava, ora zero | Nessuna differenza accendendo la spunta | Nessuna differenza accendendo la spunta |
| B2092, Spada Lunga e Pugnale, 20→1→5→20 | 2d4 fisso → 12d4, 3d4, 5d4, 12d4 | Stessi risultati nel lettore | Stessi risultati nel lettore |
| B2093, Spada Lunga e Pugnale, 7→1→3→7 | Senza talento, Fintare e requisiti invariati | Prima mancavano Fintare e requisiti. Ora sì, no, sì, sì. Creare un Diversivo una sola volta | Senza talento, invariato |

Altri lettori controllati: `getStrikeLine`, `getWeaponOptionalModifiers`, `getStrikeOutcomeNoteTicks`, `getDailyScrollCrafting`, Panoramica e Talenti, `listOptionalRollModifiers`, `getCharacterActions`, `getPrintActions`, `cleanDescriptionForDisplay`, `parsePF2EAnnotations`, `checkPrerequisites`, `SkillActionsModal`, `CommanderModal`, `ThaumaturgeModal`, `getImplementReactions`, fonti in `classSpecializations`. Nessun CSS toccato. In finestre e pulsanti ho riusato le classi esistenti.

Per C1 ho confrontato i prerequisiti di Inganno con il testo delle azioni. La sostituzione del grado vale solo se il talento cambia la prova, l'azione o il suo esito. Elenco in `prereqValidator` per slug dopo risoluzione dell'ID.

- Diversivo e relative conseguenze, Confabulator, Lengthy Diversion, Fleeing Diversion, Tumbling Diversion, Devrin's Dazzling Diversion e Showstopper.
- Fintare e varianti delle due azioni, Overextending Feint, Goading Feint, Grovel, Pistol Twirl, Pistol Phenom Dedication, Stumbling Feint, Stumbling Stance e Twisting Petal Stance.
- Esclusi One-On-One e Snare Commando. Aggiungono un'occasione di usare l'azione ordinaria. Controlli automatici su Confabulator, Lengthy Diversion e Charming Liar (negativo). In scheda resta il grado di Inganno, il pulsante alternativo usa il modificatore di Sapienza.

## Ricerca T3

Ricerca di `@Damage[` con `@actor.level` e addendo prima del dado nei JSON Foundry, traduzioni e oggetti personalizzati. Nel catalogo Foundry 65 occorrenze in 52 file per la forma con addendo in coda, di cui 54 in talenti, 2 nell'azione, 3 in effetti e 6 nelle copie incorporate di Yoon (livelli 1, 3 e 5). R1 è riportato solo nei seguiti. Per la forma inversa di C3 trovati `rallying-banner` e `goblin-jubilee` con `max(base,(base + floor(…)))`. Le altre formule a parole del banco possono avere strutture diverse. Il lettore conserva le etichette esplicite, compresa quella del d6 della Bacchetta.

La ricerca più larga del suffisso dopo la parentesi trova anche sei file basati su `@item.rank` o `@item.level`. Sono Frozen Lungs, Vindicator's Mark, Incendiary Aura (incantesimo ed effetto), Worm's Repast (incantesimo e copia di Volluk Azrinae). Il livello del personaggio non determina il grado di lancio. Lasciato il calcolo di questi casi al percorso separato degli incantesimi, senza verificarne le schermate.

La tabella riporta il frammento fino al dado, senza ripetere le occorrenze identiche nello stesso file. «Ricerca» indica riscontro nel catalogo, senza un test individuale. Le altre prove sono in `commanderBanco.test.ts`. Per le cure, bonus dopo il dado incluso. Fresh Produce aumenta di 1d4+5 ogni due livelli, Ambush Bladderwort di 1d8+4 ogni quattro, Dash of Herbs di 1d8 ogni due con +4 fisso e Sea Glass Guardians di 1d8+4 ogni tre.

| Slug | Formula fino al dado | Prova |
| --- | --- | --- |
| aerial-boomerang | `(floor((@actor.level -1)/2) +2)d4` | ricerca |
| ambush-bladderwort | `((floor((max(4,@actor.level)-4)/4)+1)d8` | cure |
| ash-strider | `(floor((@actor.level -6)/2)+3)d6` | ricerca |
| blazing-wave | `(floor((@actor.level -4)/2)+4)d6` | ricerca |
| burning-demand | `((@actor.level/2)+2)d6`, `(floor((@actor.level -12)/2)+2)d6` | formula |
| call-the-hurricane | `(floor((@actor.level -8)/2)+6)d8` | ricerca |
| crimson-breath | `((ceil(max(0,((@actor.level - 13)/2)))*2)+12)d6` | formula |
| dash-of-herbs | `((floor((max(6,@actor.level)-6)/2)+2)d8`, `((floor((max(6,@actor.level)-6)/2)+2)d10` | cure |
| driving-rain | `(floor((@actor.level -6)/2)+3)d8` | ricerca |
| elemental-artillery | `(floor((@actor.level -6)/3)+3)d12` | ricerca |
| fling-magic | `(ceil(@actor.level/2)+2)d4`, `(ceil(@actor.level/2)+2)d6` | scheda e stampa |
| flying-flame | `(floor((@actor.level -1)/2)+1)d6` | ricerca |
| fresh-produce | `((floor((max(1,@actor.level)-1)/2)+1)d4` | cure |
| hail-of-splinters | `(floor((@actor.level -1)/2)+1)d4` | ricerca |
| jagged-berms | `(floor((@actor.level -6)/2)+2)d6` | ricerca |
| lava-leap | `(floor((@actor.level -4)/3)+1)d6` | ricerca |
| lightning-dash | `(floor((@actor.level -4)/3)+2)d12` | ricerca |
| lightning-rod | `(floor((@actor.level -6)/6)+1)d12` | ricerca |
| living-bonfire | `(floor((@actor.level -4)/5)+1)d6` | ricerca |
| magnetic-pinions | `(floor((@actor.level -1)/2)+1)d4` | ricerca |
| molten-wire | `(floor((@actor.level -6)/4)+2)d6`, `(floor((@actor.level -6)/4)+2)d4` | ricerca |
| oceans-balm | `(floor((max(1,@actor.level)-1)/2)+1)d8` | ricerca |
| offensive-odor | `(floor((@actor.level +1)/2)+1)d8` | formula |
| rain-of-razors | `(floor((@actor.level -12)/2)+9)d6` | ricerca |
| rain-of-rust | `(floor((@actor.level -4)/2)+3)d6` | ricerca |
| retch-rust | `(floor((@actor.level -8)/2)+4)d10`, `(floor((@actor.level -8)/2)+2)d4` | ricerca |
| rising-hurricane | `(floor((@actor.level -6)/3)+2)d6` | ricerca |
| roiling-mudslide | `(floor((@actor.level -6)/4)+2)d8` | ricerca |
| sanguivolent-roots | `(floor((@actor.level -8)/2)+3)d6` | ricerca |
| scorching-column | `(floor((@actor.level -1)/3)+1)d6` | ricerca |
| scrap-barricade | `(floor((@actor.level -6)/2)+2)d8` | ricerca |
| sea-glass-guardians | `((floor((max(12,@actor.level)-12)/3)+4)d8` | cure |
| shard-strike | `(floor((@actor.level -1)/2)+1)d6` | ricerca |
| solar-detonation | `(floor((@actor.level -8)/2)+6)d6` | ricerca |
| stance-sea-glass-guardians | `((floor((max(12,@actor.level)-12)/3)+4)d8` | ricerca |
| stance-steam-knight | `(floor((@actor.level -6)/5)+2)d6` | ricerca |
| steam-knight | `(floor((@actor.level -6)/5)+2)d6` | ricerca |
| storm-spiral | `(floor((@actor.level -8)/3)+3)d12` | ricerca |
| tidal-hands | `(floor((@actor.level -1)/2)+1)d8` | ricerca |
| torrent-in-the-blood | `(floor((max(6,@actor.level)-6)/2)+3)d8` | ricerca |
| tree-of-duality | `(floor((max(6,@actor.level)-6)/2)+3)d4` | ricerca |
| tumbling-lumber | `(floor((@actor.level -4)/3)+2)d8` | ricerca |
| volcanic-escape | `(floor((@actor.level -6)/4)+1)d6` | ricerca |
| walk-through-the-conflagration | `(floor((@actor.level -14)/3)+4)d6` | ricerca |
| weight-of-stone | `(floor((@actor.level -6)/2)+4)d8` | ricerca |
| whirling-grindstone | `(floor((@actor.level -4)/5)+2)d6` | ricerca |
| winters-clutch | `(floor((@actor.level -1)/2)+2)d4` | ricerca |
| witchwood-seed | `(floor((@actor.level -12)/4)+5)d10` | ricerca |

## Da ricontrollare nel browser

Ripetere a **1440 px e 375 px**, in IT e EN, importando dalla lista dei personaggi il JSON indicato in `scripts/qa/fixtures/commander-thaumaturge`. Riportare al 20° e ripartire dalla scheda originale per ogni ricetta. Controllare anche che il selettore e i pulsanti restino leggibili e raggiungibili.

### B2090-arma-L20.json • Arma e pergamene QA

1. B2090. Aprire Taumaturgo → Implementi → Arma designata come implemento. Scegliere la prima voce numerata (Spada Lunga). Lo Spadone non deve apparire. Nei Colpi e nell'anteprima di stampa verificare la specializzazione critica della spada. Scendere al 4° (scompare), risalire al 5° (ritorna) e al 13°. Estrarre il Pugnale al posto della spada, senza cambiare la designazione. Non deve ereditare critico né spunta di Interruzione. Riequipaggiare solo la spada e riaprire il tiro, la spunta deve tornare.
2. B2095. Al 20°, con implemento in mano e Spada Lunga sola, aspettarsi 1d8+13. Aggiungere il Pugnale impugnato, entrambe le armi devono avere +11. Riporle entrambe. Impugnare solo la Spada Bastarda prima a una mano (1d8+13), poi a due (1d12+11). Sostituirla con lo Spadone (1d12+11). Tornare alla Spada Lunga sola e spegnere la spunta in mano, 1d8+11.
3. B2091. Taumaturgo → Panoramica e poi Talenti. A 20, 5, 6, 8, 12, 14, 16, 18 e 20 verificare rispettivamente 7, nessuna, 1, 2, 3, 4, 5, 6 e 7 pergamene, con grado massimo uguale al conteggio. A 20 togliere Grand e poi Elaborate, aspettarsi 5 e poi 2.
4. B2097. In Implementi controllare le reazioni di Arma, Amuleto e Campana, una per tipo. Sostituire Amuleto e Campana con Specchio e Lanterna, deve restare solo Interruzione. B2102, nella scelta del primo implemento confrontare le fonti di Scudo e Incensiere con Battlecry! e Lost Omens Cheliax, Infernal Inheritance.

### B2092-aure-L20.json • Regalia e Lanterna QA

1. B2092. Azioni → Scagliare Magia e anteprima di stampa, 12d4. Per partire dal 1° scegliere Bacchetta come primo implemento al posto di Regalia dopo averla tolta dal terzo posto. Verificare 3d4 al 1°, 5d4 al 5° e 12d4 al 20°.
2. B2094. Con la scheda originale al 7° e implemento in mano, accendere l'aura della Regalia nel pannello situazionale. Aprire il tiro di Volontà. Una sola opzione +1 contro paura, da spuntare sul tiro. All'11° diventa +1 contro mentale. Spegnere l'aura o la presa, verificare che l'opzione scompaia.
3. B2101. Al 9° con implemento in mano attivare solo l'aura della Lanterna. Aprire Percezione. Valore generale invariato, +1 facoltativo per notare visivamente nell'aura. Attivare Intensificare per la Lanterna e riaprire, deve esserci solo +2. Anche su Ricordare Conoscenze deve restare il solo bonus superiore. Spegnere l'aura, nessuno dei due.

### B2093-stendardo-L20.json • Stendardo e Inganno QA

1. B2093. Abilità → Inganno non addestrato → azioni. Fintare e Creare un Diversivo una volta ciascuno, pulsante Sapienza (Guerra) +31. Fare clic e verificare 1d20+31 nella cronologia. Al 1° nessun pulsante e niente Fintare. Al 3° entrambi +10. Nella selezione dei talenti di abilità verificare in EN Confabulator ammesso e Charming Liar ancora privo di Inganno. Tornare al 20° e controllare il ripristino.
2. B2096. Comandante → Stendardo. Scegliere in sequenza in mano, piantato, sul compagno. A 20 si leggono 18, 24 e 21 m (60, 80 e 70 ft), +1 contro paura per il portatore e +2 per gli alleati, +1 CA, Tempra e Riflessi e –2 Volontà ai nemici che lo vedono. A 19 si leggono 9, 12 e 12 m con +1 contro paura. Riposto o perso nasconde l'aura ma mantiene il contatore delle reazioni. Confrontare con il pannello situazionale e tornare al 20°.
3. B2099. Azioni → Stendardo di Raccolta e anteprima di stampa. Controllare 4d6 all'8°, 5d6 al 10° e 10d6 al 20°, senza la formula a parole.

### Primo ritocco • altre verifiche a 1440 e 375 px

Per B2117, nella prima ricetta selezionare «nessuna» con più copie valide e controllare che l'avviso sparisca sia in Armi sia in Implementi. Reimportare la scheda, togliere tutte le armi tranne lo Spadone e ripetere il controllo. Per B2112 verificare anche un Mago al 16° con Dedizione del Bardo e musa Virtuosismo. Nella scelta di un talento del Bardo di 8° Pozzo di Scienza richiede Enigma. Per B2116 verificare l'assenza dei due rituali anche dopo aver cambiato lingua.

1. B2110–B2111. Aprire B2090 al 7° prima della scelta. In Armi e in Implementi deve comparire l'avviso. Togliere dall'inventario Pugnale e Spada Bastarda, lasciando spada e spadone. Tornare in Implementi, la spada deve risultare selezionata. Controllare critico e Interruzione. Aggiungere un Pugnale, selezionare espressamente la spada e rimuoverla. Il selettore deve mostrare nessuna arma e l'avviso. Impugnare il Pugnale, il critico e la spunta devono restare assenti finché non lo si designa.
2. B2112 e B2116. B2092, piano del Taumaturgo, talento di classe all'8°. Cercare Pozzo di Scienza, disponibile anche senza musa. Su un Bardo di 8° con musa Virtuosismo resta bloccato. Al 12° aprire Dominio del Taumaturgo e leggere il secondo paragrafo in IT ed EN, tre servitori senza sentinella.
3. B2113–B2115. B2093, aggiungere e impugnare una Spada Lunga. Al 4° nessun effetto critico su spada e pugno, al 5° solo sulla spada. Nel libro delle tattiche, Coordinare le Manovre tra le offensive, Incursione Sbigottente con Sfoggio inutilizzabile sullo zaino. Cercare Ghigliottina Sanguinante a 15 e a 19, disponibile solo da 19. A 20, stendardo in mano e aura accesa, controllare la spunta contro paura nel tiro di Volontà del portatore (+1) e su un alleato che accetti l'offerta (+2). Spegnere l'aura e verificare che la spunta scompaia sul portatore.
4. B2108–B2109. In B2093 aprire dalla lista Azioni il dettaglio di Stendardo di Raccolta al 20° e confrontarlo con la stampa (10d6). Creare un Cineta al 20° con acqua e legno, aggiungere Balsamo dell'Oceano, Legname Rotolante e Torrente nel Sangue. Dettagli delle due cure a 10d8. Nell'anteprima inglese di Legname Rotolante leggere «10-foot-wide, 30-foot-long line». Su un Cineta fuoco al 1° scegliere Colonna Ustionante, controllare «10 feet in diameter». Su un Cineta acqua e aria all'11° con Uragano Crescente verificare «30-foot diameter».

## Seguiti

- B2098 T7. Regalia e Lanterna comprendono anche gli alleati nell'aura. Le offerte richiedono di trasmettere il grado dell'implemento, il livello e lo stato dell'aura del mittente, poi applicare sul ricevente le condizioni di paura, mentale, vista o Ricordare Conoscenze senza doppioni. Serve una prova mittente e destinatario insieme. La correzione locale sul possessore non aggiunge queste offerte.
- B2100 T8. Revisione bilingue dei riassunti di Lanterna, Regalia, Specchio, Scudo, Tomo e Bacchetta e dei testi dei talenti in finestra. Controllare durata ed esito critico di Esoteric Warden, il privilegio Sfruttare la Vulnerabilità, una sola resistenza aggirabile per Breached Defenses. Per Sympathetic Vulnerabilities distinguere debolezza condivisa da antitesi personale su non umanoidi dello stesso tipo. Richiede confronto dei gradi nei due registri, delle frasi della finestra e del glossario.
- B2103 C4. Reactive Interference, Defensive Swap e Turn Away Misfortune hanno inneschi separabili dal corpo. Il primo richiede anche la selezione della sezione della classe. È un problema del lettore comune di stampa, in parallelo con l'altra sessione. Nessuna modifica alla stampa.
- R1, rarissimo. Emit Defensive Odor degli Athamaru ricade nella forma generale di T3, `(floor((@actor.level +1)/2)+1)d6`. La prova del lettore passa da 2d6 al 1° a 11d6 al 20°. Nessuna modifica specifica alla stirpe.
- R2, rarissimo. La descrizione di Dedizione del Taumaturgo non prevede una riserva numerica. Lasciato invariato il campo storico `esotericaPool`, non visibile.

## Non verificato

Browser reale, mobile, sessione di gruppo e impaginazione fisica. Nessuna suite completa, build, tsc -b, audit generale o giro del banco. Eseguiti solo i due file di audit autorizzati nel ritocco. Le opzioni di tiro richiedono al giocatore di verificare bersaglio, visibilità e distanza. Nessuna verifica automatica di ogni talento della lista C1 su ogni classe né di ogni schermata che mostra gli impulsi.

## Decisioni richieste

Nessuna. Per C1 applicata la decisione del brief. Per T1 il testo dell'intensificazione non impone di colpire con l'arma designata.

## Candidato strumento

Il lettore semplice e il testo per la stampa potevano perdere termini diversi. Un confronto tra formula originale e testo a livello iniziale e massimo, includendo il bonus dopo il dado, intercetterebbe entrambi i casi.
