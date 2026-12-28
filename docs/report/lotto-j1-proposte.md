# Lotto J1 — proposte nomi effetti (nulla scritto finché non approvato)

Copia nel repo di `side-session-notes/local_c238f055-.../j1-proposte-effetti.md` (percorso assoluto originale: `C:\Users\sacri\AppData\Roaming\Claude\side-session-notes\local_c238f055-0182-4e36-8c0b-f20fad1ce587\j1-proposte-effetti.md`).

Conteggio: 129 nomi = 27 già risolti (17 già in mappa — con Parry —, 3 bestiari, 2 grafia, 4 già ok, Azarim) + 18 in A + 84 in C. Da approvare: 102 (A+C).

## Già fatto (nessun termine nuovo, con test)
- Mappa unica `src/data/effectNamesIt.ts` (`EFFECT_NAME_IT_OVERRIDES`): spostata da effectLibrary.ts; la libreria (`effectNameIt`) e i rimandi «Effetto: …» (`parseUUIDAnnotation`) la leggono entrambi. Test `effectNamesIt.test.ts`: ogni voce esce uguale nei due posti. Scansione permanente dei residui: `effectNamesIt.residui.test.ts` (tetto 1, solo Azarim). Controllo anti-omonimia in `effectNamesIt.test.ts`. Voce aggiunta in più: Deck of Destiny = Il Mazzo del Destino (oggetto «The Deck of Destiny»).
- Aggiunte alla mappa voci già tradotte altrove: Sepulchral Drain=Drenaggio Sepolcrale, Dragon Chill=Brivido del Drago, Luminous Lure=Esca Luminosa (creatures-bestiary-texts/lotto-2.it.json); Phenom Verve=Slancio del Prodigio (feats "Phenom's Verve"); Show Off=Mostrarsi (feats "Show-Off").
- Già ok col codice: Erraticannon (equipment "Erraticannon"), Ascend (feats "Ascend"), Calm (spells "Calm"), Shillelagh (spells "Shillelagh").

## A) DERIVATI CON FONTE (nome base già tradotto + qualificatore)
| Inglese | Proposta | Fonte del nome base (file e chiave) |
|---|---|---|
| Qat (Stage 1) | Qat (Stadio 1) | equipment.it.json "Qat"; «Stadio N» come le afflizioni (effectLibrary STAGE_SUFFIX) |
| Rage Temporary Hit Points Immunity | Furia (Immunità ai Punti Ferita Temporanei) | actions.it.json "Rage": "Furia" e classFeatureNamesIt 'Rage': 'Furia' (verificato: «Furia», non «Furore») |
| Guidance Immunity | Guida (Immunità) | spells.it.json "Guidance": "Guida" |
| Shield Immunity | Scudo (Immunità) | spells.it.json "Shield": "Scudo" |
| Brass Dwarf Weakness | Il Nano d'Ottone (Debolezza) | equipment.it.json "The Brass Dwarf"; come «Vino di Ferro (Debolezza)» già in mappa |
| Horned Lion Amulet Recovery | Amuleto del Leone Cornuto (Recupero) | equipment.it.json "Horned Lion Amulet" |
| Weapon Siphon Bomb Fitted | Sifone d'Arma (Bomba Inserita) | equipment.it.json "Weapon Siphon": "Sifone d'Arma" |
| Prepared Camouflage Suit | Tuta Mimetica (Preparata) | equipment.it.json "Camouflage Suit": "Tuta Mimetica" |
| Energizing Rune | Runa Energizzante | equipment.it.json "Energizing": "Energizzante"; runa = glossario |
| Fanged Rune Animal Form | Runa Zannata (Forma Animale) | equipment.it.json "Fanged": "Zannato" (al femminile con «Runa»); spells.it.json "Animal Form": "Forma Animale" |
| God's Palm (Temporary Hit Points) | Palmo degli Dei (Punti Ferita Temporanei) | feats.it.json "Gods' Palm": "Palmo degli Dei" (forma esatta della fonte con apostrofo dopo la s) |
| Dedication of the Five | Dedizione ai Cinque | feats.it.json "Dedication to the Five": "Dedizione ai Cinque" (NON è un archetipo: `isArchetypeDedication` lo esclude) |
| Curse Maelstrom State | Vortice della Maledizione (Stato) | nome ARCHETIPO = talento «Dedizione del Vortice della Maledizione» (feats.it.json "Curse Maelstrom Dedication") senza il prefisso, come `localizeArchetypeName` |
| Game Hunter (Failure) | Cacciatore di Selvaggina (Fallimento) | archetipo da feats.it.json "Game Hunter Dedication": «Dedizione del Cacciatore di Selvaggina» senza prefisso |
| Game Hunter (Critical Failure) | Cacciatore di Selvaggina (Fallimento critico) | idem |
| Panache (Temporary) | Panache (Temporaneo) | classFeatureNamesIt.ts 'Panache': 'Panache' |
| Harrow Omen | Presagio dell'Harrow | «Presagio» da feats.it.json "Restore Omen": "Ripristinare il Presagio" / "Minor Omen": "Presagio Minore"; «dell'Harrow» da feats "Harrow Casting": "Lancio dell'Harrow" (Harrow nome proprio, glossario riga 115) |
| Stench | Fetore | creatures-summon-texts/lotto-4.it.json (abilità «Stench» → «Fetore»); feats.it.json "Corpse Stench": "Fetore di Cadavere" |

## B) QUALIFICATORI usati (forma «Nome (Qualificatore)»)
Già presenti: Debolezza (mappa effetti: «Vino di Ferro (Debolezza)», glossario riga 67), Stadio N (effectLibrary), Successo / Successo critico / Fallimento / Fallimento critico (it.ts «Successo critico», «Fallimento critico»: solo la prima lettera maiuscola; stesse forme del parser e di EFFECT_SUFFIX_IT), Penalità alla Velocità (EFFECT_SUFFIX_IT), Alleato (EFFECT_SUFFIX_IT), Bonus, Sostenuta (glossario riga 59, «Sostenuta»).
Nuovi (da approvare): Immunità (glossario riga 67 «immunità»), Recupero, Stato, Preparata, Temporaneo, Inserita (Fitted), Forma Animale, Punti Ferita Temporanei (forma estesa; in it.ts monk.immortalTempHp c'è «PF temporanei»), Penalità di Paura, Velocità della Cavalcatura, Successo o Meglio, Fallimento o Peggio.

## C) NUOVI (nessuna fonte tradotta del nome): inglese → proposta — origine
Adverse Subsist Situation → Situazione Avversa per Sostentarsi — azione Subsist («Sostentarsi», testo di actions.it.json: «Sostentarti»)
Champion's Resistance → Resistenza del Campione — reazioni del Campione (Flash of Grandeur = Lampo di Grandezza, Glimpse of Redemption…)
Champion's Extra Damage → Danni Extra del Campione — Vendetta Distruttiva, Comando di Ferro, ecc.
Bickering Family → Famiglia Litigiosa — background (Legame Stretto, Appassionato di Folclore, …)
Ugly Cute's Favor → Favore di Ugly Cute — Dono di Ugly Cute (oggetto)
Stubborn Skin → Pelle Ostinata — Armatura di Pelle d'Uro
Shift Scales → Scaglie Mutevoli — Armatura di Pelle di Zetogeki
Caustic Jabs → Fendenti Caustici — Spolveratore Ankhrav
Misty Chill → Freddo Nebbioso — Scudo di Chitina del Verme Artico («freddo», mai «gelo»)
Thunder Dance → Danza Tonante — Dadao Furia Tonante (non «Danza del Tuono»: è il talento Dance of Thunder; approvato dall'utente)
Fuming Cloak → Mantello Fumante — Lamento dell'Incubo
Song of Soothing → Canzone Lenitiva — Arco Corto Canoro (non «Canto Lenitivo»: è il talento Soothing Song; approvato dall'utente)
Transformative Polish → Lucidatura Trasformativa — Ascia del Signore del Legname
Whisker's Sense → Senso dei Baffi — Nona Vita di Vashu
Full of Life → Pieno di Vita — Nona Vita di Vashu
Look at Me! → Guardami! — Tunica del Ladro di Scena
Ghost Blocking Tiger → Tigre che Blocca i Fantasmi — Lama delle Quattro Tigri
Suit of Armoire Frustration → Frustrazione dell'Armatura dell'Armadio — Armatura dell'Armadio
Bolstering Croak → Gracidio Rafforzante — Fionda a Lingua di Frusta
Your Attacks Are but Raindrops → I Tuoi Attacchi Sono Solo Gocce di Pioggia — Parasole del Sensei
Twist the Skeins of Fate → Torcere le Matasse del Fato — Velo Prognostico
Lion's Bite → Morso del Leone — Scudo del Leone
Call Upon the Ancient Life → Invocare l'Antica Vita — Cintura della Lunga Vita
Sip of Justice → Sorso di Giustizia — Calice della Giustizia
Command Bravery → Comandare il Coraggio — Baluardo del Capo Guerriero
Spined Shield Spines → Aculei dello Scudo Spinato — Scudo Spinato
Bolster Flesh → Rafforzare la Carne — Medaglione Sihedron («Bolster» = «Rafforzare», actions.it.json "Bolster Ally")
Bolster Life → Rafforzare la Vita — Cuoreanima
Remaining Air → Aria Residua — Bacchetta della Nebbia Soffocante
Focus on the Doomed → Concentrarsi sul Condannato — Bracciali dell'Assassino
Focus on the Doomed (Fear Penalty) → Concentrarsi sul Condannato (Penalità di Paura) — idem
Embolden → Infondere Coraggio — Pietrasangue del Fegato di Arazni
Strength Through Pain → Forza Attraverso il Dolore — Pietrasangue del Polmone di Arazni
Voice of Oceans → Voce degli Oceani — Conchiglia dei Mari d'Altrove
Strum of Thunder → Pizzico del Tuono — Chitarra Risonante
Call Upon Razmir's Benevolence → Invocare la Benevolenza di Razmir — Maschera di Razmiri
Eternal Renewal → Rinnovamento Eterno — Volto Amarantino
Embody the Storm → Incarnare la Tempesta — Mantello di Scaglie Finale
It Can't Hurt You → Non Può Farti Male — Paraocchi della Sopportazione
Assisted Flight → Volo Assistito — Ali Dorate
Release Lantern → Liberare la Lanterna — Gratitudine di Hongrui
Release Umbrella → Liberare l'Ombrello — Gratitudine di Hongrui
Flutter Net → Rete Svolazzante — Rete Protettiva
Bragging Rights (Success or Better) → Diritto di Vanto (Successo o Meglio) — Interruttore Fatale
Bragging Rights (Failure or Worse) → Diritto di Vanto (Fallimento o Peggio) — Interruttore Fatale
Swagger → Spavalderia — Bastone da Spavaldo
Extra Warming → Calore Extra — Parka Riscaldante
Do No Harm → Non Fare Danni — Bracciale del Medico
Enact Justice (Failure) → Attuare la Giustizia (Fallimento) — Mantello della Giustizia
Sooth Serpents (Speed Penalty) → Calmare i Serpenti (Penalità alla Velocità) — Flauto Sinuoso
The Hammer of Hooves → Il Martello degli Zoccoli — Guangu della Steppa
The Hammer of Hooves (Mount Speed) → Il Martello degli Zoccoli (Velocità della Cavalcatura) — idem
Heads Up! → Attenzione! — Sciarpa del Luogotenente
Forward March! → Avanti, Marsch! — Bastone di Liana (approvato così dall'utente)
Inspirational Salute → Saluto Ispirante — Cornamuse da Guerra
Ghost Slayer's Caress → Carezza dell'Ammazzafantasmi — Sciarpa Spettrale
Shield Thoughts → Proteggere i Pensieri — Avvolgimento della Mente Risoluta
Root Walk → Camminata delle Radici — Stivali di Radici
Be the Band → Sii la Banda — Blakenshipper (oggetto, nome proprio)
Be the Band (Sustain) → Sii la Banda (Sostenuta) — idem
Shed Cinders → Spargere Cenere — Mantello d'Erba di Cenere
A Night of Melancholic Dreams → Una Notte di Sogni Malinconici — Abbraccio Amorevole di Injigo
Poetic Spellcasting → Lancio di Incantesimi Poetico — Mille Poesie di Juubun
Fight On → Combatti Ancora — Bicorno dell'Ammiraglio
Aurochs' Endurance → Resistenza dell'Uro — Carne Secca d'Uro
Season of Grit → Stagione di Grinta — Pastorale Costante
Gasp for Air → Boccheggiare in Cerca d'Aria — Colletto del Marinaio
Release the Demon → Liberare il Demone — Lacrime del Demone Vendicativo
Merchant's Bludgeon → Randello del Mercante — Cordone della Fortuna
Raise Jar → Alzare il Barattolo — Pietrasangue del Cuore di Arazni
Proclaim Resilience → Proclamare la Resilienza — Pietrasangue del Cuore di Arazni
Convert Arrows → Convertire le Frecce — Faretra Infinita
Smoky Protections → Protezioni Fumose — Pipa Errante
Seek the Unholy → Cercare l'Empio — Cristallo Zannacielo
Commanding Draw → Estrazione Autorevole — Fodero del Comandante
On Angel's Wings → Sulle Ali dell'Angelo — Mantello dell'Opera Angelica
Sword Practice → Pratica di Spada — talento Tengu Weapon Familiarity (nessuna fonte tradotta)
Blessed Armament → Armamento Benedetto — privilegio del Campione: nessuna voce in classFeatureNamesIt/translations (solo «Armamenti Benedetti» al plurale nei bestiari e «Modello di Armamento» per Armament Paragon)
Under Control → Sotto Controllo — talento Convinzione Immortale
Thematic Action (Ally) → Azione Tematica (Alleato) — incantesimo Protagonista Fantasmatico
Armor Tampered With (Critical Success) → Armatura Manomessa (Successo critico) — talento Manomettere
Weapon Tampered With (Critical Success) → Arma Manomessa (Successo critico) — idem
Armor Tampered With (Success) → Armatura Manomessa (Successo) — idem
Weapon Tampered With (Success) → Arma Manomessa (Successo) — idem

## D) NOMI PROPRI invariati
Azarim (oggetto), Qat (base di «Qat (Stage 1)»), Blakenshipper (oggetto, solo come origine di «Sii la Banda»), Panache (resta «Panache» in classFeatureNamesIt), Harrow (nome proprio, glossario).
