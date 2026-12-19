# Effetti L-E5: criterio della libreria esteso alle fonti non comuni/rare

Branch `claude/effetti-LE5` (da `origin/lavoro/effetti-stampa-forme`). Esito: **164 voci nuove** nella libreria (da 162 a 326), test verdi, `tsc -b` pulito, `audit:effects` rosso solo per Benediction (noto).

## Punto 1: dove sta il criterio e cosa è cambiato

- Il criterio «solo comuni» non è codice: è la scelta manuale delle voci in `src/data/effect-library.json` (elenco `{category, path}`) più il commento di testa di `effectLibrary.ts` (ora aggiornato). `effectSuggestions.ts` non guarda la rarità: suggerisce un effetto solo se il PG possiede la fonte (incantesimo noto/preparato/innato/focus, oggetto in inventario con quantità > 0, talento). Quindi estendere il criterio = aggiungere le voci; la regola «solo se posseduta» c'era già e vale anche per le nuove.
- Candidate: le 233 voci classe B «fonte non comune» con chiavi supportate del CSV `docs/audit/copertura-effetti/copertura-effetti.csv` (spell 97, talenti 41, oggetti 95).
- Prove (`effectSuggestions.test.ts`, test nuovo «L-E5»): incantesimi non comuni/rari (Thermal Stasis uncommon, Bathe in Blood rare), oggetti (Clandestine Cloak uncommon, Storm Chair rare; con quantità 0 niente), talento (Living for the Applause uncommon) sono suggeriti al PG che ha la fonte e NON a un PG senza fonte né a uno con un'altra fonte. Il test controlla anche che la rarità sia davvero non comune. Voci comuni invariate.
- Test «covers the library» aggiornato: `{spell: 65, item: 61, feat: 26}` → `{spell: 133, item: 124, feat: 59}` (+68, +63, +33 = 164). Non mappate invariate (le stesse 10). Test «has 60 to 250 entries» → tetto 400.

## Punto 2: esclusioni (233 → 164)

Procedura: aggiunte tutte le candidate, lanciati i test «nessuna voce inerte» e «fonte mappata», l'audit del loader (ratchet regole ignorate) e letto il testo delle descrizioni. Escluse 69:

| Motivo | N | Voci |
|---|---|---|
| Rarità unique | 7 | Hyldarf's Fang, Proclaim Resilience, Raise Jar, Shadowpiercer, Strength Through Pain, Taljjae's Mask (The General / The Hero) |
| Inerti (accese non cambiano la scheda: predicati/selettori che l'app non risolve) | 20 | Ancestral Memories, Beseech the Sphinx, Boost Eidolon, Charming Push, Conquering Soldiers (Depart), Fortify Summoning, Personal Runewell, Spectral Advance, Sweet Dream, Touch of the Void, Exalted Reaction (Desecrator), Harrow Omen, Helt's Spelldance, Protective Pose, Fane's Fourberie, Arcane Standard, Horned Lion Amulet, Impenetrable Scale, Life-Boosting Oil, South Wind's Scorch Song (Damage) |
| Senza fonte riconoscibile (non verrebbero mai suggerite) | 5 | Angelic Halo (fonte = aura), Wings of the Valkyrie e (Heightened) («Granted by» in testo semplice, senza @UUID), Distant Traveler (fonte = background), Sarkorian God-Caller Garb (effetto sulla creatura evocata) |
| Regola ignorata dal loader (selettore non supportato; alzerebbe il ratchet di `loader.fidelity`) | 6 | Big Debut (`cha-based`), Capital Dividend e Healer's Blessing (`healing-received`), Golden Legion Epaulet, Ivory Baton, South Wind's Scorch Song (Speed Boost) |
| Ricadono su un'altra creatura (bersaglio/nemico/famiglio), non sul PG che possiede la fonte | 31 | Elemental Betrayal, Entropic Wheel, Faerie Dust (fallimento e fallimento critico), Sting of the Sea, Stumbling Curse, Take its Course (Hinder), Vindicator's Mark, Aura of Despair, Arboreal's Revenge (penalità), Sulfur Bomb, Phase Familiar, Deadweight Snare ×2, Glittering Snare ×3, Grasping/Hobbling/Static Snare, Stonethroat Ammunition, Catch Pole, Incendiary Ashes ×2, Clinging Ice, Tempest Touch, Silkspinner's Shield (Animated Strike), Drake Rifle (Cold), Pact Broker, Chatterer of Follies, Wand of Fey Flames |

Nessun doppione con toggle/gestori di classe: le voci con gestore erano già classe A del censimento (fuori dalle 233). Controllo a campione (grep di nome in `src/utils`, `src/data`, `src/components`) su Aeon Stone, Blast Boots, Energy Robe, Cloud Buns, Malleable Mixture, Impossible Cake, Life-Boosting Oil, Wings, Tempest Form, Elemental Motion, Pale Horse, Overwatch: nessun toggle esistente (Aeon Stone compare solo come oggetto che concede incantesimi). Valiant Anthem sta anche nel catalogo alleati (come Courageous Anthem, già in libreria): resta, per il PG stesso.

Conteggio finale delle 164: incantesimi 68, oggetti 63, talenti 33.

## Decisioni / da vedere (Coord-A)

1. **Nomi italiani mancanti (21 voci)**: effetti con nome proprio senza traduzione dell'incantesimo/oggetto, mostrati in inglese: Hyperfocus, Ascended Celestial Nimbus, High-Speed Regeneration Speed Boost, Monarch Wings, Overwatch Field, Terrain Attunement (Gravelands), You're an Embarrassment, Aeon Stone Resonance (Amplifying) e (Pearly White Spindle), Bolstering Croak, Defense of Liberty, Euryale (Curse) Card, Hand Chords, Iron Wine Weakness, Overconfident Facade, Rainbow Vinegar Weakness, Rally the Troops, Ride Them Down!, Rolling Flight, Throne Card, Watery Form. Non ho inventato terminologia: servono voci in `NAME_IT_OVERRIDES` (`effectLibrary.ts`) decise da te/dall'utente.
2. **Criterio «solo effetti sul PG»**: le 31 escluse come «altra creatura» sono una mia lettura delle descrizioni; se l'utente vuole poterle applicare quando il PG ne è la vittima (debuff subiti, già indicato come C prio 3 nel REPORT §6) si reintroducono con una lista diversa.
3. **Seguiti**: (a) fonte in testo semplice «Granted by <nome>» (Wings of the Valkyrie) e fonte-background (Distant Traveler) per `parseSources`/`effectSuggestions`; (b) selettori `healing-received` e `cha-based` non supportati (Capital Dividend, Healer's Blessing, Big Debut); (c) le 20 inerti sono candidate a un lotto L-E6/L-E7/L-E9 (predicati, AdjustModifier, `@item.origin.level`).
4. Fuori area per --allow: ho toccato `src/data/effectLibrary.ts` solo nel commento di testa (criterio); aggiunto all'elenco `--allow`.

## Verifiche

- `npx vitest run src/utils/activeEffects.test.ts src/utils/effectSuggestions.test.ts` verde (111 test); anche `sourceNameLabel`, `auraJunctionEffects`, `allyBuffCatalogL7b/c` verdi sul primo giro con 226 voci (prima di togliere le 62).
- `npx tsc -b` pulito; eslint sui due test pulito.
- `npm run audit:effects`: un solo rosso, ratchet «effects/Benediction 0 → 1» (noto, già prima di L-E5).
- Non lanciata la suite completa (spetta al coordinatore).

## Da ricontrollare nel browser

- Scheda di un PG con un incantesimo non comune noto (es. Thermal Stasis) o un oggetto non comune in inventario (es. Clandestine Cloak): nel pannello effetti compare il suggerimento e, acceso, cambia la scheda (1440 e 375 px). Un PG senza la fonte non vede nulla di nuovo.

## Ritocchi (revisione pf2e-reviewer)

Branch `claude/effetti-LE5`, mergiato `lavoro/effetti-stampa-forme` (c3c79cf11, glossario). Libreria: 326 → **312** voci (−14 rispetto al primo consegnato); mappate ora spell 127, item 119, feat 56 (+ 10 generiche non mappate come prima).

### Voci tolte per questo giro (da riprendere in L-E5b «effetti subiti» con le 31 già note)

| Punto | Voce | _id | Perché |
|---|---|---|---|
| A | Staggering Fire | qaIqu9H9OdX1B5wy | il testo del talento dà –5/–10 ft al bersaglio colpito («the target takes a –5-foot circumstance penalty to its Speed») |
| A | Chaotic Spell | sgK3JkyLbXLoNjPI | l'effetto «–10 ft a tutte le Velocità» colpisce «each creature who is damaged by the spell» |
| A | Silk Bracelet | RmJ5qosNpE8DUX2a | –10 ft «to all the target's Speeds» su un successo della Tempra del bersaglio |
| A | Forge (Critical Failure) | zbTpf11NtbmizuzR | «the target … gains weakness 2 to physical damage» (creatura di metallo bersaglio) |
| A | Wish-Twisted Form (Failure) | bBD7HFzBPlSxYrtW | «The target gains weakness 5 … –10 ft Speeds … –1 saves»: debuff sul nemico bersaglio |
| A | Wish-Twisted Form (Success) | qzZmVjtc9feqoQwA | idem, 1 round |
| A (riletto) | Threefold Limb (Ice) | cfREcFI2ZhrOlm3C | «the target takes a –10-foot status penalty to its Speeds»: colpisce il bersaglio dell'attacco |
| A (riletto) | Font of Serenity | Bc2Bwuan3716eAyY | «Allies within the area gain a status bonus…»: alleati nell'area, non l'incantatore |
| B | Clandestine Cloak | Uadsb25G18pKdZ2e | doppione del toggle RollOption dell'oggetto nel pannello situazionale |
| B | Clandestine Cloak (Greater) | uXEp1rPU5fY4OiBf | idem |
| C | Bolstering Croak | lgs9NGaWM53EEawX | «Allies gain a +1 status bonus to saves against fear» |
| C | Glaive of the Artist | EpNflrkmWzQ0lEb4 | «All allies within 60 feet … gain a +2 item bonus to Performance» |
| E | Codex of Destruction and Renewal | yZW8I6G2Di6gdd16 | «regeneration 20»: `FastHealingEntry` ha solo `value`, la regola `type: regeneration` verrebbe mostrata come guarigione rapida; un campo «rigenerazione» richiede tipo + `recalcDefenses.ts` + `DefensePanel`/stampa, fuori dai file di questo lotto. Da rimettere con il campo |
| F | Hallowed Ground | yb9q5nVA1N0FfO6D | «Undead creatures have weakness to vitality»: predicato `self:mode:undead`, inerte per un PG vivo |

Riletta la fonte di tutte le voci di sola penalità rimaste: restano perché la subisce chi le usa o ne è il bersaglio volontario (Dutiful Challenge: la penalità la prende anche l'incantatore, «you take a -1 …»; Oaken Resilience cast da Arboreal's Revenge: il bersaglio dell'incantesimo di protezione, anche sé stessi; Iron Wine e Rainbow Vinegar (debolezza): conseguenza del bere più dosi; Euryale/Throne: carte pescate; Boulderhead Bock, Irondust Stew, Overconfident Facade, Talented Tap Shoes, Clockwork Cloak: costi dell'oggetto per chi lo usa). Undying Conviction («Undead creatures gain…») resta ma è inerte per un PG vivo come Hallowed Ground: da decidere se togliere anche lei.

Le 31 già note (primo giro, «ricadono su un'altra creatura»), con _id, per L-E5b:

| Voce | _id |
|---|---|
| Elemental Betrayal | y4y0nusC97R7ZDL5 |
| Entropic Wheel | znwjWUvGOFQ6VYaE |
| Faerie Dust (Critical Failure) | pcK88HqL6LjBNH2h |
| Faerie Dust (Failure) | LHREWCGPkWsc4GGJ |
| Sting of the Sea | GA8SSGtpuyUunP4D |
| Stumbling Curse | ViBlOrd6hno3DiPP |
| Take its Course (Affliction, Hinder) | R27azQfzeFuFc48G |
| Vindicator's Mark | zdyelSV3S2ZFHsT4 |
| Aura of Despair | MNkIxAishE22TqL3 |
| Arboreal's Revenge (Speed Penalty) | Hx4MOTujp5z6SlQu |
| Sulfur Bomb | fuQVJiPPUsvL6fi5 |
| Phase Familiar | 61Hl31nyzt63vvX9 |
| Deadweight Snare (Failure/Critical Failure) | Gj6u2Za5okFlsTvT |
| Deadweight Snare (Success) | NYOi1F9cW3axHrdc |
| Glittering Snare (Critical Failure) | GNFNDyx8nfNXrgV6 |
| Glittering Snare (Failure) | D7teqZ68L21aZCpd |
| Glittering Snare (Success) | w0LUnfS2whVhDBUF |
| Grasping Snare | N5L79du6FpRgc9Cd |
| Hobbling Snare | cCyXnyhrW4pUQIz3 |
| Static Snare | 2ytxPqhGyLtEjYxW |
| Stonethroat Ammunition (Success) | AJx8i8QX35vsG5Q4 |
| Catch Pole | BJLvQd1xCagDFxwy |
| Incendiary Ashes (Failure) | TrmNSuv6zWEiceqn |
| Incendiary Ashes (Success) | 4dnt1P2SfcePzkrF |
| Clinging Ice | 2sMXAGZfdqiy10kk |
| Tempest Touch | NY4oUb2RNgkY0AfL |
| Silkspinner's Shield (Animated Strike) | dchlrZqQ2oEmgNlN |
| Drake Rifle (Cold) | s79LDAwEZex6sy14 |
| Pact Broker | vFZ7hG2j2DIQGkXg |
| Chatterer of Follies | mQJk8R0vHzvpTz0e |
| Wand of Fey Flames | VIzeuA9tQEQ7V1Ib |

### D: Ongoing Selfishness (interpretazione, da confermare)

La resistenza vale solo contro il nemico che ha innescato la reazione, fino a fine turno; la scheda non conosce il nemico. Ho aggiunto la nota `effects.note.ongoingSelfishness` (en/it) in `EFFECT_EXTRA_NOTES` e la voce resta un interruttore manuale (acceso solo mentre vale): togliere la regola la renderebbe inerte e il test «nessuna voce inerte» fallirebbe. Se invece si vuole nessuna resistenza fissa sulla scheda, la voce va tolta (una riga nel JSON + test).

### G: nomi italiani (tutte le voci hanno `nameIt`; test «every library entry has an Italian name»)

Riusati dalle traduzioni esistenti: Sei una Vergogna!, Rigenerazione ad Alta Velocità (Velocità Aumentata), Pietra dell'Eone (Amplificante / Fuso Bianco Perlaceo), Vino di Ferro (Debolezza), Aceto Arcobaleno (Debolezza), Mazzo di Mille Cose (Euriale, maledizione / Trono), Zampogna a Mantice (Hand Chords), Piuma della Baldanza Infondata, Vittoria Radiante (Rally the Troops), Lancia del Comandante di Cavalleria (Ride Them Down!). Dal GLOSSARIO: Iperconcentrazione, Ali di Monarca, Campo di Sorveglianza, Nimbo Celestiale Asceso, Volo Rotolante, Forma Acquosa, Difesa della Libertà. **Scelte mie da confermare (non nel glossario)**: Sintonia con il Terreno (Terre Tombali) per Gravelands (da «Terre Tombali» nella descrizione italiana di Vellumis), «Euriale» e «Trono» nei nomi delle carte, i suffissi «(Debolezza)» e «(Velocità Aumentata)».

### Verifiche

`activeEffects`, `effectSuggestions`, `sourceNameLabel`, `auraJunctionEffects`, `allyBuffCatalogL7b/c`, errataSystem verdi; `tsc -b` 0; eslint sui file toccati pulito; `audit:effects` rosso solo per Benediction (noto). Nuovi test: voci tolte assenti dalla libreria, nota di Ongoing Selfishness, nome IT per ogni voce; conteggio per fonte e voce non comune di prova sostituiti (Cloud Buns al posto di Clandestine Cloak). Suite completa e browser non eseguiti.
