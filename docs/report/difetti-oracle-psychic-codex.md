# Oracolo e Psichico · difetti del banco

Ramo `claude/codex-difetti-oracle-psychic`, base `8bb9d9c3d`, nessun commit. Confronto con il rapporto di `claude/banco-commander-thaum-9f8d11`. DA indica Dark Archive Remastered, PC e PC2 i due Player Core.

## Esito

Chiusi i sei medi assegnati, i tre effetti richiesti dal coordinatore e dieci minori. O4 parziale e O8 aperto, motivi e rarissimi nei [seguiti](seguiti-in-attesa.md). O9, O10 e P9 sono aggiunte della revisione del banco fuori dall'elenco del brief. Nessun rilievo assegnato scartato come errato.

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

- `src/components/desktop/OraclePsychic.dom.test.tsx` › P1 amp delle sei menti, tiro e PF temporanei, O3 Dedizione e Fiamme, P2 talenti e slot, P5 Strain Mind, P6–8 mente, grado, amp e durata, O5–7 rivelazioni, domini e fonte.
- `src/utils/oraclePsychic.test.ts` › O1 riserva, O2 Conduit, O3 Fiamme e massimo della Dedizione, P4 quattro menti, O4 Accesso Divino, X1–2 azioni e stampa IT/EN. Le prove comparative delle altre classi sono controlli di stabilità. La riapertura delle quattro fixture è una verifica aggiunta dopo la loro creazione.
- `src/utils/oraclePsychicRolls.test.ts` › P3 Emotional Surge, Psychic Rapport e Whispers, Egida, Futuri Guerriero e Adepto, Saggio e Viandante, P1 Scansione.
- Giro di critica. Tremor ha perso la misura dell'area nel primo tentativo X1, poi è tornato verde con il lettore degli impulsi. Il Guerriero riceveva anche Foretell Harm dalla Dedizione, ora `oracleMysteryFeat` controlla la classe. Il filtro dei tiri per colpire degli impulsi richiedeva anche `everyAttackRoll`, verificato con i due formati degli ID.

## Comandi eseguiti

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

## Non verificato

Nessuna prova nel browser reale o su carta. I test DOM non misurano il layout. Nessun CSS modificato. Il risultato del d4, il tipo di magia, il bersaglio e la finestra temporale delle spunte sono gestiti dal giocatore. O4 e O8 nei seguiti. Le schede riaperte sono fixture del repo ed esempi sintetici, senza dati utente.

## Decisioni richieste

Nessuna. Per Whispers of Weakness, Divine Aegis e Meddling Futures applicata l'eccezione del coordinatore alla decisione del 7 novembre.
