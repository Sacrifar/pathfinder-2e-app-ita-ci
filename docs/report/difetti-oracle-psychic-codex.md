# Oracolo e Psichico · difetti del banco

Ramo `claude/codex-difetti-oracle-psychic`. Primo lotto su `8bb9d9c3d`, poi raccolto in `773233d5d`. Primo ritocco sulla base unita `7e3646cc7`, senza commit. Confronto con il banco aggiornato a `b7e0384e9`. DA indica Dark Archive Remastered, PC e PC2 i due Player Core.

## Esito

Il primo lotto ha chiuso i sei medi assegnati, i tre effetti richiesti dal coordinatore e dieci minori. Il ritocco include O9, O10, P9, i seguiti 3, 4, 6 e 7 e le correzioni per la CI. O4 parziale (seguito 5) e O8 aperto, motivi e rarissimi nei [seguiti](seguiti-in-attesa.md).

## Secondo ritocco

Base `b18ff4c66`. Il registro include B2214–B2216. Per B2214 la guardia `classiCondiviseModali.test.ts` ha elencato i dieci selettori prima della correzione. Nessuna eccezione aggiunta. Per B2215 la prova in Chromium ha riprodotto il taglio del pulsante sul desktop e la sovrapposizione sul telefono.

Per B2216 valgono le due description complete e DA p. 48 citate in B2145. `featPlanChoices.ts` sostituisce la prima scelta e controlla la seconda con le stesse opzioni di `psychicArchetype.ts`. La mente determina quali scelte si possono conservare nel piano. Il livello determina quali sono attive nella finestra e in `applyAmp`. In `oraclePsychic.test.ts` prima della modifica i due cambi al 20° e al 1° perdevano Telekinetic Rend. Erano già verdi i casi in cui togliere il secondo, duplicato o di un’altra mente, era corretto.

Prove mirate del secondo ritocco, 320 verdi in 12 file dopo il rilancio della guardia. I 137 casi di `classiCondiviseModali` includono il controllo del tetto, inizialmente rosso dopo aver ristretto i selettori. Gli altri 183 coprono i cinque file della finestra (`OraclePsychic.dom`, `ArchetypeModals.it.dom`, `lotto2pNomi.dom`, `lotto2jDettaglio.dom`, `DamageFormula.pannelli`), `oraclePsychic`, `psychicAmps`, `featPlanChoices.banco`, `soglieMedia`, `variabiliCss` e `bugRegistryAreas`. Nessun giro esteso di `test:guardie`.

Diagnostica TypeScript mirata sui quattro file, zero errori. `check:delegato --base b18ff4c66 --no-tsc` senza audit, 23 file vicini verdi e nessun nuovo avviso di lint. Unico controllo rosso, `qaFixtures.test.ts`. Rilancio separato con 3525 verdi, 33 saltati e tre differenze alla riga 104. B2090, B2092 e B2093 di Comandante e Taumaturgo hanno CRLF su disco e LF nel commit. Il confronto con `b18ff4c66` coincide tolti i CR. Fixture lasciate intatte.

## Misure CSS

Letto `docs/CSS-MAPPA.md` prima di intervenire. In `psychic-modal.css` il prefisso `:where(.psychic-modal-content)` conserva la specificità e l'ordine delle regole. La guardia conta 44 selettori esterni contro 59, ridotto il tetto di conseguenza. Oltre ai dieci segnalati sono ora locali l'icona, il recupero e tre regole delle righe talento. Nessun altro CSS contiene i dieci selettori. Confrontati in Chromium gli stili calcolati nelle schede Mente, Amp e Scatenare la Psiche, invariati per i trucchetti e lo stato nelle quattro viste.

Kit Playwright del repo, ricetta 17. Dimensioni in px da `getBoundingClientRect()`, arrotondate, prima riga italiana con scelta iniziale. Il confronto usa il CSS di `b18ff4c66` e quello corrente sullo stesso contenuto.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.cantrip-name` | 70×21 | 70×21 | 70×21 | 70×21 |
| `.psyche-state-display` | 426×148 | 426×148 | 319×160 | 319×160 |
| `.state-header` | 374×48 | 374×48 | 267×60 | 267×60 |
| `.state-name` | 223×30 | 223×30 | 220×60 | 220×60 |
| `.state-details` e paragrafo | 374×24 | 374×24 | 267×24 | 267×24 |
| `.psychic-blasts` | 426×460 | 426×670 | 319×680 | 319×1034 |
| `.psyche-feat` | 426×92 | 426×134 | 319×136 | 319×203 |
| `.feat-name` | 63×68 | 100×20 | 0×112 | 287×20 |
| `.feat-effect` | 294×68 | 200×110 | 243×112 | 287×91 |
| Menu | 133×47 | 133×47 | 243×49 | 287×49 |
| Pulsante | 37×68 | 70×21 | 44×112 | 287×44 |

Con la griglia il pannello cresce in altezza e scorre nella finestra. A 1440 px la terza colonna prende la larghezza del pulsante, 70 px IT e 88 px EN. A 375 px la colonna unica offre 287 px in entrambe le lingue. Verificate le aree di testo con `Range.getClientRects()` su cinque righe per due scelte nelle quattro viste. Dopo la modifica nessun taglio del pulsante, sconfinamento o sovrapposizione rilevata.

## Primo ritocco

- B2141. La catena che tornava ad `activeRules` partiva da `oracleCurseEffects` attraverso `featSkillGrantWalk`. Estratti i lettori della Dedizione in `oracleDedication.ts`, senza dipendenze dal calcolo delle abilità. La baseline di `importCycles` è invariata. Nessuna modifica ai registri di inizializzazione.
- B2142. I due controlli di CI rimasti indietro riguardavano requisiti e testi. Il test O2 verifica gli 11 misteri, il livello minimo e il caso senza mistero. P4 incrocia le quattro menti con i quattro talenti ed esclude il caso senza scelta. Solo dopo queste prove rimosse dalla baseline le cinque voci «any oracle mystery» e «emotional acceptance», «gathered lore», «precise discipline», «wandering reverie» seguite da «subconscious mind». Per B2133 il registro CI mostrava Grado 1 e Rank 1. `lotto2jDettaglio` verifica i gradi e continua a controllare Ariete Cinetico e Kinetic Ram.
- B2143 · O9. PC2 p. 142 e [Archives of Nethys, Forestall Curse](https://2e.aonprd.com/Feats.aspx?ID=6077) confermano l'azione gratuita. JSON «Frequency once per day», «If the next action you use is a cursebound ability». Il simbolo di un'azione nel dato è errato. Il caricatore dei talenti usa `fixKnownFeatActionType`, ora restituisce `free`, con costo numerico nullo. La risorsa giornaliera resta com'era. La tabella del banco esterno conserva ancora `action` per confrontare il JSON grezzo (D9), senza modifiche qui.
- B2144 · P9. DA pp. 13, 19, 24–25 e 28–29. `mindshiftChoices` e `PsychicBlastsPanel` sostituiscono tipo di danno, tratto e TS per un solo uso. Danno mentale e Volontà oppure, con The Oscillating Wave, «choose to add or remove energy to it instead of making it mental» e «change any save it requires to a Reflex save». La scelta non consuma l'alternanza dei lanci di incantesimi. Ritorno al tipo iniziale dopo il tiro. Il giocatore gestisce bersagli, durata e inneschi.
  - Psi Burst «Target one creature within 30 feet», `ceil(@actor.level/2)d4`. Al 18° 9d4.
  - Psi Strikes «The attack deals an extra 1d6 force damage». Un dado extra senza TS anche dopo il cambio.
  - Violent Unleash «Your previous action was to Unleash your Psyche», `ceil(@actor.level/2)d6`. Al 18° 9d6.
  - Psi Catastrophe «1d6 bludgeoning damage per level». Al 18° 18d6.
  - Cranial Detonation «A given creature can take damage only once from a single use», 10d6.
- B2145 · seguito 3. DA p. 48. Psychic Dedication «one standard psi cantrip of your choice», Psi Development «either the standard cantrip you didn't take with Psychic Dedication, or the unique surface psi cantrip» e «You gain the ability to amp your psi cantrips». Prima scelta nel piano, seconda nella finestra Archetipo Psichico. `psychicArchetype` sostituisce la seconda e conserva la coppia scendendo di livello. `PsychicAmpPanel` e `applyAmp` usano la riserva comune. Senza Sviluppo Psionico la Dedizione da sola non abilita gli amp.
- B2146 · seguito 4. PC2 p. 139. Adepto «if you are cursebound 3» dà +2 solo a 3, poi +1 a 4. Gli altri spiriti mantengono «at least», come nella lettura D7 del banco.
- B2147 · seguito 6. Pathfinder #219 p. 78, Respiro Momentaneo. Il manuale dell'avventura manca fra i testi locali. Il JSON distingue «You lose Hit Points from persistent damage.» da «Your sense of destiny manifests as rapid physical healing». Le errata EN e IT ripristinano il confine del paragrafo per quel solo talento, mantenendo frequenza e 8d8. Nessun nuovo criterio generico di taglio in stampa.
- B2148 · seguito 7. DA p. 18. Scansione «+1 circumstance bonus to attacks and damage». `getPsiCantripInfos` usa `classViewOf` anche per la seconda classe attiva. Prova al 6°, al 5°, di nuovo al 6° e a variante spenta.
- B2149 · O10. PC2 p. 137, Tempest, Curse of Inclement Headwinds. «Additional effects for a creature wearing or holding metal» e «Any immunity or resistance you have to such spells and effects is suppressed». `oracleCurseEffects` conserva la debolezza. `situationalEffects` offre la spunta per l'effetto specifico se c'è una difesa elettrica derivata, mantenendola visibile per il ripristino. Disattivare dopo l'effetto, scadenza di sicurezza al prossimo turno. Restano inalterate le voci manuali.

Altri lettori controllati: concessioni di abilità, pannello Maledizione e condizioni attive, pannello situazionale, finestra Archetipo Psichico e Amp, riepilogo dei talenti, costi in Azioni e stampa, descrizioni IT/EN. Nessun nuovo CSS. I risultati che seguono con base `8bb9d9c3d` si riferiscono al primo lotto.

## File e comportamento

B2120 · P1. `psychicAmpData` alimenta il pannello anche al 6° e 10°. DA pp. 17–23. Le frasi degli amp sono nelle sei menti, i valori iniziali nei trucchetti. Vector Screen «duration of the spell increases to 1 minute», Omnidirectional Scan «+1 circumstance bonus to attacks and damage», Foresee the Path «same result on a failure as on a success», Entropic Wheel «two motes instead of one», Redistribute Potential «Increase the damage by 2d6», Shatter Mind «damage dice for the spell change to d10s», Contagious Idea «10, plus an additional 2 for each rank heightened», Astral Rain «move the burst up to 20 feet», Hologram Cage «Hardness equal to double the spell's rank», Ghostly Shift «Increase the damage dealt by phasing through a creature by 1d6» ogni due gradi dal 3°, Tesseract Tunnel «traversed in both directions». Dancing Blade già presente.

- B2121 · O1. PC p. 298, PC2 pp. 132 e 143. `focusCalculator` conta gli ID distinti delle rivelazioni del mistero e delle scelte valide, massimo tre. Diverse «Select one revelation spell from a mystery other than your own», Paradoxical «You gain that spell as a revelation spell until your next daily preparations». Le schede col solo talento avanzato del banco servono a isolare il conteggio. Diverse richiede Advanced, Paradoxical richiede Greater.
- B2122 · O2. PC2 p. 143, «any oracle mystery» in prerequisites. `prereqValidator` verifica il mistero, senza anticipare i requisiti di lancio «Heal or Harm as a signature spell». I casi Nephilim e Oath non hanno quel prerequisito.
- B2123 · O3. PC2 pp. 132–136 e 180. «You gain the curse associated with your mystery», «which also reduces your Cursebound value by 1». `featSkillGrantWalk`, `oracleCurseEffects`, `oracleCurse`, `ClassModalHost`, `OracleModal`, `RestModal`. La Dedizione usa solo la linguetta Maledizione. Il limite è 2 perché Major ed Extreme sono privilegi di classe. Per Fiamme «any immunity or resistance you have to fire is suppressed». Rifocalizzarsi richiede una riserva anche quando è piena. Discesa sotto la Dedizione sospende gli effetti.
- B2124 · P2. PC p. 215, DA p. 48. «Basic Spellcasting Feat benefits», «Expert Spellcasting Feat benefits», «Master Spellcasting Feat benefits» e «either the standard cantrip you didn't take with Psychic Dedication, or the unique surface psi cantrip». `psychicArchetype` e relativa finestra leggono gli slot reali e i talenti attivi. Tra i trucchetti figurano anche quelli già selezionati con la spunta.
- B2125 · P3. DA pp. 24 e 27. «+2 status bonus to attack rolls and skill checks» e «+1 circumstance bonus to Deception, Diplomacy, and Intimidation checks, and to Perception checks to Sense Motive». Spunte da selezionare sui tiri interessati fino all’inizio del turno seguente.
- B2126–28. PC2 pp. 138–139. Whispers «next attack roll (or skill check made as part of an attack action)» contro quel nemico entro fine turno, Divine Aegis «+1 circumstance bonus to saving throws against nondivine magical effects» e «–1 circumstance penalty to saves against divine effects» alternativi fino all’inizio del proprio turno. Meddling Futures «Your next action must be the type of action the spirit prefers». Si usa il valore attuale della maledizione dopo l’azione gratuita. Guerriero +1 e +2/+6, Adepto +1/+2, Saggio grado o grado +3, movimento +3/+6 m. La spunta del movimento si spegne a mano dopo l’azione. Gli altri bonus si scelgono al tiro. Il giocatore identifica il risultato del d4, il bersaglio, l’innesco e il momento d’uso.
- B2129 · P4. DA p. 27. Le righe «wandering reverie / emotional acceptance / precise discipline / gathered lore subconscious mind» sono requisiti di Dream Guise, Emotional Surge, Impose Order (Psychic) e Scour the Library. Distinto l’omonimo dei Nephilim.
- B2130 · P5. DA p. 26, Strain Mind «You add an amp that costs 1 Focus Point to the spell», Inertial Barrier «Use this amp in place of a psi cantrip's normal amp entry». `PsychicAmpPanel` passa la scelta a `applyAmp`, che ne verifica l'applicabilità prima di spendere quattro PF per grado, a riserva vuota, una volta all'ora.
- B2131 · P6. DA p. 29, Twin Psyche «you can double its duration». `PsychicModal` usa la stessa durata del contatore, due o quattro round.
- B2132 · P7. DA pp. 17 e 20. In `psychicAmpData`, Telekinetic Hand «the first time each round you Sustain the Spell», Frostbite «The weakness on a critical failure increases by 1», Ignition «persistent fire damage on a critical hit increases by 1d4». Aggiornati i riassunti, invariati i tiri base.
- B2133 · P8. DA pp. 17–23. Granted Spells «1st» fino a «9th» sono gradi, ora `browse.rank` in entrambe le lingue.
- B2134 · O4. PC2 pp. 140 e 142, «you can cast spells that you learned from those abilities using the additional spell slot from Gifted Power». `oracleExtras` include gli ID validi di Divine Access. La scheda non identifica quale magia è stata appresa con Mysterious Repertoire.
- B2135 · O5. PC2 pp. 132 e 135, Flames «initial: Incendiary Aura», Advanced Revelation «You learn the advanced revelation spell associated with your mystery», Greater «You gain your mystery's greater revelation spell». `OracleModal` conta le tre del proprio mistero effettivamente apprese, separatamente dalla riserva.
- B2136 · O6. PC2 p. 139, Domain Acumen «Choose one of the domains associated with your mystery». Domini in Panoramica e Talenti.
- B2137 · O7. `oracleMystery` indica per Ashes e Blight il libro della pubblicazione Foundry «Pathfinder Lost Omens Divine Mysteries», pp. 284–285.
- B2138 · O8. PC2 p. 143, «one basic or advanced domain spell from any domain from Player Core». Servono anche i domini del mistero e quelli altrimenti accessibili. Mancano fonte e criterio completo di accesso per filtrare il catalogo.
- B2139 · X1. PC2 pp. 140–141, DA pp. 24–25. Debilitating Dichotomy `(3*(floor((@actor.level - 2)/2)))d6`, Waters of Creation `(floor(@actor.level/2))d6`, Psi Burst `(ceil(@actor.level/2)d4)`, Violent Unleash `ceil(@actor.level/2)d6`. Con livello 20 danno 27d6, 10d6, 10d4 e 10d6. B2108–09 non coprivano queste forme. `pf2eAnnotationParser` e `characterActions` mantengono il catalogo senza livello e il lettore dedicato degli impulsi.
- B2140 · X2. PC2 p. 138 e DA pp. 26, 28 e 29. Divine Aegis «but you haven't rolled yet», Oracular Warning «You are about to roll initiative», Foreseen Failure «all targets critically succeeded at their saving throws», Cranial Detonation «to 0 Hit Points with a spell», Dark Persona's Presence «You Unleash your Psyche». `printActions` separa il paragrafo dell'innesco prima di estrarlo dal testo localizzato. B2103 resta da verificare sui suoi casi, B2104–16 non chiudevano X2.

Altri lettori controllati: ricalcolo, caricamento con `prepareStoredCharacter`, riserva, repertorio, Dedizioni, privilegi automatici, requisiti, pannello Amp, schede di classe, Maledizione, Riposo, modificatori di abilità, TS e attacco, danno e cura in `buildSpellRollData`, azioni e righe di stampa. `oraclePsychicRolls` fornisce le spunte, `featSupplementRules`, `situationalDuration` e i due dizionari gestiscono il movimento. Scansione Onnidirezionale offre +1 di circostanza al personaggio contro il bersaglio mentre l'amp è aperto. Il giocatore gestisce gli alleati e la scelta del nemico.

Confronto con la base sui percorsi comuni, prima e dopo, con serializzazione e riapertura di schede nel formato precedente. Bardo, Psichico, Strega 20 → 1 → 20 per riserva, repertorio e requisiti. Guerriero con Dedizione da Bardo, Oracolo o Psichico 20 → 4 → 8 → 20 per gli slot. Oracolo, Psichico e Comandante 20 → 1 → 20 per le azioni. Nessuna aspettativa preesistente cambiata.

Secondo confronto diretto con `8bb9d9c3d`, tramite caricamento in memoria delle versioni Git dei moduli modificati in una prova Vitest temporanea. Schede precedenti Q12, Q14, Q21a, Q21c, Q21d, Q47, IA1, SS1 e tre varianti del Guerriero Q47 al 20° con Dedizione da Oracolo, Psichico o Bardo, incantesimi base, esperti e da maestro, senza scelte di mistero. Livello salvato → 1 → livello salvato, riapertura a ogni passaggio. Sui 33 stati coincidono riserva corrente e massima, incantesimi noti, slot della Dedizione e testi di azioni e stampa IT/EN. Per i requisiti confrontati Advanced Revelation, Conduit ed Expert Psychic Spellcasting, cambia solo Conduit sui tre Guerrieri al 20°, prima e dopo la discesa. Mancando la scelta del mistero, ora è escluso come richiesto da O2.

## Test visti rossi prima del fix

Primo ritocco, prima delle rispettive modifiche.

- `importCycles.test.ts` › has no import cycle outside importCycles.baseline.json, riprodotto localmente. Il registro CI mostrava anche il TypeError su `registerRequiredToggleResolver`, la baseline di `prerequisites.audit.test.ts` con cinque voci in eccesso e le due asserzioni di `lotto2jDettaglio.dom.test.tsx` sulle etichette precedenti.
- `oraclePsychic.test.ts` › O9 Forestall Curse in scheda e stampa, Momentary Respite nelle due lingue. `oraclePsychicRolls.test.ts` › Futuri Guerriero e Adepto allo stadio 4 con slug e ID, Scansione sulla seconda classe, O10 Tempesta con Nube Filata Blu.
- `OraclePsychic.dom.test.tsx` › P9 Mutamento Mentale IT/EN e Psi Development con slug e ID. Dopo aver corretto un `async` mancante nel test ho osservato le quattro asserzioni rosse sui menu assenti.

- `src/components/desktop/OraclePsychic.dom.test.tsx` › P1 amp delle sei menti, tiro e PF temporanei, O3 Dedizione e Fiamme, P2 talenti e slot, P5 Strain Mind, P6–8 mente, grado, amp e durata, O5–7 rivelazioni, domini e fonte.
- `src/utils/oraclePsychic.test.ts` › O1 riserva, O2 Conduit, O3 Fiamme e massimo della Dedizione, P4 quattro menti, O4 Accesso Divino, X1–2 azioni e stampa IT/EN. Le prove comparative delle altre classi sono controlli di stabilità. La riapertura delle quattro fixture è una verifica aggiunta dopo la loro creazione.
- `src/utils/oraclePsychicRolls.test.ts` › P3 Emotional Surge, Psychic Rapport e Whispers, Egida, Futuri Guerriero e Adepto, Saggio e Viandante, P1 Scansione.
- Giro di critica. Tremor ha perso la misura dell'area nel primo tentativo X1, poi è tornato verde con il lettore degli impulsi. Il Guerriero riceveva anche Foretell Harm dalla Dedizione, ora `oracleMysteryFeat` controlla la classe. Il filtro dei tiri per colpire degli impulsi richiedeva anche `everyAttackRoll`, verificato con i due formati degli ID.

## Comandi eseguiti

### Primo ritocco su 7e3646cc7

- Vitest con `--poolOptions.forks.maxForks=2 --no-cache`, un comando alla volta. `importCycles` 9 e `moduleInitOrder` 7 verdi, ripetuti dopo i seguiti. Verdi anche i file rilanciati singolarmente dal registro CI, 57 prove fra `choiceLabel`, `PersistentStrikeButtons`, `AllyOffersSection`, `supplementToggleNames`, `certificazione/contratti/equipaggia`, `OptionalModifierTicksMagical.dom`, `WeaponOptionsModalModes` e `spellSlotsRecalc`.
- `lotto2jDettaglio.dom` 31 verdi. Audit mirati `prerequisites` 7 e `featSlugOnly` 4 verdi. Per i requisiti O2 e P4 verificati prima di ridurre la baseline.
- 238 verdi nei tre file Oracolo/Psichico, `psychicBlasts`, `psychicAmps`, `printActions` e `oracleCurseEffects`. Traduzioni in `src/data/i18n/` 468 verdi in 27 file più le 2 prove di `index.test.ts` con la sua configurazione isolata. `certificazione/dati/etichette` 8 verdi, `certificazione/banco/piano` 298 verdi.
- Confronto diretto con il codice di `7e3646cc7` letto in memoria. Q12, Q14, Q21a, Q21c, Q21d, Q47, IA1, SS1, quattro schede in `oracle-psychic/` e tre varianti di Q47 con Dedizione da Oracolo, Bardo o Psichico al 20°. Riapertura al livello iniziale, al 1° e al livello iniziale ripristinato. In tutti i 45 stati coincidono riserva, repertorio, slot della Dedizione, requisiti di Advanced Revelation, Conduit, Emotional Surge e Expert Psychic Spellcasting, testi e costi delle azioni e righe di stampa IT ed EN.
- test:guardie: non lanciato per il vincolo alle prove mirate. Nessuna suite, build, tsc -b, audit intero o giro del banco.
- Diagnostica sintattica e semantica con API TypeScript e tsconfig del progetto su 19 file TS, TSX e JSON modificati, zero diagnostiche. Nessuna nuova fixture. Registro ricontato su 1.938 ID distinti, tutte le categorie tornano.
- `npm run check:delegato -- --base 7e3646cc7 --no-tsc --allow …` senza audit, due processi al massimo e cache disattivata per i figli Vitest. `ESITO: ROSSO (1 controlli falliti)`. Verdi gli 11 file di test vicini. Lint su 18 file, zero errori e nessun nuovo avviso.
- Unico controllo rosso, `qaFixtures.test.ts`. Rilancio separato con 3525 verdi, 33 saltati e 3 rossi. B2090, B2092 e B2093 della cartella `commander-thaumaturge` hanno ancora CRLF nel worktree, nonostante l'attributo aggiornato a `text eol=lf`. Verificato con `git ls-files --eol` e confronto con i tre file del commit `7e3646cc7`, identici una volta escluso il solo CR. Nessuna modifica alle vecchie fixture. CI remota non rilanciata.

### Primo lotto su 8bb9d9c3d

- Vitest mirato con due processi al massimo e `--no-cache`. Ultimo gruppo di nove file, 277 prove verdi. I tre file nuovi più `futureClassGrants`, `oracleSimpleFeats.featId`, `psychicAmpDamage`, `commanderBanco`, `oracleCurseEffects`, `printActions`. Verdi anche `psychicAmps`, `oracleChoices`, `oracleExtras` e `bugRegistryAreas`.
- `src/audit/featSlugOnly.audit.test.ts` con configurazione audit, 4 verdi. Diagnostica con API TypeScript e tsconfig del progetto, 34 file TS, TSX e JSON incluse le quattro fixture, nessun errore.
- test:guardie: non lanciato, solo prove mirate come richiesto. Nessuna suite completa, build, tsc -b, giro o audit esteso.
- `npm run check:delegato -- --base 8bb9d9c3d --no-tsc --allow …` senza audit, limite di due processi e cache disattivata per i figli Vitest. Lint sui 30 file, zero errori e due avvisi già presenti. Verdi i 36 file di test vicini.
- `ESITO: ROSSO (1 controlli falliti)`. Solo `qaFixtures.test.ts`, rilanciato separatamente, 3525 verdi, 33 saltati e 3 rossi sul confronto letterale alla riga 104. B2090, B2092 e B2093 in `scripts/qa/fixtures/commander-thaumaturge/` hanno LF nel commit e CRLF sul disco. `git ls-files --eol` indica `i/lf w/crlf attr/text=auto`. Confrontate tutte le righe delle tre differenze e i file con `git show 8bb9d9c3d:…`, coincidono togliendo il solo CR. La regola `-text` di `.gitattributes` copre solo i JSON in radice. Fixture preesistenti e attributi Git lasciati intatti.

## Checklist

1. Sì, rossi osservati per le correzioni, controlli di stabilità distinti sopra.
2. Sì, testi IT ed EN, compresi i promemoria.
3. Sì, nomi italiani e distanze in metri nelle nuove righe.
4. Sì, slug e ID Foundry nelle prove di maledizione e modificatori.
5. Sì, ritorno al livello iniziale e recupero delle scelte.
6. Sì, solo il movimento ha un interruttore e cambia la velocità.
7. N.a., inventario invariato.
8. No, prove DOM senza browser reale. Ricette sotto per le due larghezze.
9. Sì, rivelazioni distinte, bonus dello stesso tipo e alternative di Egida.
10. Sì, esiti e limiti distinti nel report.
11. Sì, fonti e casi limite sopra. Critici P7 verificati nel testo.
12. Sì, giro di critica su impulsi e privilegi della Dedizione.
13. N.a., nessuna estensione a un nuovo gruppo di talenti.
14. No, prove mirate e vicine, esclusi i controlli estesi.
15. Sì per i lettori elencati, restano le verifiche visive.
16. Sì, deduplica degli incantesimi e spunte distinte per tipo di tiro.

## Da ricontrollare nel browser

Importare separatamente i quattro JSON in `scripts/qa/fixtures/oracle-psychic/`. Ripetere a 1440 e 375 px in IT ed EN, riaprendo la scheda prima di ogni prova indipendente. I personaggi isolano meccaniche e non sono build complete. Verificare che testi, pulsanti e slot siano leggibili senza tagli.

1. `psichico.json` → Meccaniche di classe → Psichico → Amp. Senza psiche scatenata, al 20° il quarto trucchetto tira 10d10, il quinto mostra 20 PF temporanei. Al 5° ci sono tre righe, al 6° quattro con 3d10, al 10° cinque con 10 PF temporanei. In Mente controllare Grado 1–9. Al 20° scatenare la psiche e confrontare testo e contatore, entrambi 4 round.
2. Stessa scheda al 20°, scheda Amp. Spendere tre punti con l'amp standard, premendo ogni volta «Lancio fatto». A zero scegliere Barriera Inerziale nel menu del primo trucchetto, poi «Sforzo Mentale (PF)». Attesi amp alternativo attivo, resistenza fisica 12, 208 → 168 PF, nessun secondo uso immediato.
3. Per le altre menti cambiare la mente cosciente nella scelta di classe, al 20°. The Unbound Step quarto trucchetto 5d6, The Oscillating Wave quinto 16d6 e dettagli di critico su Ignition e Frostbite, The Distant Grasp nuova Spinta con Mantenere, The Tangible Dream spostamento e Durezza, The Infinite Eye amp standard della Scansione attivo e spunte +1 al Colpo e ai danni. Chiudendo l'amp spariscono. Con un posto di talento di 10° libero e filtro dei soli disponibili, Emotional Acceptance ammette Emotional Surge dei quattro talenti di mente, Precise Discipline ammette Impose Order.
4. `psichico.json` → tiro di Diplomazia, attivare Rapporto Psichico +1 e Impeto Emotivo +2, totale +3 senza altri bonus. Su Arcano compare solo il secondo, su Percezione solo il primo per Percepire Intenzioni. Chiudere senza selezionare e verificare la prova senza aumenti.
5. `dedizione-psichico.json` → Meccaniche di classe → Archetipo Psichico. Panoramica con sei talenti, terza scheda con uno slot per grado 1–8 e tre trucchetti compreso quello selezionato. In Talenti verificare Esperto al 12° e Maestro al 18°. Scendere al 4°, poi 8°, poi 20°, riaprendo ogni volta. Attesi 1, 3 e 8 gradi con un solo slot ciascuno.
6. `dedizione-oracolo.json` → Meccaniche di classe → Archetipo Oracolo. Solo Maledizione, valore 0/2. Premere «Usa Abilità Vincolata dalla Maledizione» due volte, verificare Fiamme e limite 2. Riposo → Rifocalizzare anche a riserva piena, calo a 1. Al 1° l'archetipo sparisce, al 6° ricompare. Nessun Foretell Harm gratuito.
7. `oracolo.json` → Oracolo → Panoramica e Talenti. Controllare Domini, fonte Divine Mysteries e 2 rivelazioni del mistero su 3. Incantesimi → Focalizzazione, riserva 3 con Soul Siphon, 2 al 15°, 3 tornando al 20°. Al 1° la panoramica indica 1 di 3. Al 20° cercare Conduit of Void and Vitality in un posto di classe libero con filtro dei soli disponibili. Verificare Palla di Fuoco di Angradd nello slot di Gifted Power di 9°.
8. `oracolo.json` → aprire un attacco e selezionare Sussurri di Debolezza +2. Sul TS Volontà commutare Egida Divina da +1 a −1, una sola alternativa attiva. In Maledizione portare il valore a 2 e poi 3. A ciascuno stadio provare Futuri Interferenti separatamente su Colpo (+1, danni +2 poi +6), Percezione (+1 poi +2), Guarire di 4° (+4 poi +7), pannello situazionale → movimento (7,5 → 10,5 poi 13,5 m). Spegnere dopo il movimento e verificare 7,5 m.
9. Azioni e anteprima di stampa al 20°. In `oracolo.json` verificare 27d6 per Debilitating Dichotomy e l'effetto di Egida separato dall'innesco. In `psichico.json` verificare 10d4 per Psi Burst, 10d6 per Violent Unleash e l'effetto separato per Foreseen Failure. Per gli altri casi X1/X2 usare la ricerca dei talenti di classe, aggiungere Waters of Creation al 20° e Oracular Warning all'Oracolo, Cranial Detonation e Dark Persona's Presence allo Psichico sostituendo i talenti negli slot compatibili. Attesi 10d6 per Waters e tre inneschi senza il corpo.

### Ricette del primo ritocco

Ripetere a 1440 e 375 px in IT ed EN. Iniziare da una copia pulita del JSON indicato, con la lingua impostata prima di aprire la finestra. Per cercare i talenti con il nome inglese passare a EN.

10. `oracolo.json` → Talenti → posto di classe 14 → Forestall Curse (Prevenire la Maledizione). In Azioni e anteprima di stampa attesa azione gratuita, risorsa giornaliera 1/1. Al 13° la riga sparisce, al 14° ritorna.
11. `psichico.json` → conservare Psi Burst e Violent Unleash, sostituire i talenti di 6°, 12° e 18° con Psi Strikes, Psi Catastrophe e Cranial Detonation. Scendere al 18°. Psichico → Scatenare la Psiche → Effetti Talenti. In ordine di riga 9d4, 1d6, 9d6, 18d6, 10d6. Scegliere mentale, verificare tratto e Volontà base, poi tirare e controllare il tipo nel titolo e il ritorno alla scelta iniziale. Psi Strikes resta senza TS. Cambiare mente in The Oscillating Wave e ripetere scegliendo fuoco e freddo, con Riflessi base salvo Psi Strikes.
12. `dedizione-psichico.json` → Meccaniche di classe → Archetipo Psichico → Incantesimi. La prima scelta è Mano Telecinetica. Il secondo menu offre Telekinetic Projectile e Telekinetic Rend. Selezionare il primo e poi il secondo, salvare, riaprire, scendere al 7° e risalire all'8° (livello di acquisizione nella fixture). Il menu e gli amp spariscono al 7° e tornano all'8° con la seconda scelta conservata. Potenziare Telekinetic Rend, verificare riserva 1 → 0, chiudere con «Lancio fatto» e usare Riposo → Rifocalizzare per tornare a 1.
13. `oracolo.json` → Maledizione → portare a 3 poi 4. In Percezione e Arcano attivare solo Futuri Interferenti, Adepto. Attesi +2 poi +1. I danni del Guerriero restano +6.
14. Aggiungere come talento bonus Respiro Momentaneo (Momentary Respite, 16°) a una scheda di 20°. Anteprima di stampa → Azioni. L'innesco termina dopo la perdita di PF da danno persistente. Frequenza e recupero di 8d8 restano nel corpo.
15. `dedizione-oracolo.json` → regole varianti → Classe Doppia → seconda classe Psichico → The Infinite Eye. Al 6° preparare l'amp di Scansione Onnidirezionale nella finestra della seconda classe. Senza chiudere l'amp, aprire un Colpo del Guerriero. Attese spunte +1 all'attacco e al danno contro il bersaglio. Al 5° o a variante spenta spariscono. Riprovare al 6°.
16. `oracolo.json` → scegliere Tempesta, attivare Spun Cloud (Blue) nella libreria effetti, portare la maledizione a 1. Difese con debolezza 2 e resistenza 5 all'elettricità. In Situazionali attivare Tempesta per un effetto sensibile al metallo. La resistenza sparisce, la debolezza resta. Spegnere e verificare il ritorno della resistenza, poi rimuovere la nube e controllare che scompaia la spunta.

### Ricetta del secondo ritocco

17. Aprire `scripts/qa/fixtures/oracle-psychic/psichico.json` al 20°. Come nella ricetta 11, sostituire i talenti di 6°, 12° e 18° con Psi Strikes, Psi Catastrophe e Cranial Detonation. Restare al 20°. A 1440×900 e a 375×812, in italiano e poi in inglese, aprire Meccaniche di classe → Psichico → Scatenare la Psiche → Effetti Talenti. Su ciascuna delle cinque righe verificare prima la scelta iniziale e poi mentale nel menu Mutamento Mentale (Mindshift). Il nome del talento, il menu, il danno e il pulsante «Tira danni» (Roll damage) devono essere leggibili per intero senza sovrapposizioni. Sul telefono nome, effetto e pulsante si dispongono uno sotto l’altro. Tornare alla scelta iniziale.

## Non verificato

Il controllo in Chromium riguarda solo la finestra dello Psichico nel secondo ritocco. Nessuna prova su carta. Il risultato del d4, il tipo di magia, il bersaglio e la finestra temporale delle spunte sono gestiti dal giocatore. O4 e O8 nei seguiti. Le schede riaperte sono fixture del repo ed esempi sintetici, senza dati utente.

## Decisioni richieste

Nessuna. Per Whispers of Weakness, Divine Aegis e Meddling Futures applicata l'eccezione del coordinatore alla decisione del 7 novembre.
