# Nomi italiani delle creature, lotto 3 (d, e, f, g)

## Esito
Fatto. Branch `claude/nomi-creature-3`, riportato con un rebase su `a2bd5e4f5` (base corretta del coordinatore). Cambiano solo `src/data/i18n/creature-names/lotto-3.json` e questo report. Sulla nuova base il conteggio del lotto è **0**.

- Nomi del lotto all'inizio: **489** sulla base vecchia, **473** su quella corretta.
- Tradotti (`names`): **272**.
- Lasciati in originale (`original.names`): **196**.
- Con i 5 risolti da Weak/Elite fanno 473, cioè tutto il lotto sulla base corretta.
- Risolti da soli con la regola Weak/Elite, senza una voce propria: **5**.
  - Elite Commodore Sticky Fingers;
  - Elite Lively Commodore Sticky Fingers;
  - Elite Trained Vulkariki Eidolon;
  - Weak Hound Echo;
  - Weak Cacophonous Hound Echo.
- 16 nomi stavano già in `creatures-summon.json` con la resa uguale all'inglese: Doru, Drider, Elegecide, Esipil, Ettin, Festrog, Flumph, Fuath, Gathganara, Gendarme, Ghast, Ghoul, Golem, Gorilla, Grig, Grimple.
  - Sulla base vecchia restavano nel conteggio; con `a2bd5e4f5` contano come decisi.
  - Il file del lotto non li tocca.

## File e comportamento
`lotto-3.json` è letto da `creatureNames.ts` e da `creatureOriginal.ts`. I nomi compaiono subito in italiano nell'archivio GM, nelle evocazioni e nell'iniziativa. I qualificatori tra parentesi e Weak/Elite seguono le regole esistenti, per esempio «Ghoul delle Pozzanghere» ed «Eco di Segugio Debole».

**Maiuscole.** Iniziali maiuscole, articoli e preposizioni minuscoli, come le 2.055 voci esistenti (regola 2 di `lotti-nomi-creature.md`, confermata dal coordinatore): «Golem di Carne», «Guardia della Balena Nera», «Occhio Più Acuto di Aslynn». Una scansione del file non trova altre parole minuscole fuori da articoli e preposizioni (le parole inglesi «of» dei nomi delle organizzazioni restano come sono).

## Allineamento ai testi italiani già tradotti
Controllo chiesto dal coordinatore con `confronta-nomi-lotto.cjs . 3 --genere`. Dove i testi delle creature avevano già una resa, la tabella ora la segue.

**Passati all'originale (9).** Nei testi tradotti il nome resta in inglese:
- Chaos Gulgamodh, Dead Faine, Facade, Froglegs;
- Rain In Cloudy Day, Spectral Devil («lo Spectral Devil»), Stone Ghost (PNG unico), The First Faithful, The Gardener.

Demontangle, Gray Death, Hound Echo e Mistress Dusklight, prima passati all'originale, sono di nuovo tradotti dopo la revisione (vedi «Revisione #533»). Per questi i testi vanno allineati alla tabella.

**Rese cambiate per seguire i testi (11):**
- Cacophonous Hound Echo → Eco di Segugio Cacofonica (i testi dicono «eco di segugio»);
- Ghostknife Gardener → Giardiniere Ghostknife; Tough Ghostknife Gardener → Giardiniere Ghostknife Robusto;
- Graverobber → Tombarolo;
- Naiad Water Defender / Guardian → Difensora / Guardiana delle Acque Naiade;
- Old Drakauthix → Vecchio Drakauthix;
- Pirate Goblin → Pirata Goblin;
- Potted Violet Etheroot (Well-Fed) → Radice Eterea Viola in Vaso (Ben Nutrita);
- Tough Puddles Ghoul → Ghoul Robusto delle Pozzanghere.

Shobhad Enforcer resta **Esecutore Shobhad**, come il glossario (decisione del coordinatore). È il testo che dice «sicario» a dover cambiare.

**Discordanze residue, non da correggere nella tabella:**
- Dog, Forager, Guide, The Dance, The Fool: sono parole comuni in testi di altre creature (l'arpia foraggiatrice, «dance» delle danze, i crucidaemon…). Falsi positivi.
- Puddles Ghoul: l'unica discordanza è il testo della variante Tough, già allineato.

**Testi da cambiare (non toccati; li passa il coordinatore a un'altra sessione):**
- Wereant Disciple: un testo dice «un discepolo wereant» (Primordiale, intelligenza alveare). Gli altri 3 testi e il glossario usano «discepolo formica mannara».
- Shobhad Enforcer: «sicario shobhad» → «esecutore shobhad».
- Hound Echo: i testi che lasciano «hound echo» → «eco di segugio».
- Demontangle, Gray Death, Mistress Dusklight: dove i testi li lasciano in inglese → «groviglio demoniaco», «morte grigia», «Signora Dusklight».

**Genere** (conteggio she/he nella description Foundry):
- Donne: Dura (Dura Determinata), Oloranvis Elvanna (Disillusa), Danika (l'Audace), Arsiella Dei («Comandante» è invariabile), Hesla, Telandia (Regina), The Dance (La Danza), il fantasma di 287 e quello di Eloise («Fantasma» va bene).
- Faine è maschile, ma ora resta in originale.
- Prince Doriel: 1 contro 1, il titolo inglese è maschile e resta «Principe».
- **Ricerca di «female» / «male» nei blurb Foundry di tutti i nomi tradotti** (dopo la revisione): l'unico titolo da volgere al femminile è **Risen Runelord of Envy → Signora delle Rune dell'Invidia Risorta** («Variant female risen runelord»).
  - Femminili anche Danika, Lakkai (Female xulgath leader), Telandia e la Sorella del Bloodshot Eye, ma i loro epiteti e titoli sono già corretti o invariabili.
  - Maschili Aives, Drazmorg, l'Entodemonologo e l'Esecutore degli Oaksteward.

## Revisione #533 (0 alte, 4 medie, 4 basse): correzioni
- **M1:** Risen Runelord of Envy → Signora delle Rune dell'Invidia Risorta. Ricontrollati tutti i titoli con «female» nel blurb: nessun altro caso.
- **M2:** Shobhad Enforcer → Esecutore Shobhad (glossario).
- **M3:** Hound Echo → Eco di Segugio (tolto dall'originale); Cacophonous Hound Echo → Eco di Segugio Cacofonica. Weak (Cacophonous) Hound Echo → «Eco di Segugio (Cacofonica) Debole», per la regola Weak.
- **M4:** Demontangle → Groviglio Demoniaco, Gray Death → Morte Grigia, Gritblight → Avvizzitore di Graniglia (tutti e tre tolti dall'originale). Stone Ghost resta in originale.
- **B1:** Mistress Dusklight → Signora Dusklight (tolta dall'originale).
- **B2:** Zuntishan Guard → Guardia di Zuntisha; Nwanyian Defender → Difensore di Nwanyi. Oaksteward resta.
- **B3:** Elven Fence → Ricettatore Elfico.
- **B4:** frasi superate del report aggiornate (conteggi, tabella, casi dubbi, browser).

## Nomi DA DIRE
Rese già fissate nel glossario o nei testi delle tranche, riprese così come sono (solo le maiuscole): non sono nuove. Le elenco perché si possano controllare:
- **Golem:** golem di carne / d'argilla / alchemico (danneggiato, fatiscente) / di pietra / di carogne / di ghiaccio / di legno / fossile / di mitral / di adamantio.
- **Dracolisco:** nero / blu / verde.
- **Esecutore e simili:** Efreeti Esaurito; Esecutrice / Sgherro delle Daughters of Cocytus; Scagnozzo dei Bloody Barber; Sgherro Noppera-bo.
- **Clockwork:** Smaltitore / Fabbricatore / Tiratore a Orologeria.
- **Stirpi e organizzazioni:** Parlaverde Grippli; Sfondaporte Graylok; Sacerdote della Forgia Hryngar; Dominatore Urdefhan; Discepolo Thresholder; Discepolo di Rai Sho; Discepolo Formica Mannara.
- **Mangia- e divoratori:** Mangiafortuna; Mangiasventure; Mangiaveleni; Divoratore di Portali.
- **Dhuthorex:** delle Acque Profonde / del Terrore.
- **Dal glossario:** Difensore d'Oro (e la Guarnigione); Occhio (più Acuto) di Aslynn; Generale Nanico; Guardia di Corte (Elven Court Guard, come da glossario); Tuffatore della Terra / Guardiano delle Uova Coboldo; Abbagliatore; Duellante Impareggiabile; Fext della Cicatrice Magica; Famiglio Fetido (Gigante); Occhietto; Spora Scintillante; Guecubu del Gelo Nero; Scarto Forgiacarne; Pistolero dei Powderkeg Punk; Aquila Gigante Convergente; Capitano della Guardia; Rosicatore Ghoul; Ghoul Leshy; Banda Goblin; Temerario Gnomo; Anziano / Tessitore del Fato Anadi; Graffito Vivente; Mastino da Guerra Abissale; Eidolon Capra; Giardinieri Grigi; Pozzo delle Vesciche; Balena Nera; Pozzanghere; Sorella del Bloodshot Eye.

**Scelte nuove, inglese → proposta (consigliata):**

| inglese | proposta |
|---|---|
| Fence | Ricettatore (come «Occhio del Ricettatore») |
| Elven Fence / Ninth Army Fence | Ricettatore Elfico / Ricettatore della Ninth Army |
| Demonologist (Greater / Orcish / Studied Orcish) | Demonologo (Superiore / Orco / Orco Erudito) |
| Entodemonologist (Arrogant) | Entodemonologo (Arrogante) |
| Ghost (287's, Powerful, Ardande, Eloise's, Phytomancer, Wailing) | Fantasma di 287 / Fantasma Potente di 287 / Fantasma Ardande / di Eloise / Fitomante / Lamentoso |
| Guard (Batkin, Black Whale, Boggard, Living, Ninth Army, Porphyry, Seugathi, Vigilant, Jackal, Zuntishan, Revinus's Guards) | Guardia Batkin / della Balena Nera / Boggard / Vivente / della Ninth Army / di Porfido / Seugathi / Vigile / Sciacallo / di Zuntisha; Guardie di Revinus |
| Bloody / Unstable Skeleton Guard | Scheletro Guardia Insanguinato / Instabile |
| Grim Rictus Bridge Guard | Guardia del Ponte dei Grim Rictus |
| Guardian (Deep Shadow, Girtablilu, Reinforced Animated, Rooftop, Pathfinder; Vampire) | Guardiano d'Ombra Profonda / Girtablilu / Animato Rinforzato / dei Tetti / Pathfinder; Vampiro Guardiano |
| Defender (Aspis, Pathfinder, Nwanyian) | Difensore dell'Aspis / Pathfinder / di Nwanyi |
| Naiad Water Defender / Guardian | Difensora / Guardiana delle Acque Naiade (dai testi) |
| Enforcer (Gray Gardener, Oaksteward, Scarlet Triad, Shobhad, Veteran Onyx Alliance) | Esecutore dei Giardinieri Grigi / degli Oaksteward / della Scarlet Triad / Shobhad / Veterano dell'Onyx Alliance |
| Gray Gardener Director General | Direttore Generale dei Giardinieri Grigi |
| Disciple (Ascended, Devil's, Dispatch, Jorogumo) | Discepolo Asceso / del Diavolo / Messaggero / Jorogumo |
| Drake (Demonic Ocean, Enormous Flame, Growling / Menacing / Mutant / Sun-Scorched Shadow, Starved Sea) | Drake Oceanico Demoniaco / di Fiamma Enorme / d'Ombra Ringhiante / Minaccioso / Mutante / Bruciato dal Sole / Marino Affamato |
| Dream (Enraged, Heartbroken, Faded / Lesser Animate, of Doom) | Sogno Infuriato / dal Cuore Spezzato / Animato Sbiadito / Animato Inferiore / di Rovina |
| Hound Echo (Cacophonous) | Eco di Segugio (Cacofonica), come nei testi |
| K. H. W.'s Echo | Eco di K. H. W. |
| Eidolon (Sharktopus, Vulkariki, Trained, Two-/Three-Headed Goat) | Eidolon Squalpolpo / Vulkariki / … Addestrato / Capra a Due / a Tre Teste |
| Ghoul (Esobok, Goblin, Leng, Profane, Puddles, Tough Puddles, Dread Leshy) | Ghoul Esobok / Goblin / di Leng / Profano / delle Pozzanghere / Robusto delle Pozzanghere / Leshy del Terrore |
| Iron / Glass / Solar Glass Golem | Golem di Ferro / di Vetro / di Vetro Solare |
| Numerian Adamantine Golem / Numerian Guthallah | Golem di Adamantio Numeriano / Guthallah Numeriano |
| Drow Bodyguard Golem / Dyzallin's Golem / 'Zombie' Flesh Golem | Golem Guardia del Corpo Drow / Golem di Dyzallin / Golem di Carne 'Zombie' |
| Red Dracolisk | Dracolisco Rosso |
| Gargarthezul (Damned, Greater, Damned Greater, Immoral) | Gargarthezul Dannato / Superiore / Superiore Dannato / Immorale |
| Sickly Eshmok | Eshmok Malaticcio |
| Burned-Out / Run-Down Efreet | Efreeti Esaurito (glossario) / Efreeti Logoro |
| Raised Draugr | Draugr Risorto |
| Kellid Graveknight | Cavaliere Tombale Kellid |
| Devil (False, Sandpoint) | Falso Diavolo / Diavolo di Sandpoint |
| Gorgon | Gorgone |
| Goldmonger (Experienced) | Mercante d'Oro (Esperto) |
| Auto-Greeter (Rusty) | Accoglitore Automatico (Arrugginito) |
| Frostripper | Squarciagelo |
| Demontangle / Gray Death / Gritblight | Groviglio Demoniaco / Morte Grigia / Avvizzitore di Graniglia (revisione) |
| Potted Violet Etheroot (Well-Fed) | Radice Eterea Viola in Vaso (Ben Nutrita) (dai testi) |
| Old Drakauthix / Pirate Goblin | Vecchio Drakauthix / Pirata Goblin (dai testi) |
| Primordial Envy | Invidia Primordiale |
| Fiendish Flock / Zombie Crow Flock | Stormo Immondo / Stormo di Corvi Zombie |
| Fungal Flytrap / Fungal Marsh Giant | Dionea Fungina / Gigante delle Paludi Fungino |
| Phalanx Formation | Formazione a Falange |
| Scamp Flood | Inondazione di Scamp |
| Demolitionist / Forager / Guide / Gunsmith / Graverobber / Plague Doctor | Demolitore / Foraggiatore / Guida / Armaiolo / Tombarolo (dai testi) / Medico della Peste |
| Drunken / Buso Farmer | Contadino Ubriaco / Buso |
| Seaborn Fisher | Pescatore Nato dal Mare |
| Tired Dockhand / Iron Ring Deckhand | Scaricatore di Porto Stanco / Mozzo dell'Iron Ring |
| Halfling Druid / Rancorous Druids | Druido Halfling / Druidi Rancorosi |
| Chelaxian Fighter / Devilcaster | Guerriero / Evocadiavoli Chelaxiano |
| Assassins' Guild Grenadier | Granatiere della Gilda degli Assassini |
| Blisterwell Gaoler | Carceriere del Pozzo delle Vesciche |
| Gilded Gunner Goon | Scagnozzo dei Gilded Gunner |
| Silver Devil Delinquent | Delinquente dei Silver Devil |
| Morlock Engineer / Kovintus Geomancer | Ingegnere Morlock / Geomante Kovintus |
| Serpentfolk Granitescale | Scagliagranito Uomo Serpente |
| Xulgath Deepmouth / Gutrager | Boccaprofonda / Furiaviscere Xulgath |
| Angheuvore Flesh-Gnawer | Rosicacarne Angheuvore |
| Relictner Eroder | Erosore Relictner |
| Ghostknife Gardener (Tough) | Giardiniere Ghostknife (Robusto) (dai testi) |
| Reborn Devotee / Restored Doll | Devoto Rinato / Bambola Restaurata |
| Phantom Gecko / Vengeful Ember Fox / River Elasmosaurus | Geco Fantasma / Volpe di Brace Vendicativa / Elasmosauro di Fiume |
| Demonbred Bottlenose Dolphin | Tursiope Nato dai Demoni |
| Empowered Daeodon | Daeodonte Potenziato |
| Ferocious Zombie Grindylow | Grindylow Zombie Feroce |
| Void Zombie Explorer / Zombie Desecrator | Esploratore Zombie del Vuoto / Zombie Profanatore |
| Mythic Gogiteth / Griffon / Phoenix Flame | Gogiteth Mitico / Grifone Mitico / Fiamma della Fenice Mitica |
| Manifestation of Dahak (Lesser) | Manifestazione (Inferiore) di Dahak |
| Risen Runelord of Envy | Signora delle Rune dell'Invidia Risorta (femmina nel blurb) |
| Champion of Deskari (Deadly) / Deskari Fantatic | Campione (Letale) di Deskari / Fanatico di Deskari |
| Firebrand Brass Dragon | Drago d'Ottone Incendiario (il tipo «Firebrand Brass» non c'è in `dragonKinds`: voce intera) |
| Golarion's Finest | I Migliori di Golarion |
| Fenton's Faithful | Fedele di Fenton |
| The Dance / The Fool | La Danza / Il Matto |
| Grandmama / Dog | Nonnina / Cane |
| Irovetti's Fetch / Kargstaad's Giant / Tiger Lord Hill Giant | Fetch di Irovetti / Gigante di Kargstaad / Gigante delle Colline Tiger Lord |
| Kayajima Guardian Dogu | Dogu Guardiano di Kayajima |
| Witch's Eye / Witch's Gaze | Occhio / Sguardo della Strega |

**PNG con titolo o epiteto** (si traducono solo le parole comuni):
- Capitano Fraez Furibondo; Comandante Arsiella Dei; Principe Doriel; Regina Telandia Edasseril.
- Commodoro Sticky Fingers (Vivace); Danika l'Audace; Dura Determinata (la PNG è femminile nei dati).
- Oloranvis Elvanna Disillusa (femminile); Yollen Frivetti Potenziato; Dohv-Dranna Stabilizzato.
- Foroxicks Arrogante; Firmagor Infuriato; Bul-Gae Possente; Drazmorg il Dannato.
- Kip il Druido; Vaggas il Fanatico; K'zaard il Mandriano.
- Aives il Drago di Fumo; Hesla, la Brace Spezzata; Kothogaz, Danza della Disarmonia.
- Omertius, il Rigonfio / il Divoratore; Tarrasque, il Motore dell'Armageddon; Vintalax, il Dio Putrescente; Xotani, il Sanguinafuoco.
- Otehika Mangiacenere; Zdagren Mezzorecchio; Lakkai Zanna Sola.
- Nonno Draighean; Capo Gracidante Globblit Mangiascinchi; Signora Dusklight.

## Casi dubbi
- **Pappy Draighean → Nonno Draighean.** Alternativa: «Papà Draighean».
- **Croakchief Globblit Skink-eater → Capo Gracidante Globblit Mangiascinchi.** Alternativa: tutto in originale.
- **Lakkai One-Fang → Lakkai Zanna Sola.** Alternativa: «Lakkai Unazanna».
- **In originale nonostante una parte comune:**
  - Helg Eats-The-Eaters: epiteto lungo, non trovato tradotto altrove.
  - Shaldar Falls-Far: nome tribale.
  - Lord Guirden: «Lord» si usa anche in italiano.
  - Maralictor Petra Fidena: grado dei Cavalieri Infernali senza resa italiana nell'app.

  Se il coordinatore preferisce, si traducono.
- **Elven Court Guard → Guardia di Corte.** Il glossario toglie «Elven». Se serve distinguerla, «Guardia di Corte Elfica».
- **Firebrand Brass Dragon.** Un tipo di drago «Firebrand Brass» in `dragonKinds` non serve: è una sola creatura del blog.

## Scelte di originale, per gruppi (196)
- **PNG e creature uniche con nome proprio** (circa 130): Darius, Drusilla, Gaetane, Grendel, Eltha Embercall, Hannis Drelev, Yollen Frivetti, …
- **Specie e tipi di creatura senza resa italiana** (nomi di Golarion, come nel glossario: «restano in originale»):
  - Daelum, Dajermube, Deculi, Degholau, Deimostride, Derakni, Desa-Desa, Desmohund (glossario), Devasance, Dramofir, Dromornis, Drthak, Duende, Durnolith;
  - Eunemvro, Excorion (glossario: «excorion esemplare»), Gashadokuro, Gbahali, Getidline, Gholdako, Gliminal, Gokeki, Golgopo, Graul, Grauladon, Grootslang, Gumiho, Guecubu, Gruntch, Guhdggi, Gnagrif, Froghemoth, Fulthrethu, Gargarthezul, Eshmok;
  - Hantu Denai, Shui Gui, Dalgyal Gwishin, Sié Goluo.
- **Prestiti già in uso:** Djinni, Efreeti (come «Magia dei Djinni» e «Magia dell'Efreeti» di `translations.ts`), Doppelganger, Demilich (come «Gemme Oculari del Demilich»), Fluxwraith (wraith resta), Dynamo (glossario), Kallas Devil (glossario: «la Kallas Devil»).
- **Advanced Eltha Embercall (9-10)/Eltha Embercall.** È un nome base anomalo dei dati: il gruppo tra parentesi non è in coda. È un nome proprio.

## Comandi eseguiti (con risultato)
- `npx vitest --run src/utils/creatureNameLots.test.ts src/utils/creatureNames.unique.test.ts src/utils/creatureOriginal.test.ts src/utils/summonLocalization.test.ts --poolOptions.forks.maxForks=2`, con `NOMI_LOTTO=3`: 4 file e 38 test verdi. Sulla base vecchia il lotto 3 è sceso da 489 a 16 nomi; dopo il rebase su `a2bd5e4f5` lo stesso comando dà **0** (4 file e 38 test verdi).
- `npm run test:guardie -- --skip-audit`: vedi la riga qui sotto.
- test:guardie: **verde in 504 s** (9,2 minuti), con `-- --skip-audit`, lanciato dopo un'attesa di 10 minuti con il PC libero.
  - Il giro è partito mentre allineavo `lotto-3.json` ai testi. Cambiavano solo rese e lo spostamento di 13 nomi all'originale; nessuna chiave nuova.
  - Per questo ho rilanciato sul file definitivo i 4 test del lotto: verdi, lotto 3 = **0**.
- Dopo la revisione #533 ho cambiato solo rese e spostato 5 nomi dall'originale a `names`. Rilanciati i 4 test del lotto: 4 file e 38 test verdi, lotto 3 = **0**. test:guardie non è stato rilanciato: i file toccati sono gli stessi e le guardie che leggono questo file sono i 4 test del lotto.
- Ricerca del genere: script di sola lettura nello scratchpad sui blurb Foundry dei nomi tradotti, «female|woman|male|man».
- Confronto con i testi tradotti: `node confronta-nomi-lotto.cjs . 3 --genere` (script del coordinatore, sola lettura). L'esito è nella sezione «Allineamento».

## Checklist
1. Test rosso prima del fix: n.a. Sono solo dati, nessun test nuovo; le guardie esistenti hanno controllato il file.
2. Stringhe in entrambe le lingue: sì. Il file aggiunge le rese italiane; l'inglese resta la chiave.
3. Nomi inglesi nell'interfaccia italiana: sì. Restano in inglese solo gli originali voluti.
4. Slug e `_id`: n.a. Le chiavi sono nomi.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì. I nomi si applicano solo alla resa, la creatura salvata non cambia (lo verifica un test di `summonLocalization`).
8. Desktop e mobile: n.a., stessa funzione di resa.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì. Conteggi presi dal test (0 residui sulla nuova base) e dal file.
11. Regola dal manuale: n.a. Sono nomi; il genere è verificato sui blurb e sulle description Foundry (Risen Runelord of Envy al femminile).
12. Advisor: non consultato (vedi «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì. I 4 file della regola 8 di `lotti-nomi-creature.md`.
15. Tutte le strade dello stesso dato: archivio, evocazioni e iniziativa leggono `creatureNameIt`. Weak/Elite e i qualificatori sono controllati dal conteggio 0 sui 5 nomi derivati.
16. Collisioni e doppioni: sì. `creatureNames.unique.test.ts` è verde, nessun doppione nuovo.

## Test visti rossi prima del fix
Nessuno: il lavoro è solo dati, coperto dalle guardie esistenti (verdi).

## Da ricontrollare nel browser
- Archivio GM in italiano, ricerca «Golem»: «Golem di Carne», «Golem d'Argilla», «Golem di Ferro» al posto di Flesh / Clay / Iron Golem.
- Archivio GM, ricerca «Hound Echo»: «Eco di Segugio Cacofonica» ed «Eco di Segugio Debole».

## Non verificato
- Nessun browser.
- Le rese degli epiteti dei PNG non sono confrontate con i testi delle avventure (non esistono in italiano).
- Zuntisha, Nwanyi e Oaksteward: rese decise dal coordinatore nella revisione (Guardia di Zuntisha, Difensore di Nwanyi, Oaksteward in originale).

## Advisor
Nessuna consultazione: lavoro di soli dati, guidato dal glossario e dalle guardie.
