# Lotto C2c: bestiario del GM, nomi a frequenza 2 e verifica nel browser

**Termini nuovi approvati dall'utente 2026-11-21** (comunicato dal coordinatore), compresa la sezione «Termini da approvare»; le famiglie principali sono nel glossario, sezione «Bestiario del GM».

Seguito di [lotto-c-bestiario.md](lotto-c-bestiario.md) (C2) e [lotto-c-bestiario-c2b.md](lotto-c-bestiario-c2b.md) (C2b). Branch `claude/adoring-allen-dfe313`, mai push.

## Esito
Fatto. **1252 nomi di capacità** (quelli che compaiono almeno 2 volte nel bestiario) tradotti in più; i testi a frequenza ≥3 erano già tutti coperti dal C2b (restano vuoti solo «Personality Cage» e «Personality Fragments», per l'allineamento). Estrazione: `npx vite-node scripts/extract-bestiary-texts.mjs -- --min-text 3 --min-name 2`.

## Copertura (script `count-bestiary-abilities.mjs`: 29 858 capacità, 6121 creature)
| | inizio C2 | dopo C2 | dopo C2b | dopo C2c |
|---|---|---|---|---|
| nomi di capacità in italiano | 52,1 % | 64,8 % | 72,4 % | **80,7 %** (24 109) |
| creature con TUTTI i nomi tradotti | 22,3 % (1368) | 31,7 % (1943) | 41,4 % (2534) | **57,3 %** (3510) |
| occorrenze di testi già in italiano | 6 117 | 9 189 | 12 046 | 12 046 |
| nomi distinti ancora da tradurre | 8 139 | 7 676 | 6 966 | 5 720 (tutti con 1 occorrenza, tranne ~30) |
| testi distinti ancora da tradurre | 16 271 | 15 958 | 14 670 | 14 670 |

I testi tradotti coprono ~42 % delle occorrenze con testo che non sono mai identiche a un'altra: la coda (14 670 testi distinti, quasi tutti a 1-2 occorrenze) non rende più con la traduzione a mano; servono nuove regole per famiglie (elenco in C2b, «Cosa resta»).

## Verifica nel browser (dev server su porta 5391, fermato; 1440 px, lingua italiana)
GM → Archivio creature, scheda aperta con «Copia nel mio bestiario» e avviso nuovo («Le capacità più comuni sono tradotte in italiano…»):
- **Ghoul** (Bestiary): Guarigione del Vuoto, **Consumare la Carne** (testo tradotto, 1d6 cliccabile), **Febbre del Ghoul** (afflizione a sei stadi tradotta, 2d6 cliccabili), **Paralisi**, **Balzo Rapido**: tutto italiano, dadi ancora evidenziati. Screenshot: `docs/report/img/c2c-ghoul-archivio-it.jpg`.
- **Drago rosso adulto**: Visione nel Fumo, +1 di stato a tutti i tiri salvezza contro la magia, **Attacco di Opportunità (solo fauci)**, **Presenza Spaventosa** (27 m, tiro salvezza di Volontà CD 33), **Frenesia Draconica** («due Colpi di artiglio e un Colpo d'ala»), Slancio Draconico; «Calore del Drago» e «Arma a Soffio» restano in inglese (nome tradotto, testo no: voluto, fallback voce per voce). Screenshot: `docs/report/img/c2c-drago-rosso-archivio-it.jpg`.
- **Vampiro conte**: Figli della Notte, Guarigione Rapida 7, Ripristino della Bara, Fuga nella Nebbia, Vulnerabilità dei Vampiri (testi lunghi tradotti, metri, condizioni).
- **Camazotz Cultist**: la sua unica capacità («Draw Blood») non ha traduzione e resta interamente in inglese, scheda leggibile: conferma il fallback.
- Console senza errori. Non verificati: 375 px, inglese (il test unitario garantisce che `localizeArchiveMonster` in inglese restituisce lo stesso oggetto).
- Difetti notati (non nuovi): in alcune capacità a regola il testo ripete il nome in coda («… CD 33 Presenza Spaventosa»), come nell'inglese; «Guarigione Rapida 7» mostra sotto la sola riga «Guarigione Rapida».

## Termini da approvare (sezione unica per l'utente, dal più incerto al più sicuro)
Le traduzioni sono non ufficiali; sono tutte in `names`/testi dei due lotti `creatures-bestiary-texts` e si correggono lì.

**1. Più incerti (rese libere o che potrebbero non piacere)**
- Bacio Prosciugamente (Mind-Draining Kiss), Vorpal Fear = «Paura Vorpal», Whiffling = «Soffiare Vorticoso», Wicked Mauler = «Straziatore Malvagio», Gentle Repose = «Riposo Gentile».
- Am I Pretty? = «Sono Carina?» (genere scelto a caso), Sap = «Linfa» (potrebbe essere un colpo che stordisce), Roll the Bones = «Lanciare le Ossa», Righthand Man = «Braccio Destro», Psi Amps = «Amplificatori Psi», Take Them Down! = «Abbatteteli!», Toothsome Air = «Aria Dentata», Stalker = «Cacciatore Furtivo», Elemental Endurance = «Resistenza Elementale Prolungata», Cute But Deadly = «Carino ma Letale», Despoiler = «Saccheggiatore», Frumious Charge = «Carica Frumiosa», Enshroud = «Avvolgere nel Sudario», Hagshot = «Colpo della Megera», Jaunt = «Escursione», Hog-tie = «Legare Mani e Piedi», Counting Coup = «Contare il Colpo», Cheap Shot = «Colpo Basso», Chthonic = «Ctonio», Scrap Tempest = «Tempesta di Rottami», Skittering = «Zampettante», Mind/Mirror/Lodestone/Pall/Minion/Mound/Orrery = Mentale/Speculare/Magnetite/Sudario/Servitore/Tumulo/Planetario, Odru: «Percezione del Vento e delle Onde».
- Da C2/C2b (già segnalati): Sguardo Ruba-Morte, Grumo, Panico dei Fagioli, Terrore Dittero, Esalazione, Scorticare, Tagliare i Garretti, Immunità del Messaggero, Camminainferno, Strappacuori, Berretto Rosso, Megera del Mare, Flagello dei Saggi, Maledizione del Piccolo di Paglia, Magari Tu Volessi, Strappo al Dente, Corruzione Ferina, Sensi Preclusi, Cacciare la Preda, Conoscenza (Malavita).
- Resa a «Piaga» per Blight (Blightburst = Esplosione di Piaga) e «Bufera di Neve» per Blizzard.

**2. Schemi ricorrenti (da approvare una volta sola)**
- X-sense = «Percezione di X (impreciso/preciso) N m» (Percezione del Sangue, dell'Oro, delle Ossa, della Fame, delle Spore, dello Sciame, delle Piante, dell'Anima…); Soulscent/Corpse Scent = «Fiuto/Odore» (resa mista da uniformare a «olfatto»).
- X Breath = «Soffio (di) X»; X Venom = «Veleno di X»; Drain X = «Prosciugare X» / «Risucchio di X»; Vulnerable to X = «Vulnerabile a X»; X Vulnerability = «Vulnerabilità a/al X»; Quick X = «X Rapido/a»; Shadow X = «X d'Ombra»; Soul X = «X dell'Anima»; Spawn X Wight = «Generare Wight X»; Stunning X = «X Stordente»; Flurry of X = «Raffica di X»; X Display = «Dimostrazione X»; X Aura = «Aura di/…»; -were = «Mannaro/a»; Greater = «Superiore».
- Nomi propri e di specie lasciati in originale: wight, ghoul, ghast, harrowkin, soulrider, kaiju, quickling, redcap, nemhaith, Bodak, Bruorsivi, Thatchling, Azathoth, Iobane, Jotun, Katar, Magaambya, Dainiki, Nagaji, Odru, Sythi, Munavri, Faceglomph, Gestalt, Wendigo, Xulgath, Zecui, Vanth.

**3. Creature rese con un nome comune mio (testi dei lotti)**
rissoso (ruffian), tirapiedi (minion), ricettatore (fence), mente criminale (mastermind), scassinatore (burglar), capobanda (gang leader), tartaruga drago, sciame di ciottoli, madre dell'alveare, mummia di palude, vampiro stratega, megera verde, zombie colosso, servo vampiro, naga spirituale, rakshasa raja, cavaliere tombale (graveknight, deciso dalla revisione), mostro della ruggine, pipistrello mannaro.

**4. Termini pre-Remaster lasciati in inglese**: «Personality Cage» / «Personality Fragments» (allineamento); «Detect Alignment» nel testo di «Strigoi Weaknesses» col nome originale.

## Revisione del coordinatore applicata (campione di 60 nomi)
Vulnerabilità alle Brecce; Focalizzare le Liane (Vine = Liana, anche «Foresta di Liane»); Fiuto del Sangue / Fiuto dei Cadaveri / Fiuto dell'Ospite (glossario: Scent = Fiuto per i sensi); «Blocco con lo Scudo (vedi Scudo Vivente)»; Incantesimo Distintivo (Signature Spell); Visione nel Vapore; Stormsight = Vista della Tempesta e Tempest Sight = Vista della Burrasca (diversi); Interferenza Arcana; Bacchetta Meccanica (anche per «Energizzare»); aggettivi spostati: Percezione Superiore della Ragnatela, Putrefazione Insidiosa della Mummia, Veleno Rapido di Piombo; Juggernaut = Titano; Life Sap = Prosciugare la Vita. Controllo dei duplicati nei nomi nuovi: le sole coppie con la stessa resa sono varianti dello stesso nome inglese o sinonimi plausibili.

## Comandi
`npx tsc -b` pulito; `bestiaryFamilies`, `summonLocalization`, `summonTexts`, `spellDamageLocalizeScan`, `src/i18n` (109 test) verdi; orfane (isolata) e `check:delegato --base origin/main`: vedi messaggio finale.

## Da ricontrollare nel browser
375 px (mobile) dell'Archivio creature in italiano; lingua inglese (scheda invariata, avviso non mostrato).
