# Nomi italiani delle creature, lotto 2 (a, b, c)

## Esito
Fatto. Branch `claude/nomi-creature-2`, ribasato su `a2bd5e4f5` (conteggio corretto del lotto 1).

Numeri, su 442 nomi base (433 dopo la correzione del conteggio):
- 270 tradotti in `names` (dopo la revisione #536, con Death Coach);
- 160 lasciati in originale in `original.names`;
- 3 si chiudono da soli con le regole Weak/Elite di `creatureNames.ts`: Weak Cosmic Amoeba, Elite Smokesight Wight Captain, Elite Smokesight Wight Commander.

Bralani, Brownie, Cacaodaemon, Cacodaemon, Cassisian, Chimera, Choker, Chuul e Cloaker hanno già in `creatures-summon.json` una resa uguale all'inglese. Con `a2bd5e4f5` non contano più come mancanti.

Elenco di lavoro dopo il lotto: `2=0`.

## File e comportamento
- `src/data/i18n/creature-names/lotto-2.json`: 270 voci `names` e 160 `original.names`. `strikes` resta vuoto.
- Effetto: archivio GM, evocazioni e iniziativa mostrano i nomi italiani di questo lotto. I nomi lasciati in originale contano come «decisi» per l'audit.

## Comandi eseguiti (con risultato)
- `$env:NOMI_LOTTO=2; npx vitest --run src/utils/creatureNameLots.test.ts src/utils/creatureNames.unique.test.ts src/utils/creatureOriginal.test.ts src/utils/summonLocalization.test.ts --poolOptions.forks.maxForks=2`:
  - primo giro: 1 rosso nella guardia dei doppioni, «il guardiano ← The Warden / The Caretaker»;
  - corretto The Caretaker = «Il Custode»: 38/38 verdi;
  - dopo il rebase su `a2bd5e4f5`: 38/38 verdi, conteggio `2=0`.
- Controllo maiuscole (script nello scratchpad): solo articoli e preposizioni minuscoli.
- test:guardie: **tutto verde in 582 s** (corsa principale 74 file / 4334 test verdi in 490 s, audit 12/160 in 69 s, isolati 1/2 in 24 s). Versione completa, senza `--skip-audit`, partita a PC libero (nessun vitest, tsc o build in corso).
  - È partito prima dell'ultima modifica: Priest of Blackfingers = «Sacerdotessa».
  - Dopo quella modifica ho rilanciato i 4 test del lotto: 38/38 verdi, conteggio `2=0`.
- `check:delegato`: non lanciato. Il diff è solo dati e report, e il brief chiede il test del lotto e test:guardie.

## Checklist
1. Test rosso prima del fix: n.a.; nessun test nuovo, solo dati. Il test dei doppioni è stato visto rosso e poi verde.
2. Stringhe in entrambe le lingue: n.a. (solo nomi IT; l'inglese è la chiave).
3. Nomi inglesi nell'interfaccia italiana: sì, il lotto toglie 433 nomi inglesi. Ne restano 9, sotto.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: n.a. (la resa è solo a schermo, come da codice esistente).
8. Desktop e mobile: n.a.; la stessa funzione `creatureNameIt` serve entrambi.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, conteggi presi con node sul file consegnato.
11. Regola dal manuale: n.a.; nessuna regola di gioco. Per i nomi ho usato rese già scelte nei testi delle tranche e nel glossario.
12. Advisor: sì, consultato prima di consegnare (sezione «Advisor»).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i 4 file della regola 8 di `lotti-nomi-creature.md`.
15. Tutte le strade dello stesso dato: archivio, evocazioni e iniziativa leggono la stessa tabella (`creatureNames.ts`).
16. Collisioni e doppioni: sì; guardia dei doppioni verde, chiavi una sola volta (guardia dei lotti verde).

## Test visti rossi prima del fix
- `src/utils/creatureNames.unique.test.ts` › nessun nome italiano è dato a due nomi inglesi diversi: rosso con The Caretaker = «Il Guardiano» (uguale a The Warden), verde con «Il Custode».

## Nomi DA DIRE (scelte nuove; inglese → proposta)
Nomi presi dai testi o dal glossario già approvati, con le maiuscole della tabella, e quindi non qui: Bruto di Abendego, Bruto Afziaka, Cultista Angazhani, Caldaia Animata, Arciere di Cenere, Tagliaborse Azlanti, Cercasangue Uncinato, Avvocato, Behemoth Bhanyada, Combriccola, Vescova Keppira D'Bear, Apprendista Blacknoon, Imboscatore dei Bloody Barber, Guardia del Corpo, Bugbear Bonebleacher, Nostromo, Prepotente Bugbear, Scassinatore, Incursore dei Mammut Ardenti, Akata Busoborn, Assassino Caligni, Aiutante / Assassino / Chierico Chelaxiano, Amalgama Meccanico, Belimarius / Birraio / Bucaniere / Cadavere a Orologeria, Picchiatore / Massacratore di Ciottoli, Ameba Cosmica, Agitatore della Folla, Drake Corridore, Aethusa del Sogno, Battaglione Nanico, Cercasangue Velato Furioso, Cascatore Sfaccettato, Abominio Fungino, Cultista Ghast, Antipaladino Ghoul, Conservazionista Gnomo, Cuoco Goblin, Invocatore di Dei, Assassino dei Giardinieri Grigi, Imboscatore / Artigliere Graylok, Barghest Superiore, Capitano delle Guardie, Capocuoco Halfling, Armigero dei Cavalieri Infernali, Pipistrello Accaparratore, Battaglione Hobgoblin, Assassino / Sacerdote da Battaglia / Agente del Re / Collezionista di Teschi Hryngar, Apprendista Hungry Blade, Adepto del Ki, Nidiata di Vermi delle Caverne Larvali, Artigiano Leshy, Maschera di Dita Nere, Assistente Meccanico, Coro Beffardo, Cultista Morlock, Stormo di Corvi, Pipistrello Mutante, Ogre Capo Mitico, Comandante Naiade, Agente sul Campo / Capitano di Ventura dei Pathfinder, Cinghiale Fantasma, Portatore di Scudo di Porfido, Assassino della Lama Razmiri, Bruto Ribelle, Formica Rossa Guardiana, Assassino / Cospiratore della Mantide Rossa, Uccisore di Cadaveri Rivale, Cultista Putrescente, Bisonte Rosso Sarkoriano, Valanga di Scamp, Agente / Capo / Picchiatore della Scarlet Triad, Barone / Bruto Diavolo Marino, Portastendardo, Comandante di Svaryr, Ameba Simbiotica, Strisciante di Tanglebriar, Esattore delle Tasse, Prescelto Terwa, Il Behemoth, Il Tradimento, La Cortigiana, Il Grillo, I Corvi, Amalgama Distorto dal Tempo, Bestia Topiaria, Mimetizzatore Tripkee, Rovo di Twigjack, Guardia del Corpo Ulfen, Accolito / Cultista Usij, Costruttore della Cripta, Prescelto di Venexus, Cythnigot Vloriano, Chuul di Voidbracken, Comandante Wight, Arciere della Caccia Selvaggia, Portatore di Bile / Bombardiere Xulgath, Orso Zombie, Bombardiere dei Powderkeg Punk, Mediatore della Gold Tank, Chimico dei Diobel Sweeper, Accolito di Dita Nere, Collezionista di Nomi Felinide, Costrutto Campione di Rovi.

Scelte nuove:

| Inglese | Proposta |
|---|---|
| Alchemist Aspirant | Alchimista Aspirante |
| Ambush Assassin | Assassino in Agguato (i testi dicono «assassino»; serve un nome diverso da Assassin) |
| Amphibious Chupacabra | Chupacabra Anfibio |
| Angry Chelaxian Adjutant | Aiutante Chelaxiano Furioso |
| Animated Cookware | Pentole Animate |
| Ankou Assassin | Assassino Ankou |
| Anugobu Apprentice | Apprendista Anugobu |
| Armag Twice-Born | Armag Nato Due Volte |
| Armored Cave Bears | Orsi delle Caverne Corazzati |
| Ashen Brimorak | Brimorak Cinereo |
| Aspis Agent / Bulwark | Agente / Bastione dell'Aspis |
| Avsheros the Betrayer | Avsheros il Traditore |
| Awakened Giant Chameleon | Camaleonte Gigante Risvegliato |
| Beastmaster Cultist / Trained … | Cultista Domatrice di Bestie / … Addestrata (al femminile come nei testi) |
| Besieged Logging Crew | Squadra di Taglialegna Assediata |
| Big Carnival Bear | Grande Orso da Circo |
| Black Tear Cutthroat | Tagliagole della Black Tear |
| Bloody Skeletal Champion | Campione Scheletrico Insanguinato |
| Bloomborn Athach | Athach Nato dalla Fioritura (Bloom = Fioritura, come Cultista della Fioritura) |
| Blue Streak Ambushers / Burglar | Imboscatori / Scassinatore Blue Streak |
| Bystander | Passante |
| Carl The Cobbler | Carl il Ciabattino |
| Centaur | Centauro (glossario D&D; «centauro mutato» già in uso) |
| Charau-ka Acolyte of Angazhan | Accolito Charau-ka di Angazhan |
| Charmed Crab | Granchio Ammaliato |
| Child of Belcorra / Elder … | Figlio di Belcorra / Figlio Anziano di Belcorra |
| Clockwork Chopper | Trinciatore a Orologeria |
| Cole Farsen, Advisor | Cole Farsen, Consigliere |
| Contemplative | Contemplativo |
| Crooked Coffin Brewer | Birraio del Crooked Coffin |
| Cultist / Cultist of Alocer | Cultista / Cultista di Alocer |
| Damaged / Patched Up / Toy Automaton | Automa Danneggiato / Rattoppato / Giocattolo |
| (Damned / Immoral) Gargarthezul Captain | Capitano Gargarthezul (Dannato / Immorale) |
| Debilitated Bulette | Bulette Debilitato |
| Deck Crew | Ciurma di Coperta |
| Decked-Out Appraiser | Perito Agghindato |
| Deskari Cultist | Cultista di Deskari |
| Dispatch Disciple Captain | Capitano dei Dispatch Disciple (organizzazione in originale) |
| Divine Warden of Arazni | Custode Divino di Arazni (come Brigh e Pharasma) |
| Dockhand Cultist | Cultista Scaricatore di Porto |
| Elder Cauthooj | Cauthooj Anziano |
| (Experienced) Irrisen Bandit | Bandito di Irrisen (Esperto) |
| Eylthia's Basilisk | Basilisco di Eylthia |
| Fallen Acolyte | Accolito Caduto |
| Fetch Behemoth | Behemoth Fetch |
| Fiendish Arboreal | Arboreo Immondo |
| Firestorm Brimorak | Brimorak della Tempesta di Fuoco |
| Flaming / Lightweight Animated Armor | Armatura Animata Fiammeggiante / Leggera |
| Fleshwarp Apprentice | Apprendista Carnedeforme |
| Forged Bones | Ossa Forgiate |
| Freshly Bloomed Basilisk | Basilisco Appena Sbocciato |
| Garrote Master Assassin | Maestra Assassina della Garrota |
| Ghoul Commando | Commando Ghoul |
| Gilded Gunner Assassin | Assassino dei Gilded Gunner |
| Groetus's / Ruzadoya's Chosen | Prescelto di Groetus / di Ruzadoya |
| Half-Formed Abrikandilu | Abrikandilu Semiformato |
| Harmony In Agony | Armonia nell'Agonia |
| Hellknight Centaur | Centauro dei Cavalieri Infernali |
| Human Bandit / Tough Bandit | Bandito Umano / Robusto |
| Iron Ring Bosun | Nostromo dell'Iron Ring |
| Jitterbone Contortionist | Contorsionista Jitterbone (jitterbone resta, glossario) |
| Kaleb Valdemar's Body | Corpo di Kaleb Valdemar |
| Kraken Caller | Invocatore di Kraken |
| Kugaptee's Blessing | Benedizione di Kugaptee |
| (Lesser) Skeletal Cyclops | Ciclope Scheletrico (Inferiore) |
| Lifeleecher Brawler | Attaccabrighe Succhiavita |
| Long-horned Bison Beheaded | Bisonte dalle Lunghe Corna Decapitato |
| Mashkudu The Bully | Mashkudu il Prepotente |
| Master / Veteran Bodyguard | Guardia del Corpo Provetta / Veterana |
| Mature / Young Arabuk | Arabuk Maturo / Giovane |
| Mishka The Bear | Mishka l'Orso |
| Mosghuta, Boss Cow | Mosghuta, Vacca Capo |
| Nhimbaloth's Cutter | Tagliatore di Nhimbaloth |
| Ninth Army Bodyguard / Burglar | Guardia del Corpo / Scassinatore della Ninth Army (i testi dicono «soldato della Ninth Army») |
| Nwanyian Archer | Arciere Nwanyiano |
| Onyx Alliance Agent / Commander | Agente / Comandante dell'Onyx Alliance |
| Operatic Stone Bulwark | Bastione di Pietra Operistico |
| Orc Alchemist / Child | Alchimista / Bambino Orco |
| (Pestilent) Zombie Burster | Zombie Esplosivo (Pestilenziale) |
| Pitborn Fire Giant Cavalry | Cavaliere Gigante del Fuoco Nato nell'Abisso (come nel testo) |
| Powered Curio | Curiosità Alimentata |
| Priest of Blackfingers | Sacerdotessa di Dita Nere (è una donna) |
| Primal Bandersnatch | Bandersnatch Primordiale |
| Revna the Brave | Revna la Coraggiosa |
| Risen Runelord Alaznist | Signora delle Rune Risorta Alaznist (come Karzoug) |
| Saddleback Bunyip | Bunyip dal Dorso a Sella |
| Salted Ghost Pirate Captain | Capitano Pirata Fantasma Salmastro |
| Scorching Sun Cultist | Cultista dello Scorching Sun (culto: organizzazione in originale) |
| Screaming Grub Cultist | Cultista dello Screaming Grub (i testi dicono «Cult of the Screaming Grub») |
| Sea Archragon (refuso dei dati) | Arcidrago del Mare |
| Seaborn Captain | Capitano Nato dal Mare |
| Serpentfolk Cultist / Venom Caller | Cultista / Evocatore di Veleno Uomo Serpente |
| Shadowpact Stone Bulwark | Bastione di Pietra del Patto d'Ombra |
| Shard of Aslynn | Frammento di Aslynn |
| Shieldbearer / Sicklehand Construct | Costrutto Portascudo / Manifalce |
| Shrewd Busoborn Akata | Akata Busoborn Scaltro |
| Silkwasp Bandit | Bandito delle Vespe di Seta |
| Skeleton Rival Corpsekiller | Uccisore di Cadaveri Rivale Scheletro |
| Smokesight Wight Captain / Commander | Capitano / Comandante Wight Vistafumo |
| Sparking Zombie Brute | Zombie Bruto Scintillante |
| Spry Blodeuwedd | Blodeuwedd Agile |
| Stag Lord Bandit | Bandito dello Stag Lord |
| Steaming Kingdom Bartender | Barista dello Steaming Kingdom |
| The Beast | La Bestia |
| The Bee-Man of Bellis | L'Uomo-Ape di Bellis |
| The Caretaker | **Il Custode** (i testi dicono «il Guardiano», che è già The Warden) |
| The Chewer | Il Masticatore |
| Thorn River Bandit | Bandito del Fiume Spinoso |
| Transformed Bremix | Bremix Trasformato |
| Ulfen Captain | Capitano Ulfen |
| Ulressia The Blessed | Ulressia la Benedetta |
| Unstable Skeletal Champion | Campione Scheletrico Instabile |
| Vaggas the Bosun | Vaggas il Nostromo |
| Vengeful Alystair Caskwater | Alystair Caskwater Vendicativo |
| Veteran Guard Captain | Capitano delle Guardie Veterano |
| Vharnev the Butcher | Vharnev il Macellaio |
| Void Zombie Adventurer | Avventuriero Zombie del Vuoto |
| Weakened Cobbleswarm | Sciame di Ciottoli Indebolito |
| Wishbound Belker | Belker Vincolato dai Desideri |
| Worm That Walks Cultist | Cultista Verme che Cammina |
| Wounded Orc Brute | Bruto Orco Ferito |
| Xiuh Couatl | Xiuh Coatl (couatl = coatl, come Mix Couatl) |
| Xulgath Demon-Caller | Evocademoni Xulgath |
| Young Ahuizotl | Ahuizotl Giovane |
| Bloody Berleth | Berleth il Sanguinario (titolo tradotto, nome proprio no) |

## Casi dubbi
- **Amalgamite e Fungal Amalgamite** (revisione #536, M1). Amalgamite resta in originale, come nei suoi testi («l'amalgamite»). Fungal Amalgamite = «Amalgamite Fungino»: è della stessa famiglia e non va confuso con gli Amalgam. Il testo di l54 («amalgama fungino») va allineato; lo segue il coordinatore.
- **The Caretaker**: «Il Custode» nella tabella, «il Guardiano» nei testi (l'audit `testoIt` potrebbe non accorgersene). Alternativa: lasciare il testo così.
- **Dispatch Disciple Captain** («Capitano dei Discepoli Messaggeri») e **Gargarthezul**: non trovati nei testi né nei manuali. Gargarthezul è trattato come nome proprio.
- **Thorn River** (luogo del Kingmaker): «Fiume Spinoso» è una proposta; nessuna resa in uso trovata.
- **Death Coach = «Carrozza della Morte»** (revisione #536, M2): è un tipo di creatura, non un nome proprio. I testi del lotto 1 («il death coach») vanno allineati; lo segue il coordinatore.
- **The Caretaker = «Il Custode»**: confermato in revisione (B1).
- **Zombie Chuul** resta in originale (`original.names`), come nei testi («lo zombie chuul»). La forma della tabella sarebbe «Chuul Zombie» (come «Mammut Zombie»).
- **Organizzazioni e bande, sempre in originale** (regola 3 dei lotti, testi delle tranche): Aspis, Black Tear, Blue Streak, Bloody Barber, Crooked Coffin, Diobel Sweeper, Dispatch Disciple, Gilded Gunner, Gold Tank, Hungry Blade, Iron Ring, Ninth Army, Onyx Alliance, Powderkeg Punk, Scarlet Triad, Scorching Sun, Screaming Grub, Stag Lord, Steaming Kingdom. Unica eccezione: **Silkwasp Bandit** = «Bandito delle Vespe di Seta», perché non è chiaro se Silkwasp sia una banda o un tipo di vespa (Season of Ghosts). Se è una banda: «Bandito Silkwasp».
- **Smokesight**, **Seaborn**, **Wishbound**, **Thorn River**: nessuna resa trovata nei testi tradotti. Proposte: Vistafumo, Nato dal Mare, Vincolato dai Desideri, Fiume Spinoso.
- **Maiuscole**: il brief dice «in minuscolo come nell'uso esistente». Nella tabella ho seguito la regola 2 di `lotti-nomi-creature.md` e le 2.055 voci esistenti: iniziali maiuscole, preposizioni minuscole. Nei testi delle creature i nomi restano minuscoli.

## Confronto con i testi tradotti e genere (controlli chiesti dal coordinatore)
Lanciato `confronta-nomi-lotto.cjs . 2 --genere`: 8 nomi con discordanze, la metà falsi positivi.

**Falsi positivi** (il nome inglese compare dentro un'altra parola o un altro nome):
- Cultist (rosicatore ghoul);
- God Caller («senza alcun god caller»: testo di Idovik rimasto in inglese, vedi sotto);
- The Beast (domatore di bestie);
- The Behemoth (ippopotamo colossale).

**La tabella resta com'è, il testo andrebbe allineato** (testi non toccati, fuori ambito):

| Nome | Tabella | Testo attuale | Testo proposto |
|---|---|---|---|
| The Caretaker | «Il Custode» | 3 testi: «il Guardiano» / «al Guardiano» | «il Custode» |
| Onyx Alliance Agent | come la tabella storica («Esecutore dell'Onyx Alliance») | «dell'agente della Onyx Alliance» | «dell'agente dell'Onyx Alliance» |
| Xiuh Couatl | «Xiuh Coatl», come Mix Couatl = Mix Coatl e la voce «Xiuh Coatl» già in originale (grafia Remaster della stessa creatura) | 4 testi: «lo xiuh couatl» | «lo xiuh coatl» |
| God Caller | — | testo di Idovik: «senza alcun god caller» | «senza alcun invocatore di dei» |

**Young Arabuk**: la tabella dice «Arabuk Giovane», con l'ordine della tabella (Varano Giovane); i testi dicono «il giovane arabuk». Va bene così.

**Genere** (lei/lui contati nella description Foundry, frasi lette a mano):
- **Priest of Blackfingers**: è una donna, unica («Her melee and ranged Strikes…»). Corretto in **Sacerdotessa di Dita Nere**.
- Già al femminile: Vescova Keppira D'Bear, Revna la Coraggiosa, Ulressia la Benedetta, Signora delle Rune Risorta Alaznist, Maestra Assassina della Garrota, Cultista Domatrice di Bestie, Mosghuta Vacca Capo; Comandante Naiade è invariabile.
- Ricerca di female, woman e she nel blurb e nelle note Foundry di ogni nome tradotto (dopo la revisione #536). Nessun titolo femminile mancato:
  - Bishop Keppira D'Bear, Risen Runelord Alaznist, Dream Aethusa e Harmony In Agony («Female …») sono già al femminile o non hanno titolo;
  - Svaryr Commander («Variant valkyrie»): «Comandante» è invariabile;
  - Pathfinder Field Agent («half-elf woman»): «Agente» è invariabile.
- **Hellknight Armiger**: la description descrive una nana («her Hellknight order»), ma è un PNG generico della galleria. Resta «Armigero» come nel glossario e nei testi. Alternativa: «Armigera dei Cavalieri Infernali».
- Lette e lasciate al maschile:
  - Vault Builder: il «she» è Ayrzul, non la creatura;
  - Pathfinder Field Agent: «Agente» è invariabile;
  - Amphibious Chupacabra: animale.

## Scelte di originale, per gruppi (160)
- **PNG con nome proprio** (unique): Abridan Ashau, Adrivallo, Aethusa, Agyra, Ahksiva, Alystair Caskwater, Arika Avertin, Belimarius, Shalelu Andosana, Warbal Bumblebrasher, Barnacle Barnaby, Mr. Chitters, Mister Beak, Old Crackjaw (titolo lasciato in originale come nel Kingmaker, l22-l24), Marguk Cleftneck, ecc.; anche Antaro Boldblade e Zintaya Calbieste, che non sono «unique» nei dati ma sono nomi di persona.
- **Nomi propri di creature uniche** (draghi, cavalcature, spiriti): Bloodwing, Cloudsplitter, Cuetzmonquali, Ulgrem-Axaan, Chops, Cookie, Chalky, Cruncher.
- **Tipi di creatura che restano** (come nei testi già tradotti e come Bulette/Bunyip): Adachros, Agadaz, Ahvothian, Ailuran, Akata, Almiraj, Ammut, Aoyin, Arabuk, Asanbosam, Bakeneko, Behir, Blodeuwedd, Bodak, Caulborn, Chernobue, Coloxus, Corbayrant, Culdewen, Cythnophorian, Hantu Belian, Ta'apundo, ecc.; demoni, diavoli e daemon come da glossario: Balor, Cornugon, Agradaemon, Bibliodaemon.
- **Titoli soli e gruppi**: King of Biting Ants (glossario), Arms of Balance (squadra di monaci del torneo, organizzazione), Oceanius and Glory Arcely.
- **Seldeg Bhedlis / Seldeg Bheldis**: due grafie dello stesso PNG nei dati, entrambe in originale.

## Decisioni richieste
- Nessuna. I 9 nomi già in `creatures-summon.json` erano bloccati: li ha risolti il coordinatore con `a2bd5e4f5`, su cui il branch è ribasato.
- Da approvare: i «Nomi DA DIRE» e il caso The Caretaker = «Il Custode», che si scosta dal testo approvato «il Guardiano».

## Non verificato
- Nessun controllo nel browser (non richiesto). Nessun audit `testoIt` completo: i nomi nuovi possono cambiare cosa esplora l'audit.
- I testi delle creature che usano una resa diversa da quella della tabella (The Caretaker, Zombie Chuul) non sono stati toccati: fuori ambito.

## Advisor
1 consultazione, prima della consegna. Ha fatto cercare nei testi tradotti le parole aggiuntive dei nomi. Da lì:
- Ninth Army e Screaming Grub restano in originale come nei testi;
- Bloomborn = «Nato dalla Fioritura»;
- Zombie Chuul resta in originale;
- le organizzazioni sono state uniformate (Dispatch Disciple, Scorching Sun);
- Bloody Berleth = «Berleth il Sanguinario».

## Candidato strumento
- La guardia dei doppioni vede i conflitti solo nella tabella dei nomi, non tra tabella e testi delle creature (The Caretaker: «Il Custode» nella tabella, «il Guardiano» nei testi). Un controllo che confronti il nome della tabella con la forma usata nei testi della stessa creatura lo vedrebbe.
