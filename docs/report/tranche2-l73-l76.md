# Tranche 2, lotti l73-l76: testi delle creature (Pathfinder Society, gli ultimi lotti)

- **Branch:** `claude/tranche2-l73-l76`, da `origin/lavoro/migliorie-6` (a641d342a). Il piano dei lotti è in `docs/report/piano-tranche-2.md`.
- **PR in bozza:** [#517](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/517), verso `lavoro/migliorie-6`.
- **Glossario:** la riga «Tranche 2 l73-l76» è approvata dal coordinatore con le scelte consigliate (notte 2026-12-05).

## Revisione #517 (2026-12-05)

- **Esito:** 0 alte, 0 medie, 3 basse.
- **B1, l75 #137-139:** Onyx Alliance Enforcer = «l'esecutore dell'Onyx Alliance», poi «l'esecutore», al posto di «sgherro». Enforcer è sempre «esecutore».
- **B2, l73 #73:** «Quando il Durame Marcio muore» (The Heartwood Rots).
- **B3, l75 #82:** il veleno si scrive «Polline di Drake Schioccante Palustre», maiuscolo come nella #516. lotto-1 non è toccato.
- **Glossario:** aggiunti i nomi di B1-B3 nella riga «Tranche 2 l73-l76», segnata come approvata.
- **File nuovi:** `src/data/i18n/creatures-tranche-texts/l73.it.json`, `l74.it.json`, `l75.it.json` e `l76.it.json`. Il glob `creatures-*-texts` li carica senza codice.
- **File toccato:** `src/data/effectNamesIt.ts`, con un blocco commentato di 16 «Effect: X» (vedi sotto).
- **Come è stato fatto:**
  - ho generato gli scheletri con `script/scheletro.mjs l73 l74 l75 l76`;
  - quattro subagenti sonnet hanno tradotto in parallelo, uno per lotto, con `tranche-2/BRIEF-traduttore.md` e le regole recenti (titoli dei PNG tradotti, Harrow maiuscolo, nomi Remaster degli incantesimi, nome dell'oggetto in maiuscolo);
  - io ho controllato la coerenza fra i lotti, aggiunto gli effetti e lanciato le guardie.
- **Report completi dei traduttori:** nelle note condivise, in `tranche-2/report-l73.md` … `report-l76.md`. Li ho copiati io.

## Esito

| Lotto | Fonte | Voci | Controllo `controlla.mjs` | Nomi proposti |
|---|---|---|---|---|
| l73 | PFS 6-00, 6-06, 6-07, 6-09 e altri 5 | 130/130 | OK | 28 righe + 1 luogo |
| l74 | PFS 6-10, 6-12, 6-13, 6-15 e altri 8 | 135/135 | 1 falso positivo | 31 righe |
| l75 | PFS 7-03, 7-02, 6-20, Quest 15 e altri 23 | 165/165 | OK | 34 righe |
| l76 | PFS Quest 17, 22, 23, 24 e altri 13 | 108/108 | OK | 22 righe |

**Falso positivo, l74 #40:** «Metamorfosi» fa parte del nome dell'incantesimo Metamorfosi Maledetta (Cursed Metamorphosis), non è il tratto Polimorfismo.

## Controlli miei su tutte le voci

- **Scansione delle regole:** 0 rilievi in tutti e quattro i lotti. Ho cercato:
  - «di Tempra», «prova piatta», «feet» e «ft», «striking», «kobold»;
  - «Parata con», «copertura inferiore», «terreno difficile superiore»;
  - Indebolito / Debilitato / Drenato, Esibizione / Intimidazione;
  - «status», «Requisito» al singolare, «ricalibrare», «negromante», «Conoscenza della X»;
  - incantesimi «di N° livello»;
  - nomi legacy (Raggio di Gelo, Spruzzo Acido, Freccia Acida, Fuoco delle Fate, Raffica di Forza…);
  - titoli rimasti in inglese (Captain, Minister, Queen, Lady, Lord…).
- **Sanguinamento:** confronto voce per voce con l'inglese, 0 differenze.
- **Incantesimi:** uno script confronta ogni nome di `spells.it.json` che compare nell'inglese con il testo italiano. Le differenze rimaste non sono incantesimi:
  - Command an Animal = l'azione Comandare un Animale (l73 #46 e #49, l74 #121);
  - Damned Restoration = il nome di una capacità (l75 #87).
- **Chiavi:** uno script con `normalizeSummonText` non trova nessuna chiave di l73-l76 in altri file `creatures-*-texts`.
- **Coerenza fra i lotti:**
  - picca navale, Comando del Nostromo e Nessuna Pietà! coincidono in l74 e l75;
  - patto d'ombra coincide in l73 e l74;
  - Ruffian = teppista come nel glossario.

## Effetti aggiunti a `src/data/effectNamesIt.ts`

Uno script passa ogni «Effect: X» dei quattro lotti a `parseUUIDAnnotation`. Prima della correzione, 16 uscivano in inglese («Effetto: Tail Lash»), mentre il testo italiano usa il nome della capacità. Li ho aggiunti in un blocco commentato «Tranche 2, lotti l73-l76», come gli altri lotti, e ora il parser dà la stessa resa del testo:
- Tail Lash = Frustata di Coda; Chthonic Mucus = Muco Ctonio; Resonance = Risonanza; Create Opening = Creare un'Apertura;
- Winter's Bite = Morso dell'Inverno; Icy Protection = Protezione Gelida; Shackling Cold = Freddo Incatenante;
- Bosun's Command = Comando del Nostromo; No Quarter! = Nessuna Pietà!; Fan Bolt = Dardo a Ventaglio; Break Legs! = Spezzare le Gambe!;
- Posse's Edge = Vantaggio della Squadra; Brutal Rally = Raduno Brutale; Damned Restoration = Ristoro Dannato;
- Pompous Rage = Furia Pomposa; Take Them Down! = Abbatteteli!

Il blocco sta dopo quello di l49-l51 e non nello stesso punto del blocco l58-l60 della #513, così le due PR non vanno in conflitto in quel punto.

## Nomi nuovi da approvare

Sono proposte dei traduttori, già usate nei testi. Gli indici partono da 0 e contano le righe di `entries`. Nella prosa i nomi comuni sono minuscoli, con l'articolo. PNG, organizzazioni (Pathfinder Society, Pure Legion, Bloody Barber, Onyx Alliance, Silver Devil, Cult of the Screaming Grub) e divinità restano in originale.

### Luoghi

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | the Puddles (quartiere di Absalom) | le Pozzanghere, come il nome già in app «Figlio delle Pozzanghere» | l73 #51-57 |
| 2 | Naós tou Neroú | invariato (finto greco, «Tempio dell'Acqua»), da confermare | l75 #63 |
| 3 | Maecho, Sarkoris | invariati; l'aggettivo è «sarkoriano» | l74 #44, #48, #122 |

### l73

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Ocean Drake | drake oceanico | #6, #7 |
| 2 | Pathfinder Defender / undead Pathfinder | difensore Pathfinder / Pathfinder non morto | #1, #15-17 |
| 3 | Hired Hand | sgherro | #31, #32 |
| 4 | Rasping Cicada | cicala stridula | #34 |
| 5 | familiar of restored spirit | famiglio dello spirito ristorato | #33 |
| 6 | Pure Legionnaire | legionario della Pure Legion | #43-45 |
| 7 | main hand / off-hand | mano primaria / mano secondaria | #38 |
| 8 | (Big) Carnival Bear | (grande) orso da circo | #46-50 |
| 9 | Puddles Ghoul / Phantom | ghoul / fantasma delle Pozzanghere | #51-53, #57 |
| 10 | Soggy Zombie Hulk | zombie colosso fradicio | #54-56 |
| 11 | Leshy Ghoul | ghoul leshy | #58-64, #76, #77 |
| 12 | Zombie Leshy (Horde) | leshy zombie / orda di leshy zombie | #65-71, #78-80 |
| 13 | Chelaxian Assassin / Cleric / Fighter / Hierophant / Mage / Rogue / Weaponmaster | assassino / chierico / guerriero / ierofante / mago / ladro / maestro d'armi chelaxiano | #81-99 |
| 14 | Chelaxian Devilcaster | evocadiavoli chelaxiano | #86, #88 |
| 15 | vordine devil | diavolo vordine | #87, #88, #94 |
| 16 | High Matriarch / Matriarch | Alta Matriarca / la Matriarca Szvetneera | #102, #107 |
| 17 | Ulfen Bodyguard / Witchguard | guardia del corpo / guardia delle streghe ulfen | #109, #110 |
| 18 | Zombie Crow Swarm | sciame di corvi zombie | #111-113 |
| 19 | Manifestation of Nightmare | manifestazione dell'incubo | #114-117, #121 |
| 20 | morphic limb / nightmare vision | arto morfico / visione da incubo | #115, #117 |
| 21 | Shadowpact Goliath Spider | ragno golia del patto d'ombra | #129 |

### l74

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Shadowpact (Shadow / Statue / Tarantula / Vampire) | ombra / statua / tarantola / vampiro del patto d'ombra | #0-12 |
| 2 | Brain Guzzler | trangugiacervelli | #13, #14, #18-20 |
| 3 | Ulna bow | arco di ulna | #14, #20 |
| 4 | Cackling / taunting Skull | teschio sghignazzante / provocatore | #15, #16 |
| 5 | Cybernetic Zombie / sparking zombie | zombie cibernetico / zombie scintillante | #17, #22, #23, #35, #37 |
| 6 | Shuffling / Snare / Spark Bolt | Quadrello dello Scambio / Trappola / Scintillante | #42, #45, #46 |
| 7 | Minister Jo / Captain Fraez | il Ministro Jo / il Capitano Fraez | #42-46, #88, #89 |
| 8 | Acid / Amalgam Ooze | melma acida / melma amalgama | #63-66 |
| 9 | automatic greeter | accoglitore automatico | #67, #71 |
| 10 | Giant Stinkbug / Origami Cockroach / paper mite | cimice gigante / scarafaggio origami / acaro di carta | #68-70 |
| 11 | Spirit Hound / The Caretaker | segugio spirituale / il Guardiano | #72-75 |
| 12 | Wood Beetle / Retriever | scarabeo del legno / recuperatore | #76, #77, #84 |
| 13 | plunderer / naval pike | saccheggiatore / picca navale | #85, #86 |
| 14 | Congealed Magic | magia rappresa (concentrata) | #90-97 |
| 15 | Shadow Lesolethe | Lesolethe d'Ombra | #98-101 |
| 16 | Rotcarver (arma) | Intagliamarcio | #103 |
| 17 | Nahyndrian-warshard concoction / tyrant devil | intruglio di scheggia di guerra nahyndriana / diavolo tiranno | #109 |
| 18 | divine spark | scintilla divina | #112-117 |
| 19 | pitborn cavalry | cavaliere nato nell'Abisso | #120, #121 |
| 20 | Sarkorian red bison | bisonte rosso sarkoriano | #122 |
| 21 | The Husk of Deskari / fiendish locusts | il Guscio di Deskari / locuste immonde | #123-129 |

### l75

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Riftcarver (artefatto) | Squarciafenditure | #4-12 |
| 2 | Gate Jump / Transmute Death / Life Steal | Salto del Portale / Trasmutare la Morte / Furto di Vita | #20 |
| 3 | Tired Dockhand / imp minion | scaricatore di porto / imp servitore | #21, #25, #26 |
| 4 | Athamaru Pirate / Swab | pirata / mozzo athamaru | #27-34 |
| 5 | Captain Conziva | la Capitana Conziva | #35, #36 |
| 6 | Goblin Rigger / Pirate Goblin | gabbiere / pirata goblin | #37-41 |
| 7 | Naiad Commander / Raider / Ship Hunter / Warrior / Water Defender / Water Guardian | comandante / predona / cacciatrice di navi / guerriera / difensora / guardiana delle acque naiade | #42-61 |
| 8 | Demonologist | demonologo | #76 |
| 9 | Marshy Snapdrake | drake schioccante delle paludi | #80-82 |
| 10 | Torn Trio | trio lacerato | #88-92 |
| 11 | Bloody Barber Ambusher / Leader | imboscatore / capo dei Bloody Barber | #100-102 |
| 12 | explosive harness / Tanning Lore | imbracatura esplosiva / Conoscenza (Conciatura) | #105 |
| 13 | Swamp Ooze / swamp muck | melma di palude / fanghiglia paludosa | #120, #121 |
| 14 | Bugbear Creeper / Enormous Rat | strisciante bugbear / ratto enorme | #122, #126, #127 |
| 15 | Fetid Familiar (Giant) | famiglio fetido (gigante) | #128, #129 |
| 16 | Shrouded Bloodseeker | cercasangue velato | #134-136 |
| 17 | Onyx Alliance Enforcer | l'esecutore dell'Onyx Alliance (revisione #517) | #137-139 |
| 18 | Shadow / Umbral Pixie / shadow spark | folletto d'ombra / umbrale / scintilla d'ombra | #152-155 |
| 19 | Shadow Draugr | draugr d'ombra | #156-163 |
| 20 | Angry Foolhardy Mercenary | mercenario avventato furioso | #164 |

### l76

| # | Inglese | Proposta | Voci |
|---|---|---|---|
| 1 | Mercenary Squad / city guards | squadra di mercenari / guardie cittadine | #0-4 |
| 2 | Three- / Two-Headed Goat Eidolon | eidolon capra a tre / a due teste | #5-14 |
| 3 | pixie dust | polvere di folletto | #15-18 |
| 4 | Chelaxian Adjutant | aiutante chelaxiano | #27, #28 |
| 5 | Silver Devil Hooligan / Delinquent | facinoroso / delinquente dei Silver Devil | #29-31 |
| 6 | Baby Scamp Swarm | sciame di cuccioli di scamp | #32-37 |
| 7 | poppet elkhound | cane da alce bambola | #46, #52 |
| 8 | winter witch | strega dell'inverno | #48 |
| 9 | Animated Flame | fiamma animata | #53-59 |
| 10 | Bandit Disciple / fire talon | discepolo bandito / artiglio di fuoco | #62-68 |
| 11 | Young / Adolescent Sea Serpent | giovane serpente di mare | #72, #74 |
| 12 | Offended Gambler / High Roller | giocatore offeso / giocatore d'alto bordo offeso | #76-79 |
| 13 | Storm Acolyte / Warrior-Priest | accolito della tempesta / sacerdote guerriero della tempesta | #80, #81 |
| 14 | Damaged / Dilapidated Alchemical Golem | golem alchemico danneggiato / fatiscente | #92, #96 |
| 15 | Technic Zombie | zombie tecnico | #99, #100 |
| 16 | Duergar Taskmaster | sorvegliante duergar | #104-106 |

## Pre-Remaster

- **l74 #102:** remove curse = Purificare Afflizione.
- **l75 #128 e #129:** il tratto Evil è tolto. I nameIt «Muschio Malvagio» restano.
- **l76 #104:** «illusions of 1st level» = «di 1° rango o inferiore».
- Non ci sono danni del bene, del male, del caos o della legge.

## Dubbi dei traduttori (da decidere solo se si vuole)

1. **Errori della fonte inglese, tradotti fedelmente o corretti dove sono evidenti:**
   - l73: #40, #64, #67, #87, #98, #111;
   - l74: #23, #103, #113, #116, #133;
   - l75: #2, #69 (fend = fiend), #88, #129, #153, #155;
   - l76: #2, #7, #63, #70, #72.
2. **nameIt da rivedere, fuori lotto:**
   - l74 #108 e #110, «Colpo Incantato Infernale», mentre il glossario dice Spellstrike = Colpo Magico;
   - l74 #18, «Nanite Riparatrici»;
   - l75 #70, «Parata con lo Scudo», mentre il testo dice Blocco con lo Scudo;
   - l75 #164, «Controllo della Spalla», che per shoulder check dovrebbe essere «Spallata»;
   - l75 #144, «Carne in Pietra», un nome legacy.
3. **l73 #74:** «Dionea azzannatrice», come dice `nomi.mjs`. La stessa voce in un altro file usa «Dionea scattante».
4. **The Puddles:** l'app usa sia «Figlio delle Pozzanghere» sia «I Puddles» e «di Puddles». Il lotto segue la prima forma.
5. **l74 #52:** «the Pit» è reso «l'Inferno» (cavaliere infernale), anche se Pitborn = Nato nell'Abisso.
6. **l76 #107:** il testo esistente dice «rissoso», il glossario e il lotto «teppista» per Ruffian.
7. **Ordine nei composti di l73:** ghoul leshy e leshy zombie, sul modello di Coccodrillo Ghoul e Zombie Goblin.
8. **l74 Motion Sense:** le parole sono diverse dal precedente, con lo stesso senso.
9. **Generi:**
   - le naiadi sono al femminile (l75);
   - Sharkskin (xe/xir) e Amriya (ze/hir) sono resi senza accordi di genere.

## Comandi

- `node script/scheletro.mjs l73 l74 l75 l76` (note): 130, 135, 165 e 108 voci.
- `controlla.mjs`: l73, l75 e l76 OK; l74 OK a parte il falso positivo #40.
- Script miei nello scratchpad:
  - scansione delle regole e confronto del sanguinamento: 0 rilievi;
  - incantesimi: nessun nome legacy;
  - chiavi doppie: 0;
  - effetti con `parseUUIDAnnotation`: 0 rese diverse dopo la mappa.
- Guardie mirate (`--poolOptions.forks.maxForks=2`, 18 file, comprese effectNamesIt, effectNamesIt.residui e creatureSkillNamesItScan): 165 test verdi.
- Test isolati, `bestiaryTexts.orphans summonTexts.orphans`: 3 test verdi.
- `npm run test:guardie`: **non eseguito**, per decisione del coordinatore. Le guardie complete le lancia lui sullo stato unito, insieme alle altre PR.
- Non eseguiti in locale: suite completa, `tsc -b` e build, che restano alla CI.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda; si guardano solo i testi.

1. **Demonic Ocean Drake**, Tail Lash. Atteso: «Innesco Una creatura entro la portata della coda del drake oceanico usa un'azione per Colpire…», e in coda «Effetto: Frustata di Coda».
2. **Soggy Zombie Hulk**, Corpse Throwing. Atteso: «Uno zombie colosso fradicio può scagliare cadaveri di taglia Media o inferiore contro i nemici…».
3. **High Matriarch Szvetneera**, Winter's Bite. Atteso: «(Aura, Freddo, Primordiale) 9 m, tiro salvezza su Tempra CD 21. Le creature ostili entro quest'aura ottengono debolezza al freddo 5…», con «Effetto: Morso dell'Inverno».
4. **Brain Guzzler**, Guzzle. Atteso: «Innesco Il trangugiacervelli uccide un nemico Effetto Il trangugiacervelli spacca il cranio della vittima…».
5. **The Husk of Deskari**, Locust Horde. Atteso: «Una volta che il Guscio di Deskari è stato ridotto a 160 PF, le locuste sopravvissute si ritirano…».
6. **Hesla, The Broken Ember**, Rift-Enhanced. Atteso: «Mentre impugna Squarciafenditure, Hesla Embersplitter è potenziata da questo artefatto demoniaco…».
7. **Shadow Draugr**, The Void's Revenge. Atteso: «(Maledizione, Divino) Una creatura che uccide un draugr d'ombra subisce un incantesimo Maledizione del Marinaio…».
8. **Three-Headed Goat Eidolon**, Three Headed. Atteso: «Qualsiasi capacità che possa recidere una delle teste della capra a tre teste…».
9. **Elite Duergar Taskmaster**, Iron Mind. Atteso: «I sorveglianti duergar riescono automaticamente a non credere a tutte le illusioni di 1° rango o inferiore.»
10. **Larghezza 375**: le stesse schede, senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi delle tabelle**, già usati nei testi: i luoghi (le Pozzanghere, Naós tou Neroú invariato) e circa 99 righe di nomi.
- **Seguiti fuori lotto, facoltativi:** i nameIt del punto 2, «Dionea azzannatrice» o «scattante», «Puddles» o «Pozzanghere», «rissoso» o «teppista».
