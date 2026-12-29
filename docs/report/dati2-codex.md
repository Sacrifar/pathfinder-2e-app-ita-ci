# Secondo lotto del catalogo

## Esito

Ramo `claude/codex-dati47`, lotto da `c8c2d684c` a `ccec03ee8`. Correzioni della revisione locali, senza ulteriori commit né push. Coperti A–F. Il Colpo Mistico del brief è `Eldritch Shot`, chiamato Colpo Arcano nell’interfaccia. Ho mantenuto il nome esistente.

## File e comportamento

### A · B1660

`magusSpellstrikeStrike` e `eldritchShotStrike` preparano la spunta per il tiro dell'arma e una voce separata per ogni altro tiro. La spunta senza dadi diretti spende comunque la risorsa. I pulsanti restano disponibili nella finestra dopo la spesa. Le righe di selezione non dicono più che si applica solo l'effetto. `situationalEffects`, `persistentStrikeRolls` e `PersistentStrikeButtons` conservano gli esiti e le note di `getSpellPersistentRolls`.

- Spellstrike, Impossible Magic pp. 11–12, «use your Strike's results» e «rolls its saving throw normally». Eldritch Shot, Player Core 2 riga 12061, «using your attack roll result». Player Core p. 292 e Player Core 2 righe 17191–92, il critico lascia invariato lo spargimento. Il triplo è la variante del tavolo.
- Dehydrate, Rage of Elements 8264, «1d6 persistent fire damage», al 3° 4d6 a parte. Teeth to Terror, #181 assente, «depending on its Will save», 4d4 e 2d4 distinti al 5°. Nessun ×2 o ×3 del Colpo sui TS.
- Acid Splash, Core Rulebook assente, «plus 1 splash acid damage», «On a critical success», al 5° 3d6 diretti, 2 da spargimento e 3 persistenti sul critico. Exploding Earth, Rage of Elements 6578, «but not the splash damage», al 4° 6d6 e 2d6 distinti. Sticky Fire, Battlecry! 6213, «1d8 persistent fire damage on a hit», al 4° 2d8 e 2d8 distinti.
- Acid Arrow, Core Rulebook assente, «double the initial damage, but not the persistent damage». Il danno iniziale conserva critico e triplo. Il persistente ha il solo pulsante base e una nota bilingue.
- Shocking Grasp, «double the initial damage, but not the persistent damage», Core Rulebook assente. Stessa nota con il vincolo del bersaglio metallico. Comet Charge, «4d6 persistent acid damage», «the target takes double damage», Impossible Magic pp. 128–129. I pulsanti su colpo a segno mantengono la nota che li limita alla cometa acida. Il danno diretto delle modalità rimane nel censimento D.

Altri lettori controllati: `weaponOptionalModifiers`, `OptionalModifierTicks`, `armedStrikeDamage`, `SpellstrikeRow`, `EldritchShotRow`, finestra comune `GlobalDiceDisplay` e registro.

### B · B1645 e B1661

Elemental Annihilation Wave, «damage increases by 3d6 bludgeoning and 1d6 fire». Seguita la verifica di Archives of Nethys comunicata nel brief, che risolve la divergenza con Secrets of Magic p. 102. In `fixKnownSpellHeightening` l’ordine dei parziali caricati è fuoco, contundente. Il banco ricava gli aumenti dal testo e li associa per tipo. Una seconda causa era nel tiro. La prima etichetta di tipo troncava la formula, perfino al rango base. Corretto `parseDiceFormula`.

| Rango | Contundente | Fuoco | Totale con 4 su ogni d6 |
|---|---|---|---|
| 3–4 | 3d6 | 1d6 | 16 |
| 5–6 | 6d6 | 2d6 | 32 |
| 7–8 | 9d6 | 3d6 | 48 |
| 9–10 | 12d6 | 4d6 | 64 |

Altri lettori controllati: `getHeightenedSpellData`, `getDisplayedSpellDamage`, `GlobalDiceDisplay`, `useDiceRoller` e `applyThrowResult`. Il test DOM preme il pulsante a tutti e otto i ranghi. Una prova con i risultati simulati di DiceBox verifica anche la somma di quattro d6 in due gruppi.

### C · B1662 e B1663

Player Core p. 297, aumenti cumulativi a intervalli dal rango base. Verificate le descrizioni intere. Il banco `danniTesto.test.ts` confronta più di 90 voci e oltre 400 combinazioni di incantesimo e rango con i tag grezzi. Nessun altro caso uguale emerso nel perimetro del controllo. Rimangono le eccezioni motivate Ideal Mimicry ed Elemental Confluence.

| Incantesimo | Passaggio del JSON e fonte | Risultato in finestra |
|---|---|---|
| Illusory Creature | «Strikes increases by 1d4», Player Core righe 25929–25953 | 6d4 al 5° |
| Elemental Breath | «choose which damage type increases for each rank», Rage of Elements 15628–15675 | +1d10 totale a rango. Per acqua e legno al 7° si sceglie fra 5+3, 4+4 e 3+5 dadi |
| Psychic Outburst | «damage increases by 1d10», Impossible Magic p. 158 | 7d10 o 9d10 al 6° |
| Life’s Flowing River | «mental damage increases by 1d6». Manca il TXT di Season of Ghosts. Riscontro supplementare della base su [PF2e FYI](https://pf2e.fyi/spell/lifes-flowing-river) | 4d6 al 4°, 5d6 al 5° |
| Forceful Hand | «7d8[force]», Secrets of Magic p. 107 | Punch dall’8°, resta al 9° insieme a Crush da 6d8 |
| Fungal Hyphae | «Heightened (4th)», «3d8[bludgeoning]», Divine Mysteries p. 257 | Nessun dado al 3°, 3d8 dal 4° |
| Concealment’s Curtain | «Heightened (8th)», «6d6[mental]», Impossible Magic p. 191 | Nessun dado al 7°, 6d6 dall’8° |

Altri lettori controllati: `SPELL_DESCRIPTION_DAMAGE_HEIGHTENING`, `tagsAtRank`, `spellDescriptionRolls`, `getSpellTextRolls` e finestra comune. Se il testo base è privo di dadi, le nuove azioni dei ranghi raggiunti si aggiungono. Le sostituzioni di tag già presenti alla base mantengono il comportamento precedente.

### D · B1664

Rusting Grasp prima mostrava solo i due persistenti. La descrizione riporta «The grasp deals 8d6 damage» e «Increase the initial damage to creatures or hazards by 2d6». Manca il TXT di Advanced Player’s Guide. Riscontro dei bersagli anche su [Narrative Nexus](https://www.narrative.sh/compendium/pf2e/spell/rusting-grasp). In `getSpellTextRolls` ci sono ora quattro tiri distinti. Il bersaglio indicato come «Creatura o pericolo» subisce 8d6 al 4° e 12d6 al 6°, l’oggetto subisce 2d6 fissi. I persistenti su fallimento restano rispettivamente 2d6 e 1d6. Ogni pulsante e il relativo titolo indicano il bersaglio in entrambe le lingue. La scelta del bersaglio e l’esito del TS spettano al giocatore.

#### Altre voci da esaminare

Censimento temporaneo nel banco, poi rimosso. Per ogni incantesimo caricato senza `spell.damage` e senza risultati di `getSpellTextRolls` al rango base ho cercato nel testo inglese prima di Heightened una formula NdM entro 55 caratteri prima o 40 dopo «damage». **101 candidati**, oltre la soglia del brief. Nessun intervento sui danni in prosa di queste voci. Il numero indica i casi da esaminare. Include bonus, danni di forme e capacità che possono avere comandi dedicati. Non intercetta cifre scritte interamente in lettere né una parte mancante fra altri tiri già presenti.

- Da verificare per primi per i danni a un bersaglio o a un’area (29) — Spirit Object, Telekinetic Rend, Unravel Knowledge, Unsettling Perspective, Phantasmal Custodians, Rune Trap, Sacred Beasts, Threefold Limb, Avenging Wildwood, Blazing Bolt, Flame Wisp, Iron Gut, One with Plants, Umbral Extraction, Cup of Dust, One with Stone, Soul Cutter, Unseasonable Squall, Cinder Swarm, Phantasmal Protagonist, Reflective Scales, Plasma Whirl, Ravening Maw, Bound in Death, Control Sand, Ethereal Jaunt, Puppet Strings, Storm of Vengeance, Upheaval.
- Forme, trasformazioni, attacchi concessi e simili (37) — Animal Feature, Augmented Body, Clinging Shadows Stance, Devouring Dark Form, Qi Form, Shifting Form, Untamed Shift, Wild Winds Stance, The Everfull Moon, Ocean's Roar, Wooden Fists, Avatar, Element Embodied, Nature Incarnate, Primal Herd, Animal Form, Claws of the Otter, Insect Form, Ooze Form, Aerial Form, Dinosaur Form, Elephant Form, Fey Form, Aberrant Form, Elemental Form, Moon Frenzy, Plant Form, Daemon Form, Demon Form, Devil Form, Dragon Form, Mantle of Heaven's Slopes, Sacred Form, Angel Form, Cosmic Form, Ferrous Form, Monstrosity Form.
- Altri casi, inclusi danni aggiuntivi, condizionati o già gestiti separatamente (35) — Ki Cutting Sight, Living Graveyard, Perfected Thrall, Recurring Nightmare, Thrall Charge, Over the Coals, Precious Gleam, Primal Summons, Serrate, Sun's Fury, Victory Cry, Weapon Surge, Anima Invocation (Modified), Conductive Weapon, Infuse Vitality, Clawsong, Extract Poison, Funeral Flames, Steel Fortifications, Blister Bomb, Bone Flense, Envenom Companion, Organsight, Pyrotechnics, Reblooded, Elemental Gift, Fulminating Impact, Radiant Heart of Devotion, Blink Charge, Flame Dancer, Elemental Confluence, Gray Shadow, Spellwrack, Comet Charge, Musical Shift.

### E · B1665–B1675

I riferimenti numerici senza pagina indicano le righe dei TXT. I cambi ai nomi di condizioni, gradi e capacità riguardano il testo.

- Area Armor, «master in the armor», Battlecry! 2649. Virtuosic Performer, «master in Performance», Player Core 20423. Armored Stealth, «master in Stealth», Player Core 2 13637. Fiddle of the Maestro, «master in Performance», Treasure Vault Remastered 9429. Grado maestro in tutte e quattro.
- Occultato — Elemental Instinct, «Concealed against ranged attacks», Rage of Elements 3876. Storm Born, «Concealed by weather», Player Core 10102. Fade Into Daydreams, «become Concealed», e Homing Beacon, «instead merely Concealed», Dark Archive Remastered 960–962 e 1628.
- Privo di Sensi — Unleash Psyche, «Unconscious», Dark Archive Remastered 638. Healer of the World, «willing or Unconscious», War of Immortals 1534. Anche il suggerimento per sospendere l’aura segue il glossario.
- Impreparato — Knave’s Standard nei tre gradi, «Off-Guard target», Battlecry! 9718. Combattimento acquatico, «off-guard unless you have a swim Speed», Player Core 33583. Phase Bolt, «Off-Guard against the attack», Dark Archive Remastered 1496. Exemplary Finisher dello schermidore, Player Core 2 9903.
- Bestia Immortale, «you stabilize immediately», Howl of the Wild 5438–5439. Il riepilogo EN e IT indicava 1 PF. Ora spiega la stabilizzazione a 0 PF, Morente e Ferito quando il danno non proviene dall’argento.
- Colpo Reattivo — Water to Water, «such as Reactive Strike», Tian Xia Character Guide 4043. Bullet Dancer Burn, Guns & Gears Remastered 9169. Pupil’s Guard, «Stride or manipulate action», Battlecry! 4121. Uniformate anche le diciture del Guerriero.
- Attacco Furtivo — Analyze Weakness e Twist the Knife, «sneak attack damage», Player Core 13396 e 13485–13488.
- Nymph — il JSON cita «Bonded Item» in `system.items`, senza la regola nella descrizione né una voce risolvibile. Feybound p. 75. Il loader elimina solo quel collegamento e il testo di stirpe EN e IT spiega il frammento, la perdita, la condizione e il rituale di 24 ore.
- Artigianato — Herbalist Dedication, «Crafting», Player Core 2 12271. Trucchetto — Invocation of Praise, «apparition cantrip», War of Immortals 629–634.
- Rifocalizzare — Three Pecks of Dew, «when you Refocus», Tian Xia Character Guide 8341. Unsettling Perspective, «you Refocus», Impossible Magic 13518.

Altri lettori controllati: `transformAncestry`, `ancestryGrantedFeatureNames`, `getAncestryById`, `ancestryDescriptionsIt`, dizionari dei pacchetti, testi dei modali, regole situazionali e censimenti EN/IT.

### F · B1676–B1691

Riviste le frasi nelle etichette dell’app e in 83 descrizioni dei quattro pacchetti (2 azioni, 18 oggetti, 56 talenti e 7 incantesimi). Tra le correzioni figurano «di circostanza», Dedizione, Furia, prova semplice, tiro per colpire, incantesimo di focalizzazione, compagno animale, attacchi senz’armi, Avanzare, emanazione e i tipi tagliente, sanguinamento e vitalità. Ripristinati gli accenti in Bloodbane e riscritta la rotazione in Serrating. Etichette dei collegamenti allineate per Ongoing Strategy ed Establish Nexus. Mighty Wings conserva il richiamo originale agli effetti di Artigli di Drago. Temporal Ward e Fan Buckler erano già corretti, tolte solo le registrazioni superate.

Altri lettori controllati: `localizeSpellDamage`, riga di Spruzzo Acido, titolo del pulsante di spargimento, `leggiDanno` nel banco. In italiano si legge «2 acido da spargimento». Il confronto continua a controllare tipo e categoria separatamente.

### Revisione di ccec03ee8 · B1692–B1696

`splitSpellRolls` in `diceFormula.ts` separa i tipi diretti da persistente e spargimento. Il parser somma i primi e sa tirare ogni altra parte da sola. Player Core p. 445, il persistente si tira alla fine del turno. Player Core 2, righe 17191–17192, lo spargimento si applica al bersaglio insieme al danno iniziale prima di resistenze e debolezze. La finestra lo offre a parte, senza moltiplicatori, anche per poterlo applicare a chi è vicino.

`spellWindowRolls` separa e deduplica i tiri dal testo. `planSpellDamage` applica la stessa regola a titolo e lancio. La finestra conserva le alternative dopo ogni clic. Verifiche ai ranghi 8°, 9° e 10°, con 4 su ciascun d6.

| Incantesimo | Fonte e passaggio del JSON | Totale immediato | Tiro a parte |
|---|---|---|---|
| Fumarola Arcobaleno | Rage of Elements 8432–8433, «50 fire plus 2d6 persistent fire» | 50 condiviso da rosso e arancione | 2d6 del rosso |
| Evoca Araldo Elementale | Rage of Elements 15735–15738, «3d6[persistent,fire]» | 40 all’arrivo o 24 alla partenza | 3d6 di fuoco, un solo pulsante |
| Schiera Sacra | Battlecry! 6039, «4d6[slashing],2d6[persistent,fire]» | 16 | 2d6 di fuoco |

Mighty Wings usa «the effects of» e «Dragon Claws» benché il collegamento punti a Flurry of Claws. Ripristinato il testo e registrata l’eccezione per il solo talento. Per R7 il guasto del pugnale lanciato trasforma il d4 extra in d6 e quello del fisso porta la somma a −1. Le vecchie formule, valide, sono ora esempi positivi del parser. Nessuna modifica alle asserzioni di `spellModificationNumbers.test.ts` o a `nomiIncantesimiNelleDescrizioni.test.ts`.

Altri lettori controllati: `buildSpellRollData`, `getSpellTextRollFormulas`, `GlobalDiceDisplay`, `PersistentStrikeButtons`, `parseDiceFormula`, `applyThrowResult` e `verificaDannoColpo`. I cinque rilievi rinviati sono in [Seguiti in attesa](seguiti-in-attesa.md).

## Test visti rossi prima del fix

Nella revisione ho riprodotto i tre rossi CI, incluso il 2 persistente sommato al totale di Palla di Fuoco ed entrambi i guasti non rilevati da R7. Rosse anche le nuove prove del parser e dei due Colpi. Dopo aver corretto l’ambito di una funzione di prova, 17 rossi DOM sui tre incantesimi con persistente misto, sui bersagli di Presa Arrugginente e sui moltiplicatori e le note dei due attacchi. La singola prova di Presa Folgorante dalla finestra dell’incantesimo era già verde, il difetto si riproduceva sul Colpo.

Sei rossi in `magusSpellstrikeStrike.test.ts` (Disidratare e quattro formule al grado del Colpo) ed `eldritchShotStrike.test.ts` (Acid Arrow). La seconda parte su Exploding Earth nell'arco era dopo la prima asserzione rossa.

- `GlobalDiceDisplay.tiriDalTesto.dom.test.tsx` ha dato 18 rossi per B–D. Onda di Annientamento Elementale falliva dal 3° al 10°, i primi due ranghi per il totale (4 invece di 16). Rossi anche Illusory Creature e Life’s Flowing River al 5°, Psychic Outburst al 6°, Elemental Breath al 7°, Forceful Hand al 7° e all’8°, Fungal Hyphae al 3°, Concealment’s Curtain al 7° e Rusting Grasp al 4° e al 6°. Le soglie già giuste sono controlli di regressione.
- `collegamenti.test.ts` ha fallito sulla Ninfa. `danni.test.ts` e la prova DOM di Acid Splash hanno fallito sull’ordine italiano dello spargimento. `etichette.test.ts` ha segnalato Temporal Ward e Fan Buckler già a posto. Per gli altri testi il banco registrava le difformità e perciò passava con i difetti dichiarati. Non ho visto un rosso individuale per ogni testo. Tolte le registrazioni dei difetti risolti.
- Le prove aggiuntive in `GlobalDiceDisplay.tipiDadi.dom.test.tsx` e `rollFrom3DResults.test.ts` sono nate durante la revisione, dopo il fix. Verificano la spesa seguita dal tiro del persistente nella stessa finestra e il ricalcolo dopo l’animazione dei dadi.
- Secondo giro su A, `magusSpellstrikeStrike.test.ts` ha mostrato il solo pulsante base per il persistente su un colpo a segno di Comet Charge. La parte su Shocking Grasp seguiva la prima asserzione rossa. Nello stesso giro, il clic sul tiro misto di Elemental Breath ha dato il totale atteso di 48 già dopo la correzione B1661.

## Comandi eseguiti

`node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` seguito dai file pertinenti. Dopo A, 8 file e 78 prove verdi in 61,28 s.

- Dopo B–D, 174 prove verdi in 7 file (59,06 s), compreso il censimento temporaneo.
- Giro integrato di 53 file in 162,19 s. Verdi 705 prove su 706. Ripristinare l’accento in Serrating faceva coincidere la rotazione delle schegge con la statistica Velocità. Riformulata la frase senza toccare l’eccezione. Ripetuti banco dati, finestra del Colpo e dadi 3D con le due prove aggiuntive, 105 su 105 in 85,57 s.
- Primo `npm run check:delegato -- --base HEAD --allow …` senza audit, sui 57 file. Verde, TypeScript senza errori, ESLint senza errori o nuovi avvisi su 50 file (cinque avvisi sulla base), fixture QA e 38 file di test verdi. Come nel primo lotto ho limitato i fork a due tramite `NODE_OPTIONS`, disattivato la cache di Vitest e diretto la cache di TypeScript nello scratchpad. Manca `fast-check` nel worktree. TypeScript ha letto le dichiarazioni della stessa versione del lockfile (5.0.1, pure-rand 8.4.2) da `doppio-1-codex` in sola lettura. Nessuna installazione o modifica agli script del progetto.
- Dopo il secondo giro su A, 467 prove verdi in 21 file in 109,54 s. Inclusi Colpi, pulsanti e registro dei persistenti, finestra dei tiri dal testo, critici, lettori degli incantesimi, effetti del cambio di classe sulle preparazioni, schede delle creature e aree del registro bug.
- `test:guardie` non eseguito. Accesso negato al conteggio preventivo dei processi via CIM. Richiesta di autorizzazione fallita. Nessuna PR prevista.

- Secondo `npm run check:delegato -- --base HEAD --allow …` senza audit sullo stato del primo intervento, **ESITO: VERDE**. Tutti i 57 file nell’area, zero errori TypeScript e ESLint, nessun nuovo avviso, fixture QA e 38 file di test verdi. `git diff --check` pulito. Rimossi dallo scratchpad configurazione, script e cache TypeScript di questo lotto. Verificate invariate le cache preesistenti di Vitest e TypeScript nel worktree.

### Controlli della revisione

- Vitest con gli stessi limiti, un solo comando alla volta. Dopo i rossi, 821 prove verdi in 52 file in 120,15 s. Compresi `spellModificationNumbers.test.ts`, `nomiIncantesimiNelleDescrizioni.test.ts`, `situazioni.test.ts`, `scheda.test.ts`, l’intera cartella `src/certificazione/dati`, i dadi, i Colpi, le traduzioni e i censimenti. Nessun `*.cert.test.ts`.
- Verificato il diff delle prove. Per Palla di Fuoco cambia solo il nome del test e il file dei nomi degli incantesimi resta intatto. Confermate 83 descrizioni italiane modificate rispetto a `c8c2d684c`.

- `npm run check:delegato -- --base HEAD --allow …` sui 27 file della revisione senza audit, **ESITO: VERDE**. TypeScript senza errori, ESLint senza errori né avvisi nuovi su 22 file (tre avvisi già presenti), fixture QA e 43 file di test verdi. Stessa configurazione temporanea del primo intervento per il limite di due fork e le dichiarazioni di `fast-check`. Anche le due prove di `bugRegistryAreas.test.ts` sono verdi. Rimossi i tre file temporanei della revisione, compresa la cache di TypeScript.

## Checklist

1. Rosso prima del fix — parziale. Dettagli nella sezione dedicata.
2. EN e IT — sì. Dati di gioco e note bilingui, prove DOM in italiano.
3. Nomi inglesi — sì. Censimenti del catalogo, titoli e collegamenti.
4. Slug e ID — n.a. Nessun rilevatore di talenti aggiunto.
5. Livello — sì. Rango base, intervalli, soglie e ranghi successivi.
6. Situazionali — sì. Spunta che spende e pulsanti che tirano. Nessuna voce inerte aggiunta.
7. Inventario — n.a. Nessun dato calcolato salvato.
8. Desktop e mobile — parziale. Finestra condivisa, da ricontrollare nel browser.
9. Doppioni — sì. Verificati i parziali diretti, il persistente condizionale e i tiri separati.
10. Conteggi — sì. I giri si sovrappongono.
11. Manuali — parziale. Fonti e lacune indicate per voce.
12. Critica — sì. Spesa, tiro successivo nella stessa finestra, dado 3D, formule miste e accenti.
13. Estensioni — sì. Stesso trattamento delle due classi di Colpo, nessuna correzione automatica del censimento D.
14. Area — mirata. Banco dati, danni, Colpi, finestra, traduzioni e censimenti.
15. Lettori — sì. Elencati per gruppo.
16. Collisioni — sì. ID derivato dalla spunta e dall’indice del tiro, anche con due selezioni. Nessuna chiave di persistenza nuova.

## Da ricontrollare nel browser

Ripetere a 1440 e 375 px in italiano e in inglese. Nessun CSS toccato.

- Armi, `Q22p-magus-laughing-shadow-L5.json`. Preparare Disidratare al 3°, selezionarlo per Colpo Magico, spuntarlo e premere Triplo. Verificare che spariscano carica e slot, che il pulsante da 4d6 resti utilizzabile senza seconda spesa e che riaprendo il Colpo scarico non sia proposta una nuova spesa.
- Armi, `Q35-guerriero-arciere-eldritch-L12.json`. Selezionare per Colpo Arcano un attacco con spargimento e poi Freccia Acida. Verificare leggibilità, cambio di fonte, assenza di duplicati, nota sul critico e registro.
- Incantesimi, dettaglio e finestra dadi. Provare Elemental Annihilation Wave al 5°, Elemental Breath al 7° e Rusting Grasp al 6°. Verificare i titoli, le alternative e i totali della tabella. Su Spruzzo Acido al 5° leggere «2 acido da spargimento».
- Riaprire le tre magie della tabella di revisione. Controllare i tiri persistenti e la leggibilità dei bersagli su Presa Arrugginente. Con Freccia Acida e Presa Folgorante verificare che solo il danno iniziale abbia critico e triplo.
- Stirpe, Ninfa. Aprire il testo dell’oggetto legato e verificare che non appaia un collegamento vuoto.
- Sfoglia, talenti e oggetti. Verificare il grado di Armored Stealth e Fiddle of the Maestro, i due collegamenti corretti, l’eccezione di Mighty Wings e gli accenti nel dettaglio delle rune.
- Modali di Guerriero, Guardiano, Investigatore, Psichico e Licantropo, regole varianti, pannello situazionale e aiuti di classe. Controllare nomi e accordi italiani, soprattutto le frasi più lunghe su Bestia Immortale e sui bonus di circostanza.

## Non verificato

Nessuna sessione nel browser, suite completa, build, CI o audit. Nessuna verifica puntuale di tutti i candidati del censimento D. Per Life’s Flowing River e Rusting Grasp ho usato le descrizioni intere e i riscontri indicati, senza poter confrontare la voce con il TXT specifico. Per A mancano anche Core Rulebook e il volume #181.

## Decisioni richieste

Nessuna. La revisione chiarisce che il divieto esplicito di raddoppiare il persistente di Freccia Acida e Presa Folgorante esclude anche il pulsante triplo.

## Candidato strumento

Estendere il banco ai danni in prosa e ai comandi di tiro in linea, anche in presenza di altri tag. Distinguere prima i bersagli, i bonus alle armi e le forme con Colpi propri. Rusting Grasp era invisibile a una ricerca limitata agli incantesimi privi di qualsiasi pulsante.
