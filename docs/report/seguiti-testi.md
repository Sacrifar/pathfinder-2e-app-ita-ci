# Seguiti testi: riti ed Esemplare — tabella «inglese → proposta»

Lotto `claude/seguiti-testi` (FL-A decisione 1, FL-B seguito FL-5, parte 3 luoghi). **Stato: approvata il 2026-12-02 dal coordinatore, a nome dell'utente, che dorme e aveva confermato in anticipo le proposte consigliate (D1-D13, 5, 5b); approvata anche l'attesa riscritta in `rituals.test.ts`. Testi scritti come definitivi.**

**Correzioni in fase di scrittura (fonti già nell'app trovate dopo la tabella):** Mwangi Expanse = **Espansione Mwangi** (non «Distesa del Mwangi»: 8 usi già nell'app), Verduran Forest = **Foresta Verduran** (già usata nei background). Nei background le 10 regioni dei prerequisiti «Regione - …» erano tutte in inglese: tradotte con le forme già in uso (Terre Spezzate, Occhio del Terrore, Strada d'Oro, Terre Impossibili, Vecchio Cheliax, Terre delle Saghe, Espansione Mwangi) e tre nuove della stessa famiglia: **High Seas = Alti Mari, Shining Kingdoms = Regni Splendenti, Absalom and Starstone Isle = Absalom e l'Isola della Pietra Stellare**. Non toccati: «Emperor's Peak» e simili non in elenco (vedi Non verificato).

## 0. Esito dell'approvazione

Le tabelle 1-5c sono state approvate in blocco (vedi sopra); scritte come proposte. I numeri di riga sono quelli di questo file.

Come sono stati raccolti: ogni rito dei dati (`isRitual`) → costo, prova primaria, prova secondaria, testi **distinti**. Costi: 135 distinti (1 già tradotto + 134 qui, il già tradotto è la riga 1). Prove: 61 testi che l'analizzatore di `rituals.ts` non sapeva rendere (23 primarie, 38 secondarie); tutte le altre (le varianti «Arcano o Occultismo (esperto)», ecc.) si traducevano già. Perché per testo intero: sono frasi libere dei dati, con elenchi e numeri diversi in ogni rito; il test `rituals.testoIt.test.ts` verifica che ogni testo dei dati abbia la resa e che la tabella non abbia voci orfane.

## Convenzioni usate (tutte già nell'app / glossario)

- gp → **mo** (glossario); migliaia con il punto (4.500 mo); × tenuto; distanze e volumi metrici (decisione utente «italiano in metri», 2026-11-15): 1.000 miglia → **1.600 km**, 1 gallone → **4 litri**, 1 pinta → **mezzo litro** (arrotondati; nessun precedente nell'app per miglia/galloni, vedi D10).
- spell rank → **«rango dell'incantesimo»**, ritual rank → **«rango del rito»** (glossario righe 50-51: «grado» è vietato per gli incantesimi, B135; la prima bozza lo usava per errore), target's level → «livello del bersaglio», primary/secondary caster → «incantatore principale/secondario» (D11).
- Recall Knowledge → **«Ricordare Conoscenza»** (glossario riga 133, `translations.ts`).
- Prove: nomi delle abilità già nell'app (Arcano, Natura, Occultismo, Religione, Artigianato, Intrattenere, Intimidire, Furto…); DC → **CD**; Lore → «Conoscenza (X)»; gradi → addestrato/esperto/maestro/leggendario.
- Tipi di creatura nei requisiti (nomi già nell'app: Patto Daimonico / Demoniaco / Diabolico / dei Div): **daemon → «daemon»** (invariato: `TRAIT_IT` in `traitLabel.ts` riga 113 e «Araldi dei Daemon»; «daimonico» resta solo aggettivo, «Patto Daimonico»), **demon → «demone»**, **devil → «diavolo»** (stessa riga di `TRAIT_IT`), **div → «div»** (invariabile, come «Patto dei Div»), **urdefhan → «urdefhan»** (come «Carne di Urdefhan»). **Mosquito Witch** vedi D8.
- Nomi dei riti citati: come in `spells.it.json`.

## Punti da decidere (i veri termini nuovi)

| # | Inglese | Proposta | Perché / alternativa |
|---|---|---|---|
| D1 | magical foci (costo di Empower Ley Line, Establish Nexus) | **focalizzatori magici** | «focus» non si usa (glossario: incantesimo di focalizzazione). Alternativa: «catalizzatori magici» |
| D2 | focusing diagrams (Mindscape Door/Shift) | **diagrammi di concentrazione** | il diagramma serve a concentrare; alternativa «di focalizzazione» |
| D3 | ley line | **linea ley** | come «Potenziare la Linea Ley»; ma il rito «Synchronize Ley Line» è «Sincronizzare Linea di Forza»: l'app ha già due rese. Propongo di NON toccare i nomi dei riti e usare «linea ley» nei testi nuovi |
| D4 | Lore: Maze / Willowshore / Pharasma / Void / Tanglebriar / Mammoth Lord / Alcohol | **Labirinti / Willowshore / Pharasma / Vuoto / Tanglebriar / Signore dei Mammut / Alcolici** | Alcolici esiste già in `loreSubtypeTranslations`; Willowshore, Pharasma (dea) e Tanglebriar sono nomi propri di luoghi/divinità e restano; i nuovi stanno solo nella tabella dei riti (non in `loreSubtypeTranslations`, per non toccare le altre schermate) |
| D5 | Mythic Point (costo di Rite of Cleansing Flame) | **Punto Mitico** | già in glossario |
| D6 | the check has the secret trait | **la prova ha il tratto segreto** | «secret» = segreto (tratto già in uso) |
| D7 | whichever is used / isn't used for the primary check | **quella usata / quella non usata per la prova primaria** | la «quella» rimanda all'abilità (femminile) |
| D8 | Mosquito Witch | **Strega delle Zanzare** | nome di un PNG in Pestilenza di Zanzare |
| D9 | proficiency (Nature (proficiency), Shroud of the Provinces) | **competenza** | |
| D10 | 1,000 miles / 1 gallon / 1 pint (costi) | **1.600 km / 4 litri / mezzo litro** | conversioni arrotondate; nell'app non c'è un precedente per miglia e galloni nei testi dei riti |
| D11 | primary / secondary caster | **incantatore principale / secondario** | le etichette dei riti in `it.ts` sono «Primario / Secondario» (non nominano l'incantatore): la frase libera dei costi no. Alternativa: «incantatore primario / secondario» |
| D12 | Mammoth Lord Lore | **Conoscenza (Signore dei Mammut)** | singolare; nei dati compare come `Mammoth Lord` (un titolo) |
| D13 | Saggi: Fortitude, Society, Will | **Tempra, Società, Volontà** | termini già nell'app |

## 1. Costi dei riti (135 righe)

| # | Inglese | Proposta |
|---|---|---|
| 1 | costumes, props, and reagents, plus cloth worth a total value of 10 gp x the target's level | costumi, oggetti di scena e reagenti, più stoffa per un valore totale di 10 mo × il livello del bersaglio |
| 2 | rare oils, see Creature Creation Rituals | oli rari, vedi i Rituali di Creazione delle Creature |
| 3 | reagents and oils worth a total value of 4,500 gp | reagenti e oli per un valore totale di 4.500 mo |
| 4 | rare silks worth a total value of 20 gp x the spell rank | sete rare per un valore totale di 20 mo × il rango dell'incantesimo |
| 5 | parchment, ink, and an item of value from each bettor worth at least 50 gp | pergamena, inchiostro e un oggetto di valore da ogni scommettitore, del valore di almeno 50 mo |
| 6 | totems related to the associated goal | totem legati all'obiettivo associato |
| 7 | one gem worth a total value of the target's level (minimum 1) × 5 gp, for each target | una gemma per un valore totale pari al livello del bersaglio (minimo 1) × 5 mo, per ogni bersaglio |
| 8 | rare incense and offerings worth a total value of 20 gp × the target's level | incenso raro e offerte per un valore totale di 20 mo × il livello del bersaglio |
| 9 | herbs, 1/5 the value on Creature Creation Rituals table | erbe, 1/5 del valore indicato nella tabella dei Rituali di Creazione delle Creature |
| 10 | crushed gems and spices worth 250 gp | gemme frantumate e spezie per un valore di 250 mo |
| 11 | a lavish meal with expensive alcohol for every caster (225 gp) | un pasto sontuoso con alcolici costosi per ogni incantatore (225 mo) |
| 12 | alchemical herbs and components worth a total of 1,000 gp × the target's level | erbe e componenti alchemici per un valore totale di 1.000 mo × il livello del bersaglio |
| 13 | rare incense and offerings worth a total value of 20 gp | incenso raro e offerte per un valore totale di 20 mo |
| 14 | warding circle ingredients worth a total value of 2 gp × the spell rank × the target's level | ingredienti per un cerchio di protezione per un valore totale di 2 mo × il rango dell'incantesimo × il livello del bersaglio |
| 15 | powdered dawnsilver and rare grave dirt worth 10,000 gp | argento dell'alba in polvere e rara terra di tomba per un valore di 10.000 mo |
| 16 | 10 gp | 10 mo |
| 17 | bells, hourglasses, and water clocks worth a total of 1,000 gp | campane, clessidre e orologi ad acqua per un valore totale di 1.000 mo |
| 18 | 3 drops of fresh water taken from a naturally occurring lake within 1,000 miles of the ritual site | 3 gocce d'acqua dolce prese da un lago naturale entro 1.600 km dal luogo del rito |
| 19 | Alcohol worth a total of 20 gp × the ritual level | Alcolici per un valore totale di 20 mo × il livello del rito |
| 20 | rare candles and incense worth a total value of 50 gp | candele e incenso rari per un valore totale di 50 mo |
| 21 | rare laboratory supplies and reagents worth the target's level (minimum 1) × 100 gp | materiali da laboratorio e reagenti rari per un valore pari al livello del bersaglio (minimo 1) × 100 mo |
| 22 | a replica keystone of the target building crafted from quartz worth 4,500 gp | una copia in quarzo della chiave di volta dell'edificio bersaglio, del valore di 4.500 mo |
| 23 | rare incense worth a total value of 300 gp | incenso raro per un valore totale di 300 mo |
| 24 | rare incense worth a total value of 150 gp | incenso raro per un valore totale di 150 mo |
| 25 | an ornate mirror worth at least 100 gp, naturally occurring round fruit the size and number of the target's eyes, and the same amount of flawless silver needles worth at least 1 gp each | uno specchio ornato del valore di almeno 100 mo, frutti tondi naturali della dimensione e nel numero degli occhi del bersaglio, e altrettanti aghi d'argento impeccabili del valore di almeno 1 mo ciascuno |
| 26 | rare incense and offerings worth a total value of 20 gp × the spell rank | incenso raro e offerte per un valore totale di 20 mo × il rango dell'incantesimo |
| 27 | precious clay, wood, or other modeling materials worth spell rank × 20 gp | argilla, legno o altri materiali da modellazione preziosi per un valore di rango dell'incantesimo × 20 mo |
| 28 | incense worth 50 gp | incenso per un valore di 50 mo |
| 29 | rare spices and seasonings worth a total value of 50 gp × the spell rank | spezie e condimenti rari per un valore totale di 50 mo × il rango dell'incantesimo |
| 30 | precious materials worth a total value of 800 gp | materiali preziosi per un valore totale di 800 mo |
| 31 | parasitic fungal spores | spore fungine parassite |
| 32 | Rare oils worth 480 gp | Oli rari per un valore di 480 mo |
| 33 | black onyx, see Creature Creation Rituals table | onice nero, vedi la tabella dei Rituali di Creazione delle Creature |
| 34 | the mindscape's anchors | le ancore del paesaggio mentale |
| 35 | holy water, powdered silver, and purified chalk worth 200 gp | acqua santa, argento in polvere e gesso purificato per un valore di 200 mo |
| 36 | six sets of rare herbs, each worth a total of 50 gp | sei set di erbe rare, ciascuno del valore totale di 50 mo |
| 37 | candles, specialty salts, and rare herbs worth 80 gp total | candele, sali speciali ed erbe rare per un valore totale di 80 mo |
| 38 | precious metals, rare incense, and herbs worth a total value of 15 gp per spell rank | metalli preziosi, incenso raro ed erbe per un valore totale di 15 mo per rango dell'incantesimo |
| 39 | rare items and offerings worth a total value of 2 gp x the spell rank x the target's level, see text for more details | oggetti rari e offerte per un valore totale di 2 mo × il rango dell'incantesimo × il livello del bersaglio, vedi il testo per i dettagli |
| 40 | magic items with a value of at least 2,000 gp | oggetti magici per un valore di almeno 2.000 mo |
| 41 | magical foci worth a total value of 50 gp × the spell rank × the target's level | focalizzatori magici per un valore totale di 50 mo × il rango dell'incantesimo × il livello del bersaglio |
| 42 | rare incense and offerings worth 300 gp | incenso raro e offerte per un valore di 300 mo |
| 43 | magical foci worth 100 gp × the spell rank × the node's level | focalizzatori magici per un valore di 100 mo × il rango dell'incantesimo × il livello del nodo |
| 44 | fine surgical tools and rare preservative salts and fluids worth a total value of 100 gp | strumenti chirurgici di pregio e rari sali e fluidi conservanti per un valore totale di 100 mo |
| 45 | mystical paint, elaborate veils, and powdered minerals worth 20,000 gp total | vernice mistica, veli elaborati e minerali in polvere per un valore totale di 20.000 mo |
| 46 | 25 gp | 25 mo |
| 47 | rare oils, cold iron bells worth at least 5 gp | oli rari, campane di ferro freddo del valore di almeno 5 mo |
| 48 | igneous stones and gems worth 1,500 gp, bat wings, horse hooves, and at least one lizard | pietre ignee e gemme per un valore di 1.500 mo, ali di pipistrello, zoccoli di cavallo e almeno una lucertola |
| 49 | high quality ingredients and brewing equipment worth 25 gp | ingredienti di alta qualità e attrezzatura per la preparazione per un valore di 25 mo |
| 50 | valuable oils and objects associated with the target worth a total value of 100 gp × the spell rank × the target's level | oli di valore e oggetti associati al bersaglio per un valore totale di 100 mo × il rango dell'incantesimo × il livello del bersaglio |
| 51 | water infused with drops of the primary caster's blood and a dozen deadly toxins worth a total of 50 gp | acqua infusa con gocce del sangue dell'incantatore principale e una dozzina di tossine letali per un valore totale di 50 mo |
| 52 | rare oils and powdered minerals worth 5,000 gp | oli rari e minerali in polvere per un valore di 5.000 mo |
| 53 | an offering of great personal value from each caster | un'offerta di grande valore personale da parte di ogni incantatore |
| 54 | mooncakes and rare tea worth 100 gp | dolci della luna e tè raro per un valore di 100 mo |
| 55 | rare oils worth 10 gp × the primary caster's level | oli rari per un valore di 10 mo × il livello dell'incantatore principale |
| 56 | an hourglass filled with ebon sand, worth at least 10,000 gp | una clessidra piena di sabbia d'ebano, del valore di almeno 10.000 mo |
| 57 | rare pigments and inks worth a total value of 20 gp × the target's level | pigmenti e inchiostri rari per un valore totale di 20 mo × il livello del bersaglio |
| 58 | building materials worth 25,000 gp | materiali da costruzione per un valore di 25.000 mo |
| 59 | sacramental beverages and a set of matching rings or other tokens worth 20 gp per secondary caster | bevande sacramentali e un set di anelli o altri simboli coordinati per un valore di 20 mo per ogni incantatore secondario |
| 60 | crafting materials worth at least 50 gp × the target's level; a lock of hair, nail clippings, or a vial of blood from the target | materiali da artigianato per un valore di almeno 50 mo × il livello del bersaglio; una ciocca di capelli, ritagli di unghie o una fiala di sangue del bersaglio |
| 61 | reagents to construct the magical prison worth a total value of 800 gp × the target's level | reagenti per costruire la prigione magica per un valore totale di 800 mo × il livello del bersaglio |
| 62 | rare oils worth a total value of 10 gp × the target's level | oli rari per un valore totale di 10 mo × il livello del bersaglio |
| 63 | fine paper and ink worth a total value of the target's level × 25 gp | carta e inchiostro pregiati per un valore totale pari al livello del bersaglio × 25 mo |
| 64 | rare sticks of incense worth 10 gp | bastoncini di incenso rari per un valore di 10 mo |
| 65 | talismans written with rare inks worth 500 gp | talismani scritti con inchiostri rari per un valore di 500 mo |
| 66 | a favorite food or drink and a wearable token with personal or familial significance worth 10 gp total | un cibo o una bevanda preferiti e un oggetto da indossare con valore personale o familiare, per un valore totale di 10 mo |
| 67 | a pair of jeweled mirrors worth a total value of 50 gp × the level of the highest-level target | un paio di specchi ingioiellati per un valore totale di 50 mo × il livello del bersaglio di livello più alto |
| 68 | incense and focusing diagrams worth a total value of the target's level (minimum 1) × 1 gp, for each target | incenso e diagrammi di concentrazione per un valore totale pari al livello del bersaglio (minimo 1) × 1 mo, per ogni bersaglio |
| 69 | focusing diagrams and incense worth 28 gp | diagrammi di concentrazione e incenso per un valore di 28 mo |
| 70 | amber and rare incense worth 750 gp | ambra e incenso raro per un valore di 750 mo |
| 71 | at least 1 gallon of clean river water | almeno 4 litri di acqua pulita di fiume |
| 72 | toy carriage, horse statues, rare incense, and feathers worth 50 gp total | una carrozza giocattolo, statue di cavalli, incenso raro e piume per un valore totale di 50 mo |
| 73 | incense worth a total value of 150 gp | incenso per un valore totale di 150 mo |
| 74 | 1 or more boats or ships worth a total of 10,000 gp | 1 o più barche o navi per un valore totale di 10.000 mo |
| 75 | rice grains and incense worth 60 gp | chicchi di riso e incenso per un valore di 60 mo |
| 76 | objects collected from the site worth 50 gp × spell’s rank × the primary caster’s level | oggetti raccolti sul luogo per un valore di 50 mo × il rango dell'incantesimo × il livello dell'incantatore principale |
| 77 | special foods, herbs, and minerals worth a total value of 45,000 gp | cibi speciali, erbe e minerali per un valore totale di 45.000 mo |
| 78 | rare oils, salts, and herbs worth a total value of 15 gp | oli rari, sali ed erbe per un valore totale di 15 mo |
| 79 | pearls or other gems worth a total value of 50 gp | perle o altre gemme per un valore totale di 50 mo |
| 80 | rare incense, precious metals, and purified chalk worth 500 gp | incenso raro, metalli preziosi e gesso purificato per un valore di 500 mo |
| 81 | rare incense and offerings worth a total value of 2 gp × the spell rank × the target's level, see text for more details | incenso raro e offerte per un valore totale di 2 mo × il rango dell'incantesimo × il livello del bersaglio, vedi il testo per i dettagli |
| 82 | art supplies worth at least 100 gp × the target's level and at least one pint of blood from the target | materiali d'arte per un valore di almeno 100 mo × il livello del bersaglio e almeno mezzo litro di sangue del bersaglio |
| 83 | bones, teeth, or claws of beasts worth 150 gp | ossa, denti o artigli di bestie per un valore di 150 mo |
| 84 | faerie circle ingredients worth a total value of 1 gp × the spell rank × the target's level | ingredienti per un cerchio fatato per un valore totale di 1 mo × il rango dell'incantesimo × il livello del bersaglio |
| 85 | rare incense and offerings worth a total value of 10 gp × your level | incenso raro e offerte per un valore totale di 10 mo × il tuo livello |
| 86 | rare incense and offerings worth a total value of 2,000 gp | incenso raro e offerte per un valore totale di 2.000 mo |
| 87 | ceramics, incense, and pigments worth 100,000 gp | ceramiche, incenso e pigmenti per un valore di 100.000 mo |
| 88 | gemstones worth 1,500 gp, fragments or significant items associated with the dead runelord | gemme per un valore di 1.500 mo, frammenti o oggetti significativi associati al signore delle rune defunto |
| 89 | fruits, nuts, and drink worth 5 gp | frutta, noci e bevande per un valore di 5 mo |
| 90 | crystals, baubles, food, and drink worth 15 gp | cristalli, ninnoli, cibo e bevande per un valore di 15 mo |
| 91 | rare items and offerings worth a total of 2 × the spell rank × the target's level | oggetti rari e offerte per un valore totale di 2 × il rango dell'incantesimo × il livello del bersaglio |
| 92 | a piece of the target's body (a lock of hair, a small vial of blood, etc.), First World herbs worth the target's level x 50 gp, and the heart of the creature you wish to turn the target into | una parte del corpo del bersaglio (una ciocca di capelli, una piccola fiala di sangue, ecc.), erbe del Primo Mondo per un valore pari al livello del bersaglio × 50 mo e il cuore della creatura in cui vuoi trasformare il bersaglio |
| 93 | valuable items of whimsy and sweet foodstuffs worth 500 gp | oggetti stravaganti di valore e dolciumi per un valore di 500 mo |
| 94 | musical instruments, rare mushrooms, and valuable items of whimsy worth 1,000 gp | strumenti musicali, funghi rari e oggetti stravaganti di valore per un valore di 1.000 mo |
| 95 | blessed salt, citrus fruits (such as yuzu or limes), and rare spices worth 25 gp × the spell rank | sale benedetto, agrumi (come yuzu o lime) e spezie rare per un valore di 25 mo × il rango dell'incantesimo |
| 96 | valuable treasures from the target dragon's hoard worth a total value of 50,000 gp | tesori di valore dal tesoro del drago bersaglio per un valore totale di 50.000 mo |
| 97 | 100 gp in special wine and symbolic herbs | vino speciale ed erbe simboliche per 100 mo |
| 98 | fees for opera actors, their meals, facial paint, costumes, incense, and offerings of alcohol, tobacco, and food for the lost ones with a total value of 2 gp × the spell rank × the settlement's level | compensi per gli attori d'opera, i loro pasti, trucco facciale, costumi, incenso e offerte di alcolici, tabacco e cibo per i perduti, per un valore totale di 2 mo × il rango dell'incantesimo × il livello dell'insediamento |
| 99 | rare herbs worth a total value of the target's level (minimum 1) × 25 gp | erbe rare per un valore totale pari al livello del bersaglio (minimo 1) × 25 mo |
| 100 | incense and perfumes worth 20 gp × the spell’s rank | incenso e profumi per un valore di 20 mo × il rango dell'incantesimo |
| 101 | precious metals to create a ritual circle worth 10 gp × the ritual’s rank | metalli preziosi per creare un cerchio rituale per un valore di 10 mo × il rango del rito |
| 102 | rare oils to anoint the body worth a total value of the target's level (minimum 1) × 25 gp | oli rari per ungere il corpo per un valore totale pari al livello del bersaglio (minimo 1) × 25 mo |
| 103 | gemstones worth a total value of 75 gp × the target's level | gemme per un valore totale di 75 mo × il livello del bersaglio |
| 104 | at least 5 drops of water from a naturally occurring source (such as rainfall, rivers, or the seas) placed on the primary caster's face | almeno 5 gocce d'acqua da una fonte naturale (come pioggia, fiumi o mari) poste sul viso dell'incantatore principale |
| 105 | rare incense worth 300 gp and 1 Mythic Point from the primary caster | incenso raro per un valore di 300 mo e 1 Punto Mitico dell'incantatore principale |
| 106 | rare incense, offerings, or charitable donations to the rightful owners worth a total value of 5 gp × the target's level (minimum 1 gp) | incenso raro, offerte o donazioni benefiche ai legittimi proprietari per un valore totale di 5 mo × il livello del bersaglio (minimo 1 mo) |
| 107 | a precious gemstone worth 50 gp | una gemma preziosa del valore di 50 mo |
| 108 | pigments and oils worth a total value of 5 gp x the rank of the spell to be stored | pigmenti e oli per un valore totale di 5 mo × il rango dell'incantesimo da immagazzinare |
| 109 | rare clay and pigments worth 20 gp × the rank of the ritual | argilla e pigmenti rari per un valore di 20 mo × il rango del rito |
| 110 | potent medicine valued at 200 gp | medicina potente del valore di 200 mo |
| 111 | protective emblems worth a total value of 5,000 gp | emblemi protettivi per un valore totale di 5.000 mo |
| 112 | a small item of personal significance to the creature to be duplicated (such as an item of clothing they wear everyday or a memento of a romantic tryst), plus rare oils, minerals, and pigments with a total value of 300 gp | un piccolo oggetto di valore personale per la creatura da duplicare (come un indumento che indossa ogni giorno o un ricordo di un incontro romantico), più oli, minerali e pigmenti rari per un valore totale di 300 mo |
| 113 | lenses and fine mineral dusts worth 300 gp total | lenti e polveri minerali pregiate per un valore totale di 300 mo |
| 114 | an amethyst pendant worth at least 75 gp | un pendente di ametista del valore di almeno 75 mo |
| 115 | a precious possession or drop of blood from the creature to be duplicated, plus an ornate silver mirror worth 7,000 gp | un possesso prezioso o una goccia di sangue della creatura da duplicare, più uno specchio d'argento ornato del valore di 7.000 mo |
| 116 | fine ink worth 50 gp | inchiostro pregiato per un valore di 50 mo |
| 117 | a primed canvas and paints worth the highest target’s level × 10 gp | una tela preparata e colori per un valore pari al livello del bersaglio più alto × 10 mo |
| 118 | 1,000 gp worth of precious stones ground to dust | pietre preziose ridotte in polvere per un valore di 1.000 mo |
| 119 | rare perfume worth 250 gp | profumo raro per un valore di 250 mo |
| 120 | sesame paste, sugar, rice balls, food dye, cooking pots, and utensils with a total value of 2 gp × the spell rank × the settlement's level | pasta di sesamo, zucchero, palline di riso, coloranti alimentari, pentole e utensili per un valore totale di 2 mo × il rango dell'incantesimo × il livello dell'insediamento |
| 121 | tattoo inks and silver tattooing needles worth 20 gp for each secondary caster | inchiostri da tatuaggio e aghi d'argento da tatuaggio per un valore di 20 mo per ogni incantatore secondario |
| 122 | a bodily sample from the target, and valuables belonging to the target worth a total value of 100 gp × the spell rank × the target's level | un campione corporeo del bersaglio e oggetti di valore appartenenti al bersaglio per un valore totale di 100 mo × il rango dell'incantesimo × il livello del bersaglio |
| 123 | rare incense worth 1,500 gp | incenso raro per un valore di 1.500 mo |
| 124 | costumes and a stage large enough to fit all casters | costumi e un palco abbastanza grande da ospitare tutti gli incantatori |
| 125 | heron feathers, incense, and specially prepared sakaki wood | piume di airone, incenso e legno di sakaki preparato appositamente |
| 126 | valuable crystals and tuning forks worth 300 gp | cristalli di valore e diapason per un valore di 300 mo |
| 127 | surgical supplies worth 400 gp | materiale chirurgico per un valore di 400 mo |
| 128 | rare inks and needles worth a total value of 100 gp × the spell rank × the target's level | inchiostri e aghi rari per un valore totale di 100 mo × il rango dell'incantesimo × il livello del bersaglio |
| 129 | fine inks, pens, and papers worth 150 gp | inchiostri, penne e carte pregiati per un valore di 150 mo |
| 130 | crushed rubies worth 2,000 gp | rubini frantumati per un valore di 2.000 mo |
| 131 | rare incenses, oils, and powdered silver, worth 150 gp total | incensi rari, oli e argento in polvere per un valore totale di 150 mo |
| 132 | rare incense and herbs worth a total value of 300 gp | incenso ed erbe rari per un valore totale di 300 mo |
| 133 | animal food worth a total value of 150 gp | cibo per animali per un valore totale di 150 mo |
| 134 | 15 gp | 15 mo |
| 135 | fine ash, magically imbued pigments, and a gem in a marquise cut worth 100,000 gp in total | cenere fine, pigmenti intrisi di magia e una gemma a taglio marchesa per un valore totale di 100.000 mo |

## 2. Prove primarie (23 righe)

| # | Inglese | Proposta |
|---|---|---|
| 1 | Religion (expert; you must be a daemon or an urdefhan) | Religione (esperto; devi essere un daemon o un urdefhan) |
| 2 | Religion (expert; you must be a demon) | Religione (esperto; devi essere un demone) |
| 3 | Religion (expert; you must be a devil) | Religione (esperto; devi essere un diavolo) |
| 4 | Religion (expert; you must be a div) | Religione (esperto; devi essere un div) |
| 5 | DC 20 Religion or Occultism | CD 20 Religione o Occultismo |
| 6 | Deception (expert), Maze Lore (trained), or Religion (expert) | Inganno (esperto), Conoscenza (Labirinti) (addestrato) o Religione (esperto) |
| 7 | Arcana or Occultism (expert) or Willowshore Lore | Arcano o Occultismo (esperto) o Conoscenza (Willowshore) |
| 8 | Arcana (expert), Nature (expert), Occultism (expert), or Religion (expert) as determined by the tradition of spell cast in the ritual | Arcano (esperto), Natura (esperto), Occultismo (esperto) o Religione (esperto), a seconda della tradizione dell'incantesimo lanciato nel rito |
| 9 | DC 24 Nature (master) or DC 29 Nature (expert) | CD 24 Natura (maestro) o CD 29 Natura (esperto) |
| 10 | Arcana or Occultism (master, the check has the secret trait) | Arcano o Occultismo (maestro, la prova ha il tratto segreto) |
| 11 | DC 32 Occultism (master; DC 34 for levels 9-10) | CD 32 Occultismo (maestro; CD 34 per i livelli 9-10) |
| 12 | DC 31 Nature (master) | CD 31 Natura (maestro) |
| 13 | DC 29 Nature or Religion | CD 29 Natura o Religione |
| 14 | Arcana, Nature, Occultism, or Religion, matching the ley line's tradition (master) | Arcano, Natura, Occultismo o Religione, in base alla tradizione della linea ley (maestro) |
| 15 | Nature (expert; you must be the Mosquito Witch) | Natura (esperto; devi essere la Strega delle Zanzare) |
| 16 | Nature or Religion (master, the check has the secret trait) | Natura o Religione (maestro, la prova ha il tratto segreto) |
| 17 | Nature (proficiency) | Natura (competenza) |
| 18 | Arcana, Nature, Occultism, or Religion matching the ley line's tradition (legendary) | Arcano, Natura, Occultismo o Religione, in base alla tradizione della linea ley (leggendario) |
| 19 | Arcana or Occultism (expert, the check has the secret trait) | Arcano o Occultismo (esperto, la prova ha il tratto segreto) |
| 20 | skill corresponding to the target's casting tradition (trained) | abilità corrispondente alla tradizione di lancio del bersaglio (addestrato) |
| 21 | DC 40 Arcana or Nature (master) | CD 40 Arcano o Natura (maestro) |
| 22 | Crafting (master) or any (legendary) | Artigianato (maestro) o qualsiasi (leggendario) |
| 23 | see below | vedi sotto |

## 3. Prove secondarie (38 righe)

| # | Inglese | Proposta |
|---|---|---|
| 1 | DC 18 Acrobatics, Nature, or Performance | CD 18 Acrobazia, Natura o Intrattenere |
| 2 | Occultism or Religion (whichever is used for the primary check); Diplomacy, Performance, Society, or a Lore corresponding to the rightful owners | Occultismo o Religione (quella usata per la prova primaria); Diplomazia, Intrattenere, Società o una Conoscenza legata ai legittimi proprietari |
| 3 | Whichever is used for the primary check | Quella usata per la prova primaria |
| 4 | Arcana, Deception, Diplomacy, Occultism, Perception, or Willowshore Lore | Arcano, Inganno, Diplomazia, Occultismo, Percezione o Conoscenza (Willowshore) |
| 5 | Arcana or Occultism (whichever isn't used for the primary check), Diplomacy | Arcano o Occultismo (quella non usata per la prova primaria), Diplomazia |
| 6 | Crafting, Pharasma Lore, or Survival | Artigianato, Conoscenza (Pharasma) o Sopravvivenza |
| 7 | Nature or Religion (whichever is used for the primary check) | Natura o Religione (quella usata per la prova primaria) |
| 8 | DC 24 Forest Lore, Perception, or Survival | CD 24 Conoscenza (Foreste), Percezione o Sopravvivenza |
| 9 | Arcana, Nature, Occultism, Religion, or Society (whichever is required to Recall Knowledge about the creature being duplicated); Crafting; Deception | Arcano, Natura, Occultismo, Religione o Società (quella richiesta per Ricordare Conoscenza sulla creatura da duplicare); Artigianato; Inganno |
| 10 | Crafting, Nature, Society, or Willowshore Lore | Artigianato, Natura, Società o Conoscenza (Willowshore) |
| 11 | DC 24 Arcana, Athletics, Nature, Occultism, Performance, Religion, or Society (DC 27 for levels 9-10) | CD 24 Arcano, Atletica, Natura, Occultismo, Intrattenere, Religione o Società (CD 27 per i livelli 9-10) |
| 12 | Arcana or Occultism (whichever isn't used for the primary check), Survival | Arcano o Occultismo (quella non usata per la prova primaria), Sopravvivenza |
| 13 | Occultism or Religion (whichever isn't used for the primary check) | Occultismo o Religione (quella non usata per la prova primaria) |
| 14 | DC 26 Diplomacy or Nature or Occultism | CD 26 Diplomazia o Natura o Occultismo |
| 15 | Alcohol Lore (or related lore), Crafting, Society | Conoscenza (Alcolici) (o una Conoscenza affine), Artigianato, Società |
| 16 | Crafting, Occultism or Religion (whichever isn't used for the primary check) | Artigianato, Occultismo o Religione (quella non usata per la prova primaria) |
| 17 | Performance, Religion, Society, Mammoth Lord Lore or a similar Lore skill, Survival | Intrattenere, Religione, Società, Conoscenza (Signore dei Mammut) o una Conoscenza simile, Sopravvivenza |
| 18 | Arcana, Nature, Occultism, Religion (cannot be the same skill as for the primary check) | Arcano, Natura, Occultismo, Religione (non può essere la stessa abilità della prova primaria) |
| 19 | Lore (any), Society, Survival | Conoscenza (qualsiasi), Società, Sopravvivenza |
| 20 | Crafting, Arcana or Occultism (whichever isn't used for the primary check) | Artigianato, Arcano o Occultismo (quella non usata per la prova primaria) |
| 21 | Diplomacy or Intimidation; Arcana or Occultism (whichever isn't used for the primary check) | Diplomazia o Intimidire; Arcano o Occultismo (quella non usata per la prova primaria) |
| 22 | Nature, Occultism or Religion (whichever is used for the primary check) | Natura, Occultismo o Religione (quella usata per la prova primaria) |
| 23 | Diplomacy, Nature, or Occultism (whichever isn't used for the primary check), Survival | Diplomazia, Natura o Occultismo (quella non usata per la prova primaria), Sopravvivenza |
| 24 | Lore (any), Survival, Thievery | Conoscenza (qualsiasi), Sopravvivenza, Furto |
| 25 | Arcana or Occultism (whichever isn't used for the primary check), Society | Arcano o Occultismo (quella non usata per la prova primaria), Società |
| 26 | Lore (related to the destination plane), Survival | Conoscenza (legata al piano di destinazione), Sopravvivenza |
| 27 | Arcana, Nature, Occultism, Religion (whichever three aren't used for the primary check) | Arcano, Natura, Occultismo, Religione (le tre non usate per la prova primaria) |
| 28 | Diplomacy, First World Lore, Nature, or Occultism (whichever isn't used for the primary check) | Diplomazia, Conoscenza (Primo Mondo), Natura o Occultismo (quella non usata per la prova primaria) |
| 29 | DC 35 Arcana, Nature, Occultism, or Religion | CD 35 Arcano, Natura, Occultismo o Religione |
| 30 | any | qualsiasi |
| 31 | Arcana, Nature, Occultism, or Religion (whichever is used for the primary check) and Warfare Lore | Arcano, Natura, Occultismo o Religione (quella usata per la prova primaria) e Conoscenza (Guerra) |
| 32 | Arcana, Crafting, Society, and the other skill not used for the primary check | Arcano, Artigianato, Società e l'altra abilità non usata per la prova primaria |
| 33 | Deception; Society or Survival; Stealth | Inganno; Società o Sopravvivenza; Furtività |
| 34 | Arcana, Nature, Religion, Survival, or Tanglebriar Lore | Arcano, Natura, Religione, Sopravvivenza o Conoscenza (Tanglebriar) |
| 35 | Fortitude, Society, Will | Tempra, Società, Volontà |
| 36 | Medicine (master), Occultism, Void Lore | Medicina (maestro), Occultismo, Conoscenza (Vuoto) |
| 37 | Medicine, Occultism, Pharasma Lore | Medicina, Occultismo, Conoscenza (Pharasma) |
| 38 | Diplomacy or Performance; Nature; Religion or Society | Diplomazia o Intrattenere; Natura; Religione o Società |

## 4. Esemplare: spunte sotto le carte (seguito FL-5)

Le spunte e i nomi per il registro dei tiri ancora in inglese erano 7 (le altre del FL-5 sono già a posto). **I nomi dei talenti e degli ikon sono quelli già nell'app** (Uccelli Accoppiati in Volo, Fiamma che Incenerisce l'Eternità, Un Momento Senza Fine, Inquieto come la Marea, Liberarsi, Fasce di Prigionia): i termini nuovi sono solo i pezzi di frase.

| # | Inglese (oggi sotto la carta) | Proposta |
|---|---|---|
| 1 | Mated Birds in Paired Flight: +1d4 | Uccelli Accoppiati in Volo: +1d4 |
| 2 | Eternity-Incinerating Blaze: +3d8 spirit / +3d8 void | Fiamma che Incenerisce l'Eternità: +3d8 spirituale / +3d8 vuoto |
| 3 | A Moment Unending: +2d6 precision (next successful Strike) | Un Momento Senza Fine: +2d6 di precisione (prossimo Colpo che va a segno) |
| 4 | Restless as the Tide: critical hit splash (+2 bludgeoning) | Inquieto come la Marea: colpo critico, danni da schizzo (+2 contundenti) |
| 5 | Break Free (Bands of Imprisonment) | Liberarsi (Fasce di Prigionia) |

| 6 | Heaven Rains an Ending: -2 to the ranged Strike (all damage becomes spirit) (nome per il registro dei tiri; la spunta mostra già la fonte «Freccia Celeste delle Lame Infinite») | Il Cielo Porta una Fine: −2 al Colpo a distanza (tutti i danni diventano spirituali) |
| 7 | Break Free: +2 status to the Escape check (nome per il registro dei tiri) | Liberarsi: +2 di stato alla prova di Fuggire (corretto da «di status»: glossario riga 41 e 293, guardia `glossarioVietati`) |

Non toccato: «Warped by Rage (Enlarge)» (voce fissa del danno del Colpo, non una spunta: lettura nel dettaglio del danno da controllare nel browser).

## 5. Luoghi di Golarion nei testi delle creature (parte 3, «tradurre ovunque»)

Censimento: tutti i testi italiani (`it`) dei 4 gruppi di file delle creature (`creatures-descriptions`, `-bestiary-texts`, `-extra-texts`, `-summon-texts`: 1.856 voci con testo) con le sequenze di parole in maiuscolo che restano uguali all'inglese. **I luoghi ancora in inglese sono solo tre, tutti nella descrizione del Bisonte** (`creatures-descriptions/d01.it.json`):

| # | Inglese | Proposta | Fonte |
|---|---|---|---|
| L1 | River Kingdoms | **Regni del Fiume** | già nell'app (`feats.it.json`) |
| L2 | Realm of the Mammoth Lords | **Regno dei Signori dei Mammut** | già nell'app (`backgrounds.it.json`, 3 volte) |
| L3 | Whistling Plains | **Pianure Sibilanti** | **NUOVO** (alternativa: «Pianure Fischianti») |

Nello stesso testo sono già a posto e restano così: «gli Shackles» (già italiano nel testo; il nome è già in uso), Golarion, Avistan, Garund, Casmaron, Taldor, Numeria, Geb, Sarkoris, Druman, Karazh (stessa forma in italiano), «ragno / segugio / ghoul di Leng», «segugio di Tindalos», «semipiano di Stormholt» (nomi di piani, restano come nelle altre schermate).

**Non luoghi, restano in inglese, da confermare** (nomi propri di personaggi o organizzazioni, non rientrano in «luoghi»): Mosquito Witch (D8), Blue Viper, Aspis Consortium, Aldori (scuola di duello), Serpent Dagger (arma di un PNG).

### 5b. Fuori dal perimetro che mi hai dato: luoghi ancora in inglese anche nei background (`backgrounds.it.json`) e nell'equipaggiamento

La premessa «backgrounds li ha già tradotti» è vera solo in parte: le descrizioni dei background hanno **ancora** in inglese 22 occorrenze, più 2 in `equipment.it.json`. Se «tradurre ovunque» le include, propongo (usa la stessa tabella; se non le vuoi le lascio fuori):

| # | Inglese | Occorrenze | Proposta | Fonte |
|---|---|---|---|---|
| L4 | Inner Sea | 5 | **Mare Interno** | già nell'app (`translations.ts`: «Corsaro del Mare Interno») |
| L5 | Mwangi Expanse | 9 | **Espansione Mwangi** (corretto in scrittura: forma già in uso, 8 occorrenze) | già nell'app |
| L6 | Stolen Lands | 6 | **Terre Rubate** | NUOVO |
| L7 | Verduran Forest | 3 | **Foresta Verduran** (corretto in scrittura: forma già in uso nei background) | già nell'app |
| L8 | Five Kings Mountains | 1 | **Monti dei Cinque Re** | NUOVO |
| L9 | Free Captains of the Shackles | 1 | **Capitani Liberi degli Shackles** | NUOVO |
| L10 | River Kingdoms / Realm of the Mammoth Lords (nei background) | 1 + 1 | **Regni del Fiume / Regno dei Signori dei Mammut** | già nell'app |

Glossario: la regola della riga 11 e della riga 196 («luoghi di Golarion restano in originale») diventa «i luoghi di Golarion si traducono con i nomi già in uso (tabella sopra); restano uguali solo quando la forma italiana coincide (Golarion, Avistan, Taldor…) o per i piani (Leng, Stormholt)»; divinità, organizzazioni e PNG restano in originale.

### 5c. Tabella dei nomi NUOVI di luogo scritti (proposte consigliate, approvazione anticipata)

Trovati con un secondo censimento per suffisso (Lands, Kingdoms, Forest, Mountains, Peak, Coast, Hold, Sea…) su background, equipaggiamento e talenti dopo la revisione dell'advisor. Le forme già in uso (Costa Perduta, Vetta dell'Imperatore, Roccaforte di Belkzen come modello) sono riusate.

| # | Inglese | Scritto | Fonte / motivo |
|---|---|---|---|
| N1 | Whistling Plains | **Pianure Sibilanti** | nuovo (creature) |
| N2 | High Seas | **Alti Mari** | nuovo (regione) |
| N3 | Shining Kingdoms | **Regni Splendenti** | nuovo (regione) |
| N4 | Absalom and Starstone Isle | **Absalom e l'Isola della Pietra Stellare** | nuovo (regione) |
| N5 | Five Kings Mountains | **Monti dei Cinque Re** | nuovo |
| N6 | Free Captains of the Shackles | **Capitani Liberi degli Shackles** | nuovo |
| N7 | Dongun Hold (≈25 occorrenze in talenti, equipaggiamento, background) | **Roccaforte di Dongun** | nuovo, sul modello «Roccaforte di Belkzen» (glossario) |
| N8 | Old Coast Road | **Strada della Vecchia Costa** | nuovo |
| N9 | Kindred Coast | **Costa dei Congiunti** | nuovo |
| — | Lost Coast → Costa Perduta; Emperor's Peak → Vetta dell'Imperatore | | già nell'app (nomi di background e oggetti) |

Titoli di libri lasciati in inglese («Towns of the Inner Sea», «Sandpoint: Light of the Lost Coast»). Non toccati perché non sono luoghi (nomi di talenti o poteri): «Darkened Forest», «Tangled Forest», «Xidao Sea», «Strike Rivers» in `feats.it.json` (sono nomi di opzioni di talenti, da verificare nel censimento successivo).

**Mosquito Witch**: nei requisiti dei riti è «Strega delle Zanzare» (D8); nei 5 testi delle capacità del bestiario resta in originale come da indicazione del coordinatore (nome di un PNG, non un luogo). Il glossario lo dice esplicitamente, così i due usi non sembrano un errore.

**Nome del Colpo** (seguito del FL-B): la voce fissa del danno dell'Esemplare («Warped by Rage (Enlarge)», «<ikon> (splash)») usciva in inglese nel dettaglio del danno (`damageBreakdown` usava `labelIt: f.name`). Ora `exemplarFlatNameIt` dà «Distorto dalla Furia (Ingrandire)» e «<ikon in italiano> (da schizzo)»; test di resa su `calculateDamageBreakdown`. I nomi inglesi delle altre funzioni di classe in quel dettaglio (es. Precise Strike) restano com'erano: fuori da questo lotto, da segnalare al coordinatore.

## Stato del lavoro (a fine scrittura)

- Scritto: luoghi in `backgrounds.it.json`, `equipment.it.json`, `creatures-descriptions/d01.it.json` (guardia `src/data/i18n/luoghiGolarion.test.ts`); righe note `RitualFacts (6)` tolte a mano da `testoIt.known.ts`; glossario righe 11 e 196 riscritte più una riga nuova in fondo.
- Non verificato: il secondo censimento (per suffisso) ha coperto background, equipaggiamento, talenti e creature; un luogo senza un suffisso tipico (es. un nome di città isolato) può essere sfuggito. Altri file `src/data/i18n/*.json` (incantesimi, azioni, divinità) non sono stati scansionati per luoghi.
- Il nome dei luoghi nelle `description` HTML dei dati Foundry originali (`src/data/pf2e`) non si tocca (errata solo via tabelle).

## Stato precedente (prima dell'ok)

- Codice: `src/data/ritualTextsIt.ts` (tabelle), `src/utils/rituals.ts` (le usa), `src/utils/exemplarImmanence.ts` (`sourceIt` sulle 5 spunte).
- Test: `rituals.testoIt.test.ts` (5), `exemplarImmanence.sourceIt.test.ts` (7), riga resa in `OptionalModifierTicks.exemplar.test.tsx` (+1), `rituals.test.ts` (**una attesa esistente riscritta**: l'esempio di «testo sconosciuto» era proprio uno dei testi ora tradotti, e «see below» ora si traduce; l'esempio sconosciuto è inventato, da confermare). Verdi con i testi provvisori. Prima bozza corretta dopo il controllo del glossario («grado» → «rango»).
- Dopo l'ok: aggiusto le righe cambiate, tolgo le 6 righe note «RitualFacts (6)» da `src/audit/testoIt.known.ts` (a mano), aggiorno il glossario, lancio i controlli e apro la PR in bozza.

---

# Consegna

## Esito

Fatto (parti 1, 2, 3). Branch `claude/seguiti-testi`, PR in bozza verso `lavoro/migliorie-6`. Testi approvati dal coordinatore a nome dell'utente (proposte consigliate, 2026-12-02).

## File e comportamento

- `src/data/ritualTextsIt.ts` (nuovo) + `src/utils/rituals.ts`: costi (135) e prove (61) dei riti per testo intero; un testo non in tabella resta in inglese intero.
- `src/utils/exemplarImmanence.ts`: `sourceIt` su Uccelli Accoppiati / Fiamma / Un Momento Senza Fine / Inquieto come la Marea / Liberarsi; `nameIt` su Il Cielo Porta una Fine e Liberarsi (registro dei tiri); `exemplarFlatNameIt` + `damageBreakdown.ts` (nome italiano delle voci fisse del danno).
- Luoghi di Golarion: `backgrounds.it.json`, `equipment.it.json`, `equipment-combat.it.json`, `feats.it.json`, `creatures-descriptions/d01.it.json`; guardia `src/data/i18n/luoghiGolarion.test.ts`.
- `src/audit/testoIt.known.ts` (6 righe `RitualFacts` tolte) e `backgroundHeritage.known.ts` (2 righe ora corrette, tolte) a mano; glossario righe 11, 196 e due righe nuove.

## Comandi eseguiti (con risultato)

- test dei file toccati e di area (rituals, exemplar*, OptionalModifierTicks, RitualsPanel, spells, luoghiGolarion, i18n, glossarioVietati, italianLiteralPropsScan): verdi.
- `npm run test:guardie`: primo giro rosso solo su `italianLiteralPropsScan` (il nome inglese dell'epiteto dentro un `sourceIt`): corretto con una costante; gli altri 62 file principali, i 12 file audit e l'isolato verdi.
- testoIt completo (`AUDIT_FULL=1`, `testoIt.audit` + `testoItEn.audit`): verde.
- `npm run audit:effects`: un rosso, `backgroundHeritage` (due righe note non più trovate perché ora il testo è italiano), righe tolte, ripassato verde; gli altri 64 file verdi.
- `check:delegato` senza `--audit`: primo giro con 2 rossi (sezioni di consegna, errore di tipo nel test), corretti; vedi esito sotto.
- eslint sui file toccati: pulito.

## Checklist

1. Test rosso prima del fix: sì — vedi sezione successiva (alcuni visti rossi per costruzione, altri dimostrati con la guardia).
2. Stringhe in entrambe le lingue: sì — l'inglese non cambia; ogni testo italiano è provato reso (riti, spunte, `labelIt` del danno).
3. Nomi inglesi nell'interfaccia italiana: sì per riti, spunte, luoghi; no per le funzioni di classe diverse dall'Esemplare nel dettaglio del danno (fuori lotto, segnalato).
4. Slug e `_id`: n.a. (nessun rilevatore nuovo; i talenti sono per slug come già nei test esistenti).
5. Livello: sì — nessuna regola di livello cambiata; l'invariante del builder non toccata.
6. Righe inerti nel pannello situazionale: n.a. (nessuna riga nuova, solo testi).
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a. per i testi (stesse stringhe); le schermate sono in «Da ricontrollare nel browser».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì — conteggi presi dai dati (135 costi, 23+38 prove) con lo script di censimento e dal test che li verifica.
11. Regola dal manuale: n.a. (solo traduzioni); «rango» e «di stato» dal glossario (righe 41, 50-51, 293).
12. Advisor: consultato due volte (prima della tabella e dopo la scrittura); le sue obiezioni (grado/rango, fonti non controllate, nomi fissi del Colpo, censimento dei luoghi per suffisso, guardia con stringa piantata) sono state corrette.
13. Estensione ad altri oggetti: sì per i luoghi (elenco e tabelle 5, 5b, 5c; il censimento per suffisso ha aggiunto Dongun Hold, Old Coast Road, Kindred Coast).
14. Test di tutta l'area: sì — gli elenchi di cui sopra; una sola attesa esistente riscritta (`rituals.test.ts`, confermata dal coordinatore).
15. Tutte le strade dello stesso dato: sì — riti (riga del pannello, browser, `RitualFacts`), spunte (tick, registro dei tiri, dettaglio del danno).
16. Collisioni e doppioni: sì — nessuna chiave nuova; la guardia dei luoghi scansiona anche le chiavi dei testi.

## Test visti rossi prima del fix

- `rituals.testoIt.test.ts › ogni costo/prova ha la resa italiana…`: rosso per costruzione prima delle tabelle (5 voci subito dopo la prima stesura per un falso positivo della regex «rare», corretta).
- `exemplarImmanence.sourceIt.test.ts` (sourceIt/nameIt/`exemplarFlatNameIt`/`damageBreakdown`): rossi prima del codice (campi `undefined`, `labelIt` = inglese).
- `OptionalModifierTicks.exemplar.test.tsx › seguito FL-5…`: riga resa in italiano.
- `luoghiGolarion.test.ts`: la guardia è verde dopo le sostituzioni; la sua capacità di vedere un luogo inglese è provata dal caso con la stringa piantata nello stesso file.
- `glossarioVietati.test.ts` e `italianLiteralPropsScan.test.ts`: erano rossi per le mie prime stesure («di status», nome inglese in un `sourceIt`), corretti.

test:guardie: esito — giro intero rosso solo su `italianLiteralPropsScan` (corretto e riprovato verde da solo); giro finale completo: **tutto verde in 245 s** (63 file principali, 12 audit, 1 isolato).

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

- Browser dei riti (Incantesimi → Riti) in italiano: costo e prove di Consacrare, Patto Demoniaco (requisito «devi essere un demone»), Costruire Paesaggio Mentale, a 1440 e 375.
- Esemplare con Colpo e spunte sotto le carte (Sguardo trascendente, epiteto Inquieto come la Marea, Uccelli Accoppiati in Volo con l'interruttore) e dettaglio del danno con Distorto dalla Furia: tutto in italiano.
- Background: prerequisiti «Regione - …» e descrizioni con i luoghi nuovi; Bisonte nel browser delle creature.

## Non verificato

- Nessun controllo a schermo (nessun browser).
- Luoghi senza suffisso tipico e nei file i18n non scansionati (incantesimi, azioni, divinità); «Darkened Forest», «Tangled Forest», «Xidao Sea», «Strike Rivers» in `feats.it.json` (nomi di opzioni di talenti) lasciati.
- Nei testi delle creature i nomi inglesi delle altre funzioni di classe nel dettaglio del danno (Precise Strike…).

## Lezione nuova / Candidato hook

Nessuna lezione nuova. Candidato hook: `sourceIt` con nome inglese letterale dentro la proprietà → costante a parte (la guardia `italianLiteralPropsScan` lo vede solo ai test:guardie).
