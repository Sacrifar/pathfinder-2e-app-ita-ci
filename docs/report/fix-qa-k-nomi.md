# Fix QA giro K — nomi inglesi dentro le description degli oggetti

## Esito
Fatto (QA giro K riga 36 + scansione). Il nome inglese dell'oggetto (o di un altro oggetto) resta in ~365 punti di 87 description: ora tutti sono nel nome italiano, con articoli e genere sistemati. Il caso segnalato: «Infondi al thundering fury dadao…» → «Dadao Furia Tonante» (2 punti nella stessa description). Solo `equipment.it.json` e `equipment-combat.it.json`; nessun JSON in `src/data/pf2e/`.

## Scansione permanente
`src/data/i18n/nomiOggettiInDescrizione.test.ts`: per ogni oggetto cerca nella description italiana il suo nome inglese (senza qualificatore) e i nomi inglesi di altri oggetti di almeno due parole con nome italiano diverso; ignora rimandi `@UUID/@Damage/@Check`, tiri `[[…]]`, tag e la forma voluta «uno yo-yo (bandalore)». Tetto 0. Visto rosso prima delle correzioni (3 s), verde dopo.

## Un caso per riga (oggetto | inglese → italiano, occorrenze)
- Thundering Fury Dadao | thundering fury dadao → Dadao Furia Tonante (2)
- Animate Dreamer | animate dreamer → Sognatore Animato (13)
- Apotheosis Knife | apotheosis knife → Coltello dell'Apoteosi (2)
- Arboreal's Revenge | → Vendetta dell'Arboreo (4)
- Atlatl | atlatl → Propulsore (2)
- Bandalore | bandalore → Yo-yo (1; la forma «yo-yo (bandalore)» resta)
- Batsbreath Cane | → Bastone del Respiro di Pipistrello (1)
- Belimarius's Invidious Halberd | → Alabarda Invidiosa di Belimarius (2)
- Blackaxe | → Ascia Nera (7)
- Blade of the Rabbit Prince | → Lama del Principe Coniglio (2)
- Blessed Reformer | → Riformatore Benedetto (3)
- Boughshatter | → Spezzaramo (2)
- Breath Blaster (base, Greater, Major) | → Sparasoffio (27)
- Briar | → Rovo (29)
- Coldstar Pistols | → Pistole Stellagelida (5)
- Constricting Meteor | meteor hammer → Martello Meteorico (2); constricting meteor → Meteora Costrittiva (1)
- Crimson Brand | → Marchio Cremisi (3)
- Dawnlight (Greater) | dawnlight → Luce dell'Alba (2)
- Dazzling Shortbow | → Arco Corto Abbagliante (1)
- Draddeth's Edge | → Lama di Draddeth (1)
- Duchy Defender | → Difensore del Ducato (12)
- Energizing Lattice | → Reticolo Energizzante (1)
- Fiendbreaker (Heroic) | → Spezzademoni (8)
- Frost Brand | → Marchio di Gelo (2)
- Gearblade | → Lamingranaggi (6)
- Grit | grit → Grinta (1)
- Hunter's Dawn | → Alba del Cacciatore (8)
- Inflammation Flask (Lesser) | → Fiala Infiammatoria (3)
- Iris of the Sky | → Iride del Cielo (3)
- Kaldemash's Lament | → Lamento di Kaldemash (11)
- Kizidhar's Shield | → Scudo di Kizidhar (1)
- Leydroth Spellbreaker | → Spezzaincantesimi di Leydroth (1)
- Lion's Pelt (Chain, Leather) | → Pelle di Leone (2)
- Mamlambo Scale | → Scaglia di Mamlambo (1)
- Man-Feller | → Abbattiuomo (1)
- Mindrender Baton | → Bastone Lacera-Mente (5)
- Monarch | → Monarca (4)
- Nethershade | → Ombra Infera (1)
- Orb Shard | orb shard → Frammento di Globo (4); flawed orb of Gold Dragonkind → Sfera Difettosa della Stirpe dei Draghi d'Oro (1)
- Ouroboros Buckles | → Fibbie dell'Uroboro (3)
- Pact-Bound Pistol | → Pistola Vincolata dal Patto (9)
- Pepperbox | → Pistola a Canne Rotanti (1)
- Polarizing Mace | grounding spike → Picchetto di Messa a Terra (2)
- Puzzle Box (Simple, Hollow) | → Scatola Enigmatica (12)
- Rime Foil | rime foil → Lamina di Brina (2); shattered plan → Piano Infranto (1)
- Rod of Razors | → Verga dei Rasoi (7)
- Rowan Rifle | → Fucile Rowan (8)
- Sarkorian God-Caller Garb | → Abito del Chiamadei Sarkoriano (1; nome già nel file)
- Scene Stealer's Tunic | → Tunica del Ladro di Scena (1)
- Screaming Pinion | → Pinna Urlante (3)
- Shadowpiercer | → Perforaombre (7)
- Shield of Snakes | → Scudo dei Serpenti (2)
- Slime Whip | → Frusta di Melma (2)
- Slithermaw's Bane (base, Heroic) | → Flagello di Slithermaw (5)
- Sorshen's Scintillating Garment | → Veste Scintillante di Sorshen (3)
- Sorshen's Sinuous Guisarme | → Guisarme Sinuosa di Sorshen (3)
- Soulcutter (base, Heroic) | → Tagliaanime (13)
- Soulpiercer | → Perforanime (2)
- Spark Dancer | → Danzatrice di Scintille (1)
- Spellcutter | → Tagliaincantesimi (4)
- Spoon Gun | → Pistola a Cucchiaio (2)
- Staff of Earth | → Bastone della Terra (2)
- Staff-Storing Shield | staff of the dead → Bastone dei Morti (1); staff-storing shield → Scudo Riponi-Bastone (1)
- Star Grenade (Moderate, Greater, Major) | → Granata Stellare (6)
- Stargazer | → Osservastelle (4)
- Steelscour (Lesser…Major) | → Pulitore d'Acciaio (16)
- Stoneraiser Javelin | → Giavellotto Alzapietre (1)
- Sunken Pistol | → Pistola Sommersa (13)
- Temperbrand | → Marchiotempra (8)
- Vashu's Ninth Life | → Nona Vita di Vashu (2)
- Victory Plate (base, Greater) | → Piastra della Vittoria (4)
- Wayfinder | wayfinder → Trovastrada (6)
- Wintershot (base, Heroic) | → Colpo d'Inverno (14)

## Comandi eseguiti
- `npx vitest run src/data/i18n/nomiOggettiInDescrizione.test.ts` (maxForks=2): rosso prima, verde dopo (1 test). `eslint` sul test: pulito.
- Verifica JSON valido dei due file: implicita nel test (li legge con `JSON.parse`).
- Non lanciati: `test:guardie` (serve il via del coordinatore), suite completa, audit, `tsc -b`, `test:isolated`.

## Non verificato / dubbi
- Articoli e genere sistemati da un subagente (sonnet) con `replace_all` su frasi ripetute: non riletti frase per frase. Rischio: qualche articolo rigido, ad esempio «con <em>Vendetta dell'Arboreo</em>» senza articolo.
- Nei nomi di ricerca/equipaggiamento non ho cambiato il testo dei nomi: restano le traduzioni già nei file (es. «Abito del Chiamadei Sarkoriano», forse da rivedere).
- Etichette `@Damage[…|name:Fortune Cord—Fling Coins]` e simili lasciate com'erano (non sono testo di frase): da vedere nel browser come escono.

## Da ricontrollare nel browser
- Scheda → descrizione di Dadao Furia Tonante, Sparasoffio, Propulsore, Scatola Enigmatica, Trovastrada: nessun nome inglese nella frase, articoli corretti. 1440 e 375 px.
