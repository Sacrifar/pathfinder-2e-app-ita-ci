# Nomi delle creature, lotto 4 (h-m)

## Esito
Fatto: tutti i 543 nomi del lotto sistemati in `src/data/i18n/creature-names/lotto-4.json`, 244 tradotti e 294 in `original.names` (dopo l'allineamento ai testi), più 5 Elite/Weak risolti dalla regola; il conteggio del lotto 4 è 0. Branch `claude/nomi-creature-4`, ribasato su `a2bd5e4f5`. I 17 nomi già presenti in `creatures-summon.json` con la stessa grafia (Imp, Medusa, Mimic…) non contano più come mancanti dopo la correzione della base.

## File e comportamento
- Modifiche solo in `lotto-4.json` e in questo report.
- Elite/Weak (Elite Green Hag, Weak Green Hag, Elite Hieracosphinx, Elite Foolhardy Mercenary, Elite Concentrated Congealed Magic) non hanno una voce propria: si risolvono con la regola di `creatureNames.ts` dal nome base, che ora ha una resa o sta in original.

## Nomi DA DIRE (inglese → proposta, scelta consigliata)
**Attenzione:** questa tabella è la prima versione. Dove è diversa, vale la sezione «Allineamento ai testi già tradotti» qui sotto, che cambia o manda in originale alcune voci (Hieracosphinx, Mothman, Longlegs, Hired Hand, i titoli «The …», ecc.). Lo stesso vale per i «Casi dubbi»: Blue Streak e Tempest-Sun seguono i testi.
| inglese | proposta | nota |
|---|---|---|
| Green Hag | Megera Verde | famiglia Megera X |
| Grave Hag / Coven Grave Hag | Megera delle Tombe / … della Congrega | glossario («delle tombe») |
| Rust Hag | Megera della Ruggine | glossario |
| Coven Winter Hag | Megera dell'Inverno della Congrega | |
| Dust / Ice / Ooze / Steam Mephit | Mefit della Polvere / del Ghiaccio / della Melma / del Vapore | come Mefit del Fuoco |
| Cairn / Fjord / Shoal / Taiga / Young Linnorm | Linnorm dei Tumuli / dei Fiordi / delle Secche / della Taiga / Giovane | come Linnorm delle Rupi |
| Hieracosphinx | Ieracosfinge | come Sfinge |
| Mothman | Uomo Falena | |
| Hummingbird (PNG) | Colibrì | |
| Hillstomper (PNG) | Pestacolline | soprannome |
| Murmur | Mormorio | |
| Logger / Hateful Logger | Taglialegna / Taglialegna Astioso | |
| Leadsmith | Fabbro del Piombo | |
| Giant / Sicklefang Longlegs | Gambelunghe Gigante / Zannafalce | |
| Ghostknife Infiltrator (+ Tough) | Infiltrato Lamafantasma (Coriaceo) | |
| Anadi Lurker | Insidiatore Anadi | |
| Barrel Launcher | Lanciabarili | |
| Blue-Scarf Heavy | Picchiatore della Sciarpa Blu | |
| Hired Hand | Scagnozzo Prezzolato | |
| Crowd Leader / Gang Leader / Pack Leader | Capopopolo / Capobanda / Capobranco | |
| Bandit Leader / Lieutenant | Capo / Luogotenente dei Banditi | |
| Bounty Hunter | Cacciatore di Taglie | |
| Harbinger of Ingalor | Foriero di Ingalor | |
| Hellbound Jailer | Carceriere Votato all'Inferno | |
| Hollow Hush | Silenzio Vuoto | |
| Hooktongue Hydra | Idra Lingua Uncinata | |
| Hyacinth Lamprey | Lampreda Giacinto | |
| Ikeshti Brood-Minder | Badante della Covata Ikeshti | |
| Krooth Hatchlings | Piccoli di Krooth | |
| Origami Mite | Acaro di Origami | |
| Phantasmal Minion | Tirapiedi Fantasmatico | come Imp Tirapiedi |
| Tanuki Mastermind | Mente Criminale Tanuki | |
| Tyrannosaurus Imperator | Tirannosauro Imperatore | |
| Xulgath Hardscale | Scagliadura Xulgath | |
| Sarvel Ever-Hunger | Sarvel Semprefame | |
| Decked-Out Minister Jo (+ Really) | Ministro Jo in Ghingheri (Davvero …) | come Ministro Jo |
| Unshadowed Haibram / Koride / Mariama | X Senz'Ombra | |
| The … (Carcass Man, Dancing Lady, Final Herald, Horned Hunter, Inkmaster, Inquisitor, (Inscrutable) Librarian, Joke, Queen Mother, Stag Lord, Vanish Man, Wriggling Man) | L'Uomo Carcassa, La Dama Danzante, L'Araldo Finale, Il Cacciatore Cornuto, Il Maestro d'Inchiostro, L'Inquisitore, Il Bibliotecario (Imperscrutabile), Lo Scherzo, La Regina Madre, Il Signore dei Cervi, L'Uomo che Svanisce, L'Uomo che si Contorce | titoli con articolo, come L'Uomo di Cenere |
| Clockwork Handler / Hunter / Injector / Shambler Horde | Addestratore / Cacciatore / Iniettore a Orologeria, Orda di Barcollanti a Orologeria | |
| Aspect of Hunger / Immortality / Insects | Aspetto della Fame / dell'Immortalità / degli Insetti | come nel brief |

Le altre voci di `names` riusano solo parole già approvate: Cacciatore, Mago, Mercenario, Custode Divino di X, Cavaliere Infernale, Caccia Selvaggia, Leshy X, Zombie, Guscio di Ravener, Ulat-Kini, Urdefhan, Shoony, Thresholder, Signore delle Rune Risorto e simili.

## Allineamento ai testi già tradotti (richiesta del coordinatore)
Script riusabile da tutti i lotti: `C:\Users\sacri\AppData\Local\Temp\claude\s\610984641138\scratchpad\confronta-nomi-lotto.cjs`. Si lancia dalla radice del repo: `node <script> . <N> [--genere]`. Legge `creatures-*-texts` e `creatures-descriptions` e cerca le voci il cui «en» contiene il nome inglese; segnala quelle il cui «it» non contiene la resa della tabella. Con `--genere` conta she/he nelle description Foundry. Lo scratchpad può essere svuotato: se serve a lungo, va copiato in `scripts/`.

**Tabella allineata ai testi:**
- All-Seeing Hajeck → Hajeck l'Onniveggente
- (Angry) Foolhardy Mercenary → Mercenario Avventato (Furioso)
- Animated Knickknack → Soprammobile Animato
- Blighted Fungus/Leaf Leshy → Leshy Fungo/Foglia Corrotto dalla Piaga
- Blue Streak Mage → Mago Blue Streak
- Blue-Scarf Heavy → Picchiatore dalla Sciarpa Blu
- Clockwork Handler → Sorvegliante a Orologeria
- Crowd Leader → Capo della Folla
- Dark Talon Kobold → Coboldo Dark Talon
- Giant / Sicklefang Longlegs → Opilione Gigante / Zannafalce
- Hateful Logger → Taglialegna Odioso
- Hired Hand → Sgherro
- Noppera-Bo Impersonator → Impersonatore Noppera-bo
- Phantasmal Minion → Servitore Fantasmatico
- Rustsworn Initiate → Iniziato dei Rustsworn
- Shoal Linnorm → Linnorm dei Banchi
- Spellscar Sky Marauder → Predone dei Cieli della Cicatrice Magica
- Tempest-Sun Mage → Mago del Sole-Tempesta

**Spostati in originale perché i testi li lasciano in inglese:** Desert's Howl, Grandfather Mantis, Hana's Hundreds, Hollow Hush, Leadsmith, Melfesh Monster, Mothman, The Dancing Lady, The Horned Hunter, The Inkmaster, The Vanish Man, The Wriggling Man, Twisted Jack, Weeping Jack.

**Testi da cambiare (non toccati):**
- Contemplative Mentor: nel testo è «il contemplativo mentore»; va «il mentore contemplativo».
- Noppera-Bo Impersonator: un testo dice «imitatore noppera-bo», gli altri tre «impersonatore».
- Shanrigol Mound: il testo dice «cumulo shanrigol», ma Cumulo è lo Shanrigol Heap; va «tumulo shanrigol».
- Soulbound Mauler: deciso dal coordinatore «Sbranatore Vincolato all'Anima» (Mauler = Sbranatore per tutti gli «X Mauler»); nei testi «mauler vincolato all'anima» va cambiato in «sbranatore vincolato all'anima».

**Falsi positivi, nessuna modifica:**
- Blade Mercenary: i testi trovati sono del Bloody Blade Mercenary.
- Mercenary: «banda di mercenari» e simili.
- Zombie Riding Horse: i testi parlano del cavallo da guerra.

## Genere dei nomi con titolo
Ho controllato she/he nelle description Foundry e, per le Runelord, i manuali txt.
- Aethusa è donna («Thrice-Born Queen» nei manuali): → **Signora delle Rune Risorta Aethusa II**.
- Jurah e Kaliphesta sono donne (blurb Foundry, «Variant female risen runelord»): → **Signora delle Rune Risorta**. Haphrama è maschio.
- Per gli altri titoli femminili (Queen, Princess, Sister, Mother, Empowered Shadow Lesolethe, Naiad Ship Hunter = Cacciatrice) la resa era già al femminile o neutra (Custode).
- Captain Shenga è donna ma resta «Capitano», l'uso italiano comune.

## Casi dubbi
- **Risen Runelord**: Aethusa II, Jurah e Kaliphesta = «Signora delle Rune Risorta X». Per Jurah e Kaliphesta lo dice la revisione: il blurb Foundry ha «Variant female risen runelord». Haphrama è maschio: «Signore delle Rune Risorto Haphrama».
- **Blue Streak Mage** = «Mago Blue Streak» e **Tempest-Sun Mage** = «Mago del Sole-Tempesta», come nei testi.
- **Scamp Inferno** = «Inferno di Scamp» e **Summer Hora** = «Hora dell'Estate»: nomi di tipo di creatura lasciati in originale.
- **Skeletal Tiger Lord** = «Tiger Lord Scheletrico» (glossario) e Tiger Lord in original: coerenti tra loro.
- **Jewel** e **Lickweed** (PNG di Kingmaker) lasciati in originale come nomi propri, invece di «Gioiello».

## Scelte di originale (per gruppi)
- Nomi propri di PNG unici (Ajbal Kimon, Belcorra Haruvex, Hargulka…, circa 200).
- Tipi di creatura senza resa comune o folklore già noto con quel nome: Charau-ka, Helicoprion, Hooplamander, Huldra, Imugi, Isqulug, Ittan-Momen, Jabberwock, Kapoacinth, Kirin, Kokogiak, Kongamato, Korred, Kurobozu, Kushtaka, Leucrotta, Leydroth (glossario), Lusca, Maharaja, Marid, Marilith, Mari Lwyd, Mokele-Mbembe, Morlock, Spring-Heeled Jack, ecc.
- Titoli con nome proprio: si traduce solo il titolo (Capitano, Generale, Re, Regina, Principessa, Sorella, Madre, Sergente Maggiore).

## Comandi eseguiti
- `npx vitest --run creatureNameLots, creatureNames.unique, creatureOriginal, summonLocalization` con maxForks=2: 38/38 verdi. Lotto 4: 0.
- test:guardie: esito verde (`-- --skip-audit`, 414 s).

## Checklist
Lavoro di soli dati di nomi: le righe 1, 4-9, 13 e 15 non si applicano. 2 (lingue): solo IT, dati. 3: i nomi del lotto ora sono in italiano. 10: conteggi presi dal test. 11: n.a. (nomi, niente regole di gioco). 12: advisor non consultato. 14: test dell'area lanciati. 16: guardia dei doppioni verde.

## Test visti rossi prima del fix
Nessun codice cambiato. La guardia «un posto solo» è diventata rossa sui 4 doppioni (Maestro, Haniver, Lyrakien, Melixie); dopo la correzione è verde.

## Non verificato
- Niente browser. Il confronto con i testi è automatico (script): cerca solo il nome inglese intero e può non vedere rese in testi che lo citano in forma diversa.
- Manuali non consultati nome per nome.

## Correzioni dopo la revisione della #535
- M1: Jurah e Kaliphesta → Signora delle Rune Risorta.
- M2: The Stag Lord in originale; il testo l24 dice «Lo Stag Lord».
- M3: The Joke = «La Battuta», nome della carta Harrow in `equipment.it.json`.
- B1: Hieracosphinx = «Ieracosfinge», Hellcrown = «Corona Infernale». I testi l01 e l25 che li lasciano in inglese li gestisce il coordinatore.
- B2: Murmur in originale.
- Conti invariati: 244 tradotti, 294 in originale.
