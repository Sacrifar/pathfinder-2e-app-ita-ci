# Lotto T1: cuori incantati e prerequisiti dei talenti in italiano

Branch `claude/lotto-t1-testi` da `origin/lavoro/migliorie-6` (eed19db62). Due parti: (1) 23 descrizioni dei cuori incantati; (2) i 259 prerequisiti ancora in inglese: verifica automatica del gruppo (c), implementazione dei gruppi (a) e (b), elenco del gruppo (c) per l'utente.

## Conteggi finali (testi distinti / occorrenze)
| Gruppo | Prima | Dopo | Che cosa |
|---|---|---|---|
| (a) rese esistenti, regole di frase | 53 / 63 (stima a occhio) | **83 / 95 tradotti** | dopo la verifica automatica sono entrati in (a) anche retaggi/ascendenze, talenti con resa, oggetti, tratti |
| (b) nomi propri | 16 / 18 | **16 / 18**: 13 / 15 tradotti con «etnia»/«affiliazione», 3 / 3 invariati (Adhyabhau, Ponpoko, Ru-Shi) | |
| (c) senza resa, per l'utente | 190 / 220 | **160 / 188** | |
| Totale | 259 / 301 | 96 tradotti (110 occorrenze); ancora inglesi 163 / 191 (160 (c) + 3 nomi invariati) | |

Controllo: 83 + 16 + 160 = 259 testi; 95 + 18 + 188 = 301 occorrenze.

## 1. Verifica automatica del gruppo (c)
Script di sola lettura (un test temporaneo che scrive solo nello scratchpad, poi tolto: nessun file del repo toccato dalla verifica). Costruisce un indice «nome inglese → resa + fonte» da: `contentTranslationFiles` (talenti, incantesimi, azioni, oggetti, condizioni, background: `*.it.json`), le mappe di `translations.ts` (`featTranslations` e quelle di classe, `spellTranslations`, `backgroundTranslations`, `heritageTranslations`, `ancestryTranslations`, `ancestryFeatureTranslations`, `classTranslations`, `skillTranslations`, `loreSubtypeTranslations`, `actionNameTranslations`, `conditionNameTranslations`), `classFeatureNamesIt`, le opzioni di `classSpecializations.ts`, i tratti (`TRAIT_IT`), le abilità, i nomi di `getFeats/getSpells/getActions/getHeritages/getDeities` e le tabelle di `docs/GLOSSARIO-IT.md`. Per ogni testo cerca gli n-grammi (1-8 parole) e riporta i nomi con resa e le parole rimaste. Indice di 17.012 nomi.
Esito sui 190 testi: 146 hanno almeno un nome con resa, 44 nessuno. **Esempio del coordinatore: «Living Hair» (×4) NON ha nessuna resa** in nessuna fonte (come Exalt, Megavolt, Stunning fist, Wholeness of Body, Soulsight, Hatchling Flight…): resta in (c). I testi con resa completa sono entrati in (a) e sono stati implementati; gli altri hanno nomi con resa ma una parte senza («vicine» nell'elenco (c)).
Scoperta utile: i nomi di retaggi, ascendenze e privilegi di ascendenza (`heritageTranslations`, `ancestryFeatureTranslations`) non erano consultati dai prerequisiti: erano la causa di una ventina di testi («Hunter automaton», «snaptongue tripkee», «awakened mind»…).

## 2. Gruppo (a) e (b) implementati
Codice: `src/utils/prerequisitePhrasesIt.ts` (blocco «Lotto T1», `t1Phrase`, chiamata in coda a `localizePrerequisitePhrase`, quindi dopo tutte le regole L3/L4: nessun testo già tradotto cambia). Stile L3/L4: **tutto o niente**: se una parte non ha resa il testo resta inglese (test «tutto o niente»).
Fonti delle rese: retaggi/ascendenze/privilegi → `translations.ts` `heritageTranslations`, `ancestryFeatureTranslations`, `ancestryTranslations` (anche i nomi uguali all'inglese, es. Kitsune, Nagaji, Xyloshi); talenti/azioni/incantesimi → `contentNameIt` (`translations.ts` + `i18n/*.it.json`); oggetti (armature dei Cavalieri Infernali) → `i18n/equipment.it.json`; tratti → `TRAIT_IT` (`traitLabel.ts`: polimorfismo, oscurità, vitalità, convocazione); abilità → `skills.ts`; classi → `classTranslations`; tradizioni, Fonte Curativa/Dannosa, sacro/empio, incantesimi del Custode → glossario L3/L4.
Rese per famiglia (tutte in `prerequisitesT1It.test.ts`, 96 coppie «prima → dopo»):
- **Retaggi e ascendenze per nome**, da soli o in elenco: «Hunter automaton» → «Automa Cacciatore», «snaptongue tripkee» → «Tripkee Lingua Scattante», «awakened mind» → «Mente Risvegliata», «beastkin» → «Bestiale», sarangay, shoony, Anadi… (12 testi).
- **Etnia e affiliazione** (decisione del coordinatore 2026-11-25): «Nidalese ethnicity» → «etnia Nidalese», «Uzunjati affiliation» → «affiliazione Uzunjati»; «Tian-Uae» (refuso dei dati) → «Tian-Yae», «Rain-Scribes» → «Rain Scribes»; i nomi propri invariati (13 testi). Restano invariati e senza regola Adhyabhau, Ponpoko, Ru-Shi (nomi di retaggio).
- **Lignaggio / patrono / incantesimo del lignaggio**: «bloodline that grants divine or occult spells» → «lignaggio che concede incantesimi divini o occulti»; «arcane or primal patron» → «patrono arcano o primordiale»; «bloodline spell» → «incantesimo del lignaggio» (10 testi).
- **«Capacità di lanciare / creare»**: «ability to cast at least one polymorph spell» → «capacità di lanciare almeno un incantesimo con il tratto polimorfismo»; non morti; rituale; «summon» = tratto «convocazione» (8 testi).
- **Incantesimi innati da retaggio o talento**: «at least one innate spell from a nagaji heritage or ancestry feat» → «almeno un incantesimo innato ottenuto da un retaggio o talento di ascendenza nagaji»; gnomo, elfo, kitsune, primordiale; «kijimuna gnome heritage or …» (8 testi).
- **Divinità e fonti**: «deity who grants heal divine font» → «divinità che concede la Fonte Curativa»; arma preferita; santificazione «sacro» o «empio»; «classe che concede non più di 8 Punti Ferita + il tuo modificatore di Costituzione per livello» (19 testi).
- **Competenze in abilità**: «legendary in Arcana or Religion, depending on your chosen tradition» → «leggendario in Arcano o Religione, a seconda della tradizione scelta»; «a seconda del lignaggio»; «l'abilità associata alla tradizione del tuo eidolon / patrono»; «leggendario in Arcano o Natura e maestro nell'altra»; «maestro in Crafting, Quick Repair»; «maestro in un'abilità con l'azione Decifrare uno Scritto»; armature dei Cavalieri Infernali («addestrato in Armatura Completa dei Cavalieri Infernali»).
- **Nomi con classe, parte del corpo, azioni**: «Opening Stance (Fighter)» → «Posizione di Apertura (Guerriero)»; «Iruxi Armaments (Claws)» → «Armamenti Iruxi (Artigli)»; «Two of the five elemental stances (…)»; «Blessed Counterstrike feat or Retributive Strike reaction, …»; «Pickpocket skill feat» → «talento di abilità Borseggiatore»; «dispel magic in your spell repertoire»; «Assurance in that skill».
Lista chiusa: tetto del ratchet in `prerequisitesL3It.test.ts` abbassato da 259 / 301 a **163 / 191**.
Rimasto fuori di proposito: «animal feature warden spell» (la decisione L4 lascia in inglese il singolare senza termine approvato: i test L3 e L4 lo dicono), «trained in Elven Lore or Society» e i testi con Conoscenze senza sottotipo tradotto.

## 3. Gruppo (c): termini senza resa (160 testi, 188 occorrenze), per l'utente
Ordinati per numero di occorrenze (poi alfabetico), in blocchi di 20. «→» = proposta; «{vicine}» = rese già esistenti dei pezzi del testo; «?» = dubbio. Stile: seconda persona e frasi come nelle regole L3/L4; distanze in metri (nessuna nei testi).

### Blocco 1 (occorrenze 7 → 1)
1. ardande trait, plant trait, or wood trait (×7) → «tratto ardande, tratto pianta o tratto legno» {tratto, Pianta, Legno; «Ardande» è un'ascendenza: nome invariato}
2. Living Hair (×4) → «Capelli Viventi» ? (nome di privilegio, nessuna resa)
3. cleric with a negative font, oracle of bones, or necromancer wizard (×3) → «chierico con una fonte negativa, oracolo delle ossa o mago necromante» {Chierico, Negativo, Oracolo, Ossa, Necromante}
4. devotion spell (lay on hands) (×3) → «incantesimo di devozione (Imposizione delle Mani)» {Imposizione delle Mani}
5. hero-god accomplishment (×3) → «impresa dell'eroe-dio» ?
6. Acute Scent or scent (×2) → «Olfatto Acuto o olfatto» {Olfatto Acuto}
7. Angelkin, Lawbringer, Musetouched, or another lineage feat associated with celestials (×2) → «Angelico, Portatore della Legge, Toccato dalle Muse o un altro talento di lignaggio associato ai celestiali» {tre nomi, Lignaggio, Celestiale}
8. blessed armament (×2) → «Armamento Benedetto» {Benedetto}
9. blessed shield (×2) → «Scudo Benedetto» {Benedetto, Scudo}
10. blessed swiftness (×2) → «Rapidità Benedetta» (approvata il 2026-11-21)
11. dragon wings sorcerer bloodline spell (×2) → «incantesimo del lignaggio stregonico Ali del Drago»
12. Fiendsbane Oath (×2) → «Giuramento Flagello degli Immondi»
13. follower of a specific religion (×2) → «seguace di una religione specifica» {Religione}
14. initial revelation spell (×2) → «incantesimo di rivelazione iniziale» {Rivelazione}
15. mortal weakness or personal antithesis (×2) → «debolezza mortale o antitesi personale» ?
16. Predictive Purchase (×2) → «Acquisto Predittivo»
17. Startling Appearance (×2) → «Apparizione Sconcertante»
18. trained in Lore about a specific terrain (×2) → «addestrato in una Conoscenza su uno specifico terreno» {Conoscenza}
19. a bloodline based on a specific type of creature → «un lignaggio basato su uno specifico tipo di creatura» {bloodline = Stirpe/Lignaggio: «lignaggio» come nelle regole (a)}
20. a bloodline that corresponds with a creature trait → «un lignaggio che corrisponde a un tratto di creatura»

### Blocco 2
21. a feat granting access to all weapons with an ancestry trait (such as elf or orc) → «un talento che concede accesso a tutte le armi con un tratto di ascendenza (come elfo o orco)» {Elfo, Orco}
22. a mature animal companion or an advanced construct companion → «un compagno animale maturo o un compagno costrutto avanzato» {Compagno Animale Maturo, Compagno Costrutto Avanzato: nomi esistenti}
23. a sphinx or living monolith with this feat performs a ritual with you → «una sfinge o un monolito vivente con questo talento esegue un rituale con te» {Rituale}
24. ability to select ancestry feats from multiple ancestries → «capacità di scegliere talenti di ascendenza da più ascendenze»
25. alignment permitted by the chosen deity → «allineamento permesso dalla divinità scelta» ? (il Remaster non ha allineamento: da decidere se lasciarlo in inglese)
26. an implement that grants a reaction → «un implemento che concede una reazione»
27. an instinct that allows you to change your additional damage from Rage to a different damage type → «un istinto che ti permette di cambiare il danno aggiuntivo di Furia in un altro tipo di danno» {Istinto, Furia}
28. Ancient Osiriani and Sphinx languages → «lingue Osiriano Antico e Sfinge»
29. animal companion that's Large or greater → «compagno animale Grande o più grande» {Compagno Animale}
30. animal companion with an agile or finesse unarmed attack → «compagno animale con un attacco senz'armi agile o accurato» {Agile, Accurata, Senz'armi}
31. Animal Empathy or the ability to speak with a type of animal → «Empatia Animale o la capacità di parlare con un tipo di animale» {Empatia Animale}
32. animal feature warden spell → «incantesimo del Custode Tratto Animale» {Tratto Animale; incantesimi del Custode L4} (deciso in L4 di lasciarlo inglese: da riconfermare)
33. any feat with the oath trait → «qualsiasi talento con il tratto giuramento»
34. any nephilim lineage feat → «qualsiasi talento di lignaggio dei nefilim» {Nefilim, Lignaggio}
35. arctic elf, cavern elf, desert elf, woodland elf, or any other elf heritage based on adapting to an environment → «elfo artico, elfo delle caverne, elfo del deserto, elfo dei boschi o qualsiasi altro retaggio elfico basato sull'adattamento a un ambiente» {quattro retaggi}
36. at least one inactive undead companion whose remains or anchor are currently in your possession → «almeno un compagno non morto inattivo i cui resti o la cui àncora sono attualmente in tuo possesso» {Compagno Non Morto}
37. at least one innate spell from a gnome heritage or ancestry feat that shares a tradition with at least one of your focus spells → «almeno un incantesimo innato da un retaggio o talento di ascendenza gnomo che condivide una tradizione con almeno uno dei tuoi incantesimi di focalizzazione» ? («focus» come termine: «incantesimo di focalizzazione»)
38. … kashrishi … → stessa frase con «kashrishi»
39. at least two other class feats from the Oozemorph archetype → «almeno altri due talenti di classe dell'archetipo Oozemorph» {Archetipo; nome invariato}
40. attended the University of Lepidstadt → «hai frequentato l'Università di Lepidstadt»

### Blocco 3
41. bakuwa lizardfolk heritage or Tian Xia origin → «retaggio lucertoloide Bakuwa o origine di Tian Xia» {Lucertoloide Bakuwa, Retaggio}
42. Bomber's field discovery, Directional Bombs, or Expanded Splash → «scoperta di campo del Bombardiere, Bombe Direzionali o Schizzo Esteso» {Scoperta di Campo, Bombe Direzionali, Schizzo Esteso}
43. born of the bones of the earth or restless as the tide → «nato dalle ossa della terra o inquieto come la marea» {Ossa, Terra}
44. budding speaker centaur heritage or the ability to cast a divine or primal spell → «retaggio centauro oratore nascente o la capacità di lanciare un incantesimo divino o primordiale» {Centauro Oratore Nascente}
45. Cel Rau, Straveika, Svetocher, or another lineage from a vampire with the Drink Blood ability → «Cel Rau, Straveika, Svetocher o un altro lignaggio di un vampiro con la capacità Bere Sangue» {Bere Sangue}
46. Celebrity Archetype → «archetipo Celebrità» {Archetipo}
47. Celebrity or Dandy → «Celebrità o Dandy»
48. Change Shape with a fox alternate form → «Cambiare Forma con una forma alternativa di volpe» {Cambiare Forma}
49. completed ritual to become a lich and crafted a soul cage → «hai completato il rituale per diventare un lich e hai creato una gabbia dell'anima» {Gabbia dell'Anima, Rituale}
50. Connections or Criminal Connections → «Contatti o Contatti Criminali» {Contatti Criminali}
51. Consults the Spirits → «Consulta gli Spiriti»
52. curriculum spells → «incantesimi del curriculum»
53. Demagogue's Calling or Thespian's Calling → «Vocazione del Demagogo o Vocazione dell'Attore» (L4: mestieri senza resa)
54. dimensional assault focus spell → «incantesimo di focalizzazione Assalto Dimensionale» {Assalto Dimensionale}
55. dokkaebi goblin heritage or Tian Xia origin → «retaggio goblin dokkaebi o origine di Tian Xia» {Goblin Dokkaebi}
56. draconic exemplar associated with a specific plane (such as a diabolic dragon or empyreal dragon) → «esemplare draconico associato a uno specifico piano (come un drago diabolico o un drago empireo)» {Esemplare Draconico, Diabolico, Drago}
57. dragon breath sorcerer bloodline spell → «incantesimo del lignaggio stregonico Soffio del Drago»
58. dragon companion with a support benefit that includes damage → «compagno drago con un beneficio di supporto che include danni» {Drago, Compagno, Supporto}
59. dragon companion with the mount special ability → «compagno drago con l'abilità speciale cavalcatura» {Cavalcatura}
60. Eclectic Sword Training → «Addestramento Eclettico con la Spada» {Addestramento}

### Blocco 4
61. Efficient Alchemy → «Alchimia Efficiente» {Alchimia}
62. Embodiment of Balance or Cleric → «Incarnazione dell'Equilibrio o Chierico» {Chierico}
63. Erutaki or Jotun language → «lingua Erutaki o Jotun»
64. Exalt → «Esaltare»
65. expert in Arcana and Crafting, or an ally with expert proficiency in those skills willing to augment you → «esperto in Arcano e Artigianato, o un alleato con competenza da esperto in quelle abilità disposto a potenziarti» ?
66. expert in Gambling Lore → «esperto in Conoscenza (Gioco d'Azzardo)» {sottotipo senza resa}
67. expert proficiency in a spear or polearm → «competenza da esperto in una lancia o in un'arma in asta» {Lancia}
68. expert proficiency in your staff → «competenza da esperto nel tuo bastone» {Bastone}
69. Exposure to the Well of Axuma → «esposizione al Pozzo di Axuma»
70. familiar or nimble or savage animal companion → «famiglio o compagno animale agile o selvaggio» {Famiglio, Compagno Animale}
71. flame stone storm or wave order → «ordine della fiamma, della pietra, della tempesta o dell'onda» {Ordine dell'Onda}
72. follower of a specific religion or philosophy → «seguace di una religione o filosofia specifica»
73. fox alternate form → «forma alternativa di volpe»
74. Grimspawn, Pitborn, Hellspawn, or another lineage feat associated with fiends → «Generato dall'Ombra, Nato nell'Abisso, Generato dall'Inferno o un altro talento di lignaggio associato agli immondi» {tre nomi, Lignaggio}
75. … or the Maelstrom → «… agli immondi o al Maelstrom»
76. Handler's Calling → «Vocazione del Domatore» (L4)
77. Hatchling Flight → «Volo del Cucciolo»
78. Hellknight Signifer Dedication → «Dedizione Signifer dei Cavalieri Infernali» {Dedizione}
79. initial deed that allows you to Interact to draw a weapon → «gesta iniziale che ti permette di Interagire per estrarre un'arma» {Interagire}
80. initial modification → «modifica iniziale»

### Blocco 5
81. ki spells → «incantesimi ki»
82. liturgist practice, at least one animist stance → «pratica del liturgista, almeno una posizione dell'animista» {Animista, Posizione}
83. low-light vision or scent → «visione crepuscolare o olfatto»
84. magnum opus → «magnum opus» (latino, invariato)
85. master in spell attack rolls and spell DCs → «maestro nei tiri per colpire con incantesimo e nelle CD degli incantesimi»
86. Megavolt → «Megavolt» (nome invariato?)
87. mortal weakness → «debolezza mortale» ?
88. must have earned the trust of a saumen kar who initiates you into the archetype → «devi esserti guadagnato la fiducia di un saumen kar che ti inizia all'archetipo» {Archetipo}
89. nagaji venomous spit unarmed attack → «attacco senz'armi sputo velenoso dei nagaji» {Senz'armi}
90. necromancer initial school spell or death initial domain spell → «incantesimo di scuola iniziale del necromante o incantesimo di dominio iniziale della morte» {Necromante, Morte}
91. of verse unbroken or peerless under heaven → «di versi ininterrotti o impareggiabile sotto il cielo» (epiteti dell'Esemplare)
92. one or more Diacritic runes → «una o più rune Diacritiche»
93. one or more stance impulses that affect your kinetic aura → «uno o più impulsi di posizione che influenzano la tua aura cinetica» {Aura Cinetica, Impulsi, Posizione}
94. permanent unarmed claw or talon attack (such as one granted by your ancestry or a graft) → «attacco senz'armi permanente con artiglio o unghione (come uno concesso dalla tua ascendenza o da un innesto)» {Innesto}
95. plunderer of the hive's riches → «saccheggiatore delle ricchezze dell'alveare»
96. quillcoat shisk or quill unarmed attack → «shisk dal manto di aculei o attacco senz'armi con aculei» {Shisk Manto di Aculei}
97. Ricochet Stance → «Posizione del Rimbalzo» {Posizione}
98. Rivethun Practitioner → «Praticante Rivethun»
99. Ruffian Rogue → «Furfante Teppista» {Rissoso}
100. seneschal witch → «strega siniscalco» {Siniscalco, Strega}

### Blocco 6
101. Soulsight → «Visione dell'Anima»
102. Spirit Familiar → «Famiglio Spirituale» {Spirito, Famiglio}
103. strongjaw kobold heritage, venomtail kobold heritage, Dracomancer, or Kobold Breath → «retaggio coboldo mascella forte, retaggio coboldo coda velenosa, Dracomante o Soffio del Kobold» {tutti già tradotti: manca solo la frase «heritage» in elenco}
104. Stunning fist → «Pugno Stordente»
105. swimming animal heritage, aquatic → «retaggio di animale nuotatore, acquatico» {Animale Nuotatore, Acquatico}
106. tailless alternate form → «forma alternativa senza coda»
107. tempest surge order spell → «incantesimo dell'ordine Ondata della Tempesta» {Ondata della Tempesta}
108. trained in Belkzen Lore, Orc Lore, Orc Pantheon Lore, or (at the GM's discretion) a related Lore skill → «addestrato in Conoscenza (Belkzen), Conoscenza Orchesca, Conoscenza (Pantheon Orchesco) o, a discrezione del GM, un'abilità di Conoscenza correlata» {Orc Lore, Orc Pantheon Lore}
109. trained in Driving Lore → «addestrato in Conoscenza (Guida)»
110. trained in Elven Lore or Society → «addestrato in Conoscenza (Elfica) o Società»
111. trained in Medicine or Tian Xia Lore → «addestrato in Medicina o Conoscenza (Tian Xia)» {Medicina}
112. trained in Nature or Cave Worm Lore → «addestrato in Natura o Conoscenza (Verme delle Caverne)» {Natura}
113. trained in Zevgavizeb Lore → «addestrato in Conoscenza (Zevgavizeb)»
114. trained with at least one of the following weapons: staff, bo staff, halfling sling staff, or any weapon in the spear or polearm group (referred to in this archetype as "your staff") → «addestrato in almeno una delle armi seguenti: bastone, bastone bo, bastone-fionda da halfling o qualsiasi arma del gruppo lance o armi in asta (in questo archetipo chiamata «il tuo bastone»)» {Bastone Bo, Bastone-Fionda da Halfling}
115. trespasser in death's realm → «intruso nel regno della morte»
116. Wholeness of Body → «Integrità del Corpo»
117. whose cry is thunder or dancer in the seasons → «il cui grido è tuono o danzatore delle stagioni»
118. worships Pharasma or a psychopomp usher → «adora Pharasma o un accompagnatore psicopompo» ? {Psicopompo}
119. Yaksha heritage with an edict that requires you to confront a certain type of creature → «retaggio Yaksha con un editto che richiede di affrontare un certo tipo di creatura»
120. you are an Ilverani elf → «sei un elfo Ilverani» {Elfo}

### Blocco 7
121. you are dead and were mummified (by natural or ritualistic means) → «sei morto e sei stato mummificato (in modo naturale o rituale)»
122. You died and returned as a ghost → «Sei morto e sei tornato come fantasma»
123. You died and were animated as a husk zombie → «Sei morto e sei stato animato come zombie guscio» ?
124. You follow the Laws of Mortality → «Segui le Leggi della Mortalità»
125. You have a long prehensile tongue or a tail. At the GM's discretion, similar flexible appendages, such as tentacles, can be used to qualify instead → «Hai una lunga lingua prensile o una coda. A discrezione del GM, appendici flessibili simili, come i tentacoli, possono soddisfare il requisito»
126. you have a metal or ceramic body → «hai un corpo di metallo o di ceramica»
127. you have a united companion with a specialization → «hai un compagno unito con una specializzazione» {Compagno}
128. you have an animal companion or pet → «hai un compagno animale o un animale domestico» {Compagno Animale, Animale Domestico}
129. you have attempted a saving throw against a creature's petrifying gaze or a similar ability or have identified a creature with such an ability in combat → «hai tentato un tiro salvezza contro lo sguardo pietrificante di una creatura o un'abilità simile, o hai identificato in combattimento una creatura con una tale abilità»
130. You have been petrified by an enemy → «Sei stato pietrificato da un nemico» {Pietrificato}
131. you have been targeted by a creature's auditory ability that affects an area or have identified a creature with an auditory ability that affects an area → «sei stato bersaglio di un'abilità uditiva di una creatura che ha effetto su un'area, o hai identificato una creatura con un'abilità uditiva ad area» {Uditivo}
132. you have befriended a spirit guide and it bonded with you using its Bond with Mortal ability → «hai fatto amicizia con una guida spirituale ed essa si è legata a te con la sua capacità Legame con il Mortale» {Spirito}
133. you have broken or forsaken the Aldori swordpact → «hai infranto o abbandonato il patto della spada degli Aldori»
134. you have deactivated a creature's regeneration for at least 1 round or have identified a creature with regeneration in combat → «hai disattivato la rigenerazione di una creatura per almeno 1 round, o hai identificato in combattimento una creatura con rigenerazione»
135. you have encountered a creature who has kept fighting or dealt damage after being reduced to 0 Hit Points (such as via death throes or Ferocity) or have identified a creature with such an ability in combat → «hai incontrato una creatura che ha continuato a combattere o a infliggere danni dopo essere stata ridotta a 0 Punti Ferita (per esempio con gli spasmi di morte o la Ferocia), o hai identificato in combattimento una creatura con una tale abilità» ? (death throes)
136. you have seen a creature deal electricity damage with an unarmed Strike or have identified a creature capable of dealing electricity damage with an unarmed Strike in combat → «hai visto una creatura infliggere danni da elettricità con un Colpo senz'armi, o hai identificato in combattimento una creatura capace di farlo» {Elettricità, Senz'armi, Colpire}
137. you have seen a creature use an ability that lets them Stride and Strike as a single action (such as Pounce) or have identified a creature with such an ability in combat → «hai visto una creatura usare un'abilità che le permette di Muoversi e Colpire con una sola azione (come Balzo), o hai identificato in combattimento una creatura con una tale abilità» {Muoversi, Colpire}
138. you have seen a creature use Rend or have identified a creature that has Rend in combat → «hai visto una creatura usare Lacerare o hai identificato in combattimento una creatura con Lacerare»
139. you have seen a creature use Trample or have identified a creature with Trample in combat → «hai visto una creatura usare Travolgere o hai identificato in combattimento una creatura con Travolgere»
140. You have succeeded at an important task given by a dragon such as procuring a special treasure for their hoard → «Hai portato a termine un compito importante affidato da un drago, come procurare un tesoro speciale per la sua collezione» {Drago}

### Blocco 8
141. you have taken the last name of Aldori, sworn to the Aldori swordpact, and demonstrated skill at swordplay by winning a duel using only a sword in the presence of an Aldori swordlord → «hai preso il cognome Aldori, hai giurato sul patto della spada degli Aldori e hai dimostrato abilità con la spada vincendo un duello usando solo una spada alla presenza di un signore della spada degli Aldori» {Signore della Spada Aldori}
142. You helped to lay a haunt, ghost, or spirit to rest → «Hai aiutato a placare una infestazione, un fantasma o uno spirito» {Spirito}
143. You helped to save a fey from a terrible fate → «Hai aiutato a salvare una fata da un destino terribile»
144. You made a bargain with a devil or won a legal case or other similar duel of wits against a devil → «Hai stretto un patto con un diavolo o hai vinto una causa legale o un altro duello di ingegno simile contro un diavolo»
145. You must have a signature trick → «Devi avere un trucco distintivo»
146. you own a beast gun and have slain the type of creature associated with your beast gun in a fair hunt → «possiedi un'arma da fuoco bestiale e hai ucciso il tipo di creatura associato alla tua arma da fuoco bestiale in una caccia leale»
147. you possess a Strike from a nagaji heritage or ancestry feat that deals poison damage → «possiedi un Colpo da un retaggio o da un talento di ascendenza nagaji che infligge danni da veleno» {Veleno, Colpire}
148. You were a killed by a vampire drinking your blood → «Sei stato ucciso da un vampiro che ha bevuto il tuo sangue»
149. you were afflicted with the curse of the werecreature → «sei stato afflitto dalla maledizione del mannaro» {Maledizione}
150. You were killed by ghoul fever → «Sei stato ucciso dalla febbre dei ghoul»
151. you were not afflicted with the curse of the werecreature → «non sei stato afflitto dalla maledizione del mannaro»
152. You've been brought to 0 Hit Points by an enemy that has the air trait or an enemy's ability that has the air trait → «sei stato portato a 0 Punti Ferita da un nemico con il tratto aria o dall'abilità di un nemico con il tratto aria» {Aria}
153. … the cold trait … → «… tratto freddo …» {Freddo}
154. … the fire trait … → «… tratto fuoco …» {Fuoco}
155. … the water trait … → «… tratto acqua …» {Acqua}
156. You've been reduced to 0 Hit Points by an enemy with the void trait → «sei stato ridotto a 0 Punti Ferita da un nemico con il tratto vuoto» {Vuoto}
157. You've partied extensively with an azata or entered a romantic relationship with an azata → «Hai festeggiato a lungo con un azata o hai avuto una relazione sentimentale con un azata»
158. your animal shape has a land Speed only → «la tua forma animale ha solo una Velocità sul terreno» {Forma Animale, Velocità}
159. your animal shape is not Small → «la tua forma animale non è Piccola» {Forma Animale}
160. Your eidolon has an unarmed attack with the shove or trip trait → «Il tuo eidolon ha un attacco senz'armi con il tratto spingere o sgambettare» {Eidolon, Spingere, Sgambettare, Senz'armi}

## Parte 1 (fatta): descrizioni dei cuori incantati
23 descrizioni in `src/data/i18n/equipment.it.json` (chiave = `_id`), 8 famiglie: Bilanciere Cerebrale, Campanella Allegra, Mezzaluna Sterminamorte, Fiala Energizzante, Mano Soccorritrice, Girandola Idratante, Lingua d'Argento, Calice Assetato (base, Superiore e Maggiore). Formato di Occhio Onniveggente; nomi di oggetti e incantesimi dai nomi già tradotti; `@UUID`, `@Damage`, `@Check`, `[[/r …]]`, `[[/act demoralize]]` intatti; nessuna distanza. `spellheartDescriptionsIt.test.ts`: lista chiusa svuotata. Note: nella Girandola Idratante il dato inglese dice «Activating the enduring helix» (refuso): reso «Attivando la girandola idratante»; nella Fiala Energizzante Superiore «lightning lasso» è senza link nei dati: nome italiano «Lazo di Fulmini» in chiaro.

## Checklist 1-16 (rilettura)
Toccano il lotto: **15 (tutte le strade dello stesso dato)**: i prerequisiti localizzati passano da `localizePrerequisite` (talenti, carte dei talenti, requisiti non soddisfatti `unmetFeatPrereqs`, validatore); le regole stanno in coda a `localizePrerequisitePhrase`, quindi nessun testo già tradotto cambia (test L3, L4, Magus, Dedizioni, Jalmeri verdi) e ogni lettore vede la stessa resa; **16 (collisioni)**: nessuna chiave nuova, nessuna deduplica; le mappe dei retaggi sono per nome minuscolo (prima occorrenza vince). Le altre voci non riguardano (nessuno storage, nessun tiro, nessun dato di gioco).

## Test visti rossi prima del fix
Tutte le 96 coppie di `prerequisitesT1It.test.ts` erano «rosse» prima del lotto: lo stato prima era `localizePrerequisite(p, 'it') === p` per ognuna (la scansione parte proprio da quella condizione: 259 testi uguali all'inglese). Il ratchet di `prerequisitesL3It.test.ts` (259 / 301) è sceso a 163 / 191. Per le descrizioni dei cuori incantati: la lista chiusa `NOT_YET_TRANSLATED` conteneva le 8 famiglie.

## Verifiche
- `tsc -b` ed eslint (file toccati) puliti; vitest (maxForks=2): prerequisiti T1, L3, L4, Magus, Dedizioni, Jalmeri, `archetypeLowLabels`, `unmetFeatPrereqs`, `prereqValidatorArchetypeText` 171 test verdi; cuori incantati 58 verdi.
- `test:guardie`: vedi il messaggio finale.
- Non verificato: resa nel browser (scheda talento con prerequisito, carta di un cuore incantato; 1440 e 375 px).
