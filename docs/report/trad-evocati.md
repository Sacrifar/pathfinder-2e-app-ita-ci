# Traduzione dei testi delle capacità degli animali evocabili

Base preparata dalla sessione delegata (icone-tipi-danno / trad-evocati). Lotto 1 tradotto per intero come esempio di stile; lotti 2-4 da tradurre in parallelo.

## Dove stanno i dati e come funziona

- File: `src/data/i18n/creatures-summon-texts/lotto-1.it.json` … `lotto-4.it.json`. Ogni voce è una riga `{"name","creatures","en","it"}`. Si compila SOLO `it` (vuoto = resta inglese). Mai cambiare `en`, `name`, `creatures`, né spostare voci tra lotti (test: nessun testo in due lotti).
- Chiave = `en` normalizzato (spazi e apostrofi), cioè il testo che esce da `foundryCreatureToGMMonster().actions[].text`: le annotazioni Foundry (`@Damage`, `@Check`, `@UUID`, `@Template`) sono già appiattite in chiaro (dadi, «DC 18», tipo di danno). Quindi nel testo italiano compaiono solo dadi (`2d6`, cliccabili come in inglese) e numeri.
- Il loader è `src/utils/summonTexts.ts` (import dinamici, solo in italiano, agganciati a `loadContentTranslations`; `names` = nomi italiani delle capacità del lotto); `actionTextIt()` in `summonLocalization.ts` prova prima le famiglie a regola (Pack Attack, Constrict, testo = nome) e poi la tabella dei lotti. Nome mancante → inglese. EN invariato.
- Estrazione: `npx vite-node scripts/extract-summon-texts.mjs` (`--dry` = solo statistiche). Idempotente: non sposta né cancella; i testi nuovi vanno al lotto più piccolo. Perimetro: 388 creature comuni di Summon Animal (rango 10, livello ≤ 15), 921 testi distinti, ~192 000 caratteri (NON 676: il perimetro del conteggio originale non è documentato; non l'ho aggiustato per farlo tornare). Lotti: 1 = 256 voci (48 065 car.), 2 = 212 (47 906), 3 = 211 (48 400), 4 = 242 (47 452); divisione alfabetica per nome della capacità, così le varianti stanno nello stesso lotto.
- Controllo prima di consegnare un lotto: `npx vitest run src/utils/summonTexts.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=3` (stessi dadi e stesse CD di `en`, nessun resto di annotazioni, nessun duplicato tra lotti) e `npx vite-node scripts/extract-summon-texts.mjs --dry` (se dopo la modifica «da tradurre» non cala o compare «ATTENZIONE», hai alterato un `en`).
- Si edita il file con lo strumento Edit/Write (mai sed/script che riscrivono): blocchi di ~20 voci, rileggendo la zona prima.

## Regole di stile (non ufficiali, Remaster, tutto in italiano)

1. Frase fedele, naturale, senza aggiungere né togliere informazioni. Il testo è inglese «a blocchi» (Trigger/Effect/Critical Success senza due punti): mantieni la stessa struttura e gli stessi segni di punteggiatura.
2. Etichette: Trigger = **Innesco**, Requirements = **Requisiti**, Effect = **Effetto**, Frequency = **Frequenza**, Saving Throw = **Tiro salvezza**, Maximum Duration = **Durata massima**, Onset = **Insorgenza**, Stage N = **Stadio N**, Critical Success/Success/Failure/Critical Failure = **Successo critico / Successo / Fallimento / Fallimento critico**, «1 to 3» (azioni) = «Da 1 a 3».
3. CD e tiri: DC N = **CD N** (il numero resta identico); «fortitude/reflex/will save DC N» = «tiro salvezza di **Tempra / Riflessi / Volontà** CD N»; «basic … save» = «tiro salvezza **base** di …»; flat check = **prova semplice**; «attack roll» = tiro per colpire.
4. Dadi e numeri: lascia `2d6`, `1d8+8`, `+2`, `-1` esattamente come sono (sono cliccabili e il test li confronta). Danni: «2d6 danni **perforanti/contundenti/taglienti**», «3d8 danni **da acido / da fuoco / da freddo / da elettricità / da veleno / da vuoto / sonori**» (cold = **freddo**, spirit = **spirituale**), «danni persistenti da sanguinamento», «danni senza tipo» (untyped), «danni di precisione».
5. Distanze in **metri** (1,5 m = 5 ft): 5→1,5; 10→3; 15→4,5; 20→6; 25→7,5; 30→9; 35→10,5; 40→12; 45→13,5; 50→15; 60→18; 80→24; 100→30; 120→36 m; 1 ft = 30 cm, 2 ft = 60 cm, 6 in = 15 cm, 1 in = 2,5 cm; 1 mile = 1,5 km. «-5-foot status penalty to Speed» = «penalità di stato di -1,5 m alla Velocità».
6. Condizioni con la maiuscola come nell'inglese, dal glossario: Impreparato (Off-Guard), Prono, Afferrato, Trattenuto, Immobilizzato, Spaventato N, Nauseato N, Maldestro N, Infiacchito N, Prosciugato N, Stupefatto N, Rallentato N, Stordito N, Abbagliato, Accecato, Occultato, Nascosto, In Fuga, Paralizzato, Affaticato, Ferito, Affascinato, Privo di Sensi. Concordane il genere con il soggetto (la creatura è Prona, il bersaglio è Prono).
7. Azioni e manovre in maiuscola come nome: Muoversi (Stride), Passo (Step), Colpire/Colpo (Strike), Nuotare, Volare, Saltare (Leap), Scavare (Burrow), Strisciare (Crawl), Nascondersi, Muoversi Furtivamente, Cercare, Fuggire, Spingere, Afferrare, Sgambettare, Demoralizzare, Mettersi al Riparo, Infilarsi (Squeeze), Sopravvivere (Subsist), Rilasciare (Release), Mantenere l'Equilibrio (Balance), Occultare un Oggetto (Palm an Object), Disabilitare un Dispositivo, Scassinare una Serratura (nomi già in `actions.it.json`: verificali con `getContentNameIt('action', nome)`); «Colpo di fauci / di artiglio / di zanne / di corna» per «jaws / claw / fangs / horn Strike». Abilità: Acrobazia, Atletica, Furtività, Furto, Intimidazione, Esibizione, Sopravvivenza; «Sailing Lore» = Conoscenza della Navigazione.
8. Bonus/penalità: «circumstance bonus» = bonus di circostanza, «status» = di stato, AC = CA, HP/Hit Points = PF/Punti Ferita (temporanei), Speed = Velocità, Hardness = Durezza, «multiple attack penalty» = penalità per attacchi multipli, emanation/burst/cone = emanazione/esplosione/cono, difficult terrain = terreno difficile, 1 round = 1 round, reaction = reazione.
9. Tratti tra parentesi all'inizio: (Attack)=(Attacco), (Move)=(Movimento), (Poison)=(Veleno), (Disease)=(Malattia), (Inhaled)=(Inalato), (Auditory)=(Uditivo), (Olfactory)=(Olfattivo), (Visual)=(Visivo), (Concentrate)=(Concentrazione), (Emotion)=(Emozione), (Fear)=(Paura), (Mental)=(Mentale), (Manipulate)=(Manipolazione), (Cold)=(Freddo), (Electricity)=(Elettricità), (Primal)=(Primordiale), (Earth)=(Terra).
10. Nomi di capacità dentro il testo (es. «Aquatic Ambush», «Reactive Strike», «Attack of Opportunity»): usa il nome italiano già in uso (Imboscata Acquatica, Colpo Reattivo, Attacco di Opportunità; per gli altri `src/data/i18n/creatures-summon-abilities.json`, `actions.it.json`, `GLOSSARIO-IT.md`). Se la capacità non ha ancora un nome italiano, mettilo in `"names"` del tuo lotto (regola 16) e usa lo stesso nome nel testo.
11. Il nome della creatura nel testo («The giant badger…») diventa il nome comune italiano in minuscolo con articolo («il tasso gigante»); i nomi propri/di specie senza traduzione nei dati (hexmoth, bunyip, holdfast, Skurg, rt5rrmn…) restano in originale. Usa `src/data/i18n/creatures-summon.json` per i nomi già tradotti.
13. Coerenza con i nomi dei dati (revisione T0): «Escaping the attach(ment)» = «Fuggire dall'aggancio» (Escape = Fuggire; Attach = Attaccarsi); nomi delle creature SEMPRE come in `creatures-summon.json` (es. Shocker Lizard = Lucertola Folgorante → nel testo «la lucertola folgorante»; Behemoth Hippopotamus = Ippopotamo Colossale; Leopard Seal = Leopardo Marino; Giant Fangtooth = Pesce Zannuto Gigante; Giant Porcupine = Istrice Gigante; Riptide Octopus = Polpo di Risacca; Brood Leech Swarm = Sciame di Sanguisughe; Common/Spiny Eurypterid = Euripteride): controllali con `creatureNameIt(nome)` prima di scrivere.
14. Hellknight = «Cavaliere Infernale» al SINGOLARE (utente 2026-11-20), «Cavalieri Infernali» solo quando il testo parla davvero di più cavalieri (es. la «Hellknight Cavalry Brigade», che ne contiene diversi: nel lotto 1 «Arrow Volley» resta al plurale).
15. Articoli davanti a nomi stranieri che iniziano per vocale/h aspirata non tradotti: elisione («l'hexworm», «dell'holdfast», «l'ankhrav»), mai «il hexworm».
16. Nomi di capacità: l'intestazione della carta usa `abilityNameIt(name)`; se restituisce ancora l'inglese, aggiungi il nome italiano in `"names"` del TUO lotto (`"Nome inglese": "Nome italiano"`), stesso nome usato nei testi. Lo script stampa «nomi di capacità senza traduzione» per lotto (obiettivo 0). Non toccare `creatures-summon-abilities.json` (file condiviso: conflitti tra traduttori).
17. Citazioni tra virgolette alte «…»; apostrofo dritto `'`; mai i caratteri `"` non escapati dentro il JSON. Se l'originale è il solo nome della capacità (es. «All Around Vision»), la traduzione è il solo nome italiano.

## Termini NUOVI (assenti da dati e glossario: da far approvare all'utente)

Controllati con `abilityNameIt` / `getContentNameIt` / `TRAIT_IT` (script di sola lettura): i nomi già esistenti sono stati usati nel lotto 1 e NON sono nuovi (es. Buck = Disarcionare, All-Around Vision = Visione Totale, Capsize = Rovesciare, Breach = Emergere, Descend on a Web = Calarsi su una Ragnatela, Leap = Saltare, Manipulate = Manipolazione, Blood Drain = Succhiare Sangue, Constrict = Stritolare, Breath Weapon = Arma a Soffio). Chi traduce gli altri lotti faccia lo stesso controllo per ogni nome di capacità citato nel testo.

**Approvati dall'utente 2026-11-20 (comunicato dal coordinatore):** Arrotolamento Difensivo, Posizione Difensiva, Doppio Morso, Zuffa Polverosa, Frantumare la Chitina, Schiacciare la Gola, Emettere Muschio, Dirigere, Forza Urlante, Rottura, Conoscenza della Navigazione, 1 miglio = 1,5 km, nomi delle creature. **Ancora da approvare:** i nomi di capacità del blocco `names` di `lotto-1.it.json` (Rapire, Scarica, Amplificare il Voltaggio, …, tutti gli altri 91).

Termini usati nel lotto 1 a mia scelta, assenti da dati e glossario:

- Defensive Curl = **Arrotolamento Difensivo**; Defensive Posture = **Posizione Difensiva**
- Double Chomp = **Doppio Morso**; Dustup = **Zuffa Polverosa**; Crush Chitin = **Frantumare la Chitina**; Crush Throat = **Schiacciare la Gola**
- Emit Musk = **Emettere Muschio**; Conduct = **Dirigere**; Screaming Force = **Forza Urlante**; Rupture (di Inghiottire) = **Rottura**
- Nomi di capacità del lotto 1 che `abilityNameIt` lasciava in inglese (con le traduzioni di contenuto caricate: 91), ora in `names` di `lotto-1.it.json` (es. Abduct = Rapire, Discharge = Scarica, Amplify Voltage = Amplificare il Voltaggio, Badger Rage = Furia del Tasso, Conduct = Dirigere, Bellow = Muggito, Carry = Trasportare, Digest = Digerire, Clutch = Stringere…): da approvare in blocco; i lotti 2-4 ne hanno ancora 74 + 82 + 65 da aggiungere nel proprio `names`.
- Flat check = **prova semplice**; Sailing Lore = **Conoscenza della Navigazione**; 1 mile = **1,5 km**
- Creature del lotto 1 SENZA voce in `creatures-summon.json` (nel testo restano in originale o con un nome comune mio, da approvare): hexmoth, hexworm, holdfast, bunyip, slurk, ugvashi, floolf, damibwa, augdunar, khravgodon, blindheim, rt5rrmn, mitflit, boggard dreadknot, roc, bulette, ankhrav, aurumvorax, hyaenodon, platecarpus, skurg; resi con un nome comune mio: pescatore del cielo (Sky Fisher), becco di ferro (Great Ironbill), stella di terra mammut (Mammoth Land Star), cinghiale del sangue (Blood Boar), toro di Zagresh, rana da concerto (Concert Frog), scoiattolo delle caverne (Taldan Cave Squirrel), segugio esperto, cobra imperiale, tartaruga fulmine (Lightning Turtle), verme trivellatore/di ghiaccio/di lava/mangiamaghi/necrale imperatrice (Empress … Worm), verme bentonico, cicala piangente, coppermouth gigante. Le altre creature usano il nome dei dati (regola 13).

## Termini nuovi lotto 2

Scelti nel lotto 2 (assenti da dati e glossario), usati in modo coerente:

- Enzymic Vent = **Sfiato Enzimatico**; Feeding Frenzy = **Frenesia Alimentare**; Focused Reflection = **Riflesso Concentrato**; Hexdust Wind = **Vento di Polvere del Maleficio** (hex = maleficio, come «Concentrazione del Maleficio» nei talenti)
- Intimidating Display = **Dimostrazione Intimidatoria**; Kettle Up = **Raccogliersi a Bollitore** (Kettled Up = Raccolto a Bollitore); Tossed Scraps = **Rottami Lanciati**; Grab Debris = **Afferrare Detriti**
- Grasping Mandibles = **Mandibole Afferranti**; Mandible Frenzy = **Frenesia di Mandibole**; Capturing Grab = **Presa Catturante**; Healing Pulse = **Impulso Curativo**; Mangling Rend = **Strappo Maciullante**; Frill Defense = **Difesa del Collare**
- Low Light Vision = **Visione Crepuscolare**; Improved Push = **Spinta Migliorata**; Starless Shadow (patrocinio) = **Ombra Senza Stelle**; Final Herald = **Araldo Finale**; verdant burst (leshy) = **esplosione verdeggiante**; Hellknight = **Cavaliere/i Infernale/i** (regola 14; passaggio di coerenza)
- Creature: aurochs herd = mandria di uri; sky fisher = pescatore del cielo; fire jellyfish = medusa di fuoco; lightning turtle = tartaruga fulmine; magnetic gecko = geco magnetico; giant short-faced bear = orso dal muso corto gigante; war pig = maiale da guerra; Mammoth Land Star = stella di terra mammut; fading fox = volpe evanescente; empress lava/ice worm = verme della lava/del ghiaccio imperatrice; stonefish = pesce pietra; iron­bill = becco di ferro; scroungefeather, magnegor, chetamog, wolliped, khravgodon, rt5rrmn, holdfast, flynkett, megalictis, majungasaurus, zetogeki, megaprimatus restano in originale
- Danni a «danni senza tipo» per untyped; flat check = **prova semplice**; 1 ft = 30 cm; 5 ft = 1,5 m.

## Termini nuovi lotto 3

Scelti dal delegato del lotto 3, assenti da dati e glossario (nomi di capacità citati nel testo, o termini):

- Rearward Rush = **Impeto all'Indietro**; Reflective Arrows = **Frecce Riflettenti**; Rolling Thunder = **Tuono Rotolante**; Shadow Expulsion = **Espulsione d'Ombra**; Shell Shock = **Scossa del Guscio**; Shocking Burst = **Esplosione Elettrizzante**; Shift Form = **Cambiare Forma**; Spit Venom = **Sputare Veleno**; Sob = **Singhiozzo**; Protective Pinch = **Pinza Protettiva**; Pain Frenzy = **Frenesia del Dolore**; Predator's Advantage = **Vantaggio del Predatore**; Ravenous Embrace = **Abbraccio Vorace**; Cursed Metamorphosis = **Metamorfosi Maledetta**; Circle of Horns = **Cerchio di Corna**; Improved Knockdown = **Sgambettare Migliorato**; Kettle Up / Kettled Up = **Raccolto a Bollitore** (lo stesso nome va usato nel lotto 2); Rearward Rush e Kettle Up da allineare con il lotto 2 quando traduce Glide
- Claw Rend = **Squarciare con gli Artigli**; Administer First Aid = Prestare Primo Soccorso (già in `actions.it.json`, non nuovo); Grab an Edge = Aggrapparsi a un Bordo (già in `actions.it.json`, non nuovo); Feigning Death = **Fingere la Morte**; Retracted = **Ritratto**; Counteract = **controbilanciare** (glossario); fatal d12 = **fatale d12**; Incapacitation = **Incapacitazione**
- Creature: hyaenodon, olobigonde, wolliped, flynkett, con rit, chetamog, aurumvorax, yzobu, ugvashi, sportlebore, blindheim, damibwa in originale; coppermouth (in originale in tutti i lotti), pescatore del cielo (sky fisher), rana dorso-sporifero (sporeback frog), pesce pietra (stonefish), cane goblin (goblin dog), verme perforatore/del ghiaccio/della lava/mangiamaghi/necrale (bore/ice/lava/mage-eater/necral worm), stella di terra mammut (mammoth land star), corpo di cammelli (camel corps), tartaruga fulmine (lightning turtle). Per le altre creature si sono usati i nomi di `creatures-summon.json` (Orsogufo, Visitatore, Larva Gigante, Limaccia Gigante, Moffetta Gigante, Lucertola Folgorante, Balena da Cavalcatura, Alce, ecc.). Capacità citate nel testo e già nei dati: Stridio Raggelante, Picchiata, Fingere la Morte, Metamorfosi Maledetta, Vaiolo dei Goblin.
- Nota di processo: il lotto è stato inserito con uno script nello scratchpad (fonte: tabelle di traduzione indice→testo), non con Edit; il diff tocca solo i campi `it`.

## Non verificato

- Bundle: i lotti ora sono import dinamici (chunk a parte, scaricato solo in italiano); `name`/`creatures` restano nel JSON del chunk ma non nelle tabelle a runtime. Non verificato con `npm run build`/dimensioni del chunk.
- Il perimetro «animali» dà 921 testi distinti (non 676); le creature con sole varianti Weak/Elite o non comuni sono escluse come nel selettore.
- Lotto 1: i nomi delle creature sono stati confrontati con `creatures-summon.json` (script di sola lettura sui 160 nomi) e corretti. «Death Roll» = «Avvitamento Mortale» (decisione utente 2026-11-20): applicato in `feats.it.json`, `src/data/pets.ts` (manovra del compagno coccodrillo) e glossario.
- Test delle chiavi orfane: converte le 388 creature (~15-60 s nella suite principale).
- Resa nel browser non controllata (solo test): la resa passa dallo stesso campo `textIt` già usato dalle famiglie esistenti.

## Termini nuovi lotto 4

Assenti da dati e glossario (verificati con `abilityNameIt`), usati con coerenza nel lotto 4:

- Chase Down = **Inseguire**; Stampede = **Fuga Precipitosa** (resta nel nome inglese in `name`, solo nei testi); Standstill = **Immobilità**
- Crawling Stabs = **Pugnalate Striscianti**; Unfettered Movement = **Movimento Libero**
- Support (compagno animale) = **Assistere**; Tail Sweep = **Spazzata di Coda**; Writhing Arms = Braccia Contorcenti (nome già nei dati, non nuovo)
- Terrifying Squeal = **Strillo Terrificante** (rivisto); Unnerving Hiss = **Sibilo Inquietante**; Vitriol = **Vetriolo**; Venomous Spit = **Sputo Velenoso**; Wallow = **Rotolarsi**
- Tratti: Incapacitation = **Incapacitazione**; Virulent = **Virulento**; Curse = **Maledizione**; Occult = **Occulto**; Flourish = Sfoggio (già in glossario)
- Malattie: pyrexic malaria = **malaria piretica**; putrid plague = **peste putrida**; flea fever = **febbre delle pulci**; tick fever = **febbre da zecche**
- Taglie nei Colpi: Medium/Small della creatura inghiottita = **Media / Piccola**; Huge = **Enorme**; Gargantuan = **Mastodontica**
- Creature: uccello del terrore (terror bird), averla del terrore (terror shrike), maiale da guerra (war pig), rana lancia (spear frog), pescatore delle caverne (cave fisher), pesce zannuto gigante (fangtooth, nome dei dati), terizinosauro, ippocampo, libellula, mantide orchidea/letale, anguilla elettrica, aurumvorax (ironbill = «becco di ferro» in tutti i lotti)/squirrelwind/majungasaurus/megaprimatus/zetogeki/magnegor/coppermouth/sportlebore/visitant/dreadknot/con rit/scroungefeather (restano in originale)

## Passaggio di coerenza sui quattro lotti (2026-11-20)

Metodo: conteggi delle varianti di ogni termine sui soli campi `it` (script di sola lettura) e verifica che ogni nome di capacità citato nel testo inglese compaia nella forma di `abilityNameIt`. Esito: i quattro lotti erano già uniformi su etichette, CD, condizioni, danni (freddo, senza tipo, sanguinamento), metri e verbi; corretti i punti sotto.

| Termine inglese | Forma unica | Corretto |
|---|---|---|
| Trigger / Requirements / Effect / Frequency / Stage / Maximum Duration | Innesco / Requisiti / Effetto / Frequenza / Stadio / Durata massima | già uniforme |
| X save DC N | «tiro salvezza di Tempra/Riflessi/Volontà CD N» (singolare); plurale «ai tiri salvezza su X» ammesso | 3 «su/sui» singolari → «di» (lotti 1 e 3) |
| Restrained / Immobilized | Trattenuto / Immobilizzato (come nell'inglese) | lotto 2: 4 voci «Immobilizzato» → «Trattenuto» |
| Escape (azione) | Fuggire | lotto 2: 4× «Sfuggire» → «Fuggire»/«riescono a Fuggire» |
| Climb / Leap | Scalare / Saltare | lotto 2: «si Arrampica» → «Scala» |
| Knockdown | Sgambettare | lotto 3: «Atterramento Migliorato» → «Sgambettare Migliorato» |
| Hellknight | Cavaliere/i Infernale/i (plurale solo se più cavalieri) | lotto 2 «Hellknight», lotto 4 «dell'Inferno» → «Cavalieri Infernali» |
| Sky Fisher / Great Ironbill / Blood Boar | pescatore del cielo / grande becco di ferro / cinghiale del sangue | lotto 4: «ironbill», «cinghiale di sangue» |
| Ogre Spider, Shocker Lizard, Titan Centipede, Rat Snake Swarm, Fangtooth, Reef Octopus, Giant Swamp Fly, Giant Whiptail Centipede, Goblin Dog, Leopard Seal, Giant Short-faced Bear, Giant Solifugid, Chimpanzee Visitant | nomi di `creatures-summon.json` (ragno ogre, lucertola folgorante, centopiedi titano, serpenti dei ratti, pesce zannuto gigante, polpo di barriera, mosca di palude gigante, centopiedi frusta gigante, cane dei goblin, leopardo marino, orso dal muso corto gigante, solifuga gigante, visitatore scimpanzé) | lotti 2, 3, 4 |
| Emperor Cobra / Lightning Turtle / Empress Lava Worm | cobra imperiale / tartaruga fulmine / verme della lava imperatrice | lotti 1, 2 |
| Capturing Grab, Tossed Scraps, Kettle Up, Chase Down, Terrifying Squeal, Protective Pinch, Shell Shock | Presa Catturante, Rottami Lanciati, Raccogliersi a Bollitore, Inseguire, Strillo Terrificante, Pinza Protettiva, Scossa del Guscio | titolo (`names`) e testo allineati |
| Tossed Scraps, Restore Final Herald, Javelin Barrage, Passive Points, Projectile Vomit, Seed Spores, Staggering Sail, Gnashing Grip, Squealed Outrage | Rottami Lanciati (lotto 4 uniformato a 2), Ripristinare l'Araldo Finale (come «Araldo Finale» nei testi), Raffica di Giavellotti, Punte Passive, Vomito a Getto, Spore Seminatrici, Vela Stordente, Presa Digrignante, Strillo Indignato | revisione T2 |
| Pointed Charge, Winnowing Claws | **scelte mie, parafrasi**: Carica a Corna Basse (alternativa: Carica di Punta), Artigli Trascinanti (alternativa: Artigli Rastrellanti) | da approvare |
| square (griglia) | quadretto/quadretti (come `spells.it.json`: 90 contro 34; nei lotti 1-4 uniformato) | revisione T2 |
| «Successo:» / «Fallimento:» + testo | maiuscola dopo i due punti (come l'app: «Successo critico</strong> La…»; 19 voci contro 15). **Superata (coordinatore, 2026-12-04):** nei lotti MC T1-T15 ed E1-E10 si scrive in minuscolo dopo i due punti; i lotti 1-4 degli evocati restano da uniformare (seguito in HANDOFF) | uniformato, poi superata |
| «deve riuscire … o» | sempre «riuscire in un tiro salvezza … o» + infinito (diventare/essere/subire) | lotti 2 e 4 |
| restrained / greater difficult terrain / narrow ledges | Trattenuto / terreno difficile maggiore / cornicioni stretti | lotto 2 |
| Bulette, damibwa | «la bulette» (femminile), «il damibwa» (maschile) | lotti 1-3 |
| riga Velocità (swim/climb/fly/burrow) | nuotare/scalare/volare/scavare (stesse parole di `pets.speed.*`) | `monsterSpeedsTextIt`, vale per ogni statblock in italiano, archivio GM compreso |
| Death Roll | Avvitamento Mortale | dati, compagno e glossario |

Restano volutamente invariati: «Prone» accordato al plurale («cadono Prone» = Prone femminile plurale italiano), forme del tipo «Il verme del gelo» (nome dei dati di Frost Worm, non il tipo di danno «freddo»).

## Elenco unico da approvare (nomi nuovi)

**Approvati dall'utente 2026-11-20:** i 314 nomi di capacità dei blocchi `names` (comprese le parafrasi Carica a Corna Basse e Artigli Trascinanti), dopo la revisione T2; Hexdust Wind = Vento di Polvere del Maleficio.

1. Termini del lotto 1 già approvati (vedi sopra).
2. **Nomi di capacità** nei blocchi `names` dei lotti: **314 voci** (lotto 1: 91, lotto 2: 75, lotto 3: 83, lotto 4: 65), da approvare in blocco. Esempi: Rapire (Abduct), Scarica (Discharge), Amplificare il Voltaggio (Amplify Voltage), Furia del Tasso (Badger Rage), Muggito (Bellow), Trasportare (Carry), Digerire (Digest), Inseguire (Chase Down), Rotolarsi (Wallow), Raccogliersi a Bollitore (Kettle Up), Squittio Terrificante (Terrifying Squeal), Fuga Precipitosa (Stampede), Cambiare Forma (Shift Form), Vetriolo (Vitriol). Elenco completo e modificabile: `names` in testa a ciascun `lotto-N.it.json`; elenco leggibile delle 314 coppie in `C:\Users\sacri\AppData\Roaming\Claude\side-session-notes\local_c238f055-0182-4e36-8c0b-f20fad1ce587\trad-evocati-nomi-da-approvare.md` (cartella note condivisa, fuori dal repo).
3. Termini scelti dai traduttori nelle sezioni «Termini nuovi lotto 2/3/4» qui sopra (condizioni di malattia, taglie, creature senza voce nei dati) da approvare con le stesse sezioni.
4. Creature senza voce in `creatures-summon.json` rese con un nome comune: elenco nel lotto 1 (pescatore del cielo, becco di ferro, stella di terra mammut, cinghiale del sangue, rana da concerto, scoiattolo delle caverne, tartaruga fulmine, cobra imperiale…) e nelle sezioni dei lotti 2-4.

## Build (`npm run build`, 2026-11-20)

Riuscita. I lotti sono chunk separati, caricati solo in italiano (non in `index.html`): `lotto-1.it` 125,42 kB (gzip 32,11), `lotto-2.it` 120,16 (31,46), `lotto-3.it` 122,24 (31,39), `lotto-4.it` 123,51 (31,67), totale ≈ 491 kB (gzip ≈ 126,6); `summonTexts` 1,04 kB. Resa nel browser: vedi la sezione «Browser».

## Browser (2026-11-20, dev server dal mio worktree su porta 5199, fermato a fine prova)

Metodo: browser integrato, personaggio di prova «QA Evocati» (fixture `C-ranger-compagno-custom.json` con tre creature evocate inserite da console: Lucertola Folgorante, Coccodrillo, Tasso Gigante, «Summon Animal» rango 3, più un compagno coccodrillo «Snappy»). Viewport 1440 e 375, italiano e inglese. Stato del codice: ultimo merge di `lavoro/traduzioni-evocati` (f66f1e97d).

| Verifica | Esito |
|---|---|
| Scheda, tab Compagni/Pets, 1440 IT | titoli IT (Lucertola Folgorante, Coccodrillo, Tasso Gigante); azioni «Elettrolocalizzazione Superiore · Passiva», «Amplificare il Voltaggio · Reazione», «Scarica · 2 azioni», «Esplosione Elettrizzante · 3 azioni», «Avvitamento Mortale · 1 azione», «Furia del Tasso · 1 azione»; testi in italiano, metri, «CD», «tiro salvezza base di Riflessi»; nessuna annotazione grezza (`@…`, `[[`, `{item`) |
| Dadi cliccabili | 5 dadi nella Lucertola, 2 nel Tasso; clic su «3d6» di Scarica: finestra dadi con titolo «Lucertola Folgorante: Scarica - 3d6», totale 15 |
| Scheda 1440 EN | titoli e azioni in inglese («Shocker Lizard», «Discharge · 2 actions», «Death Roll»), piedi, 5 dadi: invariato |
| Scheda 375 IT e EN | stesso contenuto, nessun overflow orizzontale (scrollWidth = clientWidth = 375), dadi in linea nel testo |
| Bestiario GM (`/gm/monsters`, Archivio creature, senza login) | resta in inglese come da decisione B25: avviso «Nomi e descrizioni sono in inglese…», nomi/testi originali, etichette di interfaccia in italiano; nessun testo dei lotti compare nell'archivio. Controllo in inglese non ripetuto (nessun codice toccato lì) |
| Compagno coccodrillo | «Avvitamento Mortale» c'è nella carta del coccodrillo evocato e nei dati del compagno (`pets.ts`: «Manovra Avanzata: Avvitamento Mortale», letto da console); NON visibile sulla scheda del compagno di prova, perché a livello 1 («Giovane») la manovra avanzata non è ancora disponibile (compare solo agli stadi agile/selvaggio): non provato a quel livello |
| Console | nessun errore nei buffer letti dopo ogni ricarica; il browser scarta i messaggi più vecchi, quindi non copre l'intera sessione |

Osservazione fuori lista (poi corretta): la riga «Velocità» del coccodrillo evocato mostrava «swim 7,5 m» in inglese; ora `monsterSpeedsTextIt` la rende «nuotare» in italiano (test di funzione, test del componente in `GMMonsterStatBlock.test.tsx`). **Il browser non è stato rifatto dopo questa modifica** (né dopo i correttivi ai lotti 2-4).

Screenshot (`docs/report/img-evocati/`): `it-1440-scheda-lucertola.jpg`, `it-1440-dado-cliccabile.jpg`, `it-1440-coccodrillo-evocato.jpg`, `en-1440-scheda-shocker-lizard.jpg`, `it-375-scheda-lucertola.jpg`, `en-375-scheda-shocker-lizard.jpg`, `it-1440-gm-archivio-shocker-lizard.jpg`.

![IT 1440 scheda](img-evocati/it-1440-scheda-lucertola.jpg)
![IT 1440 dado](img-evocati/it-1440-dado-cliccabile.jpg)
![IT 1440 coccodrillo](img-evocati/it-1440-coccodrillo-evocato.jpg)
![EN 1440 scheda](img-evocati/en-1440-scheda-shocker-lizard.jpg)
![IT 375](img-evocati/it-375-scheda-lucertola.jpg)
![EN 375](img-evocati/en-375-scheda-shocker-lizard.jpg)
![IT 1440 archivio GM](img-evocati/it-1440-gm-archivio-shocker-lizard.jpg)

Nota: durante la prova l'utente ha scritto «ok ai nomi» (2026-11-20); NON lo registro come approvazione dei nomi di capacità: il coordinatore la conferma con l'utente dopo i correttivi ai nomi (alcuni sono cambiati).
