# Comandante e Taumaturgo • difetti del banco

## Esito

Corretti i sette medi e quattro minori (C3, T6, T9, T10). Tre minori e due casi rarissimi nei seguiti. Verificate le descrizioni complete dei casi sul catalogo Foundry del ramo.

Ramo `claude/codex-difetti-commander-thaum`, base `e42de4914`. Interventi locali senza commit.

## File e comportamento

- B2090 T1. Dark Archive Remastered, Weapon «only a one-handed weapon», Initiate «At 5th level … grants you the weapon's critical specialization effect», Interruption «with your weapon implement». Scelta esplicita nella finestra Implementi per copia di inventario. Il critico segue Weapon Expertise, il danno sul fallimento segue Adepto. Aggiornato l'allestimento delle prove in martialDualClass e strikeOutcomeNotes con la copia scelta, stessi risultati richiesti. Il +2 di Intensificare resta contro il bersaglio, perché il testo dice «attack rolls against the target of your Exploit Vulnerability» senza limitare i tiri all'arma.

## Test visti rossi prima del fix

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

Riferimenti di pagina aggiuntivi per Dark Archive Remastered, Arma e Bacchetta p. 41, pergamene pp. 44, 46 e 47. Stendardo di Raccolta in Battlecry! p. 32. I frammenti fra virgolette vengono dai JSON. Schede vecchie senza designazione esplicita richiedono la scelta dell'arma una volta nella finestra. Non si può inferire quale delle copie il giocatore abbia vincolato.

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

Ripetere a **1440 px e 375 px**, in IT e EN, importando dalla lista dei personaggi il JSON indicato in `scripts/qa/fixtures`. Riportare al 20° e ripartire dalla scheda originale per ogni ricetta. Controllare anche che il selettore e i pulsanti restino leggibili e raggiungibili.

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
2. B2096. Comandante → Stendardo. Scegliere in sequenza in mano, piantato, sul compagno. A 20 si leggono 18, 24 e 21 m (60, 80 e 70 ft), +2 contro paura, +1 CA, Tempra e Riflessi e –2 Volontà ai nemici che lo vedono. A 19 si leggono 9, 12 e 12 m con +1 contro paura. Riposto o perso nasconde l'aura ma mantiene il contatore delle reazioni. Confrontare con il pannello situazionale e tornare al 20°.
3. B2099. Azioni → Stendardo di Raccolta e anteprima di stampa. Controllare 4d6 all'8°, 5d6 al 10° e 10d6 al 20°, senza la formula a parole.

## Seguiti

- B2098 T7. Regalia e Lanterna comprendono anche gli alleati nell'aura. Le offerte richiedono di trasmettere il grado dell'implemento, il livello e lo stato dell'aura del mittente, poi applicare sul ricevente le condizioni di paura, mentale, vista o Ricordare Conoscenze senza doppioni. Serve una prova mittente e destinatario insieme. La correzione locale sul possessore non aggiunge queste offerte.
- B2100 T8. Revisione bilingue dei riassunti di Lanterna, Regalia, Specchio, Scudo, Tomo e Bacchetta e dei testi dei talenti in finestra. Controllare durata ed esito critico di Esoteric Warden, il privilegio Sfruttare la Vulnerabilità, una sola resistenza aggirabile per Breached Defenses. Per Sympathetic Vulnerabilities distinguere debolezza condivisa da antitesi personale su non umanoidi dello stesso tipo. Richiede confronto dei gradi nei due registri, delle frasi della finestra e del glossario.
- B2103 C4. Reactive Interference, Defensive Swap e Turn Away Misfortune hanno inneschi separabili dal corpo. Il primo richiede anche la selezione della sezione della classe. È un problema del lettore comune di stampa, in parallelo con l'altra sessione. Nessuna modifica alla stampa.
- R1, rarissimo. Emit Defensive Odor degli Athamaru ricade nella forma generale di T3, `(floor((@actor.level +1)/2)+1)d6`. La prova del lettore passa da 2d6 al 1° a 11d6 al 20°. Nessuna modifica specifica alla stirpe.
- R2, rarissimo. La descrizione di Dedizione del Taumaturgo non prevede una riserva numerica. Lasciato invariato il campo storico `esotericaPool`, non visibile.

## Non verificato

Browser reale, mobile, sessione di gruppo e impaginazione fisica. Nessuna suite completa, build, tsc -b, audit o giro del banco. Le opzioni di tiro richiedono al giocatore di verificare bersaglio, visibilità e distanza. Nessuna verifica automatica di ogni talento della lista C1 su ogni classe né di ogni schermata che mostra gli impulsi.

## Decisioni richieste

Nessuna. Per C1 applicata la decisione del brief. Per T1 il testo dell'intensificazione non impone di colpire con l'arma designata.

## Candidato strumento

Il lettore semplice e il testo per la stampa potevano perdere termini diversi. Un confronto tra formula originale e testo a livello iniziale e massimo, includendo il bonus dopo il dado, intercetterebbe entrambi i casi.
