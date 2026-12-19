# Creature T13, T14, T15: testi delle capacità dei Monster Core, livello 16 e oltre

## Esito

Fatto. Branch `claude/creature-t13-t15-4a2961`. 383 voci tradotte, 12 righe di termini nuovi (4 + 3 + 5). Già approvati dall'utente durante il lavoro: viandante sciame (T13) e Repulsione/Restaurazione (T14, approvati in T10-T12). Il 4/12 l'utente ha approvato tutti gli altri. Le muse usano i nomi già in uso: musa Enigma / Maestro / Polimata. Dettagli in «Decisioni richieste» e «Ultime correzioni».

- **T13:** fatto, 129 voci, commit `f29f928ae` (estrazione `312d81a70`).
- **T14:** fatto, 139 voci, commit `db1a4383b` (estrazione `a7405fb2d`).
- **T15:** fatto, 115 voci, commit `b023758fb` più la correzione dei nomi dei Colpi (estrazione `2815c5b5a`).

**Copertura della fascia.** Nell'indice delle creature ci sono 95 creature dei Monster Core 1 e 2 di livello ≥ 16, contate senza tetto (`resa.ts` nello scratchpad). Il livello più alto è 25 (Treerazer), quindi il tetto 30 del comando non lascia fuori nessuno. La fascia 16…30 dà le stesse 95 creature: 33 in T13, 41 in T14, 21 in T15, per 383 testi e 136.014 caratteri inglesi.

## T13: da Astradaemon a Drago della Resurrezione (Antico, Incantatore)

- **Prima creatura:** Astradaemon (16, `astradaemon`). **Ultima:** Drago della Resurrezione (Antico, Incantatore) (17, `resurrection-dragon-ancient-spellcaster`). 33 creature, 129 voci.
- **Caratteri:** 46.809 inglesi → 52.940 italiani circa (+13 %).
- **Misure:** inizio 16:15 del 4/12 (worktree senza `node_modules`: `npm install` e `generate:pf2e-data` prima dell'estrazione); estrazione committata alle 16:22:59; traduzione committata alle 16:37:00.
- **`names`:** «Miasma» = «Miasma», come la voce già approvata in `creatures-bestiary-texts/lotto-2.it.json`. L'estrattore la segnala perché `abilityNameIt` restituisce la stessa parola dell'inglese.
- **Resa in scheda:** dopo il lotto, tutte le azioni delle 33 creature di T13 hanno un testo italiano (`actionTextIt`). Le uniche 8 azioni ancora in inglese della fascia 16-17 sono di Vaspercham e Ximtal, che stanno in T14.

### Scelte di resa (T13)

- **Gemelli già tradotti**, ripresi parola per parola cambiando solo creatura e numeri:
  - Caricamento (Wind-Up, bestiario); Autodistruzione (spia a orologeria, T1);
  - Protezione dell'Arconte (T2, T4); Ali Profetiche (bestiario, drago del requiem);
  - Cambiare Forma (gancanagh, T4); Tocco del Pastore (T3, T4); Percezione dell'Entropia e Anatomia Proteiforme (T2, T3);
  - Statua (gargoyle, T4, anche per Planetario del custode radiante); Visione nella Nebbia e Forma Inevitabile (bestiario);
  - Calpestare («Enorme o più piccola, …»), Fendente Ampio (gigante delle colline).
- **Gemelli interni al lotto** scritti con le stesse frasi: Sguardo Confondente (bythos, bandersnatch), Sguardo Focalizzato/Concentrato (bythos, shemhazian, giylea, bandersnatch), Sussurri di Pensieri ×2, i tre Cambiare Forma, le due Protezioni dell'Arconte.
- **Percezione dell'Entropia:** il gemello di T2/T3 dice «prova di controbilanciare»; qui «prova di controbilanciamento», come la revisione di T4.
- **Rimandi «Effetto: …».** Il parser ha una resa solo per Soul Siphon («Sifone dell'Anima»): l'ho usata nella coda, come chiede `creatureTextEffettiIt`. Gli altri seguono l'intestazione: Divorare l'Anima (con «(Vittima di Livello 15 o Superiore)»), Sussurrare un Tormentone (Fallimento critico), Maledizione del Gelo, Acquazzone Conduttivo, Protezione dell'Arconte, Anatomia Proteiforme, Aura di Inquietudine. «Effect: Aura of Disquietude Frightful Presence» è un solo rimando nei dati: «Effetto: Aura di Inquietudine (Presenza Spaventosa)».
- **Azioni** da `getContentNameIt('action')`: Stride = Muoversi («si Muove»), Sneak = Muoversi Furtivamente, Hide = Nascondersi, Squeeze = Infilarsi, Escape = Fuggire, Shove/Push = Spingere, Trip = Sgambettare, Grapple = Afferrare, Track = Seguire Tracce, Dismiss = Congedare, Force Open = Forzare, Sustain = Sostenere, Aid = Aiutare, Impersonate = Impersonare.
- **Abilità:** Deception = **Inganno** (glossario, riga 107; «prova di Inganno»).
- **Incantesimi:** Calmare, Lettura della Mente, Auspicio, Nebbia, Dissolvi Magia, Desiderio, Riscrivere la Memoria, Controllare il Meteo, Miraggio, Guarigione, Resuscitare Morti, Resurrezione, Decreto Divino, Immolazione Divina, Ira Divina, Sigillo Planare, Afferrare l'Anima, Lamenti dei Dannati.
- **Tratti** da `TRAIT_IT`: injury = «Da ferita» (Veleno di Linnorm di Ghiaccio), manipulate = «Manipolare» anche nella prosa («il tratto concentrazione, Manipolare o movimento», regola `tratto-manipolazione` di `glossario-vietati.json`).
- **Arma della Morte Minore:** «+2 greater striking keen scythe» = «falce +2 a colpo potente superiore affilata» (striking = Colpo Potente, Keen = Affilata).
- **Boneyard** = Ossario; Sailing Lore = Conoscenza (Navigazione); «heightened» = «intensificato»; «HP» = «PF»; BT = Soglia di Rottura; 1 mile = 1,5 km.
- **Mille Ladri** (Thousand Thieves): nome plurale, quindi verbi al plurale («I mille ladri si disgregano…»). Lo swarm strider (la categoria della creatura) è «il viandante sciame», al singolare.
- **Condizioni** maiuscole e concordate («Confusa», «Prosciugata 2», «Rallentate 1»). Restano minuscoli i participi descrittivi: «L'anima, afferrata dall'eseneth» (inglese «grabbed by the eseneth»), «maledetta».

### Termini nuovi (T13): 4 voci

Ho già messo nel file la proposta consigliata.

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| swarm strider | **viandante sciame** (approvato dall'utente il 4/12, al posto della mia proposta «camminatore sciame») | — | Mille Ladri: Discorporare, Resti Aggrappati, Attirare gli Insetti, Iniezione Contorta |
| soul trophy | trofeo d'anima | trofeo dell'anima | Sumbreiva, Reclamare un Trofeo |
| Rune of Destruction / of Flames / of Smiting / of Space | Runa della Distruzione / delle Fiamme / del Castigo / dello Spazio | Runa dell'Annientamento / del Fuoco / della Punizione / dello Spazio | Gigante Runico, Invocare Runa (sotto-opzioni) |
| Devour Soul (Victim Level 15 or Higher) | «Divorare l'Anima (Vittima di Livello 15 o Superiore)» | «(Vittima di 15° Livello o Superiore)» | Astradaemon, rimando «Effetto:» |

### Errori dei dati inglesi (T13), confrontati con i manuali

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Proposta |
|---|---|---|---|---|
| Drago a Orologeria · Spearing Tail | «Any creature hit takes 4d6 bleed (4d6 bleed on a critical hit)» | MC2 righe 5904-5908: «Any creature that takes damage also takes 4d6 persistent bleed damage (doubled on a critical hit)» | Fedele ai dati: «(4d6 danni persistenti da sanguinamento con un colpo critico)». La guardia `creatureTextGuards` vuole gli stessi dadi dell'inglese, quindi non ho potuto scrivere «raddoppiati». | «(raddoppiati con un colpo critico)», con un'eccezione nella guardia, oppure una correzione in `errataSystem` |
| Morte Minore · Void Healing | «…takes vitality damage. Negative Healing» (resto di un'etichetta pre-Remaster) | MC1 riga 15139: la frase finisce dopo «vitality damage» | «Una morte minore può scegliere se subire o meno danni da vitalità.» (etichetta tolta) | uguale |
| Ninkonda · Aura of Refection, Refect Spell, Soul Reflection | «refects», «Refect», «Refex DC 38», «Soul Refection», «aura of refection» | MC2 righe 2240-2285: «Aura of Reflection», «reflects», «Reflect Spell» | «riflette», «aura di riflessione», «Riflesso dell'Anima», «Riflessi CD 38» | uguale |
| Kadamel · Calcifying Cloud | «petrifed» | — | «Pietrificata» | uguale |

Errore presente anche nel libro: Drago del Presagio · Destiny Breath, «visions of possible features» (MC1 riga 10112). Ho tradotto il senso evidente: «visioni di futuri possibili».

### Incoerenze con nomi già approvati (T13), segnalate e non toccate

- **Soul Siphon** (Astradaemon): l'intestazione è «Sifone d'Anime», il parser degli effetti dice «Sifone dell'Anima». Nella coda del testo c'è «Effetto: Sifone dell'Anima», come chiede `creatureTextEffettiIt`. Proposta: allineare l'intestazione a «Sifone dell'Anima» (o il contrario, cambiando la mappa degli effetti).
- **Aura of Refection** (Ninkonda): l'intestazione approvata «Aura di Refezione» traduce il refuso dei dati; il libro dice «Aura of Reflection» (MC2 riga 2240). Nel testo ho scritto «aura di riflessione» ed «Effetto: Aura di Riflessione». Proposta: intestazione «Aura di Riflessione».
- **Tratto injury:** `TRAIT_IT` dice «Da ferita», mentre un testo già tradotto scrive «(Ferita, Veleno)». Qui ho seguito `TRAIT_IT`.
- **Percezione dell'Entropia** in T2 e T3: «prova di controbilanciare» invece di «prova di controbilanciamento» (regola della revisione di T4).

## T14: da Drago della Resurrezione (Antico) a Kimenhul

- **Prima creatura:** Drago della Resurrezione (Antico) (17, `resurrection-dragon-ancient`). **Ultima:** Kimenhul (20, `kimenhul`). 41 creature, 139 voci.
- **Caratteri:** 45.583 inglesi → 50.467 italiani (+11 %).
- **Misure:** estrazione avviata alle 16:38:57 e committata subito dopo (`a7405fb2d`); traduzione committata alle 16:49:28 (`db1a4383b`), circa 11 minuti di traduzione.
- **`names`:** vuoto, l'estrattore non ha trovato nomi di capacità senza resa.
- **Resa in scheda:** dopo il lotto, tutte le azioni delle creature di T14 hanno un testo italiano. Nella fascia 17-20 restano 46 azioni in inglese, tutte di creature di livello 20 che stanno in T15 (Nasurgeth, Nessari, Norn, Pleroma, Drago del Requiem antico, Linnorm del Lago, Veranallia, Vrolikai, Yamaraj).

### Scelte di resa (T14)

- **Gemelli già tradotti**, ripresi cambiando solo creatura e numeri:
  - Modalità di Riparazione, Colpo Distruttivo, Autoriparazione, Sfogo (golem di adamantio del bestiario → sentinella d'adamantio, al femminile);
  - Facile da Evocare ×2 (ximtal, kimenhul; come T1 e bestiario, «incantatore principale»);
  - Inesorabile, Muta della Pelle, Scavatore di Roccia (vermi evocabili → verme di magma);
  - Catturare Incantesimo (bestiario, con rango 10 e +37); Cambiare Forma (regina delle ninfe → regina delle esperidi; keketar di T13 → izfiitar);
  - Anatomia Proteiforme e Rimodellare la Realtà (keketar di T13 → izfiitar); Percezione dell'Entropia (verme del vuoto);
  - Tentacoli Frustanti e Tempesta di Lame (Tempesta di Fauci dell'idra); Colpo a Due Teste (Zanne Doppie del mammut).
- **Inesorabile:** «terreno difficile maggiore», come i gemelli e la maggioranza dei testi (75 contro 18). Anche il Campo di Distorsione del katpaskir usa «maggiore».
- **Controbilanciare:** «rango di controbilanciamento N» e «modificatore di controbilanciamento +N», come i testi già tradotti. «counteract DC 42» delle Lame Spirituali = «CD 42 di controbilanciamento» (il numero resta attaccato a «CD» per i controlli).
- **Rimandi «Effetto: …».** Il parser rende solo Drain Life («Risucchio Vitale», usato). Gli altri seguono l'intestazione: Saccheggiatore, Terreno Scheggiato (con «(Fallimento critico)»), Spore Appiccicose, Consumare l'Anima, Anatomia Proteiforme. «Effect: Nymph Queen's Inspiration» = «Effetto: Ispirazione della Regina delle Ninfe», come il gemello del bestiario.
- **Azioni e incantesimi** da `getContentNameIt`: Summon Fiend = **Evoca Demone**, Summon Celestial = Evoca Celestiale, Translocate = Trasferire, Scouting Eye = Occhio Esploratore, Cleanse Affliction = Purificare Afflizione, Sound Body = **Corpo Sano** (resa approvata dall'utente il 4/12; `getContentNameIt` dava «Corpo Sonoro»), Blight = Corruzione, Dominate = Dominare, Disintegrate = Disintegrare, Darkness = Oscurità, Burrow = Scavare, Swim = Nuotare, Step = Passo, Interact = Interagire.
- **Rune d'arma** (Consumare l'Anima): «runa infuocata superiore, gelida superiore, scossa superiore o ferente» (Flaming = Infuocata, Frost = Gelida, Shock = Scossa, Wounding = Ferente).
- **Tratti nella prosa** in minuscolo: «il tratto teletrasporto», «il tratto vitalità … il tratto vuoto», «il tratto virulento», «il tratto sacro / empio».
- **Distanze:** 1.000 piedi = 300 m, 1 miglio = 1,5 km, 2 miglia = 3 km; «–10-foot penalty» = «penalità di –3 m», come nei lotti precedenti. 20 piedi cubi = «circa 0,6 m³».
- **Articoli:** «lo tzitzimitl», «uno ximtal»; «l'eremita» (maschile).
- **Condizioni** maiuscole e concordate (Rallentata 1, Stordita 2, Confusa, Spaventato 3, In Fuga, Velocizzato). «sono controllati» del Ladro di Ossa è un verbo, non la condizione.

### Termini nuovi (T14): 3 voci

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| Repulsion / Restoration / Restriction | Repulsione / Restaurazione / Restrizione | Respingimento / Ristoro / Costrizione | Drago Empireo, Impulso dell'Alone (opzioni) |
| Empower Spell / Empower Weapon | Potenziare Incantesimo / Potenziare Arma | Incantesimo Potenziato / Arma Potenziata | Obcisidaemon, Consumare l'Anima (opzioni) |
| lore muse / maestro muse / polymath muse | musa del sapere / musa maestro / musa polimata | musa della conoscenza / musa del maestro / musa poliedrica | Regina delle Esperidi, Ispirazione |

### Errori dei dati inglesi (T14), confrontati con i manuali

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Proposta |
|---|---|---|---|---|
| Baomal · Doubled Reaction | «can't make more than one Attack of Opportunity» (nome pre-Remaster) | MC2 righe 4417-4421: «more than one Reactive Strike» | «più di un Colpo Reattivo» | uguale |
| Baomal · Two Heads | «Double Reaction» | MC2 riga 4431: «Doubled Reaction» | «Reazione Raddoppiata» (nome della capacità) | uguale |
| Regina delle Esperidi · Inspiration | «in good standing with the lampad queen» (testo copiato dalla regina lampad) | MC2 riga 19709 è il testo della regina lampad; la regina delle esperidi ne riprende le capacità («As lampad queen») | «con la regina» | uguale |
| Bikkhasura · Bladestorm, Spirit Blades | «diferent», «foat» | — | «diverso», «fluttuano» | uguale |
| Draconal · Breath of Wisdom | «Refex DC 44 save», «efect» | — | «tiro salvezza di Riflessi CD 44», «effetto» | uguale |
| Izfiitar · Entropy Sense | «A Izfiitar», «izflitar» | — | «Un izfiitar», «dell'izfiitar» | uguale |
| Izfiitar · Greater Warpwave Strike | «apply both affects» | — | «si applicano entrambi gli effetti» | uguale |

### Incoerenze con nomi già approvati (T14), segnalate e non toccate

- **Ispirazione** della Regina delle Esperidi: la coda «Effetto: Ispirazione della Regina delle Ninfe» viene dai dati («Nymph Queen's Inspiration»), che riusano l'effetto della regina delle ninfe del bestiario. Non è un errore di traduzione: lo segnalo perché in scheda la creatura è la regina delle esperidi.
- **Percezione Tellurica / Senso Vitale (impreciso)**: nessuna incoerenza nuova, le intestazioni seguono le rese esistenti.

## T15: da Nasurgeth a Treerazer

- **Prima creatura:** Nasurgeth (20, `nasurgeth`). **Ultima:** Treerazer (25, `treerazer`). 21 creature, 115 voci.
- **Caratteri:** 43.622 inglesi → 48.968 italiani (+12 %).
- **Misure:** estrazione committata alle 16:50 circa (`2815c5b5a`); traduzione committata alle 17:01:44 (`b023758fb`), più la correzione dei nomi di due Colpi nel commit successivo.
- **`names`:** vuoto, l'estrattore non ha trovato nomi di capacità senza resa.
- **Resa in scheda:** `resa.ts -- 20 25` dà 29 creature, 294 azioni, 0 senza testo italiano e 0 con nome uguale all'inglese. Con T13-T15 tutte le creature MC di livello ≥ 16 hanno le azioni in italiano.
- **Correzione a T13** nello stesso commit: Vista degli Stati della morte minore cominciava con «La Morte Minore conosce…». Ora è «La morte minore conosce…», come gli altri testi.

### Scelte di resa (T15)

- **Gemelli già tradotti**, ripresi cambiando solo creatura e numeri:
  - Grazia della Morte, Vista degli Stati, Morte in Agguato, Guarigione del Vuoto, Infondere l'Arma: dalla morte minore di T13 al Tristo Mietitore (nome proprio, maiuscolo);
  - Impotenza alla Luce Solare (urveth di T14 → nasurgeth); Colpo Reattivo con reazioni extra (bikkhasura e urveth di T14 → ecatonchiro);
  - Statura Impossibile ×4 (titani elisio, tanatotico, danava, ecatonchiro): stessa frase, cambiano solo raggio e CD;
  - Armageddon Assopito, Rigenerazione Assoluta e Reattivo: stesse frasi per Volnagur e Sorvuth-Ka;
  - Morso Doppio e Artigli Fendenti dei linnorm (come Tentacoli Frustanti di T14); i veleni dei linnorm come quello di ghiaccio di T13, con il punto e virgola dei lotti recenti.
- **Nomi dei Colpi** come li scrive la scheda (`strikeNameIt`): Frammento di Vuoto, Fascio Oculare, Onda Bentonica, Arma Vuota, Coltello della Fiamma Nera, Liana. Nel primo giro avevo scritto «frammento del vuoto» e «raggio oculare»: corretti.
- **Rimandi «Effetto: …».** Il parser non conosce Curse of Boiling Blood né Aura of Corruption, quindi seguono l'intestazione: «Effetto: Maledizione del Sangue Bollente», «Effetto: Aura di Corruzione». Aura del Comandante come l'intestazione.
- **Azioni e incantesimi** da `getContentNameIt`: Parlare con le Piante, Fare Buona Impressione, Richiedere, Risvegliare Animale, Richiamo Primordiale, Teletrasporto Interplanare, Tempesta Iraconda, Dilemma, Terremoto, Dissolvi Magia, Fenomeno Primordiale, Corpo Sano, Manifestazione, Desiderio, Oscurità; Afferrare Migliorato come nel bestiario; Fuggire, Rilasciare, Passo, Volare, Interagire, Sostenere.
- **Progenie di Rovagug** (Spawn of Rovagug): resa già presente in un testo tradotto, ripresa al plurale «le Progenie».
- **Treerazer**, **Volnagur**, **Sorvuth-ka**, **Ascia Nera** (Blackaxe, da `getContentNameIt`): nomi propri come nell'indice.
- **Rune d'arma:** «falce +3 a colpo potente maggiore affilata» (Tristo Mietitore), «pugnali +2 a colpo potente superiore» (vrolikai), «arma +3 a colpo potente maggiore» (ecatonchiro).
- **Distanze:** 200 piedi = 60 m, 500 piedi = 150 m, 1 miglio = 1,5 km.
- **Articoli:** «l'ecatonchiro», «lo yamaraj», «un uomo verde», «la veranallia».
- **Persone grammaticali:** due capacità di Treerazer passano alla seconda persona nei dati e nel libro («as though you were», «you heal»). Le ho rese in terza persona, come il resto del blocco: «Treerazer percepisce…», «Treerazer recupera 250 Punti Ferita».

### Termini nuovi (T15): 5 voci

| inglese | proposta consigliata | alternativa | dove compare |
|---|---|---|---|
| ravener husk | involucro di ravener | guscio di ravener | Ravener, Protezione dell'Anima |
| cinder ravener | ravener di cenere | ravener delle ceneri | Ravener, Visione nel Fumo |
| sphere of creation / sphere of oblivion | sfera della creazione / sfera dell'oblio | sfera di creazione / sfera d'oblio | Pleroma: Generare una Sfera, Spingere la Sfera, Distorsione della Realtà |
| Crystallize / Inject / Splash | Cristallizzare / Iniettare / Schizzare | Cristallizzazione / Iniezione / Schizzo | Sorvuth-Ka, Colpi d'Ambra (opzioni) |
| endsong (nel testo) | canto finale | canto della fine | Volnagur, Canto Finale (il nome della capacità esisteva già) |

### Errori dei dati inglesi (T15), confrontati con i manuali

| Creatura · capacità | Dati Foundry | Libro | Italiano scritto | Proposta |
|---|---|---|---|---|
| Veranallia · Rebirth | «If the veranallia's chooses», «into an nephilim» | MC2 righe 4301-4302: «If the veranallia chooses», «into a nephilim» | «Se la veranallia lo sceglie», «in quella di un nephilim» | uguale |
| Ravener · Discorporate | «They take50 untyped damage» | MC2 righe 22275-22282: «They take 50 damage» | «Subisce 50 danni senza tipo» | uguale |
| Ravener · Consume Soul | «fortitude save DC 44 with the same DC as the ravener's breath ability» (doppione) | MC2 righe 22251-22254: «a Fortitude save with the same DC as the ravener's breath ability» | «tiro salvezza di Tempra CD 44 (la stessa CD del soffio del ravener)» | uguale |
| Ravener · All Becomes Flame | «If the creature succeeds a will save» | — | «Se riesce in un tiro salvezza di Volontà CD 42» | uguale |
| Ravener · Soul Ward | il testo comincia con «200 HP» (riga di statistica del libro, MC2 riga 22348, finita nel testo) | MC2 riga 22230: il testo comincia con «An intangible field» | «200 PF Un campo intangibile…», fedele ai dati | togliere «200 HP» dal testo |
| Pleroma · Propel Sphere | «void of oblivion» | MC1 righe 766-775: «sphere of oblivion» | «sfera dell'oblio» | uguale |
| Tristo Mietitore · Void Healing | «…takes vitality damage. Negative Healing» (resto pre-Remaster) | MC1 riga 15139: la frase finisce dopo «vitality damage» | etichetta tolta, come la morte minore di T13 | uguale |

Errori presenti anche nel libro, tradotti nel senso evidente: «back flame knives» (vrolikai, MC1 riga 6657), «cube of solid mater» (pleroma), «in additional to» (titano tanatotico, MC2 riga 26588), «commands it blood» (Sorvuth-ka, MC2 riga 24917), «as though you were» e «you heal» (Treerazer, MC1 riga 27090).

### Incoerenze con nomi già approvati (T15), segnalate e non toccate

- **Coltelli di Fiamma Nera** (capacità) contro **Coltello della Fiamma Nera** (Colpo): due rese già esistenti con articoli diversi. Nel testo ho usato quella del Colpo quando si parla del Colpo. Proposta: allineare la capacità a «Coltelli della Fiamma Nera».
- **Ispirazione della Regina delle Ninfe** (T14) resta segnalata sopra.

## Rese approvate durante il lavoro (messaggio del coordinatore, 4/12)

Applicate a tutti e tre i lotti:

- swarm strider = «viandante sciame»: 10 occorrenze in 4 voci dei Mille Ladri (T13).
- Sound Body = «Corpo Sano»: Febbre Sensoriale dello ximtal (T14) e Disboscamento Rigenerante di Treerazer (T15).
- «danni persistenti da X» e, per i tipi fisici, aggettivo prima di «persistenti», come il glossario (riga 65): «4d4 danni perforanti persistenti» (Mille Ladri, T13) e «4d8 danni taglienti persistenti» (yamaraj, T15). Prima erano «danni persistenti perforanti/taglienti».
- Thievery = «Furto»: già così (Autodistruzione, T13); nessun «Latrocinio» nei tre file.
- Dab, Paint: non compaiono nei tre lotti.
- Pietrificato, Prono e «Conoscenza (Navigazione)»: già maiuscoli e nella forma giusta.

Dopo le unioni, `getContentNameIt` dà già «Corpo Sano» per Sound Body, come i testi.

## Da ricontrollare nel browser

Per tutte le ricette: app in italiano, aprire `/gm/monsters`, cercare la creatura per nome italiano, aprirne la scheda e leggere il testo della capacità indicata. Il testo deve comparire esattamente come scritto (le capacità passive possono stare tra le difese o i sensi invece che tra le azioni).

**T13**
1. «Bythos» → Raffica Temporale: «Il bythos effettua quattro Colpi di pugno. La sua penalità per attacchi multipli aumenta normalmente a ogni attacco.»
2. «Mille Ladri» → Scatto Strisciante: «I mille ladri tornano sciame usando Fuga dello Sciame, si Muovono Furtivamente fino alla loro Velocità, si ricompongono nella forma normale e si Nascondono. Questo movimento non provoca reazioni.»
3. «Banshee» → Sente i Battiti del Cuore: «La banshee può sentire i battiti del cuore entro 18 m come senso impreciso.»
4. «Linnorm di Ghiaccio» → Veleno di Linnorm di Ghiaccio: comincia con «(Freddo, Da ferita, Veleno) Tiro salvezza di Tempra CD 38» e contiene «Stadio 2 7d6 danni da freddo e Prosciugato 2 (1 round)».
5. «Morte Minore» → Vista degli Stati: comincia con «La morte minore conosce automaticamente» (minuscola corretta in questo branch).

**T14**
1. «Ximtal» → Saccheggiatore: «(Aura, Divino) 300 m. Le creature nell'aura subiscono una penalità di circostanza di –2 a tutti i tiri salvezza contro veleni, malattie e droghe. Effetto: Saccheggiatore»
2. «Shoggoth» → Divorare Lentamente: «Una creatura che inizia il proprio turno dentro lo shoggoth subisce 9d6 danni da acido.»
3. «Urveth» → Impotenza alla Luce Solare: «Un urveth colto dalla luce del sole è Stordito 2 e Maldestro 2.»
4. «Bikkhasura» → Colpo Reattivo: «Il bikkhasura ottiene 5 reazioni aggiuntive all'inizio di ciascuno dei suoi turni, che può usare solo per un Colpo Reattivo. Colpo Reattivo»
5. «Kimenhul» → Ghermire nel Mezzo: «Quando usa Saltare Altrove, il kimenhul può portare con sé tutte le creature che ha Afferrato.»

**T15**
1. «Nasurgeth» → Impotenza alla Luce Solare: «Un nasurgeth colto dalla luce del sole è Stordito 2 e Maldestro 2.»
2. «Tristo Mietitore» → Guarigione del Vuoto: «Il Tristo Mietitore può scegliere se subire o meno danni da vitalità.» (senza «Negative Healing» in coda)
3. «Titano Tanatotico» → Carica Titanica: «Il titano si Muove due volte ed effettua un Colpo in mischia. Se il Colpo va a segno, il titano può lanciare Terremoto centrato sul bersaglio come azione gratuita.»
4. «Treerazer» → Ascia Nera - Rivendicazione del Proprietario: «(Concentrazione, Teletrasporto) Requisiti Treerazer non impugna Ascia Nera. Effetto Ascia Nera appare nelle mani di Treerazer, teletrasportandosi all'istante dal luogo in cui si trovava.»
5. «Titano Ecatonchiro» → Statura Impossibile: comincia con «(Aura, Divino, Illusione, Mentale) 36 m.» e contiene «tiro salvezza di Volontà CD 48»; lo stesso testo sul Titano Danava dice «30 m» e «CD 46».
6. «Volnagur» → Posare lo Sguardo: comincia con «Volnagur effettua un Colpo di fascio oculare contro ogni creatura in un cono di 36 m.», con lo stesso nome del Colpo «Fascio Oculare» mostrato tra gli attacchi.

## Comandi eseguiti (con risultato)

- `npm install` (worktree nuovo, 40 s) e `npm run generate:pf2e-data`: dati rigenerati.
- `npx vite-node scripts/extract-mc-texts.mjs -- --min-level 16 --max-level 30 --first 13 --parts 3 --part N --dry` per N = 1, 2, 3: confini come nel brief (T13 da Astradaemon, T14 da Resurrection Dragon (Ancient), T15 da Nasurgeth a Treerazer).
- Stesso comando con `--part 1 --expect-first astradaemon`: t13 scritto, 129 voci, 1 nome senza resa (Miasma). Commit `312d81a70`.
- `prep2.ts` (vite-node, scratchpad): per ogni voce nome italiano, creature, tratti (`TRAIT_IT`), Colpi (`strikeNameIt`), rimandi «Effetto:» secondo il parser, gemelli per testo negli altri file e dentro il lotto.
- `check.cjs` (scratchpad, sola lettura) contro il commit di estrazione: 129 voci, 0 differenze in `en`/`name`/`creatures`, 0 «it» vuoti, CD e bonus uguali, nessuna unità imperiale, tanti «Effetto:» quanti «Effect:», nessuna maiuscola dopo l'esito. Unico avviso: i dadi di Spearing Tail (tabella degli errori), poi riportati come i dati.
- Guardie mirate, `npx vitest run --poolOptions.forks.maxForks=2` su 10 file (`creatureTextGuards`, `creatureChunks`, `creatureTextEffettiIt`, `creatureTextKey`, `creatureTextsFl`, `summonTexts`, `nomiDuplicati`, `glossarioVietati`, `luoghiGolarion`, `creatureD1`):
  - primo giro: 2 rossi, `glossarioVietati` («tratto … manipolazione») e `creatureTextGuards` (dadi di Spearing Tail);
  - dopo le correzioni: i 2 file rossi rilanciati, 39 test verdi.
- Chiavi orfane, `npx vitest run --config vitest.isolated.config.ts bestiaryTexts.orphans summonTexts.orphans creatureDescriptions.orphans`: 3 file, 5 test verdi. Con `--poolOptions.forks.maxForks=2` la config isolata non trova nessun test.
- `resa.ts` (scratchpad): 95 creature MC di livello ≥ 16, livello massimo 25; nella fascia 16-17, 310 azioni, 8 senza testo italiano, tutte di creature di T14.
- **T14:** estrazione con `--part 2 --expect-first resurrection-dragon-ancient` (139 voci, 0 nomi senza resa); `check.cjs` pulito, salvo gli avvisi già noti (penalità in metri, «sono controllati»); guardie mirate 10 file, 92 test verdi; chiavi orfane 3 file, 5 test verdi; `resa.ts -- 17 20`: tutte le azioni delle creature di T14 in italiano.
- **T15:** estrazione con `--part 3 --expect-first nasurgeth` (115 voci, 0 nomi senza resa); `check.cjs` pulito (0 differenze in `en`/`name`/`creatures`, 0 «it» vuoti); guardie mirate 10 file, 92 test verdi; chiavi orfane 3 file, 5 test verdi; `resa.ts -- 20 25`: 29 creature, 294 azioni, 0 senza testo italiano. Dopo la correzione dei due nomi di Colpo, `check.cjs` rilanciato: pulito.

- **Unione con `origin/lavoro/migliorie-6`** (che contiene già T5, T6-T7 e T10-T12): `git merge` pulito, commit `5d9fa556c`. Confronto delle chiavi `en` di T13-T15 con t01-t07 e t10-t12: 0 chiavi doppie, quindi niente da togliere; 0 doppie anche fra i miei tre file. Rese approvate del secondo messaggio: Lampo Astrale, fiuto della magia, Coltello Stellare Ritornante, Piano delle Ombre, Scossa, Tradizione Bardica, musa Enigma e Cavaliere Tombale non compaiono nei miei testi. Neppure i danni mentali o spirituali persistenti. Repulsione/Restaurazione (T14, Impulso dell'Alone) coincidono con T10-T12. Dopo l'unione: `creatureTextGuards`, `creatureTextKey` e `nomiDuplicati` verdi, 3 file, 31 test.

- **Revisione del coordinatore (0 alte, 0 medie, 3 basse), corrette:**
  - B1: Acquazzone Conduttivo (T13), «terreno difficile maggiore»;
  - B2: Soffio Condannatore (T15), «Fucina della Creazione» (9 occorrenze nel repo contro 8 di «Forgia»);
  - B3: condizioni maiuscole quando indicano lo stato (Afferrato/Trattenuto in Aculeo Spezzato, Urlo della Fine e Furia Brutale; Confuso in Canto Finale; Nauseato in Colpi d'Ambra; Rallentata in Carezza Verde). Restano minuscoli «ha afferrato o trattenuto» e «così rallentata da non avere più azioni».
- **Allineamenti:**
  - T13: «tiro/tiri salvezza su Volontà/Riflessi» → «di», in 4 punti;
  - dopo una seconda unione di `origin/lavoro/migliorie-6` (arrivano t08 e t09): «Runa Mutevole» → «Rune Mutevoli» in t09 e t12 (Runa Detonante, Soffio Runico; l'inglese cita Shifting Rune in tutti e quattro i punti). Dove l'inglese dice «current Shifting Rune» ho scritto «la runa attuale delle Rune Mutevoli del drago»;
  - t08: «proteano» al posto di «proteiforme/proteiformi» (Anatomia Proteiforme, Onde Distorte) e «un'Onda Distorta» maiuscola in Infliggere Onda Distorta e Colpo dell'Onda Distorta, dove rimanda alla capacità. Restano minuscole le «onde distorte» generiche nella descrizione di Onde Distorte. L'intestazione approvata «Anatomia Proteiforme» resta.
- **Dopo la seconda unione:** 0 chiavi di T13-T15 in comune con t01-t12; guardie mirate 10 file, 93 test verdi.

- `npm run test:guardie` (dopo le correzioni della revisione, prima della terza unione): «test:guardie — tutto verde in 239 s», corsa degli isolati compresa. Prima di partire ho contato i `node.exe` con vitest: 0.
- **Terza unione con `origin/lavoro/migliorie-6`** (arriva la guardia `glossarioControbilanciare` della PR #476): commit `0fb55162b`. Poi `glossarioControbilanciare` e `creatureTextGuards`: 2 file, 18 test verdi. Nei miei tre lotti ci sono 0 occorrenze delle forme vietate e 0 «terreno difficile superiore». `test:guardie` non l'ho rilanciato dopo questa unione: la guardia nuova basta, come concordato col coordinatore.

## Cosa non è verificato

- Nessun controllo nel browser: le ricette sopra sono da fare.
- Suite completa, `tsc -b`, lint e `test:isolated` completo: non lanciati in locale (regola dei controlli pesanti in CI). Questo branch tocca solo JSON di traduzione e il report.
- I 12 termini nuovi sono proposte: nessuna riga aggiunta al glossario.

- **Dopo l'ultima unione:** Paura Paralizzante (T15) allineata allo schema dell'Aura di Inquietudine (T13): «27 m. Tiro salvezza di Volontà CD 42. La presenza…», prima era «27 m. tiro salvezza di Volontà CD 42 La presenza…». `check.cjs` su t13 e t15 pulito. Script `ricette.cjs` (scratchpad): i 18 testi citati nelle ricette sono tutti sottostringhe esatte degli `it` attuali. `git diff --stat origin/lavoro/migliorie-6...HEAD`: solo t08, t09, t12, t13, t14, t15 e questo report.

**test:guardie: verde in 239 s** (17:48-17:52 circa), sullo stato dopo le correzioni della revisione. Dopo sono arrivate solo la terza unione (coperta dalle due guardie mirate sopra) e la riga di Paura Paralizzante (solo testo, `check.cjs` pulito).

## Checklist

1. Test rosso prima del fix: n.a., nessun test nuovo (solo dati di traduzione).
2. Stringhe in entrambe le lingue: sì, ogni voce ha `en` (immutato, verificato da `check.cjs`) e `it` compilato (0 vuoti).
3. Nomi inglesi nell'interfaccia italiana: sì, con `resa.ts` 0 azioni senza testo IT e 0 nomi uguali all'inglese nella fascia 16-25; unità in metri e chili.
4. Slug e `_id`: n.a., nessun registro toccato.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a. per il codice; le ricette sono per `/gm/monsters`, che è la stessa vista.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, i conteggi (voci, caratteri, chiavi doppie, ricette) vengono da script lanciati sui file consegnati, non dal piano.
11. Regola dal manuale: sì per gli errori dei dati (righe di MC1/MC2 nelle tabelle); nessuna regola nuova implementata.
12. Advisor: sì, vedi «Advisor».
13. Estensione ad altri oggetti: n.a.; gli allineamenti in t08, t09 e t12 hanno una riga ciascuno sopra.
14. Test di tutta l'area: sì, le 10 guardie dei testi creatura, le chiavi orfane, `glossarioControbilanciare` e `test:guardie`.
15. Tutte le strade dello stesso dato: sì per i nomi dei Colpi (allineati a `strikeNameIt`) e per i rimandi «Effetto:» (`creatureTextEffettiIt`).
16. Collisioni e doppioni: sì, 0 chiavi `en` in comune con t01-t12 e fra T13-T15 (script dopo ogni unione); chiavi orfane verdi.

## Test visti rossi prima del fix

Nessun test nuovo. Nel primo giro di T13 erano rossi:
- `glossarioVietati` › tratto «manipolazione», corretto in «Manipolare»;
- `creatureTextGuards` › dadi di Spearing Tail, riportati come nei dati.

Dopo le correzioni sono verdi.

## Advisor

Due consultazioni.
1. Durante T13. Il dettaglio è nella parte della sessione già compattata e non lo riporto a memoria.
2. Prima della PR. Ha portato a: verifica del diff dopo tre unioni; nuovo `check.cjs` su t13 e t15; script che controlla l'esattezza dei testi delle ricette; sezioni Checklist, Advisor e Decisioni richieste; conteggio dei termini già approvati; nota su Sound Body tolta (`getContentNameIt` ora dà «Corpo Sano»); segnalazione di «proteiforme» nel bestiario; allineamento di Paura Paralizzante.

## Decisioni richieste

Nessuna. Il 4/12 l'utente ha approvato i 10 termini rimasti come sono nei file. Per le muse il coordinatore ha indicato i nomi già in uso, quindi l'elenco qui sotto resta solo come storia. Le scelte su errata, intestazioni e «proteiforme» sono in «Ultime correzioni (dopo l'approvazione)».

1. **Termini nuovi** (approvati; muse sostituite con i nomi già in uso):
   - T13: soul trophy → trofeo d'anima (alt. trofeo dell'anima);
   - T13: Rune of Destruction/Flames/Smiting/Space → Runa della Distruzione/delle Fiamme/del Castigo/dello Spazio (alt. Annientamento/Fuoco/Punizione/Spazio);
   - T13: Devour Soul (Victim Level 15 or Higher) → «Divorare l'Anima (Vittima di Livello 15 o Superiore)» (alt. «(Vittima di 15° Livello o Superiore)»);
   - T14: Restriction → Restrizione (alt. Costrizione), perché Repulsione e Restaurazione sono già approvate;
   - T14: Empower Spell/Weapon → Potenziare Incantesimo/Arma (alt. Incantesimo/Arma Potenziata);
   - T14: lore/maestro/polymath muse → **musa Enigma / musa Maestro / musa Polimata**, i nomi già approvati e in uso in t12 #54; la mia proposta «musa del sapere / maestro / polimata» è superata;
   - T15: ravener husk → involucro di ravener (alt. guscio);
   - T15: cinder ravener → ravener di cenere (alt. delle ceneri);
   - T15: sphere of creation/oblivion → sfera della creazione/dell'oblio (alt. di creazione/d'oblio);
   - T15: Crystallize/Inject/Splash → Cristallizzare/Iniettare/Schizzare (alt. Cristallizzazione/Iniezione/Schizzo);
   - T15: endsong → canto finale (alt. canto della fine).

## Ultime correzioni (dopo l'approvazione, su indicazione del coordinatore)

- **Muse del bardo** (Regina delle Esperidi, Ispirazione, T14): «con la musa Enigma / Maestro / Polimata», come t12 #54.
- **Intestazioni incoerenti**, con la forma più usata nel repo (conteggi con grep su `src/data/i18n`, `src/i18n`, `translations.ts`):
  - Soul Siphon: «Sifone dell'Anima» (incantesimo in `spells.it.json`, parser degli effetti, coda di T13) contro 1 «Sifone d'Anime». Ho cambiato il nome in `creatures-bestiary-texts/lotto-2.it.json`.
  - Aura of Refection: il nome inglese è un refuso dei dati (il libro dice «Aura of Reflection», MC2 riga 2240) e «Refezione» lo traduceva alla lettera. Il nome in `lotto-1.it.json` diventa «Aura di Riflessione», come il testo e la coda «Effetto:» di T13.
  - Black Flame Knives: «Coltelli della Fiamma Nera» (come il Colpo «Coltello della Fiamma Nera», 3 occorrenze) contro 1 «Coltelli di Fiamma Nera». Ho cambiato il nome in `lotto-1.it.json` e i due «coltelli di fiamma nera» di Fiamme Focalizzate (T15).
- **`lotto-1.it.json`:**
  - «proteano» al posto di «proteiforme» nei 5 punti del testo di Anatomia Proteiforme (resta l'intestazione approvata «Anatomia Proteiforme»);
  - «Infliggere Onda Distorta Inferiore» al posto di «Infliggere Onda Distorcente Inferiore».
- **Errata, come il libro:**
  - Spearing Tail (T13, MC2 righe 5904-5908): «Ogni creatura che subisce danni subisce anche 4d6 danni persistenti da sanguinamento (con un colpo critico i 4d6 raddoppiano).» I due 4d6 dell'inglese restano nel testo, quindi `creatureTextGuards` resta verde senza eccezioni.
  - Soul Ward (T15, MC2 righe 22230 e 22348): tolto «200 PF» dall'inizio del testo; è la riga di statistica del libro e il valore resta nella frase «o 200 se il ravener è di livello 21 o superiore».
- **Controlli:**
  - `check.cjs` su t13, t14 e t15 pulito; su T14 solo l'avviso già noto delle Spore Appiccicose (penalità in metri);
  - ricette ancora esatte (18 su 18);
  - `creatureTextGuards`, `glossarioVietati`, `glossarioControbilanciare`, `creatureTextEffettiIt` e `nomiDuplicati` verdi: 5 file, 69 test.
  - `test:guardie` non l'ho rilanciato: sono cambiati solo testi e nomi di capacità, già coperti dalle guardie mirate.

## Lezioni e strumenti

- **Candidato hook:** `Get-CimInstance Win32_Process | ? CommandLine -match 'vitest'`, il comando del brief, conta anche il ciclo d'attesa che lo contiene e non scende mai a 0 (lezione già in `docs/lezioni/shell-comandi.md`). Ho aspettato invano circa 45 minuti. Rimedio: `-Filter "Name='node.exe'"`, da correggere nel modello di brief.
- **Candidato hook:** `--poolOptions.forks.maxForks=2` con `--config vitest.isolated.config.ts` non fa partire i test (lezione già in `docs/lezioni/test-tipi-lint.md`). Rimedio: lanciare la config isolata senza opzioni di pool.
